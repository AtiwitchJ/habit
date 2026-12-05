import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepo, type NewHabit } from '../src/repo.ts';
import { checkInWithReward, freezeDay, skipDay } from '../src/checkin.ts';
import { createPocketBaseTransport, quote, type PbCollection, type PbLike, type PbRecord } from '../src/pocketbase-transport.ts';
import { createSyncEngine, emptySyncState } from '../src/sync.ts';

const water: NewHabit = { name: 'Drink water', kind: 'quantitative', target: 2000, unit: 'ml', schedule: { type: 'daily' }, startDate: '2026-10-29' };

class FakePb implements PbLike {
  rows: PbRecord[] = [];
  filters: string[] = [];
  counter = 0;
  failWith: unknown = null;

  private stamp() {
    return `2026-11-01 10:00:${String(++this.counter).padStart(2, '0')}.000Z`;
  }

  collection(): PbCollection {
    return {
      getFirstListItem: async (filter) => {
        this.filters.push(filter);
        if (this.failWith) throw this.failWith;
        const m = /^entity = "(.*)" && cid = "(.*)"$/.exec(filter);
        const row = this.rows.find((r) => m && r.entity === m[1] && r.cid === m[2].replace(/\\(.)/g, '$1'));
        if (!row) throw Object.assign(new Error('not found'), { status: 404 });
        return row;
      },
      create: async (body) => {
        const row = { id: `pb${this.rows.length + 1}`, updated: this.stamp(), ...body } as PbRecord;
        this.rows.push(row);
        return row;
      },
      update: async (id, body) => {
        const row = this.rows.find((r) => r.id === id)!;
        Object.assign(row, body, { updated: this.stamp() });
        return row;
      },
      getList: async (_page, perPage, options) => {
        this.filters.push(options?.filter ?? '');
        const m = /^updated >= "(.*)"$/.exec(options?.filter ?? '');
        const items = this.rows
          .filter((r) => !m || r.updated >= m[1])
          .sort((a, b) => a.updated.localeCompare(b.updated) || a.id.localeCompare(b.id))
          .slice(0, perPage);
        return { items };
      },
    };
  }
}

test('quote escapes quotes and backslashes', () => {
  assert.equal(quote('abc'), '"abc"');
  assert.equal(quote('a"b\\c'), '"a\\"b\\\\c"');
});

test('push creates rows with owner, entity, cid, version and full data', async () => {
  const pb = new FakePb();
  const repo = createMemoryRepo();
  const h = await repo.addHabit(water);
  await createPocketBaseTransport(pb, 'user1').push(repo.snapshot());
  assert.equal(pb.rows.length, 1);
  assert.deepEqual({ user: pb.rows[0].user, entity: pb.rows[0].entity, cid: pb.rows[0].cid }, { user: 'user1', entity: 'habits', cid: h.id });
  assert.deepEqual(pb.rows[0].data, h);
});

test('supplements group metadata round-trips through PocketBase record JSON', async () => {
  const pb = new FakePb();
  const transport = createPocketBaseTransport(pb, 'user1');
  const repo = createMemoryRepo();
  const h = await repo.addHabit({ ...water, group: 'supplements' });

  await transport.push(repo.snapshot());

  assert.deepEqual((await transport.pull(null, 100)).map(({ record }) => record), [h]);
});

test('rewards push and pull through PocketBase without duplicating on replay', async () => {
  const pb = new FakePb();
  const transport = createPocketBaseTransport(pb, 'user1');
  const reward = { id: 'log1', logId: 'log1', xp: 10, gold: 2, createdAt: '2026-10-30T10:00:00.000Z' };
  const item = { entity: 'rewards' as const, record: reward };

  await transport.push([item]);
  await transport.push([item]);

  assert.equal(pb.rows.length, 1);
  assert.equal(pb.rows[0].entity, 'rewards');
  assert.deepEqual((await transport.pull(null, 100)).map(({ entity, record }) => ({ entity, record })), [item]);
});

test('push updates only when local version is newer', async () => {
  const pb = new FakePb();
  const transport = createPocketBaseTransport(pb, 'user1');
  const repo = createMemoryRepo({ now: () => new Date('2026-10-30T10:00:00Z') });
  const h = await repo.addHabit(water);
  await transport.push(repo.snapshot());
  const first = pb.rows[0].updated;

  await transport.push(repo.snapshot()); // same version
  assert.equal(pb.rows[0].updated, first);

  const newer = { entity: 'habits' as const, record: { ...h, name: 'Water', updatedAt: '2026-10-31T10:00:00.000Z' } };
  await transport.push([newer]);
  assert.notEqual(pb.rows[0].updated, first);
  assert.equal((pb.rows[0].data as { name: string }).name, 'Water');

  const older = { entity: 'habits' as const, record: { ...h, name: 'Old', updatedAt: '2026-10-29T10:00:00.000Z' } };
  await transport.push([older]);
  assert.equal((pb.rows[0].data as { name: string }).name, 'Water');
});

