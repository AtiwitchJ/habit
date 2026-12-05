// Pure data export/import domain logic (JSON bundle + RFC 4180 CSV).
// Zero I/O, zero browser globals, safe under `node --experimental-strip-types`.

import { uuidv7 } from './ids.ts';
import { isAppLanguage, type AppLanguage } from './localization.ts';
import { HUES, versionOf, type HabitRecord, type Hue, type LogRecord } from './repo.ts';
import type { LogRow, Schedule } from './streak.ts';

export const EXPORT_BUNDLE_VERSION = 1;

export interface ExportUserSettings {
  timezone: string;
  rollover_minutes: number;
  reminders_enabled: number; // 0 | 1 (matches packages/db/schema.sql)
  language?: AppLanguage; // optional, backwards-compatible device UI language
}

export interface ExportBundle {
  version: number;
  exportedAt: string;
  userSettings: ExportUserSettings;
  habits: HabitRecord[];
  habitLogs: LogRecord[];
}

export interface ParseResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

export interface MergeSummary {
  habitsAdded: number;
  logsAdded: number;
  conflictsResolved: number;
}

export interface MergeBundleState {
  habits: HabitRecord[];
  logs: LogRecord[];
  settings: ExportUserSettings;
}

export interface MergeBundleOptions {
  generateId?: () => string;
  preferImportedSettings?: boolean;
}

export interface MergeBundleResult extends MergeBundleState {
  summary: MergeSummary;
}

const LOGICAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOG_KINDS = new Set(['complete', 'skip', 'freeze', 'relapse']);
const HABIT_KINDS = new Set(['boolean', 'quantitative']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidSchedule(value: unknown): value is Schedule {
  if (!isPlainObject(value) || typeof value.type !== 'string') return false;
  if (value.type === 'daily') return true;
  if (value.type === 'weekdays') {
    return (
      Array.isArray(value.days) &&
      value.days.length > 0 &&
      value.days.every((d) => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7)
    );
  }
  if (value.type === 'times_per_week') {
    return typeof value.count === 'number' && Number.isInteger(value.count) && value.count >= 1 && value.count <= 7;
  }
  if (value.type === 'times_per_month') {
    return typeof value.count === 'number' && Number.isInteger(value.count) && value.count >= 1 && value.count <= 31;
  }
  if (value.type === 'times_per_year') {
    return typeof value.count === 'number' && Number.isInteger(value.count) && value.count >= 1 && value.count <= 366;
  }
  return false;
}

function validateUserSettings(value: unknown, errors: string[]): void {
  if (!isPlainObject(value)) {
    errors.push('userSettings must be an object');
    return;
  }
  if (!isNonEmptyString(value.timezone)) {
    errors.push('userSettings.timezone must be a non-empty string');
  }
  if (
    typeof value.rollover_minutes !== 'number' ||
    !Number.isInteger(value.rollover_minutes) ||
    value.rollover_minutes < 0 ||
    value.rollover_minutes > 1439
  ) {
    errors.push('userSettings.rollover_minutes must be an integer between 0 and 1439');
  }
  if (value.reminders_enabled !== 0 && value.reminders_enabled !== 1) {
    errors.push('userSettings.reminders_enabled must be 0 or 1');
  }
  if (value.language !== undefined && !isAppLanguage(value.language)) {
    errors.push("userSettings.language must be 'th' or 'en'");
  }
}

function validateHabit(value: unknown, index: number, errors: string[]): void {
  const prefix = `habits[${index}]`;
  if (!isPlainObject(value)) {
    errors.push(`${prefix} must be an object`);
    return;
  }
  if (!isNonEmptyString(value.id)) errors.push(`${prefix}.id must be a non-empty string`);
  if (!isNonEmptyString(value.name)) errors.push(`${prefix}.name must be a non-empty string`);
  if (typeof value.kind !== 'string' || !HABIT_KINDS.has(value.kind)) {
    errors.push(`${prefix}.kind must be 'boolean' or 'quantitative'`);
  }
  if (typeof value.target !== 'number' || !Number.isFinite(value.target) || value.target <= 0) {
    errors.push(`${prefix}.target must be a finite number > 0`);
  }
  if (!isValidSchedule(value.schedule)) {
    errors.push(`${prefix}.schedule is invalid`);
  }
  if (typeof value.startDate !== 'string' || !LOGICAL_DATE_RE.test(value.startDate)) {
    errors.push(`${prefix}.startDate must be YYYY-MM-DD`);
  }
  if (!isNonEmptyString(value.createdAt)) errors.push(`${prefix}.createdAt must be a non-empty string`);
  if (!isNonEmptyString(value.updatedAt)) errors.push(`${prefix}.updatedAt must be a non-empty string`);
  if (value.color !== undefined && !HUES.includes(value.color as Hue)) {
    errors.push(`${prefix}.color is unsupported`);
  }
  if (value.step !== undefined && (typeof value.step !== 'number' || !Number.isFinite(value.step) || value.step <= 0)) {
    errors.push(`${prefix}.step must be a finite number > 0`);
  }
  if (value.order !== undefined && (typeof value.order !== 'number' || !Number.isFinite(value.order))) {
    errors.push(`${prefix}.order must be a finite number`);
  }
  if (value.group !== undefined && value.group !== 'supplements') {
    errors.push(`${prefix}.group is unsupported`);
  }
  for (const field of ['archivedAt', 'pinnedAt', 'deletedAt'] as const) {
    const v = value[field];
    if (v !== undefined && v !== null && typeof v !== 'string') {
      errors.push(`${prefix}.${field} must be an ISO string or null`);
    }
  }
}

function validateLog(value: unknown, index: number, errors: string[]): void {
  const prefix = `habitLogs[${index}]`;
  if (!isPlainObject(value)) {
    errors.push(`${prefix} must be an object`);
    return;
  }
  if (!isNonEmptyString(value.id)) errors.push(`${prefix}.id must be a non-empty string`);
  if (!isNonEmptyString(value.habitId)) errors.push(`${prefix}.habitId must be a non-empty string`);
  if (typeof value.logicalDate !== 'string' || !LOGICAL_DATE_RE.test(value.logicalDate)) {
    errors.push(`${prefix}.logicalDate must be YYYY-MM-DD`);
  }
  if (typeof value.kind !== 'string' || !LOG_KINDS.has(value.kind)) {
    errors.push(`${prefix}.kind must be 'complete', 'skip', 'freeze', or 'relapse'`);
  }
  if (typeof value.value !== 'number' || !Number.isFinite(value.value) || value.value < 0) {
    errors.push(`${prefix}.value must be a finite number >= 0`);
  }
  if (!isNonEmptyString(value.occurredAt)) errors.push(`${prefix}.occurredAt must be a non-empty string`);
  if (typeof value.isRetroactive !== 'boolean') errors.push(`${prefix}.isRetroactive must be a boolean`);
  if (!isNonEmptyString(value.createdAt)) errors.push(`${prefix}.createdAt must be a non-empty string`);
  if (value.updatedAt !== undefined && typeof value.updatedAt !== 'string') {
    errors.push(`${prefix}.updatedAt must be a string`);
  }
  if (value.note !== undefined && typeof value.note !== 'string') {
    errors.push(`${prefix}.note must be a string`);
  }
  if (value.deletedAt !== undefined && value.deletedAt !== null && typeof value.deletedAt !== 'string') {
    errors.push(`${prefix}.deletedAt must be an ISO string or null`);
  }
}

export function serializeBundle({
  habits,
  logs,
  settings,
  exportedAt = new Date().toISOString(),
}: {
  habits: readonly HabitRecord[];
  logs: readonly LogRecord[];
  settings: ExportUserSettings;
  exportedAt?: string;
}): ExportBundle {
  return {
    version: EXPORT_BUNDLE_VERSION,
    exportedAt,
    userSettings: structuredClone(settings),
    habits: structuredClone([...habits]),
    habitLogs: structuredClone([...logs]),
  };
}

export function parseBundle(json: string): ParseResult<ExportBundle> {
  if (typeof json !== 'string') {
    return { ok: false, errors: ['Input must be a JSON string'] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, errors: [`Invalid JSON: ${message}`] };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['Bundle root must be a JSON object'] };
  }

  const errors: string[] = [];
  if (parsed.version !== EXPORT_BUNDLE_VERSION) {
    errors.push(`Unsupported bundle version: ${String(parsed.version)} (expected ${EXPORT_BUNDLE_VERSION})`);
  }
  if (typeof parsed.exportedAt !== 'string' || !Number.isFinite(Date.parse(parsed.exportedAt))) {
    errors.push('exportedAt must be a valid ISO-8601 timestamp');
  }

  validateUserSettings(parsed.userSettings, errors);

  if (!Array.isArray(parsed.habits)) {
    errors.push('habits must be an array');
  } else {
    parsed.habits.forEach((item, index) => validateHabit(item, index, errors));
  }

  if (!Array.isArray(parsed.habitLogs)) {
    errors.push('habitLogs must be an array');
  } else {
    parsed.habitLogs.forEach((item, index) => validateLog(item, index, errors));
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: structuredClone(parsed as unknown as ExportBundle),
    errors: [],
  };
}

