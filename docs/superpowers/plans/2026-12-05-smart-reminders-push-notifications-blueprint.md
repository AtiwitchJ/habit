# Blueprint: Smart Reminders & Push Notification Scheduling (DSTO-powered) — แจ้งเตือนนิสัยอัจฉริยะตามเวลาที่เหมาะสม

**วันที่:** 2026-12-05 | **รอบสคัตติ้งคู่แข่ง:** hourly loop รอบนี้ | **สถานะ:** เสนอทีม (รอ Manager อนุมัติใส่ sprint ถัดไป)

## 1. หัวข้อที่วิเคราะห์รอบนี้
**Smart Reminders & Push Notification Scheduling** — ระบบแจ้งเตือนนิสัยที่ฉลาดขึ้นจากเวลาเช็คอินจริงของผู้ใช้ (อ้างอิงคู่แข่ง: **Streaks / Crunchy Bagel** static alarm ต่อ hábit, **Loop Habit Tracker** reminder + snooze, **Fabulous** ritual reminder เป็นชุด, **TickTick** reminder + location-based, **Duolingo** bandit push timing เพิ่ม DAU retention)

หัวข้อนี้ไม่ซ้ำกับรอบก่อน (รอบก่อน = Check-in Notes / Journal input) และยังไม่มี blueprint ใน `docs/superpowers/plans/` (Bandit Nudge UI รอบ 2026-12-03 ครอบเฉพาะ in-app nudge banner เท่านั้น ไม่ครอบ reminder/push ของนิสัย)

## 2. ถอดรหัสกลไกคู่แข่ง (Mechanism / Journey / UX / Data)

| มิติ | Streaks | Loop Habit Tracker | Fabulous | TickTick | Duolingo | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|---|---|
| **การตั้งเวลาแจ้ง** | Static alarm ต่อ hábit (HH:MM) | Reminder ต่อ hábit + snooze | Ritual reminder เป็นชั่วโมง/เหตุการณ์ | Reminder + location-based | Bandit คำนวณเวลาส่งที่เหมาะสม | `reminderTime` / `reminderTimes` ฟิลด์เดียวบน hábit |
| **ขอสิทธิ์แจ้งเตือน** | ขอเมื่อตั้ง reminder ครั้งแรก | ขอตอนเปิดแอปครั้งแรก | ขอใน onboarding ritual | ขอตอนตั้ง reminder | ขอตามการใช้งานจริง | **ยังไม่มี UI ขอสิทธิ์** (`reminders.ts` ต้องมี `permission === 'granted'` อยู่แล้วจึงส่งได้) |
| **เวลาส่งที่ปรับได้** | ตั้งคงที่โดยผู้ใช้ | ตั้งคงที่ + snooze | ตามรอบ ritual | Static + geo-fence | **DSTO bandit จากประวัติเช็คอิน** | Static match เท่านั้น (`computeOptimalSendTime` มีในโดเมน แต่ไม่ถูกใช้กับ reminder) |
| **ตอบสนองการแจ้ง** | เปิดแอป / ปัดทิ้ง | เช็คอินหรือ Snooze | ทำตาม ritual ทีละขั้น | เตือนซ้ำจนกว่าจะทำ | เปิดแอปหรือปัด | แจ้งครั้งเดียว ไม่มี snooze / ไม่ติดตามผล |
| **ส่งเมื่อแอปปิด** | Push notification | Push notification | Push notification | Push notification | Push notification | **เฉพาะตอนแอปเปิดอยู่** (poll 20 วิ หยุดเมื่อแท็บปิด) |
| **ซิงก์ข้ามอุปกรณ์** | Cloud | Cloud (เลือกได้) | Cloud | Cloud | Cloud | **ยังไม่มี entity reminder ใน sync** (`ENTITIES` ไม่มี reminder) |
| **ข้อมูลที่เก็บ** | เวลาแจ้ง ต่อ hábit | เวลาแจ้ง + snooze | เวลา ritual | เวลา + สถานที่ | น้ำหนัก bandit + เวลาส่ง | `reminderTime`/`reminderTimes` บน hábit เท่านั้น |

### User Journey ของคู่แข่ง (โมเดลเป้าหมาย)
1. ผู้ใช้สร้างนิสัย → กำหนดเวลาเตือน (หรือให้ระบบแนะนำจากเวลาเช็คอินเดิม)
2. ระบบขอสิทธิ์การแจ้งเตือนครั้งเดียว (onboarding หรือตอนตั้ง reminder แรก)
3. ถึงเวลา → ส่ง push/notification แม้แอปปิด (background delivery)
4. ผู้ใช้แตะแจ้งเตือน → เข้าหน้าเช็คอินนิสัยนั้นโดยตรง
5. มีตัวเลือก Snooze (เตือนซ้ำอีก 15–60 นาที) หรือ ทำแล้ว / ข้าม
6. ระบบเรียนรู้ว่าเวลาไหนผู้ใช้มักเช็คอิน → ปรับเวลาเตือนให้เหมาะสมอัตโนมัติ (DSTO)
7. การแจ้งเตือนซิงก์ข้ามอุปกรณ์ (มือถือ แท็บเล็ต เว็บ)

