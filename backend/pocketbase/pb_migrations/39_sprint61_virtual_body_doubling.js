/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 61: Body Doubling & Mirror Neuron Co-Regulation Engine
// Grounded in:
// - Dr. Edward Hallowell's ADHD Body Doubling Clinical Trials (71% initiation friction reduction)
// - Dr. Giacomo Rizzolatti's Mirror Neuron Synchrony (Premotor F5 Area activation)
// - Focusmate, Flow Club, Caveday & Flown competitive benchmarks
// Collections:
// 1. flow_sessions (Deep parallel focus records, MNSI synchrony scores, micro-declarations & unstick rescues)
// 2. body_double_companions (User affinity, session history, and focus rhythm stats per companion)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. flow_sessions
    const flowSessions = new Collection({
      type: 'base',
      name: 'flow_sessions',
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
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'habit_name', required: true, max: 128 },
        { type: 'number', name: 'target_duration_minutes', required: true, min: 10, max: 180 },
        { type: 'number', name: 'actual_duration_seconds', required: true, min: 0 },
        { type: 'text', name: 'declared_deliverable', required: true, max: 255 },
        { type: 'number', name: 'declaration_clarity', required: true, min: 0.1, max: 1.0 },
        { type: 'text', name: 'double_id', required: true, max: 64 },
        { type: 'text', name: 'double_name', required: true, max: 64 },
        { type: 'number', name: 'mnsi_score', required: true, min: 0.1, max: 1.0 },
        { type: 'number', name: 'unstick_count', required: true, min: 0 },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
        { type: 'bool', name: 'completed_successfully', required: true },
        {
          type: 'select',
          name: 'flow_integrity',
          required: true,
          maxSelect: 1,
          values: ['unbroken', 'rescued', 'interrupted'],
        },
        { type: 'text', name: 'reflection_notes', required: false, max: 500 },
        { type: 'text', name: 'started_at', required: true, max: 64 },
        { type: 'text', name: 'completed_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_flow_sessions_user ON flow_sessions (user)',
        'CREATE INDEX idx_flow_sessions_habit ON flow_sessions (habit_id)',
        'CREATE INDEX idx_flow_sessions_double ON flow_sessions (double_id)',
        'CREATE INDEX idx_flow_sessions_started ON flow_sessions (started_at)',
      ],
    });
    app.save(flowSessions);

    // 2. body_double_companions
    const companions = new Collection({
      type: 'base',
      name: 'body_double_companions',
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
        { type: 'text', name: 'companion_id', required: true, max: 64 },
        { type: 'text', name: 'companion_name', required: true, max: 64 },
        { type: 'number', name: 'total_sessions_hosted', required: true, min: 0 },
        { type: 'number', name: 'total_minutes_focused', required: true, min: 0 },
        { type: 'number', name: 'average_mnsi', required: true, min: 0.1, max: 1.0 },
        { type: 'text', name: 'favorite_soundscape', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_double_companions_user ON body_double_companions (user)',
        'CREATE INDEX idx_double_companions_comp ON body_double_companions (companion_id)',
      ],
    });
    app.save(companions);
  },
  (app) => {
    try {
      const comp = app.findCollectionByNameOrId('body_double_companions');
      if (comp) app.delete(comp);
    } catch (_) {}

    try {
      const sess = app.findCollectionByNameOrId('flow_sessions');
      if (sess) app.delete(sess);
    } catch (_) {}
  }
);
