import type { HabitRecord } from '@habit/core/repo';
import type { HabitSummary } from '@habit/core/summary';
import { streakUnit } from '@habit/core/streak';

interface Props {
  habit: HabitRecord;
  summary: HabitSummary;
  canEdit: boolean;
  selected: boolean;
  isSkipped?: boolean;
  isFrozen?: boolean;
  onSelect(): void;
  onOpenDetail(): void;
  onToggle(): void;
  onPlus(): void;
  onMinus(): void;
}

export function HabitRow({
  habit,
  summary,
  canEdit,
  selected,
  isSkipped,
  isFrozen,
  onSelect,
  onOpenDetail,
  onToggle,
  onPlus,
  onMinus,
}: Props) {
  const unit = streakUnit(habit.schedule);
  const isQuantitative = habit.kind === 'quantitative';
  const progressPct = isQuantitative
    ? Math.min(100, Math.round(((summary.value ?? 0) / (habit.target || 1)) * 100))
    : summary.done
    ? 100
    : 0;

  return (
    <li className={`row hue-${habit.color ?? 'green'}${selected ? ' selected' : ''}`}>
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
        {habit.icon || '✨'}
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
          {habit.name}
          {habit.archivedAt && <span style={{ opacity: 0.6, fontSize: '0.8rem', marginLeft: '6px' }}>(Archived)</span>}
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
          onClick={onToggle}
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
            onClick={onPlus}
          >
            +
          </button>
        </div>
      )}
    </li>
  );
}
