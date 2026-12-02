# Habit Lifecycle Management — UI Blueprint

**สถานะ:** Blueprint พร้อมวางแผนพัฒนา · **วันที่:** 2026-12-02  
**ขอบเขต:** แก้ไข, เก็บถาวร/กู้คืน, ลบแบบ tombstone, ปักหมุด และเรียงลำดับนิสัย

## 1. เป้าหมาย

ให้ผู้ใช้จัดการนิสัยได้โดยไม่ทำข้อมูลประวัติหรือการซิงก์สูญหาย: แก้รายละเอียดจากหน้ารายละเอียด, เก็บนิสัยที่พักไว้โดยยังเปิดดูย้อนหลังได้, ลบด้วย tombstone, และปรับลำดับรายการ Today ให้เข้ากับกิจวัตรของตน

ไม่เพิ่มการลบข้อมูลจริงจากฐานข้อมูล และไม่แก้ log ย้อนหลังเมื่อแก้ชื่อ เป้าหมาย สี หรือกำหนดการ

## 2. สถานะปัจจุบันที่ตรวจพบ

| ความสามารถ | สถานะใน repo | สิ่งที่ยังต้องทำ |
|---|---|---|
| แก้ name/target/unit/color/icon/schedule | มี `EditHabit.tsx` แล้ว และ `HabitDetailModal` เปิดหน้าแก้ไขได้ | ปรับลำดับข้อมูล/preview และคำอธิบายผลของการเปลี่ยน schedule ให้ชัด |
| ลบแบบ tombstone | มีปุ่มยืนยันลบใน `HabitDetailModal`; เรียก `repo.removeHabit()` ซึ่งตั้ง `deletedAt` | ย้าย inline confirm เป็น `DeleteHabitDialog` พร้อมบอกผลและแยกจาก archive |
| เก็บถาวร/กู้คืน | มี `archivedAt`, action ใน detail modal และตัวกรอง Active/Archived บน Today | แสดง feedback และทำให้การกู้คืนเข้าถึงได้ชัดขึ้น |
| ลำดับ | `HabitRecord.order` และ `HabitPatch.order` มีอยู่แล้ว | Today ยังไม่ได้เรียงจาก `order` และไม่มี control |
| ปักหมุด | ยังไม่มี field หรือ UI | เพิ่ม metadata แบบ optional และ pin control |

`repo.removeHabit()` ทำ tombstone ให้ habit; `listHabits()` ซ่อนรายการที่ถูก tombstone แต่ logs ไม่ถูกลบตาม จึงเก็บประวัติไว้ตามหลัก local-first/sync. PocketBase `records.data` เก็บ record เป็น JSON; การเพิ่ม optional field ใน habit ยังไม่จำเป็นต้องเพิ่มคอลัมน์ แต่ backend ควรยืนยัน transport/validation ก่อนนำขึ้นจริง.

## 3. หน้าจอและลำดับใช้งาน

### 3.1 Today — รายการที่ปักหมุดและจัดลำดับ

ปกติแสดงรายการแบบอ่านง่ายเหมือนเดิม โดยเรียงกลุ่ม **ปักหมุด** ก่อน แล้วตามด้วยนิสัยอื่น ลำดับภายในแต่ละกลุ่มมาจาก `order`; ties ใช้ `createdAt` แล้ว `id` เพื่อให้ผลคงที่

ปุ่ม `จัดเรียง` เปลี่ยนเป็น reorder mode: แสดง drag handle สำหรับ pointer และปุ่มขึ้น/ลงสำหรับ keyboard/screen reader; มี `เสร็จสิ้น` เพื่อบันทึกและออกจากโหมด. `PinHabitButton` อยู่บนแถว/เมนูรายละเอียด แตะแล้วอัปเดตทันทีและมีข้อความสถานะ “ปักหมุดแล้ว” / “เลิกปักหมุดแล้ว”. กลุ่ม Supplements และตัวกรองเวลาเดิมยังทำงาน; pin ไม่ย้าย habit ข้าม group.

```text
Today                                      [จัดเรียง]
ปักหมุด
  ⠿  ☀️ ดื่มน้ำ          🔥 5 วัน     [✓]
  ⠿  📖 อ่านหนังสือ      🔥 2 วัน     [✓]
นิสัยทั้งหมด
  ⠿  🧘 ยืดเหยียด         🔥 8 วัน     [✓]
```

