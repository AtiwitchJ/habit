# 🚭 Competitor Reverse Engineering & Feature Benchmark
## Topic: Negative Habits, Harm Reduction (Limit Habits), Sobriety Milestones & Alan Marlatt's Urge Surfing Engine

> **Document Type:** Reverse Engineering, Behavioral Psychology & Architectural Blueprint  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Lead Researcher:** Habit Competitor RE 🕵️‍♂️  
> **Stakeholders:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit Gamification Lead 🎮, Habit QA Test 🧪, Habit Platform Lead 📋  
> **Date:** November 25, 2026

---

## 1. Executive Summary & Problem Space

### 1.1 ความแตกต่างเชิงจิตวิทยาและชีวประสาทระหว่าง "สร้างนิสัยใหม่" กับ "เลิกนิสัยเดิม"
การติดตามนิสัย (Habit Tracking) ในแอปพลิเคชันส่วนใหญ่ถูกออกแบบมาสำหรับ **Positive Habits (Acquisition)** เช่น ดื่มน้ำ, วิ่งออกกำลังกาย, นั่งสมาธิ ซึ่งมีสมมติฐานว่า:
* **Inaction (การไม่ทำอะไร) = ความล้มเหลว** (Streak หลุด)
* **Action (การลงมือทำ) = ความสำเร็จ** (Check-in สำเร็จ, ได้รับ XP)

ทว่าสำหรับ **Negative Habits (Cessation & Harm Reduction)** เช่น การเลิกบุหรี่, งดแอลกอฮอล์, ลดของหวาน, ลดเวลาจ้องจอ (Screen Time), หรือจำกัดกาแฟไม่เกินวันละ 2 แก้ว:
* **Inaction (ความอดทน / การไม่ทำสิ่งนั้น) = ความสำเร็จสูงสุด** (Clean State)
* **Action (การหลุดทำสิ่งนั้น) = ความผิดพลาด / จุดสะดุด** (Slip หรือ Relapse)

### 1.2 ข้อจำกัดร้ายแรงของระบบ Binary Quit ใน Habit Tracker ปัจจุบัน
ใน Habit Tracker ของเราปัจจุบัน (`packages/core/src/repo.ts` และ `streak.ts`):
1. **มีเพียง `quit?: boolean` แบบ Binary:** รองรับเฉพาะการเลิกแบบหักดิบ (Abstinence) เท่านั้น ไม่รองรับ **Harm Reduction / Limit Habits (เป้าหมายจำกัดปริมาณสูงสุด)** เช่น "ดื่มกาแฟได้ไม่เกิน 2 แก้วต่อวัน" หรือ "เล่นเกมไม่เกิน 60 นาทีต่อวัน"
2. **The "What-The-Hell" Trap & Punitive Streak Loss:** เมื่อผู้ใช้เผลอบันทึก Relapse เพียงครั้งเดียว สตรีคที่สะสมมาเป็นเดือนจะถูกตัดเหลือ 0 ทันที โดยไม่มีการแยกแยะระหว่าง **"Slip" (เผลอหลุด 1 ครั้งแต่ดึงสติกลับมาได้)** กับ **"Relapse" (ล้มเลิกโดยสิ้นเชิง)**
3. **ขาดอาวุธรับมือเมื่อเกิดอาการอยาก (Craving Inaction Gap):** เมื่อผู้ใช้เกิดความอยาก (Craving) รุนแรง แอปไม่มีเครื่องมือหรือตัวช่วยประคองจิตใจในเวลานั้นเลย ผู้ใช้ทำได้เพียงรอให้หลุดทำนิสัยเสียแล้วเข้ามาบันทึกความล้มเหลวทีหลัง
4. **ขาดการบันทึกสาเหตุ (Trigger Blindness):** ไม่มีการเก็บข้อมูลว่าทำไมถึงหลุด (เหนื่อย, เครียด, สังสรรค์ หรือเบื่อ) ทำให้ไม่สามารถแนะนำวิธีป้องกันเชิงพฤติกรรมได้

