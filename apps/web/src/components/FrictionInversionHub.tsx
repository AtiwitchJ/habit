import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  calculateFrictionIndex,
  getFrictionTier,
  calculateFoggActionProbability,
  calculateSludgeImpulseDecay,
  evaluateFrictionAudit,
  getPrebuiltLaunchpadTemplates,
  getPrebuiltSludgeBarrierTemplates,
  getPrebuiltEnvironmentalCues,
  calculateEnvironmentalReadinessScore,
  computeFrictionOverview,
  executeLaunchpadIgnition,
  recordSludgeInterception,
  type FrictionAuditRecord,
  type FrictionSeverityTier,
  type HabitLaunchpadConfig,
  type SludgeBarrierConfig,
  type EnvironmentalCuePrimingItem,
} from '@habit/core/frictionInversion';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface FrictionInversionHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onLaunchpadTriggered?: (launchpad: HabitLaunchpadConfig) => void;
}

const STORAGE_KEYS = {
  AUDITS: 'habit_friction_audits_v1',
  LAUNCHPADS: 'habit_friction_launchpads_v1',
  SLUDGE: 'habit_sludge_barriers_v1',
  CUES: 'habit_environmental_cues_v1',
};

export const FrictionInversionHub: React.FC<FrictionInversionHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onLaunchpadTriggered,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'diagnostic' | 'launchpads' | 'sludge' | 'staging'>('diagnostic');

  // Core Persistent State
  const [audits, setAudits] = useState<FrictionAuditRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDITS);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      evaluateFrictionAudit({
        habitId: 'init_reading',
        habitName: 'Daily Deep Reading',
        stepsCount: 5,
        cognitiveAmbiguity: 2,
        digitalClutterScore: 3,
        physicalProximityScore: 3,
        currentMotivationLevel: 5,
      }),
      evaluateFrictionAudit({
        habitId: 'init_coding',
        habitName: 'Focused Code Session',
        stepsCount: 7,
        cognitiveAmbiguity: 4,
        digitalClutterScore: 4,
        physicalProximityScore: 2,
        currentMotivationLevel: 4,
      }),
    ];
  });

  const [launchpads, setLaunchpads] = useState<HabitLaunchpadConfig[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LAUNCHPADS);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return getPrebuiltLaunchpadTemplates();
  });

  const [sludgeBarriers, setSludgeBarriers] = useState<SludgeBarrierConfig[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SLUDGE);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return getPrebuiltSludgeBarrierTemplates();
  });

  const [cues, setCues] = useState<EnvironmentalCuePrimingItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUES);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return getPrebuiltEnvironmentalCues();
  });

  // Diagnostic Audit Form State
  const [selectedHabitId, setSelectedHabitId] = useState<string>(habits[0]?.id || 'custom');
  const [customHabitName, setCustomHabitName] = useState('');
  const [stepsInput, setStepsInput] = useState<number>(5);
  const [cognitiveInput, setCognitiveInput] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [clutterInput, setClutterInput] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [proximityInput, setProximityInput] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [motivationInput, setMotivationInput] = useState<number>(5);
  const [auditSuccessBanner, setAuditSuccessBanner] = useState<string | null>(null);

  // Active Sludge Countdown Airlock State
  const [activeSludgeAirlock, setActiveSludgeAirlock] = useState<SludgeBarrierConfig | null>(null);
  const [airlockSecondsLeft, setAirlockSecondsLeft] = useState<number>(0);
  const [isAirlockActive, setIsAirlockActive] = useState<boolean>(false);
  const [typedPassphrase, setTypedPassphrase] = useState<string>('');
  const [airlockFeedback, setAirlockFeedback] = useState<string | null>(null);

  // Web Audio Context for Acoustic Chimes
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Local Storage Sync Effects
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AUDITS, JSON.stringify(audits));
    } catch (_) {}
  }, [audits]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAUNCHPADS, JSON.stringify(launchpads));
    } catch (_) {}
  }, [launchpads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SLUDGE, JSON.stringify(sludgeBarriers));
    } catch (_) {}
  }, [sludgeBarriers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cues));
    } catch (_) {}
  }, [cues]);

  // Audio Chime Synthesizer
  const playSynthesizedChime = (type: 'launch' | 'defusal') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 'launch') {
        // Upward energetic arpeggio chime (528Hz -> 660Hz)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(528, now);
        osc.frequency.exponentialRampToValueAtTime(792, now + 0.35);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      } else {
        // Gentle contemplative resonant bowl chime (432Hz)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(432, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    } catch (err) {
      console.warn('Audio chime playback omitted:', err);
    }
  };

  // Sludge Countdown Timer Effect
  useEffect(() => {
    if (!isAirlockActive || airlockSecondsLeft <= 0) return;

    const interval = setInterval(() => {
      setAirlockSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsAirlockActive(false);
          playSynthesizedChime('defusal');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isAirlockActive, airlockSecondsLeft]);

  // Calculated Overview
  const overview = useMemo(() => {
    return computeFrictionOverview(audits, launchpads, sludgeBarriers, cues);
  }, [audits, launchpads, sludgeBarriers, cues]);

  // Handle Diagnostic Audit Submission
  const handlePerformAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const habitName =
      selectedHabitId === 'custom'
        ? customHabitName.trim() || 'Custom Action'
        : habits.find((h) => h.id === selectedHabitId)?.name || 'Target Habit';

    const newRecord = evaluateFrictionAudit({
      habitId: selectedHabitId === 'custom' ? `custom_${Date.now()}` : selectedHabitId,
      habitName,
      stepsCount: stepsInput,
      cognitiveAmbiguity: cognitiveInput,
      digitalClutterScore: clutterInput,
      physicalProximityScore: proximityInput,
      currentMotivationLevel: motivationInput,
    });

    setAudits((prev) => [newRecord, ...prev.filter((a) => a.habitId !== newRecord.habitId)]);
    setAuditSuccessBanner(`ประเมินแรงเสียดทาน "${habitName}" สำเร็จ (FI: ${newRecord.frictionIndex})`);
    setTimeout(() => setAuditSuccessBanner(null), 4000);
  };

  // Handle Launchpad Trigger
  const handleLaunchIgnition = (lp: HabitLaunchpadConfig) => {
    const { updatedLaunchpad, pranaAwarded } = executeLaunchpadIgnition(lp);
    setLaunchpads((prev) => prev.map((item) => (item.id === lp.id ? updatedLaunchpad : item)));
    onAwardPrana(pranaAwarded);
    playSynthesizedChime('launch');
    if (onLaunchpadTriggered) onLaunchpadTriggered(updatedLaunchpad);
  };

  // Handle Starting Sludge Airlock
  const handleStartAirlock = (sb: SludgeBarrierConfig) => {
    setActiveSludgeAirlock(sb);
    setAirlockSecondsLeft(sb.delayDurationSeconds);
    setIsAirlockActive(true);
    setTypedPassphrase('');
    setAirlockFeedback(null);
  };

  // Handle Completing Sludge Airlock (Defused or Bypassed)
  const handleResolveSludge = (defused: boolean) => {
    if (!activeSludgeAirlock) return;

    const { updatedBarrier, pranaAwarded } = recordSludgeInterception(activeSludgeAirlock, defused);
    setSludgeBarriers((prev) => prev.map((s) => (s.id === activeSludgeAirlock.id ? updatedBarrier : s)));
    onAwardPrana(pranaAwarded);

    if (defused) {
      playSynthesizedChime('defusal');
      setAirlockFeedback(`✨ สลายแรงกระตุ้นสำเร็จ! คุณเอาชนะความอยากได้ +${pranaAwarded} ปราณ`);
    } else {
      setAirlockFeedback(`⚠️ บันทึกการข้ามการหน่วงเวลา (+${pranaAwarded} ปราณสำหรับการตระหนักรู้)`);
    }

    setTimeout(() => {
      setActiveSludgeAirlock(null);
      setIsAirlockActive(false);
      setAirlockFeedback(null);
    }, 2500);
  };

  // Toggle Staging Cue Item
  const handleToggleCue = (cueId: string) => {
    setCues((prev) =>
      prev.map((c) => (c.id === cueId ? { ...c, isStaged: !c.isStaged, stagedAt: !c.isStaged ? new Date().toISOString() : undefined } : c))
    );
  };

  // Tier Color Helpers
  const getTierColor = (tier: FrictionSeverityTier) => {
    switch (tier) {
      case 'frictionless_flow':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700';
      case 'moderate_drag':
        return 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700';
      case 'high_resistance':
        return 'bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-700';
      case 'severe_sludge':
        return 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700';
    }
  };

  const getTierLabelTh = (tier: FrictionSeverityTier) => {
    switch (tier) {
      case 'frictionless_flow':
        return '⚡ ไร้แรงเสียดทาน (Flow)';
      case 'moderate_drag':
        return '⚠️ แรงต้านปานกลาง (Drag)';
      case 'high_resistance':
        return '🛑 แรงต้านสูง (Resistance)';
      case 'severe_sludge':
        return '🌋 โคลนดูดรุนแรง (Sludge)';
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-12 font-sans text-stone-800 dark:text-stone-100">
      {/* Top Header Card */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-900 to-stone-900 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-indigo-800/40">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
              Sprint 63: Friction Inversion & Choice Architecture
            </span>
            <div className="text-xs sm:text-sm font-medium text-indigo-200/80 bg-stone-900/40 px-3 py-1 rounded-lg border border-indigo-700/30">
              💎 พลังปราณปัจจุบัน: <span className="text-amber-300 font-bold">{userPrana}</span> ปราณ
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
            เครื่องมือสลับขั้วแรงเสียดทาน & แท่นปล่อยตัว 20 วินาที
          </h1>
          <p className="text-sm sm:text-base text-indigo-100/80 max-w-3xl leading-relaxed">
            ถอดรหัสพฤติกรรมศาสตร์ (B.J. Fogg MAP Model & Cass Sunstein Sludge Audit): ลดแรงเสียดทานของนิสัยดีให้เริ่มได้ใน 20 วินาที
            และเพิ่มความฝืดหน่วงเวลา 15-30 วินาทีเพื่อสลายความอยากในนิสัยที่ฉุดรั้ง
          </p>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm">
          <div className="text-xs text-stone-500 dark:text-stone-400">ดัชนีความฝืดเฉลี่ย (FI)</div>
          <div className="text-2xl font-black mt-1 text-indigo-600 dark:text-indigo-400">
            {overview.averageFrictionIndex} <span className="text-xs text-stone-400 font-normal">/ 5.0</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">ประเมินแล้ว {overview.totalAudits} นิสัย</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm">
          <div className="text-xs text-stone-500 dark:text-stone-400">นิสัยไร้แรงต้าน (Flow)</div>
          <div className="text-2xl font-black mt-1 text-emerald-600 dark:text-emerald-400">
            {overview.frictionlessHabitsCount} <span className="text-xs text-stone-400 font-normal">นิสัย</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">พร้อมเริ่มทันที &lt; 20s</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm">
          <div className="text-xs text-stone-500 dark:text-stone-400">ความอยากที่ถูกสลาย</div>
          <div className="text-2xl font-black mt-1 text-purple-600 dark:text-purple-400">
            {overview.totalImpulsesDefused} <span className="text-xs text-stone-400 font-normal">ครั้ง</span>
          </div>
          <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1">ผ่าน Sludge Airlock</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm">
          <div className="text-xs text-stone-500 dark:text-stone-400">ความพร้อมสิ่งแวดล้อม</div>
          <div className="text-2xl font-black mt-1 text-amber-600 dark:text-amber-400">
            {overview.overallEnvironmentalReadinessScore}%
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">จัดเตรียมสภาพแวดล้อม</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-stone-200 dark:border-stone-800 overflow-x-auto gap-2 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('diagnostic')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'diagnostic'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
              : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          🔍 ประเมินความฝืด (Friction Diagnostic)
        </button>
        <button
          onClick={() => setActiveTab('launchpads')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'launchpads'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
              : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          🚀 แท่นปล่อยตัว 20 วินาที (Habit Launchpads)
        </button>
        <button
          onClick={() => setActiveTab('sludge')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'sludge'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
              : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          🛑 กำแพงหน่วงความฝืด (Sludge Siphon)
        </button>
        <button
          onClick={() => setActiveTab('staging')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'staging'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
              : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          🌱 เตรียมคิวสิ่งแวดล้อม (Cue Staging)
        </button>
      </div>

      {/* Success Notification Banner */}
      {auditSuccessBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-sm font-medium flex items-center justify-between animate-fade-in">
          <span>{auditSuccessBanner}</span>
          <button onClick={() => setAuditSuccessBanner(null)} className="text-emerald-600 hover:text-emerald-900">
            ✕
          </button>
        </div>
      )}

      {/* TAB 1: DIAGNOSTIC HEATMAP */}
      {activeTab === 'diagnostic' && (
        <div className="space-y-6">
          {/* Audit Input Form */}
          <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900 dark:text-white">
                คำนวณดัชนีแรงเสียดทาน (Environmental Friction Audit)
              </h2>
              <span className="text-xs text-stone-500">แบบจำลอง B.J. Fogg MAP Action Line</span>
            </div>

            <form onSubmit={handlePerformAudit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1">
                    เลือกนิสัยเป้าหมาย
                  </label>
                  <select
                    value={selectedHabitId}
                    onChange={(e) => setSelectedHabitId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                  >
                    {habits.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.icon ? `${h.icon} ` : ''} {h.name}
                      </option>
                    ))}
                    <option value="custom">✨ ระบุนิสัยกำหนดเอง...</option>
                  </select>
                </div>
                {selectedHabitId === 'custom' && (
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1">
                      ชื่อนิสัย
                    </label>
                    <input
                      type="text"
                      placeholder="เช่น อ่านหนังสือ 30 นาที, วิ่ง 5 กิโล..."
                      value={customHabitName}
                      onChange={(e) => setCustomHabitName(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Sliders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>จำนวนขั้นตอนเริ่ม (Steps)</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{stepsInput} ขั้นตอน</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={stepsInput}
                    onChange={(e) => setStepsInput(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[10px] text-stone-400 mt-1">1: ทำได้ทันที | 10: ขั้นตอนเตรียมตัวเยอะมาก</div>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>ความคลุมเครือ (Cognitive)</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{cognitiveInput} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={cognitiveInput}
                    onChange={(e) => setCognitiveInput(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[10px] text-stone-400 mt-1">1: ชัดเจนเจาะจง | 5: ไม่รู้จะเริ่มตรงไหน</div>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>สิ่งรบกวนดิจิทัล (Clutter)</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{clutterInput} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={clutterInput}
                    onChange={(e) => setClutterInput(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[10px] text-stone-400 mt-1">1: หน้าจอสงบนิ่ง | 5: แจ้งเตือนเด้งรัวๆ</div>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>ระยะห่างอุปกรณ์ (Proximity)</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{proximityInput} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={proximityInput}
                    onChange={(e) => setProximityInput(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full accent-indigo-600"
                  />
                  <div className="text-[10px] text-stone-400 mt-1">1: อยู่ในมือ | 5: เก็บซ่อนไว้ลึก/อยู่ไกล</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-500">ระดับแรงจูงใจจำลอง (Motivation):</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={motivationInput}
                    onChange={(e) => setMotivationInput(Number(e.target.value))}
                    className="w-16 p-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-center"
                  />
                  <span className="text-xs text-stone-400">/ 10</span>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors shadow-md"
                >
                  ⚡ คำนวณความฝืด & สร้างคำแนะนำ
                </button>
              </div>
            </form>
          </div>

          {/* Audit Records List */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-stone-900 dark:text-white flex items-center justify-between">
              <span>ผลการวิเคราะห์ความฝืดของนิสัย ({audits.length} รายการ)</span>
              <span className="text-xs font-normal text-stone-500">เรียงตามระดับแรงเสียดทาน</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {audits.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4 hover:border-indigo-400 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-base text-stone-900 dark:text-white">{item.habitName}</h4>
                      <div className="text-xs text-stone-400">
                        {new Date(item.evaluatedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getTierColor(item.tier)}`}>
                      {getTierLabelTh(item.tier)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 text-center text-xs">
                    <div>
                      <div className="text-stone-400 text-[10px]">ดัชนีความฝืด</div>
                      <div className="font-bold text-stone-800 dark:text-stone-200 text-sm">{item.frictionIndex}</div>
                    </div>
                    <div>
                      <div className="text-stone-400 text-[10px]">โอกาสสำเร็จปัจจุบัน</div>
                      <div className="font-bold text-amber-600 dark:text-amber-400 text-sm">
                        {(item.actionProbability * 100).toFixed(0)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-stone-400 text-[10px]">เมื่อใช้แท่น 20s</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {(item.projectedActionProbabilityWithLaunchpad * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  {/* Micro-gate suggestion */}
                  <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40 space-y-1">
                    <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      💡 คำแนะนำแท่นปล่อยตัว 20 วินาที:
                    </div>
                    <div className="text-xs text-stone-700 dark:text-stone-300 font-medium">
                      {item.suggestedEntryGateTh}
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold pt-1">
                      ⬇ ลดแรงเสียดทานลง {item.frictionReductionPercentage}% ทันที
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HABIT LAUNCHPADS */}
      {activeTab === 'launchpads' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed">
            🚀 <strong>กฎ 20 วินาที (The 20-Second Micro-Gate):</strong> พฤติกรรมที่ดีจะกลายเป็นเรื่องอัตโนมัติ
            เมื่อขั้นตอนแรกสุดที่ต้องทำใช้เวลาน้อยกว่า 20 วินาทีและปราศจากการตัดสินใจ
            กดปุ่ม "ปล่อยตัว 20 วินาที" เมื่อคุณพร้อมเริ่มต้นก้าวแรก!
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {launchpads.map((lp) => (
              <div
                key={lp.id}
                className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4 hover:border-indigo-400 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{lp.habitName}</span>
                    <h3 className="text-base font-bold text-stone-900 dark:text-white mt-0.5">{lp.launchpadTitleTh}</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                    FI {lp.originalFrictionIndex} ➔ {lp.optimizedFrictionIndex}
                  </span>
                </div>

                {/* Sub-20s Gate Box */}
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 space-y-1">
                  <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <span>⏱️ ขั้นตอน 20 วินาทีแรก (Micro Entry Gate):</span>
                  </div>
                  <p className="text-xs font-medium text-stone-800 dark:text-stone-200 leading-normal">
                    {lp.subTwentySecondGateTh}
                  </p>
                </div>

                {/* Pre-staged cues */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                    📦 สิ่งแวดล้อมที่จัดวางเตรียมไว้:
                  </div>
                  <ul className="space-y-1">
                    {lp.preStagedCuesTh.map((cue, idx) => (
                      <li key={idx} className="text-xs text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                        <span className="text-emerald-500 font-bold">✓</span> {cue}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <div className="pt-2 flex items-center justify-between border-t border-stone-100 dark:border-stone-800">
                  <span className="text-xs text-stone-400">จุดระเบิดแล้ว {lp.launchesCount} ครั้ง</span>
                  <button
                    onClick={() => handleLaunchIgnition(lp)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs transition-all shadow-md active:scale-95 flex items-center gap-1.5"
                  >
                    <span>🚀 เริ่มทำทันที (&lt; 20s)</span>
                    <span className="text-amber-300 font-bold">+15 ปราณ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SLUDGE BARRIERS */}
      {activeTab === 'sludge' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-800 dark:text-purple-200 leading-relaxed">
            🛑 <strong>สลับขั้วความฝืด (Friction Inversion for Bad Habits):</strong> เพิ่มแรงหน่วงเวลา 15-30 วินาที
            ก่อนเข้าสู่นิสัยฉุดรั้ง (เช่น ไถฟีดโซเชียล, กินขนมหวานดึก) เพื่อให้ระบบความคิดช้า (System 2)
            มีเวลาดึงสติกลับมาและเปลี่ยนเส้นทางไปยังนิสัยที่ดีแทน
          </div>

          {/* Active Airlock Modal / Banner */}
          {activeSludgeAirlock && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-950 via-stone-900 to-stone-950 border-2 border-purple-500 text-white shadow-2xl space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-400/40">
                  ⏳ ประตูกักความฝืด (Cognitive Sludge Airlock)
                </span>
                <span className="text-xs text-stone-400">เป้าหมาย: {activeSludgeAirlock.targetViceOrDistractionTh}</span>
              </div>

              {/* Countdown circle */}
              <div className="flex flex-col items-center justify-center py-4">
                <div className="text-5xl font-black tracking-tight text-purple-300 animate-pulse">
                  {airlockSecondsLeft} <span className="text-base font-normal text-stone-400">วินาที</span>
                </div>
                <div className="text-xs text-purple-200/80 mt-2">สูดลมหายใจลึกๆ ปล่อยให้ความอยากสลายไปตามเวลา</div>
              </div>

              {/* Mindful passphrase */}
              {activeSludgeAirlock.mindfulPassphraseTh && (
                <div className="p-3.5 rounded-xl bg-stone-900/80 border border-purple-700/50 space-y-2">
                  <div className="text-xs text-purple-300 font-semibold">ข้อความเตือนสติ:</div>
                  <div className="text-sm font-medium text-stone-200 italic">
                    "{activeSludgeAirlock.mindfulPassphraseTh}"
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => handleResolveSludge(true)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-md flex items-center justify-center gap-1.5"
                >
                  <span>✨ สลายความอยากได้แล้ว (Defuse Urge)</span>
                  <span className="text-amber-300 font-bold">+25 ปราณ</span>
                </button>
                <button
                  onClick={() => handleResolveSludge(false)}
                  className="py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-medium transition-colors"
                >
                  ข้ามการหน่วงเวลา
                </button>
              </div>

              {airlockFeedback && (
                <div className="text-center text-xs font-bold text-amber-300 pt-2 animate-bounce">
                  {airlockFeedback}
                </div>
              )}
            </div>
          )}

          {/* Sludge Barrier Catalog Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sludgeBarriers.map((sb) => {
              const { defusalProbability } = calculateSludgeImpulseDecay(sb.delayDurationSeconds);
              return (
                <div
                  key={sb.id}
                  className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4 hover:border-purple-400 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                        {sb.delayDurationSeconds}s หน่วงเวลา
                      </span>
                      <span className="text-[10px] text-stone-400">
                        สลายได้ ~{(defusalProbability * 100).toFixed(0)}%
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-stone-900 dark:text-white">
                      {sb.targetViceOrDistractionTh}
                    </h4>

                    {sb.mindfulPassphraseTh && (
                      <p className="text-xs text-stone-600 dark:text-stone-300 italic bg-stone-50 dark:bg-stone-800/50 p-2.5 rounded-lg border border-stone-100 dark:border-stone-800">
                        "{sb.mindfulPassphraseTh}"
                      </p>
                    )}

                    {sb.redirectHabitName && (
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
                        <span>↪ เบี่ยงไปสู่:</span>
                        <span className="font-bold">{sb.redirectHabitName}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                    <span className="text-xs text-stone-400">สลายแล้ว {sb.impulsesDefusedCount} ครั้ง</span>
                    <button
                      onClick={() => handleStartAirlock(sb)}
                      className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition-colors shadow-sm"
                    >
                      🛡️ เปิดด่านตรวจ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: ENVIRONMENTAL CUE PRIMING CHECKLIST */}
      {activeTab === 'staging' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 leading-relaxed flex items-center justify-between">
            <div>
              🌱 <strong>สถาปัตยกรรมการจัดวางทางเลือก (Choice Architecture Priming):</strong> จัดวางสิ่งของและสิ่งแวดล้อมไว้ตั้งแต่คืนก่อนหน้า
              เพื่อให้ตอนเช้าไม่ต้องใช้พลังใจแม้แต่น้อย
            </div>
            <div className="text-right pl-4">
              <span className="text-xs font-semibold">คะแนนความพร้อม: </span>
              <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                {overview.overallEnvironmentalReadinessScore}%
              </span>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-stone-900 dark:text-white">
              รายการคิวสิ่งแวดล้อมที่ต้องเตรียม (Environmental Priming Checklist)
            </h3>

            <div className="space-y-2.5">
              {cues.map((cue) => (
                <div
                  key={cue.id}
                  onClick={() => handleToggleCue(cue.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    cue.isStaged
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-stone-800 dark:text-stone-200'
                      : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={cue.isStaged}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer"
                    />
                    <div>
                      <div className={`text-xs font-medium ${cue.isStaged ? 'line-through opacity-80' : ''}`}>
                        {cue.cueDescriptionTh}
                      </div>
                      <div className="text-[10px] text-stone-400 capitalize">ตำแหน่ง: {cue.locationContext}</div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      cue.isStaged
                        ? 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                        : 'bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {cue.isStaged ? 'พร้อมแล้ว' : 'ยังไม่จัด'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
