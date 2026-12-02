import { and, desc, eq, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { blocks, sessions, studioPresets } from './schema.ts';
import {
  MAX_STUDIO_PRESETS_PER_USER,
  createDefaultVirtualStudioConfig,
  resolveSharedStudioUpdate,
  sanitizePlainStudioText,
  validateStudioPresetInput,
  validateVirtualStudioConfig,
  MAX_PRESET_NAME_LENGTH,
} from '../lib/virtual-studio/catalog.ts';
import type {
  SharedSessionStudioState,
  StudioPresetRecord,
  VirtualEnvironmentId,
  VirtualStudioConfig,
} from '../lib/virtual-studio/types.ts';
import type { PhotoboothLayoutId } from '../lib/photobooth/types.ts';

export class VirtualStudioError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'VirtualStudioError';
    this.status = status;
    this.code = code;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(value: string, label: string) {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new VirtualStudioError(400, 'INVALID_ID', `Valid ${label} UUID is required.`);
  }
}

function hydrateConfigOrDefault(raw: unknown): VirtualStudioConfig {
  const checked = validateVirtualStudioConfig(raw);
  if (checked.ok) {
    return checked.value;
  }
  return createDefaultVirtualStudioConfig();
}

function toPresetRecord(row: typeof studioPresets.$inferSelect): StudioPresetRecord {
  const safeConfig = hydrateConfigOrDefault(row.config);
  return {
    id: row.id,
    name: row.name,
    environmentId: safeConfig.environmentId as VirtualEnvironmentId,
    layoutId: safeConfig.layoutId as PhotoboothLayoutId,
    config: safeConfig,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parsePersistedSharedState(
  rawState: Record<string, unknown> | null,
  revision: number,
  fallbackUpdatedAt: Date
): SharedSessionStudioState | null {
  if (!rawState || revision <= 0) {
    return null;
  }
  const rawConfig =
    rawState.config && typeof rawState.config === 'object' ? rawState.config : rawState;
  const config = hydrateConfigOrDefault(rawConfig);
  const updatedByUserId =
    typeof rawState.updatedByUserId === 'string' && UUID_RE.test(rawState.updatedByUserId)
      ? rawState.updatedByUserId
      : null;
  const updatedAt =
    typeof rawState.updatedAt === 'string' && rawState.updatedAt.length > 0
      ? rawState.updatedAt
      : fallbackUpdatedAt.toISOString();

  return {
    config,
    revision,
    updatedByUserId,
    updatedAt,
  };
}

// ============================================================================
// Private User Studio Presets (strictly owner-scoped)
// ============================================================================

export async function listUserStudioPresets(userId: string): Promise<StudioPresetRecord[]> {
  assertUuid(userId, 'userId');
  const rows = await db
    .select()
    .from(studioPresets)
    .where(eq(studioPresets.userId, userId))
    .orderBy(desc(studioPresets.updatedAt));

  return rows.map(toPresetRecord);
}

export async function createUserStudioPreset(
  userId: string,
  rawPayload: unknown
): Promise<StudioPresetRecord> {
  assertUuid(userId, 'userId');
  const validated = validateStudioPresetInput(rawPayload);
  if (!validated.ok) {
    throw new VirtualStudioError(400, validated.code, validated.error);
  }

  const existingRows = await db
    .select({ id: studioPresets.id })
    .from(studioPresets)
    .where(eq(studioPresets.userId, userId));

  if (existingRows.length >= MAX_STUDIO_PRESETS_PER_USER) {
    throw new VirtualStudioError(
      400,
      'PRESET_LIMIT_REACHED',
      `You can save up to ${MAX_STUDIO_PRESETS_PER_USER} studio presets. Delete an existing preset to save a new one.`
    );
  }

  const now = new Date();
  const [inserted] = await db
    .insert(studioPresets)
    .values({
      userId,
      name: validated.value.name,
      environmentId: validated.value.config.environmentId,
      layoutId: validated.value.config.layoutId,
      config: validated.value.config as unknown as Record<string, unknown>,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return toPresetRecord(inserted);
}

export async function updateUserStudioPreset(
  userId: string,
  presetId: string,
  rawPayload: unknown
): Promise<StudioPresetRecord> {
  assertUuid(userId, 'userId');
  assertUuid(presetId, 'presetId');

  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    throw new VirtualStudioError(400, 'INVALID_PRESET', 'Preset update payload must be an object.');
  }

  const [existing] = await db
    .select()
    .from(studioPresets)
    .where(and(eq(studioPresets.id, presetId), eq(studioPresets.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new VirtualStudioError(
      404,
      'PRESET_NOT_FOUND',
      'Studio preset not found or no longer available.'
    );
  }

  const obj = rawPayload as Record<string, unknown>;
  let nextName = existing.name;
  if ('name' in obj) {
    const nameCheck = sanitizePlainStudioText(obj.name, MAX_PRESET_NAME_LENGTH);
    if (!nameCheck.ok || nameCheck.value.length === 0) {
      throw new VirtualStudioError(
        400,
        'INVALID_PRESET_NAME',
        !nameCheck.ok ? nameCheck.error : 'Preset name is required.'
      );
    }
    nextName = nameCheck.value;
  }

  let nextConfig = hydrateConfigOrDefault(existing.config);
  if ('config' in obj) {
    const configCheck = validateVirtualStudioConfig(obj.config);
    if (!configCheck.ok) {
      throw new VirtualStudioError(400, configCheck.code, configCheck.error);
    }
    nextConfig = configCheck.value;
  }

  const [updated] = await db
    .update(studioPresets)
    .set({
      name: nextName,
      environmentId: nextConfig.environmentId,
      layoutId: nextConfig.layoutId,
      config: nextConfig as unknown as Record<string, unknown>,
      updatedAt: new Date(),
    })
    .where(and(eq(studioPresets.id, presetId), eq(studioPresets.userId, userId)))
    .returning();

  return toPresetRecord(updated);
}

export async function deleteUserStudioPreset(
  userId: string,
  presetId: string
): Promise<{ deleted: boolean; presetId: string }> {
  assertUuid(userId, 'userId');
  assertUuid(presetId, 'presetId');

  const deleted = await db
    .delete(studioPresets)
    .where(and(eq(studioPresets.id, presetId), eq(studioPresets.userId, userId)))
    .returning({ id: studioPresets.id });

  if (deleted.length === 0) {
    throw new VirtualStudioError(
      404,
      'PRESET_NOT_FOUND',
      'Studio preset not found or already deleted.'
    );
  }

  return { deleted: true, presetId };
}

// ============================================================================
// Shared Dual Session Virtual Studio State (Server-Authoritative)
// ============================================================================

const ACTIVE_STUDIO_SESSION_STATUSES = new Set([
  'invitation_accepted',
  'ready',
  'connecting',
  'connected',
  'reconnecting',
]);

async function assertNoBlockBetween(userA: string, userB: string) {
  const [block] = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, userA), eq(blocks.blockedId, userB)),
        and(eq(blocks.blockerId, userB), eq(blocks.blockedId, userA))
      )
    )
    .limit(1);

  if (block) {
    throw new VirtualStudioError(
      403,
      'BLOCKED_RELATIONSHIP',
      'Shared studio access is unavailable between blocked accounts.'
    );
  }
}

export async function getSessionVirtualStudioState(
  userId: string,
  sessionId: string
): Promise<{
  sessionId: string;
  initiatorId: string;
  inviteeId: string;
  state: SharedSessionStudioState | null;
}> {
  assertUuid(userId, 'userId');
  assertUuid(sessionId, 'sessionId');

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session) {
    throw new VirtualStudioError(404, 'SESSION_NOT_FOUND', 'Photobooth session not found.');
  }

  if (session.initiatorId !== userId && session.inviteeId !== userId) {
    throw new VirtualStudioError(
      403,
      'NOT_SESSION_PARTICIPANT',
      'Only active session participants can access shared Virtual Studio settings.'
    );
  }

  const peerUserId = session.initiatorId === userId ? session.inviteeId : session.initiatorId;
  await assertNoBlockBetween(userId, peerUserId);

  return {
    sessionId: session.id,
    initiatorId: session.initiatorId,
    inviteeId: session.inviteeId,
    state: parsePersistedSharedState(
      session.virtualStudioState,
      session.virtualStudioRevision,
      session.updatedAt
    ),
  };
}

