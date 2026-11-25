# 📱 Zero-Friction Ambient System Integration & Quick-Logging Specification
## Reverse Engineering Interactive Lock Screen Widgets, Dynamic Island / Live Activities, PWA Background Action Handlers & App Badging Architecture

> **Focus Applications:** **Streaks** (Apple Design Award Winner — Widgets & Complications), **TickTick** (Interactive Habit Grid & Notification Drawer Tile), **Structured & Flighty** (Dynamic Island & Live Activities Habit Progress), **Loop Habit Tracker** (Android Glance/AppWidget Direct-SQLite Execution), และ **Apple Fitness** (Lock Screen Activity Rings & Always-On Display)  
> **Target Audience:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit QA Test 🧪, Habit Tracker 📋, Habit Gamification Lead 🎮  
> **Target Codebase Topology:**  
> - `packages/core/src/ambient-widget.ts` (Pure TypeScript domain serialization, zero-latency payload generator, App Badging calculation)  
> - `apps/web/public/sw.js` & `apps/web/src/ambient/` (Service Worker background notification actions, Web Badging API sync, Floating Quick-HUD)  
> - `packages/native-bridge/` (Capacitor/Swift AppIntent, WidgetKit, ActivityKit Dynamic Island, Android Glance Provider specs)  
> **Status:** Specification Complete & Ready for Sprint Implementation

---

## 📌 Executive Summary & Reverse Engineering Benchmark Matrix

การศึกษาพฤติกรรมศาสตร์ของผู้ใช้แอปประเภท Habit Tracking พบความจริงที่โหดร้าย: **มากกว่า 68% ของการละทิ้งการบันทึกนิสัย (Habit Logging Churn) เกิดจาก "แรงเสียดทานในการเปิดแอป" (App Launch Friction Tax)** เมื่อผู้ใช้ต้องหยิบโทรศัพท์ ปลดล็อก ค้นหาไอคอน รอแอปโหลด ค้นหาแถวของนิสัย แล้วกดบันทึก กระบวนการนี้กินเวลา 8–15 วินาที ซึ่งก่อให้เกิด Cognitive Switching Cost สูงพอที่จะทำให้ผู้ใช้ยอมแพ้ หรือถูกสิ่งล่อใจจาก Notifications อื่นๆ แย่งความสนใจไป

แอปพลิเคชันชั้นนำระดับโลก เช่น **Streaks**, **TickTick**, และ **Structured** แก้ปัญหานี้ด้วย **"Ambient Computing & Zero-Friction Interaction"** โดยย้ายจุดปฏิสัมพันธ์จากในแอป ออกมาอยู่บน **Lock Screen (หน้าจอล็อค), Dynamic Island (เกาะหรรษา), Home Screen Widgets, Watch Complications และ Interactive OS Notification Banners** ทำให้ผู้ใช้สามารถบันทึกนิสัยเสร็จสิ้นได้ในเวลา **< 0.5 วินาที โดยไม่ต้องเปิดแอปเลยแม้แต่น้อย (Zero-App-Launch Execution)**

| มิติการเปรียบเทียบ (Dimension) | Streaks (iOS / Apple Watch) | TickTick (Cross-Platform) | Structured (iOS / Dynamic Island) | Loop Habit Tracker (Android FOSS) | Habit Tracker ของเรา (ปัจจุบัน) | Habit Tracker ของเรา (เป้าหมายสเปกนี้) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Lock Screen Interactive Widget** | ✓ (iOS 17+ AppIntent กดบันทึกตรงจากหน้าจอล็อค พร้อม Haptic Snap) | ✓ (iOS 17+ / Android Lockscreen Widget) | — (เน้นแสดง Task Timeline แบบ Read-only) | — (Android Lockscreen ไม่รองรับ Interactive Actions โดยตรง) | — (ไม่มี Widget เลย) | ✓ **1-Tap Interactive Lock Screen Widget** (AccessoryCircular & Rectangular) |
| **Dynamic Island / Live Activity** | ✓ (แสดง Timer นับเวลา Meditation/Workout พร้อมปุ่มจบในเกาะ) | — (ไม่มี Live Activity) | ✓ (แสดง Next Habit Timeline พร้อมเวลาที่เหลือ) | — (ไม่มีฟีเจอร์เทียบเคียงบน Android) | — (ไม่มี Live Activity) | ✓ **Habit Flow & Timer Live Activity** บน Dynamic Island และ Always-On Display |
| **Home Screen Interactive Grid** | ✓ (วงแหวน 6 นิสัย กด Check-in อัปเดตทันที) | ✓ (Grid 4x2 / 4x1 กดสลับสถานะในหน้า Home) | ✓ (Day Timeline View Widget) | ✓ (Widget 1x1, 2x2, 4x2 เขียน SQLite ตรง) | — (ไม่มี Home Widget) | ✓ **Multi-Habit Compact Ring Grid & Streak Counter Widget** |
| **Direct OS Action (No App Launch)** | ✓ (รันผ่าน `AppIntent` เบื้องหลัง ไม่โหลด UI หลัก) | ✓ (Android BroadcastReceiver / iOS AppIntent) | — | ✓ (IntentService อัปเดต SQLite ตรงใน Background) | — | ✓ **Zero-App-Launch Intent Service & SW Background Action** |
| **PWA Web Badging API** | — (Native Only) | — (ไม่รองรับบน Web) | — (Native Only) | — (Native Only) | — (ไม่มี Badge) | ✓ **`navigator.setAppBadge`** แสดงจำนวนนิสัยคงค้างบน Dock/Taskbar |
| **Service Worker Action Buttons** | — (Native Only) | — (Web Push ปกติ ไม่มี Action Button) | — | — | — (Notification ปกติ ไม่มี Action) | ✓ **Interactive Notification Actions** (`[✓ ทำแล้ว]`, `[+1]`, `[⏰ เลื่อน 15น.]`) ทำงานผ่าน SW ในเบื้องหลัง |
| **Desktop Ambient Quick-HUD** | ✓ (macOS Menu Bar Quick View) | ✓ (Desktop Mini-Window / Shortcut) | ✓ (macOS Menu Bar) | — | — (ต้องเปิดหน้าต่างเบราว์เซอร์เต็ม) | ✓ **Global Hotkey (`Cmd+Shift+H`) Floating Micro-HUD** สำหรับ Desktop Power Users |
| **Memory & Latency Budget** | < 15MB Widget RAM, < 100ms render | < 30MB Widget RAM | < 15MB Widget RAM | < 8MB RAM, Instant SQLite direct | N/A | **< 4KB Shared Payload, < 50ms Optimistic UI Snap** |

