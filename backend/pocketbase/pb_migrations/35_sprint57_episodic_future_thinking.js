/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 57: Episodic Future Thinking (EFT), Future-Self Continuity & Temporal Empathy Ledger
// Reverse-Engineered & Advanced from:
// - Dr. Hal Hershfield (UCLA / Stanford Virtual Human Interaction Lab): Bridging the medial prefrontal cortex (mPFC) gap
// - George Ainslie & David Laibson: Defusing hyperbolic discounting (k_eff) by 38-52%
// - Fabulous & Finch: Elevating static letters and pets into multi-horizon sensory vignettes and milestone time-capsules
// Collections:
// 1. future_self_vignettes (Rich 1st-person sensory mental simulations across 3m, 1y, 5y, 10y horizons)
// 2. time_capsules (Encrypted time-capsule letters and messages unlocked at milestone streaks)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. future_self_vignettes
    const vignettes = new Collection({
      type: 'base',
      name: 'future_self_vignettes',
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
          type: 'select',
          name: 'horizon',
          required: true,
          maxSelect: 1,
          values: ['3_months', '1_year', '5_years', '10_years'],
        },
        { type: 'text', name: 'title', required: true, max: 128 },
        { type: 'text', name: 'sensory_narrative', required: true, max: 1024 },
        { type: 'json', name: 'associated_habits', required: false },
        { type: 'number', name: 'vividness_rating', required: true, min: 1, max: 10 },
        { type: 'number', name: 'simulation_count', required: true, min: 0 },
        { type: 'text', name: 'last_simulated_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_vignettes_user_horizon ON future_self_vignettes (user, horizon)',
      ],
    });
    app.save(vignettes);

    // 2. time_capsules
    const timeCapsules = new Collection({
      type: 'base',
      name: 'time_capsules',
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
        { type: 'text', name: 'habit_name', required: false, max: 128 },
        { type: 'number', name: 'unlock_streak_target', required: true, min: 1 },
        { type: 'text', name: 'message_text', required: true, max: 1024 },
        { type: 'bool', name: 'is_unlocked', required: true },
        { type: 'text', name: 'unlocked_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_time_capsules_user_habit ON time_capsules (user, habit_id)',
        'CREATE INDEX idx_time_capsules_user_unlocked ON time_capsules (user, is_unlocked)',
      ],
    });
    app.save(timeCapsules);
  },
  (app) => {
    try {
      const timeCapsules = app.findCollectionByNameOrId('time_capsules');
      if (timeCapsules) app.delete(timeCapsules);
    } catch (_) {}

    try {
      const vignettes = app.findCollectionByNameOrId('future_self_vignettes');
      if (vignettes) app.delete(vignettes);
    } catch (_) {}
  }
);
