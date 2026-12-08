# 📋 Sprint Plan — ต่อยอดโดเมน Behavioral Nudges (Contextual Bandit) สู่หน้า UI ของ Today

> **Document Type:** Actionable Blueprint (UI integration + team handoff)  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Lead Researcher:** Habit Competitor RE 🕵️‍♂️  
> **Stakeholders:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit QA Test 🧪, Habit Gamification Lead 🎮  
> **Date:** 2026-12-03 (17:00 BKK / GMT+07:00)  
> **Topic:** Habit Stacking & Behavioral Nudges → โฟกัสที่ **Behavioral Nudges** (habit stacking DAG มี UI แล้ว)  
> **Status:** Ready for Sprint backlog  
> **Source re-spec (do not duplicate):** `docs/bandit-nudging-send-time-optimization-re-spec.md` (Nov 26, 2026, Sprint 24, core domain already verified)

---

## 1. Executive Summary (สั้น ๆ)

โดเมนเย็น `packages/core/src/banditNudge.ts` เสร็จสมบูรณ์และทดสอบผ่านแล้ว (ทั้งโปรเจกต์ 714/714, banditNudge.test.ts ผ่าน) ประกอบด้วย:
- LinUCB contextual bandit เลือกกรอบจิตวิทยา (loss aversion / identity affirmation / micro dare / playful humor / WOOP if-then)
- Dynamic Send-Time Optimization (DSTO) หาเวลาเหมาะสมจากประวัติเช็คอิน
- Fatigue ledger + strategic silence กันการแจ้งเตือนถี่เกินไป (anti-habituation)
- `generateNudgeCopy()` ข้อความภาษาไทย_localized_ ทั้ง 5 แขน

**ช่องว่างที่แท้จริง:** ยังไม่มีคอมโพเนนต์ UI ฝั่งเว็บเลย ค้นหา `*Bandit*` / `*Nudge*` ใน `apps/web/src/components` ไม่พบแม้ไฟล์เดียว และ `Today.tsx` / `App.tsx` ไม่ได้นำเข้า `banditNudge` แม้แต่บรรทัดเดียว ผู้ใช้จึงยังมองไม่เห็นนัดจีบ, ระดับความเหนื่อยล้า (fatigue), strategic silence, หรือประสิทธิภาพของแต่ละแขน

คู่แข่งที่ใช้นัดจีบบริบทเป็นตัวรักษาผู้ใช้หลัก: **Duolingo** (bandit push, >55% DAU retention จาก bandit ตามเอกสาร KDD), **Fabulous** (implementation intention + copy rotation), **Headspace** (strategic silence), **Streaks / TickTick** (static alarm + geofence)

---

## 2. Competitor Benchmark (ตารางเปรียบเทียบ)

| Dimension | Habitica | Streaks | Loop Habit Tracker | Fabulous | Duolingo (bandit ref) | **Habit Tracker เรา (ปัจจุบัน)** |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| Notification scheduling | Static alarm | Static alarm | Static alarm | Scripted journey | **DSTO empirical window** | Static reminder time only (`reminders.ts`) |
| Copy adaptation | Generic | Generic | Generic | Preset journey | **LinUCB bandit per user** | None (static `${icon} ${name}`) |
| Exploration / learning | None | None | None | None | **On-device ridge regression** | None |
| Anti-habituation protection | None | None | None | None | **Fatigue ledger + strategic silence** | None |
| Psychological framing variety | 1 | 1 | 1 | 2 | **5 frames** | 0 (no nudge UI) |
| WOOP / if-then integration | None | None | None | Static text | **Dynamic if-then override** | `woopContingency.ts` core only, no nudge UI |
| Privacy / local-first | Cloud DB | Local only | Local only | Cloud server | Cloud | **Pure TS local-first + offline** ✓ |

---

## 3. Gap Analysis vs สถานะปัจจุบันของเรา