test('push escapes ids in filters and rethrows non-404 errors', async () => {
  const pb = new FakePb();
  const transport = createPocketBaseTransport(pb, 'user1');
  const repo = createMemoryRepo();
  const h = await repo.addHabit(water);
  await transport.push([{ entity: 'habits', record: { ...h, id: 'a"b' } }]);
  assert.equal(pb.filters[0], 'entity = "habits" && cid = "a\\"b"');

  pb.failWith = Object.assign(new Error('boom'), { status: 500 });
  await assert.rejects(() => transport.push(repo.snapshot()), /boom/);
});

test('pull returns valid rows with server cursor and skips malformed ones', async () => {
  const pb = new FakePb();
  const repo = createMemoryRepo();
  await repo.addHabit(water);
  const transport = createPocketBaseTransport(pb, 'user1');
  await transport.push(repo.snapshot());
  pb.rows.push({ id: 'bad1', updated: '2026-11-01 11:00:00.000Z', entity: 'other', data: { id: 'x' } } as PbRecord);
  pb.rows.push({ id: 'bad2', updated: '2026-11-01 11:00:01.000Z', entity: 'habits', data: null } as PbRecord);

  const items = await transport.pull(null, 100);
  assert.equal(items.length, 1);
  assert.equal(items[0].cursor, pb.rows[0].updated);
  assert.equal(pb.filters.at(-1), '');

  await transport.pull('2026-11-01 10:00:01.000Z', 100);
  assert.equal(pb.filters.at(-1), 'updated >= "2026-11-01 10:00:01.000Z"');
});

