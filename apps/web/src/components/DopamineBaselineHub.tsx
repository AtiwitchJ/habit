import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  calculateDopamineToneIndex,
  calculateCravingDecay,
  calculateHedonicContrast,
  getEpistemicFastingProtocols,
  getCravingSiphonExercises,
  getSensoryContrastPrompts,
  createEpistemicFastingSession,
  tickFastingSession,
  completeFastingSession,
  createCravingSiphonSession,
  tickCravingSiphon,
  completeCravingSiphon,
  createSensoryContrastLog,
  type DopamineAuditState,
  type EpistemicFastingProtocol,
  type EpistemicFastingSession,
  type CravingSiphonExercise,
  type CravingSiphonSession,
  type SensoryContrastLog,
} from '@habit/core/dopamineBaseline';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface DopamineBaselineHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onAuditUpdated?: (audit: DopamineAuditState) => void;
}

export const DopamineBaselineHub: React.FC<DopamineBaselineHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onAuditUpdated,
}) => {
  const protocols = useMemo(() => getEpistemicFastingProtocols(), []);
  const exercises = useMemo(() => getCravingSiphonExercises(), []);
  const contrastPrompts = useMemo(() => getSensoryContrastPrompts(), []);

  // Main Tab Navigation
  const [activeTab, setActiveTab] = useState<'audit' | 'fasting' | 'siphon' | 'contrast'>('audit');

  // Audit State with LocalStorage Persistence
  const [auditState, setAuditState] = useState<DopamineAuditState>(() => {
    try {
      const saved = localStorage.getItem('habit_dopamine_audit_state_v1');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return calculateDopamineToneIndex({
      restingTone: 0.75,
      troughDebtHours: 1.5,
      fastingMinutesToday: 0,
      cravingsSiphoned: 0,
      sensoryContrastCount: 0,
    });
  });

  // Epistemic Fasting Session
  const [selectedProtocol, setSelectedProtocol] = useState<EpistemicFastingProtocol>(protocols[0]);
  const [fastingSession, setFastingSession] = useState<EpistemicFastingSession | null>(null);
  const [fastingNotes, setFastingNotes] = useState('');
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);

  // Craving Siphon Session
  const [selectedExercise, setSelectedExercise] = useState<CravingSiphonExercise>(exercises[0]);
  const [siphonSession, setSiphonSession] = useState<CravingSiphonSession | null>(null);
  const [urgeIntensityInput, setUrgeIntensityInput] = useState<number>(8);
  const [finalUrgeInput, setFinalUrgeInput] = useState<number>(2);
  const [triggerInput, setTriggerInput] = useState('');

  // Sensory Contrast Logs
  const [contrastLogs, setContrastLogs] = useState<SensoryContrastLog[]>(() => {
    try {
      const saved = localStorage.getItem('habit_sensory_contrast_logs_v1');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });
  const [selectedPromptCategory, setSelectedPromptCategory] = useState<SensoryContrastLog['stimulusCategory']>('taste_hydration');
  const [contrastDescription, setContrastDescription] = useState('');
  const [linkedHabitId, setLinkedHabitId] = useState<string>('');

  // Web Audio Synthesizer for Alpha Drone (10Hz binaural / resonant tone)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // Sync audit state to localStorage and parent
  useEffect(() => {
    try {
      localStorage.setItem('habit_dopamine_audit_state_v1', JSON.stringify(auditState));
    } catch (_) {}
    if (onAuditUpdated) onAuditUpdated(auditState);
  }, [auditState, onAuditUpdated]);

  // Sync contrast logs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('habit_sensory_contrast_logs_v1', JSON.stringify(contrastLogs));
    } catch (_) {}
  }, [contrastLogs]);

  // Alpha Drone Audio Synthesizer Toggle
  useEffect(() => {
    if (!isAudioEnabled || !fastingSession || fastingSession.status !== 'active') {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.5);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      if (!gainRef.current) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.connect(ctx.destination);
        gainRef.current = gain;

        // Base 108Hz carrier + 118Hz (10Hz Alpha differential)
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(108, ctx.currentTime);
        osc1.connect(gain);
        osc1.start();
        osc1Ref.current = osc1;

        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(118, ctx.currentTime);
        osc2.connect(gain);
        osc2.start();
        osc2Ref.current = osc2;
      }

      gainRef.current.gain.setTargetAtTime(0.08, ctx.currentTime, 1.0);
    } catch (err) {
      console.warn('AudioContext init error:', err);
    }

    return () => {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.3);
      }
    };
  }, [isAudioEnabled, fastingSession]);

  // Timer loop for Epistemic Fasting
  useEffect(() => {
    if (!fastingSession || fastingSession.status !== 'active') return;

    const interval = setInterval(() => {
      setFastingSession((prev) => {
        if (!prev || prev.status !== 'active') return prev;
        const next = tickFastingSession(prev, 1);
        if (next.status === 'completed' && prev.status === 'active') {
          // Auto award prana when timer reaches zero
          const res = completeFastingSession(next, auditState);
          setAuditState(res.newDtiState);
          onAwardPrana(res.pranaAwarded);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [fastingSession, auditState, onAwardPrana]);

  // Timer loop for Craving Siphon
  useEffect(() => {
    if (!siphonSession || siphonSession.isCompleted) return;

    const interval = setInterval(() => {
      setSiphonSession((prev) => {
        if (!prev || prev.isCompleted) return prev;
        const next = tickCravingSiphon(prev, 1);
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [siphonSession]);

  // Format MM:SS helper
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Tier color mapping
  const tierConfig = useMemo(() => {
    switch (auditState.tier) {
      case 'trough_depleted':
        return {
          titleTh: 'ภาวะโดปามีนตกฮวบ (Dopamine Trough Debt)',
          descTh: 'สมองล้า ขาดพลังใจ ไร้ความตื่นเต้นต่องานปกติ ต้องการฟาสติ้งล้างสิ่งเร้าด่วน',
          badgeColor: '#ef4444',
          bgGradient: 'from-rose-950/40 via-neutral-900 to-black',
        };
      case 'recovering':
        return {
          titleTh: 'กำลังฟื้นตัว (Receptor Resensitization)',
          descTh: 'ตัวรับโดปามีนเริ่มปรับตัวไวขึ้น หลีกเลี่ยงคลิปสั้นและการเสพติดรางวัลทันที',
          badgeColor: '#f59e0b',
          bgGradient: 'from-amber-950/40 via-neutral-900 to-black',
        };
      case 'resensitized':
        return {
          titleTh: 'สมดุลสุขภาพดี (Healthy Baseline)',
          descTh: 'ตัวรับโดปามีนตอบสนองดี เพลิดเพลินกับนิสัยที่เรียบง่ายได้อย่างเป็นธรรมชาติ',
          badgeColor: '#10b981',
          bgGradient: 'from-emerald-950/40 via-neutral-900 to-black',
        };
      case 'radiant_flow':
        return {
          titleTh: 'ระดับสมาธิสูงสุด (Radiant Intrinsic Flow)',
          descTh: 'ความพร้อมทางชีวเคมีระดับยอดเยี่ยม ทำงานยากหรืองานลึกได้โดยไม่วอกแวก',
          badgeColor: '#8b5cf6',
          bgGradient: 'from-purple-950/40 via-neutral-900 to-black',
        };
    }
  }, [auditState.tier]);

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-neutral-100 font-sans">
      {/* Header Banner */}
      <div className={`rounded-2xl p-6 bg-gradient-to-br ${tierConfig.bgGradient} border border-neutral-800 shadow-2xl relative overflow-hidden`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-900/80 border border-neutral-700">
              <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: tierConfig.badgeColor }} />
              <span>DTI โดปามีนโทน: {(auditState.dtiScore * 100).toFixed(0)}%</span>
              <span className="text-neutral-400">({auditState.tier})</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              🧠 Dopamine Tone Governor & Epistemic Fasting
            </h1>
            <p className="text-sm text-neutral-300 max-w-xl">
              {tierConfig.descTh}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-neutral-900/70 p-3 rounded-xl border border-neutral-800">
            <div className="text-center px-2">
              <div className="text-xs text-neutral-400">ฟาสติ้งวันนี้</div>
              <div className="text-lg font-bold text-sky-400">{auditState.fastingMinutesToday} น.</div>
            </div>
            <div className="h-8 w-px bg-neutral-800" />
            <div className="text-center px-2">
              <div className="text-xs text-neutral-400">สลายความอยาก</div>
              <div className="text-lg font-bold text-amber-400">{auditState.cravingsSiphonedCount} ครั้ง</div>
            </div>
            <div className="h-8 w-px bg-neutral-800" />
            <div className="text-center px-2">
              <div className="text-xs text-neutral-400">ปราณผู้ใช้</div>
              <div className="text-lg font-bold text-emerald-400">{userPrana} ✦</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-neutral-800 gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'bg-neutral-800 text-white shadow-inner border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          📊 มาตรวัดเคมีโดปามีน (DTI Gauge)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fasting')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'fasting'
              ? 'bg-neutral-800 text-white shadow-inner border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          🌌 ห้องฟาสติ้งลดสิ่งเร้า (Epistemic Chamber)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('siphon')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'siphon'
              ? 'bg-neutral-800 text-white shadow-inner border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          🌊 สลายความอยากเฉียบพลัน (Craving Siphon)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('contrast')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-2 ${
            activeTab === 'contrast'
              ? 'bg-neutral-800 text-white shadow-inner border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          🌿 สัมผัสความสุขเรียบง่าย (Sensory Contrast)
        </button>
      </div>

      {/* TAB 1: AUDIT GAUGE */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Visual DTI Dial Card */}
            <div className="bg-neutral-900/90 rounded-2xl p-6 border border-neutral-800 space-y-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                🎯 ดัชนีความไวรับโดปามีน (DTI Dial)
              </h2>
              <div className="flex flex-col items-center justify-center py-4">
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#262626"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke={tierConfig.badgeColor}
                      strokeWidth="10"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 * (1 - auditState.dtiScore)}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-extrabold text-white">
                      {(auditState.dtiScore * 100).toFixed(0)}%
                    </span>
                    <span className="text-xs uppercase tracking-wider text-neutral-400">
                      DTI Score
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-center text-sm font-medium" style={{ color: tierConfig.badgeColor }}>
                  {tierConfig.titleTh}
                </div>
              </div>

              <div className="text-xs text-neutral-400 space-y-2 border-t border-neutral-800 pt-3">
                <p>
                  <strong>หลักการ Stanford Neurobiology:</strong> เมื่อสมองถูกกระตุ้นด้วยสิ่งเร้าดิจิทัลรุนแรง สมองจะสร้าง 'หลุมโดปามีน (Trough)' ชั่วคราว ส่งผลให้รู้สึกเบื่อหน่าย หงุดหงิด และหมดพลังทำนิสัยดีๆ
                </p>
              </div>
            </div>

            {/* Neurochemical Factors Adjuster */}
            <div className="bg-neutral-900/90 rounded-2xl p-6 border border-neutral-800 space-y-4">
              <h2 className="text-lg font-semibold text-white">
                ⚖️ จำลองสภาวะชีวเคมี (Bio-Feedback Simulator)
              </h2>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-neutral-300">หนี้สิ่งเร้าดิจิทัล (ไถฟีด/วิดีโอสั้น):</span>
                    <span className="text-rose-400 font-semibold">{auditState.troughDebtHours.toFixed(1)} ชม.</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="6"
                    step="0.5"
                    value={auditState.troughDebtHours}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      const updated = calculateDopamineToneIndex({
                        restingTone: auditState.restingTone,
                        troughDebtHours: val,
                        fastingMinutesToday: auditState.fastingMinutesToday,
                        cravingsSiphoned: auditState.cravingsSiphonedCount,
                        sensoryContrastCount: auditState.sensoryContrastCount,
                      });
                      setAuditState(updated);
                    }}
                    className="w-full accent-rose-500 bg-neutral-800 rounded-lg cursor-pointer"
                  />
                  <div className="text-xs text-neutral-500 mt-1">
                    ยิ่งมีหนี้สิ่งเร้าสูง หลุมโดปามีนจะยิ่งลึก ทำให้การเริ่มทำนิสัยฝืดเคือง
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-neutral-300">ระดับพักผ่อนพื้นฐาน (Resting Tone):</span>
                    <span className="text-emerald-400 font-semibold">{(auditState.restingTone * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.05"
                    value={auditState.restingTone}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      const updated = calculateDopamineToneIndex({
                        restingTone: val,
                        troughDebtHours: auditState.troughDebtHours,
                        fastingMinutesToday: auditState.fastingMinutesToday,
                        cravingsSiphoned: auditState.cravingsSiphonedCount,
                        sensoryContrastCount: auditState.sensoryContrastCount,
                      });
                      setAuditState(updated);
                    }}
                    className="w-full accent-emerald-500 bg-neutral-800 rounded-lg cursor-pointer"
                  />
                  <div className="text-xs text-neutral-500 mt-1">
                    คำนวณจากคุณภาพการนอนและการตื่นนอนตามนาฬิกาชีวิต
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('fasting')}
                    className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-medium rounded-xl transition shadow-lg text-sm flex items-center justify-center gap-2"
                  >
                    🌌 เข้าห้องฟาสติ้งเพื่อกู้คืน DTI (+8% ถึง +30%)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EPISTEMIC FASTING CHAMBER */}
      {activeTab === 'fasting' && (
        <div className="space-y-6">
          {!fastingSession || fastingSession.status === 'completed' ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white">🌌 เลือกโปรโตคอลฟาสติ้งลดสิ่งเร้า</h2>
                  <p className="text-sm text-neutral-400">
                    หยุดรับข้อมูลดิจิทัลชั่วคราว ปล่อยให้ตัวรับโดปามีนฟื้นฟูกลับสู่สมดุล
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-neutral-300 flex items-center gap-2 cursor-pointer bg-neutral-900 px-3 py-1.5 rounded-lg border border-neutral-800">
                    <input
                      type="checkbox"
                      checked={isAudioEnabled}
                      onChange={(e) => setIsAudioEnabled(e.target.checked)}
                      className="rounded accent-sky-500"
                    />
                    <span>เปิดเสียงคลื่นอัลฟา 10Hz</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {protocols.map((proto) => {
                  const isSelected = selectedProtocol.id === proto.id;
                  return (
                    <div
                      key={proto.id}
                      onClick={() => setSelectedProtocol(proto)}
                      className={`p-5 rounded-2xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-neutral-800/90 border-sky-500 shadow-lg shadow-sky-500/10'
                          : 'bg-neutral-900/70 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                          style={{ backgroundColor: `${proto.visualCueColor}22`, color: proto.visualCueColor }}
                        >
                          {proto.durationMinutes} นาที
                        </span>
                        <span className="text-xs text-emerald-400 font-semibold">
                          +{proto.pranaReward} ปราณ
                        </span>
                      </div>
                      <h3 className="font-bold text-white text-base mb-1">{proto.titleTh}</h3>
                      <p className="text-xs text-neutral-400 leading-relaxed mb-3">
                        {proto.descriptionTh}
                      </p>
                      <div className="flex items-center justify-between text-xs text-neutral-500 pt-2 border-t border-neutral-800/60">
                        <span>โหมด: {proto.sensoryMode}</span>
                        <span className="text-sky-400 font-medium">
                          ฟื้นฟู DTI +{(proto.dtiRecoveryProjection * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const sess = createEpistemicFastingSession(selectedProtocol.id, auditState.dtiScore);
                    setFastingSession(sess);
                    setFastingNotes('');
                  }}
                  className="w-full py-4 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold rounded-2xl transition shadow-xl text-base flex items-center justify-center gap-2"
                >
                  🚀 เริ่มเซสชัน {selectedProtocol.durationMinutes} นาที ({selectedProtocol.titleTh})
                </button>
              </div>
            </div>
          ) : (
            /* Active Fasting Session Screen */
            <div className="bg-neutral-950 rounded-3xl p-8 border border-neutral-800 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 min-h-[420px] relative overflow-hidden">
              <div className="space-y-1">
                <div className="text-xs uppercase tracking-widest text-sky-400 font-semibold">
                  {fastingSession.sensoryMode.toUpperCase()} CHAMBER
                </div>
                <h3 className="text-2xl font-bold text-white">{selectedProtocol.titleTh}</h3>
                <p className="text-xs text-neutral-400 max-w-md mx-auto">
                  วางสายตาไว้ที่วงกลม หรือหลับตาลงอย่างผ่อนคลาย ปล่อยให้ความเงียบซ่อมแซมสมอง
                </p>
              </div>

              {/* Pulsing Visual Horizon Circle */}
              <div className="relative w-48 h-48 flex items-center justify-center my-4">
                <div className="absolute inset-0 rounded-full bg-sky-500/10 animate-ping opacity-30" />
                <div className="w-36 h-36 rounded-full border border-sky-500/40 flex items-center justify-center bg-gradient-to-b from-sky-950/20 to-indigo-950/40 shadow-inner">
                  <span className="text-4xl font-extrabold text-white tracking-wider font-mono">
                    {formatTime(fastingSession.secondsRemaining)}
                  </span>
                </div>
              </div>

              <div className="w-full max-w-md bg-neutral-900 rounded-full h-2 overflow-hidden border border-neutral-800">
                <div
                  className="bg-sky-500 h-full transition-all duration-1000 ease-linear"
                  style={{
                    width: `${((fastingSession.secondsElapsed / (fastingSession.durationMinutes * 60)) * 100).toFixed(1)}%`,
                  }}
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const result = completeFastingSession(fastingSession, auditState, fastingNotes);
                    setFastingSession(result.session);
                    setAuditState(result.newDtiState);
                    onAwardPrana(result.pranaAwarded);
                  }}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl transition shadow"
                >
                  ✓ สิ้นสุดก่อนกำหนดและบันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setFastingSession(null)}
                  className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm font-semibold rounded-xl transition"
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CRAVING DECELERATION SIPHON */}
      {activeTab === 'siphon' && (
        <div className="space-y-6">
          {!siphonSession || siphonSession.isCompleted ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">🌊 สลายความอยากเฉียบพลัน (Craving Siphon)</h2>
                <p className="text-sm text-neutral-400">
                  แรงกระหายโดปามีนเฉียบพลันตามธรรมชาติมีค่าครึ่งชีวิตเพียง 90 วินาที หากดึงลมหายใจชะลอไว้ คลื่นความอยากจะสลายตัว &gt;74%
                </p>
              </div>

              <div className="bg-neutral-900/80 p-5 rounded-2xl border border-neutral-800 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    สิ่งที่กระตุ้นความอยากตอนนีี้ (เช่น อยากเปิด Reels, อยากกินของหวาน, อยากผลัดวัน):
                  </label>
                  <input
                    type="text"
                    placeholder="ระบุสิ่งเร้า..."
                    value={triggerInput}
                    onChange={(e) => setTriggerInput(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-neutral-300 mb-1">
                    <span>ระดับความอยากเริ่มต้น (1-10):</span>
                    <span className="text-rose-400 text-sm">{urgeIntensityInput}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={urgeIntensityInput}
                    onChange={(e) => setUrgeIntensityInput(parseInt(e.target.value, 10))}
                    className="w-full accent-rose-500 bg-neutral-800 rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {exercises.map((ex) => {
                  const isSelected = selectedExercise.id === ex.id;
                  return (
                    <div
                      key={ex.id}
                      onClick={() => setSelectedExercise(ex)}
                      className={`p-4 rounded-xl cursor-pointer transition border ${
                        isSelected
                          ? 'bg-neutral-800 border-amber-500 shadow-md'
                          : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          {ex.targetDurationSeconds} วินาที
                        </span>
                        <span className="text-xs text-neutral-400">แรงหน่วง x{ex.frictionMultiplier}</span>
                      </div>
                      <h3 className="font-bold text-white text-sm mt-1">{ex.titleTh}</h3>
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                        {ex.instructionsTh[0]}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  const s = createCravingSiphonSession(selectedExercise.id, urgeIntensityInput, triggerInput);
                  setSiphonSession(s);
                  setFinalUrgeInput(Math.max(1, Math.round(urgeIntensityInput * 0.3)));
                }}
                className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold rounded-2xl transition shadow-lg text-sm flex items-center justify-center gap-2"
              >
                🌊 เริ่มโปรโตคอลสลายคลื่น ({selectedExercise.targetDurationSeconds} วินาที)
              </button>
            </div>
          ) : (
            /* Active Siphon Pacer Screen */
            <div className="bg-neutral-950 rounded-3xl p-8 border border-neutral-800 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 min-h-[380px]">
              <div className="space-y-1">
                <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
                  CRAVING WAVE DAMPENER
                </div>
                <h3 className="text-2xl font-bold text-white">{selectedExercise.titleTh}</h3>
                {siphonSession.triggerName && (
                  <p className="text-xs text-neutral-400">สิ่งเร้า: "{siphonSession.triggerName}"</p>
                )}
              </div>

              {/* Dynamic Breathing / Decay Circle */}
              <div className="relative w-44 h-44 flex items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full bg-amber-500/20 transition-all duration-1000 ease-in-out"
                  style={{
                    transform: `scale(${1 + (siphonSession.secondsElapsed % 6 < 3 ? 0.25 : 0)})`,
                  }}
                />
                <div className="w-32 h-32 rounded-full border border-amber-500/40 flex flex-col items-center justify-center bg-neutral-900 shadow-lg">
                  <span className="text-2xl font-black text-white font-mono">
                    {Math.max(0, siphonSession.targetDurationSeconds - siphonSession.secondsElapsed)}s
                  </span>
                  <span className="text-xs text-amber-400 font-semibold">
                    สลายแล้ว -{siphonSession.decayPercentage}%
                  </span>
                </div>
              </div>

              {/* Step Instruction */}
              <div className="max-w-md bg-neutral-900/90 p-4 rounded-xl border border-neutral-800 text-xs text-neutral-300 leading-relaxed">
                {selectedExercise.instructionsTh[
                  Math.min(
                    selectedExercise.instructionsTh.length - 1,
                    Math.floor((siphonSession.secondsElapsed / siphonSession.targetDurationSeconds) * selectedExercise.instructionsTh.length)
                  )
                ]}
              </div>

              {/* Post Siphon Resolution Controls */}
              {siphonSession.secondsElapsed >= siphonSession.targetDurationSeconds && (
                <div className="w-full max-w-md bg-neutral-900 p-4 rounded-2xl border border-neutral-700 space-y-3">
                  <div className="flex justify-between text-xs text-neutral-300">
                    <span>ระดับความอยากที่เหลืออยู่:</span>
                    <span className="font-bold text-emerald-400">{finalUrgeInput}/10</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={finalUrgeInput}
                    onChange={(e) => setFinalUrgeInput(parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-500 bg-neutral-800 rounded-lg cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = completeCravingSiphon(siphonSession, finalUrgeInput, auditState);
                      setAuditState(res.newDtiState);
                      onAwardPrana(res.pranaAwarded);
                      setSiphonSession(null);
                    }}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow"
                  >
                    ✓ บันทึกชัยชนะเหนือสิ่งเร้า (+20 ปราณ)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SENSORY CONTRAST MICRO-JOURNAL */}
      {activeTab === 'contrast' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">🌿 สัมผัสความสุขเรียบง่าย (Sensory Contrast)</h2>
              <p className="text-sm text-neutral-400">
                เมื่อหลุดพ้นจากสิ่งเร้ารุนแรง สมองจะกลับมาสัมผัสรสชาติ ความเงียบ และธรรมชาติได้อย่างลึกซึ้ง
              </p>
            </div>
            <div className="text-xs bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 px-3 py-1.5 rounded-lg">
              ตัวคูณความสุขอนาล็อก: x{calculateHedonicContrast(auditState.fastingMinutesToday, auditState.dtiScore).toFixed(2)}
            </div>
          </div>

          <div className="bg-neutral-900/90 rounded-2xl p-5 border border-neutral-800 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {contrastPrompts.map((cp) => {
                const isSelected = selectedPromptCategory === cp.category;
                return (
                  <button
                    key={cp.category}
                    type="button"
                    onClick={() => {
                      setSelectedPromptCategory(cp.category);
                      setContrastDescription(cp.promptTh);
                    }}
                    className={`p-2.5 rounded-xl text-xs font-medium transition text-center border ${
                      isSelected
                        ? 'bg-emerald-950/80 border-emerald-500 text-white font-bold'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    {cp.category.replace('_', ' ')}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">
                บันทึกความรู้สึกสงบหรือสัมผัสเรียบง่ายที่สังเกตได้:
              </label>
              <textarea
                rows={2}
                value={contrastDescription}
                onChange={(e) => setContrastDescription(e.target.value)}
                placeholder="เช่น กลิ่นหอมของกาแฟดำยามเช้า, แดดยามบ่ายส่องกระทบโต๊ะ..."
                className="w-full bg-neutral-950 border border-neutral-700 rounded-xl p-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <select
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
                className="w-full sm:w-auto bg-neutral-950 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-neutral-300 focus:outline-none"
              >
                <option value="">-- เชื่อมโยงกับนิสัยที่กำลังทำ (ทางเลือก) --</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.icon || '📌'} {h.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={!contrastDescription.trim()}
                onClick={() => {
                  const log = createSensoryContrastLog(
                    selectedPromptCategory,
                    contrastDescription,
                    auditState.dtiScore,
                    linkedHabitId
                  );
                  setContrastLogs((prev) => [log, ...prev].slice(0, 20));
                  const updatedAudit = calculateDopamineToneIndex({
                    restingTone: auditState.restingTone,
                    troughDebtHours: auditState.troughDebtHours,
                    fastingMinutesToday: auditState.fastingMinutesToday,
                    cravingsSiphoned: auditState.cravingsSiphonedCount,
                    sensoryContrastCount: auditState.sensoryContrastCount + 1,
                  });
                  setAuditState(updatedAudit);
                  onAwardPrana(10);
                  setContrastDescription('');
                }}
                className="w-full sm:w-auto px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs rounded-xl transition shadow"
              >
                + บันทึกสัมผัส (+10 ปราณ)
              </button>
            </div>
          </div>

          {/* History List */}
          {contrastLogs.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider text-neutral-400 font-semibold">
                บันทึกล่าสุด
              </h3>
              <div className="space-y-2">
                {contrastLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 bg-neutral-900/60 rounded-xl border border-neutral-800/80 flex items-center justify-between text-xs"
                  >
                    <div className="space-y-0.5">
                      <span className="font-semibold text-emerald-400 uppercase tracking-wider text-[10px]">
                        [{log.stimulusCategory}]
                      </span>
                      <p className="text-neutral-200">{log.description}</p>
                    </div>
                    <span className="text-neutral-500 text-[10px]">
                      {new Date(log.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