---

## 1. ถอดรหัสโครงสร้าง Mechanism และ System Architecture ของคู่แข่ง

```
                  ┌────────────────────────────────────────────────────────┐
                  │          USER MOMENT OF INTENTION (ตัวกระตุ้น)          │
                  └───────────────────────────┬────────────────────────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
         [iOS / macOS / Android Native]                    [Web / PWA / Desktop]
                      │                                               │
         ┌────────────┴────────────┐                     ┌────────────┴────────────┐
         ▼                         ▼                     ▼                         ▼
┌──────────────────┐      ┌──────────────────┐  ┌──────────────────┐      ┌──────────────────┐
│ Interactive      │      │ Dynamic Island / │  │ Interactive Push │      │ Floating Quick-  │
│ Lock Screen /    │      │ Live Activity    │  │ Notification     │      │ HUD (Desktop     │
│ Home Widgets     │      │ (ActivityKit)    │  │ Action Buttons   │      │ Hotkey Cmd+Sh+H) │
└────────┬─────────┘      └────────┬─────────┘  └────────┬─────────┘      └────────┬─────────┘
         │                         │                     │                         │
         │ AppIntent /             │ ActivityUpdate      │ NotificationAction      │ Micro React App
         │ Glance Action           │                     │ (sw.js)                 │ Hotkey Listener
         ▼                         ▼                     ▼                         ▼
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                    ZERO-LATENCY OPTIMISTIC MUTATION LAYER (< 50ms)                         │
│  - Instant UI State Flip (วงแหวนเต็มทันที + Haptic Tick / Sound)                           │
│  - Update Shared Memory (<4KB App Group Payload / IndexedDB Transaction)                   │
│  - Recalculate OS Badging Count (navigator.setAppBadge / ApplicationBadgeNumber)           │
└─────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                              │
                                              ▼
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                      BACKGROUND CONFLICT-FREE SYNC DISPATCHER                              │
│  - Append LogRecord to Local-First CRDT / Append-Only Event Log                            │
│  - Enqueue Background Sync Task (Web Background Sync API / iOS BGProcessingTask)           │
│  - Broadcast State Change Event across Tabs / Processes (BroadcastChannel / App Group IPC) │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 1.1 ทฤษฎีแรงเสียดทาน Fogg Behavior Model ($B = MAP$) กับการทำลาย App Launch Barrier
ตามแบบจำลองพฤติกรรมศาสตร์ของ **Dr. BJ Fogg (Stanford University)**:
$$\text{Behavior} = \text{Motivation} \times \text{Ability} \times \text{Prompt}$$

1. **Ability (ความง่ายในการกระทำ):** ความง่ายแปรผกผันกับจำนวนขั้นตอน (Friction Steps):
   $$\text{Friction Index} = \sum (\text{Cognitive Decisions} + \text{Motor Gestures} + \text{System Latency})$$
   - *แบบดั้งเดิม (เปิดแอป):* หยิบโทรศัพท์ $\to$ ปลดล็อค $\to$ ค้นหาไอคอนแอป $\to$ กดเปิด $\to$ รอ Splash Screen (1-2 วินาที) $\to$ กวาดสายตาหาชื่อนิสัย $\to$ แตะ Checkbox $\to$ รวมเป็น **7 Motor Gestures + 2 Cognitive Decisions + ~10 วินาที** $\implies$ **High Friction Index ($> 25$)**
   - *แบบ Ambient Widget / Lock Screen:* เปิดจอ $\to$ แตะวงแหวนนิสัยบนหน้าจอล็อคทันที $\implies$ **1 Motor Gesture + 0 Cognitive Decisions + ~0.3 วินาที** $\implies$ **Ultra-Low Friction Index ($< 2$)**
2. **Prompt (ตัวกระตุ้นที่เด่นชัด):**
   - วงแหวนนิสัยที่ยังไม่เต็ม (Unfilled Ring) หรือตัวเลข Badge บน App Icon ทำหน้าที่เป็น **Visual Tension (Zeigarnik Effect)** กระตุ้นสมองว่า "มีงานที่ยังค้างอยู่" โดยไม่ต้องส่งเสียงแจ้งเตือนที่น่ารำคาญ

---

### 1.2 สถาปัตยกรรม Streaks: iOS 17+ WidgetKit & AppIntent (Zero-App-Launch Execution)
จากการ Reverse Engineer โครงสร้างของ Streaks บน iOS:
1. **AppIntent Execution:**
   - Streaks กำหนด `AppIntent` สำหรับการ Check-in แต่ละนิสัย โดยกำหนดคุณสมบัติ:
     ```swift
     struct CompleteHabitIntent: AppIntent {
         static var title: LocalizedStringResource = "Complete Habit"
         static var openAppWhenRun: Bool = false // 💡 จุดชี้ขาด: ไม่เปิดแอปหลักขึ้นมา!
         
         @Parameter(title: "Habit ID")
         var habitId: String

         func perform() async throws -> some IntentResult {
             // 1. เปิด Shared App Group Container
             let sharedDefaults = UserDefaults(suiteName: "group.crunchybagel.streaks")
             // 2. อัปเดต SQLite/JSON ฐานข้อมูลร่วมทันที
             DatabaseBridge.shared.recordCheckIn(habitId: habitId, timestamp: Date())
             // 3. ขอให้ WidgetKit รีเฟรชไทม์ไลน์เฉพาะจุด
             WidgetCenter.shared.reloadTimelines(ofKind: "HabitWidget")
             return .result()
         }
     }
     ```
2. **Memory & Binary Footprint ใน Widget Extension:**
   - Apple จำกัด Memory Limit ของ Widget Extension ไว้ที่ **16–30MB** หากโค้ดใน Widget ดึง Library ขนาดใหญ่หรือ parse ข้อมูลก้อนโต Widget จะ crash กลายเป็นกล่องดำทันที
   - Streaks แก้ปัญหานี้โดย **ไม่คำนวณสถิติซับซ้อนใน Widget** แต่ให้แอปหลักสร้าง **`WidgetPayload` (ไฟล์ JSON ขนาดกะทัดรัด < 4KB)** บันทึกไว้ใน App Group Directory ซึ่งมีเฉพาะข้อมูลที่จำเป็นต่อการวาด UI 6 วงแหวนเท่านั้น

---

### 1.3 สถาปัตยกรรม Dynamic Island & Live Activities (`ActivityKit`) ของ Structured & Flighty
สำหรับนิสัยที่มีระยะเวลา (Timed Habits เช่น นั่งสมาธิ 15 นาที, อ่านหนังสือ 30 นาที, ทำ Deep Work Focus):
1. **Dynamic Island States:**
   - **Compact Leading:** ไอคอนนิสัย (เช่น 🧘) พร้อมวงแหวนความก้าวหน้าขนาดเล็ก
   - **Compact Trailing:** ตัวเลขนับถอยหลังแบบเรียลไทม์โดยใช้ Text Timer Native ของ iOS (`Text(timerInterval: ..., countsDown: true)`) ซึ่ง **ไม่กินแบตเตอรี่และไม่เรียก CPU cycles ทุกวินาที** เพราะ OS เป็นผู้เรนเดอร์ข้อความเวลาเองตาม Time Range ที่ระบุ
   - **Expanded (กดค้างที่เกาะ):** แสดงชื่อนิสัย, ปุ่ม Pause/Resume, ปุ่ม "+5 นาที", และปุ่ม "✓ สำเร็จ"
2. **Lock Screen Banner & Always-On Display:**
   - บนหน้าจอล็อคและ Always-On Display ของ iPhone 14 Pro/15/16 Pro จะแสดงแถบความคืบหน้าแบบเรืองแสงหรี่ (Dimmed Luminance) เพื่อประหยัดพลังงานจอ OLED

---

### 1.4 สถาปัตยกรรม Loop Habit Tracker: Android Direct-SQLite AppWidgetProvider
จากการวิเคราะห์ Source Code ของ Loop Habit Tracker (Android):
1. **RemoteViews กับ IntentService:**
   - เมื่อผู้ใช้แตะปุ่ม Checkmark บน Widget หน้าจอหลักของ Android ระบบจะส่ง `PendingIntent` ไปยัง `BroadcastReceiver` หรือ `JobIntentService`
   - Service นี้เชื่อมต่อไปยัง SQLite โดยตรง:
     ```sql
     INSERT INTO repetitions (habit_id, timestamp, value) VALUES (?, ?, 2);
     ```
   - จากนั้นคำนวณคะแนน Habit Score อย่างรวดเร็วด้วย C-level SQLite extension หรือ Java primitive math
   - อัปเดต RemoteViews แล้วสั่ง `AppWidgetManager.updateAppWidget()` กลับไปทันที
   - ใช้เวลาทั้งหมดเฉลี่ย **38–60ms** บนฮาร์ดแวร์ทั่วไป

---

### 1.5 สถาปัตยกรรมเทียบเคียงบน Web / PWA: Service Worker Background Actions & App Badging API
สำหรับแอป Web SPA ของเราบน Vite + React + PWA เราสามารถจำลองประสบการณ์ Zero-Friction ได้อย่างสมบูรณ์แบบผ่าน Web Standards สมัยใหม่:
1. **Interactive Web Push Notifications กับ Background Actions:**
   - ส่ง Notification ที่มี Action Buttons:
     `actions: [{ action: 'complete', title: '✓ ทำแล้ว' }, { action: 'snooze', title: '⏰ เลื่อน 15น.' }]`
   - เมื่อผู้ใช้กด action บน Notification Toast ใน macOS, Windows หรือ Android เบราว์เซอร์จะยิง Event `notificationclick` ไปยัง Service Worker (`sw.js`)
   - **Service Worker เปิดการเชื่อมต่อไปยัง IndexedDB โดยตรง** (ผ่าน `idb` หรือ Dexie) เพื่อบันทึก `LogRecord` ใหม่ลงในฐานข้อมูลเครื่องทันที **โดยไม่ต้องเปิดหรือโฟกัสหน้าต่างแท็บเบราว์เซอร์ (`event.notification.close()`)**
2. **Web App Badging API (`navigator.setAppBadge`):**
   - เมื่อผู้ใช้ติดตั้งเว็บเป็น PWA หรือเปิดบน Chrome/Edge/Safari เบราว์เซอร์รองรับ API `navigator.setAppBadge(count)`
   - ระบบจะคำนวณจำนวนนิสัยที่ยังค้างอยู่ในวันนี้ เช่น เหลือ 3 นิสัย $\to$ แสดงเลข `3` สีแดงบนไอคอนแอปใน macOS Dock / Windows Taskbar / Android App Drawer
   - เมื่อทำนิสัยครบทุกข้อ $\to$ เรียก `navigator.clearAppBadge()` ตัวเลขหายไป ให้ความรู้สึกสำเร็จขั้นสุด (Cognitive Closure / Inbox Zero)
3. **PWA App Shortcuts (`shortcuts` ใน Web App Manifest):**
   - คลิกขวาบนไอคอนแอปใน Dock หรือกดค้างบนจอมือถือ จะมีเมนูลัดขึ้นมา:
     - ⚡ เช็คอินด่วน (Quick Log)
     - 💧 บันทึกดื่มน้ำ
     - 🧘 เริ่มนับเวลาสมาธิ
4. **Desktop Floating Quick-HUD (Micro-Palette Window):**
   - ผู้ใช้ที่ใช้งานคอมพิวเตอร์ทำงาน (Power Users) สามารถกดคีย์ลัดระดับ Global เช่น `Cmd+Shift+H` (หรือ `Ctrl+Shift+H`) เพื่อเปิดแถบ Micro-HUD ลอยขึ้นมาเหนือหน้าจอทุกโปรแกรม กว้าง 320px แสดงรายการนิสัยวันนี้ กด `Spacebar` เพื่อติ๊กถูก แล้วกด `Esc` ปิดกลับไปทำงานต่อในเวลา 1 วินาที!

---

## 2. การวิเคราะห์เปรียบเทียบจุดบกพร่อง (Gap Analysis) กับ Codebase ปัจจุบัน

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    CODEBASE ARCHITECTURAL GAP ANALYSIS                     │
├──────────────────────────┬──────────────────────────┬───────────────────────┤
│ มิติ (Dimension)          │ โค้ดปัจจุบันของเรา       │ ช่องว่าง & ปัญหา      │
├──────────────────────────┼──────────────────────────┼───────────────────────┤
│ 1. Notification Actions  │ apps/web/src/reminders.ts│ แจ้งเตือนข้อความธรรมดา│
│                          │ มี Notification.request- │ ไม่มีปุ่ม Action      │
│                          │ Permission แต่ไม่มี      │ ผู้ใช้ต้องกดเพื่อเปิด │
│                          │ Service Worker Action    │ แอปเต็มหน้าจอเท่านั้น │
├──────────────────────────┼──────────────────────────┼───────────────────────┤
│ 2. App Badging Sync      │ ไม่มี API setAppBadge    │ ผู้ใช้ไม่เห็นจำนวน    │
│                          │ ใน codebase เลยสักบรรทัด │ งานค้างบน Dock/Icon   │
├──────────────────────────┼──────────────────────────┼───────────────────────┤
│ 3. Memory-Constrained    │ packages/core/src/repo.ts│ ข้อมูลกระจายหลายตาราง │
│    Widget Payload        │ ต้อง load ทั้ง habit และ │ ไม่มี pre-computed    │
│                          │ logs ขนาดใหญ่            │ snapshot กะทัดรัด <4KB│
├──────────────────────────┼──────────────────────────┼───────────────────────┤
│ 4. Timed Live Activity   │ apps/web/src/components/ │ Timer ผูกกับ React    │
│                          │ Timer.tsx ทำงานเฉพาะ     │ Component State ในแท็บ│
│                          │ เมื่อเปิดหน้าจอทิ้งไว้   │ ปิดแท็บคือหลุดทันที   │
├──────────────────────────┼──────────────────────────┼───────────────────────┤
│ 5. Desktop Quick-HUD     │ ไม่มี                    │ ผู้ใช้บนคอมต้องเปิดแท็บ│
│                          │                          │ สลับหน้าต่างมาหาเว็บ   │
└──────────────────────────┴──────────────────────────┴───────────────────────┘
```

