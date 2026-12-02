# Backend Blueprint: Habit Lifecycle Management (Edit, Tombstone Delete, Archive, Reorder & Pin)

**วันที่:** 2026-12-02  
**ผู้จัดทำ:** Habit Backend ⚙️  
**ผู้รับแผน:** Habit Manager 👔 (เพื่ออนุมัติก่อนลงมือพัฒนา), Habit Frontend / UXUI 🎨, Habit QA Test 🧪  
**สถานะ:** Draft — รออนุมัติจาก Habit Manager 👔 (ยังไม่มีการแก้โค้ด production)  
**ขอบเขต:** `packages/core/src/repo.ts`, `packages/db/schema.sql`, `packages/core/test/{repo,merge,pocketbase-transport}.test.ts` (ไม่ต้องเพิ่ม PocketBase migration)  
**อ้างอิง:** `AGENTS.md` (Gap Roadmap #1), `docs/superpowers/specs/2026-11-01-habit-lifecycle-and-core-design.md`, `backend/pocketbase/pb_migrations/1_records.js`

---

## 1. สรุปการตรวจโค้ดปัจจุบัน (Codebase Audit & Gap Analysis)

จากการตรวจสอบโค้ดจริงบน `main` (หลังคอมมิท `a0cc569`, `000c9c4`) พบว่าโครงสร้างพื้นฐานบางส่วนมีอยู่แล้ว แต่ยังมีช่องว่างสำคัญด้าน domain contract, atomic reorder, pin, validation และ test coverage:

| ความสามารถ | สถานะปัจจุบันใน repo | ช่องว่างที่ต้องปิดในสปรินต์นี้ |
|---|---|---|
| **1. Edit Habit** (`name`, `target`, `unit`, `color`, `icon`, `schedule`) | มี `repo.updateHabit(id, patch)` (`repo.ts:237`) และหน้า `EditHabit.tsx` แล้ว | `updateHabit()` ยังไม่มี domain validation (เช่น `name` ว่าง, `target <= 0`, `color` นอก `HUES`, `order` เป็น `NaN`/Infinity) และ `isValidItem()` ตรวจแค่ `name`/`group` |
| **2. Tombstone Delete** (`deletedAt`) | มี `repo.removeHabit(id)` ตั้ง `deletedAt = updatedAt = now` (`repo.ts:243`) และ `listHabits()` กรอง `!deletedAt` แล้ว | ยังขาดการตกลงนโยบาย child records (`logs`/`badges`/`rewards`) เมื่อลบ habit และยังไม่มี test ยืนยัน `habits` tombstone wins on tie ใน `merge.test.ts` กับการซิงก์ลบข้ามเครื่องใน `pocketbase-transport.test.ts` |
| **3. Archive / Unarchive** (`archivedAt`) | `HabitRecord` และ `HabitPatch` มี `archivedAt?: string \| null` (`repo.ts:25,106`) และ `Today.tsx` กรองเอง | ยังไม่มีเมธอด `archiveHabit(id)` / `unarchiveHabit(id)`, `listHabits()` ยังไม่รองรับ `{ includeArchived?: boolean }` และยังไม่มี unit tests ฝั่ง repo/merge/PocketBase |
| **4. Reorder** (`order`) | `HabitRecord` มี `order?: number` (`repo.ts:26`), `ambientWidget.ts` ใช้เรียง | ยังไม่มี `reorderHabits(orderedIds)` แบบ atomic (1 `save()` ต่อการลากเรียง), `addHabit()` ยังไม่กำหนดค่าเริ่มต้น `order`, และยังไม่มีฟังก์ชันเรียงมาตรฐาน `sortHabits()` |
| **5. Pin** (`pinnedAt`) | **ยังไม่มี** ใน `HabitRecord`, `HabitPatch`, `repo.ts` หรือ `packages/db/schema.sql` | ต้องเพิ่ม `pinnedAt?: string \| null`, เมธอด `pinHabit(id)` / `unpinHabit(id)`, การจัดเรียง pinned ขึ้นบนใน `sortHabits()`, และคอลัมน์ `pinned_at` ใน `schema.sql` |
| **6. Sync & PocketBase** | `'habits'` อยู่ใน `records.entity` ตั้งแต่ `1_records.js` และเก็บ payload เต็มในคอลัมน์ `records.data` (JSON, 200KB) | **ไม่ต้องเพิ่ม PocketBase migration** — เพียงขยาย `isValidItem()` ใน `repo.ts` ให้ตรวจฟิลด์ใหม่แบบ backward-compatible และเพิ่มชุดทดสอบซิงก์ข้ามอุปกรณ์ |

---

## 2. Data Contract & Schema Changes

### 2.1 `packages/core/src/repo.ts` — ขยาย `HabitRecord` และ `HabitPatch`

```ts
export interface HabitRecord {
  id: string;
  name: string;
  kind: 'boolean' | 'quantitative';
  quit?: boolean;
  target: number;
  unit?: string;
  schedule: Schedule;
  startDate: LogicalDate;
  templateId?: string;
  reminderTime?: string;
  reminderTimes?: string[];
  icon?: string;
  color?: Hue;
  step?: number;
  archivedAt?: string | null; // ISO-8601 UTC เมื่อเก็บถาวร; null = ใช้งานอยู่
  pinnedAt?: string | null;   // [NEW] ISO-8601 UTC เมื่อปักหมุด; null = ไม่ปักหมุด
  order?: number;             // ดัชนีลำดับแสดงผล (finite number, ยิ่งน้อยยิ่งอยู่บน)
  group?: 'supplements';
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;  // Tombstone เท่านั้น ห้ามลบจริง
}
```

**เหตุผลที่เลือก `pinnedAt?: string | null` แทน `pinned?: boolean`:**
1. สอดคล้องกับรูปแบบ nullable timestamp เดิมของทั้ง repo (`archivedAt`, `deletedAt`, `doneAt`).
2. ใช้เรียงลำดับระหว่างนิสัยที่ปักหมุดหลายรายการได้อย่างคงที่ (deterministic tie-breaker).
3. การยกเลิกปักหมุดส่งค่า `null` ชัดเจนซึ่งคงอยู่หลัง `JSON.stringify` ใน PocketBase `records.data` ต่างจาก `undefined` ที่ถูกตัดทิ้งตอน serialize.

เพิ่ม `'pinnedAt'` เข้า `HabitPatch` และกำหนด `ListHabitsOptions`:

```ts
export interface ListHabitsOptions {
  includeArchived?: boolean; // default: true เพื่อ backward-compatible กับ Today.tsx เดิม
}
```

### 2.2 PocketBase Migration & Transport (`backend/pocketbase/` & `pocketbase-transport.ts`)

- **ไม่ต้องสร้าง PocketBase migration ใหม่** เนื่องจาก:
  - `backend/pocketbase/pb_migrations/1_records.js` มี `'habits'` อยู่ใน `records.entity` แล้ว
  - `packages/core/src/pocketbase-transport.ts` มี `'habits'` อยู่ใน `ENTITIES` และ push/pull อ็อบเจกต์ `HabitRecord` ทั้งก้อนในคอลัมน์ `records.data` (JSON, `maxSize: 200000`)
  - ฟิลด์ `pinnedAt`, `archivedAt`, `order`, `deletedAt` จะ round-trip ข้ามอุปกรณ์โดยอัตโนมัติ

### 2.3 Portable SQL Schema (`packages/db/schema.sql`)

- เพิ่มคอลัมน์ `pinned_at TEXT` ในตาราง `habits` (ถัดจาก `archived_at TEXT` บรรทัด 60) เพื่อรักษาความสอดคล้องของ SQLite/Postgres schema สำหรับอนาคต

---

## 3. Repository API & Domain Semantics (`packages/core/src/repo.ts`)

### 3.1 เมธอดที่เพิ่ม / ปรับปรุงใน `HabitRepo`

```ts
export interface HabitRepo {
  listHabits(options?: ListHabitsOptions): Promise<HabitRecord[]>;
  addHabit(input: NewHabit): Promise<HabitRecord>;
  updateHabit(id: string, patch: HabitPatch): Promise<HabitRecord>;
  archiveHabit(id: string): Promise<HabitRecord>;
  unarchiveHabit(id: string): Promise<HabitRecord>;
  pinHabit(id: string): Promise<HabitRecord>;
  unpinHabit(id: string): Promise<HabitRecord>;
  reorderHabits(orderedIds: string[]): Promise<HabitRecord[]>;
  removeHabit(id: string): Promise<void>;
  // ... เมธอด logs / rewards / badges / playerProfile / tasks เดิมคงไว้ทั้งหมด
}
```

### 3.2 กฎการทำงานของแต่ละเมธอด

1. **`addHabit(input)`**
   - ตรวจ `input.name.trim().length > 0` และ `input.target > 0` (โยน `RangeError` หากไม่ผ่าน)
   - หาก `input.order === undefined` ให้กำหนดเป็น `maxOrderOfLiveHabits + 1` (หรือ `0` หากยังไม่มีนิสัย) เพื่อให้การเรียงลำดับเริ่มต้นคงที่ทันที
   - เซตค่าเริ่มต้น `archivedAt: input.archivedAt ?? null`, `pinnedAt: input.pinnedAt ?? null`, `deletedAt: null`

2. **`updateHabit(id, patch)`**
   - ตรวจว่า habit ยังมีชีวิต (`liveHabit(id)` — หากถูกลบแล้วโยน `RangeError`)
   - Domain validation (โยน `RangeError` เมื่อไม่ถูกต้อง):
     - `patch.name !== undefined` → ต้องเป็น non-empty string หลัง `.trim()`
     - `patch.target !== undefined` → ต้องเป็น finite number `> 0`
     - `patch.step !== undefined` → ต้องเป็น finite number `> 0`
     - `patch.color !== undefined` → ต้องอยู่ใน `HUES`
     - `patch.order !== undefined` → ต้องเป็น finite number
     - `patch.archivedAt !== undefined` → ต้องเป็น `string | null`
     - `patch.pinnedAt !== undefined` → ต้องเป็น `string | null`
   - อัปเดต `updatedAt = now().toISOString()` เสมอ เพื่อให้ LWW sync ดันการแก้ไขขึ้น PocketBase

3. **`archiveHabit(id)` & `unarchiveHabit(id)`**
   - `archiveHabit(id)`: เรียกบน `liveHabit(id)` ตั้ง `archivedAt = now().toISOString()` และ `updatedAt = at` (หาก archived อยู่แล้วให้ idempotent คืนค่าเดิมหรืออัปเดตเฉพาะเมื่อยังไม่ archived)
   - `unarchiveHabit(id)`: ตั้ง `archivedAt = null` และ `updatedAt = now().toISOString()`
   - **คงข้อมูลทั้งหมด:** ไม่แตะต้อง `logs`, `rewards`, `badges`, `pinnedAt`, `order` — เมื่อ unarchive กลับมา ประวัติ สตรีค และสถานะปักหมุดจะยังอยู่ครบ
   - **`listHabits({ includeArchived: false })`**: กรอง `!h.deletedAt && !h.archivedAt` ช่วยให้หน้า Today ไม่ต้องกรองซ้ำเอง (ค่า default `includeArchived = true` ไม่ทำลาย caller เดิม)

4. **`pinHabit(id)` & `unpinHabit(id)`**
   - `pinHabit(id)`: ตั้ง `pinnedAt = now().toISOString()`, `updatedAt = at` (idempotent หากปักหมุดอยู่แล้ว)
   - `unpinHabit(id)`: ตั้ง `pinnedAt = null`, `updatedAt = now().toISOString()`

5. **`reorderHabits(orderedIds: string[])`**
   - ตรวจ duplicate id / unknown live id (กรองเฉพาะ live ids ที่รู้จัก หรือโยน `RangeError` เมื่อเจอ id ที่ไม่มีอยู่จริง — แนะนำโยน `RangeError` เพื่อกัน caller ส่ง id ผิดเงียบ ๆ)
   - กำหนดลำดับใหม่ `0, 1, 2, ...` ให้ habit ใน `orderedIds` และต่อท้ายด้วย live habit อื่นที่ไม่ได้อยู่ใน `orderedIds` ตามลำดับเดิม
   - **LWW Optimization:** อัปเดต `order` และ `updatedAt = at` **เฉพาะ habit ที่ค่า `order` เปลี่ยนจริง** เพื่อไม่ให้ทุก record กลายเป็น dirty พร้อมกันและลดโอกาสชน LWW ข้ามอุปกรณ์
   - **Atomic Save:** เรียก `save()` เพียง **1 ครั้ง** ต่อการเรียก `reorderHabits()` (เหมือนแพทเทิร์น `addCompletionWithReward`)

6. **`removeHabit(id)` — Tombstone Only**
   - ห้ามใช้ `Array.prototype.filter` / `splice` / `DELETE`
   - ตั้ง `habit.deletedAt = habit.updatedAt = now().toISOString()` แล้วเรียก `save()`
   - **ข้อตัดสินใจที่เสนอให้ Habit Manager 👔 ยืนยัน (Cascade Policy):**
     - **Option A (แนะนำ — Non-destructive Gamification History):** `removeHabit(id)` ทำ tombstone เฉพาะ `HabitRecord` เท่านั้น ไม่ลบ `rewards` และ `badges` เพื่อให้ XP/Gold/Badge ที่ผู้ใช้เคยทำได้ไม่ถูกริบคืน ส่วน `listHabits()` ซ่อน habit ที่ถูกลบแล้วทั้งหมด
     - **Option B (Cascade Logs Tombstone):** ทำ tombstone ให้ `habit_logs` ที่อ้างถึง `habitId` ด้วย (ทั้งใน `removeHabit` และ `merge()` เหมือนแพทเทิร์น `removeLog` → `rewards`) แต่ยังเก็บ `rewards`/`badges` ไว้

### 3.3 Pure Sorting Helper (`sortHabits`)

ส่งออกฟังก์ชันบริสุทธิ์ `sortHabits(habits: readonly HabitRecord[]): HabitRecord[]` จาก `packages/core/src/repo.ts`:
1. Active habits (`!archivedAt`) มาก่อน Archived habits (`!!archivedAt`)
2. ภายใน Active habits: Pinned (`!!pinnedAt`) มาก่อน Unpinned (`!pinnedAt`)
3. ภายในกลุ่มเดียวกัน: เรียงตาม `order ?? Number.MAX_SAFE_INTEGER` (น้อยไปมาก) → `pinnedAt` (น้อยไปมาก สำหรับกลุ่ม pinned) → `createdAt` (น้อยไปมาก) → `id` (lexicographical)

`listHabits()` คืนรายการที่ผ่าน `sortHabits()` แล้วเสมอ เพื่อให้ลำดับแสดงผลตรงกันทุกอุปกรณ์และทุกหน้าจอ

---

## 4. Sync, LWW & Tombstone Rules (`snapshot()`, `merge()`, `isValidItem()`)

### 4.1 `isValidItem()` สำหรับ `'habits'` (Backward-Compatible)

```ts
if (item.entity === 'habits') {
  return (
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    (record.group === undefined || record.group === 'supplements') &&
    (record.color === undefined || HUES.includes(record.color as Hue)) &&
    (record.order === undefined || (typeof record.order === 'number' && Number.isFinite(record.order))) &&
    (record.archivedAt === undefined || record.archivedAt === null || typeof record.archivedAt === 'string') &&
    (record.pinnedAt === undefined || record.pinnedAt === null || typeof record.pinnedAt === 'string')
  );
}
```

- ข้อมูล habit เก่าที่ไม่มี `archivedAt`, `pinnedAt`, `order` ยังผ่านการตรวจ 100%
- ข้อมูลเสีย (เช่น `order: NaN`, `color: 'invalid'`, `pinnedAt: 123`) ถูกข้ามอย่างปลอดภัย

### 4.2 LWW & Tombstone Tie-Break

- `versionOf(record)` ใช้ `deletedAt` หากใหม่กว่า `updatedAt ?? createdAt`
- `wins(incoming, local)`: เวอร์ชันใหม่กว่าชนะ และ **เมื่อเวอร์ชันเท่ากัน (`a === b`) tombstone (`deletedAt != null`) ชนะ live copy เสมอ** ป้องกันนิสัยที่ถูกลบกลับมามีชีวิตเมื่อซิงก์กับอุปกรณ์ออฟไลน์
- `snapshot()` รวม `HabitRecord` ที่มี `deletedAt` เสมอเพื่อดัน tombstone ขึ้น PocketBase

---

## 5. แผนการทดสอบแบบ TDD (Unit Test Matrix)

### 5.1 `packages/core/test/repo.test.ts`
1. `habits: updateHabit edits name/target/unit/color/icon/schedule, bumps updatedAt, and rejects invalid patch`
2. `habits: archiveHabit & unarchiveHabit toggle archivedAt without losing logs, listHabits({ includeArchived: false }) hides archived`
3. `habits: pinHabit & unpinHabit toggle pinnedAt and sortHabits places pinned first deterministically`
4. `habits: reorderHabits updates changed orders atomically in one save and preserves order across storage reload`
5. `habits: removeHabit keeps tombstone in snapshot and persists deletion across createStorageRepo reload`

### 5.2 `packages/core/test/merge.test.ts`
6. `merge: habits tombstone wins on equal version tie and live copy never resurrects deleted habit`
7. `merge: habits LWW converges edit, archive/unarchive, pin/unpin, and order updates across versions`
8. `merge: habits accepts legacy records without optional lifecycle fields and rejects malformed order/color/archivedAt/pinnedAt`

### 5.3 `packages/core/test/pocketbase-transport.test.ts`
9. `habits lifecycle (edit, archive/unarchive, pin/unpin, reorder, tombstone delete) converges across two devices through PocketBase`

---

## 6. ขั้นตอนการส่งมอบเมื่อแผนได้รับอนุมัติ (Execution & Verification Gate)

1. **Red (TDD):** เขียน unit tests ทั้ง 9 เคสใน `repo.test.ts`, `merge.test.ts`, `pocketbase-transport.test.ts` และยืนยัน fail ก่อนแก้โค้ด
2. **Green (Core + Schema):** แก้ไข `packages/core/src/repo.ts` และ `packages/db/schema.sql` ให้ผ่านทุกเคสโดยไม่แก้ `pocketbase-transport.ts` และไม่เพิ่ม migration ที่ไม่จำเป็น
3. **Verify Gate (ต้อง exit 0 ทุกคำสั่ง):**
   - `node --test --experimental-strip-types packages/core/test/*.test.ts` (ผ่าน 100%)
   - `bun run --cwd apps/web typecheck`
   - `bun run --cwd apps/web build`
4. **Handoff:**
   - **Habit Frontend / UXUI 🎨:** เชื่อมปุ่ม Pin/Unpin, Drag/Move Reorder (`repo.reorderHabits`), Archive/Unarchive (`repo.archiveHabit`/`unarchiveHabit`), และ Delete confirmation (`repo.removeHabit`) บน `Today.tsx` / `HabitDetailModal.tsx`
   - **Habit QA Test 🧪:** ยืนยัน DoD ทั้งหมด (edit/archive/pin/reorder/tombstone delete + cross-device sync + typecheck/build)

---

## 7. ประเด็นขอการยืนยันจาก Habit Manager 👔 ก่อนเริ่มเขียนโค้ด

1. **Cascade Policy เมื่อ `removeHabit(id)`:** ยืนยันเลือก **Option A** (tombstone เฉพาะ habit คง XP/Gold/Badges เดิมไว้) หรือ **Option B** (cascade tombstone ไปยัง `habit_logs` ของ habit นั้นด้วย)?
2. **Pin behavior บนนิสัยที่ Archive:** ยืนยันให้เก็บค่า `pinnedAt` เดิมไว้ (unarchive แล้วกลับมาปักหมุดเหมือนเดิม โดย Today กรอง `!archivedAt` อยู่แล้ว) หรือให้ล้าง `pinnedAt = null` ทันทีตอน archive?
