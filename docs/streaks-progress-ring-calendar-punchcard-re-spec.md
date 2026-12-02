# 🕵️‍♂️ Habit Tracker — Progress Ring, Calendar Punch Card & 2-Day Rule (สไตล์ Streaks)

> **Reverse Engineered from:** Streaks (Crunchy Bagel, Apple Design Award 2016), Habitify, Loop Habit Tracker, Way of Life  
> **Target Audience:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit Gamification Lead 🎮  
> **Target Module:** `packages/core/src/streakVisuals.ts` (+ `docs/streaks-progress-ring-calendar-punchcard-re-spec.md`)  
> **Depends on:** `packages/core/src/streak.ts`, `packages/core/src/aggregateStatistics.ts`, `packages/core/src/interactiveAnalytics.ts` (เสถียรอยู่แล้ว)  
> **Status:** Blueprint Complete — โดเมนโลจิกเขียนและทดสอบผ่านแล้ว รอจัดลำดับสปรินต์สร้าง UI

---

## 📌 1. Executive Summary & Competitor Benchmark

หน้าจอหลักของเรา (`Today.tsx`) แสดงนิสัยเป็นลิสต์แบนพร้อมตัวเลขสตรีค แต่ไม่มีแถบความคืบหน้าวงกลม (progress ring) และไม่มีปฏิทินย้อนหลัง (calendar punch card) ให้มองเห็นรูปแบบความสม่ำเสมอแบบภาพเดียวจบ Streaks — แอป habit tracker รางวัล Apple Design Award — ทำสิ่งนี้เป็นจุดขายหลัก: วงล้อความคืบหน้ารอบไอคอนแต่ละนิสัย, ปฏิทินจุดสีรายเดือน/รายปีที่เต็มเมื่อครบ streak, และ **2-Day Rule** ที่ยกโทษการขาดหนึ่งวันโดยไม่รีเซตสตรีค (แต่ขาดสองวันติดถึงรีเซต) เพื่อกันผู้เลิกใช้หลังสตรีคขาดครั้งแรก

| มิติ | Streaks | Habitify | Loop | Way of Life | Habit Tracker ของเรา (ปัจจุบัน) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Progress ring วัดความคืบหน้า streak** | ✅ วงล้อรอบไอคอน/ウィเจ็ต เต็มเมื่อสม่ำเสมอ | ✅ วงล้อในหน้าสถิติ | ❌ มีแต่ตัวเลขสตรีค | ❌ มีแค่คะแนนรายวัน | ❌ ยังไม่มี |
| **ปฏิทิน punch card / heatmap รายวัน** | ✅ ปฏิทินแสดง streak ปัจจุบันและดีที่สุด (Streaks 11.6) | ✅ ปฏิทินรายเดือน จุดสีสถานะ | ✅ ปฏิทินจุดสี | ⚠️ คะแนนรายวันไม่มีปฏิทิน | `heatmap.ts` level 0-4 เปล่าๆ ไม่มีปฏิทิน UI |
| **2-Day Rule (ยกโทษขาด 1 วัน)** | ✅ ขาด 1 วันสตรีคคงอยู่ ขาด 2 วันติดรีเซต | ❌ ขาดแล้วรีเซตทันที | ❌ รีเซตทันที | ❌ รีเซตทันที | ❌ miss → streak = 0 ทันทีใน streak.ts |
| **Vacation Mode (หยุดพักไม่นับเป็นขาด)** | ✅ หยุดนิสัยชั่วคราวนับเป็น skip ไม่ขาดสตรีค | ⚠️ มีบางส่วน | ❌ | ❌ | freeze/skip มีอยู่แต่ยังไม่มีโหมด vacation |
| **มุมมองภาพรวมหลายนิสัยทีละวงล้อ** | ✅ วิดเจ็ตหน้าจอหลักแสดงหลาย streak พร้อมกัน | ✅ สรุปหลายนิสัย | ❌ ทีละนิสัย | ⚠️ คะแนนรวมรายวัน | ❌ ยังไม่มี |

ช่องว่างที่ชัดเจน: เรามีเอนจินวิเคราะห์อยู่แล้ว (`aggregateStatistics.ts`, `interactiveAnalytics.ts`) แต่ยังขาด **โดเมนโลจิก progress ring, punch cell ต่อวัน, และ 2-Day Rule** ที่พร้อมให้ UI วาดวงล้อและปฏิทินได้ทันที โดยไม่ต้องเปลี่ยน schema backend (ซึ่งติดโควตา Gemini อยู่รอบนี้)