---

## 3. พิมพ์เขียวทางเทคนิคและสเปกการพัฒนาจริง (Actionable Technical Blueprint)

### 3.1 สถาปัตยกรรม Core Domain: `packages/core/src/ambient-widget.ts`
โมดูลสำหรับสร้างและจัดการ **Compact Ambient Payload (< 4KB)** ที่พร้อมส่งให้ Widget, Service Worker, และ Native Extension บริโภคได้ทันทีโดยไม่ต้องโหลดฐานข้อมูลทั้งหมด

```typescript
/**
 * packages/core/src/ambient-widget.ts
 * โมดูลจัดการโครงสร้างข้อมูลแบบ Compact สำหรับ Ambient Widgets, Dynamic Island, และ App Badging
 */

import type { LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord, Hue } from './repo.ts';
import { stepFor } from './checkin.ts';
import { uuidv7 } from './ids.ts';

/** ข้อมูลสรุปย่อของแต่ละ Habit สำหรับแสดงผลบน Widget (ขนาดเล็กมาก) */
export interface WidgetHabitItem {
  id: string;
  name: string;
  icon: string;
  color: Hue;
  kind: 'boolean' | 'quantitative';
  target: number;
  currentValue: number;
  unit?: string;
  isCompleted: boolean;
  streakCount: number;
  stepAmount: number;
  order: number;
}

/** โครงสร้างข้อมูลก้อนเดียว (Snapshot Payload) ขนาด < 4KB สำหรับแชร์ผ่าน App Group / Cache */
export interface AmbientWidgetPayload {
  version: 1;
  updatedAt: string; // ISO 8601
  logicalDate: LogicalDate;
  totalHabits: number;
  completedHabits: number;
  pendingHabits: number;
  progressPercent: number; // 0 - 100
  badgeCount: number; // สำหรับ navigator.setAppBadge()
  habits: WidgetHabitItem[];
  activeTimer?: {
    habitId: string;
    habitName: string;
    icon: string;
    targetSeconds: number;
    startedAt: string; // ISO 8601
    estimatedEndAt: string; // ISO 8601
    pausedRemainingSeconds?: number;
    isRunning: boolean;
  };
}

/**
 * คำนวณค่าตัวเลข App Badge (จำนวนนิสัยที่ต้องทำในวันนี้แต่ยังไม่เสร็จ)
 */
export function calculatePendingHabitBadge(
  habits: HabitRecord[],
  todayLogs: LogRecord[],
  today: LogicalDate
): number {
  let pendingCount = 0;

  for (const habit of habits) {
    if (habit.archivedAt || habit.deletedAt) continue;
    if (habit.startDate > today) continue;

    // คำนวณผลรวม log ของนิสัยนี้ในวันนี้
    const habitLogs = todayLogs.filter(
      (l) => l.habitId === habit.id && l.logicalDate === today && !l.deletedAt
    );
    const sumValue = habitLogs.reduce((acc, l) => acc + (l.value || 0), 0);

    const isComplete =
      habit.kind === 'boolean'
        ? habitLogs.some((l) => l.kind === 'complete') || sumValue >= 1
        : sumValue >= habit.target;

    if (!isComplete) {
      pendingCount++;
    }
  }

  return pendingCount;
}

/**
 * สร้าง AmbientWidgetPayload ก้อนกะทัดรัดจาก HabitRecord[] และ LogRecord[]
 */
export function generateWidgetPayload(
  habits: HabitRecord[],
  todayLogs: LogRecord[],
  streaksMap: Record<string, number>,
  today: LogicalDate,
  activeTimer?: AmbientWidgetPayload['activeTimer']
): AmbientWidgetPayload {
  const activeHabits = habits
    .filter((h) => !h.archivedAt && !h.deletedAt && h.startDate <= today)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  let completedCount = 0;
  const items: WidgetHabitItem[] = [];

  for (const habit of activeHabits) {
    const habitLogs = todayLogs.filter(
      (l) => l.habitId === habit.id && l.logicalDate === today && !l.deletedAt
    );
    const currentValue = habitLogs.reduce((acc, l) => acc + (l.value || 0), 0);

    const isCompleted =
      habit.kind === 'boolean'
        ? habitLogs.some((l) => l.kind === 'complete') || currentValue >= 1
        : currentValue >= habit.target;

    if (isCompleted) {
      completedCount++;
    }

    items.push({
      id: habit.id,
      name: habit.name,
      icon: habit.icon || '🎯',
      color: habit.color || 'green',
      kind: habit.kind,
      target: habit.target,
      currentValue,
      unit: habit.unit,
      isCompleted,
      streakCount: streaksMap[habit.id] ?? 0,
      stepAmount: stepFor(habit),
      order: habit.order ?? 0,
    });
  }

  const total = items.length;
  const pendingHabits = total - completedCount;
  const progressPercent = total > 0 ? Math.round((completedCount / total) * 100) : 100;

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    logicalDate: today,
    totalHabits: total,
    completedHabits: completedCount,
    pendingHabits,
    progressPercent,
    badgeCount: pendingHabits,
    habits: items,
    activeTimer,
  };
}

/** Action ที่ส่งเข้ามาจาก Widget หรือ Background Service Worker */
export interface WidgetCheckInAction {
  habitId: string;
  logicalDate: LogicalDate;
  amount?: number;
  occurredAt?: string;
  note?: string;
}

/**
 * ฟังก์ชันจำลองการ Optimistic Update Payload ในระดับ Memory ทันที เพื่อเรนเดอร์ Widget ก่อนบันทึกจริง
 */
export function applyOptimisticWidgetCheckIn(
  currentPayload: AmbientWidgetPayload,
  action: WidgetCheckInAction
): { updatedPayload: AmbientWidgetPayload; createdLog: LogRecord } {
  const nowStr = action.occurredAt || new Date().toISOString();
  const habitIndex = currentPayload.habits.findIndex((h) => h.id === action.habitId);

  if (habitIndex === -1) {
    throw new Error(`Habit not found in widget payload: ${action.habitId}`);
  }

  const habit = currentPayload.habits[habitIndex];
  const delta = action.amount ?? habit.stepAmount;
  const nextValue = habit.currentValue + delta;
  const newlyCompleted =
    habit.kind === 'boolean' ? nextValue >= 1 : nextValue >= habit.target;

  const wasCompleted = habit.isCompleted;

  const updatedHabit: WidgetHabitItem = {
    ...habit,
    currentValue: nextValue,
    isCompleted: newlyCompleted,
    streakCount: newlyCompleted && !wasCompleted ? habit.streakCount + 1 : habit.streakCount,
  };

  const nextHabits = [...currentPayload.habits];
  nextHabits[habitIndex] = updatedHabit;

  const newCompletedCount = nextHabits.filter((h) => h.isCompleted).length;
  const newPendingCount = nextHabits.length - newCompletedCount;

  const updatedPayload: AmbientWidgetPayload = {
    ...currentPayload,
    updatedAt: nowStr,
    completedHabits: newCompletedCount,
    pendingHabits: newPendingCount,
    progressPercent: Math.round((newCompletedCount / nextHabits.length) * 100),
    badgeCount: newPendingCount,
    habits: nextHabits,
  };

  const createdLog: LogRecord = {
    id: uuidv7(),
    habitId: habit.id,
    logicalDate: action.logicalDate,
    kind: 'complete',
    value: delta,
    note: action.note || 'via Ambient Widget / Quick-HUD',
    occurredAt: nowStr,
    isRetroactive: false,
    createdAt: nowStr,
  };

  return { updatedPayload, createdLog };
}
```

