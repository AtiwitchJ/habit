# Blueprint: Streak Freeze / Grace — ใส่โล่กันสตรีคอัตโนมัติเมื่อพลาดวัน (Auto-Apply Streak Freeze)

**วันที่:** 2026-12-03 | **รอบสคัตติ้งคู่แข่ง:** hourly loop รอบนี้ | **สถานะ:** เสนอทีม (รอ Manager อนุมัติใส่ sprint ถัดไป)

## 1. หัวข้อที่วิเคราะห์รอบนี้
**Streak Freeze / Grace Period Logic** — กลไกกันสตรีคขาดเมื่อผู้ใช้พลาดเช็คอิน (อ้างอิงคู่แข่ง: **Streaks / Crunchy Bagel**, **Duolingo**, **StudyStream**)

หัวข้อนี้ไม่ซ้ำกับรอบก่อน (รอบก่อน = Interactive Heatmaps & Analytics) และยังไม่มี blueprint ใน `docs/superpowers/plans/`

## 2. ถอดรหัสกลไกคู่แข่ง (Mechanism / Journey / UX / Data)

| มิติ | Streaks (Crunchy Bagel) | Duolingo | StudyStream | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|
| **กลไกกันขาด** | 2-Day Rule: พลาดวันเดียวสตรีคคงอยู่ พลาดสองวันติดถึงรีเซต | Streak Freeze ป้องกันหนึ่งวัน | Streak Saver ใช้ครั้งถัดไปที่เปิดแอป | 有 `evaluateTwoDayRule` (ครบ), `freeze.ts` (ครบ) |
| **การใช้ฟรีซ** | **อัตโนมัติ**เมื่อพลาดวันและมีโล่ | อัตโนมัติเมื่อมีฟรีซ | อัตโนมัติครั้งถัดไปที่เปิดแอป | ต้อง **กดยืนยัน**ใน `FreezeConfirmDialog` (manual) |
| **ได้โล่ยังไง** | รักษาสตรีคต่อเนื่องครบกำหนด (เช่น 7 วัน) | ซื้อด้วยเพชร หรือสะสม | สะสมจากการใช้งานสม่ำเสมอ | `earnShieldEveryDays` (default 7 วัน) อยู่ใน `Today.tsx` |
| **คูลดาวน์/ขีดจำกัด** | โล่มีจำนวนจำกัด ใช้ทีละอัน | หนึ่งอันป้องกันหนึ่งวัน | หนึ่งครั้งต่อคราว | `cooldownDays: 7`, `maxShields: 3` ใน `freeze.ts` |
| **เกรซหลังเที่ยงคืน** | เช็คอินดึกยังนับวันก่อนหน้าได้ | ชั่วโมงผ่อนผันจำกัด | — | `gracePeriodActive` (default 180 นาที) มีอยู่แล้ว |
| **UX แจ้งผล** | แจ้งว่าใช้ freeze แล้ว สตรีคคงเดิม | toast แจ้ง streak freeze ถูกใช้ | แจ้ง streak saver ทำงาน | `FreezeToast` + `ShieldIndicator` มีอยู่แล้ว |
| **ข้อมูล** | streak freezes คงเหลือ + วันใช้ล่าสุด | streak freezes count | streak saver flag | `PlayerProfile.streakShields`, `lastFreezeUsedAt` (มีอยู่ใน `repo.ts` + 마이เกรชัน 52) |

### User Journey ของคู่แข่ง (โมเดลเป้าหมาย)
1. ผู้ใช้พลาดเช็คอินวันหนึ่ง → สตรีคกำลังจะขาด
2. เปิดแอปครั้งถัดไป → ระบบ **ตรวจพบอัตโนมัติ**ว่ามีโล่เหลือ → ใช้โล่กันสตรีคให้ทันที โดยไม่ต้องถาม
3. แสดง toast/v badge: "ใช้โล่กันสตรีคแล้ว · เหลือ X อัน · สตรีคไม่ขาด" พร้อมตัวเลือก **ปิดการป้องกันอัตโนมัติ** / **ดูประวัติโล่**
4. ปฏิทินแสดงเซลล์วันนั้นเป็น "ฟรีซ" (สีเฉพาะ เช่น ❄️) — ของเรามี `cell-freeze` ใน `EverydayBoard` แล้ว
5. ถ้าโล่หมดและไม่มีเกรซ → สตรีคขาดตามปกติ (เสนอซื้อ/สะสมโล่เพิ่ม เป็นเฟสหลัง)

### Data Model ที่เรามีอยู่แล้ว (ไม่ต้องเพิ่ม schema)
- `packages/core/src/repo.ts`: `PlayerProfileRecord { streakShields: number; lastFreezeUsedAt: string \| null }`
- `packages/core/src/gamification.ts`: `useStreakShield`, `awardStreakShield`
- `packages/core/src/freeze.ts`: `FreezeConfig { cooldownDays, maxShields, gracePeriodMinutes, skipDaysEnabled, earnShieldEveryDays }`, `canUseFreeze`, `useFreeze`, `awardFreeze`, `evaluateFreezeDay`, `gracePeriodActive`
- `packages/core/src/pocketbase-transport.ts`: `ENTITIES` รวม `'player_profiles'` แล้ว → ซิงก์คลาวด์อัตโนมัติ ไม่ต้องแก้マイเกรชันใหม่
- ทดสอบโดเมน: `packages/core/test/freeze.test.ts` (มีอยู่), `packages/core/test/streakVisuals.test.ts` (มีอยู่)

## 3. Gap Analysis — จุดที่เรายังสู้คู่แข่งไม่ได้

