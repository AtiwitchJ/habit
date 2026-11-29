/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 69: Habit Memory Reconsolidation & Extinction Bursts Mitigation Engine
// Grounded in:
// - Dr. Karim Nader (McGill University) & Dr. Joseph LeDoux (NYU): Synaptic protein destabilization & 4-hour Labile Window.
// - B.F. Skinner & Pavlovian Extinction Dynamics: The Basal Ganglia "Extinction Burst" panic surge at Days 10–14.
// - Prediction Error Delta (Δ_PE): Neural mismatch during retrieval that forces engram re-encoding or attenuation.
// - Amygdala-VMPFC Safety Buffering Index (ASBI \in [0.00, 1.00]): Quantifying prefrontal top-down inhibition over somatic panic.
// - Somatosensory Counter-Conditioning: Mammalian dive reflex, physiological vagal sigh, and bilateral EMDR stimulation.
// - Relapse Shock-Absorber: Zero-streak loss upon honest surge surfing, +45 Prana rewards, and Abstinence Violation Effect (AVE) inoculation.
//
// Collections:
// 1. extinction_burst_profiles (Cessation tracking, hazard probabilities, and ASBI indices)
// 2. labile_reconsolidation_sessions (4-hour window countdown, Prediction Error Δ_PE, and attenuation telemetry)
// 3. somatosensory_counter_actions (Library of neuro-somatic resets: dive reflex, vagal sigh, bilateral tapping)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. extinction_burst_profiles
    const extinctionProfiles = new Collection({
      type: 'base',
      name: 'extinction_burst_profiles',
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
        { type: 'text', name: 'habit_name_th', required: true, max: 128 },
        { type: 'text', name: 'habit_name_en', required: false, max: 128 },
        { type: 'text', name: 'target_vice_description_th', required: false, max: 500 },
        { type: 'text', name: 'cessation_start_date', required: true, max: 32 },
        { type: 'number', name: 'days_since_cessation', required: true, min: 1 },
        { type: 'number', name: 'burst_risk_probability', required: true, min: 0.0, max: 1.0 },
        { type: 'bool', name: 'is_inside_burst_window', required: false },
        {
          type: 'select',
          name: 'extinction_phase',
          required: true,
          maxSelect: 1,
          values: [
            'honeymoon',
            'extinction_burst_active',
            'synaptic_remodeling',
            'consolidated_extinction',
          ],
        },
        { type: 'number', name: 'historical_surge_events_count', required: false, min: 0 },
        { type: 'number', name: 'successfully_surged_events_count', required: false, min: 0 },
        { type: 'number', name: 'amygdala_vmpfc_safety_index', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'total_prana_harvested', required: false, min: 0 },
      ],
    });
    app.save(extinctionProfiles);

    // 2. labile_reconsolidation_sessions
    const labileSessions = new Collection({
      type: 'base',
      name: 'labile_reconsolidation_sessions',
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
        { type: 'text', name: 'habit_name_th', required: true, max: 128 },
        { type: 'text', name: 'trigger_cue_description_th', required: false, max: 500 },
        { type: 'number', name: 'reactivation_timestamp', required: true },
        { type: 'number', name: 'elapsed_minutes', required: false, min: 0 },
        { type: 'number', name: 'current_labile_strength', required: false, min: 0.0, max: 1.0 },
        { type: 'bool', name: 'is_window_open', required: false },
        {
          type: 'select',
          name: 'reconsolidation_status',
          required: true,
          maxSelect: 1,
          values: [
            'open_labile',
            'reencoded_attenuated',
            'locked_unaltered',
            'expired',
          ],
        },
        { type: 'number', name: 'initial_urge_intensity', required: true, min: 1, max: 10 },
        { type: 'number', name: 'expected_vice_pleasure_score', required: true, min: 1, max: 10 },
        { type: 'number', name: 'post_intervention_urge_intensity', required: false, min: 1, max: 10 },
        { type: 'number', name: 'actual_somatic_outcome_score', required: false, min: 1, max: 10 },
        { type: 'number', name: 'prediction_error_delta', required: false },
        { type: 'number', name: 'engram_attenuation_multiplier', required: false, min: 1.0, max: 2.5 },
        { type: 'number', name: 'prana_earned', required: false, min: 0 },
        { type: 'text', name: 'applied_counter_action_id', required: false, max: 64 },
        { type: 'text', name: 'notes_th', required: false, max: 1000 },
      ],
    });
    app.save(labileSessions);

    // 3. somatosensory_counter_actions
    const somatosensoryActions = new Collection({
      type: 'base',
      name: 'somatosensory_counter_actions',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { type: 'text', name: 'action_id', required: true, max: 64 },
        { type: 'text', name: 'name_th', required: true, max: 128 },
        { type: 'text', name: 'name_en', required: false, max: 128 },
        {
          type: 'select',
          name: 'modality',
          required: true,
          maxSelect: 1,
          values: [
            'vagal_reset',
            'bilateral_stimulation',
            'temperature_shock',
            'pranayama_box',
            'somatic_urge_surfing',
          ],
        },
        { type: 'number', name: 'duration_seconds', required: true, min: 10 },
        { type: 'json', name: 'instructions_th', required: false },
        { type: 'text', name: 'physiological_mechanism_th', required: false, max: 1000 },
        { type: 'number', name: 'somatic_relief_potential_score', required: true, min: 1, max: 10 },
      ],
    });
    app.save(somatosensoryActions);
  },
  (app) => {
    // Rollback
    const c1 = app.findCollectionByNameOrId('somatosensory_counter_actions');
    if (c1) app.delete(c1);

    const c2 = app.findCollectionByNameOrId('labile_reconsolidation_sessions');
    if (c2) app.delete(c2);

    const c3 = app.findCollectionByNameOrId('extinction_burst_profiles');
    if (c3) app.delete(c3);
  }
);
