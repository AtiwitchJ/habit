import React, { useState } from 'react';
import {
  type WoopPlan,
  type ObstacleArchetype,
  executeContingencyPlan,
} from '@habit/core/woopContingency';
import type { LogicalDate } from '@habit/core/logical-date';

interface Props {
  isOpen: boolean;
  plan: WoopPlan;
  today: LogicalDate;
  onConquered: (updatedPlan: WoopPlan, pranaEarned: number, fallbackTarget: number) => void;
  onYielded: (updatedPlan: WoopPlan, note: string) => void;
  onClose: () => void;
}

const OBSTACLE_ICONS: Record<ObstacleArchetype, { emoji: string; label: string }> = {
  energy_depletion: { emoji: '🔋', label: 'หมดพลัง / เหนื่อยล้า' },
  temporal_scarcity: { emoji: '⏳', label: 'ไม่มีเวลา / เวลาจำกัด' },
  cognitive_dread: { emoji: '🧠', label: 'กังวล / ผัดวันประกันพรุ่ง' },
  environmental_friction: { emoji: '🌧️', label: 'สิ่งแวดล้อม / อุปสรรคภายนอก' },
  temptation_distraction: { emoji: '📱', label: 'สิ่งเร้า / สิ่งล่อใจ' },
};

export const WoopContingencyModal: React.FC<Props> = ({
  isOpen,
  plan,
  today,
  onConquered,
  onYielded,
  onClose,
}) => {
  const [frictionRating, setFrictionRating] = useState<number>(3);
  const [reflectionNote, setReflectionNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentIcon = OBSTACLE_ICONS[plan.obstacleType] || { emoji: '⚡', label: 'อุปสรรค' };

  const handleConquer = () => {
    setIsSubmitting(true);
    const { updatedPlan, earnedPrana } = executeContingencyPlan(
      plan,
      today,
      'conquered',
      frictionRating,
      reflectionNote
    );
    setIsSubmitting(false);
    onConquered(updatedPlan, earnedPrana, plan.fallbackTarget);
    onClose();
  };

  const handleYield = () => {
    setIsSubmitting(true);
    const { updatedPlan } = executeContingencyPlan(
      plan,
      today,
      'yielded',
      frictionRating,
      reflectionNote
    );
    setIsSubmitting(false);
    onYielded(updatedPlan, reflectionNote);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="woop-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-slate-800 overflow-hidden transform transition-all">
        {/* Header Ribbon */}
        <div className="p-6 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-3xl" aria-hidden="true">
                {currentIcon.emoji}
              </span>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm tracking-wider uppercase">
                  WOOP Neuro-Contingency SOS
                </span>
                <h3 id="woop-modal-title" className="text-xl font-bold mt-1">
                  ฝ่าฟันอุปสรรค: {plan.habitName}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition"
              aria-label="ปิดหน้าต่าง"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-slate-800 dark:text-slate-100 max-h-[75vh] overflow-y-auto">
          {/* Mental Contrasting Pair */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 block mb-1">
                🌟 ผลลัพธ์ที่ดีที่สุด (Outcome)
              </span>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {plan.outcome}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40">
              <span className="text-xs font-bold text-rose-700 dark:text-rose-400 block mb-1">
                🛑 อุปสรรคในใจ (Internal Obstacle)
              </span>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {plan.internalObstacle}
              </p>
            </div>
          </div>

          {/* Pre-scripted If-Then Algorithm Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800/50 shadow-sm">
            <div className="flex items-center space-x-2 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
              <span>⚡ สัญญาเผชิญเหตุอัตโนมัติ (If-Then Protocol)</span>
            </div>
            <div className="space-y-2 text-sm font-medium">
              <div className="flex items-start space-x-2">
                <span className="text-rose-500 font-bold shrink-0">ถ้า (IF):</span>
                <span className="text-slate-700 dark:text-slate-300">{plan.ifTrigger}</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                  ฉันจะ (THEN):
                </span>
                <span className="text-indigo-950 dark:text-indigo-200 font-semibold">
                  {plan.thenAction}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-indigo-200/50 dark:border-indigo-800/40 flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400">
              <span>
                🎯 เป้าหมายขั้นต่ำสำรอง: <strong>{plan.fallbackTarget} {plan.fallbackUnit}</strong>
              </span>
              <span>
                ✨ โบนัสพลัง: <strong>+{plan.pranaReward} Prana</strong>
              </span>
            </div>
          </div>

          {/* Friction Rating Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor="friction-range" className="font-semibold text-slate-700 dark:text-slate-300">
                ระดับแรงต้านในใจวันนี้ (Friction Rating):
              </label>
              <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                ระดับ {frictionRating} / 5
              </span>
            </div>
            <input
              id="friction-range"
              type="range"
              min="1"
              max="5"
              step="1"
              value={frictionRating}
              onChange={(e) => setFrictionRating(parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <span>1 (พอทำไหว)</span>
              <span>3 (ฝืดเคืองปานกลาง)</span>
              <span>5 (ยากมหาศาล)</span>
            </div>
          </div>

          {/* Reflection Note */}
          <div className="space-y-1">
            <label htmlFor="reflection-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              บันทึกการสังเกตตนเอง (Optional Socratic Note):
            </label>
            <input
              id="reflection-note"
              type="text"
              placeholder="เช่น ฝนตกหนักมากเลยเปลี่ยนเป็นวิดพื้นในห้องแทน..."
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleYield}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            🌱 ยอมรับข้อจำกัด (Gentle Yield)
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConquer}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-orange-500/20 active:scale-95 transition"
          >
            🚀 ฝ่าฟันสำเร็จตามแผน ({plan.fallbackTarget} {plan.fallbackUnit})
          </button>
        </div>
      </div>
    </div>
  );
};
