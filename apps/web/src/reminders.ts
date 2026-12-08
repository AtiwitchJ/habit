import { toLogicalDate, type DayBoundary } from '@habit/core/logical-date';
import { shouldRemind } from '@habit/core/reminder';
import { repo, storage } from './repo-local.ts';
import { readReminderState } from './components/SnoozeToggle.tsx';

const MAX_REMINDERS_PER_DAY = 3;

export function startReminders(boundary: DayBoundary): () => void {
  let stopped = false;
  let checking = false;
  const sent = new Set<string>();
  const check = async () => {
    if (checking || stopped || !('Notification' in window) || Notification.permission !== 'granted') return;
    checking = true;
    try {
      const now = new Date();
      const date = toLogicalDate(now, boundary);
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dailyKey = `habit:reminder-count:${date}`;
      let dailyCount = Number(storage?.getItem(dailyKey) ?? 0);
      if (!Number.isFinite(dailyCount) || dailyCount < 0) dailyCount = 0;
      if (dailyCount >= MAX_REMINDERS_PER_DAY) return;
      for (const habit of await repo.listHabits()) {
        if (stopped) break;
        if (dailyCount >= MAX_REMINDERS_PER_DAY) break;
        const reminderState = readReminderState(habit.id);
        if (reminderState.snoozedUntil && Date.parse(reminderState.snoozedUntil) > now.getTime()) continue;
        if (!(habit.reminderTimes ?? [habit.reminderTime]).includes(time)) continue;
        const key = `habit:reminder:${habit.id}`;
        const occurrence = `${date}:${time}`;
        if (sent.has(`${key}:${occurrence}`) || storage?.getItem(key) === occurrence) continue;
        const logs = await repo.listLogs(habit.id);
        if (stopped || !shouldRemind(habit, logs, date, time)) continue;
        try {
          new Notification('Habit reminder', { body: `${habit.icon ?? '🌱'} ${habit.name}`, tag: `${key}:${occurrence}` });
          sent.add(`${key}:${occurrence}`);
          dailyCount += 1;
          try { storage?.setItem(dailyKey, String(dailyCount)); } catch { /* session set still caps delivery until reload */ }
          try { storage?.setItem(key, occurrence); } catch { /* session deduplication still applies */ }
          try {
            const stateKey = `habit:reminder-state:${habit.id}`;
            const state = JSON.parse(storage?.getItem(stateKey) ?? '{}');
            storage?.setItem(stateKey, JSON.stringify({ ...state, lastSentAt: now.toISOString() }));
          } catch { /* delivery still succeeds if state storage is unavailable */ }
        } catch { /* notifications are unsupported on some mobile browsers */ }
      }
    } catch (error) {
      console.error('Unable to check reminders', error);
    } finally {
      checking = false;
    }
  };
  void check();
  // shortcut: timers may be throttled or stopped when the app is closed; use push for background delivery.
  const timer = window.setInterval(() => void check(), 20_000);
  return () => { stopped = true; window.clearInterval(timer); };
}