// Newer LWW version wins. On an equal version tie, a tombstone always beats a live record.
function lwwWins(
  incoming: { createdAt: string; updatedAt?: string; deletedAt?: string | null },
  existing: { createdAt: string; updatedAt?: string; deletedAt?: string | null },
): boolean {
  const a = versionOf(incoming);
  const b = versionOf(existing);
  return a > b || (a === b && !!incoming.deletedAt && !existing.deletedAt);
}

function recordsDiffer(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) !== JSON.stringify(b);
}

function nextUniqueId(used: Set<string>, generateId: () => string): string {
  let id = generateId();
  while (used.has(id)) {
    id = uuidv7();
  }
  used.add(id);
  return id;
}

export function mergeImportedBundle(
  current: MergeBundleState,
  imported: ExportBundle,
  options: MergeBundleOptions = {},
): MergeBundleResult {
  const generateId = options.generateId ?? (() => uuidv7());
  const habits: HabitRecord[] = structuredClone(current.habits);
  const logs: LogRecord[] = structuredClone(current.logs);

  const habitIndexById = new Map<string, number>();
  const usedHabitIds = new Set<string>();
  habits.forEach((h, index) => {
    habitIndexById.set(h.id, index);
    usedHabitIds.add(h.id);
  });

  const logIndexById = new Map<string, number>();
  const usedLogIds = new Set<string>();
  logs.forEach((l, index) => {
    logIndexById.set(l.id, index);
    usedLogIds.add(l.id);
  });

  let habitsAdded = 0;
  let logsAdded = 0;
  let conflictsResolved = 0;
  const remappedHabitIds = new Map<string, string>();

  for (const incomingRaw of imported.habits) {
    const incoming = structuredClone(incomingRaw);
    const existingIdx = habitIndexById.get(incoming.id);
    if (existingIdx === undefined) {
      habitIndexById.set(incoming.id, habits.length);
      usedHabitIds.add(incoming.id);
      habits.push(incoming);
      habitsAdded++;
      continue;
    }

    const existing = habits[existingIdx];
    const isUnrelatedCollision =
      existing.createdAt !== incoming.createdAt && !existing.deletedAt && !incoming.deletedAt;

    if (isUnrelatedCollision) {
      const freshId = nextUniqueId(usedHabitIds, generateId);
      remappedHabitIds.set(incoming.id, freshId);
      const reassigned: HabitRecord = { ...incoming, id: freshId };
      habitIndexById.set(freshId, habits.length);
      habits.push(reassigned);
      habitsAdded++;
      conflictsResolved++;
      continue;
    }

    const differed = recordsDiffer(existing, incoming);
    if (lwwWins(incoming, existing)) {
      habits[existingIdx] = incoming;
    }
    if (differed) {
      conflictsResolved++;
    }
  }

  for (const incomingRaw of imported.habitLogs) {
    const remappedHabitId = remappedHabitIds.get(incomingRaw.habitId) ?? incomingRaw.habitId;
    const incoming: LogRecord = { ...structuredClone(incomingRaw), habitId: remappedHabitId };
    const existingIdx = logIndexById.get(incoming.id);

    if (existingIdx === undefined) {
      logIndexById.set(incoming.id, logs.length);
      usedLogIds.add(incoming.id);
      logs.push(incoming);
      logsAdded++;
      continue;
    }

    const existing = logs[existingIdx];
    const isUnrelatedCollision =
      existing.createdAt !== incoming.createdAt && !existing.deletedAt && !incoming.deletedAt;

    if (isUnrelatedCollision) {
      const freshId = nextUniqueId(usedLogIds, generateId);
      const reassigned: LogRecord = { ...incoming, id: freshId };
      logIndexById.set(freshId, logs.length);
      logs.push(reassigned);
      logsAdded++;
      conflictsResolved++;
      continue;
    }

    const differed = recordsDiffer(existing, incoming);
    if (lwwWins(incoming, existing)) {
      logs[existingIdx] = incoming;
    }
    if (differed) {
      conflictsResolved++;
    }
  }

  const isFreshDevice = current.habits.length === 0 && current.logs.length === 0;
  const settings: ExportUserSettings =
    options.preferImportedSettings || isFreshDevice
      ? {
          ...(current.settings.language !== undefined ? { language: current.settings.language } : {}),
          ...structuredClone(imported.userSettings),
        }
      : structuredClone(current.settings);

  return {
    habits,
    logs,
    settings,
    summary: { habitsAdded, logsAdded, conflictsResolved },
  };
}

