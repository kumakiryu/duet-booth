import { useState } from 'react';
import { ArrowRight, Camera, Lock, Moon, ShieldCheck, Sliders, Sun, Users } from 'lucide-react';
import { LandingHeader } from '../components/layout/LandingHeader';
import { BrandWordmark } from '../components/layout/BrandWordmark';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Link, useRouter } from '../router/RouterProvider';
import { useTheme } from '../theme/ThemeProvider';
import { isMobileAppExperience } from '../lib/mobile-experience';
import { MobileWelcomeScreen } from '../components/mobile/MobileWelcomeScreen';

interface LayoutShowcaseItem {
  id: string;
  name: string;
  aspect: string;
  shots: string;
  summary: string;
  frameShellClass: string;
  gridClass: string;
  slotCount: number;
  footerLabel: string;
}

const LAYOUT_CATALOG: readonly LayoutShowcaseItem[] = [
  {
    id: 'four-strip',
    name: 'Four-Frame Photostrip',
    aspect: '1:3 vertical',
    shots: '4 synchronized frames',
    summary: 'Classic arcade photobooth strip with archival border and film date-stamp footer.',
    frameShellClass: 'w-[162px] sm:w-[176px] p-3 pb-4',
    gridClass: 'grid-cols-1 grid-rows-4 gap-2 aspect-[1/2.18]',
    slotCount: 4,
    footerLabel: 'DUETBOOTH · 4-FRAME STRIP',
  },
  {
    id: 'two-panel',
    name: 'Classic Two-Panel',
    aspect: '4:3 horizontal',
    shots: '2 side-by-side portraits',
    summary: 'Balanced dual-portrait composition designed for effortless two-person framing.',
    frameShellClass: 'w-[300px] sm:w-[350px] p-4 pb-6',
    gridClass: 'grid-cols-2 grid-rows-1 gap-3 aspect-[4/3]',
    slotCount: 2,
    footerLabel: 'DUETBOOTH · CLASSIC DUET',
  },
  {
    id: 'polaroid',
    name: 'Polaroid Print',
    aspect: '4:5 instant print',
    shots: '1 hero frame + caption margin',
    summary: 'Signature wide bottom paper margin reserved for captions, stickers, and timestamps.',
    frameShellClass: 'w-[244px] sm:w-[268px] p-4 pb-12',
    gridClass: 'grid-cols-1 grid-rows-1 aspect-square',
    slotCount: 1,
    footerLabel: 'DUETBOOTH · INSTANT PRINT',
  },
  {
    id: 'collage',
    name: 'Editorial Collage',
    aspect: '4:5 mosaic',
    shots: '4 expressive frames',
    summary: 'Balanced studio contact grid built for multi-pose sessions and creative frames.',
    frameShellClass: 'w-[264px] sm:w-[292px] p-4 pb-5',
    gridClass: 'grid-cols-2 grid-rows-2 gap-2.5 aspect-[4/4.25]',
    slotCount: 4,
    footerLabel: 'DUETBOOTH · 2×2 CONTACT GRID',
  },
];

const JOURNEY_PILLARS = [
  {
    index: '01.',
    title: 'Meet Through Shared Interests',
    copy: 'Find compatible people through shared hobbies or jump straight into an instant Random Match.',
    detail: 'Interest-matched profiles & live talk',
  },
  {
    index: '02.',
    title: 'Always Consent First',
    copy: 'Both people accept before joining, and cameras and microphones stay off until you turn them on.',
    detail: 'Default-off camera & mic controls',
  },
  {
    index: '03.',
    title: 'Synced Photo Strips',
    copy: 'Count down together and capture clean photostrips, split frames, and Polaroid prints in sync.',
    detail: '3-2-1 shared shutter countdown',
  },
  {
    index: '04.',
    title: 'Private by Default',
    copy: 'Every saved strip stays private in your gallery, with mutual approval before sharing.',
    detail: 'No public feed · Shared approval',
  },
] as const;

