const BURST_SECONDS = 1.75;
const TEXT_SECONDS = 4.2;
const CENTER_BURST_START = 2.32;
const GOLD = '#f2d28b';
const IVORY = '#fffaf0';

const unit = (value) => Math.max(0, Math.min(1, value));
const easeOut = (value) => 1 - (1 - unit(value)) ** 3;
const clean = (value, max) => Array.from((value || '').trim().replace(/\s+/g, ' ')).slice(0, max).join('');

function sparkSprite(color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 48;
  const ctx = sprite.getContext('2d');
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.11, IVORY);
  glow.addColorStop(0.24, color);
  glow.addColorStop(0.45, color + '38');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 48, 48);
  return sprite;
}

function paintSpark(ctx, sprite, x, y, radius) {
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
}

const textFont = (size) =>
  '400 ' +
  size +
  'px "Long Cang", "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", "Noto Serif SC", Georgia, serif';

function wrapText(text, maxWidth, size, widthOf) {
  if (widthOf(text) <= maxWidth * 1.18) return [text];
  const chars = Array.from(text);
  let lines = [text];
  let best = Infinity;
  for (let i = 1; i < chars.length; i++) {
    const left = chars.slice(0, i).join('').trim();
    const right = chars.slice(i).join('').trim();
    if (!left || !right) continue;
    const penalty =
      /^[，、。！？；：·,.!?;:]/.test(right) ||
      (/[a-z0-9]$/i.test(chars[i - 1]) && /^[a-z0-9]/i.test(chars[i]));
    const score = Math.max(widthOf(left), widthOf(right)) + (penalty ? size * 1.35 : 0);
    if (score < best) {
      best = score;
      lines = [left, right];
    }
  }
  return lines;
}

function sampleText(mask, ctx, lines, size, width) {
  const lineHeight = size * 1.20;
  const height = lineHeight * lines.length;
  mask.width = Math.ceil(width + 18);
  mask.height = Math.ceil(height + size * 0.36 + 18);
  ctx.font = textFont(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(0.7, size * 0.01);
  ctx.lineJoin = 'round';
  lines.forEach((line, i) => {
    const y = mask.height / 2 + (i - (lines.length - 1) / 2) * lineHeight;
    ctx.fillText(line, mask.width / 2, y);
    ctx.strokeText(line, mask.width / 2, y);
  });
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data;
  const points = [];
  const step = Math.max(1, Math.sqrt((mask.width * mask.height) / 36000));
  for (let y = 0; y < mask.height; y += step) {
    for (let x = 0; x < mask.width; x += step) {
      if (pixels[(Math.floor(y) * mask.width + Math.floor(x)) * 4 + 3] > 120) {
        points.push([
          x - mask.width / 2 + (Math.random() - 0.5) * step,
          y - mask.height / 2 + (Math.random() - 0.5) * step,
          Math.random(),
        ]);
      }
    }
  }
  return { points, height };
}

function layoutText(sender, message, width, height) {
  const mask = document.createElement('canvas');
  const ctx = mask.getContext('2d', { willReadFrequently: true });
  const widthOf = (text) => ctx.measureText(text).width;
  const preferred = Math.min(width * (width >= 820 ? 0.072 : 0.12), height * 0.126, 112);
  const maxWidth = width * 0.86;
  ctx.font = textFont(preferred);
  const groups = [sender, message].filter(Boolean).map((text) => wrapText(text, maxWidth, preferred, widthOf));
  const widest = Math.max(1, ...groups.flat().map(widthOf));
  const rowCount = groups.reduce((sum, lines) => sum + lines.length, 0);
  const size = Math.min(preferred, (preferred * maxWidth) / widest, (height * 0.65) / (1.20 * rowCount + 0.3));
  ctx.font = textFont(size);
  const widths = groups.map((lines) => Math.max(1, ...lines.map(widthOf)));
  const labels = groups.map((lines, i) => sampleText(mask, ctx, lines, size, widths[i]));
  const gap = labels.length > 1 ? size * 0.30 : 0;
  const totalHeight = rowCount * size * 1.20 + gap;
  const centerY = height * 0.48;
  let top = centerY - totalHeight / 2;
  for (const label of labels) {
    label.y = top + label.height / 2;
    top += label.height + gap;
  }
  return labels;
}

function makeBurst(x, y, start, color, sprite, scale, outer = 104) {
  const inner = Math.round(outer * 0.52);
  const sparks = Array.from({ length: outer + inner }, (_, i) => {
    const core = i >= outer;
    const count = core ? inner : outer;
    const angle = ((i % outer) + Math.random()) * ((2 * Math.PI) / count);
    const seed = Math.random();
    const speed = core ? 0.28 + seed * 0.44 : 0.76 + seed * 0.36;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.82 + Math.random() * (BURST_SECONDS - 0.82),
      size: core ? 2.5 + seed * 2.4 : 4 + seed * 3.4,
      seed,
      core,
    };
  });
  return { x, y, start, color, sprite, scale, sparks };
}

