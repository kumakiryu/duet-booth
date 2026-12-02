import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BOOTH_FRAMES,
  DEFAULT_BOOTH_FRAME_ID,
  FrameAssetCache,
  computeAspectSafeFramePlacement,
  computeBoothFrameGeometry,
  computeFrameStripTheme,
  computeNonStretchingOverlayRect,
  detectFrameOrientation,
  drawPlaceholderBoothFrame,
  getBoothFrame,
  isValidBoothFrameId,
  renderBoothFrameOnCanvas,
  resolveLicensedFrameAssetUrl,
  type BoothFrameDefinition,
} from './booth-frames';
import { PHOTOBOOTH_LAYOUTS } from './layouts';

test('BOOTH_FRAMES exposes Original plus all 6 licensed Sanrio transparent PNG frames', () => {
  assert.equal(BOOTH_FRAMES.length, 7);
  assert.equal(DEFAULT_BOOTH_FRAME_ID, 'none');
  assert.equal(BOOTH_FRAMES[0].id, 'none');
  assert.equal(BOOTH_FRAMES[0].name, 'Original');
  assert.equal(BOOTH_FRAMES[0].licensingStatus, 'none');

  const expectedNames = [
    'Hello Kitty',
    'My Melody',
    'Kuromi',
    'Cinnamoroll',
    'Pompompurin',
    'Pochacco',
  ];
  assert.deepEqual(
    BOOTH_FRAMES.slice(1).map((f) => f.name),
    expectedNames
  );
  assert.deepEqual(
    BOOTH_FRAMES.slice(1).map((f) => f.plannedThemeSlot),
    expectedNames
  );

  for (const frame of BOOTH_FRAMES.slice(1)) {
    assert.equal(frame.licensingStatus, 'licensed');
    assert.ok(frame.licensedAssetUrl?.startsWith('/assets/frames/licensed/'));
    assert.equal(frame.licensedAssetUrl, frame.authorizedAssetPath);
    const diskPath = path.join(process.cwd(), 'public', frame.licensedAssetUrl!);
    assert.equal(fs.existsSync(diskPath), true, `Expected transparent PNG on disk: ${diskPath}`);
    assert.ok(frame.shortName.length <= 12, `Short name too long for ${frame.id}: ${frame.shortName}`);
  }
});

test('isValidBoothFrameId and getBoothFrame fall back safely to Original (none)', () => {
  assert.equal(isValidBoothFrameId('none'), true);
  assert.equal(isValidBoothFrameId('hello_kitty'), true);
  assert.equal(isValidBoothFrameId('pochacco'), true);
  assert.equal(isValidBoothFrameId('virtual_room_neon'), false);
  assert.equal(isValidBoothFrameId(null), false);
  assert.equal(isValidBoothFrameId(123), false);

  assert.equal(getBoothFrame('cinnamoroll').shortName, 'Cinnamoroll');
  assert.equal(getBoothFrame('invalid_frame').id, 'none');
  assert.equal(getBoothFrame(undefined).id, 'none');
});

