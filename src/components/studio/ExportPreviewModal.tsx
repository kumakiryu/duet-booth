import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, FileImage, Loader2, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import type { StudioCanvasRenderer } from '../../lib/studio/renderer';
import type {
  ExportFormat,
  ExportResult,
  StudioEditRecipe,
  StudioSessionPayload,
} from '../../lib/studio/types';

interface ExportPreviewModalProps {
  open: boolean;
  renderer: StudioCanvasRenderer;
  session: StudioSessionPayload;
  recipe: StudioEditRecipe;
  onClose: () => void;
}

const FORMAT_OPTIONS: readonly { id: ExportFormat; label: string; note: string }[] = [
  { id: 'image/png', label: 'PNG', note: 'Lossless archival quality' },
  { id: 'image/jpeg', label: 'JPEG', note: 'Compact universal sharing' },
  { id: 'image/webp', label: 'WebP', note: 'Crisp modern compression' },
] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function ExportPreviewModal({
  open,
  renderer,
  session,
  recipe,
  onClose,
}: ExportPreviewModalProps) {
  const [format, setFormat] = useState<ExportFormat>('image/png');
  const [quality, setQuality] = useState<number>(92);
  const [filenameBase, setFilenameBase] = useState<string>(
    () => `duetbooth-${recipe.layoutId.replace(/_/g, '-')}`
  );
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [downloadedOnce, setDownloadedOnce] = useState(false);
  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFilenameBase(`duetbooth-${recipe.layoutId.replace(/_/g, '-')}`);
    setDownloadedOnce(false);
  }, [open, recipe.layoutId]);

  useEffect(() => {
    if (!open) {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
      setResult(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setRendering(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const exported = await renderer.exportComposition(session, recipe, {
          format,
          quality: quality / 100,
          filenameBase,
        });
        if (cancelled) {
          URL.revokeObjectURL(exported.objectUrl);
          return;
        }
        if (activeUrlRef.current) {
          URL.revokeObjectURL(activeUrlRef.current);
        }
        activeUrlRef.current = exported.objectUrl;
        setResult(exported);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render export preview.');
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, renderer, session, recipe, format, quality, filenameBase]);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  if (!open) return null;

  const handleDownload = () => {
    if (!result) return;
    const anchor = document.createElement('a');
    anchor.href = result.objectUrl;
    anchor.download = result.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setDownloadedOnce(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-export-heading"
      data-testid="studio-export-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-surface border border-hairline shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-hairline">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileImage className="w-5 h-5 text-shutter shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="studio-export-heading"
                className="font-display text-lg font-semibold text-ink truncate"
              >
                Export Full-Resolution Preview
              </h2>
              <p className="text-xs text-muted">
                Rendered non-destructively from your original captured frames
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close export preview"
            onClick={onClose}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5">
          {/* Left: Actual rendered export image */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl bg-subtle border border-hairline p-4 min-h-[320px]">
            {error ? (
              <Alert tone="danger" title="Export render failed">
                {error}
              </Alert>
            ) : rendering && !result ? (
              <div className="flex flex-col items-center gap-2.5 text-muted">
                <Loader2 className="w-6 h-6 animate-spin text-shutter" aria-hidden="true" />
                <p className="text-xs font-mono">Rendering full-resolution export...</p>
              </div>
            ) : result ? (
              <div className="relative flex flex-col items-center gap-3 w-full">
                <img
                  src={result.objectUrl}
                  alt="Full-resolution exported photobooth composition"
                  data-testid="studio-export-image"
                  className="max-h-[460px] w-auto max-w-full rounded-lg shadow-sm border border-hairline object-contain"
                />
                {rendering ? (
                  <span className="text-xs font-mono text-muted">Updating format preview...</span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right: Format, quality, real dimensions & file size, download CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Format Selector */}
              <div className="space-y-2">
                <p className="text-xs font-mono text-muted uppercase tracking-wide">Output Format</p>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Export file format">
                  {FORMAT_OPTIONS.map((opt) => {
                    const active = format === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`export-format-${opt.label.toLowerCase()}`}
                        onClick={() => setFormat(opt.id)}
                        className={[
                          'px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer',
                          active
                            ? 'bg-shutter text-shutter-ink border-shutter'
                            : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                        ].join(' ')}
                      >
                        <p className="font-mono text-xs font-semibold">{opt.label}</p>
                        <p
                          className={`text-[10px] mt-0.5 leading-tight ${
                            active ? 'text-shutter-ink/85' : 'text-muted'
                          }`}
                        >
                          {opt.note}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quality Slider for JPEG/WebP */}
              {format !== 'image/png' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="export-quality-slider" className="font-medium text-ink">
                      Compression Quality
                    </label>
                    <span className="font-mono text-muted">{quality}%</span>
                  </div>
                  <input
                    id="export-quality-slider"
                    type="range"
                    min={50}
                    max={100}
                    step={1}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[var(--color-shutter)] cursor-pointer"
                  />
                </div>
              ) : null}

              {/* Filename Base */}
              <div className="space-y-1.5">
                <label
                  htmlFor="export-filename-input"
                  className="block text-xs font-mono text-muted uppercase tracking-wide"
                >
                  File Name
                </label>
                <div className="flex items-center rounded-xl border border-hairline bg-surface px-3 h-10 focus-within:border-shutter">
                  <input
                    id="export-filename-input"
                    type="text"
                    value={filenameBase}
                    onChange={(e) => setFilenameBase(e.target.value)}
                    maxLength={48}
                    className="w-full bg-transparent text-sm text-ink focus:outline-none"
                  />
                  <span className="text-xs font-mono text-muted shrink-0">
                    .{format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png'}
                  </span>
                </div>
              </div>

              {/* Real Output Specs */}
              <div className="rounded-xl bg-subtle border border-hairline p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Dimensions</span>
                  <span
                    className="font-mono font-medium text-ink"
                    data-testid="export-dimensions-readout"
                  >
                    {result ? `${result.width} × ${result.height} px` : 'Calculating...'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Actual File Size</span>
                  <span
                    className="font-mono font-medium text-ink"
                    data-testid="export-filesize-readout"
                  >
                    {result ? formatBytes(result.byteSize) : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">MIME Type</span>
                  <span className="font-mono text-muted">{result?.format ?? format}</span>
                </div>
              </div>

              <p className="text-xs text-muted leading-relaxed">
                Exports download directly to your device. Use Save to Gallery in Creative Studio to
                archive privately or share with explicit mutual consent.
              </p>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-hairline">
              {downloadedOnce ? (
                <p className="text-xs text-success flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Downloaded {result?.filename} to your device.</span>
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  className="flex-1"
                  disabled={!result || rendering}
                  loading={rendering}
                  icon={<Download className="w-4 h-4" />}
                  onClick={handleDownload}
                  data-testid="studio-export-download-btn"
                >
                  Download {format === 'image/jpeg' ? 'JPEG' : format === 'image/webp' ? 'WebP' : 'PNG'}
                </Button>
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
