import type { AppLanguage } from '../settings.ts';
import { t, type LangDict } from '@habit/core/localization';
import { presetsForPack, STARTER_PACKS, type StarterPack } from '../starter-packs.ts';

const copy: LangDict = {
  title: { th: 'เริ่มจากชุดนิสัย', en: 'Start with a habit pack' },
  description: { th: 'เลือกเป้าหมาย แล้วเพิ่มนิสัยที่คัดไว้ให้พร้อมเวลาเตือน', en: 'Choose a goal to add selected habits with suggested reminders.' },
  add: { th: 'เพิ่ม', en: 'Add' },
};

export function StarterPackPicker({ language, onImport }: { language: AppLanguage; onImport(pack: StarterPack): void }) {
  return <section className="starter-pack-picker" aria-labelledby="starter-pack-title">
    <div className="starter-pack-heading">
      <div><h3 id="starter-pack-title">{t(copy, 'title', language)}</h3><p>{t(copy, 'description', language)}</p></div>
    </div>
    <div className="starter-pack-grid">
      {STARTER_PACKS.map((pack) => {
        const presets = presetsForPack(pack);
        return <article key={pack.id} className="starter-pack-card">
          <span aria-hidden="true" className="starter-pack-icon">{pack.icon}</span>
          <h4>{pack.title[language]}</h4><p>{pack.description[language]}</p>
          <ul>{presets.map((preset) => <li key={preset.id}>{preset.icon} {language === 'en' ? preset.nameEn ?? preset.name : preset.name}</li>)}</ul>
          <button type="button" className="primary" onClick={() => onImport(pack)}>{t(copy, 'add', language)} {presets.length} {language === 'th' ? 'นิสัย' : 'habits'}</button>
        </article>;
      })}
    </div>
  </section>;
}
