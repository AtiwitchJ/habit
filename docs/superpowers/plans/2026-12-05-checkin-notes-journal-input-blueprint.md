# Blueprint: Check-in Notes / บันทึกประกอบการเช็คอินต่อครั้ง (Check-in Note Input)

**วันที่:** 2026-12-05 | **รอบสคัตติ้งคู่แข่ง:** hourly loop | **สถานะ:** อนุมัติแล้ว — เข้าสprint backlog รอบถัดไป (Priority P2 / ความพยายามต่ำมาก)

## 1. หัวข้อที่วิเคราะห์รอบนี้

**Check-in Notes / บันทึกประกอบการเช็คอินแต่ละครั้ง** — ช่องใส่โน้ตสั้นๆ ติดกับบันทึกการเช็คอินทุกวัน เช่น "วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง", "ข้ามเพราะไม่สบาย", "ทำแค่ครึ่งชั่วโมง"

อ้างอิงคู่แข่ง: **Loop Habit Tracker**, **HabitKit**, **Habitica**

หัวข้อนี้ไม่ซ้ำกับรอบก่อน (รอบล่าสุด = Social Accountability & Group Challenges) และยังไม่มี blueprint ใน `docs/superpowers/plans/`

## 2. ถอดรหัสกลไกคู่แข่ง (Mechanism / Journey / UX / Data)

| มิติ | Loop Habit Tracker | HabitKit | Habitica | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|
| **โน้ตต่อการเช็คอิน** | แนบโน้ตกับบันทึกในแต่ละวันที่เช็คอินได้ (per-date entry note) | Notes on a day: มี (Yes) | ไม่มีโน้ตต่อเอ็นทรีโดยตรง ใช้ workaround สร้าง habit "Log mood" แทน | โมเดลข้อมูลรองรับ `LogRecord.note` แล้ว + มุมมอง Journal แสดงโน้ตที่มีอยู่ แต่ **ไม่มีช่องกรอกโน้ตขณะเช็คอิน** (`rewardedCheckIn(habit)` เรียกโดยไม่ส่ง note) |
| **จุดประสงค์** | เขียนบริบทประกอบวันนั้น เช่น เหตุผลที่ข้าม รู้สึกยังไง ทำกี่นาที | 同上 (เขียนโน้ตประกอบวัน) | ใช้เป็น Moody/log แยกจาก habit checklist | ยังไม่เปิดให้ผู้ใช้ใส่บริบทต่อการเช็คอินแต่ละครั้ง |
| **มุมมองย้อนหลัง** | ประวัติ habit แต่ละวันพร้อมโน้ต | Journal/ประวัติมีโน้ตประกอบ | Task notes ดูในรายละเอียด task | `views.journal` แสดง `log.note` ของ log ที่มีข้อความแล้ว (ข้อความ placeholder ชี้ไปที่ "habit's details" ซึ่งไม่มีจริง) |
| **ข้อมูลซิงก์** | ออฟไลน์ล้วน ไม่มีคลาวด์ | Export/import CSV/DB | ซิงก์เซิร์ฟเวอร์ | `habit_logs` อยู่ใน `pocketbase-transport.ts` `ENTITIES` → โน้ตซิงก์คลาวด์อัตโนมัติผ่าน LWW |

### User Journey ของคู่แข่ง (โมเดลเป้าหมาย)

1. ผู้ใช้เช็คอินนิสัยเสร็จ (กดทำ/ข้าม/แช่แข็ง)
2. ระบบเสนอช่องใส่โน้ตสั้นๆ ตามมาทันที (ตัวเลือก ไม่บังคับ) เช่น "เขียนโน้ตประกอบวันนี้..."
3. ผู้ใช้พิมพ์บริบทสั้น แล้วบันทึกแนบกับ log ของวันนั้นเลย
4. เปิดหน้า Journal / ประวัติ habit แต่ละวัน → เห็นโน้ตประกอบแต่ละวันที่เช็คอิน
5. (เสริมเฟสหลัง) ฟิลเตอร์ค้นหาโน้ต / ส่งออกโน้ตพร้อม log

### Data Model ที่เรามีอยู่แล้ว (ไม่ต้องเพิ่ม schema)

- `packages/core/src/repo.ts`: `LogRecord.note?: string` (บรรทัด 40), `NewLog = Omit<LogRecord, 'id' \| 'createdAt' \| 'deletedAt'>` → ส่ง note ตอน `addLog` ได้เลย
- `packages/core/src/checkin.ts`: `checkIn`, `checkInWithReward`, `skipDay`, `freezeDay`, `relapse` รับ `note?: string` แล้วส่งเข้า `addLog`/`addCompletionWithReward` (บรรทัด 24, 44, 91, 112, 155)
- `packages/core/src/repo.ts`: `SyncEntity` รวม `'habit_logs'` → `packages/core/src/pocketbase-transport.ts` `ENTITIES` รวม `'habit_logs'` (บรรทัด 26) → โน้ตซิงก์คลาวด์อัตโนมัติ ไม่ต้องแก้マイเกรชันใหม่
- หน้า Journal ใน `apps/web/src/screens/Today.tsx` แสดง `log.note` แล้ว (บรรทัด 579-582, 1596-1629) ขาดแค่ช่องกรอก
- ทดสอบโดเมน: `packages/core/test/checkin.test.ts` (มีอยู่)

## 3. Gap Analysis — จุดที่เรายังสู้คู่แข่งไม่ได้

