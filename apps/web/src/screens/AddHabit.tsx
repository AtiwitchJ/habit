import { useEffect, useMemo, useState } from 'react';
import { RETRO_DAYS, stepFor } from '@habit/core/checkin';
import { addDays, assertLogicalDate, type LogicalDate } from '@habit/core/logical-date';
import { HUES, type Hue } from '@habit/core/repo';
import type { Schedule } from '@habit/core/streak';
import { resolveStarterPackHabits } from '@habit/core/localization';
import {
  CATEGORY_INFO,
  THAI_HABIT_PRESETS,
  type HabitPreset,
  type PresetCategory,
} from '../presets-th.ts';
import { repo } from '../repo-local.ts';
import type { AppLanguage } from '../settings.ts';
import { StarterPackPicker } from '../components/StarterPackPicker.tsx';
import { presetsForPack, type StarterPack } from '../starter-packs.ts';

const firstEmoji = (text: string): string =>
  new Intl.Segmenter().segment(text.trim())[Symbol.iterator]().next().value?.segment ?? '';

function describeSchedule(schedule: Schedule, language: AppLanguage): string {
  if (schedule.type === 'daily') return language === 'th' ? 'ทุกวัน' : 'Daily';
  if (schedule.type === 'weekdays') return language === 'th' ? `วันธรรมดา (${schedule.days.length} วัน)` : `Weekdays (${schedule.days.length} days)`;
  return language === 'th' ? `${schedule.count} วัน / สัปดาห์` : `${schedule.count} days / week`;
}

const categoryEnglish: Record<PresetCategory, string> = { popular: 'Popular', health: 'Health', fitness: 'Fitness', mind: 'Mind & rest', learning: 'Learning', productivity: 'Productivity', finance: 'Finance', home: 'Home' };

interface CustomDraft {
  name: string;
  kind: 'boolean' | 'quantitative';
  target: number;
  unit: string;
  step: string;
  schedule: Schedule;
  startDate: string;
  icon: string;
  color: Hue;
}