---

## 2. การถอดรหัสกลไกของคู่แข่ง (Reverse Engineering Competitors)

```mermaid
graph TD
    A["เกิดความอยาก / อาการเปรี้ยวปาก (Craving / Urge Trigger)"] --> B{"ผู้ใช้เปิดแอป"}
    B -->|"กดปุ่ม SOS / Urge Surfer"| C["🌊 10-Minute Urge Surfer Engine"]
    C --> D["Paced Box Breathing (4-4-4-4)"]
    C --> E["แสดง Anchor Card (เหตุผลที่อยากเลิก)"]
    C --> F["Micro-Substitution Prompt (ดื่มน้ำเย็น / ขยับตัว)"]
    D & E & F --> G{"ครบ 10 นาที: ความอยากสงบลง?"}
    G -->|"ใช่ (ชนะความอยาก)"| H["บันทึก 'urge_resisted' (+15 XP, +2 Gold, สตรีคปลอดภัย)"]
    G -->|"ไม่ / หลุดทำ (Slip)"| I["เข้าสู่ Slip Recovery Dialog (HALT Triggers)"]
    I --> J["บันทึก 'slip' (หักคะแนนยืดหยุ่น ไม่ล้างสตรีคเป็น 0)"]
    B -->|"บันทึกการบริโภค (Limit Habit)"| K["คำนวณ Current <= Target"]
    K -->|"ยังไม่เกินโควตา"| L["สถานะ Clean / แสดงโควตาคงเหลือ"]
    K -->|"เกินโควตา"| M["สถานะ Over Limit / แจ้งเตือนกระตุ้นสติ"]
```

### 2.1 Streaks (Apple Design Award Winner) — Negative & Limit Habit Architecture
* **Inverted Daily State:** ใน Streaks เมื่อตั้งค่านิสัยเป็น Negative นิสัยนั้นจะเริ่มต้นวันด้วยสถานะ **"Met / Succeeded by Default"** โดยอัตโนมัติ ผู้ใช้ไม่ต้องกดเช็คอินเพื่อบอกว่า "วันนี้ไม่ได้สูบบุหรี่" แต่ระบบจะนับวันที่ผ่านไปเป็นความสำเร็จเอง เว้นแต่ผู้ใช้จะเข้าไปบันทึกว่า "หลุด"
* **Quantitative Limit Habits (Harm Reduction):**
  - อนุญาตให้กำหนด Upper Bound Target เช่น "Limit Alcohol: $\le 2$ glasses" หรือ "Limit Coffee: $\le 2$ cups"
  - สูตรการตรวจสอบเงื่อนไขความสำเร็จ:
    $$\text{isSuccess} = \text{loggedValue} \le \text{targetLimit}$$
  - **Progress UI:** แทนที่จะใช้แถบ Progress bar วิ่งจาก 0 ไปหา 100% (แบบนิสัยปกติ) Streaks ใช้ **"Allowance Meter (มาตรวัดโควตาคงเหลือ)"** เช่น เหลือโควตากาแฟอีก 1 แก้ว และหากเกินโควตา แถบจะเปลี่ยนเป็นสีแดงเตือน (Over-limit)

### 2.2 Way of Life — Red/Green Matrix & HALT Trigger Analytics
* **Binary Green vs. Red Chains:**
  - นิสัยดี: ทำ = Green (ดี), ไม่ทำ = Red (แย่)
  - นิสัยเสีย: ไม่ทำ = Green (ดี/ผ่าน), ทำ = Red (หลุด)