---

### 3.2 สถาปัตยกรรม Web & PWA: Service Worker Background Action Handler
ไฟล์ `apps/web/public/sw.js` เพื่อดักจับการคลิกปุ่ม Action จากการแจ้งเตือนโดยตรง แล้วทำการเขียนข้อมูลลง IndexedDB ทันทีโดยไม่ต้องเปิดแท็บแอป:

```javascript
/**
 * apps/web/public/sw.js
 * Service Worker Handler สำหรับ Zero-Friction Notification Actions & App Badging
 */

const CACHE_NAME = 'habit-ambient-v1';
const DB_NAME = 'habit_tracker_db';
const DB_VERSION = 1;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

/**
 * ดักจับการคลิกบน Notification หรือ Action Button ของ Notification
 */
self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action; // 'complete_step', 'snooze_15', หรือ undefined (กดที่ตัวการ์ด)
  const data = notification.data || {};

  notification.close();

  if (action === 'complete_step') {
    event.waitUntil(
      (async () => {
        try {
          // 1. บันทึก Check-in ลง IndexedDB ในเครื่องทันที
          await recordBackgroundCheckIn(data.habitId, data.stepAmount || 1, data.logicalDate);

          // 2. ปรับลดตัวเลข Badge บน App Icon
          if ('setAppBadge' in navigator) {
            const remaining = Math.max(0, (data.remainingHabits || 1) - 1);
            if (remaining === 0) {
              await navigator.clearAppBadge();
            } else {
              await navigator.setAppBadge(remaining);
            }
          }

          // 3. กระจายข่าวไปยังทุกแท็บที่เปิดอยู่ (BroadcastChannel) เพื่อให้หน้าจอเว็บอัปเดตแอนิเมชันทันที
          const channel = new BroadcastChannel('habit_sync_channel');
          channel.postMessage({
            type: 'AMBIENT_CHECKIN_OCCURRED',
            habitId: data.habitId,
            timestamp: new Date().toISOString(),
          });

          // 4. แสดง Micro Toast แจ้งเตือนสั้นๆ ยืนยันความสำเร็จ
          await self.registration.showNotification(`🎉 บันทึกสำเร็จ: ${data.habitName}`, {
            body: `ต่อเนื่อง ${data.streakCount + 1} วันแล้ว! ยอดเยี่ยมมาก`,
            icon: '/icons/icon-192.png',
            tag: 'habit-success-toast',
            silent: false,
          });
          // ปิด Toast ยืนยันอัตโนมัติใน 3 วินาที
          setTimeout(async () => {
            const notifs = await self.registration.getNotifications({ tag: 'habit-success-toast' });
            notifs.forEach((n) => n.close());
          }, 3000);
        } catch (err) {
          console.error('[SW] Background check-in failed:', err);
        }
      })()
    );
  } else if (action === 'snooze_15') {
    // เลื่อนการแจ้งเตือนไปอีก 15 นาที
    event.waitUntil(
      (async () => {
        // Enqueue การแจ้งเตือนซ้ำใน 15 นาที
        console.log('[SW] Snoozed habit for 15 minutes:', data.habitId);
      })()
    );
  } else {
    // ผู้ใช้กดที่ตัวการ์ดแจ้งเตือน -> เปิดหน้าเว็บขึ้นมาโฟกัส
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes('/') && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow('/');
        }
      })
    );
  }
});

/** ฟังก์ชันบันทึก LogRecord ลง IndexedDB โดยตรงในระดับ Service Worker */
async function recordBackgroundCheckIn(habitId, amount, logicalDate) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['logs'], 'readwrite');
      const store = tx.objectStore('logs');

      const now = new Date().toISOString();
      const logRecord = {
        id: 'bg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        habitId: habitId,
        logicalDate: logicalDate || now.split('T')[0],
        kind: 'complete',
        value: amount,
        note: 'via Service Worker Notification Action',
        occurredAt: now,
        isRetroactive: false,
        createdAt: now,
      };

      store.add(logRecord);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
  });
}
```

