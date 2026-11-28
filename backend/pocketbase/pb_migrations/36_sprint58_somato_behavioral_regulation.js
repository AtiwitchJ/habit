/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 58: Somato-Behavioral Regulation, Polyvagal Vagus Nerve Activation & Somatosensory Micro-Reset Protocol
// Reverse-Engineered & Advanced from:
// - Dr. Stephen Porges (Polyvagal Theory, 2011) & Deb Dana (2018): 80% afferent bottom-up somatosensory regulation
// - Dr. Andrew Huberman (Stanford Neurobiology, 2023): Cyclic Physiological Sigh engaging the Vagal Brake in 30-45s
// - Othership, Breathwrk, Calm & Fabulous: Transforming standalone meditation into a surgical pre-habit friction defusion chamber
// Collections:
// 1. somato_reset_logs (Detailed audit logs of 45-second vagal resets, friction defusion, and coherence)
// 2. somato_profiles (Longitudinal vagal tone index, total resets count, and autonomic baseline)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. somato_reset_logs
    const somatoLogs = new Collection({
      type: 'base',
      name: 'somato_reset_logs',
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
        {
          type: 'select',
          name: 'state_before',
          required: true,
          maxSelect: 1,
          values: ['sympathetic', 'dorsal_vagal', 'ventral_vagal'],
        },
        {
          type: 'select',
          name: 'protocol_used',
          required: true,
          maxSelect: 1,
          values: ['physiological_sigh', 'bilateral_orienting', 'heart_coherence'],
        },
        { type: 'number', name: 'duration_seconds', required: true, min: 15 },
        { type: 'number', name: 'friction_before', required: true, min: 1, max: 10 },
        { type: 'number', name: 'friction_after', required: true, min: 1, max: 10 },
        { type: 'number', name: 'coherence_score', required: true, min: 0, max: 1 },
        { type: 'number', name: 'xp_awarded', required: true, min: 0 },
        { type: 'text', name: 'completed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_somato_logs_user_habit ON somato_reset_logs (user, habit_id)',
        'CREATE INDEX idx_somato_logs_user_completed ON somato_reset_logs (user, completed_at)',
      ],
    });
    app.save(somatoLogs);

    // 2. somato_profiles
    const somatoProfiles = new Collection({
      type: 'base',
      name: 'somato_profiles',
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
        { type: 'number', name: 'vagal_tone_index', required: true, min: 0, max: 1 },
        { type: 'number', name: 'total_resets', required: true, min: 0 },
        { type: 'text', name: 'last_reset_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_somato_profile_user ON somato_profiles (user)',
      ],
    });
    app.save(somatoProfiles);
  },
  (app) => {
    try {
      const somatoProfiles = app.findCollectionByNameOrId('somato_profiles');
      if (somatoProfiles) app.delete(somatoProfiles);
    } catch (_) {}

    try {
      const somatoLogs = app.findCollectionByNameOrId('somato_reset_logs');
      if (somatoLogs) app.delete(somatoLogs);
    } catch (_) {}
  }
);
