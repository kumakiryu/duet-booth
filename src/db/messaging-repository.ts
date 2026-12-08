import { and, asc, desc, eq, gt, inArray, lt, lte, or, sql } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import {
  blocks,
  connections,
  conversationParticipants,
  conversations,
  messageAttachments,
  messageReactions,
  messageRequests,
  messages,
  photoAssets,
  photoConsents,
  photoShares,
  photos,
  privacyPreferences,
  profiles,
  userInterests,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import {
  MESSAGE_REQUEST_TTL_MS,
  buildMessagePreview,
  canEmitTypingIndicator,
  canShowReadReceiptsBetween,
  canonicalConversationPair,
  decodeMessageCursor,
  encodeMessageCursor,
  evaluateMessageEditEligibility,
  isValidUuid,
  resolveMessagingOnlineStatus,
  summarizeReactions,
  validateConversationTheme,
  validateIdempotencyKey,
  validateMessageRequestText,
  validateMessageText,
  validateReactionEmoji,
  type ConversationStatus,
  type ConversationThemeId,
  type MessageReactionEmoji,
  type MessageReactionSummary,
  type MessageRequestStatus,
  type MessageType,
} from '../lib/messaging.ts';
import { validateUsername } from '../lib/validation.ts';

function wrapMessagingDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'MESSAGING_DATABASE_ERROR',
    'Unable to complete your messaging request right now. Please try again.',
    { cause: error }
  );
}

function isUniqueViolation(err: unknown): boolean {
  const pgErr = err as { code?: string; cause?: { code?: string } } | null;
  return pgErr?.code === '23505' || pgErr?.cause?.code === '23505';
}

export interface MessagingPeerSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  onlineStatus: string | null;
  accountActive: boolean;
}

export interface ConversationListItem {
  id: string;
  status: ConversationStatus;
  theme: ConversationThemeId;
  peer: MessagingPeerSummary;
  areMutuallyConnected: boolean;
  isBlocked: boolean;
  isBlockedByMe: boolean;
  isBlockedByPeer: boolean;
  lastMessageId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  lastMessageType: MessageType | null;
  unreadCount: number;
  markedUnread: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetailView extends ConversationListItem {
  canSendMessages: boolean;
  canShowReadReceipts: boolean;
  canShowTypingIndicators: boolean;
  peerLastReadMessageId: string | null;
  peerLastReadAt: string | null;
  myLastReadMessageId: string | null;
  myLastReadAt: string | null;
}

export interface MessageAttachmentView {
  id: string;
  photoId: string | null;
  assetId: string | null;
  thumbnailAssetId: string | null;
  status: 'active' | 'revoked' | 'deleted' | 'restricted';
  title: string;
  width: number | null;
  height: number | null;
  mimeType: string | null;
}

export interface MessageReplyPreview {
  id: string;
  senderId: string | null;
  senderDisplayName: string;
  messageType: MessageType;
  bodyPreview: string;
  isDeletedForEveryone: boolean;
}

export interface MessageItemView {
  id: string;
  conversationId: string;
  senderId: string | null;
  messageType: MessageType;
  body: string;
  replyToMessageId: string | null;
  replyTo: MessageReplyPreview | null;
  idempotencyKey: string | null;
  editedAt: string | null;
  isDeletedForEveryone: boolean;
  deletedForEveryoneAt: string | null;
  attachments: MessageAttachmentView[];
  reactions: MessageReactionSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface MessageRequestItemView {
  id: string;
  direction: 'incoming' | 'outgoing';
  status: MessageRequestStatus;
  initialMessage: string;
  conversationId: string | null;
  peer: MessagingPeerSummary;
  sharedInterestCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface MessagingUnreadSummary {
  totalUnreadMessages: number;
  unreadConversations: number;
  pendingIncomingRequests: number;
}

interface TargetUserRecord {
  userId: string;
  accountStatus: string;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  availabilityStatus: string;
  showOnlineStatus: string;
  showReadReceipts: boolean;
  showTypingIndicators: boolean;
  allowMessageRequests: string;
}

async function resolveMessagingTarget(input: {
  targetUserId?: string;
  targetUsername?: string;
}): Promise<TargetUserRecord | null> {
  if (input.targetUserId) {
    const cleaned = input.targetUserId.trim().toLowerCase();
    if (!isValidUuid(cleaned)) {
      throw new DomainError(400, 'INVALID_TARGET', 'Valid targetUserId is required.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        availabilityStatus: profiles.availabilityStatus,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
        showReadReceipts: privacyPreferences.showReadReceipts,
        showTypingIndicators: privacyPreferences.showTypingIndicators,
        allowMessageRequests: privacyPreferences.allowMessageRequests,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .innerJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
      .where(eq(users.id, cleaned))
      .limit(1);
    return row ?? null;
  }

  if (input.targetUsername) {
    const check = validateUsername(input.targetUsername);
    if (!check.valid) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Member not found.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        availabilityStatus: profiles.availabilityStatus,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
        showReadReceipts: privacyPreferences.showReadReceipts,
        showTypingIndicators: privacyPreferences.showTypingIndicators,
        allowMessageRequests: privacyPreferences.allowMessageRequests,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .innerJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
      .where(eq(profiles.username, check.normalized))
      .limit(1);
    return row ?? null;
  }

  throw new DomainError(400, 'INVALID_TARGET', 'Specify a targetUserId or targetUsername.');
}

async function getBlockStateBetween(
  userId1: string,
  userId2: string
): Promise<{ isBlocked: boolean; isBlockedByFirst: boolean; isBlockedBySecond: boolean }> {
  const rows = await db
    .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, userId1), eq(blocks.blockedId, userId2)),
        and(eq(blocks.blockerId, userId2), eq(blocks.blockedId, userId1))
      )
    );
  const isBlockedByFirst = rows.some((r) => r.blockerId === userId1 && r.blockedId === userId2);
  const isBlockedBySecond = rows.some((r) => r.blockerId === userId2 && r.blockedId === userId1);
  return {
    isBlocked: isBlockedByFirst || isBlockedBySecond,
    isBlockedByFirst,
    isBlockedBySecond,
  };
}

async function areUsersConnected(userId1: string, userId2: string): Promise<boolean> {
  const pair = canonicalConversationPair(userId1, userId2);
  const [row] = await db
    .select({ id: connections.id })
    .from(connections)
    .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
    .limit(1);
  return Boolean(row);
}

async function expireStaleMessageRequests(): Promise<void> {
  const now = new Date();
  await withDbRetry(() =>
    db
      .update(messageRequests)
      .set({ status: 'expired', respondedAt: now, updatedAt: now })
      .where(and(eq(messageRequests.status, 'pending'), lte(messageRequests.expiresAt, now)))
  ).catch(() => {
    // Non-blocking cleanup
  });
}

async function loadConversationAndParticipant(viewerUserId: string, conversationId: string) {
  if (!isValidUuid(conversationId)) {
    throw new DomainError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
  }

  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);

  if (!conv || (conv.userAId !== viewerUserId && conv.userBId !== viewerUserId)) {
    throw new DomainError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
  }

  const peerUserId = conv.userAId === viewerUserId ? conv.userBId : conv.userAId;

  const participantRows = await db
    .select()
    .from(conversationParticipants)
    .where(eq(conversationParticipants.conversationId, conv.id));

  let myParticipant = participantRows.find((p) => p.userId === viewerUserId);
  let peerParticipant = participantRows.find((p) => p.userId === peerUserId);

  if (!myParticipant || !peerParticipant) {
    await db
      .insert(conversationParticipants)
      .values([
        { conversationId: conv.id, userId: conv.userAId },
        { conversationId: conv.id, userId: conv.userBId },
      ])
      .onConflictDoNothing();
    const reloaded = await db
      .select()
      .from(conversationParticipants)
      .where(eq(conversationParticipants.conversationId, conv.id));
    myParticipant = reloaded.find((p) => p.userId === viewerUserId)!;
    peerParticipant = reloaded.find((p) => p.userId === peerUserId)!;
  }

  return { conv, peerUserId, myParticipant, peerParticipant };
}

/**
 * Hydrates raw message rows in batch (zero N+1) with reactions, attachments, and reply quotes.
 */
