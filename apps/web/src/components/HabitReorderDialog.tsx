import { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';

export function HabitReorderDialog({ habits, onClose, onSave }: {
  habits: HabitRecord[];
  onClose(): void;
  onSave(orderedIds: string[]): Promise<void>;
}) {
  const [ordered, setOrdered] = useState(habits);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const move = (index: number, delta: -1 | 1) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= ordered.length) return;
    if (Boolean(ordered[index].pinnedAt) !== Boolean(ordered[nextIndex].pinnedAt)) return;
    setOrdered((current) => {
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(ordered.map((habit) => habit.id));
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'บันทึกลำดับไม่ได้ ลองอีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }} onKeyDown={(event) => { if (event.key === 'Escape' && !saving) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="habit-reorder-title" className="modal-content" style={{ width: 'min(520px, 100%)', maxHeight: 'min(82vh, 760px)', overflowY: 'auto' }}>
      <header className="modal-header">
        <div><h2 id="habit-reorder-title" style={{ margin: 0 }}>จัดเรียงนิสัย</h2><p className="subtitle">ใช้ปุ่มขึ้น/ลงเพื่อเปลี่ยนลำดับบน Today</p></div>
        <button type="button" className="close-btn" aria-label="ปิดการจัดเรียง" disabled={saving} onClick={onClose}>✕</button>
      </header>
      {ordered.length === 0 ? <p>ยังไม่มีนิสัยที่จัดเรียงได้</p> : <ol style={{ listStyle: 'none', padding: 0, margin: '16px 0', display: 'grid', gap: 8 }}>
        {ordered.map((habit, index) => <li key={habit.id} className={`hue-${habit.color ?? 'green'}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', border: '1px solid var(--border)', borderRadius: 14, background: 'var(--surface)' }}>
          <span aria-hidden="true" style={{ width: 26, color: 'var(--muted)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{index + 1}</span>
          <span aria-hidden="true">{habit.icon || '✨'}</span>
          <span style={{ flex: 1, fontWeight: 700 }}>{habit.name}{habit.pinnedAt && <small style={{ marginLeft: 6, color: 'var(--accent)' }}>📌 ปักหมุด</small>}</span>
          <button type="button" aria-label={`เลื่อน ${habit.name} ขึ้น`} title="เลื่อนขึ้น" disabled={saving || index === 0 || Boolean(ordered[index - 1]?.pinnedAt) !== Boolean(habit.pinnedAt)} onClick={() => move(index, -1)} style={moveButton}>↑</button>
          <button type="button" aria-label={`เลื่อน ${habit.name} ลง`} title="เลื่อนลง" disabled={saving || index === ordered.length - 1 || Boolean(ordered[index + 1]?.pinnedAt) !== Boolean(habit.pinnedAt)} onClick={() => move(index, 1)} style={moveButton}>↓</button>
        </li>)}
      </ol>}
      {error && <p role="alert" className="error">{error}</p>}
      <footer className="actions" style={{ justifyContent: 'flex-end' }}>
        <button type="button" disabled={saving} onClick={onClose}>ยกเลิก</button>
        <button type="button" className="primary" disabled={saving || ordered.length === 0} onClick={() => void save()}>{saving ? 'กำลังบันทึก…' : 'บันทึกลำดับ'}</button>
      </footer>
    </section>
  </div>;
}

const moveButton: React.CSSProperties = { width: 40, height: 40, padding: 0, borderRadius: 12, fontSize: 18 };