function csvEscape(value: unknown): string {
  if (value === undefined || value === null) return '';
  const text = String(value);
  if (text.includes('"') || text.includes(',') || text.includes('\n') || text.includes('\r')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatSchedule(schedule: Schedule): string {
  if (schedule.type === 'daily') return 'daily';
  if (schedule.type === 'weekdays') return `weekdays:${schedule.days.join(',')}`;
  return `${schedule.type}:${schedule.count}`;
}

const HABIT_CSV_HEADERS = [
  'id',
  'name',
  'kind',
  'quit',
  'target',
  'unit',
  'step',
  'schedule',
  'startDate',
  'color',
  'icon',
  'order',
  'group',
  'archivedAt',
  'pinnedAt',
  'createdAt',
  'updatedAt',
  'deletedAt',
] as const;

export function habitsToCsv(habits: readonly HabitRecord[]): string {
  const rows: string[] = [HABIT_CSV_HEADERS.join(',')];
  for (const h of habits) {
    rows.push(
      [
        h.id,
        h.name,
        h.kind,
        Boolean(h.quit),
        h.target,
        h.unit ?? '',
        h.step ?? '',
        formatSchedule(h.schedule),
        h.startDate,
        h.color ?? '',
        h.icon ?? '',
        h.order ?? '',
        h.group ?? '',
        h.archivedAt ?? '',
        h.pinnedAt ?? '',
        h.createdAt,
        h.updatedAt,
        h.deletedAt ?? '',
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  return rows.join('\n');
}

const LOG_CSV_HEADERS = [
  'id',
  'habitId',
  'logicalDate',
  'kind',
  'value',
  'note',
  'occurredAt',
  'isRetroactive',
  'createdAt',
  'updatedAt',
  'deletedAt',
] as const;

export function logsToCsv(logs: readonly (LogRecord | LogRow)[]): string {
  const rows: string[] = [LOG_CSV_HEADERS.join(',')];
  for (const log of logs) {
    const rec = log as Partial<LogRecord> & LogRow;
    rows.push(
      [
        rec.id ?? '',
        rec.habitId ?? '',
        rec.logicalDate,
        rec.kind,
        rec.value,
        rec.note ?? '',
        rec.occurredAt ?? '',
        rec.isRetroactive ?? '',
        rec.createdAt ?? '',
        rec.updatedAt ?? '',
        rec.deletedAt ?? '',
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  return rows.join('\n');
}
