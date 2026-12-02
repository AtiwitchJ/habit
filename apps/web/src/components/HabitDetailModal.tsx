import { useEffect, useMemo, useState } from 'react';
import { heatmapLevels } from '@habit/core/heatmap';
import { addDays, startOfIsoWeek, type LogicalDate } from '@habit/core/logical-date';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import { computeHabitStats, type HabitDetailStats } from '@habit/core/summary';
import { streakUnit } from '@habit/core/streak';
import { isTimeUnit } from '@habit/core/timer';
import {
  computeWeekdayVulnerability,
  evaluateStreakLedger,
  type WeekdayStat,
  type StreakLedger,
} from '@habit/core/interactiveAnalytics';
import { Timer } from './Timer.tsx';
import { Heatmap } from './Heatmap.tsx';

interface Props {
  habit: HabitRecord;
  logs: LogRecord[];
  today: LogicalDate;
  selectedDate: LogicalDate;
  onClose(): void;
  onEdit(habit: HabitRecord): void;
  onToggle(note?: string): void;
  onPlus(note?: string): void;
  onTimerLog(minutes: number): void;
  onMinus(): void;
  onSkip(note?: string): void;
  onFreeze(note?: string): void;
  onClearExcused(): void;
  onArchive(): void;
  onPin(): void;
  onDelete(): void;
  confirmDeleteOnOpen?: boolean;
}

