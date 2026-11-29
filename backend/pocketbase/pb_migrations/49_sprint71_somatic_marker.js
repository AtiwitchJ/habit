/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 71: Interoceptive Attunement & Somatic Marker Visceral Feedback Engine
// The "Antonio Damasio Somatic Marker, Anterior Insula Body-State Feedback & Visceral Resistance Decoupler"
//
// Grounded in:
// - Dr. Antonio Damasio (USC / Salk Institute): Somatic Marker Hypothesis & Pre-Cognitive Visceral Biasing.
// - Dr. A.D. (Bud) Craig: Anterior Insular Cortex lamina I spinothalamic interoception mapping.
// - Dr. Stephen Porges: Polyvagal Theory & ventral vagal brake engagement for habit initiation.
// - Dr. Andrew Huberman: Physiological sigh breathwork triggering immediate vagal tone upregulation.
//
// Collections:
// 1. somatic_marker_profiles (Tracks habit visceral baseline, sensitivity, dominant tension zone, and readiness)
// 2. somatic_decoupling_sessions (Detailed telemetry before and after vagal decoupling interventions)
// 3. somatic_protocols_catalog (Curated database of clinically validated somato-vagal resets)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. somatic_marker_profiles
    const somaticProfiles = new Collection({
      type: 'base',
      name: 'somatic_marker_profiles',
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
        { type: 'number', name: 'total_sessions', required: true, min: 0 },
        { type: 'number', name: 'successful_decouplings', required: true, min: 0 },
        { type: 'number', name: 'success_rate', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'average_pre_vrc', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'average_post_vrc', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'average_delta_smv', required: true, min: -10.0, max: 10.0 },
        {
          type: 'select',
          name: 'predominant_zone',
          required: true,
          maxSelect: 1,
          values: ['thoracic', 'enteric', 'muscular', 'balanced'],
        },
        { type: 'number', name: 'interoceptive_sensitivity', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'coherence_score', required: true, min: 0.0, max: 1.0 },
        {
          type: 'select',
          name: 'readiness_status',
          required: true,
          maxSelect: 1,
          values: [
            'acute_blockade',
            'moderate_friction',
            'somatic_ease',
            'frictionless_flow',
          ],
        },
        { type: 'text', name: 'recommended_protocol_id', required: false, max: 64 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_somatic_profile_user_habit ON somatic_marker_profiles (user, habit_id)',
      ],
    });
    app.save(somaticProfiles);

    // 2. somatic_decoupling_sessions
    const decouplingSessions = new Collection({
      type: 'base',
      name: 'somatic_decoupling_sessions',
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
        { type: 'text', name: 'session_id', required: true, max: 64 },
        { type: 'text', name: 'protocol_id', required: true, max: 64 },
        { type: 'number', name: 'pre_thoracic', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'pre_enteric', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'pre_muscular', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'pre_vrc', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'pre_smv', required: true, min: -5.0, max: 5.0 },
        { type: 'number', name: 'post_thoracic', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'post_enteric', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'post_muscular', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'post_vrc', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'post_smv', required: true, min: -5.0, max: 5.0 },
        { type: 'number', name: 'delta_smv', required: true, min: -10.0, max: 10.0 },
        { type: 'bool', name: 'decoupling_success', required: true },
        { type: 'number', name: 'vagal_resonance_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'icg_score', required: true, min: 0.0, max: 1.0 },
        { type: 'number', name: 'prana_bonus', required: true, min: 0 },
        { type: 'text', name: 'reflection_notes', required: false, max: 500 },
      ],
      indexes: [
        'CREATE INDEX idx_somatic_sess_user_habit ON somatic_decoupling_sessions (user, habit_id)',
        'CREATE INDEX idx_somatic_sess_created ON somatic_decoupling_sessions (created)',
      ],
    });
    app.save(decouplingSessions);

    // 3. somatic_protocols_catalog
    const protocolsCatalog = new Collection({
      type: 'base',
      name: 'somatic_protocols_catalog',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && @request.auth.role = "admin"',
      updateRule: '@request.auth.id != "" && @request.auth.role = "admin"',
      deleteRule: '@request.auth.id != "" && @request.auth.role = "admin"',
      fields: [
        { type: 'text', name: 'protocol_id', required: true, max: 64 },
        { type: 'text', name: 'name_th', required: true, max: 128 },
        { type: 'text', name: 'name_en', required: true, max: 128 },
        { type: 'number', name: 'duration_seconds', required: true, min: 10, max: 300 },
        {
          type: 'select',
          name: 'target_modality',
          required: true,
          maxSelect: 1,
          values: [
            'thoracic_sigh',
            'enteric_grounding',
            'muscular_tremor_release',
            'vagal_humming',
            'coherent_heart_rate',
          ],
        },
        {
          type: 'select',
          name: 'audio_guidance_type',
          required: true,
          maxSelect: 1,
          values: [
            'resonant_drone_432hz',
            'vagal_hum',
            'heartbeat_pacer',
            'binaural_theta_6hz',
          ],
        },
        {
          type: 'select',
          name: 'target_tension_zone',
          required: true,
          maxSelect: 1,
          values: ['thoracic', 'enteric', 'muscular', 'systemic'],
        },
        { type: 'number', name: 'vagal_tone_expected_shift', required: true, min: 0.0, max: 1.0 },
        { type: 'json', name: 'steps_th', required: true },
        { type: 'json', name: 'steps_en', required: true },
        { type: 'text', name: 'physiological_rationale', required: true, max: 500 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_somatic_proto_id ON somatic_protocols_catalog (protocol_id)',
      ],
    });
    app.save(protocolsCatalog);
  },
  (app) => {
    // Rollback procedure
    const protocolsCatalog = app.findCollectionByNameOrId('somatic_protocols_catalog');
    if (protocolsCatalog) app.delete(protocolsCatalog);

    const decouplingSessions = app.findCollectionByNameOrId('somatic_decoupling_sessions');
    if (decouplingSessions) app.delete(decouplingSessions);

    const somaticProfiles = app.findCollectionByNameOrId('somatic_marker_profiles');
    if (somaticProfiles) app.delete(somaticProfiles);
  }
);
