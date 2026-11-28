import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CloudUpload,
  Download,
  ImagePlus,
  Moon,
  Redo2,
  RotateCcw,
  Sparkles,
  Sun,
  Undo2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { useRouter } from '../router/RouterProvider';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ui/Toast';
import {
  STUDIO_TOOL_TABS,
  StudioToolPanels,
  type StudioToolTab,
} from '../components/studio/StudioToolPanels';
import { StudioCanvasStage } from '../components/studio/StudioCanvasStage';
import { ExportPreviewModal } from '../components/studio/ExportPreviewModal';
import {
  SaveToGalleryModal,
  type SaveToGalleryPayload,
} from '../components/gallery/SaveToGalleryModal';
import {
  fetchAuthenticatedMediaBlob,
  type AuthorizedPhotoDetailView,
} from '../lib/gallery-client';
import {
  createLocalSampleStudioSession,
  createStudioPayloadFromFiles,
  getLatestStudioHandoffSession,
  getStudioHandoffSession,
} from '../lib/studio/handoff-store';
import {
  canRedo,
  canUndo,
  commitDraggedState,
  createHistoryState,
  DEFAULT_MAX_HISTORY_STEPS,
  pushHistoryState,
  redoHistory,
  replacePresentWithoutHistory,
  resetHistoryToBaseline,
  undoHistory,
} from '../lib/studio/history';
import {
  addDateStampLayer,
  addStickerLayer,
  addTextLayer,
  applyFilterPreset,
  areRecipesEqual,
  createInitialRecipe,
  deleteLayer,
  duplicateLayer,
  reorderLayer,
  resetAllAdjustments,
  resetCropTransform,
  rotateTargetBy90,
  setFilterIntensity,
  switchStudioLayout,
  updateAdjustment,
  updateCropTransform,
  updateFrameCaption,
  updateFrameStyle,
  updateFrameThickness,
  updateLayer,
} from '../lib/studio/recipe';
import { StudioCanvasRenderer } from '../lib/studio/renderer';
import type { StickerCatalogItem } from '../lib/studio/stickers';
import type { PhotoboothLayoutId } from '../lib/photobooth/types';
import type {
  AdjustmentKey,
  CropTransform,
  DateStampFormat,
  FilterPresetId,
  FrameStyleId,
  HistoryState,
  OverlayLayer,
  StudioEditRecipe,
  StudioSessionPayload,
} from '../lib/studio/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function describeSourceOrigin(session: StudioSessionPayload): string {
  switch (session.sourceOrigin) {
    case 'phase5_dual_session':
      return session.peerDisplayName
        ? `Live Dual Booth Capture · with ${session.peerDisplayName}`
        : 'Live Dual Booth Capture';
    case 'phase5_solo_booth':
      return 'Live Solo Booth Capture';
    case 'local_upload':
      return `Local Photo Upload (${session.shots.length} ${session.shots.length === 1 ? 'file' : 'files'})`;
    case 'sample_sheet':
      return 'Local Sample Contact Sheet · Not a live camera capture';
    case 'saved_gallery_photo':
      return session.peerDisplayName
        ? `Saved Private Gallery Photo · with ${session.peerDisplayName}`
        : 'Saved Private Gallery Photo';
  }
}