function makeSideBursts(palette, compact) {
  const sides = ['left', 'right', 'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right'];
  return sides.slice(0, compact ? 8 : sides.length).map((direction, index) => {
    const offset = ((index * 29) % 53) / 53;
    const tier = ((index * 19) % 47) / 47;
    const side = compact ? 0.22 + 0.12 * offset : 0.16 + 0.18 * offset;
    const x = direction === 'left' ? side : 1 - side;
    const y = 0.18 + 0.36 * tier;
    const start = 0.42 + 0.46 * index;
    const [color, sprite] = palette[index % palette.length];
    const radius = (compact ? 0.74 : 0.88) + 0.30 * tier;
    return makeBurst(x, y, start, color, sprite, radius, compact ? 44 : 66);
  });
}

const burstRadius = (burst, width, height) => Math.min(width * 0.46, height * 0.35, 330) * burst.scale;
const burstTravel = (radius, age) => (1 - Math.exp(-Math.max(0, age) * 3.1)) * radius;

function drawLaunch(ctx, age, x, y, height, color, sprite) {
  const travel = easeOut(1 + age / 0.54);
  const rise = Math.min(height * 0.38, 285);
  const head = y + (1 - travel) * rise;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.82 * travel;
  ctx.beginPath();
  ctx.moveTo(x - 10 * (1 - travel), head);
  ctx.lineTo(x - 13 * (1 - travel), head + 20 * travel);
  ctx.stroke();
  for (let i = 4; i >= 0; i--) {
    ctx.globalAlpha = (1 - i * 0.18) * travel;
    paintSpark(ctx, sprite, x - 10 * (1 - travel), head + i * 5, 7 - i * 0.8);
  }
}

function drawBurst(ctx, burst, time, width, height, radius = burstRadius(burst, width, height)) {
  const age = time - burst.start;
  if (age < -0.54 || age >= BURST_SECONDS) return;
  const x = burst.x * width;
  const y = burst.y * height;
  ctx.strokeStyle = burst.color;
  ctx.lineWidth = 1.35;
  if (age < 0) {
    drawLaunch(ctx, age, x, y, height, burst.color, burst.sprite);
    return;
  }

  const travel = burstTravel(radius, age);
  const tail = burstTravel(radius, age - 0.11);
  const fall = age * age * 42;
  const bloom = 1 - unit(age / 0.21);
  if (bloom > 0) {
    ctx.globalAlpha = bloom * 0.9;
    paintSpark(ctx, burst.sprite, x, y, 20 + 42 * (1 - bloom));
  }
  for (const spark of burst.sparks) {
    if (age >= spark.life) continue;
    const px = x + spark.vx * travel;
    const py = y + spark.vy * travel + fall;
    const brightness =
      unit((spark.life - age) / 0.53) * (0.74 + 0.26 * Math.cos(spark.seed * 32 + age * 24));
    ctx.globalAlpha = brightness * 0.53;
    ctx.beginPath();
    ctx.moveTo(x + spark.vx * tail, y + spark.vy * tail + fall - age * 9);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.globalAlpha = brightness;
    paintSpark(ctx, burst.sprite, px, py, spark.size);
    if (spark.core && spark.seed > 0.65 && age > 0.27) {
      ctx.globalAlpha = brightness * 0.72;
      paintSpark(ctx, burst.sprite, px + spark.vx * 8, py + 9 + age * 10, 2.8);
    }
  }
}

function drawBlessing(ctx, labels, width, age, alpha, reduced, theme, sprite) {
  const release = reduced ? 0 : unit((age - TEXT_SECONDS + 1.05) / 1.05);
  const flash = reduced ? 0 : Math.exp(-age * 5);
  const expansion = 1 - 0.16 * flash;
  const centerY =
    (labels[0].y - labels[0].height / 2 + labels.at(-1).y + labels.at(-1).height / 2) / 2;
  ctx.fillStyle = theme.textColor;
  for (const label of labels) {
    for (const [x, y, seed] of label.points) {
      const angle = seed * Math.PI * 2;
      const px = width / 2 + x * expansion + Math.cos(angle) * release * 38;
      const py = centerY + (label.y + y - centerY) * expansion + (16 + Math.sin(angle) * 31) * release;
      const size = 0.92 + seed * 0.82;
      const twinkle = reduced ? 0.94 : 0.72 + 0.27 * Math.cos(age * 5 + seed * 31);
      ctx.globalAlpha = Math.min(1, alpha * twinkle * (1 + 0.26 * flash));
      ctx.fillRect(px - size * 0.5, py - size * 0.5, size, size);
      if (seed > 0.93) paintSpark(ctx, sprite, px, py, 3.8 + flash * 2);
    }
  }
}