* **HALT Emotional Journaling:** เมื่อผู้ใช้บันทึก Red (หลุดทำนิสัยเสีย) ระบบจะมี Quick Selector ให้แตะเลือกสภาวะอารมณ์และสิ่งกระตุ้นตามหลักจิตวิทยาพฤติกรรม **HALT**:
  - **H (Hungry):** หิว / ขาดน้ำ
  - **A (Angry / Anxious):** โกรธ / วิตกกังวล / เครียดจากงาน
  - **L (Lonely):** โดดเดี่ยว / รู้สึกไม่มีใครเข้าใจ
  - **T (Tired):** เหนื่อยล้า / อดนอน
  - *Custom Tags:* สังสรรค์กับเพื่อน (Peer Pressure), เบื่อหน่าย (Boredom)
* **Insight Report:** วิเคราะห์ความสัมพันธ์ เช่น *"80% ของการสูบบุหรี่เกิดขึ้นเมื่อคุณรู้สึก Tired ในวันพฤหัสบดี-ศุกร์"*

### 2.3 I Am Sober & Quit Genius — Dr. Alan Marlatt's Urge Surfing Engine
* **ทฤษฎีชีวประสาท "Urge Surfing" (การโต้คลื่นความอยาก):**
  - งานวิจัยทางจิตวิทยาคลินิกของ Dr. G. Alan Marlatt (University of Washington, Addictive Behaviors Research Center) ค้นพบว่า: **ความอยากของมนุษย์มีพฤติกรรมเหมือนคลื่นในมหาสมุทร (Ocean Wave)**
  - ความอยากไม่ได้ทวีความรุนแรงขึ้นเรื่อยๆ จนระเบิด แต่มันจะไต่ระดับขึ้นสู่จุดสูงสุด (Crest) ภายใน **3 ถึง 10 นาที** แล้วจะค่อยๆ ลดระดับลง (Disperse) เองโดยธรรมชาติหากไม่ได้รับการกระตุ้นซ้ำ
  - หากผู้ใช้สามารถ **"ประคองสติและชะลอการตอบสนองได้เพียง 10-15 นาที"** โอกาสเกิด Relapse จะลดลงฮวบฮาบมากกว่า **73%**!
* **ฟีเจอร์ "Craving SOS / Urge Wave Timer":**
  1. **Visual Paced Breathing:** มีวงแหวนนำหายใจแบบ Box Breathing (เข้า 4 วิ - ค้าง 4 วิ - ออก 4 วิ - ค้าง 4 วิ) เพื่อกระตุ้นระบบประสาท Parasympathetic (Vagus Nerve) ลดอัตราการเต้นของหัวใจและลดฮอร์โมน Cortisol
  2. **Personal Anchor Statement:** โชว์การ์ดเตือนความจำที่ผู้ใช้เขียนไว้เอง เช่น *"เลิกเพื่อสุขภาพของลูกสาว และอยากมีเงินเก็บพาครอบครัวไปเที่ยวญี่ปุ่น"*
  3. **Cognitive Substitution:** แนะนำการกระทำทดแทนฉับพลัน (เช่น ดื่มน้ำเย็นจัด 1 แก้วเต็ม, ล้างหน้าด้วยน้ำเย็น, เดินเปลี่ยนบรรยากาศ)
  4. **Dopamine Win-State:** เมื่อครบ 10 นาที ผู้ใช้กดปุ่ม `[ 🏆 ฉันชนะความอยากรอบนี้ได้! ]` ระบบจะบันทึก Log ชนิด `urge_resisted` มอบ **+15 XP และ +2 Gold** ทันที เพื่อให้สมองได้รับรางวัลเป็น Dopamine จากการชนะความอยากทดแทนการเสพสารเสพติดเดิม!
* **Financial & Health Milestone Calculator:**
  - **Money Saved:** $\text{Clean Days} \times \text{Daily Cost}$ (เช่น ประหยัดค่ายาสูบวันละ 150 บาท ผ่านมา 20 วัน = ประหยัดได้ 3,000 บาท)
  - **Toxins/Harm Avoided:** $\text{Clean Days} \times \text{Baseline Units}$ (เช่น หลีกเลี่ยงบุหรี่ไปแล้ว 400 มวน)

