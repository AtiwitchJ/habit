import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEscalatingStake,
  calculateHammingDistance,
  computeDifferenceHashFromGrayscale,
  validateSubmissionEligibility,
  resolveContractDayOutcome,
  generateRefereeWitnessToken,
  verifyRefereeWitnessToken,
  calculateProspectTheoryPain,
  evaluateAntiCheatScreenSpoofRisk,
  type CommitmentContract,
  type ProofSubmission
} from '../src/commitment.ts';

test('calculateEscalatingStake accurately scales according to Beeminder ladder', () => {
  const base = 500; // $5.00
  assert.equal(calculateEscalatingStake(base, 0), 500); // 1x
  assert.equal(calculateEscalatingStake(base, 1), 1000); // 2x
  assert.equal(calculateEscalatingStake(base, 2), 3000); // 6x
  assert.equal(calculateEscalatingStake(base, 3), 9000); // 18x
  assert.equal(calculateEscalatingStake(base, 4), 27000); // 54x
  assert.equal(calculateEscalatingStake(base, 10), 27000); // Clamped at 54x
  assert.equal(calculateEscalatingStake(0, 3), 0);
});

test('calculateHammingDistance computes exact bit differences between hex hashes', () => {
  const hashA = '0123456789abcdef';
  const hashB = '0123456789abcdef';
  assert.equal(calculateHammingDistance(hashA, hashB), 0); // Identical

  // '0' is 0000, '1' is 0001 -> 1 bit difference
  const hashC = '1123456789abcdef';
  assert.equal(calculateHammingDistance(hashA, hashC), 1);

  // '0' is 0000, 'f' is 1111 -> 4 bit differences
  const hashD = 'f123456789abcdef';
  assert.equal(calculateHammingDistance(hashA, hashD), 4);

  // Mismatched length fallback
  assert.equal(calculateHammingDistance('abc', 'abcdef'), 64);
  assert.equal(calculateHammingDistance('', ''), 64);
});

test('computeDifferenceHashFromGrayscale converts 9x8 matrix into 16-hex character dHash', () => {
  // Create 72 alternating values: 9 columns, 8 rows
  const luminances: number[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 9; x++) {
      // Ascending luminance: left < right -> bit is 0
      luminances.push(x * 20);
    }
  }

  const hashAsc = computeDifferenceHashFromGrayscale(luminances);
  assert.equal(hashAsc.length, 16);
  assert.equal(hashAsc, '0000000000000000'); // All left < right -> all 0s

  // Descending luminance: left > right -> bit is 1
  const descLuminances: number[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 9; x++) {
      descLuminances.push((8 - x) * 20);
    }
  }
  const hashDesc = computeDifferenceHashFromGrayscale(descLuminances);
  assert.equal(hashDesc.length, 16);
  assert.equal(hashDesc, 'ffffffffffffffff'); // All left > right -> all 1s
});

