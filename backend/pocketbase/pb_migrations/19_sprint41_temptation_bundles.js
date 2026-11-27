/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 41: Temptation Bundling & Hedonic Escrow Lockbox Engine
// Grounded in: Prof. Katherine Milkman (Wharton), George Ainslie (Hyperbolic Discounting), BJ Fogg
// Collections:
// 1. temptation_bundles (Coupled effortful anchor habit & hedonic indulgence vault)
// 2. escrow_ledgers (Time-decayed guilt-free indulgence minute bank with half-life decay)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const temptationBundles = new Collection({
      type: 'base',
      name: 'temptation_bundles',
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
        { type: 'text', name: 'indulgence_title', required: true, max: 256 },
        { type: 'text', name: 'category', required: true, max: 32 },
        { type: 'text', name: 'coupling_mode', required: true, max: 32 },
        { type: 'number', name: 'friction_level', required: true },
        { type: 'number', name: 'potency_score', required: true },
        { type: 'number', name: 'aversion_factor', required: true },
        { type: 'number', name: 'minutes_reward_per_session', required: true },
        { type: 'bool', name: 'active', required: true },
        { type: 'number', name: 'satiation_count', required: true },
        { type: 'number', name: 'total_minutes_unlocked', required: true },
        { type: 'text', name: 'last_redeemed_at', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_temptation_bundles_user_habit ON temptation_bundles (user, habit_id)',
        'CREATE INDEX idx_temptation_bundles_category ON temptation_bundles (user, category)',
      ],
    });

    const escrowLedgers = new Collection({
      type: 'base',
      name: 'escrow_ledgers',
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
        { type: 'text', name: 'bundle_id', required: true, max: 64 },
        { type: 'number', name: 'balance_minutes', required: true },
        { type: 'number', name: 'total_earned_minutes', required: true },
        { type: 'number', name: 'total_consumed_minutes', required: true },
        { type: 'text', name: 'last_decayed_at', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_escrow_ledgers_user_bundle ON escrow_ledgers (user, bundle_id)',
      ],
    });

    app.save(temptationBundles);
    app.save(escrowLedgers);
  },
  (app) => {
    try {
      const escrowLedgers = app.findCollectionByNameOrId('escrow_ledgers');
      app.delete(escrowLedgers);
    } catch {}
    try {
      const temptationBundles = app.findCollectionByNameOrId('temptation_bundles');
      app.delete(temptationBundles);
    } catch {}
  }
);
