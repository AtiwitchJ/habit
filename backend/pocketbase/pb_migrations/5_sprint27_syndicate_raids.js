/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 27: Cooperative Syndicate Raids, Asynchronous Body Doubling & Shielded Social Synergy:
// 1. syndicate_raid_quests: Boss raid instances, HP tracking, party Aegis shield, and glitch energy accumulator.
// 2. syndicate_raid_participants: Participant records, class archetypes, contribution stats, and autonomous compassionate sanctuary flag.
// 3. syndicate_aura_echoes: Ephemeral asynchronous body-doubling presence beacons and micro-spark counters.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. syndicate_raid_quests
    const raidQuests = new Collection({
      type: 'base',
      name: 'syndicate_raid_quests',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: null,
      fields: [
        { type: 'text', name: 'template_id', required: true, max: 64 },
        { type: 'text', name: 'boss_name', required: true, max: 128 },
        { type: 'text', name: 'boss_avatar', required: true, max: 16 },
        { type: 'number', name: 'max_hp', required: true, min: 1 },
        { type: 'number', name: 'current_hp', required: true, min: 0 },
        { type: 'number', name: 'party_aegis_shield', required: true, min: 0 },
        { type: 'number', name: 'boss_glitch_energy', required: true, min: 0 },
        { type: 'number', name: 'boss_attack_power', required: true, min: 1 },
        { type: 'number', name: 'enrage_phase', required: true, min: 1, max: 3 },
        { type: 'select', name: 'status', required: true, maxSelect: 1, values: ['recruiting', 'active', 'victory', 'failed', 'expired'] },
        { type: 'text', name: 'started_at', required: true, max: 64 },
        { type: 'text', name: 'expires_at', required: true, max: 64 },
        { type: 'bool', name: 'distortion_active', required: false },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_srq_status ON syndicate_raid_quests (status)',
        'CREATE INDEX idx_srq_expires ON syndicate_raid_quests (expires_at)',
      ],
    });
    app.save(raidQuests);

    // 2. syndicate_raid_participants
    const participants = new Collection({
      type: 'base',
      name: 'syndicate_raid_participants',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
      updateRule: '@request.auth.id != ""',
      deleteRule: null,
      fields: [
        { type: 'relation', name: 'quest', required: true, collectionId: raidQuests.id, maxSelect: 1, cascadeDelete: true },
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'text', name: 'display_name', required: true, max: 64 },
        { type: 'select', name: 'archetype', required: true, maxSelect: 1, values: ['vanguard', 'sage', 'guardian', 'ranger'] },
        { type: 'number', name: 'level', required: true, min: 1 },
        { type: 'number', name: 'streak', required: true, min: 0 },
        { type: 'number', name: 'damage_dealt', required: true, min: 0 },
        { type: 'number', name: 'shield_contributed', required: true, min: 0 },
        { type: 'number', name: 'checkin_count', required: true, min: 0 },
        { type: 'text', name: 'last_active_at', required: true, max: 64 },
        { type: 'bool', name: 'in_sanctuary', required: false },
        { type: 'select', name: 'sanctuary_reason', required: false, maxSelect: 1, values: ['illness', 'mental_exhaustion', 'travel', 'low_battery', 'family_emergency'] },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_srp_quest_user ON syndicate_raid_participants (quest, user)',
        'CREATE INDEX idx_srp_user ON syndicate_raid_participants (user)',
      ],
    });
    app.save(participants);

    // 3. syndicate_aura_echoes
    const echoes = new Collection({
      type: 'base',
      name: 'syndicate_aura_echoes',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
      updateRule: '@request.auth.id != ""',
      deleteRule: 'user = @request.auth.id',
      fields: [
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'text', name: 'display_name', required: true, max: 64 },
        { type: 'text', name: 'habit_name', required: true, max: 128 },
        { type: 'text', name: 'category', required: true, max: 64 },
        { type: 'text', name: 'mood', required: false, max: 64 },
        { type: 'text', name: 'expires_at', required: true, max: 64 },
        { type: 'json', name: 'sparks_received', required: false, maxSize: 10000 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_sae_user ON syndicate_aura_echoes (user)',
        'CREATE INDEX idx_sae_expires ON syndicate_aura_echoes (expires_at)',
      ],
    });
    app.save(echoes);
  },
  (app) => {
    const echoes = app.findCollectionByNameOrId('syndicate_aura_echoes');
    if (echoes) app.delete(echoes);

    const participants = app.findCollectionByNameOrId('syndicate_raid_participants');
    if (participants) app.delete(participants);

    const raidQuests = app.findCollectionByNameOrId('syndicate_raid_quests');
    if (raidQuests) app.delete(raidQuests);
  }
);
