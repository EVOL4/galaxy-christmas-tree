/**
 * 纯数学 3D 粒子金羊雕塑与祥云丝带几何生成器（零 DOM / 零 WebGL 依赖，可被主场景、单元测试与导出单页共享）
 */

export const TAU = Math.PI * 2;
export const SHEEP_CENTER_Y = 3.85;
export const SHEEP_CROWN_Y = 8.45;

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** 确定性伪随机数生成器（xorshift32 + Box-Muller） */
export class SeededRNG {
  constructor(seed = 2027) {
    this.s = seed | 0 || 1;
  }
  rand() {
    let x = this.s;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.s = x;
    return (x >>> 0) / 4294967296;
  }
  between(a, b) {
    return a + (b - a) * this.rand();
  }
  int(n) {
    return Math.floor(this.rand() * n);
  }
  normal(mean = 0, std = 1) {
    const u1 = Math.max(1e-7, this.rand());
    const u2 = this.rand();
    return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
  }
  pick(arr, weights) {
    if (!weights) return arr[this.int(arr.length)];
    let r = this.rand();
    for (let i = 0; i < arr.length; i++) {
      r -= weights[i];
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  }
  unitSphere() {
    const u = this.between(-1, 1);
    const phi = this.between(0, TAU);
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    return [s * Math.cos(phi), u, s * Math.sin(phi)];
  }
}

/** 环绕金羊的祥云流光丝带参数曲线 */
export function auspiciousRibbonPoint(t, track = 0) {
  const shift = track === 0 ? 0.3 : Math.PI + 0.3;
  const turns = track === 0 ? 2.15 : 1.85;
  const angle = TAU * turns * t + shift;
  const wave = Math.sin(t * Math.PI);
  const r = (track === 0 ? 4.35 : 5.15) - 1.15 * Math.pow(t, 1.35) + 0.42 * Math.sin(t * TAU * 1.5);
  const y = 0.72 + 6.55 * t + 0.32 * Math.sin(t * TAU * 2.0 + shift) * wave;
  return [r, angle, y];
}

export function auspiciousRibbonWidth(t) {
  const env = Math.sin(clamp(t, 0, 1) * Math.PI);
  return (0.14 + 0.17 * env) * (0.85 + 0.15 * Math.sin(t * TAU * 3.0));
}

/** 蓬松云朵羊毛绒团中心列表 [x, y, z, radius] */
export const WOOL_PUFFS = [
  // 核心饱满躯干大云团
  [0, 3.42, -0.25, 1.72],
  [0, 3.52, 0.92, 1.48],
  [0, 3.48, -1.32, 1.46],
  // 左右侧蓬松云朵轮廓
  [-1.25, 3.52, 0.45, 1.14],
  [1.25, 3.52, 0.45, 1.14],
  [-1.32, 3.45, -0.78, 1.16],
  [1.32, 3.45, -0.78, 1.16],
  [-0.95, 3.22, -1.68, 1.02],
  [0.95, 3.22, -1.68, 1.02],
  // 背部圆润起伏
  [0, 4.46, -0.18, 1.24],
  [-0.86, 4.24, -0.28, 1.04],
  [0.86, 4.24, -0.28, 1.04],
  [0, 4.35, -1.15, 1.10],
  [0, 4.38, 0.85, 1.10],
  [-0.82, 4.18, 0.95, 0.96],
  [0.82, 4.18, 0.95, 0.96],
  // 蓬松前胸围领与柔软小肚腩
  [0, 3.38, 1.82, 1.12],
  [-0.82, 3.16, 1.48, 0.92],
  [0.82, 3.16, 1.48, 0.92],
  [0, 2.52, 0.25, 1.16],
  [0, 2.54, -0.82, 1.14],
  [-0.95, 2.66, 0.15, 0.88],
  [0.95, 2.66, 0.15, 0.88],
  [-0.88, 2.66, -0.95, 0.88],
  [0.88, 2.66, -0.95, 0.88],
];

/** 头顶可爱蓬松卷毛刘海 [x, y, z, radius] */
export const CROWN_PUFFS = [
  [0, 6.04, 2.38, 0.72],
  [-0.50, 5.88, 2.42, 0.56],
  [0.50, 5.88, 2.42, 0.56],
  [0, 5.88, 2.94, 0.52],
  [-0.38, 5.74, 2.90, 0.42],
  [0.38, 5.74, 2.90, 0.42],
  [0, 5.86, 1.86, 0.58],
];

/** 螺旋金角中心线点计算：side = -1(左) 或 +1(右), s ∈ [0, 1] */
export function hornSpinePoint(side, s) {
  // 从太阳穴向上外展，再向后下优雅盘旋，最后微翘向前，呈经典吉祥金羊卷角
  const theta = s * Math.PI * 1.62;
  const baseX = side * 0.56;
  const baseY = 5.66;
  const baseZ = 2.34;

  const outward = side * (0.48 + 0.96 * Math.sin(s * Math.PI * 0.72) + 0.22 * s);
  const loopR = 0.72 * (1 - 0.16 * s);
  const y = baseY + 0.46 * Math.sin(theta + 0.42) + 0.18 * (1 - s) - 0.24 * s;
  const z = baseZ - 0.55 * (1 - Math.cos(theta)) + 0.18 * Math.sin(theta * 1.2) - 0.16 * s;
  const x = baseX + outward + side * 0.12 * Math.cos(theta) * loopR;
  const radius = 0.27 * (1 - 0.74 * Math.pow(s, 0.88)) + 0.04;
  return [x, y, z, radius];
}

/**
 * 生成完整 3D 粒子金羊与星河底座数据
 * kind 语义：
 *  0  底座星河同心波纹与祥云盘
 *  1  金羊主体绒毛与躯干（含呼吸微动）
 *  2  金羊高光面庞、螺旋金角与亮边
 *  3  金羊内体积暖光填充
 *  4  遥远背景星辰
 *  5  飘落金梅星瓣/暖光微尘
 *  6  底座祥瑞中心光核
 *  7  底座星芒
 *  8  新春项圈、腮红与灵动五官细节
 * 10  星芒十字闪烁
 * 11  珠光金铃、眼神高光与祥云金珠
 * 12  前景柔焦光斑
 * 13  底座外圈星尘
 * 14  漂浮灯火微尘
 */
export function generateSheepParticleData(qualityScale = 0.38) {
  const rng = new SeededRNG(2027);
  const extra = new SeededRNG(8202027);
  const positions = [];
  const scatterPositions = [];
  const colorSpecs = [];
  const sizes = [];
  const phases = [];
  const kinds = [];
  const speeds = [];

  const n = (base) => Math.max(1, Math.round(base * qualityScale));

  const makeScatter = (tx, ty, tz, kind, rGen) => {
    if (kind === 4 || kind === 5 || kind === 12) {
      return [tx, ty, tz];
    }
    const angle = Math.atan2(tz, tx) + rGen.normal(0, 0.65) + ty * 0.22;
    const baseR =
      kind === 0 || kind === 13 || kind === 14
        ? rGen.between(6.5, 19.0)
        : rGen.between(3.4, 13.5);
    const phi = rGen.between(-0.62, 0.72);
    const sy = SHEEP_CENTER_Y + Math.sin(phi) * baseR * 0.62 + rGen.normal(0, 0.45);
    const horiz = Math.cos(phi) * baseR;
    return [horiz * Math.cos(angle), sy, horiz * Math.sin(angle)];
  };

  const add = (x, y, z, role, gain, blend, size, kind, speed = 0, rGen = rng) => {
    positions.push(x, y, z);
    const [sx, sy, sz] = makeScatter(x, y, z, kind, rGen);
    scatterPositions.push(sx, sy, sz);
    colorSpecs.push(role, gain, blend);
    sizes.push(size);
    phases.push(rGen.between(0, TAU));
    kinds.push(kind);
    speeds.push(speed);
  };

  // 1. 星河底座 11 道祥瑞波纹同心环 (kind 0)
  const rings = [2.2, 3.0, 3.9, 4.9, 6.0, 7.2, 8.5, 9.9, 11.4, 13.0, 14.8];
  const ringWeight = rings.map((r) => Math.pow(r, 0.8));
  const ringSum = ringWeight.reduce((a, b) => a + b, 0);
  const pickRing = () => {
    let r = rng.rand() * ringSum;
    for (let i = 0; i < rings.length; i++) {
      r -= ringWeight[i];
      if (r <= 0) return i;
    }
    return rings.length - 1;
  };

  for (let i = 0; i < n(42000); i++) {
    const base = rings[pickRing()];
    const a = rng.between(0, TAU);
    let r =
      base +
      0.08 * Math.sin(4 * a + base * 0.7) +
      0.04 * Math.sin(8 * a - base) +
      rng.normal(0, 0.11 + base * 0.015);
    const edge = smooth((r - 10.2) / 6.2);
    r += 0.08 * Math.pow(Math.max(0, r - 9.8), 2);
    const role = rng.pick([0, 2, 1], [0.46, 0.34, 0.20]);
    const gain = rng.between(0.40, 0.88) * (1 - edge);
    add(r * Math.cos(a), rng.normal(0.02, 0.04), r * Math.sin(a), role, gain, 0.25, rng.between(0.045, 0.095), 0);
  }

  // 2. 底座祥云云纹团簇（6 朵环绕金羊足下的祥云）
  for (let c = 0; c < 6; c++) {
    const ca = (c / 6) * TAU + 0.26;
    const cr = 4.65 + (c % 2) * 1.15;
    const cx = Math.cos(ca) * cr;
    const cz = Math.sin(ca) * cr;
    const lobes = [
      [0, 0.32, 0, 0.92, 0.42, 0.62],
      [-0.72, 0.24, 0.18, 0.66, 0.34, 0.48],
      [0.74, 0.26, -0.14, 0.68, 0.35, 0.50],
      [0.25, 0.48, 0.06, 0.58, 0.36, 0.46],
    ];
    for (let i = 0; i < n(1450); i++) {
      const [lx, ly, lz, rx, ry, rz] = lobes[rng.int(lobes.length)];
      const [ux, uy, uz] = rng.unitSphere();
      const shell = Math.pow(rng.rand(), 0.24);
      const px = lx + ux * rx * shell;
      const py = ly + uy * ry * shell;
      const pz = lz + uz * rz * shell;
      const cosA = Math.cos(ca);
      const sinA = Math.sin(ca);
      const wx = cx + px * cosA - pz * sinA;
      const wz = cz + px * sinA + pz * cosA;
      const role = rng.pick([2, 0, 4], [0.48, 0.38, 0.14]);
      add(wx, Math.max(0.04, py), wz, role, rng.between(0.52, 0.98), 0.25, rng.between(0.055, 0.105), 0);
    }
  }

  // 底座星云柔雾盘与星芒
  for (let i = 0; i < n(22000); i++) {
    let r = Math.sqrt(rng.between(3.2, 15.8 * 15.8));
    const a = rng.between(0, TAU);
    const edge = smooth((r - 10.2) / 6.0);
    r += 0.08 * Math.pow(Math.max(0, r - 9.8), 2);
    const role = rng.pick([0, 2, 1], [0.42, 0.32, 0.26]);
    const gain = rng.between(0.22, 0.62) * (1 - edge);
    add(r * Math.cos(a), rng.normal(0.01, 0.045), r * Math.sin(a), role, gain, 0.2, rng.between(0.044, 0.092), 0);
  }

  for (let i = 0; i < n(2800); i++) {
    let r = Math.sqrt(rng.between(2.2 * 2.2, 15.2 * 15.2));
    const a = rng.between(0, TAU);
    const fade = 1 - smooth((r - 10.2) / 6.0);
    const role = rng.pick([4, 2, 0], [0.48, 0.30, 0.22]);
    add(r * Math.cos(a), rng.between(0.03, 0.12), r * Math.sin(a), role, 1.12 * fade, 0.2, rng.between(0.095, 0.20), 7);
  }

  // 底座中心温润光核
  add(0, 0.26, 0.1, 0, 0.45, 0.0, 1.45, 6);
  add(0, 0.30, 0.1, 4, 0.85, 0.2, 0.56, 6);

  // 3. 金羊蓬松云朵身躯绒毛 (kind 1 表面蓬松外壳 + kind 3 内部暖金体积)
  const bodySurfaceCount = n(52000);
  for (let i = 0; i < bodySurfaceCount; i++) {
    const puff = WOOL_PUFFS[rng.int(WOOL_PUFFS.length)];
    const [cx, cy, cz, pr] = puff;
    const [ux, uy, uz] = rng.unitSphere();
    // 78% 聚集在云团蓬松外表面，形成立体可爱的云朵轮廓
    const radial = rng.rand() < 0.78 ? 0.84 + 0.18 * Math.pow(rng.rand(), 0.55) : Math.pow(rng.rand(), 0.45) * 0.86;
    const x = cx + ux * pr * radial + rng.normal(0, 0.028);
    const y = cy + uy * pr * radial + rng.normal(0, 0.028);
    const z = cz + uz * pr * radial + rng.normal(0, 0.028);
    // 上表面偏亮暖金/月白高光，下腹偏琥珀暖金，强化立体层次
    const topLight = smooth((y - 2.3) / 2.6);
    const role = rng.pick([0, 1, 2, 4], [0.46, 0.24, 0.20, 0.10]);
    const gain = rng.between(0.55, 1.05) * (0.72 + 0.36 * topLight);
    add(x, y, z, role, gain, 0.24, rng.between(0.052, 0.104), 1);
  }

  // 身躯内部温暖金光体积填充 (kind 3)
  for (let i = 0; i < n(14000); i++) {
    const [ux, uy, uz] = rng.unitSphere();
    const r = Math.pow(rng.rand(), 0.42);
    const x = ux * 1.65 * r;
    const y = 3.42 + uy * 1.25 * r;
    const z = -0.22 + uz * 2.02 * r;
    const role = rng.pick([0, 1], [0.58, 0.42]);
    add(x, y, z, role, rng.between(0.32, 0.68), 0.15, rng.between(0.048, 0.095), 3);
  }

  // 4. 蓬松小尾巴 (Pom-Pom Tail)
  for (let i = 0; i < n(2800); i++) {
    const [ux, uy, uz] = rng.unitSphere();
    const rad = rng.rand() < 0.78 ? rng.between(0.76, 1.02) : Math.pow(rng.rand(), 0.5) * 0.76;
    const x = ux * 0.56 * rad;
    const y = 3.88 + uy * 0.54 * rad;
    const z = -2.56 + uz * 0.58 * rad;
    const role = rng.pick([0, 2, 4], [0.48, 0.34, 0.18]);
    add(x, y, z, role, rng.between(0.68, 1.12), 0.22, rng.between(0.055, 0.10), 1);
  }

  // 5. 圆润萌趣金羊头部与玉脂面庞 (Head & Face, kind 2)
  const headCx = 0;
  const headCy = 4.92;
  const headCz = 2.52;
  for (let i = 0; i < n(16500); i++) {
    const [ux, uy, uz] = rng.unitSphere();
    const radial = rng.rand() < 0.84 ? rng.between(0.88, 1.01) : Math.pow(rng.rand(), 0.45) * 0.88;
    // 略带可爱婴儿肥的梨形圆脸：下半颊略宽，吻部柔和微翘
    const cheekBoost = uy < 0 ? 1.08 : 0.96;
    const snoutPull = uz > 0.25 && uy < 0.2 ? 1.12 : 1.0;
    const x = headCx + ux * 1.12 * cheekBoost * radial;
    const y = headCy + uy * 1.02 * radial;
    const z = headCz + uz * 1.18 * snoutPull * radial;
    // 留出眼睛深邃位置，让眼睛和眼眸高光更加明亮可爱
    const dEyeL = Math.hypot(x + 0.46, y - 5.04, z - 3.55);
    const dEyeR = Math.hypot(x - 0.46, y - 5.04, z - 3.55);
    if (dEyeL < 0.21 || dEyeR < 0.21) continue;
    const role = rng.pick([2, 0], [0.76, 0.24]);
    const gain = rng.between(0.68, 1.06);
    add(x, y, z, role, gain, 0.28, rng.between(0.048, 0.088), 2);
  }

  // 6. 头顶蓬松卷毛刘海 (Crown Wool Tufts)
  for (let i = 0; i < n(9500); i++) {
    const [cx, cy, cz, pr] = CROWN_PUFFS[rng.int(CROWN_PUFFS.length)];
    const [ux, uy, uz] = rng.unitSphere();
    const rad = rng.rand() < 0.8 ? rng.between(0.80, 1.02) : Math.pow(rng.rand(), 0.45) * 0.80;
    const role = rng.pick([0, 4, 2], [0.52, 0.28, 0.20]);
    add(
      cx + ux * pr * rad,
      cy + uy * pr * rad,
      cz + uz * pr * rad,
      role,
      rng.between(0.72, 1.18),
      0.24,
      rng.between(0.052, 0.098),
      1
    );
  }

  // 7. 标志性一对精致螺旋金角 (Twin Curled Golden Ram Horns, kind 2)
  for (const side of [-1, 1]) {
    for (let i = 0; i < n(5400); i++) {
      const s = Math.pow(rng.rand(), 0.82);
      const [hx, hy, hz, hr] = hornSpinePoint(side, s);
      const phi = rng.between(0, TAU);
      // 螺旋棱纹起伏，让金角质感极度精致
      const ridge = 1.0 + 0.14 * Math.sin(s * 34.0);
      const rLocal = hr * ridge * (rng.rand() < 0.86 ? rng.between(0.86, 1.02) : rng.rand() * 0.85);
      // 构造局部法向圆截面
      const [nx, ny, nz] = hornSpinePoint(side, Math.min(1, s + 0.015));
      let tx = nx - hx;
      let ty = ny - hy;
      let tz = nz - hz;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;
      // 与近似上方向叉乘求正交基
      let bx = -tz;
      let by = 0;
      let bz = tx;
      const bLen = Math.hypot(bx, by, bz) || 1;
      bx /= bLen; bz /= bLen;
      const cx2 = ty * bz - tz * by;
      const cy2 = tz * bx - tx * bz;
      const cz2 = tx * by - ty * bx;

      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const px = hx + (bx * cosP + cx2 * sinP) * rLocal;
      const py = hy + (by * cosP + cy2 * sinP) * rLocal;
      const pz = hz + (bz * cosP + cz2 * sinP) * rLocal;

      const isRidge = Math.sin(s * 34.0) > 0.35;
      const role = isRidge ? 4 : rng.pick([4, 0], [0.72, 0.28]);
      add(px, py, pz, role, rng.between(0.95, 1.42), 0.18, rng.between(0.052, 0.095), 2);
    }
  }

  // 8. 灵动双耳 (Cute Sculpted Ears)
  for (const side of [-1, 1]) {
    for (let i = 0; i < n(2200); i++) {
      const u = rng.between(-1, 1); // 沿耳长
      const v = rng.between(-1, 1); // 沿耳宽
      if (u * u + v * v > 1) continue;
      const taper = Math.sqrt(Math.max(0, 1 - u * u));
      const lx = (u * 0.5 + 0.5) * 0.96 * side;
      const ly = -0.32 * (u * 0.5 + 0.5) + v * 0.36 * taper;
      const lz = -0.18 * (u * 0.5 + 0.5) + rng.normal(0, 0.06);
      const innerEar = v > -0.25 && v < 0.35 && u > -0.35 && u < 0.55;
      const role = innerEar && rng.rand() < 0.65 ? 3 : rng.pick([2, 0], [0.65, 0.35]);
      add(
        side * 1.02 + lx,
        4.94 + ly,
        2.32 + lz,
        role,
        rng.between(0.68, 1.08),
        0.22,
        rng.between(0.048, 0.086),
        2
      );
    }
  }

  // 9. 萌趣五官：闪亮双眸高光、浅绯腮红、心形小鼻与微笑弧线
  for (const side of [-1, 1]) {
    // 眼眶柔和星环（让深邃夜空映出圆润黑眼珠，边缘带精致星光）
    for (let i = 0; i < n(260); i++) {
      const a = rng.between(0, TAU);
      const rx = 0.195;
      const ry = 0.215;
      const x = side * 0.46 + Math.cos(a) * rx;
      const y = 5.04 + Math.sin(a) * ry;
      const z = 3.55 + Math.cos(a * 0.5) * 0.04;
      add(x, y, z, 4, rng.between(0.75, 1.15), 0.2, rng.between(0.045, 0.072), 8);
    }
    // 亮晶晶大眼高光珠（主高光 + 副星点，瞬间萌感拉满）
    add(side * 0.46 - side * 0.06, 5.10, 3.66, 2, 1.55, 0.05, 0.22, 11, 0.45);
    add(side * 0.46 + side * 0.06, 4.97, 3.65, 4, 1.25, 0.05, 0.13, 11, 0.72);
    // 额外密集星尘加强眼神光
    for (let i = 0; i < n(85); i++) {
      const [ux, uy, uz] = rng.unitSphere();
      add(
        side * 0.46 - side * 0.05 + ux * 0.065,
        5.09 + uy * 0.065,
        3.65 + uz * 0.03,
        2,
        1.45,
        0.08,
        rng.between(0.05, 0.085),
        11,
        0.4
      );
    }

    // 浅绯腮红 (Rosy Cheeks)
    for (let i = 0; i < n(480); i++) {
      const [ux, uy, uz] = rng.unitSphere();
      const rad = Math.pow(rng.rand(), 0.55);
      add(
        side * 0.78 + ux * 0.24 * rad,
        4.66 + uy * 0.15 * rad,
        3.40 + uz * 0.12 * rad,
        3,
        rng.between(0.82, 1.26),
        0.10,
        rng.between(0.058, 0.098),
        8
      );
    }
  }

  // 小巧可爱的粉金鼻子与 "ω" 微笑弧线
  for (let i = 0; i < n(220); i++) {
    const [ux, uy, uz] = rng.unitSphere();
    const rad = Math.pow(rng.rand(), 0.5);
    add(ux * 0.10 * rad, 4.66 + uy * 0.075 * rad, 3.74 + uz * 0.05 * rad, 3, 1.28, 0.15, rng.between(0.048, 0.076), 8);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < n(160); i++) {
      const t = rng.rand();
      const x = side * (t * 0.25);
      const y = 4.49 - Math.sin(t * Math.PI) * 0.095 + 0.03 * t;
      const z = 3.71 - t * 0.08;
      add(x, y, z, 4, 1.22, 0.12, rng.between(0.045, 0.072), 8);
    }
  }

