// Freeze / grace-period / skip-days engine. Pure: same inputs always give the same result.
// Reverse engineered from Streaks, Loop Habit Tracker, Way of Life, Stelo, Duolingo.
// A freeze absorbs a missed day so the streak keeps its number instead of resetting to zero.
// No UI, no I/O, no browser globals. Safe under `node --experimental-strip-types`.

import { addDays, type LogicalDate, type DayBoundary, wallClock } from './logical-date.ts';
import {
  type PlayerProfile,
  useStreakShield,
} from './gamification.ts';

export type FreezeMode = 'none' | 'freeze' | 'grace' | 'skip';

export interface FreezeConfig {
  // วันคูลดาวน์ระหว่างการใช้ฟรีซแต่ละครั้ง (Stelo: 28 วัน, ปกติ: 7 วัน)
  cooldownDays: number;
  // สูงสุดสะสมโล่กันสตรีคได้กี่อัน
  maxShields: number;
  // ช่วงผ่อนผันหลัง rollover เที่ยงคืนที่ยังเช็คอินทัน (นาที; Loop: ขยายวันหลังเที่ยงคืนได้)
  gracePeriodMinutes: number;
  // อนุญาตให้ข้ามวันโดยเจตนาโดยไม่ทำให้สตรีคขาด (Way of Life แยก skip / miss)
  skipDaysEnabled: boolean;
  // ได้โล่เพิ่มทุก ๆ กี่วันที่รักษาสตรีคต่อเนื่อง (init.Habits: โล่สะสมขณะสม่ำเสมอ)
  earnShieldEveryDays: number;
}

export const DEFAULT_FREEZE_CONFIG: FreezeConfig = {
  cooldownDays: 7,
  maxShields: 3,
  gracePeriodMinutes: 180, // 3 ชั่วโมงหลังเที่ยงคืน
  skipDaysEnabled: true,
  earnShieldEveryDays: 7,
};

export interface FreezeLedger {
  shields: number; // ยอดคงเหลือปัจจุบัน (อ่านจาก profile.streakShields)
  lastFreezeUsedAt: string | null; // เวลาที่ใช้ฟรีซครั้งล่าสุด (ISO-8601)
}

export function freezeLedgerOf(profile: PlayerProfile): FreezeLedger {
  return {
    shields: profile.streakShields,
    lastFreezeUsedAt: profile.lastFreezeUsedAt ?? null,
  };
}

export interface FreezeCheck {
  canFreeze: boolean;
  reason: string;
  cooldownUntil?: LogicalDate; // วันที่เร็วสุดที่ใช้ฟรีซครั้งถัดไป
  shields: number;
}

/** ตรวจว่าวันนี้ใช้ฟรีซกันสตรีคได้หรือไม่ (มีโล่ และพ้นคูลดาวน์แล้ว) */
export function canUseFreeze(
  ledger: FreezeLedger,
  config: FreezeConfig,
  today: LogicalDate,
): FreezeCheck {
  if (ledger.shields <= 0) {
    return { canFreeze: false, reason: 'ไม่มีโล่กันสตรีคเหลืออยู่', shields: ledger.shields };
  }
  if (ledger.lastFreezeUsedAt && config.cooldownDays > 0) {
    const last = new Date(ledger.lastFreezeUsedAt);
    if (!Number.isNaN(last.getTime())) {
      const lastDate = last.toISOString().slice(0, 10);
      const cooldownUntil = addDays(lastDate, config.cooldownDays);
      if (today < cooldownUntil) {
        return {
          canFreeze: false,
          reason: `ยังอยู่ในช่วงคูลดาวน์ ใช้ฟรีซครั้งถัดไปได้วันที่ ${cooldownUntil}`,
          cooldownUntil,
          shields: ledger.shields,
        };
      }
    }
  }
  return { canFreeze: true, reason: 'ใช้ฟรีซได้', shields: ledger.shields };
}

export interface FreezeResult {
  success: boolean;
  updatedProfile: PlayerProfile;
  shieldBefore: number;
  shieldAfter: number;
  cooldownUntil?: LogicalDate;
  reason: string;
}

