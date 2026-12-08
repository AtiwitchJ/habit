# Blueprint: Onboarding Ritual / Psychographic Intake Journey (สไตล์ Fabulous)

**วันที่รอบสำรวจ:** 2026-12-05 (17:00 GMT+07) — Routine: Hourly Competitor Scouting & Feature Benchmark Loop
**หัวข้อรอบนี้:** Onboarding Ritual & First-Habit Ceremony (ขั้นตอนถนัดมือสำหรับผู้ใช้ใหม่ ตั้งแต่เปิดแอปครั้งแรกจนเช็คอินนิสัยแรกสำเร็จ)
**คู่แข่งอ้างอิง:** Fabulous (journey หลายสัปดาห์, onboarding psychographic, "ทำไมฉันถึงทำนี้", sunk-cost, personalization), Habitica (avatar/quest onboarding), Streaks (เพิ่มนิสัยแรกแล้วตั้งเป้ารายวันทันที)
**ส่งต่อ:** Habit Manager 👔, Habit Frontend/UXUI 🎨, Habit Backend ⚙️ (รอประเมินเวลาทำในรอบถัดไป)

---

## 1. Mechanism / User Journey / UX-UI / Data Model ของคู่แข่ง

### Fabulous (จุดเด่นหลักของรอบนี้)
- **Onboarding ยาวหลายจอ:** ถามเวลาตื่นนอน, โครโนไทป์, เป้าหมายหลัก, สาเหตุที่เคยล้มเหลว, คำมั่นสัญญา (vow signature) ก่อนปลดนิสัยแรก
- **ปลดทีละขั้น (progressive disclosure):** วันแรกให้ทำนิสัยเดียว เช่น "ดื่มน้ำเมื่อตื่นนอน" มี tooltip "ทำไมฉันถึงทำนี้" ทุกขั้น
- **สร้างต้นทุนจม (sunk cost):** ผู้ใช้กรอกข้อมูลเยอะแล้วไม่อยากทิ้งกลางทาง → retention วันแรกสูง
- **เสียงคำอวยพร / journaling / การหายใจนำการผ่อนคลาย** สร้างอารมณ์เชิงบวกก่อนเข้าใช้จริง
- **ข้อเสีย:** onboarding ยาวเกินไปทำให้ผู้ใช้บางส่วนทิ้งก่อนถึงหน้าแดชบอร์ด

### Streaks / Habitica
- Streaks: เพิ่มนิสัยแรกแล้วตั้งเป้ารายวัน + ปฏิทินขีดเส้นทันที (แรงเสียดทานต่ำ แต่ขาด personalization)
- Habitica: สร้างตัวละคร + เควสต์แรกก่อนใช้งานจริง (gamified onboarding)

---

## 2. สถานะปัจจุบันของเรา → Gap Analysis

| มิติ | สถานะเรา (packages/core + apps/web) | ช่องว่าง vs คู่แข่ง |
|---|---|---|
| **โดเมนโลจิก onboarding** | `journey.ts` มีครบ: psychographic archetypes (5 แบบ), chronotype, primary goal, diagnostic answers, journey chapter/node, epistolary letter, daily bite lesson, identity vote, cognitive load (Sweller), journey progress, vow signature | **มีแล้วใน core** แต่ยังไม่ถูกเปิดเผยใน UI |
| **Starter packs** | `starter-packs.ts` (3 ชุด: morning, office syndrome, weight loss) + `resolveStarterPackHabits()` + `StarterPackPicker` | มีแล้ว แต่ยังไม่ถูกเชื่อมเป็นขั้นตอนถนัดมือ |
| **Gamification / streak / badge** | `gamification.ts`, `streak.ts`, `badge.ts`, `freeze.ts` ครบถ้วน ทดสอบ 729/729 ผ่าน | นำหน้าคู่แข่งแล้ว |
| **UI onboarding wizard** | **ยังไม่มี** ผู้ใช้ใหม่ถูกทิ้งที่หน้า `Today` ว่างเปล่า มีแค่ `"+ เพิ่มนิสัยข้อแรกของคุณ"` (Today.tsx:1867) `journey.ts` ยังไม่ถูกเรียกจากเว็บแอป | **ช่องว่างหลัก** |
| **First-habit ceremony** | ไม่มีการบังคับ/ชวนตั้งนิสัยแรก + เวลาเตือนแรก + เช็คอินครั้งแรกในวันแรก | เสียโอกาสสร้าง moment แรกและต้นทุนจมเหมือน Fabulous |

**สรุปช่องว่าง:** โดเมนโลจิก onboarding ของเรา **นำหน้า** Fabulous แล้ว (มี psychographic classification + starter packs ภาษาไทย) แต่ **UI wizard ยังไม่ถูกเปิดเผย** ผู้ใช้ใหม่สูญเสีย moment แรกในการตั้งนิสัยและสร้างต้นทุนจม → แนะนำให้สร้าง OnboardingWizard ที่ย่อขั้นตอนให้สั้นกว่า Fabulous (กัน drop-off) แต่เก็บ psychographic + vow signature ไว้ (personalization สูง แรงเสียดทานต่ำ)

---

## 3. Actionable Blueprint

### 3.1 โดเมนโลจิก — ไฟล์ใหม่ `packages/core/src/onboarding.ts` (หรือขยาย journey.ts)