  // 10. 新春祈福项圈与金铃 (Festive Collar & Golden Bell)
  for (let i = 0; i < n(1800); i++) {
    const a = rng.between(0, TAU);
    const r = 1.04 + rng.normal(0, 0.055);
    const x = Math.cos(a) * r;
    const z = 1.72 + Math.sin(a) * r * 0.92;
    const y = 3.88 - Math.sin(a) * 0.34 + rng.normal(0, 0.05);
    add(x, y, z, 3, rng.between(0.88, 1.32), 0.12, rng.between(0.055, 0.095), 8);
  }
  // 胸前祈福大金铃
  for (let i = 0; i < n(1100); i++) {
    const [ux, uy, uz] = rng.unitSphere();
    const rad = rng.rand() < 0.8 ? rng.between(0.82, 1.02) : Math.pow(rng.rand(), 0.5) * 0.82;
    add(ux * 0.34 * rad, 3.30 + uy * 0.34 * rad, 2.66 + uz * 0.34 * rad, 4, rng.between(1.15, 1.65), 0.10, rng.between(0.055, 0.10), 2);
  }
  add(0, 3.30, 2.68, 4, 1.65, 0.1, 0.42, 11, 0.8);

  // 11. 四条圆润短腿与金蹄（右前蹄轻抬呈“金羊踏春”拜年姿态）
  const legs = [
    { x: -0.96, z: -1.42, y0: 0.22, y1: 2.38, lift: false },
    { x: 0.96, z: -1.42, y0: 0.22, y1: 2.38, lift: false },
    { x: -0.92, z: 1.24, y0: 0.22, y1: 2.42, lift: false },
    { x: 0.94, z: 1.34, y0: 0.86, y1: 2.44, lift: true },
  ];
  for (const leg of legs) {
    for (let i = 0; i < n(2900); i++) {
      const h = rng.rand(); // 0=蹄底, 1=腿根
      const a = rng.between(0, TAU);
      const radius = (0.31 + 0.18 * Math.pow(h, 0.7)) * (rng.rand() < 0.82 ? rng.between(0.84, 1.02) : rng.rand() * 0.84);
      const forwardBend = leg.lift ? (1 - h) * 0.58 : 0;
      const x = leg.x + Math.cos(a) * radius;
      const y = leg.y0 + (leg.y1 - leg.y0) * h;
      const z = leg.z + forwardBend + Math.sin(a) * radius;
      const isHoof = h < 0.24;
      const role = isHoof ? 4 : rng.pick([2, 0], [0.68, 0.32]);
      const gain = isHoof ? rng.between(1.02, 1.42) : rng.between(0.62, 1.02);
      add(x, y, z, role, gain, 0.22, rng.between(0.048, 0.088), 2);
    }
  }

