import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, type LogicalDate, type DayBoundary } from '../src/logical-date.ts';
import {
  DEFAULT_FREEZE_CONFIG,
  canUseFreeze,
  useFreeze,
  awardFreeze,
  gracePeriodActive,
  evaluateFreezeDay,
  type PlayerProfile,
} from '../src/freeze.ts';
import { createDefaultPlayerProfile } from '../src/gamification.ts';

const boundary: DayBoundary = { timeZone: 'Asia/Bangkok', rolloverMinutes: 240 }; // rollover 04:00
const today: LogicalDate = '2026-12-01';

// Bangkok 2026-12-01 05:00 (อยู่ในช่วงผ่อนผัน 04:00-07:00)
const inGrace = new Date('2026-12-01T05:00:00+07:00');
// Bangkok 2026-12-01 03:00 (ก่อน rollover)
const beforeRollover = new Date('2026-12-01T03:00:00+07:00');
// Bangkok 2026-12-01 08:00 (หลังช่วงผ่อนผันแล้ว)
const afterGrace = new Date('2026-12-01T08:00:00+07:00');

function profile(shields: number, lastFreezeUsedAt: string | null = null): PlayerProfile {
  return {
    id: 'p1',
    level: 1,
    currentXp: 0,
    nextLevelXp: 100,
    hp: 50,
    maxHp: 50,
    gold: 0,
    attributes: { str: 10, int: 10, con: 10, per: 10 },
    streakShields: shields,
    lastFreezeUsedAt,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };
}

test('canUseFreeze: ไม่มีโล่ => ไม่ใช้ได้', () => {
  const result = canUseFreeze({ shields: 0, lastFreezeUsedAt: null }, DEFAULT_FREEZE_CONFIG, today);
  assert.equal(result.canFreeze, false);
  assert.equal(result.shields, 0);
});

test('canUseFreeze: มีโล่ และยังไม่เคยใช้ => ใช้ได้', () => {
  const result = canUseFreeze({ shields: 3, lastFreezeUsedAt: null }, DEFAULT_FREEZE_CONFIG, today);
  assert.equal(result.canFreeze, true);
  assert.equal(result.shields, 3);
});

test('canUseFreeze: ยังอยู่ในคูลดาวน์ => ไม่ใช้ได้ มีวันที่คูลดาวน์สิ้นสุด', () => {
  const used = addDays(today, -3); // 3 วันก่อน ต้นยังในคูลดาวน์ 7 วัน
  const result = canUseFreeze({ shields: 2, lastFreezeUsedAt: `${used}T04:00:00Z` }, DEFAULT_FREEZE_CONFIG, today);
  assert.equal(result.canFreeze, false);
  assert.equal(result.cooldownUntil, addDays(used, DEFAULT_FREEZE_CONFIG.cooldownDays));
});

test('canUseFreeze: พ้นคูลดาวน์แล้ว => ใช้ได้', () => {
  const used = addDays(today, -8); // 8 วันก่อน พ้นคูลดาวน์ 7 วันแล้ว
  const result = canUseFreeze({ shields: 1, lastFreezeUsedAt: `${used}T04:00:00Z` }, DEFAULT_FREEZE_CONFIG, today);
  assert.equal(result.canFreeze, true);
});

test('useFreeze: สำเร็จ => หักโล่ 1 อัน บันทึกเวลาใช้ กำหนดคูลดาวน์ครั้งถัดไป', () => {
  const now = new Date('2026-12-01T05:00:00+07:00');
  const result = useFreeze(profile(3), DEFAULT_FREEZE_CONFIG, today, now);
  assert.equal(result.success, true);
  assert.equal(result.shieldBefore, 3);
  assert.equal(result.shieldAfter, 2);
  assert.equal(result.updatedProfile.streakShields, 2);
  assert.equal(result.updatedProfile.lastFreezeUsedAt, now.toISOString());
  assert.equal(result.cooldownUntil, addDays(today, DEFAULT_FREEZE_CONFIG.cooldownDays));
});

test('useFreeze: โล่หมด => ล้มเหลว โปรไฟล์ไม่เปลี่ยน', () => {
  const now = new Date('2026-12-01T05:00:00+07:00');
  const result = useFreeze(profile(0), DEFAULT_FREEZE_CONFIG, today, now);
  assert.equal(result.success, false);
  assert.equal(result.shieldAfter, 0);
  assert.equal(result.updatedProfile.streakShields, 0);
  assert.equal(result.updatedProfile.lastFreezeUsedAt, null);
});

test('useFreeze: อยู่ในคูลดาวน์ => ล้มเหลว ไม่หักโล่', () => {
  const used = addDays(today, -2);
  const now = new Date('2026-12-01T05:00:00+07:00');
  const result = useFreeze(profile(3, `${used}T04:00:00Z`), DEFAULT_FREEZE_CONFIG, today, now);
  assert.equal(result.success, false);
  assert.equal(result.shieldAfter, 3);
  assert.equal(result.updatedProfile.lastFreezeUsedAt, `${used}T04:00:00Z`);
});

