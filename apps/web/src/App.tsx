import { useEffect, useMemo, useState } from 'react';
import { currentLogicalDate, safeBoundary, type DayBoundary } from '@habit/core/logical-date';
import { repo } from './repo-local.ts';
import type { HabitPatch, HabitRecord } from '@habit/core/repo';
import { AccountBar } from './components/AccountBar.tsx';
import { SyncStatusBadge } from './components/SyncStatusBadge.tsx';
import { SyncConflictDialog } from './components/SyncConflictDialog.tsx';
import { PwaInstallButton } from './components/PwaInstallButton.tsx';
import { DataBackupScreen } from './components/DataBackupScreen.tsx';
import { SettingsScreen } from './components/SettingsScreen.tsx';
import { claimDevice, isGuest, pb, setGuest } from './cloud.ts';
import { persistent, storage } from './repo-local.ts';
import { AddHabit } from './screens/AddHabit.tsx';
import { EditHabit } from './screens/EditHabit.tsx';
import { Login } from './screens/Login.tsx';
import { Today } from './screens/Today.tsx';
import { startReminders } from './reminders.ts';
import {
  loadRemindersEnabled,
  loadRolloverMinutes,
  loadTimeZone,
  saveRemindersEnabled,
  saveRolloverMinutes,
  saveTimeZone,
  loadLanguage,
  saveLanguage,
  type AppLanguage,
} from './settings.ts';
import { startSync, type SyncConflict, type SyncStatus } from './sync-runner.ts';

function greeting(hour: number): { text: string; icon: string } {
  if (hour < 12) return { text: 'อรุณสวัสดิ์! ก้าวเล็กๆ ที่สม่ำเสมอสร้างผลลัพธ์ที่ยิ่งใหญ่', icon: '🌅' };
  if (hour < 18) return { text: 'สวัสดีตอนบ่าย! วันนี้เป็นอย่างไรบ้าง ลุยต่ออีกนิดนะ', icon: '☀️' };
  return { text: 'สวัสดีตอนค่ำ! ยังมีเวลาทบทวนและสะสางนิสัยของวันนี้', icon: '🌙' };
}

