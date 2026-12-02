import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepo, createStorageRepo, sortHabits, tryStorage, type NewHabit, type StorageLike } from '../src/repo.ts';

const NOW = new Date('2026-10-30T10:00:00Z');
const water: NewHabit = { name: 'Drink water', kind: 'quantitative', target: 2000, unit: 'ml', schedule: { type: 'daily' }, startDate: '2026-10-29' };
const logInput = (habitId: string, logicalDate = '2026-10-30', value = 200) =>
  ({ habitId, logicalDate, kind: 'complete' as const, value, occurredAt: NOW.toISOString(), isRetroactive: false });

function stubStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => { data[key] = value; },
    removeItem: (key) => { delete data[key]; },
  };
}

test('habits: add, list, update, remove (tombstone)', async () => {
  const repo = createMemoryRepo({ now: () => NOW });
  const habit = await repo.addHabit(water);
  assert.match(habit.id, /^[0-9a-f-]{36}$/);
  assert.equal(habit.createdAt, NOW.toISOString());
  assert.deepEqual((await repo.listHabits()).map((h) => h.name), ['Drink water']);

  const updated = await repo.updateHabit(habit.id, { name: 'Water', target: 2500 });
  assert.equal(updated.name, 'Water');
  assert.equal(updated.target, 2500);

  await repo.removeHabit(habit.id);
  assert.deepEqual(await repo.listHabits(), []);
  await assert.rejects(() => repo.updateHabit(habit.id, { name: 'x' }), RangeError);
});

test('logs: add, list in insertion order, remove hides but keeps tombstone', async () => {
  const states: unknown[] = [];
  const repo = createMemoryRepo({ now: () => NOW, onChange: (s) => states.push(structuredClone(s)) });
  const habit = await repo.addHabit(water);
  const a = await repo.addLog(logInput(habit.id, '2026-10-30', 200));
  const b = await repo.addLog(logInput(habit.id, '2026-10-30', 300));
  assert.deepEqual((await repo.listLogs(habit.id)).map((l) => l.value), [200, 300]);

  await repo.removeLog(a.id);
  assert.deepEqual((await repo.listLogs(habit.id)).map((l) => l.id), [b.id]);
  const last = states.at(-1) as { logs: { id: string; deletedAt: string | null }[] };
  assert.equal(last.logs.find((l) => l.id === a.id)?.deletedAt, NOW.toISOString());

  await assert.rejects(() => repo.removeLog(a.id), RangeError);
  await assert.rejects(() => repo.addLog(logInput('missing')), RangeError);
});

test('storage repo persists across instances', async () => {
  const storage = stubStorage();
  const first = createStorageRepo(storage, () => NOW);
  const habit = await first.addHabit(water);
  await first.addLog(logInput(habit.id));

  const second = createStorageRepo(storage, () => NOW);
  assert.deepEqual((await second.listHabits()).map((h) => h.id), [habit.id]);
  assert.equal((await second.listLogs(habit.id)).length, 1);
});

test('reward ledger is idempotent by check-in log id and syncs as a record', async () => {
  const repo = createMemoryRepo({ now: () => NOW });
  const habit = await repo.addHabit(water);
  const log = await repo.addLog(logInput(habit.id));
  const reward = await repo.addReward({ logId: log.id, xp: 10, gold: 3 });
  const duplicate = await repo.addReward({ logId: log.id, xp: 10, gold: 3 });
  assert.deepEqual(duplicate, reward);
  assert.deepEqual(await repo.listRewards(), [reward]);
  assert.ok(repo.snapshot().some((item) => item.entity === 'rewards' && item.record.id === log.id));
});

test('completion with reward writes both records in one repository change', async () => {
  const states: unknown[] = [];
  const repo = createMemoryRepo({ now: () => NOW, onChange: (s) => states.push(structuredClone(s)) });
  const habit = await repo.addHabit(water);
  const before = states.length;
  const { log, reward } = await repo.addCompletionWithReward(logInput(habit.id), { xp: 10, gold: 3 });
  assert.equal(reward.id, log.id);
  assert.equal(states.length, before + 1);
  assert.equal((await repo.listLogs(habit.id)).length, 1);
  assert.equal((await repo.listRewards()).length, 1);
  await repo.removeLog(log.id);
  assert.deepEqual(await repo.listRewards(), []);
});

