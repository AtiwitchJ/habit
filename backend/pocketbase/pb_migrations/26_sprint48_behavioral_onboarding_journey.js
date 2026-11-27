/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 48: Identity-Based Behavioral Onboarding, Psychographic Intake & Epistolary Staging
// Grounded in: Fabulous (Duke Behavioral Economics / Dan Ariely), Noom (CBT Psychographic Intake Funnel),
// and Atomic Habits (Identity Voting & Belief Shifts).
// Collections:
// 1. user_psychographic_profiles (Stores diagnostic answers, chronotype, identified archetype, and cognitive load guardrails)
// 2. user_journey_progress (Tracks sequential node progression, 3-day unlock gates, mastered milestones, epistolary vow vectors, and identity votes)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const psychographicProfiles = new Collection({
      type: 'base',
      name: 'user_psychographic_profiles',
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
        { type: 'text', name: 'archetype', required: true, max: 64 },
        { type: 'text', name: 'chronotype', required: true, max: 32 },
        { type: 'text', name: 'primary_goal', required: true, max: 32 },
        { type: 'text', name: 'energy_dip_time', required: false, max: 32 },
        { type: 'text', name: 'past_failure_reason', required: false, max: 32 },
        { type: 'number', name: 'daily_commitment_minutes', required: true },
        { type: 'text', name: 'identity_statement', required: false, max: 500 },
        { type: 'number', name: 'confidence_score', required: true },
        { type: 'number', name: 'prescribed_habit_constraint_max', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_psych_profile_user ON user_psychographic_profiles (user)',
        'CREATE INDEX idx_psych_profile_archetype ON user_psychographic_profiles (archetype)',
      ],
    });

    const journeyProgress = new Collection({
      type: 'base',
      name: 'user_journey_progress',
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
        { type: 'text', name: 'journey_id', required: true, max: 64 },
        { type: 'text', name: 'current_chapter_id', required: true, max: 64 },
        { type: 'text', name: 'current_node_id', required: true, max: 64 },
        { type: 'json', name: 'unlocked_node_ids', required: true },
        { type: 'json', name: 'mastered_node_ids', required: true },
        { type: 'json', name: 'identity_votes', required: true },
        { type: 'text', name: 'vow_signature_data_uri', required: false },
        { type: 'text', name: 'started_at', required: true, max: 64 },
        { type: 'text', name: 'last_checkin_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_journey_progress_user ON user_journey_progress (user)',
        'CREATE INDEX idx_journey_progress_journey ON user_journey_progress (user, journey_id)',
      ],
    });

    app.save(psychographicProfiles);
    app.save(journeyProgress);
  },
  (app) => {
    try {
      const psychographicProfiles = app.findCollectionByNameOrId('user_psychographic_profiles');
      if (psychographicProfiles) app.delete(psychographicProfiles);
    } catch (_) {}

    try {
      const journeyProgress = app.findCollectionByNameOrId('user_journey_progress');
      if (journeyProgress) app.delete(journeyProgress);
    } catch (_) {}
  }
);