### Data Model ที่เรามีอยู่แล้ว (บางส่วน)
- `packages/core/src/repo.ts`: `HabitRecord { reminderTime?: string; reminderTimes?: string[] }`
- `packages/core/src/reminder.ts`: `shouldRemind(habit, logs, date, time)` — pure, ทดสอบแล้วใน `packages/core/test/reminder.test.ts`
- `packages/core/src/banditNudge.ts`: `computeOptimalSendTime`, `SendTimeDistribution` (DSTO domain, ทดสอบแล้ว) — **ยังไม่ถูกนำมาใช้กับ reminder**
- `apps/web/src/reminders.ts`: `startReminders(boundary)` — polling 20 วิ, ต้องมี `Notification.permission === 'granted'` อยู่แล้ว, ส่ง `new Notification(...)` ครั้งเดียว, ไม่มี snooze, หยุดเมื่อแท็บปิด
- `packages/core/src/pocketbase-transport.ts`: `ENTITIES = ['habits','habit_logs','tasks','rewards','badges','player_profiles']` — **ไม่มี reminder entity**

## 3. Gap Analysis — จุดที่เรายังสู้คู่แข่งไม่ได้

1. **ไม่มี UI ขอสิทธิ์แจ้งเตือน** — ผู้ใช้ไม่เคยถูกขอ `Notification.permission` จึงไม่ได้รับการแจ้งเตือนเลย (คู่แข่งขอตอน onboarding/ตั้ง reminder)
2. **ไม่มีหน้าจัดการเวลาเตือนต่อ hábit** — ตั้งได้เฉพาะตอนสร้าง hábit (`Today.tsx` บรรทัด 186), แก้ไขยาก, ไม่มีหลายเวลา/รอบที่ชัดเจน
3. **ไม่ใช้ DSTO กับ reminder** — โดเมน `computeOptimalSendTime` มีอยู่แล้ว แต่ reminder ยังจับเวลาคงที่ที่ผู้ใช้ตั้ง ไม่เรียนรู้จากพฤติกรรม
4. **ไม่มี Snooze / ติดตามผลการแจ้ง** — แจ้งครั้งเดียว ไม่มีเตือนซ้ำ ไม่รู้ว่าผู้ใช้เปิดหรือปัด
5. **ส่งได้เฉพาะตอนแอปเปิด** — polling 20 วิหยุดเมื่อแท็บปิด; คู่แข่งส่ง push แม้แอปปิด (ต้องใช้ Service Worker / Push API)
6. **ไม่ซิงก์การตั้งค่า reminder ข้ามอุปกรณ์** — ไม่มี `habit_reminders` collection ใน PocketBase sync (`ENTITIES` ไม่ครอบ)

## 4. Actionable Blueprint (พร้อมนำไปพัฒนาสprintถัดไป)

### Domain (ฝั่ง Core — `packages/core/`)
ไม่ต้องสร้างโดเมนใหม่ ใช้ของเดิม + ต่อยอดเล็กน้อย:
- เพิ่มฟังก์ชัน pure `nextReminderTimes(habit, boundary, now): string[]` ใน `reminder.ts` — คืนเวลาเตือนครั้งถัดไป โดยรวม `reminderTimes` และ (ถ้ามี) DSTO optimal time จาก `banditNudge.computeOptimalSendTime`
- เพิ่ม `ReminderState` (`enabled: boolean; snoozedUntil?: string; lastSentAt?: string; permission?: 'granted'|'denied'|'default'`) ต่อ hábit ใน memory repo (เฟสแรกเก็บใน localStorage, ไม่บังคับ schema ใหม่)
- เพิ่ม unit tests ใน `packages/core/test/reminder.test.ts` ครอบ: shouldRemind ปกติ / ที่ snoozed แล้ว / หลังผ่านเวลา optimal / reminderTime หลายค่า
- ไม่มี migration ใหม่เฟสแรก (เก็บใน localStorage); เฟสถัดไปเพิ่ม PocketBase collection `habit_reminders`

### UI (ฝั่ง Frontend — `apps/web/src/`)
- **`ReminderPermissionBanner.tsx`**: ขอสิทธิ์ `Notification.requestPermission()` ครั้งแรกที่เปิดแอป หรือเมื่อผู้ใช้ตั้ง reminder แรก (แสดงเมื่อ `permission === 'default'`), คำอธิบายสั้นๆ เป็นภาษาไทย/อังกฤษ
- **`ReminderSettingsDialog.tsx`** (ต่อจาก `HabitDetailModal` / `EditHabit`): ตั้ง `reminderTime(s)` หลายเวลา, เปิด/ปิด reminder ต่อ hábit, เลือก "ให้ระบบแนะนำเวลาจากประวัติเช็คอิน (DSTO)", ตั้ง snooze นาที
- **`SnoozeToast.tsx`**: เมื่อแตะการแจ้งเตือน → เข้าเช็คอín hábit นั้น; มีปุ่ม "Snooze 15/30/60 นาที" เก็บลง `ReminderState.snoozedUntil`
- ต่อเข้ากับ `reminders.ts`: ใช้ `nextReminderTimes` แทนเวลาคงที่, เช็ค `snoozedUntil` ก่อนส่ง, ขอ permission ผ่าน banner ก่อนเริ่ม polling
- โทนภาพอุ่น ใช้ฟอนต์ Fredoka / Nunito ตาม design system เดิม

