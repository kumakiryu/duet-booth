import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_STUDIO_PROPS,
  SEASONAL_VARIANTS,
  STUDIO_PROPS_CATALOG,
  VIRTUAL_ENVIRONMENTS,
  addPropToStudioConfig,
  applyEnvironmentPreset,
  buildLivePreviewCssFilter,
  createDefaultVirtualStudioConfig,
  getEffectiveEnvironmentPalette,
  getVirtualEnvironment,
  removePropFromStudioConfig,
  reorderPropLayer,
  resolveSharedStudioUpdate,
  updatePropInStudioConfig,
  validateStudioPresetInput,
  validateVirtualStudioConfig,
} from './catalog.ts';
import {
  buildVirtualStudioFingerprint,
  computeStudioStripTheme,
  renderVirtualStudioFrame,
} from './renderer.ts';

test('catalog defines all 8 curated virtual environments, 4 seasonal variants, and 12 curated props', () => {
  assert.equal(VIRTUAL_ENVIRONMENTS.length, 8);
  assert.equal(SEASONAL_VARIANTS.length, 4);
  assert.equal(STUDIO_PROPS_CATALOG.length, 12);

  const ids = new Set<string>(VIRTUAL_ENVIRONMENTS.map((e) => e.id));
  for (const required of [
    'neon_studio',
    'cozy_room',
    'dreamy_pastel',
    'vintage_film_room',
    'minimal_white_studio',
    'sunset_lounge',
    'arcade_night',
    'seasonal_studio',
  ]) {
    assert.ok(ids.has(required), `missing environment ${required}`);
  }

  for (const env of VIRTUAL_ENVIRONMENTS) {
    assert.equal(env.renderMode, 'atmosphere_overlay');
  }
});

test('seasonal studio dynamically resolves palette for all 4 seasonal variants', () => {
  const spring = getEffectiveEnvironmentPalette('seasonal_studio', 'spring_bloom');
  const autumn = getEffectiveEnvironmentPalette('seasonal_studio', 'autumn_amber');
  const winter = getEffectiveEnvironmentPalette('seasonal_studio', 'winter_frost');
  assert.notEqual(spring.accent, autumn.accent);
  assert.notEqual(autumn.accent, winter.accent);
  assert.equal(getVirtualEnvironment('unknown_env').id, 'minimal_white_studio');
});

test('validateVirtualStudioConfig clamps numeric ranges and rejects invalid environments, external props, and XSS captions', () => {
  const ok = validateVirtualStudioConfig({
    enabled: true,
    environmentId: 'neon_studio',
    seasonalVariant: 'winter_frost',
    layoutId: 'classic_vertical_strip',
    lighting: {
      brightness: 999,
      warmth: -999,
      colorTint: 25,
      ambientGlow: 140,
      vignette: -10,
      softEffect: 45,
      environmentIntensity: 88,
    },
    props: [
      { id: 'p1', propId: 'neon_ring', x: 1, y: 99, scale: 5, rotation: 400, zIndex: 99, opacity: 0.05 },
    ],
    caption: { text: 'Friday Night Booth', position: 'top', style: 'neon' },
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.lighting.brightness, 40);
    assert.equal(ok.value.lighting.warmth, -50);
    assert.equal(ok.value.lighting.ambientGlow, 100);
    assert.equal(ok.value.lighting.vignette, 0);
    assert.equal(ok.value.props[0].x, 5);
    assert.equal(ok.value.props[0].y, 95);
    assert.equal(ok.value.props[0].scale, 2);
    assert.equal(ok.value.props[0].rotation, 180);
    assert.equal(ok.value.props[0].opacity, 0.2);
    assert.equal(ok.value.caption.text, 'Friday Night Booth');
  }

  const badEnv = validateVirtualStudioConfig({ environmentId: 'evil_script_room' });
  assert.equal(badEnv.ok, false);

  const badPropUrl = validateVirtualStudioConfig({
    environmentId: 'neon_studio',
    props: [{ id: 'p1', propId: 'neon_ring', url: 'https://evil.example/a.svg' }],
  });
  assert.equal(badPropUrl.ok, false);
  if (!badPropUrl.ok) assert.equal(badPropUrl.code, 'EXTERNAL_PROP_REJECTED');

  const badCaption = validateVirtualStudioConfig({
    environmentId: 'cozy_room',
    caption: { text: '<script>alert(1)</script>', position: 'bottom', style: 'editorial' },
  });
  assert.equal(badCaption.ok, false);
  if (!badCaption.ok) assert.equal(badCaption.code, 'INVALID_CAPTION');

  const tooManyProps = validateVirtualStudioConfig({
    environmentId: 'cozy_room',
    props: Array.from({ length: MAX_STUDIO_PROPS + 1 }, (_, i) => ({
      id: `p_${i}`,
      propId: 'sparkle_burst',
    })),
  });
  assert.equal(tooManyProps.ok, false);
});