export function HabitDetailModal({
  habit,
  logs,
  today,
  selectedDate,
  onClose,
  onEdit,
  onToggle,
  onPlus,
  onTimerLog,
  onMinus,
  onSkip,
  onFreeze,
  onClearExcused,
  onArchive,
  onPin,
  onDelete,
  confirmDeleteOnOpen = false,
}: Props) {
  const [note, setNote] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => setConfirmDelete(confirmDeleteOnOpen), [habit.id, confirmDeleteOnOpen]);

  const stats: HabitDetailStats = useMemo(
    () => computeHabitStats(habit, logs, today),
    [habit, logs, today],
  );

  const cells = useMemo(
    () =>
      heatmapLevels(
        { startDate: habit.startDate, target: habit.target, schedule: habit.schedule },
        logs,
        addDays(startOfIsoWeek(today), -25 * 7),
        today,
      ),
    [habit, logs, today],
  );

  const activeLogsForAnalytics = useMemo(
    () => logs.filter((l) => !l.deletedAt).map((l) => ({ logicalDate: l.logicalDate, kind: l.kind, value: l.value })),
    [logs],
  );

  const weekdayStats: WeekdayStat[] = useMemo(
    () =>
      computeWeekdayVulnerability(
        { startDate: habit.startDate, target: habit.target, schedule: habit.schedule, quit: habit.quit },
        activeLogsForAnalytics,
        addDays(today, -90),
        today,
      ),
    [habit, activeLogsForAnalytics, today],
  );

  const streakLedger: StreakLedger = useMemo(
    () =>
      evaluateStreakLedger(
        { startDate: habit.startDate, target: habit.target, schedule: habit.schedule, quit: habit.quit },
        activeLogsForAnalytics,
        today,
        5,
      ),
    [habit, activeLogsForAnalytics, today],
  );

  const vulnerableDays = useMemo(() => weekdayStats.filter((w) => w.isVulnerable), [weekdayStats]);

  const dayLogs = useMemo(
    () => logs.filter((l) => !l.deletedAt && l.logicalDate === selectedDate),
    [logs, selectedDate],
  );

  const daySum = dayLogs
    .filter((l) => l.kind === 'complete')
    .reduce((sum, l) => sum + l.value, 0);

  const isDone = habit.quit ? !dayLogs.some((l) => l.kind === 'relapse') : daySum >= habit.target;
  const skipLog = dayLogs.find((l) => l.kind === 'skip');
  const freezeLog = dayLogs.find((l) => l.kind === 'freeze');
  const isExcused = !!(skipLog || freezeLog);

  const recentLogs = useMemo(() => {
    return [...logs]
      .filter((l) => !l.deletedAt)
      .sort((a, b) => (b.logicalDate > a.logicalDate ? 1 : -1))
      .slice(0, 10);
  }, [logs]);

  const unitLabel = streakUnit(habit.schedule);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-content hue-${habit.color ?? 'green'}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="title-group">
            {habit.icon && <span className="modal-icon">{habit.icon}</span>}
            <div>
              <h3>{habit.name}</h3>
              <p className="subtitle">
                {habit.kind === 'quantitative' ? `${habit.target} ${habit.unit ?? ''}` : 'Daily habit'} ·{' '}
                {habit.schedule.type === 'daily'
                  ? 'Every day'
                  : habit.schedule.type === 'weekdays'
                  ? 'Specific days'
                  : `${habit.schedule.count}× / week`}
              </p>
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Habit Strength (Loop Habit Tracker Reverse Engineered) */}
        {stats.strength && (
          <div className={`strength-card strength-${stats.strength.status}`}>
            <div className="strength-header">
              <div className="strength-meta">
                <span className="strength-label">ความแข็งแรงของนิสัย (Habit Strength)</span>
                <span className="strength-badge">{stats.strength.statusLabelTh}</span>
              </div>
              <div className="strength-value-box">
                <span className="strength-score">{stats.strength.score}%</span>
                <span className={`strength-trend trend-${stats.strength.trend}`}>
                  {stats.strength.trend === 'rising'
                    ? `↗ +${stats.strength.delta7d}%`
                    : stats.strength.trend === 'falling'
                    ? `↘ ${stats.strength.delta7d}%`
                    : '→ คงที่'}
                </span>
              </div>
            </div>
            <div className="strength-bar-bg">
              <div
                className="strength-bar-fill"
                style={{ width: `${Math.min(100, stats.strength.score)}%` }}
              />
            </div>
            <p className="strength-resilience-hint">
              🛡️ หากพลาดวันถัดไป ความแข็งแรงจะอยู่ที่ {stats.strength.projectedMissScore}% (สถิติไม่ถูกรีเซ็ตเป็น 0)
            </p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-num">
              {stats.currentStreak} <small>{unitLabel}</small>
            </span>
            <span className="stat-label">Current Streak</span>
          </div>
          <div className="stat-card">
            <span className="stat-num">
              {stats.longestStreak} <small>{unitLabel}</small>
            </span>
            <span className="stat-label">Best Streak</span>
          </div>
          <div className="stat-card">
            <span className="stat-num">{stats.completionRate30d}%</span>
            <span className="stat-label">30d Rate</span>
          </div>
          <div className="stat-card">
            <span className="stat-num">{stats.totalCompletions}</span>
            <span className="stat-label">Total Done</span>
          </div>
        </div>

        {/* Selected Day Status & Actions */}
        <div className="day-action-card">
          <h4>Status on {selectedDate === today ? `Today (${selectedDate})` : selectedDate}</h4>

          {isExcused ? (
            <div className="excused-banner">
              <p>
                {skipLog ? '⏸️ Day marked as Skipped' : '❄️ Day marked as Frozen (Streak protected)'}
                {(skipLog?.note || freezeLog?.note) && (
                  <span className="note-text"> — "{skipLog?.note ?? freezeLog?.note}"</span>
                )}
              </p>
              <button className="secondary small" onClick={onClearExcused}>
                Remove Excuse & Resume
              </button>
            </div>
          ) : (
            <div className="progress-section">
              {habit.kind === 'boolean' ? (
                <div className="boolean-actions">
                  <button
                    className={`primary full ${isDone ? 'done-btn' : ''}`}
                    onClick={() => onToggle(note.trim() || undefined)}
                  >
                    {habit.quit ? (isDone ? '✓ Clean (tap to log a slip)' : 'Slipped (tap to undo)') : isDone ? '✓ Completed (tap to undo)' : 'Mark Done for this day'}
                  </button>
                </div>
              ) : (
                <div className="stepper-action">
                  <div className="stepper-display">
                    <button disabled={daySum <= 0} onClick={onMinus}>
                      −
                    </button>
                    <span className={isDone ? 'done' : ''}>
                      {Math.min(daySum, habit.target)} / {habit.target} {habit.unit}
                    </span>
                    <button aria-label={`Add one step to ${habit.name}`} disabled={isDone} onClick={() => onPlus(note.trim() || undefined)}>+</button>
                  </div>
                  {isTimeUnit(habit.unit) && <Timer habitId={habit.id} disabled={isDone || isExcused} onFinish={onTimerLog} />}
                </div>
              )}

              {/* Excuse / Notes Toggle */}
              <div className="excuse-row">
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    onSkip(note.trim() || undefined);
                    setNote('');
                  }}
                >
                  ⏸️ Skip day
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    onFreeze(note.trim() || undefined);
                    setNote('');
                  }}
                >
                  ❄️ Freeze streak
                </button>
                <button
                  type="button"
                  className="chip-btn text"
                  onClick={() => setShowNoteInput(!showNoteInput)}
                >
                  📝 {showNoteInput ? 'Hide note' : 'Add note'}
                </button>
              </div>

              {showNoteInput && (
                <div className="note-field">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note for the next check-in, skip or freeze..."
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* 26-Week Heatmap */}
        <div className="heatmap-section">
          <h4>Consistency (Last 26 Weeks)</h4>
          <Heatmap cells={cells} hue={habit.color ?? 'green'} />
        </div>

        {/* Weekday Vulnerability Diagnostics (Loop Habit Tracker Benchmark) */}
        <div className="vulnerability-section" style={{ marginTop: '16px', padding: '12px', background: 'var(--surface-raised, rgba(255,255,255,0.03))', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <h4 style={{ margin: '0 0 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>📊 อัตราความสม่ำเสมอแยกตามวัน (Weekday Consistency)</span>
            <small style={{ color: 'var(--muted)', fontWeight: 500 }}>ย้อนหลัง 90 วัน</small>
          </h4>

          {vulnerableDays.length > 0 && (
            <div style={{ marginBottom: '10px', padding: '8px 12px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: '#fca5a5', fontSize: '0.8rem' }}>
              {vulnerableDays.map((v) => (
                <div key={v.weekday}>
                  ⚠️ <strong>จุดเปราะบาง:</strong> วัน{v.nameTh} มีอัตราทำสำเร็จเพียง {v.successRate}% ({v.doneCount}/{v.dueCount} ครั้ง) — แนะนำตั้งเตือนพิเศษหรือลดเป้าเฉพาะวัน
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gap: '6px' }}>
            {weekdayStats.map((stat) => {
              const isVuln = stat.isVulnerable;
              const barColor = isVuln ? '#ef4444' : stat.successRate >= 80 ? '#10b981' : stat.successRate >= 60 ? '#38bdf8' : '#f59e0b';
              return (
                <div key={stat.weekday} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
                  <span style={{ width: '45px', fontWeight: 600, color: isVuln ? '#ef4444' : 'var(--text)' }}>
                    {stat.nameTh}
                  </span>
                  <div style={{ flex: 1, height: '10px', background: 'rgba(255,255,255,0.08)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${stat.dueCount > 0 ? stat.successRate : 0}%`,
                        background: barColor,
                        borderRadius: '5px',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                  <span style={{ width: '65px', textAlign: 'right', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {stat.dueCount > 0 ? `${stat.successRate}% (${stat.doneCount}/${stat.dueCount})` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Historical Streaks Ledger */}
        <div className="streak-ledger-section" style={{ marginTop: '14px', padding: '12px', background: 'var(--surface-raised, rgba(255,255,255,0.03))', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>🏆 ทำเนียบสถิติสตรีคสูงสุด (Historical Streak Ledger)</span>
            <small style={{ color: 'var(--muted)', fontWeight: 500 }}>
              เฉลี่ย {streakLedger.averageStreak} วัน · ฟื้นฟูใน {streakLedger.reboundDaysAverage} วัน
            </small>
          </h4>

          {streakLedger.topRuns.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>ยังไม่มีบันทึกสตรีค</p>
          ) : (
            <div style={{ display: 'grid', gap: '6px' }}>
              {streakLedger.topRuns.map((run) => (
                <div
                  key={`${run.rank}-${run.startDate}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: run.isCurrent ? 'rgba(59, 130, 246, 0.12)' : 'rgba(255,255,255,0.03)',
                    border: run.isCurrent ? '1px solid var(--accent)' : '1px solid transparent',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 800, width: '24px' }}>
                      {run.rank === 1 ? '🥇' : run.rank === 2 ? '🥈' : run.rank === 3 ? '🥉' : `#${run.rank}`}
                    </span>
                    <span style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {run.length} วัน
                    </span>
                    {run.isCurrent && (
                      <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: '4px', background: '#3b82f6', color: '#fff', fontWeight: 700 }}>
                        ปัจจุบัน
                      </span>
                    )}
                  </div>
                  <span style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>
                    {run.startDate} ──► {run.endDate}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent History */}
        {recentLogs.length > 0 && (
          <div className="history-section">
            <h4>Recent Activity</h4>
            <ul className="history-list">
              {recentLogs.map((log) => (
                <li key={log.id} className="history-item">
                  <span className="log-date">{log.logicalDate}</span>
                  <span className={`log-badge badge-${log.kind}`}>
                    {log.kind === 'complete'
                      ? habit.kind === 'quantitative'
                        ? `+${log.value} ${habit.unit ?? ''}`
                        : 'Done'
                      : log.kind === 'skip'
                      ? 'Skipped'
                      : 'Frozen'}
                  </span>
                  {log.note && <span className="log-note">"{log.note}"</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              onClose();
              onEdit(habit);
            }}
          >
            ✏️ Edit habit
          </button>
          <button type="button" className="secondary" onClick={onArchive}>
            {habit.archivedAt ? '📂 Unarchive habit' : '📦 Archive habit'}
          </button>
          {!habit.archivedAt && <button type="button" className="secondary" aria-pressed={!!habit.pinnedAt} onClick={onPin}>
            {habit.pinnedAt ? '📌 Unpin from Today' : '📍 Pin to Today'}
          </button>}
          {confirmDelete ? (
            <div className="confirm-delete-box">
              <span>ลบ “{habit.name}” ออกจากรายการใช่ไหม? ประวัติ การ์ดรางวัล และ XP จะยังเก็บไว้</span>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
              >
                ลบ habit นี้
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)}>
                ยกเลิก
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="danger"
              onClick={() => setConfirmDelete(true)}
            >
              🗑️ ลบ habit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
