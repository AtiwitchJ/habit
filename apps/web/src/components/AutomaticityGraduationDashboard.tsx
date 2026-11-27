import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type AutomaticityTrajectory,
  type SRBAIEvaluation,
  type SRBAIResponses,
  type HabitComplexity,
  type SpotCheckResponse,
  calculateSRBAIScore,
  computeAutomaticityTrajectory,
  calculateCognitiveBandwidth,
  generateGraduationPerks,
  graduateHabit,
  evaluateSpotCheckPulse,
  getPrebuiltAutomaticityPresets,
  STAGE_COGNITIVE_COSTS,
} from '@habit/core/automaticityGraduation';

const STORAGE_TRAJECTORIES_KEY = 'habit_automaticity_trajectories_v1';
const STORAGE_EVALS_KEY = 'habit_srbai_evaluations_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onAwardPrana?: (amount: number) => void;
}

const COMPLEXITY_MAP: Record<HabitComplexity, { labelTh: string; color: string; badge: string }> = {
  micro: { labelTh: 'นิสัยจุลภาค (Micro ~28 วัน)', color: 'text-emerald-400', badge: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' },
  moderate: { labelTh: 'นิสัยปานกลาง (Moderate ~66 วัน)', color: 'text-cyan-400', badge: 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300' },
  complex: { labelTh: 'นิสัยซับซ้อน (Complex ~84 วัน)', color: 'text-purple-400', badge: 'bg-purple-950/60 border-purple-500/40 text-purple-300' },
};

const STAGE_MAP: Record<
  string,
  { labelTh: string; color: string; badge: string; desc: string; icon: string }
> = {
  initiation: {
    labelTh: 'ขั้นเริ่มต้น (Initiation)',
    color: 'text-amber-400',
    badge: 'bg-amber-950/50 border-amber-500/40 text-amber-300',
    desc: 'ใช้พลังใจสมองส่วนหน้าสูง (1.0 Slot) เน้นสร้างความสม่ำเสมอของสิ่งเร้า',
    icon: '🌱',
  },
  consolidation: {
    labelTh: 'ขั้นหล่อหลอม (Consolidation)',
    color: 'text-blue-400',
    badge: 'bg-blue-950/50 border-blue-500/40 text-blue-300',
    desc: 'วงจรประสาทเริ่มคงที่ (0.6 Slot) พลังใจที่ใช้เริ่มลดลงครึ่งหนึ่ง',
    icon: '⚡',
  },
  internalization: {
    labelTh: 'ขั้นซึมลึก (Internalization)',
    color: 'text-indigo-400',
    badge: 'bg-indigo-950/50 border-indigo-500/40 text-indigo-300',
    desc: 'ใกล้ถึงจุดเสถียร (0.3 Slot) ทำได้คล่องแคล่ว แทบไม่ต้องฝืนใจ',
    icon: '🔮',
  },
  graduated: {
    labelTh: 'สำเร็จเป็นอัตโนมัติ (Graduated)',
    color: 'text-emerald-400',
    badge: 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200',
    desc: 'ทำงานอัตโนมัติผ่าน Basal Ganglia (0.0 Slot) ประหยัดพลังใจ 100%',
    icon: '🎓',
  },
};

export const AutomaticityGraduationDashboard: React.FC<Props> = ({
  habits,
  today,
  onAwardPrana,
}) => {
  const [trajectoriesMap, setTrajectoriesMap] = useState<Record<string, AutomaticityTrajectory>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TRAJECTORIES_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [evaluationsMap, setEvaluationsMap] = useState<Record<string, SRBAIEvaluation[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_EVALS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Modal states
  const [surveyHabit, setSurveyHabit] = useState<HabitRecord | null>(null);
  const [surveyScores, setSurveyScores] = useState<SRBAIResponses>({
    automatic: 5,
    withoutConsciousMemory: 5,
    withoutThinking: 4,
    beforeRealizing: 4,
  });
  const [spotCheckModalHabit, setSpotCheckModalHabit] = useState<AutomaticityTrajectory | null>(null);
  const [graduationModalData, setGraduationModalData] = useState<{
    habitName: string;
    complexity: HabitComplexity;
    glyphName: string;
    passivePrana: number;
  } | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Sync and generate trajectories for current habits
  const activeTrajectories = useMemo(() => {
    return habits.map((habit) => {
      const existing = trajectoriesMap[habit.id];
      const evals = evaluationsMap[habit.id] || [];

      // Infer complexity from name / tags or default to moderate
      let complexity: HabitComplexity = 'moderate';
      const titleLower = habit.name.toLowerCase();
      if (titleLower.includes('น้ำ') || titleLower.includes('วิตามิน') || titleLower.includes('ยืด') || titleLower.includes('ฟัน')) {
        complexity = 'micro';
      } else if (titleLower.includes('เวท') || titleLower.includes('วิ่ง') || titleLower.includes('โค้ด') || titleLower.includes('โปรเจกต์')) {
        complexity = 'complex';
      }

      // If existing trajectory, re-evaluate with current habit streak
      if (existing) {
        return computeAutomaticityTrajectory(
          habit.id,
          habit.name,
          existing.complexity,
          existing.daysTracked || 14,
          existing.consecutiveStreak || 7,
          evals,
          existing.stage === 'graduated',
          existing.graduatedAt,
          existing.glyphName,
          existing.lastSpotCheckedAt,
          existing.maintenanceHealth,
          existing.totalSpotChecksPassed
        );
      }

      // Initial synthetic trajectory
      return computeAutomaticityTrajectory(
        habit.id,
        habit.name,
        complexity,
        14,
        7,
        evals
      );
    });
  }, [habits, trajectoriesMap, evaluationsMap]);

  // Cognitive bandwidth calculation
  const bandwidth = useMemo(() => {
    return calculateCognitiveBandwidth(activeTrajectories);
  }, [activeTrajectories]);

  // Partition habits: Formative vs Graduated
  const formativeHabits = useMemo(() => {
    return activeTrajectories.filter((t) => t.stage !== 'graduated');
  }, [activeTrajectories]);

  const graduatedHabits = useMemo(() => {
    return activeTrajectories.filter((t) => t.stage === 'graduated');
  }, [activeTrajectories]);

  // Persist trajectories when updated
  const saveTrajectory = (updated: AutomaticityTrajectory) => {
    setTrajectoriesMap((prev) => {
      const next = { ...prev, [updated.habitId]: updated };
      try {
        localStorage.setItem(STORAGE_TRAJECTORIES_KEY, JSON.stringify(next));
      } catch (err) {
        console.error('Failed to save trajectory', err);
      }
      return next;
    });
  };

  const handleOpenSurvey = (habit: HabitRecord) => {
    setSurveyHabit(habit);
    setSurveyScores({
      automatic: 5,
      withoutConsciousMemory: 5,
      withoutThinking: 4,
      beforeRealizing: 4,
    });
  };

  const handleSubmitSurvey = () => {
    if (!surveyHabit) return;

    const score = calculateSRBAIScore(surveyScores);
    const newEval: SRBAIEvaluation = {
      id: 'eval_' + Date.now(),
      habitId: surveyHabit.id,
      evaluatedAt: new Date().toISOString(),
      ...surveyScores,
      compositeScore: score,
      consistencyRating: 0.9,
    };

    const nextEvals = [...(evaluationsMap[surveyHabit.id] || []), newEval];
    setEvaluationsMap((prev) => {
      const updated = { ...prev, [surveyHabit.id]: nextEvals };
      try {
        localStorage.setItem(STORAGE_EVALS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });

    const currentT = activeTrajectories.find((t) => t.habitId === surveyHabit.id);
    if (currentT) {
      const recomputed = computeAutomaticityTrajectory(
        currentT.habitId,
        currentT.habitName,
        currentT.complexity,
        currentT.daysTracked + 3,
        currentT.consecutiveStreak + 1,
        nextEvals,
        currentT.stage === 'graduated',
        currentT.graduatedAt,
        currentT.glyphName
      );
      saveTrajectory(recomputed);
    }

    setSurveyHabit(null);
    setNotification(`บันทึกผลการประเมิน SRBAI สำเร็จ! คะแนนความเป็นอัตโนมัติ: ${score}%`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleGraduate = (trajectory: AutomaticityTrajectory) => {
    const graduated = graduateHabit(trajectory);
    saveTrajectory(graduated);

    const perks = generateGraduationPerks(trajectory.habitName, trajectory.complexity);
    setGraduationModalData({
      habitName: trajectory.habitName,
      complexity: trajectory.complexity,
      glyphName: perks.glyphName,
      passivePrana: perks.passivePranaPerDay,
    });

    if (onAwardPrana) {
      onAwardPrana(50); // Big one-time milestone burst
    }
  };

  const handleSpotCheckResponse = (response: SpotCheckResponse) => {
    if (!spotCheckModalHabit) return;
    const result = evaluateSpotCheckPulse(spotCheckModalHabit, response);
    saveTrajectory(result.updatedTrajectory);

    if (onAwardPrana && result.pranaAwarded > 0) {
      onAwardPrana(result.pranaAwarded);
    }

    setSpotCheckModalHabit(null);
    setNotification(result.messageTh);
    setTimeout(() => setNotification(null), 5000);
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Toast Notification */}
      {notification && (
        <div className="p-3 bg-emerald-900/90 border border-emerald-500 rounded-xl text-emerald-200 text-sm shadow-lg flex items-center justify-between animate-fade-in">
          <span>{notification}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-emerald-400 hover:text-white ml-2 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-cyan-950 border border-indigo-700/40 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">🎓</span>
              <h2 className="text-xl font-bold text-white tracking-wide">
                ระบบสำเร็จนิสัยสู่อัตโนมัติ & จัดการพลังใจ (Automaticity Graduation Engine)
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              อ้างอิงงานวิจัยระดับโลก Dr. Phillippa Lally (UCL) & Benjamin Gardner (SRBAI) — เมื่อนิสัยหยั่งรากลึกเข้าสู่ Basal Ganglia นิสัยจะถูกปลดออกจากเช็กลิสต์ประจำวัน ย้ายเข้าสู่ Autopilot Vault เพื่อคืนพลังใจ (Cognitive Bandwidth) ให้สมองพร้อมโฟกัสเป้าหมายใหม่
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/20 border border-indigo-400/40 text-indigo-300">
              Sprint 42 Benchmark
            </span>
          </div>
        </div>
      </div>

      {/* Cognitive Bandwidth Working Memory Meter (Miller's Law) */}
      <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧠</span>
            <h3 className="text-sm font-semibold text-slate-200">
              มาตรวัดพลังใจและความจำใช้งาน (Prefrontal Cognitive Bandwidth)
            </h3>
          </div>
          <span
            className={`text-xs px-2.5 py-1 rounded-full border font-medium ${
              bandwidth.alertLevel === 'optimal'
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                : bandwidth.alertLevel === 'moderate'
                ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
            }`}
          >
            {bandwidth.alertLevel === 'optimal'
              ? 'สถานะ: สมดุลดีเยี่ยม'
              : bandwidth.alertLevel === 'moderate'
              ? 'สถานะ: เริ่มหนาแน่น'
              : 'สถานะ: พลังใจล้นเกินเกณฑ์ (Overloaded)'}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-700/60 mb-2">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              bandwidth.alertLevel === 'optimal'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : bandwidth.alertLevel === 'moderate'
                ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                : 'bg-gradient-to-r from-rose-500 to-red-600'
            }`}
            style={{ width: `${Math.min(100, bandwidth.utilizationPct)}%` }}
          />
        </div>

        <div className="flex flex-wrap justify-between text-xs text-slate-400 gap-2">
          <span>
            สล็อตที่ใช้: <strong className="text-white">{bandwidth.usedSlots}</strong> / {bandwidth.totalCapacity} สล็อต (สร้างนิสัยใหม่: {bandwidth.activeFormativeCount} รายการ)
          </span>
          <span>
            สล็อตว่างคงเหลือ: <strong className="text-emerald-400">{bandwidth.availableSlots}</strong> สล็อต
          </span>
          <span>
            นิสัยที่สำเร็จอัตโนมัติแล้ว: <strong className="text-indigo-400">{bandwidth.graduatedAutopilotCount}</strong> รายการ
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-300 bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/40">
          💡 <strong>คำแนะนำเชิงจิตวิทยา:</strong> {bandwidth.recommendationTh}
        </p>
      </div>

      {/* SECTION 1: Autopilot Hall of Mastery (Graduated Fleet) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏛️</span>
            <h3 className="text-base font-bold text-white">
              หอเกียรติยศนิสัยอัตโนมัติ (Autopilot Hall of Mastery)
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 border border-indigo-500/30">
              {graduatedHabits.length} รายการ
            </span>
          </div>
          <span className="text-xs text-slate-400">
            ไม่ต้องเช็กชื่อทุกวัน • รันอัตโนมัติ 100%
          </span>
        </div>

        {graduatedHabits.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 text-center">
            <span className="text-3xl block mb-2 opacity-60">🔮</span>
            <p className="text-sm text-slate-400">ยังไม่มีนิสัยที่สำเร็จระดับอัตโนมัติ</p>
            <p className="text-xs text-slate-500 mt-1">
              เมื่อคุณสร้างนิสัยติดต่อกันจนคะแนน SRBAI เกิน 78% และทำต่อเนื่องเกิน 21 วัน นิสัยจะปลดล็อกปุ่มสำเร็จนิสัยอัตโนมัติที่นี่
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {graduatedHabits.map((traj) => (
              <div
                key={traj.habitId}
                className="p-4 rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950/30 to-slate-900 border border-indigo-500/40 shadow-lg relative overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-medium">
                      {traj.glyphName || 'Glyph of Autonomic Flow'}
                    </span>
                    <h4 className="text-base font-bold text-white mt-1.5">{traj.habitName}</h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-emerald-400 font-bold block">
                      +{traj.passivePranaBonus} Prana/วัน
                    </span>
                    <span className="text-[10px] text-slate-400">พลังใจ: 0.0 Slot</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-300 my-3">
                  <div>
                    <span className="text-slate-500 block text-[10px]">ความชำนาญ</span>
                    <strong className="text-white">{traj.currentAutomaticityScore}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">สถานะการตรวจย้ำ</span>
                    <span
                      className={`font-semibold ${
                        traj.maintenanceHealth === 'pristine'
                          ? 'text-emerald-400'
                          : traj.maintenanceHealth === 'slipping'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {traj.maintenanceHealth === 'pristine'
                        ? 'บริสุทธิ์ (Pristine)'
                        : traj.maintenanceHealth === 'slipping'
                        ? 'มีสะดุดเล็กน้อย'
                        : 'ต้องการกระตุ้น'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">รอบตรวจถัดไป</span>
                    <span className="text-slate-300">{traj.nextSpotCheckDueAt || 'อีก 14 วัน'}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-[11px] text-slate-400">
                    ตรวจผ่านแล้ว {traj.totalSpotChecksPassed} รอบ
                  </span>
                  <button
                    type="button"
                    onClick={() => setSpotCheckModalHabit(traj)}
                    className="px-3 py-1 bg-indigo-600/80 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors shadow"
                  >
                    🔍 สุ่มตรวจความคล่องตัว (Spot Check)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: Formative Habits Trajectory Fleet */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🚀</span>
            <h3 className="text-base font-bold text-white">
              วิถีการสร้างนิสัยที่กำลังฟอร์มตัว (Formative Trajectory Fleet)
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {formativeHabits.length} รายการ
            </span>
          </div>
          <span className="text-xs text-slate-400">
            กราฟจำลองการอิ่มตัวของระบบประสาท Lally Asymptote
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {formativeHabits.map((traj) => {
            const stageMeta = STAGE_MAP[traj.stage] || STAGE_MAP.initiation;
            const complexityMeta = COMPLEXITY_MAP[traj.complexity];
            const originalHabit = habits.find((h) => h.id === traj.habitId);

            return (
              <div
                key={traj.habitId}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{stageMeta.icon}</span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{traj.habitName}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${stageMeta.badge}`}>
                          {stageMeta.labelTh}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${complexityMeta.badge}`}>
                          {complexityMeta.labelTh}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">พลังใจที่ใช้</span>
                      <strong className="text-amber-400 text-sm">
                        {traj.cognitiveSlotCost.toFixed(1)} Slot
                      </strong>
                    </div>
                    {traj.isEligibleForGraduation && (
                      <button
                        type="button"
                        onClick={() => handleGraduate(traj)}
                        className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-lg text-xs font-bold shadow-lg animate-pulse"
                      >
                        🎓 สำเร็จสู่อัตโนมัติ!
                      </button>
                    )}
                  </div>
                </div>

                {/* Automaticity Score Bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">
                      คะแนนความเป็นอัตโนมัติ (SRBAI):{' '}
                      <strong className="text-white">{traj.currentAutomaticityScore}%</strong>
                    </span>
                    <span className="text-slate-400">
                      เป้าหมายสำเร็จอัตโนมัติ: <strong>78%+</strong> (อีกประมาณ {traj.daysRemainingToGraduation} วัน)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700/50">
                    <div
                      className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, traj.currentAutomaticityScore)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                  <span>
                    ทำต่อเนื่องแล้ว: <strong className="text-slate-200">{traj.consecutiveStreak} วัน</strong> (สะสม {traj.daysTracked} วัน)
                  </span>
                  <div className="flex items-center gap-2">
                    {originalHabit && (
                      <button
                        type="button"
                        onClick={() => handleOpenSurvey(originalHabit)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 text-xs transition-colors flex items-center gap-1"
                      >
                        <span>📝</span>
                        <span>ทำแบบประเมิน SRBAI (4 ข้อ)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: SRBAI Questionnaire */}
      {surveyHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📝</span>
                <h3 className="text-base font-bold text-white">
                  แบบประเมินความอัตโนมัติ SRBAI: {surveyHabit.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSurveyHabit(null)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4 bg-slate-800/70 p-3 rounded-lg border border-slate-700">
              แบบประเมิน 4 ข้อมาตรฐานสากล (Gardner et al., 2012) ให้คะแนน 1 (ไม่เห็นด้วยอย่างยิ่ง) ถึง 7 (เห็นด้วยอย่างยิ่ง) เพื่อวัดระดับการสั่งการจากสมองส่วน Basal Ganglia
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-200 font-medium block mb-1">
                  1. พฤติกรรมนี้เป็นสิ่งที่ฉันทำ <strong>"โดยอัตโนมัติ"</strong> (1-7): {surveyScores.automatic}
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={surveyScores.automatic}
                  onChange={(e) => setSurveyScores({ ...surveyScores, automatic: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-200 font-medium block mb-1">
                  2. พฤติกรรมนี้ฉันทำได้โดย <strong>"แทบไม่ต้องคอยเตือนสติตัวเอง"</strong> (1-7): {surveyScores.withoutConsciousMemory}
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={surveyScores.withoutConsciousMemory}
                  onChange={(e) => setSurveyScores({ ...surveyScores, withoutConsciousMemory: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-200 font-medium block mb-1">
                  3. พฤติกรรมนี้ฉันทำ <strong>"โดยไม่ต้องใคร่ครวญหรือคิดหนัก"</strong> (1-7): {surveyScores.withoutThinking}
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={surveyScores.withoutThinking}
                  onChange={(e) => setSurveyScores({ ...surveyScores, withoutThinking: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-200 font-medium block mb-1">
                  4. ฉันมักจะ <strong>"เริ่มลงมือทำก่อนจะทันรู้ตัวเสียอีก"</strong> (1-7): {surveyScores.beforeRealizing}
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={surveyScores.beforeRealizing}
                  onChange={(e) => setSurveyScores({ ...surveyScores, beforeRealizing: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>

            <div className="mt-5 p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between">
              <span className="text-xs text-indigo-300">คะแนนความเป็นอัตโนมัติคำนวณได้:</span>
              <span className="text-lg font-bold text-emerald-400">
                {calculateSRBAIScore(surveyScores)}%
              </span>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSurveyHabit(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSubmitSurvey}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg"
              >
                บันทึกการประเมิน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Spot Check Maintenance Pulse */}
      {spotCheckModalHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-indigo-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="text-center mb-4">
              <span className="text-4xl block mb-2">🔍</span>
              <h3 className="text-base font-bold text-white">
                สุ่มตรวจความคล่องตัว (Spot Check Pulse)
              </h3>
              <p className="text-xs text-indigo-300 mt-1 font-semibold">
                "{spotCheckModalHabit.habitName}"
              </p>
            </div>

            <p className="text-xs text-slate-300 mb-5 leading-relaxed bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 text-center">
              ในช่วง 2 สัปดาห์ที่ผ่านมา นิสัยนี้ยังคงเกิดขึ้นอย่างลื่นไหลเป็นธรรมชาติในชีวิตประจำวันของคุณหรือไม่?
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleSpotCheckResponse('seamless')}
                className="w-full p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/60 hover:bg-emerald-900/60 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <strong className="text-sm text-emerald-300 block">✨ ลื่นไหล 100% ไม่มีสะดุด</strong>
                  <span className="text-[11px] text-slate-400">เกิดขึ้นอัตโนมัติโดยแทบไม่ต้องคิด</span>
                </div>
                <span className="text-xs text-emerald-400 font-bold">+25 Prana</span>
              </button>

              <button
                type="button"
                onClick={() => handleSpotCheckResponse('occasional_friction')}
                className="w-full p-3 rounded-xl bg-amber-950/60 border border-amber-500/60 hover:bg-amber-900/60 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <strong className="text-sm text-amber-300 block">⚠️ มีสะดุดบ้างเล็กน้อย</strong>
                  <span className="text-[11px] text-slate-400">บริบทหรือตารางเวลาเปลี่ยน แต่ยังทำได้</span>
                </div>
                <span className="text-xs text-amber-400 font-bold">+10 Prana</span>
              </button>

              <button
                type="button"
                onClick={() => handleSpotCheckResponse('relapsing')}
                className="w-full p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 hover:bg-rose-900/60 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <strong className="text-sm text-rose-300 block">🔄 เริ่มหลุดและหยุดทำไป</strong>
                  <span className="text-[11px] text-slate-400">เปิดโหมดจูนเครื่อง 7 วันแบบไร้กังวล</span>
                </div>
                <span className="text-xs text-rose-400 font-bold">Tune-Up</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSpotCheckModalHabit(null)}
              className="mt-4 w-full py-2 text-slate-400 hover:text-white text-xs font-medium"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: Graduation Celebration Modal */}
      {graduationModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 border-2 border-emerald-400/80 rounded-3xl max-w-md w-full p-7 text-center shadow-2xl relative">
            <span className="text-5xl block mb-3 animate-bounce">🎓✨</span>
            <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">
              Habit Graduation Ceremony
            </span>
            <h3 className="text-xl font-extrabold text-white mt-1 mb-2">
              ยินดีด้วย! คุณสำเร็จนิสัยสู่อัตโนมัติแล้ว
            </h3>
            <p className="text-sm font-semibold text-indigo-300 mb-4">
              "{graduationModalData.habitName}"
            </p>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-indigo-500/40 text-left space-y-2 mb-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">ตราสัญลักษณ์ที่ได้รับ:</span>
                <strong className="text-emerald-300 font-bold">
                  {graduationModalData.glyphName}
                </strong>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">พลังใจที่ปลดล็อก:</span>
                <strong className="text-cyan-300 font-bold">+1.0 Bandwidth Slot</strong>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">โบนัสสถิตรายวัน:</span>
                <strong className="text-amber-400 font-bold">
                  +{graduationModalData.passivePrana} Prana/วัน
                </strong>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              นิสัยนี้ถูกส่งต่อไปยังสมองส่วนลึกเรียบร้อยแล้ว ระบบจะนำออกจากเช็กลิสต์ประจำวันเพื่อไม่ให้รกสายตา และจะช่วยตรวจทานให้คุณทุกๆ 14 วัน
            </p>

            <button
              type="button"
              onClick={() => setGraduationModalData(null)}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl text-sm shadow-xl transition-all"
            >
              รับพลังใจและปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
