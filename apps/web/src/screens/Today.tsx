import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  canLog,
  checkInWithReward,
  clearDay,
  clearRelapse,
  freezeDay,
  relapse,
  removeExcusedDay,
  RETRO_DAYS,
  skipDay,
  undoCheckIn,
} from '@habit/core/checkin';
import { heatmapLevels } from '@habit/core/heatmap';
import { addDays, startOfIsoWeek, type LogicalDate } from '@habit/core/logical-date';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import {
  applyBossDamage,
  applyXp,
  calculateHabitDamageToBoss,
  createDefaultPlayerProfile,
  type BossRecord,
  type LevelUpResult,
} from '@habit/core/gamification';
import { evaluateBadges, getBadgeDefinition, ruleOf, type BadgeAward } from '@habit/core/badge';
import { evaluateStreak } from '@habit/core/streak';
import { awardFreeze, DEFAULT_FREEZE_CONFIG, evaluateFreezeDay, gracePeriodActive, useFreeze, type FreezeDecision } from '@habit/core/freeze';
import type { DayBoundary } from '@habit/core/logical-date';
import {
  createInitialFamiliar,
  petFamiliar,
  dispatchExpedition,
  resolveExpeditionChoice,
  type AnimaFamiliar,
} from '@habit/core/animaSanctuary';
import { summarize } from '@habit/core/summary';
import { HabitDetailModal } from '../components/HabitDetailModal.tsx';
import { HabitRow } from '../components/HabitRow.tsx';
import { Heatmap } from '../components/Heatmap.tsx';
import { Calendar } from '../components/Calendar.tsx';
import { Tasks } from '../components/Tasks.tsx';
import { PlayerHud } from '../components/PlayerHud.tsx';
import { AnimaSanctuaryCanvas } from '../components/AnimaSanctuaryCanvas.tsx';
import { RoutineLauncherCard } from '../components/RoutineLauncherCard.tsx';
import { ElasticHabitCard } from '../components/ElasticHabitCard.tsx';
import { SynapticStackCard } from '../components/SynapticStackCard.tsx';
import { EverydayBoard } from '../components/EverydayBoard.tsx';
import { HabitEcologyMatrix } from '../components/HabitEcologyMatrix.tsx';
import { CircuitBreakerDashboard } from '../components/CircuitBreakerDashboard.tsx';
import { IdentityEngineBoard } from '../components/IdentityEngineBoard.tsx';
import { WoopEngineDashboard } from '../components/WoopEngineDashboard.tsx';
import { TemptationEscrowDashboard } from '../components/TemptationEscrowDashboard.tsx';
import { AutomaticityGraduationDashboard } from '../components/AutomaticityGraduationDashboard.tsx';
import { SkillTreeDashboard } from '../components/SkillTreeDashboard.tsx';
import { BehavioralBarometerDashboard } from '../components/BehavioralBarometerDashboard.tsx';
import { AdaptiveFlowDashboard } from '../components/AdaptiveFlowDashboard.tsx';
import { DopaminePassDashboard } from '../components/DopaminePassDashboard.tsx';
import { AmbientWidgetSimulator } from '../components/AmbientWidgetSimulator.tsx';
import { JourneyDashboard } from '../components/JourneyDashboard.tsx';
import { DuoAccountabilityHub } from '../components/DuoAccountabilityHub.tsx';
import { PassiveTelemetryHub } from '../components/PassiveTelemetryHub.tsx';
import { ChronoTimelineHub } from '../components/ChronoTimelineHub.tsx';
import { ExecutiveProsthesisHub } from '../components/ExecutiveProsthesisHub.tsx';
import { ArboretumLivingForestHub } from '../components/ArboretumLivingForestHub.tsx';
import { HabitStackingDagHub } from '../components/HabitStackingDagHub.tsx';
import { AutonomicStrainGovernorHub } from '../components/AutonomicStrainGovernorHub.tsx';
import { CognitiveReframingHub } from '../components/CognitiveReframingHub.tsx';
import { FutureThinkingHub } from '../components/FutureThinkingHub.tsx';
import { SomatoRegulationHub } from '../components/SomatoRegulationHub.tsx';
import { SpacedMaintenanceHub } from '../components/SpacedMaintenanceHub.tsx';
import { ImplementationIntentionHub } from '../components/ImplementationIntentionHub.tsx';
import { VirtualBodyDoublingHub } from '../components/VirtualBodyDoublingHub.tsx';
import { DopamineBaselineHub } from '../components/DopamineBaselineHub.tsx';
import { FrictionInversionHub } from '../components/FrictionInversionHub.tsx';
import { UltradianRhythmHub } from '../components/UltradianRhythmHub.tsx';
import { PsychologicalFlexibilityHub } from '../components/PsychologicalFlexibilityHub.tsx';
import { AllostaticLoadHub } from '../components/AllostaticLoadHub.tsx';
import { OFCRewardValueHub } from '../components/OFCRewardValueHub.tsx';
import { StriatalChunkingHub } from '../components/StriatalChunkingHub.tsx';
import { MemoryReconsolidationHub } from '../components/MemoryReconsolidationHub.tsx';
import { PhasicDopamineRPEHub } from '../components/PhasicDopamineRPEHub.tsx';
import { SomaticMarkerHub } from '../components/SomaticMarkerHub.tsx';
import { SelfDeterminationHub } from '../components/SelfDeterminationHub.tsx';
import { BadgeShelf } from '../components/BadgeShelf.tsx';
import { BadgeToast } from '../components/BadgeToast.tsx';
import { ShieldIndicator } from '../components/ShieldIndicator.tsx';
import { FreezeConfirmDialog } from '../components/FreezeConfirmDialog.tsx';
import { FreezeToast } from '../components/FreezeToast.tsx';
import { GraceBanner } from '../components/GraceBanner.tsx';
import { SkipToggle } from '../components/SkipToggle.tsx';
import { StatisticsScreen } from '../components/StatisticsScreen.tsx';
import { computeProgressRing, evaluateTwoDayRule } from '@habit/core/streakVisuals';
import { HabitRingList } from '../components/HabitRingList.tsx';
import { HapticToast } from '../components/HapticToast.tsx';
import { useHaptic } from '../hooks/useHaptic.ts';
import type { AppLanguage } from '../settings.ts';
import { HabitReorderDialog } from '../components/HabitReorderDialog.tsx';
import { HabitManageScreen } from '../components/HabitManageScreen.tsx';
import { UndoToast } from '../components/UndoToast.tsx';
import { BossBattleCard } from '../components/BossBattleCard.tsx';
import { LevelUpModal } from '../components/LevelUpModal.tsx';
import { CheckInCelebrationToast, PerfectDayBanner } from '../components/CheckInCelebration.tsx';
import { CheckInNoteInput } from '../components/CheckInNoteInput.tsx';
import { NotificationPermissionBanner } from '../components/NotificationPermissionBanner.tsx';
import { ReminderSettingsDialog } from '../components/ReminderSettingsDialog.tsx';
import { initializeSendTimeDistribution, recordCheckinTimestamp, computeOptimalSendTime } from '@habit/core/banditNudge';
import type { DominoCascadeResult } from '@habit/core/habitStacking';
import { repo } from '../repo-local.ts';

const FAMILIAR_KEY = 'habit_anima_familiar_v1';
const FREEZE_PROFILE_KEY = 'habit:freeze-profile';
const FREEZE_SKIP_KEY = 'habit:skip-days-enabled';
const RPG_MODE_KEY = 'habit:rpg-mode-enabled-v1';
const RPG_BOSS_KEY = 'habit:rpg-boss-state-v1';

interface RpgBossState {
  boss: BossRecord;
  damageDate: LogicalDate;
  damageToday: number;
}

