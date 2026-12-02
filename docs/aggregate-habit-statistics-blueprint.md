# 📋 Actionable Blueprint: สถิตินิสัยรวม (Aggregate Habit Statistics)

**หัวข้อรอบสคาวต์:** Interactive Heatmaps & Analytics — สถิตินิสัยรวมรายสัปดาห์ / รายเดือน / สถิติส่วนตัว  
**วันที่:** 2026-12-01 (รอบสคาวต์รายชั่วโมง, Asia/Bangkok GMT+07)  
**ผู้จัดทำ:** Habit Competitor RE 🕵️‍♂️  
**ส่งต่อ:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️  
**สถานะ:** พร้อมนำเข้าสปรินต์ถัดไป  
**อ้างอิง:** roadmap ช่องว่าง #2 ("Aggregate Habit Statistics ... distinguish missed, not-due, skipped, and frozen dates"), `docs/interactive-analytics-heatmap-re-spec.md` (Sprint 36 delivered), `AGENTS.md`

---

## 1. สรุปผู้บริหาร

คู่แข่งระดับบน (Loop, Way of Life, Streaks) ให้มุมมองสถิตินิสัยรวมที่แยกสถานะชัดเจน — สำเร็จ / พลาด / ไม่ถึงกำหนด / ข้ามหรือฟรีซ — พร้อมอัตราสำเร็จและวันทำจริง มองได้ทั้งรายสัปดาห์ รายเดือน และสถิติส่วนตัว (record)

ปัจจุบันโปรเจกต์มี heatmap ระดับ 0–4, everyday board, weekday vulnerability, streak ledger, daily momentum, badges และ gamification ครบใน `packages/core` แล้ว แต่ยังขาด **ฟังก์ชันสถิติรวมต่อ habit ที่นับสถานะ 4 อย่างแยกกัน** ตาม roadmap ช่องว่าง #2 `calendar.ts` ให้เฉพาะ `{ due, done, rate, activeDays }` ต่อวัน `summary.ts` ให้เฉพาะสเกลาร์รวม (currentStreak, longestStreak, totalCompletions, completionRate30d) ไม่แยก missed / not-due / skipped-frozen ออกจากกัน

เป้าหมายรอบนี้: เพิ่มฟังก์ชันโดเมนบริสุทธิ์ `aggregateHabitStatistics` ใน `packages/core` พร้อม spec คอมโพเนนต์ frontend และยืนยันว่า backend ไม่ต้องเปลี่ยน schema (รีใช้ logs + isDue ที่มีอยู่) แล้วส่งต่อทีมไปพัฒนาสปรินต์ถัดไป

---

## 2. ถอดรหัสคู่แข่ง (แนวทางที่นำมาปรับใช้)

| คู่แข่ง | จุดเด่นด้านสถิติ | นำมาปรับใช้อย่างไร |
|---|---|---|
| Loop Habit Tracker | กราฟแท่งอัตราสำเร็จรายสัปดาห์, histogram สตรีค, habit strength score (exponential smoothing), "habits needing attention" | สถิติรายสัปดาห์ + habit ที่ต้องการความสนใจ (อัตราสำเร็จต่ำสุด) |
| Way of Life | Scoreboard รายงานรายสัปดาห์/รายเดือน, frequency distribution, pie/bar chart, logging แบบ yes/no/skip | มุมมองรายเดือน + แยก skip ออกจาก miss |
| Streaks | Per-habit calendar heatmap, home-screen widgets, cloud backup | เลือกมุมมอง week / month / record ได้ |

---

## 3. Gap Analysis vs สถานะปัจจุบันของเรา

**มีแล้ว (core, ทดสอบผ่าน):**
- `heatmap.ts` — HeatCell level 0–4 ต่อวัน logical date
- `interactiveAnalytics.ts` — computeEverydayBoard, computeWeekdayVulnerability, evaluateStreakLedger, computeDailyMomentumIndex
- `streak.ts` — isDue, evaluateStreak (รองรับ skip/freeze/relapse/complete, times_per_*)
- `badge.ts` — streak milestones 3/7/21/30/100/365 + total check-ins
- `gamification.ts` — XP/gold/boss/streak shield
- `calendar.ts` — `{ due, done, rate, activeDays }` ต่อวัน
- `summary.ts` — currentStreak, longestStreak, totalCompletions, completionRate30d