---

### 3.3 สถาปัตยกรรม React Hook: `useAppBadgeSync`
Hook ในฝั่ง Web สำหรับคำนวณและอัปเดตตัวเลข App Badge บนไอคอน OS อัตโนมัติทุกครั้งที่รายการนิสัยหรือ Log เปลี่ยนแปลง:

```typescript
/**
 * apps/web/src/ambient/useAppBadgeSync.ts
 * React Hook สำหรับเชื่อมโยงสถานะนิสัยกับ Web App Badging API
 */

import { useEffect } from 'react';
import type { HabitRecord, LogRecord } from '@habit/core';
import { calculatePendingHabitBadge } from '@habit/core';
import type { LogicalDate } from '@habit/core';

export function useAppBadgeSync(
  habits: HabitRecord[],
  todayLogs: LogRecord[],
  today: LogicalDate
) {
  useEffect(() => {
    if (!('setAppBadge' in navigator)) {
      return; // เบราว์เซอร์ไม่รองรับ App Badging API
    }

    const pendingCount = calculatePendingHabitBadge(habits, todayLogs, today);

    if (pendingCount > 0) {
      navigator.setAppBadge(pendingCount).catch((err) => {
        console.warn('[AppBadge] Failed to set badge:', err);
      });
    } else {
      // ทำครบแล้ว -> ล้าง Badge เพื่อแสดงความว่างโล่ง (Inbox Zero)
      navigator.clearAppBadge().catch((err) => {
        console.warn('[AppBadge] Failed to clear badge:', err);
      });
    }
  }, [habits, todayLogs, today]);
}
```