export function StudioPage({ photoSessionId }: { photoSessionId: string }) {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();

  const rendererRef = useRef<StudioCanvasRenderer | null>(null);
  if (!rendererRef.current) {
    rendererRef.current = new StudioCanvasRenderer();
  }

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [session, setSession] = useState<StudioSessionPayload | null>(() => {
    const exact = getStudioHandoffSession(photoSessionId);
    if (exact) return exact;
    if (photoSessionId === 'preview') {
      return getLatestStudioHandoffSession();
    }
    return null;
  });

  const [baselineRecipe, setBaselineRecipe] = useState<StudioEditRecipe>(() =>
    createInitialRecipe(
      session?.initialLayoutId ?? 'four_photo_grid',
      session?.darkroomDefault ?? isDarkroom
    )
  );
  const [history, setHistory] = useState<HistoryState<StudioEditRecipe>>(() =>
    createHistoryState(baselineRecipe, DEFAULT_MAX_HISTORY_STEPS)
  );

  const [activeTab, setActiveTab] = useState<StudioToolTab>('filters');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<'composition' | number>('composition');
  const [layoutWarning, setLayoutWarning] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [savePayload, setSavePayload] = useState<SaveToGalleryPayload | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [loadingSavedPhoto, setLoadingSavedPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Sync if photoSessionId changes to another active handoff OR a saved Gallery photo UUID
  useEffect(() => {
    const found =
      getStudioHandoffSession(photoSessionId) ??
      (photoSessionId === 'preview' ? getLatestStudioHandoffSession() : null);
    if (found && found.photoSessionId !== session?.photoSessionId) {
      const nextBase =
        found.savedRecipe ?? createInitialRecipe(found.initialLayoutId, found.darkroomDefault);
      setSession(found);
      setBaselineRecipe(nextBase);
      setHistory(createHistoryState(nextBase, DEFAULT_MAX_HISTORY_STEPS));
      setSelectedLayerId(null);
      setLayoutWarning(null);
      setCropTarget('composition');
      return;
    }

    if (!found && UUID_RE.test(photoSessionId) && session?.savedPhotoId !== photoSessionId) {
      let active = true;
      setLoadingSavedPhoto(true);
      setUploadError(null);

      void (async () => {
        try {
          const { photo } = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
            `/api/photos/${encodeURIComponent(photoSessionId)}`
          );
          if (!active) return;

          const assetsToLoad =
            photo.sourceAssets.length > 0 ? photo.sourceAssets : [photo.primaryAsset];
          const loadedBlobs = await Promise.all(
            assetsToLoad.map(async (asset, idx) => {
              const { blob } = await fetchAuthenticatedMediaBlob(asset.id);
              return {
                shotId: asset.id,
                shotIndex: idx,
                capturedAt: photo.createdAt,
                localBlob: blob,
                remoteBlob: null,
                localWidth: asset.width,
                localHeight: asset.height,
                mirrored: false,
                sourceLabel: `Saved Frame ${idx + 1}`,
              };
            })
          );
          if (!active) return;

          const savedRecipe =
            photo.editRecipe &&
            typeof photo.editRecipe === 'object' &&
            (photo.editRecipe as { version?: number }).version === 1
              ? (photo.editRecipe as unknown as StudioEditRecipe)
              : null;
          const initialLayoutId = (savedRecipe?.layoutId ??
            photo.layoutId ??
            'four_photo_grid') as PhotoboothLayoutId;

          const hydrated: StudioSessionPayload = {
            photoSessionId: photo.id,
            savedPhotoId: photo.id,
            mode:
              photo.captureMode === 'dual'
                ? 'dual'
                : photo.captureMode === 'upload'
                  ? 'upload'
                  : 'solo',
            sourceOrigin: 'saved_gallery_photo',
            initialLayoutId,
            peerDisplayName: photo.coParticipant?.displayName,
            sessionId: photo.sessionId ?? undefined,
            coParticipantUserId: photo.coParticipant?.userId,
            savedRecipe,
            createdAt: photo.createdAt,
            darkroomDefault: isDarkroom,
            shots: loadedBlobs,
          };

          const nextBase = savedRecipe ?? createInitialRecipe(initialLayoutId, isDarkroom);
          setSession(hydrated);
          setBaselineRecipe(nextBase);
          setHistory(createHistoryState(nextBase, DEFAULT_MAX_HISTORY_STEPS));
          setSelectedLayerId(null);
          setLayoutWarning(null);
          setCropTarget('composition');
        } catch (err) {
          if (!active) return;
          setUploadError(
            err instanceof Error ? err.message : 'Unable to open saved gallery photo in Studio.'
          );
        } finally {
          if (active) setLoadingSavedPhoto(false);
        }
      })();

      return () => {
        active = false;
      };
    }
  }, [photoSessionId, session?.photoSessionId, session?.savedPhotoId, apiFetch, isDarkroom]);

  // Clean up decoded Object URLs when leaving the Studio
  useEffect(() => {
    const renderer = rendererRef.current;
    return () => {
      renderer?.dispose();
    };
  }, []);

  const recipe = history.present;

  const commitRecipe = useCallback((next: StudioEditRecipe) => {
    setHistory((prev) => pushHistoryState(prev, next, areRecipesEqual));
  }, []);

  const liveUpdateRecipe = useCallback((updater: (curr: StudioEditRecipe) => StudioEditRecipe) => {
    setHistory((prev) => replacePresentWithoutHistory(prev, updater(prev.present)));
  }, []);

  const commitDraggedRecipe = useCallback((dragStartBaseline: StudioEditRecipe) => {
    setHistory((prev) =>
      commitDraggedState(prev, dragStartBaseline, prev.present, areRecipesEqual)
    );
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => redoHistory(prev));
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z or Ctrl+Y (Redo), Delete selected layer
  useEffect(() => {
    if (!session) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && !isEditable) {
        const key = e.key.toLowerCase();
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
          return;
        }
        if ((key === 'z' && e.shiftKey) || key === 'y') {
          e.preventDefault();
          handleRedo();
          return;
        }
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditable && selectedLayerId) {
        e.preventDefault();
        setHistory((prev) =>
          pushHistoryState(prev, deleteLayer(prev.present, selectedLayerId), areRecipesEqual)
        );
        setSelectedLayerId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [session, handleUndo, handleRedo, selectedLayerId]);

  const loadNewSessionPayload = useCallback((payload: StudioSessionPayload) => {
    const nextBase = createInitialRecipe(payload.initialLayoutId, payload.darkroomDefault);
    setSession(payload);
    setBaselineRecipe(nextBase);
    setHistory(createHistoryState(nextBase, DEFAULT_MAX_HISTORY_STEPS));
    setSelectedLayerId(null);
    setLayoutWarning(null);
    setCropTarget('composition');
    setUploadError(null);
  }, []);

  const handleLoadSampleSheet = async () => {
    setLoadingSample(true);
    setUploadError(null);
    try {
      const sample = await createLocalSampleStudioSession(isDarkroom);
      loadNewSessionPayload(sample);
      pushToast({
        tone: 'info',
        title: 'Loaded local sample contact sheet',
        description: '4 sample frames ready for non-destructive filter, frame, overlay, and export testing.',
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to generate sample contact sheet.');
    } finally {
      setLoadingSample(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    try {
      const payload = await createStudioPayloadFromFiles(
        Array.from(fileList),
        'four_photo_grid',
        isDarkroom
      );
      loadNewSessionPayload(payload);
      pushToast({
        tone: 'success',
        title: `Loaded ${payload.shots.length} local ${payload.shots.length === 1 ? 'photo' : 'photos'}`,
        description: 'Your original photos stay locally in browser memory.',
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not load selected image files.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleResetAllConfirmed = () => {
    setHistory((prev) => resetHistoryToBaseline(prev, baselineRecipe, areRecipesEqual));
    setSelectedLayerId(null);
    setLayoutWarning(null);
    setCropTarget('composition');
    setConfirmResetOpen(false);
    pushToast({
      tone: 'info',
      title: 'All edits reset',
      description: 'Restored original captured frames. Press Undo if you want them back.',
    });
  };

  // Tool handlers
  const handleSelectFilter = (id: FilterPresetId) => {
    commitRecipe(applyFilterPreset(recipe, id));
  };

  const handleLiveFilterIntensity = (intensity: number) => {
    liveUpdateRecipe((curr) => setFilterIntensity(curr, intensity));
  };

  const handleLiveAdjustment = (key: AdjustmentKey, value: number) => {
    liveUpdateRecipe((curr) => updateAdjustment(curr, key, value));
  };

  const handleResetSingleAdjustment = (key: AdjustmentKey) => {
    commitRecipe(updateAdjustment(recipe, key, 0));
  };

  const handleResetAllAdjustments = () => {
    commitRecipe(resetAllAdjustments(recipe));
  };

  const handleSelectFrame = (id: FrameStyleId) => {
    commitRecipe(updateFrameStyle(recipe, id));
  };

  const handleLiveFrameThickness = (thickness: number) => {
    liveUpdateRecipe((curr) => updateFrameThickness(curr, thickness));
  };

  const handleUpdateFrameCaption = (caption: string) => {
    commitRecipe(updateFrameCaption(recipe, caption));
  };

  const handleAddSticker = (item: StickerCatalogItem) => {
    const res = addStickerLayer(recipe, item);
    commitRecipe(res.recipe);
    setSelectedLayerId(res.layerId);
  };

  const handleAddText = () => {
    const res = addTextLayer(recipe);
    commitRecipe(res.recipe);
    setSelectedLayerId(res.layerId);
  };

  const handleAddDateStamp = (format: DateStampFormat) => {
    const res = addDateStampLayer(recipe, format, session?.createdAt);
    commitRecipe(res.recipe);
    setSelectedLayerId(res.layerId);
  };

  const handleCommitLayerPatch = (id: string, patch: Partial<OverlayLayer>) => {
    commitRecipe(updateLayer(recipe, id, patch));
  };

  const handleLiveLayerPatch = (id: string, patch: Partial<OverlayLayer>) => {
    liveUpdateRecipe((curr) => updateLayer(curr, id, patch));
  };

  const handleDeleteLayer = (id: string) => {
    commitRecipe(deleteLayer(recipe, id));
    if (selectedLayerId === id) {
      setSelectedLayerId(null);
    }
  };

  const handleDuplicateLayer = (id: string) => {
    const res = duplicateLayer(recipe, id);
    if (res.newLayerId) {
      commitRecipe(res.recipe);
      setSelectedLayerId(res.newLayerId);
    }
  };

  const handleReorderLayer = (id: string, dir: 'forward' | 'backward' | 'front' | 'back') => {
    commitRecipe(reorderLayer(recipe, id, dir));
  };

  const handleUpdateCrop = (
    target: 'composition' | number,
    nextCrop: CropTransform,
    commit: boolean
  ) => {
    if (commit) {
      commitRecipe(updateCropTransform(recipe, target, nextCrop));
    } else {
      liveUpdateRecipe((curr) => updateCropTransform(curr, target, nextCrop));
    }
  };

  const handleRotate90 = (target: 'composition' | number, dir: 'cw' | 'ccw') => {
    commitRecipe(rotateTargetBy90(recipe, target, dir));
  };

  const handleResetCrop = (target: 'composition' | number) => {
    commitRecipe(resetCropTransform(recipe, target));
  };

  const handleSwitchLayout = (layoutId: PhotoboothLayoutId) => {
    if (!session) return;
    const result = switchStudioLayout(recipe, layoutId, session.shots.length);
    commitRecipe(result.recipe);
    setLayoutWarning(result.warning);
    setCropTarget('composition');
  };

  const hiddenFileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      multiple
      className="hidden"
      onChange={(e) => void handleUploadFiles(e.target.files)}
    />
  );

  /* Empty / Direct-Entry Launch View when no Phase 5 capture is currently handed off */
  if (!session) {
    return (
      <div className="space-y-8" data-testid="studio-empty-launcher">
        {hiddenFileInput}

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-6">
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-shutter uppercase tracking-wide">
              Phase 6 · Creative Photo Editing Studio
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
              Creative Studio
            </h1>
            <p className="text-sm text-muted max-w-2xl">
              Non-destructive photo editing with 10 color filters, 8 real-time adjustments, 8
              canvas-rendered frames, stickers, text &amp; date stamps, crop &amp; rotate, layout
              switching, 50-step Undo/Redo, and full-resolution PNG/JPEG/WebP export.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            onClick={toggleTheme}
          >
            {isDarkroom ? 'Studio Light' : 'Darkroom Mode'}
          </Button>
        </div>

        {loadingSavedPhoto ? (
          <Alert tone="info" title="Opening saved photo from your private gallery">
            Downloading your authenticated source frames and restoring your edit recipe...
          </Alert>
        ) : null}

        {uploadError ? (
          <Alert tone="danger" title="Could not open photos">
            {uploadError}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Surface padding="md" className="flex flex-col justify-between gap-5 border-hairline-strong">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-subtle text-shutter flex items-center justify-center">
                <Camera className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                Recommended · Live Capture
              </p>
              <h2 className="font-display text-lg font-semibold text-ink">
                Capture in Photobooth
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Take real synchronized shots in a Dual Session or Solo Live Booth, then click
                &ldquo;Open in Photo Editor&rdquo; to hand off your frames seamlessly.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                icon={<Camera className="w-4 h-4" />}
                onClick={() => navigate('/booth/live')}
              >
                Solo Live Booth
              </Button>
              <Button variant="secondary" onClick={() => navigate('/session/preview')}>
                Dual Lobby
              </Button>
            </div>
          </Surface>

          <Surface padding="md" className="flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center">
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-mono text-muted uppercase tracking-wide">
                Local Device Files
              </p>
              <h2 className="font-display text-lg font-semibold text-ink">
                Upload Local Photos
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Choose 1 to 6 PNG, JPEG, or WebP images from your device to arrange across all 8
                photobooth layouts and edit privately in your browser.
              </p>
            </div>
            <Button
              variant="secondary"
              icon={<ImagePlus className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose Photos
            </Button>
          </Surface>

          <Surface padding="md" className="flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-mono text-muted uppercase tracking-wide">
                Instant Local Preview
              </p>
              <h2 className="font-display text-lg font-semibold text-ink">
                Sample Contact Sheet
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Generate 4 local studio sample plates right in your browser to explore every filter,
                slider, frame, sticker, crop tool, and export format immediately.
              </p>
            </div>
            <Button
              variant="secondary"
              loading={loadingSample}
              icon={<Sparkles className="w-4 h-4" />}
              onClick={() => void handleLoadSampleSheet()}
              data-testid="studio-load-sample-btn"
            >
              Load Sample Sheet
            </Button>
          </Surface>
        </div>
      </div>
    );
  }

  /* Active Creative Studio Workspace */
  const isDirty = !areRecipesEqual(recipe, baselineRecipe);

  return (
    <div className="space-y-5" data-testid="studio-workspace">
      {hiddenFileInput}

      {/* Compact Studio Top Action Bar */}
      <header className="flex flex-col gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate('/booth/live')}
            >
              Booth
            </Button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-ink leading-tight truncate">
                Creative Studio
              </h1>
              <p className="text-xs font-mono text-muted truncate" data-testid="studio-source-origin">
                {describeSourceOrigin(session)}
              </p>
            </div>
          </div>

          {/* Primary Editing Controls: Undo, Redo, Reset, Theme, Upload, Export */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canUndo(history)}
              icon={<Undo2 className="w-4 h-4" />}
              onClick={handleUndo}
              title="Undo (Ctrl/Cmd+Z)"
              data-testid="studio-undo-btn"
            >
              Undo{history.past.length > 0 ? ` (${history.past.length})` : ''}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!canRedo(history)}
              icon={<Redo2 className="w-4 h-4" />}
              onClick={handleRedo}
              title="Redo (Ctrl/Cmd+Shift+Z)"
              data-testid="studio-redo-btn"
            >
              Redo{history.future.length > 0 ? ` (${history.future.length})` : ''}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!isDirty}
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => setConfirmResetOpen(true)}
              data-testid="studio-reset-btn"
            >
              Reset
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<ImagePlus className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Replace Photos
            </Button>
            <Button
              size="sm"
              variant="ghost"
              aria-label={isDarkroom ? 'Switch to Studio Light' : 'Switch to Darkroom Mode'}
              icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              onClick={toggleTheme}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="w-4 h-4" />}
              onClick={() => setExportModalOpen(true)}
              data-testid="studio-open-export-btn"
            >
              Export
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<CloudUpload className="w-4 h-4" />}
              onClick={() => {
                const renderer = rendererRef.current;
                if (!renderer || !session) return;
                const sourceBlobs = session.shots
                  .map((s) => s.localBlob ?? s.remoteBlob)
                  .filter((b): b is Blob => Boolean(b));
                setSavePayload({
                  getPrimaryBlob: async () => {
                    const exported = await renderer.exportComposition(session, recipe, {
                      format: 'image/png',
                      quality: 0.94,
                      filenameBase: `duetbooth-${recipe.layoutId}`,
                    });
                    URL.revokeObjectURL(exported.objectUrl);
                    return exported.blob;
                  },
                  sourceBlobs,
                  layoutId: recipe.layoutId,
                  captureMode:
                    session.mode === 'dual'
                      ? 'dual'
                      : session.mode === 'upload'
                        ? 'upload'
                        : session.mode === 'sample'
                          ? 'sample'
                          : 'solo',
                  mediaCategory: 'edited_composition',
                  sessionId: session.sessionId ?? null,
                  coParticipantUserId: session.coParticipantUserId ?? null,
                  peerDisplayName: session.peerDisplayName,
                  editRecipe: recipe as unknown as Record<string, unknown>,
                });
              }}
              data-testid="studio-save-gallery-btn"
            >
              Save to Gallery
            </Button>
          </div>
        </div>

        {/* Inline Non-Blocking Reset Confirmation */}
        {confirmResetOpen ? (
          <Alert tone="warning" title="Reset all editing changes?">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                This restores your original captured frames with default adjustments and removes
                overlays. You can still Undo right after.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleResetAllConfirmed}
                  data-testid="studio-confirm-reset-btn"
                >
                  Confirm Reset
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setConfirmResetOpen(false)}
                >
                  Keep Edits
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {/* Layout Compatibility Notice */}
        {layoutWarning ? (
          <Alert tone="info" title="Layout switched non-destructively">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span data-testid="studio-layout-warning">{layoutWarning}</span>
              <button
                type="button"
                onClick={() => setLayoutWarning(null)}
                className="text-xs font-medium underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </Alert>
        ) : null}

        {uploadError ? (
          <Alert tone="danger" title="Upload error">
            {uploadError}
          </Alert>
        ) : null}
      </header>

      {/* Main 2-Column Editorial Studio Layout (Dominant Canvas Left + Tool Inspector Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Dominant Live Canvas Stage */}
        <div className="lg:col-span-7 xl:col-span-8">
          <StudioCanvasStage
            renderer={rendererRef.current}
            session={session}
            recipe={recipe}
            selectedLayerId={selectedLayerId}
            cropModeActive={activeTab === 'crop'}
            cropTarget={cropTarget}
            onSelectLayer={setSelectedLayerId}
            onLiveUpdateLayer={handleLiveLayerPatch}
            onCommitLayerDrag={commitDraggedRecipe}
            onDeleteLayer={handleDeleteLayer}
            onLiveUpdateCrop={(nextCrop) => handleUpdateCrop('composition', nextCrop, false)}
            onCommitCropDrag={commitDraggedRecipe}
          />
        </div>

        {/* Right/Bottom Studio Tool Rail + Active Panel */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-3">
          {/* 7-Tool Segmented Bar (Touch-friendly >= 44px height) */}
          <nav
            aria-label="Creative Studio editing tools"
            className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5"
          >
            {STUDIO_TOOL_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`studio-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'min-h-[44px] px-2 py-2 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer',
                    active
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span className="leading-none">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Inspector Surface */}
          <Surface padding="md" className="lg:max-h-[68vh] lg:overflow-y-auto">
            <StudioToolPanels
              activeTab={activeTab}
              session={session}
              recipe={recipe}
              selectedLayerId={selectedLayerId}
              cropTarget={cropTarget}
              onChangeCropTarget={setCropTarget}
              onSelectFilter={handleSelectFilter}
              onLiveFilterIntensity={handleLiveFilterIntensity}
              onCommitSliderDrag={commitDraggedRecipe}
              onLiveAdjustment={handleLiveAdjustment}
              onResetSingleAdjustment={handleResetSingleAdjustment}
              onResetAllAdjustments={handleResetAllAdjustments}
              onSelectFrame={handleSelectFrame}
              onLiveFrameThickness={handleLiveFrameThickness}
              onUpdateFrameCaption={handleUpdateFrameCaption}
              onAddSticker={handleAddSticker}
              onAddText={handleAddText}
              onAddDateStamp={handleAddDateStamp}
              onSelectLayer={setSelectedLayerId}
              onCommitLayerPatch={handleCommitLayerPatch}
              onLiveLayerPatch={handleLiveLayerPatch}
              onDeleteLayer={handleDeleteLayer}
              onDuplicateLayer={handleDuplicateLayer}
              onReorderLayer={handleReorderLayer}
              onUpdateCrop={handleUpdateCrop}
              onRotate90={handleRotate90}
              onResetCrop={handleResetCrop}
              onSwitchLayout={handleSwitchLayout}
            />
          </Surface>
        </div>
      </div>

      {/* Full-Resolution Export Preview & Multi-Format Download Modal */}
      <ExportPreviewModal
        open={exportModalOpen}
        renderer={rendererRef.current}
        session={session}
        recipe={recipe}
        onClose={() => setExportModalOpen(false)}
      />

      {/* Save to Private Photo Gallery Modal */}
      <SaveToGalleryModal
        open={Boolean(savePayload)}
        payload={savePayload}
        onClose={() => setSavePayload(null)}
      />
    </div>
  );
}
