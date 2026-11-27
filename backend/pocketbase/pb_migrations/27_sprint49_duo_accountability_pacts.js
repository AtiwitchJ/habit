/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 49: Symbiotic Duo Pacts, Mutual Rescue & Ghosting-Resilient Peer Accountability
// Grounded in: Duolingo Friends Quest & Shared Streaks (Duo Streak), Finch Tree Town (Non-Toxic Empathy Signals),
// and HabitShare / Beeminder Peer Accountability Benchmarks.
// Collections:
// 1. duo_pacts (Stores mutual pact contracts, topologies, joint streak, resonance multipliers, and rescue banks)
// 2. duo_empathy_vibrations (Stores asynchronous non-toxic micro-interactions: Fist Bump, Warm Hug, Shield Gift, etc.)
// 3. duo_rescues (Audit ledger for Guardian Angel Mutual Rescues preventing streak breaks without shaming)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const duoPacts = new Collection({
      type: 'base',
      name: 'duo_pacts',
      listRule: '@request.auth.id != "" && (partner_a = @request.auth.id || partner_b = @request.auth.id)',
      viewRule: '@request.auth.id != "" && (partner_a = @request.auth.id || partner_b = @request.auth.id)',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && (partner_a = @request.auth.id || partner_b = @request.auth.id)',
      deleteRule: '@request.auth.id != "" && partner_a = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'partner_a',
          required: true,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'partner_b',
          required: false,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { type: 'text', name: 'pact_code', required: true, max: 32 },
        { type: 'text', name: 'topology', required: true, max: 32 },
        { type: 'text', name: 'status', required: true, max: 32 },
        { type: 'text', name: 'habit_a_id', required: false, max: 64 },
        { type: 'text', name: 'habit_b_id', required: false, max: 64 },
        { type: 'number', name: 'joint_streak', required: true },
        { type: 'number', name: 'best_joint_streak', required: true },
        { type: 'number', name: 'rescue_tokens_bank', required: true },
        { type: 'number', name: 'resonance_multiplier', required: true },
        { type: 'number', name: 'total_rescues_performed', required: true },
        { type: 'number', name: 'ghosting_days_count', required: true },
        { type: 'text', name: 'last_joint_date', required: false, max: 16 },
        { type: 'text', name: 'heroic_solo_badge', required: false, max: 128 },
        { type: 'text', name: 'heroic_solo_transitioned_at', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_duo_pacts_partner_a ON duo_pacts (partner_a)',
        'CREATE INDEX idx_duo_pacts_partner_b ON duo_pacts (partner_b)',
        'CREATE UNIQUE INDEX idx_duo_pacts_code ON duo_pacts (pact_code)',
        'CREATE INDEX idx_duo_pacts_status ON duo_pacts (status)',
      ],
    });

    const duoEmpathyVibrations = new Collection({
      type: 'base',
      name: 'duo_empathy_vibrations',
      listRule: '@request.auth.id != "" && (sender = @request.auth.id || receiver = @request.auth.id)',
      viewRule: '@request.auth.id != "" && (sender = @request.auth.id || receiver = @request.auth.id)',
      createRule: '@request.auth.id != "" && sender = @request.auth.id',
      updateRule: '@request.auth.id != "" && receiver = @request.auth.id',
      deleteRule: '@request.auth.id != "" && sender = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'pact',
          required: true,
          collectionId: duoPacts.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'sender',
          required: true,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'receiver',
          required: true,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { type: 'text', name: 'vibe_type', required: true, max: 32 },
        { type: 'number', name: 'prana_bonus', required: true },
        { type: 'text', name: 'message_tag', required: false, max: 200 },
        { type: 'bool', name: 'acknowledged', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_duo_vibes_pact ON duo_empathy_vibrations (pact)',
        'CREATE INDEX idx_duo_vibes_receiver ON duo_empathy_vibrations (receiver, acknowledged)',
      ],
    });

    const duoRescues = new Collection({
      type: 'base',
      name: 'duo_rescues',
      listRule: '@request.auth.id != "" && (rescuer = @request.auth.id || rescued_partner = @request.auth.id)',
      viewRule: '@request.auth.id != "" && (rescuer = @request.auth.id || rescued_partner = @request.auth.id)',
      createRule: '@request.auth.id != "" && rescuer = @request.auth.id',
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          type: 'relation',
          name: 'pact',
          required: true,
          collectionId: duoPacts.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'rescuer',
          required: true,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'rescued_partner',
          required: true,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { type: 'text', name: 'target_date', required: true, max: 16 },
        { type: 'number', name: 'token_cost', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_duo_rescues_pact ON duo_rescues (pact)',
        'CREATE INDEX idx_duo_rescues_rescued ON duo_rescues (rescued_partner, target_date)',
      ],
    });

    app.save(duoPacts);
    app.save(duoEmpathyVibrations);
    app.save(duoRescues);
  },
  (app) => {
    try {
      const duoRescues = app.findCollectionByNameOrId('duo_rescues');
      if (duoRescues) app.delete(duoRescues);
    } catch (_) {}

    try {
      const duoVibes = app.findCollectionByNameOrId('duo_empathy_vibrations');
      if (duoVibes) app.delete(duoVibes);
    } catch (_) {}

    try {
      const duoPacts = app.findCollectionByNameOrId('duo_pacts');
      if (duoPacts) app.delete(duoPacts);
    } catch (_) {}
  }
);
