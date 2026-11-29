import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateExpectedReward,
  determineVariableSurgeTier,
  computeRPEDelta,
  updateRescorlaWagnerValue,
  calculateMonotonyIndex,
  calculatePDMG,
  determineMomentumStatus,
  createHabitRPEProfile,
  executeRPECompletionSession,
  generateAntiAnhedoniaPrescription,
  PREBUILT_MICRO_NOVELTIES,
  PREBUILT_EPIPHANY_RELICS,
  type HabitRPEProfile,
  type RPESessionResult,
  type MicroNoveltyPrompt,
  type EpiphanyRelic,
  type DopamineMomentumStatus,
  type VariableSurgeTier,
} from '@habit/core/phasicDopamineRPE';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface PhasicDopamineRPEHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  PROFILES: 'habit_phasic_dopamine_profiles_v1',
  HISTORY: 'habit_rpe_surge_history_v1',
};

// Web Audio API helper for dopamine reward auditory feedback
function playDopamineAudioCue(tier: VariableSurgeTier = 'baseline') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (tier === 'celestial_jackpot') {
      // Celestial major arpeggio fanfare (C5 - E5 - G5 - C6)
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.01, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.3, now + idx * 0.12 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 1.2);
      });
    } else if (tier === 'golden_surge') {
      // Golden dual-harmonic chord (G4 + D5)
      [392.0, 587.33].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.5);
      });
    } else if (tier === 'mild_spark') {
      // Mild pleasant chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    } else {
      // Crisp baseline harp pluck
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch {
    // Audio context muted or unsupported
  }
}

