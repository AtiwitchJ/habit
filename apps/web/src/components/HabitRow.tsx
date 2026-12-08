import { useState } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { HabitSummary } from '@habit/core/summary';
import { streakUnit } from '@habit/core/streak';
import type { BadgeProgress } from '@habit/core/badge';
import { MilestoneBanner } from './MilestoneBanner.tsx';
import type { ProgressRingResult, TwoDayRuleState } from '@habit/core/streakVisuals';
import { ProgressRing } from './ProgressRing.tsx';
import { TwoDayRuleBanner } from './TwoDayRuleBanner.tsx';
import { HabitOverflowMenu } from './HabitOverflowMenu.tsx';
import { CheckInNoteInput } from './CheckInNoteInput.tsx';

interface Props {
  habit: HabitRecord;
  summary: HabitSummary;
  canEdit: boolean;
  selected: boolean;
  isSkipped?: boolean;
  isFrozen?: boolean;
  badgeProgress?: BadgeProgress;
  progressRing?: ProgressRingResult;
  twoDayRule?: TwoDayRuleState;
  onTogglePin?(): void;
  onEdit?(): void;
  onArchive?(): void;
  onDelete?(): void;
  floatingReward?: { id: number; xp: number; gold: number };
  noteForDate?: string;
  language?: 'th' | 'en';
  onOpenReminderSettings?(): void;
  onSelect(): void;
  onOpenDetail(): void;
  onToggle(note?: string): void;
  onPlus(note?: string): void;
  onMinus(): void;
  onProtect?(): void;
}