test('validateSubmissionEligibility enforces active contract, freshness, and anti-duplicate rules', () => {
  const contract: CommitmentContract = {
    id: 'contract_1',
    habitId: 'habit_run',
    userId: 'user_alex',
    status: 'active',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    targetDaysOfWeek: [1, 2, 3, 4, 5],
    deadlineTime: '08:30:00',
    graceMinutes: 15,
    stake: {
      type: 'financial_anti_charity',
      amount: 1000,
      currency: 'USD'
    },
    requiresAiProof: true,
    requiresWitnessProof: false,
    aiVerificationPrompt: 'Running shoes outdoors',
    consecutiveBreaches: 0,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z'
  };

  const now = 1732626000000;
  const validSubmission: ProofSubmission = {
    id: 'sub_1',
    contractId: 'contract_1',
    habitId: 'habit_run',
    userId: 'user_alex',
    capturedAt: new Date(now).toISOString(),
    submittedAt: new Date(now).toISOString(),
    perceptualHash: 'a1b2c3d4e5f60718',
    mimeType: 'image/jpeg',
    metadata: {
      clientTimestamp: now - 30000, // 30s ago
      hasGps: true
    }
  };

  // 1. Valid submission
  const result1 = validateSubmissionEligibility(contract, validSubmission, ['ffffffffffffffff'], now);
  assert.equal(result1.eligible, true);

  // 2. Draft contract cannot receive proof
  const draftContract = { ...contract, status: 'draft' as const };
  const result2 = validateSubmissionEligibility(draftContract, validSubmission, [], now);
  assert.equal(result2.eligible, false);
  assert.match(result2.failureReason!, /draft state/);

  // 3. Stale photo timestamp (> 300 seconds)
  const staleSubmission = {
    ...validSubmission,
    metadata: { ...validSubmission.metadata, clientTimestamp: now - 350000 }
  };
  const result3 = validateSubmissionEligibility(contract, staleSubmission, [], now);
  assert.equal(result3.eligible, false);
  assert.match(result3.failureReason!, /stale or device clock was manipulated/);

  // 4. Duplicate image recycle (Hamming distance <= 8)
  const pastHashes = ['a1b2c3d4e5f60719']; // Exactly 1 bit flip from a1b2c3d4e5f60718
  const result4 = validateSubmissionEligibility(contract, validSubmission, pastHashes, now);
  assert.equal(result4.eligible, false);
  assert.match(result4.failureReason!, /Duplicate or recycled photo detected/);
});

test('resolveContractDayOutcome handles deadline expiry, AI vision certainty, and referee disputes', () => {
  const contract: CommitmentContract = {
    id: 'contract_1',
    habitId: 'habit_gym',
    userId: 'user_bob',
    status: 'active',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    targetDaysOfWeek: [1, 2, 3, 4, 5],
    deadlineTime: '09:00:00',
    graceMinutes: 10,
    stake: {
      type: 'financial_anti_charity',
      amount: 1000, // $10.00
      currency: 'USD'
    },
    requiresAiProof: true,
    requiresWitnessProof: false,
    aiVerificationPrompt: 'Treadmill screen showing distance',
    consecutiveBreaches: 1, // 2x multiplier
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z'
  };

  // 1. Deadline passed with no submission -> Breached & forfeit
  const resNoSub = resolveContractDayOutcome(contract, undefined, true);
  assert.equal(resNoSub.newStatus, 'breached');
  assert.equal(resNoSub.action, 'forfeit_escrow');
  assert.equal(resNoSub.forfeitAmount, 2000); // $10 * 2x multiplier

  // 2. High confidence AI approval -> Completed & preserve
  const approvedSub: ProofSubmission = {
    id: 'sub_good',
    contractId: 'contract_1',
    habitId: 'habit_gym',
    userId: 'user_bob',
    capturedAt: new Date().toISOString(),
    submittedAt: new Date().toISOString(),
    perceptualHash: '1234567890abcdef',
    mimeType: 'image/jpeg',
    metadata: { clientTimestamp: Date.now(), hasGps: false },
    aiEvaluation: {
      evaluatedAt: new Date().toISOString(),
      isApproved: true,
      confidence: 0.95,
      detectedItems: ['treadmill', 'running shoes']
    }
  };
  const resApproved = resolveContractDayOutcome(contract, approvedSub, false);
  assert.equal(resApproved.newStatus, 'completed');
  assert.equal(resApproved.action, 'preserve_escrow');

  // 3. High confidence AI rejection -> Breached & forfeit
  const rejectedSub: ProofSubmission = {
    ...approvedSub,
    aiEvaluation: {
      evaluatedAt: new Date().toISOString(),
      isApproved: false,
      confidence: 0.92,
      detectedItems: ['living room sofa', 'tv screen'],
      rejectionReason: 'No gym or treadmill detected'
    }
  };
  const resRejected = resolveContractDayOutcome(contract, rejectedSub, false);
  assert.equal(resRejected.newStatus, 'breached');
  assert.equal(resRejected.action, 'forfeit_escrow');
  assert.equal(resRejected.forfeitAmount, 2000);

  // 4. Witness required workflow
  const contractWithWitness: CommitmentContract = {
    ...contract,
    requiresWitnessProof: true
  };
  // AI approved but awaiting witness
  const resAwaitingWitness = resolveContractDayOutcome(contractWithWitness, approvedSub, false);
  assert.equal(resAwaitingWitness.newStatus, 'verifying');
  assert.equal(resAwaitingWitness.action, 'await_referee');

  // Witness approves
  const witnessApprovedSub: ProofSubmission = {
    ...approvedSub,
    witnessEvaluation: {
      witnessId: 'user_referee',
      evaluatedAt: new Date().toISOString(),
      isApproved: true,
      note: 'Verified in person'
    }
  };
  const resWitnessApproved = resolveContractDayOutcome(contractWithWitness, witnessApprovedSub, false);
  assert.equal(resWitnessApproved.newStatus, 'completed');
  assert.equal(resWitnessApproved.action, 'preserve_escrow');

  // Witness rejects
  const witnessRejectedSub: ProofSubmission = {
    ...approvedSub,
    witnessEvaluation: {
      witnessId: 'user_referee',
      evaluatedAt: new Date().toISOString(),
      isApproved: false,
      note: 'Cheating detected'
    }
  };
  const resWitnessRejected = resolveContractDayOutcome(contractWithWitness, witnessRejectedSub, false);
  assert.equal(resWitnessRejected.newStatus, 'breached');
  assert.equal(resWitnessRejected.action, 'forfeit_escrow');
});

