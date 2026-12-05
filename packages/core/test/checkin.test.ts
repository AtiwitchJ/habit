import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepo, type NewHabit } from '../src/repo.ts';
import { canLog, checkIn, checkInWithReward, clearDay, freezeDay, relapse, removeExcusedDay, skipDay, stepFor, undoCheckIn } from '../src/checkin.ts';
import { summarize } from '../src/summary.ts';

const NOW = new Date('2026-10-30T10:00:00Z');
const TODAY = '2026-10-30';
const water: NewHabit = { name: 'Drink water', kind: 'quantitative', target: 2000, unit: 'ml', schedule: { type: 'daily' }, startDate: '2026-10-29' };
const meditate: NewHabit = { name: 'Meditate', kind: 'boolean', target: 1, schedule: { type: 'daily' }, startDate: '2026-10-29' };

async function setup(input: NewHabit) {
  const repo = createMemoryRepo({ now: () => NOW });
  return { repo, habit: await repo.addHabit(input) };
}

test('stepFor: boolean 1, quantitative about a tenth of target, min 1', () => {
  assert.equal(stepFor({ kind: 'boolean', target: 1 }), 1);
  assert.equal(stepFor({ kind: 'quantitative', target: 2000 }), 200);
  assert.equal(stepFor({ kind: 'quantitative', target: 7 }), 1);
  assert.equal(stepFor({ kind: 'quantitative', target: 5 }), 1);
});

test('stepFor: a habit-set step wins for quantitative, never for boolean', () => {
  assert.equal(stepFor({ kind: 'quantitative', target: 2000, step: 250 }), 250);
  assert.equal(stepFor({ kind: 'boolean', target: 1, step: 5 }), 1);
});

test('canLog: not before start, not in the future, not more than 30 days back', () => {
  const habit = { startDate: '2026-09-01' };
  assert.equal(canLog(habit, '2026-10-30', TODAY), true);
  assert.equal(canLog(habit, '2026-09-30', TODAY), true); // 30 days back
  assert.equal(canLog(habit, '2026-09-29', TODAY), false); // 31 days back
  assert.equal(canLog(habit, '2026-10-31', TODAY), false);
  assert.equal(canLog({ startDate: '2026-10-29' }, '2026-10-28', TODAY), false);
});

test('quantitative: ten steps reach target, undo removes one step', async () => {
  const { repo, habit } = await setup(water);
  for (let i = 0; i < 10; i++) await checkIn(repo, habit, TODAY, TODAY, NOW);
  let summary = summarize(habit, await repo.listLogs(habit.id), TODAY, TODAY);
  assert.deepEqual({ value: summary.value, done: summary.done, current: summary.streak.current }, { value: 2000, done: true, current: 1 });

  await undoCheckIn(repo, habit, TODAY);
  summary = summarize(habit, await repo.listLogs(habit.id), TODAY, TODAY);
  assert.deepEqual({ value: summary.value, done: summary.done }, { value: 1800, done: false });
});

test('check-in caps the last step at the target and does not add more logs after completion', async () => {
  const { repo, habit } = await setup({ ...water, target: 8, step: 3 });
  for (let i = 0; i < 4; i++) await checkIn(repo, habit, TODAY, TODAY, NOW);
  assert.deepEqual((await repo.listLogs(habit.id)).map((log) => log.value), [3, 3, 2]);
  await undoCheckIn(repo, habit, TODAY);
  assert.equal(summarize(habit, await repo.listLogs(habit.id), TODAY, TODAY).value, 6);
  await checkIn(repo, habit, TODAY, TODAY, NOW);
  assert.equal(summarize(habit, await repo.listLogs(habit.id), TODAY, TODAY).value, 8);
});

test('concurrent check-ins against the same repository cannot exceed the target', async () => {
  const { repo, habit } = await setup({ ...water, target: 8, step: 3 });
  await Promise.all(Array.from({ length: 8 }, () => checkIn(repo, habit, TODAY, TODAY, NOW)));
  assert.equal((await repo.listLogs(habit.id)).reduce((sum, log) => sum + log.value, 0), 8);
});

test('check-in does not add to a day that already exceeds its edited target', async () => {
  const { repo, habit } = await setup({ ...water, target: 10, step: 10 });
  await checkIn(repo, habit, TODAY, TODAY, NOW);
  await checkIn(repo, { ...habit, target: 8 }, TODAY, TODAY, NOW);
  assert.equal((await repo.listLogs(habit.id)).length, 1);
});

