import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateSheepParticleData,
  hornSpinePoint,
  auspiciousRibbonPoint,
  auspiciousRibbonWidth,
  SHEEP_CENTER_Y,
  SHEEP_CROWN_Y,
} from '../src/scene/sheepGeometry.js';
import {
  CAMERA_MODES,
  CAMERA_MODE_IDS,
  sampleCameraChoreography,
} from '../src/scene/CameraChoreography.js';
import {
  DEFAULT_NEW_YEAR_GREETING,
  DEFAULT_NEW_YEAR_BLESSING,
  BLESSING_PRESETS,
  escapeHtml,
  safeJsonForScript,
  validateBlessingInput,
  buildExportFilename,
  buildStandaloneBlessingHtml,
} from '../src/export/SinglePageExporter.js';
import { THEMES, THEME_ORDER } from '../src/config/themes.js';

test('generateSheepParticleData: determinism, finite coordinates, quality scaling, and silhouette bounds', () => {
  const a = generateSheepParticleData(0.35);
  const b = generateSheepParticleData(0.35);
  const hi = generateSheepParticleData(0.75);

  const countA = a.positions.length / 3;
  const countB = b.positions.length / 3;
  const countHi = hi.positions.length / 3;

  assert.equal(countA, countB);
  assert.equal(a.particleCount, countA + 1);
  assert.ok(countA > 10000, 'low scale should still produce rich particle count');
  assert.ok(countHi > countA, 'higher qualityScale must generate more particles');

  // Verify determinism across first 120 floats
  for (let i = 0; i < 120; i++) {
    assert.equal(a.positions[i], b.positions[i]);
    assert.equal(a.colorSpecs[i], b.colorSpecs[i]);
  }

  // Verify all coordinates & attributes are finite and include body/horn/facial regions
  let minY = Infinity;
  let maxY = -Infinity;
  let hasEyeOrBlush = false;
  let hasBellOrEyeHighlight = false;
  for (let i = 0; i < countA; i++) {
    const x = a.positions[i * 3];
    const y = a.positions[i * 3 + 1];
    const z = a.positions[i * 3 + 2];
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z));
    if (a.kinds[i] === 1 || a.kinds[i] === 2) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    if (a.kinds[i] === 8) hasEyeOrBlush = true;
    if (a.kinds[i] === 11) hasBellOrEyeHighlight = true;
  }
  assert.ok(minY >= 0 && minY < 1.0, `legs/hooves should reach near floor, got minY=${minY}`);
  assert.ok(maxY > SHEEP_CENTER_Y + 1.5 && maxY < 9.0, `head/horns should rise above center, got maxY=${maxY}`);
  assert.ok(hasEyeOrBlush, 'cute facial features (eyes/blush/collar) must be present');
  assert.ok(hasBellOrEyeHighlight, 'bell and eye catchlights must be present');
  assert.ok(SHEEP_CROWN_Y > SHEEP_CENTER_Y);
});

test('hornSpinePoint & auspiciousRibbonPoint return smooth finite geometry', () => {
  const [lx, ly, lz, lr] = hornSpinePoint(-1, 0);
  const [rx, ry, rz, rr] = hornSpinePoint(1, 0);
  assert.ok(Math.abs(lx + rx) < 1e-6, 'horns should be bilaterally symmetric in X');
  assert.ok(Math.abs(ly - ry) < 1e-6 && Math.abs(lz - rz) < 1e-6);
  assert.ok(lr === rr && lr > hornSpinePoint(-1, 1)[3], 'horn should taper toward tip');

  const [r0, a0, y0] = auspiciousRibbonPoint(0.25, 0);
  const [r1, a1, y1] = auspiciousRibbonPoint(0.75, 1);
  assert.ok(Number.isFinite(r0) && Number.isFinite(a0) && Number.isFinite(y0));
  assert.ok(Number.isFinite(r1) && Number.isFinite(a1) && Number.isFinite(y1));
  assert.ok(y1 > y0, 'auspicious ribbon should ascend with t');
  assert.ok(auspiciousRibbonWidth(0.5) > auspiciousRibbonWidth(0.01));
});