async function hydrateMessages(
  rawMessages: Array<typeof messages.$inferSelect>,
  viewerUserId: string,
  options: {
    isBlocked: boolean;
    hiddenBeforeAt: Date | null;
    peerDisplayNameMap: Map<string, string>;
  }
): Promise<MessageItemView[]> {
  if (rawMessages.length === 0) return [];

  const msgIds = rawMessages.map((m) => m.id);
  const replyIds = Array.from(
    new Set(
      rawMessages
        .map((m) => m.replyToMessageId)
        .filter((id): id is string => Boolean(id) && !msgIds.includes(id!))
    )
  );

  const [reactionRows, attachmentRows, extraReplyRows] = await Promise.all([
    db.select().from(messageReactions).where(inArray(messageReactions.messageId, msgIds)),
    db.select().from(messageAttachments).where(inArray(messageAttachments.messageId, msgIds)),
    replyIds.length > 0
      ? db.select().from(messages).where(inArray(messages.id, replyIds))
      : Promise.resolve([]),
  ]);

  // Batch load photos & primary assets for attachments
  const photoIds = Array.from(
    new Set(attachmentRows.map((a) => a.photoId).filter((id): id is string => Boolean(id)))
  );
  const assetIds = Array.from(new Set(attachmentRows.map((a) => a.assetId)));

  const [photoRows, assetRows] = await Promise.all([
    photoIds.length > 0
      ? db
          .select({
            id: photos.id,
            title: photos.title,
            deletionStatus: photos.deletionStatus,
            moderationStatus: photos.moderationStatus,
          })
          .from(photos)
          .where(inArray(photos.id, photoIds))
      : Promise.resolve([]),
    assetIds.length > 0
      ? db
          .select({
            id: photoAssets.id,
            width: photoAssets.width,
            height: photoAssets.height,
            mimeType: photoAssets.mimeType,
            status: photoAssets.status,
          })
          .from(photoAssets)
          .where(inArray(photoAssets.id, assetIds))
      : Promise.resolve([]),
  ]);

  const photoMap = new Map(photoRows.map((p) => [p.id, p]));
  const assetMap = new Map(assetRows.map((a) => [a.id, a]));

  const reactionsByMessage = new Map<string, Array<{ emoji: string; userId: string }>>();
  for (const r of reactionRows) {
    const list = reactionsByMessage.get(r.messageId) ?? [];
    list.push({ emoji: r.emoji, userId: r.userId });
    reactionsByMessage.set(r.messageId, list);
  }

  const attachmentsByMessage = new Map<string, MessageAttachmentView[]>();
  for (const a of attachmentRows) {
    const photo = a.photoId ? photoMap.get(a.photoId) : null;
    const asset = assetMap.get(a.assetId);

    let effectiveStatus: MessageAttachmentView['status'] = a.status as 'active' | 'revoked' | 'deleted';
    if (options.isBlocked && a.ownerUserId !== viewerUserId) {
      effectiveStatus = 'revoked';
    } else if (!photo || photo.deletionStatus !== 'active' || !asset || asset.status !== 'uploaded') {
      effectiveStatus = 'deleted';
    } else if (photo.moderationStatus === 'restricted') {
      effectiveStatus = 'restricted';
    }

    const canServeAsset = effectiveStatus === 'active';
    const view: MessageAttachmentView = {
      id: a.id,
      photoId: canServeAsset ? a.photoId : null,
      assetId: canServeAsset ? a.assetId : null,
      thumbnailAssetId: canServeAsset ? a.thumbnailAssetId : null,
      status: effectiveStatus,
      title: canServeAsset ? photo?.title ?? '' : '',
      width: canServeAsset ? asset?.width ?? null : null,
      height: canServeAsset ? asset?.height ?? null : null,
      mimeType: canServeAsset ? asset?.mimeType ?? null : null,
    };
    const list = attachmentsByMessage.get(a.messageId) ?? [];
    list.push(view);
    attachmentsByMessage.set(a.messageId, list);
  }

  const messageLookup = new Map<string, typeof messages.$inferSelect>();
  for (const m of rawMessages) messageLookup.set(m.id, m);
  for (const m of extraReplyRows) messageLookup.set(m.id, m);

  return rawMessages.map((m) => {
    const isDeleted = m.deletedForEveryoneAt !== null;
    let replyTo: MessageReplyPreview | null = null;
    if (m.replyToMessageId) {
      const parent = messageLookup.get(m.replyToMessageId);
      const hiddenParent =
        !parent ||
        parent.hiddenForUserIds.includes(viewerUserId) ||
        (options.hiddenBeforeAt !== null &&
          parent.createdAt.getTime() <= options.hiddenBeforeAt.getTime());

      if (parent && !hiddenParent) {
        const parentDeleted = parent.deletedForEveryoneAt !== null;
        replyTo = {
          id: parent.id,
          senderId: parent.senderId,
          senderDisplayName: parent.senderId
            ? options.peerDisplayNameMap.get(parent.senderId) ?? 'Member'
            : 'DuetBooth',
          messageType: parent.messageType as MessageType,
          bodyPreview: buildMessagePreview({
            messageType: parent.messageType as MessageType,
            body: parent.body,
            deletedForEveryoneAt: parent.deletedForEveryoneAt,
          }),
          isDeletedForEveryone: parentDeleted,
        };
      }
    }

    return {
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      messageType: m.messageType as MessageType,
      body: isDeleted ? '' : m.body,
      replyToMessageId: m.replyToMessageId,
      replyTo,
      idempotencyKey: m.senderId === viewerUserId ? m.idempotencyKey : null,
      editedAt: m.editedAt ? m.editedAt.toISOString() : null,
      isDeletedForEveryone: isDeleted,
      deletedForEveryoneAt: m.deletedForEveryoneAt ? m.deletedForEveryoneAt.toISOString() : null,
      attachments: isDeleted ? [] : attachmentsByMessage.get(m.id) ?? [],
      reactions: isDeleted ? [] : summarizeReactions(reactionsByMessage.get(m.id) ?? [], viewerUserId),
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    };
  });
}

/**
 * Starts or opens a persistent 1:1 conversation with an established mutual connection
 * (or re-opens an existing active conversation).
 * Non-connections without an existing active conversation must go through Message Requests.
 */
export async function startOrGetConversation(
  actorUserId: string,
  input: { targetUserId?: string; targetUsername?: string }
): Promise<{ conversation: ConversationDetailView; created: boolean }> {
  try {
    const target = await resolveMessagingTarget(input);
    if (!target) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Member not found.');
    }
    if (target.userId === actorUserId) {
      throw new DomainError(
        400,
        'SELF_CONVERSATION',
        'You cannot start a conversation with yourself.'
      );
    }
    if (!target.ageVerified18Plus || !target.onboardingCompleted || target.accountStatus !== 'active') {
      throw new DomainError(
        403,
        'RECIPIENT_UNAVAILABLE',
        'This member is currently unavailable for messaging.'
      );
    }

    const blockState = await getBlockStateBetween(actorUserId, target.userId);
    if (blockState.isBlocked) {
      throw new DomainError(
        403,
        'USER_BLOCKED',
        'Messaging is not available between blocked accounts.'
      );
    }

    const pair = canonicalConversationPair(actorUserId, target.userId);
    const lockKey = `msg_conv:${pair.userAId}:${pair.userBId}`;

    const txResult = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

      const [existing] = await tx
        .select()
        .from(conversations)
        .where(
          and(eq(conversations.userAId, pair.userAId), eq(conversations.userBId, pair.userBId))
        )
        .limit(1);

      if (existing && existing.status === 'active') {
        await tx
          .insert(conversationParticipants)
          .values([
            { conversationId: existing.id, userId: pair.userAId },
            { conversationId: existing.id, userId: pair.userBId },
          ])
          .onConflictDoNothing();

        await tx
          .update(conversationParticipants)
          .set({ isArchived: false, updatedAt: new Date() })
          .where(
            and(
              eq(conversationParticipants.conversationId, existing.id),
              eq(conversationParticipants.userId, actorUserId)
            )
          );

        return { conversationId: existing.id, created: false };
      }

      const [conn] = await tx
        .select({ id: connections.id })
        .from(connections)
        .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
        .limit(1);

      if (!conn) {
        throw new DomainError(
          403,
          'MESSAGE_REQUEST_REQUIRED',
          'Send a message request to start a conversation with someone outside your connections.'
        );
      }

      const now = new Date();
      let convId: string;
      if (existing) {
        await tx
          .update(conversations)
          .set({ status: 'active', updatedAt: now })
          .where(eq(conversations.id, existing.id));
        convId = existing.id;
      } else {
        const [inserted] = await tx
          .insert(conversations)
          .values({
            userAId: pair.userAId,
            userBId: pair.userBId,
            status: 'active',
            theme: 'warm_studio',
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: conversations.id });
        convId = inserted.id;
      }

      await tx
        .insert(conversationParticipants)
        .values([
          { conversationId: convId, userId: pair.userAId },
          { conversationId: convId, userId: pair.userBId },
        ])
        .onConflictDoNothing();

      await tx
        .update(conversationParticipants)
        .set({ isArchived: false, updatedAt: now })
        .where(
          and(
            eq(conversationParticipants.conversationId, convId),
            eq(conversationParticipants.userId, actorUserId)
          )
        );

      return { conversationId: convId, created: !existing };
    });

    const conversation = await getConversationDetail(actorUserId, txResult.conversationId);
    return { conversation, created: txResult.created };
  } catch (error) {
    wrapMessagingDbError('Failed to start or open conversation:', error);
  }
}

/**
 * Lists the authenticated user's conversations with search, filtering, and zero N+1 queries.
 */
