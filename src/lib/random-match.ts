/**
 * Pure server-side Random Match queue and live chat message validator.
 * Zero simulated bots or fake timers — matches only real authenticated users currently waiting.
 */

export const MAX_SESSION_CHAT_LENGTH = 500;
export const MAX_CLIENT_MESSAGE_ID_LENGTH = 64;

export interface RandomMatchCandidate {
  userId: string;
  blockedUserIds: ReadonlySet<string>;
  interestIds: ReadonlySet<string>;
  enqueuedAt: number;
}

export interface RandomMatchEnqueueInput {
  userId: string;
  blockedUserIds?: Iterable<string>;
  interestIds?: Iterable<string>;
  nowMs?: number;
}

export type RandomMatchEnqueueResult =
  | {
      matched: true;
      initiatorUserId: string;
      inviteeUserId: string;
      sharedInterestCount: number;
    }
  | {
      matched: false;
      waitingCount: number;
    };

export interface ChatValidationResult {
  valid: boolean;
  value: string;
  error?: string;
}

/**
 * Validates and trims a real-time session chat message.
 * Strips null bytes and enforces strict 1..500 character bounds.
 */
export function validateSessionChatMessage(raw: unknown): ChatValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Message text must be a string.' };
  }

  // Strip null bytes and normalize line endings without injecting HTML
  const cleaned = raw.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim();
  if (cleaned.length === 0) {
    return { valid: false, value: '', error: 'Message cannot be empty.' };
  }

  if (cleaned.length > MAX_SESSION_CHAT_LENGTH) {
    return {
      valid: false,
      value: cleaned.slice(0, MAX_SESSION_CHAT_LENGTH),
      error: `Message must be ${MAX_SESSION_CHAT_LENGTH} characters or fewer.`,
    };
  }

  return { valid: true, value: cleaned };
}

function countSharedInterests(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const id of smaller) {
    if (larger.has(id)) {
      shared += 1;
    }
  }
  return shared;
}

/**
 * Deterministic, block-aware live matchmaking queue.
 * Pairs waiting users immediately when compatible (non-blocked in either direction),
 * preferring the candidate with the most shared interests and breaking ties by longest wait.
 */
export class RandomMatchQueue {
  private readonly waiting = new Map<string, RandomMatchCandidate>();

  public enqueue(input: RandomMatchEnqueueInput): RandomMatchEnqueueResult {
    const userId = input.userId.trim();
    if (!userId) {
      return { matched: false, waitingCount: this.waiting.size };
    }

    const blockedSet = new Set<string>(input.blockedUserIds ?? []);
    const interestSet = new Set<string>(input.interestIds ?? []);
    const nowMs = input.nowMs ?? Date.now();

    // Remove stale self entry before searching so re-enqueuing is idempotent and updates block/interest sets
    this.waiting.delete(userId);

    let bestCandidate: RandomMatchCandidate | null = null;
    let bestSharedCount = -1;

    for (const candidate of this.waiting.values()) {
      if (candidate.userId === userId) continue;
      // Enforce strict bidirectional block exclusion
      if (blockedSet.has(candidate.userId) || candidate.blockedUserIds.has(userId)) {
        continue;
      }

      const shared = countSharedInterests(interestSet, candidate.interestIds);
      if (
        !bestCandidate ||
        shared > bestSharedCount ||
        (shared === bestSharedCount && candidate.enqueuedAt < bestCandidate.enqueuedAt)
      ) {
        bestCandidate = candidate;
        bestSharedCount = shared;
      }
    }

    if (bestCandidate) {
      this.waiting.delete(bestCandidate.userId);
      return {
        matched: true,
        // Earlier waiter initiates so deterministic role assignment is stable
        initiatorUserId: bestCandidate.userId,
        inviteeUserId: userId,
        sharedInterestCount: Math.max(0, bestSharedCount),
      };
    }

    this.waiting.set(userId, {
      userId,
      blockedUserIds: blockedSet,
      interestIds: interestSet,
      enqueuedAt: nowMs,
    });

    return {
      matched: false,
      waitingCount: this.waiting.size,
    };
  }

  public leave(userId: string): boolean {
    return this.waiting.delete(userId);
  }

  public has(userId: string): boolean {
    return this.waiting.has(userId);
  }

  public getWaitingCount(): number {
    return this.waiting.size;
  }

  public clear(): void {
    this.waiting.clear();
  }
}
