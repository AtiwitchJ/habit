import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  calculateUltradianPhase,
  calculateBorbelyAlertness,
  computeEffectiveAlertness,
  computeSleepDebtProfile,
  calculateCHAI,
  calculateZeitgeberAnchors,
  getPrebuiltChronotypeHabitTemplates,
  getPrebuiltTroughProtocols,
  computeUltradianDashboardState,
  BRAC_CYCLE_MINUTES,
  type UltradianPhase,
  type CircadianWindowType,
  type HabitDemandTier,
  type HabitChronotypeAlignment,
  type TroughRechargeProtocol,
  type SleepDebtProfile,
} from '@habit/core/ultradianRhythm';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface UltradianRhythmHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  WAKE_TIME: 'habit_ultradian_wake_time_v1',
  SLEEP_DEBT: 'habit_ultradian_sleep_debt_v1',
  CUSTOM_ALIGNMENTS: 'habit_ultradian_alignments_v1',
  SESSION_START: 'habit_ultradian_session_start_v1',
};

export const UltradianRhythmHub: React.FC<UltradianRhythmHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onSyncNotification,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'live_orbit' | 'circadian_horizon' | 'chai_matrix' | 'trough_recharge' | 'zeitgeber_sleep'
  >('live_orbit');

  // Core User Configuration State
  const [wakeTime, setWakeTime] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.WAKE_TIME) || '07:00';
    } catch {
      return '07:00';
    }
  });

  const [recentSleep, setRecentSleep] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SLEEP_DEBT);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [7.5, 7.0, 8.0, 6.5, 7.5, 8.0, 7.0];
  });

  // Habit Demand Mapping
  const [habitDemands, setHabitDemands] = useState<Record<string, HabitDemandTier>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_ALIGNMENTS);
      if (saved) return JSON.parse(saved);
    } catch {}
    const init: Record<string, HabitDemandTier> = {};
    habits.forEach((h, idx) => {
      if (idx % 4 === 0) init[h.id] = 'high_cognitive';
      else if (idx % 4 === 1) init[h.id] = 'physical_athletic';
      else if (idx % 4 === 2) init[h.id] = 'administrative';
      else init[h.id] = 'parasympathetic_rest';
    });
    return init;
  });

  // Trough Recharge Chamber State
  const troughProtocols = useMemo(() => getPrebuiltTroughProtocols(), []);
  const [selectedProtocolId, setSelectedProtocolId] = useState<string>(troughProtocols[0].id);
  const [rechargeSecondsLeft, setRechargeSecondsLeft] = useState<number>(0);
  const [isRecharging, setIsRecharging] = useState<boolean>(false);
  const [rechargeCompleted, setRechargeCompleted] = useState<boolean>(false);

  // Live Timer Tick for Current Time
  const [currentMinutesSinceWake, setCurrentMinutesSinceWake] = useState<number>(() => {
    const d = new Date();
    const [wakeH, wakeM] = wakeTime.split(':').map((x) => parseInt(x, 10));
    const nowMins = d.getHours() * 60 + d.getMinutes();
    const wakeMins = wakeH * 60 + wakeM;
    let diff = nowMins - wakeMins;
    if (diff < 0) diff += 24 * 60;
    return diff;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      const [wakeH, wakeM] = wakeTime.split(':').map((x) => parseInt(x, 10));
      const nowMins = d.getHours() * 60 + d.getMinutes();
      const wakeMins = wakeH * 60 + wakeM;
      let diff = nowMins - wakeMins;
      if (diff < 0) diff += 24 * 60;
      setCurrentMinutesSinceWake(diff);
    }, 10000); // refresh every 10 seconds
    return () => clearInterval(timer);
  }, [wakeTime]);

  // Save changes to storage
  const handleWakeTimeChange = (newWake: string) => {
    setWakeTime(newWake);
    try {
      localStorage.setItem(STORAGE_KEYS.WAKE_TIME, newWake);
    } catch {}
  };

  const handleUpdateDemand = (habitId: string, tier: HabitDemandTier) => {
    const updated = { ...habitDemands, [habitId]: tier };
    setHabitDemands(updated);
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_ALIGNMENTS, JSON.stringify(updated));
    } catch {}
  };

  // Derive Current Full Dashboard State
  const mappedHabitsInput = useMemo(() => {
    return habits.map((h) => ({
      id: h.id,
      name: h.name,
      demandTier: habitDemands[h.id] || 'high_cognitive',
    }));
  }, [habits, habitDemands]);

  const dashboardState = useMemo(() => {
    const d = new Date();
    const nowHHMM = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    const sleepProfile = computeSleepDebtProfile(8.0, recentSleep);
    return computeUltradianDashboardState(
      wakeTime,
      nowHHMM,
      sleepProfile.accumulatedSleepDebtHours,
      mappedHabitsInput
    );
  }, [wakeTime, recentSleep, mappedHabitsInput]);

  const { ultradian, circadian, sleepDebt, compositeEffectiveEnergy, habitAlignments, zeitgeber } = dashboardState;

  // Recharge Protocol Timer Effect
  const activeProtocol = useMemo(
    () => troughProtocols.find((p) => p.id === selectedProtocolId) || troughProtocols[0],
    [selectedProtocolId, troughProtocols]
  );

  const startRechargeSession = (protocol: TroughRechargeProtocol) => {
    setSelectedProtocolId(protocol.id);
    setRechargeSecondsLeft(protocol.durationMinutes * 60);
    setIsRecharging(true);
    setRechargeCompleted(false);
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecharging && rechargeSecondsLeft > 0) {
      interval = setInterval(() => {
        setRechargeSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRecharging(false);
            setRechargeCompleted(true);
            onAwardPrana(activeProtocol.pranaReward);
            if (onSyncNotification) {
              onSyncNotification(
                `✨ ฟื้นฟูร่องคลื่นชีวภาพสำเร็จ: ${activeProtocol.nameTh} (+${activeProtocol.pranaReward} ปราณ)`
              );
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecharging, rechargeSecondsLeft, activeProtocol, onAwardPrana, onSyncNotification]);

  // Phase Color Resolver
  const getPhaseColor = (phase: UltradianPhase): { stroke: string; bg: string; text: string } => {
    switch (phase) {
      case 'ascending_activation':
        return { stroke: '#38bdf8', bg: 'bg-sky-50 dark:bg-sky-950/40', text: 'text-sky-600 dark:text-sky-400' };
      case 'peak_flow':
        return { stroke: '#10b981', bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-600 dark:text-emerald-400' };
      case 'descending_winddown':
        return { stroke: '#f59e0b', bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-600 dark:text-amber-400' };
      case 'biological_trough':
        return { stroke: '#8b5cf6', bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-600 dark:text-purple-400' };
    }
  };

  const phaseColor = getPhaseColor(ultradian.phase);

  // SVG Orbit Calculations
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (ultradian.cycleMinute / BRAC_CYCLE_MINUTES) * circumference;

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 md:p-6 pb-20 font-sans text-stone-800 dark:text-stone-100">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-sky-500/10 to-emerald-500/10 border border-indigo-200/50 dark:border-indigo-800/50 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 mb-2">
            🧬 Sprint 64: Kleitman 90m BRAC & Borbély Circadian Engine
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight text-stone-900 dark:text-white">
            ระบบจังหวะคลื่นสมอง 90 นาที & การจัดเวลานิสัยตามชีววิทยา (Chronobiology Hub)
          </h2>
          <p className="text-xs md:text-sm text-stone-600 dark:text-stone-300 mt-1">
            ประสานเวลานิสัยให้ตรงกับคลื่น Rest-Activity Cycle (Kleitman BRAC) และโมเดลพลังงาน 2 ระบบ (Borbély Two-Process)
            เลิกฝืนความเหนื่อยล้าทางชีววิทยา
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] text-stone-500 dark:text-stone-400 block">ปราณสะสม</span>
            <span className="text-base font-black text-indigo-600 dark:text-indigo-400">✨ {userPrana} ปราณ</span>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-center shadow-xs">
            <span className="text-[10px] text-stone-400 block">เวลาตื่น</span>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => handleWakeTimeChange(e.target.value)}
              className="text-xs font-bold bg-transparent text-stone-800 dark:text-stone-200 outline-none text-center cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
        <button
          onClick={() => setActiveTab('live_orbit')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'live_orbit'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🌊 วงโคจรคลื่น 90 นาที (Live BRAC Wave)
        </button>

        <button
          onClick={() => setActiveTab('circadian_horizon')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'circadian_horizon'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          📈 เส้นขอบฟ้าพลังงาน 24 ชม. (Borbély Curve)
        </button>

        <button
          onClick={() => setActiveTab('chai_matrix')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'chai_matrix'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🎯 จัดนิสัยตามชีววิทยา (CHAI Matrix)
        </button>

        <button
          onClick={() => setActiveTab('trough_recharge')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'trough_recharge'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🧘‍♂️ ห้องพักฟื้น 15 นาที (Vagal Trough Sanctuary)
        </button>

        <button
          onClick={() => setActiveTab('zeitgeber_sleep')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'zeitgeber_sleep'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          ☀️ แสงอาทิตย์ & หนี้การนอน (Zeitgeber & Debt)
        </button>
      </div>

      {/* TAB 1: LIVE ULTRADIAN ORBIT RING */}
      {activeTab === 'live_orbit' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Radial Wave Orbit Ring Visualizer */}
            <div className="md:col-span-1 p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col items-center justify-center text-center">
              <span className="text-xs font-bold text-stone-400 mb-2">รอบคลื่นที่ {ultradian.cycleNumber} ของวัน</span>

              <div className="relative w-44 h-44 my-2">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                  {/* Background Track */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    className="text-stone-100 dark:text-stone-800"
                  />
                  {/* Active Ultradian Orbit Progress Arc */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke={phaseColor.stroke}
                    strokeWidth="12"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>

                {/* Inner Orbit Stats */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-stone-900 dark:text-white">
                    {ultradian.cycleMinute}
                    <span className="text-xs font-normal text-stone-400">/{BRAC_CYCLE_MINUTES}น.</span>
                  </span>
                  <span className="text-[10px] font-semibold text-stone-400 mt-0.5">
                    เหลือ {ultradian.phaseMinutesRemaining} นาที
                  </span>
                </div>
              </div>

              <div className={`mt-2 px-3 py-1 rounded-full text-xs font-bold ${phaseColor.bg} ${phaseColor.text}`}>
                {ultradian.phaseLabelTh}
              </div>
            </div>

            {/* Current Phase Context & Action Guidance */}
            <div className="md:col-span-2 p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
                  <div>
                    <span className="text-xs text-stone-400 font-medium">สภาวะทางชีวภาพปัจจุบัน</span>
                    <h3 className="text-lg font-bold text-stone-900 dark:text-white mt-0.5">
                      {ultradian.phaseDescriptionTh}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-stone-400">ดัชนีพลังงานประสาน</span>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 block">
                      {(compositeEffectiveEnergy * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* 4 Phase Progress Breakdown */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      ultradian.phase === 'ascending_activation'
                        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 font-bold text-sky-700 dark:text-sky-300 shadow-xs'
                        : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200 dark:border-stone-700 text-stone-400'
                    }`}
                  >
                    <div className="text-[10px]">0-25น.</div>
                    <div className="mt-1 font-semibold">เร่งเร้าคลื่น</div>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      ultradian.phase === 'peak_flow'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 font-bold text-emerald-700 dark:text-emerald-300 shadow-xs'
                        : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200 dark:border-stone-700 text-stone-400'
                    }`}
                  >
                    <div className="text-[10px]">25-75น.</div>
                    <div className="mt-1 font-semibold">สมาธิสูงสุด</div>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      ultradian.phase === 'descending_winddown'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 font-bold text-amber-700 dark:text-amber-300 shadow-xs'
                        : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200 dark:border-stone-700 text-stone-400'
                    }`}
                  >
                    <div className="text-[10px]">75-90น.</div>
                    <div className="mt-1 font-semibold">ผ่อนคลาย</div>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      ultradian.phase === 'biological_trough'
                        ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700 font-bold text-purple-700 dark:text-purple-300 shadow-xs'
                        : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200 dark:border-stone-700 text-stone-400'
                    }`}
                  >
                    <div className="text-[10px]">90-105น.</div>
                    <div className="mt-1 font-semibold">ร่องฟื้นฟู</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300 flex items-center justify-between">
                  <div>
                    💡 <strong>คำแนะนำช่วงเวลานี้:</strong> ตอนนี้เหมาะกับนิสัยประเภท{' '}
                    <span className="font-bold underline text-indigo-600 dark:text-indigo-400">
                      {dashboardState.recommendedCurrentDemand}
                    </span>
                  </div>
                  {ultradian.phase === 'biological_trough' && (
                    <button
                      onClick={() => setActiveTab('trough_recharge')}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs"
                    >
                      🧘‍♂️ เข้าห้องพักฟื้น 15 นาที
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 24-HOUR CIRCADIAN HORIZON GRAPH */}
      {activeTab === 'circadian_horizon' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  เส้นขอบฟ้าความตื่นตัวตามธรรมชาติ (Borbély Two-Process Alertness Horizon)
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  เส้นแสดงแรงขับเคลื่อนวงรอบวัน (Process C) ปะทะ แรงดันง่วงนอนสะสม (Process S)
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-semibold">
                  {circadian.windowLabelTh}
                </span>
              </div>
            </div>

            {/* SVG Diurnal Alertness Horizon Curve */}
            <div className="relative w-full h-48 bg-stone-50 dark:bg-stone-950/60 rounded-xl border border-stone-200 dark:border-stone-800 p-2 overflow-hidden">
              <svg className="w-full h-full" viewBox="0 0 600 160" preserveAspectRatio="none">
                {/* 5 Diurnal Zones Background Shading */}
                <rect x="0" y="0" width="75" height="160" fill="rgba(56, 189, 248, 0.08)" />
                <rect x="75" y="0" width="75" height="160" fill="rgba(16, 185, 129, 0.08)" />
                <rect x="150" y="0" width="62" height="160" fill="rgba(245, 158, 11, 0.08)" />
                <rect x="212" y="0" width="88" height="160" fill="rgba(16, 185, 129, 0.08)" />
                <rect x="300" y="0" width="300" height="160" fill="rgba(139, 92, 246, 0.08)" />

                {/* Base Grid Lines */}
                <line x1="0" y1="120" x2="600" y2="120" stroke="currentColor" strokeDasharray="3 3" className="text-stone-300 dark:text-stone-800" />
                <line x1="0" y1="80" x2="600" y2="80" stroke="currentColor" strokeDasharray="3 3" className="text-stone-300 dark:text-stone-800" />
                <line x1="0" y1="40" x2="600" y2="40" stroke="currentColor" strokeDasharray="3 3" className="text-stone-300 dark:text-stone-800" />

                {/* Simulated Smooth Net Alertness Curve Path */}
                <path
                  d="M 0 110 Q 40 40, 75 35 T 150 45 T 180 95 T 250 45 T 320 80 T 450 140 T 600 155"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Current Time Marker */}
                {(() => {
                  const xPos = Math.min(600, Math.max(0, (circadian.hoursSinceWake / 24) * 600));
                  return (
                    <g>
                      <line x1={xPos} y1="0" x2={xPos} y2="160" stroke="#f43f5e" strokeWidth="2" strokeDasharray="4 2" />
                      <circle cx={xPos} cy="55" r="5" fill="#f43f5e" />
                      <text x={Math.min(540, Math.max(10, xPos - 20))} y="20" fill="#f43f5e" fontSize="10" fontWeight="bold">
                        ตอนนี้ ({dashboardState.currentTimeHHMM})
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center text-[11px] pt-1">
              <div className="p-2 rounded bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40">
                <div className="font-bold text-sky-600">เช้าตรู่ (+0-3h)</div>
                <div className="text-stone-500 text-[10px]">CAR & โดปามีนสูง</div>
              </div>
              <div className="p-2 rounded bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                <div className="font-bold text-emerald-600">สาย (+3-6h)</div>
                <div className="text-stone-500 text-[10px]">สมาธิคงที่สม่ำเสมอ</div>
              </div>
              <div className="p-2 rounded bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40">
                <div className="font-bold text-amber-600">บ่ายต้น (+6-8.5h)</div>
                <div className="text-stone-500 text-[10px]">ร่องอุณหภูมิลดลง</div>
              </div>
              <div className="p-2 rounded bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                <div className="font-bold text-emerald-600">บ่ายแก่ (+8.5-12h)</div>
                <div className="text-stone-500 text-[10px]">Second Wind กีฬา/คิดสร้างสรรค์</div>
              </div>
              <div className="p-2 rounded bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 col-span-2 md:col-span-1">
                <div className="font-bold text-purple-600">ค่ำ (+12h+)</div>
                <div className="text-stone-500 text-[10px]">เมลาโทนิน & พักผ่อน</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CHAI MATRIX (HABIT CHRONOTYPE ALIGNMENT INDEX) */}
      {activeTab === 'chai_matrix' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200 flex items-center justify-between">
            <div>
              🎯 <strong>Chronobiological Habit Alignment Index (CHAI):</strong> ระบบคำนวณความเข้ากันได้ระหว่าง
              ความต้องการของนิสัยกับระดับพลังงานชีววิทยาปัจจุบัน หากตรงกัน ค่า CHAI จะสูงกว่า 75%
            </div>
            <span className="font-black text-sm text-indigo-600 dark:text-indigo-400 pl-4">
              พลังงานปัจจุบัน: {(compositeEffectiveEnergy * 100).toFixed(0)}%
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-stone-900 dark:text-white">
              รายการนิสัยและการจับคู่ทางชีววิทยา (Today's Habits CHAI Score)
            </h3>

            <div className="space-y-3">
              {habitAlignments.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">ไม่มีนิสัยที่ลงทะเบียนไว้</p>
              ) : (
                habitAlignments.map((ha) => (
                  <div
                    key={ha.habitId}
                    className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-stone-900 dark:text-white">{ha.habitName}</span>
                        <select
                          value={ha.demandTier}
                          onChange={(e) => handleUpdateDemand(ha.habitId, e.target.value as HabitDemandTier)}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                        >
                          <option value="high_cognitive">🧠 ใช้สมองขั้นสูง (High Cognitive)</option>
                          <option value="physical_athletic">⚡ ออกกำลังกาย/เคลื่อนไหว (Athletic)</option>
                          <option value="administrative">📋 ธุรการ/จัดระเบียบ (Administrative)</option>
                          <option value="parasympathetic_rest">🍃 พักฟื้น/ฟื้นฟู (Restorative)</option>
                        </select>
                      </div>
                      <div className="text-xs text-stone-500 dark:text-stone-400">{ha.actionGuidanceTh}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-stone-400 block">CHAI Score</span>
                        <span
                          className={`text-sm font-black ${
                            ha.isOptimalNow
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : ha.chaiScore >= 0.5
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {(ha.chaiScore * 100).toFixed(0)}%
                        </span>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-md font-bold whitespace-nowrap ${
                          ha.isOptimalNow
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                            : ha.chaiScore >= 0.5
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                        }`}
                      >
                        {ha.timingVerdictTh.split(' ')[0]}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 15-MINUTE TROUGH RECHARGE CHAMBER */}
      {activeTab === 'trough_recharge' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-900/10 to-indigo-900/10 border border-purple-200 dark:border-purple-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-purple-950 dark:text-purple-200">
                  🧘‍♂️ ห้องฟื้นฟูร่องคลื่นชีวภาพ 15 นาที (The Vagal Trough Sanctuary)
                </h3>
                <p className="text-xs text-purple-700 dark:text-purple-300 mt-0.5">
                  โปรโตคอลผ่อนคลายระบบประสาทตามงานวิจัย Stanford & Huberman Lab เพื่อลดคอร์ติซอลและป้องกันสมองล้า
                </p>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-100 font-bold">
                +12 ถึง +25 ปราณ
              </span>
            </div>

            {/* Protocol Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {troughProtocols.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedProtocolId(p.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedProtocolId === p.id
                      ? 'bg-white dark:bg-stone-800 border-purple-500 dark:border-purple-400 shadow-md ring-2 ring-purple-400/20'
                      : 'bg-white/60 dark:bg-stone-900/60 border-stone-200 dark:border-stone-800 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-stone-900 dark:text-white">{p.nameTh}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                      {p.durationMinutes} นาที
                    </span>
                  </div>
                  <ul className="text-[11px] text-stone-500 dark:text-stone-400 space-y-1 mt-2 list-disc list-inside">
                    {p.instructionsTh.slice(0, 2).map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Live Interactive Timer Session */}
            <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-center space-y-4">
              <span className="text-xs font-semibold text-stone-400 block">{activeProtocol.nameTh}</span>

              <div className="text-4xl font-black text-purple-600 dark:text-purple-400 tracking-wider">
                {isRecharging || rechargeSecondsLeft > 0
                  ? `${Math.floor(rechargeSecondsLeft / 60)
                      .toString()
                      .padStart(2, '0')}:${(rechargeSecondsLeft % 60).toString().padStart(2, '0')}`
                  : `${activeProtocol.durationMinutes}:00`}
              </div>

              {rechargeCompleted && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 text-emerald-800 dark:text-emerald-200 text-xs font-bold animate-pulse">
                  🎉 ฟื้นฟูคลื่นสมองสมบูรณ์แบบ! ได้รับ +{activeProtocol.pranaReward} ปราณ
                </div>
              )}

              <div className="flex items-center justify-center gap-3 pt-2">
                {!isRecharging ? (
                  <button
                    onClick={() => startRechargeSession(activeProtocol)}
                    className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-transform active:scale-95"
                  >
                    ▶ เริ่มโปรโตคอลผ่อนคลาย ({activeProtocol.durationMinutes}น.)
                  </button>
                ) : (
                  <button
                    onClick={() => setIsRecharging(false)}
                    className="px-6 py-2.5 rounded-xl bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 font-bold text-xs"
                  >
                    ⏸ พักชั่วคราว
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ZEITGEBER PHYTIC ANCHORS & SLEEP DEBT */}
      {activeTab === 'zeitgeber_sleep' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Zeitgeber Schedule Cards */}
            <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
              <h3 className="font-bold text-base text-stone-900 dark:text-white flex items-center gap-2">
                ☀️ หมุดหมายแสงอาทิตย์ (Zeitgeber Photic Anchors)
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="font-bold text-amber-800 dark:text-amber-200">
                    🌅 แสงแดดยามเช้า: {zeitgeber.morningSunlightWindow.start} - {zeitgeber.morningSunlightWindow.end}
                  </div>
                  <div className="text-stone-600 dark:text-stone-300 text-[11px] mt-0.5">
                    {zeitgeber.morningSunlightWindow.rationaleTh}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800">
                  <div className="font-bold text-sky-800 dark:text-sky-200">
                    ⚡ ช่วงพีคกีฬา: {zeitgeber.peakAthleticWindow.start} - {zeitgeber.peakAthleticWindow.end}
                  </div>
                  <div className="text-stone-600 dark:text-stone-300 text-[11px] mt-0.5">
                    {zeitgeber.peakAthleticWindow.rationaleTh}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
                  <div className="font-bold text-purple-800 dark:text-purple-200">
                    🌙 ตัดแสงสีฟ้า & เตรียมตัวนอน: {zeitgeber.eveningBlueLightCutoff.start} -{' '}
                    {zeitgeber.targetBedtimeHHMM}
                  </div>
                  <div className="text-stone-600 dark:text-stone-300 text-[11px] mt-0.5">
                    {zeitgeber.eveningBlueLightCutoff.rationaleTh}
                  </div>
                </div>
              </div>
            </div>

            {/* Rolling Sleep Debt Evaluation */}
            <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-stone-900 dark:text-white flex items-center gap-2">
                  💤 หนี้การนอนสะสม (Rolling Sleep Debt)
                </h3>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded font-black uppercase ${
                    sleepDebt.severity === 'optimal'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                      : sleepDebt.severity === 'mild'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                  }`}
                >
                  {sleepDebt.severity}
                </span>
              </div>

              <div className="text-center py-4 bg-stone-50 dark:bg-stone-800/40 rounded-xl border border-stone-200 dark:border-stone-700">
                <span className="text-3xl font-black text-stone-900 dark:text-white">
                  {sleepDebt.accumulatedSleepDebtHours}
                </span>
                <span className="text-xs text-stone-400 block mt-0.5">ชั่วโมงหนี้การนอนสะสมในรอบ 7 วัน</span>
              </div>

              <div className="text-xs text-stone-600 dark:text-stone-300 space-y-2">
                <div className="flex justify-between">
                  <span>ตัวคูณทอนพลังงาน (Dampening Factor):</span>
                  <span className="font-bold">{(sleepDebt.energyDampeningFactor * 100).toFixed(0)}%</span>
                </div>
                <div className="p-3 rounded-lg bg-stone-100 dark:bg-stone-800 text-[11px]">
                  📌 <strong>ข้อเสนอแนะ:</strong> {sleepDebt.recoveryRecommendationTh}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
