/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 45: Adaptive Progressive Overload, Dynamic Difficulty Adjustment (DDA) & Habit Periodization Engine
// Grounded in: TrainerRoad Adaptive Training (AT), Duolingo BirdBrain Item Response Theory (IRT), and Mihaly Csikszentmihalyi's Flow Channel
// Collections:
// 1. habit_progression_configs (Manages active DDA mode, progression level 1.0-10.0, 3:1 mesocycle wave, tier ladder & circuit breaker state)
// 2. habit_flow_checkins (Records 1-tap RPE exertion [Bored/Flow/Hard], completion ratios, effective calibrated targets, and acute fatigue logs)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const progressionConfigs = new Collection({
      type: 'base',
      name: 'habit_progression_configs',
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
        { type: 'text', name: 'mode', required: true, max: 32 }, // static, linear_overload, tier_ladder, periodized_wave
        { type: 'number', name: 'progression_level', required: true }, // 1.0 to 10.0
        { type: 'number', name: 'base_target', required: true },
        { type: 'number', name: 'current_target', required: true },
        { type: 'number', name: 'min_floor_target', required: true },
        { type: 'number', name: 'max_ceiling_target', required: false },
        { type: 'number', name: 'step_quantum', required: true },
        { type: 'number', name: 'overload_percentage', required: true },
        { type: 'number', name: 'mesocycle_weeks', required: true },
        { type: 'number', name: 'current_mesocycle_week', required: true }, // 1..4
        { type: 'text', name: 'mesocycle_start_date', required: true, max: 10 },
        { type: 'number', name: 'deload_factor', required: true }, // 0.70
        { type: 'json', name: 'tiers', required: false },
        { type: 'number', name: 'current_tier_index', required: false },
        { type: 'number', name: 'latent_capability', required: true }, // 0.0 to 10.0
        { type: 'number', name: 'acute_fatigue_score', required: true },
        { type: 'bool', name: 'is_circuit_breaker_active', required: false },
        { type: 'text', name: 'circuit_breaker_until', required: false, max: 10 },
        { type: 'text', name: 'last_calibrated_at', required: true, max: 32 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_progression_user_habit ON habit_progression_configs (user, habit_id)',
        'CREATE INDEX idx_progression_user_mode ON habit_progression_configs (user, mode)',
      ],
    });

    const flowCheckins = new Collection({
      type: 'base',
      name: 'habit_flow_checkins',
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
        { type: 'text', name: 'checkin_date', required: true, max: 10 },
        { type: 'number', name: 'completed_value', required: true },
        { type: 'number', name: 'effective_target', required: true },
        { type: 'number', name: 'flow_rating', required: true }, // 1: Bored, 2: Flow, 3: Overwhelmed
        { type: 'number', name: 'completion_ratio', required: true },
        { type: 'text', name: 'phase', required: true, max: 32 }, // base, progressive_step, peak_overload, deload_sabbath, circuit_breaker
        { type: 'number', name: 'post_theta', required: true },
        { type: 'text', name: 'logged_at', required: true, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_flow_user_habit_date ON habit_flow_checkins (user, habit_id, checkin_date)',
        'CREATE INDEX idx_flow_user_rating ON habit_flow_checkins (user, flow_rating)',
      ],
    });

    app.save(progressionConfigs);
    app.save(flowCheckins);
  },
  (app) => {
    const flowCheckins = app.findCollectionByNameOrId('habit_flow_checkins');
    if (flowCheckins) app.delete(flowCheckins);

    const progressionConfigs = app.findCollectionByNameOrId('habit_progression_configs');
    if (progressionConfigs) app.delete(progressionConfigs);
  }
);