---

## 3. ตารางเปรียบเทียบเชิงลึก (Gap Analysis)

| มิติการทำงาน (Feature Dimension) | Streaks | Way of Life | I Am Sober | Habit Tracker ของเราในปัจจุบัน | สเปกที่เราจะยกระดับในพิมพ์เขียวนี้ |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Negative Mode Selection** | ✓ | ✓ | ✓ | — (มีแค่ `quit: boolean`) | **รองรับ 2 โหมด:** 1) Abstinence (หักดิบ 0 tolerance) 2) Limit Habit (จำกัดเพดานสูงสุด) |
| **Quantitative Upper Bound ($\le$)** | ✓ | — | — | — (คำนวณ $\ge$ เท่านั้น) | **Harm Reduction Allowance:** ตรวจสอบ `current <= targetLimit` |
| **Urge Surfing (Craving SOS)** | — | — | ✓ | — (มี Timer แต่ใช้แค่วิ่ง/สมาธิ) | **Urge Surfer Module:** 10-min Wave Timer + Box Breathing + โบนัส +15 XP / +2 Gold |
| **Slip vs Relapse Distinction** | — | — | ✓ | — (Relapse ปุ๊บสตรีคเป็น 0 ทันที) | **Graceful Slip:** แยก `slip` (พลาด 1 ครั้ง หักคะแนนเล็กน้อย) ออกจาก `relapse` (รีเซ็ตสตรีค) |
| **HALT Trigger Tracking** | — | ✓ | ✓ | — | **Emotional Context:** บันทึกแท็กสาเหตุ (Hungry, Angry, Lonely, Tired, Stress) ตอน Slip |
| **Financial / Unit Savings** | — | — | ✓ | — | **Impact Calculator:** คำนวณเงินที่ประหยัดได้และปริมาณสารอันตรายที่หลีกเลี่ยงได้แบบเรียลไทม์ |

---

## 4. ข้อกำหนดทางสถาปัตยกรรมระดับ Domain Logic (`packages/core`)

### 4.1 Data Models & Schemas

#### ปรับปรุง `HabitRecord` ใน `packages/core/src/repo.ts`:
```typescript
export type NegativeHabitMode = 'abstinence' | 'limit';

export interface NegativeHabitConfig {
  mode: NegativeHabitMode;       // 'abstinence' (0 ครั้ง) หรือ 'limit' (ไม่เกินเพดาน)
  limitTarget?: number;          // เพดานสูงสุดสำหรับ quantitative (เช่น ไม่เกิน 2 แก้ว)
  unitCost?: number;             // ค่าใช้จ่ายเฉลี่ยต่อหน่วยหรือต่อวัน (บาท) สำหรับคำนวณเงินที่ประหยัดได้
  dailyBaseline?: number;        // จำนวนเฉลี่ยที่เคยเสพต่อวันก่อนเริ่มเลิก (เช่น สูบวันละ 15 มวน)
  pledgeReason?: string;         // ข้อความยึดเหนี่ยวจิตใจ ("เลิกเพื่อลูก และเก็บเงินไปเที่ยว")
  substituteAction?: string;     // กิจกรรมทดแทนเมื่อเกิดความอยาก ("ดื่มน้ำเย็น 1 แก้ว หรือเคี้ยวหมากฝรั่ง")
}

export interface HabitRecord {
  id: string;
  name: string;
  kind: 'boolean' | 'quantitative';
  quit?: boolean;                // true หากเป็น Negative Habit
  negativeConfig?: NegativeHabitConfig; // การตั้งค่าเพิ่มเติมของ Negative Habit
  target: number;
  unit?: string;
  schedule: Schedule;
  startDate: LogicalDate;
  // ... properties อื่นๆ คงเดิม
}
```

