import { useState } from 'react';

export function NotificationPermissionBanner({ language = 'th' }: { language?: 'th' | 'en' }) {
  const [, refresh] = useState(0);
  if (typeof Notification === 'undefined' || Notification.permission !== 'default') return null;
  const request = async () => {
    try {
      const permission = await Notification.requestPermission();
      try { localStorage.setItem('habit:reminder-permission', permission); } catch { /* Browser permission is still authoritative. */ }
    } finally { refresh((value) => value + 1); }
  };
  return <aside className="card reminder-permission-banner" role="status">
    <div><strong>{language === 'th' ? 'เปิดการแจ้งเตือนนิสัย' : 'Enable habit reminders'}</strong><p>{language === 'th' ? 'แจ้งเตือนเมื่อถึงเวลาที่คุณตั้งไว้ ขณะเปิดแอป' : 'Get reminders at your chosen times while the app is open.'}</p></div>
    <button type="button" onClick={() => void request()}>{language === 'th' ? 'อนุญาต' : 'Allow notifications'}</button>
  </aside>;
}
