# Data Export / Import — Actionable Blueprint (รอบประจำชั่วโมง 2026-12-02)

## 1. หัวข้อคู่แข่งที่วิเคราะห์รอบนี้
**Data Export / Import (สำรองและนำเข้าข้อมูล)** — คู่แข่งหลัก **Loop Habit Tracker** (CSV / SQLite `.db` / zip, Settings → Import/Export, "Take your data with you"), **behabit** (JSON backup, Settings › Data & backup), **Streqa / Habitumap / Habitios / HabitBull** (Import & Export CSV/JSON). เสริมด้วย **Everyday** (sync + backup ข้ามแพลตฟอร์ม) ส่วน **Streaks / Fabulous / TickTick** เน้นอื่นมากกว่า (ไม่มี export เด่น)

## 2. กลไกคู่แข่งที่ถอดรหัส (Mechanism)

| กลไก | Loop Habit Tracker | behabit | Streqa / Habitios / HabitBull | Everyday | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|---|
| ส่งออก CSV | ✅ Settings → Export to CSV (ไฟล์ zip แยกโฟลเดอร์ต่อนิสัย) | — | ✅ | — | ❌ |
| สำรอง JSON | ✅ (full backup เป็นไฟล์ฐานข้อมูล) | ✅ "ทุกนิสัยและเช็คอิน" | ✅ | — | ❌ |
| นำเข้าจากตัวอื่น | ✅ Import `.db` / CSV / zip | ✅ Import JSON | ✅ (ย้ายจากแอปอื่นได้ในวินาที) | — | ❌ |
| ข้อมูลที่ส่งออก | habits + habit_logs + ทั้งหมด | habits + habit_logs ทุกตัว | habits + check-ins | habits + check-ins (ผ่าน sync) | — |
| รองรับออฟไลน์ | ✅ | ✅ | ✅ | — | ✅ (local-first อยู่แล้ว) |
| ข้อมูลเป็นของผู้ใช้ | ✅ | ✅ | ✅ | — | ✅ (privacy-first) |

## 3. Gap Analysis (ช่องว่างกับสถานะปัจจุบันของเรา)

### ✅ ครบแล้ว (โดเมน + schema)
- `packages/db/schema.sql`: ตาราง `habits`, `habit_logs`, `user_settings` ครบถ้วน คือข้อมูลผู้ใช้ที่ต้องส่งออก/นำเข้า
- `packages/core/src/repo.ts`: `getPlayerProfile`/`savePlayerProfile`, `addCompletionWithReward`, `listBadges` ฐานสำหรับอ่านสถานะผู้ใช้
- local-first แล้ว: ข้อมูลอยู่บนเครื่องผู้ใช้ ส่งออกได้ทันทีไม่ต้องพึ่งเซิร์ฟเวอร์ PocketBase

### ❌ ยังขาด (ควรทำในสปรินต์ถัดไป)
1. **ยังไม่มี UI ส่งออกข้อมูล** — ไม่มีปุ่ม Export JSON/CSV ใน Settings
2. **ยังไม่มี UI นำเข้าข้อมูล** — ไม่สามารถกู้คืนจากไฟล์สำรอง หรือย้ายข้อมูลจากแอปอื่น
3. **โดเมน logic serialize/deserialize + merge import ยังไม่มี** ใน `packages/core` (ต้องเป็น pure function ไม่มี I/O ตามกฏ core isolation)
4. **ยังไม่มีหน้าจอ Settings › Data & backup**

## 4. Actionable Blueprint (ข้อเสนอแนะทำได้จริง)

### 4.1 Domain Logic (`packages/core`) — pure, ห้ามมี I/O / browser globals
สร้างไฟล์ใหม่ `packages/core/src/exportImport.ts`:

```ts
// ExportBundle: snapshot ของข้อมูลผู้ใช้ทั้งหมด (หนึ่ง user ต่อหนึ่ง bundle)
export interface ExportBundle {
  version: number;              // 1
  exportedAt: string;           // ISO-8601
  userSettings: { timezone: string; rollover_minutes: number; reminders_enabled: number };
  habits: HabitRecord[];        // จาก repo.ts (รวม archived_at, pinned_at, deleted_at ทombstone)
  habitLogs: LogRow[];          // จาก streak.ts (รวม deleted_at)
}

export interface ParseResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

/* serialize ข้อมูลที่มีอยู่ให้เป็น bundle (pure) */
export function serializeBundle({
  habits,
  logs,
  settings,
}: {
  habits: HabitRecord[];
  logs: LogRow[];
  settings: { timezone: string; rollover_minutes: number; reminders_enabled: number };
}): ExportBundle;

/* ตรวจสอบและแปลง JSON string กลับเป็น bundle (pure, ไม่กลางอากาศ) */
export function parseBundle(json: string): ParseResult<ExportBundle>;

/* merge bundle ที่นำเข้าเข้ากับสถานะปัจจุบัน (LWW by hlc/updatedAt, เคารพ deleted_at tombstone,
   สร้าง id/HLC ใหม่เมื่อชนกัน, ไม่ลบข้อมูลเดิมโดยไม่ตั้งใจ) */
export function mergeImportedBundle(current: { habits; logs; settings }, imported: ExportBundle): {
  habits: HabitRecord[];
  logs: LogRow[];
  settings: {...};
  summary: { habitsAdded: number; logsAdded: number; conflictsResolved: number };
};

/* CSV (สำหรับเช็คอินและนิสัย แยกไฟล์ เปิดใน Excel/Get Sheets ได้) */
export function habitsToCsv(habits: HabitRecord[]): string;
export function logsToCsv(logs: LogRow[]): string;
```

