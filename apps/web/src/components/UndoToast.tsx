import { useEffect, useRef } from 'react';

interface Props {
  habitName: string;
  onUndo(): void;
  onDismiss(): void;
}

export function UndoToast({ habitName, onUndo, onDismiss }: Props) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  useEffect(() => {
    const timeout = window.setTimeout(() => dismissRef.current(), 5000);
    return () => window.clearTimeout(timeout);
  }, [habitName]);

  return (
    <div className="habit-undo-toast" role="status" aria-live="polite">
      <span>ลบ “{habitName}” แล้ว</span>
      <button type="button" onClick={onUndo}>กู้คืน</button>
      <button type="button" className="habit-undo-dismiss" aria-label="ปิดการแจ้งเตือน" onClick={onDismiss}>✕</button>
    </div>
  );
}
