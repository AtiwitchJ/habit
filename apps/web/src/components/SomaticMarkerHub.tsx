import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  calculateVisceralResistanceCoefficient,
  getSomaticBlockadeStatus,
  calculateSomaticValenceShift,
  calculateInteroceptiveCoherenceGauge,
  calculateVagalResonancePranaBonus,
  recommendOptimalProtocol,
  getSomaticProtocolsCatalog,
  evaluateSomaticIntervention,
  aggregateSomaticProfile,
  simulateBiofeedbackWave,
  type VisceralTensionVector,
  type SomaticBlockadeStatus,
  type SomaticDecouplerProtocol,
  type SomaticInterventionSession,
  type SomaticMarkerProfile,
} from '@habit/core/somaticMarker';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface SomaticMarkerHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  SESSIONS: 'habit_somatic_intervention_sessions_v1',
  PROFILES: 'habit_somatic_marker_profiles_v1',
};

// Web Audio API generator for somatic vagal frequencies
function playSomaticAudioTone(type: '432hz_drone' | 'vagal_hum' | 'heartbeat' | 'relief_chime') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === '432hz_drone') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(432.0, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.15, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.6);
    } else if (type === 'heartbeat') {
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(65, now + offset);
        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    } else if (type === 'relief_chime') {
      [528, 660, 792].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        gain.gain.setValueAtTime(0.01, now + idx * 0.15);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.15 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.15);
        osc.stop(now + idx * 0.15 + 0.85);
      });
    }
  } catch {
    // Audio context not allowed or unsupported in environment
  }
}

