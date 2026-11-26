/**
 * @file packages/core/src/commitment.ts
 * @description High-Stakes Commitment Contracts, Anti-Charity Escrow & Multi-Modal Proof Verification Engine
 * Benchmark: Beeminder, stickK, Forfeit & Akrasia Prevention Protocols
 */

export type ContractStakeType = 
  | 'gamified_xp' 
  | 'guild_pool' 
  | 'financial_anti_charity' 
  | 'soulbound_inventory';

export type ContractStatus = 
  | 'draft'
  | 'active'
  | 'window_open'
  | 'verifying'
  | 'completed'
  | 'breached'
  | 'disputed'
  | 'cancelled';

export interface AntiCharityRecipient {
  id: string;
  name: string;
  category: 'politics' | 'sports_rival' | 'ideology' | 'rival_institution';
  description: string;
  logoUrl?: string;
  donationUrl?: string;
}

export interface ContractStake {
  type: ContractStakeType;
  amount: number; // XP amount, Gold coins, or Monetary Cents (e.g. 1000 = $10.00)
  currency?: string; // 'THB' | 'USD' | 'XP' | 'GOLD'
  antiCharity?: AntiCharityRecipient;
  refereeUserId?: string;
  refereeContact?: string; // Email or Phone for magic link
}

export interface ProofSubmission {
  id: string;
  contractId: string;
  habitId: string;
  userId: string;
  capturedAt: string; // ISO 8601
  submittedAt: string; // ISO 8601
  perceptualHash: string; // 64-bit hex dHash
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png';
  metadata: {
    clientTimestamp: number;
    deviceOrientation?: string;
    hasGps: boolean;
    latitude?: number;
    longitude?: number;
  };
  aiEvaluation?: {
    evaluatedAt: string;
    isApproved: boolean;
    confidence: number; // 0.00 to 1.00
    detectedItems: string[];
    rejectionReason?: string;
    spoofRiskScore?: number; // 0.00 (clean) to 1.00 (screen moiré/tamper)
  };
  witnessEvaluation?: {
    witnessId: string;
    evaluatedAt: string;
    isApproved: boolean;
    note?: string;
  };
}

