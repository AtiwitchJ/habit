/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 63: Contextual Friction Inversion, Sludge Eradication & Choice Architecture Saliency Lattice
// Grounded in:
// - B.J. Fogg Behavior Model (B = MAP Action Line Optimization, Ability = Reciprocal of Friction)
// - Nobel Laureate Richard Thaler & Cass Sunstein (Nudge Theory & Sludge Audits)
// - James Clear Atomic Habits (3rd Law: Make it Easy via 20-Second Micro-Gate / Inverted 3rd Law: Make it Hard via Deliberate Sludge)
// Collections:
// 1. friction_audits (Environmental resistance evaluations, steps count, cognitive ambiguity & action probabilities)
// 2. habit_launchpads (Sub-20s micro-entry gates, pre-staged cues & rapid ignition trackers)
// 3. sludge_barriers (Deliberate delay gates, mindful passphrase airlocks & distraction siphons)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. friction_audits
    const frictionAudits = new Collection({
      type: 'base',
      name: 'friction_audits',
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
        { type: 'number', name: 'friction_index', required: true, min: 0.1, max: 5.0 },
        {
          type: 'select',
          name: 'tier',
          required: true,
          maxSelect: 1,
          values: ['frictionless_flow', 'moderate_drag', 'high_resistance', 'severe_sludge'],
        },
        { type: 'number', name: 'steps_count', required: true, min: 1, max: 10 },
        { type: 'number', name: 'action_probability', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'projected_probability', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'reduction_percentage', required: true, min: 0, max: 100 },
        { type: 'text', name: 'suggested_entry_gate', required: false, max: 255 },
        { type: 'text', name: 'evaluated_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_friction_audits_user ON friction_audits (user)',
        'CREATE INDEX idx_friction_audits_habit ON friction_audits (habit_id)',
        'CREATE INDEX idx_friction_audits_tier ON friction_audits (tier)',
      ],
    });
    app.save(frictionAudits);

    // 2. habit_launchpads
    const habitLaunchpads = new Collection({
      type: 'base',
      name: 'habit_launchpads',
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
        { type: 'text', name: 'launchpad_title', required: true, max: 128 },
        { type: 'text', name: 'sub_twenty_second_gate', required: true, max: 255 },
        { type: 'json', name: 'pre_staged_cues', required: false },
        { type: 'number', name: 'original_friction_index', required: true, min: 0.1, max: 5.0 },
        { type: 'number', name: 'optimized_friction_index', required: true, min: 0.1, max: 5.0 },
        { type: 'bool', name: 'is_active', required: true },
        { type: 'number', name: 'launches_count', required: true, min: 0 },
        { type: 'text', name: 'last_launched_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_launchpads_user ON habit_launchpads (user)',
        'CREATE INDEX idx_launchpads_habit ON habit_launchpads (habit_id)',
        'CREATE INDEX idx_launchpads_active ON habit_launchpads (is_active)',
      ],
    });
    app.save(habitLaunchpads);

    // 3. sludge_barriers
    const sludgeBarriers = new Collection({
      type: 'base',
      name: 'sludge_barriers',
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
        { type: 'text', name: 'target_vice', required: true, max: 128 },
        {
          type: 'select',
          name: 'barrier_type',
          required: true,
          maxSelect: 1,
          values: ['time_lock_delay', 'friction_passphrase', 'choice_architecture_redirect', 'greyscale_desaturation'],
        },
        { type: 'number', name: 'delay_seconds', required: true, min: 0, max: 300 },
        { type: 'text', name: 'mindful_passphrase', required: false, max: 255 },
        { type: 'text', name: 'redirect_launchpad_id', required: false, max: 64 },
        { type: 'text', name: 'redirect_habit_name', required: false, max: 128 },
        { type: 'bool', name: 'is_active', required: true },
        { type: 'number', name: 'interceptions_count', required: true, min: 0 },
        { type: 'number', name: 'impulses_defused_count', required: true, min: 0 },
        { type: 'text', name: 'last_intercepted_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_sludge_user ON sludge_barriers (user)',
        'CREATE INDEX idx_sludge_type ON sludge_barriers (barrier_type)',
        'CREATE INDEX idx_sludge_active ON sludge_barriers (is_active)',
      ],
    });
    app.save(sludgeBarriers);
  },
  (app) => {
    try {
      const sludgeBarriers = app.findCollectionByNameOrId('sludge_barriers');
      app.delete(sludgeBarriers);
    } catch {}

    try {
      const habitLaunchpads = app.findCollectionByNameOrId('habit_launchpads');
      app.delete(habitLaunchpads);
    } catch {}

    try {
      const frictionAudits = app.findCollectionByNameOrId('friction_audits');
      app.delete(frictionAudits);
    } catch {}
  }
);
