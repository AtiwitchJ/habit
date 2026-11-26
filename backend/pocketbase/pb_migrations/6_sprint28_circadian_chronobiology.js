/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 28: Circadian Chronobiology, Sleep Debt Energy Modeling & Biological Friction-Matched Dynamic Habit Routing:
// 1. circadian_profiles: User baseline sleep needs, chronotypes, target wake/bed times, and solar coordinates.
// 2. sleep_debt_snapshots: Daily sleep durations, rolling 14-day exponential debt hours, and elastic scale factors.
// 3. circadian_habit_configs: Habit-to-energy-profile mappings, optimal biological zones, and elastic volume scaling.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. circadian_profiles
    const circadianProfiles = new Collection({
      type: 'base',
      name: 'circadian_profiles',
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
        { type: 'number', name: 'baseline_sleep_need_minutes', required: true, min: 300, max: 720 },
        { type: 'number', name: 'target_bedtime_minutes', required: true, min: 0, max: 1439 },
        { type: 'number', name: 'typical_wake_minutes', required: true, min: 0, max: 1439 },
        {
          type: 'select',
          name: 'chronotype',
          required: true,
          maxSelect: 1,
          values: ['lion', 'bear', 'wolf', 'dolphin'],
        },
        { type: 'number', name: 'latitude', required: false },
        { type: 'number', name: 'longitude', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_circadian_profile_user ON circadian_profiles (user)'],
    });
    app.save(circadianProfiles);

    // 2. sleep_debt_snapshots
    const sleepDebtSnapshots = new Collection({
      type: 'base',
      name: 'sleep_debt_snapshots',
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
        { type: 'text', name: 'logical_date', required: true, max: 10 },
        { type: 'number', name: 'duration_minutes', required: true, min: 0 },
        { type: 'number', name: 'rolling_debt_hours', required: true, min: 0 },
        {
          type: 'select',
          name: 'debt_status',
          required: true,
          maxSelect: 1,
          values: ['optimal', 'moderate', 'high_friction'],
        },
        { type: 'number', name: 'elastic_scale_factor', required: true, min: 0.1, max: 1.0 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_sleep_debt_user_date ON sleep_debt_snapshots (user, logical_date)'],
    });
    app.save(sleepDebtSnapshots);

    // 3. circadian_habit_configs
    const circadianHabitConfigs = new Collection({
      type: 'base',
      name: 'circadian_habit_configs',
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
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        {
          type: 'select',
          name: 'energy_profile',
          required: true,
          maxSelect: 1,
          values: ['deep_cognitive', 'physical_high', 'physical_recovery', 'sensory_grounding', 'wind_down_calm'],
        },
        {
          type: 'select',
          name: 'preferred_zone',
          required: true,
          maxSelect: 1,
          values: ['sleep_inertia', 'morning_peak', 'afternoon_dip', 'evening_peak', 'wind_down', 'sleep_window'],
        },
        { type: 'bool', name: 'elastic_scaling_enabled', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_circadian_habit_user_habit ON circadian_habit_configs (user, habit_id)'],
    });
    app.save(circadianHabitConfigs);
  },
  (app) => {
    const toDelete = ['circadian_habit_configs', 'sleep_debt_snapshots', 'circadian_profiles'];
    for (const name of toDelete) {
      try {
        const col = app.findCollectionByNameOrId(name);
        if (col) {
          app.delete(col);
        }
      } catch {
        // ignore missing
      }
    }
  }
);
