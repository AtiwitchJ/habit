/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 55: Metabolic & Autonomic Strain-Balanced Habit Governor & HRV Biometric Dynamic Throttle Engine
// Reverse-Engineered & Advanced from:
// - Whoop 4.0: Continuous HRV RMSSD & RHR nocturnal strain-recovery modeling
// - Oura Ring Gen 3: Readiness score & 3-tier dynamic elastic throttling (Optimal Flow, Standard, Restorative Sanctuary)
// - Apple Vitals (watchOS 11): Baseline anomaly detection & 100% Zero-Guilt Biological Streak Preservation Shield
// Collections:
// 1. biometric_daily_readings (Daily nocturnal biometrics, HRV Z-score, recovery score, and recovery band)
// 2. habit_throttles (Dynamic habit target scaling logs and restorative action mappings)
// 3. biological_shield_logs (Cryptographically auditable biological streak preservation logs)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. biometric_daily_readings
    const biometrics = new Collection({
      type: 'base',
      name: 'biometric_daily_readings',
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
        { type: 'text', name: 'date', required: true, max: 10 },
        { type: 'number', name: 'hrv_rmssd', required: true, min: 0 },
        { type: 'number', name: 'resting_hr', required: true, min: 0 },
        { type: 'number', name: 'sleep_minutes', required: true, min: 0 },
        { type: 'number', name: 'temperature_deviation', required: false },
        { type: 'number', name: 'recovery_score', required: true, min: 0, max: 100 },
        {
          type: 'select',
          name: 'recovery_band',
          required: true,
          maxSelect: 1,
          values: ['optimal_flow', 'standard', 'restorative_sanctuary'],
        },
        {
          type: 'select',
          name: 'allostatic_strain_level',
          required: true,
          maxSelect: 1,
          values: ['low', 'moderate', 'acute_fatigue', 'systemic_strain'],
        },
      ],
      indexes: ['CREATE INDEX idx_biometrics_user_date ON biometric_daily_readings (user, date)'],
    });
    app.save(biometrics);

    // 2. habit_throttles
    const throttles = new Collection({
      type: 'base',
      name: 'habit_throttles',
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
        { type: 'number', name: 'original_target', required: true, min: 0 },
        { type: 'number', name: 'throttled_target', required: true, min: 0 },
        { type: 'text', name: 'target_unit', required: true, max: 32 },
        {
          type: 'select',
          name: 'strain_category',
          required: true,
          maxSelect: 1,
          values: ['high_physical', 'high_cognitive', 'moderate', 'restorative_low'],
        },
        { type: 'bool', name: 'restorative_mode_active', required: true },
        { type: 'text', name: 'restorative_label', required: false, max: 128 },
      ],
      indexes: ['CREATE INDEX idx_throttles_user_habit ON habit_throttles (user, habit_id)'],
    });
    app.save(throttles);

    // 3. biological_shield_logs
    const shieldLogs = new Collection({
      type: 'base',
      name: 'biological_shield_logs',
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
        { type: 'text', name: 'date', required: true, max: 10 },
        { type: 'number', name: 'recovery_score', required: true, min: 0, max: 100 },
        {
          type: 'select',
          name: 'recovery_band',
          required: true,
          maxSelect: 1,
          values: ['optimal_flow', 'standard', 'restorative_sanctuary'],
        },
        { type: 'bool', name: 'streak_protected', required: true },
        { type: 'number', name: 'habits_protected_count', required: true, min: 0 },
        { type: 'number', name: 'prana_bonus_awarded', required: true, min: 0 },
        { type: 'text', name: 'sanctuary_reason', required: false, max: 512 },
        { type: 'text', name: 'verification_hash', required: true, max: 64 },
      ],
      indexes: ['CREATE INDEX idx_bio_shield_user_date ON biological_shield_logs (user, date)'],
    });
    app.save(shieldLogs);
  },
  (app) => {
    try {
      const shieldLogs = app.findCollectionByNameOrId('biological_shield_logs');
      if (shieldLogs) app.delete(shieldLogs);
    } catch (_) {}

    try {
      const throttles = app.findCollectionByNameOrId('habit_throttles');
      if (throttles) app.delete(throttles);
    } catch (_) {}

    try {
      const biometrics = app.findCollectionByNameOrId('biometric_daily_readings');
      if (biometrics) app.delete(biometrics);
    } catch (_) {}
  }
);
