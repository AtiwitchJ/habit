import React, { useState } from 'react';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  evaluateCircuitBreaker,
  type CircuitBreakerEvaluation,
  type FrictionCategory,
} from '@habit/core/relapsePrevention';
import { RelapseCircuitBreakerModal } from './RelapseCircuitBreakerModal';

interface Props {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]> | LogRecord[];
  today: LogicalDate;
  onCheckinMVA?: (habitId: string, mvaTarget: number) => void;
  onSelectHabit?: (habit: HabitRecord) => void;
}

export const CircuitBreakerDashboard: React.FC<Props> = ({
  habits,
  logs,
  today,
  onCheckinMVA,
  onSelectHabit,
}) => {
  const [activeModalHabitId, setActiveModalHabitId] = useState<string | null>(null);

  const getLogsForHabit = (habitId: string): LogRecord[] => {
    if (Array.isArray(logs)) {
      return logs.filter((l) => l.habitId === habitId);
    }
    return logs[habitId] || [];
  };

  // Evaluate circuit breaker state for all active habits
  const evaluations: { habit: HabitRecord; evaluation: CircuitBreakerEvaluation }[] = habits.map(
    (habit) => {
      const habitLogs = getLogsForHabit(habit.id).map((l) => ({
        logicalDate: l.logicalDate,
        kind: l.kind,
        value: l.value,
        occurredAt: l.occurredAt,
        deletedAt: l.deletedAt,
      }));

      const evaluation = evaluateCircuitBreaker(
        habit.id,
        {
          startDate: habit.startDate,
          target: habit.target,
          schedule: habit.schedule,
          quit: habit.quit,
        },
        habitLogs,
        today,
        habit.unit || 'ครั้ง'
      );

      return { habit, evaluation };
    }
  );

  const recoveryCount = evaluations.filter((e) => e.evaluation.state === 'recovery_staged').length;
  const amberCount = evaluations.filter((e) => e.evaluation.state === 'amber_alert').length;
  const resetCount = evaluations.filter((e) => e.evaluation.state === 'compassionate_reset').length;
  const healthyCount = evaluations.filter((e) => e.evaluation.state === 'healthy').length;

  const activeItem = evaluations.find((e) => e.habit.id === activeModalHabitId);

  return (
    <div className="space-y-6">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/50">
          <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
            🟢 สภาพปกติ (Healthy)
          </div>
          <div className="text-2xl font-black text-emerald-950 dark:text-emerald-100 mt-1">
            {healthyCount}
          </div>
          <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
            ความเสี่ยงต่ำ วินัยสม่ำเสมอ
          </div>
        </div>

        <div className="bg-amber-50/70 dark:bg-amber-950/30 p-3.5 rounded-2xl border border-amber-200/60 dark:border-amber-800/50">
          <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
            🟡 เฝ้าระวัง (Amber)
          </div>
          <div className="text-2xl font-black text-amber-950 dark:text-amber-100 mt-1">
            {amberCount}
          </div>
          <div className="text-[10px] text-amber-700/80 dark:text-amber-400 mt-0.5">
            เวลาคลาดเคลื่อน / ใกล้หยุด
          </div>
        </div>

        <div className="bg-orange-50/70 dark:bg-orange-950/30 p-3.5 rounded-2xl border border-orange-200/60 dark:border-orange-800/50">
          <div className="text-[11px] font-bold text-orange-800 dark:text-orange-300 uppercase tracking-wider">
            🛡️ กู้คืน (Recovery)
          </div>
          <div className="text-2xl font-black text-orange-950 dark:text-orange-100 mt-1">
            {recoveryCount}
          </div>
          <div className="text-[10px] text-orange-700/80 dark:text-orange-400 mt-0.5">
            กฎไม่พลาดสองวันติด (MVA)
          </div>
        </div>

        <div className="bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 rounded-2xl border border-indigo-200/60 dark:border-indigo-800/50">
          <div className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider">
            🌱 รีเซ็ตใจ (Reset)
          </div>
          <div className="text-2xl font-black text-indigo-950 dark:text-indigo-100 mt-1">
            {resetCount}
          </div>
          <div className="text-[10px] text-indigo-700/80 dark:text-indigo-400 mt-0.5">
            เริ่มต้นใหม่ไร้ความรู้สึกผิด
          </div>
        </div>
      </div>

      {/* Habit Cards Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
          <span>🛡️ สถานะวงจรตัดตอนความล้มเหลว (Compassionate Circuit Breaker Matrix)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {evaluations.map(({ habit, evaluation }) => {
            const isCritical = evaluation.hazardScore.tier === 'critical';
            const isHigh = evaluation.hazardScore.tier === 'high';
            const isRecovery = evaluation.state === 'recovery_staged';
            const isReset = evaluation.state === 'compassionate_reset';

            return (
              <div
                key={habit.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isReset
                    ? 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : isRecovery
                    ? 'border-orange-300 dark:border-orange-800 bg-orange-50/40 dark:bg-orange-950/20 shadow-sm'
                    : isCritical || isHigh
                    ? 'border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <span className="text-2xl">{habit.icon || '✨'}</span>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                        {habit.name}
                      </h4>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-2 mt-0.5">
                        <span>เป้าหมาย: {habit.target} {habit.unit || 'ครั้ง'}</span>
                        <span>•</span>
                        <span>ช่วงประจำ: {evaluation.entropyProfile.dominantBucket}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isReset
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200'
                        : isRecovery
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200'
                        : isHigh || isCritical
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                    }`}
                  >
                    {isReset
                      ? '🌱 RESET'
                      : isRecovery
                      ? '🛡️ MVA RECOVERY'
                      : isCritical
                      ? '🔴 CRITICAL RISK'
                      : isHigh
                      ? '🟡 HIGH HAZARD'
                      : '🟢 HEALTHY'}
                  </span>
                </div>

                {/* Risk & Anomaly Bar */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      ดัชนีเสี่ยงหลุด: <strong>{Math.round(evaluation.hazardScore.probability * 100)}%</strong>
                    </div>
                    {evaluation.entropyProfile.latencyDriftHours !== 0 && (
                      <div className="text-[10px] text-amber-700 dark:text-amber-400">
                        เลื่อนช้าลง {evaluation.entropyProfile.latencyDriftHours > 0 ? '+' : ''}
                        {evaluation.entropyProfile.latencyDriftHours} ชม.
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModalHabitId(habit.id)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-bold transition-all shadow-sm"
                  >
                    {isRecovery || isReset ? '⚡ เปิดดูเซฟตี้คัต' : '🔍 วิเคราะห์ / ป้องกัน'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Integration */}
      {activeItem && (
        <RelapseCircuitBreakerModal
          isOpen={true}
          evaluation={activeItem.evaluation}
          habitTitle={activeItem.habit.name}
          onAcceptMVA={(habitId, mvaTarget) => {
            if (onCheckinMVA) onCheckinMVA(habitId, mvaTarget);
            setActiveModalHabitId(null);
          }}
          onUseStreakShield={(habitId) => {
            console.log('Streak shield activated for', habitId);
            setActiveModalHabitId(null);
          }}
          onSubmitDebrief={(habitId, category: FrictionCategory, notes: string) => {
            console.log('Socratic debrief recorded for', habitId, category, notes);
          }}
          onClose={() => setActiveModalHabitId(null)}
        />
      )}
    </div>
  );
};
