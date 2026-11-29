/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 66: Allostatic Load Balancer & Neuro-Adaptive Recovery Buffer
// Grounded in:
// - Dr. Bruce McEwen & Peter Sterling (Allostatic Load & Autonomic Strain Buffering)
// - Dynamic Allostatic Load Index (ALI \in [0.00, 1.00])
// - Autonomic Tone Ratio (\Theta_autonomic): Sympathetic Activation vs. Parasympathetic Restoration
// - Adaptive Deload Protocol: Automated target scaling to floor/seed targets (\delta_target \in [0.15, 1.00])
// - Prana Grace Shield: Stress absorption buffer protecting streak continuity
// Collections:
// 1. allostatic_profiles (User-level biological strain state, ALI score, active deload status & shield pool)
// 2. habit_autonomic_configs (Configures autonomic branch, strain cost, restoration yield & floor targets)
// 3. deload_execution_logs (Tracks floor-target check-ins, preserved streaks & deload bonuses)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. allostatic_profiles
    const allostaticProfiles = new Collection({
      type: 'base',
      name: 'allostatic_profiles',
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
        { type: 'number', name: 'ali_score', required: true, min: 0.0, max: 1.0 },
        {
          type: 'select',
          name: 'allostatic_tier',
          required: true,
          maxSelect: 1,
          values: [
            'optimal_homeostasis',
            'moderate_strain',
            'allostatic_overload',
            'critical_exhaustion',
          ],
        },
        { type: 'number', name: 'autonomic_ratio', required: true, min: 0.0 },
        {
          type: 'select',
          name: 'autonomic_status',
          required: true,
          maxSelect: 1,
          values: [
            'sympathetic_overdrive',
            'balanced_equilibrium',
            'parasympathetic_restorative',
          ],
        },
        { type: 'bool', name: 'is_deload_active', required: true },
        { type: 'bool', name: 'is_manual_deload', required: true },
        { type: 'number', name: 'deload_scaling_factor', required: true, min: 0.15, max: 1.0 },
        { type: 'number', name: 'shield_buffer_prana', required: true, min: 0 },
        { type: 'text', name: 'last_evaluated_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_allostatic_user ON allostatic_profiles (user)',
        'CREATE INDEX idx_allostatic_tier ON allostatic_profiles (allostatic_tier)',
      ],
    });
    app.save(allostaticProfiles);

    // 2. habit_autonomic_configs
    const habitAutonomicConfigs = new Collection({
      type: 'base',
      name: 'habit_autonomic_configs',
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
          name: 'autonomic_branch',
          required: true,
          maxSelect: 1,
          values: [
            'sympathetic_activator',
            'parasympathetic_restorer',
            'neutral_equilibrium',
          ],
        },
        { type: 'number', name: 'strain_cost', required: true, min: 1, max: 10 },
        { type: 'number', name: 'restoration_yield', required: true, min: 0, max: 10 },
        { type: 'text', name: 'standard_target_description_th', required: true, max: 255 },
        { type: 'text', name: 'floor_target_description_th', required: true, max: 255 },
        { type: 'number', name: 'floor_target_ratio', required: true, min: 0.1, max: 1.0 },
      ],
      indexes: [
        'CREATE INDEX idx_hac_user ON habit_autonomic_configs (user)',
        'CREATE INDEX idx_hac_habit ON habit_autonomic_configs (habit_id)',
        'CREATE INDEX idx_hac_branch ON habit_autonomic_configs (autonomic_branch)',
      ],
    });
    app.save(habitAutonomicConfigs);

    // 3. deload_execution_logs
    const deloadExecutionLogs = new Collection({
      type: 'base',
      name: 'deload_execution_logs',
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
        { type: 'number', name: 'original_quantity', required: true },
        { type: 'number', name: 'scaled_quantity', required: true },
        { type: 'bool', name: 'is_completed_at_floor', required: true },
        { type: 'bool', name: 'streak_protected', required: true },
        { type: 'number', name: 'prana_awarded', required: true, min: 0 },
        { type: 'text', name: 'executed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_deload_user ON deload_execution_logs (user)',
        'CREATE INDEX idx_deload_habit ON deload_execution_logs (habit_id)',
        'CREATE INDEX idx_deload_time ON deload_execution_logs (executed_at)',
      ],
    });
    app.save(deloadExecutionLogs);
  },
  (app) => {
    try {
      const deloadExecutionLogs = app.findCollectionByNameOrId('deload_execution_logs');
      app.delete(deloadExecutionLogs);
    } catch {}

    try {
      const habitAutonomicConfigs = app.findCollectionByNameOrId('habit_autonomic_configs');
      app.delete(habitAutonomicConfigs);
    } catch {}

    try {
      const allostaticProfiles = app.findCollectionByNameOrId('allostatic_profiles');
      app.delete(allostaticProfiles);
    } catch {}
  }
);