### Backend (PocketBase — `backend/pocketbase/`)
เฟสแรก: ไม่ต้องแก้ schema (เก็บ reminder setting ใน habit record + localStorage เหมือนเดิม)
เฟสถัดไป (ถ้าต้องการซิงก์ข้ามอุปกรณ์):
- สร้าง PocketBase migration `habit_reminders` collection: `{ user_id, habit_id, reminder_times (array/json), enabled, snoozed_until, last_sent_at, permission }`
- เพิ่ม `'habit_reminders'` ให้ครอบใน `pocketbase-transport.ts` `ENTITIES` + member-scoped rule (`user = @request.auth.id`)
- QA: ยืนยัน reminder setting ซิงก์ข้ามอุปกรณ์ผ่าน PocketBase sync engine (`sync-runner.ts`)

## 5. ส่งต่อทีม (สำหรับ sprint ถัดไป)
- **Habit Manager 👔**: อนุมัติใส่ sprint backlog; 决정ว่าเฟสแรกทำเฉพาะ in-app notification (Web Notification API) หรือรอ push/Service Worker เฟสหลัง; กำหนด default snooze นาทีและจำนวน reminder สูงสุดต่อ hábit
- **Habit Frontend / UXUI 🎨**: สร้าง `ReminderPermissionBanner`, `ReminderSettingsDialog`, `SnoozeToast`; wire เข้า `Today.tsx`/`HabitDetailModal`/`EditHabit` และ `reminders.ts`
- **Habit Backend ⚙️**: ยืนยัน `ENTITIES` ครอบ habit อยู่แล้ว (ไม่ต้องแก้เฟสแรก); เฟสถัดไปสร้าง migration `habit_reminders` + member-scoped rule
- **Habit QA Test 🧪** (FYI): ยืนยัน `node --test --experimental-strip-types packages/core/test/*.test.ts` ยังผ่าน; ทดสอบ `shouldRemind` ภายใต้ snoozed/optimal-time หลายกรณี
- **Habit Gamification Lead 🎮** (FYI): พิจารณา XP โบนัสเมื่อผู้ใช้เช็คอินภายในเวลาที่ reminder แนะนำ (responsiveness bonus) ต่อยอดจาก `gamification.ts`

## 6. สิ่งที่ตรวจสอบไม่ได้ (ยังต้องข้อมูลเพิ่ม)
- พฤติกรรมจริงของ Web Notification API / Push API บน iOS Safari และ Android Chrome (ต้องทดสอบบนอุปกรณ์จริง)
- ค่า default ที่เหมาะสม: snooze กี่นาที, reminder สูงสุดกี่เวลาต่อ hábit (ต้อง Habit Manager ชี้เป็นค่าจริงก่อนสร้าง)
- การวัดผล: เปอร์เซ็นต์ผู้ใช้ที่เปิดสิทธิ์แจ้งเตือน, อัตราเช็คอินหลังแตะการแจ้งเตือน (ยังไม่มี telemetry เก็บผล)

## 7. ศัพท์เทคนิคสั้น ๆ
- **DSTO (Dynamic Send-Time Optimization):** คำนวณเวลาส่งที่เหมาะสมจากประวัติเช็คอินของผู้ใช้ (มีอยู่แล้วใน `banditNudge.ts`)
- **Snooze:** เลื่อนการแจ้งเตือนออกไปอีกชั่วคราว (เช่น 15/30/60 นาที) แทนที่จะปัดทิ้งถาวร
- **Web Notification API:** API ของเบราว์เซอร์สำหรับแสดงการแจ้งเตือน แม้แท็บไม่โฟกัส (ต้องขอสิทธิ์จากผู้ใช้ก่อน)
- **Push / Service Worker:** ส่งการแจ้งเตือนแม้แอปปิด (ต้องตั้ง Service Worker แยก, เฟสหลัง)

### Files referenced (read-only, not modified)
- `packages/core/src/reminder.ts` — `shouldRemind` (existing, tested)
- `packages/core/test/reminder.test.ts` — existing tests
- `packages/core/src/banditNudge.ts` — `computeOptimalSendTime`, `SendTimeDistribution` (existing DSTO domain, tested)
- `packages/core/src/repo.ts` — `HabitRecord.reminderTime`/`reminderTimes` (existing)
- `packages/core/src/pocketbase-transport.ts` — `ENTITIES` (no reminder entity yet)
- `apps/web/src/reminders.ts` — static polling reminder (existing)
- `apps/web/src/screens/Today.tsx` — `reminderTime` display บรรทัด 186 (existing)

**No production code was modified in this run.** All proposals are preserved in this markdown plan for Sprint backlog execution.
