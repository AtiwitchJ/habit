import { uuidv7 } from './ids.ts';
import type { LogicalDate } from './logical-date.ts';
import type { Schedule } from './streak.ts';
import type { BadgeAward } from './badge.ts';
import {
  DEFAULT_ONBOARDING_ID,
  isValidOnboardingState,
  validateOnboardingPatch,
  type OnboardingState,
  type OnboardingStatePatch,
} from './onboarding.ts';

// Fixed palette so every color has light and dark variants in the web styles.
export const HUES = ['green', 'teal', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow'] as const;
export type Hue = (typeof HUES)[number];

export interface HabitRecord {
  id: string;
  name: string;
  kind: 'boolean' | 'quantitative';
  quit?: boolean; // quit habit: clean every day unless a relapse is logged
  target: number;
  unit?: string;
  schedule: Schedule;
  startDate: LogicalDate;
  templateId?: string;
  reminderTime?: string;
  reminderTimes?: string[];
  icon?: string; // one emoji
  color?: Hue; // unset = green
  step?: number; // amount one tap adds (quantitative); unset = about a tenth of target
  archivedAt?: string | null;
  pinnedAt?: string | null;
  order?: number;
  group?: 'supplements';
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface LogRecord {
  id: string;
  habitId: string;
  logicalDate: LogicalDate;
  kind: 'complete' | 'skip' | 'freeze' | 'relapse';
  value: number;
  note?: string;
  occurredAt: string;
  isRetroactive: boolean;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface TaskRecord {
  id: string;
  title: string;
  dueDate?: LogicalDate;
  doneAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface RewardRecord {
  id: string; // completion log id: retries and cross-device sync converge on one reward
  logId: string;
  xp: number;
  gold: number;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface BadgeRecord extends BadgeAward {
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export const DEFAULT_PLAYER_PROFILE_ID = 'default';

export interface PlayerProfileRecord {
  id: string; // deterministic singleton ('default'): cross-device sync converges on one profile
  streakShields: number;
  lastFreezeUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export type PlayerProfilePatch = Partial<Pick<PlayerProfileRecord, 'streakShields' | 'lastFreezeUsedAt'>>;

export type NewTask = Pick<TaskRecord, 'title' | 'dueDate'>;
export type TaskPatch = Partial<Pick<TaskRecord, 'title' | 'dueDate' | 'doneAt'>>;

export type NewHabit = Omit<HabitRecord, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export type NewLog = Omit<LogRecord, 'id' | 'createdAt' | 'deletedAt'>;
export type HabitPatch = Partial<
  Pick<
    HabitRecord,
    | 'name'
    | 'kind'
    | 'quit'
    | 'target'
    | 'unit'
    | 'schedule'
    | 'startDate'
    | 'reminderTime'
    | 'reminderTimes'
    | 'icon'
    | 'color'
    | 'step'
    | 'archivedAt'
    | 'pinnedAt'
    | 'order'
    | 'group'
  >
>;

export interface ListHabitsOptions {
  includeArchived?: boolean;
}

// Deterministic ordering across devices: active before archived, pinned first, then order/pinnedAt/createdAt/id.
export function sortHabits(habits: readonly HabitRecord[]): HabitRecord[] {
  return [...habits].sort((a, b) => {
    const archDiff = Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt));
    if (archDiff !== 0) return archDiff;
    if (!a.archivedAt) {
      const pinDiff = Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt));
      if (pinDiff !== 0) return pinDiff;
    }
    const orderDiff = (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);
    if (orderDiff !== 0) return orderDiff;
    const pinTimeDiff = (a.pinnedAt ?? '').localeCompare(b.pinnedAt ?? '');
    if (pinTimeDiff !== 0) return pinTimeDiff;
    const createdDiff = a.createdAt.localeCompare(b.createdAt);
    if (createdDiff !== 0) return createdDiff;
    return a.id.localeCompare(b.id);
  });
}

function validateHabitFields(fields: Partial<HabitRecord>): void {
  if (fields.name !== undefined && (typeof fields.name !== 'string' || fields.name.trim().length === 0)) {
    throw new RangeError('Habit name must be a non-empty string');
  }
  if (fields.target !== undefined && (typeof fields.target !== 'number' || !Number.isFinite(fields.target) || fields.target <= 0)) {
    throw new RangeError('Habit target must be > 0');
  }
  if (fields.step !== undefined && (typeof fields.step !== 'number' || !Number.isFinite(fields.step) || fields.step <= 0)) {
    throw new RangeError('Habit step must be > 0');
  }
  if (fields.color !== undefined && !HUES.includes(fields.color)) {
    throw new RangeError(`Unsupported habit color: ${String(fields.color)}`);
  }
  if (fields.order !== undefined && (typeof fields.order !== 'number' || !Number.isFinite(fields.order))) {
    throw new RangeError('Habit order must be a finite number');
  }
  if (fields.archivedAt !== undefined && fields.archivedAt !== null && typeof fields.archivedAt !== 'string') {
    throw new RangeError('Habit archivedAt must be an ISO string or null');
  }
  if (fields.pinnedAt !== undefined && fields.pinnedAt !== null && typeof fields.pinnedAt !== 'string') {
    throw new RangeError('Habit pinnedAt must be an ISO string or null');
  }
}

// Async so a SQLite-backed repo can replace the in-memory one without touching the UI.
export interface HabitRepo {
  listHabits(options?: ListHabitsOptions): Promise<HabitRecord[]>;
  addHabit(input: NewHabit): Promise<HabitRecord>;
  updateHabit(id: string, patch: HabitPatch): Promise<HabitRecord>;
  archiveHabit(id: string): Promise<HabitRecord>;
  unarchiveHabit(id: string): Promise<HabitRecord>;
  pinHabit(id: string): Promise<HabitRecord>;
  unpinHabit(id: string): Promise<HabitRecord>;
  reorderHabits(orderedIds: string[]): Promise<HabitRecord[]>;
  removeHabit(id: string): Promise<void>;
  restoreHabit(id: string): Promise<HabitRecord>;
  listLogs(habitId: string): Promise<LogRecord[]>;
  addLog(input: NewLog): Promise<LogRecord>;
  removeLog(id: string): Promise<void>;
  listRewards(): Promise<RewardRecord[]>;
  addReward(input: Pick<RewardRecord, 'logId' | 'xp' | 'gold'>): Promise<RewardRecord>;
  addCompletionWithReward(log: NewLog, reward: Pick<RewardRecord, 'xp' | 'gold'>): Promise<{ log: LogRecord; reward: RewardRecord }>;
  listBadges(): Promise<BadgeRecord[]>;
  addBadge(input: Pick<BadgeAward, 'id' | 'habitId' | 'badgeId' | 'earnedAt' | 'streakAt'>): Promise<BadgeRecord>;
  removeBadge(id: string): Promise<void>;
  getPlayerProfile(): Promise<PlayerProfileRecord | null>;
  savePlayerProfile(patch: PlayerProfilePatch): Promise<PlayerProfileRecord>;
  getOnboardingState(): Promise<OnboardingState | null>;
  saveOnboardingState(patch: OnboardingStatePatch): Promise<OnboardingState>;
  resetOnboardingState(): Promise<void>;
  listTasks(): Promise<TaskRecord[]>;
  addTask(input: NewTask): Promise<TaskRecord>;
  updateTask(id: string, patch: TaskPatch): Promise<TaskRecord>;
  removeTask(id: string): Promise<void>;
}

export interface RepoState {
  habits: HabitRecord[];
  logs: LogRecord[];
  tasks?: TaskRecord[]; // absent in state saved before tasks existed
  rewards?: RewardRecord[];
  badges?: BadgeRecord[]; // absent in state saved before milestone badges existed
  playerProfiles?: PlayerProfileRecord[]; // absent in state saved before freeze profile sync existed
  onboardingStates?: OnboardingState[]; // absent in state saved before onboarding sync existed
}

export type SyncEntity = 'habits' | 'habit_logs' | 'tasks' | 'rewards' | 'badges' | 'player_profiles' | 'onboarding';
export interface SyncItem {
  entity: SyncEntity;
  record: HabitRecord | LogRecord | TaskRecord | RewardRecord | BadgeRecord | PlayerProfileRecord | OnboardingState;
}

// Last-write-wins version of a record. A tombstone later than the last update is the version.
export function versionOf(record: { createdAt: string; updatedAt?: string; deletedAt?: string | null }): string {
  const base = record.updatedAt ?? record.createdAt;
  return record.deletedAt && record.deletedAt > base ? record.deletedAt : base;
}

// What a sync engine needs from a local store. snapshot() includes tombstones.
export interface SyncAccess {
  snapshot(): SyncItem[];
  // Applies items that win last-write-wins. Returns how many changed local state.
  merge(items: SyncItem[]): number;
  subscribe(listener: () => void): () => void;
}

export type LocalRepo = HabitRepo & SyncAccess;

function isValidItem(item: SyncItem): boolean {
  const record = item?.record as unknown as Record<string, unknown> | undefined;
  if (!record || typeof record.id !== 'string' || !record.id || typeof record.createdAt !== 'string') return false;
  if (item.entity === 'habits') {
    return (
      typeof record.name === 'string' &&
      record.name.trim().length > 0 &&
      (record.group === undefined || record.group === 'supplements') &&
      (record.color === undefined || HUES.includes(record.color as Hue)) &&
      (record.order === undefined || (typeof record.order === 'number' && Number.isFinite(record.order))) &&
      (record.archivedAt === undefined || record.archivedAt === null || typeof record.archivedAt === 'string') &&
      (record.pinnedAt === undefined || record.pinnedAt === null || typeof record.pinnedAt === 'string')
    );
  }
  if (item.entity === 'tasks') return typeof record.title === 'string';
  if (item.entity === 'habit_logs') return typeof record.habitId === 'string' && typeof record.logicalDate === 'string';
  if (item.entity === 'rewards') return typeof record.logId === 'string' && typeof record.xp === 'number' && typeof record.gold === 'number';
  if (item.entity === 'badges') return typeof record.habitId === 'string' && typeof record.badgeId === 'string' && typeof record.earnedAt === 'string' && typeof record.streakAt === 'number';
  if (item.entity === 'player_profiles') {
    return (
      typeof record.streakShields === 'number' &&
      Number.isInteger(record.streakShields) &&
      record.streakShields >= 0 &&
      (record.lastFreezeUsedAt === null || record.lastFreezeUsedAt === undefined || typeof record.lastFreezeUsedAt === 'string')
    );
  }
  if (item.entity === 'onboarding') {
    return isValidOnboardingState(record);
  }
  return false;
}

// Newer version wins. On a tie a tombstone beats a live copy so deletes never resurrect.
function wins(incoming: SyncItem['record'], local: SyncItem['record']): boolean {
  const a = versionOf(incoming);
  const b = versionOf(local);
  return a > b || (a === b && !!incoming.deletedAt && !local.deletedAt);
}

export interface MemoryRepoOptions {
  seed?: RepoState;
  onChange?: (state: RepoState) => void;
  now?: () => Date;
}

export function createMemoryRepo(options: MemoryRepoOptions = {}): LocalRepo {
  const now = options.now ?? (() => new Date());
  const seed = options.seed ? structuredClone(options.seed) : { habits: [], logs: [] };
  const state: RepoState & {
    tasks: TaskRecord[];
    rewards: RewardRecord[];
    badges: BadgeRecord[];
    playerProfiles: PlayerProfileRecord[];
    onboardingStates: OnboardingState[];
  } = {
    ...seed,
    tasks: seed.tasks ?? [],
    rewards: seed.rewards ?? [],
    badges: seed.badges ?? [],
    playerProfiles: seed.playerProfiles ?? [],
    onboardingStates: seed.onboardingStates ?? [],
  };
  const listeners = new Set<() => void>();
  const save = () => {
    options.onChange?.(state);
    for (const listener of listeners) listener();
  };

  const liveHabit = (id: string): HabitRecord => {
    const habit = state.habits.find((h) => h.id === id && !h.deletedAt);
    if (!habit) throw new RangeError(`Unknown habit: ${id}`);
    return habit;
  };

  const liveTask = (id: string): TaskRecord => {
    const task = state.tasks.find((t) => t.id === id && !t.deletedAt);
    if (!task) throw new RangeError(`Unknown task: ${id}`);
    return task;
  };

  return {
    async listHabits(options) {
      const includeArchived = options?.includeArchived ?? true;
      const live = state.habits.filter((h) => !h.deletedAt && (includeArchived || !h.archivedAt));
      return sortHabits(live).map((h) => ({ ...h }));
    },
    async addHabit(input) {
      validateHabitFields(input);
      const at = now();
      const liveOrders = state.habits.filter((h) => !h.deletedAt && typeof h.order === 'number' && Number.isFinite(h.order)).map((h) => h.order as number);
      const nextOrder = liveOrders.length > 0 ? Math.max(...liveOrders) + 1 : state.habits.filter((h) => !h.deletedAt).length;
      const habit: HabitRecord = {
        ...input,
        order: input.order ?? nextOrder,
        archivedAt: input.archivedAt ?? null,
        pinnedAt: input.pinnedAt ?? null,
        id: uuidv7(at.getTime()),
        createdAt: at.toISOString(),
        updatedAt: at.toISOString(),
        deletedAt: null,
      };
      state.habits.push(habit);
      save();
      return { ...habit };
    },
    async updateHabit(id, patch) {
      validateHabitFields(patch);
      const habit = liveHabit(id);
      Object.assign(habit, patch, { updatedAt: now().toISOString() });
      save();
      return { ...habit };
    },
    async archiveHabit(id) {
      const habit = liveHabit(id);
      if (habit.archivedAt) return { ...habit };
      const at = now().toISOString();
      habit.archivedAt = at;
      habit.updatedAt = at;
      save();
      return { ...habit };
    },
    async unarchiveHabit(id) {
      const habit = liveHabit(id);
      if (!habit.archivedAt) return { ...habit };
      habit.archivedAt = null;
      habit.updatedAt = now().toISOString();
      save();
      return { ...habit };
    },
    async pinHabit(id) {
      const habit = liveHabit(id);
      if (habit.pinnedAt) return { ...habit };
      const at = now().toISOString();
      habit.pinnedAt = at;
      habit.updatedAt = at;
      save();
      return { ...habit };
    },
    async unpinHabit(id) {
      const habit = liveHabit(id);
      if (!habit.pinnedAt) return { ...habit };
      habit.pinnedAt = null;
      habit.updatedAt = now().toISOString();
      save();
      return { ...habit };
    },
    async reorderHabits(orderedIds) {
      const seen = new Set<string>();
      const ordered: HabitRecord[] = [];
      for (const id of orderedIds) {
        if (seen.has(id)) continue;
        seen.add(id);
        ordered.push(liveHabit(id));
      }
      const rest = sortHabits(state.habits.filter((h) => !h.deletedAt && !seen.has(h.id)));
      const fullOrder = [...ordered, ...rest];
      const at = now().toISOString();
      let changed = false;
      fullOrder.forEach((habit, index) => {
        if (habit.order !== index) {
          habit.order = index;
          habit.updatedAt = at;
          changed = true;
        }
      });
      if (changed) save();
      return sortHabits(state.habits.filter((h) => !h.deletedAt)).map((h) => ({ ...h }));
    },
    async removeHabit(id) {
      const habit = liveHabit(id);
      habit.deletedAt = habit.updatedAt = now().toISOString();
      save();
    },
    async restoreHabit(id) {
      const habit = state.habits.find((h) => h.id === id);
      if (!habit) throw new RangeError(`Unknown habit: ${id}`);
      if (!habit.deletedAt) return { ...habit };
      const prevVersion = versionOf(habit);
      const at = now().toISOString();
      const prevMs = Date.parse(prevVersion);
      habit.deletedAt = null;
      habit.updatedAt = at > prevVersion ? at : Number.isFinite(prevMs) ? new Date(prevMs + 1).toISOString() : at;
      save();
      return { ...habit };
    },
    async listLogs(habitId) {
      return state.logs.filter((l) => l.habitId === habitId && !l.deletedAt).map((l) => ({ ...l }));
    },
    async addLog(input) {
      liveHabit(input.habitId);
      const at = now();
      const log: LogRecord = { ...input, id: uuidv7(at.getTime()), createdAt: at.toISOString(), deletedAt: null };
      state.logs.push(log);
      save();
      return { ...log };
    },
    async removeLog(id) {
      const log = state.logs.find((l) => l.id === id && !l.deletedAt);
      if (!log) throw new RangeError(`Unknown log: ${id}`);
      const deletedAt = now().toISOString();
      log.deletedAt = deletedAt;
      const reward = state.rewards.find((r) => r.id === id && !r.deletedAt);
      if (reward) reward.deletedAt = reward.updatedAt = deletedAt;
      save();
    },
    async listRewards() {
      return state.rewards.filter((r) => !r.deletedAt).map((r) => ({ ...r }));
    },
    async addReward(input) {
      const existing = state.rewards.find((r) => r.id === input.logId && !r.deletedAt);
      if (existing) return { ...existing };
      const at = now().toISOString();
      const reward: RewardRecord = { ...input, id: input.logId, createdAt: at, updatedAt: at, deletedAt: null };
      state.rewards.push(reward);
      save();
      return { ...reward };
    },
    async addCompletionWithReward(input, payout) {
      liveHabit(input.habitId);
      const at = now().toISOString();
      const log: LogRecord = { ...input, id: uuidv7(now().getTime()), createdAt: at, deletedAt: null };
      const reward: RewardRecord = { id: log.id, logId: log.id, ...payout, createdAt: at, updatedAt: at, deletedAt: null };
      state.logs.push(log);
      state.rewards.push(reward);
      save();
      return { log: { ...log }, reward: { ...reward } };
    },
    async listBadges() {
      return state.badges.filter((badge) => !badge.deletedAt).map((badge) => ({ ...badge }));
    },
    async addBadge(input) {
      const existing = state.badges.find((badge) => badge.id === input.id);
      if (existing && !existing.deletedAt) return { ...existing };
      const at = now().toISOString();
      const badge: BadgeRecord = { ...input, createdAt: existing?.createdAt ?? at, updatedAt: at, deletedAt: null };
      if (existing) Object.assign(existing, badge);
      else state.badges.push(badge);
      save();
      return { ...badge };
    },
    async removeBadge(id) {
      const badge = state.badges.find((item) => item.id === id && !item.deletedAt);
      if (!badge) throw new RangeError(`Unknown badge: ${id}`);
      const at = now().toISOString();
      badge.deletedAt = badge.updatedAt = at;
      save();
    },
    async getPlayerProfile() {
      const profile = state.playerProfiles.find((item) => item.id === DEFAULT_PLAYER_PROFILE_ID && !item.deletedAt);
      return profile ? { ...profile, lastFreezeUsedAt: profile.lastFreezeUsedAt ?? null } : null;
    },
    async savePlayerProfile(patch) {
      if (patch.streakShields !== undefined && (!Number.isInteger(patch.streakShields) || patch.streakShields < 0)) {
        throw new RangeError('streakShields must be a non-negative integer');
      }
      const existing = state.playerProfiles.find((item) => item.id === DEFAULT_PLAYER_PROFILE_ID);
      const live = existing && !existing.deletedAt ? existing : undefined;
      const at = now().toISOString();
      const profile: PlayerProfileRecord = {
        id: DEFAULT_PLAYER_PROFILE_ID,
        streakShields: patch.streakShields ?? live?.streakShields ?? 0,
        lastFreezeUsedAt: patch.lastFreezeUsedAt !== undefined ? patch.lastFreezeUsedAt : (live?.lastFreezeUsedAt ?? null),
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
        deletedAt: null,
      };
      if (existing) Object.assign(existing, profile);
      else state.playerProfiles.push(profile);
      save();
      return { ...profile };
    },
    async getOnboardingState() {
      const onboarding = state.onboardingStates.find((item) => item.id === DEFAULT_ONBOARDING_ID && !item.deletedAt);
      return onboarding ? { ...onboarding } : null;
    },
    async saveOnboardingState(patch) {
      validateOnboardingPatch(patch);
      const existing = state.onboardingStates.find((item) => item.id === DEFAULT_ONBOARDING_ID);
      const live = existing && !existing.deletedAt ? existing : undefined;
      const at = now().toISOString();
      const next: OnboardingState = {
        ...(live ?? {}),
        ...patch,
        id: DEFAULT_ONBOARDING_ID,
        step: patch.step ?? live?.step ?? 'welcome',
        startedAt: patch.startedAt ?? live?.startedAt ?? at,
        completedAt: patch.completedAt !== undefined ? patch.completedAt : (live?.completedAt ?? null),
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
        deletedAt: null,
      };
      if (existing) Object.assign(existing, next);
      else state.onboardingStates.push(next);
      save();
      return { ...next };
    },
    async resetOnboardingState() {
      const existing = state.onboardingStates.find((item) => item.id === DEFAULT_ONBOARDING_ID && !item.deletedAt);
      if (!existing) return;
      const at = now().toISOString();
      existing.deletedAt = at;
      existing.updatedAt = at;
      save();
    },
    async listTasks() {
      return state.tasks.filter((t) => !t.deletedAt).map((t) => ({ ...t }));
    },
    async addTask(input) {
      const at = now();
      const task: TaskRecord = { title: input.title, dueDate: input.dueDate, doneAt: null, id: uuidv7(at.getTime()), createdAt: at.toISOString(), updatedAt: at.toISOString(), deletedAt: null };
      state.tasks.push(task);
      save();
      return { ...task };
    },
    async updateTask(id, patch) {
      const task = liveTask(id);
      Object.assign(task, patch, { updatedAt: now().toISOString() });
      save();
      return { ...task };
    },
    async removeTask(id) {
      const task = liveTask(id);
      task.deletedAt = task.updatedAt = now().toISOString();
      save();
    },
    snapshot() {
      return [
        ...state.habits.map((record) => ({ entity: 'habits' as const, record: structuredClone(record) })),
        ...state.logs.map((record) => ({ entity: 'habit_logs' as const, record: structuredClone(record) })),
        ...state.tasks.map((record) => ({ entity: 'tasks' as const, record: structuredClone(record) })),
        ...state.rewards.map((record) => ({ entity: 'rewards' as const, record: structuredClone(record) })),
        ...state.badges.map((record) => ({ entity: 'badges' as const, record: structuredClone(record) })),
        ...state.playerProfiles.map((record) => ({ entity: 'player_profiles' as const, record: structuredClone(record) })),
        ...state.onboardingStates.map((record) => ({ entity: 'onboarding' as const, record: structuredClone(record) })),
      ];
    },
    merge(items) {
      let applied = 0;
      for (const item of items) {
        if (!isValidItem(item)) continue;
        const list = (
          item.entity === 'habits'
            ? state.habits
            : item.entity === 'tasks'
              ? state.tasks
              : item.entity === 'rewards'
                ? state.rewards
                : item.entity === 'badges'
                  ? state.badges
                  : item.entity === 'player_profiles'
                    ? state.playerProfiles
                    : item.entity === 'onboarding'
                      ? state.onboardingStates
                      : state.logs
        ) as SyncItem['record'][];
        const index = list.findIndex((r) => r.id === item.record.id);
        if (index === -1) {
          list.push(structuredClone(item.record));
          applied++;
        } else if (wins(item.record, list[index])) {
          list[index] = structuredClone(item.record);
          applied++;
        }
      }
      for (const log of state.logs) {
        if (!log.deletedAt) continue;
        const reward = state.rewards.find((r) => r.id === log.id && !r.deletedAt);
        if (reward) {
          reward.deletedAt = log.deletedAt;
          reward.updatedAt = log.deletedAt;
          applied++;
        }
      }
      if (applied > 0) save();
      return applied;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEY = 'habit:v1';

// Returns usable storage, or null (private mode, blocked cookies, quota 0).
export function tryStorage(get: () => StorageLike): StorageLike | null {
  try {
    const storage = get();
    storage.setItem('habit:probe', '1');
    storage.removeItem('habit:probe');
    return storage;
  } catch {
    return null;
  }
}

export function createStorageRepo(storage: StorageLike, now?: () => Date): LocalRepo {
  let seed: RepoState | undefined;
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    if (parsed && Array.isArray(parsed.habits) && Array.isArray(parsed.logs)) seed = parsed;
  } catch {
    // ponytail: corrupt data starts empty and is overwritten on next save; add a backup key if that ever bites
  }
  return createMemoryRepo({
    seed,
    now,
    onChange: (state) => {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // quota or access error: keep running from memory
      }
    },
  });
}