export interface CommitmentContract {
  id: string;
  habitId: string;
  userId: string;
  status: ContractStatus;
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
  targetDaysOfWeek: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  deadlineTime: string; // 'HH:mm:ss' (e.g. '08:30:00')
  graceMinutes: number; // e.g. 15 minutes buffer
  stake: ContractStake;
  escrowReferenceId?: string; // PaymentIntent ID or Locked Item ID
  requiresAiProof: boolean;
  requiresWitnessProof: boolean;
  aiVerificationPrompt: string; // e.g. "User must show running shoes outside on pavement"
  consecutiveBreaches: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Calculates the escalating stinger penalty if the user repeatedly defaults
 * Modeled after Beeminder's exponential ladder: $base -> 2x -> 6x -> 18x -> 54x
 */
export function calculateEscalatingStake(baseAmount: number, consecutiveBreaches: number): number {
  if (baseAmount <= 0) return 0;
  if (consecutiveBreaches <= 0) return baseAmount;
  const multipliers = [1, 2, 6, 18, 54];
  const index = Math.min(consecutiveBreaches, multipliers.length - 1);
  return baseAmount * multipliers[index];
}

/**
 * Computes the Hamming Distance between two 64-bit hex perceptual hashes.
 * A distance <= 8 indicates an almost identical or recycled image.
 */
export function calculateHammingDistance(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 64;
  
  let distance = 0;
  for (let i = 0; i < hashA.length; i++) {
    const valA = parseInt(hashA[i], 16);
    const valB = parseInt(hashB[i], 16);
    if (isNaN(valA) || isNaN(valB)) return 64;
    let xor = valA ^ valB;
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

/**
 * Computes 64-bit Difference Hash (dHash) from a 9x8 grayscale luminance array (72 numbers).
 * Pure arithmetic implementation for headless environments (no Canvas/DOM required).
 */
export function computeDifferenceHashFromGrayscale(luminances: number[]): string {
  if (!luminances || luminances.length < 72) {
    throw new Error('Luminance array must contain at least 72 values (9x8 matrix).');
  }

  let hashBits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const leftIdx = y * 9 + x;
      const rightIdx = y * 9 + (x + 1);
      const leftLum = luminances[leftIdx] ?? 0;
      const rightLum = luminances[rightIdx] ?? 0;
      hashBits += leftLum > rightLum ? '1' : '0';
    }
  }

  let hexHash = '';
  for (let i = 0; i < 64; i += 4) {
    hexHash += parseInt(hashBits.substring(i, i + 4), 2).toString(16);
  }
  return hexHash;
}

/**
 * Validates whether a proof submission is eligible for processing.
 * Checks contract state, anti-exif tampering clock drift, and duplicate image history.
 */
export function validateSubmissionEligibility(
  contract: CommitmentContract,
  submission: ProofSubmission,
  historicalHashes: string[],
  nowMs: number = Date.now()
): { eligible: boolean; failureReason?: string } {
  // 1. Contract state check
  if (contract.status !== 'active' && contract.status !== 'window_open') {
    return { 
      eligible: false, 
      failureReason: `Contract is in ${contract.status} state, not accepting proofs.` 
    };
  }

  // 2. Timestamp Freshness check (Anti-Exif tampering / spoof)
  const clientTime = submission.metadata.clientTimestamp;
  const timeDriftSeconds = Math.abs(nowMs - clientTime) / 1000;
  if (timeDriftSeconds > 300) { // Max 5 minutes client-server clock drift
    return { 
      eligible: false, 
      failureReason: 'Photo timestamp is stale or device clock was manipulated (>5 mins drift).' 
    };
  }

  // 3. Check for Duplicate Image Recycle (pHash collision)
  for (const pastHash of historicalHashes) {
    const diff = calculateHammingDistance(submission.perceptualHash, pastHash);
    if (diff <= 8) {
      return { 
        eligible: false, 
        failureReason: `Duplicate or recycled photo detected (Hamming distance ${diff} <= 8). Anti-Cheat violation.` 
      };
    }
  }

  return { eligible: true };
}

/**
 * Evaluates contract status when proof has been verified or when deadline has passed
 */
export function resolveContractDayOutcome(
  contract: CommitmentContract,
  submission?: ProofSubmission,
  isDeadlinePassed: boolean = false
): { 
  newStatus: ContractStatus; 
  action: 'preserve_escrow' | 'forfeit_escrow' | 'await_referee';
  forfeitAmount?: number;
} {
  // No submission provided
  if (!submission) {
    if (isDeadlinePassed) {
      const forfeit = calculateEscalatingStake(contract.stake.amount, contract.consecutiveBreaches);
      return { 
        newStatus: 'breached', 
        action: 'forfeit_escrow',
        forfeitAmount: forfeit 
      };
    }
    return { newStatus: 'window_open', action: 'preserve_escrow' };
  }

  // If witness evaluation is required, witness has final verdict
  if (contract.requiresWitnessProof) {
    if (submission.witnessEvaluation) {
      if (submission.witnessEvaluation.isApproved) {
        return { newStatus: 'completed', action: 'preserve_escrow' };
      } else {
        const forfeit = calculateEscalatingStake(contract.stake.amount, contract.consecutiveBreaches);
        return { 
          newStatus: 'breached', 
          action: 'forfeit_escrow',
          forfeitAmount: forfeit 
        };
      }
    }
    // No witness evaluation yet
    if (submission.aiEvaluation && !submission.aiEvaluation.isApproved && submission.aiEvaluation.confidence >= 0.85) {
      return { newStatus: 'disputed', action: 'await_referee' };
    }
    return { newStatus: 'verifying', action: 'await_referee' };
  }

  // High confidence AI rejection (confidence >= 0.85)
  if (submission.aiEvaluation && !submission.aiEvaluation.isApproved && submission.aiEvaluation.confidence >= 0.85) {
    const forfeit = calculateEscalatingStake(contract.stake.amount, contract.consecutiveBreaches);
    return { 
      newStatus: 'breached', 
      action: 'forfeit_escrow',
      forfeitAmount: forfeit 
    };
  }

  // High confidence AI approval (confidence >= 0.85)
  if (submission.aiEvaluation && submission.aiEvaluation.isApproved && submission.aiEvaluation.confidence >= 0.85) {
    return { newStatus: 'completed', action: 'preserve_escrow' };
  }

  // Default fallback if AI was marginally approved
  if (submission.aiEvaluation?.isApproved) {
    return { newStatus: 'completed', action: 'preserve_escrow' };
  }

  // If AI was marginally rejected and no witness is assigned
  if (submission.aiEvaluation && !submission.aiEvaluation.isApproved) {
    const forfeit = calculateEscalatingStake(contract.stake.amount, contract.consecutiveBreaches);
    return { 
      newStatus: 'breached', 
      action: 'forfeit_escrow',
      forfeitAmount: forfeit 
    };
  }

  return { newStatus: 'completed', action: 'preserve_escrow' };
}

/**
 * Generates a stateless signed Referee Witness token with expiration timestamp
 */
export function generateRefereeWitnessToken(
  contractId: string, 
  submissionId: string, 
  salt: string, 
  expiryMs: number
): string {
  const payload = `${contractId}:${submissionId}:${expiryMs}`;
  let signature = 0;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    const saltCode = salt.charCodeAt(i % salt.length) || 17;
    signature = ((signature << 5) - signature + (code ^ saltCode)) | 0;
  }
  const hexSig = Math.abs(signature).toString(16).padStart(8, '0');
  const base64Payload = Buffer.from(payload).toString('base64url');
  return `${base64Payload}.${hexSig}`;
}