---

## 🔍 2. Gap Analysis vs สถานะปัจจุบัน

| ส่วน | ปัจจุบัน (`packages/core`) | ต้องการเพิ่ม (Blueprint นี้) |
| :--- | :--- | :--- |
| **Progress ring** | `heatmap.ts` คำนวณ level 0-4 เปล่าๆ ไม่มีแนวคิดวงล้อ | `computeProgressRing()` คืนเปอร์เซ็นต์ 0-100, tier, streak, maturity level |
| **ปฏิทิน punch card** | ยังไม่มี UI ปฏิทินจุดสี | `computePunchCard()` คืนเซลล์สถานะต่อวัน (completed/missed/skipped/frozen/notDue) |
| **2-Day Rule** | `streak.ts` miss → `run = 0` รีเซตทันที | `evaluateTwoDayRule()` ยกโทษการขาดครั้งเดียว รีเซตเฉพาะขาดสองวันติด |
| **สรุปหลายนิสัย** | `summary.ts` ตัวเลขสตริกต่อนิสัยตัวเดียว | `computeHabitRingSummaries()` สรุปวงล้อหลายนิสัยพร้อมสีและทier |
| **ซิงก์ข้อมูล** | ใช้ `habits` + `habit_logs` เดิม ผ่าน PocketBase transport | ไม่ต้องเพิ่ม entity ใหม่ คำนวณจาก log ที่มีอยู่ทั้งหมด |

---

## ⚙️ 3. กลไก (Mechanism)

### 3.1 Progress Ring (วงล้อความคืบหน้า)
- คำนวณจาก `aggregateHabitStatistics()` ในช่วง `[from, to]`: `percentage = completionRate` (completed / due days, skip/freeze ไม่นับเป็นโดด)
- `tier`: perfect (100) / high (80-99) / moderate (50-79) / slip_warning (<50) / rest (ไม่มีกำหนดทำ)
- `maturityLevel`: 0-5 จาก `getMaturityLevel(currentStreak)` (สไตล์ Everyday) 用เลือกสีวงล้อ
- `currentStreak` / `bestStreak` จาก `evaluateStreak()`

### 3.2 Calendar Punch Card (ปฏิทินจุดสี)
- แต่ละวันที่ใน `[from, to]` แปลงเป็น `PunchCell { date, kind, value, target, isDue }`
- `kind`: `completed` / `missed` / `skipped` / `frozen` / `notDue` (สอดกับ `HabitDayState` ใน `aggregateStatistics.ts`)
- UI วาดจุดสีตาม `kind` และความทึบตาม `value/target` (quantitative habit ทำบางส่วนให้จุดจางลง)

### 3.3 2-Day Rule (จุดเด่นของ Streaks)
- เดินวันตั้งแต่ `startDate` ถึง `today`, นับเฉพาะวันที่ `isDue`
- ทำครบ → streak++
- พลาดครั้งแรก → ใช้สิทธิยกโทษ (grace) streak คงเดิม ไม่เพิ่ม ไม่รีเซต บันทึก `forgivenDate`
- พลาดครั้งที่สองติดกัน → streak รีเซตเป็น 0 คืนสิทธิ grace
- วัน skip/freeze (ข้ามโดยเจตนา/ฟรีซ) ไม่นับเป็นพลาด ไม่ใช้ grace
- ผลลัพธ์: `{ streak, graceAvailable, forgivenDate }` ใช้ UI แจ้ง "ยกโทษครั้งเดียวแล้ว ครั้งหน้ารีเซต" เมื่อ `graceAvailable = false`

### ตัวอย่างสูตร (จากคู่แข่ง)
- Streaks 2-Day Rule: พลาด 1 วัน streak คงอยู่ พลาด 2 วันติด streak = 0
- Streaks Vacation Mode: หยุดชั่วคราวนับเป็น skip ไม่ขาด streak (ซ้อนกับ freeze/skip ที่มีอยู่แล้ว)

---

## 🗄️ 4. Data Schema

ไม่ต้องเพิ่มตารางใหม่ คำนวณจาก `habits` + `habit_logs` เดิมทั้งหมด

