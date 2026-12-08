# Blueprint: Social Accountability & Group Challenges (Parties / Guilds / Leagues)

**วันที่:** 2026-12-05 | **รอบสคัตติ้งคู่แข่ง:** hourly loop รอบนี้ (ส่งต่อทีมสปรินต์ถัดไป) | **สถานะ:** เสนอทีม (รอ Manager อนุมัติ)

## 1. หัวข้อที่วิเคราะห์รอบนี้

**Social Accountability & Group Challenges** — กลไกความรับผิดชอบร่วมกันแบบกลุ่ม: ปาร์ตี้ทำเควสปราบบอส (Habitica), ギルด์/ชุมชนและชาเลนจ์, ลีกแรงค์กิ้ง XP รายสัปดาห์ (Duolingo)

หัวข้อนี้ **ไม่ซ้ำกับรอบก่อน** (รอบก่อน = Streak Freeze / Grace Auto-Apply) และ **ยังไม่มี blueprint** ใน `docs/superpowers/plans/`

ของเรามีอยู่แล้วเฉพาะ `duoAccountability.ts` ซึ่งเป็นพาร์ทเนอร์ **1 คนเท่านั้น** (pact, rescue token, empathy vibe, ghosting detection, heroic solo) ไม่มีกลุ่มมากกว่า 2 คน ไม่มีลีก/แรงค์กิ้ง ไม่มีเควสบอสร่วมกลุ่ม

## 2. ถอดรหัสกลไกคู่แข่ง (Mechanism / Journey / UX / Data)

| มิติ | Habitica (Party/Guild/Quest) | Duolingo (Leagues) | ของเรา (ปัจจุบัน) |
|---|---|---|---|
| **กลุ่ม** | Party สูงสุด 30 คน (อยู่ได้ทีละปาร์ตี้, เชิญเข้าเท่านั้น) | ลีกละประมาณ 30 คน (จัดอัตโนมัติ) | `duoAccountability` 2 คนต่อ pact เท่านั้น |
| **เควสร่วม** | ทำ Habit/Daily/To-Do = ตีบอสหรือสะสมไอเท็มในเควส | — | ไม่มีเควสกลุ่ม |
| **ผลของการพลาด** | พลาด Daily = ปาร์ตี้ทั้งหมดถูกบอสโจมตี (แชร์หลอดเลือด) | — | พลาด = สตรีคตัวเองขาด ไม่กระทบคนอื่น |
| **แรงค์กิ้ง** | — | แรงค์กิ้ง XP รายสัปดาห์, โซนเลื่อนชั้น/ตกชั้น, รีเซตวันจันทร์ UTC | ไม่มี leaderboard |
| **แรงจูงใจทางสังคม** | คนอื่นพึ่งพาเรา → ไม่อยากปล่อยให้ทีมเสียหาย |loss aversion: ไม่อยากตกชั้น → เข้าแอปบ่อยขึ้น | `duoAccountability` rescue/vibe เฉพาะคู่ |
| **ข้อมูลกลุ่ม** | partyId, members[], questId, bossHp, shared damage log | leagueId, weekStart, xp[], tier, promotion/demotion zone | `DuoPact` 2 คนเท่านั้นใน core |

### User Journey ของคู่แข่ง (โมเดลเป้าหมาย)

**Habitica Party:**
1. สร้างหรือเข้าปาร์ตี้ (เชิญรหัส) → อยู่ได้ทีละปาร์ตี้
2. เลือกเควส/บอสร่วม → ทุกคนมี habit ของตัวเองต่างกันได้
3. เช็คอินสำเร็จ = ทำดาเมจใส่บอสร่วม → พลาด = บอสโจมตีปาร์ตี้ (ทีมเสียเลือดร่วมกัน)
4. ชนะเควส = รับทอง, ไอเท็ม, สัตว์เลี้ยง แชร์กัน
5. แชทในปาร์ตี้ กระตุ้นกันให้ครบ Daily

**Duolingo League:**
1. ทำกิจกรรมใดๆ ได้ XP → ถูกจัดเข้าลีกรายสัปดาห์อัตโนมัติ (ประมาณ 30 คน)
2. ดูแรงค์กิ้งรายสัปดาห์ → โซนเลื่อนชั้น (บน) / โซนปลอดภัย (กลาง) / โซนตกชั้น (ล่าง)
3. สัปดาห์สิ้นสุด → บนเลื่อนขึ้น, ล่างตกลง, กลางอยู่ที่เดิม → XP รีเซต → สัปดาห์ใหม่

### Data Model ที่เราต้องเพิ่ม (packages/core + PocketBase)

ไม่มีอยู่ใน core ตอนนี้ ต้องสร้างใหม่:
- `Group` / `Party`: id, name, ownerId, memberIds[], maxMembers, topology ('party'|'guild'), status, createdAt
- `PartyBoss` / `GroupQuest`: id, groupId, name, maxHp, currentHp, attackPower, status ('active'|'defeated'|'expired'), rewards, createdAt
- `GroupCheckInLog`: id, groupId, userId, logicalDate, kind ('complete'|'miss'), damageToBoss, hpDamageToGroup
- `League`: id, tier, weekStart, weekEnd, memberIds[], xpMap {userId: xp}, promotionZone, demotionZone, status ('active'|'settled')
- `GroupInvite`: id, code, groupId, inviterId, inviteeId, status ('pending'|'accepted'|'expired')

Persist ผ่าน `pocketbase-transport.ts` `ENTITIES` → ต้องเพิ่มเอนทิตีใหม่ + 마이เกรชัน PocketBase ใหม่

## 3. Gap Analysis — จุดที่เรายังสู้คู่แข่งไม่ได้