function emitBurstSound(burst, elapsed, isCenter, onSound) {
  const age = elapsed - burst.start;
  if (age < -0.54 || age >= BURST_SECONDS) return;
  const pan = Math.max(-0.75, Math.min(0.75, (burst.x - 0.5) * 1.5));
  if (!burst.launched) {
    burst.launched = true;
    onSound('launch', { pan, big: isCenter });
  }
  if (age >= 0 && !burst.bursted) {
    burst.bursted = true;
    onSound('burst', { pan, big: isCenter });
  }
}

export class BlessingFinale {
  constructor(canvas, getTheme, onSound = () => {}) {
    this.canvas = canvas;
    this.getTheme = getTheme;
    this.onSound = onSound;
    this.frame = 0;
  }

  cancel() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.canvas.hidden = true;
  }

  play(blessing, complete, { standalone = false } = {}) {
    this.cancel();
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      complete();
      return;
    }
    const sender = clean(blessing.sender, 16);
    const message = clean(blessing.fireworkText, 24) || '金羊献瑞 · 新年快乐';
    this.canvas.setAttribute('aria-label', [sender, message].filter(Boolean).join(' · '));
    this.canvas.hidden = false;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const currentTheme = this.getTheme();
    const hexPalette = currentTheme?.fireworkHex || ['#f2d28b', '#8cb9f5', '#f7efe0', '#e39a93'];
    const palette = hexPalette.map((hex) => [hex, sparkSprite(hex)]);

    const bursts = reduced
      ? []
      : standalone
        ? makeSideBursts(palette, (this.canvas.clientWidth || window.innerWidth) <= 820)
        : [
            makeBurst(0.17, 0.24, 0.48, palette[0][0], palette[0][1], 1.04),
            makeBurst(0.81, 0.21, 0.68, palette[1][0], palette[1][1], 0.94),
            makeBurst(0.30, 0.39, 0.92, palette[3][0], palette[3][1], 0.86),
            makeBurst(0.72, 0.42, 1.12, palette[0][0], palette[0][1], 1.08),
            makeBurst(0.12, 0.50, 1.44, palette[1][0], palette[1][1], 0.72),
            makeBurst(0.88, 0.54, 1.64, palette[2][0], palette[2][1], 0.84),
          ];
    const centerBurst = reduced
      ? null
      : makeBurst(
          0.5,
          0.48,
          standalone ? bursts.at(-1).start + 0.92 : CENTER_BURST_START,
          GOLD,
          palette[0][1],
          1,
          296
        );
    const textStart = centerBurst ? centerBurst.start + 0.28 : 0;
    let width = 0;
    let height = 0;
    let labels;
    let previous;
    let theme;
    let letterSpark;
    let elapsed = 0;
    let textChimed = false;
    const render = (now) => {
      if (previous !== undefined) elapsed += Math.min(0.12, (now - previous) / 1000);
      previous = now;
      if (elapsed >= textStart + TEXT_SECONDS) {
        this.cancel();
        complete();
        return;
      }
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        labels = layoutText(sender, message, w, h);
      }
      const selected = this.getTheme();
      if (selected !== theme) {
        theme = selected;
        letterSpark = sparkSprite(theme.accent);
        if (centerBurst) {
          centerBurst.color = theme.accent;
          centerBurst.sprite = letterSpark;
        }
      }
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      const age = elapsed - textStart;
      ctx.globalCompositeOperation = reduced ? 'source-over' : 'lighter';
      if (centerBurst) {
        for (const burst of bursts) {
          emitBurstSound(burst, elapsed, false, this.onSound);
          drawBurst(ctx, burst, elapsed, width, height);
        }
        const radius = Math.min(width * 0.47, height * 0.59, 460);
        emitBurstSound(centerBurst, elapsed, true, this.onSound);
        drawBurst(ctx, centerBurst, elapsed, width, height, radius);
      }
      if (age >= 0) {
        if (!textChimed) {
          textChimed = true;
          this.onSound('chime');
        }
        const ignition = reduced ? 1 : 0.48 + 0.52 * unit(age / 0.22);
        const alpha = ignition * unit((TEXT_SECONDS - age) / 1.05);
        drawBlessing(ctx, labels, width, age, alpha, reduced, theme, letterSpark);
      }
      this.frame = requestAnimationFrame(render);
    };
    this.frame = requestAnimationFrame(render);
  }
}
