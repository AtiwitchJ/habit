// apps/web/src/components/AmbientWidgetSimulator.tsx
import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type AmbientWidgetPayload,
  type WidgetHabitItem,
  type WidgetCheckInAction,
  type WidgetTimerState,
  generateWidgetPayload,
  applyOptimisticWidgetCheckIn,
  validateWidgetPayloadSize,
  formatLiveActivityRemainingTime,
  getPrebuiltWidgetConfigs,
  createLiveActivityTimerState,
} from '@habit/core/ambientWidget';

const STORAGE_KEY_AMBIENT_PAYLOAD = 'habit_ambient_widget_payload_v1';
const STORAGE_KEY_AMBIENT_LOGS = 'habit_ambient_audit_logs_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onAwardPrana?: (amount: number) => void;
}

interface SimulatedAuditLog {
  id: string;
  habitName: string;
  amount: number;
  origin: string;
  latencyMs: number;
  timestamp: string;
}

export const AmbientWidgetSimulator: React.FC<Props> = ({ habits, today, onAwardPrana }) => {
  // Pre-seed sample habits if empty
  const effectiveHabits: HabitRecord[] = useMemo(() => {
    if (habits.length > 0) return habits;
    return [
      {
        id: 'sample_water',
        name: 'ดื่มน้ำ 2,000 มล.',
        kind: 'quantitative',
        target: 2000,
        step: 250,
        unit: 'ml',
        icon: '💧',
        color: 'blue',
        schedule: { type: 'daily' },
        startDate: today,
        order: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample_meditate',
        name: 'นั่งสมาธิกำหนดลมหายใจ',
        kind: 'boolean',
        target: 1,
        step: 1,
        unit: 'ครั้ง',
        icon: '🧘',
        color: 'purple',
        schedule: { type: 'daily' },
        startDate: today,
        order: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample_read',
        name: 'อ่านหนังสือเชิงปรัชญา',
        kind: 'quantitative',
        target: 20,
        step: 5,
        unit: 'หน้า',
        icon: '📖',
        color: 'yellow',
        schedule: { type: 'daily' },
        startDate: today,
        order: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample_walk',
        name: 'เดินออกกำลังกาย 5,000 ก้าว',
        kind: 'quantitative',
        target: 5000,
        step: 1000,
        unit: 'ก้าว',
        icon: '👟',
        color: 'green',
        schedule: { type: 'daily' },
        startDate: today,
        order: 4,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }, [habits, today]);

  // Initial streaks map
  const streaksMap: Record<string, number> = useMemo(() => {
    const map: Record<string, number> = {};
    effectiveHabits.forEach((h, i) => {
      map[h.id] = (i + 1) * 7;
    });
    return map;
  }, [effectiveHabits]);

  // Active Timer state for Live Activity / Dynamic Island
  const [timerState, setTimerState] = useState<WidgetTimerState>(() => {
    const medHabit = effectiveHabits.find((h) => h.id.includes('meditate')) || effectiveHabits[0];
    return createLiveActivityTimerState(medHabit, 15);
  });
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(15 * 60);
  const [isTimerActive, setIsTimerActive] = useState<boolean>(true);

  // Payload state
  const [payload, setPayload] = useState<AmbientWidgetPayload>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AMBIENT_PAYLOAD);
      if (saved) return JSON.parse(saved);
    } catch {}
    return generateWidgetPayload(effectiveHabits, [], streaksMap, today, timerState);
  });

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<SimulatedAuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AMBIENT_LOGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'seed_1',
        habitName: effectiveHabits[0]?.name || 'ดื่มน้ำ',
        amount: 250,
        origin: 'widget_lockscreen',
        latencyMs: 8,
        timestamp: new Date(Date.now() - 3600000).toLocaleTimeString('th-TH'),
      },
    ];
  });

  const [activeTab, setActiveTab] = useState<'lockscreen' | 'dynamic_island' | 'home_grid' | 'desktop_hud' | 'badging'>('lockscreen');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [hudOpen, setHudOpen] = useState<boolean>(false);
  const [hudSelectedIndex, setHudSelectedIndex] = useState<number>(0);

  // Persist payload & logs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AMBIENT_PAYLOAD, JSON.stringify(payload));
      localStorage.setItem(STORAGE_KEY_AMBIENT_LOGS, JSON.stringify(auditLogs));
    } catch {}
  }, [payload, auditLogs]);

  // Sync with native Web App Badging API if supported
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'setAppBadge' in navigator) {
      if (payload.badgeCount > 0) {
        (navigator as any).setAppBadge(payload.badgeCount).catch(() => {});
      } else {
        (navigator as any).clearAppBadge().catch(() => {});
      }
    }
  }, [payload.badgeCount]);

  // Live Timer Countdown ticker
  useEffect(() => {
    if (!isTimerActive || timerSecondsLeft <= 0) return;
    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerActive, timerSecondsLeft]);

  // Validate payload size (< 4KB)
  const validation = useMemo(() => {
    return validateWidgetPayloadSize(payload);
  }, [payload]);

  // Optimistic Check-in Handler
  const handleCheckIn = (habitId: string, amount?: number, origin: string = 'widget_lockscreen') => {
    const startTime = performance.now();
    try {
      const action: WidgetCheckInAction = {
        habitId,
        logicalDate: today,
        amount,
        origin: origin as any,
        note: `Check-in via ${origin} (< 10ms execution)`,
      };

      const { updatedPayload } = applyOptimisticWidgetCheckIn(payload, action);
      const latency = Math.round(performance.now() - startTime);

      setPayload(updatedPayload);

      const habit = payload.habits.find((h) => h.id === habitId);
      const habitName = habit?.name || habitId;

      // Log the zero-launch execution
      const newLog: SimulatedAuditLog = {
        id: 'log_' + Date.now(),
        habitName,
        amount: amount ?? habit?.stepAmount ?? 1,
        origin,
        latencyMs: Math.max(4, latency),
        timestamp: new Date().toLocaleTimeString('th-TH'),
      };
      setAuditLogs((prev) => [newLog, ...prev.slice(0, 9)]);

      // Award Prana for mindful quick check-in
      if (onAwardPrana) {
        onAwardPrana(15);
      }

      setToastMessage(`⚡ บันทึกสำเร็จ: ${habitName} (+${amount ?? habit?.stepAmount ?? 1}) ใน ${Math.max(4, latency)}ms! (+15 Prana)`);
      setTimeout(() => setToastMessage(''), 3000);
    } catch (err: any) {
      console.error('Check-in error:', err);
    }
  };

  const handleReset = () => {
    const fresh = generateWidgetPayload(effectiveHabits, [], streaksMap, today, timerState);
    setPayload(fresh);
    setTimerSecondsLeft(15 * 60);
    setIsTimerActive(true);
    setToastMessage('🔄 รีเซ็ตข้อมูลจำลองเรียบร้อยแล้ว');
    setTimeout(() => setToastMessage(''), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-semibold animate-in fade-in slide-in-from-top-2">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-indigo-950 to-zinc-900 text-white border border-indigo-800/40 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 text-9xl select-none pointer-events-none">
          📱
        </div>
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider border border-indigo-400/30">
              Sprint 47: Ambient Computing
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
              Zero-App-Launch Execution (&lt; 0.5s)
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold">
              iOS 17+ WidgetKit • Dynamic Island • PWA Badging
            </span>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Zero-Friction Ambient System Integration & Quick-Logging
          </h2>
          <p className="text-zinc-300 text-sm max-w-2xl leading-relaxed">
            สถาปัตยกรรมตัดตอน <strong>Fogg Friction Tax</strong> โดยย้ายจุดปฏิสัมพันธ์ออกมานอกแอปหลัก สู่ <strong>Lock Screen Widgets</strong>, <strong>Dynamic Island Live Activities</strong>, <strong>Home Screen Grid</strong>, และ <strong>PWA Background Actions</strong> ช่วยให้ผู้ใช้บันทึกนิสัยเสร็จสิ้นใน <strong>&lt; 0.5 วินาที</strong> โดยไม่ต้องเปิดแอป
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-indigo-900/60 text-center">
            <div className="p-2.5 rounded-xl bg-black/30 border border-zinc-800">
              <p className="text-xs text-zinc-400">นิสัยทั้งหมด</p>
              <p className="text-lg font-black text-white">{payload.totalHabits}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-black/30 border border-zinc-800">
              <p className="text-xs text-zinc-400">สำเร็จแล้ว</p>
              <p className="text-lg font-black text-emerald-400">{payload.completedHabits}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-black/30 border border-zinc-800">
              <p className="text-xs text-zinc-400">ค้างอยู่ (Badge)</p>
              <p className="text-lg font-black text-rose-400">{payload.badgeCount}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-black/30 border border-zinc-800">
              <p className="text-xs text-zinc-400">ความก้าวหน้า</p>
              <p className="text-lg font-black text-indigo-400">{payload.progressPercent}%</p>
            </div>
            <div className="p-2.5 rounded-xl bg-black/30 border border-zinc-800">
              <p className="text-xs text-zinc-400">ขนาด Payload</p>
              <p className={`text-lg font-black ${validation.isValid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {(validation.sizeBytes / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Simulator Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('lockscreen')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'lockscreen'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
          }`}
        >
          📲 Lock Screen Widgets
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('dynamic_island')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'dynamic_island'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
          }`}
        >
          🏝️ Dynamic Island / Live Activity
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('home_grid')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'home_grid'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
          }`}
        >
          ⭕ Home Screen 6-Ring Grid
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('desktop_hud')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'desktop_hud'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
          }`}
        >
          ⚡ Desktop Floating Quick-HUD
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('badging')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'badging'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
          }`}
        >
          🔴 App Badging & SW Actions
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="ml-auto px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          🔄 รีเซ็ตข้อมูลจำลอง
        </button>
      </div>

      {/* Main Interactive Workspaces */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Interactive Form Factor Simulation */}
        <div className="lg:col-span-2 space-y-6">
          {/* TAB 1: LOCK SCREEN WIDGETS */}
          {activeTab === 'lockscreen' && (
            <div className="p-6 rounded-3xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl relative">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="font-bold text-base text-zinc-200">Apple iOS 17+ Lock Screen Preview</h3>
                  <p className="text-xs text-zinc-400">AccessoryCircular (1x1) และ AccessoryRectangular (2x1) 1-Tap Check-in</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-zinc-800 text-[11px] font-mono text-zinc-300">
                  Always-On Display
                </span>
              </div>

              {/* Simulated iPhone Lock Screen Glass */}
              <div className="mt-6 p-6 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-black/95 border border-zinc-800/80 shadow-inner max-w-md mx-auto text-center space-y-6">
                {/* Clock & Date */}
                <div className="space-y-1">
                  <p className="text-xs font-medium text-zinc-400 uppercase tracking-widest">
                    {new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short' })}
                  </p>
                  <p className="text-6xl font-thin tracking-tighter text-zinc-100">
                    23:00
                  </p>
                </div>

                {/* Lock Screen Widgets Row */}
                <div className="flex items-center justify-center gap-4">
                  {/* AccessoryCircular 1x1 Widget */}
                  <div className="w-20 h-20 rounded-full bg-zinc-800/90 border border-zinc-700/60 p-2 flex flex-col items-center justify-center relative shadow-lg">
                    {/* SVG Progress Gauge */}
                    <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-zinc-700"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-emerald-400 transition-all duration-500 ease-out"
                        strokeDasharray={`${payload.progressPercent}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xs font-black text-white">{payload.completedHabits}/{payload.totalHabits}</span>
                      <span className="text-[9px] text-zinc-400 font-mono">{payload.progressPercent}%</span>
                    </div>
                  </div>

                  {/* AccessoryRectangular 2x1 Widget */}
                  <div className="w-56 h-20 rounded-2xl bg-zinc-800/90 border border-zinc-700/60 p-2.5 flex flex-col justify-between text-left shadow-lg">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                      <span>Habits Today</span>
                      <span className="text-emerald-400">{payload.progressPercent}%</span>
                    </div>

                    <div className="space-y-1">
                      {payload.habits.slice(0, 2).map((h) => (
                        <div key={h.id} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 truncate max-w-[130px]">
                            <span>{h.icon}</span>
                            <span className={`truncate text-[11px] ${h.isCompleted ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                              {h.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCheckIn(h.id, h.stepAmount, 'widget_lockscreen')}
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                              h.isCompleted
                                ? 'bg-emerald-500 text-white'
                                : 'border border-zinc-500 text-zinc-400 hover:border-emerald-400 hover:text-emerald-300'
                            }`}
                            title="กดบันทึกผ่าน Lock Screen AppIntent"
                          >
                            {h.isCompleted ? '✓' : '+'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-400 italic">
                  💡 แตะที่ปุ่ม <span className="text-emerald-400 font-bold">[+]</span> บนวิดเจ็ตเพื่อจำลอง iOS 17 AppIntent Zero-Launch Check-in
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: DYNAMIC ISLAND / LIVE ACTIVITIES */}
          {activeTab === 'dynamic_island' && (
            <div className="p-6 rounded-3xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="font-bold text-base text-zinc-200">Dynamic Island & Live Activity Simulator</h3>
                  <p className="text-xs text-zinc-400">ActivityKit Timer สำหรับนิสัยจับเวลา (สมาธิ/อ่านหนังสือ/ออกกำลังกาย)</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-300 text-[11px] font-mono">
                  ActivityKit Native
                </span>
              </div>

              {/* Dynamic Island Pill Preview (Top of screen) */}
              <div className="space-y-4 max-w-md mx-auto">
                <p className="text-xs font-semibold text-zinc-400 text-center">1. Compact Pill View (แถบเกาะสถานะย่อ)</p>
                <div className="w-52 h-9 rounded-full bg-black border border-zinc-800 mx-auto px-3.5 flex items-center justify-between shadow-xl">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">🧘</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  </div>
                  <div className="font-mono text-xs font-bold text-orange-400">
                    {formatLiveActivityRemainingTime(timerSecondsLeft)}
                  </div>
                </div>

                <p className="text-xs font-semibold text-zinc-400 text-center pt-4">2. Expanded Island View (กดค้างที่เกาะ)</p>
                {/* Expanded Island Card */}
                <div className="p-4 rounded-3xl bg-black border border-zinc-800 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">🧘</span>
                      <div>
                        <p className="font-bold text-sm text-zinc-100">นั่งสมาธิกำหนดลมหายใจ</p>
                        <p className="text-[11px] text-zinc-400">เป้าหมาย 15 นาที • ต่อเนื่อง 14 วัน</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xl font-black text-orange-400">
                        {formatLiveActivityRemainingTime(timerSecondsLeft)}
                      </p>
                      <span className="text-[10px] text-emerald-400 font-semibold">Active Session</span>
                    </div>
                  </div>

                  {/* Dynamic Island Action Buttons */}
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsTimerActive(!isTimerActive)}
                      className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 transition-colors"
                    >
                      {isTimerActive ? '⏸ พัก' : '▶ เล่นต่อ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerSecondsLeft((prev) => Math.max(0, prev - 60))}
                      className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 transition-colors"
                    >
                      ⏩ -1 นาที
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const medHabit = payload.habits.find((h) => h.id.includes('meditate')) || payload.habits[0];
                        handleCheckIn(medHabit.id, medHabit.stepAmount, 'dynamic_island');
                        setTimerSecondsLeft(0);
                        setIsTimerActive(false);
                      }}
                      className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors"
                    >
                      ✓ จบเซสชัน
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HOME SCREEN 6-RING GRID (STREAKS STYLE) */}
          {activeTab === 'home_grid' && (
            <div className="p-6 rounded-3xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="font-bold text-base text-zinc-200">Streaks 6-Ring Grid Widget (iOS SystemMedium)</h3>
                  <p className="text-xs text-zinc-400">วงแหวนนิสัย 6 ตำแหน่ง แตะเพื่อ Check-in ทันที พร้อม Haptic Feedback</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-mono">
                  WidgetKit Interactive
                </span>
              </div>

              {/* 6-Ring Grid Widget Frame */}
              <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl max-w-lg mx-auto">
                <div className="grid grid-cols-3 gap-4">
                  {payload.habits.slice(0, 6).map((habit) => (
                    <div
                      key={habit.id}
                      onClick={() => handleCheckIn(habit.id, habit.stepAmount, 'home_screen_grid')}
                      className={`p-3.5 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all transform active:scale-95 border ${
                        habit.isCompleted
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-zinc-800/80 border-zinc-700/50 hover:border-zinc-500'
                      }`}
                    >
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        {/* Circular ring */}
                        <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-zinc-700"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className={habit.isCompleted ? 'text-emerald-400' : 'text-amber-400'}
                            strokeDasharray={
                              habit.kind === 'boolean'
                                ? habit.isCompleted
                                  ? '100, 100'
                                  : '0, 100'
                                : `${Math.min(100, Math.round((habit.currentValue / habit.target) * 100))}, 100`
                            }
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        <span className="absolute text-xl">{habit.icon}</span>
                      </div>

                      <p className="mt-2 text-xs font-bold text-zinc-200 text-center truncate max-w-[85px]">
                        {habit.name}
                      </p>
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                        {habit.kind === 'quantitative'
                          ? `${habit.currentValue}/${habit.target}`
                          : habit.isCompleted
                          ? 'สำเร็จ'
                          : 'รอทำ'}
                      </p>
                      {habit.streakCount > 0 && (
                        <span className="text-[10px] text-amber-400 font-semibold mt-1">
                          🔥 {habit.streakCount}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DESKTOP FLOATING QUICK-HUD */}
          {activeTab === 'desktop_hud' && (
            <div className="p-6 rounded-3xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="font-bold text-base text-zinc-200">Desktop Floating Quick-HUD (Mac & PC)</h3>
                  <p className="text-xs text-zinc-400">หน้าต่าง Micro-Palette ลอยเหนือทุกโปรแกรม เปิดด้วย Cmd+Shift+H</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHudOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow"
                >
                  เปิด HUD Preview
                </button>
              </div>

              {/* In-page simulated HUD preview */}
              <div className="max-w-sm mx-auto p-4 rounded-2xl bg-zinc-900 border border-zinc-700/80 shadow-2xl space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">⚡</span>
                    <span className="font-bold text-xs text-zinc-200">Quick Habit Check-in (HUD)</span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {payload.completedHabits}/{payload.totalHabits} ทำแล้ว
                  </span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {payload.habits.map((h, i) => {
                    const isSelected = i === hudSelectedIndex;
                    return (
                      <div
                        key={h.id}
                        onClick={() => {
                          setHudSelectedIndex(i);
                          handleCheckIn(h.id, h.stepAmount, 'desktop_hud');
                        }}
                        className={`p-2 rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-600/30 border border-indigo-500 text-white'
                            : 'hover:bg-zinc-800 border border-transparent text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span>{h.icon}</span>
                          <span className={`text-xs truncate ${h.isCompleted ? 'line-through text-zinc-500' : 'font-semibold'}`}>
                            {h.name}
                          </span>
                        </div>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          h.isCompleted ? 'bg-emerald-500 text-white' : 'border border-zinc-600 text-zinc-400'
                        }`}>
                          {h.isCompleted ? '✓' : '+'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-500">
                  <span>คลิกเพื่อเช็คอินทันที</span>
                  <span>คีย์ลัด: Spacebar</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: APP BADGING & SERVICE WORKER ACTIONS */}
          {activeTab === 'badging' && (
            <div className="p-6 rounded-3xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="font-bold text-base text-zinc-200">Web App Badging API & Interactive Push Actions</h3>
                  <p className="text-xs text-zinc-400">แสดงตัวเลขงานค้างบน App Icon ใน Dock / Taskbar และบันทึกผ่านการแจ้งเตือน</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-mono">
                  W3C Web Badging
                </span>
              </div>

              {/* App Icon with Real Badge simulation */}
              <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 text-center space-y-4 max-w-sm mx-auto">
                <p className="text-xs text-zinc-400 font-semibold">Simulated macOS Dock / Windows Taskbar Icon</p>
                <div className="relative w-20 h-20 mx-auto">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-700 shadow-2xl flex items-center justify-center text-4xl">
                    🌿
                  </div>
                  {/* Red Badge Indicator */}
                  {payload.badgeCount > 0 ? (
                    <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-rose-600 border-2 border-zinc-900 text-white text-xs font-black flex items-center justify-center shadow-lg animate-bounce">
                      {payload.badgeCount}
                    </div>
                  ) : (
                    <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-emerald-500 border-2 border-zinc-900 text-white text-xs font-black flex items-center justify-center shadow-lg">
                      ✓
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">Habit Tracker PWA</p>
                  <p className="text-xs text-zinc-400">
                    {payload.badgeCount > 0
                      ? `เหลือนิสัยที่ต้องทำในวันนี้อีก ${payload.badgeCount} รายการ`
                      : '🎉 นิสัยวันนี้ครบทุกข้อแล้ว! (Inbox Zero Badge Cleared)'}
                  </p>
                </div>

                {/* Simulated Web Notification Banner */}
                <div className="p-3 rounded-xl bg-zinc-800 border border-zinc-700 text-left space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-200">
                    <span className="flex items-center gap-1.5">
                      <span>🔔</span> แจ้งเตือนนิสัยถึงเวลา
                    </span>
                    <span className="text-[10px] text-zinc-500">เมื่อสักครู่</span>
                  </div>
                  <p className="text-xs text-zinc-300">ถึงเวลาดื่มน้ำแก้วที่ 4 ของวันแล้ว!</p>

                  {/* Notification Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const water = payload.habits.find((h) => h.id.includes('water')) || payload.habits[0];
                        handleCheckIn(water.id, water.stepAmount, 'service_worker_action');
                      }}
                      className="py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white text-center transition-colors"
                    >
                      ✓ ดื่มแล้ว (+250ml)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setToastMessage('⏰ เลื่อนการแจ้งเตือนไปอีก 15 นาที');
                        setTimeout(() => setToastMessage(''), 2500);
                      }}
                      className="py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs font-bold text-zinc-300 text-center transition-colors"
                    >
                      ⏰ เลื่อน 15 นาที
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Telemetry & Zero-Launch Audit Ledger */}
        <div className="space-y-6">
          {/* Memory & Payload Telemetry */}
          <div className="p-5 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-zinc-200">Payload Budget Telemetry</h4>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                validation.isValid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}>
                {validation.isValid ? 'PASS (< 4KB)' : 'FAIL'}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              ขนาด Snapshot เพื่อแชร์ไปยัง iOS Widget Extension (ต้อง &lt; 4,096 bytes เพื่อป้องกัน Widget Crash):
            </p>
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400">JSON Byte Size:</span>
                <span className="font-bold text-white">{validation.sizeBytes} / 4096 bytes</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (validation.sizeBytes / 4096) * 100)}%` }}
                ></div>
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">
              ✓ ใช้เวลาสร้าง Payload &lt; 1ms และไม่มีคำสั่ง Database I/O หนักใน Widget Extension
            </p>
          </div>

          {/* Zero-App-Launch Audit Ledger */}
          <div className="p-5 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-zinc-200">Zero-Launch Execution Ledger</h4>
              <span className="text-xs text-zinc-500 font-mono">Real-time</span>
            </div>
            <p className="text-xs text-zinc-400">
              ประวัติการบันทึกนิสัยจากพื้นผิวภายนอกแอป (Lock Screen, Dynamic Island, Notifications):
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-xl bg-zinc-800/80 border border-zinc-700/60 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold text-zinc-200">
                    <span className="truncate">{log.habitName}</span>
                    <span className="text-emerald-400 font-mono">+{log.amount}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="px-1.5 py-0.5 rounded bg-zinc-700 text-[10px] font-mono text-zinc-300">
                      {log.origin}
                    </span>
                    <span className="text-zinc-500">⚡ {log.latencyMs}ms • {log.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
