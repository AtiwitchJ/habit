import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type TemptationBundle,
  type EscrowLedger,
  type BundleCouplingMode,
  type IndulgenceCategory,
  type CravingInterceptChallenge,
  calculateHedonicLeverageRatio,
  calculateEscrowDecay,
  calculateSatiationIndex,
  createDefaultBundle,
  createInitialEscrowLedger,
  depositEscrowMinutes,
  consumeEscrowMinutes,
  generateCravingIntercept,
  getPrebuiltTemptationTemplates,
} from '@habit/core/temptationBundle';

const STORAGE_BUNDLES_KEY = 'habit_temptation_bundles_v1';
const STORAGE_LEDGERS_KEY = 'habit_temptation_ledgers_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onCheckInHabit?: (habitId: string, amount: number) => void;
  onAwardPrana?: (amount: number) => void;
}

const CATEGORY_CONFIG: Record<
  IndulgenceCategory,
  { emoji: string; label: string; color: string; desc: string }
> = {
  streaming_video: {
    emoji: '🎬',
    label: 'ซีรีส์ / สตรีมมิ่ง',
    color: 'from-red-500 to-rose-600',
    desc: 'ดู Netflix, YouTube, อนิเมะ หรือภาพยนตร์ที่ชอบ',
  },
  gaming: {
    emoji: '🎮',
    label: 'เล่นเกม / ตีบอส',
    color: 'from-purple-500 to-indigo-600',
    desc: 'เล่นเกมคอมพิวเตอร์ คอนโซล หรือมือถือที่ติดพัน',
  },
  audio_podcast: {
    emoji: '🎧',
    label: 'พอดแคสต์ / นิยายเสียง',
    color: 'from-amber-500 to-orange-600',
    desc: 'ฟังเรื่องสืบสวน True Crime, นิยายเสียง หรืออัลบั้มเพลงพิเศษ',
  },
  treat_snack: {
    emoji: '☕',
    label: 'กาแฟ / ขนมพิเศษ',
    color: 'from-emerald-500 to-teal-600',
    desc: 'จิบกาแฟคราฟต์ ชานมไข่มุก หรือเบเกอรี่พรีเมียม',
  },
  social_browsing: {
    emoji: '📱',
    label: 'ไถโซเชียลไร้ความผิด',
    color: 'from-blue-500 to-cyan-600',
    desc: 'เล่น X (Twitter), Reddit, TikTok แบบจำกัดเวลาโดยไร้ความรู้สึกผิด',
  },
  hobby_craft: {
    emoji: '🎨',
    label: 'งานอดิเรก / ของเล่น',
    color: 'from-pink-500 to-fuchsia-600',
    desc: 'ต่อกันพลา วาดรูปเล่น หรืออ่านการ์ตูนเรื่องโปรด',
  },
};

const COUPLING_CONFIG: Record<
  BundleCouplingMode,
  { label: string; badge: string; desc: string }
> = {
  ISOCHRONOUS_CONCURRENT: {
    label: 'วิ่งควบคู่พร้อมกัน (Concurrent)',
    badge: '⚡ สตรีมพร้อมทำนิสัย',
    desc: 'ปลดล็อกรางวัลเฉพาะช่วงที่กำลังทำนิสัยอยู่จริง หยุดทำ = หยุดเล่นทันที',
  },
  SEQUENTIAL_ESCROW: {
    label: 'ตู้เซฟเวลาความสุข (Escrow Vault)',
    badge: '🏦 ตู้เซฟฝากเวลา',
    desc: 'ทำนิสัยเสร็จรับแต้มเวลาความสุขเข้าตู้เซฟ มีค่าครึ่งชีวิตการสลายตัวใน 24 ชม.',
  },
  GATEKEEPER_KEY: {
    label: 'กุญแจเดี่ยวปลดล็อก (Gatekeeper)',
    badge: '🔑 กุญแจรางวัล',
    desc: 'ต้องทำนิสัยให้ผ่านก่อนเท่านั้น จึงจะมีสิทธิ์เข้าถึงรางวัลที่กำหนด',
  },
};

