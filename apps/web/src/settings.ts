import type { StorageLike } from '@habit/core/repo';
import { DEFAULT_LANGUAGE, normalizeLanguage, type AppLanguage } from '@habit/core/localization';

const KEY = 'habit:rollover-minutes';
const TIMEZONE_KEY = 'habit:timezone';
const REMINDERS_ENABLED_KEY = 'habit:reminders-enabled';
export const LANGUAGE_KEY = 'habit:language';
export type { AppLanguage };
export { DEFAULT_LANGUAGE };
export const DEFAULT_ROLLOVER_MINUTES = 240; // 04:00

export function loadLanguage(storage: StorageLike | null): AppLanguage {
  try {
    return normalizeLanguage(storage?.getItem(LANGUAGE_KEY));
  } catch {
    // Use the default language when storage is unavailable.
  }
  return DEFAULT_LANGUAGE;
}

export function saveLanguage(storage: StorageLike | null, language: AppLanguage): void {
  try {
    storage?.setItem(LANGUAGE_KEY, language);
  } catch {
    // Keep the selected language for this session when storage is unavailable.
  }
}

export function loadRolloverMinutes(storage: StorageLike | null): number {
  try {
    const raw = storage?.getItem(KEY);
    if (raw != null && Number.isInteger(Number(raw))) return Number(raw);
  } catch {
    // fall through to default
  }
  return DEFAULT_ROLLOVER_MINUTES;
}

export function saveRolloverMinutes(storage: StorageLike | null, minutes: number): void {
  try {
    storage?.setItem(KEY, String(minutes));
  } catch {
    // setting lasts for this session only
  }
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function loadTimeZone(storage: StorageLike | null): string {
  try {
    const raw = storage?.getItem(TIMEZONE_KEY);
    if (raw) {
      // Validate before passing stored or imported values to Intl.
      new Intl.DateTimeFormat('en-US', { timeZone: raw });
      return raw;
    }
  } catch {
    // Invalid or unavailable stored timezone; follow the device.
  }
  return browserTimeZone();
}

export function saveTimeZone(storage: StorageLike | null, timezone: string): void {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    storage?.setItem(TIMEZONE_KEY, timezone);
  } catch {
    // Keep the active timezone for this session when storage is unavailable.
  }
}

export function loadRemindersEnabled(storage: StorageLike | null, fallback: boolean): boolean {
  try {
    const raw = storage?.getItem(REMINDERS_ENABLED_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // Use the browser permission as the default when storage is unavailable.
  }
  return fallback;
}

export function saveRemindersEnabled(storage: StorageLike | null, enabled: boolean): void {
  try {
    storage?.setItem(REMINDERS_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Keep the setting for this session when storage is unavailable.
  }
}
