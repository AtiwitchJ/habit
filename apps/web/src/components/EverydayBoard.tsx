import { useMemo, useState } from 'react';
import {
  computeEverydayBoard,
  computeDailyMomentumIndex,
  type EverydayBoard as EverydayBoardType,
  type DailyMomentumSummary,
  type BoardCell,
  type StreakMaturityLevel,
} from '@habit/core/interactiveAnalytics';
import { addDays, type LogicalDate } from '@habit/core/logical-date';
import type { HabitRecord, LogRecord } from '@habit/core/repo';

interface Props {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]>;
  today: LogicalDate;
  onSelectHabit?(habit: HabitRecord): void;
}

const MATURITY_LABELS: Record<StreakMaturityLevel, { labelTh: string; color: string; badge: string }> = {
  0: { labelTh: 'ยังไม่มีสตรีค', color: '#94a3b8', badge: '⚪ 0d' },
  1: { labelTh: 'เพิ่งเริ่มต้น (1-2 วัน)', color: '#a7f3d0', badge: '🌱 Lv.1' },
  2: { labelTh: 'เริ่มก่อตัว (3-6 วัน)', color: '#34d399', badge: '🌿 Lv.2' },
  3: { labelTh: 'สม่ำเสมอ (7-20 วัน)', color: '#059669', badge: '⚡ Lv.3' },
  4: { labelTh: 'ช่ำชอง (21-65 วัน)', color: '#047857', badge: '🔥 Lv.4' },
  5: { labelTh: 'นิสัยถาวร (66+ วัน)', color: '#d97706', badge: '💎 Lv.5' },
};