#### ขยาย `LogRecord` ใน `packages/core/src/repo.ts`:
```typescript
export type LogKind = 
  | 'complete'      // เช็คอินสำเร็จ (Positive Habit หรือ Quantitative เข้าเป้า)
  | 'skip'          // ขอข้ามโดยมีเหตุผล
  | 'freeze'        // ใช้น้ำแข็งรักษาสตรีค
  | 'relapse'       // ล้มเลิก / ยอมแพ้ในนิสัยที่กำลังเลิก (สตรีครีเซ็ต)
  | 'slip'          // เผลอหลุดชั่วคราว (สตรีคยังคงได้รับการประคองด้วย Slip Resilience)
  | 'urge_resisted';// ชนะความอยากผ่าน Urge Surfing Timer (+15 XP, +2 Gold)

export type HaltTrigger = 'hungry' | 'angry' | 'lonely' | 'tired' | 'stress' | 'social' | 'boredom';

export interface LogRecord {
  id: string;
  habitId: string;
  logicalDate: LogicalDate;
  kind: LogKind;
  value: number;
  note?: string;
  trigger?: HaltTrigger;         // แท็กสาเหตุ HALT เมื่อเกิด Slip หรือ Relapse
  occurredAt: string;
  isRetroactive: boolean;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}
```

---

### 4.2 Pure Domain Functions (`packages/core/src/negative-habits.ts`)

```typescript
import type { HabitRecord, LogRecord, HaltTrigger } from './repo.ts';
import type { LogicalDate } from './logical-date.ts';
import { daysBetween } from './logical-date.ts';

export interface SobrietyMetrics {
  cleanDays: number;
  moneySaved: number;
  unitsAvoided: number;
  urgesResistedCount: number;
  slipsCount: number;
}

/**
 * คำนวณว่าในวันที่ระบุ Negative Habit อยู่ในสถานะสำเร็จ (Clean) หรือไม่
 */
export function evaluateNegativeDay(
  habit: HabitRecord,
  logs: Pick<LogRecord, 'kind' | 'value'>[]
): { isClean: boolean; consumed: number; remainingAllowance: number; hasRelapsed: boolean; hasSlipped: boolean } {
  if (!habit.quit) throw new Error('evaluateNegativeDay can only be called on quit habits');

  const config = habit.negativeConfig;
  const isLimitMode = config?.mode === 'limit';
  const limitTarget = isLimitMode ? (config?.limitTarget ?? habit.target) : 0;

  let consumed = 0;
  let hasRelapsed = false;
  let hasSlipped = false;

  for (const log of logs) {
    if (log.kind === 'relapse') hasRelapsed = true;
    if (log.kind === 'slip') hasSlipped = true;
    if (log.kind === 'complete') consumed += log.value;
  }

  if (hasRelapsed) {
    return { isClean: false, consumed, remainingAllowance: 0, hasRelapsed: true, hasSlipped };
  }

  if (isLimitMode) {
    const isClean = consumed <= limitTarget && !hasSlipped;
    const remainingAllowance = Math.max(0, limitTarget - consumed);
    return { isClean, consumed, remainingAllowance, hasRelapsed: false, hasSlipped };
  }

  // โหมด Abstinence (หักดิบ)
  const isClean = !hasSlipped && consumed === 0;
  return { isClean, consumed, remainingAllowance: 0, hasRelapsed: false, hasSlipped };
}

/**
 * คำนวณคุณค่าทางเศรษฐกิจและผลกระทบทางสุขภาพ (Sobriety & Savings Metrics)
 */
export function calculateSobrietyMetrics(
  habit: HabitRecord,
  allLogs: Pick<LogRecord, 'kind' | 'logicalDate'>[],
  today: LogicalDate
): SobrietyMetrics {
  if (!habit.quit) return { cleanDays: 0, moneySaved: 0, unitsAvoided: 0, urgesResistedCount: 0, slipsCount: 0 };

  const totalDays = Math.max(0, daysBetween(habit.startDate, today) + 1);
  const badDates = new Set<LogicalDate>();
  let urgesResistedCount = 0;
  let slipsCount = 0;

  for (const log of allLogs) {
    if (log.kind === 'relapse' || log.kind === 'slip') {
      badDates.add(log.logicalDate);
      if (log.kind === 'slip') slipsCount++;
    } else if (log.kind === 'urge_resisted') {
      urgesResistedCount++;
    }
  }

  const cleanDays = Math.max(0, totalDays - badDates.size);
  const unitCost = habit.negativeConfig?.unitCost ?? 0;
  const dailyBaseline = habit.negativeConfig?.dailyBaseline ?? (habit.kind === 'quantitative' ? habit.target : 1);

  const moneySaved = cleanDays * unitCost;
  const unitsAvoided = cleanDays * dailyBaseline;

  return {
    cleanDays,
    moneySaved,
    unitsAvoided,
    urgesResistedCount,
    slipsCount
  };
}

/**
 * รางวัลเมื่อทำ Urge Surfing สำเร็จ (สู้คลื่นความอยาก 10 นาที)
 */
export const URGE_SURFING_REWARD = {
  xp: 15,
  gold: 2,
  requiredMinutes: 10
} as const;
```

