import type { PhotoboothLayoutId, ShotSlotState } from '../photobooth/types';
import type { BoothFilterId } from '../photobooth/booth-filters';
import type { BoothFrameId } from '../photobooth/booth-frames';
import type { StudioSessionPayload, StudioSourceShot } from './types';

/**
 * In-memory temporary handoff store between Phase 5 Photobooth Capture and Phase 6 Creative Studio.
 * Stores immutable source Blob references (NOT Phase 5 objectUrls, which get revoked when leaving
 * the booth page) so Studio can create and revoke its own independent decoded bitmaps cleanly.
 *
 * Strictly temporary in browser memory — persistent private gallery storage arrives in Phase 7.
 */
const sessionStore = new Map<string, StudioSessionPayload>();

export function saveStudioHandoffSession(payload: StudioSessionPayload): string {
  // Keep at most 4 recent temporary sessions in browser memory to bound memory usage
  if (sessionStore.size >= 4 && !sessionStore.has(payload.photoSessionId)) {
    const oldestKey = sessionStore.keys().next().value;
    if (oldestKey) {
      sessionStore.delete(oldestKey);
    }
  }
  sessionStore.set(payload.photoSessionId, payload);
  return payload.photoSessionId;
}

export function getStudioHandoffSession(photoSessionId: string): StudioSessionPayload | null {
  return sessionStore.get(photoSessionId) ?? null;
}

export function getLatestStudioHandoffSession(): StudioSessionPayload | null {
  let latest: StudioSessionPayload | null = null;
  for (const session of sessionStore.values()) {
    latest = session;
  }
  return latest;
}

export function removeStudioHandoffSession(photoSessionId: string): void {
  sessionStore.delete(photoSessionId);
}

export function clearAllStudioHandoffSessions(): void {
  sessionStore.clear();
}

/**
 * Converts actual Phase 5 captured ShotSlotState items into an immutable StudioSessionPayload.
 * Extracts raw Blobs directly so revoking Phase 5 Object URLs never breaks Studio rendering.
 */
export function buildStudioPayloadFromCapture(params: {
  sequenceId: string | null;
  mode: 'dual' | 'solo';
  layoutId: PhotoboothLayoutId;
  shots: readonly ShotSlotState[];
  peerDisplayName?: string;
  sessionId?: string;
  coParticipantUserId?: string;
  darkroomDefault: boolean;
  boothFilterId?: BoothFilterId;
  boothFrameId?: BoothFrameId;
}): StudioSessionPayload | null {
  const validShots: StudioSourceShot[] = [];

  for (const shot of params.shots) {
    if (!shot.localFrame && !shot.remotePreviewFrame) {
      continue;
    }
    const tsMs =
      shot.localFrame?.capturedAtLocalMs ?? shot.remotePreviewFrame?.capturedAtLocalMs ?? Date.now();
    validShots.push({
      shotId: `${shot.shotId}_att${shot.attempt}`,
      shotIndex: shot.shotIndex,
      capturedAt: new Date(tsMs).toISOString(),
      localBlob: shot.localFrame?.unframedBlob ?? shot.localFrame?.blob ?? null,
      remoteBlob:
        params.mode === 'dual'
          ? (shot.remotePreviewFrame?.unframedBlob ?? shot.remotePreviewFrame?.blob ?? null)
          : null,
      localWidth: shot.localFrame?.width ?? shot.remotePreviewFrame?.width ?? 1280,
      localHeight: shot.localFrame?.height ?? shot.remotePreviewFrame?.height ?? 720,
      mirrored: shot.localFrame?.mirrored ?? false,
      sourceLabel: `Shot ${shot.shotIndex + 1}`,
    });
  }

  if (validShots.length === 0) {
    return null;
  }

  const photoSessionId = params.sequenceId
    ? `booth-${params.sequenceId}`
    : `booth-${Date.now().toString(36)}`;

  return {
    photoSessionId,
    mode: params.mode,
    sourceOrigin: params.mode === 'dual' ? 'phase5_dual_session' : 'phase5_solo_booth',
    initialLayoutId: params.layoutId,
    peerDisplayName: params.peerDisplayName,
    sessionId: params.sessionId,
    coParticipantUserId: params.coParticipantUserId,
    createdAt: new Date().toISOString(),
    darkroomDefault: params.darkroomDefault,
    boothFilterId: params.boothFilterId,
    boothFrameId: params.boothFrameId,
    shots: validShots,
  };
}

/**
 * Creates a StudioSessionPayload from user-selected local image files (PNG/JPEG/WebP).
 */
