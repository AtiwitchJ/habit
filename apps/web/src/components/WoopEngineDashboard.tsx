import React, { useState, useMemo } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type WoopPlan,
  type ContingencyExecutionRecord,
  type ObstacleArchetype,
  type ContingencyStrategy,
  createDefaultWoopPlan,
  generateObstacleAnalytics,
  calculateLaplaceEfficacy,
  getPrebuiltWoopTemplates,
} from '@habit/core/woopContingency';
import { WoopContingencyModal } from './WoopContingencyModal';

const STORAGE_PLANS_KEY = 'habit_woop_plans_v1';
const STORAGE_RECORDS_KEY = 'habit_woop_records_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onCheckInHabit?: (habitId: string, amount: number) => void;
  onAwardPrana?: (amount: number) => void;
}

const ARCHETYPE_CONFIG: Record<
  ObstacleArchetype,
  { emoji: string; label: string; color: string; desc: string }
> = {
  energy_depletion: {
    emoji: '🔋',
    label: 'หมดพลัง / เหนื่อยล้า',
    color: 'from-amber-500 to-yellow-500',
    desc: 'สมองล้า อ่อนเพลียหลังเลิกงาน ขาดพลังในการเริ่มต้น',
  },
  temporal_scarcity: {
    emoji: '⏳',
    label: 'ไม่มีเวลา / งานล้น',
    color: 'from-blue-500 to-cyan-500',
    desc: 'ประชุมด่วน กำหนดการเปลี่ยน ตารางเวลาบีบคั้น',
  },
  cognitive_dread: {
    emoji: '🧠',
    label: 'กังวล / ผัดวันประกันพรุ่ง',
    color: 'from-purple-500 to-indigo-500',
    desc: 'กลัวไม่สมบูรณ์แบบ รู้สึกว่ายากเกินไป แรงต้านในใจ',
  },
  environmental_friction: {
    emoji: '🌧️',
    label: 'สิ่งแวดล้อม / สถานที่',
    color: 'from-emerald-500 to-teal-500',
    desc: 'ฝนตก เดินทาง อุปกรณ์ไม่พร้อม สถานที่ไม่อำนวย',
  },
  temptation_distraction: {
    emoji: '📱',
    label: 'สิ่งล่อใจ / สื่อสังคม',
    color: 'from-rose-500 to-pink-500',
    desc: 'ไถฟีด ติดหน้าจอ ดูซีรีส์ แรงดึงดูดความสบายชั่วขณะ',
  },
};