### ฟิลด์เสริมบน HabitRecord (ตัวเลือก backend)
ไม่บังคับสำหรับรอบนี้ แต่เตรียมไว้สำหรับ Vacation Mode ต่อไป:
```typescript
export interface HabitRecord {
  // ... เดิม ...
  vacationMode?: boolean;        // หยุดชั่วคราว นับเป็น skip ไม่ขาด streak
  vacationUntil?: string | null; // วันที่สิ้นสุดโหมดหยุด
}
```
ซิงก์ผ่าน PocketBase transport เดิม (ทอมบ์สโตน + LWW) ไม่ต้องเปลี่ยน migration เว้นแต่จะเปิด Vacation Mode จริง

---

## 💻 5. Domain Logic (`packages/core/src/streakVisuals.ts`) — เขียนและทดสอบแล้ว

บริสุทธิ์ ไม่พึ่ง UI / I/O / browser globals รันภายใต้ `node --experimental-strip-types` ได้ทันที ไฟล์ใหม่ ไม่แก้ไขไฟล์เดิม

### ฟังก์ชันหลัก
| ฟังก์ชัน | สิ่งที่คืน | การใช้งาน |
| :--- | :--- | :--- |
| `computeProgressRing(rule, logs, from, to, today, habitId?)` | `ProgressRingResult` | วาดวงล้อความคืบหน้าต่อนิสัย (เปอร์เซ็นต์, streak, tier, maturity) |
| `computePunchCard(rule, logs, from, to, today, habitId?)` | `PunchCardResult` | เซลล์ปฏิทินจุดสีรายวันสำหรับมุมมองรายเดือน/รายปี |
| `evaluateTwoDayRule(rule, logs, today)` | `TwoDayRuleState` | streak ภายใต้ 2-Day Rule + สถานะ grace |
| `computeHabitRingSummaries(habits, getLogs, getRule, today, from, to)` | `HabitRingSummary[]` | สรุปวงล้อหลายนิสัยสำหรับหน้า Today/Stats |

### Interfaces หลัก
- `ProgressRingResult { habitId, from, to, percentage, currentStreak, bestStreak, completionRate, dueCount, doneCount, tier, maturityLevel }`
- `PunchCell { date, kind:'completed'|'missed'|'skipped'|'frozen'|'notDue', value, target, isDue }`
- `PunchCardResult { habitId, from, to, cells: PunchCell[] }`
- `TwoDayRuleState { streak, graceAvailable, forgivenDate }`
- `RingTier = 'perfect' | 'high' | 'moderate' | 'slip_warning' | 'rest'`

### จุดต่อกับระบบเดิม
- `aggregateStatistics.ts`: เรียกซ้ำ ไม่แก้ไข (ให้ `days` แปลงเป็น punch cells)
- `streak.ts`: `evaluateStreak`, `isDue` เรียกซ้ำ ไม่แก้ไข
- `interactiveAnalytics.ts`: `getMaturityLevel` เรียกซ้ำ ไม่แก้ไข
- `logical-date.ts`: `addDays`, `type LogicalDate` เรียกซ้ำ ไม่แก้ไข

---

## 🎨 6. UI Component Spec (`apps/web/src/components/`)

| คอมโพเนนต์ | หน้าที่ | ตำแหน่งใช้งาน |
| :--- | :--- | :--- |
| `ProgressRing.tsx` | วงล้อความคืบหน้าแสดงเปอร์เซ็นต์ + streak ปัจจุบัน เลือกสีตาม tier/maturity | การ์ดนิสัยบน Today, หัวหน้า HabitDetail |
| `CalendarPunchCard.tsx` | ปฏิทินรายเดือน/รายปี จุดสีต่อวัน แตะวันเพื่อดูรายละเอียด | หน้าสถิติ / HabitDetail |
| `HabitRingList.tsx` | รายการนิสัยหลายอัน แต่ละอันมีวงล้อจิ๋ว + ชื่อ + streak | หัวหน้า Today / สไตด์บาร์ |
| `TwoDayRuleBanner.tsx` | แจ้ง "ยกโทษการขาดครั้งเดียวแล้ว ครั้งหน้าสตรีครีเซต" เมื่อ graceAvailable = false | ป๊อปอัปหลังเช็คอินพลาด |

การเชื่อมต่อ: เรียก `computeProgressRing` + `evaluateTwoDayRule` ต่อแต่ละนิสัย แสดงวงล้อและแบนเนอร์ grace; แตะวงล้อเปิด `CalendarPunchCard` ของนิสัยนั้น

โทนสี: Fredoka / Nunito และสีประจำ habit (`HabitRecord.color`); tier perfect = เขียวเข้ม, high = เขียว, moderate = เหลือง, slip_warning = แดงอ่อน, rest = เทา

---

