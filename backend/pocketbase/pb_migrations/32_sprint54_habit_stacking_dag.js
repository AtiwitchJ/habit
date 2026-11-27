/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 54: Algorithmic Habit Stacking & Contextual Trigger Mesh
// Reverse-Engineered & Advanced from:
// - James Clear (Atomic Habits): Directed Acyclic Graph (DAG) behavioral cascading
// - Dr. BJ Fogg (Tiny Habits): Kahn's topological ordering & Anchor-Behavior-Celebration (ABC)
// - Contextual Trigger Mesh: NFC, Wi-Fi SSID, device charging, and circadian sensory cues
// Collections:
// 1. habit_dag_chains (Behavioral DAG chain definitions, anchor roots, cascade counters)
// 2. habit_dag_edges (Directed edges connecting habits with Hebbian synaptic weights & delay latencies)
// 3. contextual_triggers (Environmental smart cues that prime nodes when situational friction is minimal)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. habit_dag_chains
    const chains = new Collection({
      type: 'base',
      name: 'habit_dag_chains',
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
        { type: 'text', name: 'description', required: false, max: 512 },
        { type: 'text', name: 'root_anchor_habit_id', required: true, max: 64 },
        { type: 'bool', name: 'is_active', required: true },
        { type: 'number', name: 'total_nodes', required: true, min: 1 },
        { type: 'number', name: 'total_cascades_completed', required: true, min: 0 },
        { type: 'number', name: 'synaptic_surge_multiplier', required: true, min: 1.0, max: 2.0 },
      ],
      indexes: ['CREATE INDEX idx_dag_chains_user ON habit_dag_chains (user, is_active)'],
    });
    app.save(chains);

    // 2. habit_dag_edges
    const edges = new Collection({
      type: 'base',
      name: 'habit_dag_edges',
      listRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      viewRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'chain',
          required: true,
          collectionId: chains.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'source_habit_id', required: true, max: 64 },
        { type: 'text', name: 'target_habit_id', required: true, max: 64 },
        { type: 'number', name: 'delay_minutes', required: true, min: 0, max: 240 },
        { type: 'number', name: 'synaptic_weight', required: true, min: 0, max: 1.0 },
        { type: 'text', name: 'transition_prompt', required: false, max: 256 },
      ],
      indexes: [
        'CREATE INDEX idx_dag_edges_chain ON habit_dag_edges (chain)',
        'CREATE INDEX idx_dag_edges_src_tgt ON habit_dag_edges (source_habit_id, target_habit_id)',
      ],
    });
    app.save(edges);

    // 3. contextual_triggers
    const triggers = new Collection({
      type: 'base',
      name: 'contextual_triggers',
      listRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      viewRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && chain.user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'chain',
          required: true,
          collectionId: chains.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'node_id', required: true, max: 64 },
        {
          type: 'select',
          name: 'trigger_type',
          required: true,
          maxSelect: 1,
          values: [
            'geo_arrival',
            'wifi_ssid',
            'device_charging',
            'circadian_slot',
            'nfc_tag',
            'time_window',
          ],
        },
        { type: 'text', name: 'trigger_value', required: true, max: 128 },
        { type: 'text', name: 'label', required: true, max: 128 },
        { type: 'bool', name: 'is_enabled', required: true },
        { type: 'date', name: 'last_triggered_at', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_triggers_chain ON contextual_triggers (chain, is_enabled)',
        'CREATE INDEX idx_triggers_type_val ON contextual_triggers (trigger_type, trigger_value)',
      ],
    });
    app.save(triggers);
  },
  (app) => {
    // Revert logic
    try {
      const triggers = app.findCollectionByNameOrId('contextual_triggers');
      if (triggers) app.delete(triggers);
    } catch (_) {}

    try {
      const edges = app.findCollectionByNameOrId('habit_dag_edges');
      if (edges) app.delete(edges);
    } catch (_) {}

    try {
      const chains = app.findCollectionByNameOrId('habit_dag_chains');
      if (chains) app.delete(chains);
    } catch (_) {}
  }
);
