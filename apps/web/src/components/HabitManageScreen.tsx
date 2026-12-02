import { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';

interface Props {
  habits: HabitRecord[];
  onRestore(habit: HabitRecord): void;
  onEdit(habit: HabitRecord): void;
  onDelete(habit: HabitRecord): void;
}

export function HabitManageScreen({ habits, onRestore, onEdit, onDelete }: Props) {
  const [deleteTarget, setDeleteTarget] = useState<HabitRecord | null>(null);

  return (
    <section className="habit-manage-screen" aria-labelledby="habit-manage-title">
      <header className="habit-manage-header">
        <div>
          <h2 id="habit-manage-title">จัดการนิสัย</h2>
          <p>เก็บและนำ habit กลับมาใช้ได้ทุกเมื่อ ประวัติและรางวัลยังคงอยู่</p>
        </div>
        <span className="habit-manage-count">{habits.length} รายการในคลัง</span>
      </header>

      {habits.length === 0 ? (
        <div className="card empty"><p>ยังไม่มีนิสัยในคลัง</p><small>นิสัยที่เก็บไว้จะแสดงตรงนี้</small></div>
      ) : (
        <ul className="habit-manage-list">
          {habits.map((habit) => (
            <li key={habit.id} className={`habit-manage-item hue-${habit.color ?? 'green'}`}>
              <div className="habit-manage-identity">
                <span className="habit-manage-icon" aria-hidden="true">{habit.icon || '✨'}</span>
                <div><strong>{habit.name}</strong><small>เก็บเมื่อ {habit.archivedAt ? new Date(habit.archivedAt).toLocaleDateString() : '—'}</small></div>
              </div>
              <div className="habit-manage-actions">
                <button type="button" onClick={() => onEdit(habit)}>แก้ไข</button>
                <button type="button" className="primary" onClick={() => onRestore(habit)}>นำกลับมาใช้</button>
                <button type="button" className="danger" onClick={() => setDeleteTarget(habit)}>ลบออก</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {deleteTarget && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}>
          <section className={`modal-content hue-${deleteTarget.color ?? 'green'}`} role="alertdialog" aria-modal="true" aria-labelledby="habit-manage-delete-title" aria-describedby="habit-manage-delete-copy">
            <h2 id="habit-manage-delete-title">ลบ “{deleteTarget.name}” ออกจากรายการ?</h2>
            <p id="habit-manage-delete-copy">นิสัยจะหายจากคลังและ Today ส่วนประวัติการเช็กอิน รางวัล และตราสะสมจะยังเก็บไว้</p>
            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setDeleteTarget(null)}>ยกเลิก</button>
              <button type="button" className="danger" onClick={() => { onDelete(deleteTarget); setDeleteTarget(null); }}>ลบออกจากรายการ</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