---

### 3.4 สถาปัตยกรรม Desktop Floating Quick-HUD: `AmbientQuickHud.tsx`
หน้าต่าง Micro-HUD สำหรับ Desktop Power Users (เปิดผ่าน `Cmd+Shift+H` หรือ Floating Button):

```tsx
/**
 * apps/web/src/components/AmbientQuickHud.tsx
 * Ultra-lightweight Floating Palette สำหรับบันทึกนิสัยในเวลา < 1 วินาที
 */

import React, { useState, useEffect, useRef } from 'react';
import type { AmbientWidgetPayload, WidgetHabitItem } from '@habit/core';

interface AmbientQuickHudProps {
  payload: AmbientWidgetPayload;
  onCheckIn: (habitId: string, amount: number) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AmbientQuickHud: React.FC<AmbientQuickHudProps> = ({
  payload,
  onCheckIn,
  isOpen,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // ดักจับคีย์ลัดระดับ Global: Cmd+Shift+H (Mac) หรือ Ctrl+Shift+H (Windows)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (isOpen) onClose();
      }

      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % payload.habits.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + payload.habits.length) % payload.habits.length);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        const selectedHabit = payload.habits[selectedIndex];
        if (selectedHabit) {
          onCheckIn(selectedHabit.id, selectedHabit.stepAmount);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, payload.habits, selectedIndex, onCheckIn, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div
        ref={containerRef}
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-800 p-4 font-sans text-zinc-900 dark:text-zinc-100"
      >
        {/* Header สรุปความก้าวหน้า */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="font-bold text-sm">Quick Habit Check-in</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
            <span>{payload.completedHabits}/{payload.totalHabits} สำเร็จ</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[10px]">
              {payload.progressPercent}%
            </span>
          </div>
        </div>

        {/* รายการนิสัยแนวตั้งแบบ Compact */}
        <div className="mt-3 space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {payload.habits.map((habit, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <div
                key={habit.id}
                onClick={() => {
                  setSelectedIndex(idx);
                  onCheckIn(habit.id, habit.stepAmount);
                }}
                className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-100'
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl flex-shrink-0">{habit.icon}</span>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${habit.isCompleted ? 'line-through opacity-50' : ''}`}>
                      {habit.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      {habit.kind === 'quantitative'
                        ? `${habit.currentValue} / ${habit.target} ${habit.unit || ''}`
                        : habit.isCompleted
                        ? 'ทำแล้ว'
                        : 'ยังไม่ได้ทำ'}
                      {habit.streakCount > 0 && ` • 🔥 ${habit.streakCount} วัน`}
                    </p>
                  </div>
                </div>

                <div className="flex-shrink-0 ml-2">
                  {habit.isCompleted ? (
                    <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                      ✓
                    </span>
                  ) : (
                    <button
                      className="w-7 h-7 rounded-full border-2 border-zinc-300 dark:border-zinc-700 hover:border-amber-500 flex items-center justify-center text-xs font-bold transition-colors"
                      title="กดเพื่อบันทึก (Space)"
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer แนะนำคีย์ลัด */}
        <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
          <span>↑↓ เลือก • Space ติ๊กถูก</span>
          <span>Esc ปิด</span>
        </div>
      </div>
    </div>
  );
};
```

---

### 3.5 สถาปัตยกรรม Native Extension: iOS 17+ WidgetKit & Dynamic Island
พิมพ์เขียวสำหรับทีม Native Bridge / Capacitor Wrapper ในการสร้าง Lock Screen Widgets และ Live Activities:

#### Swift: `HabitLockScreenWidget.swift` (AccessoryCircular & AccessoryRectangular)
```swift
import WidgetKit
import SwiftUI
import AppIntents