export async function createStudioPayloadFromFiles(
  files: File[],
  layoutId: PhotoboothLayoutId,
  darkroomDefault: boolean
): Promise<StudioSessionPayload> {
  const imageFiles = files.filter((f) => f.type.startsWith('image/')).slice(0, 6);
  if (imageFiles.length === 0) {
    throw new Error('Please choose at least one PNG, JPEG, or WebP photo.');
  }

  const shots: StudioSourceShot[] = await Promise.all(
    imageFiles.map(async (file, idx) => {
      const dims = await measureImageBlob(file);
      return {
        shotId: `upload_${Date.now().toString(36)}_${idx}`,
        shotIndex: idx,
        capturedAt: new Date(file.lastModified || Date.now()).toISOString(),
        localBlob: file,
        remoteBlob: null,
        localWidth: dims.width,
        localHeight: dims.height,
        mirrored: false,
        sourceLabel: file.name,
      };
    })
  );

  const chosenLayout: PhotoboothLayoutId =
    shots.length <= 2
      ? 'two_photo_horizontal'
      : shots.length === 3
        ? 'three_photo_vertical'
        : shots.length >= 5
          ? 'premium_six_story'
          : layoutId;

  const payload: StudioSessionPayload = {
    photoSessionId: `upload-${Date.now().toString(36)}`,
    mode: 'upload',
    sourceOrigin: 'local_upload',
    initialLayoutId: chosenLayout,
    createdAt: new Date().toISOString(),
    darkroomDefault,
    shots,
  };
  saveStudioHandoffSession(payload);
  return payload;
}

function measureImageBlob(blob: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 1200;
      const h = img.naturalHeight || 900;
      URL.revokeObjectURL(url);
      resolve({ width: w, height: h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 1200, height: 900 });
    };
    img.src = url;
  });
}

/**
 * Generates a real 4-shot Studio Sample Contact Sheet as authentic PNG Blobs in-browser.
 * Clearly labeled in the UI as local sample frames (never presented as a live booth capture)
 * so users opening /studio/preview directly can test every editing tool immediately.
 */
export async function createLocalSampleStudioSession(
  darkroomDefault: boolean
): Promise<StudioSessionPayload> {
  const scenes = [
    {
      bgA: '#F1D4BA',
      bgB: '#C76D4D',
      accent: '#2D4263',
      highlight: '#FFF6E8',
      title: 'STUDIO 01',
      subtitle: 'WARM DAYLIGHT',
    },
    {
      bgA: '#CADCEB',
      bgB: '#496E96',
      accent: '#E0533C',
      highlight: '#F6FAFF',
      title: 'STUDIO 02',
      subtitle: 'COOL KEYLIGHT',
    },
    {
      bgA: '#D9E5D6',
      bgB: '#5B7D63',
      accent: '#E29E48',
      highlight: '#FAFDF8',
      title: 'STUDIO 03',
      subtitle: 'BOTANICAL BACKDROP',
    },
    {
      bgA: '#E8CDD6',
      bgB: '#8E5A6C',
      accent: '#F5C469',
      highlight: '#FFF5F8',
      title: 'STUDIO 04',
      subtitle: 'GOLDEN RIM',
    },
  ];

  const shots: StudioSourceShot[] = await Promise.all(
    scenes.map(async (scene, idx) => {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('2D canvas unavailable for sample studio frames.');
      }

      // Rich tonal gradient so filters, highlights, shadows, temperature, tint, and contrast show dramatic real differences
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, scene.bgA);
      grad.addColorStop(1, scene.bgB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Soft studio keylight orb
      const rad = ctx.createRadialGradient(
        canvas.width * (0.3 + idx * 0.12),
        canvas.height * 0.28,
        24,
        canvas.width * (0.3 + idx * 0.12),
        canvas.height * 0.28,
        420
      );
      rad.addColorStop(0, scene.highlight);
      rad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Sculptural geometric portrait composition (midtones, highlights, and deep shadows)
      ctx.fillStyle = 'rgba(22, 20, 26, 0.78)';
      ctx.beginPath();
      ctx.arc(canvas.width * 0.5, canvas.height * 0.78, 220, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = scene.accent;
      ctx.beginPath();
      ctx.arc(canvas.width * 0.5, canvas.height * 0.42, 118, 0, Math.PI * 2);
      ctx.fill();

      // Secondary luminous ring
      ctx.strokeStyle = scene.highlight;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(canvas.width * 0.5, canvas.height * 0.42, 146, 0.25, Math.PI * 1.45);
      ctx.stroke();

      // Color calibration bars in lower-left for honest tonal verification
      const swatches = ['#18171C', '#6B6770', '#E0533C', '#E8A84C', '#3A7D5C', '#3B6CB8', '#FAF7F2'];
      swatches.forEach((hex, sIdx) => {
        ctx.fillStyle = hex;
        ctx.fillRect(42 + sIdx * 34, canvas.height - 62, 28, 22);
      });

      // Crisp contact-sheet plate label
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(scene.title, 42, 62);
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillText(scene.subtitle, 42, 92);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Sample frame encoding failed.'))),
          'image/png'
        );
      });

      return {
        shotId: `sample_shot_${idx + 1}`,
        shotIndex: idx,
        capturedAt: new Date().toISOString(),
        localBlob: blob,
        remoteBlob: null,
        localWidth: canvas.width,
        localHeight: canvas.height,
        mirrored: false,
        sourceLabel: `Sample Frame ${idx + 1}`,
      };
    })
  );

  const payload: StudioSessionPayload = {
    photoSessionId: 'preview',
    mode: 'sample',
    sourceOrigin: 'sample_sheet',
    initialLayoutId: 'four_photo_grid',
    createdAt: new Date().toISOString(),
    darkroomDefault,
    shots,
  };
  saveStudioHandoffSession(payload);
  return payload;
}
