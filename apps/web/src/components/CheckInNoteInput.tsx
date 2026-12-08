import { useState } from 'react';

interface Props {
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  language?: 'th' | 'en';
}

/** Optional context attached to the next check-in. */
export function CheckInNoteInput({ value, onChange, disabled, language = 'th' }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="checkin-note-input">
      <button type="button" className="checkin-note-toggle" disabled={disabled} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
        📝 {expanded ? (language === 'th' ? 'ซ่อนช่องโน้ต' : 'Hide note') : (language === 'th' ? 'เพิ่มโน้ต' : 'Add note')}
      </button>
      {expanded && (
        <label className="checkin-note-field">
          <span>{language === 'th' ? 'บันทึกประกอบการเช็คอิน (ไม่บังคับ)' : 'Check-in note (optional)'}</span>
          <textarea
            value={value}
            maxLength={1000}
            rows={2}
            disabled={disabled}
            placeholder={language === 'th' ? 'เช่น วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง' : 'e.g. Ran 30 minutes · felt stronger'}
            onChange={(event) => onChange(event.target.value)}
          />
          <span className="checkin-note-hint">{language === 'th' ? 'โน้ตจะถูกแนบเมื่อกดเช็คอิน' : 'Saved with your next check-in'}</span>
        </label>
      )}
    </div>
  );
}
