import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPORT_BUNDLE_VERSION,
  habitsToCsv,
  logsToCsv,
  mergeImportedBundle,
  parseBundle,
  serializeBundle,
  type ExportUserSettings,
} from '../src/exportImport.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';
import type { LogRow } from '../src/streak.ts';

const T1 = '2026-11-01T08:00:00.000Z';
const T2 = '2026-11-02T08:00:00.000Z';
const T3 = '2026-11-03T08:00:00.000Z';

const baseSettings: ExportUserSettings = {
  timezone: 'Asia/Bangkok',
  rollover_minutes: 240,
  reminders_enabled: 1,
};

const mkHabit = (over: Partial<HabitRecord> = {}): HabitRecord => ({
  id: 'h1',
  name: 'Drink water',
  kind: 'quantitative',
  target: 2000,
  unit: 'ml',
  step: 250,
  schedule: { type: 'daily' },
  startDate: '2026-10-29',
  color: 'teal',
  icon: '💧',
  order: 0,
  archivedAt: null,
  pinnedAt: null,
  createdAt: T1,
  updatedAt: T1,
  deletedAt: null,
  ...over,
});

const mkLog = (over: Partial<LogRecord> = {}): LogRecord => ({
  id: 'l1',
  habitId: 'h1',
  logicalDate: '2026-11-01',
  kind: 'complete',
  value: 500,
  note: 'morning glass',
  occurredAt: T1,
  isRetroactive: false,
  createdAt: T1,
  updatedAt: T1,
  deletedAt: null,
  ...over,
});

test('serializeBundle creates version 1 snapshot and deep-clones inputs', () => {
  const habit = mkHabit();
  const log = mkLog();
  const settings = { ...baseSettings };
  const bundle = serializeBundle({ habits: [habit], logs: [log], settings, exportedAt: T2 });

  assert.equal(bundle.version, EXPORT_BUNDLE_VERSION);
  assert.equal(bundle.exportedAt, T2);
  assert.deepEqual(bundle.userSettings, baseSettings);
  assert.deepEqual(bundle.habits, [habit]);
  assert.deepEqual(bundle.habitLogs, [log]);

  // Mutating originals must not mutate serialized bundle
  habit.name = 'Mutated';
  log.value = 9999;
  settings.timezone = 'UTC';
  assert.equal(bundle.habits[0].name, 'Drink water');
  assert.equal(bundle.habitLogs[0].value, 500);
  assert.equal(bundle.userSettings.timezone, 'Asia/Bangkok');
});

test('parseBundle accepts valid serialized JSON bundle', () => {
  const bundle = serializeBundle({ habits: [mkHabit()], logs: [mkLog()], settings: baseSettings, exportedAt: T2 });
  const parsed = parseBundle(JSON.stringify(bundle));

  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.data, bundle);
});

test('parseBundle rejects invalid JSON, wrong version, bad settings, and malformed records', () => {
  const syntaxBad = parseBundle('{not-valid-json');
  assert.equal(syntaxBad.ok, false);
  assert.equal(syntaxBad.data, undefined);
  assert.ok(syntaxBad.errors.length > 0);

  const wrongVersion = parseBundle(JSON.stringify({
    version: 99,
    exportedAt: T1,
    userSettings: baseSettings,
    habits: [],
    habitLogs: [],
  }));
  assert.equal(wrongVersion.ok, false);
  assert.ok(wrongVersion.errors.some((e) => /version/i.test(e)));

  const badFields = parseBundle(JSON.stringify({
    version: 1,
    exportedAt: 'not-a-date',
    userSettings: { timezone: '', rollover_minutes: 2000, reminders_enabled: 2 },
    habits: [mkHabit({ name: '   ', target: 0, color: 'neon' as never, schedule: { type: 'weekdays', days: [] } })],
    habitLogs: [mkLog({ kind: 'invalid' as never, value: -5, logicalDate: '2026/11/01' })],
  }));
  assert.equal(badFields.ok, false);
  assert.ok(badFields.errors.length >= 5);
});

test('mergeImportedBundle adds new habits and logs and restores settings on empty state', () => {
  const imported = serializeBundle({
    habits: [mkHabit({ id: 'h1' }), mkHabit({ id: 'h2', name: 'Read', kind: 'boolean', target: 1, unit: undefined })],
    logs: [mkLog({ id: 'l1', habitId: 'h1' }), mkLog({ id: 'l2', habitId: 'h2', value: 1 })],
    settings: baseSettings,
    exportedAt: T2,
  });

  const merged = mergeImportedBundle(
    { habits: [], logs: [], settings: { timezone: 'UTC', rollover_minutes: 0, reminders_enabled: 0 } },
    imported,
  );

  assert.equal(merged.habits.length, 2);
  assert.equal(merged.logs.length, 2);
  assert.deepEqual(merged.settings, baseSettings);
  assert.deepEqual(merged.summary, { habitsAdded: 2, logsAdded: 2, conflictsResolved: 0 });
});

