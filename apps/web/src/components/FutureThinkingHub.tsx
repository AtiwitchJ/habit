// apps/web/src/components/FutureThinkingHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type TemporalHorizon,
  type FutureSelfVignette,
  type TimeCapsuleMessage,
  getHorizonConfig,
  getTemporalDelayDays,
  calculateChronoEmpathyScore,
  calculateDefusedDiscountRate,
  calculatePerceivedFutureValue,
  calculateChronoXp,
  evaluateTimeCapsuleUnlocks,
  assessChronoEmpathy,
  simulateEftSession,
  createFutureSelfVignette,
  createTimeCapsuleMessage,
  getPrebuiltVignetteTemplates,
} from '@habit/core/futureThinking';

interface HabitItem {
  id: string;
  name: string;
  streak: number;
  category: string;
}

interface Props {
  userPrana?: number;
  onAwardPrana?: (amount: number) => void;
}

const SAMPLE_HABITS: HabitItem[] = [
  { id: 'h_deep_work', name: 'เขียนโค้ด / สรุปงานวิจัย 60 นาที', streak: 12, category: 'การงานและปัญญา' },
  { id: 'h_workout', name: 'ออกกำลังกายแบบเวทเทรนนิ่ง', streak: 6, category: 'สุขภาพกาย' },
  { id: 'h_meditate', name: 'เจริญสติ / นั่งสมาธิ 15 นาที', streak: 21, category: 'ความสงบทางใจ' },
  { id: 'h_reading', name: 'อ่านหนังสือพัฒนาตนเอง 20 หน้า', streak: 4, category: 'การเรียนรู้' },
];

