/**
 * packages/core/src/ambientWidget.ts
 * Sprint 47: Zero-Friction Ambient System Integration & Quick-Logging Engine
 * Core Domain Serialization, Zero-Latency Payload Generator, App Badging & Optimistic Action Processor
 */

import type { LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord, Hue } from './repo.ts';
import { stepFor } from './checkin.ts';
import { uuidv7 } from './ids.ts';

/**
 * ข้อมูลสรุปย่อของแต่ละ Habit สำหรับแสดงผลบน Ambient Widget (< 200 bytes ต่อรายการ)
 */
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

/**
 * สถานะ Live Activity / Dynamic Island Timer สำหรับนิสัยที่มีการจับเวลา
 */
export interface WidgetTimerState {
  habitId: string;
  habitName: string;
  icon: string;
  targetSeconds: number;
  startedAt: string; // ISO 8601
  estimatedEndAt: string; // ISO 8601
  pausedRemainingSeconds?: number;
  isRunning: boolean;
}

/**
 * โครงสร้างข้อมูลก้อนเดียว (Snapshot Payload) ขนาด < 4KB สำหรับแชร์ผ่าน App Group / Cache
 */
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
  activeTimer?: WidgetTimerState;
}

/**
 * แอ็กชันที่ส่งเข้ามาจาก Widget, Dynamic Island หรือ Service Worker Background Action
 */
export interface WidgetCheckInAction {
  habitId: string;
  logicalDate: LogicalDate;
  amount?: number;
  occurredAt?: string;
  note?: string;
  origin?: 'widget_lockscreen' | 'dynamic_island' | 'service_worker_action' | 'desktop_hud' | 'app_manual';
}

/**
 * ผลการตรวจสอบขนาด Payload ตามขีดจำกัดหน่วยความจำของ Widget Extension
 */
export interface WidgetSizeValidation {
  sizeBytes: number;
  maxBudget: number;
  isValid: boolean;
  warning?: string;
}

/**
 * พรีเซ็ตการจัดวางวิดเจ็ตบนระบบปฏิบัติการ (iOS WidgetKit, Android Glance, Desktop HUD)
 */
export interface WidgetLayoutConfig {
  id: string;
  title: string;
  family: 'accessoryCircular' | 'accessoryRectangular' | 'systemSmall' | 'systemMedium' | 'dynamicIsland' | 'desktopHud';
  description: string;
  maxHabitsDisplay: number;
  interactiveSupported: boolean;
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
 * สร้าง AmbientWidgetPayload ก้อนกะทัดรัด (< 4KB) จาก HabitRecord[] และ LogRecord[]
 */
export function generateWidgetPayload(
  habits: HabitRecord[],
  todayLogs: LogRecord[],
  streaksMap: Record<string, number>,
  today: LogicalDate,
  activeTimer?: WidgetTimerState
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

/**
 * Optimistic Action Processor: ปรับปรุงสถานะ Payload ในหน่วยความจำทันที (< 1ms)
 * พร้อมสร้าง LogRecord ที่สมบูรณ์แบบเพื่อนำไป sync ต่อใน IndexedDB / PocketBase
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
    progressPercent: nextHabits.length > 0 ? Math.round((newCompletedCount / nextHabits.length) * 100) : 100,
    badgeCount: newPendingCount,
    habits: nextHabits,
  };

  const createdLog: LogRecord = {
    id: uuidv7(),
    habitId: habit.id,
    logicalDate: action.logicalDate,
    kind: 'complete',
    value: delta,
    note: action.note || (action.origin ? `via ${action.origin}` : 'via Ambient Widget / Quick-HUD'),
    occurredAt: nowStr,
    isRetroactive: false,
    createdAt: nowStr,
  };

  return { updatedPayload, createdLog };
}

/**
 * ตรวจสอบขนาด JSON Payload ไม่ให้เกินงบจำกัด (ค่าเริ่มต้น 4KB = 4096 bytes)
 * เพื่อรับประกันความปลอดภัยของ Widget Extension (iOS Memory limit 16-30MB)
 */
export function validateWidgetPayloadSize(
  payload: AmbientWidgetPayload,
  maxBudget: number = 4096
): WidgetSizeValidation {
  const json = JSON.stringify(payload);
  const sizeBytes = new TextEncoder().encode(json).length;
  const isValid = sizeBytes <= maxBudget;

  return {
    sizeBytes,
    maxBudget,
    isValid,
    warning: isValid
      ? undefined
      : `Payload size (${sizeBytes} bytes) exceeds budget (${maxBudget} bytes). Widget Extension may experience latency or memory crashes.`,
  };
}

/**
 * ฟอร์แมตเวลาที่เหลือสำหรับ Live Activity / Dynamic Island (mm:ss หรือ hh:mm:ss)
 */
export function formatLiveActivityRemainingTime(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * สร้างสถานะ Timer จำลองสำหรับ Live Activity
 */
export function createLiveActivityTimerState(
  habit: Pick<HabitRecord, 'id' | 'name' | 'icon'>,
  durationMinutes: number
): WidgetTimerState {
  const now = new Date();
  const end = new Date(now.getTime() + durationMinutes * 60 * 1000);

  return {
    habitId: habit.id,
    habitName: habit.name,
    icon: habit.icon || '⏱️',
    targetSeconds: durationMinutes * 60,
    startedAt: now.toISOString(),
    estimatedEndAt: end.toISOString(),
    isRunning: true,
  };
}

/**
 * คืนค่าพรีเซ็ต Widget Layouts ทั้งหมดที่รองรับ
 */
export function getPrebuiltWidgetConfigs(): WidgetLayoutConfig[] {
  return [
    {
      id: 'lock_screen_circular',
      title: 'Lock Screen Activity Ring',
      family: 'accessoryCircular',
      description: 'วงแหวนความก้าวหน้ากลม 1x1 บนหน้าจอล็อค แสดง % ความสำเร็จและสถิติสะสม',
      maxHabitsDisplay: 1,
      interactiveSupported: true,
    },
    {
      id: 'lock_screen_rectangular',
      title: 'Lock Screen Habit Checklist',
      family: 'accessoryRectangular',
      description: 'แถบข้อความ 2x1 บนหน้าจอล็อค แสดง 2 นิสัยที่รอทำ พร้อมปุ่ม 1-Tap Check-in',
      maxHabitsDisplay: 2,
      interactiveSupported: true,
    },
    {
      id: 'dynamic_island_focus',
      title: 'Dynamic Island Focus Runner',
      family: 'dynamicIsland',
      description: 'เกาะหรรษาและ Always-On Display สำหรับจับเวลานิสัยสมาธิหรืออ่านหนังสือ พร้อมปุ่มจบในเกาะ',
      maxHabitsDisplay: 1,
      interactiveSupported: true,
    },
    {
      id: 'home_screen_grid',
      title: 'Home Screen 6-Ring Grid',
      family: 'systemMedium',
      description: 'วิดเจ็ตหน้าจอหลักแบบตาราง 6 นิสัย กด Check-in อัปเดตทันทีสไตล์ Streaks',
      maxHabitsDisplay: 6,
      interactiveSupported: true,
    },
    {
      id: 'desktop_quick_hud',
      title: 'Desktop Floating Quick-HUD',
      family: 'desktopHud',
      description: 'หน้าต่าง Quick Palette ลอยเหนือทุกโปรแกรม (Cmd+Shift+H) บันทึกเสร็จใน <0.5 วิ',
      maxHabitsDisplay: 10,
      interactiveSupported: true,
    },
  ];
}
