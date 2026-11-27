/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 47: Zero-Friction Ambient System Integration & Quick-Logging Engine
// Grounded in: Streaks (iOS 17+ AppIntent & WidgetKit), TickTick (Lock Screen Tiles), Structured & Flighty (Dynamic Island & Live Activities),
// Loop Habit Tracker (Android Glance / RemoteViews SQLite), and PWA Background Notification Actions & App Badging API.
// Collections:
// 1. habit_widget_configs (User widget preferences, form factors, pinned habits, and haptic feedback settings)
// 2. habit_ambient_actions_log (Privacy-first audit ledger tracking zero-app-launch executions, latency, and origin surfaces)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const widgetConfigs = new Collection({
      type: 'base',
      name: 'habit_widget_configs',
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
        { type: 'text', name: 'layout_id', required: true, max: 64 },
        { type: 'text', name: 'family', required: true, max: 32 }, // accessoryCircular, accessoryRectangular, dynamicIsland, systemMedium, desktopHud
        { type: 'text', name: 'title', required: true, max: 128 },
        { type: 'json', name: 'pinned_habit_ids', required: false },
        { type: 'bool', name: 'show_streaks', required: true },
        { type: 'bool', name: 'show_timer_live_activity', required: true },
        { type: 'bool', name: 'haptic_feedback_enabled', required: true },
        { type: 'bool', name: 'is_active', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_widget_user_active ON habit_widget_configs (user, is_active)',
        'CREATE INDEX idx_widget_user_family ON habit_widget_configs (user, family)',
      ],
    });

    const ambientLogs = new Collection({
      type: 'base',
      name: 'habit_ambient_actions_log',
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
        { type: 'text', name: 'origin', required: true, max: 32 }, // widget_lockscreen, dynamic_island, service_worker_action, desktop_hud, app_manual
        { type: 'text', name: 'action_type', required: true, max: 32 }, // check_in_step, mark_complete, timer_finish, snooze_15
        { type: 'number', name: 'amount', required: true },
        { type: 'number', name: 'latency_ms', required: true },
        { type: 'number', name: 'payload_size_bytes', required: false },
        { type: 'text', name: 'logical_date', required: true, max: 10 },
      ],
      indexes: [
        'CREATE INDEX idx_ambient_log_user_date ON habit_ambient_actions_log (user, logical_date)',
        'CREATE INDEX idx_ambient_log_origin ON habit_ambient_actions_log (user, origin)',
      ],
    });

    app.save(widgetConfigs);
    app.save(ambientLogs);
  },
  (app) => {
    try {
      const widgetConfigs = app.findCollectionByNameOrId('habit_widget_configs');
      if (widgetConfigs) app.delete(widgetConfigs);
    } catch (_) {}

    try {
      const ambientLogs = app.findCollectionByNameOrId('habit_ambient_actions_log');
      if (ambientLogs) app.delete(ambientLogs);
    } catch (_) {}
  }
);