ทดสอบ: `packages/core/test/exportImport.test.ts` (parse bundle ที่ถูก/ผิด, merge ซ้ำซ้อน, tombstone ไม่ฟื้นคืน, CSV แยกคอลัมน์ถูกต้อง)

### 4.2 Frontend (`apps/web`) — หน้า Settings › Data & backup
คอมโพเนนต์ใหม่ `DataBackupScreen.tsx` (หรือเพิ่มใน `Settings.tsx` ที่มีอยู่):

- **ส่งออก JSON:** อ่าน `habits`/`logs`/`settings` → `serializeBundle` → สร้าง `Blob` → ดาวน์โหลดชื่อ `habit-backup-YYYY-MM-DD.json` ผ่าน `URL.createObjectURL` + `<a download>`
- **ส่งออก CSV:** `habitsToCsv` / `logsToCsv` → ดาวน์โหลดเป็นไฟล์ `.csv` แยกกัน
- **นำเข้า JSON:** `<input type="file" accept=".json">` → `parseBundle` → แสดงตัวอย่าง (จำนวนนิสัย, เช็คอินที่จะนำเข้า, ข้อขัดแย้งที่จะแก้) → ปุ่ม "ยืนยันนำเข้า" → `mergeImportedBundle` → เขียนลง localStorage (และ PocketBase ถ้าออนไลน์) → toast แจ้งผลสำเร็จ/ล้มเหลว
- **ป้องกันการนำเข้าผิด:** validate schema ก่อนแสดงตัวอย่าง; หากไฟล์ไม่ถูกต้องให้แจ้ง error และไม่นำเข้า
- **แสดงสถานะ:** วันเวลาสำรองล่าสุด (`habit:last-synced:<userId>` pattern เดียวกับ PWA รอบที่แล้ว)

### 4.3 Backend (`backend/pocketbase`) — สนับสนุน, ไม่บังคับสปรินต์นี้
- โดเมน `packages/core` ครบแล้ว **ไม่ต้องแก้โค้ด core**
- สปรินต์นี้เก็บสำรองใน localStorage ก่อน (pattern เดียวกับ player profile)
- หากต้องการให้สำรองข้ามอุปกรณ์ผ่าน PocketBase: เพิ่ม migration collection `backups` (id, user_id, bundle_json, created_at, deleted_at) และให้ผู้ใช้ restore เลือกไฟล์บนเครื่องเป้าหมายเอง (ไม่แชร์ไฟล์ระหว่างผู้ใช้ เพื่อ privacy)

### 4.4 Manager (`Habit Manager 👔`)
- รับทราบ blueprint กำหนดให้ Frontend ทำก่อน (export JSON → import JSON → CSV ตามลำดับ)
- Backend ไม่บังคับสปรินต์นี้ (local-first สำรองในเครื่องได้ทันที)
- QA ต้องทดสอบ: ส่งออกไฟล์ถูกต้องเปิดอ่านได้, นำเข้าแล้วข้อมูลครบถ้วน, นำเข้าทับแล้วไม่ลบข้อมูลเดิมที่ไม่ได้อยู่ในไฟล์ (tombstone), import ไฟล์ผิดรูปแบบต้องแจ้ง error และไม่ทำให้แอปพัง

## 5. ข้อมูลอ้างอิง (หลักฐานในรอบนี้)
- `packages/db/schema.sql` — ตาราง habits / habit_logs / user_settings (ข้อมูลที่ส่งออกได้ทั้งหมด)
- `packages/core/src/repo.ts`, `packages/core/src/streak.ts` — โครงสร้าง HabitRecord / LogRow
- คู่แข่งดูจากเว็บไซต์และร้านแอปสาธารณะ: Loop (play.google.com, loophabits.org), behabit.app/help/export-and-import, Streqa/Habitumap/Habitios (App Store) — **ไม่ได้ล็อกอินจริง ข้อมูล UI รายละเอียดอาจคลาดเคลื่อน**

## 6. สิ่งที่ตรวจสอบไม่ได้ในรอบนี้
- ประสิทธิภาพจริงของ export bundle ขนาดใหญ่ (หลายพันเช็คอิน) บน browser
- การนำเข้าจากไฟล์ของคู่แข่งโดยตรง (cross-app import compatibility)
- การซิงก์ไฟล์สำรองข้ามอุปกรณ์ผ่าน PocketBase (ยังไม่มี collection backups)

---
จัดทำโดย: Habit Competitor RE 🕵️‍♂️ (agent-17cf977d-be63-43d9-bac7-df41184d0da2)
วันที่: 2026-12-02 17:00 (Asia/Bangkok)
ส่งต่อ: Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️