test('computeBoothFrameGeometry keeps transparent center unobstructed across portrait, landscape, square, and all 8 layouts', () => {
  assert.equal(detectFrameOrientation(1280, 720), 'landscape');
  assert.equal(detectFrameOrientation(720, 1280), 'portrait');
  assert.equal(detectFrameOrientation(600, 600), 'square');

  // Original / No Frame leaves 100% open
  const noneGeo = computeBoothFrameGeometry(1280, 720, 'none');
  assert.equal(noneGeo.bandPx, 0);
  assert.equal(noneGeo.unobstructedAreaRatio, 1);

  // Portrait, landscape, and square standard capture sizes
  const dimensions: Array<[number, number]> = [
    [1280, 720], // 16:9 landscape webcam
    [720, 1280], // 9:16 portrait mobile camera
    [1080, 1080], // 1:1 square
    [1600, 1200], // 4:3 high-res landscape
    [900, 1200], // 3:4 portrait
  ];

  for (const frame of BOOTH_FRAMES.slice(1)) {
    for (const [w, h] of dimensions) {
      const geo = computeBoothFrameGeometry(w, h, frame.id);
      assert.ok(geo.bandPx >= 4, `Expected positive border band for ${frame.id} at ${w}x${h}`);
      assert.ok(
        geo.unobstructedAreaRatio >= 0.78,
        `Center photo area must stay >= 78% unobstructed (${geo.unobstructedAreaRatio.toFixed(3)} at ${w}x${h})`
      );
      assert.equal(geo.safeInnerRect.x, geo.bandPx);
      assert.equal(geo.safeInnerRect.y, geo.bandPx);
      assert.equal(geo.safeInnerRect.width, w - geo.bandPx * 2);
      assert.equal(geo.safeInnerRect.height, h - geo.bandPx * 2);
    }

    // Verify every slot of all 8 photobooth layouts
    for (const layout of PHOTOBOOTH_LAYOUTS) {
      for (const slot of layout.slots) {
        const slotW = Math.round(slot.w * layout.canvasWidth);
        const slotH = Math.round(slot.h * layout.canvasHeight);
        const geo = computeBoothFrameGeometry(slotW, slotH, frame.id);
        assert.ok(
          geo.unobstructedAreaRatio >= 0.75,
          `Layout ${layout.id} slot ${slot.index} (${slotW}x${slotH}) obstructed too much`
        );
      }
    }
  }
});

test('resolveLicensedFrameAssetUrl resolves active licensed PNGs and orientation variants', () => {
  // Active licensed Sanrio frame resolves its PNG URL directly
  assert.equal(
    resolveLicensedFrameAssetUrl(getBoothFrame('hello_kitty'), 1280, 720),
    '/assets/frames/licensed/hello-kitty.png'
  );
  // Original (none) never resolves a licensed URL
  assert.equal(resolveLicensedFrameAssetUrl(getBoothFrame('none'), 1280, 720), null);

  const mockVariantLicensed: BoothFrameDefinition = {
    ...getBoothFrame('hello_kitty'),
    licensingStatus: 'licensed',
    licensedAssetUrl: '/assets/frames/licensed/hello-kitty.png',
    licensedAssetUrls: {
      portrait: '/assets/frames/licensed/hello-kitty-portrait.png',
      landscape: '/assets/frames/licensed/hello-kitty-landscape.png',
      square: '/assets/frames/licensed/hello-kitty-square.png',
    },
  };

  assert.equal(
    resolveLicensedFrameAssetUrl(mockVariantLicensed, 720, 1280),
    '/assets/frames/licensed/hello-kitty-portrait.png'
  );
  assert.equal(
    resolveLicensedFrameAssetUrl(mockVariantLicensed, 1280, 720),
    '/assets/frames/licensed/hello-kitty-landscape.png'
  );
  assert.equal(
    resolveLicensedFrameAssetUrl(mockVariantLicensed, 800, 800),
    '/assets/frames/licensed/hello-kitty-square.png'
  );
});

test('computeNonStretchingOverlayRect and computeAspectSafeFramePlacement preserve character artwork cleanly', () => {
  // 16:9 asset into 1:1 target crops sides symmetrically (sw / sh === 1)
  const r1 = computeNonStretchingOverlayRect(1600, 900, 10, 20, 500, 500);
  assert.equal(r1.dx, 10);
  assert.equal(r1.dy, 20);
  assert.equal(r1.dw, 500);
  assert.equal(r1.dh, 500);
  assert.ok(Math.abs(r1.sw / r1.sh - 1) < 1e-4);
  assert.equal(r1.sy, 0);
  assert.ok(r1.sx > 0);

  // 3:4 asset into 16:9 target crops top & bottom symmetrically (sw / sh === 16/9)
  const r2 = computeNonStretchingOverlayRect(900, 1200, 0, 0, 1280, 720);
  assert.ok(Math.abs(r2.sw / r2.sh - 1280 / 720) < 1e-4);
  assert.equal(r2.sx, 0);
  assert.ok(r2.sy > 0);

  // Close aspect match (450x300 3:2 Hello Kitty on 600x420 1.43:1 slot): fills slot cleanly
  const pMatch = computeAspectSafeFramePlacement(450, 300, 20, 30, 600, 420);
  assert.equal(pMatch.dx, 20);
  assert.equal(pMatch.dy, 30);
  assert.equal(pMatch.dw, 600);
  assert.equal(pMatch.dh, 420);
  assert.equal(pMatch.hasOuterMargins, false);

  // Mismatched aspect (450x300 landscape Hello Kitty on 536x536 square slot): preserves proportions with clean mat margins
  const pSquare = computeAspectSafeFramePlacement(450, 300, 20, 30, 536, 536);
  assert.equal(pSquare.hasOuterMargins, true);
  assert.equal(pSquare.dw, 536);
  assert.ok(pSquare.dh < 536 && pSquare.dh > 340);
  assert.ok(pSquare.dy > 30);

  // Extreme aspect mismatch (236x360 portrait Kuromi on 1280x720 wide 16:9 slot): preserves portrait proportions & centers
  const pWide = computeAspectSafeFramePlacement(236, 360, 0, 0, 1280, 720);
  assert.equal(pWide.hasOuterMargins, true);
  assert.equal(pWide.dh, 720);
  assert.ok(pWide.dw < 600 && pWide.dw > 450);
  assert.ok(pWide.dx > 0);
});