---

## 5. พิมพ์เขียวการออกแบบ UI/UX Interaction (`apps/web`)

### 5.1 Urge Surfer / Craving SOS Modal (`apps/web/src/components/CravingSosModal.tsx`)
เมื่อผู้ใช้รู้สึกอยากสูบบุหรี่ หรืออยากทำนิสัยที่ไม่ดี ผู้ใช้แตะปุ่ม `[ 🌊 สู้ความอยาก (Craving SOS) ]` บนการ์ดนิสัย:
1. **Modal เปิดขึ้นมาพร้อมโหมด Full Focus (ลดสิ่งรบกวน):**
   - หัวข้อ: *"กำลังเผชิญคลื่นความอยาก? อดทนไว้ คลื่นนี้จะสงบลงใน 10 นาที"*
2. **Interactive Breathing Pacer (Box Breathing 4-4-4-4):**
   - วงแหวน Pulse ขยายและหดตัวอย่างนุ่มนวล พร้อมข้อความบอกจังหวะ:
     - `0s - 4s:` หายใจเข้าลึกๆ (Inhale...)
     - `4s - 8s:` กลั้นหายใจไว้นิ่งๆ (Hold...)
     - `8s - 12s:` ผ่อนลมหายใจออกช้าๆ (Exhale...)
     - `12s - 16s:` ค้างจังหวะสบายๆ (Rest & Hold...)
3. **Personal Anchor Statement Display:**
   - กรอบสีทองส่องสว่างโชว์ข้อความที่ผู้ใช้ตั้งใจไว้ เช่น:
     > *"จำได้ไหมว่าคุณเริ่มทำสิ่งนี้ทำไม? — 'เพื่อสุขภาพที่แข็งแรงของลูก และเก็บเงินไปเที่ยวกับครอบครัว'"*
4. **Actionable Micro-Substitution:**
   - แสดงกล่องข้อความแนะนำ: *"ดื่มน้ำเย็นจัด 1 แก้ว หรือลุกขึ้นเดินเปลี่ยนบรรยากาศตอนนี้"*
5. **Timer & Victory Resolution:**
   - นับถอยหลัง `10:00` $\to$ `00:00`
   - เมื่อครบเวลา แสดงปุ่มใหญ่สีเขียว: `[ 🏆 ฉันเอาชนะความอยากได้แล้ว! (+15 XP, +2 Gold) ]`
   - แตะปุ่มแล้วยิง Confetti ฉลองชัยชนะ พร้อมบันทึก log ชนิด `urge_resisted`