/**
 * Validates a stateless Referee Witness token
 */
export function verifyRefereeWitnessToken(
  token: string, 
  salt: string, 
  nowMs: number = Date.now()
): { valid: boolean; contractId?: string; submissionId?: string; expired?: boolean } {
  try {
    const [base64Payload, hexSig] = token.split('.');
    if (!base64Payload || !hexSig) return { valid: false };

    const payload = Buffer.from(base64Payload, 'base64url').toString('utf-8');
    const [contractId, submissionId, expiryStr] = payload.split(':');
    if (!contractId || !submissionId || !expiryStr) return { valid: false };

    const expiryMs = parseInt(expiryStr, 10);
    if (isNaN(expiryMs)) return { valid: false };

    // Verify signature
    let signature = 0;
    for (let i = 0; i < payload.length; i++) {
      const code = payload.charCodeAt(i);
      const saltCode = salt.charCodeAt(i % salt.length) || 17;
      signature = ((signature << 5) - signature + (code ^ saltCode)) | 0;
    }
    const expectedHexSig = Math.abs(signature).toString(16).padStart(8, '0');
    if (hexSig !== expectedHexSig) return { valid: false };

    if (nowMs > expiryMs) {
      return { valid: false, contractId, submissionId, expired: true };
    }

    return { valid: true, contractId, submissionId, expired: false };
  } catch {
    return { valid: false };
  }
}

/**
 * Evaluates Prospect Theory psychological pain score:
 * V(x) = -lambda * x^alpha (where lambda ~ 2.25 to 2.50)
 */
export function calculateProspectTheoryPain(
  lossAmount: number, 
  lambda: number = 2.25, 
  alpha: number = 0.88
): number {
  if (lossAmount <= 0) return 0;
  return -lambda * Math.pow(lossAmount, alpha);
}

/**
 * Evaluates screen spoofing risk (moiré patterns, bezel reflection, EXIF tampering)
 */
export function evaluateAntiCheatScreenSpoofRisk(metrics: {
  moireScore: number; // 0.00 to 1.00
  bezelReflectionScore: number; // 0.00 to 1.00
  exifTampered: boolean;
}): { spoofRisk: number; isSpoofed: boolean } {
  let risk = (metrics.moireScore * 0.5) + (metrics.bezelReflectionScore * 0.3);
  if (metrics.exifTampered) {
    risk += 0.4;
  }
  const normalizedRisk = Math.min(1.0, Math.max(0.0, risk));
  return {
    spoofRisk: Number(normalizedRisk.toFixed(3)),
    isSpoofed: normalizedRisk >= 0.70
  };
}
