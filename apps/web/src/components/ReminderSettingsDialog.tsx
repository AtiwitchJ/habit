import { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import { SnoozeToggle } from './SnoozeToggle.tsx';

const TIMES = ['06:00', '07:00', '08:00', '09:00', '10:00', '12:00', '15:00', '18:00', '20:00', '21:00'];

export function ReminderSettingsDialog({ habit, suggestedTime, language = 'th', onSave, onClose }: {
  habit: HabitRecord;
  suggestedTime: string;
  language?: 'th' | 'en';
  onSave(times: string[]): void;
  onClose(): void;
}) {
  const existing = habit.reminderTimes ?? (habit.reminderTime ? [habit.reminderTime] : []);
  const [enabled, setEnabled] = useState(existing.length > 0);
  const [times, setTimes] = useState<string[]>(existing.length ? existing : [suggestedTime]);
  const [snoozed, setSnoozed] = useState(false);
  const title = language === 'th' ? 'ตั้งเวลาเตือน' : 'Reminder settings';
  const toggleTime = (time: string) => setTimes((current) => current.includes(time) ? current.filter((item) => item !== time) : [...current, time].sort());
  return <div className="modal-backdrop" role="presentation" onClick={onClose}>
    <section className="modal-content reminder-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="reminder-settings-title" onClick={(event) => event.stopPropagation()}>
      <header className="modal-header"><div><h2 id="reminder-settings-title">{title}</h2><p>{habit.icon} {habit.name}</p></div><button type="button" className="close-btn" aria-label="Close" onClick={onClose}>×</button></header>
      <label className="reminder-enabled"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.currentTarget.checked)} /> {language === 'th' ? 'เปิดการเตือน' : 'Enable reminders'}</label>
      {enabled && <>
        <p>{language === 'th' ? `เวลาแนะนำจากประวัติเช็คอิน: ${suggestedTime}` : `Suggested from check-in history: ${suggestedTime}`}</p>
        <div className="reminder-times-grid">{TIMES.map((time) => <label key={time}><input type="checkbox" checked={times.includes(time)} disabled={!times.includes(time) && times.length >= 3} onChange={() => toggleTime(time)} />{time}{time === suggestedTime ? ' ✨' : ''}</label>)}</div>
        {!TIMES.includes(suggestedTime) && <label><input type="checkbox" checked={times.includes(suggestedTime)} disabled={!times.includes(suggestedTime) && times.length >= 3} onChange={() => toggleTime(suggestedTime)} />{suggestedTime} ✨</label>}
        <SnoozeToggle habitId={habit.id} language={language} onSnoozed={() => setSnoozed(true)} />
        {snoozed && <p role="status">{language === 'th' ? 'พักเตือน 15/30/60 นาทีแล้ว' : 'Reminder snoozed.'}</p>}
      </>}
      <footer className="modal-actions"><button type="button" className="secondary" onClick={onClose}>{language === 'th' ? 'ยกเลิก' : 'Cancel'}</button><button type="button" className="primary" onClick={() => onSave(enabled ? times : [])}>{language === 'th' ? 'บันทึก' : 'Save'}</button></footer>
    </section>
  </div>;
}