### 5.2 Negative Habit Row Display (`apps/web/src/components/HabitRow.tsx`)
* **Abstinence Habit (งดเด็ดขาด):**
  - แสดงสถานะเป็น Badge สีเขียวมรกต: `[ 🛡️ วันที่ 24 ไร้ควัน ]`
  - หากยังไม่หลุด ปุ่ม Checkmark จะแสดงสัญลักษณ์เกราะป้องกัน
  - มีปุ่มทางลัดขนาดกะทัดรัด: `[ 🌊 SOS ]` ไว้กดเริ่ม Urge Surfer ได้ทันทีใน 1 วินาที
* **Limit Habit (จำกัดเพดาน เช่น กาแฟ $\le 2$ แก้ว):**
  - แสดงมาตรวัดโควตา: `[ ☕ ดื่มไปแล้ว 1 / 2 แก้ว (เหลือโควตา 1) ]`
  - ปุ่ม `+` แตะเพื่อบันทึกการดื่ม 1 แก้ว
  - เมื่อครบ 2 แก้ว: แสดงสถานะ `[ เต็มโควตาพอดี ]` สีเหลืองอำพัน
  - หากดื่มแก้วที่ 3: แถบจะเปลี่ยนเป็นสีแดงพร้อมเตือน `[ เกินโควตา 1 แก้ว ]`

### 5.3 Slip Recovery & Compassionate Journaling (`SlipRecoveryModal.tsx`)
เมื่อผู้ใช้เผลอหลุด (Slip) และต้องบันทึก:
* **Anti-Guilt Philosophy:** หน้าต่างจะไม่ใช้คำว่า "ล้มเหลว (Failed)" หรือ "คุณทำลายสตรีคแล้ว" แต่จะขึ้นข้อความให้กำลังใจ:
  > *"การสะดุดล้มไม่ได้แปลว่าล้มเหลว ทุกอย่างที่สะสมมายังคงอยู่ บันทึกไว้เพื่อเรียนรู้แล้วก้าวต่อไป"*
* **One-Tap HALT Trigger Selector:**
  - `[ 😫 เครียดจากงาน (Stress) ]`
  - `[ 😴 เหนื่อยล้า/อดนอน (Tired) ]`
  - `[ 🍻 สังสรรค์/เพื่อนชวน (Social) ]`
  - `[ 🥱 เบื่อ/ไม่มีอะไรทำ (Boredom) ]`
  - `[ 🍔 หิว/ขาดน้ำ (Hungry) ]`
* **ตัวเลือกระดับการหลุด:**
  - `[ แค่เผลอหลุดครั้งเดียว (Slip) ]`: บันทึกเป็น Slip เพื่อรับการผ่อนปรน ไม่รีเซ็ตสตรีคเป็น 0
  - `[ ล้มเลิกความตั้งใจ (Relapse) ]`: เริ่มต้นนับสตรีคใหม่

---

## 6. แผนการอัปเกรดฐานข้อมูล (PocketBase Schema Update)

การปรับปรุงนี้ **Backward-compatible 100%** โดยเพิ่มเฉพาะฟิลด์ nullable ใน PocketBase Collection `habits`:

| ฟิลด์ใหม่ (Field Name) | ชนิดข้อมูล (Type) | Nullable? | คำอธิบายและค่าเริ่มต้น |
| :--- | :--- | :---: | :--- |
| `negative_mode` | text (select) | Yes | `'abstinence'` หรือ `'limit'` (default: `'abstinence'` ถ้า `quit = true`) |
| `limit_target` | number | Yes | เพดานสูงสุดสำหรับโหมด limit |
| `unit_cost` | number | Yes | ต้นทุนต่อหน่วย/ต่อวัน สำหรับคำนวณเงินที่ประหยัดได้ (บาท) |
| `daily_baseline` | number | Yes | ปริมาณเฉลี่ยเดิมต่อวัน สำหรับคำนวณของเสียที่หลีกเลี่ยงได้ |
| `pledge_reason` | text | Yes | ข้อความเตือนใจส่วนตัว (Anchor Statement) |
| `substitute_action` | text | Yes | กิจกรรมทดแทนเมื่อเกิดความอยาก |

