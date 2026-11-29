/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 70: Phasic Dopamine Reward Prediction Error (RPE) & Habit Rescorla-Wagner Engine
// The "Wolfram Schultz Phasic Dopamine Wave, Variable Ratio Surprise & Anti-Anhedonia Momentum Dynamo"
//
// Grounded in:
// - Dr. Wolfram Schultz (Cambridge University, Science 1997): VTA/SNc Phasic Dopamine encodes δ_RPE = R - V(s).
// - The Day 21-45 Habit Anhedonia Trap: Zero prediction error causes complete dopamine flatline and abandonment.
// - Rescorla-Wagner Reinforcement Dynamics: ΔV(s) = α * δ_RPE, updating associative expectations.
// - Variable Ratio (VR) Reinforcement: 1.0x baseline, 1.35x mild spark, 2.0x golden surge, 3.5x celestial jackpot.
// - Phasic Dopamine Momentum Gauge (PDMG \in [0.00, 1.00]): Quantifying behavioral vitality & anhedonia early warning.
// - Anti-Monotony Micro-Novelties: Sensory, spatial, sequencing, tempo, and environmental resets.
//
// Collections:
// 1. phasic_dopamine_profiles (Tracks habit expected value, PDMG, monotony, streak, and unlocked relics)
// 2. rpe_surge_logs (Logs completion events, δ_RPE deltas, variable ratio multipliers, and Prana yields)
// 3. micro_novelty_library (Catalog of psychology-backed variations to defeat habit staleness)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. phasic_dopamine_profiles
    const dopamineProfiles = new Collection({
      type: 'base',
      name: 'phasic_dopamine_profiles',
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
        { type: 'text', name: 'habit_name_th', required: true, max: 128 },
        { type: 'text', name: 'habit_name_en', required: false, max: 128 },
        { type: 'number', name: 'base_value', required: true, min: 10, max: 100 },
        { type: 'number', name: 'expected_value', required: true, min: 10, max: 100 },
        { type: 'number', name: 'associative_learning_rate', required: true, min: 0.05, max: 0.50 },
        { type: 'number', name: 'current_pdmg', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'monotony_index', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'days_without_novelty', required: true, min: 0 },
        { type: 'number', name: 'streak_days', required: true, min: 0 },
        { type: 'number', name: 'total_surge_events', required: false, min: 0 },
        { type: 'number', name: 'critical_surges_count', required: false, min: 0 },
        {
          type: 'select',
          name: 'momentum_status',
          required: true,
          maxSelect: 1,
          values: [
            'anhedonia_danger',
            'monotony_slump',
            'healthy_rhythm',
            'peak_phasic_flow',
          ],
        },
        { type: 'json', name: 'recent_rpe_history', required: false },
        { type: 'json', name: 'unlocked_relics', required: false },
        { type: 'text', name: 'last_completion_date', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_dopamine_profile_user_habit ON phasic_dopamine_profiles (user, habit_id)',
        'CREATE INDEX idx_dopamine_profile_status ON phasic_dopamine_profiles (momentum_status)',
      ],
    });
    app.save(dopamineProfiles);

    // 2. rpe_surge_logs
    const rpeLogs = new Collection({
      type: 'base',
      name: 'rpe_surge_logs',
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
        { type: 'text', name: 'timestamp', required: true, max: 64 },
        { type: 'number', name: 'expected_value_before', required: true },
        { type: 'number', name: 'actual_reward', required: true },
        { type: 'number', name: 'rpe_delta', required: true },
        {
          type: 'select',
          name: 'surge_tier',
          required: true,
          maxSelect: 1,
          values: [
            'baseline',
            'mild_spark',
            'golden_surge',
            'celestial_jackpot',
          ],
        },
        { type: 'number', name: 'multiplier', required: true, min: 1.0 },
        { type: 'bool', name: 'is_critical_surge', required: false },
        { type: 'number', name: 'expected_value_after', required: true },
        { type: 'number', name: 'updated_pdmg', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'updated_monotony_index', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
        { type: 'json', name: 'micro_novelty_applied', required: false },
        { type: 'json', name: 'epiphany_relic_unlocked', required: false },
        { type: 'text', name: 'neuro_summary_th', required: false, max: 500 },
      ],
      indexes: [
        'CREATE INDEX idx_rpe_logs_user_habit ON rpe_surge_logs (user, habit_id)',
        'CREATE INDEX idx_rpe_logs_tier ON rpe_surge_logs (surge_tier)',
      ],
    });
    app.save(rpeLogs);

    // 3. micro_novelty_library
    const noveltyLib = new Collection({
      type: 'base',
      name: 'micro_novelty_library',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        {
          type: 'select',
          name: 'category',
          required: true,
          maxSelect: 1,
          values: [
            'sensory',
            'spatial',
            'sequencing',
            'challenge_tempo',
            'social_environmental',
          ],
        },
        { type: 'text', name: 'title_th', required: true, max: 128 },
        { type: 'text', name: 'title_en', required: false, max: 128 },
        { type: 'text', name: 'instruction_th', required: true, max: 1000 },
        { type: 'text', name: 'instruction_en', required: false, max: 1000 },
        { type: 'number', name: 'dopamine_boost_multiplier', required: true, min: 1.0, max: 2.0 },
        { type: 'text', name: 'recommended_context', required: false, max: 256 },
      ],
      indexes: [
        'CREATE INDEX idx_micro_novelty_cat ON micro_novelty_library (category)',
      ],
    });
    app.save(noveltyLib);
  },
  (app) => {
    try {
      const p1 = app.findCollectionByNameOrId('phasic_dopamine_profiles');
      if (p1) app.delete(p1);
    } catch (_) {}
    try {
      const p2 = app.findCollectionByNameOrId('rpe_surge_logs');
      if (p2) app.delete(p2);
    } catch (_) {}
    try {
      const p3 = app.findCollectionByNameOrId('micro_novelty_library');
      if (p3) app.delete(p3);
    } catch (_) {}
  }
);