export const FutureThinkingHub: React.FC<Props> = ({
  userPrana = 120,
  onAwardPrana,
}) => {
  const prebuiltTemplates = useMemo(() => getPrebuiltVignetteTemplates(), []);

  // Active Horizon Tab
  const [selectedHorizon, setSelectedHorizon] = useState<TemporalHorizon>('1_year');
  const [activeTab, setActiveTab] = useState<'projection' | 'ledger' | 'vault'>('projection');

  // Interactive Vividness Slider
  const [vividnessInput, setVividnessInput] = useState<number>(8);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Vignettes State
  const [vignettes, setVignettes] = useState<FutureSelfVignette[]>(() => {
    return prebuiltTemplates.map((t, idx) =>
      createFutureSelfVignette({
        id: `vignette_${t.horizon}`,
        horizon: t.horizon,
        title: t.title,
        sensoryNarrative: t.narrative,
        associatedHabitIds: idx % 2 === 0 ? ['h_deep_work', 'h_reading'] : ['h_workout', 'h_meditate'],
        associatedHabitNames: idx % 2 === 0 ? ['เขียนโค้ด 60 นาที', 'อ่านหนังสือ 20 หน้า'] : ['ออกกำลังกาย', 'นั่งสมาธิ'],
        vividnessRating: t.suggestedVividness,
      })
    );
  });

  // Time Capsules State
  const [capsules, setCapsules] = useState<TimeCapsuleMessage[]>([
    {
      id: 'cap_1',
      sourceDate: new Date(Date.now() - 3600000 * 24 * 7).toISOString(),
      unlockStreakTarget: 7,
      habitId: 'h_workout',
      habitName: 'ออกกำลังกายแบบเวทเทรนนิ่ง',
      messageText:
        'สวัสดีตัวฉันในวันที่ 7! ถ้าเธอกำลังอ่านจดหมายนี้ แปลว่าเธอได้ก้าวข้ามช่วงเริ่มต้นที่ยากที่สุดมาได้แล้ว จำความรู้สึกที่เมื่อยล้าวันแรกได้ไหม? ตอนนี้กล้ามเนื้อเธอเริ่มปรับตัวแล้ว ภูมิใจในตัวเธอจริงๆ!',
      isUnlocked: false,
    },
    {
      id: 'cap_2',
      sourceDate: new Date(Date.now() - 3600000 * 24 * 20).toISOString(),
      unlockStreakTarget: 14,
      habitId: 'h_deep_work',
      habitName: 'เขียนโค้ด / สรุปงานวิจัย 60 นาที',
      messageText:
        'ถึงตัวฉันในสัปดาห์ที่ 2: วินัยแห่งการโฟกัสลึก 60 นาทีต่อวันกำลังเปลี่ยนโครงสร้างสมองเธอ ความฟุ้งซ่านลดลงไปมากใช่ไหม? ลุยต่อให้ถึง 30 วันนะ!',
      isUnlocked: false,
    },
    {
      id: 'cap_3',
      sourceDate: new Date(Date.now() - 3600000 * 24 * 30).toISOString(),
      unlockStreakTarget: 20,
      habitId: 'h_meditate',
      habitName: 'เจริญสติ / นั่งสมาธิ 15 นาที',
      messageText:
        '20 วันแห่งความเงียบสงบภายใน! จิตใจของเธอกลายเป็นป้อมปราการที่ความเครียดภายนอกไม่อาจเจาะทำลายได้ง่ายๆ ขอบคุณที่ไม่ละทิ้งตัวเอง',
      isUnlocked: true,
      unlockedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    },
  ]);

  // Form State for New Time Capsule
  const [newCapHabitId, setNewCapHabitId] = useState<string>(SAMPLE_HABITS[0].id);
  const [newCapTarget, setNewCapTarget] = useState<number>(30);
  const [newCapText, setNewCapText] = useState<string>('');

  // Active Vignette for selected horizon
  const activeVignette = useMemo(() => {
    return (
      vignettes.find((v) => v.horizon === selectedHorizon) ||
      vignettes[0]
    );
  }, [vignettes, selectedHorizon]);

  const horizonConfig = useMemo(() => {
    return getHorizonConfig(selectedHorizon);
  }, [selectedHorizon]);

  // Habit Streaks Mapping
  const habitStreaks = useMemo(() => {
    const map: Record<string, number> = {};
    for (const h of SAMPLE_HABITS) {
      map[h.id] = h.streak;
    }
    return map;
  }, []);

  // Diagnostic Assessment
  const assessment = useMemo(() => {
    return assessChronoEmpathy(vignettes, capsules);
  }, [vignettes, capsules]);

  // Perceived Value calculation for this horizon
  const valueComparison = useMemo(() => {
    const delayDays = getTemporalDelayDays(selectedHorizon);
    return calculatePerceivedFutureValue(1000, delayDays, 0.1, assessment.chronoEmpathyScore);
  }, [selectedHorizon, assessment.chronoEmpathyScore]);

  // Run a guided 30s EFT Simulation
  const handleSimulateEft = () => {
    const { updatedVignette, result, allCapsules } = simulateEftSession(
      activeVignette,
      vividnessInput,
      capsules,
      habitStreaks
    );

    setVignettes((prev) =>
      prev.map((v) => (v.id === updatedVignette.id ? updatedVignette : v))
    );
    setCapsules(allCapsules);

    if (onAwardPrana) {
      onAwardPrana(result.chronoXpAwarded);
    }

    let toast = `✨ บันทึกการเชื่อมโยงจิตสำนึกสำเร็จ! ได้รับ +${result.chronoXpAwarded} Chrono XP (อัตราลดทอน k ลดลง ${result.discountReductionPercent}%)`;
    if (result.newlyUnlockedCapsules.length > 0) {
      toast += ` 🎁 มีแคปซูลกาลเวลาปลดล็อก ${result.newlyUnlockedCapsules.length} ฉบับ!`;
    }

    setToastMessage(toast);
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Create new time capsule
  const handleCreateTimeCapsule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCapText.trim()) return;

    const habit = SAMPLE_HABITS.find((h) => h.id === newCapHabitId);
    const newCapsule = createTimeCapsuleMessage({
      id: `cap_${Date.now()}`,
      habitId: newCapHabitId,
      habitName: habit?.name || 'นิสัยเป้าหมาย',
      unlockStreakTarget: newCapTarget,
      messageText: newCapText,
    });

    // Check if immediately unlocked
    const { updatedCapsules, newlyUnlocked } = evaluateTimeCapsuleUnlocks(
      [...capsules, newCapsule],
      habitStreaks
    );

    setCapsules(updatedCapsules);
    setNewCapText('');
    setToastMessage(
      newlyUnlocked.length > 0
        ? '💌 ฝากจดหมายเรียบร้อยและสตรีคถึงเป้าหมายแล้ว! ปลดล็อกทันที'
        : `🔒 ปิดผนึกจดหมายข้ามเวลาแล้ว! จะเปิดเมื่อสตรีคถึง ${newCapTarget} วัน`
    );
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 text-slate-100 rounded-3xl shadow-2xl border border-indigo-900/60 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-indigo-800/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">⏳</span>
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-400/30">
              Sprint 57 • Chrono-Avatar Protocol
            </span>
            <span className="px-2.5 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-300 rounded-full border border-amber-400/30">
              fMRI mPFC Grounded
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Episodic Future Thinking & Time-Capsule Vault
          </h1>
          <p className="text-sm text-indigo-200/80 mt-1">
            สลายกับดักสายตาสั้นเชิงเวลา (Hyperbolic Discounting) ด้วยการฉายภาพตัวตนในอนาคตและจดหมายข้ามเวลา
          </p>
        </div>

        {/* Global Chrono Empathy Badge */}
        <div className="flex items-center gap-3 bg-indigo-900/40 border border-indigo-500/30 px-4 py-2.5 rounded-2xl backdrop-blur-md">
          <div className="text-right">
            <div className="text-xs text-indigo-300 font-medium">Chrono-Empathy Index</div>
            <div className="text-lg font-black text-amber-300">
              {(assessment.chronoEmpathyScore * 100).toFixed(0)}%
              <span className="text-xs font-normal text-indigo-200 ml-1">
                ({assessment.continuityStatus})
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg">
            {assessment.chronoEmpathyScore >= 0.8
              ? '👑'
              : assessment.chronoEmpathyScore >= 0.55
              ? '🌟'
              : '🌱'}
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="my-4 p-3.5 bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-purple-500/20 border border-amber-400/40 text-amber-200 rounded-2xl text-sm flex items-center gap-2 animate-fadeIn shadow-lg">
          <span className="text-lg">✨</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 mt-6 border-b border-indigo-900/50 pb-2">
        <button
          onClick={() => setActiveTab('projection')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'projection'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-indigo-200/70 hover:text-white hover:bg-indigo-900/30'
          }`}
        >
          <span>🔮</span>
          <span>ส่องอนาคต (Chrono Projection)</span>
        </button>
        <button
          onClick={() => setActiveTab('ledger')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'ledger'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-indigo-200/70 hover:text-white hover:bg-indigo-900/30'
          }`}
        >
          <span>📊</span>
          <span>ดัชนีและหลักการ (Discount Defusion Ledger)</span>
        </button>
        <button
          onClick={() => setActiveTab('vault')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'vault'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-indigo-200/70 hover:text-white hover:bg-indigo-900/30'
          }`}
        >
          <span>💌</span>
          <span>หีบจดหมายกาลเวลา (Time-Capsule Vault)</span>
          {capsules.filter((c) => c.isUnlocked).length > 0 && (
            <span className="w-5 h-5 bg-amber-500 text-slate-950 font-bold rounded-full text-xs flex items-center justify-center">
              {capsules.filter((c) => c.isUnlocked).length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: CHRONO PROJECTION */}
      {activeTab === 'projection' && (
        <div className="mt-6 space-y-6">
          {/* Horizon Selector Scrubber */}
          <div className="bg-slate-900/80 border border-indigo-800/40 p-4 rounded-2xl">
            <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider block mb-3">
              เลือกระยะขอบฟ้าแห่งกาลเวลา (Temporal Horizon):
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(['3_months', '1_year', '5_years', '10_years'] as TemporalHorizon[]).map((h) => {
                const conf = getHorizonConfig(h);
                const isSelected = selectedHorizon === h;
                return (
                  <button
                    key={h}
                    onClick={() => setSelectedHorizon(h)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-indigo-700/80 to-purple-800/80 border-indigo-400 text-white shadow-lg shadow-indigo-900/50 scale-[1.02]'
                        : 'bg-indigo-950/40 border-indigo-900/40 text-indigo-200/80 hover:bg-indigo-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{conf.icon}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900/60 text-indigo-300">
                        +{conf.xpBonus} XP
                      </span>
                    </div>
                    <div className="font-bold text-sm text-white">{conf.badge}</div>
                    <div className="text-xs text-indigo-200/70 truncate">{conf.label.split(' ')[0]} {conf.label.split(' ')[1]}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Vignette Projection Card */}
          <div className="bg-gradient-to-br from-indigo-950/90 via-slate-900/90 to-purple-950/90 border border-indigo-700/50 p-6 rounded-3xl shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 text-9xl pointer-events-none">
              {horizonConfig.icon}
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold rounded-full">
                {horizonConfig.badge} ({horizonConfig.delayDays} วัน)
              </span>
              <span className="text-xs text-indigo-300/80 font-medium">
                จุดโฟกัส: {horizonConfig.focusTheme}
              </span>
            </div>

            <h2 className="text-xl md:text-2xl font-bold text-white mb-3">
              {activeVignette.title}
            </h2>

            {/* Perspective Prompt */}
            <div className="p-3 bg-indigo-900/30 border-l-4 border-amber-400 rounded-r-xl text-xs md:text-sm text-amber-200/90 mb-4 italic">
              &quot;{horizonConfig.perspectivePrompt}&quot;
            </div>

            {/* Sensory Narrative */}
            <div className="bg-slate-950/60 border border-indigo-900/50 p-4 rounded-2xl mb-5 text-indigo-100 text-sm md:text-base leading-relaxed">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
                ภาพจิตสำนึกมุมมองบุคคลที่หนึ่ง (First-Person Sensory Projection):
              </div>
              <p className="font-light">{activeVignette.sensoryNarrative}</p>
            </div>

            {/* Associated Habits */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-xs text-indigo-300 font-semibold">อุปนิสัยเชื่อมโยง:</span>
              {activeVignette.associatedHabitNames && activeVignette.associatedHabitNames.length > 0 ? (
                activeVignette.associatedHabitNames.map((name, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 bg-indigo-900/50 border border-indigo-600/30 rounded-lg text-xs text-indigo-200"
                  >
                    🔗 {name}
                  </span>
                ))
              ) : (
                <span className="text-xs text-indigo-400">นิสัยหลักทั้งหมด</span>
              )}
            </div>

            {/* Interactive Simulation Controls */}
            <div className="p-4 bg-slate-900/80 border border-indigo-800/40 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="w-full md:w-1/2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-indigo-200">
                    ความชัดเจนของภาพในใจ (Sensory Vividness):
                  </span>
                  <span className="text-xs font-bold text-amber-300">
                    {vividnessInput} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={vividnessInput}
                  onChange={(e) => setVividnessInput(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-indigo-300/60 mt-0.5">
                  <span>เลือนราง</span>
                  <span>ปานกลาง</span>
                  <span>คมชัดระดับสัมผัสได้</span>
                </div>
              </div>

              <button
                onClick={handleSimulateEft}
                className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/20 transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <span>🌌</span>
                <span>จำลองภาพในจิตสำนึก (Simulate 30s EFT Echo)</span>
              </button>
            </div>
          </div>

          {/* Quick Value Multiplier Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/60 border border-indigo-900/40 p-4 rounded-2xl text-center">
              <div className="text-xs text-indigo-300">ความคุ้มค่าที่สมองประเมินในปัจจุบัน</div>
              <div className="text-2xl font-extrabold text-white mt-1">
                {valueComparison.multiplier}x
              </div>
              <div className="text-[11px] text-emerald-400 mt-0.5">
                สูงกว่าสภาวะปกติ {((valueComparison.multiplier - 1) * 100).toFixed(0)}%
              </div>
            </div>

            <div className="bg-slate-900/60 border border-indigo-900/40 p-4 rounded-2xl text-center">
              <div className="text-xs text-indigo-300">อัตราลดทอนเชิงเวลา (Discount Rate k)</div>
              <div className="text-2xl font-extrabold text-amber-300 mt-1">
                {assessment.effectiveDiscountRate.toFixed(3)}
              </div>
              <div className="text-[11px] text-indigo-200/70 mt-0.5">
                ลดลงจากเกณฑ์พื้นฐาน 0.100
              </div>
            </div>

            <div className="bg-slate-900/60 border border-indigo-900/40 p-4 rounded-2xl text-center">
              <div className="text-xs text-indigo-300">จำนวนครั้งที่เชื่อมโยงจิตสำนึก</div>
              <div className="text-2xl font-extrabold text-purple-300 mt-1">
                {activeVignette.simulationCount} ครั้ง
              </div>
              <div className="text-[11px] text-indigo-200/70 mt-0.5">
                {activeVignette.lastSimulatedDate
                  ? `ล่าสุด: ${new Date(activeVignette.lastSimulatedDate).toLocaleDateString('th-TH')}`
                  : 'ยังไม่เคยจำลองภาพ'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DISCOUNT DEFUSION LEDGER & SCIENCE */}
      {activeTab === 'ledger' && (
        <div className="mt-6 space-y-6">
          {/* Science Overview */}
          <div className="bg-indigo-950/40 border border-indigo-800/40 p-6 rounded-3xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <span>🧠</span>
              <span>Neuroscience Grounding: ทฤษฎี &quot;คนแปลกหน้าในกระจก&quot; (Hal Hershfield, UCLA)</span>
            </h3>
            <p className="text-sm text-indigo-200 leading-relaxed mb-4">
              งานวิจัยสแกนสมองด้วย fMRI พบว่าเมื่อมนุษย์คิดถึง **&quot;ตัวเองในอีก 5 หรือ 10 ปีข้างหน้า&quot;** รหัสการทำงานของสมองกลีบหน้า (Medial Prefrontal Cortex) จะเหมือนกับตอนคิดถึง **&quot;คนแปลกหน้า&quot;** โดยสิ้นเชิง! นี่คือเหตุผลที่เราผลัดวันประกันพรุ่ง เพราะสมองมองว่าความเจ็บปวดจากการลงมือทำวันนี้เป็นของเรา แต่ผลประโยชน์ในอนาคตเป็นของคนอื่น
            </p>
            <div className="p-4 bg-slate-950/70 border border-indigo-900/60 rounded-2xl text-xs text-indigo-300 space-y-2 font-mono">
              <div>สูตรลดทอนเชิงเวลามาตรฐาน: V(t) = A / (1 + k · D)</div>
              <div>สูตรสลายการลดทอนด้วย EFT: k_eff = k0 · (1.0 - 0.50 · S_chrono)</div>
              <div className="text-amber-300">
                ผลลัพธ์ปัจจุบัน: S_chrono = {(assessment.chronoEmpathyScore * 100).toFixed(1)}% | k_eff = {assessment.effectiveDiscountRate} (ลดทอนลง {assessment.discountReductionPercentage}%)
              </div>
            </div>
          </div>

          {/* Chrono Continuity Matrix */}
          <div className="bg-slate-900/80 border border-indigo-800/40 p-6 rounded-3xl">
            <h3 className="text-base font-bold text-white mb-4">
              ระดับความต่อเนื่องของตัวตนข้ามมิติเวลา (Continuity Tiers)
            </h3>
            <div className="space-y-3">
              {[
                {
                  tier: 'transcendent',
                  label: 'ระดับ 4: ตัวตนไร้กาลเวลา (Transcendent Continuity)',
                  range: '80% - 100%',
                  desc: 'การมองเห็นตัวตนในอนาคตชัดเจนดั่งปัจจุบัน วินัยไหลลื่น ไม่ต้องพึ่งพาแรงใจฝืนทำ',
                  color: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
                },
                {
                  tier: 'resonant',
                  label: 'ระดับ 3: สอดประสานทางจิต (Resonant Empathy)',
                  range: '55% - 79%',
                  desc: 'มีความผูกพันลึกซึ้ง ตระหนักรู้ว่าหยาดเหงื่อวันนี้ส่งตรงถึงตัวตนในอนาคตอย่างแท้จริง',
                  color: 'text-indigo-300 border-indigo-500/40 bg-indigo-500/10',
                },
                {
                  tier: 'emerging',
                  label: 'ระดับ 2: เริ่มตระหนักรู้ (Emerging Bridge)',
                  range: '30% - 54%',
                  desc: 'เริ่มมองเห็นภาพร่างในอนาคต แต่ยังมีแรงดึงดูดจากความสบายระยะสั้นเป็นระยะ',
                  color: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
                },
                {
                  tier: 'severed',
                  label: 'ระดับ 1: เหินห่างตัดขาด (Severed / Stranger)',
                  range: '0% - 29%',
                  desc: 'มองอนาคตเป็นหมอกควัน สมองยอมจำนนต่อความอยากทันทีทันใดได้ง่ายดาย',
                  color: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
                },
              ].map((row) => (
                <div
                  key={row.tier}
                  className={`p-3.5 rounded-2xl border ${row.color} ${
                    assessment.continuityStatus === row.tier ? 'ring-2 ring-white/50' : 'opacity-70'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm">{row.label}</span>
                    <span className="text-xs font-mono font-semibold">{row.range}</span>
                  </div>
                  <p className="text-xs leading-relaxed">{row.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TIME-CAPSULE VAULT */}
      {activeTab === 'vault' && (
        <div className="mt-6 space-y-6">
          {/* New Capsule Creation Form */}
          <div className="bg-indigo-950/40 border border-indigo-800/40 p-6 rounded-3xl">
            <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <span>🔒</span>
              <span>ปิดผนึกจดหมายกาลเวลาใหม่ (Create New Time-Capsule)</span>
            </h3>
            <p className="text-xs text-indigo-300/80 mb-4">
              เขียนข้อความถึงตัวคุณเองในวันที่ทำสตรีคถึงเป้าหมาย ข้อความจะถูกเข้ารหัสและเปิดออกเมื่อพิสูจน์วินัยสำเร็จเท่านั้น
            </p>

            <form onSubmit={handleCreateTimeCapsule} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-indigo-300 block mb-1">
                    เลือกอุปนิสัยเป้าหมาย:
                  </label>
                  <select
                    value={newCapHabitId}
                    onChange={(e) => setNewCapHabitId(e.target.value)}
                    className="w-full bg-slate-900 border border-indigo-800/60 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
                  >
                    {SAMPLE_HABITS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} (สตรีคปัจจุบัน: {h.streak} วัน)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-indigo-300 block mb-1">
                    เป้าหมายสตรีคเพื่อปลดล็อก (วัน):
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={newCapTarget}
                    onChange={(e) => setNewCapTarget(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-indigo-800/60 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-indigo-300 block mb-1">
                  ข้อความหรือคำเตือนสติถึงตัวตนในอนาคต:
                </label>
                <textarea
                  rows={3}
                  value={newCapText}
                  onChange={(e) => setNewCapText(e.target.value)}
                  placeholder="เขียนด้วยความจริงใจ เช่น ขอบคุณที่อดทน, อย่าลืมเป้าหมายหลัก, เธอเจ๋งมากที่มาถึงจุดนี้..."
                  className="w-full bg-slate-900 border border-indigo-800/60 rounded-xl p-3 text-sm text-white placeholder-indigo-400/40 focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!newCapText.trim()}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg transition-all"
                >
                  ✉️ ปิดผนึกจดหมายลงหีบกาลเวลา
                </button>
              </div>
            </form>
          </div>

          {/* Capsules List */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>จดหมายทั้งหมดในหีบกาลเวลา ({capsules.length} ฉบับ)</span>
              <span className="text-xs font-normal text-indigo-300">
                ปลดล็อกแล้ว {capsules.filter((c) => c.isUnlocked).length} / {capsules.length}
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {capsules.map((cap) => {
                const currentStreak = habitStreaks[cap.habitId] || 0;
                const progressPercent = Math.min(
                  100,
                  Math.round((currentStreak / cap.unlockStreakTarget) * 100)
                );

                return (
                  <div
                    key={cap.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      cap.isUnlocked
                        ? 'bg-gradient-to-br from-amber-950/40 via-indigo-950/40 to-slate-900/80 border-amber-500/40 shadow-lg shadow-amber-950/30'
                        : 'bg-slate-900/60 border-indigo-900/40 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300">
                        🔗 {cap.habitName || 'นิสัยเป้าหมาย'}
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          cap.isUnlocked
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {cap.isUnlocked ? '🔓 ปลดล็อกแล้ว' : `🔒 ปิดผนึก (${cap.unlockStreakTarget} วัน)`}
                      </span>
                    </div>

                    {cap.isUnlocked ? (
                      <div className="mt-3">
                        <div className="text-xs text-amber-300/80 font-medium mb-1 flex items-center gap-1">
                          <span>💌 ข้อความจากอดีต:</span>
                          {cap.unlockedAt && (
                            <span className="text-[10px] text-indigo-300/60">
                              (ปลดล็อกเมื่อ {new Date(cap.unlockedAt).toLocaleDateString('th-TH')})
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-amber-100 bg-amber-950/30 p-3 rounded-xl border border-amber-500/20 leading-relaxed italic">
                          &quot;{cap.messageText}&quot;
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-indigo-300 mb-1">
                          <span>ความคืบหน้าสตรีค</span>
                          <span className="font-bold text-white">
                            {currentStreak} / {cap.unlockStreakTarget} วัน ({progressPercent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-indigo-900/50">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-500"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <p className="text-xs text-indigo-300/60 mt-2 flex items-center gap-1">
                          <span>🔒</span>
                          <span>เนื้อหาถูกเข้ารหัส จะเปิดเผยเมื่อสตรีคถึงเป้าหมาย</span>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
