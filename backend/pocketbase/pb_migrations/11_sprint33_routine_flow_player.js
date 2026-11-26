/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 33: Active Guided Routine Flow Engine, Dynamic Pacing & Audio-Visual Routine Player
// 1. routines: User-defined or preset habit sequences (Morning, Evening, Deep Work, etc.) with step durations, MVD thresholds, and audio-chime preferences.
// 2. routine_sessions: Clock-anchored execution logs, actual durations, pacing deltas, flow multipliers, and batch checkin history.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. routines
    const routines = new Collection({
      type: 'base',
      name: 'routines',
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
        { type: 'text', name: 'description', required: false },
        {
          type: 'select',
          name: 'category',
          required: true,
          maxSelect: 1,
          values: ['morning', 'evening', 'deep_work', 'workout', 'custom'],
        },
        {
          type: 'select',
          name: 'diurnal_zone',
          required: true,
          maxSelect: 1,
          values: ['morning_peak', 'afternoon_dip', 'evening_peak', 'wind_down', 'any'],
        },
        { type: 'json', name: 'steps', required: true },
        { type: 'number', name: 'total_planned_duration_seconds', required: true },
        { type: 'text', name: 'icon', required: false },
        { type: 'bool', name: 'active', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_routines_user ON routines (user)',
        'CREATE INDEX idx_routines_category ON routines (category)',
      ],
    });
    app.save(routines);

    // 2. routine_sessions
    const routineSessions = new Collection({
      type: 'base',
      name: 'routine_sessions',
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
        { type: 'text', name: 'routine_id', required: true },
        { type: 'text', name: 'routine_name', required: true },
        { type: 'number', name: 'started_at', required: true },
        { type: 'number', name: 'completed_at', required: false },
        {
          type: 'select',
          name: 'status',
          required: true,
          maxSelect: 1,
          values: ['running', 'completed', 'abandoned'],
        },
        { type: 'number', name: 'total_duration_seconds', required: true },
        { type: 'number', name: 'completed_steps_count', required: true },
        { type: 'number', name: 'skipped_steps_count', required: true },
        { type: 'number', name: 'awarded_xp', required: true },
        { type: 'number', name: 'pacing_delta_seconds', required: true },
        { type: 'json', name: 'step_logs', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_routine_sessions_user ON routine_sessions (user)',
        'CREATE INDEX idx_routine_sessions_routine ON routine_sessions (routine_id)',
        'CREATE INDEX idx_routine_sessions_started_at ON routine_sessions (started_at)',
      ],
    });
    app.save(routineSessions);
  },
  (app) => {
    try {
      const routineSessions = app.findCollectionByNameOrId('routine_sessions');
      app.delete(routineSessions);
    } catch (_) {}
    try {
      const routines = app.findCollectionByNameOrId('routines');
      app.delete(routines);
    } catch (_) {}
  }
);
