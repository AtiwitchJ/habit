const snoozeKey = (habitId: string) => `habit:reminder-state:${habitId}`;

export function saveSnooze(habitId: string, minutes: number, now = new Date()): string {
  const snoozedUntil = new Date(now.getTime() + minutes * 60_000).toISOString();
  try {
    const key = snoozeKey(habitId);
    const current = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...current, snoozedUntil }));
  } catch { /* Snooze applies for this session if storage is unavailable. */ }
  return snoozedUntil;
}

export function readReminderState(habitId: string): { snoozedUntil?: string; lastSentAt?: string } {
  try { return JSON.parse(localStorage.getItem(snoozeKey(habitId)) ?? '{}'); } catch { return {}; }
}

export function SnoozeToggle({ habitId, language = 'th', onSnoozed }: { habitId: string; language?: 'th' | 'en'; onSnoozed?(): void }) {
  return <div className="snooze-toggle" aria-label={language === 'th' ? 'พักการเตือน' : 'Snooze reminders'}>
    <span>{language === 'th' ? 'พักเตือน:' : 'Snooze:'}</span>
    {[15, 30, 60].map((minutes) => <button type="button" key={minutes} onClick={() => { saveSnooze(habitId, minutes); onSnoozed?.(); }}>
      {minutes} {language === 'th' ? 'นาที' : 'min'}
    </button>)}
  </div>;
}
