/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 30: High-Stakes Commitment Contracts, Anti-Charity Escrow & Multi-Modal Proof Verification Engine:
// 1. commitment_contracts: User commitment contracts, stake types, deadlines, escalating ladders, and escrow references.
// 2. commitment_proofs: Multi-modal proof captures, dHash perceptual fingerprints, AI vision verdicts, and referee witness signatures.
// 3. anti_charity_entities: Verified opposing organizations, categories, and pledge endpoints for loss-aversion stakes.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. anti_charity_entities
    const antiCharities = new Collection({
      type: 'base',
      name: 'anti_charity_entities',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.role = "admin"',
      updateRule: '@request.auth.role = "admin"',
      deleteRule: '@request.auth.role = "admin"',
      fields: [
        { type: 'text', name: 'name', required: true },
        {
          type: 'select',
          name: 'category',
          required: true,
          maxSelect: 1,
          values: ['politics', 'sports_rival', 'ideology', 'rival_institution'],
        },
        { type: 'text', name: 'description', required: true },
        { type: 'text', name: 'logo_url', required: false },
        { type: 'text', name: 'donation_url', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_anti_charities_category ON anti_charity_entities (category)',
      ],
    });
    app.save(antiCharities);

    // 2. commitment_contracts
    const commitmentContracts = new Collection({
      type: 'base',
      name: 'commitment_contracts',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && (user = @request.auth.id || referee_user = @request.auth.id)',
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
          name: 'status',
          required: true,
          maxSelect: 1,
          values: ['draft', 'active', 'window_open', 'verifying', 'completed', 'breached', 'disputed', 'cancelled'],
        },
        { type: 'text', name: 'start_date', required: true },
        { type: 'text', name: 'end_date', required: true },
        { type: 'json', name: 'target_days_of_week', required: true },
        { type: 'text', name: 'deadline_time', required: true },
        { type: 'number', name: 'grace_minutes', required: true, min: 0 },
        {
          type: 'select',
          name: 'stake_type',
          required: true,
          maxSelect: 1,
          values: ['gamified_xp', 'guild_pool', 'financial_anti_charity', 'soulbound_inventory'],
        },
        { type: 'number', name: 'stake_amount', required: true, min: 0 },
        { type: 'text', name: 'currency', required: false },
        {
          type: 'relation',
          name: 'anti_charity',
          required: false,
          collectionId: antiCharities.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'referee_user',
          required: false,
          collectionId: users.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { type: 'text', name: 'referee_contact', required: false },
        { type: 'text', name: 'escrow_reference_id', required: false },
        { type: 'bool', name: 'requires_ai_proof', required: true },
        { type: 'bool', name: 'requires_witness_proof', required: true },
        { type: 'text', name: 'ai_verification_prompt', required: false },
        { type: 'number', name: 'consecutive_breaches', required: true, min: 0 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_contracts_user_status ON commitment_contracts (user, status)',
        'CREATE INDEX idx_contracts_habit ON commitment_contracts (habit_id)',
        'CREATE INDEX idx_contracts_referee ON commitment_contracts (referee_user)',
      ],
    });
    app.save(commitmentContracts);

    // 3. commitment_proofs
    const commitmentProofs = new Collection({
      type: 'base',
      name: 'commitment_proofs',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && (user = @request.auth.id || contract.referee_user = @request.auth.id)',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && (user = @request.auth.id || contract.referee_user = @request.auth.id)',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'contract',
          required: true,
          collectionId: commitmentContracts.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'habit_id', required: true },
        { type: 'text', name: 'captured_at', required: true },
        { type: 'text', name: 'submitted_at', required: true },
        { type: 'text', name: 'perceptual_hash', required: true },
        {
          type: 'file',
          name: 'proof_image',
          required: true,
          maxSelect: 1,
          maxSize: 10485760, // 10MB
          mimeTypes: ['image/jpeg', 'image/webp', 'image/png'],
        },
        { type: 'json', name: 'metadata', required: true },
        { type: 'bool', name: 'ai_approved', required: false },
        { type: 'number', name: 'ai_confidence', required: false, min: 0, max: 1 },
        { type: 'json', name: 'ai_detected_items', required: false },
        { type: 'text', name: 'ai_rejection_reason', required: false },
        { type: 'number', name: 'spoof_risk_score', required: false, min: 0, max: 1 },
        { type: 'bool', name: 'witness_approved', required: false },
        { type: 'text', name: 'witness_note', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_proofs_contract ON commitment_proofs (contract)',
        'CREATE INDEX idx_proofs_user ON commitment_proofs (user)',
        'CREATE INDEX idx_proofs_phash ON commitment_proofs (perceptual_hash)',
      ],
    });
    app.save(commitmentProofs);
  },
  (app) => {
    // Rollback
    const commitmentProofs = app.findCollectionByNameOrId('commitment_proofs');
    if (commitmentProofs) app.delete(commitmentProofs);

    const commitmentContracts = app.findCollectionByNameOrId('commitment_contracts');
    if (commitmentContracts) app.delete(commitmentContracts);

    const antiCharities = app.findCollectionByNameOrId('anti_charity_entities');
    if (antiCharities) app.delete(antiCharities);
  }
);