export async function listConversations(
  userId: string,
  options?: {
    filter?: 'all' | 'unread' | 'archived';
    q?: string;
    limit?: number;
  }
): Promise<{
  conversations: ConversationListItem[];
  summary: MessagingUnreadSummary;
}> {
  try {
    await expireStaleMessageRequests();

    const filter = options?.filter ?? 'all';
    const searchQ = (options?.q ?? '').trim().toLowerCase();
    const limit = Math.max(1, Math.min(100, options?.limit ?? 50));

    const [rows, [viewerPrivacy], pendingReqCountRow] = await Promise.all([
      db
        .select({
          conv: conversations,
          participant: conversationParticipants,
        })
        .from(conversationParticipants)
        .innerJoin(conversations, eq(conversationParticipants.conversationId, conversations.id))
        .where(
          and(
            eq(conversationParticipants.userId, userId),
            eq(conversations.status, 'active')
          )
        ),
      db
        .select({
          hideMessagePreviews: privacyPreferences.hideMessagePreviews,
        })
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, userId))
        .limit(1),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(messageRequests)
        .where(and(eq(messageRequests.recipientId, userId), eq(messageRequests.status, 'pending'))),
    ]);

    const hidePreviews = viewerPrivacy?.hideMessagePreviews === true;

    let totalUnreadMessages = 0;
    let unreadConversations = 0;
    for (const r of rows) {
      if (!r.participant.isArchived) {
        totalUnreadMessages += r.participant.unreadCount;
        if (r.participant.unreadCount > 0 || r.participant.markedUnread) {
          unreadConversations += 1;
        }
      }
    }

    const peerIds = Array.from(
      new Set(
        rows.map((r) => (r.conv.userAId === userId ? r.conv.userBId : r.conv.userAId))
      )
    );

    const [peerRows, blockRows, connRows] = await Promise.all([
      peerIds.length > 0
        ? db
            .select({
              userId: users.id,
              accountStatus: users.accountStatus,
              username: profiles.username,
              displayName: profiles.displayName,
              avatarUrl: profiles.avatarUrl,
              availabilityStatus: profiles.availabilityStatus,
              showOnlineStatus: privacyPreferences.showOnlineStatus,
            })
            .from(users)
            .leftJoin(profiles, eq(users.id, profiles.userId))
            .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
            .where(inArray(users.id, peerIds))
        : Promise.resolve([]),
      peerIds.length > 0
        ? db
            .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
            .from(blocks)
            .where(
              or(
                and(eq(blocks.blockerId, userId), inArray(blocks.blockedId, peerIds)),
                and(inArray(blocks.blockerId, peerIds), eq(blocks.blockedId, userId))
              )
            )
        : Promise.resolve([]),
      peerIds.length > 0
        ? db
            .select({ userAId: connections.userAId, userBId: connections.userBId })
            .from(connections)
            .where(or(eq(connections.userAId, userId), eq(connections.userBId, userId)))
        : Promise.resolve([]),
    ]);

    const peerMap = new Map(peerRows.map((p) => [p.userId, p]));
    const blockedByMeSet = new Set<string>();
    const blockedByPeerSet = new Set<string>();
    for (const b of blockRows) {
      if (b.blockerId === userId) blockedByMeSet.add(b.blockedId);
      if (b.blockedId === userId) blockedByPeerSet.add(b.blockerId);
    }
    const connectedPeerSet = new Set<string>();
    for (const c of connRows) {
      connectedPeerSet.add(c.userAId === userId ? c.userBId : c.userAId);
    }

    const items: ConversationListItem[] = [];
    for (const { conv, participant } of rows) {
      if (filter === 'archived' && !participant.isArchived) continue;
      if (filter === 'all' && participant.isArchived) continue;
      if (
        filter === 'unread' &&
        (participant.isArchived || (participant.unreadCount === 0 && !participant.markedUnread))
      ) {
        continue;
      }

      const peerId = conv.userAId === userId ? conv.userBId : conv.userAId;
      const peerRow = peerMap.get(peerId);
      const isBlockedByMe = blockedByMeSet.has(peerId);
      const isBlockedByPeer = blockedByPeerSet.has(peerId);
      const isBlocked = isBlockedByMe || isBlockedByPeer;
      const areMutuallyConnected = connectedPeerSet.has(peerId);
      const accountActive = peerRow?.accountStatus === 'active';

      const onlineStatus =
        !isBlocked && accountActive && peerRow
          ? resolveMessagingOnlineStatus({
              peerAvailabilityStatus: peerRow.availabilityStatus ?? 'offline',
              peerShowOnlineStatus: peerRow.showOnlineStatus ?? 'nobody',
              areMutuallyConnected,
            })
          : null;

      // If user hid history after lastMessageAt, mask stale preview
      const clearedAllVisible =
        participant.hiddenBeforeAt !== null &&
        (!conv.lastMessageAt ||
          conv.lastMessageAt.getTime() <= participant.hiddenBeforeAt.getTime());

      let preview = '';
      if (!clearedAllVisible && conv.lastMessageId) {
        preview = hidePreviews
          ? 'New message'
          : conv.lastMessagePreview ||
            buildMessagePreview({
              messageType: (conv.lastMessageType as MessageType) ?? 'text',
              body: '',
            });
      }

      const displayName = peerRow?.displayName ?? 'DuetBooth Member';
      const username = peerRow?.username ?? 'member';

      if (searchQ) {
        const matchesName = displayName.toLowerCase().includes(searchQ);
        const matchesUsername = username.toLowerCase().includes(searchQ);
        const matchesPreview = !hidePreviews && preview.toLowerCase().includes(searchQ);
        if (!matchesName && !matchesUsername && !matchesPreview) continue;
      }

      items.push({
        id: conv.id,
        status: conv.status as ConversationStatus,
        theme: conv.theme as ConversationThemeId,
        peer: {
          userId: peerId,
          username,
          displayName,
          avatarUrl: !isBlocked && accountActive ? peerRow?.avatarUrl ?? null : null,
          onlineStatus,
          accountActive,
        },
        areMutuallyConnected,
        isBlocked,
        isBlockedByMe,
        isBlockedByPeer,
        lastMessageId: clearedAllVisible ? null : conv.lastMessageId,
        lastMessageAt: clearedAllVisible
          ? null
          : conv.lastMessageAt
            ? conv.lastMessageAt.toISOString()
            : null,
        lastMessagePreview: preview,
        lastMessageType: clearedAllVisible
          ? null
          : ((conv.lastMessageType as MessageType | null) ?? null),
        unreadCount: participant.unreadCount,
        markedUnread: participant.markedUnread,
        isPinned: participant.isPinned,
        isMuted: participant.isMuted,
        isArchived: participant.isArchived,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
      });
    }

    items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const aTime = Date.parse(a.lastMessageAt ?? a.createdAt);
      const bTime = Date.parse(b.lastMessageAt ?? b.createdAt);
      if (aTime !== bTime) return bTime - aTime;
      return b.id.localeCompare(a.id);
    });

    return {
      conversations: items.slice(0, limit),
      summary: {
        totalUnreadMessages,
        unreadConversations,
        pendingIncomingRequests: Number(pendingReqCountRow[0]?.count ?? 0),
      },
    };
  } catch (error) {
    wrapMessagingDbError('Failed to list conversations:', error);
  }
}

export async function getConversationDetail(
  userId: string,
  conversationId: string
): Promise<ConversationDetailView> {
  try {
    const { conv, peerUserId, myParticipant, peerParticipant } =
      await loadConversationAndParticipant(userId, conversationId);

    const [[peerRow], [myPrivacy], blockState, connected] = await Promise.all([
      db
        .select({
          userId: users.id,
          accountStatus: users.accountStatus,
          ageVerified18Plus: users.ageVerified18Plus,
          onboardingCompleted: users.onboardingCompleted,
          username: profiles.username,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          availabilityStatus: profiles.availabilityStatus,
          showOnlineStatus: privacyPreferences.showOnlineStatus,
          showReadReceipts: privacyPreferences.showReadReceipts,
          showTypingIndicators: privacyPreferences.showTypingIndicators,
        })
        .from(users)
        .leftJoin(profiles, eq(users.id, profiles.userId))
        .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
        .where(eq(users.id, peerUserId))
        .limit(1),
      db
        .select({
          showReadReceipts: privacyPreferences.showReadReceipts,
          showTypingIndicators: privacyPreferences.showTypingIndicators,
          hideMessagePreviews: privacyPreferences.hideMessagePreviews,
        })
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, userId))
        .limit(1),
      getBlockStateBetween(userId, peerUserId),
      areUsersConnected(userId, peerUserId),
    ]);

    const accountActive =
      peerRow?.accountStatus === 'active' &&
      peerRow?.ageVerified18Plus === true &&
      peerRow?.onboardingCompleted === true;

    const canShowReadReceipts =
      !blockState.isBlocked &&
      canShowReadReceiptsBetween(
        myPrivacy?.showReadReceipts ?? true,
        peerRow?.showReadReceipts ?? true
      );

    const canShowTypingIndicators =
      !blockState.isBlocked &&
      canEmitTypingIndicator(
        myPrivacy?.showTypingIndicators ?? true,
        peerRow?.showTypingIndicators ?? true
      );

    const onlineStatus =
      !blockState.isBlocked && accountActive && peerRow
        ? resolveMessagingOnlineStatus({
            peerAvailabilityStatus: peerRow.availabilityStatus ?? 'offline',
            peerShowOnlineStatus: peerRow.showOnlineStatus ?? 'nobody',
            areMutuallyConnected: connected,
          })
        : null;

    const clearedAllVisible =
      myParticipant.hiddenBeforeAt !== null &&
      (!conv.lastMessageAt ||
        conv.lastMessageAt.getTime() <= myParticipant.hiddenBeforeAt.getTime());

    return {
      id: conv.id,
      status: conv.status as ConversationStatus,
      theme: conv.theme as ConversationThemeId,
      peer: {
        userId: peerUserId,
        username: peerRow?.username ?? 'member',
        displayName: peerRow?.displayName ?? 'DuetBooth Member',
        avatarUrl: !blockState.isBlocked && accountActive ? peerRow?.avatarUrl ?? null : null,
        onlineStatus,
        accountActive,
      },
      areMutuallyConnected: connected,
      isBlocked: blockState.isBlocked,
      isBlockedByMe: blockState.isBlockedByFirst,
      isBlockedByPeer: blockState.isBlockedBySecond,
      lastMessageId: clearedAllVisible ? null : conv.lastMessageId,
      lastMessageAt: clearedAllVisible
        ? null
        : conv.lastMessageAt
          ? conv.lastMessageAt.toISOString()
          : null,
      lastMessagePreview: clearedAllVisible
        ? ''
        : myPrivacy?.hideMessagePreviews
          ? conv.lastMessageId
            ? 'New message'
            : ''
          : conv.lastMessagePreview,
      lastMessageType: clearedAllVisible
        ? null
        : ((conv.lastMessageType as MessageType | null) ?? null),
      unreadCount: myParticipant.unreadCount,
      markedUnread: myParticipant.markedUnread,
      isPinned: myParticipant.isPinned,
      isMuted: myParticipant.isMuted,
      isArchived: myParticipant.isArchived,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
      canSendMessages: conv.status === 'active' && !blockState.isBlocked && accountActive,
      canShowReadReceipts,
      canShowTypingIndicators,
      peerLastReadMessageId: canShowReadReceipts ? peerParticipant.lastReadMessageId : null,
      peerLastReadAt:
        canShowReadReceipts && peerParticipant.lastReadAt
          ? peerParticipant.lastReadAt.toISOString()
          : null,
      myLastReadMessageId: myParticipant.lastReadMessageId,
      myLastReadAt: myParticipant.lastReadAt ? myParticipant.lastReadAt.toISOString() : null,
    };
  } catch (error) {
    wrapMessagingDbError('Failed to fetch conversation detail:', error);
  }
}

/**
 * Paginated message history, in-conversation search, and reconnect missed-message sync (`after`).
 */
