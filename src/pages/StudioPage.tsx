import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CloudUpload,
  Download,
  ImagePlus,
  Moon,
  MoreHorizontal,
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
  updateBoothFrame,
  updateCropTransform,
  updateFrameCaption,
  updateFrameStyle,
  updateFrameThickness,
  updateLayer,
} from '../lib/studio/recipe';
import { StudioCanvasRenderer } from '../lib/studio/renderer';
import type { StickerCatalogItem } from '../lib/studio/stickers';
import type { PhotoboothLayoutId } from '../lib/photobooth/types';
import type { BoothFrameId } from '../lib/photobooth/booth-frames';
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
        ? `With ${session.peerDisplayName}`
        : 'Dual Booth';
    case 'phase5_solo_booth':
      return 'Solo Booth';
    case 'local_upload':
      return `Uploaded (${session.shots.length} ${session.shots.length === 1 ? 'photo' : 'photos'})`;
    case 'sample_sheet':
      return 'Sample Photos';
    case 'saved_gallery_photo':
      return session.peerDisplayName
        ? `Saved Photo · with ${session.peerDisplayName}`
        : 'Saved Photo';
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

  const [baselineRecipe, setBaselineRecipe] = useState<StudioEditRecipe>(() => {
    const base = createInitialRecipe(
      session?.initialLayoutId ?? 'four_photo_grid',
      session?.darkroomDefault ?? isDarkroom
    );
    return {
      ...base,
      boothFilterId: session?.boothFilterId,
      boothFrameId: session?.boothFrameId ?? 'none',
    };
  });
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
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [loadingSavedPhoto, setLoadingSavedPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [moreMenuOpen]);

  // Sync if photoSessionId changes to another active handoff OR a saved Gallery photo UUID
  useEffect(() => {
    const found =
      getStudioHandoffSession(photoSessionId) ??
      (photoSessionId === 'preview' ? getLatestStudioHandoffSession() : null);
    if (found && found.photoSessionId !== session?.photoSessionId) {
      const defaultBase = createInitialRecipe(found.initialLayoutId, found.darkroomDefault);
      const nextBase: StudioEditRecipe = found.savedRecipe
        ? { ...defaultBase, ...found.savedRecipe }
        : {
            ...defaultBase,
            boothFilterId: found.boothFilterId,
            boothFrameId: found.boothFrameId ?? 'none',
          };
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
            sourceHasBakedBoothFrame:
              photo.sourceAssets.length === 0 &&
              Boolean(savedRecipe?.boothFrameId && savedRecipe.boothFrameId !== 'none'),
            shots: loadedBlobs,
          };

          const defaultBase = createInitialRecipe(initialLayoutId, isDarkroom);
          const nextBase: StudioEditRecipe = savedRecipe
            ? { ...defaultBase, ...savedRecipe }
            : defaultBase;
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

  const handleSelectBoothFrame = (id: BoothFrameId) => {
    commitRecipe(updateBoothFrame(recipe, id));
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

  const handleOpenSaveModal = () => {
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
  };

  /* Empty / Direct-Entry Launch View when no Phase 5 capture is currently handed off */
  if (!session) {
    return (
      <div
        className="space-y-4 lg:space-y-6 py-1 lg:py-0"
        data-testid="studio-empty-launcher"
      >
        {hiddenFileInput}

        <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3 lg:pb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/booth')}
              aria-label="Back to Photobooth"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0 space-y-0.5 lg:space-y-1.5">
              <h1 className="font-display text-lg sm:text-2xl lg:text-3xl font-semibold text-ink tracking-tight truncate">
                Creative Studio
              </h1>
              <p className="text-xs sm:text-sm text-muted max-w-xl line-clamp-1 lg:line-clamp-none">
                Add filters, frames, stickers, and layouts to your photobooth strips or your own photos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDarkroom ? 'Switch to Studio Light' : 'Switch to Darkroom Mode'}
            className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0"
          >
            {isDarkroom ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <div className="hidden sm:block shrink-0">
            <Button
              size="sm"
              variant="secondary"
              icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              onClick={toggleTheme}
            >
              {isDarkroom ? 'Light Mode' : 'Darkroom'}
            </Button>
          </div>
        </div>

        {loadingSavedPhoto ? (
          <Alert tone="info" title="Opening photo from your gallery">
            Loading your saved photo and edits...
          </Alert>
        ) : null}

        {uploadError ? (
          <Alert tone="danger" title="Could not open photos">
            {uploadError}
          </Alert>
        ) : null}

        {/* Compact mobile stacked cards (all 3 fit above the fold without scrolling), 3-col on md+ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-5">
          <Surface
            padding="sm"
            className="md:p-6 flex flex-col justify-between gap-3 md:gap-5 border-hairline-strong"
          >
            <div className="flex items-start gap-3 md:block md:space-y-2">
              <div className="w-10 h-10 rounded-xl bg-subtle text-shutter flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5 md:space-y-1.5 min-w-0">
                <h2 className="font-display text-base md:text-lg font-semibold text-ink">
                  Take Photos
                </h2>
                <p className="text-xs md:text-sm text-muted leading-snug md:leading-relaxed">
                  Snap a strip solo or with a friend, then open it right here to style and save.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:flex md:flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                icon={<Camera className="w-4 h-4" />}
                onClick={() => navigate('/booth/live')}
              >
                Solo Booth
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate('/session/preview')}
              >
                With a Friend
              </Button>
            </div>
          </Surface>

          <Surface
            padding="sm"
            className="md:p-6 flex flex-col justify-between gap-3 md:gap-5"
          >
            <div className="flex items-start gap-3 md:block md:space-y-2">
              <div className="w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center shrink-0">
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5 md:space-y-1.5 min-w-0">
                <h2 className="font-display text-base md:text-lg font-semibold text-ink">
                  Upload Photos
                </h2>
                <p className="text-xs md:text-sm text-muted leading-snug md:leading-relaxed">
                  Pick 1 to 6 photos from your device to arrange in a strip and edit privately.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<ImagePlus className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose Photos
            </Button>
          </Surface>

          <Surface
            padding="sm"
            className="md:p-6 flex flex-col justify-between gap-3 md:gap-5"
          >
            <div className="flex items-start gap-3 md:block md:space-y-2">
              <div className="w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5 md:space-y-1.5 min-w-0">
                <h2 className="font-display text-base md:text-lg font-semibold text-ink">
                  Try Sample Photos
                </h2>
                <p className="text-xs md:text-sm text-muted leading-snug md:leading-relaxed">
                  Load a sample 4-photo strip to try out filters, frames, and stickers right away.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              loading={loadingSample}
              icon={<Sparkles className="w-4 h-4" />}
              onClick={() => void handleLoadSampleSheet()}
              data-testid="studio-load-sample-btn"
            >
              Load Sample
            </Button>
          </Surface>
        </div>
      </div>
    );
  }

  /* Active Creative Studio Workspace */
  const isDirty = !areRecipesEqual(recipe, baselineRecipe);

  return (
    <div
      className="h-[calc(100dvh-3.5rem-0.75rem-env(safe-area-inset-bottom))] flex flex-col gap-1.5 overflow-hidden lg:h-auto lg:block lg:overflow-visible lg:space-y-5"
      data-testid="studio-workspace"
    >
      {hiddenFileInput}

      {/* Compact Studio Top Action Bar (Single row on mobile, full labeled toolbar on desktop) */}
      <header className="shrink-0 flex flex-col gap-2 lg:gap-3 border-b border-hairline pb-1.5 lg:pb-4">
        <div className="flex items-center justify-between gap-2 lg:gap-3">
          <div className="flex items-center gap-2 lg:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/booth/live')}
              aria-label="Back to Photobooth"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="hidden lg:block shrink-0">
              <Button
                size="sm"
                variant="ghost"
                icon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => navigate('/booth/live')}
              >
                Booth
              </Button>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base lg:text-xl font-semibold text-ink leading-tight truncate">
                <span className="lg:hidden">Studio</span>
                <span className="hidden lg:inline">Creative Studio</span>
              </h1>
              <p
                className="text-[10px] lg:text-xs font-mono text-muted truncate"
                data-testid="studio-source-origin"
              >
                {describeSourceOrigin(session)}
              </p>
            </div>
          </div>

          {/* Mobile Single-Row Compact Controls (Undo, Redo, More Menu, Save) */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!canUndo(history)}
              onClick={handleUndo}
              aria-label="Undo"
              title="Undo"
              data-testid="studio-mobile-undo-btn"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canRedo(history)}
              onClick={handleRedo}
              aria-label="Redo"
              title="Redo"
              data-testid="studio-mobile-redo-btn"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-label="More studio actions"
                aria-expanded={moreMenuOpen}
                data-testid="studio-mobile-more-btn"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>

              {moreMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Studio actions"
                  className="absolute right-0 mt-1.5 w-48 rounded-2xl bg-surface border border-hairline shadow-overlay p-1.5 z-40 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setExportModalOpen(true);
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-muted" aria-hidden="true" />
                    <span>Export / Download</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-muted" aria-hidden="true" />
                    <span>Swap Photos</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      toggleTheme();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer"
                  >
                    {isDarkroom ? (
                      <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
                    ) : (
                      <Moon className="w-4 h-4 text-muted" aria-hidden="true" />
                    )}
                    <span>{isDarkroom ? 'Studio Light' : 'Darkroom Mode'}</span>
                  </button>
                  {isDirty ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setConfirmResetOpen(true);
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-danger hover:bg-subtle cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Reset All Edits</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleOpenSaveModal}
              data-testid="studio-mobile-save-btn"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              <span>Save</span>
            </button>
          </div>

          {/* Desktop Primary Editing Controls: Undo, Redo, Reset, Theme, Upload, Export, Save */}
          <div className="hidden lg:flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canUndo(history)}
              icon={<Undo2 className="w-4 h-4" />}
              onClick={handleUndo}
              title="Undo (Ctrl/Cmd+Z)"
              data-testid="studio-undo-btn"
            >
              Undo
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
              Redo
            </Button>
            {isDirty ? (
              <Button
                size="sm"
                variant="ghost"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={() => setConfirmResetOpen(true)}
                data-testid="studio-reset-btn"
              >
                Reset
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              icon={<ImagePlus className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Swap Photos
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
              onClick={handleOpenSaveModal}
              data-testid="studio-save-gallery-btn"
            >
              Save to Gallery
            </Button>
          </div>
        </div>

        {/* Inline Non-Blocking Reset Confirmation */}
        {confirmResetOpen ? (
          <Alert tone="warning" title="Reset all editing changes?">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm">
                Restores your original frames and removes overlays. You can Undo right after.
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
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs text-ink">
            <span className="truncate" data-testid="studio-layout-warning">
              {layoutWarning}
            </span>
            <button
              type="button"
              onClick={() => setLayoutWarning(null)}
              className="text-xs font-medium text-shutter underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {uploadError ? (
          <Alert tone="danger" title="Upload error">
            {uploadError}
          </Alert>
        ) : null}
      </header>

      {/* Main Split Workspace: Viewport-locked vertical split on mobile, 2-Column Editorial Studio on desktop */}
      <div className="flex-1 min-h-0 flex flex-col gap-1.5 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
        {/* Dominant Live Canvas Stage (Always visible on mobile while tapping tools below) */}
        <div className="flex-1 min-h-0 lg:col-span-7 xl:col-span-8">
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

        {/* Bottom Dock (mobile) / Right Inspector (desktop) */}
        <div className="shrink-0 flex flex-col gap-1.5 lg:col-span-5 xl:col-span-4 lg:space-y-3 lg:gap-0">
          {/* 7-Tool Segmented Bar: Single-row horizontal rail on mobile, 4-col grid on desktop */}
          <nav
            aria-label="Creative Studio editing tools"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:grid lg:grid-cols-4 lg:gap-1.5 lg:overflow-visible lg:pb-0"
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
                    'shrink-0 min-h-[38px] lg:min-h-[44px] px-2.5 py-1.5 lg:px-2 lg:py-2 rounded-xl border text-xs font-medium flex flex-row lg:flex-col items-center justify-center gap-1.5 lg:gap-1 transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
                  ].join(' ')}
                >
                  <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" aria-hidden="true" />
                  <span className="leading-none">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Inspector Surface: Compact bounded tray on mobile, tall sidebar card on desktop */}
          <Surface
            padding="none"
            className="px-3 py-2.5 h-[176px] sm:h-[192px] overflow-y-auto overscroll-contain lg:p-5 lg:h-auto lg:max-h-[68vh]"
          >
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
              onSelectBoothFrame={handleSelectBoothFrame}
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