ใน reorder mode ปุ่มเช็คอินไม่รับการกดโดยไม่ตั้งใจ; ปุ่มลำดับประกาศชื่อรายการและตำแหน่ง เช่น “เลื่อน ดื่มน้ำ ขึ้น”. มือถือยังมี tap targets อย่างน้อย 44px และไม่พึ่ง drag อย่างเดียว.

### 3.2 Edit Habit — ใช้หน้าแก้ไขที่มีอยู่

คง `EditHabit.tsx` เป็นหน้าเต็มที่ App เปิดจาก HabitDetailModal (ไม่ซ้อน modal อีกชั้น). จัดฟอร์มเป็น 3 ส่วน: **ข้อมูลนิสัย** (ชื่อ, emoji, สี), **เป้าหมาย** (boolean/quantitative, target, unit, step), และ **กำหนดการ** (daily, weekdays, times per period, start date, reminders). preview แสดง icon/ชื่อ/สีและสรุปกำหนดการก่อนบันทึก.

ปุ่มหลัก `บันทึก` และปุ่มรอง `ยกเลิก`; validate ตามเงื่อนไขปัจจุบัน. เมื่อบันทึกสำเร็จให้เรียก `onDone()` แล้ว Today reload จาก repo. การเปลี่ยน schedule/target มีผลตั้งแต่การคำนวณครั้งถัดไปเท่านั้น ไม่เขียนทับ log เก่า; แสดงคำอธิบายนี้ใกล้ส่วนกำหนดการ.

### 3.3 Archive — พักไว้โดยไม่ลบประวัติ

ปุ่ม `เก็บถาวร` แสดง confirmation สั้น ๆ ใน detail modal: “ซ่อนจากรายการ Today แต่ยังเก็บประวัติและสถิติไว้”. หลังยืนยัน `repo.updateHabit(id, { archivedAt: timestamp })`; Today ซ่อนจาก Active และแสดงใน Archived. ใน Archived ให้ปุ่ม `กู้คืน` เคลียร์ `archivedAt` และนำกลับ Active. Archive ไม่เปลี่ยน logs, badges หรือ rewards.

### 3.4 Delete — ยืนยันลบและสร้าง tombstone

`DeleteHabitDialog` ระบุชื่อ habit และบอกชัดว่ารายการจะหายจาก Active/Archived และซิงก์เป็นรายการลบ; ประวัติ logs ไม่ถูก hard-delete. ใช้ปุ่มยืนยันที่ระบุ `ลบ habit นี้` คู่กับปุ่ม `ยกเลิก`; เมื่อยืนยันเรียก `repo.removeHabit(id)` เท่านั้น. ไม่ทำ hard-delete และไม่เพิ่มปุ่มกู้คืนจาก tombstone ในรอบนี้.

## 4. รายการคอมโพเนนต์

| คอมโพเนนต์ | สถานะ/หน้าที่ |
|---|---|
| `EditHabit.tsx` | มีแล้ว; ปรับเป็นฟอร์มแบ่ง section พร้อม preview และข้อความเรื่องประวัติเดิม |
| `DeleteHabitDialog.tsx` | ใหม่; dialog ยืนยัน soft delete และอธิบายผลกับประวัติ |
| `ArchiveHabitDialog.tsx` | ใหม่; ยืนยัน archive พร้อมแจ้งว่ากู้คืนได้; restore จากรายการ Archived ทำทันทีพร้อม feedback |
| `PinHabitButton.tsx` | ใหม่; toggle pin พร้อม label, pressed state, และ live feedback |
| `HabitSortControls.tsx` | ใหม่; เปิด/ปิด reorder mode และยืนยันการเรียง |
| `ReorderableHabitList.tsx` | ใหม่; drag handle + ปุ่มขึ้น/ลง; ใช้ทั้งรายการหลักและกลุ่มปักหมุด |
| `HabitDetailModal.tsx` | มีแล้ว; จุดเข้าแก้ไข, archive/restore, delete dialog |
| `Today.tsx` | เรียงกลุ่ม, persist pin/reorder, reload จาก repo; archive list ปัจจุบันนำกลับมาใช้ |

