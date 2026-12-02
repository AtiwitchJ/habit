import { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';

interface Props {
  habit: HabitRecord;
  onEdit(): void;
  onArchive(): void;
  onDelete(): void;
}

export function HabitOverflowMenu({ habit, onEdit, onArchive, onDelete }: Props) {
  const [open, setOpen] = useState(false);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <details className="habit-overflow" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary aria-label={`การดำเนินการสำหรับ ${habit.name}`} title="จัดการนิสัย">•••</summary>
      <div className="habit-overflow-menu" role="menu" aria-label={`จัดการ ${habit.name}`}>
        <button type="button" role="menuitem" onClick={() => run(onEdit)}>✏️ แก้ไข</button>
        <button type="button" role="menuitem" onClick={() => run(onArchive)}>
          {habit.archivedAt ? '📂 นำกลับมาใช้งาน' : '📦 เก็บเข้าคลัง'}
        </button>
        <button type="button" role="menuitem" className="danger" onClick={() => run(onDelete)}>🗑️ ลบ habit</button>
      </div>
    </details>
  );
}
