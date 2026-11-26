/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 31: Autonomous Habit Familiar, Archetypal Anima Resonance & Zero-Guilt Expedition Sanctuary
// 1. anima_familiars: Core companion entity, evolutionary stage, Prana energy pool, elemental affinities, personality traits.
// 2. anima_expeditions: Biome expeditions, real-time acceleration logs, discoveries, and relic rewards.
// 3. anima_diary_entries: Reflection journal entries, epistemic choices, and cognitive trait growth logs.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. anima_familiars
    const familiars = new Collection({
      type: 'base',
      name: 'anima_familiars',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'name', required: true },
        {
          type: 'select',
          name: 'stage',
          required: true,
          maxSelect: 1,
          values: ['hatchling', 'fledgling', 'guardian', 'elder_paragon'],
        },
        { type: 'number', name: 'level', required: true },
        { type: 'number', name: 'exp', required: true },
        { type: 'number', name: 'prana', required: true },
        { type: 'number', name: 'max_prana', required: true },
        {
          type: 'select',
          name: 'state',
          required: true,
          maxSelect: 1,
          values: ['idle', 'expedition', 'resting', 'sleeping', 'slumbering'],
        },
        {
          type: 'select',
          name: 'dominant_aspect',
          required: true,
          maxSelect: 1,
          values: ['ignis', 'aqua', 'terra', 'zephyr', 'aether'],
        },
        { type: 'json', name: 'affinities', required: true },
        { type: 'json', name: 'personality', required: true },
        { type: 'json', name: 'active_expedition', required: false },
        { type: 'number', name: 'last_pet_timestamp', required: false },
        { type: 'number', name: 'daily_pet_count', required: false },
        { type: 'number', name: 'last_active_timestamp', required: false },
        { type: 'number', name: 'homecoming_count', required: false },
        { type: 'json', name: 'unlocked_perks', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_familiars_user ON anima_familiars (user)',
        'CREATE INDEX idx_familiars_stage ON anima_familiars (stage)',
      ],
    });
    app.save(familiars);

    // 2. anima_expeditions
    const expeditions = new Collection({
      type: 'base',
      name: 'anima_expeditions',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'familiar',
          required: true,
          collectionId: familiars.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'biome', required: true },
        { type: 'number', name: 'dispatched_at', required: true },
        { type: 'number', name: 'base_duration_minutes', required: true },
        { type: 'number', name: 'accelerated_minutes', required: true },
        {
          type: 'select',
          name: 'target_aspect',
          required: true,
          maxSelect: 1,
          values: ['ignis', 'aqua', 'terra', 'zephyr', 'aether'],
        },
        {
          type: 'select',
          name: 'status',
          required: true,
          maxSelect: 1,
          values: ['in_progress', 'completed', 'resolved'],
        },
        { type: 'json', name: 'discovery', required: true },
        { type: 'json', name: 'relic_reward', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_expeditions_familiar ON anima_expeditions (familiar)',
        'CREATE INDEX idx_expeditions_user ON anima_expeditions (user)',
      ],
    });
    app.save(expeditions);

    // 3. anima_diary_entries
    const diaryEntries = new Collection({
      type: 'base',
      name: 'anima_diary_entries',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'familiar',
          required: true,
          collectionId: familiars.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'biome', required: true },
        { type: 'text', name: 'prompt_title', required: true },
        {
          type: 'select',
          name: 'selected_choice',
          required: true,
          maxSelect: 1,
          values: ['A', 'B'],
        },
        { type: 'json', name: 'trait_deltas', required: true },
        { type: 'text', name: 'reflection_note', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_diary_familiar ON anima_diary_entries (familiar)',
        'CREATE INDEX idx_diary_user ON anima_diary_entries (user)',
      ],
    });
    app.save(diaryEntries);
  },
  (app) => {
    const diaryEntries = app.findCollectionByNameOrId('anima_diary_entries');
    if (diaryEntries) app.delete(diaryEntries);

    const expeditions = app.findCollectionByNameOrId('anima_expeditions');
    if (expeditions) app.delete(expeditions);

    const familiars = app.findCollectionByNameOrId('anima_familiars');
    if (familiars) app.delete(familiars);
  }
);