## 🤝 7. Team Handoff & Action Items (ส่งต่อทีมสปริงถัดไป)

**Habit Manager 👔 (Product & Engineering Manager):**
- จัดลำดับ Progress Ring + Punch Card + 2-Day Rule เข้า backlog สปริงถัดไป (รองจาก streak freeze + badge backend.persistence ที่ค้างอยู่เนื่องจากโควตา Gemini)
- ตัดสินว่าเปิด 2-Day Rule เป็นค่าเริ่มต้นทุกนิสัยหรือให้ผู้ใช้ตั้งค่าต่อนิสัย
- พิจารณา Vacation Mode เป็นสปริงถัดไป (ต้องเปลี่ยน schema backend)

**Habit Frontend / UXUI 🎨 (Frontend & UX/UI Engineer):**
- สร้าง `ProgressRing`, `CalendarPunchCard`, `HabitRingList`, `TwoDayRuleBanner`
- เชื่อมวงล้อเข้ากับการ์ดนิสัยบน `Today.tsx` และหน้าสถิติ
- โทนสี Fredoka / Nunito และสีประจำ habit

**Habit Backend ⚙️ (Backend & Distributed Services Engineer):**
- ไม่ต้องเปลี่ยน schema PocketBase รอบนี้ (คำนวณฝั่งไคลเอนต์จาก log เดิม)
- ถ้าต่อไปเปิด Vacation Mode: เพิ่ม `vacationMode`, `vacationUntil` ใน `habits` collection + migration

**Habit QA Test 🧪 (QA & Reliability Test Lead):**
- ทดสอบ `streakVisuals.test.ts` ครอบคลุมขอบเขต tier, punch card แต่ละสถานะ, 2-Day Rule กรณีขาดครั้งเดียว/สองวันติด/freeze/skip
- ทดสอบ edge เงื่อนไขวันหยุดสุดสัปดาห์ (weekdays schedule) และ quantitative habit (ค่าต่ำกว่าเป้า)

---

## ✅ 8. เกณฑ์รับความสำเร็จ (Definition of Done)

- `node --test --experimental-strip-types packages/core/test/*.test.ts` ผ่าน 100% (รวม `streakVisuals.test.ts` ใหม่ 8 เคส)
- `bun run --cwd apps/web typecheck` และ `bun run --cwd apps/web build` ออก code 0
- จำลอง: streak 3 วัน แล้วพลาดวันที่ 4 → 2-Day Rule ยกโทษ streak คงอยู่ 3 วัน (graceAvailable = false); พลาดวันที่ 5 ติด → streak รีเซตเป็น 0 (graceAvailable = true)
- วงล้อแสดง 100% / perfect เมื่อทำครบทุก due day ในช่วง; แสดง rest เมื่อไม่มีกำหนดทำ
- punch card ครบ 5 สถานะ (completed / missed / skipped / frozen / notDue)

---

## 📎 แนบไฟล์ที่สร้างในรอบนี้

- `packages/core/src/streakVisuals.ts` — โดเมนโลจิก progress ring / punch card / 2-Day Rule (บริสุทธิ์ ไม่พึ่ง UI)
- `packages/core/test/streakVisuals.test.ts` — ทดสอบ 8 เคส ครอบคลุม tier, punch card, 2-Day Rule, quantitative habit
- `docs/streaks-progress-ring-calendar-punchcard-re-spec.md` — เอกสารนี้ (blueprint ฉบับสมบูรณ์)

---

### สรุปผลรอบนี้ (สำหรับผู้ส่งมอบ)

หัวข้อที่สำรวจ: **Progress Ring + Calendar Punch Card + 2-Day Rule (สไตล์ Streaks App)**  
คู่แข่งอ้างอิง: Streaks (Crunchy Bagel, Apple Design Award 2016), Habitify, Loop, Way of Life  
จุดเด่นที่นำมาประยุกต์: วงล้อวัดความคืบหน้าสตรีค, ปฏิทินจุดสีรายเดือน/ปี, 2-Day Rule ยกโทษขาดครั้งเดียว  
สถานะ: โดเมนโลจิก + ทดสอบผ่านแล้ว, เว็บ typecheck/build ผ่าน, backend ไม่ต้องแก้ schema รอบนี้  
ส่งต่อ: Habit Frontend 🎨 สร้าง UI คอมโพเนนต์ 4 ตัว; Habit Manager 👔 จัดลำดับสปรินต์; Habit Backend ⚙️ เตรียม schema เฉพาะถ้าเปิด Vacation Mode ต่อไป