export function AddHabit({
  today,
  language = 'th',
  onDone,
  onCancel,
}: {
  today: LogicalDate;
  language?: AppLanguage;
  onDone(): void;
  onCancel(): void;
}) {
  const [activeCategory, setActiveCategory] = useState<PresetCategory>('popular');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [presetVariants, setPresetVariants] = useState<Record<string, number>>({});
  const [existingNames, setExistingNames] = useState<Set<string>>(new Set());
  const [existingPresetIds, setExistingPresetIds] = useState<Set<string>>(new Set());
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inSupplements, setInSupplements] = useState(false);

  // Custom fallback form state
  const [customDraft, setCustomDraft] = useState<CustomDraft>({
    name: '',
    kind: 'boolean',
    target: 1,
    unit: '',
    step: '',
    schedule: { type: 'daily' },
    startDate: today,
    icon: '✨',
    color: 'teal',
  });

  useEffect(() => {
    void repo.listHabits({ includeArchived: true }).then((list) => {
      setExistingNames(new Set(list.map((h) => h.name.toLowerCase().trim())));
      setExistingPresetIds(new Set(list.map((habit) => habit.templateId).filter((id): id is string => Boolean(id))));
    });
  }, []);

  const filteredPresets = useMemo(() => {
    return THAI_HABIT_PRESETS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getActivePresetConfig = (preset: HabitPreset) => {
    const variantIdx = presetVariants[preset.id] ?? 0;
    if (preset.options && preset.options[variantIdx]) {
      const opt = preset.options[variantIdx];
      return {
        target: opt.target,
        unit: opt.unit,
        step: opt.step ?? (preset.kind === 'quantitative' ? Math.max(1, Math.round(opt.target / 10)) : 1),
      };
    }
    return {
      target: preset.target,
      unit: preset.unit,
      step: preset.step ?? (preset.kind === 'quantitative' ? Math.max(1, Math.round(preset.target / 10)) : 1),
    };
  };

  // Mode A: Add single habit immediately
  const handleInstantAdd = async (preset: HabitPreset) => {
    try {
      setSaving(true);
      setError(null);
      const cfg = getActivePresetConfig(preset);
      await repo.addHabit({
        name: language === 'en' ? preset.nameEn ?? preset.name : preset.name,
        icon: preset.icon,
        color: preset.color,
        kind: preset.kind,
        target: cfg.target,
        unit: cfg.unit,
        step: cfg.step,
        schedule: preset.schedule,
        startDate: today,
        templateId: preset.id,
        reminderTime: preset.reminderTime,
        ...(inSupplements ? { group: 'supplements' as const } : {}),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  // Mode B: Add all selected habits in batch
  const handleBatchAdd = async () => {
    if (selectedIds.size === 0) return;
    try {
      setSaving(true);
      setError(null);
      const toAdd = THAI_HABIT_PRESETS.filter((p) => selectedIds.has(p.id) && !existingPresetIds.has(p.id) && !existingNames.has(p.name.toLowerCase().trim()) && !existingNames.has((p.nameEn ?? '').toLowerCase().trim()));
      await Promise.all(
        toAdd.map((preset) => {
          const cfg = getActivePresetConfig(preset);
          return repo.addHabit({
            name: language === 'en' ? preset.nameEn ?? preset.name : preset.name,
            icon: preset.icon,
            color: preset.color,
            kind: preset.kind,
            target: cfg.target,
            unit: cfg.unit,
            step: cfg.step,
            schedule: preset.schedule,
            startDate: today,
            templateId: preset.id,
            reminderTime: preset.reminderTime,
            ...(inSupplements ? { group: 'supplements' as const } : {}),
          });
        }),
      );
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  const handleImportPack = async (pack: StarterPack) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const currentHabits = await repo.listHabits({ includeArchived: true });
      const resolved = resolveStarterPackHabits({
        pack,
        presets: THAI_HABIT_PRESETS,
        existingHabits: currentHabits,
        lang: language,
        startDate: today,
        includeArchivedAsExisting: true,
      });
      if (resolved.toCreate.length === 0) {
        setNotice(language === 'th' ? 'นิสัยในชุดนี้มีอยู่แล้ว จึงไม่ได้สร้างรายการซ้ำ' : 'These habits are already in your list. Nothing was duplicated.');
        setSaving(false);
        return;
      }
      for (const newHabit of resolved.toCreate) await repo.addHabit(newHabit);
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setSaving(false);
    }
  };

  // Custom Form Save (Last resort)
  const saveCustom = async () => {
    const trimmed = customDraft.name.trim();
    if (!trimmed) return setError('กรุณาระบุชื่อนิสัย');
    if (customDraft.kind === 'quantitative' && !(customDraft.target > 0)) {
      return setError('เป้าหมายต้องมากกว่า 0');
    }
    if (customDraft.kind === 'quantitative' && !customDraft.unit.trim()) {
      return setError('กรุณาระบุหน่วยวัด');
    }
    try {
      assertLogicalDate(customDraft.startDate);
    } catch {
      return setError('วันที่เริ่มต้นไม่ถูกต้อง');
    }

    try {
      setSaving(true);
      await repo.addHabit({
        name: trimmed,
        icon: customDraft.icon || '✨',
        color: customDraft.color,
        kind: customDraft.kind,
        target: customDraft.kind === 'boolean' ? 1 : customDraft.target,
        unit: customDraft.kind === 'quantitative' ? customDraft.unit.trim() : undefined,
        step:
          customDraft.kind === 'quantitative' && customDraft.step !== ''
            ? Number(customDraft.step)
            : undefined,
        schedule: customDraft.schedule,
        startDate: customDraft.startDate,
        ...(inSupplements ? { group: 'supplements' as const } : {}),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  if (showCustomForm) {
    return (
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          void saveCustom();
        }}
      >
        <div className="datebar">
          <h2>✍️ {language === 'th' ? 'กำหนดนิสัยด้วยตัวเอง' : 'Create a custom habit'}</h2>
          <button type="button" onClick={() => setShowCustomForm(false)}>
            {language === 'th' ? 'กลับไปเลือกกิจกรรม' : 'Back to habits'}
          </button>
        </div>

        <label className="field"><input type="checkbox" checked={inSupplements} onChange={(e) => setInSupplements(e.target.checked)} /> {language === 'th' ? 'เพิ่มในกลุ่มอาหารเสริม' : 'Add to Supplements group'}</label>

        <label className="field">
          <span>{language === 'th' ? 'ชื่อนิสัย' : 'Habit name'}</span>
          <input
            value={customDraft.name}
            onChange={(e) => setCustomDraft({ ...customDraft, name: e.target.value })}
            placeholder="เช่น วิดพื้น, ดื่มน้ำ, นั่งสมาธิ"
            autoFocus
          />
        </label>

        <label className="field">
          <span>{language === 'th' ? 'ไอคอน (อิโมจิ)' : 'Icon (emoji)'}</span>
          <input
            value={customDraft.icon}
            onChange={(e) =>
              setCustomDraft({ ...customDraft, icon: firstEmoji(e.target.value) || '✨' })
            }
            placeholder="✨"
          />
        </label>

        <div className="field">
          <span>สี</span>
          <div className="swatches">
            {HUES.map((hue) => (
              <button
                key={hue}
                type="button"
                className={`hue-${hue}`}
                aria-pressed={customDraft.color === hue}
                onClick={() => setCustomDraft({ ...customDraft, color: hue })}
              />
            ))}
          </div>
        </div>

        <label className="field">
          <span>{language === 'th' ? 'ประเภทการนับ' : 'Tracking type'}</span>
          <select
            value={customDraft.kind}
            onChange={(e) =>
              setCustomDraft({
                ...customDraft,
                kind: e.target.value as 'boolean' | 'quantitative',
                target: e.target.value === 'boolean' ? 1 : 10,
              })
            }
          >
            <option value="boolean">{language === 'th' ? 'ทำ / ไม่ทำ' : 'Done / not done'}</option>
            <option value="quantitative">{language === 'th' ? 'นับจำนวน / วัดค่า' : 'Count / measure'}</option>
          </select>
        </label>

        {customDraft.kind === 'quantitative' && (
          <>
            <label className="field">
              <span>{language === 'th' ? 'เป้าหมายต่อวัน' : 'Daily target'}</span>
              <input
                type="number"
                min="1"
                value={customDraft.target}
                onChange={(e) =>
                  setCustomDraft({ ...customDraft, target: Number(e.target.value) })
                }
              />
            </label>
            <label className="field">
              <span>{language === 'th' ? 'หน่วย' : 'Unit'}</span>
              <input
                value={customDraft.unit}
                onChange={(e) => setCustomDraft({ ...customDraft, unit: e.target.value })}
                placeholder="แก้ว, นาที, หน้า, ครั้ง"
              />
            </label>
          </>
        )}

        {error && <p className="error">{error}</p>}

        <div className="actions">
          <button type="submit" className="primary" disabled={saving}>
            {saving ? (language === 'th' ? 'กำลังบันทึก...' : 'Saving…') : (language === 'th' ? 'บันทึกนิสัย' : 'Save habit')}
          </button>
          <button type="button" onClick={() => setShowCustomForm(false)}>
            {language === 'th' ? 'ยกเลิก' : 'Cancel'}
          </button>
        </div>
      </form>
    );
  }

  const categories = Object.keys(CATEGORY_INFO) as PresetCategory[];

  return (
    <div className="add-habit-page">
      {/* Header */}
      <div className="preset-header">
        <div>
          <h2>{language === 'th' ? 'เลือกกิจกรรมที่อยากทำ ✨' : 'Choose habits to build ✨'}</h2>
          <p className="subtitle">{language === 'th' ? 'แตะการ์ดเพื่อเลือกหลายอัน หรือแตะปุ่มเพื่อเพิ่มทันที' : 'Select several cards or add one habit right away.'}</p>
        </div>
        <button className="cancel-btn" onClick={onCancel}>
          {language === 'th' ? 'ปิด' : 'Close'}
        </button>
      </div>

      <label className="field"><input type="checkbox" checked={inSupplements} onChange={(e) => setInSupplements(e.target.checked)} /> {language === 'th' ? 'เพิ่มในกลุ่มอาหารเสริม' : 'Add to Supplements group'}</label>

      {error && <p className="banner">{error}</p>}
      {notice && <p className="banner" role="status">{notice}</p>}

      <StarterPackPicker language={language} onImport={(pack) => void handleImportPack(pack)} />

      {/* Category Scroll Tabs */}
      <div className="category-scroll-bar">
        {categories.map((catKey) => {
          const info = CATEGORY_INFO[catKey];
          const isActive = activeCategory === catKey;
          return (
            <button
              key={catKey}
              type="button"
              className={`cat-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveCategory(catKey)}
            >
              <span>{info.icon}</span>
              <span>{language === 'th' ? info.label : categoryEnglish[catKey]}</span>
            </button>
          );
        })}
      </div>

      {/* Presets Grid Boxes */}
      <div className="presets-grid">
        {filteredPresets.map((preset) => {
          const isSelected = selectedIds.has(preset.id);
          const isAlreadyAdded = existingPresetIds.has(preset.id) || existingNames.has(preset.name.toLowerCase().trim()) || existingNames.has((preset.nameEn ?? '').toLowerCase().trim());
          const cfg = getActivePresetConfig(preset);
          const currentVariant = presetVariants[preset.id] ?? 0;

          return (
            <div
              key={preset.id}
              className={`preset-box hue-${preset.color} ${isSelected ? 'selected' : ''} ${
                isAlreadyAdded ? 'already-added' : ''
              }`}
              onClick={() => {
                if (!isAlreadyAdded) toggleSelect(preset.id);
              }}
            >
              <div className="box-top">
                <span className="box-icon">{preset.icon}</span>
                <div className="box-title-group">
                  <h4>{language === 'en' ? preset.nameEn ?? preset.name : preset.name}</h4>
                  <span className="box-schedule-badge">
                    {cfg.target > 1 && preset.kind === 'quantitative'
                      ? `${cfg.target} ${cfg.unit} · `
                      : ''}
                    {describeSchedule(preset.schedule, language)}
                  </span>
                </div>
                {!isAlreadyAdded && (
                  <div className={`selection-checkbox ${isSelected ? 'checked' : ''}`}>
                    {isSelected ? '✓' : ''}
                  </div>
                )}
              </div>

              {/* Preset Variant Chips (if any options exist) */}
              {preset.options && preset.options.length > 1 && (
                <div className="preset-variant-chips" onClick={(e) => e.stopPropagation()}>
                  {preset.options.map((opt, idx) => (
                    <button
                      key={`${opt.unit}-${opt.target}`}
                      type="button"
                      className={`variant-pill ${currentVariant === idx ? 'active' : ''}`}
                      onClick={() =>
                        setPresetVariants((prev) => ({ ...prev, [preset.id]: idx }))
                      }
                    >
                      {opt.target} {opt.unit}
                    </button>
                  ))}
                </div>
              )}

              {/* Action row on card */}
              <div className="box-actions" onClick={(e) => e.stopPropagation()}>
                {isAlreadyAdded ? (
                  <span className="added-badge">{language === 'th' ? 'มีในลิสต์แล้ว ✓' : 'Already added ✓'}</span>
                ) : (
                  <button
                    type="button"
                    className="quick-add-btn"
                    disabled={saving}
                    onClick={() => handleInstantAdd(preset)}
                  >
                    {language === 'th' ? '+ เพิ่มเลยทันที' : '+ Add now'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Bar for Mode B (Multi-Select Batch Add) */}
      {selectedIds.size > 0 && (
        <div className="floating-batch-bar">
          <div className="batch-info">
            <span>{language === 'th' ? 'เลือกไว้' : 'Selected'} <strong>{selectedIds.size}</strong> {language === 'th' ? 'กิจกรรม' : 'habits'}</span>
          </div>
          <button
            type="button"
            className="batch-submit-btn primary"
            disabled={saving}
            onClick={handleBatchAdd}
          >
            {saving ? (language === 'th' ? 'กำลังเพิ่ม...' : 'Adding…') : language === 'th' ? `เพิ่ม ${selectedIds.size} นิสัยที่เลือกลงวันนี้ →` : `Add ${selectedIds.size} selected habits →`}
          </button>
        </div>
      )}

      {/* Last Resort: Custom Manual Form */}
      <div className="custom-fallback-section">
        <p>{language === 'th' ? 'ไม่เจอกิจกรรมที่ต้องการ?' : 'Can’t find the right habit?'}</p>
        <button
          type="button"
          className="custom-form-trigger"
          onClick={() => setShowCustomForm(true)}
        >
          ✍️ {language === 'th' ? 'กำหนดนิสัยเอง' : 'Create your own habit'}
        </button>
      </div>
    </div>
  );
}
