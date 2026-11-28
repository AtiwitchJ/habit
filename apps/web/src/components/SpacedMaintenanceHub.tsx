// apps/web/src/components/SpacedMaintenanceHub.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateHabitRetrievability,
  calculateNextMaintenanceInterval,
  calculateCognitiveReliefIndex,
  calculateSpacedXP,
  evaluateMaintenanceProbe,
  assessSpacedVaultHealth,
  createSpacedHabitProfile,
  getGradeDescriptor,
  getPrebuiltSpacedMaintenanceHabits,
  type SpacedHabitProfile,
  type MaintenanceGrade,
  type MaintenanceProbeResult,
  type SpacedVaultSummary,
} from '@habit/core/spacedMaintenance';

interface Props {
  userPrana?: number;
  habits?: Array<{ id: string; name: string; icon?: string }>;
  onAwardPrana?: (amount: number) => void;
  onReassignToDaily?: (habitId: string, habitName: string) => void;
}

const STORAGE_KEY = 'habit_spaced_vault_profiles_v1';

export const SpacedMaintenanceHub: React.FC<Props> = ({
  userPrana = 120,
  habits = [
    { id: 'h_deep_work', name: 'โฟกัสทำงานเชิงลึก 90 นาที', icon: '💻' },
    { id: 'h_workout', name: 'ออกกำลังกายช่วงเช้า', icon: '🏋️‍♂️' },
    { id: 'h_reading', name: 'อ่านหนังสือพัฒนาตนเอง', icon: '📖' },
  ],
  onAwardPrana,
  onReassignToDaily,
}) => {
  // Profiles state with local storage persistence
  const [profiles, setProfiles] = useState<SpacedHabitProfile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return getPrebuiltSpacedMaintenanceHabits();
  });

  const [activeTab, setActiveTab] = useState<'vault' | 'daily' | 'fsrs_curve'>('vault');
  const [probingHabit, setProbingHabit] = useState<SpacedHabitProfile | null>(null);
  const [lastResult, setLastResult] = useState<MaintenanceProbeResult | null>(null);
  const [selectedCurveHabitId, setSelectedCurveHabitId] = useState<string>(profiles[0]?.habitId || '');
  const [graduationHabitId, setGraduationHabitId] = useState<string>('');
  const [graduationInitialDays, setGraduationInitialDays] = useState<number>(14);

  // Save to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch (_) {}
  }, [profiles]);

  // Calculated Metrics
  const vaultSummary: SpacedVaultSummary = useMemo(() => {
    return assessSpacedVaultHealth(profiles);
  }, [profiles]);

  const bandwidthSnapshot = useMemo(() => {
    return calculateCognitiveReliefIndex(
      habits.length + profiles.length,
      habits.length,
      vaultSummary.probesDueCount
    );
  }, [habits.length, profiles.length, vaultSummary.probesDueCount]);

  const activeCurveHabit = useMemo(() => {
    return profiles.find((p) => p.habitId === selectedCurveHabitId) || profiles[0];
  }, [profiles, selectedCurveHabitId]);

  // Handle probe completion
  const handleCompleteProbe = (grade: MaintenanceGrade) => {
    if (!probingHabit) return;

    const result = evaluateMaintenanceProbe(probingHabit, grade);
    setLastResult(result);

    if (result.reassignedToDaily) {
      // Remove from vault and trigger reassign
      setProfiles((prev) => prev.filter((p) => p.habitId !== probingHabit.habitId));
      if (onReassignToDaily) {
        onReassignToDaily(probingHabit.habitId, probingHabit.habitName);
      }
    } else {
      // Update profile in vault
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.habitId === probingHabit.habitId) {
            return {
              ...p,
              stabilityDays: result.newStabilityDays,
              difficulty: result.newDifficulty,
              lastReviewedDate: new Date().toISOString(),
              nextProbeDueDate: result.nextProbeDueDate,
              consecutiveSuccesses: grade === 'slipping' ? 0 : p.consecutiveSuccesses + 1,
              totalProbesCompleted: p.totalProbesCompleted + 1,
              isRefocusActive: result.isRefocusActive,
            };
          }
          return p;
        })
      );
    }

    if (onAwardPrana && result.xpAwarded > 0) {
      onAwardPrana(result.xpAwarded);
    }

    setProbingHabit(null);
  };

  // Handle manual graduation of daily habit
  const handleGraduateHabit = () => {
    const target = habits.find((h) => h.id === graduationHabitId);
    if (!target) return;

    const newProfile = createSpacedHabitProfile(
      target.id,
      `${target.icon || '✨'} ${target.name}`,
      graduationInitialDays,
      0.3
    );

    setProfiles((prev) => [newProfile, ...prev]);
    setGraduationHabitId('');
    if (onAwardPrana) {
      onAwardPrana(50); // Graduation milestone XP!
    }
  };

  return (
    <div className="spaced-maintenance-hub p-4 sm:p-6 bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-xl max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏛️</span>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Spaced Habit Maintenance & Extinction Prevention
            </h2>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            หอเกียรติยศนิสัยอัตโนมัติ สลายกำแพงความเหนื่อยล้าด้วยการทบทวนเว้นระยะ FSRS (SuperMemo / Desirable Difficulties)
          </p>
        </div>

        {/* Cognitive Bandwidth Gauge Badge */}
        <div className="flex items-center gap-3 bg-indigo-950/60 border border-indigo-700/50 px-4 py-2.5 rounded-xl">
          <div className="text-center">
            <div className="text-xs text-indigo-300 font-medium">Cognitive Relief</div>
            <div className="text-2xl font-black text-indigo-400">
              {bandwidthSnapshot.cognitiveReliefPercent}%
            </div>
          </div>
          <div className="h-8 w-px bg-indigo-800/80" />
          <div className="text-xs text-slate-300">
            <span className="text-emerald-400 font-semibold">
              +{bandwidthSnapshot.willpowerBandwidthSavedMins} นาที
            </span>
            <br />
            พลังใจที่ประหยัดได้/วัน
          </div>
        </div>
      </div>

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400">⚡ นิสัยโฟกัสรายวัน</div>
          <div className="text-xl font-bold text-amber-400 mt-1">
            {habits.length} <span className="text-xs font-normal text-slate-400">นิสัย</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Keystone Active Focus</div>
        </div>
        <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400">🏛️ นิสัยในหอเกียรติยศ</div>
          <div className="text-xl font-bold text-sky-400 mt-1">
            {profiles.length} <span className="text-xs font-normal text-slate-400">นิสัย</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Spaced Maintenance Vault</div>
        </div>
        <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400">🎯 ถึงกำหนดสอบเทียบวันนี้</div>
          <div className={`text-xl font-bold mt-1 ${vaultSummary.probesDueCount > 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
            {vaultSummary.probesDueCount} <span className="text-xs font-normal text-slate-400">นิสัย</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">10-Second Desirable Probes</div>
        </div>
        <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400">⏳ เสถียรภาพเฉลี่ย (S)</div>
          <div className="text-xl font-bold text-purple-400 mt-1">
            {vaultSummary.averageStabilityDays} <span className="text-xs font-normal text-slate-400">วัน</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">FSRS Retention Stability</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('vault')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'vault'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          🏛️ หอเกียรติยศนิสัย ({profiles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('daily')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'daily'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          ⚡ นิสัยโฟกัสรายวัน & บรรจุเข้าคลัง ({habits.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fsrs_curve')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'fsrs_curve'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          📈 เส้นโค้งการจำ FSRS Retention
        </button>
      </div>

      {/* Last Result Notification Banner */}
      {lastResult && (
        <div className="bg-slate-800/80 border border-indigo-500/40 p-4 rounded-xl flex items-center justify-between gap-3 animate-fade-in">
          <div>
            <div className="text-sm font-semibold text-indigo-300">
              ผลการสอบเทียบล่าสุด: {lastResult.message}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              เสถียรภาพใหม่: <span className="text-purple-300 font-medium">{lastResult.newStabilityDays} วัน</span> | 
              ระยะทบทวนถัดไป: <span className="text-sky-300 font-medium">{lastResult.nextIntervalDays} วัน</span> | 
              ได้รับ Prana: <span className="text-amber-400 font-medium">+{lastResult.xpAwarded} XP</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastResult(null)}
            className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-700/60"
          >
            ปิด
          </button>
        </div>
      )}

      {/* TAB 1: VAULT HABITS */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              นิสัยที่ได้รับการปลดล็อกเป็นระบบอัตโนมัติ (Autonomous Habits)
            </span>
            <span className="text-xs text-slate-500">
              ทบทวนเฉพาะเมื่อถึงกำหนดเพื่อคงรูปวงจรพฤติกรรม
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profiles.map((p) => {
              const now = Date.now();
              const lastRev = new Date(p.lastReviewedDate).getTime();
              const elapsedDays = Math.max(0, Math.round((now - lastRev) / (1000 * 60 * 60 * 24)));
              const r = calculateHabitRetrievability(elapsedDays, p.stabilityDays);
              const isDue = now >= new Date(p.nextProbeDueDate).getTime();

              return (
                <div
                  key={p.habitId}
                  className={`p-4 rounded-xl border transition-all ${
                    isDue
                      ? 'bg-rose-950/20 border-rose-500/60 shadow-lg shadow-rose-950/30'
                      : 'bg-slate-800/40 border-slate-700/60 hover:border-slate-600'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-white text-base">{p.habitName}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-purple-300 bg-purple-950/60 border border-purple-800/60 px-2 py-0.5 rounded-md">
                          Stability S: {p.stabilityDays} วัน
                        </span>
                        <span className="text-xs text-sky-300 bg-sky-950/60 border border-sky-800/60 px-2 py-0.5 rounded-md">
                          ความยาก D: {Math.round(p.difficulty * 100)}%
                        </span>
                        {p.isRefocusActive && (
                          <span className="text-xs text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-md">
                            🛡️ Refocus Guard
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setProbingHabit(p)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                        isDue
                          ? 'bg-rose-600 hover:bg-rose-500 text-white animate-bounce'
                          : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                      }`}
                    >
                      {isDue ? '🎯 ถึงกำหนดสอบเทียบ' : '🔍 ตรวจสอบล่วงหน้า'}
                    </button>
                  </div>

                  {/* Retrievability Progress Bar */}
                  <div className="mt-4 space-y-1">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>อัตราความคงทน R(t)</span>
                      <span className={`font-semibold ${r >= 0.88 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {Math.round(r * 100)}% (ผ่านไป {elapsedDays} วัน)
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${
                          r >= 0.90
                            ? 'bg-emerald-400'
                            : r >= 0.85
                            ? 'bg-sky-400'
                            : r >= 0.70
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.round(r * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex justify-between items-center text-xs text-slate-500">
                    <span>สำเร็จต่อเนื่อง: {p.consecutiveSuccesses} ครั้ง</span>
                    <span>กำหนดถัดไป: {new Date(p.nextProbeDueDate).toLocaleDateString('th-TH')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: DAILY HABITS & GRADUATION WIZARD */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          <div className="bg-slate-800/40 p-5 rounded-xl border border-slate-700/60">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>🎓</span> พิธีบรรจุเข้าหอเกียรติยศ (Habit Graduation Ritual)
            </h3>
            <p className="text-slate-400 text-xs mt-1">
              เมื่อนิสัยประจำวันของคุณเริ่มทำได้ง่าย สม่ำเสมอเกิน 21 วันขึ้นไป ย้ายนิสัยนั้นมาที่ Spaced Vault เพื่อลดภาระการกดติ๊กรายวันและรักษาพลังสมองส่วนหน้า
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">เลือกนิสัยรายวันที่พร้อมเลื่อนขั้น</label>
                <select
                  value={graduationHabitId}
                  onChange={(e) => setGraduationHabitId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- เลือกนิสัยประจำวัน --</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.icon || '📌'} {h.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">เสถียรภาพเริ่มต้น (วัน)</label>
                <select
                  value={graduationInitialDays}
                  onChange={(e) => setGraduationInitialDays(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value={7}>7 วัน (เพิ่งเริ่มเสถียร)</option>
                  <option value={14}>14 วัน (ทำได้คล่องปานกลาง)</option>
                  <option value={21}>21 วัน (ทำได้อัตโนมัติมาก)</option>
                  <option value={30}>30 วัน (เป็นส่วนหนึ่งของชีวิต)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={!graduationHabitId}
              onClick={handleGraduateHabit}
              className="mt-4 w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-md shadow-indigo-950/40"
            >
              🎉 ปลดล็อกเข้าสู่หอเกียรติยศ (+50 Prana XP)
            </button>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              นิสัยที่ยังคงอยู่ใน Daily Active Keystone Roster ({habits.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {habits.map((h) => (
                <div key={h.id} className="p-3 bg-slate-800/30 border border-slate-700/40 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{h.icon || '📌'}</span>
                    <span className="text-sm font-medium text-slate-200">{h.name}</span>
                  </div>
                  <span className="text-xs bg-amber-950/60 text-amber-300 border border-amber-800/50 px-2 py-0.5 rounded">
                    Daily Track
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FSRS RETENTION CURVE VISUALIZER */}
      {activeTab === 'fsrs_curve' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <h4 className="text-base font-bold text-white">
                FSRS Power-Law Retention Dynamics Visualizer
              </h4>
              <p className="text-xs text-slate-400">
                จำลองการลดทอนของความทรงจำและพฤติกรรม R(t) = (1 + 0.2346 · t/S)^(-0.5)
              </p>
            </div>

            <select
              value={selectedCurveHabitId}
              onChange={(e) => setSelectedCurveHabitId(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
            >
              {profiles.map((p) => (
                <option key={p.habitId} value={p.habitId}>
                  {p.habitName} (S: {p.stabilityDays}d)
                </option>
              ))}
            </select>
          </div>

          {activeCurveHabit && (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
              {/* Dynamic SVG Plot */}
              <div className="w-full h-48 relative">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 400 150">
                  {/* Grid Lines */}
                  <line x1="40" y1="20" x2="380" y2="20" stroke="#334155" strokeDasharray="3 3" />
                  <line x1="40" y1="65" x2="380" y2="65" stroke="#334155" strokeDasharray="3 3" />
                  <line x1="40" y1="130" x2="380" y2="130" stroke="#475569" />
                  <line x1="40" y1="10" x2="40" y2="130" stroke="#475569" />

                  {/* Axis Labels */}
                  <text x="32" y="24" fill="#94a3b8" fontSize="10" textAnchor="end">100%</text>
                  <text x="32" y="69" fill="#94a3b8" fontSize="10" textAnchor="end">90%</text>
                  <text x="32" y="134" fill="#94a3b8" fontSize="10" textAnchor="end">0%</text>

                  {/* 88% Target Retention Threshold */}
                  <line x1="40" y1="74" x2="380" y2="74" stroke="#f43f5e" strokeWidth="1" strokeDasharray="4 2" />
                  <text x="382" y="77" fill="#f43f5e" fontSize="9">R_target = 88%</text>

                  {/* The Curve */}
                  <path
                    d={(() => {
                      const points: string[] = [];
                      const maxDays = Math.max( activeCurveHabit.stabilityDays * 2, 30);
                      for (let i = 0; i <= 340; i += 10) {
                        const day = (i / 340) * maxDays;
                        const r = calculateHabitRetrievability(day, activeCurveHabit.stabilityDays);
                        const x = 40 + i;
                        const y = 130 - r * 110;
                        points.push(`${i === 0 ? 'M' : 'L'} ${x} ${y}`);
                      }
                      return points.join(' ');
                    })()}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="3"
                  />

                  {/* Stability Anchor Marker S */}
                  <circle
                    cx={40 + (activeCurveHabit.stabilityDays / Math.max(activeCurveHabit.stabilityDays * 2, 30)) * 340}
                    cy={130 - 0.9 * 110}
                    r="5"
                    fill="#a855f7"
                  />
                  <text
                    x={40 + (activeCurveHabit.stabilityDays / Math.max(activeCurveHabit.stabilityDays * 2, 30)) * 340}
                    y={130 - 0.9 * 110 - 8}
                    fill="#c084fc"
                    fontSize="9"
                    textAnchor="middle"
                  >
                    S = {activeCurveHabit.stabilityDays}d (R=90%)
                  </text>
                </svg>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-400 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="font-semibold text-white">{activeCurveHabit.habitName}</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ระยะเวลาเสถียรภาพ (S): {activeCurveHabit.stabilityDays} วัน | ความยาก (D): {Math.round(activeCurveHabit.difficulty * 100)}%
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-indigo-400 font-semibold">
                    ช่วงทบทวนครั้งถัดไป: {calculateNextMaintenanceInterval(activeCurveHabit.stabilityDays)} วัน
                  </div>
                  <div className="text-[11px] text-slate-500">
                    เมื่อ R ลดลงแตะเกณฑ์ 88% ระบบจะส่งการสอบเทียบ 10 วินาที
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: 10-SECOND DESIRABLE DIFFICULTY PROBE */}
      {probingHabit && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-indigo-500/60 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs bg-indigo-950 text-indigo-300 border border-indigo-800 px-2.5 py-0.5 rounded-full font-semibold">
                  10-Second Desirable Difficulty Probe
                </span>
                <h3 className="text-xl font-bold text-white mt-2">
                  สอบเทียบความเสถียรของนิสัย
                </h3>
                <p className="text-indigo-200 text-sm font-medium mt-0.5">
                  {probingHabit.habitName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProbingHabit(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/60 text-xs text-slate-300">
              💡 <strong>คำถามสอบเทียบ:</strong> ในช่วงหลายวันที่ผ่านมา คุณยังคงทำพฤติกรรมนี้ได้อย่างสม่ำเสมอ เป็นธรรมชาติ โดยแทบไม่ต้องใช้พลังความพยายามหรือไม่?
            </div>

            {/* 4 Grade Calibration Options */}
            <div className="space-y-2.5">
              {(['effortless', 'maintained', 'slipping', 'lapsed'] as MaintenanceGrade[]).map((grade) => {
                const desc = getGradeDescriptor(grade);
                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => handleCompleteProbe(grade)}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-700/70 hover:border-indigo-400 bg-slate-800/40 hover:bg-slate-800/90 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-bold text-sm text-white flex items-center gap-2">
                        <span>{desc.emoji}</span>
                        <span>{desc.thaiLabel}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {desc.description}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-amber-400 bg-amber-950/60 border border-amber-800/50 px-2 py-1 rounded-md shrink-0">
                      +{desc.xpBonus} XP
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-slate-500 text-center">
              *การตอบตามความเป็นจริงจะช่วยให้ระบบปรับอัลกอริทึม FSRS ได้แม่นยำที่สุด ไร้การลงโทษ Streak ใดๆ
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