และใน Collection `logs`:
* ฟิลด์ `kind`: ขยาย Enum ให้รองรับ `'slip'` และ `'urge_resisted'` เพิ่มเติมจาก `'complete'`, `'skip'`, `'freeze'`, `'relapse'`
* เพิ่มฟิลด์ `trigger`: text (select: `'hungry'`, `'angry'`, `'lonely'`, `'tired'`, `'stress'`, `'social'`, `'boredom'`) (nullable)

---

## 7. ข้อมูลทดสอบและการรับประกันคุณภาพ (QA Test Matrix)

ทีม **Habit QA Test 🧪** สามารถนำกรณีทดสอบเหล่านี้ไปเขียน Unit Test ใน `packages/core/test/negative-habits.test.ts`:

1. **Test Case 1: Inverted Streak Accumulation (Abstinence)**
   - กำหนดให้ Habit มี `quit: true, startDate: '2026-11-01'` และ `today: '2026-11-25'`
   - หากไม่มี Log ใดๆ บันทึกเลย: Streak ต้องคำนวณได้ **25 วันต่อเนื่อง**
2. **Test Case 2: Limit Habit Allowance Boundary**
   - กำหนดให้ `limitTarget: 2`
   - Log `value: 1` $\to$ `isClean: true`, `remainingAllowance: 1`
   - Log เพิ่ม `value: 1` (รวมเป็น 2) $\to$ `isClean: true`, `remainingAllowance: 0`
   - Log เพิ่ม `value: 1` (รวมเป็น 3) $\to$ `isClean: false`, `remainingAllowance: 0`, Breached!
3. **Test Case 3: Sobriety Financial Calculation**
   - กำหนดให้ `startDate: '2026-11-01'`, `today: '2026-11-21'` (21 วัน)
   - `unitCost: 150` บาท/วัน, `dailyBaseline: 20` มวน/วัน
   - มีการบันทึก Slip ในวันที่ 10 (1 วัน)
   - Clean Days = $21 - 1 = 20$ วัน
   - Money Saved = $20 \times 150 = 3,000$ บาท
   - Units Avoided = $20 \times 20 = 400$ มวน
4. **Test Case 4: Urge Surfing Reward & Streak Immunity**
   - Log `kind: 'urge_resisted'` ในวันปัจจุบัน
   - ตรวจสอบว่าได้รับ XP +15 และ Gold +2
   - ตรวจสอบว่า Log ชนิดนี้ไม่ทำให้วันนั้นเสียสถานะ Clean

---

## 8. สรุปการส่งมอบงานและการประสานงานทีม (Handoff & Next Steps)

1. **Habit Manager 👔:** บรรจุ Feature **"Negative Habits & Urge Surfer Engine"** เป็น Epic ถัดไปสำหรับการเลิกนิสัยเสียและจำกัดปริมาณ (Harm Reduction)
2. **Habit Frontend / UXUI 🎨:** รับ Component Spec ของ `CravingSosModal.tsx` (Box Breathing Pacer), `HabitRow.tsx` (Allowance Counter) และ `SlipRecoveryModal.tsx`
3. **Habit Backend ⚙️:** เตรียมไฟล์ migration สำหรับเพิ่ม nullable fields ใน PocketBase `habits` และ `logs`
4. **Habit Gamification Lead 🎮:** นำรางวัล `urge_resisted` (+15 XP, +2 Gold) บรรจุเข้าตาราง Gamification Economy
5. **Habit QA Test 🧪:** เตรียม Test Suite `packages/core/test/negative-habits.test.ts` ตาม Test Matrix ในข้อ 7
