# 📊 Heatmap & Analytics Blueprint — รอบประจำวันที่ 2026-12-02 (12:00 BKK)

**หัวข้อประจำรอบ:** Interactive Heatmaps & Analytics (เปรียบเทียบกับ Streaks / Loop Habit Tracker / Way of Life)
**สถานะ:** พร้อมนำไปพัฒนาใน Sprint ถัดไป
**ผู้รับผิดชอบ:** Habit Manager 👔 · Habit Frontend / UXUI 🎨 · Habit Backend ⚙️

---

## 1. สรุปการถอดรหัสคู่แข่ง (Streaks App — Apple Design Award)

| มิติ | Streaks (คู่แข่งอ้างอิง) | Habit Tracker ของเรา (ปัจจุบัน) |
|---|---|---|
| Heatmap / ปฏิทิน | ปฏิทินรายเดือนต่อนิสัย, สีเข้มตามความสม่ำเสมอ | Heatmap 26 สัปดาห์ใน HabitDetailModal, CalendarPunchCard ✅ |
| สถิติภาพรวม | อัตราสำเร็จ, Best Streak, จำนวนครั้งที่ทำ | Donut chart, Current/Best streak, 30d rate, Total done ✅ |
| แนวโน้มตามเวลา | เส้นกราฟอัตราสำเร็จเหนือเวลา (line chart) | มี computeDailyMomentumIndex (trend) แต่ยังไม่มีกราฟเส้นใน StatisticsScreen |
| การกระจายตามวันในสัปดาห์ | แท่งกลมบาง ๆ แยกตามจันทร์-อาทิตย์ | computeWeekdayVulnerability แสดงเป็นแท่งใน HabitDetailModal ✅ |
| การกระจายตามเวลาในวัน | เส้นโค้งจุด (06:00 / 18:00) แสดงว่าทำกี่โมง | **ยังไม่มี** (ช่องว่างสำคัญ) |
| ピดปฏิสัมพันธ์ | Tap-and-hold เช็คอิน + Haptic Feedback | Tap toggle ธรรมดา, ไม่มี haptic |
| ธีม / สี | หน้ากradient ต่อหน้า, ตัวหนา ALL CAPS | สีประจำ habit, คาร์ดโมดูลาร์ (ยังไม่มีระบบ gradient page/theme) |

---

## 2. ช่องว่าง (Gap Analysis) ที่ควรปิดใน Sprint นี้

### 2.1 ช่องว่างที่มีผลต่อผู้ใช้โดยตรง
1. **ไม่รู้ว่ามักเช็คอินกี่โมง** — Streaks แสดงเส้นโค้งเวลาทำในแต่ละวัน ของเรายังไม่มี → เพิ่ม `TimeOfDayCurve`
2. **ไม่เห็นแนวโน้มอัตราสำเร็จเหนือเวลาในหน้าสถิติหลัก** — มี logic แล้ว (`computeDailyMomentumIndex`) แต่ StatisticsScreen ยังไม่_render_ เป็นกราฟเส้น → เพิ่ม `CompletionTrendLine`
3. **ไม่มีการตอบสนองทางกายเมื่อเช็คอินสำเร็จ** — Streaks ใช้ Haptic Feedback → เพิ่มการกระตุ้น haptic/เสียงเมื่อ check-in สำเร็จ

### 2.2 สิ่งที่มีอยู่แล้ว (ไม่ต้องสร้างใหม่)
- `packages/core/src/heatmap.ts` — heatmap 4 ระดับ (pure)
- `packages/core/src/interactiveAnalytics.ts` — weekday vulnerability, streak ledger, daily momentum with trend
- `packages/core/src/aggregateStatistics.ts` — สถิติระดับวัน (completed/missed/notDue/skipped/frozen)
- `apps/web/src/components/HabitDetailModal.tsx` — แสดง weekday bar chart, streak ledger, heatmap 26 สัปดาห์
- `apps/web/src/components/EverydayBoard.tsx` — daily momentum index + trend direction
- `apps/web/src/screens/StatisticsScreen.tsx` — week/month/record range, donut, habit breakdown, punch card
- ทดสอบแล้ว: 53/53 core tests ผ่าน, web typecheck ผ่าน

---

## 3. Actionable Blueprint — สเปกคอมโพเนนต์ฟรอนท์เอนด์

### 3.1 คอมโพเนนต์ใหม่ที่ต้องสร้าง (ใน `apps/web/src/components/`)