test('syncing an undone completion tombstones its reward too', async () => {
  const source = createMemoryRepo({ now: () => NOW });
  const habit = await source.addHabit(water);
  const { log } = await source.addCompletionWithReward(logInput(habit.id), { xp: 10, gold: 3 });
  const target = createMemoryRepo({ seed: { habits: await source.listHabits(), logs: source.snapshot().filter((x) => x.entity === 'habit_logs').map((x) => x.record as never) } });
  await target.addReward({ logId: log.id, xp: 10, gold: 3 });
  await source.removeLog(log.id);
  target.merge(source.snapshot().filter((item) => item.entity === 'habit_logs'));
  assert.deepEqual(await target.listRewards(), []);
});

test('badges: add (idempotent), list, remove (tombstone), and persist across storage instances', async () => {
  const storage = stubStorage();
  const repo = createStorageRepo(storage, () => NOW);
  const input = { id: 'badge:h1:streak_7', habitId: 'h1', badgeId: 'streak_7', earnedAt: NOW.toISOString(), streakAt: 7 };
  const first = await repo.addBadge(input);
  const duplicate = await repo.addBadge(input);
  assert.deepEqual(duplicate, first);
  assert.deepEqual(await repo.listBadges(), [first]);
  assert.ok(repo.snapshot().some((item) => item.entity === 'badges' && item.record.id === input.id));

  const reloaded = createStorageRepo(storage, () => NOW);
  assert.deepEqual(await reloaded.listBadges(), [first]);

  await reloaded.removeBadge(input.id);
  assert.deepEqual(await reloaded.listBadges(), []);
  assert.equal(reloaded.snapshot().find((item) => item.entity === 'badges')?.record.deletedAt, NOW.toISOString());
  await assert.rejects(() => reloaded.removeBadge(input.id), RangeError);
});

test('playerProfile: get, save singleton freeze state, validate shields, and persist across storage', async () => {
  const storage = stubStorage();
  let tick = 0;
  const repo = createStorageRepo(storage, () => new Date(NOW.getTime() + (++tick) * 1000));
  assert.equal(await repo.getPlayerProfile(), null);

  const earned = await repo.savePlayerProfile({ streakShields: 2 });
  assert.equal(earned.id, 'default');
  assert.equal(earned.streakShields, 2);
  assert.equal(earned.lastFreezeUsedAt, null);

  const usedAt = '2026-10-30T10:05:00.000Z';
  const afterFreeze = await repo.savePlayerProfile({ streakShields: 1, lastFreezeUsedAt: usedAt });
  assert.equal(afterFreeze.id, 'default');
  assert.equal(afterFreeze.streakShields, 1);
  assert.equal(afterFreeze.lastFreezeUsedAt, usedAt);
  assert.equal(afterFreeze.createdAt, earned.createdAt);
  assert.ok(afterFreeze.updatedAt > earned.updatedAt);

  const reloaded = createStorageRepo(storage, () => NOW);
  assert.deepEqual(await reloaded.getPlayerProfile(), afterFreeze);
  assert.ok(reloaded.snapshot().some((item) => item.entity === 'player_profiles' && item.record.id === 'default'));

  await assert.rejects(() => reloaded.savePlayerProfile({ streakShields: -1 }), RangeError);
  await assert.rejects(() => reloaded.savePlayerProfile({ streakShields: 1.5 }), RangeError);
});

test('habits: updateHabit edits fields, bumps updatedAt, and rejects invalid patches', async () => {
  let tick = 0;
  const repo = createMemoryRepo({ now: () => new Date(NOW.getTime() + (++tick) * 1000) });
  const habit = await repo.addHabit(water);

  const edited = await repo.updateHabit(habit.id, {
    name: 'Hydrate',
    target: 2500,
    unit: 'ml',
    color: 'teal',
    icon: '💧',
    schedule: { type: 'weekdays', days: [1, 3, 5] },
  });
  assert.equal(edited.name, 'Hydrate');
  assert.equal(edited.target, 2500);
  assert.equal(edited.color, 'teal');
  assert.equal(edited.icon, '💧');
  assert.deepEqual(edited.schedule, { type: 'weekdays', days: [1, 3, 5] });
  assert.ok(edited.updatedAt > habit.updatedAt);

  await assert.rejects(() => repo.updateHabit(habit.id, { name: '   ' }), RangeError);
  await assert.rejects(() => repo.updateHabit(habit.id, { target: 0 }), RangeError);
  await assert.rejects(() => repo.updateHabit(habit.id, { step: -1 }), RangeError);
  await assert.rejects(() => repo.updateHabit(habit.id, { color: 'magenta' as never }), RangeError);
  await assert.rejects(() => repo.updateHabit(habit.id, { order: Number.NaN }), RangeError);
});