test('badges push, pull, and tombstone sync across devices through PocketBase', async () => {
  const pb = new FakePb();
  let t = 1;
  const mk = () => {
    const repo = createMemoryRepo({ now: () => new Date(1_700_000_000_000 + (++t) * 1000) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();
  const award = { id: 'badge:h1:streak_7', habitId: 'h1', badgeId: 'streak_7', earnedAt: '2026-10-30T10:00:00.000Z', streakAt: 7 };
  await a.repo.addBadge(award);
  await a.engine.sync();
  await b.engine.sync();
  assert.equal((await b.repo.listBadges()).length, 1);
  assert.equal(pb.rows[0].entity, 'badges');

  await a.repo.removeBadge(award.id);
  await a.engine.sync();
  await b.engine.sync();
  assert.deepEqual(await b.repo.listBadges(), []);
});

test('player_profiles and freeze/skip habit_logs converge across devices through PocketBase', async () => {
  const pb = new FakePb();
  let t = 1;
  const mk = () => {
    const repo = createMemoryRepo({ now: () => new Date(1_700_000_000_000 + (++t) * 1000) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();
  const h = await a.repo.addHabit(water);
  const freezeAt = '2026-10-30T10:00:00.000Z';
  const freezeLog = await a.repo.addLog({ habitId: h.id, logicalDate: '2026-10-30', kind: 'freeze', value: 0, occurredAt: freezeAt, isRetroactive: false });
  await a.repo.addLog({ habitId: h.id, logicalDate: '2026-10-31', kind: 'skip', value: 0, occurredAt: '2026-10-31T10:00:00.000Z', isRetroactive: false });
  await a.repo.savePlayerProfile({ streakShields: 1, lastFreezeUsedAt: freezeAt });

  await a.engine.sync();
  await b.engine.sync();

  const bLogs = await b.repo.listLogs(h.id);
  assert.deepEqual(bLogs.map((l) => l.kind), ['freeze', 'skip']);
  const bProfile = await b.repo.getPlayerProfile();
  assert.equal(bProfile?.streakShields, 1);
  assert.equal(bProfile?.lastFreezeUsedAt, freezeAt);
  assert.ok(pb.rows.some((r) => r.entity === 'player_profiles' && r.cid === 'default'));

  // Deleting a freeze log propagates tombstone across devices
  await a.repo.removeLog(freezeLog.id);
  await a.engine.sync();
  await b.engine.sync();
  assert.deepEqual((await b.repo.listLogs(h.id)).map((l) => l.kind), ['skip']);
});

test('habits lifecycle (edit, archive/unarchive, pin/unpin, reorder, tombstone delete) converges across devices through PocketBase', async () => {
  const pb = new FakePb();
  let t = 1;
  const mk = () => {
    const repo = createMemoryRepo({ now: () => new Date(1_700_000_000_000 + (++t) * 1000) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();
  const h1 = await a.repo.addHabit({ ...water, name: 'Water' });
  const h2 = await a.repo.addHabit({ ...water, name: 'Walk' });
  await a.repo.updateHabit(h1.id, { name: 'Hydrate', color: 'blue', icon: '💧', target: 2500 });
  await a.repo.pinHabit(h2.id);
  await a.repo.reorderHabits([h2.id, h1.id]);
  await a.engine.sync();
  await b.engine.sync();

  const bList1 = await b.repo.listHabits();
  assert.deepEqual(bList1.map((h) => h.name), ['Walk', 'Hydrate']);
  assert.ok(bList1[0].pinnedAt);
  assert.equal(bList1[1].color, 'blue');
  assert.equal(bList1[1].target, 2500);

  await b.repo.archiveHabit(h2.id);
  await b.engine.sync();
  await a.engine.sync();
  assert.deepEqual((await a.repo.listHabits({ includeArchived: false })).map((h) => h.name), ['Hydrate']);
  const aArchived = (await a.repo.listHabits()).find((h) => h.id === h2.id)!;
  assert.ok(aArchived.archivedAt);
  assert.ok(aArchived.pinnedAt);

  await a.repo.unarchiveHabit(h2.id);
  await a.repo.removeHabit(h1.id);
  await a.engine.sync();
  await b.engine.sync();
  assert.deepEqual((await b.repo.listHabits()).map((h) => h.name), ['Walk']);
  assert.equal((await b.repo.listHabits())[0].archivedAt, null);
  assert.ok((await b.repo.listHabits())[0].pinnedAt);
});

test('restoreHabit syncs across two devices through PocketBase without tombstone conflict', async () => {
  const pb = new FakePb();
  let currentTime = new Date('2026-11-01T10:00:00.000Z');
  const mk = () => {
    const repo = createMemoryRepo({ now: () => currentTime });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();

  const h = await a.repo.addHabit({ ...water, name: 'Meditate' });
  await a.engine.sync();
  await b.engine.sync();
  assert.equal((await b.repo.listHabits()).length, 1);

  // Delete on A at T+1s and propagate tombstone to B
  currentTime = new Date('2026-11-01T10:00:01.000Z');
  await a.repo.removeHabit(h.id);
  await a.engine.sync();
  await b.engine.sync();
  assert.deepEqual(await b.repo.listHabits(), []);

  // Undo delete (restoreHabit) on A even at the exact same clock tick and propagate to B
  const restored = await a.repo.restoreHabit(h.id);
  assert.equal(restored.deletedAt, null);
  assert.ok(restored.updatedAt > currentTime.toISOString());
  await a.engine.sync();
  await b.engine.sync();
  assert.deepEqual((await b.repo.listHabits()).map((item) => item.name), ['Meditate']);

  // B syncing back must not resurrect the old tombstone
  await b.engine.sync();
  await a.engine.sync();
  assert.deepEqual((await a.repo.listHabits()).map((item) => item.name), ['Meditate']);
});

test('two devices converge through the PocketBase transport', async () => {
  const pb = new FakePb();
  const mk = (t: number) => {
    const repo = createMemoryRepo({ now: () => new Date(1_700_000_000_000 + t * 1000) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk(1);
  const b = mk(50);
  const h = await a.repo.addHabit(water);
  await a.repo.addLog({ habitId: h.id, logicalDate: '2026-10-30', kind: 'complete', value: 200, occurredAt: '2026-10-30T10:00:00.000Z', isRetroactive: false });
  await a.engine.sync();
  await b.engine.sync();
  assert.equal((await b.repo.listLogs(h.id)).length, 1);

  await b.repo.updateHabit(h.id, { name: 'From B' });
  await b.engine.sync();
  await a.engine.sync();
  assert.equal((await a.repo.listHabits())[0].name, 'From B');
});

test('check-in, skip, and freeze notes survive cross-device PocketBase sync and tombstones', async () => {
  const pb = new FakePb();
  let clockMs = Date.parse('2026-12-05T08:00:00.000Z');
  const mk = () => {
    const repo = createMemoryRepo({ now: () => new Date(clockMs) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();

  const h = await a.repo.addHabit({ ...water, name: 'วิ่งเช้า', kind: 'boolean', target: 1, unit: undefined, startDate: '2026-12-01' });
  await checkInWithReward(a.repo, h, '2026-12-03', '2026-12-05', new Date(clockMs), 'วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง');
  clockMs += 1000;
  await skipDay(a.repo, h, '2026-12-04', '2026-12-05', 'ข้ามเพราะไม่สบาย', new Date(clockMs));
  clockMs += 1000;
  await freezeDay(a.repo, h, '2026-12-05', '2026-12-05', 'เดินทางต่างจังหวัด', new Date(clockMs));

  await a.engine.sync();
  await b.engine.sync();

  const bLogs = await b.repo.listLogs(h.id);
  assert.equal(bLogs.length, 3);
  assert.deepEqual(
    bLogs.map((l) => ({ date: l.logicalDate, kind: l.kind, note: l.note })),
    [
      { date: '2026-12-03', kind: 'complete', note: 'วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง' },
      { date: '2026-12-04', kind: 'skip', note: 'ข้ามเพราะไม่สบาย' },
      { date: '2026-12-05', kind: 'freeze', note: 'เดินทางต่างจังหวัด' },
    ],
  );

  // Removing a noted log on B propagates tombstone to A and does not resurrect on subsequent syncs
  clockMs += 1000;
  await b.repo.removeLog(bLogs[1].id);
  await b.engine.sync();
  await a.engine.sync();
  assert.deepEqual(
    (await a.repo.listLogs(h.id)).map((l) => ({ date: l.logicalDate, note: l.note })),
    [
      { date: '2026-12-03', note: 'วิ่ง 30 นาที · รู้สึกเหนื่อยน้อยลง' },
      { date: '2026-12-05', note: 'เดินทางต่างจังหวัด' },
    ],
  );
});

test('onboarding state syncs across devices through PocketBase with LWW and tombstone safety', async () => {
  const pb = new FakePb();
  let clockMs = Date.parse('2026-12-05T10:00:00.000Z');
  const mk = () => {
    const repo = createMemoryRepo({ now: () => new Date(clockMs) });
    const engine = createSyncEngine({ store: repo, transport: createPocketBaseTransport(pb, 'user1'), state: emptySyncState(), save: () => {} });
    return { repo, engine };
  };
  const a = mk();
  const b = mk();

  await a.repo.saveOnboardingState({
    userId: 'user1',
    step: 'vow',
    archetype: 'burnout_rebuilding',
    primaryGoal: 'energy',
    chronotype: 'wolf_evening',
    journeyId: 'journey_circadian_reset',
    selectedPackId: 'pack-morning-routine',
    firstHabitId: 'h-water',
    firstReminderTime: '08:15',
    vowSignatureDataUri: 'data:image/png;base64,AAAA',
  });
  await a.engine.sync();
  assert.equal(pb.rows.some((r) => r.entity === 'onboarding' && r.cid === 'default'), true);

  await b.engine.sync();
  const onB = await b.repo.getOnboardingState();
  assert.ok(onB);
  assert.equal(onB.step, 'vow');
  assert.equal(onB.archetype, 'burnout_rebuilding');
  assert.equal(onB.firstReminderTime, '08:15');
  assert.equal(onB.vowSignatureDataUri, 'data:image/png;base64,AAAA');

  // Device B completes onboarding at a newer timestamp -> converges on A
  clockMs += 2000;
  await b.repo.saveOnboardingState({ step: 'done', completedAt: new Date(clockMs).toISOString() });
  await b.engine.sync();
  await a.engine.sync();
  const onA = await a.repo.getOnboardingState();
  assert.equal(onA?.step, 'done');
  assert.ok(onA?.completedAt);

  // Tombstone reset on A propagates to B and does not resurrect
  clockMs += 2000;
  await a.repo.resetOnboardingState();
  await a.engine.sync();
  await b.engine.sync();
  assert.equal(await b.repo.getOnboardingState(), null);
  await b.engine.sync();
  await a.engine.sync();
  assert.equal(await a.repo.getOnboardingState(), null);

  // Malformed remote onboarding record is ignored by merge()
  const applied = b.repo.merge([
    {
      entity: 'onboarding',
      record: {
        id: 'default',
        step: 'invalid-step' as never,
        startedAt: '2026-12-05T10:00:00.000Z',
        createdAt: '2026-12-05T10:00:00.000Z',
        updatedAt: '2026-12-05T11:00:00.000Z',
        deletedAt: null,
      },
    },
  ]);
  assert.equal(applied, 0);
});