  // 12. 环绕金羊的祥云丝带粒子 (kind 1 & 2)
  for (let track = 0; track < 2; track++) {
    for (let i = 0; i < n(6500); i++) {
      const t = rng.rand();
      const [r0, a0, y0] = auspiciousRibbonPoint(t, track);
      const w = auspiciousRibbonWidth(t);
      const across = rng.between(-1, 1);
      const r = r0 + rng.normal(0, 0.06);
      const y = y0 + across * w + rng.normal(0, 0.04);
      const role = Math.abs(across) > 0.65 ? 4 : rng.pick([0, 2], [0.55, 0.45]);
      const gain = rng.between(0.45, 0.92) * Math.sin(t * Math.PI);
      add(r * Math.cos(a0), y, r * Math.sin(a0), role, gain, 0.25, rng.between(0.044, 0.086), track === 0 ? 1 : 2);
    }
  }

  // 13. 金羊周身珠光金珠 (kind 11) 与十字闪烁星芒 (kind 10)
  for (let i = 0; i < n(110); i++) {
    const puff = WOOL_PUFFS[rng.int(WOOL_PUFFS.length)];
    const [ux, uy, uz] = rng.unitSphere();
    const x = puff[0] + ux * puff[3] * rng.between(0.94, 1.06);
    const y = puff[1] + uy * puff[3] * rng.between(0.94, 1.06);
    const z = puff[2] + uz * puff[3] * rng.between(0.94, 1.06);
    // 避开面部与胸铃区域，保持五官清澈萌动
    if (z > 1.25 && y > 3.0) continue;
    const role = rng.pick([4, 2, 0], [0.56, 0.26, 0.18]);
    add(x, y, z, role, 0.92, 0.2, rng.between(0.08, 0.14), 11, rng.between(0.2, 0.85));
  }