export const WoopEngineDashboard: React.FC<Props> = ({
  habits,
  today,
  onCheckInHabit,
  onAwardPrana,
}) => {
  // 1. Load plans from localStorage or seed
  const [plans, setPlans] = useState<WoopPlan[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_PLANS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}

    const templates = getPrebuiltWoopTemplates();
    return habits.slice(0, 4).map((h, idx) => {
      const tpl = templates[idx % templates.length];
      return createDefaultWoopPlan({
        habitId: h.id,
        habitName: h.name,
        wish: tpl.wish,
        outcome: tpl.outcome,
        internalObstacle: tpl.internalObstacle,
        obstacleType: tpl.obstacleType,
        ifTrigger: tpl.ifTrigger,
        thenAction: tpl.thenAction,
        actionStrategy: tpl.actionStrategy,
        fallbackTarget: tpl.fallbackTarget,
        fallbackUnit: tpl.fallbackUnit,
        pranaReward: tpl.pranaReward,
      });
    });
  });

  // 2. Load execution records
  const [records, setRecords] = useState<ContingencyExecutionRecord[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_RECORDS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // Active modal state
  const [activeModalPlan, setActiveModalPlan] = useState<WoopPlan | null>(null);
  const [showCreator, setShowCreator] = useState<boolean>(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Form states for creating a new plan
  const [selectedHabitId, setSelectedHabitId] = useState<string>(habits[0]?.id || '');
  const [formWish, setFormWish] = useState<string>('');
  const [formOutcome, setFormOutcome] = useState<string>('');
  const [formObstacle, setFormObstacle] = useState<string>('');
  const [formObstacleType, setFormObstacleType] = useState<ObstacleArchetype>('energy_depletion');
  const [formIfTrigger, setFormIfTrigger] = useState<string>('');
  const [formThenAction, setFormThenAction] = useState<string>('');
  const [formStrategy, setFormStrategy] = useState<ContingencyStrategy>('micro_scale');
  const [formFallbackTarget, setFormFallbackTarget] = useState<number>(2);
  const [formFallbackUnit, setFormFallbackUnit] = useState<string>('นาที');

  // Save to localStorage
  const savePlans = (newPlans: WoopPlan[]) => {
    setPlans(newPlans);
    try {
      localStorage.setItem(STORAGE_PLANS_KEY, JSON.stringify(newPlans));
    } catch {}
  };

  const saveRecords = (newRecords: ContingencyExecutionRecord[]) => {
    setRecords(newRecords);
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(newRecords));
    } catch {}
  };

  // Analytics
  const analytics = useMemo(() => {
    return generateObstacleAnalytics(plans, records);
  }, [plans, records]);

  // Handle template selection in creator
  const applyTemplate = (tplIdx: number) => {
    const templates = getPrebuiltWoopTemplates();
    const tpl = templates[tplIdx];
    if (tpl) {
      setFormWish(tpl.wish);
      setFormOutcome(tpl.outcome);
      setFormObstacle(tpl.internalObstacle);
      setFormObstacleType(tpl.obstacleType);
      setFormIfTrigger(tpl.ifTrigger);
      setFormThenAction(tpl.thenAction);
      setFormStrategy(tpl.actionStrategy);
      setFormFallbackTarget(tpl.fallbackTarget);
      setFormFallbackUnit(tpl.fallbackUnit);
    }
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const targetHabit = habits.find((h) => h.id === selectedHabitId) || habits[0];
    if (!targetHabit) return;

    const newPlan = createDefaultWoopPlan({
      habitId: targetHabit.id,
      habitName: targetHabit.name,
      wish: formWish || `รักษานิสัย ${targetHabit.name}`,
      outcome: formOutcome || 'สัมผัสความก้าวหน้าและความสุขในใจ',
      internalObstacle: formObstacle || 'ความรู้สึกขี้เกียจหรือหมดพลัง',
      obstacleType: formObstacleType,
      ifTrigger: formIfTrigger || `ถ้าฉันเหนื่อยล้าหรือติดขัดในการ ${targetHabit.name}`,
      thenAction: formThenAction || `ฉันจะทำอย่างน้อย ${formFallbackTarget} ${formFallbackUnit} ทันที`,
      actionStrategy: formStrategy,
      fallbackTarget: formFallbackTarget,
      fallbackUnit: formFallbackUnit,
    });

    const updated = [newPlan, ...plans];
    savePlans(updated);
    setShowCreator(false);
    setFeedbackToast(`✨ สร้างสัญญาเผชิญเหตุ WOOP สำหรับ "${targetHabit.name}" เรียบร้อยแล้ว!`);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleModalConquered = (
    updatedPlan: WoopPlan,
    pranaEarned: number,
    fallbackTarget: number
  ) => {
    const updatedPlans = plans.map((p) => (p.id === updatedPlan.id ? updatedPlan : p));
    savePlans(updatedPlans);

    // Save record
    const newRecord: ContingencyExecutionRecord = {
      id: `rec-${Date.now()}`,
      planId: updatedPlan.id,
      habitId: updatedPlan.habitId,
      date: today,
      obstacleType: updatedPlan.obstacleType,
      actionTaken: updatedPlan.thenAction,
      status: 'conquered',
      perceivedFrictionRating: 3,
      timestamp: new Date().toISOString(),
    };
    saveRecords([newRecord, ...records]);

    if (onCheckInHabit) {
      onCheckInHabit(updatedPlan.habitId, fallbackTarget);
    }
    if (onAwardPrana && pranaEarned > 0) {
      onAwardPrana(pranaEarned);
    }

    setFeedbackToast(
      `🎉 ยอดเยี่ยม! ฝ่าฟันอุปสรรค "${updatedPlan.habitName}" สำเร็จ (+${pranaEarned} Prana)`
    );
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleModalYielded = (updatedPlan: WoopPlan, note: string) => {
    const updatedPlans = plans.map((p) => (p.id === updatedPlan.id ? updatedPlan : p));
    savePlans(updatedPlans);

    const newRecord: ContingencyExecutionRecord = {
      id: `rec-${Date.now()}`,
      planId: updatedPlan.id,
      habitId: updatedPlan.habitId,
      date: today,
      obstacleType: updatedPlan.obstacleType,
      actionTaken: 'Gentle yield',
      status: 'yielded',
      perceivedFrictionRating: 4,
      timestamp: new Date().toISOString(),
      reflectionNote: note,
    };
    saveRecords([newRecord, ...records]);

    setFeedbackToast(`🌱 รับทราบและโอบรับข้อจำกัดวันนี้ พรุ่งนี้เริ่มต้นใหม่ได้เสมอ!`);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-slate-100">
      {/* Toast */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl border border-amber-400 text-xs font-semibold animate-bounce">
          {feedbackToast}
        </div>
      )}

      {/* Hero Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-2xl" aria-hidden="true">⚡</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/20 uppercase tracking-widest">
                Cognitive Obstacle Inoculation Engine
              </span>
            </div>
            <h2 className="text-2xl font-black mt-1">
              WOOP & Implementation Intentions
            </h2>
            <p className="text-xs text-white/90 max-w-xl mt-1 leading-relaxed">
              ถอดรหัสงานวิจัยจิตวิทยาของ <strong>Prof. Gabriele Oettingen & Peter Gollwitzer</strong> เพื่อปิดช่องว่าง Intention-Action Gap ด้วยการมองเห็นอุปสรรคล่วงหน้าและผูกสัญญา <strong>If-Then</strong> อัตโนมัติ
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center min-w-[110px]">
              <span className="text-[10px] uppercase font-bold tracking-wider text-white/80 block">
                ดัชนีความทนทาน (ORQ)
              </span>
              <div className="text-2xl font-black mt-0.5">
                {analytics.resilienceQuotient}
                <span className="text-xs font-medium text-white/70">/100</span>
              </div>
              <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-white/20 uppercase">
                {analytics.resilienceTier}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center min-w-[110px]">
              <span className="text-[10px] uppercase font-bold tracking-wider text-white/80 block">
                อัตราฝ่าฟันสำเร็จ
              </span>
              <div className="text-2xl font-black mt-0.5">
                {analytics.totalEncountered > 0
                  ? `${Math.round(analytics.overallEfficacyRate * 100)}%`
                  : '100%'}
              </div>
              <span className="text-[10px] text-white/80 block mt-1">
                {analytics.totalConquered}/{analytics.totalEncountered} ครั้ง
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Obstacle Archetypes Breakdown */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400">
            📊 การกระจายตัวของอุปสรรคและประสิทธิภาพเผชิญเหตุ (Obstacle Radar)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Shannon Entropy: <strong>{analytics.shannonEntropy} bits</strong> ({analytics.dominantObstacle ? `จุดอ่อนหลัก: ${ARCHETYPE_CONFIG[analytics.dominantObstacle].label}` : 'สมดุลดี'})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.keys(ARCHETYPE_CONFIG) as ObstacleArchetype[]).map((arch) => {
            const cfg = ARCHETYPE_CONFIG[arch];
            const data = analytics.obstacleBreakdown[arch];
            const efficacyPercent = Math.round(data.efficacy * 100);

            return (
              <div
                key={arch}
                className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xl" aria-hidden="true">{cfg.emoji}</span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {data.conquered}/{data.encountered} ครั้ง
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {cfg.label}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                    {cfg.desc}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                  <div className="flex justify-between text-[11px] font-semibold mb-1">
                    <span className="text-slate-500">Bayesian Efficacy</span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">{efficacyPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${cfg.color} transition-all duration-500`}
                      style={{ width: `${efficacyPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Header and Creator Trigger */}
      <div className="flex justify-between items-center pt-2">
        <h3 className="text-sm font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400">
          ⚡ สัญญาเผชิญเหตุที่ลงทะเบียนไว้ (Active WOOP Contracts)
        </h3>
        <button
          type="button"
          onClick={() => setShowCreator(!showCreator)}
          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 transition flex items-center space-x-1.5 shadow"
        >
          <span>{showCreator ? '✕ ปิดฟอร์ม' : '➕ เพิ่มสัญญา WOOP'}</span>
        </button>
      </div>

      {/* Creator Form */}
      {showCreator && (
        <form
          onSubmit={handleCreatePlan}
          className="p-5 rounded-3xl bg-amber-50/50 dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-500/40 space-y-4 shadow-lg animate-fade-in"
        >
          <div className="flex justify-between items-center pb-2 border-b border-amber-200 dark:border-slate-700">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
              <span>📝 สร้างสัญญา Mental Contrasting (WOOP)</span>
            </h4>
            <div className="flex items-center space-x-2 text-xs">
              <span className="text-slate-500">เลือกแม่แบบจิตวิทยา:</span>
              <select
                onChange={(e) => applyTemplate(parseInt(e.target.value, 10))}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-900"
              >
                <option value="">-- เลือกแม่แบบ --</option>
                <option value="0">🏃 วิ่ง / ออกกำลังกาย</option>
                <option value="1">📚 อ่านหนังสือ</option>
                <option value="2">🧘 นั่งสมาธิ</option>
                <option value="3">💻 ทำงานยาก (Deep Work)</option>
                <option value="4">💧 ดื่มน้ำเปล่า</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="habit-select" className="block text-xs font-bold mb-1">
                ผูกกับนิสัยเป้าหมาย (Habit):
              </label>
              <select
                id="habit-select"
                value={selectedHabitId}
                onChange={(e) => setSelectedHabitId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              >
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.icon || '⚡'} {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="obstacle-archetype-select" className="block text-xs font-bold mb-1">
                ประเภทอุปสรรคที่คาดว่าจะเจอ:
              </label>
              <select
                id="obstacle-archetype-select"
                value={formObstacleType}
                onChange={(e) => setFormObstacleType(e.target.value as ObstacleArchetype)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {Object.entries(ARCHETYPE_CONFIG).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.emoji} {val.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="form-wish-input" className="block text-xs font-bold mb-1">
                1. ความปรารถนา (Wish):
              </label>
              <input
                id="form-wish-input"
                type="text"
                value={formWish}
                onChange={(e) => setFormWish(e.target.value)}
                placeholder="เช่น ต้องการวิ่งตอนเย็นหลังเลิกงาน..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>

            <div>
              <label htmlFor="form-outcome-input" className="block text-xs font-bold mb-1">
                2. ผลลัพธ์และสัมผัสความรู้สึกที่ดีที่สุด (Outcome):
              </label>
              <input
                id="form-outcome-input"
                type="text"
                value={formOutcome}
                onChange={(e) => setFormOutcome(e.target.value)}
                placeholder="เช่น รู้สึกโล่ง กระปรี้กระเปร่า ภาคภูมิใจ..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>

            <div>
              <label htmlFor="form-obstacle-input" className="block text-xs font-bold mb-1">
                3. อุปสรรคในใจตัวจริง (Obstacle):
              </label>
              <input
                id="form-obstacle-input"
                type="text"
                value={formObstacle}
                onChange={(e) => setFormObstacle(e.target.value)}
                placeholder="เช่น รู้สึกหมดพลัง หรือมือชอบไถมือถือ..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>

            <div>
              <label htmlFor="form-if-trigger-input" className="block text-xs font-bold mb-1">
                4. สัญญาเผชิญเหตุ (IF Condition):
              </label>
              <input
                id="form-if-trigger-input"
                type="text"
                value={formIfTrigger}
                onChange={(e) => setFormIfTrigger(e.target.value)}
                placeholder="ถ้า... (เช่น ถ้าฉันกลับถึงบ้านแล้วเหนื่อยจนไม่อยากวิ่ง)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="form-then-action-input" className="block text-xs font-bold mb-1">
                5. การกระทำอัตโนมัติทดแทน (THEN Action):
              </label>
              <input
                id="form-then-action-input"
                type="text"
                value={formThenAction}
                onChange={(e) => setFormThenAction(e.target.value)}
                placeholder="ฉันจะ... (เช่น ฉันจะเปลี่ยนชุดแล้วทำท่าวิดพื้นในห้อง 5 ครั้งทันที)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>

            <div>
              <label htmlFor="form-fallback-target-input" className="block text-xs font-bold mb-1">
                เป้าหมายขั้นต่ำสำรอง (Fallback Target):
              </label>
              <div className="flex space-x-2">
                <input
                  id="form-fallback-target-input"
                  type="number"
                  min="1"
                  value={formFallbackTarget}
                  onChange={(e) => setFormFallbackTarget(parseInt(e.target.value, 10) || 1)}
                  className="w-24 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={formFallbackUnit}
                  onChange={(e) => setFormFallbackUnit(e.target.value)}
                  placeholder="หน่วย เช่น นาที, ครั้ง, หน้า"
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="flex items-end justify-end">
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md transition"
              >
                💾 บันทึกสัญญา WOOP
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const cfg = ARCHETYPE_CONFIG[plan.obstacleType] || {
            emoji: '⚡',
            label: 'อุปสรรค',
            color: 'from-amber-500 to-orange-500',
          };
          const efficacy = calculateLaplaceEfficacy(plan.totalConquered, plan.totalEncountered);
          const efficacyPercent = Math.round(efficacy * 100);

          return (
            <div
              key={plan.id}
              className="p-5 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/70 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 flex items-center space-x-1">
                    <span>{cfg.emoji}</span>
                    <span>{cfg.label}</span>
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    สำเร็จ {plan.totalConquered}/{plan.totalEncountered} ครั้ง ({efficacyPercent}%)
                  </span>
                </div>

                <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-2">
                  {plan.habitName}
                </h4>

                <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400 font-bold mr-1.5">W (Wish):</span>
                    <span className="text-slate-700 dark:text-slate-300">{plan.wish}</span>
                  </div>
                  <div>
                    <span className="text-amber-600 font-bold mr-1.5">O (Outcome):</span>
                    <span className="text-slate-700 dark:text-slate-300">{plan.outcome}</span>
                  </div>
                  <div>
                    <span className="text-rose-500 font-bold mr-1.5">O (Obstacle):</span>
                    <span className="text-slate-700 dark:text-slate-300">{plan.internalObstacle}</span>
                  </div>
                </div>

                {/* If-Then Protocol Highlight */}
                <div className="mt-3 p-3 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-purple-50/80 dark:from-indigo-950/20 dark:to-purple-950/20 border border-indigo-200/70 dark:border-indigo-900/40 text-xs">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    <span className="text-rose-500 font-bold">IF:</span> {plan.ifTrigger}
                  </div>
                  <div className="font-bold text-indigo-950 dark:text-indigo-200 mt-1">
                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">THEN:</span> {plan.thenAction}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  ทางเลือกสำรอง: <strong>{plan.fallbackTarget} {plan.fallbackUnit}</strong> (+{plan.pranaReward} Prana)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModalPlan(plan)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-sm active:scale-95 transition flex items-center space-x-1"
                >
                  <span>⚡ เผชิญเหตุ</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Modal */}
      {activeModalPlan && (
        <WoopContingencyModal
          isOpen={true}
          plan={activeModalPlan}
          today={today}
          onConquered={handleModalConquered}
          onYielded={handleModalYielded}
          onClose={() => setActiveModalPlan(null)}
        />
      )}
    </div>
  );
};
