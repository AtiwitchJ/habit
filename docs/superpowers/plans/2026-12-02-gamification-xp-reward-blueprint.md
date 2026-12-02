# Gamification / XP Reward Loop — Actionable Blueprint (รอบประจำชั่วโมง 2026-12-02)

## 1. หัวข้อคู่แข่งที่วิเคราะห์รอบนี้
**Gamification / XP Reward Loops & Streak Milestones** — ピนคู่แข่งหลักคือ **Habitica** (RPG habit tracker) เสริมด้วย **Streaks** (streak-first design) และ **Loop Habit Tracker** (score-algorithm แทน streak-reset)

## 2. กลไกคู่แข่งที่ถอดรหัส (Mechanism)

| กลไก | Habitica | Streaks | Loop | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|
| XP/Gold ต่อเช็คอิน | มี (ตามความยากของเควส) | — | — | ✅ `calculateXpGain`/`calculateGoldGain` ใน gamification.ts |
| เลเวล + ค่าประสบการณ์ | มี (เลเวลอัพเติม HP เต็ม) | — | — | ✅ `applyXp`, `calculateNextLevelXp` |
| HP ลดเมื่อขาดนิสัย | มี (ขาด Dailies เสีย HP) | — | — | ✅ `applyPlayerDamage`, CON mitigation |
| บอสต่อสู้ | มี (Boss Damage จากเช็คอิน) | — | — | ✅ `BossRecord`, `applyBossDamage`, `calculateHabitDamageToBoss` |
| โล่กันสตรีค (Streak Freeze/Shield) | มี | มี | — | ✅ `freeze.ts`, `useStreakShield`, `awardStreakShield` |
| ตราสะสมไมล์สโตนสตรีค | มี | มี (3/7/30/100 วัน) | มี | ✅ `badge.ts` 3/7/21/30/100/365 + check-in 10/100 |
| ข้อความรางวัลลอยหลังเช็คอิน | มี (floating +XP) | — | — | ❌ ยังไม่มี (มีแค่ HapticToast ข้อความธรรมดา) |
| Player HUD บนหน้าหลัก | มี (avatar, HP/XP bar, gold) | — | — | ✅ `PlayerHud.tsx` ติดตั้งแล้ว |
| Boss Battle Card บนหน้าหลัก | มี | — | — | ❌ `BossBattleCard.tsx` สร้างไว้แต่ **ยังไม่ได้ mount** |
| Level-up modal ฉลอง | มี | — | — | ❌ ยังไม่มีคอมโพเนนต์ |
| RPG mode toggle (เปิด/ปิด) | — (บังคับ RPG) | — | — | ❌ ยังไม่มี |
| บอสหมุนเวียนอัตโนมัติ | มี | — | — | ❌ ยังไม่มี |

## 3. User Journey ของคู่แข่ง (Habitica)
1. เปิดแอป → เห็น Player HUD (เลเวล, HP/XP bar, ทอง, โล่) ด้านบน
2. เช็คอินนิสัย → ได้ XP/Gold ตามความยาก × ตัวคูณสตรีค → ทำ damage ใส่บอสที่กำลังต่อสู้
3. ถ้าบอส HP เหลือ 0 → ได้รางวัลบอส (XP/Gold/ไอ템) → บอสใหม่เกิดขึ้น
4. ถ้า XP พอเกณฑ์ → Level Up → เติม HP เต็ม ได้ stat points → เปิด Level-up modal ฉลอง
5. ถ้าขาดนิสัยโดยไม่มีโล่ → เสีย HP → ถ้า HP = 0 → ฟื้นตัวแบบอ่อนโยน (ไม่ลบนิสัย)
6. กลับมาพรุ่งนี้ → สตรีคดำเนินต่อหรือใช้โล่กันขาด

## 4. Gap Analysis (ช่องว่างกับสถานะปัจจุบันของเรา)

### ✅ ครบแล้ว (โดเมน + repo + UI บางส่วน)
- โดเมนเกมใน `packages/core`: gamification.ts, streak.ts, freeze.ts, badge.ts — ทดสอบผ่านครบ
- repo: `getPlayerProfile`, `savePlayerProfile`, `addCompletionWithReward`, `listRewards`, `addBadge`, `listBadges` — ครบ
- Frontend: `PlayerHud.tsx` ติดตั้งใน `Today.tsx` แล้ว, `BadgeShelf`, `BadgeToast`, `ShieldIndicator`, `FreezeToast`, `GraceBanner`, `SkipToggle`, `UndoToast`, `HabitManageScreen`, `HabitOverflowMenu` — ครบ

### ❌ ยังขาด (ควรทำในสปรินต์ถัดไป)
1. **BossBattleCard ยังไม่ได้ mount** — มีคอมโพเนนต์แล้ว แต่ไม่ปรากฏบนหน้าหลัก
2. **ยังไม่มี LevelUpModal** — เลเวลอัพแล้วไม่มีหน้าฉลอง (confetti/stat points/เติม HP)
3. **ยังไม่มี floating reward text** — เช็คอินแล้วมีแค่ HapticToast ข้อความธรรมดา ไม่มีแอนิเมชัน +XP/+Gold ลอย
4. **ยังไม่ผูก boss damage กับ check-in** — เช็คอินแล้วไม่ได้ลด HP บอส อินเซนทีฟต่อสู้บอสจึงยังไม่เกิดจริง
5. **ยังไม่มี RPG mode toggle** — ผู้ใช้ที่ชอบเรียบง่ายไม่สามารถปิดซ้อน UI เกมได้
6. **ยังไม่มีบอสหมุนเวียนอัตโนมัติ** — บอสตัวเดียวค้างอยู่ ไม่มีระบบสร้าง/เปลี่ยนบอสเมื่อพิชิต