export async function listMessages(
  userId: string,
  conversationId: string,
  options?: {
    limit?: number;
    cursor?: string;
    after?: string;
    search?: string;
  }
): Promise<{
  messages: MessageItemView[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  try {
    const { conv, peerUserId, myParticipant } = await loadConversationAndParticipant(
      userId,
      conversationId
    );
    const limit = Math.max(1, Math.min(100, options?.limit ?? 40));

    const [blockState, nameRows] = await Promise.all([
      getBlockStateBetween(userId, peerUserId),
      db
        .select({ userId: profiles.userId, displayName: profiles.displayName })
        .from(profiles)
        .where(inArray(profiles.userId, [userId, peerUserId])),
    ]);
    const displayNameMap = new Map(nameRows.map((n) => [n.userId, n.displayName]));

    const baseConditions = [
      eq(messages.conversationId, conv.id),
      sql`NOT (${userId}::uuid = ANY(${messages.hiddenForUserIds}))`,
    ];

    if (myParticipant.hiddenBeforeAt) {
      baseConditions.push(gt(messages.createdAt, myParticipant.hiddenBeforeAt));
    }

    // Reconnect missed-message synchronization: fetch everything created or updated after `after`
    if (options?.after) {
      const afterMs = Date.parse(options.after);
      if (Number.isNaN(afterMs)) {
        throw new DomainError(400, 'INVALID_AFTER_TIMESTAMP', 'Invalid after timestamp.');
      }
      const afterDate = new Date(afterMs);
      const syncRows = await db
        .select()
        .from(messages)
        .where(
          and(
            ...baseConditions,
            or(gt(messages.createdAt, afterDate), gt(messages.updatedAt, afterDate))
          )
        )
        .orderBy(asc(messages.createdAt), asc(messages.id))
        .limit(100);

      const hydrated = await hydrateMessages(syncRows, userId, {
        isBlocked: blockState.isBlocked,
        hiddenBeforeAt: myParticipant.hiddenBeforeAt,
        peerDisplayNameMap: displayNameMap,
      });
      return { messages: hydrated, nextCursor: null, hasMore: false };
    }

    // In-conversation text search
    const searchQ = (options?.search ?? '').trim();
    if (searchQ) {
      baseConditions.push(sql`${messages.deletedForEveryoneAt} IS NULL`);
      const escaped = searchQ.replace(/[%_\\]/g, '\\$&');
      baseConditions.push(sql`${messages.body} ILIKE ${`%${escaped}%`} ESCAPE '\\'`);
    }

    // Deterministic cursor pagination (older messages)
    if (options?.cursor) {
      const parsedCursor = decodeMessageCursor(options.cursor);
      if (!parsedCursor) {
        throw new DomainError(400, 'INVALID_CURSOR', 'Invalid pagination cursor.');
      }
      const cursorDate = new Date(parsedCursor.createdAt);
      baseConditions.push(
        or(
          lt(messages.createdAt, cursorDate),
          and(eq(messages.createdAt, cursorDate), lt(messages.id, parsedCursor.id))
        )!
      );
    }

    const fetched = await db
      .select()
      .from(messages)
      .where(and(...baseConditions))
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(limit + 1);

    const hasMore = fetched.length > limit;
    const pageDesc = hasMore ? fetched.slice(0, limit) : fetched;
    const oldest = pageDesc[pageDesc.length - 1];
    const nextCursor =
      hasMore && oldest
        ? encodeMessageCursor({ createdAt: oldest.createdAt.toISOString(), id: oldest.id })
        : null;

    // Return messages in ascending chronological order for chat timeline rendering
    const pageAsc = [...pageDesc].reverse();
    const hydrated = await hydrateMessages(pageAsc, userId, {
      isBlocked: blockState.isBlocked,
      hiddenBeforeAt: myParticipant.hiddenBeforeAt,
      peerDisplayNameMap: displayNameMap,
    });

    return { messages: hydrated, nextCursor, hasMore };
  } catch (error) {
    wrapMessagingDbError('Failed to list conversation messages:', error);
  }
}

export interface SendMessageResult {
  message: MessageItemView;
  peerMessage: MessageItemView;
  conversationId: string;
  peerUserId: string;
  deduplicated: boolean;
  peerUnreadCount: number;
  peerIsMuted: boolean;
  lastMessagePreview: string;
}

/**
 * Server-authoritative message creation (text and/or authorized private photo attachment).
 * Enforces participant authz, standing, bidirectional blocks, dual-capture photo consent,
 * and idempotency deduplication before returning.
 */
export async function sendMessage(
  actorUserId: string,
  conversationId: string,
  input: {
    text?: unknown;
    photoId?: unknown;
    replyToMessageId?: unknown;
    idempotencyKey?: unknown;
  }
): Promise<SendMessageResult> {
  const hasPhoto = input.photoId !== undefined && input.photoId !== null && input.photoId !== '';
  const textCheck = validateMessageText(input.text, { allowEmpty: hasPhoto });
  if (!textCheck.valid) {
    throw new DomainError(400, 'INVALID_MESSAGE_TEXT', textCheck.error ?? 'Invalid message text.');
  }
  if (!hasPhoto && textCheck.value.length === 0) {
    throw new DomainError(400, 'EMPTY_MESSAGE', 'Provide message text or a photo attachment.');
  }

  let photoId: string | null = null;
  if (hasPhoto) {
    if (!isValidUuid(input.photoId)) {
      throw new DomainError(400, 'INVALID_PHOTO_ID', 'Valid photoId UUID is required.');
    }
    photoId = input.photoId.trim().toLowerCase();
  }

  let replyToMessageId: string | null = null;
  if (
    input.replyToMessageId !== undefined &&
    input.replyToMessageId !== null &&
    input.replyToMessageId !== ''
  ) {
    if (!isValidUuid(input.replyToMessageId)) {
      throw new DomainError(400, 'INVALID_REPLY_ID', 'Valid replyToMessageId UUID is required.');
    }
    replyToMessageId = input.replyToMessageId.trim().toLowerCase();
  }

  const idemCheck = validateIdempotencyKey(input.idempotencyKey);
  if (!idemCheck.valid) {
    throw new DomainError(
      400,
      'INVALID_IDEMPOTENCY_KEY',
      idemCheck.error ?? 'Invalid idempotencyKey.'
    );
  }
  const idempotencyKey = idemCheck.value;

  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);
    if (conv.status !== 'active') {
      throw new DomainError(
        403,
        'CONVERSATION_NOT_ACTIVE',
        'Messages cannot be sent until this conversation is active.'
      );
    }

    const [[peerUser], blockState, nameRows] = await Promise.all([
      db
        .select({
          accountStatus: users.accountStatus,
          ageVerified18Plus: users.ageVerified18Plus,
          onboardingCompleted: users.onboardingCompleted,
        })
        .from(users)
        .where(eq(users.id, peerUserId))
        .limit(1),
      getBlockStateBetween(actorUserId, peerUserId),
      db
        .select({ userId: profiles.userId, displayName: profiles.displayName })
        .from(profiles)
        .where(inArray(profiles.userId, [actorUserId, peerUserId])),
    ]);

    if (blockState.isBlocked) {
      throw new DomainError(
        403,
        'USER_BLOCKED',
        'You cannot send messages in a conversation with a blocked user.'
      );
    }

    if (
      !peerUser ||
      peerUser.accountStatus !== 'active' ||
      !peerUser.ageVerified18Plus ||
      !peerUser.onboardingCompleted
    ) {
      throw new DomainError(
        403,
        'RECIPIENT_UNAVAILABLE',
        'This member is currently unavailable to receive messages.'
      );
    }

    const displayNameMap = new Map(nameRows.map((n) => [n.userId, n.displayName]));

    const txResult = await db.transaction(async (tx) => {
      // Idempotency deduplication check inside transaction
      if (idempotencyKey) {
        const [existingMsg] = await tx
          .select()
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, conv.id),
              eq(messages.senderId, actorUserId),
              eq(messages.idempotencyKey, idempotencyKey)
            )
          )
          .limit(1);

        if (existingMsg) {
          const [peerPart] = await tx
            .select()
            .from(conversationParticipants)
            .where(
              and(
                eq(conversationParticipants.conversationId, conv.id),
                eq(conversationParticipants.userId, peerUserId)
              )
            )
            .limit(1);
          return {
            rawMessage: existingMsg,
            deduplicated: true,
            peerUnreadCount: peerPart?.unreadCount ?? 0,
            peerIsMuted: peerPart?.isMuted ?? false,
            preview: conv.lastMessagePreview,
          };
        }
      }

      if (replyToMessageId) {
        const [parent] = await tx
          .select({
            id: messages.id,
            conversationId: messages.conversationId,
            hiddenForUserIds: messages.hiddenForUserIds,
          })
          .from(messages)
          .where(eq(messages.id, replyToMessageId))
          .limit(1);

        if (!parent || parent.conversationId !== conv.id || parent.hiddenForUserIds.includes(actorUserId)) {
          throw new DomainError(
            400,
            'INVALID_REPLY_TARGET',
            'You can only reply to a visible message in the same conversation.'
          );
        }
      }

      // Verify private photo ownership, status, moderation standing, and dual-capture consent
      let attachmentPhoto: {
        id: string;
        primaryAssetId: string;
        thumbnailAssetId: string | null;
      } | null = null;

      if (photoId) {
        const [photoRow] = await tx
          .select()
          .from(photos)
          .where(eq(photos.id, photoId))
          .limit(1);

        if (!photoRow || photoRow.deletionStatus !== 'active') {
          throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
        }
        if (photoRow.ownerUserId !== actorUserId) {
          throw new DomainError(
            403,
            'PHOTO_ACCESS_DENIED',
            'You can only attach photos from your own private gallery.'
          );
        }
        if (photoRow.moderationStatus === 'restricted') {
          throw new DomainError(
            403,
            'MEDIA_RESTRICTED',
            'This photo is currently restricted and cannot be shared in chat.'
          );
        }

        // Dual-capture consent check: sharing a dual photo with a 3rd party (not the co-participant)
        // requires explicit co-participant share approval first!
        if (
          photoRow.captureMode === 'dual' &&
          photoRow.coParticipantUserId &&
          photoRow.coParticipantUserId !== peerUserId
        ) {
          const [approvedConsent] = await tx
            .select({ id: photoConsents.id })
            .from(photoConsents)
            .where(
              and(
                eq(photoConsents.photoId, photoRow.id),
                eq(photoConsents.actorUserId, photoRow.coParticipantUserId),
                eq(photoConsents.consentType, 'co_participant_share_consent'),
                eq(photoConsents.decision, 'approved'),
                eq(photoConsents.intendedRecipientUserId, peerUserId)
              )
            )
            .limit(1);

          if (!approvedConsent) {
            throw new DomainError(
              403,
              'DUAL_CONSENT_REQUIRED',
              'Dual-capture photos featuring another member require their explicit share consent before sending to someone else.'
            );
          }
        }

        const [primaryAsset] = await tx
          .select({ id: photoAssets.id, status: photoAssets.status })
          .from(photoAssets)
          .where(eq(photoAssets.id, photoRow.primaryAssetId))
          .limit(1);
        if (!primaryAsset || primaryAsset.status !== 'uploaded') {
          throw new DomainError(404, 'ASSET_NOT_FOUND', 'Photo media asset is unavailable.');
        }

        attachmentPhoto = {
          id: photoRow.id,
          primaryAssetId: photoRow.primaryAssetId,
          thumbnailAssetId: photoRow.thumbnailAssetId,
        };
      }

      const now = new Date();
      const messageType: MessageType = attachmentPhoto ? 'photo' : 'text';
      const preview = buildMessagePreview({
        messageType,
        body: textCheck.value,
      });

      const [inserted] = await tx
        .insert(messages)
        .values({
          conversationId: conv.id,
          senderId: actorUserId,
          messageType,
          body: textCheck.value,
          replyToMessageId,
          idempotencyKey,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      if (attachmentPhoto) {
        await tx.insert(messageAttachments).values({
          messageId: inserted.id,
          photoId: attachmentPhoto.id,
          assetId: attachmentPhoto.primaryAssetId,
          thumbnailAssetId: attachmentPhoto.thumbnailAssetId,
          ownerUserId: actorUserId,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        });
      }

      await tx
        .update(conversations)
        .set({
          lastMessageId: inserted.id,
          lastMessageAt: now,
          lastMessagePreview: preview,
          lastMessageType: messageType,
          updatedAt: now,
        })
        .where(eq(conversations.id, conv.id));

      // Sender has read their own message; unarchive conversation for both participants
      await tx
        .update(conversationParticipants)
        .set({
          lastReadMessageId: inserted.id,
          lastReadAt: now,
          unreadCount: 0,
          markedUnread: false,
          isArchived: false,
          updatedAt: now,
        })
        .where(
          and(
            eq(conversationParticipants.conversationId, conv.id),
            eq(conversationParticipants.userId, actorUserId)
          )
        );

      const [updatedPeerPart] = await tx
        .update(conversationParticipants)
        .set({
          unreadCount: sql`${conversationParticipants.unreadCount} + 1`,
          isArchived: false,
          updatedAt: now,
        })
        .where(
          and(
            eq(conversationParticipants.conversationId, conv.id),
            eq(conversationParticipants.userId, peerUserId)
          )
        )
        .returning({
          unreadCount: conversationParticipants.unreadCount,
          isMuted: conversationParticipants.isMuted,
        });

      return {
        rawMessage: inserted,
        deduplicated: false,
        peerUnreadCount: updatedPeerPart?.unreadCount ?? 1,
        peerIsMuted: updatedPeerPart?.isMuted ?? false,
        preview,
      };
    });

    const [actorHydrated, peerHydrated] = await Promise.all([
      hydrateMessages([txResult.rawMessage], actorUserId, {
        isBlocked: false,
        hiddenBeforeAt: null,
        peerDisplayNameMap: displayNameMap,
      }),
      hydrateMessages([txResult.rawMessage], peerUserId, {
        isBlocked: false,
        hiddenBeforeAt: null,
        peerDisplayNameMap: displayNameMap,
      }),
    ]);

    return {
      message: actorHydrated[0],
      peerMessage: peerHydrated[0],
      conversationId: conv.id,
      peerUserId,
      deduplicated: txResult.deduplicated,
      peerUnreadCount: txResult.peerUnreadCount,
      peerIsMuted: txResult.peerIsMuted,
      lastMessagePreview: txResult.preview,
    };
  } catch (error) {
    // Handle concurrent idempotency race gracefully
    if (idempotencyKey && isUniqueViolation(error)) {
      const [existing] = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conversationId),
            eq(messages.senderId, actorUserId),
            eq(messages.idempotencyKey, idempotencyKey)
          )
        )
        .limit(1);
      if (existing) {
        const { conv, peerUserId, peerParticipant } = await loadConversationAndParticipant(
          actorUserId,
          conversationId
        );
        const nameRows = await db
          .select({ userId: profiles.userId, displayName: profiles.displayName })
          .from(profiles)
          .where(inArray(profiles.userId, [actorUserId, peerUserId]));
        const nameMap = new Map(nameRows.map((n) => [n.userId, n.displayName]));
        const [aMsg, pMsg] = await Promise.all([
          hydrateMessages([existing], actorUserId, {
            isBlocked: false,
            hiddenBeforeAt: null,
            peerDisplayNameMap: nameMap,
          }),
          hydrateMessages([existing], peerUserId, {
            isBlocked: false,
            hiddenBeforeAt: null,
            peerDisplayNameMap: nameMap,
          }),
        ]);
        return {
          message: aMsg[0],
          peerMessage: pMsg[0],
          conversationId: conv.id,
          peerUserId,
          deduplicated: true,
          peerUnreadCount: peerParticipant.unreadCount,
          peerIsMuted: peerParticipant.isMuted,
          lastMessagePreview: conv.lastMessagePreview,
        };
      }
    }
    wrapMessagingDbError('Failed to send message:', error);
  }
}