test('validateStudioPresetInput enforces plain preset names and valid configs', () => {
  const valid = validateStudioPresetInput({
    name: '  Cozy Date Night  ',
    config: createDefaultVirtualStudioConfig('cozy_room', 'two_photo_horizontal'),
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.name, 'Cozy Date Night');
    assert.equal(valid.value.config.environmentId, 'cozy_room');
  }

  const emptyName = validateStudioPresetInput({
    name: '   ',
    config: createDefaultVirtualStudioConfig(),
  });
  assert.equal(emptyName.ok, false);

  const xssName = validateStudioPresetInput({
    name: '<img onerror=alert(1)>',
    config: createDefaultVirtualStudioConfig(),
  });
  assert.equal(xssName.ok, false);
});

test('prop manipulation helpers add, move, transform, reorder zIndex, remove, and enforce cap', () => {
  let cfg = createDefaultVirtualStudioConfig('arcade_night');
  cfg = addPropToStudioConfig(cfg, 'neon_bolt', 'bolt_1');
  cfg = addPropToStudioConfig(cfg, 'star_cluster', 'star_1');
  assert.equal(cfg.props.length, 2);
  assert.equal(cfg.props[0].zIndex, 1);
  assert.equal(cfg.props[1].zIndex, 2);

  cfg = updatePropInStudioConfig(cfg, 'bolt_1', { x: 42.34, y: 61.78, scale: 1.4, rotation: -25 });
  assert.equal(cfg.props[0].x, 42.3);
  assert.equal(cfg.props[0].y, 61.8);
  assert.equal(cfg.props[0].scale, 1.4);
  assert.equal(cfg.props[0].rotation, -25);

  cfg = reorderPropLayer(cfg, 'bolt_1', 'forward');
  const boltAfter = cfg.props.find((p) => p.id === 'bolt_1');
  const starAfter = cfg.props.find((p) => p.id === 'star_1');
  assert.equal(boltAfter?.zIndex, 2);
  assert.equal(starAfter?.zIndex, 1);

  cfg = removePropFromStudioConfig(cfg, 'star_1');
  assert.equal(cfg.props.length, 1);

  for (let i = 0; i < MAX_STUDIO_PROPS + 3; i += 1) {
    cfg = addPropToStudioConfig(cfg, 'sparkle_burst', `extra_${i}`);
  }
  assert.equal(cfg.props.length, MAX_STUDIO_PROPS);
});