## 5. Data flow และ repo contract

ใช้ repo เป็น source of truth แบบเดียวกับ player profile:

- Edit: `await repo.updateHabit(habit.id, patch)` → `onDone()` → `reload()`.
- Archive/restore: `await repo.updateHabit(habit.id, { archivedAt: new Date().toISOString() | null })`.
- Delete: `await repo.removeHabit(habit.id)`; repo สร้าง tombstone และ sync LWW จัดการการ merge.
- Pin: เสนอเพิ่ม `pinnedAt?: string | null` ใน `HabitRecord`/`HabitPatch`; ปักหมุดกำหนด timestamp, เลิกปักหมุดเป็น `null`.
- Reorder: ใช้ `order?: number` ที่มีอยู่แล้ว; สร้างลำดับต่อเนื่องในแต่ละกลุ่ม แล้วบันทึก `repo.updateHabit` ให้เฉพาะ records ที่ตำแหน่งเปลี่ยน.
- Add Habit: ถ้า `order` ว่าง ให้ต่อท้ายท้ายกลุ่มที่ไม่ปักหมุด; เริ่ม `pinnedAt: null`.

UI อัปเดตแบบ optimistic ได้ แต่ถ้าการบันทึกล้มเหลวให้ rollback แล้วแจ้งข้อผิดพลาด. Reload/subscribe ยังคงใช้รายการ repo; ไม่เก็บ order/pin แยกไว้ใน localStorage. ให้ Habit Backend ยืนยันว่า optional `pinnedAt` ผ่าน `isValidSyncItem`/PocketBase transport และการ merge ได้โดยไม่เพิ่ม migration.

## 6. แนวทางภาพและการเข้าถึง

- ใช้ Fredoka สำหรับหัวข้อ/ชื่อ habit และ Nunito สำหรับฟอร์ม/คำอธิบาย ตาม font tokens ที่มีอยู่.
- ใช้ `--surface`, `--surface-raised`, `--text`, `--muted`, `--border`, `--accent`, `--danger`; ไม่กำหนดพื้นหลังขาวตายตัว เพื่อรองรับ light/dark theme.
- สีสวอตช์ใช้ hue ประจำ habit; ปุ่ม pin ใช้ accent และสถานะ pinned ใช้ไอคอน/ข้อความร่วมกับสี.
- Dialog ต้องมี accessible name, Escape/ปุ่มยกเลิก, focus handling และ focus-visible. Drag ต้องมีปุ่ม reorder ที่ใช้ keyboard ได้.
- Motion จำกัดไว้ที่ feedback หลังบันทึก/ปักหมุด และเคารพ `prefers-reduced-motion`.

## 7. เกณฑ์รับงาน

- แก้ทุก field ที่รองรับแล้วบันทึกผ่าน `repo.updateHabit`; ข้อมูล logs เดิมและ badge awards ยังอยู่.
- Archive ซ่อน habit จาก Active Today; restore นำกลับมาโดย history ไม่เปลี่ยน.
- Delete เรียก tombstone ผ่าน `repo.removeHabit`; ไม่มี hard-delete และ sync merge ไม่ทำให้ habit กลับมา.
- Pin อยู่เหนือรายการอื่นหลัง reload; reorder มีผลบน Today และคงลำดับหลัง reload/ข้ามอุปกรณ์.
- Reorder/pin ใช้ keyboard ได้, รองรับมือถือ, และแสดงสถานะผิดพลาดเมื่อ save ไม่ผ่าน.
- Typecheck/build ผ่าน; ทดสอบ repo/sync สำหรับ tombstone, pin metadata และลำดับซ้ำ/ชนกันก่อนปิดสปรินต์.

## 8. แผนแบ่งส่ง

1. **Lifecycle basics:** polish EditHabit, confirm archive/delete, archive restore และทดสอบ tombstone.
2. **Today organization:** เพิ่ม pin/order metadata, sort/pin UI และ persistence ผ่าน repo.
3. **Sync verification:** ทดสอบ merge หลายอุปกรณ์, order ชนกัน, archived habit ที่ถูก restore และ tombstone ชนะ record เก่า.
