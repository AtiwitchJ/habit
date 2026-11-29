/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 67: Orbitofrontal Cortex (OFC) Reward Value Re-Weighting & Mindful Craving Disenchantment Engine
// Grounded in:
// - Dr. Judson Brewer (Brown University Mindfulness Center: The Craving Mind, Eat Right Now, Unwinding Anxiety)
// - Willpower Depletion Myth: Replacing Prefrontal Cortex (PFC) strain with Orbitofrontal Cortex (OFC) valuation updating
// - Behavioral Value Rating (BVR \in [-10.0, +10.0]) & Somatosensory Disenchantment
// - The Bigger Better Offer (BBO) Dynamic Substitution Matrix
// - RAIN Craving Wave Surfer (Recognize, Allow, Investigate, Note)
// Collections:
// 1. ofc_habit_loops (Tripartite habit loop mappings, BVR score, and disenchantment trajectory)
// 2. somatic_disenchantment_audits (Visceral somatic scans, Prediction Error Δ_PE, and BVR updates)
// 3. rain_craving_surfs (3-5 minute urge wave rides, somatic observations, and Prana rewards)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. ofc_habit_loops
    const ofcHabitLoops = new Collection({
      type: 'base',
      name: 'ofc_habit_loops',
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
        { type: 'text', name: 'habit_name_th', required: true, max: 128 },
        { type: 'text', name: 'habit_name_en', required: false, max: 128 },
        { type: 'text', name: 'trigger_cue_th', required: true, max: 255 },
        { type: 'text', name: 'compulsive_behavior_th', required: true, max: 255 },
        { type: 'text', name: 'illusory_reward_th', required: true, max: 255 },
        { type: 'number', name: 'illusory_expected_value', required: true, min: 1.0, max: 10.0 },
        { type: 'text', name: 'actual_somatic_outcome_th', required: true, max: 255 },
        { type: 'number', name: 'current_bvr', required: true, min: -10.0, max: 10.0 },
        { type: 'number', name: 'disenchantment_audits_count', required: true, min: 0 },
        { type: 'number', name: 'consecutive_urges_surfed', required: true, min: 0 },
        {
          type: 'select',
          name: 'status',
          required: true,
          maxSelect: 1,
          values: [
            'entrenched_craving',
            'incipient_doubt',
            'neutral_equilibrium',
            'somatic_disenchantment',
            'neuroplastic_extinction',
          ],
        },
        { type: 'json', name: 'matched_bbo_ids', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_ofc_loop_user ON ofc_habit_loops (user)',
        'CREATE INDEX idx_ofc_loop_status ON ofc_habit_loops (status)',
      ],
    });
    app.save(ofcHabitLoops);

    // 2. somatic_disenchantment_audits
    const somaticDisenchantmentAudits = new Collection({
      type: 'base',
      name: 'somatic_disenchantment_audits',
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
        { type: 'text', name: 'habit_loop_id', required: true, max: 64 },
        { type: 'number', name: 'gut_comfort_score', required: true, min: -10, max: 10 },
        { type: 'number', name: 'head_clarity_score', required: true, min: -10, max: 10 },
        { type: 'number', name: 'emotional_valence_score', required: true, min: -10, max: 10 },
        { type: 'number', name: 'mindful_presence', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'calculated_somatic_score', required: true, min: -10.0, max: 10.0 },
        { type: 'number', name: 'prior_bvr', required: true, min: -10.0, max: 10.0 },
        { type: 'number', name: 'posterior_bvr', required: true, min: -10.0, max: 10.0 },
        { type: 'number', name: 'prediction_error_delta', required: true },
        { type: 'text', name: 'visceral_notes_th', required: false, max: 500 },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
        { type: 'text', name: 'timestamp', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_audit_user ON somatic_disenchantment_audits (user)',
        'CREATE INDEX idx_audit_loop ON somatic_disenchantment_audits (habit_loop_id)',
        'CREATE INDEX idx_audit_time ON somatic_disenchantment_audits (timestamp)',
      ],
    });
    app.save(somaticDisenchantmentAudits);

    // 3. rain_craving_surfs
    const rainCravingSurfs = new Collection({
      type: 'base',
      name: 'rain_craving_surfs',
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
        { type: 'text', name: 'habit_loop_id', required: true, max: 64 },
        { type: 'number', name: 'elapsed_seconds', required: true, min: 0 },
        { type: 'number', name: 'total_duration_seconds', required: true, min: 60 },
        { type: 'number', name: 'peak_urge_intensity', required: true, min: 1, max: 10 },
        { type: 'bool', name: 'is_completed', required: true },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
        { type: 'json', name: 'notes_json', required: false },
        { type: 'text', name: 'surfed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_rain_user ON rain_craving_surfs (user)',
        'CREATE INDEX idx_rain_loop ON rain_craving_surfs (habit_loop_id)',
        'CREATE INDEX idx_rain_time ON rain_craving_surfs (surfed_at)',
      ],
    });
    app.save(rainCravingSurfs);
  },
  (app) => {
    try {
      const rainCravingSurfs = app.findCollectionByNameOrId('rain_craving_surfs');
      app.delete(rainCravingSurfs);
    } catch {}

    try {
      const somaticDisenchantmentAudits = app.findCollectionByNameOrId('somatic_disenchantment_audits');
      app.delete(somaticDisenchantmentAudits);
    } catch {}

    try {
      const ofcHabitLoops = app.findCollectionByNameOrId('ofc_habit_loops');
      app.delete(ofcHabitLoops);
    } catch {}
  }
);