/**
 * Edits a user's own non-deleted text message within the 15-minute edit window.
 */
export async function editMessage(
  actorUserId: string,
  conversationId: string,
  messageId: string,
  newText: unknown
): Promise<{
  message: MessageItemView;
  peerMessage: MessageItemView;
  peerUserId: string;
  conversationId: string;
}> {
  if (!isValidUuid(messageId)) {
    throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
  }
  const textCheck = validateMessageText(newText, { allowEmpty: false });
  if (!textCheck.valid) {
    throw new DomainError(400, 'INVALID_MESSAGE_TEXT', textCheck.error ?? 'Invalid message text.');
  }

  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);
    const blockState = await getBlockStateBetween(actorUserId, peerUserId);
    if (blockState.isBlocked) {
      throw new DomainError(403, 'USER_BLOCKED', 'Cannot edit messages in a blocked conversation.');
    }

    const [existing] = await db
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.conversationId, conv.id)))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    }

    const elig = evaluateMessageEditEligibility({
      senderId: existing.senderId,
      actorUserId,
      messageType: existing.messageType as MessageType,
      deletedForEveryoneAt: existing.deletedForEveryoneAt,
      createdAt: existing.createdAt,
    });
    if (!elig.allowed) {
      throw new DomainError(
        elig.code === 'FORBIDDEN_EDIT' ? 403 : 400,
        elig.code ?? 'EDIT_NOT_ALLOWED',
        elig.error ?? 'This message cannot be edited.'
      );
    }

    const now = new Date();
    const [updated] = await db.transaction(async (tx) => {
      const rows = await tx
        .update(messages)
        .set({
          body: textCheck.value,
          editedAt: now,
          updatedAt: now,
        })
        .where(eq(messages.id, existing.id))
        .returning();

      if (conv.lastMessageId === existing.id) {
        await tx
          .update(conversations)
          .set({
            lastMessagePreview: buildMessagePreview({
              messageType: existing.messageType as MessageType,
              body: textCheck.value,
            }),
            updatedAt: now,
          })
          .where(eq(conversations.id, conv.id));
      }
      return rows;
    });

    const nameRows = await db
      .select({ userId: profiles.userId, displayName: profiles.displayName })
      .from(profiles)
      .where(inArray(profiles.userId, [actorUserId, peerUserId]));
    const nameMap = new Map(nameRows.map((n) => [n.userId, n.displayName]));

    const [actorHydrated, peerHydrated] = await Promise.all([
      hydrateMessages([updated], actorUserId, {
        isBlocked: false,
        hiddenBeforeAt: null,
        peerDisplayNameMap: nameMap,
      }),
      hydrateMessages([updated], peerUserId, {
        isBlocked: false,
        hiddenBeforeAt: null,
        peerDisplayNameMap: nameMap,
      }),
    ]);

    return {
      message: actorHydrated[0],
      peerMessage: peerHydrated[0],
      peerUserId,
      conversationId: conv.id,
    };
  } catch (error) {
    wrapMessagingDbError('Failed to edit message:', error);
  }
}

/**
 * Deletes a message for the current user only (`scope === 'me'`) or soft-deletes it for
 * everyone (`scope === 'everyone'`, sender only, revoking attachments & redacting body).
 */
export async function deleteMessage(
  actorUserId: string,
  conversationId: string,
  messageId: string,
  scope: 'me' | 'everyone'
): Promise<{
  conversationId: string;
  messageId: string;
  scope: 'me' | 'everyone';
  deletedForEveryoneAt: string | null;
  peerUserId: string;
}> {
  if (!isValidUuid(messageId)) {
    throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
  }
  if (scope !== 'me' && scope !== 'everyone') {
    throw new DomainError(400, 'INVALID_DELETE_SCOPE', 'Delete scope must be "me" or "everyone".');
  }

  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);

    const [existing] = await db
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.conversationId, conv.id)))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    }

    const now = new Date();

    if (scope === 'me') {
      if (!existing.hiddenForUserIds.includes(actorUserId)) {
        await db
          .update(messages)
          .set({
            hiddenForUserIds: sql`array_append(${messages.hiddenForUserIds}, ${actorUserId}::uuid)`,
            updatedAt: now,
          })
          .where(eq(messages.id, existing.id));
      }
      return {
        conversationId: conv.id,
        messageId: existing.id,
        scope: 'me',
        deletedForEveryoneAt: existing.deletedForEveryoneAt
          ? existing.deletedForEveryoneAt.toISOString()
          : null,
        peerUserId,
      };
    }

    // scope === 'everyone'
    if (existing.senderId !== actorUserId) {
      throw new DomainError(
        403,
        'FORBIDDEN_DELETE',
        'Only the sender can delete a message for everyone.'
      );
    }

    await db.transaction(async (tx) => {
      await tx
        .update(messages)
        .set({
          body: '',
          deletedForEveryoneAt: existing.deletedForEveryoneAt ?? now,
          deletedByUserId: actorUserId,
          updatedAt: now,
        })
        .where(eq(messages.id, existing.id));

      await tx
        .update(messageAttachments)
        .set({ status: 'deleted', updatedAt: now })
        .where(eq(messageAttachments.messageId, existing.id));

      if (conv.lastMessageId === existing.id) {
        await tx
          .update(conversations)
          .set({
            lastMessagePreview: 'Message removed',
            updatedAt: now,
          })
          .where(eq(conversations.id, conv.id));
      }
    });

    return {
      conversationId: conv.id,
      messageId: existing.id,
      scope: 'everyone',
      deletedForEveryoneAt: (existing.deletedForEveryoneAt ?? now).toISOString(),
      peerUserId,
    };
  } catch (error) {
    wrapMessagingDbError('Failed to delete message:', error);
  }
}

/**
 * Adds, updates, toggles off, or removes a user's reaction on a message.
 */
