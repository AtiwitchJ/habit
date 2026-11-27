import React, { useState } from 'react';
import type { CircuitBreakerEvaluation, FrictionCategory } from '@habit/core/relapsePrevention';

interface Props {
  isOpen: boolean;
  evaluation: CircuitBreakerEvaluation;
  habitTitle: string;
  onAcceptMVA: (habitId: string, mvaTarget: number) => void;
  onUseStreakShield: (habitId: string) => void;
  onSubmitDebrief: (habitId: string, category: FrictionCategory, notes: string) => void;
  onClose: () => void;
}

export const RelapseCircuitBreakerModal: React.FC<Props> = ({
  isOpen,
  evaluation,
  habitTitle,
  onAcceptMVA,
  onUseStreakShield,
  onSubmitDebrief,
  onClose,
}) => {
  const [selectedFriction, setSelectedFriction] = useState<FrictionCategory>('energy_fatigue');
  const [reflectionNotes, setReflectionNotes] = useState<string>('');

  if (!isOpen) return null;

  const isReset = evaluation.state === 'compassionate_reset';
  const isStaged = evaluation.state === 'recovery_staged';
  const activeReframe =
    evaluation.socraticReframes.find((r) => r.category === selectedFriction) ||
    evaluation.socraticReframes[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-100 dark:border-slate-800 overflow-hidden transform transition-all">
        {/* Header Ribbon */}
        <div
          className={`p-6 text-white ${
            isReset
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600'
              : isStaged
              ? 'bg-gradient-to-r from-amber-500 to-orange-500'
              : 'bg-gradient-to-r from-amber-600 to-yellow-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-3xl" aria-hidden="true">
                {isReset ? '🌱' : isStaged ? '🛡️' : '⚠️'}
              </span>
              <div>
                <h3 className="text-xl font-bold font-nunito tracking-wide">
                  {isReset
                    ? 'Compassionate Reset: จุดพักใจและเริ่มใหม่'
                    : isStaged
                    ? 'Circuit Breaker: กฎไม่พลาดสองวันติด'
                    : 'Predictive Alert: สัญญาณเฝ้าระวังความเสี่ยง'}
                </h3>
                <p className="text-xs text-amber-100/90 mt-0.5">
                  {isReset
                    ? 'สลายความรู้สึกผิด (No Guilt) รีเซ็ตเป้าหมายขั้นต่ำเพื่อสะสมพลัง'
                    : isStaged
                    ? 'พลาดเมื่อวาน 1 วัน วันนี้ใช้ MVA (Minimum Viable Action) กู้ Streak ทันที'
                    : 'ตรวจพบเวลาทำเริ่มคลาดเคลื่อนหรือตารางไม่นิ่ง พร้อมระบบป้องกัน'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white p-1 rounded-full text-lg"
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Habit Context Card */}
          <div className="bg-amber-50/70 dark:bg-slate-800/80 p-4 rounded-2xl border border-amber-200/60 dark:border-slate-700">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                นิสัยเป้าหมาย
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  evaluation.hazardScore.tier === 'critical'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                    : evaluation.hazardScore.tier === 'high'
                    ? 'bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                }`}
              >
                เสี่ยงหลุด: {Math.round(evaluation.hazardScore.probability * 100)}% (
                {evaluation.hazardScore.tier.toUpperCase()})
              </span>
            </div>
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mt-1">{habitTitle}</h4>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-2 flex flex-wrap gap-2 items-center">
              <span>
                เป้าปกติ: <strong>{evaluation.mva.originalTarget} {evaluation.mva.unit}</strong>
              </span>
              <span>➔</span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-bold">
                เป้าลดหย่อน (MVA): {evaluation.mva.mvaTarget} {evaluation.mva.unit}
              </span>
            </div>
            {evaluation.entropyProfile.latencyDriftHours > 0 && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-2">
                ⏱️ สถิติเฉลี่ยเลื่อนช้าลง: +{evaluation.entropyProfile.latencyDriftHours} ชม. (ช่วงหลัก:{' '}
                {evaluation.entropyProfile.dominantBucket})
              </p>
            )}
          </div>

          {/* Socratic Friction Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2">
              อะไรคืออุปสรรคสำคัญที่ทำให้สะดุด? (CBT Friction Check)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {evaluation.socraticReframes.map((item) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => setSelectedFriction(item.category)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedFriction === item.category
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 font-bold text-amber-900 dark:text-amber-200 shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.categoryLabelTh}
                </button>
              ))}
            </div>
          </div>

          {/* Socratic Cognitive Reframe Box */}
          {activeReframe && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-950 dark:text-emerald-200 space-y-1.5 leading-relaxed">
              <div className="flex items-center space-x-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <span>💡</span>
                <span>มุมมองทางจิตวิทยา (Cognitive Reframe):</span>
              </div>
              <p className="italic text-slate-700 dark:text-slate-300">"{activeReframe.reframeTh}"</p>
              <div className="pt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                👉 ขั้นตอนลงมือทำทันที: {activeReframe.actionableStepTh}
              </div>
            </div>
          )}

          {/* Reflection Note Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              บันทึกสั้นๆ สู่ตัวเอง (Slip Journal - ไม่บังคับ):
            </label>
            <input
              type="text"
              value={reflectionNotes}
              onChange={(e) => setReflectionNotes(e.target.value)}
              placeholder="เช่น วันนี้เหนื่อยจากงานประชุมยาว จะยืดเหยียด 2 นาทีแล้วนอน"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onSubmitDebrief(evaluation.habitId, selectedFriction, reflectionNotes);
                onAcceptMVA(evaluation.habitId, evaluation.mva.mvaTarget);
                onClose();
              }}
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 text-sm"
            >
              <span>
                ⚡ ยอมรับเป้าหมาย MVA ({evaluation.mva.mvaTarget} {evaluation.mva.unit}) เพื่อรักษาความต่อเนื่อง
              </span>
            </button>

            {evaluation.shieldActive && (
              <button
                type="button"
                onClick={() => {
                  onUseStreakShield(evaluation.habitId);
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs transition-colors"
              >
                🛡️ ใช้ 1 Streak Shield Token เพื่อขอลาพัก 1 วัน (Rest Day)
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs transition-colors"
            >
              ทำเป้าหมายเต็มตามปกติ ({evaluation.mva.originalTarget} {evaluation.mva.unit})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
