/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 46: Dopamine Re-routing, Screen-Time Friction Gates & Habit-Gated App Interception Engine
// Grounded in: One Sec (5.7s Resonant Breathing), Opal (Screen Time Shields & Tiers), ScreenZen (Escalating Friction),
// Forest (Loss Aversion), Kahneman System 1/2 Latency Lags, and Premack Principle Behavioral Substitution.
// Collections:
// 1. habit_interception_rules (Configured distraction apps, websites, base/max friction, and exponential growth factors)
// 2. habit_dopamine_passes (Earned screen-time passes unlocked by completing positive micro-habits)
// 3. habit_interception_logs (Privacy-first audit ledger tracking averted sessions and reclaimed life minutes)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const interceptionRules = new Collection({
      type: 'base',
      name: 'habit_interception_rules',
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
        { type: 'text', name: 'target_id', required: true, max: 64 },
        { type: 'text', name: 'app_name', required: true, max: 64 },
        { type: 'text', name: 'bundle_id', required: false, max: 128 },
        { type: 'text', name: 'package_name', required: false, max: 128 },
        { type: 'text', name: 'domain_pattern', required: false, max: 256 },
        { type: 'text', name: 'category', required: true, max: 32 }, // social_media, short_form_video, entertainment, gaming, news_feed, custom
        { type: 'number', name: 'base_friction_sec', required: true },
        { type: 'number', name: 'max_friction_sec', required: true },
        { type: 'number', name: 'friction_growth_factor', required: true },
        { type: 'bool', name: 'circadian_aware', required: true },
        { type: 'bool', name: 'enabled', required: true },
        { type: 'text', name: 'icon', required: false, max: 16 },
      ],
      indexes: [
        'CREATE INDEX idx_rules_user_target ON habit_interception_rules (user, target_id)',
        'CREATE INDEX idx_rules_user_enabled ON habit_interception_rules (user, enabled)',
      ],
    });

    const dopaminePasses = new Collection({
      type: 'base',
      name: 'habit_dopamine_passes',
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
        { type: 'text', name: 'pass_id', required: true, max: 64 },
        { type: 'text', name: 'target_app_id', required: true, max: 64 },
        { type: 'text', name: 'target_app_name', required: true, max: 64 },
        { type: 'number', name: 'granted_minutes', required: true },
        { type: 'number', name: 'remaining_minutes', required: true },
        { type: 'text', name: 'earned_from_habit_id', required: true, max: 64 },
        { type: 'text', name: 'habit_title', required: true, max: 128 },
        { type: 'text', name: 'issued_at', required: true, max: 32 },
        { type: 'text', name: 'expires_at', required: true, max: 32 },
        { type: 'bool', name: 'is_active', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_passes_user_target ON habit_dopamine_passes (user, target_app_id, is_active)',
        'CREATE INDEX idx_passes_user_expiry ON habit_dopamine_passes (user, expires_at)',
      ],
    });

    const interceptionLogs = new Collection({
      type: 'base',
      name: 'habit_interception_logs',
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
        { type: 'text', name: 'target_app_id', required: true, max: 64 },
        { type: 'text', name: 'outcome', required: true, max: 32 }, // resisted_and_closed, swapped_for_habit, opened_with_pass, opened_after_friction, emergency_bypassed
        { type: 'number', name: 'friction_seconds_elapsed', required: true },
        { type: 'number', name: 'estimated_minutes_saved', required: true },
        { type: 'text', name: 'swapped_habit_id', required: false, max: 64 },
        { type: 'text', name: 'logged_at', required: true, max: 32 },
      ],
      indexes: [
        'CREATE INDEX idx_int_logs_user_date ON habit_interception_logs (user, logged_at)',
        'CREATE INDEX idx_int_logs_user_outcome ON habit_interception_logs (user, outcome)',
      ],
    });

    app.save(interceptionRules);
    app.save(dopaminePasses);
    app.save(interceptionLogs);
  },
  (app) => {
    const interceptionLogs = app.findCollectionByNameOrId('habit_interception_logs');
    if (interceptionLogs) app.delete(interceptionLogs);

    const dopaminePasses = app.findCollectionByNameOrId('habit_dopamine_passes');
    if (dopaminePasses) app.delete(dopaminePasses);

    const interceptionRules = app.findCollectionByNameOrId('habit_interception_rules');
    if (interceptionRules) app.delete(interceptionRules);
  }
);
