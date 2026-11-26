/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 29: Biophilic Focus Arboretum & Arboreal Commitment Engine:
// 1. planted_trees: Individual planted trees, growth stages, session outcomes, and biochar transmutation status.
// 2. user_arboretum_profiles: Lifetime sunshine seed balance, forest statistics, real-world tree sponsorships, and biochar charges.
// 3. mycorrhizal_glades: Real-time cooperative focus rooms, mycorrhizal root network synergy, and shared sanctuary shields.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. planted_trees
    const plantedTrees = new Collection({
      type: 'base',
      name: 'planted_trees',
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
        { type: 'text', name: 'habit_id', required: true },
        { type: 'text', name: 'species_id', required: true },
        {
          type: 'select',
          name: 'tier',
          required: true,
          maxSelect: 1,
          values: ['common', 'rare', 'epic', 'legendary'],
        },
        { type: 'number', name: 'target_minutes', required: true, min: 1 },
        { type: 'number', name: 'elapsed_minutes', required: true, min: 0 },
        {
          type: 'select',
          name: 'stage',
          required: true,
          maxSelect: 1,
          values: ['sprout', 'sapling', 'blossom', 'mature', 'withered', 'composted'],
        },
        { type: 'bool', name: 'is_mature', required: false },
        { type: 'bool', name: 'is_withered', required: false },
        { type: 'bool', name: 'is_composted', required: false },
        { type: 'number', name: 'seeds_earned', required: true, min: 0 },
        { type: 'text', name: 'planted_at', required: true },
        { type: 'text', name: 'finished_at', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_planted_trees_user_stage ON planted_trees (user, stage)',
        'CREATE INDEX idx_planted_trees_habit ON planted_trees (habit_id)',
      ],
    });
    app.save(plantedTrees);

    // 2. user_arboretum_profiles
    const arboretumProfiles = new Collection({
      type: 'base',
      name: 'user_arboretum_profiles',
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
        { type: 'number', name: 'total_sunshine_seeds', required: true, min: 0 },
        { type: 'number', name: 'total_mature_trees', required: true, min: 0 },
        { type: 'number', name: 'total_withered_trees', required: true, min: 0 },
        { type: 'number', name: 'real_trees_funded', required: true, min: 0 },
        { type: 'number', name: 'biochar_charges', required: true, min: 0 },
        { type: 'number', name: 'canopy_health_score', required: true, min: 0, max: 100 },
        { type: 'number', name: 'shannon_biodiversity_index', required: true, min: 0 },
        { type: 'json', name: 'unlocked_species', required: true },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_arboretum_profile_user ON user_arboretum_profiles (user)'],
    });
    app.save(arboretumProfiles);

    // 3. mycorrhizal_glades
    const mycorrhizalGlades = new Collection({
      type: 'base',
      name: 'mycorrhizal_glades',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { type: 'text', name: 'guild_id', required: false },
        { type: 'text', name: 'name', required: true },
        { type: 'json', name: 'active_planters', required: true },
        {
          type: 'select',
          name: 'canopy_aura',
          required: true,
          maxSelect: 1,
          values: ['dormant', 'sprouting', 'harmonized', 'ancient_grove'],
        },
        { type: 'number', name: 'root_synergy_bonus_pct', required: true, min: 0, max: 50 },
        { type: 'bool', name: 'has_sanctuary_shield', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_mycorrhizal_glades_guild ON mycorrhizal_glades (guild_id)'],
    });
    app.save(mycorrhizalGlades);
  },
  (app) => {
    try {
      const glades = app.findCollectionByNameOrId('mycorrhizal_glades');
      app.delete(glades);
    } catch {}

    try {
      const profiles = app.findCollectionByNameOrId('user_arboretum_profiles');
      app.delete(profiles);
    } catch {}

    try {
      const trees = app.findCollectionByNameOrId('planted_trees');
      app.delete(trees);
    } catch {}
  }
);
