/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 51: Chrono-Spatial Implementation Intentions & Algorithmic Time-Boxing Engine
// Reverse-Engineered & Advanced from:
// - Structured (Visual Day Planner): Vertical timeline, haptic ticking, visual time-block cards
// - Reclaim.ai: Algorithmic defensive scheduling, flexible floating habits vs fixed commitments
// - Sunsama / Akiflow: Daily time-boxing, capacity planning & workload guardrails
// - Dr. Peter Gollwitzer's Implementation Intentions ("When & Where" cue conditioning)
// Collections:
// 1. implementation_intentions (Stores Peter Gollwitzer when/where rules, circadian energy tiers, and elastic mini targets)
// 2. calendar_commitments (External busy blocks, meetings, and hard calendar anchors)
// 3. timeline_schedules (Daily topological schedule snapshots with punctuality prana tracking and capacity metrics)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. implementation_intentions
    const intentionsCollection = new Collection({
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
        { type: 'text', name: 'habit_title', required: true, max: 128 },
        { type: 'text', name: 'preferred_window', required: true, max: 32 },
        { type: 'text', name: 'preferred_time', required: false, max: 16 },
        { type: 'number', name: 'duration_minutes', required: true, min: 1, max: 720 },
        { type: 'number', name: 'buffer_minutes', required: false, min: 0, max: 120 },
        { type: 'text', name: 'flexibility', required: true, max: 32 },
        { type: 'text', name: 'spatial_context', required: true, max: 32 },
        { type: 'text', name: 'energy_requirement', required: true, max: 32 },
        { type: 'number', name: 'elastic_mini_duration', required: false, min: 1, max: 120 },
        { type: 'text', name: 'contingency_fallback', required: false, max: 512 },
        { type: 'bool', name: 'is_active', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_intentions_user ON implementation_intentions (user)',
        'CREATE INDEX idx_intentions_habit ON implementation_intentions (habit_id)',
        'CREATE INDEX idx_intentions_window ON implementation_intentions (preferred_window)',
      ],
    });
    app.save(intentionsCollection);

    // 2. calendar_commitments
    const commitmentsCollection = new Collection({
      type: 'base',
      name: 'calendar_commitments',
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
        { type: 'text', name: 'date', required: true, max: 16 },
        { type: 'text', name: 'start_time', required: true, max: 16 },
        { type: 'text', name: 'end_time', required: true, max: 16 },
        { type: 'bool', name: 'is_external', required: false },
        { type: 'text', name: 'source', required: false, max: 32 },
        { type: 'text', name: 'spatial_context', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_commitments_user_date ON calendar_commitments (user, date)',
      ],
    });
    app.save(commitmentsCollection);

    // 3. timeline_schedules
    const schedulesCollection = new Collection({
      type: 'base',
      name: 'timeline_schedules',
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
        { type: 'text', name: 'date', required: true, max: 16 },
        { type: 'text', name: 'wake_time', required: true, max: 16 },
        { type: 'text', name: 'sleep_time', required: true, max: 16 },
        { type: 'number', name: 'scheduled_minutes', required: true },
        { type: 'number', name: 'waking_minutes', required: true },
        { type: 'number', name: 'overcommit_ratio', required: true },
        { type: 'bool', name: 'is_overcommitted', required: true },
        { type: 'json', name: 'slots', required: true },
        { type: 'number', name: 'punctuality_total_prana', required: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_timeline_schedules_user_date ON timeline_schedules (user, date)',
      ],
    });
    app.save(schedulesCollection);
  },
  (app) => {
    try {
      const schedules = app.findCollectionByNameOrId('timeline_schedules');
      if (schedules) app.delete(schedules);
    } catch (_) {}

    try {
      const commitments = app.findCollectionByNameOrId('calendar_commitments');
      if (commitments) app.delete(commitments);
    } catch (_) {}

    try {
      const intentions = app.findCollectionByNameOrId('implementation_intentions');
      if (intentions) app.delete(intentions);
    } catch (_) {}
  }
);
