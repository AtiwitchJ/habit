/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 56: Cognitive Reframing, Socratic Micro-Journaling & Affective Distortion Defusion Engine
// Reverse-Engineered & Advanced from:
// - Aaron Beck & David Burns (CBT): 5 Primary Cognitive Distortions that hijack executive adherence
// - Dr. Susan David (Emotional Agility): Emotional defusion & psychological agility protocol
// - Noom Cognitive Psychology Curriculum: Converting long reading lessons into 45-second micro-interventions
// - Fabulous Reflection Rituals: Streamlining long-form journaling into 1-tap structured Socratic questions
// - Stoic / CBT Thought Diary: Binding cognitive reframing directly to habit check-in blockers
// Collections:
// 1. cognitive_reflections (Logged Socratic micro-journaling sessions, automatic thoughts, reframed insights, and micro-actions)
// 2. cognitive_wisdom_vault (Aggregated wisdom XP, top distortion stats, and psychological resilience ledger)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. cognitive_reflections
    const reflections = new Collection({
      type: 'base',
      name: 'cognitive_reflections',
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
          name: 'distortion',
          required: true,
          maxSelect: 1,
          values: [
            'all_or_nothing',
            'catastrophizing',
            'emotional_reasoning',
            'should_statement',
            'discounting_positive',
          ],
        },
        { type: 'text', name: 'automatic_thought', required: true, max: 512 },
        { type: 'text', name: 'reframed_thought', required: true, max: 512 },
        { type: 'text', name: 'chosen_micro_action', required: true, max: 256 },
        { type: 'number', name: 'wisdom_xp', required: true, min: 0 },
        { type: 'number', name: 'resistance_score_before', required: true, min: 0, max: 1.0 },
        { type: 'number', name: 'self_efficacy_boost', required: true, min: 0 },
        { type: 'text', name: 'completed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_reflections_user_habit ON cognitive_reflections (user, habit_id)',
        'CREATE INDEX idx_reflections_user_distortion ON cognitive_reflections (user, distortion)',
      ],
    });
    app.save(reflections);

    // 2. cognitive_wisdom_vault
    const wisdomVault = new Collection({
      type: 'base',
      name: 'cognitive_wisdom_vault',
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
        { type: 'number', name: 'total_wisdom_xp', required: true, min: 0 },
        { type: 'number', name: 'reflections_count', required: true, min: 0 },
        { type: 'text', name: 'dominant_distortion', required: false, max: 64 },
        { type: 'text', name: 'last_epiphany_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_wisdom_vault_user ON cognitive_wisdom_vault (user)',
      ],
    });
    app.save(wisdomVault);
  },
  (app) => {
    try {
      const wisdomVault = app.findCollectionByNameOrId('cognitive_wisdom_vault');
      if (wisdomVault) app.delete(wisdomVault);
    } catch (_) {}

    try {
      const reflections = app.findCollectionByNameOrId('cognitive_reflections');
      if (reflections) app.delete(reflections);
    } catch (_) {}
  }
);