test('retroactive check-in is flagged and updates the streak', async () => {
  const { repo, habit } = await setup(meditate);
  await checkIn(repo, habit, '2026-10-29', TODAY, NOW);
  const logs = await repo.listLogs(habit.id);
  assert.equal(logs[0].isRetroactive, true);
  assert.equal(summarize(habit, logs, TODAY, TODAY).streak.current, 1); // yesterday done, today still open

  await checkIn(repo, habit, TODAY, TODAY, NOW);
  assert.equal(summarize(habit, await repo.listLogs(habit.id), TODAY, TODAY).streak.current, 2);
});

test('check-in preserves its optional note', async () => {
  const { repo, habit } = await setup(meditate);
  await checkIn(repo, habit, TODAY, TODAY, NOW, 'Felt focused');
  assert.equal((await repo.listLogs(habit.id))[0].note, 'Felt focused');
});

test('rewarded check-in awards once and persists reward with its completion', async () => {
  const { repo, habit } = await setup(meditate);
  assert.deepEqual(await checkInWithReward(repo, habit, TODAY, TODAY, NOW), { xp: 10, gold: 3 });
  assert.equal(await checkInWithReward(repo, habit, TODAY, TODAY, NOW), undefined);
  const logs = await repo.listLogs(habit.id);
  const rewards = await repo.listRewards();
  assert.equal(logs.length, 1);
  assert.equal(rewards.length, 1);
  assert.equal(rewards[0].logId, logs[0].id);
});

test('clearDay removes every completion on that date only', async () => {
  const { repo, habit } = await setup(meditate);
  await checkIn(repo, habit, '2026-10-29', TODAY, NOW);
  await checkIn(repo, habit, TODAY, TODAY, NOW);
  await checkIn(repo, habit, TODAY, TODAY, NOW);
  await clearDay(repo, habit, TODAY);
  assert.deepEqual((await repo.listLogs(habit.id)).map((l) => l.logicalDate), ['2026-10-29']);
});

test('checkIn rejects dates outside the allowed range', async () => {
  const { repo, habit } = await setup(meditate);
  await assert.rejects(() => checkIn(repo, habit, '2026-10-28', TODAY, NOW), RangeError);
  await assert.rejects(() => checkIn(repo, habit, '2026-10-31', TODAY, NOW), RangeError);
});

test('summarize: due follows the schedule', async () => {
  const { repo, habit } = await setup({ ...meditate, schedule: { type: 'weekdays', days: [1, 3, 5] } });
  const logs = await repo.listLogs(habit.id);
  assert.equal(summarize(habit, logs, '2026-10-30', TODAY).due, true); // Friday
  assert.equal(summarize(habit, logs, '2026-10-29', TODAY).due, false); // Thursday
});

test('skipDay adds a skip log and freezeDay adds a freeze log', async () => {
  const { repo, habit } = await setup(meditate);
  await skipDay(repo, habit, '2026-10-29', TODAY, 'Sick today', NOW);
  let logs = await repo.listLogs(habit.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].kind, 'skip');
  assert.equal(logs[0].note, 'Sick today');

  await freezeDay(repo, habit, TODAY, TODAY, 'Vacation', NOW);
  logs = await repo.listLogs(habit.id);
  assert.equal(logs.length, 2);
  assert.equal(logs[1].kind, 'freeze');
  assert.equal(logs[1].note, 'Vacation');

  await removeExcusedDay(repo, habit, '2026-10-29');
  logs = await repo.listLogs(habit.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].kind, 'freeze');
});

test('checkInWithReward and relapse preserve Thai/long optional notes', async () => {
  const { repo, habit } = await setup(meditate);
  const longNote = 'วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง ' + 'รายละเอียดเพิ่มเติม '.repeat(20);
  const reward = await checkInWithReward(repo, habit, TODAY, TODAY, NOW, longNote);
  assert.deepEqual(reward, { xp: 10, gold: 3 });

  const logs = await repo.listLogs(habit.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].note, longNote);

  const quitHabit = await repo.addHabit({ ...meditate, name: 'No sugary drinks', quit: true });
  await relapse(repo, quitHabit, TODAY, TODAY, 'ดื่มชานมตอนบ่ายเพราะง่วง', NOW);
  const quitLogs = await repo.listLogs(quitHabit.id);
  assert.equal(quitLogs.length, 1);
  assert.equal(quitLogs[0].kind, 'relapse');
  assert.equal(quitLogs[0].note, 'ดื่มชานมตอนบ่ายเพราะง่วง');
});