  for (let i = 0; i < n(150); i++) {
    const a = rng.between(0, TAU);
    const r = rng.between(1.4, 4.6);
    const y = rng.between(1.2, 7.6);
    const role = rng.pick([4, 2, 0]);
    add(r * Math.cos(a), y, r * Math.sin(a), role, 1.32, 0.22, rng.between(0.30, 0.54), 10, rng.between(0.25, 1.25));
  }

  for (let i = 0; i < n(120); i++) {
    const r = rng.between(3.2, 14.5);
    const a = rng.between(0, TAU);
    const role = rng.pick([4, 2, 0], [0.46, 0.32, 0.22]);
    add(r * Math.cos(a), rng.between(0.06, 0.18), r * Math.sin(a), role, 1.18, 0.2, rng.between(0.22, 0.44), 10, rng.between(0.2, 1.1));
  }

  // 14. 遥远夜空星辰 (kind 4)
  for (let i = 0; i < n(12000); i++) {
    const role = rng.pick([2, 0, 4], [0.52, 0.28, 0.20]);
    add(
      rng.between(-46, 46),
      rng.between(-6, 34),
      rng.between(-46, 46),
      role,
      rng.between(0.42, 1.08),
      0.16,
      rng.between(0.085, 0.20),
      4
    );
  }

