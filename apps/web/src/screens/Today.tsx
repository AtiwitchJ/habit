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
import { applyXp, createDefaultPlayerProfile } from '@habit/core/gamification';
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
import type { DominoCascadeResult } from '@habit/core/habitStacking';
import { repo } from '../repo-local.ts';

const FAMILIAR_KEY = 'habit_anima_familiar_v1';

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
  onAdd,
  onEdit,
}: {
  today: LogicalDate;
  onAdd(): void;
  onEdit?(habit: HabitRecord): void;
}) {
  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [logs, setLogs] = useState<Record<string, LogRecord[]>>({});
  const [rewards, setRewards] = useState<{ xp: number; gold: number }[]>([]);
  const [rewardMessage, setRewardMessage] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailHabit, setDetailHabit] = useState<HabitRecord | null>(null);
  const [viewArchived, setViewArchived] = useState(false);
  const [view, setView] = useState<'habits' | 'stack_dag' | 'autonomic_governor' | 'cognitive_reframing' | 'future_thinking' | 'somato_regulation' | 'spaced_maintenance' | 'implementation_intentions' | 'virtual_body_doubling' | 'dopamine_baseline' | 'friction_inversion' | 'ultradian_rhythm' | 'psychological_flexibility' | 'allostatic_load' | 'ofc_reward_value' | 'striatal_chunking' | 'memory_reconsolidation' | 'phasic_dopamine' | 'somatic_marker' | 'everyday' | 'ecology' | 'circuit_breaker' | 'identity' | 'woop' | 'temptation' | 'automaticity' | 'skill_tree' | 'barometer' | 'flow' | 'shield' | 'ambient' | 'journey' | 'duo' | 'telemetry' | 'chrono' | 'prosthesis' | 'arboretum' | 'sanctuary' | 'journal' | 'calendar' | 'tasks'>('habits');
  const [journalHabit, setJournalHabit] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [diurnalFilter, setDiurnalFilter] = useState<DiurnalSlot>('all');
  const [familiar, setFamiliar] = useState<AnimaFamiliar>(loadStoredFamiliar);

  const running = useRef(false);
  const date = addDays(today, -offset);

  const reload = useCallback(async () => {
    const list = await repo.listHabits();
    const entries = await Promise.all(list.map(async (habit) => [habit.id, await repo.listLogs(habit.id)] as const));
    setHabits(list);
    setLogs(Object.fromEntries(entries));
    setRewards(await repo.listRewards());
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

  const rewardedCheckIn = async (habit: HabitRecord, note?: string, amount?: number) => {
    const reward = await checkInWithReward(repo, habit, date, today, new Date(), note, amount);
    if (reward) {
      setRewardMessage(`✨ ได้รับ ${reward.xp} XP และ 🪙 ${reward.gold} Gold!`);
      setFamiliar((prev) => {
        const next = {
          ...prev,
          prana: Math.min(prev.maxPrana, prev.prana + 15),
        };
        saveStoredFamiliar(next);
        return next;
      });
    }
  };

  const handlePet = () => {
    const res = petFamiliar(familiar);
    setFamiliar(res.updatedFamiliar);
    saveStoredFamiliar(res.updatedFamiliar);
    setRewardMessage(res.result.message);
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
      for (const c of checkins) {
        const habit = habits.find((h) => h.id === c.habitId);
        if (habit) {
          await checkInWithReward(repo, habit, date, today, new Date(), 'Routine Flow Complete', c.value);
        }
      }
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

  const totalXp = rewards.reduce((sum, reward) => sum + reward.xp, 0);
  const totalGold = rewards.reduce((sum, reward) => sum + reward.gold, 0);
  const player = { ...applyXp(createDefaultPlayerProfile('local-player'), totalXp).updatedPlayer, gold: totalGold };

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

    return (
      <HabitRow
        key={habit.id}
        habit={habit}
        summary={summary}
        canEdit={canLog(habit, date, today)}
        selected={habit.id === selected?.id}
        isSkipped={isSkipped}
        isFrozen={isFrozen}
        onSelect={() => setSelectedId(habit.id)}
        onOpenDetail={() => setDetailHabit(habit)}
        onToggle={() => run(() => (habit.quit
          ? (summary.done ? relapse(repo, habit, date, today) : clearRelapse(repo, habit, date))
          : summary.done ? clearDay(repo, habit, date) : rewardedCheckIn(habit)))}
        onPlus={() => run(() => rewardedCheckIn(habit))}
        onMinus={() => run(() => undoCheckIn(repo, habit, date))}
      />
    );
  };

  return (
    <>
      <PlayerHud player={player} />

      {rewardMessage && (
        <div
          role="status"
          aria-live="polite"
          style={{
            margin: '12px 0',
            padding: '10px 16px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, var(--accent) 0%, #059669 100%)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 16px var(--accent-glow)',
            animation: 'springPop 0.3s ease',
          }}
        >
          <span>{rewardMessage}</span>
          <button
            type="button"
            onClick={() => setRewardMessage('')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              padding: '0 4px',
              fontSize: '1rem',
              cursor: 'pointer',
              boxShadow: 'none',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Tab Navigation */}
      <nav className="view-toggle" aria-label="Habit views" style={{ marginTop: '14px', marginBottom: '14px' }}>
        <button
          type="button"
          className={view === 'habits' ? 'active' : ''}
          aria-pressed={view === 'habits'}
          onClick={() => setView('habits')}
        >
          ⚡ นิสัย (Habits)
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

      {view === 'everyday' ? (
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
              await run(() => rewardedCheckIn(h));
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
              await run(() => rewardedCheckIn(h));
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
              await run(() => rewardedCheckIn(h));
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
              await run(() => rewardedCheckIn(h));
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
            <p>No notes yet. Add a note in a habit's details when checking in.</p>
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
            <button aria-label="Previous day" disabled={offset >= RETRO_DAYS} onClick={() => setOffset(offset + 1)}>
              ‹
            </button>
            <strong>{offset === 0 ? `วันนี้ · ${date}` : date}</strong>
            <button aria-label="Next day" disabled={offset === 0} onClick={() => setOffset(offset - 1)}>
              ›
            </button>
            <button className="primary" onClick={onAdd}>
              + เพิ่มนิสัย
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
                  ? '🎉 ครบถ้วนทุกเป้าหมาย!'
                  : completionPct >= 50
                  ? '🔥 โมเมนตัมกำลังพุ่งแรง!'
                  : completionPct > 0
                  ? '🌱 เริ่มต้นวันได้อย่างยอดเยี่ยม'
                  : '☀️ พร้อมพิชิตเป้าหมายวันนี้หรือยัง?'}
              </div>
              <div className="momentum-desc">
                ทำสำเร็จไปแล้ว {completedDueCount} จาก {totalDueCount} นิสัย
              </div>
              <div className="momentum-badges">
                <span className="momentum-badge">
                  {completedDueCount === totalDueCount && totalDueCount > 0 ? '✨ สมบูรณ์แบบ 100%' : `🎯 เหลืออีก ${totalDueCount - completedDueCount} ข้อ`}
                </span>
                <span className="momentum-badge" style={{ background: 'var(--sun-soft)', color: 'var(--warn-text)' }}>
                  🔮 ปราณสหาย +{completedDueCount * 15}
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
                  🔮 พลังปราณ: <strong style={{ color: 'var(--accent)' }}>{familiar.prana}/{familiar.maxPrana}</strong> •{' '}
                  {familiar.state === 'idle' ? '💖 สดใสพร้อมเคียงข้าง' : '🗺️ กำลังออกสำรวจ'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={handlePet}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                title="ลูบหัวเพื่อมอบความอบอุ่นและฟื้นฟูปราณ"
              >
                💖 ลูบหัว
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
            <div className="diurnal-tabs" role="tablist" aria-label="กรองช่วงเวลาของวัน">
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'all' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('all')}
              >
                🌟 ทั้งหมด ({dueRows.length})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'morning' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('morning')}
              >
                🌅 ตอนเช้า ({morningCount})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'afternoon' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('afternoon')}
              >
                ☀️ ตอนบ่าย ({afternoonCount})
              </button>
              <button
                type="button"
                className={`diurnal-tab ${diurnalFilter === 'evening' ? 'active' : ''}`}
                onClick={() => setDiurnalFilter('evening')}
              >
                🌙 ตอนค่ำ ({eveningCount})
              </button>
              {supplementRows.length > 0 && (
                <button
                  type="button"
                  className={`diurnal-tab ${diurnalFilter === 'supplements' ? 'active' : ''}`}
                  onClick={() => setDiurnalFilter('supplements')}
                >
                  💊 อาหารเสริม ({supplementRows.length})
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
                Active habits ({activeHabits.length})
              </button>
              <button
                type="button"
                className={viewArchived ? 'active' : ''}
                onClick={() => setViewArchived(true)}
              >
                Archived ({archivedHabits.length})
              </button>
            </div>
          )}

          {error && <p className="error">{error}</p>}

          {loaded && displayedHabits.length === 0 ? (
            <div className="card empty">
              <p>{viewArchived ? 'No archived habits.' : 'ยังไม่มีนิสัยที่คุณติดตาม'}</p>
              {!viewArchived && (
                <button className="primary" onClick={onAdd}>
                  + เพิ่มนิสัยข้อแรกของคุณ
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

              {/* All Done celebration banner */}
              {dueRows.length > 0 &&
                dueRows.every((row) => row.summary.done) &&
                supplementRows.every((row) => row.summary.done) && (
                  <p className="all-done">🎉 ยอดเยี่ยมมาก! คุณทำนิสัยของวันนี้ครบถ้วนทุกข้อแล้ว</p>
                )}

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
              onClose={() => setDetailHabit(null)}
              onEdit={(h) => {
                setDetailHabit(null);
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
                  await repo.updateHabit(detailHabit.id, {
                    archivedAt: detailHabit.archivedAt ? null : new Date().toISOString(),
                  });
                  setDetailHabit(null);
                })
              }
              onDelete={() =>
                run(async () => {
                  await repo.removeHabit(detailHabit.id);
                  setDetailHabit(null);
                })
              }
            />
          )}
        </>
      )}
    </>
  );
}