test('habits: archiveHabit & unarchiveHabit preserve logs and pinnedAt, includeArchived filters', async () => {
  let tick = 0;
  const repo = createMemoryRepo({ now: () => new Date(NOW.getTime() + (++tick) * 1000) });
  const habit = await repo.addHabit(water);
  await repo.addLog(logInput(habit.id));
  const pinned = await repo.pinHabit(habit.id);
  assert.ok(pinned.pinnedAt);

  const archived = await repo.archiveHabit(habit.id);
  assert.ok(archived.archivedAt);
  assert.equal(archived.pinnedAt, pinned.pinnedAt);
  assert.deepEqual(await repo.listHabits({ includeArchived: false }), []);
  assert.equal((await repo.listHabits()).length, 1);
  assert.equal((await repo.listLogs(habit.id)).length, 1);

  const restored = await repo.unarchiveHabit(habit.id);
  assert.equal(restored.archivedAt, null);
  assert.equal(restored.pinnedAt, pinned.pinnedAt);
  assert.equal((await repo.listHabits({ includeArchived: false })).length, 1);
});

test('habits: pinHabit & unpinHabit toggle pinnedAt and sortHabits orders deterministically', async () => {
  let tick = 0;
  const repo = createMemoryRepo({ now: () => new Date(NOW.getTime() + (++tick) * 1000) });
  const a = await repo.addHabit({ ...water, name: 'A' });
  const b = await repo.addHabit({ ...water, name: 'B' });
  const c = await repo.addHabit({ ...water, name: 'C' });

  await repo.pinHabit(c.id);
  assert.deepEqual((await repo.listHabits()).map((h) => h.name), ['C', 'A', 'B']);

  await repo.archiveHabit(a.id);
  assert.deepEqual((await repo.listHabits()).map((h) => h.name), ['C', 'B', 'A']);
  assert.deepEqual(sortHabits(await repo.listHabits()).map((h) => h.name), ['C', 'B', 'A']);

  const unpinned = await repo.unpinHabit(c.id);
  assert.equal(unpinned.pinnedAt, null);
  assert.deepEqual((await repo.listHabits({ includeArchived: false })).map((h) => h.name), ['B', 'C']);
});

test('habits: reorderHabits updates changed orders atomically in one save and persists across storage', async () => {
  const storage = stubStorage();
  let tick = 0;
  let saves = 0;
  const mem = createMemoryRepo({
    now: () => new Date(NOW.getTime() + (++tick) * 1000),
    onChange: () => { saves++; },
  });
  const a = await mem.addHabit({ ...water, name: 'A' });
  const b = await mem.addHabit({ ...water, name: 'B' });
  const c = await mem.addHabit({ ...water, name: 'C' });
  const savesBefore = saves;

  const reordered = await mem.reorderHabits([c.id, a.id, b.id]);
  assert.equal(saves, savesBefore + 1);
  assert.deepEqual(reordered.map((h) => [h.name, h.order]), [['C', 0], ['A', 1], ['B', 2]]);
  // Repeating identical order should not bump updatedAt or trigger another save
  const updatedA = reordered.find((h) => h.id === a.id)!.updatedAt;
  const savesAfterFirst = saves;
  const noop = await mem.reorderHabits([c.id, a.id, b.id]);
  assert.equal(saves, savesAfterFirst);
  assert.equal(noop.find((h) => h.id === a.id)!.updatedAt, updatedA);
  await assert.rejects(() => mem.reorderHabits(['missing-id']), RangeError);

  const persisted = createStorageRepo(storage, () => new Date(NOW.getTime() + (++tick) * 1000));
  const s1 = await persisted.addHabit({ ...water, name: 'First' });
  const s2 = await persisted.addHabit({ ...water, name: 'Second' });
  await persisted.reorderHabits([s2.id, s1.id]);
  const reloaded = createStorageRepo(storage, () => NOW);
  assert.deepEqual((await reloaded.listHabits()).map((h) => h.name), ['Second', 'First']);
});