export function HabitRow({
  habit,
  summary,
  canEdit,
  selected,
  isSkipped,
  isFrozen,
  badgeProgress,
  progressRing,
  twoDayRule,
  onTogglePin,
  onEdit,
  onArchive,
  onDelete,
  floatingReward,
  noteForDate,
  language = 'th',
  onOpenReminderSettings,
  onSelect,
  onOpenDetail,
  onToggle,
  onPlus,
  onMinus,
  onProtect,
}: Props) {
  const [noteDraft, setNoteDraft] = useState('');
  const unit = streakUnit(habit.schedule);
  const isQuantitative = habit.kind === 'quantitative';
  const progressPct = isQuantitative
    ? Math.min(100, Math.round(((summary.value ?? 0) / (habit.target || 1)) * 100))
    : summary.done
    ? 100
    : 0;

  return (
    <li className={`row hue-${habit.color ?? 'green'}${selected ? ' selected' : ''}`}>
      {floatingReward && <span key={floatingReward.id} className="floating-reward" aria-live="polite">✨ +{floatingReward.xp} XP · 🪙 +{floatingReward.gold} Gold</span>}
      {/* Icon Box */}
      <div
        className="habit-icon-box"
        aria-hidden="true"
        onClick={() => {
          onSelect();
          onOpenDetail();
        }}
        style={{ cursor: 'pointer' }}
      >
        {progressRing ? <ProgressRing result={progressRing} color={habit.color} size={52} /> : (habit.icon || '✨')}
      </div>

      {/* Main Details */}
      <button
        type="button"
        className="name"
        onClick={() => {
          onSelect();
          onOpenDetail();
        }}
      >
        <div className="habit-title">
          {habit.icon || '✨'} {habit.name}
          {habit.archivedAt && <span style={{ opacity: 0.6, fontSize: '0.8rem', marginLeft: '6px' }}>(Archived)</span>}
          {habit.archivedAt && habit.pinnedAt && <span style={{ color: 'var(--accent)', fontSize: '.78rem', marginLeft: 6 }}>📌 จะกลับมาปักหมุดเมื่อกู้คืน</span>}
        </div>

        <div className="habit-meta-row">
          <span className="streak-pill" title={`Streak: ${summary.streak.current} ${unit}`}>
            🔥 {summary.streak.current} {unit}
          </span>

          {isQuantitative ? (
            <span className="habit-target-pill">
              🎯 {summary.value ?? 0}/{habit.target} {habit.unit ?? ''}
            </span>
          ) : (
            habit.schedule.type !== 'daily' && (
              <span className="habit-target-pill">
                📅 {habit.schedule.type === 'times_per_week' ? `${habit.schedule.count} วัน/สัปดาห์` : 'ตามกำหนด'}
              </span>
            )
          )}

          {habit.reminderTime && (
            <span className="habit-target-pill" style={{ opacity: 0.8 }}>
              ⏰ {habit.reminderTime}
            </span>
          )}
        </div>

        {/* Micro progress bar for quantitative habits */}
        {isQuantitative && (
          <div className="card-mini-progress">
            <div
              className="card-mini-progress-bar"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </button>

      {onTogglePin && <button type="button" aria-pressed={!!habit.pinnedAt} aria-label={habit.pinnedAt ? `เลิกปักหมุด ${habit.name}` : `ปักหมุด ${habit.name}`} title={habit.pinnedAt ? 'เลิกปักหมุด' : 'ปักหมุดไว้ด้านบน'} onClick={onTogglePin} style={{ width: 42, height: 42, padding: 0, flex: 'none', borderColor: habit.pinnedAt ? 'var(--accent)' : 'var(--border)', background: habit.pinnedAt ? 'var(--accent-soft)' : 'var(--surface)', color: habit.pinnedAt ? 'var(--accent-text)' : 'var(--muted)' }}>{habit.pinnedAt ? '📌' : '📍'}</button>}
      {onOpenReminderSettings && <button type="button" className="reminder-settings-trigger" onClick={onOpenReminderSettings} aria-label={`Reminder settings for ${habit.name}`} title="Reminder settings">⏰</button>}

      {onEdit && onArchive && onDelete && <HabitOverflowMenu habit={habit} onEdit={onEdit} onArchive={onArchive} onDelete={onDelete} />}

      {onProtect && !summary.done && !isSkipped && !isFrozen && (
        <button type="button" className="excused-tag" title={`Protect ${habit.name}'s streak`} aria-label={`Protect ${habit.name}'s streak`} onClick={onProtect} style={{ padding: '8px 10px' }}>🛡️</button>
      )}

      {/* Action Controls */}
      {isSkipped || isFrozen ? (
        <button className="excused-tag" onClick={onOpenDetail} title="Excused day. Tap to view or edit.">
          {isSkipped ? '⏸️ ข้าม' : '❄️ แช่แข็ง'}
        </button>
      ) : habit.kind === 'boolean' ? (
        <button
          className="check"
          aria-pressed={summary.done}
          aria-label={
            habit.quit
              ? summary.done
                ? `${habit.name} clean today, tap to log a slip`
                : `${habit.name} slipped, tap to undo`
              : summary.done
              ? `${habit.name} done, tap to undo`
              : `Mark ${habit.name} done`
          }
          title={
            habit.quit
              ? summary.done
                ? 'Tap to log a slip'
                : 'Tap to undo the slip'
              : summary.done
              ? 'Tap to undo'
              : 'Mark done'
          }
          disabled={!canEdit}
          onClick={() => onToggle(noteDraft.trim() || undefined)}
        />
      ) : (
        <div className="stepper">
          <button
            aria-label={`Remove one step from ${habit.name}`}
            disabled={!canEdit || (summary.value ?? 0) === 0}
            onClick={onMinus}
          >
            −
          </button>
          <span className={summary.done ? 'done' : ''}>
            {summary.value ?? 0}/{habit.target}
          </span>
          <button
            aria-label={`Add one step to ${habit.name}`}
            disabled={!canEdit || summary.done}
            onClick={() => onPlus(noteDraft.trim() || undefined)}
          >
            +
          </button>
        </div>
      )}
      {noteForDate && (
        <button type="button" className="habit-note-chip" onClick={onOpenDetail} title={noteForDate} aria-label={`View note for ${habit.name}`}>
          📝 {noteForDate.length > 42 ? `${noteForDate.slice(0, 42)}…` : noteForDate}
        </button>
      )}
      {!isSkipped && !isFrozen && !summary.done && canEdit && (
        <div style={{ gridColumn: '1 / -1', margin: '0 4px 8px' }}>
          <CheckInNoteInput value={noteDraft} onChange={setNoteDraft} language={language} disabled={!canEdit} />
        </div>
      )}
      {badgeProgress?.nextBadge && <div className={`hue-${habit.color ?? 'green'}`} style={{ gridColumn: '1 / -1', margin: '0 4px 8px' }}><MilestoneBanner progress={badgeProgress} habitColor={habit.color} /></div>}
      {twoDayRule && <div style={{ gridColumn: '1 / -1', margin: '0 4px 8px' }}><TwoDayRuleBanner state={twoDayRule} habitName={habit.name} /></div>}
    </li>
  );
}