export function App() {
  const [screen, setScreen] = useState<'today' | 'add' | 'edit' | 'settings'>('today');
  const [editingHabit, setEditingHabit] = useState<HabitRecord | null>(null);
  const [rolloverMinutes, setRolloverMinutes] = useState(() => loadRolloverMinutes(storage));
  const [timezone, setTimezone] = useState(() => loadTimeZone(storage));
  const [language, setLanguage] = useState<AppLanguage>(() => loadLanguage(storage));
  const [user, setUser] = useState(() => (pb?.authStore.isValid ? pb.authStore.record : null));
  const [guest, setGuestState] = useState(isGuest);
  const [status, setStatus] = useState<SyncStatus>({ state: 'syncing' });
  const [syncConflicts, setSyncConflicts] = useState<SyncConflict[]>([]);
  const [notificationPermission, setNotificationPermission] = useState(() => 'Notification' in window ? Notification.permission : 'unsupported');
  const [remindersEnabled, setRemindersEnabled] = useState(() => loadRemindersEnabled(storage, 'Notification' in window && Notification.permission === 'granted'));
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
    return startSync(pb, userId, setStatus, (conflicts) => setSyncConflicts((current) => {
      const incoming = new Map(conflicts.map((conflict) => [conflict.habitId, conflict]));
      return [...current.filter((conflict) => !incoming.has(conflict.habitId)), ...conflicts];
    }));
  }, [userId]);

  const { boundary, warning } = useMemo(() => safeBoundary(timezone, rolloverMinutes), [timezone, rolloverMinutes]);
  const today = currentLogicalDate(boundary);
  const needsLogin = !user && !guest;

  useEffect(() => {
    if ((pb && needsLogin) || notificationPermission !== 'granted' || !remindersEnabled) return;
    return startReminders(boundary);
  }, [boundary, needsLogin, notificationPermission, remindersEnabled]);

  const chooseGuest = (value: boolean) => {
    setGuest(value);
    setGuestState(value);
  };

  const resolveConflict = async (conflict: SyncConflict, version: 'local' | 'remote') => {
    const chosen = version === 'local' ? conflict.local : conflict.remote;
    const patch: HabitPatch = {
      name: chosen.name,
      kind: chosen.kind,
      quit: chosen.quit,
      target: chosen.target,
      unit: chosen.unit,
      schedule: chosen.schedule,
      startDate: chosen.startDate,
      reminderTime: chosen.reminderTime,
      reminderTimes: chosen.reminderTimes,
      icon: chosen.icon,
      color: chosen.color,
      step: chosen.step,
      archivedAt: chosen.archivedAt,
      pinnedAt: chosen.pinnedAt,
      order: chosen.order,
      group: chosen.group,
    };
    try {
      await repo.updateHabit(conflict.habitId, patch);
      setSyncConflicts((current) => current.filter((item) => item.habitId !== conflict.habitId));
    } catch (cause) {
      setStatus((current) => ({ ...current, state: 'error', error: cause instanceof Error ? cause.message : String(cause) }));
    }
  };

  return (
    <main lang={language}>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.6rem' }}>✨</span>
          <h1 style={{ background: 'linear-gradient(135deg, var(--text) 0%, var(--muted) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Habits
          </h1>
        </div>
        <PwaInstallButton />
        <button type="button" className="data-backup-nav" onClick={() => setScreen('settings')}>{language === 'th' ? 'ตั้งค่าและสำรองข้อมูล' : 'Settings & backup'}</button>
      </div>
      {(() => {
        const hour = new Date().getHours();
        const greet = language === 'th' ? greeting(hour) : hour < 12
          ? { text: 'Good morning! Small, steady steps add up.', icon: '🌅' }
          : hour < 18 ? { text: 'Good afternoon! Keep your momentum going.', icon: '☀️' }
            : { text: 'Good evening! There is still time for one small step.', icon: '🌙' };
        return (
          <p className="greeting" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>{greet.icon}</span>
            <span>{greet.text}</span>
          </p>
        );
      })()}
      <SyncStatusBadge status={status} syncEnabled={Boolean(pb && user)} />
      {(!pb || !needsLogin) && (
        <p className="banner">
          {language === 'th' ? 'การเตือนทำงานขณะที่เปิดแอป ตั้งเวลาเตือนได้เมื่อแก้ไขนิสัย ' : 'Reminders work while this app is open. Set a reminder time when editing a habit. '}
          {notificationPermission === 'default' && <button onClick={() => void Notification.requestPermission().then((permission) => {
            setNotificationPermission(permission);
            if (permission === 'granted') {
              setRemindersEnabled(true);
              saveRemindersEnabled(storage, true);
            }
          })}>{language === 'th' ? 'เปิดการแจ้งเตือน' : 'Enable reminders'}</button>}
          {notificationPermission === 'denied' && (language === 'th' ? 'เบราว์เซอร์ปิดกั้นการแจ้งเตือนไว้' : 'Notifications are blocked in browser settings.')}
          {notificationPermission === 'unsupported' && (language === 'th' ? 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน' : 'Notifications are unavailable in this browser.')}
          {notificationPermission === 'granted' && (remindersEnabled ? (language === 'th' ? 'เปิดการแจ้งเตือนแล้ว' : 'Notifications are enabled.') : (language === 'th' ? 'หยุดการเตือนไว้ในการตั้งค่า' : 'Reminders are paused in settings.'))}
        </p>
      )}
      {!persistent && <p className="banner">Storage is unavailable. Your data will not persist after you close this tab.</p>}
      {warning && <p className="banner">{warning}</p>}
      {pb && user && <AccountBar pb={pb} userId={user.id} email={String(user.email ?? '')} status={status} />}
      {syncConflicts[0] && <SyncConflictDialog conflict={syncConflicts[0]} onChoose={(version) => void resolveConflict(syncConflicts[0], version)} onDismiss={() => setSyncConflicts((current) => current.slice(1))} />}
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
          language={language}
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
      ) : screen === 'settings' ? (
        <SettingsScreen language={language} timezone={timezone} onTimezoneChange={(nextTimezone) => {
          setTimezone(nextTimezone);
          saveTimeZone(storage, nextTimezone);
        }} rolloverMinutes={rolloverMinutes} onRolloverChange={(minutes) => {
          setRolloverMinutes(minutes);
          saveRolloverMinutes(storage, minutes);
        }} onLanguageChange={(nextLanguage) => {
          setLanguage(nextLanguage);
          saveLanguage(storage, nextLanguage);
        }} onBack={() => setScreen('today')}>
        <DataBackupScreen
          userId={userId}
          language={language}
          showBackButton={false}
          settings={{
            timezone,
            rollover_minutes: rolloverMinutes,
            reminders_enabled: remindersEnabled ? 1 : 0,
            language,
          }}
          lastSyncedAt={status.lastSyncedAt}
          onBack={() => setScreen('today')}
          onSettingsImported={(settings) => {
            setTimezone(settings.timezone);
            setRolloverMinutes(settings.rollover_minutes);
            setRemindersEnabled(settings.reminders_enabled === 1);
            if (settings.language) {
              setLanguage(settings.language);
              saveLanguage(storage, settings.language);
            }
            saveTimeZone(storage, settings.timezone);
            saveRolloverMinutes(storage, settings.rollover_minutes);
            saveRemindersEnabled(storage, settings.reminders_enabled === 1);
          }}
          onRemindersEnabledChange={(enabled) => {
            setRemindersEnabled(enabled);
            saveRemindersEnabled(storage, enabled);
          }}
        />
        </SettingsScreen>
      ) : (
        <AddHabit today={today} language={language} onDone={() => setScreen('today')} onCancel={() => setScreen('today')} />
      )}
    </main>
  );
}