export const TemptationEscrowDashboard: React.FC<Props> = ({
  habits,
  today: _today,
  onCheckInHabit,
  onAwardPrana,
}) => {
  // Load bundles
  const [bundles, setBundles] = useState<TemptationBundle[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_BUNDLES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}

    // Initial default presets mapped to existing habits or defaults
    const templates = getPrebuiltTemptationTemplates();
    return templates.slice(0, 3).map((tpl, i) => {
      const habit = habits[i] || {
        id: `habit-demo-${i}`,
        name: tpl.suggestedHabitName,
      };
      return createDefaultBundle({
        id: `bundle-init-${i}`,
        habitId: habit.id,
        habitName: habit.name,
        indulgenceTitle: tpl.indulgenceTitle,
        category: tpl.category,
        couplingMode: tpl.couplingMode,
        frictionLevel: tpl.frictionLevel,
        potencyScore: tpl.potencyScore,
        minutesRewardPerSession: tpl.minutesRewardPerSession,
      });
    });
  });

  // Load ledgers
  const [ledgers, setLedgers] = useState<Record<string, EscrowLedger>>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_LEDGERS_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {}
    return {};
  });

  // Modals & UI controls
  const [showCreator, setShowCreator] = useState(false);
  const [activeCraving, setActiveCraving] = useState<CravingInterceptChallenge | null>(null);
  const [activeTimerSession, setActiveTimerSession] = useState<{
    bundle: TemptationBundle;
    remainingSeconds: number;
    isRunning: boolean;
    mode: 'concurrent' | 'escrow_enjoyment';
  } | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Form state
  const [formHabitId, setFormHabitId] = useState<string>(habits[0]?.id || '');
  const [formIndulgenceTitle, setFormIndulgenceTitle] = useState('');
  const [formCategory, setFormCategory] = useState<IndulgenceCategory>('streaming_video');
  const [formCouplingMode, setFormCouplingMode] = useState<BundleCouplingMode>('SEQUENTIAL_ESCROW');
  const [formFrictionLevel, setFormFrictionLevel] = useState<number>(3);
  const [formPotencyScore, setFormPotencyScore] = useState<number>(4);
  const [formMinutesReward, setFormMinutesReward] = useState<number>(30);

  // Save to storage
  const saveBundles = (newBundles: TemptationBundle[]) => {
    setBundles(newBundles);
    try {
      localStorage.setItem(STORAGE_BUNDLES_KEY, JSON.stringify(newBundles));
    } catch {}
  };

  const saveLedgers = (newLedgers: Record<string, EscrowLedger>) => {
    setLedgers(newLedgers);
    try {
      localStorage.setItem(STORAGE_LEDGERS_KEY, JSON.stringify(newLedgers));
    } catch {}
  };

  // Check and apply escrow half-life decay on mount
  useEffect(() => {
    const now = Date.now();
    let hasDecayed = false;
    let totalDecayedMinutes = 0;
    const updated = { ...ledgers };

    bundles.forEach((b) => {
      const ledger = updated[b.id] || createInitialEscrowLedger(b.id);
      const lastTs = ledger.lastDecayedAt ? new Date(ledger.lastDecayedAt).getTime() : now;
      const decayResult = calculateEscrowDecay(ledger.balanceMinutes, lastTs, now, 24);

      if (decayResult.decayedMinutes > 0) {
        updated[b.id] = {
          ...ledger,
          balanceMinutes: decayResult.remainingBalance,
          lastDecayedAt: new Date(now).toISOString(),
        };
        hasDecayed = true;
        totalDecayedMinutes += decayResult.decayedMinutes;
      }
    });

    if (hasDecayed) {
      saveLedgers(updated);
      setFeedbackToast(`⏳ ตู้เซฟปรับลดเวลาความสุขตามค่าครึ่งชีวิต 24 ชม. (-${totalDecayedMinutes} นาที) เพื่อกระตุ้นการใช้งานสดใหม่`);
    }
  }, []);

  // Timer tick for active session
  useEffect(() => {
    if (!activeTimerSession || !activeTimerSession.isRunning) return;

    const interval = setInterval(() => {
      setActiveTimerSession((prev) => {
        if (!prev) return null;
        if (prev.remainingSeconds <= 1) {
          // Timer finished
          if (prev.mode === 'concurrent') {
            // Check in the habit
            onCheckInHabit?.(prev.bundle.habitId, 1);
            onAwardPrana?.(45);
            setFeedbackToast(`🎉 เซสชันคู่ขนานสำเร็จ! เช็คอินนิสัย ${prev.bundle.habitName} เรียบร้อย (+45 Prana)`);
          } else {
            setFeedbackToast(`✨ หมดเวลาเสพความสุขแบบ Guilt-Free อย่างเต็มอิ่ม! ชาร์จพลังพร้อมลุยต่อ`);
          }
          return null;
        }
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimerSession, onCheckInHabit, onAwardPrana]);

  // Overall Statistics
  const stats = useMemo(() => {
    let totalEscrowMinutes = 0;
    let totalUnlockedMinutes = 0;
    let totalWcsSum = 0;

    bundles.forEach((b) => {
      const ledger = ledgers[b.id];
      if (ledger) totalEscrowMinutes += ledger.balanceMinutes;
      totalUnlockedMinutes += b.totalMinutesUnlocked;

      const leverage = calculateHedonicLeverageRatio(b.potencyScore, b.frictionLevel, b.aversionFactor);
      totalWcsSum += leverage.willpowerConservationScore;
    });

    const avgWcs = bundles.length > 0 ? Math.round(totalWcsSum / bundles.length) : 0;

    return {
      totalEscrowMinutes,
      totalUnlockedMinutes,
      avgWcs,
      activeBundleCount: bundles.filter((b) => b.active).length,
    };
  }, [bundles, ledgers]);

  // Apply scientific template
  const applyTemplate = (tplIdx: number) => {
    const templates = getPrebuiltTemptationTemplates();
    const tpl = templates[tplIdx];
    if (tpl) {
      setFormIndulgenceTitle(tpl.indulgenceTitle);
      setFormCategory(tpl.category);
      setFormCouplingMode(tpl.couplingMode);
      setFormFrictionLevel(tpl.frictionLevel);
      setFormPotencyScore(tpl.potencyScore);
      setFormMinutesReward(tpl.minutesRewardPerSession);
    }
  };

  // Handle Create Bundle
  const handleCreateBundle = (e: React.FormEvent) => {
    e.preventDefault();
    const targetHabit = habits.find((h) => h.id === formHabitId) || {
      id: formHabitId || `habit-custom-${Date.now()}`,
      name: 'นิสัยหลักที่มีแรงต้าน',
    };

    const newBundle = createDefaultBundle({
      habitId: targetHabit.id,
      habitName: targetHabit.name,
      indulgenceTitle: formIndulgenceTitle.trim() || 'ความสุขที่โปรดปราน',
      category: formCategory,
      couplingMode: formCouplingMode,
      frictionLevel: formFrictionLevel,
      potencyScore: formPotencyScore,
      minutesRewardPerSession: formMinutesReward,
    });

    const updated = [newBundle, ...bundles];
    saveBundles(updated);

    // Init ledger
    const updatedLedgers = {
      ...ledgers,
      [newBundle.id]: createInitialEscrowLedger(newBundle.id),
    };
    saveLedgers(updatedLedgers);

    setShowCreator(false);
    setFormIndulgenceTitle('');
    setFeedbackToast(`🍯 สร้าง Temptation Bundle "${newBundle.indulgenceTitle}" เรียบร้อยแล้ว!`);
  };

  // Check-in habit and deposit into Escrow Vault
  const handleCompleteHabitForBundle = (bundle: TemptationBundle) => {
    onCheckInHabit?.(bundle.habitId, 1);
    onAwardPrana?.(30);

    const ledger = ledgers[bundle.id] || createInitialEscrowLedger(bundle.id);
    const updatedLedger = depositEscrowMinutes(ledger, bundle.minutesRewardPerSession);

    const updatedLedgers = {
      ...ledgers,
      [bundle.id]: updatedLedger,
    };
    saveLedgers(updatedLedgers);

    // Update bundle stats
    const updatedBundles = bundles.map((b) =>
      b.id === bundle.id
        ? {
            ...b,
            totalMinutesUnlocked: b.totalMinutesUnlocked + bundle.minutesRewardPerSession,
            lastRedeemedAt: new Date().toISOString(),
          }
        : b
    );
    saveBundles(updatedBundles);

    setFeedbackToast(
      `🎉 สำเร็จ! ฝากเวลาความสุข +${bundle.minutesRewardPerSession} นาที เข้าตู้เซฟสำหรับ "${bundle.indulgenceTitle}" (+30 Prana)`
    );
  };

  // Start Guilt-Free Escrow Consumption
  const handleRedeemEscrowMinutes = (bundle: TemptationBundle, minutesToRedeem: number) => {
    const ledger = ledgers[bundle.id];
    if (!ledger || ledger.balanceMinutes <= 0) {
      setFeedbackToast('⚠️ ยอดเวลาในตู้เซฟไม่เพียงพอ กรุณาทำนิสัยหลักเพื่อรับเวลาเพิ่ม');
      return;
    }

    const consumeResult = consumeEscrowMinutes(ledger, minutesToRedeem);
    if (!consumeResult.success) return;

    const updatedLedgers = {
      ...ledgers,
      [bundle.id]: consumeResult.updatedLedger,
    };
    saveLedgers(updatedLedgers);

    // Increment satiation count
    const updatedBundles = bundles.map((b) =>
      b.id === bundle.id ? { ...b, satiationCount: b.satiationCount + 1 } : b
    );
    saveBundles(updatedBundles);

    // Launch countdown session
    setActiveTimerSession({
      bundle,
      remainingSeconds: consumeResult.grantedMinutes * 60,
      isRunning: true,
      mode: 'escrow_enjoyment',
    });

    setFeedbackToast(
      `🍿 เริ่มต้นเวลาความสุข Guilt-Free ${consumeResult.grantedMinutes} นาที เพลิดเพลินได้เต็มที่อย่างไร้กังวล!`
    );
  };

  // Start Concurrent Isochronous Session
  const handleStartConcurrentSession = (bundle: TemptationBundle) => {
    setActiveTimerSession({
      bundle,
      remainingSeconds: bundle.minutesRewardPerSession * 60,
      isRunning: true,
      mode: 'concurrent',
    });
    setFeedbackToast(`🔥 เริ่มเซสชันคู่ขนาน "${bundle.indulgenceTitle}" พร้อมทำนิสัย ${bundle.habitName}!`);
  };

  // Trigger Craving Intercept
  const handleTriggerCravingIntercept = (bundle: TemptationBundle) => {
    const challenge = generateCravingIntercept(bundle);
    setActiveCraving(challenge);
  };

  // Complete Craving Intercept Micro-Sprint
  const handleCompleteCravingIntercept = () => {
    if (!activeCraving) return;
    const bundle = bundles.find((b) => b.id === activeCraving.bundleId);
    if (!bundle) return;

    const ledger = ledgers[bundle.id] || createInitialEscrowLedger(bundle.id);
    const updatedLedger = depositEscrowMinutes(ledger, activeCraving.unlockedMinutes);

    const updatedLedgers = {
      ...ledgers,
      [bundle.id]: updatedLedger,
    };
    saveLedgers(updatedLedgers);
    onAwardPrana?.(25);

    setActiveCraving(null);
    setFeedbackToast(
      `⚡ เอาชนะความอยากฉุกเฉินด้วย Micro-Sprint! รับตั๋วความสุข +${activeCraving.unlockedMinutes} นาที (+25 Prana)`
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="p-3.5 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-500/20 border border-amber-400/40 rounded-xl text-amber-200 text-sm flex items-center justify-between shadow-lg backdrop-blur-md animate-fade-in">
          <span>{feedbackToast}</span>
          <button
            type="button"
            className="text-amber-400 hover:text-amber-200 text-xs px-2 py-0.5 rounded"
            onClick={() => setFeedbackToast(null)}
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-amber-950/60 via-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-2xl">🍯</span>
              <h2 className="text-xl font-bold text-white tracking-wide">
                Temptation Bundling & Hedonic Escrow
              </h2>
              <span className="px-2 py-0.5 text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full">
                Katy Milkman Protocol
              </span>
            </div>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              ผูกมัด "งานที่ต้องทำ" เข้ากับ "ความสุขที่อยากเสพ" เปลี่ยนแรงดึงดูดความสุขเป็นพลังฉุดนิสัย
              พร้อมตู้เซฟเวลาความสุข (Escrow Vault) เสื่อมสลายใน 24 ชม. เสพได้เต็มอิ่ม 100% ไร้ความรู้สึกผิด
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreator(!showCreator)}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold rounded-xl shadow-md transition-all flex items-center gap-2 whitespace-nowrap text-sm cursor-pointer"
          >
            <span>{showCreator ? '✕ ปิดฟอร์ม' : '➕ สร้างคู่มัดความสุข'}</span>
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800/80">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
            <span className="text-xs text-slate-400 block mb-0.5">ตู้เซฟเวลาพร้อมใช้</span>
            <span className="text-2xl font-black text-amber-400">{stats.totalEscrowMinutes}</span>
            <span className="text-xs text-slate-400 ml-1">นาที</span>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
            <span className="text-xs text-slate-400 block mb-0.5">ประหยัดพลังใจ (WCS)</span>
            <span className="text-2xl font-black text-emerald-400">{stats.avgWcs}%</span>
            <span className="text-xs text-slate-400 ml-1">Willpower Saved</span>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
            <span className="text-xs text-slate-400 block mb-0.5">เวลาที่ปลดล็อกสะสม</span>
            <span className="text-2xl font-black text-purple-400">{stats.totalUnlockedMinutes}</span>
            <span className="text-xs text-slate-400 ml-1">นาที</span>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
            <span className="text-xs text-slate-400 block mb-0.5">คู่มัดความสุขที่ใช้งาน</span>
            <span className="text-2xl font-black text-blue-400">{stats.activeBundleCount}</span>
            <span className="text-xs text-slate-400 ml-1">แพ็กเกจ</span>
          </div>
        </div>
      </div>

      {/* Active Timer Floating Card */}
      {activeTimerSession && (
        <div className="bg-gradient-to-r from-amber-900/80 via-slate-900 to-yellow-900/80 border-2 border-amber-400 rounded-2xl p-4 shadow-2xl animate-pulse-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl animate-bounce">
              {activeTimerSession.mode === 'concurrent' ? '🔥' : '🍿'}
            </span>
            <div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                {activeTimerSession.mode === 'concurrent'
                  ? 'เซสชันคู่ขนาน (ทำนิสัย + เสพสุข)'
                  : 'เซสชันความสุข Guilt-Free'}
              </span>
              <h4 className="text-white font-bold text-base mt-1">
                {activeTimerSession.bundle.indulgenceTitle}
              </h4>
              <p className="text-slate-300 text-xs">
                {activeTimerSession.mode === 'concurrent'
                  ? `กำลังทำนิสัย: ${activeTimerSession.bundle.habitName}`
                  : 'เสพความบันเทิงอย่างสบายใจ ไร้ความรู้สึกผิด'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-3xl font-mono font-black text-amber-300">
                {Math.floor(activeTimerSession.remainingSeconds / 60)}:
                {(activeTimerSession.remainingSeconds % 60).toString().padStart(2, '0')}
              </span>
              <span className="text-xs text-slate-400 block">เวลาคงเหลือ</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg font-semibold"
                onClick={() =>
                  setActiveTimerSession((prev) =>
                    prev ? { ...prev, isRunning: !prev.isRunning } : null
                  )
                }
              >
                {activeTimerSession.isRunning ? '⏸ พัก' : '▶ ต่อ'}
              </button>
              <button
                type="button"
                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 text-xs rounded-lg font-semibold border border-rose-500/40"
                onClick={() => setActiveTimerSession(null)}
              >
                ✕ ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Creator Form */}
      {showCreator && (
        <form
          onSubmit={handleCreateBundle}
          className="bg-slate-900/90 border border-amber-500/40 rounded-2xl p-5 shadow-xl space-y-4 animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>🍯 สร้างคู่มัดความสุขใหม่ (Temptation Bundle)</span>
            </h3>
            <span className="text-xs text-slate-400">อิงจิตวิทยาการประหยัดพลังใจ</span>
          </div>

          {/* Preset Templates Quick Select */}
          <div>
            <label className="text-xs text-slate-300 font-semibold block mb-2">
              💡 เลือกจากเทมเพลตต้นแบบวิทยาศาสตร์ (Katy Milkman & Behavioral Science):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {getPrebuiltTemptationTemplates().map((tpl, idx) => (
                <button
                  key={tpl.indulgenceTitle}
                  type="button"
                  onClick={() => applyTemplate(idx)}
                  className="p-2 text-left bg-slate-800/60 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/50 rounded-xl text-xs transition-all group"
                >
                  <span className="font-semibold text-amber-300 group-hover:text-amber-200 block truncate">
                    {CATEGORY_CONFIG[tpl.category].emoji} {tpl.indulgenceTitle}
                  </span>
                  <span className="text-slate-400 block truncate mt-0.5">
                    คู่กับ: {tpl.suggestedHabitName}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Habit Selection */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                📌 นิสัยหลักที่มีแรงต้าน (Core Habit)
              </label>
              <select
                value={formHabitId}
                onChange={(e) => setFormHabitId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Indulgence Title */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                🎁 รางวัลความสุขที่เย้ายวน (Indulgence / Guilty Pleasure)
              </label>
              <input
                type="text"
                placeholder="เช่น ดู The Boys 1 ตอน, ฟัง True Crime, เล่น Elden Ring"
                value={formIndulgenceTitle}
                onChange={(e) => setFormIndulgenceTitle(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Category */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                🏷️ หมวดหมู่ความบันเทิง
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as IndulgenceCategory)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {Object.entries(CATEGORY_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.emoji} {v.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Coupling Mode */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                🔒 โหมดการเชื่อมต่อรางวัล (Coupling Mode)
              </label>
              <select
                value={formCouplingMode}
                onChange={(e) => setFormCouplingMode(e.target.value as BundleCouplingMode)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {Object.entries(COUPLING_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Friction Level */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                ⚡ ระดับแรงต้านของงาน (Friction: 1 เบามาก - 5 หนักมาก)
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={formFrictionLevel}
                onChange={(e) => setFormFrictionLevel(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>1 (ง่ายชิว)</span>
                <span className="text-amber-400 font-bold">{formFrictionLevel}</span>
                <span>5 (ฝืนใจสุดๆ)</span>
              </div>
            </div>

            {/* Potency Score */}
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                🔥 พลังความอยากของรางวัล (Potency: 1 เฉยๆ - 5 อยากมาก)
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={formPotencyScore}
                onChange={(e) => setFormPotencyScore(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>1 (เฉยๆ)</span>
                <span className="text-amber-400 font-bold">{formPotencyScore}</span>
                <span>5 (ห้ามใจยาก)</span>
              </div>
            </div>
          </div>

          {/* Live Dynamic Leverage Indicator */}
          {(() => {
            const leverage = calculateHedonicLeverageRatio(formPotencyScore, formFrictionLevel, 1);
            return (
              <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">
                    Hedonic Leverage Ratio (HLR): <b className="text-amber-300">{leverage.hlr}</b>
                  </span>
                  <span className="text-emerald-400 font-semibold">
                    ประหยัดพลังใจ: {leverage.willpowerConservationScore}%
                  </span>
                </div>
                <p className="text-slate-400">{leverage.headlineMessage}</p>
              </div>
            );
          })()}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
            >
              ยืนยันสร้างคู่มัดความสุข
            </button>
          </div>
        </form>
      )}

      {/* Craving Intercept Modal */}
      {activeCraving && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-400/80 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⚡</span>
              <div>
                <h3 className="text-lg font-bold text-white">ดักจับความอยากฉุกเฉิน</h3>
                <span className="text-xs text-amber-300">Micro-Sprint Guilt-Free Ransom</span>
              </div>
            </div>

            <p className="text-slate-300 text-xs leading-relaxed">
              รู้สึกอยากเสพรางวัลตอนนี้ใช่ไหม? อย่ารู้สึกผิด! แปลงแรงอยากเป็นพลังทำความท้าทายสั้นๆ 2-5
              นาทีนี้ให้ผ่าน แล้วรับตั๋วความสุขทันทีแบบภาคภูมิใจ:
            </p>

            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center space-y-2">
              <span className="text-xs text-amber-400 block font-semibold">ภารกิจปลดล็อกด่วน:</span>
              <span className="text-xl font-bold text-white block">{activeCraving.action}</span>
              <span className="inline-block px-3 py-1 bg-amber-500/20 text-amber-300 rounded-full font-bold text-sm">
                เป้าหมาย: {activeCraving.targetAmount} {activeCraving.unit}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs text-slate-400">
              <span>
                รางวัลที่จะได้รับ: <b>+{activeCraving.unlockedMinutes} นาทีความสุข</b>
              </span>
              <span>หมดอายุใน: 15 นาที</span>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveCraving(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs"
              >
                ไว้คราวหน้า
              </button>
              <button
                type="button"
                onClick={handleCompleteCravingIntercept}
                className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold rounded-xl text-xs shadow-lg"
              >
                ทำภารกิจสำเร็จแล้ว! ปลดล็อก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bundle Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bundles.map((bundle) => {
          const cat = CATEGORY_CONFIG[bundle.category];
          const modeConfig = COUPLING_CONFIG[bundle.couplingMode];
          const ledger = ledgers[bundle.id] || createInitialEscrowLedger(bundle.id);
          const leverage = calculateHedonicLeverageRatio(
            bundle.potencyScore,
            bundle.frictionLevel,
            bundle.aversionFactor
          );
          const satiation = calculateSatiationIndex(bundle.satiationCount, 7);

          return (
            <div
              key={bundle.id}
              className="bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-4 shadow-lg transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                {/* Header: Category & Mode */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gradient-to-r ${cat.color} text-white shadow-sm flex items-center gap-1`}
                  >
                    <span>{cat.emoji}</span>
                    <span>{cat.label}</span>
                  </span>

                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {modeConfig.badge}
                  </span>
                </div>

                {/* Indulgence & Habit */}
                <h3 className="text-white font-bold text-base leading-snug">
                  {bundle.indulgenceTitle}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                  <span>คู่กับ:</span>
                  <span className="text-amber-300 font-semibold">{bundle.habitName}</span>
                </div>

                {/* Leverage Gauge */}
                <div className="mt-3 p-2.5 bg-slate-800/60 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">แรงส่งความฟิน (HLR):</span>
                    <span
                      className={`font-bold ${
                        leverage.status === 'effortless_flow'
                          ? 'text-emerald-400'
                          : leverage.status === 'balanced_leverage'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {leverage.hlr}x
                    </span>
                  </div>

                  <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all"
                      style={{ width: `${leverage.willpowerConservationScore}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 block truncate">
                    ประหยัดพลังใจ {leverage.willpowerConservationScore}% • {leverage.status}
                  </span>
                </div>

                {/* Satiation Fatigue Warning */}
                {satiation.isFatigued && (
                  <div className="mt-2 p-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-[11px] text-yellow-300 flex items-start gap-1.5">
                    <span>⚠️</span>
                    <span>{satiation.recommendation}</span>
                  </div>
                )}
              </div>

              {/* Escrow Balance & Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">ตู้เซฟเวลาคงเหลือ:</span>
                  <span className="text-amber-300 font-bold text-sm">
                    {ledger.balanceMinutes} นาที
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {bundle.couplingMode === 'ISOCHRONOUS_CONCURRENT' ? (
                    <button
                      type="button"
                      onClick={() => handleStartConcurrentSession(bundle)}
                      className="col-span-2 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1 shadow-md"
                    >
                      <span>🔥 เริ่มเซสชันคู่ขนาน</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCompleteHabitForBundle(bundle)}
                        className="py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-1"
                      >
                        <span>✅ ทำนิสัย (+{bundle.minutesRewardPerSession}m)</span>
                      </button>

                      <button
                        type="button"
                        disabled={ledger.balanceMinutes <= 0}
                        onClick={() => handleRedeemEscrowMinutes(bundle, 30)}
                        className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                          ledger.balanceMinutes > 0
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-md'
                            : 'bg-slate-800/50 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>🍿 เสพสุข 30m</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Emergency Craving Intercept Button */}
                <button
                  type="button"
                  onClick={() => handleTriggerCravingIntercept(bundle)}
                  className="w-full py-1 text-[11px] text-amber-400/80 hover:text-amber-300 hover:underline flex items-center justify-center gap-1"
                >
                  <span>⚡ อยากเสพตอนนี้? ดักจับความอยากด้วย Micro-Sprint</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