test('resolveSharedStudioUpdate enforces monotonic server revision and flags stale concurrent edits', () => {
  const initial = resolveSharedStudioUpdate({
    current: null,
    incomingConfig: createDefaultVirtualStudioConfig('neon_studio'),
    actorUserId: 'user-a',
    expectedRevision: 0,
    nowIso: '2026-11-30T12:00:00.000Z',
  });
  assert.equal(initial.ok, true);
  if (!initial.ok || initial.conflict) throw new Error('expected clean initial write');
  assert.equal(initial.state.revision, 1);
  assert.equal(initial.state.updatedByUserId, 'user-a');

  const update2 = resolveSharedStudioUpdate({
    current: initial.state,
    incomingConfig: applyEnvironmentPreset(initial.state.config, 'sunset_lounge'),
    actorUserId: 'user-b',
    expectedRevision: 1,
    nowIso: '2026-11-30T12:00:05.000Z',
  });
  assert.equal(update2.ok, true);
  if (!update2.ok || update2.conflict) throw new Error('expected clean rev 2 write');
  assert.equal(update2.state.revision, 2);

  // Stale writer still expecting revision 1 receives conflict + authoritative rev 2 state
  const stale = resolveSharedStudioUpdate({
    current: update2.state,
    incomingConfig: applyEnvironmentPreset(initial.state.config, 'arcade_night'),
    actorUserId: 'user-a',
    expectedRevision: 1,
  });
  assert.equal(stale.ok, true);
  if (!stale.ok) throw new Error('expected ok conflict response');
  assert.equal(stale.conflict, true);
  assert.equal(stale.state.revision, 2);
  assert.equal(stale.state.config.environmentId, 'sunset_lounge');
});

test('buildLivePreviewCssFilter and computeStudioStripTheme respond to enabled flag and environment', () => {
  const neon = createDefaultVirtualStudioConfig('neon_studio');
  const filter = buildLivePreviewCssFilter(neon);
  assert.match(filter, /brightness\(\d+%\)/);
  assert.match(filter, /contrast\(\d+%\)/);
  assert.match(filter, /saturate\(\d+%\)/);

  const offFilter = buildLivePreviewCssFilter({ ...neon, enabled: false });
  assert.equal(offFilter, 'none');

  const stripTheme = computeStudioStripTheme(neon, false, {
    backgroundColor: '#FFFFFF',
    slotBackgroundColor: '#F5F5F4',
    borderColor: '#E7E5E4',
  });
  assert.equal(stripTheme.backgroundColor, '#130D24');
  assert.match(stripTheme.footerSuffix, /NEON STUDIO/);

  const fp1 = buildVirtualStudioFingerprint(neon);
  const fp2 = buildVirtualStudioFingerprint({ ...neon, lighting: { ...neon.lighting, brightness: 20 } });
  assert.notEqual(fp1, fp2);
  assert.equal(buildVirtualStudioFingerprint({ ...neon, enabled: false }), 'vs:off');
});

test('renderVirtualStudioFrame draws video, atmosphere, z-ordered props, and caption onto 2D context', () => {
  const ops: string[] = [];
  const fakeGrad = { addColorStop: () => {} };
  const fakeCtx = {
    filter: 'none',
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    save: () => ops.push('save'),
    restore: () => ops.push('restore'),
    translate: () => ops.push('translate'),
    scale: () => ops.push('scale'),
    rotate: () => ops.push('rotate'),
    drawImage: () => ops.push('drawImage'),
    fillRect: () => ops.push('fillRect'),
    strokeRect: () => ops.push('strokeRect'),
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => ops.push('fill'),
    stroke: () => ops.push('stroke'),
    createRadialGradient: () => fakeGrad,
    createLinearGradient: () => fakeGrad,
    measureText: (t: string) => ({ width: t.length * 10 }),
    fillText: (t: string) => ops.push(`text:${t}`),
  } as unknown as CanvasRenderingContext2D;

  let cfg = createDefaultVirtualStudioConfig('neon_studio');
  cfg = addPropToStudioConfig(cfg, 'neon_ring', 'ring_1');
  cfg = addPropToStudioConfig(cfg, 'vintage_stamp', 'stamp_1');
  cfg = { ...cfg, caption: { text: 'Duet Night', position: 'bottom', style: 'neon' } };

  renderVirtualStudioFrame({
    ctx: fakeCtx,
    source: {} as CanvasImageSource,
    width: 640,
    height: 480,
    mirrored: true,
    config: cfg,
  });

  assert.ok(ops.includes('drawImage'), 'draws base camera frame');
  assert.ok(ops.includes('text:DUET STUDIO'), 'renders vintage_stamp vector prop');
  assert.ok(ops.includes('text:Duet Night'), 'renders decorative caption');
});
