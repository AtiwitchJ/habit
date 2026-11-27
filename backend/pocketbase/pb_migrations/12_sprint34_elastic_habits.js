/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 34: Multi-Dimensional Elastic Habit Architecture, 3-Tier Execution Matrix (Mini/Plus/Elite) & Lateral Modality Selector
// 1. elastic_habits: Multi-tier habit definitions with 1-4 lateral interchangeable modalities (Mini/Plus/Elite targets and units).
// 2. elastic_checkins: Detailed tiered execution logs, achieved values, exertion scores (1/3/6), and tier-scaled gamification rewards.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. elastic_habits
    const elasticHabits = new Collection({
      type: 'base',
      name: 'elastic_habits',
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
        { type: 'text', name: 'title', required: true },
        {
          type: 'select',
          name: 'category',
          required: true,
          maxSelect: 1,
          values: ['fitness', 'mindfulness', 'learning', 'creativity', 'productivity', 'health'],
        },
        { type: 'json', name: 'modalities', required: true },
        { type: 'text', name: 'default_modality_id', required: true },
        { type: 'number', name: 'target_days_per_week', required: true },
        { type: 'bool', name: 'active', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_elastic_habits_user ON elastic_habits (user)',
        'CREATE INDEX idx_elastic_habits_category ON elastic_habits (category)',
      ],
    });
    app.save(elasticHabits);

    // 2. elastic_checkins
    const elasticCheckins = new Collection({
      type: 'base',
      name: 'elastic_checkins',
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
        {
          type: 'relation',
          name: 'elastic_habit',
          required: true,
          collectionId: elasticHabits.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'date', required: true },
        {
          type: 'select',
          name: 'tier',
          required: true,
          maxSelect: 1,
          values: ['mini', 'plus', 'elite', 'rest'],
        },
        { type: 'text', name: 'modality_id', required: true },
        { type: 'number', name: 'achieved_value', required: true },
        { type: 'number', name: 'target_value', required: true },
        { type: 'text', name: 'unit', required: true },
        { type: 'number', name: 'exertion_score', required: true },
        { type: 'number', name: 'xp_awarded', required: true },
        { type: 'number', name: 'gold_awarded', required: true },
        { type: 'number', name: 'anima_prana_awarded', required: true },
        { type: 'number', name: 'shield_shards_awarded', required: true },
        { type: 'text', name: 'notes', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_elastic_checkins_user_date ON elastic_checkins (user, date)',
        'CREATE INDEX idx_elastic_checkins_habit_date ON elastic_checkins (elastic_habit, date)',
        'CREATE INDEX idx_elastic_checkins_tier ON elastic_checkins (tier)',
      ],
    });
    app.save(elasticCheckins);
  },
  (app) => {
    try {
      const elasticCheckins = app.findCollectionByNameOrId('elastic_checkins');
      if (elasticCheckins) app.delete(elasticCheckins);
    } catch (_) {}

    try {
      const elasticHabits = app.findCollectionByNameOrId('elastic_habits');
      if (elasticHabits) app.delete(elasticHabits);
    } catch (_) {}
  }
);