test('computeFrameStripTheme returns null for Original and distinct coordinated themes for each cute frame', () => {
  assert.equal(computeFrameStripTheme('none', false), null);
  assert.equal(computeFrameStripTheme('none', true), null);

  for (const frame of BOOTH_FRAMES.slice(1)) {
    const light = computeFrameStripTheme(frame.id, false);
    const dark = computeFrameStripTheme(frame.id, true);
    assert.ok(light && dark);
    assert.ok(light.backgroundColor.startsWith('#'));
    assert.ok(light.footerSuffix.includes(frame.footerTag));
  }
});

test('FrameAssetCache bounds entries and clears references on dispose', () => {
  const cache = new FrameAssetCache(2);
  const imgA = { src: 'a.png', naturalWidth: 100, naturalHeight: 100 } as unknown as HTMLImageElement;
  const imgB = { src: 'b.png', naturalWidth: 100, naturalHeight: 100 } as unknown as HTMLImageElement;
  const imgC = { src: 'c.png', naturalWidth: 100, naturalHeight: 100 } as unknown as HTMLImageElement;

  cache.setCached('a.png', imgA);
  cache.setCached('b.png', imgB);
  assert.equal(cache.size(), 2);

  // Adding a 3rd entry evicts the oldest ('a.png') and clears its src
  cache.setCached('c.png', imgC);
  assert.equal(cache.size(), 2);
  assert.equal(cache.getCached('a.png'), null);
  assert.equal(imgA.src, '');
  assert.equal(cache.getCached('b.png'), imgB);
  assert.equal(cache.getCached('c.png'), imgC);

  cache.dispose();
  assert.equal(cache.size(), 0);
  assert.equal(imgB.src, '');
  assert.equal(imgC.src, '');
});

test('drawPlaceholderBoothFrame and renderBoothFrameOnCanvas execute cleanly for every frame without throwing', async () => {
  let fillCalls = 0;
  let strokeCalls = 0;
  const stubCtx = {
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    rect() {},
    clip() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    fill() {
      fillCalls += 1;
    },
    stroke() {
      strokeCalls += 1;
    },
    fillRect() {
      fillCalls += 1;
    },
    translate() {},
    rotate() {},
    setLineDash() {},
    drawImage() {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineJoin: 'miter',
    lineCap: 'butt',
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;

  // Original frame is a strict no-op
  drawPlaceholderBoothFrame(stubCtx, 'none', 0, 0, 800, 600);
  assert.equal(fillCalls, 0);
  assert.equal(strokeCalls, 0);

  for (const frame of BOOTH_FRAMES.slice(1)) {
    const beforeFill = fillCalls;
    const beforeStroke = strokeCalls;
    await renderBoothFrameOnCanvas(stubCtx, frame.id, 10, 10, 640, 480);
    assert.ok(fillCalls > beforeFill, `Expected fill calls for ${frame.id}`);
    assert.ok(strokeCalls > beforeStroke, `Expected stroke calls for ${frame.id}`);
  }
});
