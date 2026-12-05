import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LANGUAGE,
  isAppLanguage,
  normalizeLanguage,
  resolveStarterPackHabits,
  SUPPORTED_LANGUAGES,
  t,
  type LangDict,
  type StarterPack,
  type StarterPackPreset,
} from '../src/localization.ts';
import type { HabitRecord } from '../src/repo.ts';

const PRESETS: StarterPackPreset[] = [
  {
    id: 'th-drink-water',
    icon: '💧',
    name: 'ดื่มน้ำให้เพียงพอ',
    nameEn: 'Drink water',
    kind: 'quantitative',
    target: 8,
    unit: 'แก้ว',
    step: 1,
    schedule: { type: 'daily' },
    color: 'teal',
  },
  {
    id: 'th-make-bed',
    icon: '🛏️',
    name: 'จัดเตียงนอนหลังตื่น',
    nameEn: 'Make the bed',
    kind: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    color: 'pink',
    reminderTime: '07:30',
  },
  {
    id: 'th-stretch-body',
    icon: '🤸',
    name: 'ยืดเหยียดร่างกายแก้ปวดเมื่อย 10 นาที',
    kind: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    color: 'teal',
  },
];

const MORNING_PACK: StarterPack = {
  id: 'pack-morning-routine',
  title: { th: 'เช้าที่มีพลัง', en: 'Energizing Morning' },
  description: { th: 'เริ่มวันด้วยนิสัยพื้นฐาน', en: 'Start the day with foundational habits' },
  icon: '🌅',
  presetIds: ['th-drink-water', 'th-make-bed', 'th-stretch-body'],
};

const mkHabit = (over: Partial<HabitRecord> = {}): HabitRecord => ({
  id: 'h1',
  name: 'ดื่มน้ำให้เพียงพอ',
  kind: 'quantitative',
  target: 8,
  unit: 'แก้ว',
  step: 1,
  schedule: { type: 'daily' },
  startDate: '2026-12-01',
  icon: '💧',
  color: 'teal',
  archivedAt: null,
  pinnedAt: null,
  deletedAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
});

test('t() resolves th/en strings and falls back safely to th or key', () => {
  const dict: LangDict = {
    today: { th: 'วันนี้', en: 'Today' },
    thaiOnly: { th: 'เฉพาะภาษาไทย', en: '' },
  };

  assert.deepEqual(SUPPORTED_LANGUAGES, ['th', 'en']);
  assert.equal(DEFAULT_LANGUAGE, 'th');
  assert.equal(t(dict, 'today', 'th'), 'วันนี้');
  assert.equal(t(dict, 'today', 'en'), 'Today');
  assert.equal(t(dict, 'thaiOnly', 'en'), 'เฉพาะภาษาไทย');
  assert.equal(t(dict, 'missing.key', 'en'), 'missing.key');
});

test('isAppLanguage and normalizeLanguage validate and default to th', () => {
  assert.equal(isAppLanguage('th'), true);
  assert.equal(isAppLanguage('en'), true);
  assert.equal(isAppLanguage('jp'), false);
  assert.equal(isAppLanguage(null), false);

  assert.equal(normalizeLanguage('en'), 'en');
  assert.equal(normalizeLanguage('th'), 'th');
  assert.equal(normalizeLanguage('fr'), 'th');
  assert.equal(normalizeLanguage(undefined, 'en'), 'en');
});

test('resolveStarterPackHabits builds localized NewHabit entries with templateId and reminderTime', () => {
  const planTh = resolveStarterPackHabits({
    pack: MORNING_PACK,
    presets: PRESETS,
    existingHabits: [],
    lang: 'th',
    startDate: '2026-12-05',
  });

  assert.equal(planTh.packId, 'pack-morning-routine');
  assert.equal(planTh.toCreate.length, 3);
  assert.deepEqual(planTh.skippedPresetIds, []);
  assert.deepEqual(planTh.missingPresetIds, []);
  assert.equal(planTh.toCreate[0].name, 'ดื่มน้ำให้เพียงพอ');
  assert.equal(planTh.toCreate[0].templateId, 'th-drink-water');
  assert.equal(planTh.toCreate[1].reminderTime, '07:30');
  assert.equal(planTh.toCreate[1].startDate, '2026-12-05');

  const planEn = resolveStarterPackHabits({
    pack: MORNING_PACK,
    presets: PRESETS,
    existingHabits: [],
    lang: 'en',
    startDate: '2026-12-05',
  });

  assert.equal(planEn.toCreate[0].name, 'Drink water');
  assert.equal(planEn.toCreate[1].name, 'Make the bed');
  // Falls back to Thai name when nameEn is absent
  assert.equal(planEn.toCreate[2].name, 'ยืดเหยียดร่างกายแก้ปวดเมื่อย 10 นาที');
});

test('resolveStarterPackHabits deduplicates by templateId across languages and falls back to normalized names', () => {
  const existing: HabitRecord[] = [
    // Created in Thai with templateId -> must skip when importing in English
    mkHabit({ id: 'h-water', name: 'ดื่มน้ำให้เพียงพอ', templateId: 'th-drink-water' }),
    // Legacy habit created without templateId, matching nameEn case-insensitively
    mkHabit({ id: 'h-bed', name: '  make the bed ', templateId: undefined }),
  ];

  const plan = resolveStarterPackHabits({
    pack: MORNING_PACK,
    presets: PRESETS,
    existingHabits: existing,
    lang: 'en',
    startDate: '2026-12-05',
  });

  assert.deepEqual(plan.skippedPresetIds, ['th-drink-water', 'th-make-bed']);
  assert.deepEqual(
    plan.toCreate.map((h) => h.templateId),
    ['th-stretch-body'],
  );
});

test('resolveStarterPackHabits ignores deleted/archived habits by default and handles duplicate or missing presetIds', () => {
  const existing: HabitRecord[] = [
    mkHabit({ id: 'h-del', name: 'ดื่มน้ำให้เพียงพอ', templateId: 'th-drink-water', deletedAt: '2026-12-02T00:00:00.000Z' }),
    mkHabit({ id: 'h-arch', name: 'จัดเตียงนอนหลังตื่น', templateId: 'th-make-bed', archivedAt: '2026-12-02T00:00:00.000Z' }),
  ];

  const packWithDupAndMissing: StarterPack = {
    ...MORNING_PACK,
    presetIds: ['th-drink-water', 'th-drink-water', 'th-make-bed', 'th-nonexistent'],
  };

  const defaultPlan = resolveStarterPackHabits({
    pack: packWithDupAndMissing,
    presets: PRESETS,
    existingHabits: existing,
    lang: 'th',
    startDate: '2026-12-05',
  });

  assert.deepEqual(
    defaultPlan.toCreate.map((h) => h.templateId),
    ['th-drink-water', 'th-make-bed'],
  );
  assert.deepEqual(defaultPlan.skippedPresetIds, []);
  assert.deepEqual(defaultPlan.missingPresetIds, ['th-nonexistent']);

  const includeArchivedPlan = resolveStarterPackHabits({
    pack: packWithDupAndMissing,
    presets: PRESETS,
    existingHabits: existing,
    lang: 'th',
    startDate: '2026-12-05',
    includeArchivedAsExisting: true,
  });

  assert.deepEqual(
    includeArchivedPlan.toCreate.map((h) => h.templateId),
    ['th-drink-water'],
  );
  assert.deepEqual(includeArchivedPlan.skippedPresetIds, ['th-make-bed']);
});