export const SomaticMarkerHub: React.FC<SomaticMarkerHubProps> = ({
  userPrana,
  habits = [],
  onAwardPrana,
  onSyncNotification,
}) => {
  // Available habit selection
  const defaultHabits: HabitItem[] = useMemo(
    () => [
      { id: 'h_deep_work', name: 'สมาธิเขียนโค้ดเชิงลึก (Deep Work Coding)', icon: '💻' },
      { id: 'h_workout', name: 'ออกกำลังกายยกเวท (Resistance Training)', icon: '🏋️‍♂️' },
      { id: 'h_reading', name: 'อ่านงานวิจัยประสาทวิทยา (Neuroscience Reading)', icon: '📖' },
      { id: 'h_meditation', name: 'นั่งสมาธิเคลียร์สมอง (Mindfulness Reset)', icon: '🧘‍♀️' },
    ],
    []
  );

  const activeHabitList = habits.length > 0 ? habits : defaultHabits;
  const [selectedHabitId, setSelectedHabitId] = useState<string>(activeHabitList[0]?.id || 'h_deep_work');

  // Pre-Intervention Somatic Scans
  const [thoracicTension, setThoracicTension] = useState<number>(0.70); // 70%
  const [entericTension, setEntericTension] = useState<number>(0.55);   // 55%
  const [muscularTension, setMuscularTension] = useState<number>(0.45); // 45%
  const [preSMV, setPreSMV] = useState<number>(-2.5); // Negative valence (dread/resistance)

  // Protocols Catalog
  const protocols = useMemo(() => getSomaticProtocolsCatalog(), []);
  const [selectedProtocolId, setSelectedProtocolId] = useState<string>('proto_thoracic_sigh');

  // Computed Live VRC and Blockade Status
  const currentPreTension: VisceralTensionVector = useMemo(
    () => ({
      thoracic: thoracicTension,
      enteric: entericTension,
      muscular: muscularTension,
    }),
    [thoracicTension, entericTension, muscularTension]
  );

  const currentVRC = useMemo(
    () => calculateVisceralResistanceCoefficient(currentPreTension),
    [currentPreTension]
  );

  const currentBlockadeStatus = useMemo(
    () => getSomaticBlockadeStatus(currentVRC),
    [currentVRC]
  );

  // Auto-recommend optimal protocol when tension changes
  useEffect(() => {
    const recommended = recommendOptimalProtocol(currentPreTension);
    setSelectedProtocolId(recommended.id);
  }, [currentPreTension]);

  // Session execution state
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);
  const [sessionTimeRemaining, setSessionTimeRemaining] = useState<number>(45);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [vagalWaveValue, setVagalWaveValue] = useState<number>(0.40);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Post-Intervention state
  const [isPostScanReady, setIsPostScanReady] = useState<boolean>(false);
  const [postThoracic, setPostThoracic] = useState<number>(0.20);
  const [postEnteric, setPostEnteric] = useState<number>(0.15);
  const [postMuscular, setPostMuscular] = useState<number>(0.20);
  const [postSMV, setPostSMV] = useState<number>(3.0);
  const [latestSessionResult, setLatestSessionResult] = useState<SomaticInterventionSession | null>(null);

  // Persistent storage for historical sessions
  const [sessionsHistory, setSessionsHistory] = useState<SomaticInterventionSession[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const habitProfile: SomaticMarkerProfile = useMemo(
    () => aggregateSomaticProfile(selectedHabitId, sessionsHistory),
    [selectedHabitId, sessionsHistory]
  );

  // Breathing pacer animation loop
  useEffect(() => {
    if (!isSessionActive) return;

    const currentProtocol = protocols.find(p => p.id === selectedProtocolId);
    const duration = currentProtocol?.durationSeconds || 45;
    setSessionTimeRemaining(duration);

    // Audio cue start
    playSomaticAudioTone('heartbeat');

    const interval = setInterval(() => {
      setSessionTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsSessionActive(false);
          setIsPostScanReady(true);
          playSomaticAudioTone('relief_chime');
          return 0;
        }

        const elapsed = duration - prev;
        const cycle = elapsed % 8; // 8-second cycle (3s inhale, 1s hold, 4s exhale)
        if (cycle < 3) {
          setBreathPhase('inhale');
          setVagalWaveValue(0.40 + (cycle / 3) * 0.25);
        } else if (cycle < 4) {
          setBreathPhase('hold');
          setVagalWaveValue(0.65);
        } else {
          setBreathPhase('exhale');
          setVagalWaveValue(0.75 - ((cycle - 4) / 4) * 0.15);
          if (cycle === 4) {
            playSomaticAudioTone('432hz_drone');
          }
        }

        return prev - 1;
      });
    }, 1000);

    timerRef.current = interval;
    return () => clearInterval(interval);
  }, [isSessionActive, selectedProtocolId, protocols]);

  const handleStartDecoupler = () => {
    setIsSessionActive(true);
    setIsPostScanReady(false);
  };

  const handleCancelSession = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsSessionActive(false);
  };

  const handleCompletePostScan = () => {
    const postTension: VisceralTensionVector = {
      thoracic: postThoracic,
      enteric: postEnteric,
      muscular: postMuscular,
    };

    const session = evaluateSomaticIntervention({
      habitId: selectedHabitId,
      preTension: currentPreTension,
      preSMV,
      protocolId: selectedProtocolId,
      postTension,
      postSMV,
    });

    setLatestSessionResult(session);
    const updatedHistory = [session, ...sessionsHistory].slice(0, 50);
    setSessionsHistory(updatedHistory);

    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updatedHistory));
    } catch {
      // ignore
    }

    if (session.pranaBonus > 0) {
      onAwardPrana(session.pranaBonus);
      if (onSyncNotification) {
        onSyncNotification(
          `🌿 ปลดเบรกสรีระสำเร็จ! ได้รับ Vagal Resonance Prana +${session.pranaBonus} แต้ม (ΔSMV +${session.deltaSMV})`
        );
      }
    }

    setIsPostScanReady(false);
  };

  // Status Badge Colors & Labels
  const blockadeBadgeConfig: Record<SomaticBlockadeStatus, { label: string; bg: string; text: string; icon: string }> = {
    acute_blockade: {
      label: 'สภาวะต่อต้านรุนแรง (Acute Blockade)',
      bg: 'bg-rose-500/20 border-rose-500/40',
      text: 'text-rose-400',
      icon: '🚨',
    },
    moderate_friction: {
      label: 'มีแรงต้านปานกลาง (Moderate Friction)',
      bg: 'bg-amber-500/20 border-amber-500/40',
      text: 'text-amber-400',
      icon: '⚠️',
    },
    somatic_ease: {
      label: 'ร่างกายพร้อมปานกลาง (Somatic Ease)',
      bg: 'bg-sky-500/20 border-sky-500/40',
      text: 'text-sky-400',
      icon: '🌊',
    },
    frictionless_flow: {
      label: 'ร่างกายเปิดรับสมบูรณ์ (Frictionless Flow)',
      bg: 'bg-emerald-500/20 border-emerald-500/40',
      text: 'text-emerald-400',
      icon: '✨',
    },
  };

  const selectedProtoObj = protocols.find(p => p.id === selectedProtocolId) || protocols[0];

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6 space-y-6 text-slate-100 font-sans">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-900/40 via-cyan-900/30 to-indigo-950/40 border border-teal-500/30 p-6 backdrop-blur-md shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Sprint 71 Neuro-Somatic Engine
              </span>
              <span className="text-xs text-slate-400">Antonio Damasio & Bud Craig Insula Architecture</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight bg-gradient-to-r from-teal-200 via-cyan-100 to-indigo-200 bg-clip-text text-transparent">
              Interoceptive Attunement & Somatic Marker Decoupler
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              ตรวจวัดแรงต้านใต้จิตสำนึก (Visceral Tension) ผ่านหน้าอก ช่องท้อง และกราม พร้อมปลดล็อกภาวะแช่แข็งด้วยคลื่นกระตุ้นเส้นประสาทเวกัส (Vagus Nerve) ก่อนเริ่มลงมือทำนิสัย
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-xl border border-teal-500/20">
            <div className="text-right">
              <div className="text-xs text-slate-400">พลังปราณสะสม</div>
              <div className="text-xl font-black text-amber-400">{userPrana.toLocaleString()} ⚡</div>
            </div>
            <div className="h-8 w-px bg-slate-700" />
            <div className="text-right">
              <div className="text-xs text-slate-400">Coherence Index</div>
              <div className="text-xl font-black text-cyan-400">
                {(habitProfile.coherenceGaugeScore * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Habit Selector Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {activeHabitList.map((h) => {
          const isSelected = h.id === selectedHabitId;
          return (
            <button
              key={h.id}
              onClick={() => setSelectedHabitId(h.id)}
              className={`px-4 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition-all shrink-0 ${
                isSelected
                  ? 'bg-teal-600 text-white shadow-lg shadow-teal-500/20 border border-teal-400/40'
                  : 'bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-700/50'
              }`}
            >
              <span>{h.icon || '🎯'}</span>
              <span>{h.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Body Scanner vs Protocol Runner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: 3-Point Visceral Scanner (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
                <span>🫀</span> เครื่องสแกนสรีระ 3 จุด (Visceral Scanner)
              </h2>
              <span className="text-xs text-teal-400 font-mono">10s Self-Report</span>
            </div>

            {/* Tension Slider 1: Thoracic */}
            <div className="space-y-1.5 mb-4">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">1. หน้าอกและการหายใจ (Thoracic / Chest)</span>
                <span className="font-mono text-cyan-400">{(thoracicTension * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={thoracicTension}
                onChange={(e) => setThoracicTension(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>หายใจโล่งสบาย</span>
                <span>แน่นหน้าอก / หายใจสั้นตื้น</span>
              </div>
            </div>

            {/* Tension Slider 2: Enteric */}
            <div className="space-y-1.5 mb-4">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">2. ช่องท้องและลิ้นปี่ (Enteric / Gut)</span>
                <span className="font-mono text-amber-400">{(entericTension * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={entericTension}
                onChange={(e) => setEntericTension(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>ท้องนุ่มอบอุ่น</span>
                <span>มวนท้อง / โหวงในลิ้นปี่</span>
              </div>
            </div>

            {/* Tension Slider 3: Muscular */}
            <div className="space-y-1.5 mb-4">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">3. กรามและสะบักคอ (Masseter & Trapezius)</span>
                <span className="font-mono text-indigo-400">{(muscularTension * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={muscularTension}
                onChange={(e) => setMuscularTension(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>กรามและไหล่ผ่อนคลาย</span>
                <span>กัดฟันเกร็ง / ไหล่ยกเกร็ง</span>
              </div>
            </div>

            {/* Valence Slider (Pre-SMV) */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">ความรู้สึกต่อสิ่งที่จะทำ (Valence SMV)</span>
                <span className={`font-mono font-bold ${preSMV >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {preSMV > 0 ? `+${preSMV.toFixed(1)}` : preSMV.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min="-5"
                max="5"
                step="0.5"
                value={preSMV}
                onChange={(e) => setPreSMV(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>-5.0 กลัว/ผัดวัน</span>
                <span>0.0 เฉยๆ</span>
                <span>+5.0 อยากทำทันที</span>
              </div>
            </div>

            {/* Coefficient Summary Card */}
            <div className="mt-5 p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Visceral Resistance (VRC)</div>
                <div className="text-2xl font-black font-mono text-white mt-0.5">
                  {(currentVRC * 100).toFixed(1)}%
                </div>
              </div>

              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                  blockadeBadgeConfig[currentBlockadeStatus].bg
                } ${blockadeBadgeConfig[currentBlockadeStatus].text}`}
              >
                <span>{blockadeBadgeConfig[currentBlockadeStatus].icon}</span>
                <span>{blockadeBadgeConfig[currentBlockadeStatus].label}</span>
              </div>
            </div>
          </div>

          {/* Habit Somatic Health Card */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 text-xs space-y-2">
            <div className="text-slate-400 font-medium">สถิติสรีระของนิสัยนี้:</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400">จุดตึงเครียดเด่น:</span>
                <div className="font-semibold text-slate-200 capitalize mt-0.5">
                  {habitProfile.predominantTensionZone === 'thoracic'
                    ? '🫁 หน้าอก (Thoracic)'
                    : habitProfile.predominantTensionZone === 'enteric'
                    ? '🌾 ช่องท้อง (Enteric)'
                    : habitProfile.predominantTensionZone === 'muscular'
                    ? '💪 กราม/คอ (Muscular)'
                    : '⚖️ สมดุลทุกจุด'}
                </div>
              </div>

              <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400">อัตราปลดล็อกสำเร็จ:</span>
                <div className="font-semibold text-emerald-400 mt-0.5">
                  {(habitProfile.successRate * 100).toFixed(0)}% ({habitProfile.successfulDecouplings}/{habitProfile.totalDecouplingSessions})
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Somatic Decoupler Protocol & Live Session (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
            {/* Protocol Selector Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
                  <span>🌿</span> โปรโตคอลคลายตัวสรีระ (Decoupler Protocol)
                </h2>
                <div className="text-xs text-teal-400 mt-0.5">
                  แนะนำอัตโนมัติจากเวกเตอร์ความตึงเครียดของร่างกาย
                </div>
              </div>

              <select
                value={selectedProtocolId}
                onChange={(e) => setSelectedProtocolId(e.target.value)}
                disabled={isSessionActive}
                className="bg-slate-800 text-xs text-slate-200 rounded-lg px-3 py-2 border border-slate-700 focus:outline-none focus:border-teal-500 disabled:opacity-50"
              >
                {protocols.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameTh} ({p.durationSeconds}s)
                  </option>
                ))}
              </select>
            </div>

            {/* Protocol Detail Banner */}
            <div className="p-4 rounded-xl bg-slate-800/40 border border-teal-500/20 mb-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-teal-300">{selectedProtoObj.nameTh}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-teal-900/60 text-teal-300 border border-teal-500/30 font-mono">
                  ⏱️ {selectedProtoObj.durationSeconds} วินาที
                </span>
              </div>
              <p className="text-xs text-slate-400 italic">
                "{selectedProtoObj.physiologicalRationale}"
              </p>
            </div>

            {/* Interactive Session Runner or Inactive Guidance */}
            {!isSessionActive && !isPostScanReady && (
              <div className="space-y-4">
                <div className="space-y-2 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
                  <div className="text-xs font-semibold text-slate-300 mb-1">ขั้นตอนปฏิบัติทางสรีรวิทยา:</div>
                  {selectedProtoObj.stepsTh.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <span className="w-5 h-5 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0 font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleStartDecoupler}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-400 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98]"
                >
                  <span>🌬️</span> เริ่มต้นโปรโตคอลปลดล็อกสรีระ ({selectedProtoObj.durationSeconds} วินาที)
                </button>
              </div>
            )}

            {/* Live Active Session: Pulsing Orb */}
            {isSessionActive && (
              <div className="py-8 flex flex-col items-center justify-center space-y-6">
                <div className="relative flex items-center justify-center">
                  {/* Pulsing Breathing Orb */}
                  <div
                    className={`w-36 h-36 rounded-full flex items-center justify-center transition-all duration-1000 shadow-2xl ${
                      breathPhase === 'inhale'
                        ? 'scale-125 bg-gradient-to-tr from-cyan-500/40 to-teal-400/50 shadow-cyan-500/40 border-2 border-cyan-300'
                        : breathPhase === 'hold'
                        ? 'scale-125 bg-gradient-to-tr from-amber-500/40 to-teal-400/50 shadow-amber-500/40 border-2 border-amber-300'
                        : 'scale-90 bg-gradient-to-tr from-indigo-500/40 to-teal-600/40 shadow-indigo-500/30 border-2 border-indigo-400'
                    }`}
                  >
                    <div className="text-center">
                      <div className="text-3xl font-black font-mono text-white">
                        {sessionTimeRemaining}s
                      </div>
                      <div className="text-xs font-bold uppercase tracking-wider text-teal-200 mt-1">
                        {breathPhase === 'inhale' ? 'สูดลมหายใจเข้า' : breathPhase === 'hold' ? 'กลั้นสบายๆ' : 'ผ่อนลมหายใจออก'}
                      </div>
                    </div>
                  </div>

                  {/* Radiating wave ring */}
                  <div className="absolute w-48 h-48 rounded-full border border-teal-500/30 animate-ping pointer-events-none" />
                </div>

                <div className="text-center space-y-1 max-w-sm">
                  <div className="text-xs text-slate-300 font-medium">
                    {breathPhase === 'inhale'
                      ? 'สูดทางจมูกช้าๆ ลึกๆ ขยายปอดและกะบังลม'
                      : breathPhase === 'hold'
                      ? 'พักสักครู่ สัมผัสความสงบนิ่ง'
                      : 'ปล่อยลมออกยาวๆ ทางปาก คลายกล้ามเนื้อและลดชีพจร'}
                  </div>
                  <div className="text-[11px] text-teal-400 font-mono">
                    Vagal Tone Stimulus: {(vagalWaveValue * 100).toFixed(0)}%
                  </div>
                </div>

                <button
                  onClick={handleCancelSession}
                  className="px-4 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/40 transition-colors"
                >
                  ยกเลิกเซสชัน
                </button>
              </div>
            )}

            {/* Post-Intervention Scan Assessment */}
            {isPostScanReady && (
              <div className="space-y-4 p-4 rounded-xl bg-teal-950/30 border border-teal-500/30 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-teal-300 flex items-center gap-1.5">
                    <span>✨</span> บันทึกการคลายตัวหลังโปรโตคอล (Post-Intervention Re-Scan)
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">Decoupled!</span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-300">อก/หายใจ</label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={postThoracic}
                      onChange={(e) => setPostThoracic(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded accent-teal-400"
                    />
                    <div className="text-[10px] text-teal-400 font-mono mt-0.5">{(postThoracic * 100).toFixed(0)}%</div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-300">ท้อง/ลิ้นปี่</label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={postEnteric}
                      onChange={(e) => setPostEnteric(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded accent-amber-400"
                    />
                    <div className="text-[10px] text-amber-400 font-mono mt-0.5">{(postEnteric * 100).toFixed(0)}%</div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-300">กราม/สะบัก</label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={postMuscular}
                      onChange={(e) => setPostMuscular(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded accent-indigo-400"
                    />
                    <div className="text-[10px] text-indigo-400 font-mono mt-0.5">{(postMuscular * 100).toFixed(0)}%</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">ความรู้สึกตอนนี้ (Post-SMV Valence)</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {postSMV > 0 ? `+${postSMV.toFixed(1)}` : postSMV.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-5"
                    max="5"
                    step="0.5"
                    value={postSMV}
                    onChange={(e) => setPostSMV(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg accent-emerald-400"
                  />
                </div>

                <button
                  onClick={handleCompletePostScan}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
                >
                  <span>🎉</span> บันทึกผลลัพธ์และรับโบนัสปราณ (Complete & Claim Prana)
                </button>
              </div>
            )}
          </div>

          {/* Latest Session Receipt */}
          {latestSessionResult && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950/40 to-slate-900 border border-teal-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-300 flex items-center gap-1">
                  <span>✅</span> ผลการทดสอบล่าสุด (Intervention Result)
                </span>
                <span className="text-xs text-amber-400 font-bold">
                  + {latestSessionResult.pranaBonus} Prana Bonus ⚡
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="bg-slate-800/50 p-2 rounded-lg border border-slate-700/40">
                  <span className="text-slate-400 text-[10px]">ΔSMV Valence Shift</span>
                  <div className="font-mono font-bold text-emerald-400 mt-0.5">
                    +{latestSessionResult.deltaSMV.toFixed(1)}
                  </div>
                </div>

                <div className="bg-slate-800/50 p-2 rounded-lg border border-slate-700/40">
                  <span className="text-slate-400 text-[10px]">VRC Reduction</span>
                  <div className="font-mono font-bold text-cyan-400 mt-0.5">
                    {((latestSessionResult.preVRC - latestSessionResult.postVRC) * 100).toFixed(1)}%
                  </div>
                </div>

                <div className="bg-slate-800/50 p-2 rounded-lg border border-slate-700/40">
                  <span className="text-slate-400 text-[10px]">Coherence Index</span>
                  <div className="font-mono font-bold text-indigo-400 mt-0.5">
                    {(latestSessionResult.icg * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
