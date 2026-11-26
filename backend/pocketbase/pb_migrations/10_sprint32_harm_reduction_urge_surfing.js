/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 32: Harm Reduction, Urge-Surfing Crisis Intervention & Non-Linear Relapse Resilience Engine
// 1. harm_reduction_configs: Configuration for breaking bad habits, strategies (cold turkey, titration, frequency ceiling), cost & time metrics.
// 2. urge_surfing_sessions: Interactive craving intervention logs, biometric breathing/grounding, craving delta, and courage XP.
// 3. slip_incidents: Radical honesty slip logs, HALT trigger triage, and proactive counter-measures without streak destruction.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. harm_reduction_configs
    const configs = new Collection({
      type: 'base',
      name: 'harm_reduction_configs',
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
        {
          type: 'select',
          name: 'compulsion_type',
          required: true,
          maxSelect: 1,
          values: [
            'substance',
            'digital_doomscroll',
            'behavioral_impulse',
            'dietary_binge',
            'financial_splurge',
          ],
        },
        {
          type: 'select',
          name: 'strategy',
          required: true,
          maxSelect: 1,
          values: [
            'cold_turkey_abstinence',
            'harm_reduction_titration',
            'frequency_ceiling',
          ],
        },
        { type: 'text', name: 'unit_name', required: true },
        { type: 'number', name: 'unit_cost_cents', required: false },
        { type: 'number', name: 'unit_time_cost_minutes', required: false },
        { type: 'number', name: 'initial_baseline_daily_units', required: true },
        { type: 'number', name: 'ceiling_daily_units', required: false },
        { type: 'json', name: 'titration_steps', required: false },
        { type: 'bool', name: 'active', required: true },
      ],
    });
    app.save(configs);

    // 2. urge_surfing_sessions
    const sessions = new Collection({
      type: 'base',
      name: 'urge_surfing_sessions',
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
          name: 'config',
          required: true,
          collectionId: configs.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'date', name: 'started_at', required: true },
        { type: 'number', name: 'duration_seconds', required: true },
        { type: 'number', name: 'target_duration_seconds', required: true },
        { type: 'number', name: 'initial_craving', required: true },
        { type: 'number', name: 'final_craving', required: true },
        {
          type: 'select',
          name: 'primary_halt_trigger',
          required: true,
          maxSelect: 1,
          values: [
            'hungry',
            'angry',
            'lonely',
            'tired',
            'bored',
            'stressed',
            'social_pressure',
          ],
        },
        {
          type: 'select',
          name: 'somatic_technique',
          required: true,
          maxSelect: 1,
          values: [
            'box_breathing_4x4',
            'physiological_sigh_4_7_8',
            'sensory_grounding_5_4_3_2_1',
            'cold_water_dive_reflex',
          ],
        },
        {
          type: 'select',
          name: 'outcome',
          required: true,
          maxSelect: 1,
          values: [
            'surfed_successfully',
            'partial_attenuation',
            'interrupted_or_slipped',
          ],
        },
        { type: 'number', name: 'xp_awarded', required: true },
      ],
    });
    app.save(sessions);

    // 3. slip_incidents
    const slips = new Collection({
      type: 'base',
      name: 'slip_incidents',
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
          name: 'config',
          required: true,
          collectionId: configs.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'number', name: 'units_consumed', required: true },
        { type: 'json', name: 'halt_triggers', required: true },
        { type: 'text', name: 'counter_measure_planned', required: true },
        { type: 'text', name: 'notes', required: false },
        { type: 'number', name: 'radical_honesty_xp', required: true },
      ],
    });
    app.save(slips);
  },
  (app) => {
    const slips = app.findCollectionByNameOrId('slip_incidents');
    if (slips) app.delete(slips);

    const sessions = app.findCollectionByNameOrId('urge_surfing_sessions');
    if (sessions) app.delete(sessions);

    const configs = app.findCollectionByNameOrId('harm_reduction_configs');
    if (configs) app.delete(configs);
  }
);