test('sampleCameraChoreography: all modes produce bounded finite poses and seamless cinematic loop', () => {
  for (const mode of CAMERA_MODE_IDS) {
    assert.ok(CAMERA_MODES.some((m) => m.id === mode), `metadata exists for mode ${mode}`);
    for (const portrait of [false, true]) {
      for (const t of [0, 3.5, 10, 21.2, 28, 42]) {
        const pose = sampleCameraChoreography(mode, t, { portrait });
        assert.ok(Number.isFinite(pose.yaw));
        assert.ok(Number.isFinite(pose.pitch) && pose.pitch >= -0.2 && pose.pitch <= 1.2);
        assert.ok(Number.isFinite(pose.distance) && pose.distance >= 10 && pose.distance <= 32);
        assert.ok(Number.isFinite(pose.targetY) && pose.targetY >= 2.0 && pose.targetY <= 6.5);
      }
    }
  }

  // Verify continuity at cinematic 28s loop seam (accounting for subtle sin(t*0.45) pitch breath)
  const start = sampleCameraChoreography('cinematic', 0, { portrait: false });
  const loopEnd = sampleCameraChoreography('cinematic', 28, { portrait: false });
  assert.ok(Math.abs(loopEnd.pitch - start.pitch) < 0.05);
  assert.ok(Math.abs(loopEnd.distance - start.distance) < 1e-6);
  assert.ok(Math.abs(loopEnd.targetY - start.targetY) < 1e-6);
  assert.ok(Math.abs((loopEnd.yaw - start.yaw) - Math.PI * 2) < 1e-6);
});

test('validateBlessingInput enforces non-empty greeting and body and normalizes valid input', () => {
  const empty = validateBlessingInput({ greeting: '   ', body: '\n  \n' });
  assert.equal(empty.valid, false);
  assert.equal(empty.errors.length, 2);

  const missingBody = validateBlessingInput({ greeting: '金羊纳福', body: '' });
  assert.equal(missingBody.valid, false);
  assert.equal(missingBody.errors.length, 1);

  const ok = validateBlessingInput({
    greeting: '  金羊献瑞 ·  新年快乐  ',
    to: '  致 好友  ',
    body: '第一句祝福\n\n第二句祝福  ',
    sender: '  小羊  ',
    fireworkText: '',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized.greeting, '金羊献瑞 · 新年快乐');
  assert.equal(ok.normalized.to, '致 好友');
  assert.deepEqual(ok.normalized.lines, ['第一句祝福', '第二句祝福']);
  assert.equal(ok.normalized.sender, '小羊');
  assert.equal(ok.normalized.fireworkText, '金羊献瑞 · 新年快乐');
});

test('buildStandaloneBlessingHtml produces offline self-contained HTML with safe XSS escaping', () => {
  const xss = '</script><img src=x onerror=alert(1)>';
  const html = buildStandaloneBlessingHtml({
    greeting: `金羊纳福 ${xss}`,
    blessing: {
      to: `致 ${xss}`,
      lines: ['岁岁平安', xss],
      sender: '金羊',
      fireworkText: '喜气洋洋',
    },
    themeId: THEME_ORDER[0],
    cameraMode: 'cinematic',
    autoFireworksLoop: true,
  });

  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('</html>'));
  // Must not contain raw unescaped closing script tag or raw <img> payload
  assert.equal(html.includes('</script><img'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.ok(html.includes('\\u003c/script\\u003e'), 'JSON script payload must escape < and >');
  assert.ok(escapeHtml('<script>').includes('&lt;script&gt;'));
  assert.ok(safeJsonForScript({ a: '</script>' }).includes('\\u003c'));

  // Zero external script or stylesheet dependencies so the exported file runs 100% offline
  assert.equal(/<script[^>]+src=["']https?:/i.test(html), false);
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false);

  // Filename helper sanitizes unsafe characters
  assert.equal(buildExportFilename('致：王小明/2027'), '金羊新年祝福-致王小明2027.html');
  assert.equal(buildExportFilename(''), '金羊新年祝福.html');

  // Themes & presets sanity checks
  assert.ok(BLESSING_PRESETS.length >= 3);
  assert.ok(DEFAULT_NEW_YEAR_GREETING.length > 0);
  assert.ok(DEFAULT_NEW_YEAR_BLESSING.lines.length >= 3);
  for (const id of THEME_ORDER) {
    assert.ok(THEMES[id].fireworkHex.length >= 4);
  }
});