test('awardFreeze: เพิ่มโล่ ไม่เกินค่าสูงสุด', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const p = awardFreeze(profile(2), 2, DEFAULT_FREEZE_CONFIG, now);
  assert.equal(p.streakShields, 3); // คั่งที่ maxShields = 3
});

test('awardFreeze: จำนวน 0 => ไม่เปลี่ยนแปลง (คืนอ็อบเจกต์เดิม)', () => {
  const p0 = profile(3);
  const p = awardFreeze(p0, 0, DEFAULT_FREEZE_CONFIG);
  assert.equal(p.streakShields, 3);
  assert.equal(p, p0);
});

test('gracePeriodActive: อยู่ในช่วงผ่อนผัน => จริง', () => {
  assert.equal(gracePeriodActive(boundary, DEFAULT_FREEZE_CONFIG.gracePeriodMinutes, inGrace), true);
});

test('gracePeriodActive: ก่อน rollover => เท็จ', () => {
  assert.equal(gracePeriodActive(boundary, DEFAULT_FREEZE_CONFIG.gracePeriodMinutes, beforeRollover), false);
});

test('gracePeriodActive: หลังช่วงผ่อนผัน => เท็จ', () => {
  assert.equal(gracePeriodActive(boundary, DEFAULT_FREEZE_CONFIG.gracePeriodMinutes, afterGrace), false);
});

test('gracePeriodActive: กำหนดช่วงผ่อนผันเป็น 0 => เท็จเสมอ', () => {
  assert.equal(gracePeriodActive(boundary, 0, inGrace), false);
});

test('evaluateFreezeDay: วันนี้สำเร็จแล้ว => โหมด none ไม่ใช้ฟรีซ', () => {
  const result = evaluateFreezeDay({
    profile: profile(3),
    config: DEFAULT_FREEZE_CONFIG,
    today,
    now: afterGrace,
    boundary,
    todayDone: true,
    todayExcused: false,
  });
  assert.equal(result.mode, 'none');
  assert.equal(result.shieldAfter, 3);
});

test('evaluateFreezeDay: วันนี้ถูกข้ามไปแล้ว => โหมด none ไม่ใช้ฟรีซ', () => {
  const result = evaluateFreezeDay({
    profile: profile(3),
    config: DEFAULT_FREEZE_CONFIG,
    today,
    now: afterGrace,
    boundary,
    todayDone: false,
    todayExcused: true,
  });
  assert.equal(result.mode, 'none');
  assert.equal(result.shieldAfter, 3);
});

test('evaluateFreezeDay: อยู่ในช่วงผ่อนผัน => โหมด grace ไม่ใช้โล่', () => {
  const result = evaluateFreezeDay({
    profile: profile(0),
    config: DEFAULT_FREEZE_CONFIG,
    today,
    now: inGrace,
    boundary,
    todayDone: false,
    todayExcused: false,
  });
  assert.equal(result.mode, 'grace');
  assert.equal(result.shieldAfter, 0);
});

test('evaluateFreezeDay: มีโล่ พ้นคูลดาวน์ => โหมด freeze หักโล่ 1 อัน กำหนดคูลดาวน์', () => {
  const result = evaluateFreezeDay({
    profile: profile(3),
    config: DEFAULT_FREEZE_CONFIG,
    today,
    now: afterGrace,
    boundary,
    todayDone: false,
    todayExcused: false,
  });
  assert.equal(result.mode, 'freeze');
  assert.equal(result.shieldBefore, 3);
  assert.equal(result.shieldAfter, 2);
  assert.equal(result.cooldownUntil, addDays(today, DEFAULT_FREEZE_CONFIG.cooldownDays));
});

test('evaluateFreezeDay: โล่หมด แต่เปิดข้ามวัน => โหมด skip ไม่ใช้โล่', () => {
  const result = evaluateFreezeDay({
    profile: profile(0),
    config: DEFAULT_FREEZE_CONFIG,
    today,
    now: afterGrace,
    boundary,
    todayDone: false,
    todayExcused: false,
  });
  assert.equal(result.mode, 'skip');
  assert.equal(result.shieldAfter, 0);
});

test('evaluateFreezeDay: โล่หมด ปิดข้ามวัน และไม่อยู่ในช่วงผ่อนผัน => โหมด none สตรีคจะขาด', () => {
  const config: FreezeConfig = { ...DEFAULT_FREEZE_CONFIG, skipDaysEnabled: false };
  const result = evaluateFreezeDay({
    profile: profile(0),
    config,
    today,
    now: afterGrace,
    boundary,
    todayDone: false,
    todayExcused: false,
  });
  assert.equal(result.mode, 'none');
  assert.equal(result.shieldAfter, 0);
});

test('โปรไฟล์เริ่มต้นมีฟิลด์ lastFreezeUsedAt เป็น null โดยปริยาย', () => {
  const p = createDefaultPlayerProfile('p1');
  assert.equal(p.lastFreezeUsedAt, undefined);
  assert.equal(p.streakShields, 0);
});
