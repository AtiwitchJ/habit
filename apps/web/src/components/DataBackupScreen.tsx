import { useEffect, useRef, useState } from 'react';
import {
  habitsToCsv,
  logsToCsv,
  mergeImportedBundle,
  parseBundle,
  serializeBundle,
  type ExportBundle,
  type ExportUserSettings,
  type MergeBundleResult,
} from '@habit/core/exportImport';
import type { HabitRecord, LogRecord, SyncItem } from '@habit/core/repo';
import { repo, storage } from '../repo-local.ts';
import type { AppLanguage } from '../settings.ts';

interface DataBackupScreenProps {
  userId?: string;
  settings: ExportUserSettings;
  lastSyncedAt?: Date;
  onBack: () => void;
  onSettingsImported: (settings: ExportUserSettings) => void;
  onRemindersEnabledChange: (enabled: boolean) => void;
  language?: AppLanguage;
  showBackButton?: boolean;
}

interface PendingImport {
  fileName: string;
  merged: MergeBundleResult;
}

function fileDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function downloadFile(name: string, content: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function currentBundleState(settings: ExportUserSettings) {
  const snapshot = repo.snapshot();
  const habits = snapshot
    .filter((item): item is SyncItem & { entity: 'habits' } => item.entity === 'habits')
    .map((item) => item.record as HabitRecord);
  const logs = snapshot
    .filter((item): item is SyncItem & { entity: 'habit_logs' } => item.entity === 'habit_logs')
    .map((item) => item.record as LogRecord);
  return { habits, logs, settings };
}

function formatDate(value: Date | undefined, language: AppLanguage): string {
  if (!value || Number.isNaN(value.getTime())) return language === 'th' ? 'ยังไม่มีการซิงก์' : 'Not synced yet';
  return new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(value);
}

export function DataBackupScreen({ userId, settings, lastSyncedAt, onBack, onSettingsImported, onRemindersEnabledChange, language = 'th', showBackButton = true }: DataBackupScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [error, setError] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [storedSyncedAt] = useState(() => {
    try {
      const raw = storage?.getItem(`habit:last-synced:${userId ?? 'local'}`);
      if (!raw) return undefined;
      const parsed = new Date(raw);
      return Number.isNaN(parsed.getTime()) ? undefined : parsed;
    } catch {
      return undefined;
    }
  });

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5_000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const exportJson = () => {
    try {
      const current = currentBundleState(settings);
      const bundle = serializeBundle({ ...current, exportedAt: new Date().toISOString() });
      downloadFile(`habit-backup-${fileDate()}.json`, JSON.stringify(bundle, null, 2), 'application/json;charset=utf-8');
      setToast({ kind: 'success', message: language === 'th' ? 'สร้างไฟล์สำรอง JSON แล้ว' : 'JSON backup downloaded.' });
    } catch (cause) {
      setToast({ kind: 'error', message: `${language === 'th' ? 'ส่งออก JSON ไม่สำเร็จ' : 'JSON export failed'}: ${cause instanceof Error ? cause.message : String(cause)}` });
    }
  };

  const exportCsv = () => {
    try {
      const { habits, logs } = currentBundleState(settings);
      downloadFile(`habit-habits-${fileDate()}.csv`, `\uFEFF${habitsToCsv(habits)}`, 'text/csv;charset=utf-8');
      downloadFile(`habit-checkins-${fileDate()}.csv`, `\uFEFF${logsToCsv(logs)}`, 'text/csv;charset=utf-8');
      setToast({ kind: 'success', message: language === 'th' ? 'ดาวน์โหลดไฟล์ CSV ของนิสัยและเช็คอินแล้ว' : 'Habit and check-in CSV files downloaded.' });
    } catch (cause) {
      setToast({ kind: 'error', message: `${language === 'th' ? 'ส่งออก CSV ไม่สำเร็จ' : 'CSV export failed'}: ${cause instanceof Error ? cause.message : String(cause)}` });
    }
  };

  const readImportFile = async (file?: File) => {
    setPending(null);
    setError([]);
    setToast(null);
    if (!file) return;
    try {
      const parsed = parseBundle(await file.text());
      if (!parsed.ok || !parsed.data) {
        setError(parsed.errors.length ? parsed.errors : [language === 'th' ? 'ไฟล์สำรองไม่ถูกต้อง' : 'Invalid backup file']);
        return;
      }
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: parsed.data.userSettings.timezone });
      } catch {
        setError([`${language === 'th' ? 'เขตเวลาในไฟล์ไม่รองรับ' : 'Unsupported time zone in file'}: ${parsed.data.userSettings.timezone}`]);
        return;
      }
      const merged = mergeImportedBundle(currentBundleState(settings), parsed.data, { preferImportedSettings: true });
      setPending({ fileName: file.name, merged });
    } catch (cause) {
      setError([`${language === 'th' ? 'อ่านไฟล์ไม่สำเร็จ' : 'Could not read file'}: ${cause instanceof Error ? cause.message : String(cause)}`]);
    }
  };

  const confirmImport = () => {
    if (!pending || busy) return;
    setBusy(true);
    setError([]);
    try {
      const items: SyncItem[] = [
        ...pending.merged.habits.map((record) => ({ entity: 'habits' as const, record })),
        ...pending.merged.logs.map((record) => ({ entity: 'habit_logs' as const, record })),
      ];
      repo.merge(items);
      onSettingsImported(pending.merged.settings);
      const summary = pending.merged.summary;
      setPending(null);
      setToast({
        kind: 'success',
        message: language === 'th' ? `นำเข้าข้อมูลแล้ว: เพิ่มนิสัย ${summary.habitsAdded} รายการ, เช็คอิน ${summary.logsAdded} รายการ, จัดการข้อมูลซ้ำ ${summary.conflictsResolved} รายการ` : `Import complete: ${summary.habitsAdded} habits, ${summary.logsAdded} check-ins, ${summary.conflictsResolved} conflicts resolved.`,
      });
    } catch (cause) {
      setToast({ kind: 'error', message: `${language === 'th' ? 'นำเข้าไม่สำเร็จ' : 'Import failed'}: ${cause instanceof Error ? cause.message : String(cause)}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="data-backup-screen" aria-labelledby="data-backup-title">
      <div className="data-backup-heading">
        {showBackButton && <button type="button" className="data-back-button" onClick={onBack} aria-label={language === 'th' ? 'กลับหน้าหลัก' : 'Back to Today'}>{language === 'th' ? '← กลับ' : '← Back'}</button>}
        <div>
          <h2 id="data-backup-title">{language === 'th' ? 'สำรองและจัดการข้อมูล' : 'Data & backup'}</h2>
          <p>{language === 'th' ? 'เก็บสำเนานิสัยและประวัติเช็คอินไว้กับคุณ' : 'Keep a copy of your habits and check-in history.'}</p>
        </div>
      </div>

      <div className="data-backup-sync" aria-live="polite">
        <span className="data-backup-sync-icon" aria-hidden="true">↻</span>
        <span><strong>{language === 'th' ? 'ซิงก์ล่าสุด' : 'Last synced'}</strong><br />{formatDate(lastSyncedAt ?? storedSyncedAt, language)}</span>
        <span className="data-backup-local-note">{language === 'th' ? 'ข้อมูลสำรองจะบันทึกลงอุปกรณ์นี้' : 'Backups are stored on this device.'}</span>
      </div>

      <label className="data-backup-reminders">
        <input
          type="checkbox"
          checked={settings.reminders_enabled === 1}
          onChange={(event) => onRemindersEnabledChange(event.currentTarget.checked)}
        />
        <span><strong>{language === 'th' ? 'เปิดการเตือนนิสัย' : 'Habit reminders'}</strong><small>{language === 'th' ? 'การแจ้งเตือนยังต้องได้รับอนุญาตจากเบราว์เซอร์' : 'Browser permission is still required for notifications.'}</small></span>
      </label>

      <div className="data-backup-grid">
        <article className="data-backup-panel">
          <div className="data-backup-panel-icon" aria-hidden="true">📦</div>
          <h3>{language === 'th' ? 'ส่งออกข้อมูล' : 'Export data'}</h3>
          <p>{language === 'th' ? 'ไฟล์ JSON เก็บนิสัย เช็คอิน และการตั้งค่าที่จำเป็น ใช้ย้ายหรือกู้คืนข้อมูลภายหลังได้' : 'JSON includes habits, check-ins, and essential settings for moving or restoring your data.'}</p>
          <button type="button" className="primary" onClick={exportJson}>{language === 'th' ? 'ดาวน์โหลดไฟล์ JSON' : 'Download JSON backup'}</button>
          <div className="data-backup-divider"><span>{language === 'th' ? 'หรือส่งออกเป็นตาราง' : 'Or export spreadsheets'}</span></div>
          <button type="button" onClick={exportCsv}>{language === 'th' ? 'ดาวน์โหลด CSV 2 ไฟล์' : 'Download 2 CSV files'}</button>
          <small>{language === 'th' ? 'CSV แยกข้อมูลนิสัยและเช็คอิน เปิดใน Excel หรือ Google Sheets ได้' : 'Separate habit and check-in files; compatible with Excel and Google Sheets.'}</small>
        </article>

        <article className="data-backup-panel data-backup-import-panel">
          <div className="data-backup-panel-icon data-backup-import-icon" aria-hidden="true">🌱</div>
          <h3>{language === 'th' ? 'นำเข้าจากไฟล์ JSON' : 'Import from JSON'}</h3>
          <p>{language === 'th' ? 'เลือกไฟล์สำรองเพื่อตรวจสอบรายการก่อนนำเข้า ข้อมูลเดิมที่ไม่ได้อยู่ในไฟล์จะยังคงอยู่' : 'Preview a backup before importing. Existing data absent from the file is kept.'}</p>
          <input
            ref={inputRef}
            className="data-backup-file-input"
            type="file"
            accept=".json,application/json"
            aria-label={language === 'th' ? 'เลือกไฟล์สำรอง JSON' : 'Choose JSON backup file'}
            onChange={(event) => void readImportFile(event.currentTarget.files?.[0])}
          />
          <button type="button" onClick={() => inputRef.current?.click()}>{language === 'th' ? 'เลือกไฟล์สำรอง' : 'Choose backup file'}</button>
          <small>{language === 'th' ? 'รองรับไฟล์สำรอง Habit Tracker เวอร์ชัน 1' : 'Supports Habit Tracker backup version 1.'}</small>
          {error.length > 0 && (
            <div className="data-backup-errors" role="alert">
              <strong>{language === 'th' ? 'อ่านไฟล์นี้ไม่ได้' : 'This file could not be read'}</strong>
              <ul>{error.slice(0, 5).map((message) => <li key={message}>{message}</li>)}</ul>
            </div>
          )}
          {pending && (
            <div className="data-backup-preview" aria-live="polite">
              <div className="data-backup-preview-title"><strong>{language === 'th' ? 'ตรวจสอบก่อนนำเข้า' : 'Review before importing'}</strong><span>{pending.fileName}</span></div>
              <dl>
                <div><dt>{language === 'th' ? 'นิสัยใหม่' : 'New habits'}</dt><dd>{pending.merged.summary.habitsAdded}</dd></div>
                <div><dt>{language === 'th' ? 'เช็คอินใหม่' : 'New check-ins'}</dt><dd>{pending.merged.summary.logsAdded}</dd></div>
                <div><dt>{language === 'th' ? 'รายการที่ชนกันและจัดการแล้ว' : 'Conflicts resolved'}</dt><dd>{pending.merged.summary.conflictsResolved}</dd></div>
              </dl>
              <p>{language === 'th' ? 'ข้อมูลจะรวมกับข้อมูลในเครื่อง โดยให้เวอร์ชันล่าสุดเป็นหลักและเคารพรายการที่ลบไว้' : 'Data is merged with local records using the latest version and preserving deletions.'}</p>
              <button type="button" className="primary" onClick={confirmImport} disabled={busy}>
                {busy ? (language === 'th' ? 'กำลังนำเข้า…' : 'Importing…') : (language === 'th' ? 'ยืนยันนำเข้าข้อมูล' : 'Confirm import')}
              </button>
            </div>
          )}
        </article>
      </div>

      <p className="data-backup-permission-note">{language === 'th' ? 'ไฟล์สำรองคืนค่าสวิตช์เตือนให้ได้ แต่การอนุญาตส่งการแจ้งเตือนยังจัดการโดยเบราว์เซอร์' : 'Backups restore the reminder setting; notification permission remains controlled by your browser.'}</p>
      {toast && <div className={`data-backup-toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>{toast.message}</div>}
    </section>
  );
}
