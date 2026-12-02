import type { HabitRecord } from '@habit/core/repo';
import type { SyncConflict } from '../sync-runner.ts';

function describe(habit: HabitRecord): string {
  const target = habit.kind === 'quantitative' ? `${habit.target} ${habit.unit ?? ''}`.trim() : 'นิสัยเช็กอิน';
  return `${habit.icon || '✨'} ${habit.name} · ${target}`;
}

export function SyncConflictDialog({ conflict, onChoose, onDismiss }: {
  conflict: SyncConflict;
  onChoose(version: 'local' | 'remote'): void;
  onDismiss(): void;
}) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
    <section className="modal-content sync-conflict-dialog" role="alertdialog" aria-modal="true" aria-labelledby="sync-conflict-title" aria-describedby="sync-conflict-copy">
      <h2 id="sync-conflict-title">พบการแก้ไขนิสัยจากสองอุปกรณ์</h2>
      <p id="sync-conflict-copy">ระบบซิงก์ข้อมูลล่าสุดให้อัตโนมัติแล้ว คุณเลือกเก็บเวอร์ชันใดไว้ได้ การเลือกจะซิงก์ค่าที่เลือกไปยังอุปกรณ์อื่น</p>
      <div className="sync-conflict-choices">
        <article><strong>อุปกรณ์นี้</strong><p>{describe(conflict.local)}</p><small>{new Date(conflict.localVersion).toLocaleString('th-TH')}</small><button type="button" onClick={() => onChoose('local')}>ใช้เวอร์ชันนี้</button></article>
        <article><strong>อุปกรณ์อื่น</strong><p>{describe(conflict.remote)}</p><small>{new Date(conflict.remoteVersion).toLocaleString('th-TH')}</small><button type="button" className="primary" onClick={() => onChoose('remote')}>ใช้เวอร์ชันนี้</button></article>
      </div>
      <button type="button" className="sync-conflict-dismiss" onClick={onDismiss}>คงเวอร์ชันที่ซิงก์ล่าสุด</button>
    </section>
  </div>;
}