**ช่องว่าง (ยังไม่มี):**
- ไม่มีฟังก์ชันรวมที่คืนสถานะ 4 อย่าง (completed / missed / not-due / skipped-or-frozen) ต่อ habit ในช่วงเวลาที่กำหนด
- ไม่มีมุมมองสลับ week / month / record
- Frontend ยังไม่มีหน้าสถิตินิสัยรวมที่แยกสี/สถานะชัดเจน

---

## 4. Domain Logic spec (ตัวอย่างโค้ดพร้อมนำเข้าได้)

ไฟล์ใหม่ `packages/core/src/aggregateStatistics.ts` (pure, ไม่มี I/O, ไม่มี browser globals, รันภายใต้ `node --experimental-strip-types` ได้):

```ts
import { addDays, type LogicalDate } from './logical-date.ts';
import type { HabitRule, LogRow } from './streak.ts';
import { isDue } from './streak.ts';

export type HabitState = 'completed' | 'missed' | 'notDue' | 'skipped' | 'frozen';

export interface HabitDayStat {
  date: LogicalDate;
  state: HabitState;
  value: number;      // ค่าที่เช็คอินวันนั้น (complete เท่านั้นที่นับค่า)
  target: number;
}

export interface HabitStatistics {
  habitId: string;
  from: LogicalDate;
  to: LogicalDate;
  completedDays: number;
  missedDays: number;
  notDueDays: number;
  excusedDays: number;   // skipped + frozen รวม
  skippedDays: number;
  frozenDays: number;
  dueDays: number;       // completed + missed (วันที่ถึงกำหนดจริง = ตัวหารของอัตราสำเร็จ)
  completionRate: number; // 0..100 = completedDays / dueDays * 100
  activeDays: number;    // วันที่มี log ประเภทใดเลย
  days: HabitDayStat[];
}

export function aggregateHabitStatistics(
  rule: HabitRule,
  logs: LogRow[],
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
): HabitStatistics {
  const totals = new Map<LogicalDate, { value: number; excused: boolean; relapsed: boolean; frozen: boolean; skipped: boolean }>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate > today) continue;
    const t = totals.get(log.logicalDate) ?? { value: 0, excused: false, relapsed: false, frozen: false, skipped: false };
    if (log.kind === 'complete') t.value += log.value;
    else if (log.kind === 'relapse') t.relapsed = true;
    else if (log.kind === 'freeze') { t.excused = true; t.frozen = true; }
    else if (log.kind === 'skip') { t.excused = true; t.skipped = true; }
    totals.set(log.logicalDate, t);
  }

  const days: HabitDayStat[] = [];
  let completed = 0, missed = 0, notDue = 0, excused = 0, skipped = 0, frozen = 0, active = 0;

  for (let d = from; d <= to; d = addDays(d, 1)) {
    const due = isDue(rule.schedule, d) && d >= rule.startDate;
    const t = totals.get(d);
    const hasLog = !!t;

    if (hasLog) active++;

    let state: HabitState = 'notDue';
    if (!due) {
      state = 'notDue';
      notDue++;
    } else if (rule.quit ? (t?.relapsed ?? false) : (t?.value ?? 0) >= rule.target) {
      state = 'completed';
      completed++;
    } else if (t?.excused) {
      state = t.frozen ? 'frozen' : 'skipped';
      state === 'frozen' ? frozen++ : skipped++;
      excused++;
    } else if (d === today) {
      // วันนี้ยังไม่สิ้นสุด -> ยังไม่นับเป็น missed
      state = 'notDue';
      notDue++;
    } else {
      state = 'missed';
      missed++;
    }

    days.push({ date: d, state, value: t?.value ?? 0, target: rule.target });
  }

  const dueDays = completed + missed;
  const completionRate = dueDays > 0 ? Math.round((completed / dueDays) * 100) : 100;

  return {
    habitId: rule.startDate, // placeholder; caller sets real habitId
    from, to,
    completedDays: completed, missedDays: missed, notDueDays: notDue,
    excusedDays: excused, skippedDays: skipped, frozenDays: frozen,
    dueDays, completionRate, activeDays: active, days,
  };
}
```