export function EverydayBoard({ habits, logs, today, onSelectHabit }: Props) {
  const [rangeDays, setRangeDays] = useState<14 | 28 | 42>(28);
  const [selectedCell, setSelectedCell] = useState<{
    habitName: string;
    habitIcon?: string;
    cell: BoardCell;
  } | null>(null);

  const from = useMemo(() => addDays(today, -(rangeDays - 1)), [today, rangeDays]);

  const board: EverydayBoardType = useMemo(
    () => computeEverydayBoard(habits, logs, from, today, today),
    [habits, logs, from, today],
  );

  const momentum: DailyMomentumSummary = useMemo(
    () => computeDailyMomentumIndex(habits, logs, from, today, today),
    [habits, logs, from, today],
  );

  return (
    <section className="card everyday-board-wrapper" style={{ overflow: 'hidden' }}>
      {/* Header and Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>⛓️</span> กระดานลูกโซ่ความต่อเนื่อง (Everyday Board)
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.85rem' }}>
            มิติความต่อเนื่องแบบ Visual Momentum Matrix & สะพานน้ำแข็ง (Ice Bridge) เพื่อขจัด All-or-Nothing Fallacy
          </p>
        </div>

        {/* Range Buttons */}
        <div className="view-toggle" style={{ margin: 0 }}>
          <button
            type="button"
            className={rangeDays === 14 ? 'active' : ''}
            onClick={() => setRangeDays(14)}
          >
            14 วัน
          </button>
          <button
            type="button"
            className={rangeDays === 28 ? 'active' : ''}
            onClick={() => setRangeDays(28)}
          >
            28 วัน (1 เดือน)
          </button>
          <button
            type="button"
            className={rangeDays === 42 ? 'active' : ''}
            onClick={() => setRangeDays(42)}
          >
            42 วัน (6 สัปดาห์)
          </button>
        </div>
      </div>

      {/* Daily Momentum Summary Banner (Way of Life Benchmark) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '10px',
          padding: '12px',
          background: 'var(--surface-raised, rgba(255, 255, 255, 0.05))',
          borderRadius: '12px',
          marginBottom: '16px',
          border: '1px solid var(--border)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>คะแนนโมเมนตัมเฉลี่ย</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent)' }}>
            {momentum.averageScore}%
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>วันสมบูรณ์แบบ (Perfect Days)</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f59e0b' }}>
            🌟 {momentum.perfectDaysCount} วัน
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>ทิศทางความต่อเนื่อง</span>
          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            {momentum.trendDirection === 'improving'
              ? '📈 กำลังเติบโต'
              : momentum.trendDirection === 'declining'
              ? '📉 มีความเสี่ยง'
              : '⚖️ คงที่สม่ำเสมอ'}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>จำนวนนิสัยที่ติดตาม</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            {board.rows.length} รายการ
          </div>
        </div>
      </div>

      {/* Selected Cell Detail Popover */}
      {selectedCell && (
        <div
          style={{
            padding: '10px 14px',
            background: 'var(--surface, #1e293b)',
            borderRadius: '10px',
            border: '1px solid var(--accent)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div>
            <strong>
              {selectedCell.habitIcon} {selectedCell.habitName}
            </strong>{' '}
            · <time dateTime={selectedCell.cell.date}>{selectedCell.cell.date}</time>
            <div style={{ marginTop: '3px', color: 'var(--muted)' }}>
              สถานะ:{' '}
              {selectedCell.cell.kind === 'complete' ? (
                <span style={{ color: '#10b981', fontWeight: 700 }}>
                  ✓ ทำสำเร็จ (สตรีคขณะนั้น: {selectedCell.cell.streakLengthAtDate} วัน —{' '}
                  {MATURITY_LABELS[selectedCell.cell.maturityLevel].labelTh})
                </span>
              ) : selectedCell.cell.kind === 'freeze' ? (
                <span style={{ color: '#0ea5e9', fontWeight: 700 }}>
                  ❄️ สะพานน้ำแข็ง (แช่แข็ง/วันพักที่ได้รับอนุญาต — สตรีคไม่สะดุด)
                </span>
              ) : selectedCell.cell.kind === 'relapse' ? (
                <span style={{ color: '#ef4444', fontWeight: 700 }}>⚠️ หลุดเป้าหมาย (Relapse)</span>
              ) : selectedCell.cell.isDue ? (
                <span style={{ color: '#f59e0b' }}>○ ไม่ได้ทำในวันกำหนด</span>
              ) : (
                <span>— ไม่มีกำหนด</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCell(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* The Everyday Horizontal Matrix Table */}
      <div
        style={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          maxWidth: '100%',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.8rem',
            minWidth: `${180 + board.dates.length * 28}px`,
          }}
        >
          <thead>
            {/* Date Headers */}
            <tr style={{ background: 'var(--surface-raised, rgba(0, 0, 0, 0.05))', borderBottom: '1px solid var(--border)' }}>
              <th
                style={{
                  position: 'sticky',
                  left: 0,
                  zIndex: 3,
                  background: 'var(--bg, #0f172a)',
                  padding: '10px 12px',
                  textAlign: 'left',
                  width: '180px',
                  minWidth: '180px',
                  boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
                }}
              >
                รายการนิสัย
              </th>
              {board.dates.map((d) => {
                const isToday = d === today;
                const dayNum = d.slice(-2);
                const dayLetter = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'][(new Date(d).getDay() + 6) % 7];
                return (
                  <th
                    key={d}
                    style={{
                      padding: '6px 2px',
                      textAlign: 'center',
                      width: '28px',
                      minWidth: '28px',
                      color: isToday ? 'var(--accent)' : 'var(--muted)',
                      fontWeight: isToday ? 800 : 500,
                      background: isToday ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
                    }}
                    title={d}
                  >
                    <div style={{ fontSize: '0.65rem' }}>{dayLetter}</div>
                    <div style={{ fontSize: '0.75rem' }}>{dayNum}</div>
                  </th>
                );
              })}
            </tr>

            {/* Daily Momentum Summary Row */}
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'rgba(255, 255, 255, 0.02)' }}>
              <th
                style={{
                  position: 'sticky',
                  left: 0,
                  zIndex: 3,
                  background: 'var(--bg, #0f172a)',
                  padding: '6px 12px',
                  textAlign: 'left',
                  fontSize: '0.75rem',
                  color: 'var(--muted)',
                  boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
                }}
              >
                🎯 โมเมนตัมรวมวัน
              </th>
              {board.dates.map((d) => {
                const rate = board.momentumByDate[d] ?? 100;
                const isPerfect = rate === 100;
                return (
                  <td
                    key={d}
                    style={{
                      padding: '4px 0',
                      textAlign: 'center',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      color: isPerfect ? '#f59e0b' : rate >= 80 ? '#10b981' : rate >= 50 ? '#38bdf8' : '#ef4444',
                    }}
                    title={`${d}: ${rate}%`}
                  >
                    {isPerfect ? '🌟' : `${rate}%`}
                  </td>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {board.rows.map((row) => (
              <tr
                key={row.habit.id}
                style={{
                  borderBottom: '1px solid var(--border)',
                  transition: 'background 0.15s ease',
                }}
              >
                {/* Sticky Left Habit Metadata */}
                <td
                  style={{
                    position: 'sticky',
                    left: 0,
                    zIndex: 2,
                    background: 'var(--bg, #0f172a)',
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
                    cursor: onSelectHabit ? 'pointer' : 'default',
                  }}
                  onClick={() => onSelectHabit && onSelectHabit(row.habit)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                    <span style={{ fontSize: '1.1rem' }}>{row.habit.icon}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '90px',
                      }}
                      title={row.habit.name}
                    >
                      {row.habit.name}
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '0.7rem',
                      padding: '2px 6px',
                      borderRadius: '9999px',
                      background: row.currentStreak > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                      color: row.currentStreak > 0 ? '#10b981' : 'var(--muted)',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                    title={`สตรีคปัจจุบัน ${row.currentStreak} วัน (สูงสุด ${row.longestStreak} วัน)`}
                  >
                    🔥 {row.currentStreak}d
                  </span>
                </td>

                {/* Day Cells */}
                {row.cells.map((cell) => {
                  const isToday = cell.date === today;
                  return (
                    <td
                      key={cell.date}
                      style={{
                        padding: '4px 2px',
                        textAlign: 'center',
                        background: isToday ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCell({
                            habitName: row.habit.name,
                            habitIcon: row.habit.icon,
                            cell,
                          })
                        }
                        aria-label={`${row.habit.name} ${cell.date} ${cell.kind}`}
                        className={`cell-board ${cell.kind === 'freeze' ? 'cell-freeze' : ''}`}
                        data-level={cell.maturityLevel}
                        data-kind={cell.kind}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '5px',
                          border: cell.kind === 'freeze' ? '1px dashed #0284c7' : '1px solid rgba(255, 255, 255, 0.1)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0,
                          fontSize: '0.65rem',
                          margin: 0,
                        }}
                      >
                        {cell.kind === 'complete' && cell.maturityLevel >= 5
                          ? '💎'
                          : cell.kind === 'freeze'
                          ? '❄️'
                          : cell.kind === 'relapse'
                          ? '✕'
                          : ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Visual Momentum Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '12px',
          marginTop: '16px',
          padding: '10px 14px',
          background: 'var(--surface-raised, rgba(255, 255, 255, 0.03))',
          borderRadius: '8px',
          fontSize: '0.75rem',
          color: 'var(--muted)',
        }}
      >
        <span style={{ fontWeight: 700, color: 'var(--text)' }}>ระดับความเข้มข้นสตรีค (Streak Maturity):</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board" data-level="1" style={{ width: '14px', height: '14px', display: 'inline-block' }} />
          <span>1-2d (Lv.1)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board" data-level="2" style={{ width: '14px', height: '14px', display: 'inline-block' }} />
          <span>3-6d (Lv.2)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board" data-level="3" style={{ width: '14px', height: '14px', display: 'inline-block' }} />
          <span>7-20d (Lv.3)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board" data-level="4" style={{ width: '14px', height: '14px', display: 'inline-block' }} />
          <span>21-65d (Lv.4)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board" data-level="5" style={{ width: '14px', height: '14px', display: 'inline-block' }}>💎</span>
          <span>66+d (ถาวร)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span className="cell-board cell-freeze" data-kind="freeze" style={{ width: '14px', height: '14px', display: 'inline-block' }}>❄️</span>
          <span>สะพานน้ำแข็ง (Ice Bridge)</span>
        </div>
      </div>
    </section>
  );
}
