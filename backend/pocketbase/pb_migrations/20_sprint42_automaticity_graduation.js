/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 42: Asymptotic Habit Automaticity Assessment & Cognitive Bandwidth Graduation Protocol
// Grounded in: Dr. Phillippa Lally (UCL 2010), Dr. Benjamin Gardner (SRBAI 2012), George Miller (Working Memory Bandwidth)
// Collections:
// 1. automaticity_trajectories (Asymptotic growth models, graduation states, autopilot mastery vault)
// 2. srbai_evaluations (Empirical 4-item Self-Report Behavioral Automaticity Index evaluations)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const automaticityTrajectories = new Collection({
      type: 'base',
      name: 'automaticity_trajectories',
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
        { type: 'text', name: 'complexity', required: true, max: 32 },
        { type: 'text', name: 'stage', required: true, max: 32 },
        { type: 'number', name: 'current_automaticity_score', required: true },
        { type: 'number', name: 'peak_automaticity_score', required: true },
        { type: 'number', name: 'days_tracked', required: true },
        { type: 'number', name: 'consecutive_streak', required: true },
        { type: 'number', name: 'estimated_days_to_asymptote', required: true },
        { type: 'number', name: 'days_remaining_to_graduation', required: true },
        { type: 'number', name: 'cognitive_slot_cost', required: true },
        { type: 'bool', name: 'is_eligible_for_graduation', required: true },
        { type: 'text', name: 'graduated_at', required: false, max: 32 },
        { type: 'text', name: 'glyph_name', required: false, max: 64 },
        { type: 'number', name: 'passive_prana_bonus', required: true },
        { type: 'number', name: 'spot_check_interval_days', required: true },
        { type: 'text', name: 'last_spot_checked_at', required: false, max: 32 },
        { type: 'text', name: 'next_spot_check_due_at', required: false, max: 32 },
        { type: 'text', name: 'maintenance_health', required: true, max: 32 },
        { type: 'number', name: 'total_spot_checks_passed', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_automaticity_trajectories_user_habit ON automaticity_trajectories (user, habit_id)',
        'CREATE INDEX idx_automaticity_trajectories_stage ON automaticity_trajectories (user, stage)',
      ],
    });

    const srbaiEvaluations = new Collection({
      type: 'base',
      name: 'srbai_evaluations',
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
        { type: 'number', name: 'automatic', required: true },
        { type: 'number', name: 'without_conscious_memory', required: true },
        { type: 'number', name: 'without_thinking', required: true },
        { type: 'number', name: 'before_realizing', required: true },
        { type: 'number', name: 'composite_score', required: true },
        { type: 'number', name: 'consistency_rating', required: true },
        { type: 'text', name: 'notes', required: false, max: 512 },
      ],
      indexes: [
        'CREATE INDEX idx_srbai_evaluations_user_habit ON srbai_evaluations (user, habit_id)',
      ],
    });

    app.save(automaticityTrajectories);
    app.save(srbaiEvaluations);
  },
  (app) => {
    const coll1 = app.findCollectionByNameOrId('automaticity_trajectories');
    if (coll1) app.delete(coll1);
    const coll2 = app.findCollectionByNameOrId('srbai_evaluations');
    if (coll2) app.delete(coll2);
  }
);