export async function toggleMessageReaction(
  actorUserId: string,
  conversationId: string,
  messageId: string,
  rawEmoji: unknown
): Promise<{
  conversationId: string;
  messageId: string;
  peerUserId: string;
  actorReactions: MessageReactionSummary[];
  peerReactions: MessageReactionSummary[];
}> {
  if (!isValidUuid(messageId)) {
    throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
  }

  let targetEmoji: MessageReactionEmoji | null = null;
  if (rawEmoji !== null && rawEmoji !== undefined && rawEmoji !== '') {
    const check = validateReactionEmoji(rawEmoji);
    if (!check.valid || !check.value) {
      throw new DomainError(400, 'INVALID_REACTION', check.error ?? 'Invalid reaction emoji.');
    }
    targetEmoji = check.value;
  }

  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);
    const blockState = await getBlockStateBetween(actorUserId, peerUserId);
    if (blockState.isBlocked) {
      throw new DomainError(403, 'USER_BLOCKED', 'Cannot react in a blocked conversation.');
    }

    const [msg] = await db
      .select({
        id: messages.id,
        deletedForEveryoneAt: messages.deletedForEveryoneAt,
        hiddenForUserIds: messages.hiddenForUserIds,
        messageType: messages.messageType,
      })
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.conversationId, conv.id)))
      .limit(1);

    if (!msg || msg.deletedForEveryoneAt || msg.hiddenForUserIds.includes(actorUserId)) {
      throw new DomainError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    }
    if (msg.messageType === 'system') {
      throw new DomainError(400, 'SYSTEM_MESSAGE_REACTION', 'Cannot react to system messages.');
    }

    const now = new Date();
    const [existing] = await db
      .select()
      .from(messageReactions)
      .where(
        and(eq(messageReactions.messageId, msg.id), eq(messageReactions.userId, actorUserId))
      )
      .limit(1);

    if (targetEmoji === null) {
      if (existing) {
        await db.delete(messageReactions).where(eq(messageReactions.id, existing.id));
      }
    } else if (existing) {
      if (existing.emoji === targetEmoji) {
        await db.delete(messageReactions).where(eq(messageReactions.id, existing.id));
      } else {
        await db
          .update(messageReactions)
          .set({ emoji: targetEmoji, updatedAt: now })
          .where(eq(messageReactions.id, existing.id));
      }
    } else {
      await db.insert(messageReactions).values({
        messageId: msg.id,
        userId: actorUserId,
        emoji: targetEmoji,
        createdAt: now,
        updatedAt: now,
      });
    }

    await db.update(messages).set({ updatedAt: now }).where(eq(messages.id, msg.id));

    const allRows = await db
      .select({ emoji: messageReactions.emoji, userId: messageReactions.userId })
      .from(messageReactions)
      .where(eq(messageReactions.messageId, msg.id));

    return {
      conversationId: conv.id,
      messageId: msg.id,
      peerUserId,
      actorReactions: summarizeReactions(allRows, actorUserId),
      peerReactions: summarizeReactions(allRows, peerUserId),
    };
  } catch (error) {
    wrapMessagingDbError('Failed to update message reaction:', error);
  }
}

/**
 * Marks a conversation read for the authenticated participant and respects reciprocal
 * read-receipt privacy before allowing a peer read notification.
 */
export async function markConversationRead(
  actorUserId: string,
  conversationId: string,
  upToMessageId?: string
): Promise<{
  conversationId: string;
  lastReadMessageId: string | null;
  lastReadAt: string;
  peerUserId: string;
  shouldNotifyPeer: boolean;
}> {
  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);

    let resolvedMessageId: string | null = conv.lastMessageId;
    if (upToMessageId) {
      if (!isValidUuid(upToMessageId)) {
        throw new DomainError(400, 'INVALID_MESSAGE_ID', 'Invalid upToMessageId.');
      }
      const [msg] = await db
        .select({ id: messages.id })
        .from(messages)
        .where(and(eq(messages.id, upToMessageId), eq(messages.conversationId, conv.id)))
        .limit(1);
      if (msg) {
        resolvedMessageId = msg.id;
      }
    }

    const now = new Date();
    await db
      .update(conversationParticipants)
      .set({
        lastReadMessageId: resolvedMessageId,
        lastReadAt: now,
        unreadCount: 0,
        markedUnread: false,
        updatedAt: now,
      })
      .where(
        and(
          eq(conversationParticipants.conversationId, conv.id),
          eq(conversationParticipants.userId, actorUserId)
        )
      );

    const [privRows, blockState] = await Promise.all([
      db
        .select({
          userId: privacyPreferences.userId,
          showReadReceipts: privacyPreferences.showReadReceipts,
        })
        .from(privacyPreferences)
        .where(inArray(privacyPreferences.userId, [actorUserId, peerUserId])),
      getBlockStateBetween(actorUserId, peerUserId),
    ]);

    const actorPriv = privRows.find((r) => r.userId === actorUserId);
    const peerPriv = privRows.find((r) => r.userId === peerUserId);

    const shouldNotifyPeer =
      !blockState.isBlocked &&
      canShowReadReceiptsBetween(
        actorPriv?.showReadReceipts ?? true,
        peerPriv?.showReadReceipts ?? true
      );

    return {
      conversationId: conv.id,
      lastReadMessageId: resolvedMessageId,
      lastReadAt: now.toISOString(),
      peerUserId,
      shouldNotifyPeer,
    };
  } catch (error) {
    wrapMessagingDbError('Failed to mark conversation read:', error);
  }
}

/**
 * Updates per-participant conversation preferences (pin, mute, archive, mark unread)
 * and/or the shared conversation theme.
 */
export async function updateConversationPreferences(
  actorUserId: string,
  conversationId: string,
  patch: {
    isPinned?: unknown;
    isMuted?: unknown;
    isArchived?: unknown;
    markedUnread?: unknown;
    theme?: unknown;
  }
): Promise<{
  conversation: ConversationDetailView;
  peerUserId: string;
  themeChanged: boolean;
}> {
  try {
    const { conv, peerUserId } = await loadConversationAndParticipant(actorUserId, conversationId);
    const now = new Date();

    const partUpdate: Record<string, unknown> = {};
    if ('isPinned' in patch && patch.isPinned !== undefined) {
      if (typeof patch.isPinned !== 'boolean') {
        throw new DomainError(400, 'INVALID_PATCH', 'isPinned must be a boolean.');
      }
      partUpdate.isPinned = patch.isPinned;
    }
    if ('isMuted' in patch && patch.isMuted !== undefined) {
      if (typeof patch.isMuted !== 'boolean') {
        throw new DomainError(400, 'INVALID_PATCH', 'isMuted must be a boolean.');
      }
      partUpdate.isMuted = patch.isMuted;
    }
    if ('isArchived' in patch && patch.isArchived !== undefined) {
      if (typeof patch.isArchived !== 'boolean') {
        throw new DomainError(400, 'INVALID_PATCH', 'isArchived must be a boolean.');
      }
      partUpdate.isArchived = patch.isArchived;
      if (patch.isArchived) {
        partUpdate.isPinned = false;
      }
    }
    if ('markedUnread' in patch && patch.markedUnread !== undefined) {
      if (typeof patch.markedUnread !== 'boolean') {
        throw new DomainError(400, 'INVALID_PATCH', 'markedUnread must be a boolean.');
      }
      partUpdate.markedUnread = patch.markedUnread;
      if (!patch.markedUnread) {
        partUpdate.unreadCount = 0;
      }
    }

    let nextTheme: ConversationThemeId | null = null;
    if ('theme' in patch && patch.theme !== undefined) {
      const themeCheck = validateConversationTheme(patch.theme);
      if (!themeCheck.valid || !themeCheck.value) {
        throw new DomainError(400, 'INVALID_THEME', themeCheck.error ?? 'Invalid theme.');
      }
      const blockState = await getBlockStateBetween(actorUserId, peerUserId);
      if (blockState.isBlocked) {
        throw new DomainError(
          403,
          'USER_BLOCKED',
          'Cannot change the theme of a blocked conversation.'
        );
      }
      nextTheme = themeCheck.value;
    }

    if (Object.keys(partUpdate).length === 0 && !nextTheme) {
      throw new DomainError(400, 'EMPTY_PATCH', 'Provide at least one conversation setting to update.');
    }

    await db.transaction(async (tx) => {
      if (Object.keys(partUpdate).length > 0) {
        await tx
          .update(conversationParticipants)
          .set({ ...partUpdate, updatedAt: now })
          .where(
            and(
              eq(conversationParticipants.conversationId, conv.id),
              eq(conversationParticipants.userId, actorUserId)
            )
          );
      }

      if (nextTheme && nextTheme !== conv.theme) {
        await tx
          .update(conversations)
          .set({ theme: nextTheme, updatedAt: now })
          .where(eq(conversations.id, conv.id));
      }
    });

    const conversation = await getConversationDetail(actorUserId, conv.id);
    return {
      conversation,
      peerUserId,
      themeChanged: Boolean(nextTheme && nextTheme !== conv.theme),
    };
  } catch (error) {
    wrapMessagingDbError('Failed to update conversation preferences:', error);
  }
}

/**
 * Hides and clears the conversation history strictly for the current participant.
 * Never removes or alters the other participant's copy of the conversation.
 */
export async function hideConversationForUser(
  actorUserId: string,
  conversationId: string
): Promise<{ conversationId: string; hidden: true }> {
  try {
    const { conv } = await loadConversationAndParticipant(actorUserId, conversationId);
    const now = new Date();
    await db
      .update(conversationParticipants)
      .set({
        hiddenBeforeAt: now,
        isArchived: true,
        isPinned: false,
        unreadCount: 0,
        markedUnread: false,
        updatedAt: now,
      })
      .where(
        and(
          eq(conversationParticipants.conversationId, conv.id),
          eq(conversationParticipants.userId, actorUserId)
        )
      );
    return { conversationId: conv.id, hidden: true };
  } catch (error) {
    wrapMessagingDbError('Failed to hide conversation:', error);
  }
}

/**
 * Lists incoming and outgoing pending message requests for the authenticated user.
 */
