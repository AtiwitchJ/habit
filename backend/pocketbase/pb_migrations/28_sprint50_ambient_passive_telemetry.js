/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 50: Ambient Passive Telemetry & Zero-Friction Sensor Verification
// Reverse-Engineered & Advanced from:
// - Streaks (Crunchy Bagel - Apple Design Award Winner): HealthKit automatic background habit completion
// - Apple HealthKit & Android Health Connect: Multi-device stream aggregation & interval deduplication
// - Whoop & Oura Ring: Zero-touch passive biometric recovery, sleep staging & strain verification
// Collections:
// 1. telemetry_sources (Manages paired sensor devices, Webhooks, Apple Shortcuts bridges, and trust profiles)
// 2. telemetry_samples (High-throughput windowed biometric stream buffer with edge-encryption metadata)
// 3. telemetry_verification_receipts (Immutable cryptographic audit ledger proving auto-completions & savings)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. telemetry_sources
    const sourcesCollection = new Collection({
      type: 'base',
      name: 'telemetry_sources',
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
        { type: 'text', name: 'source_type', required: true, max: 32 },
        { type: 'text', name: 'device_id', required: true, max: 64 },
        { type: 'text', name: 'label', required: true, max: 64 },
        { type: 'bool', name: 'is_active', required: false },
        { type: 'number', name: 'trust_rank', required: false, min: 0, max: 100 },
        { type: 'date', name: 'last_sync_at', required: false },
        { type: 'bool', name: 'edge_encrypted', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_telemetry_sources_user ON telemetry_sources (user)',
        'CREATE INDEX idx_telemetry_sources_dev ON telemetry_sources (device_id)',
      ],
    });
    app.save(sourcesCollection);

    // 2. telemetry_samples
    const samplesCollection = new Collection({
      type: 'base',
      name: 'telemetry_samples',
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
        { type: 'text', name: 'source_type', required: true, max: 32 },
        { type: 'text', name: 'device_id', required: true, max: 64 },
        { type: 'text', name: 'metric_key', required: true, max: 48 },
        { type: 'number', name: 'value', required: true },
        { type: 'text', name: 'unit', required: true, max: 24 },
        { type: 'date', name: 'start_time', required: true },
        { type: 'date', name: 'end_time', required: true },
        { type: 'json', name: 'raw_metadata', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_telemetry_samples_user_time ON telemetry_samples (user, start_time)',
        'CREATE INDEX idx_telemetry_samples_metric ON telemetry_samples (metric_key)',
      ],
    });
    app.save(samplesCollection);

    // 3. telemetry_verification_receipts
    const receiptsCollection = new Collection({
      type: 'base',
      name: 'telemetry_verification_receipts',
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
        { type: 'text', name: 'date', required: true, max: 10 },
        { type: 'text', name: 'metric_key', required: true, max: 48 },
        { type: 'number', name: 'target', required: true },
        { type: 'number', name: 'achieved_value', required: true },
        { type: 'text', name: 'verdict', required: true, max: 32 },
        { type: 'number', name: 'confidence_score', required: true, min: 0, max: 1 },
        { type: 'json', name: 'contributing_sources', required: false },
        { type: 'number', name: 'sample_count', required: true },
        { type: 'number', name: 'deduplicated_savings', required: true },
        { type: 'text', name: 'proof_hash', required: true, max: 64 },
        { type: 'date', name: 'verified_at', required: true },
        { type: 'bool', name: 'edge_scrubbed', required: true },
      ],
      indexes: [
        'CREATE INDEX idx_telemetry_receipts_user_date ON telemetry_verification_receipts (user, date)',
        'CREATE INDEX idx_telemetry_receipts_habit ON telemetry_verification_receipts (habit_id)',
        'CREATE UNIQUE INDEX idx_telemetry_receipts_proof ON telemetry_verification_receipts (proof_hash)',
      ],
    });
    app.save(receiptsCollection);
  },
  (app) => {
    try {
      const receipts = app.findCollectionByNameOrId('telemetry_verification_receipts');
      if (receipts) app.delete(receipts);
    } catch (_) {}

    try {
      const samples = app.findCollectionByNameOrId('telemetry_samples');
      if (samples) app.delete(samples);
    } catch (_) {}

    try {
      const sources = app.findCollectionByNameOrId('telemetry_sources');
      if (sources) app.delete(sources);
    } catch (_) {}
  }
);