  // 15. 缓缓飘洒的新年鎏金星尘 (kind 5) 与前景柔焦灯火光斑 (kind 12)
  for (let i = 0; i < n(2800); i++) {
    const role = rng.pick([4, 2, 0], [0.46, 0.32, 0.22]);
    add(
      rng.between(-18, 18),
      rng.between(-3, 26),
      rng.between(-18, 18),
      role,
      rng.between(0.66, 1.22),
      0.2,
      rng.between(0.11, 0.25),
      5,
      rng.between(0.42, 1.05)
    );
  }

  for (let i = 0; i < n(60); i++) {
    const role = rng.pick([4, 0, 2], [0.45, 0.33, 0.22]);
    add(
      rng.between(-16, 16),
      rng.between(-2, 19),
      rng.between(-10, 12),
      role,
      0.26,
      0.15,
      rng.between(0.48, 1.08),
      12,
      rng.between(0.32, 0.80)
    );
  }

  // 16. 底座外圈星尘 (kind 13) 与漂浮暖灯萤火 (kind 14)
  for (let i = 0; i < n(8500); i++) {
    let r = Math.sqrt(extra.between(3.6 * 3.6, 16.0 * 16.0));
    const a = extra.between(0, TAU);
    const gain = extra.between(0.58, 1.08) * (1 - smooth((r - 10.2) / 6.2));
    r += 0.08 * Math.pow(Math.max(0, r - 9.8), 2);
    const role = extra.pick([4, 2, 0], [0.42, 0.34, 0.24]);
    add(r * Math.cos(a), extra.between(0.025, 0.10), r * Math.sin(a), role, gain, 0.2, extra.between(0.10, 0.21), 13, 0, extra);
  }

  for (let i = 0; i < n(4200); i++) {
    const r = Math.sqrt(extra.between(6.5 * 6.5, 21 * 21));
    const a = extra.between(0, TAU);
    const y = -Math.log(Math.max(1e-7, extra.rand())) + 0.08;
    const fade = (1 - smooth((r - 10) / 12.5)) * Math.exp(-y * 0.13);
    const role = extra.pick([4, 0, 2], [0.46, 0.30, 0.24]);
    add(r * Math.cos(a), y, r * Math.sin(a), role, fade * extra.between(0.38, 0.82), 0.15, extra.between(0.085, 0.20), 14, extra.between(0.2, 0.62), extra);
  }

  return {
    positions: new Float32Array(positions),
    scatterPositions: new Float32Array(scatterPositions),
    colorSpecs: new Float32Array(colorSpecs),
    sizes: new Float32Array(sizes),
    phases: new Float32Array(phases),
    kinds: new Float32Array(kinds),
    speeds: new Float32Array(speeds),
    particleCount: positions.length / 3 + 1,
  };
}
