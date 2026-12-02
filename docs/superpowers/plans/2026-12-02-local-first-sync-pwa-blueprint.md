# Local-First Sync & Offline-First PWA — Actionable Blueprint (รอบประจำชั่วโมง 2026-12-02)

## 1. หัวข้อคู่แข่งที่วิเคราะห์รอบนี้
**Local-First Sync Architecture & Offline-First PWA** — คู่แข่งหลักคือ **Loop Habit Tracker** (local-first SQLite, ออฟไลน์ได้สนิท ซิงก์เสริม), **Streaks** (local-first, iCloud ซิงก์เสริม), เสริมด้วย **Habitica** (cloud-first ต้องมีบัญชีจึงใช้งานได้)

## 2. กลไกคู่แข่งที่ถอดรหัส (Mechanism)

| กลไก | Loop | Streaks | Habitica | ของเรา (ปัจจุบัน) |
|---|---|---|---|---|
| Local-first (เก็บหลักบนเครื่อง) | ✅ SQLite | ✅ Local storage | ❌ Cloud-first | ✅ localStorage + PocketBase |
| ออฟไลน์เช็คอินได้ | ✅ | ✅ | ⚠️ จำกัด | ✅ เช็คอินออฟไลน์ได้ |
| ซิงก์ข้ามอุปกรณ์ | ⚠️ เสริม (ไม่เน้น) | ⚠️ iCloud | ✅ คล้าย PocketBase | ✅ PocketBase LWW sync |
| Service Worker / ติดตั้งเป็นแอป | ❌ (แอปเนทีฟ) | ❌ (แอปเนทีฟ) | ❌ | ❌ ยังไม่มี PWA |
| Web App Manifest (Add to Home Screen) | — | — | — | ❌ ยังไม่มี manifest |
| offline badge / ตัวบอกสถานะซิงก์ | ✅ (สถานะออฟไลน์ชัดเจน) | ✅ | ⚠️ | ⚠️ ข้อความใน AccountBar เท่านั้น |
| Background sync (ซิงก์เมื่อกลับออนไลน์) | ✅ | ✅ | ✅ | ⚠️ ซิงก์เฉพาะตอนแอปเปิด 30 วินาที/ครั้ง |
| Last-synced แสดงชัดเจนถาวร | ✅ | ✅ | ⚠️ | ⚠️ เก็บในหน่วยความจำเท่านั้น |
| ระบบแก้ไขความขัดแย้ง (conflict UI) | ⚠️ LWW อัตโนมัติ | ⚠️ | ⚠️ | ⚠️ LWW ในโดเมน แต่ไม่มี UI แสดงความขัดแย้ง |

## 3. User Journey ของคู่แข่ง (Loop)
1. เปิดแอป → ใช้งานได้ทันที แม้ไม่มีอินเทอร์เน็ต (local-first)
2. เช็คอินนิสัย → บันทึกลง SQLite บนเครื่องทันที
3. ปิดแอป / ออฟไลน์ → ข้อมูลยังคงอยู่ ไม่เสียหาย
4. กลับออนไลน์ → ซิงก์การเปลี่ยนแปลงข้ามอุปกรณ์อัตโนมัติ
5. ติดตั้งเป็นแอปบนหน้าจอหลัก → เปิดเร็ว ไม่ต้องผ่านเบราว์เซอร์

## 4. Gap Analysis (ช่องว่างกับสถานะปัจจุบันของเรา)

### ✅ ครบแล้ว (โดเมน + transport)
- โดเมนซิงก์ใน `packages/core/sync.ts` (sync engine), `packages/core/src/pocketbase-transport.ts` (LWW transport, ENTITIES, tombstone tie-break)
- `apps/web/src/sync-runner.ts`: online/offline detection, interval 30 วินาที, debounce 2 วินาที, `SyncStatus` {syncing\|idle\|offline\|error, lastSyncedAt, error}
- `apps/web/src/components/AccountBar.tsx`: แสดงข้อความสถานะซิงก์ ("Syncing…", "Offline. Changes sync when you reconnect.", "Synced HH:MM")
- Extra: LWW tie-break (tombstone ชนะเมื่อเวอร์ชันเท่ากัน), user-isolation ผ่าน `records.entity`

### ❌ ยังขาด (ควรทำในสปรินต์ถัดไป)
1. **ยังไม่มี PWA** — `vite.config.ts` มีเฉพาะ react plugin ไม่มี `vite-plugin-pwa`, ไม่มี service worker, ไม่มี `manifest.json` ติดตั้งเป็นแอปบนหน้าจอหลักไม่ได้
2. **ยังไม่มี offline badge เด่นชัด** — มีแค่ข้อความเล็กๆ ใน AccountBar ไม่มีตัวบอกสถานะออฟไลน์/ออนไลน์บนหน้าหลัก
3. **ยังไม่มี background sync** — ซิงก์เฉพาะตอนแอปเปิดอยู่ (interval 30 วินาที) ปิดแท็บแล้วหยุดซิงก์
4. **lastSyncedAt เก็บแค่ในหน่วยความจำ** — รีเฟรชหน้าแล้วค่า lastSyncedAt หาย ไม่แสดงให้ผู้ใช้เห็นอย่างถาวร
5. **ยังไม่มี UI แสดงความขัดแย้งของซิงก์** — โดเมนแก้โดย LWW อัตโนมัติ แต่ผู้ใช้ไม่เห็นว่าเกิดอะไรขึ้นเมื่อมีการแก้ไขนิสัยเดียวกันข้ามอุปกรณ์

