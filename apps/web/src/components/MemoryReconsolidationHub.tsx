import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  calculateBurstRiskProbability,
  calculateLabileStrength,
  calculateAmygdalaVmpfcSafetyIndex,
  determineExtinctionPhase,
  generateExtinctionBurstForecast,
  getSomatosensoryCounterActions,
  createExtinctionBurstProfile,
  openLabileReconsolidationSession,
  applySomaticCounterConditioning,
  evaluateShockAbsorber,
  getPrebuiltExtinctionArchetypes,
  type ExtinctionBurstProfile,
  type LabileReconsolidationSession,
  type SomatosensoryCounterAction,
  type ExtinctionPhase,
  type ShockAbsorberAssessment,
} from '@habit/core/memoryReconsolidation';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface MemoryReconsolidationHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  PROFILES: 'habit_extinction_profiles_v1',
  SESSIONS: 'habit_labile_sessions_v1',
  HISTORY: 'habit_shock_absorber_history_v1',
};

// Web Audio API helper for calming somatic soundscapes
function playSomaticAudioCue(type: 'zen_bell' | 'ocean_wave' | 'singing_bowl' = 'zen_bell') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'singing_bowl') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(432, now);
      osc.frequency.exponentialRampToValueAtTime(436, now + 2.5);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
      osc.start(now);
      osc.stop(now + 3.0);
    } else if (type === 'ocean_wave') {
      // Gentle low frequency hum
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(90, now + 3.0);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
      osc.start(now);
      osc.stop(now + 3.2);
    } else {
      // Crisp temple chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 1.5);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.start(now);
      osc.stop(now + 1.8);
    }
  } catch {
    // AudioContext blocked or not supported in silent environments
  }
}