function createDefaultBossState(today: LogicalDate): RpgBossState {
  const now = new Date().toISOString();
  return {
    boss: {
      id: 'habit-first-boss',
      name: 'หมอกผัดวันประกันพรุ่ง',
      description: 'ทุกก้าวเล็ก ๆ ช่วยให้หมอกจางลง',
      maxHp: 500,
      currentHp: 500,
      attackPower: 0,
      rewards: { xp: 50, gold: 20 },
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    damageDate: today,
    damageToday: 0,
  };
}

function loadRpgEnabled(): boolean {
  try { return localStorage.getItem(RPG_MODE_KEY) !== 'false'; } catch { return true; }
}

function loadRpgBoss(today: LogicalDate): RpgBossState {
  try {
    const parsed = JSON.parse(localStorage.getItem(RPG_BOSS_KEY) ?? 'null') as RpgBossState | null;
    if (parsed?.boss?.id && Number.isFinite(parsed.boss.currentHp) && Number.isFinite(parsed.boss.maxHp)) {
      return { ...parsed, damageDate: today, damageToday: parsed.damageDate === today ? Math.max(0, parsed.damageToday || 0) : 0 };
    }
  } catch { /* Use a fresh local boss if storage is unavailable or malformed. */ }
  return createDefaultBossState(today);
}

function saveRpgBoss(state: RpgBossState): void {
  try { localStorage.setItem(RPG_BOSS_KEY, JSON.stringify(state)); } catch { /* Boss progress stays available for this session. */ }
}

function loadFreezeProfile(): { streakShields: number; lastFreezeUsedAt: string | null } {
  try {
    const parsed = JSON.parse(localStorage.getItem(FREEZE_PROFILE_KEY) ?? 'null');
    return {
      streakShields: Number.isInteger(parsed?.streakShields) && parsed.streakShields >= 0 ? parsed.streakShields : 0,
      lastFreezeUsedAt: typeof parsed?.lastFreezeUsedAt === 'string' ? parsed.lastFreezeUsedAt : null,
    };
  } catch { return { streakShields: 0, lastFreezeUsedAt: null }; }
}

function loadSkipDaysEnabled(): boolean {
  try { return localStorage.getItem(FREEZE_SKIP_KEY) !== 'false'; } catch { return true; }
}
function loadStoredFamiliar(): AnimaFamiliar {
  try {
    const raw = localStorage.getItem(FAMILIAR_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return createInitialFamiliar('local-player', 'ไครอส (Kairos)');
}

function saveStoredFamiliar(familiar: AnimaFamiliar) {
  try {
    localStorage.setItem(FAMILIAR_KEY, JSON.stringify(familiar));
  } catch {}
}

function suggestedReminderTime(logs: LogRecord[], fallback?: string): string {
  let distribution = initializeSendTimeDistribution();
  const completed = logs.filter((log) => !log.deletedAt && log.kind === 'complete' && Number.isFinite(Date.parse(log.occurredAt)));
  for (const log of completed) distribution = recordCheckinTimestamp(distribution, new Date(log.occurredAt).getHours());
  if (distribution.totalCheckins < 3) return fallback ?? '09:00';
  const result = computeOptimalSendTime(distribution);
  return `${String(result.optimalHour).padStart(2, '0')}:${String(result.optimalMinute).padStart(2, '0')}`;
}

type DiurnalSlot = 'all' | 'morning' | 'afternoon' | 'evening' | 'supplements';

function getHabitSlot(habit: HabitRecord): 'morning' | 'afternoon' | 'evening' | 'anytime' {
  if (habit.reminderTime) {
    const hour = parseInt(habit.reminderTime.split(':')[0], 10);
    if (!isNaN(hour)) {
      if (hour < 12) return 'morning';
      if (hour < 18) return 'afternoon';
      return 'evening';
    }
  }
  const name = habit.name.toLowerCase();
  if (name.includes('เช้า') || name.includes('morning') || name.includes('ตื่น') || name.includes('กาแฟ') || name.includes('วิ่ง')) {
    return 'morning';
  }
  if (name.includes('บ่าย') || name.includes('afternoon') || name.includes('เที่ยง') || name.includes('งาน')) {
    return 'afternoon';
  }
  if (name.includes('ค่ำ') || name.includes('เย็น') || name.includes('evening') || name.includes('นอน') || name.includes('สมาธิ')) {
    return 'evening';
  }
  return 'anytime';
}

export function Today({
  today,
  boundary,
  language = 'th',
  onAdd,
  onEdit,
}: {
  today: LogicalDate;
  boundary: DayBoundary;
  language?: AppLanguage;
  onAdd(): void;
  onEdit?(habit: HabitRecord): void;
}) {
  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [logs, setLogs] = useState<Record<string, LogRecord[]>>({});
  const [rewards, setRewards] = useState<{ xp: number; gold: number }[]>([]);
  const [badgeAwards, setBadgeAwards] = useState<BadgeAward[]>([]);
  const [freshBadges, setFreshBadges] = useState<BadgeAward[]>([]);
  const [freezeProfile, setFreezeProfile] = useState(loadFreezeProfile);
  const [skipDaysEnabled, setSkipDaysEnabled] = useState(loadSkipDaysEnabled);
  const [rpgEnabled, setRpgEnabled] = useState(loadRpgEnabled);
  const [levelUpResult, setLevelUpResult] = useState<LevelUpResult | null>(null);
  const [floatingReward, setFloatingReward] = useState<{ id: number; habitId: string; xp: number; gold: number } | null>(null);
  const [rpgBossState, setRpgBossState] = useState<RpgBossState>(() => loadRpgBoss(today));
  const rpgBossRef = useRef(rpgBossState);
  const [freezePrompt, setFreezePrompt] = useState<{ habit: HabitRecord; date: LogicalDate; decision: FreezeDecision } | null>(null);
  const [freezeToast, setFreezeToast] = useState('');
  const [freezeToastTitle, setFreezeToastTitle] = useState('❄️ สตรีคได้รับการคุ้มครอง');
  const [rewardMessage, setRewardMessage] = useState('');
  const [checkInCelebration, setCheckInCelebration] = useState<{ id: number; message: string } | null>(null);
  const [perfectDayCelebration, setPerfectDayCelebration] = useState<LogicalDate | null>(null);
  const checkInCelebrationId = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailHabit, setDetailHabit] = useState<HabitRecord | null>(null);
  const [reminderHabit, setReminderHabit] = useState<HabitRecord | null>(null);
  const [deletePromptHabitId, setDeletePromptHabitId] = useState<string | null>(null);
  const [undoHabit, setUndoHabit] = useState<{ id: string; name: string } | null>(null);
  const [viewArchived, setViewArchived] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [view, setView] = useState<'habits' | 'manage_habits' | 'badges' | 'statistics' | 'stack_dag' | 'autonomic_governor' | 'cognitive_reframing' | 'future_thinking' | 'somato_regulation' | 'spaced_maintenance' | 'implementation_intentions' | 'virtual_body_doubling' | 'dopamine_baseline' | 'friction_inversion' | 'ultradian_rhythm' | 'psychological_flexibility' | 'allostatic_load' | 'ofc_reward_value' | 'striatal_chunking' | 'memory_reconsolidation' | 'phasic_dopamine' | 'somatic_marker' | 'self_determination' | 'everyday' | 'ecology' | 'circuit_breaker' | 'identity' | 'woop' | 'temptation' | 'automaticity' | 'skill_tree' | 'barometer' | 'flow' | 'shield' | 'ambient' | 'journey' | 'duo' | 'telemetry' | 'chrono' | 'prosthesis' | 'arboretum' | 'sanctuary' | 'journal' | 'calendar' | 'tasks'>('habits');
  const [journalHabit, setJournalHabit] = useState('');
  const [dashboardNoteDraft, setDashboardNoteDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [diurnalFilter, setDiurnalFilter] = useState<DiurnalSlot>('all');
  const [familiar, setFamiliar] = useState<AnimaFamiliar>(loadStoredFamiliar);
  const { trigger: triggerHaptic, soundEnabled, setSoundEnabled } = useHaptic();
  const freezeConfig = { ...DEFAULT_FREEZE_CONFIG, skipDaysEnabled };
  const isGraceWindow = gracePeriodActive(boundary, freezeConfig.gracePeriodMinutes, new Date());

  useEffect(() => {
    rpgBossRef.current = rpgBossState;
    if (rpgBossState.damageDate === today) return;
    const next = { ...rpgBossState, damageDate: today, damageToday: 0 };
    rpgBossRef.current = next;
    setRpgBossState(next);
    saveRpgBoss(next);
  }, [today, rpgBossState]);

  useEffect(() => {
    if (!floatingReward) return;
    const timeout = window.setTimeout(() => setFloatingReward((current) => current?.id === floatingReward.id ? null : current), 1500);
    return () => window.clearTimeout(timeout);
  }, [floatingReward]);

  const running = useRef(false);
  const previousToday = useRef(today);
  const date = addDays(today, -offset);
  const totalXp = rewards.reduce((sum, reward) => sum + reward.xp, 0);
  const totalGold = rewards.reduce((sum, reward) => sum + reward.gold, 0);
  const player = { ...applyXp(createDefaultPlayerProfile('local-player'), totalXp).updatedPlayer, gold: totalGold, ...freezeProfile };
  const badgeResult = useMemo(() => evaluateBadges({
    habits,
    getLogs: (habitId) => logs[habitId] ?? [],
    today,
    awarded: badgeAwards,
  }), [habits, logs, today, badgeAwards]);

  const reload = useCallback(async () => {
    const list = await repo.listHabits({ includeArchived: true });
    const entries = await Promise.all(list.map(async (habit) => [habit.id, await repo.listLogs(habit.id)] as const));
    const storedProfile = await repo.getPlayerProfile();
    let profile = storedProfile;
    if (!profile) {
      const legacyProfile = loadFreezeProfile();
      if (legacyProfile.streakShields > 0 || legacyProfile.lastFreezeUsedAt !== null) {
        profile = await repo.savePlayerProfile(legacyProfile);
        try { localStorage.removeItem(FREEZE_PROFILE_KEY); } catch {}
      }
    }
    setHabits(list);
    setLogs(Object.fromEntries(entries));
    setBadgeAwards(await repo.listBadges());
    setRewards(await repo.listRewards());
    setFreezeProfile(profile
      ? { streakShields: profile.streakShields, lastFreezeUsedAt: profile.lastFreezeUsedAt }
      : { streakShields: 0, lastFreezeUsedAt: null });
    setLoaded(true);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => repo.subscribe(() => void reload()), [reload]);

  const run = async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    try {
      setError(null);
      await action();
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      running.current = false;
    }
  };

  const evaluateAndSaveBadges = async () => {
    const currentHabits = await repo.listHabits();
    const currentEntries = await Promise.all(currentHabits.map(async (habit) => [habit.id, await repo.listLogs(habit.id)] as const));
    const currentLogs = Object.fromEntries(currentEntries);
    const storedAwards = await repo.listBadges();
    const result = evaluateBadges({
      habits: currentHabits,
      getLogs: (habitId) => currentLogs[habitId] ?? [],
      today,
      awarded: storedAwards,
    });
    for (const award of result.newlyAwarded) {
      await repo.addBadge(award);
      const definition = getBadgeDefinition(award.badgeId);
      if (definition) await repo.addReward({ logId: award.id, xp: definition.xpBonus, gold: definition.goldBonus });
    }
    setBadgeAwards(await repo.listBadges());
    if (result.newlyAwarded.length > 0) setFreshBadges(result.newlyAwarded);
  };

  const celebratePerfectDayIfComplete = async (logicalDate: LogicalDate) => {
    if (logicalDate !== today) return;
    const currentHabits = await repo.listHabits();
    if (currentHabits.length === 0) return;
    const entries = await Promise.all(currentHabits.map(async (habit) => [habit.id, await repo.listLogs(habit.id)] as const));
    const currentLogs = Object.fromEntries(entries);
    const due = currentHabits
      .map((habit) => summarize(habit, currentLogs[habit.id] ?? [], logicalDate, today))
      .filter((summary) => summary.due);
    if (due.length > 0 && due.every((summary) => summary.done)) setPerfectDayCelebration(logicalDate);
  };

  const dismissFreshBadges = useCallback(() => setFreshBadges([]), []);
  const dismissCheckInCelebration = useCallback(() => setCheckInCelebration(null), []);
  const dismissPerfectDayCelebration = useCallback(() => setPerfectDayCelebration(null), []);

  const completeWithShieldTracking = async (habit: HabitRecord, logicalDate: LogicalDate, note?: string, amount?: number) => {
    const beforeLogs = await repo.listLogs(habit.id);
    const streakBefore = evaluateStreak(ruleOf(habit), beforeLogs, today).current;
    const reward = await checkInWithReward(repo, habit, logicalDate, today, new Date(), note, amount);
    if (!reward) return reward;
    const afterLogs = await repo.listLogs(habit.id);
    const streakAfter = evaluateStreak(ruleOf(habit), afterLogs, today).current;
    const shieldsEarned = Math.max(0,
      Math.floor(streakAfter / freezeConfig.earnShieldEveryDays) - Math.floor(streakBefore / freezeConfig.earnShieldEveryDays),
    );
    if (shieldsEarned > 0) {
      const updated = awardFreeze({ ...player, ...freezeProfile }, shieldsEarned, freezeConfig);
      if (updated.streakShields > freezeProfile.streakShields) {
        const next = { streakShields: updated.streakShields, lastFreezeUsedAt: freezeProfile.lastFreezeUsedAt };
        const saved = await repo.savePlayerProfile(next);
        setFreezeProfile({ streakShields: saved.streakShields, lastFreezeUsedAt: saved.lastFreezeUsedAt });
        setFreezeToastTitle('🛡️ ได้รับโล่คุ้มครองเพิ่ม');
        setFreezeToast(`รักษาสตรีคครบ ${freezeConfig.earnShieldEveryDays} วัน · ได้รับโล่เพิ่ม ${updated.streakShields - freezeProfile.streakShields} อัน`);
      }
    }
    return reward;
  };

  useEffect(() => {
    if (previousToday.current === today) return;
    previousToday.current = today;
    void evaluateAndSaveBadges().catch((cause) => setError(cause instanceof Error ? cause.message : String(cause)));
  }, [today]);

  const rewardedCheckIn = async (habit: HabitRecord, note?: string, amount?: number) => {
    const reward = await completeWithShieldTracking(habit, date, note, amount);
    if (reward) {
      triggerHaptic();
      checkInCelebrationId.current += 1;
      setCheckInCelebration({
        id: checkInCelebrationId.current,
        message: rpgEnabled ? `เช็คอินสำเร็จ · +${reward.xp} XP · +${reward.gold} Gold` : 'เช็คอินสำเร็จแล้ว! 🌱',
      });
      if (rpgEnabled) {
        setFloatingReward({ id: Date.now(), habitId: habit.id, xp: reward.xp, gold: reward.gold });
        const levelResult = applyXp(player, reward.xp).levelUpResult;
        if (levelResult.leveledUp) setLevelUpResult(levelResult);

        const currentBossState = rpgBossRef.current;
        if (currentBossState.boss.status === 'active') {
          const habitLogs = await repo.listLogs(habit.id);
          const currentStreak = evaluateStreak(ruleOf(habit), habitLogs, today).current;
          const damage = calculateHabitDamageToBoss('medium', currentStreak, player.attributes.str);
          const damageResult = applyBossDamage(currentBossState.boss, damage);
          const nextBossState: RpgBossState = {
            boss: damageResult.boss,
            damageDate: today,
            damageToday: (currentBossState.damageDate === today ? currentBossState.damageToday : 0) + damageResult.damageDealt,
          };
          rpgBossRef.current = nextBossState;
          setRpgBossState(nextBossState);
          saveRpgBoss(nextBossState);
        }
      }
      setFamiliar((prev) => {
        const next = {
          ...prev,
          prana: Math.min(prev.maxPrana, prev.prana + 15),
        };
        saveStoredFamiliar(next);
        return next;
      });
      await evaluateAndSaveBadges();
      await celebratePerfectDayIfComplete(date);
    }
  };

  const handlePet = () => {
    const res = petFamiliar(familiar);
    setFamiliar(res.updatedFamiliar);
    saveStoredFamiliar(res.updatedFamiliar);
    setRewardMessage(res.result.message);
  };

  const handleSkipSetting = (enabled: boolean) => {
    setSkipDaysEnabled(enabled);
    try { localStorage.setItem(FREEZE_SKIP_KEY, String(enabled)); } catch {}
  };

  const handleProtectHabit = (habit: HabitRecord) => {
    const targetDate = isGraceWindow ? addDays(today, -1) : date;
    const targetSummary = summarize(habit, logs[habit.id] ?? [], targetDate, today);
    const alreadyExcused = (logs[habit.id] ?? []).some((log) => !log.deletedAt && (log.kind === 'skip' || log.kind === 'freeze') && log.logicalDate === targetDate);
    const decision = evaluateFreezeDay({
      profile: { ...player, ...freezeProfile },
      config: freezeConfig,
      today: targetDate,
      now: new Date(),
      boundary,
      todayDone: targetSummary.done,
      todayExcused: alreadyExcused,
    });
    if (decision.mode === 'grace') {
      setOffset(1);
      setView('habits');
      setSelectedId(habit.id);
      return;
    }
    setFreezePrompt({ habit, date: targetDate, decision });
  };

  const confirmFreezeAction = async () => {
    if (!freezePrompt) return;
    const { habit, date: targetDate, decision } = freezePrompt;
    if (decision.mode === 'freeze') {
      const result = useFreeze({ ...player, ...freezeProfile }, freezeConfig, targetDate, new Date());
      if (!result.success) {
        setError(result.reason);
        setFreezePrompt(null);
        return;
      }
      await freezeDay(repo, habit, targetDate, today, undefined, new Date());
      const next = { streakShields: result.updatedProfile.streakShields, lastFreezeUsedAt: result.updatedProfile.lastFreezeUsedAt ?? null };
      const saved = await repo.savePlayerProfile(next);
      setFreezeProfile({ streakShields: saved.streakShields, lastFreezeUsedAt: saved.lastFreezeUsedAt });
      setFreezeToastTitle('❄️ สตรีคได้รับการคุ้มครอง');
      setFreezeToast(`ใช้ฟรีซปกป้อง ${habit.name} แล้ว · เหลือโล่ ${next.streakShields} อัน`);
    } else if (decision.mode === 'skip') {
      await skipDay(repo, habit, targetDate, today);
      setFreezeToastTitle('⏭️ ข้ามวันนี้แล้ว');
      setFreezeToast(`ข้าม ${habit.name} วันนี้โดยเจตนาแล้ว · ไม่ใช้โล่`);
    }
    setFreezePrompt(null);
  };

  const handleDispatchExpedition = () => {
    const res = dispatchExpedition(familiar, 'enchanted_grove');
    if (res.success && res.familiar) {
      setFamiliar(res.familiar);
      saveStoredFamiliar(res.familiar);
      setRewardMessage('🚀 สหายของคุณเริ่มออกสำรวจ Enchanted Grove แล้ว!');
    } else {
      setError(res.error ?? 'ไม่สามารถเริ่มสำรวจได้');
    }
  };

  const handleResolveEpiphany = () => {
    try {
      const res = resolveExpeditionChoice(familiar, 'A');
      setFamiliar(res.updatedFamiliar);
      saveStoredFamiliar(res.updatedFamiliar);
      setRewardMessage('✨ ได้รับการตรัสรู้และพลังแห่งสัจจะ!');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleRoutineSessionComplete = async (
    checkins: Array<{ habitId: string; date: string; value: number }>,
    awardedXP: number
  ) => {
    try {
      let didCheckIn = false;
      for (const c of checkins) {
        const habit = habits.find((h) => h.id === c.habitId);
        if (habit) {
          const reward = await completeWithShieldTracking(habit, c.date as LogicalDate, 'Routine Flow Complete', c.value);
          didCheckIn ||= !!reward;
        }
      }
      if (didCheckIn) await evaluateAndSaveBadges();
      setFamiliar((prev) => {
        const next = {
          ...prev,
          prana: Math.min(prev.maxPrana, prev.prana + 25),
        };
        saveStoredFamiliar(next);
        return next;
      });
      setRewardMessage(`⚡ พิธีกรรมเสร็จสมบูรณ์! ได้รับ +${awardedXP} Flow XP และบันทึกเช็กอิน ${checkins.length} นิสัยเรียบร้อย!`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleElasticCheckinSuccess = async (record: { tier: string; achievedValue: number; unit: string; xpAwarded: number; goldAwarded: number; animaPranaAwarded: number }) => {
    try {
      setFamiliar((prev) => {
        const next = {
          ...prev,
          prana: Math.min(prev.maxPrana, prev.prana + (record.animaPranaAwarded || 5)),
        };
        saveStoredFamiliar(next);
        return next;
      });
      setRewardMessage(`🎯 เช็กอินยืดหยุ่นสำเร็จระดับ ${record.tier.toUpperCase()} (${record.achievedValue} ${record.unit})! ได้รับ +${record.xpAwarded} XP · +${record.goldAwarded} Gold!`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCascadeReward = (res: DominoCascadeResult) => {
    setRewardMessage(res.feedbackMessage);
    if (res.bonusAnimaPrana > 0) {
      setFamiliar((prev) => {
        const next = {
          ...prev,
          prana: Math.min(prev.maxPrana, prev.prana + res.bonusAnimaPrana),
        };
        saveStoredFamiliar(next);
        return next;
      });
    }
    void reload();
  };

  const activeHabits = useMemo(() => habits.filter((h) => !h.archivedAt), [habits]);
  const archivedHabits = useMemo(() => habits.filter((h) => !!h.archivedAt), [habits]);
  const displayedHabits = viewArchived ? archivedHabits : activeHabits;

  const journal = habits.flatMap((habit) => (logs[habit.id] ?? [])
    .filter((log) => !log.deletedAt && log.note?.trim() && (!journalHabit || habit.id === journalHabit))
    .map((log) => ({ habit, log })))
    .sort((a, b) => b.log.logicalDate.localeCompare(a.log.logicalDate) || b.log.occurredAt.localeCompare(a.log.occurredAt));

  const rows = useMemo(
    () => displayedHabits.map((habit) => ({ habit, summary: summarize(habit, logs[habit.id] ?? [], date, today) })),
    [displayedHabits, logs, date, today],
  );

  const graceDate = addDays(today, -1);
  const hasGraceCandidate = isGraceWindow && habits.some((habit) => {
    const previousSummary = summarize(habit, logs[habit.id] ?? [], graceDate, today);
    const excused = (logs[habit.id] ?? []).some((log) => !log.deletedAt && (log.kind === 'skip' || log.kind === 'freeze') && log.logicalDate === graceDate);
    return previousSummary.due && !previousSummary.done && !excused;
  });

  const supplementRows = viewArchived ? [] : rows.filter((row) => row.habit.group === 'supplements');
  const dueRows = rows.filter((row) => (viewArchived || row.habit.group !== 'supplements') && row.summary.due);
  const otherRows = rows.filter((row) => (viewArchived || row.habit.group !== 'supplements') && !row.summary.due);

  // Diurnal slot counts
  const morningCount = dueRows.filter((r) => getHabitSlot(r.habit) === 'morning' || getHabitSlot(r.habit) === 'anytime').length;
  const afternoonCount = dueRows.filter((r) => getHabitSlot(r.habit) === 'afternoon' || getHabitSlot(r.habit) === 'anytime').length;
  const eveningCount = dueRows.filter((r) => getHabitSlot(r.habit) === 'evening' || getHabitSlot(r.habit) === 'anytime').length;

  // Filtered rows for current view
  const filteredDueRows = useMemo(() => {
    if (viewArchived) return dueRows;
    if (diurnalFilter === 'all') return dueRows;
    if (diurnalFilter === 'supplements') return [];
    return dueRows.filter((row) => {
      const slot = getHabitSlot(row.habit);
      return slot === diurnalFilter || slot === 'anytime';
    });
  }, [dueRows, diurnalFilter, viewArchived]);

  // Overall momentum
  const totalDueCount = dueRows.length + supplementRows.length;
  const completedDueCount = dueRows.filter((r) => r.summary.done).length + supplementRows.filter((r) => r.summary.done).length;
  const completionPct = totalDueCount > 0 ? Math.round((completedDueCount / totalDueCount) * 100) : 0;
  const perfectDayComplete = totalDueCount > 0 && completedDueCount === totalDueCount;

  const selected = habits.find((habit) => habit.id === selectedId) ?? displayedHabits[0];
  const cells = selected
    ? heatmapLevels(
        { startDate: selected.startDate, target: selected.target, schedule: selected.schedule, quit: selected.quit },
        logs[selected.id] ?? [],
        addDays(startOfIsoWeek(today), -25 * 7),
        today,
      )
    : [];

  const renderRow = ({ habit, summary }: (typeof rows)[number]) => {
    const habitLogs = logs[habit.id] ?? [];
    const isSkipped = habitLogs.some((l) => !l.deletedAt && l.kind === 'skip' && l.logicalDate === date);
    const isFrozen = habitLogs.some((l) => !l.deletedAt && l.kind === 'freeze' && l.logicalDate === date);
    const graceSummary = summarize(habit, habitLogs, graceDate, today);
    const graceExcused = habitLogs.some((l) => !l.deletedAt && (l.kind === 'skip' || l.kind === 'freeze') && l.logicalDate === graceDate);
    const canProtect = date === today && !viewArchived && (isGraceWindow
      ? graceSummary.due && !graceSummary.done && !graceExcused
      : summary.due && !summary.done && !isSkipped && !isFrozen);

    return (
      <HabitRow
        key={habit.id}
        habit={habit}
        summary={summary}
        canEdit={canLog(habit, date, today)}
        selected={habit.id === selected?.id}
        isSkipped={isSkipped}
        isFrozen={isFrozen}
        badgeProgress={badgeResult.progress.find((progress) => progress.habitId === habit.id)}
        progressRing={computeProgressRing(ruleOf(habit), habitLogs, startOfIsoWeek(today), today, today, habit.id)}
        twoDayRule={evaluateTwoDayRule(ruleOf(habit), habitLogs, today)}
        onTogglePin={!viewArchived ? () => run(async () => {
          if (habit.pinnedAt) await repo.unpinHabit(habit.id);
          else await repo.pinHabit(habit.id);
        }) : undefined}
        onEdit={() => {
          if (onEdit) onEdit(habit);
          else setDetailHabit(habit);
        }}
        onArchive={() => run(async () => {
          if (habit.archivedAt) await repo.unarchiveHabit(habit.id);
          else await repo.archiveHabit(habit.id);
        })}
        onDelete={() => {
          setDeletePromptHabitId(habit.id);
          setDetailHabit(habit);
        }}
        floatingReward={rpgEnabled && floatingReward?.habitId === habit.id ? floatingReward : undefined}
        noteForDate={habitLogs.find((log) => !log.deletedAt && log.logicalDate === date && log.note?.trim())?.note}
        language={language}
        onOpenReminderSettings={() => setReminderHabit(habit)}
        onProtect={canProtect ? () => handleProtectHabit(habit) : undefined}
        onSelect={() => setSelectedId(habit.id)}
        onOpenDetail={() => setDetailHabit(habit)}
        onToggle={(note) => run(() => (habit.quit
          ? (summary.done ? relapse(repo, habit, date, today, note) : clearRelapse(repo, habit, date))
          : summary.done ? clearDay(repo, habit, date) : rewardedCheckIn(habit, note)))}
        onPlus={(note) => run(() => rewardedCheckIn(habit, note))}
        onMinus={() => run(() => undoCheckIn(repo, habit, date))}
      />
    );
  };

  return (
    <>
      {rpgEnabled && <PlayerHud player={player} />}
      {rpgEnabled && <BossBattleCard boss={rpgBossState.boss} damage={rpgBossState.damageDate === today ? rpgBossState.damageToday : 0} />}

      <ShieldIndicator player={player} config={freezeConfig} today={today} />
      <NotificationPermissionBanner language={language} />
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', margin: '12px 0' }}>
        <span style={{ fontWeight: 600 }}>{language === 'th' ? 'การดูแลสตรีค' : 'Streak care'}</span>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '.9rem', cursor: 'pointer' }}><input type="checkbox" checked={soundEnabled} onChange={(event) => setSoundEnabled(event.target.checked)} />{language === 'th' ? 'เสียงตอบรับ' : 'Sound feedback'}</label>
        <label className="rpg-mode-toggle"><input type="checkbox" checked={rpgEnabled} onChange={(event) => {
          const enabled = event.target.checked;
          setRpgEnabled(enabled);
          try { localStorage.setItem(RPG_MODE_KEY, String(enabled)); } catch { /* Keep the current preference for this session. */ }
          if (!enabled) { setLevelUpResult(null); setFloatingReward(null); setRewardMessage(''); }
        }} /> {language === 'th' ? 'แสดงองค์ประกอบเกม RPG' : 'Show RPG game elements'}</label>
        <SkipToggle enabled={skipDaysEnabled} onChange={handleSkipSetting} />
      </div>
      {hasGraceCandidate && <GraceBanner onCheckIn={() => { setOffset(1); setView('habits'); }} />}

      {view === 'habits' && !viewArchived && <HabitRingList habits={habits} logs={logs} today={today} onSelect={(habit) => { setSelectedId(habit.id); setDetailHabit(habit); }} />}

      {checkInCelebration && <CheckInCelebrationToast key={checkInCelebration.id} message={checkInCelebration.message} onDismiss={dismissCheckInCelebration} />}
      {freshBadges.length > 0 && <BadgeToast awards={freshBadges} soundEnabled={soundEnabled} onDismiss={dismissFreshBadges} />}
      {undoHabit && <UndoToast habitName={undoHabit.name} onDismiss={() => setUndoHabit(null)} onUndo={() => void run(async () => { await repo.restoreHabit(undoHabit.id); setUndoHabit(null); })} />}
      {reorderOpen && <HabitReorderDialog habits={activeHabits} onClose={() => setReorderOpen(false)} onSave={async (orderedIds) => { await repo.reorderHabits(orderedIds); await reload(); }} />}
      {freezeToast && <FreezeToast message={freezeToast} title={freezeToastTitle} onDismiss={() => setFreezeToast('')} />}
      {freezePrompt && <FreezeConfirmDialog habit={freezePrompt.habit} decision={freezePrompt.decision} onCancel={() => setFreezePrompt(null)} onConfirm={() => void run(confirmFreezeAction)} />}
      {rpgEnabled && rewardMessage && <HapticToast message={rewardMessage} onDismiss={() => setRewardMessage('')} />}
      {rpgEnabled && levelUpResult && <LevelUpModal result={levelUpResult} soundEnabled={soundEnabled} onClose={() => setLevelUpResult(null)} />}

      {/* Main Tab Navigation */}
      <nav className="view-toggle" aria-label={language === 'th' ? 'มุมมองนิสัย' : 'Habit views'} style={{ marginTop: '14px', marginBottom: '14px' }}>
        <button
          type="button"
          className={view === 'habits' ? 'active' : ''}
          aria-pressed={view === 'habits'}
          onClick={() => setView('habits')}
        >
          ⚡ {language === 'th' ? 'นิสัย' : 'Habits'}
        </button>
        <button
          type="button"
          className={view === 'badges' ? 'active' : ''}
          aria-pressed={view === 'badges'}
          onClick={() => setView('badges')}
        >
          🏅 {language === 'th' ? 'ตราสะสม' : 'Badges'} ({badgeResult.allAwarded.length})
        </button>
        <button
          type="button"
          className={view === 'statistics' ? 'active' : ''}
          aria-pressed={view === 'statistics'}
          onClick={() => setView('statistics')}
        >
          📊 {language === 'th' ? 'สถิติ' : 'Statistics'}
        </button>
        <button
          type="button"
          className={view === 'manage_habits' ? 'active' : ''}
          aria-pressed={view === 'manage_habits'}
          onClick={() => setView('manage_habits')}
        >
          ⚙️ {language === 'th' ? 'จัดการนิสัย' : 'Manage habits'}
        </button>
        <button
          type="button"
          className={view === 'everyday' ? 'active' : ''}
          aria-pressed={view === 'everyday'}
          onClick={() => setView('everyday')}
        >
          ⛓️ กระดาน Everyday
        </button>
        <button
          type="button"
          className={view === 'ecology' ? 'active' : ''}
          aria-pressed={view === 'ecology'}
          onClick={() => setView('ecology')}
        >
          🕸️ นิเวศวิทยา (Ecology)
        </button>
        <button
          type="button"
          className={view === 'circuit_breaker' ? 'active' : ''}
          aria-pressed={view === 'circuit_breaker'}
          onClick={() => setView('circuit_breaker')}
        >
          🛡️ เซฟตี้คัต (Circuit Breaker)
        </button>
        <button
          type="button"
          className={view === 'identity' ? 'active' : ''}
          aria-pressed={view === 'identity'}
          onClick={() => setView('identity')}
        >
          💎 อัตลักษณ์ (Identities)
        </button>
        <button
          type="button"
          className={view === 'woop' ? 'active' : ''}
          aria-pressed={view === 'woop'}
          onClick={() => setView('woop')}
        >
          ⚡ สัญญา WOOP
        </button>
        <button
          type="button"
          className={view === 'temptation' ? 'active' : ''}
          aria-pressed={view === 'temptation'}
          onClick={() => setView('temptation')}
        >
          🍯 ตู้เซฟความสุข (Temptation)
        </button>
        <button
          type="button"
          className={view === 'automaticity' ? 'active' : ''}
          aria-pressed={view === 'automaticity'}
          onClick={() => setView('automaticity')}
        >
          🎓 ความชำนาญ (Automaticity)
        </button>
        <button
          type="button"
          className={view === 'skill_tree' ? 'active' : ''}
          aria-pressed={view === 'skill_tree'}
          onClick={() => setView('skill_tree')}
        >
          🌳 สกิลทรี (Skill Trees)
        </button>
        <button
          type="button"
          className={view === 'barometer' ? 'active' : ''}
          aria-pressed={view === 'barometer'}
          onClick={() => setView('barometer')}
        >
          📊 บารอมิเตอร์ (Barometer)
        </button>
        <button
          type="button"
          className={view === 'flow' ? 'active' : ''}
          aria-pressed={view === 'flow'}
          onClick={() => setView('flow')}
        >
          🌊 โฟลว์และการปรับโหลด (Flow & Overload)
        </button>
        <button
          type="button"
          className={view === 'shield' ? 'active' : ''}
          aria-pressed={view === 'shield'}
          onClick={() => setView('shield')}
        >
          🛡️ โดปามีนชิลด์ (Dopamine Shield)
        </button>
        <button
          type="button"
          className={view === 'ambient' ? 'active' : ''}
          aria-pressed={view === 'ambient'}
          onClick={() => setView('ambient')}
        >
          📱 แอมเบียนต์และวิดเจ็ต (Ambient Widgets)
        </button>
        <button
          type="button"
          className={view === 'journey' ? 'active' : ''}
          aria-pressed={view === 'journey'}
          onClick={() => setView('journey')}
        >
          🌟 เส้นทางชีวิต (Journey & Intake)
        </button>
        <button
          type="button"
          className={view === 'duo' ? 'active' : ''}
          aria-pressed={view === 'duo'}
          onClick={() => setView('duo')}
        >
          🤝 คู่หูพันธสัญญา (Duo Pacts)
        </button>
        <button
          type="button"
          className={view === 'telemetry' ? 'active' : ''}
          aria-pressed={view === 'telemetry'}
          onClick={() => setView('telemetry')}
        >
          ⚡ เซนเซอร์ (Passive Telemetry)
        </button>
        <button
          type="button"
          className={view === 'chrono' ? 'active' : ''}
          aria-pressed={view === 'chrono'}
          onClick={() => setView('chrono')}
        >
          ⏱️ ไทม์ไลน์ (Time-Boxing)
        </button>
        <button
          type="button"
          className={view === 'prosthesis' ? 'active' : ''}
          aria-pressed={view === 'prosthesis'}
          onClick={() => setView('prosthesis')}
        >
          🪄 ก้าวข้ามกำแพง (Prosthesis)
        </button>
        <button
          type="button"
          className={view === 'arboretum' ? 'active' : ''}
          aria-pressed={view === 'arboretum'}
          onClick={() => setView('arboretum')}
        >
          🌲 สวนพฤกษา (Arboretum)
        </button>
        <button
          type="button"
          className={view === 'stack_dag' ? 'active' : ''}
          aria-pressed={view === 'stack_dag'}
          onClick={() => setView('stack_dag')}
        >
          ⚡ ห่วงโซ่โดมิโน (DAG Stack)
        </button>
        <button
          type="button"
          className={view === 'autonomic_governor' ? 'active' : ''}
          aria-pressed={view === 'autonomic_governor'}
          onClick={() => setView('autonomic_governor')}
        >
          🫀 คุมสเตรน & ชีวภาพ (Governor)
        </button>
        <button
          type="button"
          className={view === 'cognitive_reframing' ? 'active' : ''}
          aria-pressed={view === 'cognitive_reframing'}
          onClick={() => setView('cognitive_reframing')}
        >
          🪞 โสเครตีส & สลายแรงต้าน (Reframing)
        </button>
        <button
          type="button"
          className={view === 'future_thinking' ? 'active' : ''}
          aria-pressed={view === 'future_thinking'}
          onClick={() => setView('future_thinking')}
        >
          ⏳ ตัวตนในอนาคต (EFT Avatar)
        </button>
        <button
          type="button"
          className={view === 'somato_regulation' ? 'active' : ''}
          aria-pressed={view === 'somato_regulation'}
          onClick={() => setView('somato_regulation')}
        >
          🫁 ปรับระบบประสาท (Vagal Reset)
        </button>
        <button
          type="button"
          className={view === 'spaced_maintenance' ? 'active' : ''}
          aria-pressed={view === 'spaced_maintenance'}
          onClick={() => setView('spaced_maintenance')}
        >
          🏛️ หอเกียรติยศเว้นระยะ (FSRS Vault)
        </button>
        <button
          type="button"
          className={view === 'implementation_intentions' ? 'active' : ''}
          aria-pressed={view === 'implementation_intentions'}
          onClick={() => setView('implementation_intentions')}
        >
          ⚡ เจตนาลงมือทำ (If-Then Matrix)
        </button>
        <button
          type="button"
          className={view === 'virtual_body_doubling' ? 'active' : ''}
          aria-pressed={view === 'virtual_body_doubling'}
          onClick={() => setView('virtual_body_doubling')}
        >
          👥 บอดี้ดับเบิ้ลโฟกัส (Body Double Flow)
        </button>
        <button
          type="button"
          className={view === 'dopamine_baseline' ? 'active' : ''}
          aria-pressed={view === 'dopamine_baseline'}
          onClick={() => setView('dopamine_baseline')}
        >
          🧠 โดปามีนโทน & ฟาสติ้ง (Dopamine Baseline)
        </button>
        <button
          type="button"
          className={view === 'friction_inversion' ? 'active' : ''}
          aria-pressed={view === 'friction_inversion'}
          onClick={() => setView('friction_inversion')}
        >
          🚀 แท่นปล่อยตัว 20s & สลับขั้วความฝืด (Friction Inversion)
        </button>
        <button
          type="button"
          className={view === 'ultradian_rhythm' ? 'active' : ''}
          aria-pressed={view === 'ultradian_rhythm'}
          onClick={() => setView('ultradian_rhythm')}
        >
          🌊 วงรอบคลื่น 90m & ชีววิทยา (Ultradian Rhythm)
        </button>
        <button
          type="button"
          className={view === 'psychological_flexibility' ? 'active' : ''}
          aria-pressed={view === 'psychological_flexibility'}
          onClick={() => setView('psychological_flexibility')}
        >
          🧠 ยืดหยุ่นใจ & คุณค่า (ACT Hexaflex)
        </button>
        <button
          type="button"
          className={view === 'allostatic_load' ? 'active' : ''}
          aria-pressed={view === 'allostatic_load'}
          onClick={() => setView('allostatic_load')}
        >
          🛡️ สมดุลสรีรวิทยา & เกราะ Deload (Allostasis)
        </button>
        <button
          type="button"
          className={view === 'ofc_reward_value' ? 'active' : ''}
          aria-pressed={view === 'ofc_reward_value'}
          onClick={() => setView('ofc_reward_value')}
        >
          🧠 คลายมนต์สะกด & BBO (OFC Rewiring)
        </button>
        <button
          type="button"
          className={view === 'striatal_chunking' ? 'active' : ''}
          aria-pressed={view === 'striatal_chunking'}
          onClick={() => setView('striatal_chunking')}
        >
          🧬 วงจรประสาทอัตโนมัติ (Striatal Chunking)
        </button>
        <button
          type="button"
          className={view === 'memory_reconsolidation' ? 'active' : ''}
          aria-pressed={view === 'memory_reconsolidation'}
          onClick={() => setView('memory_reconsolidation')}
        >
          🌊 สลายรอยจำ & ซับแรงกระแทก (Memory Reconsolidation)
        </button>
        <button
          type="button"
          className={view === 'phasic_dopamine' ? 'active' : ''}
          aria-pressed={view === 'phasic_dopamine'}
          onClick={() => setView('phasic_dopamine')}
        >
          ⚡ คลื่นโดพามีน & RPE (Phasic Dopamine)
        </button>
        <button
          type="button"
          className={view === 'somatic_marker' ? 'active' : ''}
          aria-pressed={view === 'somatic_marker'}
          onClick={() => setView('somatic_marker')}
        >
          🌿 ปลดเบรกสรีระ & สมองรับรู้ (Somatic Marker)
        </button>
        <button
          type="button"
          className={view === 'self_determination' ? 'active' : ''}
          aria-pressed={view === 'self_determination'}
          onClick={() => setView('self_determination')}
        >
          🌱 เจตจำนงอิสระ (Self-Determination)
        </button>
        <button
          type="button"
          className={view === 'sanctuary' ? 'active' : ''}
          aria-pressed={view === 'sanctuary'}
          onClick={() => setView('sanctuary')}
        >
          🐾 สหายศักดิ์สิทธิ์ (Anima)
        </button>
        <button
          type="button"
          className={view === 'journal' ? 'active' : ''}
          aria-pressed={view === 'journal'}
          onClick={() => setView('journal')}
        >
          📝 บันทึก (Journal)
        </button>
        <button
          type="button"
          className={view === 'calendar' ? 'active' : ''}
          aria-pressed={view === 'calendar'}
          onClick={() => setView('calendar')}
        >
          📅 ปฏิทิน
        </button>
        <button
          type="button"
          className={view === 'tasks' ? 'active' : ''}
          aria-pressed={view === 'tasks'}
          onClick={() => setView('tasks')}
        >
          📋 งาน (Tasks)
        </button>
      </nav>

      {['woop', 'temptation', 'skill_tree', 'shield'].includes(view) && (
        <section className="card" style={{ margin: '12px 0' }}>
          <CheckInNoteInput value={dashboardNoteDraft} onChange={setDashboardNoteDraft} language={language} />
        </section>
      )}

      {view === 'manage_habits' ? (
        <HabitManageScreen
          habits={archivedHabits}
          onRestore={(habit) => void run(async () => { await repo.unarchiveHabit(habit.id); })}
          onEdit={(habit) => { setDetailHabit(habit); setView('habits'); }}
          onDelete={(habit) => void run(async () => {
            await repo.removeHabit(habit.id);
            setUndoHabit({ id: habit.id, name: habit.name });
          })}
        />
      ) : view === 'badges' ? (
        <BadgeShelf progress={badgeResult.progress} awards={badgeResult.allAwarded} habits={habits} />
      ) : view === 'statistics' ? (
        <StatisticsScreen habits={habits} logs={logs} today={today} onSelectHabit={(habit) => setDetailHabit(habit)} />
      ) : view === 'everyday' ? (
        <EverydayBoard
          habits={displayedHabits}
          logs={logs}
          today={today}
          onSelectHabit={(h) => setDetailHabit(h)}
        />
      ) : view === 'ecology' ? (
        <HabitEcologyMatrix
          habits={displayedHabits}
          logs={logs}
          today={today}
          onSelectHabit={(h) => setDetailHabit(h)}
        />
      ) : view === 'circuit_breaker' ? (
        <CircuitBreakerDashboard
          habits={displayedHabits}
          logs={logs}
          today={today}
          onSelectHabit={(h) => setDetailHabit(h)}
        />
      ) : view === 'identity' ? (
        <IdentityEngineBoard
          habits={displayedHabits}
          logs={logs}
          today={today}
          onSelectHabit={(h) => setDetailHabit(h)}
        />
      ) : view === 'woop' ? (
        <WoopEngineDashboard
          habits={displayedHabits}
          today={today}
          onCheckInHabit={async (habitId, _amount) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              await run(() => rewardedCheckIn(h, dashboardNoteDraft.trim() || undefined));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'temptation' ? (
        <TemptationEscrowDashboard
          habits={displayedHabits}
          today={today}
          onCheckInHabit={async (habitId, _amount) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              await run(() => rewardedCheckIn(h, dashboardNoteDraft.trim() || undefined));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'automaticity' ? (
        <AutomaticityGraduationDashboard
          habits={displayedHabits}
          today={today}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'skill_tree' ? (
        <SkillTreeDashboard
          habits={displayedHabits}
          today={today}
          onCheckInHabit={async (habitId, _amount) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              await run(() => rewardedCheckIn(h, dashboardNoteDraft.trim() || undefined));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'barometer' ? (
        <BehavioralBarometerDashboard
          habits={displayedHabits}
          today={today}
        />
      ) : view === 'flow' ? (
        <AdaptiveFlowDashboard
          habits={displayedHabits}
          today={today}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'shield' ? (
        <DopaminePassDashboard
          habits={displayedHabits}
          today={today}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onCheckInHabit={async (habitId, _amount) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              await run(() => rewardedCheckIn(h, dashboardNoteDraft.trim() || undefined));
            }
          }}
        />
      ) : view === 'ambient' ? (
        <AmbientWidgetSimulator
          habits={displayedHabits}
          today={today}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'journey' ? (
        <JourneyDashboard
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'duo' ? (
        <DuoAccountabilityHub
          currentUserId="local-player"
          currentUserName="ฉัน (You)"
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'telemetry' ? (
        <PassiveTelemetryHub
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'chrono' ? (
        <ChronoTimelineHub
          onCheckinHabit={(habitId, durationMin) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              run(() => rewardedCheckIn(h, `Chrono-Boxed ${durationMin}m`, 1));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'prosthesis' ? (
        <ExecutiveProsthesisHub
          onCheckinHabit={(habitId, rungName) => {
            const h = habits.find((item) => item.id === habitId) || habits[0];
            if (h) {
              run(() => rewardedCheckIn(h, `Gateway Step: ${rungName}`, 1));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'arboretum' ? (
        <ArboretumLivingForestHub
          userPrana={familiar.prana}
          availableHabits={habits.map((h) => ({ id: h.id, name: h.name }))}
          onWaterTree={() => {
            setFamiliar((prev) => {
              const updated = { ...prev, exp: prev.exp + 10 };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.max(0, Math.min(prev.maxPrana, prev.prana + amount)) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'stack_dag' ? (
        <HabitStackingDagHub
          userPrana={familiar.prana}
          onCheckInHabit={(habitId, habitName) => {
            const h = habits.find((item) => item.id === habitId) || habits[0];
            if (h) {
              run(() => rewardedCheckIn(h, `DAG Domino: ${habitName}`, 1));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'autonomic_governor' ? (
        <AutonomicStrainGovernorHub
          userPrana={familiar.prana}
          onCheckInHabit={(habitId, habitName, targetDisplay) => {
            const h = habits.find((item) => item.id === habitId) || habits[0];
            if (h) {
              run(() => rewardedCheckIn(h, `Restorative Sanctuary: ${habitName} (${targetDisplay})`, 1));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'cognitive_reframing' ? (
        <CognitiveReframingHub
          userPrana={familiar.prana}
          onCheckInHabit={(habitId, habitName, targetDisplay) => {
            const h = habits.find((item) => item.id === habitId) || habits[0];
            if (h) {
              run(() => rewardedCheckIn(h, `Socratic Reframing: ${habitName} (${targetDisplay})`, 1));
            }
          }}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'future_thinking' ? (
        <FutureThinkingHub
          userPrana={familiar.prana}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
        />
      ) : view === 'somato_regulation' ? (
        <SomatoRegulationHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onCheckInHabit={(habitId, habitName, targetDisplay) => {
            const h = habits.find((item) => item.id === habitId) || habits[0];
            if (h) {
              run(() => rewardedCheckIn(h, `Somato Reset: ${habitName} (${targetDisplay})`, 1));
            }
          }}
        />
      ) : view === 'spaced_maintenance' ? (
        <SpacedMaintenanceHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onReassignToDaily={(_habitId, habitName) => {
            setError(`นิสัย ${habitName} ถูกย้ายกลับสู่ Daily Active Roster เรียบร้อยแล้ว`);
          }}
        />
      ) : view === 'implementation_intentions' ? (
        <ImplementationIntentionHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onTriggerExecution={(habitId, actionName) => {
            const h = habits.find((item) => item.id === habitId);
            if (h) {
              run(() => rewardedCheckIn(h, `If-Then Action: ${actionName}`, 1));
            }
          }}
        />
      ) : view === 'virtual_body_doubling' ? (
        <VirtualBodyDoublingHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSessionComplete={(summary) => {
            setError(`บันทึกเซสชัน Body Double สำเร็จ (${summary.durationMinutes} นาที, MNSI ${(summary.mnsiScore * 100).toFixed(0)}%, +${summary.totalPranaAwarded} ปราณ)`);
          }}
        />
      ) : view === 'dopamine_baseline' ? (
        <DopamineBaselineHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onAuditUpdated={(audit) => {
            if (audit.resensitizationTrend === 'depleted') {
              setError(`⚠️ แจ้งเตือนหลุมโดปามีน: DTI ${(audit.dtiScore * 100).toFixed(0)}% (แนะนำฟาสติ้งลดสิ่งเร้าสั้นๆ 3-5 นาที)`);
            }
          }}
        />
      ) : view === 'friction_inversion' ? (
        <FrictionInversionHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onLaunchpadTriggered={(lp) => {
            setError(`🚀 จุดระเบิดแท่นปล่อยตัว 20 วินาทีสำเร็จ: "${lp.launchpadTitleTh}" (+15 ปราณ)`);
          }}
        />
      ) : view === 'ultradian_rhythm' ? (
        <UltradianRhythmHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'psychological_flexibility' ? (
        <PsychologicalFlexibilityHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'allostatic_load' ? (
        <AllostaticLoadHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'ofc_reward_value' ? (
        <OFCRewardValueHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'striatal_chunking' ? (
        <StriatalChunkingHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'memory_reconsolidation' ? (
        <MemoryReconsolidationHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'phasic_dopamine' ? (
        <PhasicDopamineRPEHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'somatic_marker' ? (
        <SomaticMarkerHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'self_determination' ? (
        <SelfDeterminationHub
          userPrana={familiar.prana}
          habits={habits.map((h) => ({ id: h.id, name: h.name, icon: h.icon }))}
          onAwardPrana={(amount) => {
            setFamiliar((prev) => {
              const updated = { ...prev, prana: Math.min(prev.maxPrana, prev.prana + amount) };
              saveStoredFamiliar(updated);
              return updated;
            });
          }}
          onSyncNotification={(msg) => setError(msg)}
        />
      ) : view === 'sanctuary' ? (
        <AnimaSanctuaryCanvas
          familiar={familiar}
          onPet={handlePet}
          onDispatchExpedition={handleDispatchExpedition}
          onResolveEpiphany={handleResolveEpiphany}
        />
      ) : view === 'tasks' ? (
        <Tasks today={today} />
      ) : view === 'calendar' ? (
        <Calendar today={today} habits={habits} logs={logs} />
      ) : view === 'journal' ? (
        <section className="card">
          <h2>Journal</h2>
          <label>
            Habit{' '}
            <select value={journalHabit} onChange={(e) => setJournalHabit(e.target.value)}>
              <option value="">All habits</option>
              {habits.map((habit) => (
                <option key={habit.id} value={habit.id}>
                  {habit.name}
                  {habit.archivedAt ? ' (Archived)' : ''}
                </option>
              ))}
            </select>
          </label>
          {journal.length === 0 ? (
            <p>{language === 'th' ? 'ยังไม่มีโน้ต · ใส่โน้ตได้เมื่อเช็คอินแต่ละนิสัย' : 'No notes yet · add a note when checking in a habit.'}</p>
          ) : (
            <ul className="history-list">
              {journal.map(({ habit, log }) => (
                <li key={log.id} className="history-item">
                  <strong>
                    {habit.icon} {habit.name}
                  </strong>
                  {' · '}
                  <time dateTime={log.logicalDate}>{log.logicalDate}</time>
                  {' · '}
                  <span>{log.kind === 'complete' ? 'Check-in' : log.kind === 'skip' ? 'Skipped' : 'Frozen'}</span>
                  <p>{log.note}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          {/* Date Selector Bar */}
          <div className="datebar">
            <button aria-label={language === 'th' ? 'วันก่อนหน้า' : 'Previous day'} disabled={offset >= RETRO_DAYS} onClick={() => setOffset(offset + 1)}>
              ‹
            </button>
            <strong>{offset === 0 ? `${language === 'th' ? 'วันนี้' : 'Today'} · ${date}` : date}</strong>
            <button aria-label={language === 'th' ? 'วันถัดไป' : 'Next day'} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>
              ›
            </button>
            <button className="primary" onClick={onAdd}>
              {language === 'th' ? '+ เพิ่มนิสัย' : '+ Add habit'}
            </button>
          </div>

          {/* Modern Momentum Progress Card */}
          <div className="momentum-card">
            <div className="momentum-ring-wrap">
              <svg viewBox="0 0 84 84">
                <circle
                  cx="42"
                  cy="42"
                  r="34"
                  fill="transparent"
                  stroke="var(--border)"
                  strokeWidth="8"
                />
                <circle
                  cx="42"
                  cy="42"
                  r="34"
                  fill="transparent"
                  stroke="var(--accent)"
                  strokeWidth="8"
                  strokeDasharray="213.6"
                  strokeDashoffset={213.6 - (completionPct / 100) * 213.6}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                />
              </svg>
              <span className="pct-text">{completionPct}%</span>
            </div>

            <div className="momentum-info">
              <div className="momentum-title">
                {completionPct === 100
                  ? (language === 'th' ? '🎉 ครบถ้วนทุกเป้าหมาย!' : '🎉 Every goal is complete!')
                  : completionPct >= 50
                  ? (language === 'th' ? '🔥 โมเมนตัมกำลังพุ่งแรง!' : '🔥 Your momentum is growing!')
                  : completionPct > 0
                  ? (language === 'th' ? '🌱 เริ่มต้นวันได้อย่างยอดเยี่ยม' : '🌱 A lovely start to the day')
                  : (language === 'th' ? '☀️ พร้อมพิชิตเป้าหมายวันนี้หรือยัง?' : '☀️ Ready for a small win today?')}
              </div>
              <div className="momentum-desc">
                {language === 'th' ? 'ทำสำเร็จไปแล้ว' : 'Completed'} {completedDueCount} {language === 'th' ? 'จาก' : 'of'} {totalDueCount} {language === 'th' ? 'นิสัย' : 'habits'}
              </div>
              <div className="momentum-badges">
                <span className="momentum-badge">
                  {completedDueCount === totalDueCount && totalDueCount > 0 ? (language === 'th' ? '✨ สมบูรณ์แบบ 100%' : '✨ Perfect 100%') : language === 'th' ? `🎯 เหลืออีก ${totalDueCount - completedDueCount} ข้อ` : `🎯 ${totalDueCount - completedDueCount} remaining`}
                </span>
                <span className="momentum-badge" style={{ background: 'var(--sun-soft)', color: 'var(--warn-text)' }}>
                🔮 {language === 'th' ? 'ปราณสหาย' : 'Companion Prana'} +{completedDueCount * 15}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Anima Companion Preview */}
          <div
            className="card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              marginTop: '0',
              marginBottom: '16px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(56, 189, 248, 0.06) 100%)',
              borderColor: 'rgba(16, 185, 129, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '2.2rem', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.15))' }}>
                {familiar.stage === 'hatchling' ? '🐣' : familiar.stage === 'fledgling' ? '🕊️' : '🦅'}
              </span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <strong style={{ fontSize: '0.98rem' }}>{familiar.name}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                    Lv. {familiar.level} • {familiar.dominantAspect}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '2px' }}>
                🔮 {language === 'th' ? 'พลังปราณ' : 'Prana'}: <strong style={{ color: 'var(--accent)' }}>{familiar.prana}/{familiar.maxPrana}</strong> •{' '}
                  {familiar.state === 'idle' ? (language === 'th' ? '💖 สดใสพร้อมเคียงข้าง' : '💖 Here by your side') : (language === 'th' ? '🗺️ กำลังออกสำรวจ' : '🗺️ Exploring')}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={handlePet}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                title={language === 'th' ? 'ลูบหัวเพื่อมอบความอบอุ่นและฟื้นฟูปราณ' : 'Pet your companion to restore Prana'}
              >
                💖 {language === 'th' ? 'ลูบหัว' : 'Pet'}
              </button>
              <button
                type="button"
                onClick={() => setView('sanctuary')}
                className="primary"
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                Sanctuary ➔
              </button>
            </div>
          </div>

          {/* Active Guided Routine Launcher */}
          {!viewArchived && offset === 0 && (
            <div style={{ marginBottom: '16px' }}>
              <RoutineLauncherCard onSessionComplete={handleRoutineSessionComplete} />
            </div>
          )}

          {/* Elastic Habit 3x3 Matrix Card */}
          {!viewArchived && offset === 0 && (
            <div style={{ marginBottom: '16px' }}>
              <ElasticHabitCard onCheckinSuccess={handleElasticCheckinSuccess} />
            </div>
          )}

          {/* Synaptic Habit Stacking & Behavioral Domino Card */}
          {!viewArchived && offset === 0 && (
            <div style={{ marginBottom: '16px' }}>
              <SynapticStackCard onCascadeReward={handleCascadeReward} />
            </div>
          )}

          {/* Diurnal Time-of-Day Segment Filter Tabs */}
          {!viewArchived && (
            <div className="diurnal-tabs" role="tablist" aria-label={language === 'th' ? 'กรองช่วงเวลาของวัน' : 'Filter by time of day'}>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'all' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('all')}
              >
                🌟 {language === 'th' ? 'ทั้งหมด' : 'All'} ({dueRows.length})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'morning' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('morning')}
              >
                🌅 {language === 'th' ? 'ตอนเช้า' : 'Morning'} ({morningCount})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'afternoon' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('afternoon')}
              >
                ☀️ {language === 'th' ? 'ตอนบ่าย' : 'Afternoon'} ({afternoonCount})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'evening' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('evening')}
              >
                🌙 {language === 'th' ? 'ตอนค่ำ' : 'Evening'} ({eveningCount})
              </button>
              {supplementRows.length > 0 && (
                <button
                  type="button"
                  className={`diurnal-tab ${diurnalFilter === 'supplements' ? 'active' : ''}`}
                  onClick={() => setDiurnalFilter('supplements')}
                >
                  💊 {language === 'th' ? 'อาหารเสริม' : 'Supplements'} ({supplementRows.length})
                </button>
              )}
            </div>
          )}

          {archivedHabits.length > 0 && (
            <div className="view-toggle">
              <button
                type="button"
                className={!viewArchived ? 'active' : ''}
                onClick={() => setViewArchived(false)}
              >
                {language === 'th' ? 'นิสัยที่ใช้อยู่' : 'Active habits'} ({activeHabits.length})
              </button>
              <button
                type="button"
                className={viewArchived ? 'active' : ''}
                onClick={() => setViewArchived(true)}
              >
                {language === 'th' ? 'เก็บถาวร' : 'Archived'} ({archivedHabits.length})
              </button>
            </div>
          )}
          {!viewArchived && activeHabits.length > 1 && <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px 0' }}>
            <button type="button" onClick={() => setReorderOpen(true)} aria-haspopup="dialog">↕️ {language === 'th' ? 'จัดเรียงนิสัย' : 'Reorder habits'}</button>
          </div>}

          {error && <p className="error">{error}</p>}

          {loaded && displayedHabits.length === 0 ? (
            <div className="card empty">
              <p>{viewArchived ? (language === 'th' ? 'ยังไม่มีนิสัยที่เก็บถาวร' : 'No archived habits yet.') : (language === 'th' ? 'ยังไม่มีนิสัยที่คุณติดตาม' : 'You are not tracking any habits yet.')}</p>
              {!viewArchived && (
                <button className="primary" onClick={onAdd}>
                  {language === 'th' ? '+ เพิ่มนิสัยข้อแรกของคุณ' : '+ Add your first habit'}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Supplements Section if filtered or viewing all */}
              {(diurnalFilter === 'all' || diurnalFilter === 'supplements') && supplementRows.length > 0 && (
                <details className="card" open={diurnalFilter === 'supplements'}>
                  <summary style={{ fontSize: '0.95rem', fontWeight: 700 }}>
                    💊 อาหารเสริมและวิตามิน · {supplementRows.filter((row) => row.summary.due && row.summary.done).length}/
                    {supplementRows.filter((row) => row.summary.due).length} วันนี้
                  </summary>
                  <ul className="rows" style={{ marginTop: '12px' }}>{supplementRows.map(renderRow)}</ul>
                </details>
              )}

              {date === today && perfectDayComplete && perfectDayCelebration === today && <PerfectDayBanner onDismiss={dismissPerfectDayCelebration} />}

              {/* Habit Rows */}
              {diurnalFilter !== 'supplements' && (
                <ul className="rows">{filteredDueRows.map(renderRow)}</ul>
              )}

              {/* Other/Not today section */}
              {diurnalFilter === 'all' && otherRows.length > 0 && (
                <details style={{ marginTop: '20px' }}>
                  <summary style={{ color: 'var(--muted)', fontWeight: 600 }}>
                    ไม่ใช่วันนี้ ({otherRows.length})
                  </summary>
                  <ul className="rows" style={{ marginTop: '10px' }}>{otherRows.map(renderRow)}</ul>
                </details>
              )}
            </>
          )}

          {/* Selected Habit Heatmap */}
          {selected && !detailHabit && (
            <section className="card" style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                  {selected.icon} {selected.name}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
                  สถิติความสม่ำเสมอ (Heatmap)
                </span>
              </div>
              <Heatmap cells={cells} hue={selected.color} />
            </section>
          )}

          {/* Habit Detail Modal */}
          {detailHabit && (
            <HabitDetailModal
              habit={detailHabit}
              logs={logs[detailHabit.id] ?? []}
              today={today}
              selectedDate={date}
              onClose={() => { setDetailHabit(null); setDeletePromptHabitId(null); }}
              onEdit={(h) => {
                setDetailHabit(null);
                setDeletePromptHabitId(null);
                onEdit?.(h);
              }}
              onToggle={(note) =>
                run(() => {
                  const summary = summarize(detailHabit, logs[detailHabit.id] ?? [], date, today);
                  if (detailHabit.quit) {
                    return summary.done
                      ? relapse(repo, detailHabit, date, today, note)
                      : clearRelapse(repo, detailHabit, date);
                  }
                  return summary.done
                    ? clearDay(repo, detailHabit, date)
                    : rewardedCheckIn(detailHabit, note);
                })
              }
              onPlus={(note) => run(() => rewardedCheckIn(detailHabit, note))}
              onTimerLog={(minutes) => run(() => rewardedCheckIn(detailHabit, undefined, minutes))}
              onMinus={() => run(() => undoCheckIn(repo, detailHabit, date))}
              onSkip={(note) => run(() => skipDay(repo, detailHabit, date, today, note))}
              onFreeze={(note) => run(() => freezeDay(repo, detailHabit, date, today, note))}
              onClearExcused={() => run(() => removeExcusedDay(repo, detailHabit, date))}
              onArchive={() =>
                run(async () => {
                  if (detailHabit.archivedAt) await repo.unarchiveHabit(detailHabit.id);
                  else await repo.archiveHabit(detailHabit.id);
                  setDetailHabit(null);
                })
              }
              onPin={() => run(async () => {
                const updated = detailHabit.pinnedAt
                  ? await repo.unpinHabit(detailHabit.id)
                  : await repo.pinHabit(detailHabit.id);
                setDetailHabit(updated);
              })}
              onDelete={() =>
                run(async () => {
                  await repo.removeHabit(detailHabit.id);
                  setUndoHabit({ id: detailHabit.id, name: detailHabit.name });
                  setDetailHabit(null);
                  setDeletePromptHabitId(null);
                })
              }
              confirmDeleteOnOpen={deletePromptHabitId === detailHabit.id}
            />
          )}
          {reminderHabit && (
            <ReminderSettingsDialog
              habit={reminderHabit}
              language={language}
              suggestedTime={suggestedReminderTime(logs[reminderHabit.id] ?? [], reminderHabit.reminderTime)}
              onClose={() => setReminderHabit(null)}
              onSave={(times) => void run(async () => {
                await repo.updateHabit(reminderHabit.id, {
                  reminderTimes: times,
                  reminderTime: times[0] ?? undefined,
                });
                setReminderHabit(null);
              })}
            />
          )}
        </>
      )}
    </>
  );
}