```ts
export type OnboardingStep =
  | 'welcome' | 'diagnostic' | 'pack' | 'firstHabit' | 'reminder' | 'vow' | 'done';

export interface OnboardingState {
  userId: string;
  step: OnboardingStep;
  archetype?: PsychographicArchetype;   // from journey.ts
  primaryGoal?: PrimaryGoal;
  chronotype?: Chronotype;
  journeyId?: string;
  selectedPackId?: string;
  firstHabitId?: string;
  firstReminderTime?: string;           // 'HH:mm'
  vowSignatureDataUri?: string;
  startedAt: string;                    // ISO-8601
  completedAt?: string;
  deletedAt?: string | null;            // tombstone
}

export function startOnboarding(userId: string): OnboardingState;
export function saveDiagnostic(state, answers: DiagnosticAnswers): { state: OnboardingState; profile: PsychographicProfile }; // reuse classifyPsychographicProfile
export function selectPack(state, packId: string): OnboardingState;
export function createFirstHabit(state, pack): { habits: NewHabit[]; firstHabitId: string }; // reuse resolveStarterPackHabits
export function setFirstReminder(state, time: string): OnboardingState;
export function completeOnboarding(state): OnboardingState; // step = 'done', completedAt = now
export function isOnboardingComplete(state: OnboardingState | null): boolean;
```

- ผสานกับ `resolveStarterPackHabits` (localization.ts) และ `createInitialJourneyProgress` (journey.ts)
- `OnboardingState` ใช้ tombstone (`deletedAt`) ตามกฎการลบของโปรเจกต์

### 3.2 UI — `apps/web`: `OnboardingWizard` screen (7 ขั้น, ย่อจาก Fabulous)

1. **ยินดีต้อนรับ** — คำชี้แจงสั้น ๆ, ชื่อผู้ใช้ (optional)
2. **วินิจฉัย psychographic** — เป้าหมายหลัก, โครโนไทป์, สาเหตุเคยล้มเหลว, เวลาทุ่มเทต่อวัน (reuse `DiagnosticAnswers`)
3. **เลือก starter pack** — reuse `StarterPackPicker` ที่มีอยู่แล้ว
4. **ยืนยันนิสัยแรก** — โชว์นิสัยแรก 1 อันที่ pre-filled แก้ไขได้, ตั้งเป็น `firstHabitId`
5. **ตั้งเวลาเตือนแรก** — `firstReminderTime` (HH:mm), reuse `ReminderSettingsDialog`
6. **ลงนามคำมั่นสัญญา (vow)** — ข้อความคำมั่น, optional signature canvas (reuse `vowSignatureDataUri`)
7. **เสร็จสิ้น** — `OnboardingCompleteToast`, ชวนเช็คอินนิสัยแรกทันที (`FirstCheckInCelebration`)

**Entry point:** `App.tsx` render `OnboardingWizard` เมื่อ `habits.length === 0 && !isOnboardingComplete(onboardingState)` แทนที่จะไปตรง `Today` เลย; หลังเสร็จ redirect ไป `Today` และโชว์ celebration

**ตัวชี้วัด:** สัดส่วนผู้ใช้ที่ผ่าน onboarding แล้วเช็คอินครั้งแรกภายใน 24 ชม. (telemetry ปassive telemetry hub ที่มีอยู่แล้ว)

### 3.3 Backend — PocketBase

- เพิ่ม `onboarding` เข้า `ENTITIES` ของ `pocketbase-transport.ts` (entity ใหม่แยกจาก habits) หรือเก็บใน `records.data` ของ habits ถ้าต้องการลด migration
- หากแยก collection: เพิ่ม `pb_migrations` สำหรับ `onboarding` collection (id, userId, step, archetype, primaryGoal, chronotype, journeyId, selectedPackId, firstHabitId, firstReminderTime, vowSignatureDataUri, startedAt, completedAt, deletedAt, createdAt, updatedAt)
- validation: step, archetype, journeyId, firstHabitId, vowSignatureDataUri เป็น string ที่ถูกต้อง; tombstone-safe ตาม LWW sync

---

## 4. โอกาสสร้างจุดเด่นเหนือคู่แข่ง

- เรามี `journey.ts` (psychographic onboarding) ที่ Fabulous ไม่เปิดให้นักพัฒนาภายนอก และมี starter packs ภาษาไทยแล้ว → ผสานเป็น **"onboarding ภาษาไทยถนัดมือ"** ที่คู่แข่งต่างชาติทำไม่ได้
- onboarding สั้นกว่า Fabulous (กันคนทิ้งกลางทาง) แต่มี psychographic classification + vow signature → personalization สูงแต่แรงเสียดทานต่ำ

---

## 5. สิ่งที่ยังตรวจสอบไม่ได้

- พฤติกรรมจริงบนมือถือ / PWA (ยังเป็นเว็บในแอป)
- Conversion จริงของ onboarding (ต้องมี telemetry event + ฟีเจอร์เปิดใช้จริง)
- คำตอบจากทีมทั้ง 3 (ส่งแล้ว expectsReply true — รอประเมินเวลาทำ)
- การ build web app จริง (ยังไม่ได้รัน `bun run --cwd apps/web build` ในรอบนี้)

---

**เอกสารนี้ไม่ได้แก้ไขโค้ดprod** เป็นเอกสารเสนอแนะเพื่อนำเข้าสprint backlog ถัดไป หลัง Habit Manager 👔 อนุมัติแล้วค่อยให้ Frontend/Backend ลงมือเขียนโค้ดและทดสอบจริง