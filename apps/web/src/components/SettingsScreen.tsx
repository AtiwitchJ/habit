import { useEffect, useState, type ReactNode } from 'react';
import { LanguageToggle } from './LanguageToggle.tsx';
import type { AppLanguage } from '../settings.ts';

function clockTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function SettingsScreen({ language, onLanguageChange, timezone, onTimezoneChange, rolloverMinutes, onRolloverChange, onBack, children }: { language: AppLanguage; onLanguageChange(language: AppLanguage): void; timezone: string; onTimezoneChange(timezone: string): void; rolloverMinutes: number; onRolloverChange(minutes: number): void; onBack(): void; children: ReactNode }) {
  const [timezoneDraft, setTimezoneDraft] = useState(timezone);
  const [timezoneError, setTimezoneError] = useState('');
  useEffect(() => setTimezoneDraft(timezone), [timezone]);
  return <section className="settings-screen" aria-labelledby="settings-title">
    <header className="settings-screen-header">
      <button type="button" className="data-back-button" onClick={onBack}>{language === 'th' ? '← กลับหน้าหลัก' : '← Back to Today'}</button>
      <div><h2 id="settings-title">{language === 'th' ? 'ตั้งค่า' : 'Settings'}</h2><p>{language === 'th' ? 'ปรับภาษาและจัดการข้อมูลของคุณ' : 'Choose your language and manage your data.'}</p></div>
    </header>
    <section className="settings-language-panel" aria-labelledby="language-setting-title">
      <div><h3 id="language-setting-title">{language === 'th' ? 'ภาษาที่แสดง' : 'Display language'}</h3><p>{language === 'th' ? 'เปลี่ยนภาษาได้ทันที และจดจำไว้ในอุปกรณ์นี้' : 'Changes apply immediately and are saved on this device.'}</p></div>
      <LanguageToggle language={language} onChange={onLanguageChange} />
    </section>
    <section className="settings-language-panel settings-preferences-panel" aria-label={language === 'th' ? 'การตั้งค่าวันและเวลา' : 'Date and time settings'}>
      <label className="settings-preference-field"><strong>{language === 'th' ? 'เขตเวลา' : 'Time zone'}</strong><small>{language === 'th' ? 'ใช้เขตเวลานี้คำนวณวันที่ของนิสัย' : 'Used to calculate your habit day.'}</small>
        <input value={timezoneDraft} onChange={(event) => { setTimezoneDraft(event.currentTarget.value); setTimezoneError(''); }} onBlur={() => {
          try {
            const value = timezoneDraft.trim();
            new Intl.DateTimeFormat('en-US', { timeZone: value });
            onTimezoneChange(value);
            setTimezoneError('');
          } catch {
            setTimezoneError(language === 'th' ? 'ระบุเขตเวลา IANA เช่น Asia/Bangkok' : 'Enter a valid IANA time zone, such as Europe/London.');
            setTimezoneDraft(timezone);
          }
        }} aria-invalid={Boolean(timezoneError)} />
        {timezoneError && <span role="alert" className="settings-field-error">{timezoneError}</span>}
      </label>
      <label className="settings-preference-field"><strong>{language === 'th' ? 'เริ่มวันใหม่' : 'New day starts'}</strong><small>{language === 'th' ? 'กำหนดเวลา rollover ของวันนิสัย' : 'Choose when your habit day rolls over.'}</small>
        <select value={rolloverMinutes} onChange={(event) => onRolloverChange(Number(event.currentTarget.value))}>
          {Array.from({ length: 24 }, (_, hour) => hour * 60).map((minutes) => <option key={minutes} value={minutes}>{clockTime(minutes)}</option>)}
        </select>
      </label>
    </section>
    {children}
  </section>;
}
