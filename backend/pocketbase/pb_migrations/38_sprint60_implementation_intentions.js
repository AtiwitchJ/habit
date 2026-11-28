/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 60: Implementation Intentions, Neuro-Semantic Priming & Environmental Cue Salience Protocol
// Reverse-Engineered & Advanced from:
// - Dr. Peter Gollwitzer (NYU Psychology If-Then Meta-Analysis, d = 0.65)
// - TickTick Contextual Reminders, Fabulous Golden Rituals, Apple Shortcuts NFC/Geofence triggers
// - James Clear Environmental Cue Salience Architecture
// Collections:
// 1. implementation_intentions (Algorithmic 4-part If-Then-Unless-Instead anchors, Salience scores & Rehearsal count)
// 2. intention_trigger_logs (Audit trail of sensory cue trigger encounters, obstacle friction routing & conversions)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. implementation_intentions
    const intentions = new Collection({
      type: 'base',
      name: 'implementation_intentions',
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
        { type: 'text', name: 'habit_name', required: true, max: 128 },
        {
          type: 'select',
          name: 'cue_category',
          required: true,
          maxSelect: 1,
          values: [
            'preceding_habit',
            'spatial_location',
            'temporal_boundary',
            'visceral_state',
            'digital_event',
          ],
        },
        { type: 'text', name: 'if_cue', required: true, max: 255 },
        { type: 'text', name: 'then_action', required: true, max: 255 },
        { type: 'text', name: 'unless_obstacle', required: false, max: 255 },
        { type: 'text', name: 'instead_failsafe', required: false, max: 255 },
        { type: 'number', name: 'cue_salience', required: true, min: 0.1, max: 1.0 },
        { type: 'number', name: 'rehearsal_count', required: true, min: 0 },
        { type: 'number', name: 'priming_strength', required: true, min: 0.1, max: 1.0 },
        { type: 'text', name: 'last_rehearsed_at', required: true, max: 64 },
        { type: 'number', name: 'total_triggers', required: true, min: 0 },
        { type: 'number', name: 'successful_executions', required: true, min: 0 },
        { type: 'number', name: 'conversion_rate', required: true, min: 0, max: 100 },
        { type: 'bool', name: 'is_active', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_intentions_user ON implementation_intentions (user)',
        'CREATE INDEX idx_intentions_habit ON implementation_intentions (habit_id)',
        'CREATE INDEX idx_intentions_cue_cat ON implementation_intentions (cue_category)',
        'CREATE INDEX idx_intentions_active ON implementation_intentions (is_active)',
      ],
    });
    app.save(intentions);

    // 2. intention_trigger_logs
    const triggerLogs = new Collection({
      type: 'base',
      name: 'intention_trigger_logs',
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
        { type: 'text', name: 'intention_id', required: true, max: 64 },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'trigger_cue', required: true, max: 255 },
        { type: 'bool', name: 'obstacle_encountered', required: false },
        {
          type: 'select',
          name: 'routed_path',
          required: true,
          maxSelect: 1,
          values: ['direct_execution', 'elastic_failsafe', 'unhandled_breakdown'],
        },
        { type: 'text', name: 'executed_action', required: true, max: 255 },
        { type: 'bool', name: 'conversion_successful', required: true },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
        { type: 'text', name: 'activated_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_trigger_logs_user ON intention_trigger_logs (user)',
        'CREATE INDEX idx_trigger_logs_intent ON intention_trigger_logs (intention_id)',
        'CREATE INDEX idx_trigger_logs_activated ON intention_trigger_logs (activated_at)',
      ],
    });
    app.save(triggerLogs);
  },
  (app) => {
    try {
      const logs = app.findCollectionByNameOrId('intention_trigger_logs');
      if (logs) app.delete(logs);
    } catch (_) {}

    try {
      const intentions = app.findCollectionByNameOrId('implementation_intentions');
      if (intentions) app.delete(intentions);
    } catch (_) {}
  }
);