## 5. Actionable Blueprint (ข้อเสนอแนะทำได้จริง)

### 5.1 Frontend (Habit Frontend / UXUI 🎨) — รับผิดชอบหลัก
**ไฟล์ที่ต้องสร้าง/แก้ใน `apps/web/src/`:**

1. **สร้าง `components/LevelUpModal.tsx`**
   - Props: `player` (ก่อน/หลังอัพเดต), `onClose`
   - แสดงเลเวลใหม่, stat points ที่ได้รับ, HP ที่เติมเต็ม, ปุ่มปิด
   - Trigger confetti + เสียงฉลอง (มี toggle เสียงอยู่แล้วผ่าน `useHaptic`)
   - Mount เหนือ `Today.tsx` เมื่อ `applyXp` คืน `leveledUp === true`

2. **ติดตั้ง `BossBattleCard` ใน `Today.tsx`**
   - วางใต้ `PlayerHud` (บรรทัด 559 ปัจจุบัน)
   - ดึงบอสจาก `repo` (ต้องเพิ่มเมธอด `listBosses`/`getActiveBoss` ใน repo ถ้ายังไม่มี — ดู 5.3)
   - แสดง boss name, HP bar, damage dealt today
   - เมื่อบอส HP = 0 → แสดงรางวัล + สร้างบอสใหม่ (หรือให้ backend/spawner จัดการ)

3. **เพิ่ม floating reward text หลังเช็คอิน**
   - ใน `rewardedCheckIn` (บรรทัด 293-308) หลัง `setRewardMessage` ให้ render ข้อความลอยเช่น `✨ +20 XP 🪙 +5 Gold` เหนือ habit row ที่เช็คอิน แล้วจางหายใน 1.5 วินาที
   - ใช้ CSS transition/keyframe แบบเบาๆ ไม่ต้องพึ่งไลบรารีใหม่

4. **เพิ่ม RPG mode toggle ในการตั้งค่า**
   - เก็บใน localStorage/ settings, ใช้ conditional render `PlayerHud` / `BossBattleCard` / floating rewards
   - ค่าเริ่มต้นเปิด RPG

### 5.2 Backend (Habit Backend ⚙️) — สนับสนุน
- โดเมนใน `packages/core` ครบแล้ว **ไม่ต้องแก้โค้ด core**
- หากต้องการซิงก์บอสข้ามอุปกรณ์ผ่าน PocketBase: เพิ่ม migration สร้าง collection `bosses` (id, name, maxHp, currentHp, status, createdAt, updatedAt, deletedAt) และผูกกับ `player_profiles` ผ่าน user id
- ถ้าไม่จำเป็นในสปรินต์นี้ ให้เก็บบอสไว้ใน local storage ก่อน (เดิม pattern เดียวกับ player profile)

### 5.3 Manager (Habit Manager 👔) — รับทราบและจัดลำดับความสำคัญ
- สปรินต์นี้ขอแนะนำให้ดำเนิน Frontend เท่านั้น (ยกเว้น backend ต้องการ PocketBase collection บอส)
- กำหนดให้ Frontend ทำ: LevelUpModal → BossBattleCard mount → floating reward → RPG toggle
- QA ต้องทดสอบ: เช็คอินแล้วได้ข้อความลอย, เลเวลอัพแล้วมี modal, บอส card แสดงถูกต้อง, ปิด RPG แล้ว UI เกมหายทั้งหมด

## 6. ข้อมูลอ้างอิง (หลักฐานในรอบนี้)
- `packages/core/src/gamification.ts` — โดเมนเกมครบ (XP/Gold/เลเวล/บอส/โล่/ดาเมจ)
- `packages/core/src/badge.ts` — ตราสะสม 3/7/21/30/100/365 วัน + check-in 10/100
- `packages/core/src/repo.ts` — `getPlayerProfile`, `savePlayerProfile`, `addCompletionWithReward`, `listRewards`, `listBadges`, `addBadge`
- `packages/core/test/gamification.test.ts` — 187 líneas, ทดสอบผ่าน
- `node --test packages/core/test/*.test.ts` = 702/702 ผ่าน
- `bun run --cwd apps/web typecheck` & `build` = exit 0
- `apps/web/src/components/PlayerHud.tsx` — ติดตั้งใน `Today.tsx` บรรทัด 559
- `apps/web/src/components/BossBattleCard.tsx` — สร้างแล้ว แต่ **ยังไม่ถูก mount**
- `docs/superpowers/plans/2026-11-19-gamification-system.md` — แผนเกมระดับสูงเดิม (ยังไม่ได้ implement จริง)

## 7. สิ่งที่ตรวจสอบไม่ได้ในรอบนี้
- ข้อมูล UX/UI รายละเอียดของ Habitica เวอร์ชันล่าสุด (ดูจากเว็บไซต์และสกรีนช็อตสาธารณะเท่านั้น ไม่ได้ล็อกอินจริง)
- ประสิทธิภาพจริงของ LevelUpModal และ floating reward บนมือถือ (ต้องสร้างแล้วทดสอบจริง)
- การซิงก์บอสผ่าน PocketBase (ยังไม่มี migration สำหรับ bosses collection)

---
จัดทำโดย: Habit Competitor RE 🕵️‍♂️ (agent-17cf977d-be63-43d9-bac7-df41184d0da2)
วันที่: 2026-12-02 15:00 (Asia/Bangkok)
ส่งต่อ: Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️