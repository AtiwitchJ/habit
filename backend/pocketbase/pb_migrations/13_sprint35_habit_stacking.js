/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 35: Synaptic Habit Stacking, Anchor Event Triggers & Behavioral Domino Engine
// 1. synaptic_edges: Direct associative links between Anchor events/habits and downstream target habits.
// 2. synaptic_events: Audit log of domino triggers, resonance completions, Hebbian adjustments, and 2-minute bridges.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. synaptic_edges
    const synapticEdges = new Collection({
      type: 'base',
      name: 'synaptic_edges',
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
        {
          type: 'select',
          name: 'anchor_type',
          required: true,
          maxSelect: 1,
          values: ['habit', 'situational', 'biometric_sensor'],
        },
        { type: 'text', name: 'anchor_id', required: true },
        { type: 'text', name: 'anchor_label', required: true },
        { type: 'text', name: 'anchor_icon', required: false },
        { type: 'text', name: 'target_habit_id', required: true },
        { type: 'text', name: 'target_habit_title', required: true },
        { type: 'text', name: 'target_habit_icon', required: false },
        { type: 'number', name: 'latency_window_minutes', required: true },
        { type: 'number', name: 'momentum_multiplier', required: true },
        { type: 'number', name: 'synaptic_strength', required: true },
        {
          type: 'select',
          name: 'automaticity_stage',
          required: true,
          maxSelect: 1,
          values: ['unpaired', 'fragile_synapse', 'reinforced_pathway', 'myelinated_reflex'],
        },
        { type: 'number', name: 'total_trigger_count', required: true },
        { type: 'number', name: 'successful_resonance_count', required: true },
        { type: 'text', name: 'last_triggered_at', required: false },
        { type: 'text', name: 'last_resonated_at', required: false },
        { type: 'bool', name: 'active', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_synaptic_edges_user ON synaptic_edges (user)',
        'CREATE INDEX idx_synaptic_edges_anchor ON synaptic_edges (anchor_id)',
        'CREATE INDEX idx_synaptic_edges_target ON synaptic_edges (target_habit_id)',
        'CREATE INDEX idx_synaptic_edges_stage ON synaptic_edges (automaticity_stage)',
      ],
    });
    app.save(synapticEdges);

    // 2. synaptic_events
    const synapticEvents = new Collection({
      type: 'base',
      name: 'synaptic_events',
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
        {
          type: 'relation',
          name: 'edge',
          required: false,
          collectionId: synapticEdges.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'select',
          name: 'event_type',
          required: true,
          maxSelect: 1,
          values: ['trigger', 'resonant_completion', 'overrun_decay', 'bridge_completion'],
        },
        { type: 'text', name: 'target_habit_id', required: true },
        { type: 'number', name: 'latency_minutes', required: true },
        { type: 'number', name: 'multiplier_awarded', required: true },
        { type: 'number', name: 'bonus_xp', required: true },
        { type: 'number', name: 'bonus_gold', required: true },
        { type: 'number', name: 'strength_before', required: true },
        { type: 'number', name: 'strength_after', required: true },
        { type: 'text', name: 'timestamp', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_synaptic_events_user ON synaptic_events (user)',
        'CREATE INDEX idx_synaptic_events_edge ON synaptic_events (edge)',
        'CREATE INDEX idx_synaptic_events_timestamp ON synaptic_events (timestamp)',
      ],
    });
    app.save(synapticEvents);
  },
  (app) => {
    try {
      const synapticEvents = app.findCollectionByNameOrId('synaptic_events');
      if (synapticEvents) app.delete(synapticEvents);
    } catch (_) {}

    try {
      const synapticEdges = app.findCollectionByNameOrId('synaptic_edges');
      if (synapticEdges) app.delete(synapticEdges);
    } catch (_) {}
  }
);
