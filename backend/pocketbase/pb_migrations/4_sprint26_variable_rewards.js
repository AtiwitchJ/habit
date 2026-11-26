/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 26: Variable Ratio Reinforcement & Phoenix Streak Transmutation Architecture:
// 1. player_mystery_inventory: Stores mystery loot items, potions, shield shards, and celestial relics.
// 2. phoenix_crucible_ledgers: Stores user shard balances, total forged stats, and active rebound buffs.
// 3. persistence_monuments: Permanent cryptographic monuments commemorating shattered streaks.
// Also registers synced entity aliases in the `records` collection.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. player_mystery_inventory
    const inventory = new Collection({
      type: 'base',
      name: 'player_mystery_inventory',
      listRule: 'user = @request.auth.id',
      viewRule: 'user = @request.auth.id',
      createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
      updateRule: 'user = @request.auth.id && @request.body.user:isset = false',
      deleteRule: 'user = @request.auth.id',
      fields: [
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'select', name: 'item_type', required: true, maxSelect: 1, values: ['bonus_xp', 'xp_boost_potion', 'shield_shard', 'relic', 'celestial_relic', 'gold_cache'] },
        { type: 'text', name: 'item_id', required: true, max: 64 },
        { type: 'text', name: 'name', required: true, max: 128 },
        { type: 'text', name: 'description', required: false, max: 500 },
        { type: 'select', name: 'rarity', required: true, maxSelect: 1, values: ['common', 'uncommon', 'rare', 'legendary'] },
        { type: 'number', name: 'quantity', required: true, min: 1 },
        { type: 'json', name: 'properties', required: false, maxSize: 50000 },
        { type: 'bool', name: 'is_equipped', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_pmi_user ON player_mystery_inventory (user)',
        'CREATE INDEX idx_pmi_user_item ON player_mystery_inventory (user, item_id)',
      ],
    });
    app.save(inventory);

    // 2. phoenix_crucible_ledgers
    const crucible = new Collection({
      type: 'base',
      name: 'phoenix_crucible_ledgers',
      listRule: 'user = @request.auth.id',
      viewRule: 'user = @request.auth.id',
      createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
      updateRule: 'user = @request.auth.id && @request.body.user:isset = false',
      deleteRule: 'user = @request.auth.id',
      fields: [
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'number', name: 'total_shards_forged', required: false, min: 0 },
        { type: 'number', name: 'current_shards', required: false, min: 0 },
        { type: 'number', name: 'monuments_count', required: false, min: 0 },
        { type: 'json', name: 'active_rebound_buffs', required: false, maxSize: 50000 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_pcl_user ON phoenix_crucible_ledgers (user)',
      ],
    });
    app.save(crucible);

    // 3. persistence_monuments
    const monuments = new Collection({
      type: 'base',
      name: 'persistence_monuments',
      listRule: 'user = @request.auth.id',
      viewRule: 'user = @request.auth.id',
      createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
      updateRule: 'user = @request.auth.id && @request.body.user:isset = false',
      deleteRule: 'user = @request.auth.id',
      fields: [
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'habit_title', required: true, max: 256 },
        { type: 'number', name: 'streak_length', required: true, min: 0 },
        { type: 'text', name: 'start_date', required: true, max: 32 },
        { type: 'text', name: 'end_date', required: true, max: 32 },
        { type: 'number', name: 'total_checkins', required: true, min: 0 },
        { type: 'number', name: 'shards_awarded', required: true, min: 0 },
        { type: 'text', name: 'epitaph', required: true, max: 1000 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_pm_user ON persistence_monuments (user)',
        'CREATE INDEX idx_pm_user_habit ON persistence_monuments (user, habit_id)',
      ],
    });
    app.save(monuments);

    // Expand records collection entity values for local-first sync
    try {
      const records = app.findCollectionByNameOrId('records');
      if (records && records.fields) {
        const entityField = records.fields.getByName('entity');
        if (entityField) {
          entityField.values = [
            'habits',
            'habit_logs',
            'tasks',
            'rewards',
            'player_mystery_inventory',
            'phoenix_crucible_ledgers',
            'persistence_monuments',
          ];
          app.save(records);
        }
      }
    } catch (_) {}
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('persistence_monuments'));
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('phoenix_crucible_ledgers'));
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('player_mystery_inventory'));
    } catch (_) {}
    try {
      const records = app.findCollectionByNameOrId('records');
      if (records && records.fields) {
        const entityField = records.fields.getByName('entity');
        if (entityField) {
          entityField.values = ['habits', 'habit_logs', 'tasks', 'rewards'];
          app.save(records);
        }
      }
    } catch (_) {}
  },
);