export const MemoryReconsolidationHub: React.FC<MemoryReconsolidationHubProps> = ({
  userPrana,
  habits = [],
  onAwardPrana,
  onSyncNotification,
}) => {
  // ---------------------------------------------------------------------------
  // State Initialization
  // ---------------------------------------------------------------------------
  const [profiles, setProfiles] = useState<ExtinctionBurstProfile[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PROFILES);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return getPrebuiltExtinctionArchetypes();
  });

  const [selectedHabitId, setSelectedHabitId] = useState<string>(() => {
    return profiles[0]?.habitId || 'archetype-nicotine-vape';
  });

  const [activeSession, setActiveSession] = useState<LabileReconsolidationSession | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return null;
  });

  const [historyLogs, setHistoryLogs] = useState<Array<{
    timestamp: number;
    habitNameTh: string;
    actionNameTh: string;
    initialUrge: number;
    postUrge: number;
    pranaAwarded: number;
    asbiNew: number;
    peDelta: number;
  }>>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return [
      {
        timestamp: Date.now() - 36 * 3600 * 1000,
        habitNameTh: 'งดบุหรี่ไฟฟ้า / บุหรี่มวน',
        actionNameTh: 'Mammalian Dive Reflex',
        initialUrge: 9,
        postUrge: 3,
        pranaAwarded: 45,
        asbiNew: 0.74,
        peDelta: 3.5,
      },
      {
        timestamp: Date.now() - 60 * 3600 * 1000,
        habitNameTh: 'งดเลื่อนฟีดโซเชียลไร้จุดหมาย',
        actionNameTh: 'Physiological Vagal Sigh',
        initialUrge: 8,
        postUrge: 2,
        pranaAwarded: 45,
        asbiNew: 0.62,
        peDelta: 4.0,
      },
    ];
  });

  const [activeTab, setActiveTab] = useState<'labile_window' | 'burst_radar' | 'arsenal' | 'shock_absorber'>('labile_window');

  // Urge Trigger Modal / Form state
  const [triggerCueInput, setTriggerCueInput] = useState('');
  const [initialUrgeSlider, setInitialUrgeSlider] = useState(8);
  const [expectedPleasureSlider, setExpectedPleasureSlider] = useState(8);

  // Somatosensory Execution State
  const [selectedCounterActionId, setSelectedCounterActionId] = useState<string>('dive-reflex-cold');
  const [isCounterActionActive, setIsCounterActionActive] = useState(false);
  const [actionCountdownSeconds, setActionCountdownSeconds] = useState(0);
  const [postUrgeSlider, setPostUrgeSlider] = useState(3);
  const [somaticReliefSlider, setSomaticReliefSlider] = useState(8);
  const [recentAssessment, setRecentAssessment] = useState<ShockAbsorberAssessment | null>(null);

  // Time ticker for Labile Window decay calculation
  const [clockTick, setClockTick] = useState(0);

  // Available somatic counter-actions
  const counterActions = useMemo(() => getSomatosensoryCounterActions(), []);

  // Current active profile
  const currentProfile = useMemo(() => {
    return profiles.find((p) => p.habitId === selectedHabitId) || profiles[0];
  }, [profiles, selectedHabitId]);

  // Forecast points for 30 days
  const forecastPoints = useMemo(() => {
    if (!currentProfile) return [];
    return generateExtinctionBurstForecast(currentProfile.daysSinceCessation);
  }, [currentProfile]);

  // Active Labile Metrics (computed on clock ticks)
  const labileMetrics = useMemo(() => {
    if (!activeSession) return null;
    const elapsedMinutes = Math.max(0, Math.floor((Date.now() - activeSession.reactivationTimestamp) / (60 * 1000)));
    const labileStrength = calculateLabileStrength(elapsedMinutes);
    const isWindowOpen = elapsedMinutes <= 240;
    const remainingMinutes = Math.max(0, 240 - elapsedMinutes);

    return {
      elapsedMinutes,
      labileStrength,
      isWindowOpen,
      remainingMinutes,
    };
  }, [activeSession, clockTick]);

  // Persist State
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    } catch {}
  }, [profiles]);

  useEffect(() => {
    try {
      if (activeSession) {
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(activeSession));
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSIONS);
      }
    } catch {}
  }, [activeSession]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(historyLogs));
    } catch {}
  }, [historyLogs]);

  // 1-minute ticker for labile decay
  useEffect(() => {
    const timer = setInterval(() => {
      setClockTick((prev) => prev + 1);
    }, 15000); // tick every 15s for lively countdown
    return () => clearInterval(timer);
  }, []);

  // Somatosensory Action Timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isCounterActionActive && actionCountdownSeconds > 0) {
      interval = setInterval(() => {
        setActionCountdownSeconds((sec) => {
          if (sec <= 1) {
            setIsCounterActionActive(false);
            playSomaticAudioCue('zen_bell');
            return 0;
          }
          return sec - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCounterActionActive, actionCountdownSeconds]);

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleOpenUrgeSession = () => {
    if (!currentProfile) return;
    const cueDesc = triggerCueInput.trim() || 'ความรู้สึกอยากฉับพลันขณะเผชิญความกดดัน';

    const session = openLabileReconsolidationSession({
      habitId: currentProfile.habitId,
      habitNameTh: currentProfile.habitNameTh,
      triggerCueDescriptionTh: cueDesc,
      initialUrgeIntensity: initialUrgeSlider,
      expectedVicePleasureScore: expectedPleasureSlider,
    });

    setActiveSession(session);
    setRecentAssessment(null);
    setTriggerCueInput('');
    playSomaticAudioCue('ocean_wave');

    if (onSyncNotification) {
      onSyncNotification(`🌊 เปิด Labile Window 4 ชม. สำหรับ "${currentProfile.habitNameTh}" สำเร็จ`);
    }
  };

  const handleStartSomaticCounterAction = (action: SomatosensoryCounterAction) => {
    setSelectedCounterActionId(action.id);
    setActionCountdownSeconds(action.durationSeconds);
    setIsCounterActionActive(true);
    playSomaticAudioCue('singing_bowl');
  };

  const handleCompleteCounterConditioning = () => {
    if (!activeSession || !currentProfile) return;
    const action = counterActions.find((a) => a.id === selectedCounterActionId) || counterActions[0];

    const completedSession = applySomaticCounterConditioning(
      activeSession,
      action,
      postUrgeSlider,
      somaticReliefSlider,
      Date.now()
    );

    const { updatedProfile, assessment } = evaluateShockAbsorber(currentProfile, completedSession);

    // Update profiles
    setProfiles((prev) =>
      prev.map((p) => (p.habitId === updatedProfile.habitId ? updatedProfile : p))
    );

    // Award Prana
    onAwardPrana(completedSession.pranaEarned);

    // Log history
    setHistoryLogs((prev) => [
      {
        timestamp: Date.now(),
        habitNameTh: currentProfile.habitNameTh,
        actionNameTh: action.nameTh,
        initialUrge: activeSession.initialUrgeIntensity,
        postUrge: postUrgeSlider,
        pranaAwarded: completedSession.pranaEarned,
        asbiNew: assessment.newASBI,
        peDelta: completedSession.predictionErrorDelta,
      },
      ...prev.slice(0, 24),
    ]);

    setRecentAssessment(assessment);
    setActiveSession(null);
    setIsCounterActionActive(false);
    playSomaticAudioCue('zen_bell');

    if (onSyncNotification) {
      onSyncNotification(`✨ สลายรอยความจำสำเร็จ! รับ +${completedSession.pranaEarned} Prana และปกป้อง Streak 100%`);
    }
  };

  // Helper formatting
  const formatMinutesRemaining = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h} ชม. ${m} นาที`;
  };

  const getPhaseBadge = (phase: ExtinctionPhase) => {
    switch (phase) {
      case 'honeymoon':
        return { label: 'Honeymoon (ราบรื่น)', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      case 'extinction_burst_active':
        return { label: 'Extinction Burst Zone 🔥 (จุดเสี่ยงสูงสุด)', color: 'bg-rose-100 text-rose-800 border-rose-400 font-bold animate-pulse' };
      case 'synaptic_remodeling':
        return { label: 'Synaptic Remodeling 🧬 (จัดระเบียบตัวรับ)', color: 'bg-amber-100 text-amber-800 border-amber-300' };
      case 'consolidated_extinction':
        return { label: 'Consolidated Extinction 🏆 (สลายถาวร)', color: 'bg-indigo-100 text-indigo-800 border-indigo-300' };
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-16 font-sans">
      {/* --------------------------------------------------------------------- */}
      {/* 1. Header Banner & Biological Mission */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-500/20 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 border border-indigo-400/30 rounded-full text-xs font-medium text-indigo-300">
              <span>🧬 Karim Nader & Joseph LeDoux Neurobiology Protocol</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>Sprint 69</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <span>🧠 ปรับแก้รอยความจำ & ซับแรงกระแทกความอยาก</span>
            </h1>
            <p className="text-sm text-indigo-200/90 max-w-2xl leading-relaxed">
              สลายวงจรความเคยชินระดับชีววิทยาด้วยหน้าต่างพลาสติก 4 ชั่วโมง (Labile Reconsolidation Window)
              พร้อมระบบทำนายคลื่นตระหนก Extinction Burst วันที่ 10–14 ปกป้อง Streak 100% ปราศจากความรู้สึกล้มเหลว
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-col items-start sm:items-end justify-between gap-2 border-t sm:border-t-0 sm:border-l border-indigo-500/30 pt-4 sm:pt-0 sm:pl-6">
            <div className="text-left sm:text-right">
              <span className="text-xs text-indigo-300/80 block">พลังปราณ (Prana) ปัจจุบัน</span>
              <span className="text-2xl sm:text-3xl font-black text-amber-300 drop-shadow flex items-center sm:justify-end gap-1.5">
                ✨ {userPrana}
              </span>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-indigo-300/80 block">Streak Invariant</span>
              <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/40">
                🛡️ ป้องกัน Streak ถาวร
              </span>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* Habit Profile Selector Bar */}
        {/* ------------------------------------------------------------------- */}
        <div className="mt-6 pt-5 border-t border-indigo-800/60 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-indigo-200">เลือกนิสัย/พฤติกรรมที่กำลังปรับเปลี่ยน:</span>
          <div className="flex flex-wrap gap-2">
            {profiles.map((p) => {
              const isSelected = p.habitId === selectedHabitId;
              return (
                <button
                  key={p.habitId}
                  type="button"
                  onClick={() => {
                    setSelectedHabitId(p.habitId);
                    setRecentAssessment(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-400'
                      : 'bg-slate-800/80 text-indigo-200 hover:bg-slate-700/80 border border-indigo-700/40'
                  }`}
                >
                  {p.habitNameTh}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 2. Real-time Biological Vitals Dashboard */}
      {/* --------------------------------------------------------------------- */}
      {currentProfile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Metric 1: Extinction Phase */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span className="font-medium">ระยะเวลาเลิกสะสม (Day)</span>
              <span>📅 วันที่ {currentProfile.daysSinceCessation}</span>
            </div>
            <div className="space-y-1">
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs border ${getPhaseBadge(currentProfile.extinctionPhase).color}`}>
                {getPhaseBadge(currentProfile.extinctionPhase).label}
              </span>
              <p className="text-[11px] text-slate-500 pt-1">
                {currentProfile.daysSinceCessation >= 8 && currentProfile.daysSinceCessation <= 16
                  ? 'อยู่ในโซน Basal Ganglia Panic Surge'
                  : 'อยู่นอกโซนความตระหนกเฉียบพลัน'}
              </p>
            </div>
          </div>

          {/* Metric 2: Hazard Risk */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span className="font-medium">ความเสี่ยงคลื่นตระหนก P_burst</span>
              <span>⚡ Hazard Risk</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-rose-600">
                  {Math.round(currentProfile.burstRiskProbability * 100)}%
                </span>
                <span className="text-xs text-slate-500">
                  (โมเดล Log-Normal พีกวันที่ 12)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-rose-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.round(currentProfile.burstRiskProbability * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Metric 3: Amygdala-VMPFC Safety Index (ASBI) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span className="font-medium">ดัชนีควบคุมสมองส่วนหน้า (ASBI)</span>
              <span>🧠 VMPFC Safety</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-indigo-600">
                  {currentProfile.amygdalaVmpfcSafetyIndex.toFixed(2)}
                </span>
                <span className="text-xs text-slate-500">
                  / 1.00 ({currentProfile.amygdalaVmpfcSafetyIndex >= 0.70 ? 'เกราะหนาแน่น' : 'เกราะระดับกลาง'})
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.round(currentProfile.amygdalaVmpfcSafetyIndex * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Metric 4: Prana Harvested */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span className="font-medium">ปราณที่เก็บเกี่ยวจากความอยาก</span>
              <span>✨ Surfed Prana</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-amber-500">
                  +{currentProfile.totalPranaHarvestedFromSurges}
                </span>
                <span className="text-xs text-slate-500">
                  จาก {currentProfile.successfullySurgedEventsCount} คลื่นที่โต้สำเร็จ
                </span>
              </div>
              <p className="text-[11px] text-emerald-600 font-medium pt-2 flex items-center gap-1">
                <span>✓</span> ไม่เคยมีสตรีคร่วงหล่น (Zero Reset)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 3. Navigation Tabs */}
      {/* --------------------------------------------------------------------- */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('labile_window')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'labile_window'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🌊</span>
          <span>หน้าต่าง 4 ชม. & โต้คลื่นฉุกเฉิน</span>
          {activeSession && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('burst_radar')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'burst_radar'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>📈</span>
          <span>เรดาร์ทำนายคลื่นความอยาก 30 วัน</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('arsenal')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'arsenal'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🧘</span>
          <span>คลังท่ากู้วิกฤตสรีรวิทยา (5 Somatic Resets)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('shock_absorber')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === 'shock_absorber'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🛡️</span>
          <span>เกราะซับแรงกระแทก & ป้องกัน AVE</span>
        </button>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* TAB 1: ACTIVE LABILE RECONSOLIDATION WINDOW */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'labile_window' && (
        <div className="space-y-6">
          {/* Active Labile Window Session Banner */}
          {activeSession && labileMetrics ? (
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-indigo-400/40 relative overflow-hidden">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>หน้าต่างพลาสติกเปิดอยู่ (Labile Window Active)</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    กำลังเผชิญหน้า: &quot;{activeSession.habitNameTh}&quot;
                  </h2>
                  <p className="text-xs sm:text-sm text-indigo-200">
                    สิ่งเร้า: <span className="italic text-white">&quot;{activeSession.triggerCueDescriptionTh}&quot;</span>
                  </p>
                  <p className="text-xs text-indigo-300">
                    ความอยากตั้งต้น: <span className="font-bold text-rose-400">{activeSession.initialUrgeIntensity}/10</span> |
                    ความสุขที่สมองคิดว่าจะได้: <span className="font-bold text-amber-300">{activeSession.expectedVicePleasureScore}/10</span>
                  </p>
                </div>

                {/* Hourglass Timer Card */}
                <div className="bg-slate-800/90 border border-indigo-400/30 rounded-2xl p-5 text-center min-w-[220px]">
                  <span className="text-xs text-indigo-300 block mb-1">เวลาหน้าต่างพลาสติกที่เหลือ</span>
                  <div className="text-2xl font-black text-emerald-300 tracking-tight">
                    ⏳ {formatMinutesRemaining(labileMetrics.remainingMinutes)}
                  </div>
                  <div className="mt-2 text-xs text-slate-300">
                    ผ่านไปแล้ว {labileMetrics.elapsedMinutes} นาที | พลาสติกซิตี้:
                    <span className="font-bold text-amber-300 ml-1">
                      {Math.round(labileMetrics.labileStrength * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2 mt-2 overflow-hidden">
                    <div
                      className="bg-emerald-400 h-full transition-all duration-300"
                      style={{ width: `${Math.round(labileMetrics.labileStrength * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Biological Plasticity Window Stage Visualizer */}
              <div className="mt-6 pt-5 border-t border-indigo-700/50">
                <span className="text-xs font-semibold text-indigo-200 block mb-3">
                  ระยะของกระบวนการสลายรอยจำ (Reconsolidation Timeline):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className={`p-3 rounded-xl border ${
                    labileMetrics.elapsedMinutes < 15
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400'
                  }`}>
                    <span className="font-bold block">1. Destabilization (0–15 นาที)</span>
                    <span className="text-[11px]">โปรตีนจุดเชื่อมต่อประสาทคลายตัว เริ่มไม่เสถียร</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${
                    labileMetrics.elapsedMinutes >= 15 && labileMetrics.elapsedMinutes <= 90
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 ring-2 ring-emerald-400/40'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400'
                  }`}>
                    <span className="font-bold block">2. Golden Re-encoding (15–90 นาที)</span>
                    <span className="text-[11px]">ช่วงเวลาทองสูงสุด! สลายรอยจำได้แรงขึ้น 2.5 เท่า</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${
                    labileMetrics.elapsedMinutes > 90
                      ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-200'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400'
                  }`}>
                    <span className="font-bold block">3. Synaptic Lock-in (90–240 นาที)</span>
                    <span className="text-[11px]">เซลล์เริ่มสังเคราะห์โปรตีนใหม่ผนึกรอยจำเดิมกลับ</span>
                  </div>
                </div>
              </div>

              {/* Somatosensory Counter-Action Execution Panel */}
              <div className="mt-6 pt-6 border-t border-indigo-700/50 bg-slate-900/60 rounded-2xl p-5 border border-indigo-500/20">
                <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                  <span>🧘 เลือกท่ากู้วิกฤตสรีรวิทยาเพื่อสร้าง Prediction Error (Δ_PE):</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  {counterActions.map((action) => {
                    const isSelected = action.id === selectedCounterActionId;
                    return (
                      <div
                        key={action.id}
                        onClick={() => setSelectedCounterActionId(action.id)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-md ring-1 ring-indigo-400'
                            : 'bg-slate-800/50 border-slate-700 text-indigo-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold text-xs mb-1">
                          <span>{action.nameTh}</span>
                          <span className="text-[10px] px-2 py-0.5 bg-slate-700 rounded text-amber-300">
                            ⏱️ {action.durationSeconds}s
                          </span>
                        </div>
                        <p className="text-[11px] text-indigo-300/80 line-clamp-2">
                          {action.physiologicalMechanismTh}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Countdown / In-Action Display */}
                {isCounterActionActive ? (
                  <div className="bg-indigo-950/80 border border-indigo-400/60 rounded-2xl p-6 text-center space-y-3">
                    <span className="text-xs uppercase tracking-wider text-indigo-300 font-semibold block">
                      กำลังฝึกปฏิบัติการสลายความอยากทางสรีรวิทยา
                    </span>
                    <div className="text-4xl sm:text-5xl font-black text-amber-300 animate-pulse">
                      ⏱️ {actionCountdownSeconds}s
                    </div>
                    <div className="text-xs text-indigo-200 max-w-md mx-auto leading-relaxed">
                      {counterActions.find((a) => a.id === selectedCounterActionId)?.instructionsTh.map((step, idx) => (
                        <p key={idx} className="py-0.5">• {step}</p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const action = counterActions.find((a) => a.id === selectedCounterActionId) || counterActions[0];
                        handleStartSomaticCounterAction(action);
                      }}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-2"
                    >
                      <span>▶️ เริ่มนับเวลาฝึกท่านี้ ({counterActions.find((a) => a.id === selectedCounterActionId)?.durationSeconds}s)</span>
                    </button>
                  </div>
                )}

                {/* Post-Intervention Feedback Form */}
                <div className="mt-6 pt-5 border-t border-slate-700 space-y-4">
                  <h4 className="text-xs font-bold text-indigo-200">
                    บันทึกผลลัพธ์หลังฝึกปฏิบัติการ:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>ระดับความอยากที่เหลืออยู่ (Post-Urge):</span>
                        <span className="font-bold text-rose-400">{postUrgeSlider}/10</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={postUrgeSlider}
                        onChange={(e) => setPostUrgeSlider(Number(e.target.value))}
                        className="w-full accent-rose-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>ความสงบผ่อนคลายที่สัมผัสได้จริง (Somatic Calm):</span>
                        <span className="font-bold text-emerald-400">{somaticReliefSlider}/10</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={somaticReliefSlider}
                        onChange={(e) => setSomaticReliefSlider(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveSession(null)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs hover:bg-slate-700"
                    >
                      ยกเลิกเซสชัน
                    </button>
                    <button
                      type="button"
                      onClick={handleCompleteCounterConditioning}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg transition-all flex items-center gap-2"
                    >
                      <span>✓ บันทึกการสลายรอยจำ & รับปราณ (+45 Prana)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* No Active Session - Trigger Form */
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <span className="p-3 bg-rose-100 text-rose-600 rounded-2xl text-xl">🌊</span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    ความอยากหรือสิ่งเร้าเพิ่งปะทุขึ้นมาใช่ไหม? (Reactivation Trigger)
                  </h3>
                  <p className="text-xs text-slate-500">
                    การกระตุ้นรอยจำเดิมจะเปิดหน้าต่างพลาสติก 4 ชั่วโมง การเข้าไปบันทึกและสลายมันทันทีจะลดทอนความเข้มข้นของรอยจำลงอย่างถาวร
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    อะไรเป็นสิ่งเร้าที่กระตุ้นความอยากรอบนี้? (Trigger Cue):
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น เพื่อนชวนสูบ, ทำงานเครียด, เห็นภาพอาหารในไอจี, ดึกแล้วเหงา..."
                    value={triggerCueInput}
                    onChange={(e) => setTriggerCueInput(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">ระดับความอยากตอนนี้ (Initial Urge):</span>
                      <span className="font-black text-rose-600 text-sm">{initialUrgeSlider}/10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={initialUrgeSlider}
                      onChange={(e) => setInitialUrgeSlider(Number(e.target.value))}
                      className="w-full accent-rose-600"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>1: แค่แวบมา</span>
                      <span>5: เริ่มรบกวนสมาธิ</span>
                      <span>10: อยากรุนแรงจนทุรนทุราย</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">สมองคาดหวังว่าจะสุข/โล่งแค่ไหนถ้าทำตาม:</span>
                      <span className="font-black text-amber-600 text-sm">{expectedPleasureSlider}/10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={expectedPleasureSlider}
                      onChange={(e) => setExpectedPleasureSlider(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>1: รู้สึกเฉยๆ</span>
                      <span>10: เชื่อว่าจะโล่งใจที่สุด</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleOpenUrgeSession}
                    className="px-6 py-3 bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-bold shadow-lg transition-all flex items-center gap-2"
                  >
                    <span>🌊 เปิดหน้าต่าง 4 ชม. สลายรอยความจำทันที (Start Labile Window)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Recent Assessment Card (if freshly logged) */}
          {recentAssessment && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <span>🛡️ ซับแรงกระแทกสำเร็จ (Streak Protected & Inoculated!)</span>
                <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded-full text-xs">
                  +{recentAssessment.pranaAwarded} Prana
                </span>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                {recentAssessment.aveInoculationMessageTh}
              </p>
              <p className="text-[11px] text-emerald-800/80 leading-relaxed">
                {recentAssessment.neurobiologicalExplanationTh}
              </p>
            </div>
          )}
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 2: EXTINCTION BURST 30-DAY HAZARD RADAR */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'burst_radar' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>📈 เรดาร์ทำนายคลื่นความอยาก 30 วัน (Extinction Burst Hazard Model)</span>
              </h3>
              <p className="text-xs text-slate-500">
                กราฟแจกแจงความน่าจะเป็นของการเกิด Basal Ganglia Panic Surge ตามสมการ Skewed Log-Normal (จุดพีก Days 10–14)
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> จุดวิกฤต (Burst Zone)
              </span>
              <span className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" /> วันปัจจุบันของคุณ
              </span>
            </div>
          </div>

          {/* Interactive Bar Chart Trajectory */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 overflow-x-auto">
            <div className="min-w-[640px] flex items-end justify-between gap-1 h-52 pt-8 pb-2">
              {forecastPoints.map((point) => {
                const heightPercent = Math.round(point.burstHazardProbability * 100);
                const isBurstZone = point.day >= 8 && point.day <= 16;
                const barColor = point.isCurrentDay
                  ? 'bg-indigo-600 ring-4 ring-indigo-300'
                  : isBurstZone
                  ? 'bg-rose-400 hover:bg-rose-500'
                  : point.isHistorical
                  ? 'bg-slate-300'
                  : 'bg-emerald-300 hover:bg-emerald-400';

                return (
                  <div
                    key={point.day}
                    className="flex-1 flex flex-col items-center justify-end h-full group relative"
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute -top-12 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow pointer-events-none transition-all z-20 whitespace-nowrap">
                      วันที่ {point.day}: ความเสี่ยง {Math.round(point.burstHazardProbability * 100)}%
                    </div>

                    {/* Bar */}
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${barColor}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                    {/* Day label */}
                    <span className={`text-[10px] mt-2 block font-medium ${
                      point.isCurrentDay ? 'text-indigo-600 font-bold' : 'text-slate-400'
                    }`}>
                      {point.day}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 mt-2">
              <span>Day 1: Honeymoon</span>
              <span className="font-bold text-rose-600">Days 10–14: Basal Ganglia Panic Surge</span>
              <span>Day 30+: Consolidated Extinction</span>
            </div>
          </div>

          {/* Scientific Context Card */}
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5 text-xs text-indigo-950 space-y-2">
            <span className="font-bold block text-sm text-indigo-900">
              💡 ทำไม 92% ของคนที่เปลี่ยนพฤติกรรมจึงถอดใจล้มเลิกในสัปดาห์ที่สอง?
            </span>
            <p className="leading-relaxed">
              ในแอปทั่วไปอย่าง Streaks หรือ Loop Habit Tracker มองว่าการสร้างนิสัยเป็นเส้นตรง (Linear) แต่ความจริงในสมองไม่ใช่แบบนั้น
              เมื่อเราหยุดพฤติกรรมเดิม วงจร Basal Ganglia จะส่งเสียงกรีดร้องตื่นตระหนกออกมาสูงสุดในวันที่ 10–14 เรียกว่า <strong>&quot;Extinction Burst&quot;</strong>
              หากผู้ใช้ไม่เข้าใจธรรมชาติข้อนี้ จะคิดว่าตนเอง &quot;ขาดความมุ่งมั่น&quot; จนเกิด Abstinence Violation Effect (AVE) และยอมแพ้ไปในที่สุด
            </p>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 3: SOMATOSENSORY COUNTER-ACTION ARSENAL */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'arsenal' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              🧘 คลังท่ากู้วิกฤตสรีรวิทยา (Evidence-Based Somatosensory Arsenal)
            </h3>
            <p className="text-xs text-slate-500">
              รวม 5 ท่าสลายความอยากทางกายภาพที่ได้รับการพิสูจน์แล้วว่ากระตุ้น Parasympathetic Nervous System ได้ภายในไม่กี่นาที
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {counterActions.map((action, idx) => (
              <div
                key={action.id}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-indigo-600">ท่าที่ {idx + 1} • {action.modality}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                      ศักยภาพสลาย {action.somaticReliefPotentialScore}/10
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mb-1">{action.nameTh}</h4>
                  <p className="text-xs text-slate-500 italic mb-3">{action.nameEn}</p>
                  <div className="space-y-1 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-3">
                    <span className="font-semibold block text-slate-900 mb-1">ขั้นตอนการทำ:</span>
                    {action.instructionsTh.map((inst, sIdx) => (
                      <p key={sIdx}>• {inst}</p>
                    ))}
                  </div>
                  <p className="text-[11px] text-indigo-900/80 leading-relaxed">
                    <strong>กลไกประสาท:</strong> {action.physiologicalMechanismTh}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">เวลาที่ใช้: {action.durationSeconds} วินาที</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('labile_window');
                      handleStartSomaticCounterAction(action);
                    }}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-lg transition-all"
                  >
                    ลองทำท่านี้ทันที →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 4: RELAPSE SHOCK-ABSORBER & INOCULATION HISTORY */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'shock_absorber' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>🛡️ เกราะซับแรงกระแทก & ป้องกัน Abstinence Violation Effect (AVE)</span>
            </h3>
            <p className="text-xs text-slate-500">
              ทุกครั้งที่คุณยอมรับความอยากและเข้ามาบันทึก ระบบจะไม่รีเซ็ต Streak ของคุณเป็น 0 วัน แต่จะถือว่าคุณกำลังฝึกโต้คลื่นและมอบปราณตอบแทน
            </p>
          </div>

          {/* Invariant Rule Display */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
              <span className="text-xs font-bold text-emerald-800 block">1. Zero Streak Reset Invariant</span>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                การมีความอยากหรือสะดุดไม่ใช่การเริ่มต้นใหม่จาก 0 วัน แต่เป็นสัญญาณว่าสมองกำลังคลายความเคยชิน
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1">
              <span className="text-xs font-bold text-amber-800 block">2. Inoculation Over Guilt</span>
              <p className="text-xs text-amber-900/80 leading-relaxed">
                ตัดวงจรความรู้สึกผิด (AVE) ด้วยคำอธิบายระดับประสาทวิทยาศาสตร์ เสริมสร้างความยืดหยุ่นทางจิตวิทยา
              </p>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-1">
              <span className="text-xs font-bold text-indigo-800 block">3. Prana Bounty Reward</span>
              <p className="text-xs text-indigo-900/80 leading-relaxed">
                มอบพลังปราณ +45 Prana ทุกครั้งที่โต้คลื่นสำเร็จ เพื่อตอบแทนสมองด้วยความภาคภูมิใจเชิงบวก
              </p>
            </div>
          </div>

          {/* History of Surged Craving Logs */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h4 className="text-xs font-bold text-slate-800">
              ประวัติการโต้คลื่นและสลายรอยจำที่ผ่านมา:
            </h4>
            {historyLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">ยังไม่มีประวัติการโต้คลื่น</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {historyLogs.map((log, i) => (
                  <div key={i} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{log.habitNameTh}</span>
                      <span className="text-slate-400 ml-2">ท่า: {log.actionNameTh}</span>
                      <div className="text-[11px] text-slate-500 pt-0.5">
                        ลดความอยาก: จาก <span className="text-rose-500 font-semibold">{log.initialUrge}</span> เหลือ{' '}
                        <span className="text-emerald-600 font-semibold">{log.postUrge}</span> | Δ_PE: {log.peDelta}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-full font-bold text-[11px]">
                        +{log.pranaAwarded} Prana
                      </span>
                      <span className="text-[10px] text-slate-400 block pt-1">
                        ASBI: {log.asbiNew.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