1. **ยังไม่มี auto-apply freeze** — ต้องกดยืนยันใน dialog เสมอ (`Today.tsx` → `FreezeConfirmDialog`) คู่แข่งใส่โล่ให้อัตโนมัติเมื่อพลาด → ผู้ใช้ของเราตกสตรีคบ่อยกว่าที่ควร
2. **ไม่มี Shield Bank / ประวัติฟรีซ** — ดูโล่คงเหลือได้จาก `ShieldIndicator` เท่านั้น ไม่เห็นคูลดาวน์ว่าใช้โล่ครั้งถัดไปได้เมื่อไร ไม่เห็นรายการวันก่อนหน้าที่ถูกกันไว้
3. **ไม่มี toggle เปิด/ปิดป้องกันอัตโนมัติ** — ผู้ใช้ควบคุมไม่ได้ว่าจะให้ระบบกันสตรีคให้อัตโนมัติหรือไม่
4. **ไม่มี undo ฟรีซย้อนหลัง** — คู่แข่งบางรายอนุญาตให้ยกเลิกการใช้ freeze ภายในเวลาจำกัด

## 4. Actionable Blueprint (พร้อมนำไปพัฒนาสprintถัดไป)

### Domain (ฝั่ง Backend / Core — `packages/core/`)
**เพิ่มฟังก์ชัน pure ใน `freeze.ts` (ไม่ต้องแก้ schema):**
- `autoApplyFreeze(profile, config, today, boundary, now): FreezeResult | null` — คืน `FreezeResult` เมื่อควรใช้ฟรีซอัตโนมัติ (มีโล่, พ้นคูลดาวน์, ไม่อยู่ในเกรซ, วันนี้ยังไม่สำเร็จ/ข้าม) คืน `null` เมื่อไม่ต้องทำอะไร
- เพิ่มฟิลด์ `autoFreezeOnMiss: boolean` ใน `FreezeConfig` (default `true`) ควบคุมการเปิด/ปิด
- เพิ่ม unit tests ใน `packages/core/test/freeze.test.ts` ครอบ: auto-apply เมื่อมีโล่/ไม่มีโล่/อยู่ในคูลดาวน์/อยู่ในเกรซ/วันนี้สำเร็จแล้ว
- ไม่มี schema/migration ใหม่ (`streakShields`, `lastFreezeUsedAt`persist ผ่าน `player_profiles` entity แล้ว; `pocketbase-transport` sync อัตโนมัติ)

### UI (ฝั่ง Frontend — `apps/web/src/`)
- **`AutoFreezeToast.tsx`**: แจ้งเมื่อระบบใช้โล่กันสตรีคอัตโนมัติ (เหลือกี่อัน, คูลดาวน์ถึงวันที่เท่าไร) พร้อมปุ่ม "ยกเลิกป้องกันอัตโนมัติ" และ "ดู Shield Bank"
- **`ShieldBank.tsx`** (หน้าย่อยในแท็บ `shield` ของ `Today.tsx`): แสดงโล่คงเหลือ / สูงสุด, วันที่คูลดาวน์สิ้นสุด, ประวัติวันฟรีซ (วันที่ + สาเหตุ), toggle "ใช้โล่กันสตรีคอัตโนมัติเมื่อพลาดวัน"
- ต่อเข้ากับ `Today.tsx`: เมื่อ `evaluateFreezeDay` คืนโหมด `freeze` และ `autoFreezeOnMiss = true` → ใช้ `useFreeze` อัตโนมัติ + แสดง `AutoFreezeToast` (แทนที่จะรอให้ผู้ใช้กดยืนยันผ่าน `FreezeConfirmDialog` เฉย ๆ)
- `EverydayBoard` เซลล์ `cell-freeze` มีอยู่แล้ว → เชื่อมข้อมูลวันฟรีซจาก logs ให้ครบถ้วน

### Backend (PocketBase — `backend/pocketbase/`)
- **ไม่ต้องเปลี่ยน schema/migration** (`streakShields`, `lastFreezeUsedAt` มีอยู่แล้วใน `player_profiles`)
- ยืนยันว่า `pocketbase-transport` ซิงก์ `player_profiles` ครบ (อยู่ใน `ENTITIES` แล้ว) → front-endlocal changes ส่งขึ้นคลาวด์อัตโนมัติ
- QA: ทดสอบ integration ว่า `streakShields` ถูกต้องหลังจาก auto-apply ข้ามอุปกรณ์

## 5. ส่งต่อทีม (สำหรับ sprint ถัดไป)
- **Habit Manager 👔**: อนุมัติใส่ sprint backlog จัดลำดับความสำคัญ (auto-apply freeze ตรงกับ gap ใหญ่ที่สุดของเราตอนนี้)
- **Habit Backend ⚙️**: เพิ่ม `autoApplyFreeze` + tests ใน `freeze.ts`; ยืนยัน sync ของ `player_profiles` ผ่าน PocketBase
- **Habit Frontend / UXUI 🎨**: สร้าง `AutoFreezeToast`, `ShieldBank`, toggle ตั้งค่า ต่อเข้ากับ `Today.tsx` และ `EverydayBoard`

**หมายเหตุ:** รอบก่อนหน้า (heatmap/analytics) Backend และ Frontend ตอบกลับแล้วว่าเสร็จ (commit `3d361bd`, UI components เสร็จ แต่มีย่อยช้าเกิน 500 kบ) Manager ยังติดขัดจากโควตาโมเดลฟรีของ OpenCode (รอผู้ใช้เติม key หรือเปลี่ยนโมเดล) — รอบนี้อาจตอบกลับช้าหรือไม่ได้เช่นกัน