test('mergeImportedBundle is idempotent on identical re-import and applies LWW by updatedAt', () => {
  const h1 = mkHabit({ id: 'h1', name: 'Water v1', updatedAt: T1 });
  const l1 = mkLog({ id: 'l1', habitId: 'h1', value: 500, updatedAt: T1 });
  const current = { habits: [h1], logs: [l1], settings: baseSettings };

  // Re-importing identical records is a no-op
  const sameBundle = serializeBundle({ habits: [h1], logs: [l1], settings: baseSettings, exportedAt: T1 });
  const replay = mergeImportedBundle(current, sameBundle);
  assert.deepEqual(replay.summary, { habitsAdded: 0, logsAdded: 0, conflictsResolved: 0 });
  assert.equal(replay.habits.length, 1);
  assert.equal(replay.logs.length, 1);

  // Newer imported habit wins via LWW; older imported log loses to newer local log
  const localNewerLog = mkLog({ id: 'l1', habitId: 'h1', value: 750, updatedAt: T3 });
  const newerImportedHabit = mkHabit({ id: 'h1', name: 'Water v2', target: 2500, updatedAt: T2 });
  const staleImportedLog = mkLog({ id: 'l1', habitId: 'h1', value: 250, updatedAt: T2 });
  const mixedBundle = serializeBundle({
    habits: [newerImportedHabit],
    logs: [staleImportedLog],
    settings: { timezone: 'America/New_York', rollover_minutes: 0, reminders_enabled: 0 },
    exportedAt: T3,
  });

  const merged = mergeImportedBundle({ habits: [h1], logs: [localNewerLog], settings: baseSettings }, mixedBundle);
  assert.equal(merged.habits[0].name, 'Water v2');
  assert.equal(merged.habits[0].target, 2500);
  assert.equal(merged.logs[0].value, 750);
  // Existing device settings are preserved when current already has data
  assert.deepEqual(merged.settings, baseSettings);
  assert.deepEqual(merged.summary, { habitsAdded: 0, logsAdded: 0, conflictsResolved: 2 });
});

test('mergeImportedBundle is tombstone-safe: never resurrects deleted habits or logs and tombstones win ties', () => {
  const deletedHabit = mkHabit({ id: 'h1', createdAt: T1, updatedAt: T2, deletedAt: T2 });
  const deletedLog = mkLog({ id: 'l1', habitId: 'h1', createdAt: T1, updatedAt: T2, deletedAt: T2 });
  const liveHabitSameVer = mkHabit({ id: 'h1', createdAt: T1, updatedAt: T2, deletedAt: null });
  const liveLogOlderVer = mkLog({ id: 'l1', habitId: 'h1', createdAt: T1, updatedAt: T1, deletedAt: null });

  // Live import at equal or older version must NOT resurrect local tombstones
  const res1 = mergeImportedBundle(
    { habits: [deletedHabit], logs: [deletedLog], settings: baseSettings },
    serializeBundle({ habits: [liveHabitSameVer], logs: [liveLogOlderVer], settings: baseSettings, exportedAt: T2 }),
  );
  assert.equal(res1.habits[0].deletedAt, T2);
  assert.equal(res1.logs[0].deletedAt, T2);
  assert.equal(res1.summary.conflictsResolved, 2);

  // Incoming tombstone at equal version beats local live copy
  const res2 = mergeImportedBundle(
    { habits: [liveHabitSameVer], logs: [mkLog({ id: 'l1', createdAt: T1, updatedAt: T2, deletedAt: null })], settings: baseSettings },
    serializeBundle({ habits: [deletedHabit], logs: [deletedLog], settings: baseSettings, exportedAt: T2 }),
  );
  assert.equal(res2.habits[0].deletedAt, T2);
  assert.equal(res2.logs[0].deletedAt, T2);
  assert.equal(res2.summary.conflictsResolved, 2);
});

test('mergeImportedBundle generates new ids on unrelated id collision and remaps child logs', () => {
  const existingHabit = mkHabit({ id: 'shared-id', name: 'Drink water', createdAt: T1, updatedAt: T1 });
  const existingLog = mkLog({ id: 'shared-log', habitId: 'shared-id', logicalDate: '2026-11-01', createdAt: T1, updatedAt: T1 });

  // Unrelated habit & log from another source colliding on the same ids (different createdAt)
  const collidingHabit = mkHabit({ id: 'shared-id', name: 'Read book', kind: 'boolean', target: 1, unit: undefined, createdAt: T2, updatedAt: T2 });
  const collidingLog = mkLog({ id: 'shared-log', habitId: 'shared-id', logicalDate: '2026-11-02', value: 1, createdAt: T2, updatedAt: T2 });

  const seq = ['new-habit-id', 'new-log-id'];
  let idx = 0;
  const merged = mergeImportedBundle(
    { habits: [existingHabit], logs: [existingLog], settings: baseSettings },
    serializeBundle({ habits: [collidingHabit], logs: [collidingLog], settings: baseSettings, exportedAt: T3 }),
    { generateId: () => seq[idx++] },
  );

  assert.equal(merged.habits.length, 2);
  assert.equal(merged.logs.length, 2);
  assert.equal(merged.habits[0].id, 'shared-id');
  assert.equal(merged.habits[0].name, 'Drink water');
  assert.equal(merged.habits[1].id, 'new-habit-id');
  assert.equal(merged.habits[1].name, 'Read book');
  assert.equal(merged.logs[1].id, 'new-log-id');
  assert.equal(merged.logs[1].habitId, 'new-habit-id');
  assert.deepEqual(merged.summary, { habitsAdded: 1, logsAdded: 1, conflictsResolved: 2 });
});

