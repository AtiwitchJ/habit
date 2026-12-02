/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 72: Self-Determination Theory (SDT) & Autonomous Volition Engine
// The "Deci & Ryan Self-Regulation Continuum, Relative Autonomy Index (RAI), Introjected Guilt Neutralizer & Basic Psychological Needs (BPNT) Triad Dynamo"
//
// Grounded in:
// - Edward L. Deci & Richard M. Ryan (2000, 2017): Self-Determination Theory & Organismic Integration Theory (OIT).
// - Basic Psychological Needs Theory (BPNT): Autonomy, Competence, Relatedness.
// - Non-Coercive Autonomous Scaffolding & Introjected Guilt Neutralization.
//
// Collections:
// 1. habit_autonomy_profiles (Tracks RAI, continuum scores, tier, and internalization ladder stage)
// 2. basic_needs_evaluations (Tracks Autonomy-Competence-Relatedness satisfaction)
// 3. guilt_neutralization_logs (Logs neutralized toxic shoulds and autonomous reframing)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. habit_autonomy_profiles
    const autonomyProfiles = new Collection({
      type: 'base',
      name: 'habit_autonomy_profiles',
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
        { type: 'number', name: 'raw_rai', required: true, min: -6.0, max: 6.0 },
        { type: 'number', name: 'normalized_rai', required: true, min: -1.0, max: 1.0 },
        {
          type: 'select',
          name: 'autonomy_tier',
          required: true,
          maxSelect: 1,
          values: ['coerced', 'ambivalent', 'autonomous', 'integrated'],
        },
        {
          type: 'select',
          name: 'dominant_regulation',
          required: true,
          maxSelect: 1,
          values: ['amotivation', 'external', 'introjected', 'identified', 'integrated', 'intrinsic'],
        },
        { type: 'number', name: 'volitional_resilience_index', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'ladder_stage', required: true, min: 1, max: 5 },
        { type: 'text', name: 'core_personal_value', required: false, max: 256 },
        { type: 'json', name: 'scores_breakdown', required: false },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_autonomy_user_habit ON habit_autonomy_profiles (user, habit_id)',
      ],
    });
    app.save(autonomyProfiles);

    // 2. basic_needs_evaluations
    const basicNeeds = new Collection({
      type: 'base',
      name: 'basic_needs_evaluations',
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
        { type: 'number', name: 'autonomy_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'competence_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'relatedness_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'satisfaction_score', required: true, min: 0.0, max: 1.0 },
        { type: 'text', name: 'lowest_need', required: true, max: 32 },
        { type: 'bool', name: 'is_thriving', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_basic_needs_user ON basic_needs_evaluations (user)',
      ],
    });
    app.save(basicNeeds);

    // 3. guilt_neutralization_logs
    const guiltLogs = new Collection({
      type: 'base',
      name: 'guilt_neutralization_logs',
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
        { type: 'text', name: 'habit_id', required: false, max: 64 },
        { type: 'text', name: 'detected_guilt_type', required: true, max: 32 },
        { type: 'text', name: 'original_statement', required: true, max: 1024 },
        { type: 'text', name: 'autonomous_reframe', required: true, max: 1024 },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
      ],
      indexes: [
        'CREATE INDEX idx_guilt_user ON guilt_neutralization_logs (user)',
      ],
    });
    app.save(guiltLogs);
  },
  (app) => {
    try {
      const p = app.findCollectionByNameOrId('habit_autonomy_profiles');
      if (p) app.delete(p);
      const b = app.findCollectionByNameOrId('basic_needs_evaluations');
      if (b) app.delete(b);
      const g = app.findCollectionByNameOrId('guilt_neutralization_logs');
      if (g) app.delete(g);
    } catch (_) {}
  }
);