export async function updateSessionVirtualStudioState(params: {
  userId: string;
  sessionId: string;
  config: unknown;
  expectedRevision?: number | null;
}): Promise<{
  sessionId: string;
  initiatorId: string;
  inviteeId: string;
  conflict: boolean;
  state: SharedSessionStudioState;
}> {
  assertUuid(params.userId, 'userId');
  assertUuid(params.sessionId, 'sessionId');

  return db.transaction(async (tx) => {
    // Acquire row-level lock on session so concurrent edits serialize cleanly
    const lockedResult = await tx.execute(
      sql`SELECT id, initiator_id, invitee_id, status, virtual_studio_state, virtual_studio_revision, updated_at
          FROM sessions
          WHERE id = ${params.sessionId}
          FOR UPDATE`
    );

    const row = lockedResult.rows[0] as
      | {
          id: string;
          initiator_id: string;
          invitee_id: string;
          status: string;
          virtual_studio_state: Record<string, unknown> | null;
          virtual_studio_revision: number;
          updated_at: Date | string;
        }
      | undefined;

    if (!row) {
      throw new VirtualStudioError(404, 'SESSION_NOT_FOUND', 'Photobooth session not found.');
    }

    if (row.initiator_id !== params.userId && row.invitee_id !== params.userId) {
      throw new VirtualStudioError(
        403,
        'NOT_SESSION_PARTICIPANT',
        'Only active session participants can modify shared Virtual Studio settings.'
      );
    }

    if (!ACTIVE_STUDIO_SESSION_STATUSES.has(row.status)) {
      throw new VirtualStudioError(
        409,
        'SESSION_NOT_ACTIVE',
        `Shared Virtual Studio cannot be modified while session is "${row.status}".`
      );
    }

    const peerUserId = row.initiator_id === params.userId ? row.invitee_id : row.initiator_id;
    const [block] = await tx
      .select({ id: blocks.id })
      .from(blocks)
      .where(
        or(
          and(eq(blocks.blockerId, params.userId), eq(blocks.blockedId, peerUserId)),
          and(eq(blocks.blockerId, peerUserId), eq(blocks.blockedId, params.userId))
        )
      )
      .limit(1);

    if (block) {
      throw new VirtualStudioError(
        403,
        'BLOCKED_RELATIONSHIP',
        'Shared studio access is unavailable between blocked accounts.'
      );
    }

    const updatedAtDate =
      row.updated_at instanceof Date ? row.updated_at : new Date(String(row.updated_at));
    const current = parsePersistedSharedState(
      row.virtual_studio_state,
      Number(row.virtual_studio_revision ?? 0),
      updatedAtDate
    );

    const resolved = resolveSharedStudioUpdate({
      current,
      incomingConfig: params.config,
      actorUserId: params.userId,
      expectedRevision: params.expectedRevision,
    });

    if (!resolved.ok) {
      throw new VirtualStudioError(400, resolved.code, resolved.error);
    }

    if (resolved.conflict) {
      return {
        sessionId: row.id,
        initiatorId: row.initiator_id,
        inviteeId: row.invitee_id,
        conflict: true,
        state: resolved.state,
      };
    }

    const persistedPayload: Record<string, unknown> = {
      config: resolved.state.config,
      updatedByUserId: resolved.state.updatedByUserId,
      updatedAt: resolved.state.updatedAt,
    };

    await tx
      .update(sessions)
      .set({
        virtualStudioState: persistedPayload,
        virtualStudioRevision: resolved.state.revision,
        updatedAt: new Date(),
      })
      .where(eq(sessions.id, row.id));

    return {
      sessionId: row.id,
      initiatorId: row.initiator_id,
      inviteeId: row.invitee_id,
      conflict: false,
      state: resolved.state,
    };
  });
}
