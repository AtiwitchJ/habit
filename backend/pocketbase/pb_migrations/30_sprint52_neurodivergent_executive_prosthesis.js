/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 52: Neurodivergent Executive Function Support, Micro-Dopamine Ramping & Sensory Scaffolding
// Reverse-Engineered & Advanced from:
// - goblin.tools: Formal recursive task deconstruction, 1-5 🌶️ spiciness levels
// - Tiimo / Time Timer: Synchronic visual time-blindness radial pacer & calm color spectrums
// - Finch: Radical self-compassion, zero-shame validation, restorative rest credit & RSD immunity
// - Inflow: CBT reframing for dopamine exhaustion & ambient virtual body doubling
// Collections:
// 1. activation_ladders (Stores 3-tier rungs, sub-60s gateway actions, and Zeigarnik launchpads)
// 2. dopamine_anchors (Sensory, social body double, and temptation bundling anchors)
// 3. executive_state_logs (Paralysis risk, activation barriers, restorative reentry and prana logs)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. activation_ladders
    const laddersCollection = new Collection({
      type: 'base',
      name: 'activation_ladders',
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
        { type: 'text', name: 'habit_title', required: true, max: 128 },
        { type: 'text', name: 'rung1_title', required: true, max: 256 },
        { type: 'number', name: 'rung1_seconds', required: true, min: 10, max: 300 },
        { type: 'number', name: 'rung1_friction', required: true, min: 0.1, max: 5.0 },
        { type: 'text', name: 'rung1_desc', required: false, max: 512 },
        { type: 'text', name: 'rung2_title', required: true, max: 256 },
        { type: 'number', name: 'rung2_seconds', required: true, min: 30, max: 600 },
        { type: 'number', name: 'rung2_friction', required: true, min: 0.1, max: 5.0 },
        { type: 'text', name: 'rung2_desc', required: false, max: 512 },
        { type: 'text', name: 'rung3_title', required: true, max: 256 },
        { type: 'number', name: 'rung3_seconds', required: true, min: 60, max: 7200 },
        { type: 'number', name: 'rung3_friction', required: true, min: 0.1, max: 5.0 },
        { type: 'text', name: 'rung3_desc', required: false, max: 512 },
        { type: 'number', name: 'current_rung', required: true, min: 1, max: 3 },
        { type: 'json', name: 'completed_rungs', required: false },
        { type: 'bool', name: 'is_active', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_ladders_user ON activation_ladders (user)',
        'CREATE INDEX idx_ladders_habit ON activation_ladders (habit_id)',
      ],
    });
    app.save(laddersCollection);

    // 2. dopamine_anchors
    const anchorsCollection = new Collection({
      type: 'base',
      name: 'dopamine_anchors',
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
        { type: 'text', name: 'title', required: true, max: 128 },
        { type: 'text', name: 'category', required: true, max: 32 },
        { type: 'number', name: 'activation_boost', required: true, min: 0.1, max: 5.0 },
        { type: 'bool', name: 'is_virtual_body_double', required: false },
        { type: 'number', name: 'recommended_spiciness', required: true, min: 1, max: 5 },
        { type: 'text', name: 'description', required: false, max: 512 },
      ],
      indexes: [
        'CREATE INDEX idx_anchors_user ON dopamine_anchors (user)',
      ],
    });
    app.save(anchorsCollection);

    // 3. executive_state_logs
    const execLogsCollection = new Collection({
      type: 'base',
      name: 'executive_state_logs',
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
        { type: 'number', name: 'habit_friction', required: true, min: 0.1, max: 5.0 },
        { type: 'number', name: 'paralysis_risk', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'activation_barrier', required: true, min: 0.0, max: 15.0 },
        { type: 'number', name: 'available_dopamine', required: true, min: 0.0, max: 10.0 },
        { type: 'text', name: 'recommended_intervention', required: true, max: 64 },
        { type: 'number', name: 'rsd_retention_factor', required: true, min: 0.5, max: 1.0 },
        { type: 'bool', name: 'completed_via_gateway', required: false },
        { type: 'number', name: 'prana_awarded', required: false, min: 0, max: 100 },
      ],
      indexes: [
        'CREATE INDEX idx_exec_logs_user ON executive_state_logs (user)',
        'CREATE INDEX idx_exec_logs_habit ON executive_state_logs (habit_id)',
      ],
    });
    app.save(execLogsCollection);
  },
  (app) => {
    try {
      const execLogs = app.findCollectionByNameOrId('executive_state_logs');
      if (execLogs) app.delete(execLogs);
    } catch {}

    try {
      const anchors = app.findCollectionByNameOrId('dopamine_anchors');
      if (anchors) app.delete(anchors);
    } catch {}

    try {
      const ladders = app.findCollectionByNameOrId('activation_ladders');
      if (ladders) app.delete(ladders);
    } catch {}
  }
);