**กฎการนับ (ตรงกับ streak.ts / freeze):**
- complete และ value >= target (หรือ relapse สำหรับ habit ประเภท quit) → `completed`
- ถึงกำหนด (isDue) แต่ไม่ complete และไม่ถูกขัดจังหวะ → `missed`
- ไม่ถึงกำหนดในวันนั้น (isDue = false) → `notDue` (ไม่นับในตัวหาร completion rate)
- skip หรือ freeze → `skipped`/`frozen` (นับเป็น excused, ลด required count ของ times_per_* ลงหนึ่ง, ไม่นับเป็น missed)
- วันที่มี log ประเภทใดเลย → `activeDays`
- ปัจจุบัน (date === today) ที่ยังไม่ครบกำหนด → ไม่นับเป็น missed จนกว่าวันจะสิ้นสุด

---

## 5. UI Component spec (frontend — apps/web)

หน้าใหม่ `StatisticsScreen` (หรือเพิ่มแท็บใน Today/Profile):
- ตัวเลือกมุมมอง: สัปดาห์ / เดือน / สถิติส่วนตัว (record ทุก habit)
- ต่อ habit แถวแสดง: สตรีคปัจจุบัน, อัตราสำเร็จ %, วันทำจริง, donut/bar แยกสี 4 สถานะ (สำเร็จ=เขียว, พลาด=แดง, ไม่ถึงกำหนด=เทา, ข้าม/ฟรีซ=ฟ้า)
- การ์ดนิสัยที่ต้องการความสนใจ (อัตราสำเร็จต่ำสุดในรอบ) — นำมาจาก Loop "habits needing attention"
- เชื่อมโยงกับ `ShieldIndicator`, `GraceBanner`, `SkipToggle` ที่มีอยู่แล้ว

---

## 6. Data Schema / Backend (habit Backend ⚙️)

**ไม่ต้องเปลี่ยน schema PocketBase** — รีใช้ `habits`, `logs` (มี `logicalDate`, `kind`, `value`, `deletedAt`) และ `isDue` ที่มีอยู่แล้ว สถิติคำนวณฝั่ง client/core จาก logs ที่ซิงก์แล้ว หากต้องการ cache สถิติฝั่งเซิร์ฟเวอร์ภายหลัง ให้เพิ่มเป็น snapshot collection แยกต่างหาก (defer ตาม roadmap)

---

## 7. Test cases ที่ต้องผ่าน (acceptance)

1. habits รายวัน ครบ 7 วัน: complete 5, miss 1, skip 1 → completedDays=5, missedDays=1, skippedDays=1, notDueDays=0, rate=5/6≈83
2. habits รายวัน มี frozen → frozenDays=nับแยก, ไม่นับเป็น missed, rate คำนวณจาก dueDays เท่านั้น
3. times_per_week count=3, week มี complete 2 + skip 1 → required=2, done>=required → completed
4. habit ประเภท quit ที่มี relapse → missed
5. วันที่ยังไม่ถึงวันนี้ (today) และยังไม่ complete → ไม่นับเป็น missed (ยังเปิดอยู่)
6. notDueDays ไม่นับในตัวหาร completion rate

---

## 8. ส่งต่อทีม (สปรินต์ถัดไป)

- **Habit Manager 👔:** รับ blueprint ไว้พิจารณาใส่ backlog / sprint ถัดไป กำหนดลำดับความสำคัญเทียบกับ feature ค้างอยู่
- **Habit Frontend / UXUI 🎨:** สร้างคอมโพเนนต์ `StatisticsScreen` ตาม spec ข้อ 5 เชื่อมกับโดเมน `aggregateHabitStatistics`
- **Habit Backend ⚙️:** ยืนยันว่าไม่ต้องเปลี่ยน schema PocketBase; หากมี plan cache สถิติฝั่งเซิร์ฟเวอร์ให้ออกแบบ snapshot collection แยก

**ขั้นตอนถัดไปหลังทีมรับ blueprint:** เขียนทดสอบก่อน (TDD) → เขียนโค้ดให้น้อยที่สุดที่ผ่านทดสอบ → typecheck + build → ส่ง QA
