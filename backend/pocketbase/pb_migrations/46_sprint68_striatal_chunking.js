/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 68: Striatal Task-Bracketing & Basal Ganglia Motor Chunking Engine
// Grounded in:
// - Dr. Ann Graybiel (MIT McGovern Institute for Brain Research): Striatal Task-Bracketing & Neuro-Chunking
// - Basal Ganglia Task Compression: Start-Bracket Inflow Anchor, Fluid Motor Chunk, End-Bracket Consolidation Latch
// - Chunk Automaticity Index (CAI \in [0.00, 1.00]) & Basal Ganglia Crystallization Tiers
// - Micro-Friction Bottleneck Diagnostics & Zero-Deliberation Pre-Staging Protocols
// Collections:
// 1. striatal_habit_chunks (Chunk definitions, anchor/latch specs, and CAI automaticity scores)
// 2. chunk_execution_sessions (Full telemetry from interactive/hands-free routine sessions)
// 3. micro_action_bottlenecks (Logged transition bottlenecks and automated refactoring suggestions)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. striatal_habit_chunks
    const striatalHabitChunks = new Collection({
      type: 'base',
      name: 'striatal_habit_chunks',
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
        { type: 'text', name: 'chunk_name_th', required: true, max: 128 },
        { type: 'text', name: 'chunk_name_en', required: false, max: 128 },
        { type: 'text', name: 'description_th', required: false, max: 500 },
        {
          type: 'select',
          name: 'category',
          required: true,
          maxSelect: 1,
          values: [
            'morning_ignition',
            'focus_deepwork',
            'evening_winddown',
            'athletic_kinetic',
            'mindful_centering',
            'custom',
          ],
        },
        { type: 'json', name: 'start_bracket_anchor', required: true },
        { type: 'json', name: 'micro_actions', required: true },
        { type: 'json', name: 'end_bracket_latch', required: true },
        { type: 'number', name: 'cai_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'consecutive_completions', required: true, min: 0 },
        { type: 'number', name: 'total_completions', required: true, min: 0 },
        {
          type: 'select',
          name: 'crystallization_status',
          required: true,
          maxSelect: 1,
          values: [
            'fragmented_deliberate',
            'assembling_sequence',
            'crystallized_chunk',
          ],
        },
        { type: 'number', name: 'avg_duration_seconds', required: true, min: 0 },
        { type: 'number', name: 'latency_cv', required: true, min: 0 },
        { type: 'number', name: 'hesitation_rate', required: true, min: 0 },
      ],
      indexes: [
        'CREATE INDEX idx_chunk_user ON striatal_habit_chunks (user)',
        'CREATE INDEX idx_chunk_status ON striatal_habit_chunks (crystallization_status)',
        'CREATE INDEX idx_chunk_cat ON striatal_habit_chunks (category)',
      ],
    });
    app.save(striatalHabitChunks);

    // 2. chunk_execution_sessions
    const chunkExecutionSessions = new Collection({
      type: 'base',
      name: 'chunk_execution_sessions',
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
        { type: 'text', name: 'chunk_id', required: true, max: 64 },
        { type: 'number', name: 'total_duration_seconds', required: true, min: 0 },
        { type: 'number', name: 'target_duration_seconds', required: true, min: 0 },
        { type: 'number', name: 'efficiency_ratio', required: true },
        { type: 'number', name: 'hesitations_detected', required: true, min: 0 },
        { type: 'number', name: 'new_cai', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'cai_delta', required: true },
        {
          type: 'select',
          name: 'crystallization_tier',
          required: true,
          maxSelect: 1,
          values: [
            'fragmented_deliberate',
            'assembling_sequence',
            'crystallized_chunk',
          ],
        },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
        { type: 'json', name: 'step_durations_json', required: false },
        { type: 'json', name: 'bottlenecks_json', required: false },
        { type: 'text', name: 'executed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_session_user ON chunk_execution_sessions (user)',
        'CREATE INDEX idx_session_chunk ON chunk_execution_sessions (chunk_id)',
        'CREATE INDEX idx_session_time ON chunk_execution_sessions (executed_at)',
      ],
    });
    app.save(chunkExecutionSessions);

    // 3. micro_action_bottlenecks
    const microActionBottlenecks = new Collection({
      type: 'base',
      name: 'micro_action_bottlenecks',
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
        { type: 'text', name: 'chunk_id', required: true, max: 64 },
        { type: 'text', name: 'step_id', required: true, max: 64 },
        { type: 'text', name: 'step_title_th', required: true, max: 128 },
        { type: 'number', name: 'expected_duration', required: true, min: 0 },
        { type: 'number', name: 'actual_duration', required: true, min: 0 },
        { type: 'number', name: 'delay_percentage', required: true },
        {
          type: 'select',
          name: 'severity',
          required: true,
          maxSelect: 1,
          values: ['normal', 'mild_drag', 'critical_bottleneck'],
        },
        { type: 'text', name: 'refactoring_suggestion_th', required: false, max: 500 },
        { type: 'bool', name: 'is_resolved', required: true },
        { type: 'text', name: 'logged_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_bottleneck_user ON micro_action_bottlenecks (user)',
        'CREATE INDEX idx_bottleneck_chunk ON micro_action_bottlenecks (chunk_id)',
        'CREATE INDEX idx_bottleneck_severity ON micro_action_bottlenecks (severity)',
      ],
    });
    app.save(microActionBottlenecks);
  },
  (app) => {
    try {
      const microActionBottlenecks = app.findCollectionByNameOrId('micro_action_bottlenecks');
      app.delete(microActionBottlenecks);
    } catch {}

    try {
      const chunkExecutionSessions = app.findCollectionByNameOrId('chunk_execution_sessions');
      app.delete(chunkExecutionSessions);
    } catch {}

    try {
      const striatalHabitChunks = app.findCollectionByNameOrId('striatal_habit_chunks');
      app.delete(striatalHabitChunks);
    } catch {}
  }
);
