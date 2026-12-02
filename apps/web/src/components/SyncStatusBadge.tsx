import { useEffect, useState } from 'react';
import type { SyncStatus } from '../sync-runner.ts';

export function SyncStatusBadge({ status, syncEnabled }: { status: SyncStatus; syncEnabled: boolean }) {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const synced = status.lastSyncedAt
    ? `ซิงก์ล่าสุด ${status.lastSyncedAt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`
    : 'ยังไม่เคยซิงก์';
  const tone = !online ? 'offline' : !syncEnabled ? 'local' : status.state;
  const message = !online
    ? 'ออฟไลน์ · บันทึกไว้ในอุปกรณ์นี้'
    : !syncEnabled
      ? 'เก็บข้อมูลในอุปกรณ์นี้'
      : status.state === 'syncing'
        ? 'กำลังซิงก์ข้อมูล…'
        : status.state === 'error'
          ? `ซิงก์ไม่สำเร็จ · ${status.error ?? 'ลองอีกครั้งเมื่อพร้อม'}`
          : `${synced} · พร้อมใช้งานออนไลน์`;

  return <div className={`sync-status-badge sync-status-${tone}`} role="status" aria-live="polite">
    <span className="sync-status-dot" aria-hidden="true" />
    <span>{message}</span>
  </div>;
}
