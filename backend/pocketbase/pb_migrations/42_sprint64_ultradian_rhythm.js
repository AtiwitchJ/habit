/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 64: Chronobiological Ultradian Rhythm Synchronizer & Diurnal Habit Window Alignment
// Grounded in:
// - Dr. Nathaniel Kleitman (Basic Rest-Activity Cycle BRAC: 90m Active Flow + 15m Restorative Trough)
// - Dr. Alexander Borbély (Two-Process Model: Process S Sleep Pressure + Process C Circadian Alertness)
// - Dr. Satchin Panda (Salk Institute Zeitgeber Photic Synchronizers)
// - Chronobiological Habit Alignment Index (CHAI)
// Collections:
// 1. ultradian_cycles (Tracks completed BRAC cycles, peak flow sessions & trough recharges)
// 2. habit_chronotype_alignments (Stores habit demand tiers, optimal circadian windows & CHAI ratings)
// 3. circadian_profiles (Stores wake time, rolling sleep debt & photic zeitgeber preferences)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. ultradian_cycles
    const ultradianCycles = new Collection({
      type: 'base',
      name: 'ultradian_cycles',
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
        { type: 'number', name: 'cycle_number', required: true, min: 1, max: 12 },
        { type: 'text', name: 'wake_time', required: true, max: 16 },
        { type: 'text', name: 'start_timestamp', required: true, max: 64 },
        { type: 'bool', name: 'peak_phase_completed', required: true },
        { type: 'bool', name: 'trough_recharge_completed', required: true },
        { type: 'text', name: 'trough_protocol_id', required: false, max: 64 },
        { type: 'number', name: 'prana_earned', required: true, min: 0 },
      ],
      indexes: [
        'CREATE INDEX idx_ultradian_user ON ultradian_cycles (user)',
        'CREATE INDEX idx_ultradian_cycle_num ON ultradian_cycles (cycle_number)',
      ],
    });
    app.save(ultradianCycles);

    // 2. habit_chronotype_alignments
    const habitChronotypeAlignments = new Collection({
      type: 'base',
      name: 'habit_chronotype_alignments',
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
          name: 'demand_tier',
          required: true,
          maxSelect: 1,
          values: ['high_cognitive', 'physical_athletic', 'administrative', 'parasympathetic_rest'],
        },
        {
          type: 'select',
          name: 'optimal_circadian_window',
          required: true,
          maxSelect: 1,
          values: [
            'morning_cortisol_prime',
            'midday_linear_flow',
            'post_prandial_dip',
            'afternoon_second_wind',
            'evening_melatonin_descent',
          ],
        },
        { type: 'number', name: 'chai_score', required: true, min: 0.0, max: 1.0 },
        { type: 'text', name: 'last_aligned_execution_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_chai_user ON habit_chronotype_alignments (user)',
        'CREATE INDEX idx_chai_habit ON habit_chronotype_alignments (habit_id)',
        'CREATE INDEX idx_chai_tier ON habit_chronotype_alignments (demand_tier)',
      ],
    });
    app.save(habitChronotypeAlignments);

    // 3. circadian_profiles
    const circadianProfiles = new Collection({
      type: 'base',
      name: 'circadian_profiles',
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
        { type: 'text', name: 'wake_time_hhmm', required: true, max: 8 },
        { type: 'number', name: 'target_sleep_hours', required: true, min: 5.0, max: 12.0 },
        { type: 'number', name: 'accumulated_sleep_debt_hours', required: true, min: 0.0, max: 30.0 },
        {
          type: 'select',
          name: 'severity',
          required: true,
          maxSelect: 1,
          values: ['optimal', 'mild', 'moderate', 'severe'],
        },
        { type: 'text', name: 'last_recalculated_at', required: false, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_circadian_profile_user ON circadian_profiles (user)',
      ],
    });
    app.save(circadianProfiles);
  },
  (app) => {
    try {
      const circadianProfiles = app.findCollectionByNameOrId('circadian_profiles');
      app.delete(circadianProfiles);
    } catch {}

    try {
      const habitChronotypeAlignments = app.findCollectionByNameOrId('habit_chronotype_alignments');
      app.delete(habitChronotypeAlignments);
    } catch {}

    try {
      const ultradianCycles = app.findCollectionByNameOrId('ultradian_cycles');
      app.delete(ultradianCycles);
    } catch {}
  }
);
