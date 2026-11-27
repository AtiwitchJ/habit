/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 38: Predictive Relapse Prevention, Behavioral Anomaly Detection & "Never Miss Twice" Compassionate Circuit Breaker
// Collections:
// 1. relapse_hazard_logs (Audit of rolling entropy, latency drift, hazard z-score, and risk tier alerts)
// 2. circuit_breaker_events (Tracks MVA activations, Never Miss Twice completions, Streak Shield applications, and Socratic CBT Slip Debriefs)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const relapseHazardLogs = new Collection({
      type: 'base',
      name: 'relapse_hazard_logs',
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
        { type: 'text', name: 'evaluation_date', required: true, max: 10 },
        { type: 'number', name: 'relapse_probability', required: true },
        { type: 'text', name: 'hazard_tier', required: true, max: 16 },
        { type: 'number', name: 'normalized_entropy', required: true },
        { type: 'number', name: 'latency_drift_hours', required: true },
        { type: 'text', name: 'dominant_bucket', required: false, max: 16 },
        { type: 'json', name: 'risk_factors', required: false, maxSize: 50000 },
        { type: 'text', name: 'recommended_action', required: false, max: 256 },
      ],
      indexes: [
        'CREATE INDEX idx_relapse_hazard_user_date ON relapse_hazard_logs (user, evaluation_date)',
        'CREATE INDEX idx_relapse_hazard_habit ON relapse_hazard_logs (habit_id, evaluation_date)',
      ],
    });

    const circuitBreakerEvents = new Collection({
      type: 'base',
      name: 'circuit_breaker_events',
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
        { type: 'text', name: 'event_type', required: true, max: 32 }, // 'mva_activated' | 'mva_completed' | 'shield_applied' | 'compassionate_reset' | 'debrief_submitted'
        { type: 'text', name: 'event_date', required: true, max: 10 },
        { type: 'number', name: 'original_target', required: false },
        { type: 'number', name: 'mva_target', required: false },
        { type: 'text', name: 'friction_category', required: false, max: 32 }, // 'energy_fatigue' | 'time_scheduling' | 'environment_social' | 'loss_of_meaning' | 'illness_travel'
        { type: 'text', name: 'socratic_notes', required: false, max: 1000 },
        { type: 'bool', name: 'streak_shield_used', required: false },
        { type: 'bool', name: 'streak_saved', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_cb_events_user_date ON circuit_breaker_events (user, event_date)',
        'CREATE INDEX idx_cb_events_habit ON circuit_breaker_events (habit_id, event_date)',
      ],
    });

    app.save(relapseHazardLogs);
    app.save(circuitBreakerEvents);
  },
  (app) => {
    try {
      const circuitBreakerEvents = app.findCollectionByNameOrId('circuit_breaker_events');
      if (circuitBreakerEvents) app.delete(circuitBreakerEvents);
      const relapseHazardLogs = app.findCollectionByNameOrId('relapse_hazard_logs');
      if (relapseHazardLogs) app.delete(relapseHazardLogs);
    } catch (_) {}
  }
);