export async function listMessageRequests(userId: string): Promise<{
  incoming: MessageRequestItemView[];
  outgoing: MessageRequestItemView[];
}> {
  try {
    await expireStaleMessageRequests();

    const rows = await db
      .select()
      .from(messageRequests)
      .where(
        and(
          eq(messageRequests.status, 'pending'),
          or(eq(messageRequests.recipientId, userId), eq(messageRequests.senderId, userId))
        )
      )
      .orderBy(desc(messageRequests.createdAt));

    if (rows.length === 0) {
      return { incoming: [], outgoing: [] };
    }

    const peerIds = Array.from(
      new Set(rows.map((r) => (r.senderId === userId ? r.recipientId : r.senderId)))
    );

    const [peerRows, blockRows, myInterestRows, peerInterestRows] = await Promise.all([
      db
        .select({
          userId: users.id,
          accountStatus: users.accountStatus,
          username: profiles.username,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          availabilityStatus: profiles.availabilityStatus,
          showOnlineStatus: privacyPreferences.showOnlineStatus,
        })
        .from(users)
        .leftJoin(profiles, eq(users.id, profiles.userId))
        .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
        .where(inArray(users.id, peerIds)),
      db
        .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, userId), inArray(blocks.blockedId, peerIds)),
            and(inArray(blocks.blockerId, peerIds), eq(blocks.blockedId, userId))
          )
        ),
      db
        .select({ interestId: userInterests.interestId })
        .from(userInterests)
        .where(eq(userInterests.userId, userId)),
      db
        .select({ userId: userInterests.userId, interestId: userInterests.interestId })
        .from(userInterests)
        .where(inArray(userInterests.userId, peerIds)),
    ]);

    const blockedSet = new Set<string>();
    for (const b of blockRows) {
      blockedSet.add(b.blockerId === userId ? b.blockedId : b.blockerId);
    }

    const myInterests = new Set(myInterestRows.map((i) => i.interestId));
    const sharedCounts = new Map<string, number>();
    for (const pi of peerInterestRows) {
      if (myInterests.has(pi.interestId)) {
        sharedCounts.set(pi.userId, (sharedCounts.get(pi.userId) ?? 0) + 1);
      }
    }

    const peerMap = new Map(peerRows.map((p) => [p.userId, p]));

    const incoming: MessageRequestItemView[] = [];
    const outgoing: MessageRequestItemView[] = [];

    for (const row of rows) {
      const direction = row.recipientId === userId ? 'incoming' : 'outgoing';
      const peerId = direction === 'incoming' ? row.senderId : row.recipientId;
      if (blockedSet.has(peerId)) continue;

      const peerRow = peerMap.get(peerId);
      if (!peerRow || peerRow.accountStatus !== 'active') continue;

      const item: MessageRequestItemView = {
        id: row.id,
        direction,
        status: row.status as MessageRequestStatus,
        initialMessage: row.initialMessage,
        conversationId: row.conversationId,
        peer: {
          userId: peerId,
          username: peerRow.username ?? 'member',
          displayName: peerRow.displayName ?? 'DuetBooth Member',
          avatarUrl: peerRow.avatarUrl ?? null,
          onlineStatus: resolveMessagingOnlineStatus({
            peerAvailabilityStatus: peerRow.availabilityStatus ?? 'offline',
            peerShowOnlineStatus: peerRow.showOnlineStatus ?? 'nobody',
            areMutuallyConnected: false,
          }),
          accountActive: true,
        },
        sharedInterestCount: sharedCounts.get(peerId) ?? 0,
        expiresAt: row.expiresAt.toISOString(),
        createdAt: row.createdAt.toISOString(),
      };

      if (direction === 'incoming') incoming.push(item);
      else outgoing.push(item);
    }

    return { incoming, outgoing };
  } catch (error) {
    wrapMessagingDbError('Failed to list message requests:', error);
  }
}

/**
 * Sends a message request to a non-connected eligible member.
 * Respects target privacy policy (`allowMessageRequests`), prevents duplicates & blocks,
 * and auto-accepts if the recipient already sent a pending request to the sender.
 */
export async function sendMessageRequest(
  senderId: string,
  input: {
    targetUserId?: string;
    targetUsername?: string;
    message: unknown;
  }
): Promise<
  | {
      outcome: 'pending';
      request: MessageRequestItemView;
      recipientUserId: string;
    }
  | {
      outcome: 'auto_accepted';
      conversationId: string;
      recipientUserId: string;
    }
