import { THEMES } from '../config/themes.js';
import { CAMERA_MODE_IDS } from '../scene/CameraChoreography.js';
import { WOOL_PUFFS, CROWN_PUFFS } from '../scene/sheepGeometry.js';

export const DEFAULT_NEW_YEAR_GREETING = '金羊献瑞 · 新年快乐';

export const DEFAULT_NEW_YEAR_BLESSING = {
  to: '致 亲爱的你：',
  lines: [
    '金羊踏春来，岁岁皆平安。',
    '愿新岁星河灿烂，万事胜意，',
    '所行皆坦途，所遇皆温柔，',
    '喜乐常相伴，福运绵绵长。',
  ],
  sender: '金羊送福',
  fireworkText: '岁岁平安 · 喜气洋洋',
};

export const BLESSING_PRESETS = [
  {
    id: 'warm',
    label: '温馨贺岁',
    greeting: '金羊献瑞 · 新年快乐',
    to: '致 亲爱的你：',
    lines: [
      '金羊踏春来，岁岁皆平安。',
      '愿新岁星河灿烂，万事胜意，',
      '所行皆坦途，所遇皆温柔，',
      '喜乐常相伴，福运绵绵长。',
    ],
    sender: '金羊送福',
    fireworkText: '岁岁平安 · 喜气洋洋',
  },
  {
    id: 'career',
    label: '锦绣前程',
    greeting: '瑞羊启新 · 步步高升',
    to: '敬启 挚友：',
    lines: [
      '旧岁圆满收官，新程耀目启航。',
      '愿如金羊登高，视野开阔，',
      '事业顺遂长虹，灵感源源不断，',
      '新的一年，收获满怀丰盈与喜悦。',
    ],
    sender: '诚挚祝福',
    fireworkText: '前程似锦 · 鸿运当头',
  },
  {
    id: 'cute',
    label: '萌羊纳福',
    greeting: '喜气羊羊 · 万事如意',
    to: 'TO 最好的你：',
    lines: [
      '派一只软乎乎的小金羊奔向你！',
      '把烦恼统统抖落成漫天星光，',
      '新的一年继续可爱、自在、闪闪发光，',
      '好运连连，天天开心！',
    ],
    sender: '一只小金羊',
    fireworkText: '喜气羊羊 · 好运连连',
  },
];

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function validateBlessingInput(input = {}) {
  const greeting = String(input.greeting ?? '').replace(/\s+/g, ' ').trim().slice(0, 36);
  const to = String(input.to ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const rawLines = Array.isArray(input.lines)
    ? input.lines
    : String(input.body ?? '').split(/\r?\n/);
  const lines = rawLines
    .map((line) => String(line ?? '').trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((line) => line.slice(0, 48));
  const sender = String(input.sender ?? '').replace(/\s+/g, ' ').trim().slice(0, 18);
  const fireworkText = String(input.fireworkText ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);

  const errors = [];
  if (!greeting) {
    errors.push('请填写主标题祝福语');
  }
  if (!lines.length) {
    errors.push('请至少输入一行祝福正文');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      greeting,
      to,
      lines,
      sender,
      fireworkText: fireworkText || '金羊献瑞 · 新年快乐',
    },
  };
}

export function buildExportFilename(toText) {
  const cleaned = String(toText || '')
    .replace(/[\\/:*?"<>|\s：:]+/g, '')
    .slice(0, 16);
  return cleaned ? `金羊新年祝福-${cleaned}.html` : '金羊新年祝福.html';
}

/**
 * 生成 100% 离线自包含、零外部脚本依赖的单页自动运镜金羊祝福 HTML
 */
export function buildStandaloneBlessingHtml({
  greeting = DEFAULT_NEW_YEAR_GREETING,
  blessing = DEFAULT_NEW_YEAR_BLESSING,
  themeId = 'imperialBlueGold',
  cameraMode = 'cinematic',
  autoFireworksLoop = true,
} = {}) {
  const theme = THEMES[themeId] || THEMES.imperialBlueGold;
  const safeCameraMode = CAMERA_MODE_IDS.includes(cameraMode) ? cameraMode : 'cinematic';

  const payload = {
    greeting: String(greeting || DEFAULT_NEW_YEAR_GREETING).slice(0, 36),
    to: String(blessing?.to ?? '').slice(0, 40),
    lines: Array.isArray(blessing?.lines) && blessing.lines.length
      ? blessing.lines.slice(0, 10).map((s) => String(s).slice(0, 48))
      : DEFAULT_NEW_YEAR_BLESSING.lines,
    sender: String(blessing?.sender ?? '').slice(0, 18),
    fireworkText: String(blessing?.fireworkText || '金羊献瑞 · 新年快乐').slice(0, 24),
    cameraMode: safeCameraMode,
    autoFireworksLoop: Boolean(autoFireworksLoop),
    theme: {
      id: theme.id,
      name: theme.name,
      accent: theme.accent,
      accentSoft: theme.accentSoft,
      palette: theme.palette,
      skyBase: theme.skyBase,
      skyGlow: theme.skyGlow,
      floorHaze: theme.floorHaze,
      textColor: theme.textColor,
      textShadow: theme.textShadow,
      fireworkHex: theme.fireworkHex || ['#f2d28b', '#8cb9f5', '#f7efe0', '#e39a93'],
    },
    woolPuffs: WOOL_PUFFS,
    crownPuffs: CROWN_PUFFS,
  };

  const titleSafe = escapeHtml(payload.greeting);
  const jsonConfig = safeJsonForScript(payload);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${titleSafe}</title>
  <style>
    :root {
      color-scheme: dark;
      --accent: ${theme.accent};
      --accent-soft: ${theme.accentSoft};
      --text-main: ${theme.textColor};
      --text-shadow: ${theme.textShadow};
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #050c1e;
      color: #f4f8ff;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    }
    #gl-canvas, #fw-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    #gl-canvas { z-index: 1; touch-action: none; cursor: grab; }
    #gl-canvas:active { cursor: grabbing; }
    #fw-canvas { z-index: 2; pointer-events: none; }
    .hero-title {
      position: fixed;
      top: clamp(22px, 5vh, 46px);
      left: clamp(20px, 5vw, 56px);
      margin: 0;
      z-index: 3;
      font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", "Noto Serif SC", Georgia, serif;
      font-weight: 500;
      font-size: clamp(26px, 3.6vw, 48px);
      letter-spacing: 0.08em;
      color: var(--text-main);
      text-shadow: var(--text-shadow);
      pointer-events: none;
      opacity: 0;
      transform: translateY(10px);
      transition: opacity 0.9s ease, transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
    }
    body.revealed .hero-title { opacity: 1; transform: translateY(0); }
    .letter-wrap {
      position: fixed;
      right: clamp(20px, 5vw, 60px);
      top: clamp(92px, 20vh, 210px);
      max-width: min(380px, 86vw);
      z-index: 3;
      pointer-events: none;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.9s ease, transform 0.9s ease;
    }
    .letter-wrap.visible { opacity: 1; transform: translateY(0); }
    .letter-wrap.fading { opacity: 0; transform: translateY(-8px); transition-duration: 2.2s; }
    .letter-to {
      font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", Georgia, serif;
      font-size: clamp(19px, 2.1vw, 27px);
      color: var(--accent);
      text-shadow: 0 2px 10px rgba(4, 14, 34, 0.9);
      margin-bottom: 12px;
      letter-spacing: 0.06em;
    }
    .letter-lines {
      font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", Georgia, serif;
      font-size: clamp(17px, 1.75vw, 23px);
      line-height: 1.9;
      letter-spacing: 0.08em;
      color: rgba(244, 248, 255, 0.96);
      text-shadow: 0 2px 10px rgba(4, 14, 34, 0.92);
    }
    .letter-sender {
      margin-top: 14px;
      text-align: right;
      font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", Georgia, serif;
      font-size: clamp(15px, 1.4vw, 19px);
      color: rgba(233, 202, 133, 0.92);
      text-shadow: 0 2px 8px rgba(4, 14, 34, 0.9);
    }
    .cursor {
      display: inline-block;
      width: 2px;
      height: 0.92em;
      margin-left: 3px;
      vertical-align: -0.1em;
      background: var(--accent);
      animation: blink 0.8s steps(2, start) infinite;
    }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
    .mini-dock {
      position: fixed;
      bottom: max(18px, env(safe-area-inset-bottom, 0px));
      left: 50%;
      transform: translateX(-50%);
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 14px;
      border: 1px solid rgba(186, 214, 255, 0.24);
      background: rgba(10, 22, 48, 0.86);
      box-shadow: 0 10px 30px rgba(2, 8, 22, 0.48);
    }
    .dock-btn {
      appearance: none;
      background: transparent;
      color: #eef5ff;
      border: 1px solid transparent;
      border-radius: 9px;
      min-height: 34px;
      padding: 0 12px;
      font: 500 13px/1 system-ui, "PingFang SC", sans-serif;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.16s ease, border-color 0.16s ease;
    }
    .dock-btn:hover { background: rgba(160, 198, 255, 0.16); }
    .dock-btn.active {
      background: rgba(59, 116, 196, 0.34);
      border-color: rgba(233, 202, 133, 0.65);
      color: #ffffff;
    }
    @media (max-width: 720px) {
      .hero-title { left: 50%; transform: translateX(-50%); text-align: center; width: 92vw; }
      body.revealed .hero-title { transform: translateX(-50%); }
      .letter-wrap {
        left: 50%; right: auto; top: 14vh;
        transform: translateX(-50%);
        text-align: center; width: 88vw;
      }
      .letter-wrap.visible { transform: translateX(-50%); }
      .letter-sender { text-align: center; }
      .mini-dock { max-width: 94vw; flex-wrap: wrap; justify-content: center; }
    }
  </style>
</head>
<body>
  <canvas id="gl-canvas" aria-label="金羊新年3D星河祝福"></canvas>
  <canvas id="fw-canvas" aria-hidden="true"></canvas>
  <h1 class="hero-title" id="hero-title">${titleSafe}</h1>
  <section class="letter-wrap" id="letter-wrap" aria-live="polite">
    <div class="letter-to" id="letter-to"></div>
    <div class="letter-lines" id="letter-lines"></div>
    <div class="letter-sender" id="letter-sender"></div>
  </section>
  <nav class="mini-dock" aria-label="祝福放映控制">
    <button class="dock-btn active" id="btn-cam-toggle" type="button">自动运镜</button>
    <button class="dock-btn" id="btn-fireworks" type="button">放烟花</button>
    <button class="dock-btn" id="btn-replay" type="button">重播祝福</button>
    <button class="dock-btn" id="btn-audio" type="button">开启音乐</button>
  </nav>

  <script>
  (function () {
    const CFG = ${jsonConfig};
    const TAU = Math.PI * 2;
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
    const smoothstep = (e0, e1, x) => smooth((x - e0) / Math.max(1e-6, e1 - e0));
    const lerp = (a, b, t) => a + (b - a) * t;

    class RNG {
      constructor(seed) { this.s = seed | 0 || 1; }
      rand() { let x = this.s; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s = x; return (x >>> 0) / 4294967296; }
      between(a, b) { return a + (b - a) * this.rand(); }
      int(n) { return Math.floor(this.rand() * n); }
      normal(m = 0, std = 1) { return m + std * Math.sqrt(-2 * Math.log(Math.max(1e-7, this.rand()))) * Math.cos(TAU * this.rand()); }
      pick(arr, w) {
        if (!w) return arr[this.int(arr.length)];
        let r = this.rand();
        for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; }
        return arr[arr.length - 1];
      }
      unitSphere() {
        const u = this.between(-1, 1), phi = this.between(0, TAU), s = Math.sqrt(Math.max(0, 1 - u * u));
        return [s * Math.cos(phi), u, s * Math.sin(phi)];
      }
    }

    function hornSpine(side, s) {
      const theta = s * Math.PI * 1.62;
      const outward = side * (0.48 + 0.96 * Math.sin(s * Math.PI * 0.72) + 0.22 * s);
      const loopR = 0.72 * (1 - 0.16 * s);
      return [
        side * 0.56 + outward + side * 0.12 * Math.cos(theta) * loopR,
        5.66 + 0.46 * Math.sin(theta + 0.42) + 0.18 * (1 - s) - 0.24 * s,
        2.34 - 0.55 * (1 - Math.cos(theta)) + 0.18 * Math.sin(theta * 1.2) - 0.16 * s,
        0.27 * (1 - 0.74 * Math.pow(s, 0.88)) + 0.04,
      ];
    }

    function buildSheepPoints() {
      const rng = new RNG(2027);
      const pos = [], spec = [], size = [], phase = [], kind = [];
      const add = (x, y, z, r, g, b, sz, k) => {
        pos.push(x, y, z); spec.push(r, g, b); size.push(sz); phase.push(rng.between(0, TAU)); kind.push(k);
      };
      const rings = [2.4, 3.4, 4.6, 6.0, 7.6, 9.4, 11.4, 13.6];
      for (let i = 0; i < 9500; i++) {
        const base = rings[rng.int(rings.length)];
        const a = rng.between(0, TAU);
        const r = base + 0.08 * Math.sin(4 * a + base * 0.7) + rng.normal(0, 0.14);
        const fade = 1 - smooth((r - 9.5) / 5.5);
        add(r * Math.cos(a), rng.normal(0.02, 0.04), r * Math.sin(a), rng.pick([0, 2, 1], [0.46, 0.34, 0.2]), rng.between(0.45, 0.92) * fade, 0.22, rng.between(0.06, 0.115), 0);
      }
      for (let c = 0; c < 6; c++) {
        const ca = (c / 6) * TAU + 0.26, cr = 4.65 + (c % 2) * 1.15;
        const cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr;
        for (let i = 0; i < 420; i++) {
          const [ux, uy, uz] = rng.unitSphere();
          const sh = Math.pow(rng.rand(), 0.28);
          add(cx + ux * 0.95 * sh, Math.max(0.05, 0.3 + uy * 0.38 * sh), cz + uz * 0.65 * sh, rng.pick([2, 0, 4], [0.48, 0.38, 0.14]), rng.between(0.55, 1.0), 0.22, rng.between(0.07, 0.12), 0);
        }
      }
      for (let i = 0; i < 16500; i++) {
        const p = CFG.woolPuffs[rng.int(CFG.woolPuffs.length)];
        const [ux, uy, uz] = rng.unitSphere();
        const rad = rng.rand() < 0.8 ? 0.84 + 0.18 * Math.pow(rng.rand(), 0.55) : Math.pow(rng.rand(), 0.45) * 0.86;
        const y = p[1] + uy * p[3] * rad;
        add(p[0] + ux * p[3] * rad, y, p[2] + uz * p[3] * rad, rng.pick([0, 1, 2, 4], [0.48, 0.22, 0.20, 0.10]), rng.between(0.62, 1.12) * (0.76 + 0.32 * smooth((y - 2.3) / 2.6)), 0.22, rng.between(0.068, 0.125), 1);
      }
      for (let i = 0; i < 950; i++) {
        const [ux, uy, uz] = rng.unitSphere();
        const rad = rng.between(0.76, 1.02);
        add(ux * 0.56 * rad, 3.88 + uy * 0.54 * rad, -2.56 + uz * 0.58 * rad, rng.pick([0, 2, 4], [0.48, 0.34, 0.18]), rng.between(0.72, 1.15), 0.2, rng.between(0.068, 0.12), 1);
      }
      for (let i = 0; i < 5600; i++) {
        const [ux, uy, uz] = rng.unitSphere();
        const rad = rng.rand() < 0.84 ? rng.between(0.88, 1.01) : Math.pow(rng.rand(), 0.45) * 0.88;
        const x = ux * 1.12 * (uy < 0 ? 1.08 : 0.96) * rad;
        const y = 4.92 + uy * 1.02 * rad;
        const z = 2.52 + uz * 1.18 * (uz > 0.25 && uy < 0.2 ? 1.12 : 1.0) * rad;
        if (Math.hypot(x + 0.46, y - 5.04, z - 3.55) < 0.21 || Math.hypot(x - 0.46, y - 5.04, z - 3.55) < 0.21) continue;
        add(x, y, z, rng.pick([2, 0], [0.76, 0.24]), rng.between(0.72, 1.12), 0.24, rng.between(0.062, 0.105), 2);
      }
      for (let i = 0; i < 3200; i++) {
        const p = CFG.crownPuffs[rng.int(CFG.crownPuffs.length)];
        const [ux, uy, uz] = rng.unitSphere();
        const rad = rng.between(0.78, 1.02);
        add(p[0] + ux * p[3] * rad, p[1] + uy * p[3] * rad, p[2] + uz * p[3] * rad, rng.pick([0, 4, 2], [0.52, 0.28, 0.20]), rng.between(0.76, 1.22), 0.22, rng.between(0.068, 0.115), 1);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2000; i++) {
          const s = Math.pow(rng.rand(), 0.82);
          const [hx, hy, hz, hr] = hornSpine(side, s);
          const [nx, ny, nz] = hornSpine(side, Math.min(1, s + 0.015));
          let tx = nx - hx, ty = ny - hy, tz = nz - hz;
          const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
          let bx = -tz, bz = tx; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
          const cx = ty * bz, cy = tz * bx - tx * bz, cz = -ty * bx;
          const phi = rng.between(0, TAU), rl = hr * (1 + 0.14 * Math.sin(s * 34)) * rng.between(0.85, 1.02);
          add(hx + (bx * Math.cos(phi) + cx * Math.sin(phi)) * rl, hy + cy * Math.sin(phi) * rl, hz + (bz * Math.cos(phi) + cz * Math.sin(phi)) * rl, 4, rng.between(1.0, 1.48), 0.15, rng.between(0.065, 0.11), 2);
        }
        for (let i = 0; i < 750; i++) {
          const u = rng.between(-1, 1), v = rng.between(-1, 1);
          if (u * u + v * v > 1) continue;
          const t = Math.sqrt(Math.max(0, 1 - u * u));
          add(side * 1.02 + (u * 0.5 + 0.5) * 0.96 * side, 4.94 - 0.32 * (u * 0.5 + 0.5) + v * 0.36 * t, 2.32 - 0.18 * (u * 0.5 + 0.5), v > -0.2 && u > -0.3 && rng.rand() < 0.6 ? 3 : 2, rng.between(0.75, 1.15), 0.2, rng.between(0.062, 0.10), 2);
        }
        for (let i = 0; i < 110; i++) {
          const a = rng.between(0, TAU);
          add(side * 0.46 + Math.cos(a) * 0.195, 5.04 + Math.sin(a) * 0.215, 3.55, 4, 1.05, 0.15, 0.07, 8);
        }
        add(side * 0.46 - side * 0.06, 5.10, 3.66, 2, 1.65, 0.05, 0.24, 11);
        add(side * 0.46 + side * 0.06, 4.97, 3.65, 4, 1.35, 0.05, 0.14, 11);
        for (let i = 0; i < 200; i++) {
          const [ux, uy, uz] = rng.unitSphere(); const rad = Math.pow(rng.rand(), 0.55);
          add(side * 0.78 + ux * 0.24 * rad, 4.66 + uy * 0.15 * rad, 3.40 + uz * 0.12 * rad, 3, rng.between(0.88, 1.32), 0.1, rng.between(0.07, 0.11), 8);
        }
        for (let i = 0; i < 70; i++) {
          const t = rng.rand();
          add(side * t * 0.25, 4.49 - Math.sin(t * Math.PI) * 0.095 + 0.03 * t, 3.71 - t * 0.08, 4, 1.3, 0.1, 0.072, 8);
        }
      }
      for (let i = 0; i < 720; i++) {
        const a = rng.between(0, TAU), r = 1.04 + rng.normal(0, 0.05);
        add(Math.cos(a) * r, 3.88 - Math.sin(a) * 0.34, 1.72 + Math.sin(a) * r * 0.92, 3, rng.between(0.92, 1.38), 0.1, rng.between(0.068, 0.105), 8);
      }
      for (let i = 0; i < 420; i++) {
        const [ux, uy, uz] = rng.unitSphere(); const rad = rng.between(0.82, 1.02);
        add(ux * 0.34 * rad, 3.30 + uy * 0.34 * rad, 2.66 + uz * 0.34 * rad, 4, 1.48, 0.1, rng.between(0.07, 0.11), 2);
      }
      add(0, 3.30, 2.68, 4, 1.7, 0.1, 0.42, 11);
      const legs = [
        { x: -0.96, z: -1.42, y0: 0.22, y1: 2.38, lift: false },
        { x: 0.96, z: -1.42, y0: 0.22, y1: 2.38, lift: false },
        { x: -0.92, z: 1.24, y0: 0.22, y1: 2.42, lift: false },
        { x: 0.94, z: 1.34, y0: 0.86, y1: 2.44, lift: true },
      ];
      for (const leg of legs) {
        for (let i = 0; i < 980; i++) {
          const h = rng.rand(), a = rng.between(0, TAU);
          const r = (0.31 + 0.18 * Math.pow(h, 0.7)) * rng.between(0.84, 1.02);
          add(leg.x + Math.cos(a) * r, leg.y0 + (leg.y1 - leg.y0) * h, leg.z + (leg.lift ? (1 - h) * 0.58 : 0) + Math.sin(a) * r, h < 0.24 ? 4 : 2, h < 0.24 ? 1.3 : 0.92, 0.2, rng.between(0.064, 0.105), 2);
        }
      }
      for (let track = 0; track < 2; track++) {
        const shift = track === 0 ? 0.3 : Math.PI + 0.3;
        for (let i = 0; i < 1800; i++) {
          const t = rng.rand(), a = TAU * (track === 0 ? 2.15 : 1.85) * t + shift;
          const r = (track === 0 ? 4.35 : 5.15) - 1.15 * Math.pow(t, 1.35) + 0.42 * Math.sin(t * TAU * 1.5);
          const y = 0.72 + 6.55 * t + 0.32 * Math.sin(t * TAU * 2 + shift) * Math.sin(t * Math.PI);
          add(r * Math.cos(a), y + rng.normal(0, 0.12), r * Math.sin(a), rng.pick([4, 0, 2], [0.4, 0.35, 0.25]), rng.between(0.45, 0.98) * Math.sin(t * Math.PI), 0.2, rng.between(0.06, 0.105), 1);
        }
      }
      for (let i = 0; i < 3600; i++) {
        add(rng.between(-42, 42), rng.between(-5, 32), rng.between(-42, 42), rng.pick([2, 0, 4], [0.52, 0.28, 0.20]), rng.between(0.45, 1.1), 0.15, rng.between(0.09, 0.22), 4);
      }
      for (let i = 0; i < 950; i++) {
        add(rng.between(-16, 16), rng.between(-2, 24), rng.between(-16, 16), rng.pick([4, 2, 0], [0.46, 0.32, 0.22]), rng.between(0.68, 1.2), 0.2, rng.between(0.11, 0.24), 5);
      }
      add(0, 8.45, 0.45, 4, 2.2, 0.05, 0.85, 11);
      return {
        pos: new Float32Array(pos),
        spec: new Float32Array(spec),
        size: new Float32Array(size),
        phase: new Float32Array(phase),
        kind: new Float32Array(kind),
        count: pos.length / 3,
      };
    }

    function sampleCamera(mode, t, portrait) {
      const baseDist = portrait ? 21.5 : 18.6;
      const baseY = portrait ? 4.45 : 3.92;
      if (mode === 'orbit') {
        return { yaw: Math.PI * 0.36 + t * 0.14, pitch: 0.24 + 0.11 * Math.sin(t * 0.31), dist: baseDist + 1.35 * Math.sin(t * 0.24), ty: baseY + 0.18 * Math.sin(t * 0.28) };
      }
      if (mode === 'showcase') {
        const focus = 0.5 - 0.5 * Math.cos(((t % 18) / 18) * TAU);
        return { yaw: Math.PI * 0.42 + 0.46 * Math.sin(t * 0.27), pitch: lerp(0.30, 0.15, focus), dist: lerp(baseDist * 1.04, baseDist * 0.70, focus), ty: lerp(baseY, baseY + 0.85, focus) };
      }
      if (mode === 'manual') {
        return { yaw: Math.PI * 0.38 + t * 0.065, pitch: 0.24, dist: baseDist, ty: baseY };
      }
      const dur = 28, p = t % dur, loops = Math.floor(t / dur);
      const keys = [
        [0, Math.PI * 0.32, 0.14, baseDist * 1.12, baseY - 0.25],
        [6.5, Math.PI * 0.48, 0.21, baseDist * 0.84, baseY + 0.42],
        [13.0, Math.PI * 0.74, 0.32, baseDist * 0.96, baseY + 0.20],
        [20.5, Math.PI * 1.48, 0.26, baseDist * 1.08, baseY - 0.05],
        [28.0, Math.PI * 2.32, 0.14, baseDist * 1.12, baseY - 0.25],
      ];
      let idx = 0;
      for (let i = 0; i < keys.length - 1; i++) if (p >= keys[i][0] && p <= keys[i + 1][0]) { idx = i; break; }
      const a = keys[idx], b = keys[idx + 1], k = smoothstep(a[0], b[0], p);
      return { yaw: lerp(a[1], b[1], k) + loops * TAU, pitch: lerp(a[2], b[2], k), dist: lerp(a[3], b[3], k), ty: lerp(a[4], b[4], k) };
    }

    function mat4Perspective(fovRad, aspect, near, far) {
      const f = 1 / Math.tan(fovRad / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }
    function mat4LookAt(eye, target) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      const zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      let xx = zz, xy = 0, xz = -zx;
      const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1,
      ]);
    }

    // 1. WebGL2 粒子渲染器
    const glCanvas = document.getElementById('gl-canvas');
    const gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    const isSoftwareGl = (() => {
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const vsSrc = \`#version 300 es
      precision highp float;
      in vec3 aPos;
      in vec3 aSpec;
      in float aSize;
      in float aPhase;
      in float aKind;
      uniform mat4 uView;
      uniform mat4 uProj;
      uniform float uTime;
      uniform float uIntro;
      uniform float uPixelScale;
      uniform vec3 uPalette[5];
      out vec3 vColor;
      out float vPhase;
      flat out int vKind;
      vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c) * v; }
      void main() {
        int k = int(aKind + 0.5);
        vec3 p = aPos;
        if (k == 5) {
          p.y = mod(aPos.y - uTime * 0.65 + 28.0, 26.0) - 2.5;
          p.x += sin(uTime * 0.4 + aPhase) * 0.7;
        } else if (k == 1 || k == 2 || k == 8 || k == 11) {
          p.y += sin(uTime * 1.85) * 0.065 * smoothstep(0.5, 2.4, p.y);
        } else if (k == 0) {
          p.xz = rot2(p.xz, uTime * 0.018);
        }
        float fade = 1.0, scale = 1.0;
        if (uIntro < 0.999) {
          if (k == 4 || k == 5) fade = smoothstep(0.0, 0.25, uIntro);
          else {
            float h = clamp((aPos.y - 0.1) / 6.8, 0.0, 1.0);
            float f = smoothstep(0.08, 0.80, uIntro);
            float ap = smoothstep(h - 0.08, h + 0.07, f * 1.08);
            if (ap <= 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
            p.xz = rot2(p.xz * mix(1.32, 1.0, ap), (1.0 - ap) * 1.4);
            p.y -= (1.0 - ap) * 0.35;
            fade = ap; scale = mix(0.4, 1.0, ap);
          }
        }
        vec4 clip = uProj * uView * vec4(p, 1.0);
        gl_Position = clip;
        float szMul = (k == 1 || k == 2) ? 0.86 : 1.05;
        float sz = aSize * uPixelScale * szMul * scale / max(clip.w, 0.1);
        gl_PointSize = clamp(sz, 1.4, k == 11 ? 22.0 : 9.5);
        int idx = int(clamp(floor(aSpec.x + 0.5), 0.0, 4.0));
        vec3 base = uPalette[0];
        if (idx == 1) base = uPalette[1];
        else if (idx == 2) base = uPalette[2];
        else if (idx == 3) base = uPalette[3];
        else if (idx == 4) base = uPalette[4];
        float gainK = (k == 1) ? 0.16 : ((k == 2) ? 0.20 : ((k == 8) ? 0.42 : ((k == 11) ? 0.65 : 0.26)));
        vColor = mix(base, uPalette[0], aSpec.z * 0.25) * aSpec.y * fade * gainK;
        vPhase = aPhase;
        vKind = k;
      }
    \`;
    const fsSrc = \`#version 300 es
      precision highp float;
      uniform float uTime;
      in vec3 vColor;
      in float vPhase;
      flat in int vKind;
      out vec4 fragColor;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float rr = dot(p, p);
        if (rr > 1.0) discard;
        float glow = 0.92 * exp(-rr * (vKind == 11 ? 9.5 : 17.0)) + 0.025 * exp(-rr * 3.0);
        float pulse = 0.86 + 0.14 * sin(uTime * 1.9 + vPhase * 6.0);
        vec3 c = vColor * glow * pulse;
        if (vKind == 11) c += vec3(1.0, 0.95, 0.82) * 0.35 * exp(-rr * 32.0);
        c = vec3(1.0) - exp(-c * 0.92);
        fragColor = vec4(c, 1.0);
      }
    \`;

    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
    }
    let prog, vao, uLoc, ptCount = 0;
    if (gl) {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      const data = buildSheepPoints();
      ptCount = data.count;
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const bindBuf = (name, arr, comps) => {
        const loc = gl.getAttribLocation(prog, name);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
      };
      bindBuf('aPos', data.pos, 3);
      bindBuf('aSpec', data.spec, 3);
      bindBuf('aSize', data.size, 1);
      bindBuf('aPhase', data.phase, 1);
      bindBuf('aKind', data.kind, 1);
      uLoc = {
        view: gl.getUniformLocation(prog, 'uView'),
        proj: gl.getUniformLocation(prog, 'uProj'),
        time: gl.getUniformLocation(prog, 'uTime'),
        intro: gl.getUniformLocation(prog, 'uIntro'),
        pixelScale: gl.getUniformLocation(prog, 'uPixelScale'),
        palette: gl.getUniformLocation(prog, 'uPalette'),
      };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.disable(gl.DEPTH_TEST);
    }

    // 2. 烟花与天空书法文字 2D 画布
    const fwCanvas = document.getElementById('fw-canvas');
    const fwCtx = fwCanvas.getContext('2d');
    const sprites = CFG.theme.fireworkHex.map((hex) => {
      const c = document.createElement('canvas'); c.width = c.height = 44;
      const g = c.getContext('2d');
      const r = g.createRadialGradient(22, 22, 0, 22, 22, 22);
      r.addColorStop(0, '#fff'); r.addColorStop(0.24, hex); r.addColorStop(0.48, hex + '40'); r.addColorStop(1, hex + '00');
      g.fillStyle = r; g.fillRect(0, 0, 44, 44);
      return [hex, c];
    });
    const bursts = [];
    let skyTextAge = -1, skyTextPoints = [];

    function sampleSkyText() {
      const w = fwCanvas.clientWidth || innerWidth, h = fwCanvas.clientHeight || innerHeight;
      const m = document.createElement('canvas');
      const ctx = m.getContext('2d', { willReadFrequently: true });
      const size = Math.min(w * (w >= 820 ? 0.068 : 0.11), h * 0.12, 92);
      const lines = [CFG.sender, CFG.fireworkText].filter(Boolean);
      m.width = Math.ceil(w * 0.86); m.height = Math.ceil(size * 1.4 * lines.length + 40);
      ctx.font = '400 ' + size + 'px "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      lines.forEach((line, i) => ctx.fillText(line, m.width / 2, m.height / 2 + (i - (lines.length - 1) / 2) * size * 1.25));
      const px = ctx.getImageData(0, 0, m.width, m.height).data;
      const pts = [], step = Math.max(2, Math.round(size / 22));
      for (let y = 0; y < m.height; y += step) {
        for (let x = 0; x < m.width; x += step) {
          if (px[(y * m.width + x) * 4 + 3] > 120) pts.push([x - m.width / 2, y - m.height / 2, Math.random()]);
        }
      }
      skyTextPoints = pts;
    }

    function launchFirework(nx, ny, big = false) {
      const [hex, sp] = sprites[Math.floor(Math.random() * sprites.length)];
      const count = big ? 130 : 72;
      const sparks = [];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + Math.random() * 0.12;
        const speed = (big ? 0.55 : 0.45) + Math.random() * (big ? 0.65 : 0.55);
        sparks.push({ vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, seed: Math.random(), size: big ? 4.5 : 3.4, life: 1.0 + Math.random() * 0.75 });
      }
      bursts.push({ x: nx, y: ny, age: -0.45, color: hex, sprite: sp, big, sparks, sounded: false });
      playFwSound('launch');
    }

    function triggerFireworkShow() {
      sampleSkyText();
      const spots = [[0.18, 0.25], [0.82, 0.22], [0.30, 0.38], [0.72, 0.40], [0.50, 0.36]];
      spots.forEach(([x, y], i) => {
        setTimeout(() => {
          launchFirework(x, y, i === spots.length - 1);
          if (i === spots.length - 1) setTimeout(() => { skyTextAge = 0; playFwSound('chime'); }, 520);
        }, i * 380);
      });
    }

    // 3. 零依赖五声调式 Web Audio 编钟音乐与烟花音效
    let audioCtx = null, audioOn = false, musicTimer = 0, stepIdx = 0;
    const melody = [523.25, 0, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 0, 659.25, 587.33, 523.25, 0, 440, 0, 523.25, 659.25, 783.99, 0, 1046.5, 0, 880, 783.99, 659.25, 0, 587.33, 659.25, 783.99, 0, 0, 0];
    function playBell(freq, dur, vol) {
      if (!audioCtx || audioCtx.state !== 'running') return;
      const now = audioCtx.currentTime, g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      g.connect(audioCtx.destination);
      const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; o.connect(g); o.start(now); o.stop(now + dur + 0.02);
    }
    function playFwSound(kind) {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
      const now = audioCtx.currentTime;
      if (kind === 'burst') {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.28);
      } else if (kind === 'chime') {
        [784, 1046.5, 1318.5].forEach((f, i) => setTimeout(() => playBell(f, 0.42, 0.08), i * 65));
      }
    }
    function toggleAudio() {
      const btn = document.getElementById('btn-audio');
      if (audioOn) {
        audioOn = false; clearInterval(musicTimer); musicTimer = 0;
        btn.textContent = '开启音乐'; btn.classList.remove('active'); return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      audioCtx.resume?.();
      audioOn = true; btn.textContent = '静音'; btn.classList.add('active');
      musicTimer = setInterval(() => {
        const f = melody[stepIdx++ % melody.length];
        if (f > 0) playBell(f, 0.48, 0.075);
      }, 270);
    }

    // 4. 祝福逐字呈现编排
    let letterTimers = [];
    const letterWrap = document.getElementById('letter-wrap');
    const letterTo = document.getElementById('letter-to');
    const letterLines = document.getElementById('letter-lines');
    const letterSender = document.getElementById('letter-sender');
    function playLetter() {
      letterTimers.forEach(clearTimeout); letterTimers = [];
      letterTo.textContent = ''; letterLines.innerHTML = ''; letterSender.textContent = '';
      letterWrap.classList.remove('visible', 'fading');
      const cur = document.createElement('span'); cur.className = 'cursor';
      requestAnimationFrame(() => letterWrap.classList.add('visible'));
      let t = 180;
      const toChars = Array.from(CFG.to || '');
      toChars.forEach((_, i) => {
        letterTimers.push(setTimeout(() => { letterTo.textContent = toChars.slice(0, i + 1).join(''); letterTo.appendChild(cur); }, t));
        t += 42;
      });
      t += 160;
      CFG.lines.forEach((line) => {
        const div = document.createElement('div');
        letterLines.appendChild(div);
        const chars = Array.from(line);
        chars.forEach((_, ci) => {
          letterTimers.push(setTimeout(() => { div.textContent = chars.slice(0, ci + 1).join(''); div.appendChild(cur); }, t));
          t += 45;
        });
        t += 140;
      });
      if (CFG.sender) {
        letterTimers.push(setTimeout(() => { letterSender.textContent = '—— ' + CFG.sender; cur.remove(); }, t + 120));
      } else {
        letterTimers.push(setTimeout(() => cur.remove(), t + 120));
      }
      letterTimers.push(setTimeout(() => {
        letterWrap.classList.add('fading');
        if (CFG.autoFireworksLoop) triggerFireworkShow();
      }, t + 3400));
    }

    // 5. 交互与自动运镜循环
    let autoCam = true, camTime = 0, intro = 0, elapsed = 0, lastTs = 0, dragging = false, lx = 0, ly = 0;
    let yaw = Math.PI * 0.15, pitch = 0.14, dist = 21.0, ty = 3.9;
    let tYaw = Math.PI * 0.36, tPitch = 0.20, tDist = 18.6, tTy = 3.9;
    let letterPlayed = false, ambientFwTimer = 9;

    const btnCam = document.getElementById('btn-cam-toggle');
    btnCam.onclick = () => { autoCam = !autoCam; btnCam.classList.toggle('active', autoCam); btnCam.textContent = autoCam ? '自动运镜' : '手动视角'; };
    document.getElementById('btn-fireworks').onclick = () => triggerFireworkShow();
    document.getElementById('btn-audio').onclick = () => toggleAudio();
    document.getElementById('btn-replay').onclick = () => {
      intro = 0; camTime = 0; letterPlayed = false; autoCam = true;
      btnCam.classList.add('active'); btnCam.textContent = '自动运镜';
      document.body.classList.remove('revealed');
    };

    glCanvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      autoCam = false; btnCam.classList.remove('active'); btnCam.textContent = '手动视角';
      tYaw -= (e.clientX - lx) * 0.006; tPitch = clamp(tPitch + (e.clientY - ly) * 0.0045, -0.05, 1.0);
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    glCanvas.addEventListener('wheel', (e) => {
      e.preventDefault(); autoCam = false; btnCam.classList.remove('active'); btnCam.textContent = '手动视角';
      tDist = clamp(tDist + e.deltaY * 0.012, 11.5, 30);
    }, { passive: false });

    function resize() {
      const dpr = isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 1.5);
      glCanvas.width = Math.max(1, Math.round(innerWidth * dpr));
      glCanvas.height = Math.max(1, Math.round(innerHeight * dpr));
      fwCanvas.width = Math.max(1, Math.round(innerWidth * dpr));
      fwCanvas.height = Math.max(1, Math.round(innerHeight * dpr));
      fwCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (gl) gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    }
    window.addEventListener('resize', resize);
    resize();

    const palFlat = new Float32Array(CFG.theme.palette.flat());

    function tick(now) {
      const dt = lastTs ? Math.min((now - lastTs) / 1000, 0.08) : 0.016;
      lastTs = now; elapsed += dt;
      if (intro < 1) {
        intro = Math.min(1, intro + dt / 2.8);
        if (intro >= 0.72) document.body.classList.add('revealed');
        if (intro >= 1 && !letterPlayed) { letterPlayed = true; playLetter(); }
      }
      if (autoCam && !dragging) {
        camTime += dt;
        const p = sampleCamera(CFG.cameraMode, camTime, innerHeight > innerWidth * 1.1);
        tYaw = p.yaw; tPitch = p.pitch; tDist = p.dist; tTy = p.ty;
      }
      const damp = 1 - Math.exp(-dt * 5.2);
      yaw += (tYaw - yaw) * damp; pitch += (tPitch - pitch) * damp; dist += (tDist - dist) * damp; ty += (tTy - ty) * damp;

      if (CFG.autoFireworksLoop && intro >= 1) {
        ambientFwTimer -= dt;
        if (ambientFwTimer <= 0) {
          ambientFwTimer = 3.2 + Math.random() * 2.8;
          launchFirework(0.16 + Math.random() * 0.68, 0.16 + Math.random() * 0.34, false);
        }
      }

      if (gl) {
        const sb = CFG.theme.skyBase;
        gl.clearColor(sb[0] * 3.2, sb[1] * 3.0, sb[2] * 2.8, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindVertexArray(vao);
        const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
        const view = mat4LookAt([dist * cp * cy, ty + dist * sp, dist * cp * sy], [0, ty, 0]);
        const proj = mat4Perspective((46 * Math.PI) / 180, glCanvas.width / Math.max(1, glCanvas.height), 0.1, 160);
        gl.uniformMatrix4fv(uLoc.view, false, view);
        gl.uniformMatrix4fv(uLoc.proj, false, proj);
        gl.uniform1f(uLoc.time, elapsed);
        gl.uniform1f(uLoc.intro, intro);
        gl.uniform1f(uLoc.pixelScale, (glCanvas.height * 0.5) / Math.tan((46 * Math.PI) / 360));
        gl.uniform3fv(uLoc.palette, palFlat);
        gl.drawArrays(gl.POINTS, 0, ptCount);
      }

      // 渲染 2D 烟花与天空祝福文字
      fwCtx.clearRect(0, 0, innerWidth, innerHeight);
      fwCtx.globalCompositeOperation = 'lighter';
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        if (b.age >= 1.85) { bursts.splice(i, 1); continue; }
        const bx = b.x * innerWidth, by = b.y * innerHeight;
        if (b.age < 0) {
          const progL = 1 + b.age / 0.45;
          const headY = by + (1 - progL) * Math.min(innerHeight * 0.35, 240);
          fwCtx.globalAlpha = 0.85 * progL;
          fwCtx.drawImage(b.sprite, bx - 7, headY - 7, 14, 14);
        } else {
          if (!b.sounded) { b.sounded = true; playFwSound('burst'); }
          const radius = Math.min(innerWidth * 0.42, innerHeight * 0.32, b.big ? 310 : 210);
          const travel = (1 - Math.exp(-b.age * 3.1)) * radius;
          const fall = b.age * b.age * 40;
          for (const s of b.sparks) {
            if (b.age >= s.life) continue;
            const px = bx + s.vx * travel, py = by + s.vy * travel + fall;
            fwCtx.globalAlpha = clamp((s.life - b.age) / 0.55, 0, 1);
            fwCtx.drawImage(b.sprite, px - s.size, py - s.size, s.size * 2, s.size * 2);
          }
        }
      }
      if (skyTextAge >= 0) {
        skyTextAge += dt;
        if (skyTextAge > 4.2) skyTextAge = -1;
        else {
          const alpha = clamp(skyTextAge / 0.3, 0, 1) * clamp((4.2 - skyTextAge) / 1.0, 0, 1);
          const rel = clamp((skyTextAge - 3.1) / 1.1, 0, 1);
          fwCtx.fillStyle = CFG.theme.textColor;
          for (const [x, y, sd] of skyTextPoints) {
            const ang = sd * TAU;
            const px = innerWidth * 0.5 + x + Math.cos(ang) * rel * 32;
            const py = innerHeight * 0.46 + y + (14 + Math.sin(ang) * 26) * rel;
            fwCtx.globalAlpha = alpha * (0.72 + 0.28 * Math.cos(skyTextAge * 5 + sd * 24));
            fwCtx.fillRect(px, py, 1.8, 1.8);
          }
        }
      }

      if (isSoftwareGl) setTimeout(() => tick(performance.now()), 80);
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
  </script>
</body>
</html>`;
}