#### A. `TimeOfDayCurve.tsx`
**ข้อมูลนำเข้า:** `logs: LogRecord[]`, `today: LogicalDate`, `range: '7d' | '30d'`
**สิ่งที่คำนวณ:** นับจำนวน check-in ที่เกิดในแต่ละชั่วโมง (0-23) จาก `occurredAt` ของ log → แสดงเป็นเส้นโค้งจุดเหมือน Streaks (มีป้าย 06:00 / 12:00 / 18:00)
**ไฟล์เกี่ยวข้อง:** ต้องเติม `occurredAt` ใน `LogRecord` ถ้ายังไม่มี (ดู 4.1)
**เป้าหมาย:** ผู้ใช้เห็นว่าตัวเองมักเช็คอินกี่โมง → ปรับเวลาเตือนได้แม่นยำขึ้น

#### B. `CompletionTrendLine.tsx`
**ข้อมูลนำเข้า:** `habits`, `logs`, `from`, `to`, `today`
**สิ่งที่คำนวณ:** ใช้ `computeDailyMomentumIndex` แล้ววาดเส้นกราฟอัตราสำเร็จรายวัน (SVG polyline) แสดงแนวโน้ม improving/stable/declining
**เป้าหมาย:** เห็นภาพรวมว่าสัปดาห์นี้ดีขึ้นหรือแย่ลงกว่าสัปดาห์ที่แล้ว

#### C. `HapticToast.tsx` (หรือ hook `useHaptic()`)
**สิ่งที่ทำ:** เมื่อ `rewardedCheckIn` สำเร็จ → เรียก `navigator.vibrate(20)` (ถ้าบราวเซอร์รองรับ) + เล่นเสียง short click ผ่าน Web Audio API (toggle ได้ใน settings)
**เป้าหมาย:** ให้ความรู้สึก "ครบถ้วน" เหมือนกดปุ่มจริงใน Streaks

---

### 3.2 การปรับปรุง `StatisticsScreen.tsx`
- เพิ่มแท็บมุมมอง `trend` (นอกจาก week/month/record) แสดง `CompletionTrendLine` เต็มจอ
- แสดง `Best Streak` (longestStreak จาก `evaluateStreakLedger`) รวมทุกนิสัยในหัวบิลล์ด

---

## 4. แผนข้อมูล (Data Schema) — ถ้าจำเป็น

หาก `LogRecord` ยังไม่มี `occurredAt` ให้เติมใน `packages/core/src/repo.ts`:

```typescript
export interface LogRecord {
  id: string;
  habitId: string;
  logicalDate: LogicalDate;
  kind: 'complete' | 'skip' | 'freeze' | 'relapse';
  value: number;
  note?: string | null;
  occurredAt: string; // ISO-8601 เวลาที่เช็คอินจริง (ใช้วาด TimeOfDayCurve)
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}
```

> การเติม `occurredAt` เป็นการเปลี่ยนแปลง schema แบบ front-compatible (เพิ่มฟิลด์ nullable ไม่ทำลายข้อมูลเก่า) — ปรึกษา Habit Backend ⚙️ ก่อนดัน production

---

## 5. ส่งมอบงาน (Handoff Checklist)

| ผู้รับ | งานที่ต้องทำ |
|---|---|
| **Habit Manager 👔** | อนุมัติขอบเขต (scope) ของ 3 คอมโพเนนต์ใหม่, จัดลำดับความสำคัญใน Sprint backlog |
| **Habit Frontend / UXUI 🎨** | สร้าง `TimeOfDayCurve.tsx`, `CompletionTrendLine.tsx`, `HapticToast.tsx` / `useHaptic()` hook, ปรับ `StatisticsScreen.tsx` เพิ่มแท็บ trend + แสดง Best Streak |
| **Habit Backend ⚙️** | ยืนยันว่าเติม `occurredAt` ใน `LogRecord` ได้โดยไม่กระทบ sync/PocketBase migration, ตรวจสอบ tombstone handling |

---

## 6. เกณฑ์การยอมรับ (Acceptance Criteria)

- [ ] `TimeOfDayCurve` แสดงจำนวน check-in แยกตามชั่วโมง 0–23 ของวันถูกต้อง
- [ ] `CompletionTrendLine` วาดเส้นอัตราสำเร็จรายวันจาก `computeDailyMomentumIndex` โดยไม่ทำให้หน้าค้าง
- [ ] การเช็คอินสำเร็จสั่ง vibration สั้น (ถ้าอุปกรณ์รองรับ) และสามารถปิดได้ใน settings
- [ ] `StatisticsScreen` แสดง Best Streak รวมทุกนิสัย
- [ ] ทดสอบแล้ว: `node --test packages/core/test/*.test.ts` ผ่าน 100%, `bun run --cwd apps/web typecheck` ผ่าน, `bun run --cwd apps/web build` ผ่าน

---

อ้างอิง: docs/gamification-re-spec.md, docs/streak-freeze-grace-period-re-spec.md, docs/interactive-analytics-heatmap-re-spec.md, packages/core/src/interactiveAnalytics.ts, packages/core/src/aggregateStatistics.ts