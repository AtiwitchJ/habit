/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 40: Mental Contrasting with Implementation Intentions (MCII / WOOP) & Autonomous Neuro-Contingency Execution Engine
// Grounded in: Prof. Gabriele Oettingen & Peter Gollwitzer (NYU), Fabulous, Noom, Atoms by James Clear
// Collections:
// 1. woop_plans (Pre-committed Mental Contrasting contracts, obstacle archetypes, If-Then algorithms, and fallback actions)
// 2. contingency_records (Audit log of real-world friction encounters, executed contingencies, conquered vs yielded status, and friction ratings)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const woopPlans = new Collection({
      type: 'base',
      name: 'woop_plans',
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
        { type: 'text', name: 'wish', required: true, max: 256 },
        { type: 'text', name: 'outcome', required: true, max: 256 },
        { type: 'text', name: 'internal_obstacle', required: true, max: 256 },
        { type: 'text', name: 'obstacle_type', required: true, max: 32 },
        { type: 'text', name: 'if_trigger', required: true, max: 256 },
        { type: 'text', name: 'then_action', required: true, max: 256 },
        { type: 'text', name: 'action_strategy', required: true, max: 32 },
        { type: 'number', name: 'fallback_target', required: true },
        { type: 'text', name: 'fallback_unit', required: true, max: 32 },
        { type: 'number', name: 'prana_reward', required: true },
        { type: 'bool', name: 'active', required: true },
        { type: 'number', name: 'total_encountered', required: true },
        { type: 'number', name: 'total_conquered', required: true },
        { type: 'text', name: 'last_executed_at', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_woop_plans_user_habit ON woop_plans (user, habit_id)',
        'CREATE INDEX idx_woop_plans_obstacle ON woop_plans (user, obstacle_type)',
      ],
    });

    const contingencyRecords = new Collection({
      type: 'base',
      name: 'contingency_records',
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
        { type: 'text', name: 'plan_id', required: true, max: 64 },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'logical_date', required: true, max: 10 },
        { type: 'text', name: 'obstacle_type', required: true, max: 32 },
        { type: 'text', name: 'action_taken', required: true, max: 256 },
        { type: 'text', name: 'status', required: true, max: 16 },
        { type: 'number', name: 'perceived_friction_rating', required: true },
        { type: 'text', name: 'reflection_note', required: false, max: 500 },
        { type: 'text', name: 'timestamp', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_contingency_records_user_habit ON contingency_records (user, habit_id)',
        'CREATE INDEX idx_contingency_records_date ON contingency_records (user, logical_date)',
      ],
    });

    app.save(woopPlans);
    app.save(contingencyRecords);
  },
  (app) => {
    try {
      const contingencyRecords = app.findCollectionByNameOrId('contingency_records');
      app.delete(contingencyRecords);
    } catch {}
    try {
      const woopPlans = app.findCollectionByNameOrId('woop_plans');
      app.delete(woopPlans);
    } catch {}
  }
);
