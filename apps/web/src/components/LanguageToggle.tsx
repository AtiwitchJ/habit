import type { AppLanguage } from '../settings.ts';

export function LanguageToggle({ language, onChange }: { language: AppLanguage; onChange(language: AppLanguage): void }) {
  return <div className="language-toggle" role="group" aria-label="Language / ภาษา">
    <button type="button" aria-pressed={language === 'th'} onClick={() => onChange('th')}>ไทย</button>
    <button type="button" aria-pressed={language === 'en'} onClick={() => onChange('en')}>English</button>
  </div>;
}