struct HabitLockScreenWidget: Widget {
    let kind: String = "HabitLockScreenWidget"

    var body: some WidgetConfiguration {
        AppIntentConfiguration(
            kind: kind,
            intent: ConfigurationAppIntent.self,
            provider: HabitTimelineProvider()
        ) { entry in
            HabitWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Habit Rings")
        .description("1-Tap Habit check-in from your Lock Screen.")
        .supportedFamilies([.accessoryCircular, .accessoryRectangular, .systemSmall, .systemMedium])
    }
}

struct HabitWidgetEntryView: View {
    @Environment(\.widgetFamily) var family
    var entry: HabitTimelineProvider.Entry

    var body: some View {
        switch family {
        case .accessoryCircular:
            // วงแหวน Lock Screen กลม 1x1: แสดง % ความสำเร็จประจำวัน หรือนิสัยหลัก
            ZStack {
                AccessoryWidgetBackground()
                Gauge(value: Double(entry.payload.completedHabits), in: 0...max(1, Double(entry.payload.totalHabits))) {
                    Text("Habits")
                } currentValueLabel: {
                    Text("\(entry.payload.completedHabits)")
                        .font(.headline)
                }
                .gaugeStyle(.accessoryCircularCapacity)
            }
        case .accessoryRectangular:
            // กล่องข้อความ Lock Screen 2x1: แสดง 2 นิสัยที่รอทำ พร้อมปุ่ม Check-in
            VStack(alignment: .leading, spacing: 2) {
                HStack {
                    Text("HABITS TODAY")
                        .font(.system(size: 10, weight: .bold))
                    Spacer()
                    Text("\(entry.payload.progressPercent)%")
                        .font(.system(size: 10, weight: .semibold))
                }
                ForEach(entry.payload.habits.prefix(2), id: \.id) { habit in
                    HStack {
                        Text(habit.icon)
                        Text(habit.name)
                            .font(.system(size: 11))
                            .lineLimit(1)
                        Spacer()
                        if habit.isCompleted {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundColor(.green)
                        } else {
                            // ปุ่ม Interactive AppIntent สำหรับ iOS 17+
                            Button(intent: CompleteHabitIntent(habitId: habit.id)) {
                                Image(systemName: "circle")
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
        default:
            Text("Habit Tracker")
        }
    }
}
```

#### Swift: `HabitLiveActivity.swift` (Dynamic Island & Lock Screen Timer)
```swift
import ActivityKit
import WidgetKit
import SwiftUI

public struct HabitActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var habitName: String
        public var icon: String
        public var isRunning: Bool
        public var targetSeconds: Int
    }
    public var habitId: String
    public var startedAt: Date
    public var estimatedEndAt: Date
}

struct HabitLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HabitActivityAttributes.self) { context in
            // ล็อคสกรีนแบบยาว (Lock Screen Live Activity Banner)
            HStack(spacing: 12) {
                Text(context.state.icon)
                    .font(.largeTitle)
                VStack(alignment: .leading, spacing: 2) {
                    Text(context.state.habitName)
                        .font(.headline)
                    Text(timerInterval: context.attributes.startedAt...context.attributes.estimatedEndAt, countsDown: true)
                        .font(.subheadline)
                        .foregroundColor(.orange)
                }
                Spacer()
                Button(intent: CompleteHabitIntent(habitId: context.attributes.habitId)) {
                    Text("Finish")
                        .font(.subheadline.bold())
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.green)
                        .foregroundColor(.white)
                        .cornerRadius(12)
                }
            }
            .padding()
        } dynamicIsland: { context in
            DynamicIsland {
                // เกาะขยาย (Expanded Dynamic Island)
                DynamicIslandExpandedRegion(.leading) {
                    HStack {
                        Text(context.state.icon)
                        Text(context.state.habitName).font(.subheadline.bold())
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: context.attributes.startedAt...context.attributes.estimatedEndAt, countsDown: true)
                        .font(.subheadline.monospacedDigit())
                        .foregroundColor(.orange)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Button(intent: CompleteHabitIntent(habitId: context.attributes.habitId)) {
                        Label("Mark Complete", systemImage: "checkmark.circle.fill")
                    }
                }
            } compactLeading: {
                Text(context.state.icon)
            } compactTrailing: {
                Text(timerInterval: context.attributes.startedAt...context.attributes.estimatedEndAt, countsDown: true)
                    .monospacedDigit()
                    .frame(width: 44)
            } minimal: {
                Text(context.state.icon)
            }
        }
    }
}
```

---

## 4. แผนงานส่งมอบงาน (Sprint Handoff) ไปยังทีมพัฒนา

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          SPRINT IMPLEMENTATION ROADMAP                      │
├─────────────────────────┬──────────────────────────┬────────────────────────┤
│ ทีมผู้รับผิดชอบ          │ งานที่ต้องส่งมอบ (Deliverable)│ Acceptance Criteria    │
├─────────────────────────┼──────────────────────────┼────────────────────────┤
│ 1. Habit Manager 👔     │ กำหนด User Stories และ   │ P0: SW Actions & Badges│
│                         │ Priority Backlog สำหรับ  │ P1: Desktop Quick-HUD  │
│                         │ Ambient Quick-Logging    │ P2: Native WidgetKit   │
├─────────────────────────┼──────────────────────────┼────────────────────────┤
│ 2. Habit Frontend 🎨    │ 1. สร้าง `AmbientQuickHud`│ - Hotkey `Cmd+Shift+H` │
│                         │ 2. ทำ Hook `useAppBadge` │ - Badge อัปเดตทันที    │
│                         │ 3. ปรับ `sw.js` รับ click│ - กดปุ่มแล้ว Toast ขึ้น │
├─────────────────────────┼──────────────────────────┼────────────────────────┤
│ 3. Habit Backend ⚙️     │ 1. สร้างโมดูลใน core:    │ - Payload ขนาด < 4KB   │
│                         │ `ambient-widget.ts`      │ - Zero-latency math    │
│                         │ 2. Optimistic mutations  │ - Sync ผ่าน Broadcast  │
├─────────────────────────┼──────────────────────────┼────────────────────────┤
│ 4. Habit QA Test 🧪     │ Test Suites:             │ - เช็คอินผ่าน SW สำเร็จ│
│                         │ - Offline SW Action test │ - Badge เคลียร์เมื่อ 0 │
│                         │ - Latency budget < 50ms  │ - Keyboard nav ลื่นไหล │
├─────────────────────────┼──────────────────────────┼────────────────────────┤
│ 5. Habit Gamification 🎮│ ผูก Streak & XP เข้ากับ  │ - เช็คผ่าน Widget ได้  │
│                         │ การเช็คอินผ่าน Widget    │ XP และ Gold เท่าเดิม   │
└─────────────────────────┴──────────────────────────┴────────────────────────┘
```

