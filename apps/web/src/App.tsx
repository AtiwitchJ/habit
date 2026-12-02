import { useEffect, useMemo, useState } from 'react';
import { currentLogicalDate, safeBoundary, type DayBoundary } from '@habit/core/logical-date';
import type { HabitRecord } from '@habit/core/repo';
import { AccountBar } from './components/AccountBar.tsx';
import { claimDevice, isGuest, pb, setGuest } from './cloud.ts';
import { persistent, storage } from './repo-local.ts';
import { AddHabit } from './screens/AddHabit.tsx';
import { EditHabit } from './screens/EditHabit.tsx';
import { Login } from './screens/Login.tsx';
import { Today } from './screens/Today.tsx';
import { startReminders } from './reminders.ts';
import { browserTimeZone, loadRolloverMinutes, saveRolloverMinutes } from './settings.ts';
import { startSync, type SyncStatus } from './sync-runner.ts';

function greeting(hour: number): { text: string; icon: string } {
  if (hour < 12) return { text: 'อรุณสวัสดิ์! ก้าวเล็กๆ ที่สม่ำเสมอสร้างผลลัพธ์ที่ยิ่งใหญ่', icon: '🌅' };
  if (hour < 18) return { text: 'สวัสดีตอนบ่าย! วันนี้เป็นอย่างไรบ้าง ลุยต่ออีกนิดนะ', icon: '☀️' };
  return { text: 'สวัสดีตอนค่ำ! ยังมีเวลาทบทวนและสะสางนิสัยของวันนี้', icon: '🌙' };
}

export function App() {
  const [screen, setScreen] = useState<'today' | 'add' | 'edit'>('today');
  const [editingHabit, setEditingHabit] = useState<HabitRecord | null>(null);
  const [rolloverMinutes, setRolloverMinutes] = useState(() => loadRolloverMinutes(storage));
  const [user, setUser] = useState(() => (pb?.authStore.isValid ? pb.authStore.record : null));
  const [guest, setGuestState] = useState(isGuest);
  const [status, setStatus] = useState<SyncStatus>({ state: 'syncing' });
  const [notificationPermission, setNotificationPermission] = useState(() => 'Notification' in window ? Notification.permission : 'unsupported');
  const [, tick] = useState(0);

  // Re-evaluate the logical date every minute so the day flips while the app stays open.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!pb) return;
    const client = pb;
    return client.authStore.onChange((_token, record) => setUser(client.authStore.isValid ? record : null));
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!pb || !userId) return;
    if (!claimDevice(userId)) return; // page is reloading with local data cleared
    return startSync(pb, userId, setStatus);
  }, [userId]);

  const { boundary, warning } = useMemo(() => safeBoundary(browserTimeZone(), rolloverMinutes), [rolloverMinutes]);
  const today = currentLogicalDate(boundary);
  const needsLogin = !user && !guest;

  useEffect(() => {
    if ((pb && needsLogin) || notificationPermission !== 'granted') return;
    return startReminders(boundary);
  }, [boundary, needsLogin, notificationPermission]);

  const chooseGuest = (value: boolean) => {
    setGuest(value);
    setGuestState(value);
  };

  return (
    <main>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.6rem' }}>✨</span>
          <h1 style={{ background: 'linear-gradient(135deg, var(--text) 0%, var(--muted) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Habits
          </h1>
        </div>
        <label>
          เริ่มวันใหม่
          <select
            value={String(rolloverMinutes / 60)}
            onChange={(e) => {
              const minutes = Number(e.target.value) * 60;
              setRolloverMinutes(minutes);
              saveRolloverMinutes(storage, minutes);
            }}
          >
            {Array.from({ length: 9 }, (_, hour) => (
              <option key={hour} value={hour}>
                {String(hour).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </label>
      </div>
      {(() => {
        const greet = greeting(new Date().getHours());
        return (
          <p className="greeting" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>{greet.icon}</span>
            <span>{greet.text}</span>
          </p>
        );
      })()}
      {(!pb || !needsLogin) && (
        <p className="banner">
          Reminders work while this app is open. Set a reminder time when editing a habit.{' '}
          {notificationPermission === 'default' && <button onClick={() => void Notification.requestPermission().then(setNotificationPermission)}>Enable reminders</button>}
          {notificationPermission === 'denied' && 'Notifications are blocked in your browser settings.'}
          {notificationPermission === 'unsupported' && 'Notifications are unavailable in this browser.'}
          {notificationPermission === 'granted' && 'Notifications are enabled.'}
        </p>
      )}
      {!persistent && <p className="banner">Storage is unavailable. Your data will not persist after you close this tab.</p>}
      {warning && <p className="banner">{warning}</p>}
      {pb && user && <AccountBar pb={pb} userId={user.id} email={String(user.email ?? '')} status={status} />}
      {pb && !user && guest && (
        <p className="account">
          Not signed in. Your habits are stored on this device only.
          <button onClick={() => chooseGuest(false)}>Sign in to sync</button>
        </p>
      )}
      {pb && needsLogin ? (
        <Login pb={pb} onAuthed={() => chooseGuest(false)} onSkip={() => chooseGuest(true)} />
      ) : screen === 'today' ? (
        <Today
          today={today}
          boundary={boundary}
          onAdd={() => setScreen('add')}
          onEdit={(habit) => {
            setEditingHabit(habit);
            setScreen('edit');
          }}
        />
      ) : screen === 'edit' && editingHabit ? (
        <EditHabit
          habit={editingHabit}
          today={today}
          onDone={() => {
            setEditingHabit(null);
            setScreen('today');
          }}
          onCancel={() => {
            setEditingHabit(null);
            setScreen('today');
          }}
        />
      ) : (
        <AddHabit today={today} onDone={() => setScreen('today')} onCancel={() => setScreen('today')} />
      )}
    </main>
  );
}
