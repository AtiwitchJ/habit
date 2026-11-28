/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 62: Neurochemical Dopamine Resensitization & Hedonic Baseline Restoration Protocol
// Grounded in:
// - Dr. Anna Lembke's Opponent-Process Pleasure-Pain Balance (Stanford University / Dopamine Nation)
// - Huberman Lab Epistemic Fasting & D2 Receptor Upregulation Dynamics
// - Dr. Alan Marlatt's Urge Surfing Exponential Craving Decay Model
// Collections:
// 1. dopamine_tone_logs (Periodic and on-demand DTI scores, trough debts, and recovery trends)
// 2. epistemic_fasting_sessions (Sensory stillness sessions, duration, mode, and DTI deltas)
// 3. craving_siphon_logs (Acute urge intervention records, physiological sigh results & decay percentages)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. dopamine_tone_logs
    const toneLogs = new Collection({
      type: 'base',
      name: 'dopamine_tone_logs',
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
        { type: 'number', name: 'dti_score', required: true, min: 0.1, max: 1.0 },
        {
          type: 'select',
          name: 'tier',
          required: true,
          maxSelect: 1,
          values: ['trough_depleted', 'recovering', 'resensitized', 'radiant_flow'],
        },
        { type: 'number', name: 'resting_tone', required: true, min: 0.1, max: 1.0 },
        { type: 'number', name: 'trough_debt_hours', required: true, min: 0 },
        { type: 'number', name: 'fasting_minutes', required: true, min: 0 },
        { type: 'number', name: 'cravings_siphoned', required: true, min: 0 },
        { type: 'number', name: 'sensory_contrast_count', required: true, min: 0 },
        {
          type: 'select',
          name: 'resensitization_trend',
          required: true,
          maxSelect: 1,
          values: ['improving', 'stable', 'depleted'],
        },
        { type: 'text', name: 'recorded_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_dopamine_logs_user ON dopamine_tone_logs (user)',
        'CREATE INDEX idx_dopamine_logs_tier ON dopamine_tone_logs (tier)',
        'CREATE INDEX idx_dopamine_logs_recorded ON dopamine_tone_logs (recorded_at)',
      ],
    });
    app.save(toneLogs);

    // 2. epistemic_fasting_sessions
    const fastingSessions = new Collection({
      type: 'base',
      name: 'epistemic_fasting_sessions',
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
        { type: 'text', name: 'session_id', required: true, max: 64 },
        { type: 'text', name: 'protocol_id', required: true, max: 64 },
        { type: 'number', name: 'duration_minutes', required: true, min: 1, max: 60 },
        { type: 'text', name: 'sensory_mode', required: true, max: 64 },
        { type: 'number', name: 'baseline_dti_before', required: true, min: 0.1, max: 1.0 },
        { type: 'number', name: 'actual_dti_after', required: true, min: 0.1, max: 1.0 },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
        { type: 'text', name: 'sensory_notes', required: false, max: 500 },
        { type: 'text', name: 'started_at', required: true, max: 64 },
        { type: 'text', name: 'completed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_fasting_sessions_user ON epistemic_fasting_sessions (user)',
        'CREATE INDEX idx_fasting_sessions_protocol ON epistemic_fasting_sessions (protocol_id)',
        'CREATE INDEX idx_fasting_sessions_completed ON epistemic_fasting_sessions (completed_at)',
      ],
    });
    app.save(fastingSessions);

    // 3. craving_siphon_logs
    const siphonLogs = new Collection({
      type: 'base',
      name: 'craving_siphon_logs',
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
        { type: 'text', name: 'session_id', required: true, max: 64 },
        { type: 'text', name: 'exercise_id', required: true, max: 64 },
        { type: 'text', name: 'siphon_type', required: true, max: 64 },
        { type: 'number', name: 'initial_urge', required: true, min: 1, max: 10 },
        { type: 'number', name: 'final_urge', required: true, min: 0, max: 10 },
        { type: 'number', name: 'decay_percentage', required: true, min: 0, max: 100 },
        { type: 'text', name: 'trigger_name', required: false, max: 128 },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
        { type: 'text', name: 'completed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_siphon_logs_user ON craving_siphon_logs (user)',
        'CREATE INDEX idx_siphon_logs_exercise ON craving_siphon_logs (exercise_id)',
        'CREATE INDEX idx_siphon_logs_completed ON craving_siphon_logs (completed_at)',
      ],
    });
    app.save(siphonLogs);
  },
  (app) => {
    try {
      const siphon = app.findCollectionByNameOrId('craving_siphon_logs');
      if (siphon) app.delete(siphon);
    } catch (_) {}

    try {
      const fasting = app.findCollectionByNameOrId('epistemic_fasting_sessions');
      if (fasting) app.delete(fasting);
    } catch (_) {}

    try {
      const logs = app.findCollectionByNameOrId('dopamine_tone_logs');
      if (logs) app.delete(logs);
    } catch (_) {}
  }
);