## 5. Actionable Blueprint (ข้อเสนอแนะทำได้จริง)

### 5.1 Frontend (Habit Frontend / UXUI 🎨) — รับผิดชอบหลัก
**ไฟล์ใน `apps/web/src/`:**
1. **ติดตั้ง `vite-plugin-pwa` + สร้าง `public/manifest.json`** — name, short_name, icons, theme_color, background_color, start_url, display: standalone. ผู้ใช้ติดตั้งเป็นแอปบนหน้าจอหลักได้ เปิดเร็วแม้ออฟไลน์
2. **Service Worker** — cache App Shell (HTML/CSS/JS) เปิดแอปได้แม้ออฟไลน์, มี offline fallback หน้า
3. **Offline Badge** — วางบน Topbar/หน้าหลัก แสดงสถานะออฟไลน์/ออนไลน์แบบชัดเจน (สีแดงเมื่อออฟไลน์, เขียวเมื่อออนไลน์)
4. **Last-synced indicator** — แสดงเวลาซิงก์ล่าสุดอย่างถาวร (persist ใน localStorage) ไม่ใช่แค่ในหน่วยความจำของ `sync-runner.ts`
5. **Sync Conflict UI** — เมื่อมีการแก้ไขนิสัยเดียวกันข้ามอุปกรณ์ แสดงแจ้งเตือนและให้ผู้ใช้เลือกเวอร์ชันที่ต้องการ (LWW เป็นค่าเริ่มต้นตามโดเมนที่มีอยู่แล้ว)

### 5.2 Backend (Habit Backend ⚙️) — สนับสนุน
- โดเมนซิงก์ (`sync.ts`, `pocketbase-transport.ts`) ครบแล้ว **ไม่ต้องแก้โค้ด core**
- เสริม: เก็บ `lastSyncedAt` ต่อ user ใน PocketBase (เช่น `users` metadata หรือ collection `records`) เพื่อแสดงเวลาซิงก์ล่าสุดข้ามอุปกรณ์ได้แม้เปลี่ยนเครื่อง
- เสริม: ถ้าต้องการซิงก์ต่อเนื่องเมื่อปิดแท็บ ต้องอาศัย Service Worker (frontend) หรือ native background sync / Push API (รุ่นต่อไป)

### 5.3 Manager (Habit Manager 👔) — รับทราบและจัดลำดับความสำคัญ
- สปรินต์นี้ขอแนะนำให้ดำเนิน Frontend เท่านั้น (PWA + offline badge + last-synced)
- ลำดับแนะนำ: vite-plugin-pwa/manifest → service worker → offline badge → last-synced → sync conflict UI
- QA ต้องทดสอบ: ปิดอินเทอร์เน็ตแล้วเช็คอินได้, กลับออนไลน์แล้วซิงก์อัตโนมัติ, ติดตั้งเป็นแอปได้, แสดง offline badge ถูกต้อง, last-synced ไม่หายเมื่อรีเฟรชหน้า

## 6. ข้อมูลอ้างอิง (หลักฐานในรอบนี้)
- `apps/web/src/sync-runner.ts` — sync engine, SyncStatus, online/offline detection, interval 30s
- `apps/web/src/components/AccountBar.tsx` — แสดงข้อความสถานะซิงก์
- `packages/core/src/sync.ts` — sync engine (pure)
- `packages/core/src/pocketbase-transport.ts` — LWW transport, ENTITIES, tombstone tie-break
- `apps/web/vite.config.ts` — มีเฉพาะ react plugin **ไม่มี PWA**
- `apps/web/public/` — **ไม่มี manifest.json**
- `node --test packages/core/test/*.test.ts` = 702/702 ผ่าน (รอบก่อนหน้า)
- `bun run --cwd apps/web typecheck` & `build` = exit 0 (รอบก่อนหน้า)

## 7. สิ่งที่ตรวจสอบไม่ได้ในรอบนี้
- ประสิทธิภาพจริงของ Service Worker บนมือถือ (iOS Safari กับ Android Chrome ต่างกัน)
- การซิงก์พื้นหลังเมื่อปิดแท็บโดยสมบูรณ์ (ต้อง native background sync หรือ Push API)
- พฤติกรรม conflict resolution จริงเมื่อมีผู้ใช้สองคนแก้ไขนิสัยเดียวกันพร้อมกัน

---
จัดทำโดย: Habit Competitor RE 🕵️‍♂️ (agent-17cf977d-be63-43d9-bac7-df41184d0da2)
วันที่: 2026-12-02 16:00 (Asia/Bangkok)
ส่งต่อ: Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️
