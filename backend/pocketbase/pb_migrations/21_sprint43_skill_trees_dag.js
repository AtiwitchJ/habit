/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 43: Habit Skill Trees, Prerequisite DAG Dependency Graphs & Synergistic Set Buffs
// Grounded in: Directed Acyclic Graph (DAG) Kahn Topological Sort, Charles Duhigg Keystone Habits, RPG Talent Systems (Path of Exile, WoW), Duolingo Learning Paths
// Collections:
// 1. skill_trees (Constellation metadata, category, root node, theme colors)
// 2. tree_nodes (Nodes in constellation, tiers, positions, unlock thresholds, perks)
// 3. node_prerequisites (Directed edges in DAG with required mastery score)
// 4. user_node_progress (User progress, streaks, habit strength, mastery timestamps)
// 5. synergy_buffs (Synergistic sets, required node sets, XP/Gold/Prana multipliers)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const skillTrees = new Collection({
      type: 'base',
      name: 'skill_trees',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { type: 'text', name: 'title', required: true, max: 128 },
        { type: 'text', name: 'slug', required: true, max: 64 },
        { type: 'text', name: 'category', required: true, max: 32 },
        { type: 'text', name: 'description', required: false, max: 512 },
        { type: 'text', name: 'icon', required: true, max: 16 },
        { type: 'text', name: 'color_primary', required: true, max: 32 },
        { type: 'text', name: 'color_glow', required: true, max: 64 },
        { type: 'text', name: 'root_node_id', required: false, max: 64 },
        { type: 'number', name: 'version', required: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_skill_trees_slug ON skill_trees (slug)',
        'CREATE INDEX idx_skill_trees_category ON skill_trees (category)',
      ],
    });

    const treeNodes = new Collection({
      type: 'base',
      name: 'tree_nodes',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        {
          type: 'relation',
          name: 'tree',
          required: true,
          collectionId: skillTrees.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'node_id', required: true, max: 64 },
        { type: 'text', name: 'name', required: true, max: 128 },
        { type: 'text', name: 'tagline', required: false, max: 256 },
        { type: 'text', name: 'icon', required: true, max: 16 },
        { type: 'text', name: 'tier', required: true, max: 32 }, // keystone, major, minor, mastery
        { type: 'number', name: 'pos_x', required: true },
        { type: 'number', name: 'pos_y', required: true },
        { type: 'number', name: 'min_habit_strength', required: true },
        { type: 'number', name: 'min_streak_days', required: true },
        { type: 'number', name: 'xp_reward_on_unlock', required: true },
        { type: 'number', name: 'prana_reward_on_mastery', required: true },
        { type: 'text', name: 'passive_perk_description', required: false, max: 512 },
      ],
      indexes: [
        'CREATE INDEX idx_tree_nodes_tree_node ON tree_nodes (tree, node_id)',
        'CREATE INDEX idx_tree_nodes_tier ON tree_nodes (tier)',
      ],
    });

    const userNodeProgress = new Collection({
      type: 'base',
      name: 'user_node_progress',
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
        { type: 'text', name: 'tree_id', required: true, max: 64 },
        { type: 'text', name: 'node_id', required: true, max: 64 },
        { type: 'text', name: 'status', required: true, max: 32 }, // locked, available, in_progress, mastered
        { type: 'number', name: 'current_streak', required: true },
        { type: 'number', name: 'current_habit_strength', required: true },
        { type: 'number', name: 'recent_30d_completion_rate', required: true },
        { type: 'number', name: 'current_mastery_score', required: true },
        { type: 'text', name: 'unlocked_at', required: false, max: 32 },
        { type: 'text', name: 'mastered_at', required: false, max: 32 },
        { type: 'number', name: 'times_mastered', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_user_node_progress_user_tree ON user_node_progress (user, tree_id, node_id)',
        'CREATE INDEX idx_user_node_progress_status ON user_node_progress (user, status)',
      ],
    });

    const synergyBuffs = new Collection({
      type: 'base',
      name: 'synergy_buffs',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        {
          type: 'relation',
          name: 'tree',
          required: true,
          collectionId: skillTrees.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'synergy_id', required: true, max: 64 },
        { type: 'text', name: 'name', required: true, max: 128 },
        { type: 'text', name: 'description', required: false, max: 512 },
        { type: 'text', name: 'icon', required: true, max: 16 },
        { type: 'json', name: 'required_node_ids', required: true },
        { type: 'number', name: 'xp_multiplier_bonus', required: true },
        { type: 'number', name: 'gold_multiplier_bonus', required: true },
        { type: 'number', name: 'prana_tick_bonus', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_synergy_buffs_tree ON synergy_buffs (tree)',
      ],
    });

    app.save(skillTrees);
    app.save(treeNodes);
    app.save(userNodeProgress);
    app.save(synergyBuffs);
  },
  (app) => {
    const synergyBuffs = app.findCollectionByNameOrId('synergy_buffs');
    if (synergyBuffs) app.delete(synergyBuffs);

    const userNodeProgress = app.findCollectionByNameOrId('user_node_progress');
    if (userNodeProgress) app.delete(userNodeProgress);

    const treeNodes = app.findCollectionByNameOrId('tree_nodes');
    if (treeNodes) app.delete(treeNodes);

    const skillTrees = app.findCollectionByNameOrId('skill_trees');
    if (skillTrees) app.delete(skillTrees);
  }
);