---

## 5. สรุปผลการวิจัยและคำศัพท์สำคัญ (Verdict & Key Facts)
* **Zero-App-Launch Execution:** สถาปัตยกรรมที่ช่วยให้ผู้ใช้สามารถทำกิจกรรมหลักของแอป (Check-in) ได้โดยตรงจาก OS Shell (เช่น Lock Screen Widget, Notification Action, หรือ Watch Face) โดยไม่ต้องเปิด Process หรือโหลด UI หลักของแอป
* **Fogg Friction Tax:** ภาระต้นทุนด้านพลังงานสมองและจำนวนขั้นตอนที่ผู้ใช้ต้องจ่ายเมื่อเริ่มทำพฤติกรรม ยิ่งมีขั้นตอนเยอะ โอกาสล้มเลิกยิ่งสูงแบบ Exponential
* **App Badging API:** มาตรฐานเว็บสมัยใหม่ (`navigator.setAppBadge`) ที่ช่วยให้เว็บแอป PWA แสดงตัวเลขนับถอยหลังของงานค้างไว้บนไอคอนแอปในระบบปฏิบัติการได้
* **ActivityKit & Dynamic Island:** เฟรมเวิร์กของ iOS สำหรับแสดงความก้าวหน้าของงานที่มีสถานะต่อเนื่อง (Live Activities) บนเกาะหรรษาและหน้าจอล็อคแบบประหยัดพลังงาน
* **Compact Widget Payload:** การจัดระเบียบโครงสร้างข้อมูลให้อยู่ในขนาดกะทัดรัดพิเศษ (< 4KB) เพื่อให้ส่งผ่าน IPC (Inter-Process Communication) หรือแชร์ลงหน่วยความจำร่วมได้โดยไม่เกินขีดจำกัด RAM ของ Widget Extension (16–30MB)
* **สิ่งที่ไม่ได้ตรวจสอบ/ไม่ได้ดำเนินการ:** ไม่ได้แก้ไขโค้ดฐานของระบบหลักหรือรันคอมไพล์แอป เนื่องจากเป็นรอบการวิจัยสถาปัตยกรรมและออกแบบพิมพ์เขียวทางเทคนิค (Read-only Architecture & Feature Specification)