/** ใช้ฟรีซ 1 อันสำหรับวันนี้: หักโล่ 1 อัน บันทึกเวลาที่ใช้ กำหนดคูลดาวน์ครั้งถัดไป */
export function useFreeze(
  profile: PlayerProfile,
  config: FreezeConfig,
  today: LogicalDate,
  now: Date = new Date(),
): FreezeResult {
  const shieldBefore = profile.streakShields;
  const check = canUseFreeze(freezeLedgerOf(profile), config, today);
  if (!check.canFreeze) {
    return {
      success: false,
      updatedProfile: profile,
      shieldBefore,
      shieldAfter: shieldBefore,
      reason: check.reason,
    };
  }
  const used = useStreakShield(profile);
  const updated: PlayerProfile = {
    ...used.updatedPlayer,
    lastFreezeUsedAt: now.toISOString(),
  };
  return {
    success: true,
    updatedProfile: updated,
    shieldBefore,
    shieldAfter: updated.streakShields,
    cooldownUntil: addDays(today, config.cooldownDays),
    reason: `ใช้ฟรีซครอบครองวันที่ ${today} สตรีคไม่ขาด`,
  };
}

/** เพิ่มโล่กันสตรีค (สะสมจากความสม่ำเสมอ) คั่งที่ maxShields */
export function awardFreeze(
  profile: PlayerProfile,
  count: number,
  config: FreezeConfig,
  now: Date = new Date(),
): PlayerProfile {
  const added = Math.max(0, Math.floor(count));
  if (added === 0) return profile;
  const shield = Math.min(config.maxShields, profile.streakShields + added);
  return { ...profile, streakShields: shield, updatedAt: now.toISOString() };
}

/** อยู่ในช่วงผ่อนผันหลังเที่ยงคืนหรือไม่ (เช็คอินยังนับเป็นวันก่อนหน้าได้) */
export function gracePeriodActive(
  boundary: DayBoundary,
  gracePeriodMinutes: number,
  now: Date,
): boolean {
  if (gracePeriodMinutes <= 0) return false;
  const { minutes } = wallClock(now, boundary.timeZone);
  return minutes >= boundary.rolloverMinutes && minutes < boundary.rolloverMinutes + gracePeriodMinutes;
}

export interface FreezeDecision {
  mode: FreezeMode; // สิ่งที่ควรทำกับวันนี้
  reason: string;
  shieldBefore: number;
  shieldAfter: number;
  cooldownUntil?: LogicalDate;
}

/** ตัดสินว่าควรช่วยเหลือวันนี้อย่างไรเมื่อวันนั้นกำลังจะขาด (ยังไม่สำเร็จและยังไม่ถูกข้าม) */
export function evaluateFreezeDay({
  profile,
  config,
  today,
  now,
  boundary,
  todayDone,
  todayExcused,
}: {
  profile: PlayerProfile;
  config: FreezeConfig;
  today: LogicalDate;
  now: Date;
  boundary: DayBoundary;
  todayDone: boolean;
  todayExcused: boolean;
}): FreezeDecision {
  const shieldBefore = profile.streakShields;
  let shieldAfter = shieldBefore;

  if (todayDone || todayExcused) {
    return {
      mode: 'none',
      reason: 'วันนี้สำเร็จหรือถูกข้ามไปแล้ว ไม่ต้องใช้ฟรีซ',
      shieldBefore,
      shieldAfter,
    };
  }

  if (config.gracePeriodMinutes > 0 && gracePeriodActive(boundary, config.gracePeriodMinutes, now)) {
    return {
      mode: 'grace',
      reason: 'ยังอยู่ในช่วงผ่อนผันหลังเที่ยงคืน เช็คอินได้ทันที ไม่ต้องใช้ฟรีซ',
      shieldBefore,
      shieldAfter,
    };
  }

  const check = canUseFreeze(freezeLedgerOf(profile), config, today);
  if (check.canFreeze) {
    shieldAfter = Math.max(0, shieldBefore - 1);
    return {
      mode: 'freeze',
      reason: `ใช้ฟรีซครอบครองวันที่ ${today} สตรีคไม่ขาด (เหลือโล่ ${shieldAfter})`,
      shieldBefore,
      shieldAfter,
      cooldownUntil: addDays(today, config.cooldownDays),
    };
  }

  if (config.skipDaysEnabled) {
    return {
      mode: 'skip',
      reason: 'ข้ามวันโดยเจตนา ไม่ทำให้สตรีคขาด (ไม่ใช้โล่)',
      shieldBefore,
      shieldAfter,
    };
  }

  return {
    mode: 'none',
    reason: 'ไม่มีฟรีซเหลือและไม่อยู่ในช่วงผ่อนผัน วันนี้จะถูกนับเป็นพลาด สตรีคจะขาด',
    shieldBefore,
    shieldAfter,
  };
}