export const PhasicDopamineRPEHub: React.FC<PhasicDopamineRPEHubProps> = ({
  userPrana,
  habits = [],
  onAwardPrana,
  onSyncNotification,
}) => {
  // ---------------------------------------------------------------------------
  // State Initialization
  // ---------------------------------------------------------------------------
  const [profiles, setProfiles] = useState<HabitRPEProfile[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PROFILES);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return [
      createHabitRPEProfile('habit-read', 'อ่านหนังสือพัฒนาตนเอง', 'Self-Development Reading', 50, 18),
      createHabitRPEProfile('habit-run', 'วิ่งจ็อกกิ้งยามเช้า', 'Morning Jogging', 50, 24),
      createHabitRPEProfile('habit-code', 'เขียนโค้ดและทบทวนอัลกอริทึม', 'Deep Coding Session', 50, 7),
    ];
  });

  const [selectedHabitId, setSelectedHabitId] = useState<string>(() => {
    return profiles[0]?.habitId || 'habit-read';
  });

  const [recentLogs, setRecentLogs] = useState<RPESessionResult[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return [
      {
        habitId: 'habit-read',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        expectedValueBefore: 62.4,
        actualReward: 100,
        rpeDelta: 37.6,
        surgeTier: 'golden_surge',
        multiplier: 2.0,
        isCriticalSurge: false,
        expectedValueAfter: 69.9,
        updatedPDMG: 0.78,
        updatedMonotonyIndex: 0.25,
        pranaAwarded: 40,
        neuroSummaryTh: '✨ ยอดเยี่ยม! เกิด Golden Dopamine Surge (2.0x) เสริมสร้างแรงจูงใจ VTA +40 ปราณ!',
      },
    ];
  });

  const [selectedNovelty, setSelectedNovelty] = useState<MicroNoveltyPrompt | null>(null);
  const [latestResult, setLatestResult] = useState<RPESessionResult | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'gauge' | 'novelties' | 'relics' | 'history'>('gauge');

  // Persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    } catch {
      // ignore
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(recentLogs));
    } catch {
      // ignore
    }
  }, [recentLogs]);

  // Current selected profile
  const currentProfile = useMemo(() => {
    return profiles.find((p) => p.habitId === selectedHabitId) || profiles[0];
  }, [profiles, selectedHabitId]);

  // Clinical prescription
  const prescription = useMemo(() => {
    if (!currentProfile) return null;
    return generateAntiAnhedoniaPrescription(currentProfile);
  }, [currentProfile]);

  // Handle completing habit with RPE check-in
  const handleCompleteHabitWithRPE = () => {
    if (!currentProfile || isSimulating) return;

    setIsSimulating(true);

    setTimeout(() => {
      const { profile: updatedProf, result } = executeRPECompletionSession({
        profile: currentProfile,
        microNovelty: selectedNovelty || undefined,
      });

      // Update state
      setProfiles((prev) =>
        prev.map((p) => (p.habitId === updatedProf.habitId ? updatedProf : p))
      );
      setRecentLogs((prev) => [result, ...prev.slice(0, 19)]);
      setLatestResult(result);
      setSelectedNovelty(null);
      setIsSimulating(false);

      // Play sound cue
      playDopamineAudioCue(result.surgeTier);

      // Award Prana
      onAwardPrana(result.pranaAwarded);

      if (onSyncNotification) {
        if (result.isCriticalSurge) {
          onSyncNotification(`💥 CELESTIAL JACKPOT! โดพามีนพุ่งทะยาน +${result.pranaAwarded} ปราณ!`);
        } else {
          onSyncNotification(`⚡ เช็คอินสำเร็จ: RPE ${result.rpeDelta >= 0 ? '+' : ''}${result.rpeDelta} (+${result.pranaAwarded} ปราณ)`);
        }
      }
    }, 450);
  };

  const getStatusBadge = (status: DopamineMomentumStatus) => {
    switch (status) {
      case 'anhedonia_danger':
        return {
          bg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
          label: '🚨 Anhedonia Danger (ภาวะจำเจสะสม เสี่ยงเลิกสูง)',
        };
      case 'monotony_slump':
        return {
          bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          label: '⚠️ Monotony Slump (เริ่มชินชา ขาดประกายความสุข)',
        };
      case 'healthy_rhythm':
        return {
          bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          label: '🌿 Healthy Rhythm (จังหวะสมดุล คงเส้นคงวา)',
        };
      case 'peak_phasic_flow':
        return {
          bg: 'bg-purple-500/20 text-purple-200 border-purple-500/40',
          label: '⚡ Peak Phasic Flow (VTA Surge สูงสุด ลื่นไหล)',
        };
    }
  };

  const badge = currentProfile ? getStatusBadge(currentProfile.momentumStatus) : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-100 shadow-2xl relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">⚡</span>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Phasic Dopamine & RPE Engine
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
              Sprint 70
            </span>
          </div>
          <p className="text-sm text-slate-400">
            ระบบคำนวณคลื่นโดพามีน Wolfram Schultz, Reward Prediction Error (RPE) & ทลายกับดักความจำเจ (Habit Anhedonia)
          </p>
        </div>

        {/* Habit Selector */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-400 font-medium">เลือกนิสัย:</label>
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-purple-500 text-slate-200"
          >
            {profiles.map((p) => (
              <option key={p.habitId} value={p.habitId}>
                {p.habitNameTh} (ต่อเนื่อง {p.streakDays} วัน)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 my-4 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('gauge')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'gauge'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          🎛️ Dopamine Momentum & Check-In
        </button>
        <button
          onClick={() => setActiveTab('novelties')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'novelties'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          🌱 Micro-Novelty Deck ({PREBUILT_MICRO_NOVELTIES.length})
        </button>
        <button
          onClick={() => setActiveTab('relics')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'relics'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          💎 Epiphany Relics ({currentProfile?.unlockedRelics.length || 0}/4)
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'history'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          📜 RPE Surge History ({recentLogs.length})
        </button>
      </div>

      {/* Main Tab Content */}
      {currentProfile && (
        <div className="space-y-6">
          {activeTab === 'gauge' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Gauges & Metrics */}
              <div className="lg:col-span-2 space-y-4">
                {/* Status Alert Banner */}
                {badge && (
                  <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${badge.bg}`}>
                    <span className="font-semibold">{badge.label}</span>
                    <span className="font-mono opacity-80">
                      PDMG: {(currentProfile.currentPDMG * 100).toFixed(0)}%
                    </span>
                  </div>
                )}

                {/* Main Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Gauge 1: PDMG */}
                  <div className="bg-slate-800/80 border border-slate-700/60 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">Phasic Momentum (PDMG)</div>
                    <div className="text-2xl font-black text-purple-300">
                      {(currentProfile.currentPDMG * 100).toFixed(0)}%
                    </div>
                    <div className="w-full bg-slate-700 h-2 rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-purple-400 transition-all duration-500"
                        style={{ width: `${Math.min(100, currentProfile.currentPDMG * 100)}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
                      <span>Anhedonia</span>
                      <span>Peak Flow</span>
                    </div>
                  </div>

                  {/* Gauge 2: Expected Value V(s) */}
                  <div className="bg-slate-800/80 border border-slate-700/60 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">ความคาดหวัง V(s)</div>
                    <div className="text-2xl font-black text-amber-300">
                      {currentProfile.expectedValue.toFixed(1)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      α Learning Rate: <span className="font-mono text-slate-200">{currentProfile.associativeLearningRate}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Rescorla-Wagner Model</div>
                  </div>

                  {/* Gauge 3: Monotony Index */}
                  <div className="bg-slate-800/80 border border-slate-700/60 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">ดัชนีความจำเจ (Monotony)</div>
                    <div
                      className={`text-2xl font-black ${
                        currentProfile.monotonyIndex >= 0.70
                          ? 'text-rose-400'
                          : currentProfile.monotonyIndex >= 0.40
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {(currentProfile.monotonyIndex * 100).toFixed(0)}%
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      ไม่ได้ใช้ Novelty: <span className="font-mono text-slate-200">{currentProfile.daysWithoutNovelty} วัน</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">ความเสี่ยงหมดไฟวันที่ 21-45</div>
                  </div>
                </div>

                {/* Clinical Prescription Card */}
                {prescription && (
                  <div className="bg-slate-800/40 border border-slate-700/40 p-4 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🧬</span>
                      <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                        คำแนะนำจากระบบประสาทวิทยาศาสตร์ (Anti-Anhedonia Diagnostic)
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {prescription.recommendationTh}
                    </p>
                  </div>
                )}

                {/* Selected Micro-Novelty Indicator */}
                {selectedNovelty && (
                  <div className="p-3.5 bg-purple-950/40 border border-purple-500/40 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                        <span>✨</span> กำลังเตรียมใช้ Micro-Novelty: {selectedNovelty.titleTh}
                      </div>
                      <div className="text-[11px] text-purple-300/80 mt-0.5">
                        โบนัสโดพามีนคูณ: <span className="font-mono font-bold">+{((selectedNovelty.dopamineBoostMultiplier - 1) * 100).toFixed(0)}%</span> | รีเซ็ตความจำเจเป็น 0
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedNovelty(null)}
                      className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1 bg-slate-800 rounded"
                    >
                      ยกเลิก
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Check-in & Surge Generator */}
              <div className="bg-gradient-to-b from-slate-800/90 to-slate-900 border border-purple-500/30 p-5 rounded-2xl flex flex-col justify-between space-y-4 shadow-xl">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-purple-300 tracking-wide uppercase">
                      ⚡ Check-In & Surge Wheel
                    </span>
                    <span className="text-[10px] px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded font-mono">
                      VR-Variable Ratio
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                    บันทึกการทำนิสัยเพื่อหมุนวงล้อความตื่นเต้นชีวภาพ (Variable Ratio Reinforcement) สร้างคลื่น Reward Prediction Error กระตุ้น VTA ให้สมองจดจำความสุข
                  </p>

                  <div className="bg-slate-900/80 border border-slate-700/60 p-3 rounded-xl mb-4 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>รางวัลฐาน (Base Value):</span>
                      <span className="font-mono text-slate-200">{currentProfile.baseValue} ปราณ</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>ความคาดหวังของสมอง:</span>
                      <span className="font-mono text-amber-300">{currentProfile.expectedValue.toFixed(1)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>โบนัส Micro-Novelty:</span>
                      <span className="font-mono text-purple-300">
                        {selectedNovelty ? `+${((selectedNovelty.dopamineBoostMultiplier - 1) * 100).toFixed(0)}%` : 'ไม่มี'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Complete Habit Action Button */}
                <button
                  disabled={isSimulating}
                  onClick={handleCompleteHabitWithRPE}
                  className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm tracking-wide transition shadow-lg flex items-center justify-center gap-2 ${
                    isSimulating
                      ? 'bg-purple-800 text-purple-300 cursor-wait'
                      : 'bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white shadow-purple-600/30'
                  }`}
                >
                  {isSimulating ? (
                    <>
                      <span className="animate-spin text-base">🌀</span>
                      กำลังประมวลผลคลื่น VTA Dopamine...
                    </>
                  ) : (
                    <>
                      <span>⚡</span>
                      เช็คอินพร้อมสุ่มคลื่น RPE Surge
                    </>
                  )}
                </button>

                {/* Latest Result Banner */}
                {latestResult && (
                  <div
                    className={`p-3 rounded-xl text-xs border transition-all ${
                      latestResult.isCriticalSurge
                        ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                        : 'bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-center font-bold mb-1">
                      <span>ผลลัพธ์รอบล่าสุด:</span>
                      <span className="font-mono text-purple-300">
                        RPE: {latestResult.rpeDelta >= 0 ? '+' : ''}{latestResult.rpeDelta}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{latestResult.neuroSummaryTh}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Micro-Novelty Deck */}
          {activeTab === 'novelties' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                เลือกสูตรปรับเปลี่ยนสภาพแวดล้อมเล็กน้อย เพื่อกระตุ้น Hippocampal Place Cells และทลายความเคยชินของ Basal Ganglia
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {PREBUILT_MICRO_NOVELTIES.map((novelty) => {
                  const isSelected = selectedNovelty?.id === novelty.id;
                  return (
                    <div
                      key={novelty.id}
                      className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/30'
                          : 'bg-slate-800/80 border-slate-700/60 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-700 text-slate-300">
                            {novelty.category}
                          </span>
                          <span className="text-xs font-mono font-bold text-amber-300">
                            +{((novelty.dopamineBoostMultiplier - 1) * 100).toFixed(0)}% Dopamine
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white mb-1.5">{novelty.titleTh}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed mb-3">
                          {novelty.instructionTh}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-700/50 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">เหมาะกับ: {novelty.recommendedContext}</span>
                        <button
                          onClick={() => {
                            setSelectedNovelty(isSelected ? null : novelty);
                            setActiveTab('gauge');
                          }}
                          className={`px-3 py-1 text-xs rounded-lg font-semibold transition ${
                            isSelected
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                          }`}
                        >
                          {isSelected ? 'เลือกแล้ว ✓' : 'นำไปปรับใช้'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Epiphany Relics */}
          {activeTab === 'relics' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                วัตถุโบราณชีวภาพ (Epiphany Relics) ปลดล็อคได้เมื่อเกิด Celestial Jackpot Surge (ความน่าจะเป็น ~6%) หรือ RPE Delta &ge; +35
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PREBUILT_EPIPHANY_RELICS.map((relic) => {
                  const unlocked = currentProfile.unlockedRelics.find((r) => r.id === relic.id);
                  return (
                    <div
                      key={relic.id}
                      className={`p-4 rounded-xl border transition ${
                        unlocked
                          ? 'bg-gradient-to-br from-purple-950/50 to-slate-800 border-purple-500/60 shadow-lg shadow-purple-900/20'
                          : 'bg-slate-800/40 border-slate-700/40 opacity-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-3xl">{unlocked ? '💎' : '🔒'}</span>
                        <div>
                          <h4 className="text-sm font-bold text-white">{relic.nameTh}</h4>
                          <span className="text-[10px] font-mono text-purple-300">
                            บัฟถาวร: +{(relic.dopamineBuffBonus * 100).toFixed(0)}% PDMG Floor
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 italic mb-2">"{relic.flavorTextTh}"</p>
                      <div className="text-[10px] text-slate-400">
                        {unlocked ? `ปลดล็อคเมื่อ: ${unlocked.unlockedAt.slice(0, 10)}` : 'ยังไม่ปลดล็อค (รอ Celestial Jackpot)'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: History Logs */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                ประวัติคลื่นความตื่นเต้นชีวภาพ (RPE Surges) และบันทึกการเรียนรู้แบบ Rescorla-Wagner
              </div>

              {recentLogs.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">ยังไม่มีประวัติการเช็คอิน</div>
              ) : (
                <div className="space-y-2">
                  {recentLogs.map((log, index) => (
                    <div
                      key={index}
                      className="p-3 bg-slate-800/60 border border-slate-700/60 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-200">
                          {log.neuroSummaryTh}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {log.timestamp.slice(0, 19).replace('T', ' ')} | ตัวคูณ: {log.multiplier}x | ปราณที่ได้รับ: +{log.pranaAwarded}
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`font-mono font-bold ${
                            log.rpeDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {log.rpeDelta >= 0 ? `+${log.rpeDelta}` : log.rpeDelta} δ_RPE
                        </span>
                        <div className="text-[10px] text-slate-400">
                          V(s): {log.expectedValueBefore.toFixed(1)} &rarr; {log.expectedValueAfter.toFixed(1)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
