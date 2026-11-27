import React, { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import {
  type BarometerStatus,
  type RootCauseBottleneck,
  type RestExcuseCategory,
  type BarometerEntry,
  BOTTLENECK_CATALOG,
  REST_EXCUSE_CATALOG,
  createBarometerEntry,
} from '@habit/core/behavioralBarometer';

interface Props {
  habit: HabitRecord;
  date: string; // YYYY-MM-DD
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: BarometerEntry) => void;
  existingEntry?: BarometerEntry;
}

export const BarometerCheckinModal: React.FC<Props> = ({
  habit,
  date,
  isOpen,
  onClose,
  onSave,
  existingEntry,
}) => {
  const [status, setStatus] = useState<BarometerStatus>(existingEntry?.status || 'success');
  const [rootCause, setRootCause] = useState<RootCauseBottleneck | undefined>(existingEntry?.rootCause || 'time_compression');
  const [excuseCategory, setExcuseCategory] = useState<RestExcuseCategory | undefined>(existingEntry?.excuseCategory || 'intentional_rest_day');
  const [reflection, setReflection] = useState(existingEntry?.userReflection || '');
  const [nextAction, setNextAction] = useState(existingEntry?.nextActionAdjustment || '');
  const [effort, setEffort] = useState(existingEntry?.perceivedEffort || 3);

  if (!isOpen) return null;

  const handleSave = () => {
    const entry = createBarometerEntry({
      id: existingEntry?.id,
      habitId: habit.id,
      date,
      status,
      rootCause: status === 'friction_slip' ? rootCause : undefined,
      excuseCategory: status === 'rest_skip' ? excuseCategory : undefined,
      userReflection: reflection,
      nextActionAdjustment: status === 'friction_slip' ? nextAction : undefined,
      perceivedEffort: effort,
    });
    onSave(entry);
    onClose();
  };

  const selectedBottleneck = rootCause ? BOTTLENECK_CATALOG[rootCause] : null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-card modal-barometer"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '560px',
          width: '94%',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'linear-gradient(145deg, #181d28, #0e121a)',
          border: '1px solid #2a3447',
          borderRadius: '20px',
          padding: '24px',
          color: '#f1f5f9',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              4-State Behavioral Barometer
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.4rem', fontWeight: 800, color: '#e2e8f0' }}>
              {habit.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="btn-ghost"
            style={{ fontSize: '1.2rem', color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: '18px' }}>
          วันที่ประเมิน: <strong>{date}</strong>
        </div>

        {/* 4 Status Selector Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '20px' }}>
          <button
            type="button"
            onClick={() => setStatus('success')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border: status === 'success' ? '2px solid #10b981' : '1px solid #334155',
              background: status === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.5)',
              color: status === 'success' ? '#34d399' : '#94a3b8',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>✅</span>
            <div>
              <div>สำเร็จฉลุย (Done)</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 400, opacity: 0.8 }}>บรรลุเป้าหมายครบถ้วน</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatus('rest_skip')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border: status === 'rest_skip' ? '2px solid #3b82f6' : '1px solid #334155',
              background: status === 'rest_skip' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.5)',
              color: status === 'rest_skip' ? '#60a5fa' : '#94a3b8',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>🧘</span>
            <div>
              <div>พักผ่อนชอบธรรม (Rest)</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 400, opacity: 0.8 }}>รักษาสถิติ / พักฟื้นตามโปรแกรม</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatus('partial_step')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border: status === 'partial_step' ? '2px solid #f59e0b' : '1px solid #334155',
              background: status === 'partial_step' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(30, 41, 59, 0.5)',
              color: status === 'partial_step' ? '#fbbf24' : '#94a3b8',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>⚡</span>
            <div>
              <div>ก้าวเล็กๆ (Partial)</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 400, opacity: 0.8 }}>ทำอย่างน้อยเกณฑ์ยืดหยุ่น</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatus('friction_slip')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border: status === 'friction_slip' ? '2px solid #ef4444' : '1px solid #334155',
              background: status === 'friction_slip' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(30, 41, 59, 0.5)',
              color: status === 'friction_slip' ? '#f87171' : '#94a3b8',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>🛑</span>
            <div>
              <div>สะดุดหลุดเป้า (Slip)</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 400, opacity: 0.8 }}>วินิจฉัยคอขวด 3 วินาที</div>
            </div>
          </button>
        </div>

        {/* REST SKIP: Reason Drawer */}
        {status === 'rest_skip' && (
          <div style={{ background: 'rgba(30, 58, 138, 0.25)', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: '14px', padding: '16px', marginBottom: '20px' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#93c5fd', marginBottom: '10px' }}>
              เหตุผลในการขอสิทธิ์พักผ่อนอย่างมีศักดิ์ศรี (Grace Protection):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '8px' }}>
              {(Object.keys(REST_EXCUSE_CATALOG) as RestExcuseCategory[]).map((cat) => {
                const def = REST_EXCUSE_CATALOG[cat];
                const isSelected = excuseCategory === cat;
                return (
                  <label
                    key={cat}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(59, 130, 246, 0.3)' : 'rgba(15, 23, 42, 0.4)',
                      border: isSelected ? '1px solid #60a5fa' : '1px solid transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name="excuse_category"
                      checked={isSelected}
                      onChange={() => setExcuseCategory(cat)}
                      style={{ accentColor: '#3b82f6' }}
                    />
                    <span style={{ fontSize: '1.1rem' }}>{def.icon}</span>
                    <div style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>
                      <strong>{def.title}</strong>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{def.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* FRICTION SLIP: 3-Second CBT Root-Cause Drawer */}
        {status === 'friction_slip' && (
          <div style={{ background: 'rgba(127, 29, 29, 0.2)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '14px', padding: '16px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '1.2rem' }}>🩺</span>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fca5a5' }}>
                  วินิจฉัยจุดเสียดทาน (Root-Cause Attribution)
                </div>
                <div style={{ fontSize: '0.75rem', color: '#fecaca' }}>
                  การสะดุดคือข้อมูล ไม่ใช่ความอ่อนแอ! อะไรคือคอขวดที่แท้จริง?
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '14px' }}>
              {(Object.keys(BOTTLENECK_CATALOG) as RootCauseBottleneck[]).map((bn) => {
                const def = BOTTLENECK_CATALOG[bn];
                const isSelected = rootCause === bn;
                return (
                  <button
                    key={bn}
                    type="button"
                    onClick={() => setRootCause(bn)}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: isSelected ? `2px solid ${def.frictionColor}` : '1px solid #334155',
                      background: isSelected ? 'rgba(30, 41, 59, 0.9)' : 'rgba(15, 23, 42, 0.6)',
                      color: isSelected ? '#f8fafc' : '#94a3b8',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span>{def.icon}</span>
                    <span style={{ fontWeight: isSelected ? 700 : 500 }}>{def.title.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Instant CBT Cognitive Reframe Banner */}
            {selectedBottleneck && (
              <div
                style={{
                  background: 'rgba(30, 41, 59, 0.8)',
                  borderLeft: `4px solid ${selectedBottleneck.frictionColor}`,
                  borderRadius: '8px',
                  padding: '12px',
                  marginBottom: '14px',
                }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '4px' }}>
                  💡 จิตวิทยาดัดแปลงมุมมอง (Cognitive Reframe):
                </div>
                <div style={{ fontSize: '0.85rem', color: '#f1f5f9', fontStyle: 'italic', lineHeight: 1.4 }}>
                  "{selectedBottleneck.cbtReframe}"
                </div>
              </div>
            )}

            {/* Next Action Adjustment */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#fca5a5', marginBottom: '6px' }}>
                🔧 1 สิ่งที่จะปรับปรุงพรุ่งนี้เพื่อขจัดแรงเสียดทานนี้ (Next Action):
              </label>
              <input
                type="text"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder={selectedBottleneck?.suggestedAction || 'ระบุการกระทำชิ้นเล็กๆ ที่จะปรับปรุง'}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #475569',
                  background: '#0f172a',
                  color: '#f8fafc',
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>
        )}

        {/* Perceived Effort Rating */}
        <div style={{ marginBottom: '18px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '6px' }}>
            ระดับแรงใจที่ใช้ในวันนี้ (Perceived Effort: 1 สบายมาก - 5 ฝืนสุดกำลัง):
          </label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEffort(lvl)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: effort === lvl ? '2px solid #38bdf8' : '1px solid #334155',
                  background: effort === lvl ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.5)',
                  color: effort === lvl ? '#38bdf8' : '#94a3b8',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Notes / Reflections */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '6px' }}>
            บันทึกสะท้อนความคิดสั้นๆ (Daily Micro-Journal):
          </label>
          <textarea
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="บันทึกความรู้สึก สภาพแวดล้อม หรือสาเหตุ..."
            rows={2}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #334155',
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '0.85rem',
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            style={{ padding: '10px 18px', borderRadius: '10px', background: '#334155', color: '#e2e8f0', border: 'none', cursor: 'pointer' }}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn-primary"
            style={{
              padding: '10px 22px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#ffffff',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            บันทึกสถานะบารอมิเตอร์
          </button>
        </div>
      </div>
    </div>
  );
};