test('habits: removeHabit tombstones only the habit (Option A preserves logs/rewards/badges) across reload', async () => {
  const storage = stubStorage();
  const repo = createStorageRepo(storage, () => NOW);
  const habit = await repo.addHabit(water);
  const { log } = await repo.addCompletionWithReward(logInput(habit.id), { xp: 15, gold: 5 });
  await repo.addBadge({ id: `badge:${habit.id}:streak_3`, habitId: habit.id, badgeId: 'streak_3', earnedAt: NOW.toISOString(), streakAt: 3 });

  await repo.removeHabit(habit.id);
  const reloaded = createStorageRepo(storage, () => NOW);
  assert.deepEqual(await reloaded.listHabits(), []);
  assert.equal(reloaded.snapshot().find((i) => i.entity === 'habits' && i.record.id === habit.id)?.record.deletedAt, NOW.toISOString());
  assert.equal((await reloaded.listLogs(habit.id)).length, 1);
  assert.equal((await reloaded.listRewards()).some((r) => r.logId === log.id), true);
  assert.equal((await reloaded.listBadges()).length, 1);
});

test('habits: restoreHabit clears tombstone for active and archived habits, persists, and rejects unknown id', async () => {
  const storage = stubStorage();
  const repo = createStorageRepo(storage, () => NOW);
  const active = await repo.addHabit({ ...water, name: 'Active' });
  const archived = await repo.addHabit({ ...water, name: 'Archived' });
  await repo.pinHabit(archived.id);
  const archivedSnap = await repo.archiveHabit(archived.id);

  await repo.removeHabit(active.id);
  await repo.removeHabit(archived.id);
  assert.deepEqual(await repo.listHabits(), []);

  // Same-clock restore must still advance updatedAt strictly past deletedAt
  const restoredActive = await repo.restoreHabit(active.id);
  assert.equal(restoredActive.deletedAt, null);
  assert.ok(restoredActive.updatedAt > NOW.toISOString());

  const restoredArchived = await repo.restoreHabit(archived.id);
  assert.equal(restoredArchived.deletedAt, null);
  assert.equal(restoredArchived.archivedAt, archivedSnap.archivedAt);
  assert.equal(restoredArchived.pinnedAt, archivedSnap.pinnedAt);

  // Restoring an already-live habit is idempotent
  assert.deepEqual(await repo.restoreHabit(active.id), restoredActive);
  await assert.rejects(() => repo.restoreHabit('missing-habit'), RangeError);

  const reloaded = createStorageRepo(storage, () => NOW);
  assert.deepEqual((await reloaded.listHabits()).map((h) => h.name), ['Active', 'Archived']);
  assert.deepEqual((await reloaded.listHabits({ includeArchived: false })).map((h) => h.name), ['Active']);
});

test('storage repo starts empty on corrupt or wrong-shape data', async () => {
  for (const bad of ['{not json', '"hello"', '{"habits":1,"logs":[]}']) {
    const repo = createStorageRepo(stubStorage({ 'habit:v1': bad }), () => NOW);
    assert.deepEqual(await repo.listHabits(), []);
  }
});

test('storage repo survives setItem failure (quota)', async () => {
  const storage = stubStorage();
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const repo = createStorageRepo(storage, () => NOW);
  await repo.addHabit(water);
  assert.equal((await repo.listHabits()).length, 1);
});

test('tryStorage returns storage when usable, null when access throws', () => {
  const storage = stubStorage();
  assert.equal(tryStorage(() => storage), storage);
  assert.deepEqual(storage.data, {});
  assert.equal(tryStorage(() => { throw new Error('SecurityError'); }), null);
  const readOnly = stubStorage();
  readOnly.setItem = () => { throw new Error('denied'); };
  assert.equal(tryStorage(() => readOnly), null);
});
