/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 65: Acceptance & Commitment Therapy (ACT) Hexaflex Habit Engine
// Grounded in:
// - Dr. Steven C. Hayes (Relational Frame Theory, ACT Hexaflex & Experiential Avoidance Dissolution)
// - Values-Based Committed Action Vectors & Cosine Congruency Index (VCI)
// - Metacognitive 30-Second Defusion Airlocks (Leaves on Stream, Passengers on Bus, Radio Doom & Gloom)
// - Discomfort-Willingness Somatic Container Dial (\Psi_willingness in [0.05, 1.00])
// Collections:
// 1. values_commitments (Maps user habits to fundamental life value domains with underlying why statements)
// 2. defusion_airlock_logs (Tracks experiential avoidance dissolution events, willingness delta & committed actions)
// 3. hexaflex_snapshots (Periodic 6-pillar psychological flexibility radar records)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. values_commitments
    const valuesCommitments = new Collection({
      type: 'base',
      name: 'values_commitments',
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
        {
          type: 'select',
          name: 'value_domain',
          required: true,
          maxSelect: 1,
          values: [
            'vitality_health',
            'mastery_growth',
            'authentic_connection',
            'courage_integrity',
            'inner_tranquility',
          ],
        },
        { type: 'text', name: 'underlying_why_statement', required: true, max: 500 },
        { type: 'number', name: 'vci_score', required: true, min: 0.1, max: 1.0 },
        { type: 'text', name: 'last_realigned_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_vc_user ON values_commitments (user)',
        'CREATE INDEX idx_vc_habit ON values_commitments (habit_id)',
        'CREATE INDEX idx_vc_domain ON values_commitments (value_domain)',
      ],
    });
    app.save(valuesCommitments);

    // 2. defusion_airlock_logs
    const defusionAirlockLogs = new Collection({
      type: 'base',
      name: 'defusion_airlock_logs',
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
        { type: 'text', name: 'sticky_thought_content', required: true, max: 500 },
        { type: 'text', name: 'defusion_technique', required: true, max: 64 },
        { type: 'number', name: 'willingness_pre', required: true, min: 0, max: 10 },
        { type: 'number', name: 'willingness_post', required: true, min: 0, max: 10 },
        { type: 'number', name: 'avoidance_intensity', required: true, min: 1, max: 5 },
        { type: 'bool', name: 'committed_action_taken', required: true },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
        { type: 'text', name: 'timestamp', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_airlock_user ON defusion_airlock_logs (user)',
        'CREATE INDEX idx_airlock_habit ON defusion_airlock_logs (habit_id)',
        'CREATE INDEX idx_airlock_tech ON defusion_airlock_logs (defusion_technique)',
      ],
    });
    app.save(defusionAirlockLogs);

    // 3. hexaflex_snapshots
    const hexaflexSnapshots = new Collection({
      type: 'base',
      name: 'hexaflex_snapshots',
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
        { type: 'number', name: 'overall_flexibility_index', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'cognitive_defusion_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'experiential_acceptance_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'present_moment_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'self_as_context_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'core_values_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'committed_action_score', required: true, min: 0.0, max: 1.0 },
        { type: 'text', name: 'flexibility_tier', required: true, max: 64 },
        { type: 'text', name: 'snapshot_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_hexaflex_user ON hexaflex_snapshots (user)',
      ],
    });
    app.save(hexaflexSnapshots);
  },
  (app) => {
    try {
      const hexaflexSnapshots = app.findCollectionByNameOrId('hexaflex_snapshots');
      app.delete(hexaflexSnapshots);
    } catch {}

    try {
      const defusionAirlockLogs = app.findCollectionByNameOrId('defusion_airlock_logs');
      app.delete(defusionAirlockLogs);
    } catch {}

    try {
      const valuesCommitments = app.findCollectionByNameOrId('values_commitments');
      app.delete(valuesCommitments);
    } catch {}
  }
);