> {
  const msgCheck = validateMessageRequestText(input.message);
  if (!msgCheck.valid) {
    throw new DomainError(
      400,
      'INVALID_MESSAGE_REQUEST',
      msgCheck.error ?? 'Message request text is invalid.'
    );
  }

  try {
    await expireStaleMessageRequests();

    const target = await resolveMessagingTarget(input);
    if (!target) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Member not found.');
    }
    if (target.userId === senderId) {
      throw new DomainError(400, 'SELF_REQUEST', 'You cannot send a message request to yourself.');
    }
    if (!target.ageVerified18Plus || !target.onboardingCompleted || target.accountStatus !== 'active') {
      throw new DomainError(
        403,
        'RECIPIENT_UNAVAILABLE',
        'This member is currently unavailable to receive message requests.'
      );
    }

    const blockState = await getBlockStateBetween(senderId, target.userId);
    if (blockState.isBlocked) {
      throw new DomainError(
        403,
        'USER_BLOCKED',
        'You cannot send a message request to this account.'
      );
    }

    if (target.allowMessageRequests === 'connections_only') {
      throw new DomainError(
        403,
        'MESSAGE_REQUESTS_DISABLED',
        'This member only accepts messages from established connections.'
      );
    }

    const pair = canonicalConversationPair(senderId, target.userId);
    const lockKey = `msg_req:${pair.userAId}:${pair.userBId}`;

    const txResult = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

      // Check existing active conversation or mutual connection
      const [[existingConv], [existingConn]] = await Promise.all([
        tx
          .select({ id: conversations.id, status: conversations.status })
          .from(conversations)
          .where(
            and(eq(conversations.userAId, pair.userAId), eq(conversations.userBId, pair.userBId))
          )
          .limit(1),
        tx
          .select({ id: connections.id })
          .from(connections)
          .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
          .limit(1),
      ]);

      if ((existingConv && existingConv.status === 'active') || existingConn) {
        throw new DomainError(
          409,
          'ALREADY_CAN_MESSAGE',
          'You already have direct messaging access with this member. Open the conversation directly.'
        );
      }

      // Check existing pending requests in either direction
      const pendingRows = await tx
        .select()
        .from(messageRequests)
        .where(
          and(
            eq(messageRequests.status, 'pending'),
            or(
              and(
                eq(messageRequests.senderId, senderId),
                eq(messageRequests.recipientId, target.userId)
              ),
              and(
                eq(messageRequests.senderId, target.userId),
                eq(messageRequests.recipientId, senderId)
              )
            )
          )
        );

      const sameDir = pendingRows.find((r) => r.senderId === senderId);
      if (sameDir) {
        throw new DomainError(
          409,
          'REQUEST_ALREADY_PENDING',
          'You already have a pending message request with this member.'
        );
      }

      const now = new Date();
      const reverseReq = pendingRows.find((r) => r.senderId === target.userId);

      // Simultaneous mutual intent: auto-accept reverse request and open active conversation!
      if (reverseReq) {
        let convId: string;
        if (existingConv) {
          await tx
            .update(conversations)
            .set({ status: 'active', updatedAt: now })
            .where(eq(conversations.id, existingConv.id));
          convId = existingConv.id;
        } else {
          const [createdConv] = await tx
            .insert(conversations)
            .values({
              userAId: pair.userAId,
              userBId: pair.userBId,
              status: 'active',
              theme: 'warm_studio',
              createdAt: now,
              updatedAt: now,
            })
            .returning({ id: conversations.id });
          convId = createdConv.id;
        }

        await tx
          .insert(conversationParticipants)
          .values([
            { conversationId: convId, userId: pair.userAId },
            { conversationId: convId, userId: pair.userBId },
          ])
          .onConflictDoNothing();

        const [firstMsg] = await tx
          .insert(messages)
          .values({
            conversationId: convId,
            senderId: reverseReq.senderId,
            messageType: 'text',
            body: reverseReq.initialMessage,
            createdAt: reverseReq.createdAt,
            updatedAt: reverseReq.createdAt,
          })
          .returning();

        const [secondMsg] = await tx
          .insert(messages)
          .values({
            conversationId: convId,
            senderId,
            messageType: 'text',
            body: msgCheck.value,
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        const preview = buildMessagePreview({ messageType: 'text', body: secondMsg.body });

        await tx
          .update(conversations)
          .set({
            lastMessageId: secondMsg.id,
            lastMessageAt: now,
            lastMessagePreview: preview,
            lastMessageType: 'text',
            updatedAt: now,
          })
          .where(eq(conversations.id, convId));

        await tx
          .update(conversationParticipants)
          .set({
            lastReadMessageId: secondMsg.id,
            lastReadAt: now,
            unreadCount: 0,
            isArchived: false,
            updatedAt: now,
          })
          .where(
            and(
              eq(conversationParticipants.conversationId, convId),
              eq(conversationParticipants.userId, senderId)
            )
          );

        await tx
          .update(conversationParticipants)
          .set({
            unreadCount: 1,
            isArchived: false,
            updatedAt: now,
          })
          .where(
            and(
              eq(conversationParticipants.conversationId, convId),
              eq(conversationParticipants.userId, target.userId)
            )
          );

        await tx
          .update(messageRequests)
          .set({
            status: 'accepted',
            conversationId: convId,
            respondedAt: now,
            updatedAt: now,
          })
          .where(eq(messageRequests.id, reverseReq.id));

        return { outcome: 'auto_accepted' as const, conversationId: convId, firstMsgId: firstMsg.id };
      }

      const expiresAt = new Date(now.getTime() + MESSAGE_REQUEST_TTL_MS);
      const [inserted] = await tx
        .insert(messageRequests)
        .values({
          senderId,
          recipientId: target.userId,
          initialMessage: msgCheck.value,
          status: 'pending',
          expiresAt,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return { outcome: 'pending' as const, row: inserted };
    });

    if (txResult.outcome === 'auto_accepted') {
      return {
        outcome: 'auto_accepted',
        conversationId: txResult.conversationId,
        recipientUserId: target.userId,
      };
    }

    return {
      outcome: 'pending',
      recipientUserId: target.userId,
      request: {
        id: txResult.row.id,
        direction: 'outgoing',
        status: 'pending',
        initialMessage: txResult.row.initialMessage,
        conversationId: null,
        peer: {
          userId: target.userId,
          username: target.username,
          displayName: target.displayName,
          avatarUrl: target.avatarUrl,
          onlineStatus: resolveMessagingOnlineStatus({
            peerAvailabilityStatus: target.availabilityStatus,
            peerShowOnlineStatus: target.showOnlineStatus,
            areMutuallyConnected: false,
          }),
          accountActive: true,
        },
        sharedInterestCount: 0,
        expiresAt: txResult.row.expiresAt.toISOString(),
        createdAt: txResult.row.createdAt.toISOString(),
      },
    };
  } catch (error) {
    wrapMessagingDbError('Failed to send message request:', error);
  }
}

/**
 * Accept, decline, or cancel a message request with strict actor authorization.
 */
export async function respondToMessageRequest(
  actorUserId: string,
  requestId: string,
  action: 'accept' | 'decline' | 'cancel'
): Promise<{
  requestId: string;
  status: MessageRequestStatus;
  conversationId: string | null;
  senderId: string;
  recipientId: string;
}> {
  if (!isValidUuid(requestId)) {
    throw new DomainError(404, 'REQUEST_NOT_FOUND', 'Message request not found.');
  }

  try {
    await expireStaleMessageRequests();

    const [reqRow] = await db
      .select()
      .from(messageRequests)
      .where(eq(messageRequests.id, requestId))
      .limit(1);

    if (!reqRow) {
      throw new DomainError(404, 'REQUEST_NOT_FOUND', 'Message request not found.');
    }

    if (action === 'cancel') {
      if (reqRow.senderId !== actorUserId) {
        throw new DomainError(403, 'FORBIDDEN', 'Only the sender can cancel this message request.');
      }
    } else {
      if (reqRow.recipientId !== actorUserId) {
        throw new DomainError(
          403,
          'FORBIDDEN',
          'Only the recipient can respond to this message request.'
        );
      }
    }

    if (reqRow.status !== 'pending') {
      throw new DomainError(
        409,
        'REQUEST_NOT_PENDING',
        `This message request has already been ${reqRow.status}.`
      );
    }

    const now = new Date();
    if (reqRow.expiresAt.getTime() <= now.getTime()) {
      await db
        .update(messageRequests)
        .set({ status: 'expired', respondedAt: now, updatedAt: now })
        .where(eq(messageRequests.id, reqRow.id));
      throw new DomainError(410, 'REQUEST_EXPIRED', 'This message request has expired.');
    }

    if (action === 'decline' || action === 'cancel') {
      const nextStatus: MessageRequestStatus = action === 'decline' ? 'declined' : 'canceled';
      await db
        .update(messageRequests)
        .set({ status: nextStatus, respondedAt: now, updatedAt: now })
        .where(eq(messageRequests.id, reqRow.id));
      return {
        requestId: reqRow.id,
        status: nextStatus,
        conversationId: null,
        senderId: reqRow.senderId,
        recipientId: reqRow.recipientId,
      };
    }

    // action === 'accept'
    const blockState = await getBlockStateBetween(reqRow.senderId, reqRow.recipientId);
    if (blockState.isBlocked) {
      throw new DomainError(
        403,
        'USER_BLOCKED',
        'Cannot accept a message request from a blocked account.'
      );
    }

    const pair = canonicalConversationPair(reqRow.senderId, reqRow.recipientId);
    const lockKey = `msg_conv:${pair.userAId}:${pair.userBId}`;

    const convId = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

      const [existing] = await tx
        .select()
        .from(conversations)
        .where(
          and(eq(conversations.userAId, pair.userAId), eq(conversations.userBId, pair.userBId))
        )
        .limit(1);

      let activeConvId: string;
      if (existing) {
        await tx
          .update(conversations)
          .set({ status: 'active', updatedAt: now })
          .where(eq(conversations.id, existing.id));
        activeConvId = existing.id;
      } else {
        const [created] = await tx
          .insert(conversations)
          .values({
            userAId: pair.userAId,
            userBId: pair.userBId,
            status: 'active',
            theme: 'warm_studio',
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: conversations.id });
        activeConvId = created.id;
      }

      await tx
        .insert(conversationParticipants)
        .values([
          { conversationId: activeConvId, userId: pair.userAId },
          { conversationId: activeConvId, userId: pair.userBId },
        ])
        .onConflictDoNothing();

      // Persist the accepted initial message as the opening message in the thread
      const [openingMsg] = await tx
        .insert(messages)
        .values({
          conversationId: activeConvId,
          senderId: reqRow.senderId,
          messageType: 'text',
          body: reqRow.initialMessage,
          createdAt: reqRow.createdAt,
          updatedAt: reqRow.createdAt,
        })
        .returning();

      const [sysMsg] = await tx
        .insert(messages)
        .values({
          conversationId: activeConvId,
          senderId: null,
          messageType: 'system',
          body: 'Message request accepted. You can now chat directly.',
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      const preview = buildMessagePreview({
        messageType: 'text',
        body: openingMsg.body,
      });

      await tx
        .update(conversations)
        .set({
          lastMessageId: sysMsg.id,
          lastMessageAt: now,
          lastMessagePreview: preview,
          lastMessageType: 'text',
          updatedAt: now,
        })
        .where(eq(conversations.id, activeConvId));

      // Recipient just accepted and opened; sender gets unread=0 unless recipient replies
      await tx
        .update(conversationParticipants)
        .set({
          lastReadMessageId: sysMsg.id,
          lastReadAt: now,
          unreadCount: 0,
          isArchived: false,
          updatedAt: now,
        })
        .where(
          and(
            eq(conversationParticipants.conversationId, activeConvId),
            eq(conversationParticipants.userId, reqRow.recipientId)
          )
        );

      await tx
        .update(conversationParticipants)
        .set({
          isArchived: false,
          updatedAt: now,
        })
        .where(
          and(
            eq(conversationParticipants.conversationId, activeConvId),
            eq(conversationParticipants.userId, reqRow.senderId)
          )
        );

      await tx
        .update(messageRequests)
        .set({
          status: 'accepted',
          conversationId: activeConvId,
          respondedAt: now,
          updatedAt: now,
        })
        .where(eq(messageRequests.id, reqRow.id));

      return activeConvId;
    });

    return {
      requestId: reqRow.id,
      status: 'accepted',
      conversationId: convId,
      senderId: reqRow.senderId,
      recipientId: reqRow.recipientId,
    };
  } catch (error) {
    wrapMessagingDbError('Failed to respond to message request:', error);
  }
}

/**
 * Cancels pending message requests and returns the conversationId (if any) between two users
 * upon blocking, so WebSocket clients can lock open threads immediately.
 */
export async function cleanupMessagingOnBlock(
  actorUserId: string,
  otherUserId: string
): Promise<{
  conversationId: string | null;
  canceledRequestCount: number;
}> {
  try {
    const now = new Date();
    const canceled = await db
      .update(messageRequests)
      .set({ status: 'canceled', respondedAt: now, updatedAt: now })
      .where(
        and(
          eq(messageRequests.status, 'pending'),
          or(
            and(
              eq(messageRequests.senderId, actorUserId),
              eq(messageRequests.recipientId, otherUserId)
            ),
            and(
              eq(messageRequests.senderId, otherUserId),
              eq(messageRequests.recipientId, actorUserId)
            )
          )
        )
      )
      .returning({ id: messageRequests.id });

    const pair = canonicalConversationPair(actorUserId, otherUserId);
    const [conv] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(and(eq(conversations.userAId, pair.userAId), eq(conversations.userBId, pair.userBId)))
      .limit(1);

    return {
      conversationId: conv?.id ?? null,
      canceledRequestCount: canceled.length,
    };
  } catch (error) {
    console.error('Failed to clean up messaging state on block:', error);
    return { conversationId: null, canceledRequestCount: 0 };
  }
}

/**
 * Lightweight authorization and privacy check for ephemeral typing indicators.
 */
export async function getTypingContext(
  actorUserId: string,
  conversationId: string
): Promise<{ allowed: boolean; peerUserId: string | null }> {
  if (!isValidUuid(conversationId)) {
    return { allowed: false, peerUserId: null };
  }
  const [conv] = await db
    .select({
      id: conversations.id,
      userAId: conversations.userAId,
      userBId: conversations.userBId,
      status: conversations.status,
    })
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);

  if (
    !conv ||
    conv.status !== 'active' ||
    (conv.userAId !== actorUserId && conv.userBId !== actorUserId)
  ) {
    return { allowed: false, peerUserId: null };
  }

  const peerUserId = conv.userAId === actorUserId ? conv.userBId : conv.userAId;
  const [blockState, privRows] = await Promise.all([
    getBlockStateBetween(actorUserId, peerUserId),
    db
      .select({
        userId: privacyPreferences.userId,
        showTypingIndicators: privacyPreferences.showTypingIndicators,
      })
      .from(privacyPreferences)
      .where(inArray(privacyPreferences.userId, [actorUserId, peerUserId])),
  ]);

  if (blockState.isBlocked) {
    return { allowed: false, peerUserId: null };
  }

  const actorPriv = privRows.find((r) => r.userId === actorUserId);
  const peerPriv = privRows.find((r) => r.userId === peerUserId);
  const allowed = canEmitTypingIndicator(
    actorPriv?.showTypingIndicators ?? true,
    peerPriv?.showTypingIndicators ?? true
  );

  return { allowed, peerUserId };
}

/**
 * Lightweight unread and pending-request badge counts for navigation.
 */
export async function getMessagingUnreadSummary(userId: string): Promise<MessagingUnreadSummary> {
  try {
    await expireStaleMessageRequests();

    const [partRows, reqRow] = await Promise.all([
      db
        .select({
          unreadCount: conversationParticipants.unreadCount,
          markedUnread: conversationParticipants.markedUnread,
        })
        .from(conversationParticipants)
        .innerJoin(conversations, eq(conversationParticipants.conversationId, conversations.id))
        .where(
          and(
            eq(conversationParticipants.userId, userId),
            eq(conversationParticipants.isArchived, false),
            eq(conversations.status, 'active')
          )
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(messageRequests)
        .where(and(eq(messageRequests.recipientId, userId), eq(messageRequests.status, 'pending'))),
    ]);

    let totalUnreadMessages = 0;
    let unreadConversations = 0;
    for (const p of partRows) {
      totalUnreadMessages += p.unreadCount;
      if (p.unreadCount > 0 || p.markedUnread) {
        unreadConversations += 1;
      }
    }

    return {
      totalUnreadMessages,
      unreadConversations,
      pendingIncomingRequests: Number(reqRow[0]?.count ?? 0),
    };
  } catch (error) {
    wrapMessagingDbError('Failed to compute messaging unread summary:', error);
  }
}
