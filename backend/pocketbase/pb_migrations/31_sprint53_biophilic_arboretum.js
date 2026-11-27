/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 53: Biophilic Habit Arboretum & Living Arboreal Commitment Engine
// Reverse-Engineered & Advanced from:
// - Forest (Seekrtech): Gamified arbor visual commitment, loss aversion refactored to Zero-Shame Restorative Soil
// - Flora: Shared focus planting & communal mycorrhizal root protection
// - Treecard & Ecosia: Real-world verified carbon offset vouchers ($kg CO2$) & Reforestation Partner Audits
// Collections:
// 1. arboretum_groves (Biophilic garden sanctuaries, biomes, and circadian atmospheres)
// 2. arboreal_trees (Individual living trees, 6-tier growth stages, leaf count, health index)
// 3. carbon_offset_vouchers (Cryptographically verified reforestation vouchers)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. arboretum_groves
    const groves = new Collection({
      type: 'base',
      name: 'arboretum_groves',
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
        { type: 'text', name: 'name', required: true, max: 128 },
        { type: 'text', name: 'thai_name', required: true, max: 128 },
        {
          type: 'select',
          name: 'biome_type',
          required: true,
          maxSelect: 1,
          values: [
            'temperate_forest',
            'zen_water_garden',
            'alpine_pines',
            'bamboo_grove',
            'sacred_redwoods',
          ],
        },
        { type: 'number', name: 'canopy_density', required: true, min: 0, max: 1.0 },
        { type: 'number', name: 'total_carbon_offset_kg', required: true, min: 0 },
        { type: 'text', name: 'circadian_override', required: false, max: 64 },
      ],
      indexes: ['CREATE INDEX idx_groves_user ON arboretum_groves (user)'],
    });
    app.save(groves);

    // 2. arboreal_trees
    const trees = new Collection({
      type: 'base',
      name: 'arboreal_trees',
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
        { type: 'text', name: 'grove_id', required: true, max: 64 },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'species_id', required: true, max: 64 },
        { type: 'text', name: 'species_name', required: true, max: 128 },
        {
          type: 'select',
          name: 'stage',
          required: true,
          maxSelect: 1,
          values: [
            'seed',
            'sprout',
            'sapling',
            'mature',
            'ancient_tree',
            'sacred_blossom',
            'withered',
            'composted',
          ],
        },
        { type: 'number', name: 'prana_invested', required: true, min: 0 },
        { type: 'number', name: 'health_index', required: true, min: 0, max: 100 },
        { type: 'number', name: 'leaf_count', required: true, min: 0 },
        { type: 'bool', name: 'wither_protected', required: false },
        { type: 'date', name: 'planted_at', required: true },
        { type: 'date', name: 'matured_at', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_trees_user_grove ON arboreal_trees (user, grove_id)',
        'CREATE INDEX idx_trees_stage ON arboreal_trees (stage)',
      ],
    });
    app.save(trees);

    // 3. carbon_offset_vouchers
    const vouchers = new Collection({
      type: 'base',
      name: 'carbon_offset_vouchers',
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
        { type: 'text', name: 'voucher_code', required: true, max: 64 },
        { type: 'text', name: 'tree_id', required: true, max: 64 },
        { type: 'text', name: 'species_id', required: true, max: 64 },
        { type: 'number', name: 'kg_co2_offset', required: true, min: 0 },
        { type: 'text', name: 'partner_name', required: true, max: 256 },
        {
          type: 'select',
          name: 'verified_status',
          required: true,
          maxSelect: 1,
          values: ['issued', 'pledged', 'retired'],
        },
        { type: 'text', name: 'verification_hash', required: true, max: 128 },
        { type: 'date', name: 'issued_at', required: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_vouchers_code ON carbon_offset_vouchers (voucher_code)',
        'CREATE INDEX idx_vouchers_user ON carbon_offset_vouchers (user)',
      ],
    });
    app.save(vouchers);
  },
  (app) => {
    try {
      const v = app.findCollectionByNameOrId('carbon_offset_vouchers');
      app.delete(v);
    } catch (_) {}
    try {
      const t = app.findCollectionByNameOrId('arboreal_trees');
      app.delete(t);
    } catch (_) {}
    try {
      const g = app.findCollectionByNameOrId('arboretum_groves');
      app.delete(g);
    } catch (_) {}
  }
);