test('habitsToCsv exports expected columns, formats schedules, and escapes RFC 4180 characters', () => {
  const emptyCsv = habitsToCsv([]);
  assert.equal(
    emptyCsv,
    'id,name,kind,quit,target,unit,step,schedule,startDate,color,icon,order,group,archivedAt,pinnedAt,createdAt,updatedAt,deletedAt',
  );

  const csv = habitsToCsv([
    mkHabit({
      id: 'h1',
      name: 'Read "Atomic Habits", daily\nfocus',
      schedule: { type: 'weekdays', days: [1, 3, 5] },
      pinnedAt: T2,
    }),
    mkHabit({
      id: 'h2',
      name: 'Run',
      kind: 'boolean',
      quit: false,
      target: 1,
      unit: undefined,
      step: undefined,
      schedule: { type: 'times_per_week', count: 3 },
      order: 1,
    }),
  ]);

  const lines = csv.split('\n');
  assert.equal(lines[0], 'id,name,kind,quit,target,unit,step,schedule,startDate,color,icon,order,group,archivedAt,pinnedAt,createdAt,updatedAt,deletedAt');
  assert.ok(csv.includes('"Read ""Atomic Habits"", daily\nfocus"'));
  assert.ok(csv.includes('"weekdays:1,3,5"'));
  assert.ok(csv.includes('times_per_week:3'));
});

test('logsToCsv exports expected columns, escapes notes, and supports both LogRecord and LogRow', () => {
  const emptyCsv = logsToCsv([]);
  assert.equal(
    emptyCsv,
    'id,habitId,logicalDate,kind,value,note,occurredAt,isRetroactive,createdAt,updatedAt,deletedAt',
  );

  const fullLog = mkLog({ note: 'Felt "great", after 5km' });
  const minimalRow: LogRow = { logicalDate: '2026-11-02', kind: 'freeze', value: 0, deletedAt: null };
  const csv = logsToCsv([fullLog, minimalRow]);
  const lines = csv.split('\n');

  assert.equal(lines.length, 3);
  assert.equal(lines[0], 'id,habitId,logicalDate,kind,value,note,occurredAt,isRetroactive,createdAt,updatedAt,deletedAt');
  assert.ok(lines[1].includes('"Felt ""great"", after 5km"'));
  assert.equal(lines[2], ',,2026-11-02,freeze,0,,,,,,');
});

test('exportImport supports optional backwards-compatible userSettings.language', () => {
  const withLang: ExportUserSettings = { ...baseSettings, language: 'en' };
  const bundle = serializeBundle({ habits: [], logs: [], settings: withLang, exportedAt: T2 });
  const parsed = parseBundle(JSON.stringify(bundle));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data?.userSettings.language, 'en');

  // Invalid language is rejected
  const badLang = parseBundle(
    JSON.stringify({
      version: EXPORT_BUNDLE_VERSION,
      exportedAt: T2,
      userSettings: { ...baseSettings, language: 'fr' },
      habits: [],
      habitLogs: [],
    }),
  );
  assert.equal(badLang.ok, false);
  assert.ok(badLang.errors.some((e) => /language/i.test(e)));

  // Legacy bundle without language still parses and preserves current device language on fresh merge
  const legacyBundle = serializeBundle({ habits: [mkHabit()], logs: [], settings: baseSettings, exportedAt: T2 });
  const mergedLegacy = mergeImportedBundle(
    { habits: [], logs: [], settings: { timezone: 'UTC', rollover_minutes: 0, reminders_enabled: 0, language: 'th' } },
    legacyBundle,
  );
  assert.equal(mergedLegacy.settings.language, 'th');
  assert.equal(mergedLegacy.settings.timezone, 'Asia/Bangkok');

  // Imported bundle with explicit language overrides on fresh device
  const mergedExplicit = mergeImportedBundle(
    { habits: [], logs: [], settings: { timezone: 'UTC', rollover_minutes: 0, reminders_enabled: 0, language: 'th' } },
    serializeBundle({ habits: [mkHabit()], logs: [], settings: withLang, exportedAt: T2 }),
  );
  assert.equal(mergedExplicit.settings.language, 'en');
});