function ViewfinderCorners() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] text-hairline-strong"
    >
      <path d="M0 10 V0 H10" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <path d="M90 0 H100 V10" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <path d="M0 90 V100 H10" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <path d="M90 100 H100 V90" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function LandingPage() {
  const { navigate } = useRouter();
  const { isDarkroom, setTheme } = useTheme();
  const [selectedLayoutId, setSelectedLayoutId] = useState<string>(LAYOUT_CATALOG[0].id);

  if (isMobileAppExperience()) {
    return <MobileWelcomeScreen />;
  }

  const selectedLayout =
    LAYOUT_CATALOG.find((item) => item.id === selectedLayoutId) ?? LAYOUT_CATALOG[0];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
                <span>Live social photobooth</span>
                <span aria-hidden="true">·</span>
                <span>Mutual consent first</span>
                <span aria-hidden="true">·</span>
                <span>Private galleries</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-ink leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
              >
                Meet through shared sparks. Capture the moment together.
              </h1>

              <p className="text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed">
                Meet people who share your interests, step into a live digital photobooth together,
                and customize your favorite strips—all privately and on your terms.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => navigate('/home')}
                >
                  Open DuetBooth
                </Button>
                <Button variant="secondary" size="lg" onClick={() => navigate('/register')}>
                  Create Account
                </Button>
              </div>
            </div>

            {/* Crafted Interactive Studio Viewfinder Preview (No AI Images) */}
            <div className="lg:col-span-6">
              <div
                aria-label="DuetBooth live dual viewfinder studio preview"
                className="h-full min-h-[340px] sm:min-h-[400px] rounded-2xl border border-hairline bg-surface p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between gap-3 text-xs text-muted border-b border-hairline pb-3.5">
                  <span className="font-medium text-ink">Dual Booth Viewfinder</span>
                  <span className="font-mono tabular-nums">3s Sync · 2×2 &amp; Strip</span>
                </div>

                {/* Dual Camera Bay + Output Print Preview */}
                <div className="grid grid-cols-12 gap-3 sm:gap-4 flex-1 items-stretch">
                  <div className="col-span-9 grid grid-cols-2 gap-3">
                    {/* Frame A */}
                    <div className="relative rounded-xl border border-hairline bg-subtle p-4 flex flex-col justify-between min-h-[190px]">
                      <ViewfinderCorners />
                      <div className="flex items-center justify-between text-[11px] font-mono text-muted tabular-nums">
                        <span>CAM A</span>
                        <span>4:5</span>
                      </div>
                      <div className="my-auto flex flex-col items-center justify-center py-4">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 64 64"
                          className="w-12 h-12 text-muted/60"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        >
                          <circle cx="32" cy="24" r="10" />
                          <path d="M16 52c1.5-8.5 7.5-13 16-13s14.5 4.5 16 13" strokeLinecap="round" />
                        </svg>
                      </div>
                      <p className="text-[11px] text-muted text-center whitespace-nowrap">You · Centered</p>
                    </div>

                    {/* Frame B */}
                    <div className="relative rounded-xl border border-hairline bg-subtle p-4 flex flex-col justify-between min-h-[190px]">
                      <ViewfinderCorners />
                      <div className="flex items-center justify-between text-[11px] font-mono text-muted tabular-nums">
                        <span>CAM B</span>
                        <span>4:5</span>
                      </div>
                      <div className="my-auto flex flex-col items-center justify-center py-4">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 64 64"
                          className="w-12 h-12 text-muted/60"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        >
                          <circle cx="32" cy="24" r="10" />
                          <path d="M16 52c1.5-8.5 7.5-13 16-13s14.5 4.5 16 13" strokeLinecap="round" />
                        </svg>
                      </div>
                      <p className="text-[11px] text-muted text-center whitespace-nowrap">Partner</p>
                    </div>
                  </div>

                  {/* Mini 4-Frame Strip Output */}
                  <div className="col-span-3 rounded-xl border border-hairline-strong bg-canvas p-2.5 flex flex-col justify-between">
                    <div className="grid grid-rows-4 gap-1.5 flex-1">
                      {[1, 2, 3, 4].map((frame) => (
                        <div
                          key={frame}
                          className="rounded-[4px] border border-hairline bg-subtle grid grid-cols-2 gap-px p-0.5"
                        >
                          <div className="bg-surface/80 rounded-[2px]" />
                          <div className="bg-surface/60 rounded-[2px]" />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-center font-mono text-[9px] tracking-wider text-muted tabular-nums">
                      04 FRAMES
                    </p>
                  </div>
                </div>

                {/* Bottom Studio Strip Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-hairline">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span>Camera starts off</span>
                    <span aria-hidden="true">·</span>
                    <span>Private print output</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/match')}
                      className="min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium bg-subtle text-ink hover:bg-surface-hover border border-hairline transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Try Random Match
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/booth/setup')}
                      className="min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium bg-shutter text-shutter-ink hover:bg-shutter-hover transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Solo Booth
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Experience Section */}
        <section id="experience" className="scroll-mt-16 border-t border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium text-muted">The Experience</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                From first match to finished print in four calm steps.
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                Whether you connect through shared hobbies or tap Random Match to talk right away,
                every step keeps you in control.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {JOURNEY_PILLARS.map((item) => (
                <Surface
                  key={item.index}
                  tone="subtle"
                  padding="md"
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <p className="font-mono text-xs text-muted tabular-nums">{item.index}</p>
                    <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">{item.copy}</p>
                  </div>
                  <p className="text-xs font-mono text-muted pt-3 border-t border-hairline">
                    {item.detail}
                  </p>
                </Surface>
              ))}
            </div>
          </div>
        </section>

        {/* Layouts & Print Craft Section */}
        <section id="layouts" className="scroll-mt-16 border-t border-hairline bg-canvas">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Locked-Height Stage with GPU-Composited Crossfade (opacity + transform only, zero layout jump) */}
              <div className="lg:col-span-6 relative rounded-2xl border border-hairline bg-subtle h-[430px] sm:h-[470px] overflow-hidden">
                {LAYOUT_CATALOG.map((layout) => {
                  const isSelected = layout.id === selectedLayout.id;
                  return (
                    <div
                      key={layout.id}
                      aria-hidden={!isSelected}
                      aria-label={isSelected ? `${layout.name} live print preview` : undefined}
                      className={[
                        'absolute inset-0 flex items-center justify-center p-6 sm:p-8',
                        'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]',
                        isSelected
                          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                          : 'opacity-0 scale-[0.96] translate-y-2 pointer-events-none',
                      ].join(' ')}
                    >
                      <div
                        className={[
                          'rounded-xl bg-surface border border-hairline-strong shadow-[var(--shadow-card)]',
                          layout.frameShellClass,
                        ].join(' ')}
                      >
                        <div className={['grid', layout.gridClass].join(' ')}>
                          {Array.from({ length: layout.slotCount }).map((_, idx) => (
                            <div
                              key={idx}
                              className="relative rounded-md bg-subtle border border-hairline flex flex-col items-center justify-center overflow-hidden"
                            >
                              <div className="grid grid-cols-2 w-full h-full">
                                <div className="border-r border-hairline/70 flex items-center justify-center">
                                  <span className="font-mono text-[10px] text-muted tabular-nums">
                                    0{idx + 1}A
                                  </span>
                                </div>
                                <div className="flex items-center justify-center bg-canvas/50">
                                  <span className="font-mono text-[10px] text-muted tabular-nums">
                                    0{idx + 1}B
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <p className="mt-3 text-center font-mono text-[10px] tracking-[0.14em] text-muted">
                          {layout.footerLabel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-muted">
                    8 Photobooth Layouts · 10 Studio Filters · Non-Destructive Editor
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                    Designed like a real photo print studio.
                  </h2>
                  <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                    Choose your composition before the countdown or switch layouts afterward in the
                    Photo Editor without re-shooting a single frame.
                  </p>
                </div>

                {/* Interactive layout geometry selector */}
                <div
                  role="tablist"
                  aria-label="Preview photobooth layouts"
                  className="flex flex-wrap gap-2"
                >
                  {LAYOUT_CATALOG.map((layout) => {
                    const active = layout.id === selectedLayout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedLayoutId(layout.id)}
                        className={[
                          'min-h-10 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer border',
                          active
                            ? 'bg-ink text-canvas border-ink'
                            : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
                        ].join(' ')}
                      >
                        {layout.name}
                      </button>
                    );
                  })}
                </div>

                {/* Fixed-height spec card prevents vertical jitter while switching layouts */}
                <Surface
                  tone="default"
                  padding="md"
                  className="min-h-[164px] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-ink">
                        {selectedLayout.name}
                      </h3>
                      <p className="text-xs font-mono text-muted tabular-nums">
                        {selectedLayout.aspect} · {selectedLayout.shots}
                      </p>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {selectedLayout.summary}
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/booth/setup"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-shutter transition-colors"
                    >
                      <span>Open this layout in Solo Booth</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </Surface>
              </div>
            </div>
          </div>
        </section>

        {/* Dual-Theme Studio Light & Darkroom Showcase */}
        <section id="darkroom" className="scroll-mt-16 border-t border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <p className="text-xs font-medium text-muted">
                  Warm Studio Light · Darkroom Capture Mode
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                  Two purposeful studio environments.
                </h2>
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  Browse connections in crisp Warm Studio Light, or switch to low-glare Darkroom
                  Capture Mode when framing shots at night so your screen never washes out your
                  camera exposure.
                </p>
              </div>

              <div
                role="group"
                aria-label="Preview studio theme"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline self-start lg:self-auto"
              >
                <button
                  type="button"
                  aria-pressed={!isDarkroom}
                  onClick={() => setTheme('light')}
                  className={[
                    'min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer',
                    !isDarkroom ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Studio Light</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isDarkroom}
                  onClick={() => setTheme('dark')}
                  className={[
                    'min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer',
                    isDarkroom ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Darkroom</span>
                </button>
              </div>
            </div>

            {/* Interactive Side-by-Side Environment Previews (No AI Images) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={!isDarkroom}
                className={[
                  'text-left rounded-2xl border p-6 sm:p-8 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-6',
                  'bg-[#F8F7F4] text-[#141416]',
                  !isDarkroom
                    ? 'border-[#141416] ring-1 ring-[#141416]/20'
                    : 'border-[#E5E2DC] hover:border-[#D6D2C9]',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold">
                    <Sun className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                    <span>Warm Studio Light</span>
                  </div>
                  <span className="font-mono text-xs text-[#6B6660]">
                    {!isDarkroom ? 'Active theme' : 'Click to preview'}
                  </span>
                </div>

                <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="aspect-[4/3] rounded-lg bg-[#F1EFEA] border border-[#E5E2DC] flex items-center justify-center font-mono text-[11px] text-[#6B6660]">
                      FRAME 01
                    </div>
                    <div className="aspect-[4/3] rounded-lg bg-[#F1EFEA] border border-[#E5E2DC] flex items-center justify-center font-mono text-[11px] text-[#6B6660]">
                      FRAME 02
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6B6660]">
                    <span>Daylight print review</span>
                    <span className="font-mono text-[#E11D48] font-medium">Capture</span>
                  </div>
                </div>

                <p className="text-sm text-[#44403C] leading-relaxed">
                  Archival paper tones and crisp contrast for browsing matches, organizing strips,
                  and editing prints in natural light.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={isDarkroom}
                className={[
                  'text-left rounded-2xl border p-6 sm:p-8 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-6',
                  'bg-[#0E0F12] text-[#F4F4F5]',
                  isDarkroom
                    ? 'border-[#F4F4F5] ring-1 ring-[#F4F4F5]/20'
                    : 'border-[#272A33] hover:border-[#373B47]',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold">
                    <Moon className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                    <span>Darkroom Capture Mode</span>
                  </div>
                  <span className="font-mono text-xs text-[#9B9DA6]">
                    {isDarkroom ? 'Active theme' : 'Click to preview'}
                  </span>
                </div>

                <div className="rounded-xl border border-[#272A33] bg-[#16181D] p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="aspect-[4/3] rounded-lg bg-[#1E2027] border border-[#272A33] flex items-center justify-center font-mono text-[11px] text-[#9B9DA6]">
                      FRAME 01
                    </div>
                    <div className="aspect-[4/3] rounded-lg bg-[#1E2027] border border-[#272A33] flex items-center justify-center font-mono text-[11px] text-[#9B9DA6]">
                      FRAME 02
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#9B9DA6]">
                    <span>Low-glare night booth</span>
                    <span className="font-mono text-[#F43F5E] font-medium">Capture</span>
                  </div>
                </div>

                <p className="text-sm text-[#D4D4D8] leading-relaxed">
                  Deep matte surfaces reduce screen bounce on your face during evening sessions so
                  skin tones and colors stay true.
                </p>
              </button>
            </div>
          </div>
        </section>

        {/* Safety & Privacy */}
        <section id="safety" className="scroll-mt-16 border-t border-hairline bg-canvas">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium text-muted">
                Privacy &amp; Safety
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Built for trust before the shutter clicks.
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                Consent, privacy, and respectful spaces are built into every step.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Verified Accounts &amp; Instant Matching
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Connect through shared interests or tap Random Match to talk live right away—with
                  instant leave and block anytime.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  You Control Your Camera &amp; Mic
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Cameras and mics always start off. Live video is never recorded, and leaving or
                  blocking turns everything off right away.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Private Gallery &amp; Shared Approval
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Your saved strips stay private—never posted to a public feed. Sharing a
                  two-person photo requires both people to say yes.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Sliders className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Honest, Interest-Based Matching
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Suggestions come strictly from the hobbies and booth styles you pick—no facial
                  recognition, and you can delete your account anytime.
                </p>
              </Surface>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hairline">
              <div className="flex items-center gap-3 text-sm text-ink-secondary">
                <Users className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                <span>Create your account or sign in to enter the DuetBooth studio.</span>
              </div>
              <Button variant="primary" size="md" onClick={() => navigate('/register')}>
                Get Started
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandWordmark to="/" className="text-base" />
            <span className="text-xs text-muted">· Digital Photobooth &amp; Live Matching</span>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-5 text-xs font-medium text-muted">
            <Link to="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link to="/child-safety" className="hover:text-ink transition-colors">
              Child Safety
            </Link>
            <Link to="/delete-account" className="hover:text-ink transition-colors">
              Delete Account
            </Link>
            <Link to="/support" className="hover:text-ink transition-colors">
              Support
            </Link>
            <Link to="/safety" className="hover:text-ink transition-colors">
              Safety Center
            </Link>
            <Link to="/login" className="hover:text-ink transition-colors">
              Sign In
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