| Feature Component | Current state (`packages/core` + `apps/web`) | Target (this sprint) | Gap severity |
|:---|:---|:---|:---|
| Bandit domain logic | ✅ `banditNudge.ts` complete + tested | Keep as-is (pure, no I/O) | — |
| Fatigue & strategic silence display | ❌ No UI | `StrategicSilenceIndicator` badge | 🔴 HIGH |
| Nudge preview / simulation | ❌ No UI | `SmartNudgeBanner` in Today | 🔴 HIGH |
| DSTO send-time heatmap | ❌ No UI | `SendTimeHeatmap` (24-hr distribution) | 🟡 MEDIUM |
| Nudge feedback loop (dismissed/converted) | ❌ Not wired | `updateBanditArm` on user action | 🔴 HIGH |
| Web/push dispatch per DSTO schedule | ❌ `reminders.ts` is static time match only | Connect Notification API / Service Worker | 🟡 MEDIUM |
| Cross-device bandit state sync | ❌ No PocketBase collection | `bandit_nudge_states` migration (already spec'd in re-spec §5.3) | 🟡 MEDIUM |

---

## 4. Actionable Blueprint — UI Component Spec (`apps/web/src/components/nudge/`)

สร้างโฟลเดอร์ใหม่ `apps/web/src/components/nudge/` ประกอบด้วย 3 คอมโพเนนต์ (ตรงจาก re-spec §5.4 ที่ยังไม่ถูกสร้างจริง):

### 4.1 `StrategicSilenceIndicator.tsx`
- แสดง badge เบาๆ บนการ์ดนิสัยเมื่ออยู่ในโหมด strategic recovery (fatigue >= threshold)
- ข้อความ: `"พักการแจ้งเตือนชั่วคราวเพื่อฟื้นฟูสมาธิ (Sensory Restoring)"`
- รับ props: `fatigue`, `fatigueThreshold`, `isStrategicSilence`
- Wire: แสดงใน `Today.tsx` แถบ `การดูแลสตรีค` ถัดจาก `ShieldIndicator`

### 4.2 `SmartNudgeBanner.tsx`
- In-app banner แสดงตัวอย่างนัดจีบที่ bandit เลือก (copy, archetype, UCB score)
- รับ props: `habit`, `streak`, `selectedArm`, `copy`, `ucbScore`, `onDismiss`, `onAct` (ดำเนินการตามนัดจีบ เช่น เช็คอินด่วน / สnoopze / ข้าม)
- Wire: แสดงใต้ `GraceBanner` / เหนือรายการนิสัยใน `Today.tsx` เมื่อ `!isStrategicSilence`

### 4.3 `SendTimeHeatmap.tsx` (optional, medium priority)
- Heatmap 24 ชั่วโมงแสดงการกระจายเช็คอินจริงของผู้ใช้และหน้าต่าง DSTO ที่คำนวณได้
- รับ props: `hourlyBuckets` (จาก `SendTimeDistribution`), `optimalHour`, `optimalMinute`
- Wire: เปิดจากหน้า Statistcs หรือการตั้งค่านัดจีบ

---

## 5. Domain Logic Contract (โค้ดที่เรียกใช้จาก `packages/core`)

ไม่ต้องสร้างโดเมนใหม่ เรียกฟังก์ชันที่มีอยู่แล้วใน `@habit/core/banditNudge`:

```ts
import {
  initializeBanditModel,
  initializeFatigueLedger,
  initializeSendTimeDistribution,
  extractNudgeContext,
  selectNudgeArm,
  updateBanditArm,
  calculateNudgeReward,
  updateFatigueLedger,
  computeOptimalSendTime,
  recordCheckinTimestamp,
  generateNudgeCopy,
  type NudgeDecision,
  type FeedbackAction,
} from '@habit/core/banditNudge';
```

Flow แนะนำใน `Today.tsx`:
1. โหลดโมเดล bandit / fatigue / send-time distribution จาก storage (หรือ start default)
2. เมื่อถึงเวลานัดจีบ: `extractNudgeContext({streak, currentHour, typicalHour, isWeekend, fatigue, recentCtr, friction})` → `selectNudgeArm(...)` → ได้ `NudgeDecision`
3. แสดง `SmartNudgeBanner` ด้วย `decision.copy`, `decision.selectedArm`, `decision.ucbScore`
4. เมื่อผู้ใช้โต้ตอบ: `updateFatigueLedger(ledger, action, now)` + `updateBanditArm(model, arm, context, reward)` โดย `reward` จาก `calculateNudgeReward({action: 'converted_fast'|'converted_late'|'dismissed'|'unsubscribed_or_muted'})`
5. บันทึกโมเดลกลับลง storage ตอนปิดแอป / เปลี่ยนหน้า

---

## 6. Data Schema (PocketBase — ตามที่ re-spec §5.3 วางไว้แล้ว, ยังไม่ได้สร้าง migration)

Collection `bandit_nudge_states`:

```json
{
  "name": "bandit_nudge_states",
  "type": "base",
  "schema": [
    { "name": "user_id", "type": "relation", "required": true },
    { "name": "habit_id", "type": "relation", "required": true },
    { "name": "arm_weights_json", "type": "json", "required": true },
    { "name": "fatigue_index", "type": "number", "required": true },
    { "name": "hourly_buckets_json", "type": "json", "required": true },
    { "name": "strategic_silence_until", "type": "date", "required": false },
    { "name": "last_feedback_at", "type": "date", "required": false }
  ]
}
```

หมายเหตุ: โดเมนเย็นคำนวณในหน่วยความจำ (client-side) แล้วค่อย persist น้ำหนัก bandit + fatigue ลง collection นี้เพื่อซิงก์ข้ามอุปกรณ์ผ่าน PocketBase sync engine ที่มีอยู่แล้ว (`sync-runner.ts`, `pocketbase-transport.ts`)

---

## 7. Team Handoff (ส่งต่อทีมสำหรับ Sprint ถัดไป)

### 👔 Habit Manager 👔 (Product & Sprint Prioritization)
- จัดวางงานนี้ใน Sprint ถัดไป เป็นงานต่อเนื่องจาก Sprint 24 (bandit domain) → ตอนนี้คือ "นำ UI ขึ้นจริง"
- กำหนดค่า default: `fatigueThreshold = 0.75`, `maxNudgesPerDay = 3`, cooldown stratégique silence 48 ชั่วโมง (อ้างอิง re-spec)
- ตัดสินใจว่าแสดงนัดจีบเฉพาะในแอป (in-app) หรือส่ง push จริงผ่าน Web Notification API

### 🎨 Habit Frontend / UXUI 🎨
- สร้าง `apps/web/src/components/nudge/` 3 คอมโพเนนต์ตาม §4
- Wire เข้า `Today.tsx` (แสดง `StrategicSilenceIndicator`, `SmartNudgeBanner`) และ `App.tsx` (เริ่มโหลดโมเดล bandit ตอนแอปเปิด)
- เชื่อม Web Notification API (`Notification.requestPermission`) ให้ส่งนัดจีบตามตาราง DSTO (`computeOptimalSendTime`)
- คงโทนภาพอุ่น ใช้ฟอนต์ Fredoka / Nunito ตาม design system เดิม

### ⚙️ Habit Backend ⚙️
- สร้าง PocketBase migration `bandit_nudge_states` ตาม §6 (อ้างอิง `pb_migrations/` รูปแบบเดิม)
- ยืนยันว่า sync engine (`sync-runner.ts`) ครอบคลุม entity `bandit_nudge_states` หรือเพิ่มเป็น `SyncEntity` ใหม่ หากต้องการซิงก์น้ำหนัก bandit ข้ามอุปกรณ์

### 🧪 Habit QA Test 🧪 (FYI)
- ยืนยัน `node --test --experimental-strip-types packages/core/test/*.test.ts` ยังคงผ่าน 714/714 หลังเชื่อม UI
- ทดสอบ strategic silence กดทำให้ fatigue >= threshold แล้วนัดจีบหายจริง
- ทดสอบ bandit feedback: dismissed ซ้ำ ๆ ทำให้ fatigue เพิ่มขึ้นและ strategic silence ทำงาน

### 🎮 Habit Gamification Lead 🎮 (FYI)
- พิจารณาให้ XP โบนัสเมื่อผู้ใช้เช็คอินภายในเวลาที่นัดจีบแนะนำ (responsiveness bonus) ต่อยอดจาก `gamification.ts`

---

## 8. Things I Could Not Verify (ยังตรวจสอบไม่ได้)

- จำนวนนัดจีบ default ที่เหมาะสมต่อวัน และ fatigue threshold เริ่มต้น — ต้อง Habit Manager ชี้เป็นค่าจริงก่อนสร้าง
- พฤติกรรมจริงของ Web Notification API / Service Worker บน iOS Safari และ Android Chrome (ต้องทดสอบบนอุปกรณ์จริง)
- วัดอัตราการเปิดนัดจีบ (CTR) จริงจากผู้ใช้ — ยังไม่มี telemetry เก็บผล

---

## 9. Technical Glossary (ศัพท์เทคนิค)

- **Contextual Multi-Armed Bandit (LinUCB):** อัลกอริทึมเลือกแขน (กรอบข้อความนัดจีบ) โดยสมดุลระหว่างการใช้สิ่งที่รู้ว่าดี (exploitation) กับการลองสิ่งใหม่ (exploration) ผ่าน Upper Confidence Bound
- **Dynamic Send-Time Optimization (DSTO):** คำนวณเวลาส่งนัดจีบที่เหมาะสมจากการกระจายเวลาเช็คอินในอดีตของผู้ใช้ (kernel smoothing 24 ชั่วโมง)
- **Fatigue Ledger / Strategic Silence:** ดัชนีความเหนื่อยล้าของผู้ใช้ที่เพิ่มเมื่อนัดจีบถูกปัดทิ้ง และลดเมื่อผู้ใช้ตอบรับ; เมื่อถึงเกณฑ์จะหยุดแจ้งเตือนชั่วคราวกันการกดปิดการแจ้งเตือนระดับ OS (anti-habituation)
- **Anti-habituation:** ป้องกันไม่ให้สมองชินกับข้อความเดิมซ้ำจนมองข้าม (banner blindness)

---

### Files referenced (read-only, not modified)
- `packages/core/src/banditNudge.ts` — domain (existing, tested)
- `packages/core/src/repo.ts` — `PlayerProfileRecord` with `streakShields` / `lastFreezeUsedAt` (existing)
- `apps/web/src/screens/Today.tsx` — target UI to wire nudge components into (existing)
- `apps/web/src/App.tsx` — app root / reminder startup (existing)
- `apps/web/src/reminders.ts` — current static reminder implementation (existing)
- `docs/bandit-nudging-send-time-optimization-re-spec.md` — source architecture re-spec (existing, Nov 26, 2026)
- `docs/smart-contextual-triggers-re-spec.md` — related smart-trigger / geofence / Web Push blueprint (existing, Nov 25, 2026)

**No production code was modified in this run.** All proposals are preserved in this markdown plan for Sprint backlog execution.
