// Pure Thai/English localization helpers and Goal-Based Starter Pack resolver.
// Zero UI, zero I/O, zero browser globals — safe under `node --experimental-strip-types`.

import type { LogicalDate } from './logical-date.ts';
import type { HabitRecord, Hue, NewHabit } from './repo.ts';
import type { Schedule } from './streak.ts';

export const SUPPORTED_LANGUAGES = ['th', 'en'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: AppLanguage = 'th';

export interface LocalizedText {
  th: string;
  en: string;
}

export type LangDict = Record<string, LocalizedText>;

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'th' || value === 'en';
}

export function normalizeLanguage(
  value: unknown,
  fallback: AppLanguage = DEFAULT_LANGUAGE,
): AppLanguage {
  return isAppLanguage(value) ? value : fallback;
}

/**
 * Resolves a localized UI string for `key` in `lang`, falling back to Thai (`th`)
 * when the requested translation is missing or empty, and finally to `key`.
 */
export function t(dict: LangDict, key: string, lang: AppLanguage): string {
  const entry = dict[key];
  if (!entry) return key;
  const localized = entry[lang];
  if (typeof localized === 'string' && localized.length > 0) return localized;
  if (typeof entry.th === 'string' && entry.th.length > 0) return entry.th;
  return key;
}

export interface StarterPack {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  icon: string;
  presetIds: readonly string[];
}

export interface StarterPackPreset {
  id: string;
  icon: string;
  name: string;
  nameEn?: string;
  kind: 'boolean' | 'quantitative';
  target: number;
  unit?: string;
  step?: number;
  schedule: Schedule;
  color?: Hue;
  reminderTime?: string;
}

export interface ResolveStarterPackOptions {
  pack: StarterPack;
  presets: readonly StarterPackPreset[];
  existingHabits: readonly HabitRecord[];
  lang: AppLanguage;
  startDate: LogicalDate;
  includeArchivedAsExisting?: boolean;
}

export interface ResolvedStarterPackPlan {
  packId: string;
  toCreate: NewHabit[];
  skippedPresetIds: string[];
  missingPresetIds: string[];
}

const normalizeName = (value: string): string => value.trim().toLowerCase();

/**
 * Resolves a Starter Pack into ready-to-insert `NewHabit` payloads while skipping
 * habits the user already has. Deduplicates primarily by `templateId` (so switching
 * between Thai and English never creates duplicates), with a normalized fallback on
 * both Thai `name` and English `nameEn` for legacy habits without `templateId`.
 */
export function resolveStarterPackHabits({
  pack,
  presets,
  existingHabits,
  lang,
  startDate,
  includeArchivedAsExisting = false,
}: ResolveStarterPackOptions): ResolvedStarterPackPlan {
  const presetById = new Map<string, StarterPackPreset>();
  for (const preset of presets) {
    presetById.set(preset.id, preset);
  }

  const relevantExisting = existingHabits.filter(
    (h) => !h.deletedAt && (includeArchivedAsExisting || !h.archivedAt),
  );
  const existingTemplateIds = new Set<string>();
  const existingNames = new Set<string>();
  for (const habit of relevantExisting) {
    if (habit.templateId) existingTemplateIds.add(habit.templateId);
    existingNames.add(normalizeName(habit.name));
  }

  const seenPackPresetIds = new Set<string>();
  const toCreate: NewHabit[] = [];
  const skippedPresetIds: string[] = [];
  const missingPresetIds: string[] = [];

  for (const presetId of pack.presetIds) {
    if (seenPackPresetIds.has(presetId)) continue;
    seenPackPresetIds.add(presetId);

    const preset = presetById.get(presetId);
    if (!preset) {
      missingPresetIds.push(presetId);
      continue;
    }

    const candidateNames = [normalizeName(preset.name)];
    if (preset.nameEn && preset.nameEn.trim().length > 0) {
      candidateNames.push(normalizeName(preset.nameEn));
    }

    const alreadyExists =
      existingTemplateIds.has(preset.id) ||
      candidateNames.some((candidate) => existingNames.has(candidate));

    if (alreadyExists) {
      skippedPresetIds.push(preset.id);
      continue;
    }

    const resolvedName =
      lang === 'en' && preset.nameEn && preset.nameEn.trim().length > 0
        ? preset.nameEn.trim()
        : preset.name;

    const draft: NewHabit = {
      name: resolvedName,
      kind: preset.kind,
      target: preset.target,
      schedule: structuredClone(preset.schedule),
      startDate,
      templateId: preset.id,
      icon: preset.icon,
      ...(preset.unit !== undefined ? { unit: preset.unit } : {}),
      ...(preset.step !== undefined ? { step: preset.step } : {}),
      ...(preset.color !== undefined ? { color: preset.color } : {}),
      ...(preset.reminderTime !== undefined ? { reminderTime: preset.reminderTime } : {}),
    };

    toCreate.push(draft);
    existingTemplateIds.add(preset.id);
    for (const candidate of candidateNames) {
      existingNames.add(candidate);
    }
  }

  return {
    packId: pack.id,
    toCreate,
    skippedPresetIds,
    missingPresetIds,
  };
}
