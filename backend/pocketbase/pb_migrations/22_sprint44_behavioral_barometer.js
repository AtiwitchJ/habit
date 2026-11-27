/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 44: Behavioral Barometer, Root-Cause Failure Attribution & Cognitive Reframing Engine
// Grounded in: "Way of Life" 4-State Barometer, Marlatt Relapse Prevention (AVE decoupling), Aaron Beck & David Burns CBT, Cass Sunstein Nudge & Choice Architecture
// Collections:
// 1. habit_barometer_entries (4-state records: success, rest_skip, friction_slip, partial_step with root cause, excuses & reflections)
// 2. habit_friction_hotspots (Aggregated friction Pareto metrics, vulnerability scores, and active CBT interventions)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const barometerEntries = new Collection({
      type: 'base',
      name: 'habit_barometer_entries',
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
        { type: 'text', name: 'entry_date', required: true, max: 10 }, // YYYY-MM-DD
        { type: 'text', name: 'status', required: true, max: 32 }, // success, rest_skip, friction_slip, partial_step
        { type: 'text', name: 'root_cause', required: false, max: 64 }, // energy_depletion, time_compression, etc.
        { type: 'text', name: 'excuse_category', required: false, max: 64 }, // intentional_rest_day, illness, travel, etc.
        { type: 'text', name: 'user_reflection', required: false, max: 512 },
        { type: 'text', name: 'cognitive_reframe', required: false, max: 512 },
        { type: 'text', name: 'next_action_adjustment', required: false, max: 512 },
        { type: 'number', name: 'perceived_effort', required: true }, // 1 to 5
        { type: 'text', name: 'logged_at', required: true, max: 32 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_barometer_user_habit_date ON habit_barometer_entries (user, habit_id, entry_date)',
        'CREATE INDEX idx_barometer_user_status ON habit_barometer_entries (user, status)',
        'CREATE INDEX idx_barometer_user_root_cause ON habit_barometer_entries (user, root_cause)',
      ],
    });

    const frictionHotspots = new Collection({
      type: 'base',
      name: 'habit_friction_hotspots',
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
        { type: 'text', name: 'dominant_bottleneck', required: false, max: 64 },
        { type: 'number', name: 'friction_vulnerability_score', required: true }, // 0 - 100
        { type: 'number', name: 'rest_integrity_score', required: true }, // 0 - 100
        { type: 'number', name: 'success_rate', required: true },
        { type: 'number', name: 'effective_consistency_rate', required: true },
        { type: 'json', name: 'bottleneck_breakdown', required: true },
        { type: 'json', name: 'rest_breakdown', required: true },
        { type: 'text', name: 'suggested_intervention', required: false, max: 512 },
        { type: 'text', name: 'intervention_category', required: false, max: 32 },
        { type: 'text', name: 'last_analyzed_at', required: true, max: 32 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_friction_hotspots_user_habit ON habit_friction_hotspots (user, habit_id)',
      ],
    });

    app.save(barometerEntries);
    app.save(frictionHotspots);
  },
  (app) => {
    const frictionHotspots = app.findCollectionByNameOrId('habit_friction_hotspots');
    if (frictionHotspots) app.delete(frictionHotspots);

    const barometerEntries = app.findCollectionByNameOrId('habit_barometer_entries');
    if (barometerEntries) app.delete(barometerEntries);
  }
);