1. **ไม่มีช่องกรอกโน้ตขณะเช็คอิน** — `HabitRow.tsx` `onToggle`/`onPlus` เรียก `rewardedCheckIn(habit)` โดยไม่ส่ง note → ผู้ใช้บันทึกได้แค่ว่าทำ/ไม่ทำ เล่าบริบทประกอบวันนั้นไม่ได้ แกว่งต่างจาก Loop / HabitKit ที่ให้แนบโน้ตกับแต่ละวันที่เช็คอิน
2. **Journal ว่างเปล่าสำหรับผู้ใช้ส่วนใหญ่** — ข้อความ "No notes yet. Add a note in a habit's details when checking in." ชี้ไปยังช่องกรอกที่ไม่มีจริง → เสียความน่าเชื่อถือและทำให้ฟีเจอร์ Journal ดูเหมือนใช้ไม่ได้
3. **ไม่มี "เหตุผลที่ข้าม" / "รู้สึกยังไง" ต่อวัน** — ขาดมิติเชิงคุณภาพที่ช่วยให้ผู้ใช้สะท้อนตัวเองและกลับมาดูรูปแบบพฤติกรรมย้อนหลังได้

## 4. Actionable Blueprint (พร้อมนำไปพัฒนาสprintถัดไป)

### Domain (ฝั่ง Core — `packages/core/`)

ไม่ต้องแก้โค้ด domain (note รองรับครบแล้วใน `LogRecord` + `checkin.*`):

- เพิ่ม unit tests ใน `packages/core/test/checkin.test.ts` ครอบ: check-in พร้อม note แล้ว `listLogs` คืน note ถูกต้อง / note เก็บติด skip/freeze/relapse ได้ / note string ยาวไม่จำกัด (optional trim) / log ที่มี note รอดการอัปเดตผ่าน `versionOf` (tombstone-safe)

### UI (ฝั่ง Frontend — `apps/web/src/`)

- **`CheckInNoteInput.tsx`**: ช่อง textarea สั้น (placeholder เช่น "เขียนโน้ตประกอบวันนี้...", ตัวอย่างจาง "วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง", "ข้ามเพราะไม่สบาย") แสดงใต้ปุ่มเช็คอินของนิสัยนั้น หรือเป็นปุ่ม "เพิ่มโน้ต" ย่อยที่ขยายออกมาเมื่อกด
- ต่อเข้ากับ `Today.tsx`: `onToggle`/`onPlus` ส่ง `note` ไปยัง `rewardedCheckIn(habit, note, amount)` เช่นเดียวกันใน `WoopEngineDashboard`, `TemptationEscrowDashboard`, `SkillTreeDashboard`, `DopaminePassDashboard`
- **Note chip ใน `HabitRow`**: วันที่มีโน้ต แสดงไอคอน 📝 เล็ก ๆ ท้ายแถว habit คลิกดู/แก้โน้ตของวันนั้น
- ปรับข้อความ Journal placeholder เป็น "ยังไม่มีโน้ต · ใส่โน้ตได้เมื่อเช็คอินแต่ละนิสัย" (แทนที่จะชี้ไปยัง details ที่ไม่มี)

### Backend (PocketBase — `backend/pocketbase/`)

- **ไม่ต้องแก้ schema/migration** — `note` อยู่ใน `LogRecord` และ `habit_logs` อยู่ใน `pocketbase-transport.ts` `ENTITIES` แล้ว → โน้ตซิงก์ผ่านคลาวด์อัตโนมัติ ตาม Last-Write-Wins เช่นเดิม
- QA: ทดสอบ integration ว่า note ติดไปกับ log หลัง `addLog` และรอดข้ามอุปกรณ์ผ่าน PocketBase sync

## 5. ส่งต่อทีม (สำหรับ sprint ถัดไป)

- **Habit Manager 👔**: อนุมัติใส่ sprint backlog (ฟีเจอร์เล็ก คุ้มค่า ปิดช่องว่าง UX ที่ Loop / HabitKit ทำได้แล้วแต่เรายังปิด input ไว้)
- **Habit Backend ⚙️**: ไม่ต้องแก้ backend เพิ่ม (note sync ผ่าน `habit_logs` แล้ว) เพียงยืนยันและเขียน integration test ว่า note รอด sync ข้ามอุปกรณ์
- **Habit Frontend / UXUI 🎨**: สร้าง `CheckInNoteInput` + note chip ต่อเข้ากับ `Today.tsx` และแดชบอร์ดเช็คอินอื่นๆ (`WoopEngineDashboard`, `TemptationEscrowDashboard`, `SkillTreeDashboard`, `DopaminePassDashboard`)

**หมายเหตุ:** รอบนี้เน้น UX เล็กๆ แต่ออกผลชัดเจน — ผู้ใช้เล่าบริบทต่อการเช็คอินแต่ละครั้งได้ เหนือกว่าคู่แข่งที่ยังไม่เปิดช่องโน้ตตรงจุดนี้ (Habitica) และเทียบเท่ากับ Loop / HabitKit ที่มีอยู่แล้ว ไม่มีการแก้โค้ดต้นทางในรอบนี้ (เอกสารแนะนำเท่านั้น) การทดสอบโดเมนเดิม `node --test --experimental-strip-types packages/core/test/*.test.ts` ผ่านอยู่แล้ว (727/727) และการสร้างเอกสารนี้ไม่กระทบโค้ด