1. **ไม่มีกลุ่มมากกว่า 2 คน** — `duoAccountability` รองรับคู่เดียวเท่านั้น ไม่สามารถทำปาร์ตี้/กิลด์/ลีกได้
2. **ไม่มีเควสบอสร่วมกลุ่ม** — ไม่มีกลไกที่การเช็คอินของคนหนึ่งส่งผลถึงคนอื่น (missed daily = ทีมถูกโจมตี) ซึ่งเป็นแรงจูงใจหลักของ Habitica
3. **ไม่มีแรงค์กิ้ง/ลีก XP** — ไม่มี leaderboard รายสัปดาห์, ไม่มีเลื่อนชั้น/ตกชั้น → ขาดแรงจูงใจแบบ loss aversion ที่ Duolingo ใช้ได้ผล
4. **ไม่มีระบบเชิญรหัสกลุ่ม** — ไม่มี pact code แบบกลุ่มหรือการเข้าร่วมกิลด์/ชาเลนจ์

## 4. Actionable Blueprint (พร้อมนำไปพัฒนาสprintถัดไป)

### Domain (ฝั่ง Backend / Core — `packages/core/`)

สร้างไฟล์ใหม่ใน `packages/core/src/` (Pure TypeScript, ไม่มี UI/I/O/browser globals):

- **`party.ts`**: `createParty`, `joinPartyByCode`, `leaveParty`, `evaluatePartyDay` — เมื่อสมาชิกเช็คอิน/พลาด → คำนวณดาเมจใส่บอสร่วมหรือดาเมจใส่กลุ่ม, อัปเดต `PartyBoss.currentHp`, คืน `PartyDayResult` (damageDealt, groupHpRemaining, isBossDefeated)
- **`league.ts`**: `assignLeague`, `recordWeeklyXp`, `settleLeague` — จัดกลุ่ม ~30 คนต่อสัปดาห์, บันทึก XP, ต้นสัปดาห์คำนวณโซนเลื่อนชั้น/ตกชั้น, รีเซต XP สัปดาห์ใหม่
- **`challenge.ts`**: `createChallenge`, `joinChallenge`, `evaluateChallengeProgress` — เควสกลุ่มรายสัปดาห์ (เช่น "เช็คอินครบ 5 วันรับรางวัล")
- **`inviteCode.ts`**: สร้าง/ตรวจสอบรหัสเชิญกลุ่ม (`GRP-XXXX-YYYY`) คล้าย `generatePactInviteCode`
- เพิ่ม unit tests ครอบ: party damage sharing, league promotion/demotion, invite code validation

เพิ่ม entity ใหม่ใน `pocketbase-transport.ts` `ENTITIES`: `'parties'`, `'party_bosses'`, `'group_checkins'`, `'leagues'`, `'group_invites'` → ซิงก์คลาวด์อัตโนมัติ

### UI (ฝั่ง Frontend — `apps/web/src/`)

- **`PartyHub.tsx`**: หน้าปาร์ตี้ แสดงสมาชิก, หลอดเลือดบอสร่วม, คะแนนความคืบหน้าเควส, ปุ่มเช็คอินรายวัน
- **`PartyInviteDialog.tsx`**: สร้าง/กรอกรหัสเชิญปาร์ตี้
- **`LeagueBoard.tsx`**: แรงค์กิ้ง XP รายสัปดาห์ แสดงอันดับ, โซนเลื่อนชั้น/ตกชั้น, ตัวนับถอยหลังถึงสิ้นสัปดาห์
- **`ChallengeCard.tsx`**: การ์ดชาเลนจ์กลุ่ม คืบหน้า, รางวัล
- ต่อเข้ากับ `Today.tsx`: เมื่อเช็คอินสำเร็จ → ส่งดาเมจใส่บอสปาร์ตี้; เมื่อพลาด → ลดเลือดกลุ่ม (ถ้าอยู่ในปาร์ตี้)
- `BossBattleCard.tsx` มีอยู่แล้ว → เชื่อมข้อมูลบอสร่วมกลุ่มให้ครบ

### Backend (PocketBase — `backend/pocketbase/`)

- เพิ่ม `pb_migrations/` マイเกรชันใหม่สำหรับตาราง `parties`, `party_bosses`, `group_checkins`, `leagues`, `'group_invites'`
- ตั้ง Collection rules ให้ user เข้าถึงเฉพาะกลุ่มที่ตัวเองเป็นสมาชิก (user-isolation)
- QA: ทดสอบว่า `group_checkins` ของสมาชิกคนหนึ่งอัปเดตบอส/แรงค์กิ้งเห็นร่วมกันในกลุ่มเดียว

## 5. ส่งต่อทีม (สำหรับ sprint ถัดไป)

- **Habit Manager 👔**: อนุมัติใส่ sprint backlog จัดลำดับ (social accountability เป็นจุดเด่นที่คู่แข่งมีแต่เรายังไม่มี ยกเว้นคู่เดียว)
- **Habit Backend ⚙️**: สร้าง `party.ts`, `league.ts`, `challenge.ts`, `inviteCode.ts` + tests; เพิ่ม PocketBase entities + migrations + collection rules
- **Habit Frontend / UXUI 🎨**: สร้าง `PartyHub`, `PartyInviteDialog`, `LeagueBoard`, `ChallengeCard` ต่อเข้า `Today.tsx` + `BossBattleCard`

**หมายเหตุ:** เอกสารนี้จัดทำโดยรอบสคัตติ้งคู่แข่งประจำชั่วโมง (Hourly Competitor Scouting Loop) วันที่ 2026-12-05 เวลา 09:00 Asia/Bangkok