test('generateRefereeWitnessToken & verifyRefereeWitnessToken work with tamper resistance and expiry', () => {
  const salt = 'habit_super_secret_salt_2026';
  const now = 1732626000000;
  const expiry = now + 3600000; // 1 hour later

  const token = generateRefereeWitnessToken('c_101', 's_202', salt, expiry);
  assert.ok(token.includes('.'));

  // Valid token
  const verified = verifyRefereeWitnessToken(token, salt, now + 1000);
  assert.equal(verified.valid, true);
  assert.equal(verified.contractId, 'c_101');
  assert.equal(verified.submissionId, 's_202');
  assert.equal(verified.expired, false);

  // Expired token
  const expired = verifyRefereeWitnessToken(token, salt, now + 4000000);
  assert.equal(expired.valid, false);
  assert.equal(expired.expired, true);

  // Tampered salt
  const tampered = verifyRefereeWitnessToken(token, 'wrong_salt', now);
  assert.equal(tampered.valid, false);

  // Corrupted token string
  const corrupted = verifyRefereeWitnessToken('not-a-token', salt, now);
  assert.equal(corrupted.valid, false);
});

test('calculateProspectTheoryPain models psychological loss aversion curve accurately', () => {
  assert.equal(calculateProspectTheoryPain(0), 0);
  // V($10) with lambda = 2.25, alpha = 0.88 -> -2.25 * (10^0.88) ≈ -17.07
  const pain10 = calculateProspectTheoryPain(10);
  assert.ok(pain10 < -15 && pain10 > -19);

  // Pain grows sub-linearly but strongly negative
  const pain100 = calculateProspectTheoryPain(100);
  assert.ok(pain100 < pain10);
});

test('evaluateAntiCheatScreenSpoofRisk computes combined spoof risk and threshold', () => {
  // Clean live camera photo
  const clean = evaluateAntiCheatScreenSpoofRisk({
    moireScore: 0.1,
    bezelReflectionScore: 0.05,
    exifTampered: false
  });
  assert.equal(clean.isSpoofed, false);
  assert.ok(clean.spoofRisk < 0.2);

  // Screen photo with heavy moiré and bezel reflection
  const spoofed = evaluateAntiCheatScreenSpoofRisk({
    moireScore: 0.85,
    bezelReflectionScore: 0.70,
    exifTampered: true
  });
  assert.equal(spoofed.isSpoofed, true);
  assert.ok(spoofed.spoofRisk >= 0.70);
});
