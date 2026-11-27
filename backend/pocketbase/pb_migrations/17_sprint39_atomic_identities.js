/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 39: Identity-Based Habit Architecture, Evidential Voting Ledger & Psychological Automaticity Curve
// Inspired by Atoms by James Clear, Dr. Phillippa Lally (UCL), & WOOP (Prof. Gabriele Oettingen)
// Collections:
// 1. identities (Aspirational identities, elemental aspects, mantras, target votes, and WOOP contingency plans)
// 2. identity_votes (Auditable evidence ledger of habit actions cast as votes towards specific identities)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const identities = new Collection({
      type: 'base',
      name: 'identities',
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
        { type: 'text', name: 'aspect', required: true, max: 16 },
        { type: 'text', name: 'icon', required: true, max: 32 },
        { type: 'text', name: 'mantra', required: true, max: 256 },
        { type: 'text', name: 'color', required: true, max: 32 },
        { type: 'json', name: 'habit_ids', required: false, maxSize: 20000 },
        { type: 'number', name: 'target_votes_per_week', required: true },
        { type: 'text', name: 'woop_wish', required: false, max: 256 },
        { type: 'text', name: 'woop_outcome', required: false, max: 256 },
        { type: 'text', name: 'woop_obstacle', required: false, max: 256 },
        { type: 'text', name: 'woop_plan', required: false, max: 512 },
      ],
      indexes: [
        'CREATE INDEX idx_identities_user_aspect ON identities (user, aspect)',
      ],
    });

    const identityVotes = new Collection({
      type: 'base',
      name: 'identity_votes',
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
        { type: 'text', name: 'identity_id', required: true, max: 64 },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'habit_name', required: true, max: 128 },
        { type: 'text', name: 'logical_date', required: true, max: 10 },
        { type: 'number', name: 'vote_weight', required: true },
        { type: 'text', name: 'note', required: false, max: 500 },
        { type: 'text', name: 'timestamp', required: false, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_identity_votes_user_identity ON identity_votes (user, identity_id)',
        'CREATE INDEX idx_identity_votes_date ON identity_votes (user, logical_date)',
      ],
    });

    app.save(identities);
    app.save(identityVotes);
  },
  (app) => {
    try {
      const identityVotes = app.findCollectionByNameOrId('identity_votes');
      app.delete(identityVotes);
    } catch {}
    try {
      const identities = app.findCollectionByNameOrId('identities');
      app.delete(identities);
    } catch {}
  }
);
