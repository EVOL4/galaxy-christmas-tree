import * as THREE from 'three';
import {
  TAU,
  SHEEP_CENTER_Y,
  SHEEP_CROWN_Y,
  clamp,
  smooth,
  SeededRNG,
  generateSheepParticleData,
} from './sheepGeometry.js';

const DIGIT_SAMPLES = 512;
const DIGIT_PATHS = [
  'M -30 -42 C -13 -62 31 -57 28 -31 C 27 -15 12 -7 -7 -5 C 15 -8 37 1 35 24 C 32 53 -9 60 -33 41',
  'M -34 -32 C -26 -58 27 -62 33 -33 C 39 -10 -3 9 -31 48 Q -2 43 34 48',
  'M -21 -25 Q -4 -34 8 -52 Q 3 -3 4 47',
];

function createDigitTexture() {
  const data = new Float32Array(DIGIT_SAMPLES * DIGIT_PATHS.length * 4);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  DIGIT_PATHS.forEach((digit, row) => {
    path.setAttribute('d', digit);
    const length = path.getTotalLength();
    for (let i = 0; i < DIGIT_SAMPLES; i++) {
      const point = path.getPointAtLength((length * i) / (DIGIT_SAMPLES - 1));
      const offset = (row * DIGIT_SAMPLES + i) * 4;
      data[offset] = point.x * 0.01;
      data[offset + 1] = -point.y * 0.01;
    }
  });
  const texture = new THREE.DataTexture(data, DIGIT_SAMPLES, DIGIT_PATHS.length, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
}

const VERTEX_SHADER = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform float u_scatter;
uniform float u_scatterTwist;
uniform float u_countdown;
uniform float u_countdownRestore;
uniform bool u_subjectVisible;
uniform highp sampler2D u_digits;
uniform float u_intro;
uniform vec3 u_palette[5];
uniform vec3 u_skyAtmo;
uniform vec3 u_pulseOrigin;
uniform float u_pulseAge;
uniform float u_pulseStrength;

attribute vec3 aScatterPos;
attribute vec3 aColorSpec; // x: 主色调索引(0..4), y: 亮度增益, z: 辅助色混合权重
attribute float aSize;
attribute float aPhase;
attribute float aKind;
attribute float aSpeed;

out vec3 v_color;
out float v_phase;
out float v_speed;
out float v_rippleBoost;
flat out int v_kind;

vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c) * v;
}

vec3 resolveRoleColor(float role, float secondaryBlend, float yPos) {
  int idx = int(clamp(floor(role + 0.5), 0.0, 4.0));
  vec3 c0 = u_palette[0];
  vec3 base = c0;
  if (idx == 1) base = u_palette[1];
  else if (idx == 2) base = u_palette[2];
  else if (idx == 3) base = u_palette[3];
  else if (idx == 4) base = u_palette[4];

  base = mix(base, c0, secondaryBlend * 0.35);
  float crown = smoothstep(5.4, 7.2, yPos);
  return mix(base, base * 1.12 + vec3(0.18, 0.14, 0.06), crown * 0.22);
}

void main() {
  int kind = int(aKind + 0.5);
  bool sheepBody = kind == 1 || kind == 2 || kind == 3 || kind == 8 || kind == 11
    || (kind == 10 && position.y >= 0.4);
  if (!u_subjectVisible && (sheepBody || kind == 6)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  vec3 pSheep = position;

  // 1. 金羊轻柔呼吸律动与星尘飘落动态
  if (kind == 5 || kind == 12) {
    pSheep.y = mod(position.y - u_time * aSpeed + 34.0, 27.0) - 3.0;
    pSheep.x += sin(u_time * 0.36 + aPhase) * 0.78;
    pSheep.z += cos(u_time * 0.26 + aPhase * 0.81) * 0.45;
  } else if (sheepBody) {
    // 金羊整体轻快呼吸起伏与极细微绒毛闪动
    float breath = sin(u_time * 1.85) * 0.065;
    float heightMask = smoothstep(0.5, 2.4, pSheep.y);
    pSheep.y += breath * heightMask;
    pSheep.xz += 0.008 * heightMask * vec2(sin(u_time * 1.4 + aPhase), cos(u_time * 1.3 + aPhase));
  } else if (kind == 0 || kind == 7 || kind == 13 || kind == 14) {
    pSheep.xz = rot2(pSheep.xz, u_time * 0.018);
    if (kind == 14) {
      pSheep.y += 0.15 * sin(u_time * aSpeed + aPhase);
      pSheep.xz += 0.18 * vec2(sin(u_time * 0.19 + aPhase), cos(u_time * 0.17 + aPhase));
    }
  }

  // 2. 开场自足下祥云向上汇聚成形动画
  float introFade = 1.0;
  float introLead = 0.0;
  float introScale = 1.0;

  if (u_intro < 0.999) {
    if (kind == 4 || kind == 5 || kind == 12) {
      introFade = smoothstep(0.0, 0.24, u_intro);
    } else if (kind == 0 || kind == 6 || kind == 7 || kind == 13 || kind == 14) {
      float floorP = smoothstep(0.0, 0.36, u_intro);
      if (floorP <= 0.001) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }
      pSheep.xz = rot2(pSheep.xz * mix(0.12, 1.0, floorP), (1.0 - floorP) * 1.8);
      introFade = floorP;
      introScale = mix(0.45, 1.0, floorP);
    } else {
      float h = clamp((position.y - 0.15) / 6.8, 0.0, 1.0);
      float front = smoothstep(0.12, 0.78, u_intro);
      float appear = smoothstep(h - 0.08, h + 0.07, front * 1.08);
      if (appear <= 0.001) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }
      pSheep.xz = rot2(pSheep.xz * mix(1.38, 1.0, appear), (1.0 - appear) * 1.5);
      pSheep.y -= (1.0 - appear) * 0.42;
      introFade = appear;
      introScale = mix(0.35, 1.0, appear);
      introLead = sin(appear * 3.14159265) * 1.25 * (1.0 - smoothstep(0.76, 0.92, u_intro));
    }
  }

  // 3. 烟花秀 3-2-1 粒子倒计时重组
  float digitAmount = 0.0;
  float sparkle = 0.0;
  if (u_countdown >= 0.0 && sheepBody) {
    float phase = min(u_countdown, 2.999);
    int digit = int(phase);
    float seed = fract(aPhase * 19.431 + aSpeed * 0.391);
    int sampleId = int(seed * ${DIGIT_SAMPLES}.0);
    sparkle = fract(aPhase * 37.127 + aSpeed * 5.391);
    float delay = 0.12 * sparkle;
    float fly = smoothstep(delay, delay + 0.56, fract(phase));
    vec2 stroke = texelFetch(u_digits, ivec2(sampleId, digit), 0).rg;
    if (digit > 0) {
      vec2 previous = texelFetch(u_digits, ivec2(sampleId, digit - 1), 0).rg;
      stroke = mix(previous, stroke, fly);
    }

    float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
    float scale = mix(5.1, 6.4, smoothstep(0.5, 1.3, aspect));
    float spreadRadius = 0.068 * sqrt(fract(aPhase * 77.75 + aSpeed * 56.33));
    vec2 spread = vec2(cos(aPhase * 12.4), sin(aPhase * 12.4)) * spreadRadius;
    vec3 target = vec3((stroke + spread) * scale, (seed - 0.5) * 0.7);
    target += vec3(cos(aPhase), sin(aPhase * 2.7), sin(aPhase * 1.8)) * sin(fly * 3.14159265) * 0.45;
    vec3 digitPos = vec3(0.0, ${SHEEP_CENTER_Y + 0.65}, 0.0) + transpose(mat3(modelViewMatrix)) * target;
    digitAmount = (digit == 0 ? fly : 1.0) * (1.0 - u_countdownRestore);
    pSheep = mix(pSheep, digitPos, digitAmount);
  }

  // 4. 金羊 <-> 星云散开 平滑变形
  vec3 p = pSheep;
  float morph = 0.0;
  if (u_scatter > 0.001) {
    morph = smoothstep(0.0, 1.0, u_scatter);
    if (kind != 4 && kind != 5 && kind != 12) {
      float scatterHash = fract(aPhase * 13.719 + float(kind) * 0.173);
      if (scatterHash > 0.76) {
        float keepFade = 1.0 - smoothstep(0.08, 0.55, morph);
        if (keepFade <= 0.001) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        introFade *= keepFade;
        introScale *= mix(0.3, 1.0, keepFade);
      }
    }
    vec3 pScatter = aScatterPos;
    if (kind != 4 && kind != 5 && kind != 12) {
      float sSpin = u_time * 0.025 + aSpeed * 0.02;
      pScatter.xz = rot2(pScatter.xz, sSpin);
      pScatter.y += 0.18 * sin(u_time * 0.7 + aPhase);
    } else if (kind == 5 || kind == 12) {
      pScatter.y = pSheep.y;
      pScatter.xz = pSheep.xz;
    }
    p = mix(pSheep, pScatter, morph);
    if (kind != 4 && kind != 5 && kind != 12) {
      float swirl = sin(morph * 3.14159265) * u_scatterTwist;
      float radialAtten = clamp(length(p.xz) * 0.16, 0.15, 1.45);
      p.xz = rot2(p.xz, swirl * radialAtten);
    }
  }

  // 5. 点击星光脉冲波纹
  v_rippleBoost = introLead;
  if (u_pulseStrength > 0.001 && kind != 4 && kind != 5 && kind != 12) {
    vec3 diff = p - u_pulseOrigin;
    float dist = length(diff);
    float waveRadius = u_pulseAge * 12.5;
    float band = exp(-pow((dist - waveRadius) * 0.74, 2.0));
    float env = exp(-u_pulseAge * 1.45) * u_pulseStrength;
    float wave = band * env;
    vec3 pushDir = dist > 0.001 ? diff / dist : vec3(0.0, 1.0, 0.0);
    p += pushDir * wave * 0.32;
    v_rippleBoost += wave * 1.45;
  }

  vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mvPos;
  gl_Position = clip;

  float sz = aSize * u_pixelScale * u_sizeBoost * introScale / max(clip.w, 0.1);
  if (kind == 6) sz *= 1.0 + 0.10 * sin(u_time * 3.2 + aPhase);
  else if (kind == 0) sz *= 1.15;
  else if (kind == 13) sz *= 1.05;
  else if (kind == 1) sz *= 0.92;
  else if (kind == 2) sz *= 0.88;
  else if (kind == 3) sz *= 0.82;
  else if (kind == 5) sz *= 1.18;

  if (v_rippleBoost > 0.01) sz *= 1.0 + min(0.50, v_rippleBoost * 0.28);

  float maxSize = (kind == 6) ? 72.0
    : ((kind == 12) ? 44.0
    : ((kind == 5) ? 14.0
    : ((kind == 13) ? 9.0
    : ((kind == 11 || kind == 10) ? 20.0
    : ((kind == 4 || kind == 7) ? 8.0 : 9.5)))));
  gl_PointSize = clamp(sz, 1.4, maxSize);

  vec3 col = resolveRoleColor(aColorSpec.x, aColorSpec.z, p.y) * aColorSpec.y * introFade;

  // 立体前后明暗，让蓬松云朵金羊具备雕塑级体积感
  vec4 axisClip = projectionMatrix * vec4(modelViewMatrix[3].xyz + modelViewMatrix[1].xyz * p.y, 1.0);
  float facing = clamp((axisClip.w - clip.w) / max(length(p.xz), 0.12), -1.0, 1.0);

  if (kind == 1 || kind == 2 || kind == 8) {
    col *= mix(0.56 + 0.44 * smoothstep(-0.7, 0.7, facing), 1.0, morph * 0.65);
  } else if (kind == 3 || kind == 11) {
    col *= mix(0.80 + 0.20 * smoothstep(-0.7, 0.7, facing), 1.0, morph * 0.65);
  }

  // 大气透视融合深蓝夜空
  if (kind != 4 && kind != 6) {
    float depthNorm = clamp((clip.w - 7.5) / 26.0, 0.0, 1.0);
    float depthAtten = mix(1.10, 0.74, depthNorm);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 atmoTint = vec3(luma) * 0.78 + u_skyAtmo * 12.0;
    col = mix(col, atmoTint, depthNorm * 0.20) * depthAtten;
  }

  if (kind == 0 || kind == 13 || kind == 14 || kind == 7 || (kind == 10 && position.y < 0.4)) {
    float outer = smoothstep(6.6, 13.0, length(position.xz));
    float foreground = smoothstep(0.35, 1.0, -clip.y / max(clip.w, 0.1));
    col *= 1.0 - outer * (0.30 + 0.14 * foreground) * (1.0 - morph);
  }

  float digitLight = digitAmount * (1.0 - morph);
  if (digitLight > 0.0) {
    float glint = pow(sparkle, 8.0);
    vec3 gold = vec3(1.0, 0.85, 0.55);
    col = mix(col, gold * (0.20 + 2.9 * glint), digitLight);
    float digitSize = mix(2.2, 6.4, glint) * clamp(u_pixelScale / 850.0, 0.92, 1.38);
    gl_PointSize = mix(gl_PointSize, digitSize, digitLight);
    v_rippleBoost *= 1.0 - digitLight;
  }

  v_color = col;
  v_phase = aPhase;
  v_speed = aSpeed;
  v_kind = digitLight > 0.5 ? 1 : kind;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform float u_time;
uniform float u_densityNormalizer;
uniform vec3 u_starCore;

in vec3 v_color;
in float v_phase;
in float v_speed;
in float v_rippleBoost;
flat in int v_kind;

out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(p, p);
  if (rr > 1.0) discard;

  float glow = 0.0;
  float gain = 0.46;
  float pulse = 0.86 + 0.14 * sin(u_time * (1.4 + v_speed) + v_phase * 7.2);

  if (v_kind <= 3 || v_kind == 8 || v_kind == 13 || v_kind == 14) {
    float expK = (v_kind == 2) ? 20.0 : ((v_kind == 1) ? 17.5 : ((v_kind == 0) ? 15.5 : 14.0));
    float haloK = (v_kind == 8) ? 0.048 : ((v_kind == 1) ? 0.016 : 0.014);
    glow = 0.92 * exp(-rr * expK) + haloK * exp(-rr * 3.2);
    if (v_kind == 0) gain = 0.28;
    else if (v_kind == 1) gain = 0.14;
    else if (v_kind == 2) gain = 0.17;
    else if (v_kind == 3) gain = 0.08;
    else if (v_kind == 8) gain = 0.44;
    else if (v_kind == 13) gain = 0.46;
    else if (v_kind == 14) gain = 0.56;
  } else if (v_kind == 4) {
    glow = 0.90 * exp(-rr * 12.0) + 0.018 * exp(-rr * 3.0);
    pulse = 0.72 + 0.28 * pow(0.5 + 0.5 * sin(u_time * 2.1 + v_phase * 6.8), 3.0);
    gain = 1.02;
  } else if (v_kind == 5) {
    float a = v_phase * 1.9;
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    float petal = 1.0 - smoothstep(0.30, 0.62, abs(q.x) + 0.78 * abs(q.y));
    float shape = fract(v_phase * 3.34) > 0.75 ? petal : exp(-rr * 9.0);
    glow = 0.58 * exp(-rr * 10.0) + 0.20 * shape;
    gain = 0.56;
  } else if (v_kind == 7 || v_kind == 10) {
    float sharp = (v_kind == 10) ? 28.0 : 24.0;
    float crossRay = exp(-abs(p.x) * sharp) * exp(-abs(p.y) * 2.6)
                   + exp(-abs(p.y) * sharp) * exp(-abs(p.x) * 2.6);
    glow = 1.05 * exp(-rr * (v_kind == 10 ? 34.0 : 24.0)) + (v_kind == 10 ? 0.20 : 0.08) * crossRay;
    if (v_kind == 10) {
      pulse = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(u_time * (1.4 + v_speed) + v_phase), 5.0);
      gain = 1.08;
    } else {
      gain = 0.86;
    }
  } else if (v_kind == 11) {
    glow = 0.96 * exp(-rr * 8.5) + 0.08 * exp(-rr * 2.7);
    pulse = 0.84 + 0.16 * sin(u_time * (1.2 + v_speed) + v_phase);
    gain = 0.92;
  } else if (v_kind == 12) {
    glow = 0.24 * (1.0 - smoothstep(0.55, 1.0, sqrt(rr))) + 0.18 * exp(-rr * 3.0);
    pulse = 0.94 + 0.06 * sin(u_time * 1.2 + v_phase);
    gain = 0.42;
  } else {
    glow = 0.95 * exp(-rr * 7.0) + 0.025 * exp(-rr * 2.0);
    pulse = 0.95 + 0.05 * sin(u_time * 1.3 + v_phase);
    gain = 0.72;
  }

  vec3 emission = v_color * glow;
  if (v_kind == 11) {
    emission += vec3(1.0, 0.97, 0.92) * 0.55 * exp(-rr * 36.0);
  }
  if (v_rippleBoost > 0.01) {
    emission += (u_starCore * 0.11 + v_color * 0.68) * glow * v_rippleBoost;
  }

  float normalization = (v_kind == 6) ? 1.0 : u_densityNormalizer;
  fragColor = vec4(emission * pulse * gain * normalization, 1.0);
}
`;

// 金羊头顶祥瑞金星光徽（优雅八芒祈福星）
const SEAL_SCATTER_HEIGHT = 4.4;
const SEAL_UV_SCALE = 2.15;
const SEAL_PIXEL_LIMIT = 196;

const SEAL_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_scatter;
uniform float u_intro;
uniform float u_countdownVisibility;

out float v_flash;

void main() {
  float morph = smoothstep(0.0, 1.0, u_scatter);
  vec3 pos = position;
  pos.y += sin(u_time * 1.85) * 0.10;
  vec3 p = mix(pos, vec3(0.0, ${SEAL_SCATTER_HEIGHT}, 0.0), morph);

  float starP = smoothstep(0.70, 0.92, u_intro) * u_countdownVisibility;
  v_flash = starP;
  if (starP <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  float pop = starP * (1.0 + 0.22 * sin(starP * 3.14159265));
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_Position = clip;
  float sz = 0.68 * ${SEAL_UV_SCALE} * u_pixelScale * pop / max(clip.w, 0.1);
  gl_PointSize = clamp(sz, 2.0, 118.0);
}
`;

const SEAL_FS = /* glsl */ `
uniform float u_time;
uniform vec3 u_starBody;
uniform vec3 u_starCore;
uniform bool u_depthOnly;

in float v_flash;
out vec4 fragColor;

void main() {
  if (v_flash <= 0.001) discard;
  vec2 pointCoord = gl_PointCoord * 2.0 - 1.0;
  vec2 p = vec2(pointCoord.x, -pointCoord.y) * ${SEAL_UV_SCALE};
  float r = length(p);
  if (u_depthOnly) {
    if (r > 0.65) discard;
    fragColor = vec4(0.0);
    return;
  }

  float ang = atan(p.y, p.x);
  // 祥瑞圆月金环 + 四芒主星辉
  float ring = exp(-pow((r - 0.52) * 14.0, 2.0));
  float inner = exp(-r * r * 14.0);
  float star4 = pow(abs(cos(ang * 2.0)), 18.0) * exp(-r * 1.48);
  float starDiag = pow(abs(cos((ang + 0.785398) * 2.0)), 26.0) * exp(-r * 2.05) * 0.55;
  float halo = exp(-r * 3.2) * 0.42;
  float edgeFade = 1.0 - smoothstep(1.55, 2.10, r);

  vec3 col = u_starCore * (inner * 0.95 + star4 * 0.25)
           + u_starBody * (ring * 0.90 + star4 * 0.55 + starDiag * 0.42 + halo);
  col *= edgeFade * (0.94 + 0.06 * sin(u_time * 2.0)) * v_flash;
  fragColor = vec4(col, 1.0);
}
`;

// 缓缓飘落的鎏金五瓣梅花星晶
const BLOSSOM_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_intro;

attribute float aSize;
attribute float aPhase;
attribute float aSpeed;
attribute float aSpin;

out float v_rot;
out float v_alpha;
out float v_phase;

void main() {
  vec3 p = position;
  float drift = u_time * 0.22 + sin(u_time * 0.18) * 0.65;
  p.y = mod(position.y - u_time * aSpeed + 28.0, 23.0) - 2.2;
  p.x = mod(position.x + drift * (0.55 + aSpeed * 0.28) + sin(u_time * 0.45 + aPhase) * 1.1 + 14.0, 28.0) - 14.0;
  p.z = position.z + cos(u_time * 0.34 + aPhase * 0.7) * 0.80;

  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_Position = clip;

  float wrapFade = smoothstep(-2.0, 0.6, p.y)
    * (1.0 - smoothstep(17.5, 20.5, p.y))
    * smoothstep(3.5, 7.5, clip.w);
  float introFade = smoothstep(0.18, 0.55, u_intro);
  v_alpha = wrapFade * introFade * (1.0 - smoothstep(12.2, 14.0, abs(p.x)));
  v_rot = aPhase + u_time * aSpin;
  v_phase = aPhase;

  gl_PointSize = clamp(aSize / max(clip.w, 0.1), 0.015, 0.068) * u_pixelScale;
}
`;

const BLOSSOM_FS = /* glsl */ `
uniform float u_time;
uniform vec3 u_tint;

in float v_rot;
in float v_alpha;
in float v_phase;
out vec4 fragColor;

void main() {
  if (v_alpha <= 0.005) discard;
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r = length(uv);
  if (r > 1.0) discard;

  float c = cos(v_rot);
  float s = sin(v_rot);
  vec2 q = mat2(c, -s, s, c) * uv;
  float a = atan(q.y, q.x);
  // 五瓣新春金梅花廓
  float petals = 0.42 + 0.30 * pow(0.5 + 0.5 * cos(a * 5.0), 1.45);
  float d = r - petals;
  float body = 1.0 - smoothstep(-0.06, 0.06, d);
  float core = exp(-r * r * 26.0);
  float halo = exp(-max(d, 0.0) * 14.0) * 0.22;
  float mask = 1.0 - smoothstep(0.88, 1.0, r);

  vec3 gold = mix(vec3(0.98, 0.86, 0.56), u_tint, 0.32);
  vec3 light = gold * (body * 0.55 + halo) + vec3(1.0, 0.96, 0.84) * core * 0.72;
  float shimmer = 0.82 + 0.18 * sin(u_time * 1.8 + v_phase);
  fragColor = vec4(light * mask * v_alpha * shimmer, 1.0);
}
`;

export class SheepParticles {
  constructor(initialTheme) {
    this.particleCount = 0;
    this.group = new THREE.Group();
    this.geometry = new THREE.BufferGeometry();

    this.uniforms = {
      u_time: { value: 0 },
      u_pixelScale: { value: 500 },
      u_sizeBoost: { value: 1.14 },
      u_densityNormalizer: { value: 1.38 },
      u_scatter: { value: 0 },
      u_scatterTwist: { value: 1.35 },
      u_countdown: { value: -1 },
      u_countdownRestore: { value: 0 },
      u_subjectVisible: { value: true },
      u_digits: { value: null },
      u_intro: { value: 0 },
      u_palette: {
        value: initialTheme.palette.map((c) => new THREE.Vector3(c[0], c[1], c[2])),
      },
      u_skyAtmo: { value: new THREE.Vector3(...initialTheme.skyGlow) },
      u_starCore: { value: new THREE.Vector3(...initialTheme.starCore) },
      u_pulseOrigin: { value: new THREE.Vector3(0, SHEEP_CENTER_Y, 0) },
      u_pulseAge: { value: 10 },
      u_pulseStrength: { value: 0 },
    };

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: this.uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;

    // 头顶祥瑞星辉徽记
    this.starGeometry = new THREE.BufferGeometry();
    this.starGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, SHEEP_CROWN_Y - 0.85, 0.85], 3));
    this.starUniforms = {
      u_time: { value: 0 },
      u_pixelScale: { value: 500 },
      u_scatter: { value: 0 },
      u_intro: { value: 0 },
      u_countdownVisibility: { value: 1 },
      u_starBody: { value: new THREE.Vector3(...initialTheme.starBody) },
      u_starCore: { value: new THREE.Vector3(...initialTheme.starCore) },
      u_depthOnly: { value: false },
    };
    this.starMaterial = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: this.starUniforms,
      vertexShader: SEAL_VS,
      fragmentShader: SEAL_FS,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.starPoints = new THREE.Points(this.starGeometry, this.starMaterial);
    this.starPoints.frustumCulled = false;
    this._starHitPoint = new THREE.Vector3();
    this.starDepthPoints = new THREE.Points(
      this.starGeometry,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: { ...this.starUniforms, u_depthOnly: { value: true } },
        vertexShader: SEAL_VS,
        fragmentShader: SEAL_FS,
        colorWrite: false,
        depthWrite: true,
      })
    );
    this.starDepthPoints.frustumCulled = false;

    // 缓缓飘落的新春鎏金梅花星瓣
    const blossomRng = new SeededRNG(992027);
    const blossomCount = 22;
    const bPos = new Float32Array(blossomCount * 3);
    const bSize = new Float32Array(blossomCount);
    const bPhase = new Float32Array(blossomCount);
    const bSpeed = new Float32Array(blossomCount);
    const bSpin = new Float32Array(blossomCount);
    for (let i = 0; i < blossomCount; i++) {
      bPos[i * 3] = blossomRng.between(-13.5, 13.5);
      bPos[i * 3 + 1] = blossomRng.between(-2.0, 20.5);
      bPos[i * 3 + 2] = blossomRng.between(-7.0, 10.5);
      bSize[i] = blossomRng.between(0.72, 1.32);
      bPhase[i] = blossomRng.between(0, TAU);
      bSpeed[i] = blossomRng.between(0.45, 0.88);
      bSpin[i] = (blossomRng.rand() < 0.5 ? -1 : 1) * blossomRng.between(0.18, 0.42);
    }
    this.blossomGeometry = new THREE.BufferGeometry();
    this.blossomGeometry.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.blossomGeometry.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
    this.blossomGeometry.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));
    this.blossomGeometry.setAttribute('aSpeed', new THREE.BufferAttribute(bSpeed, 1));
    this.blossomGeometry.setAttribute('aSpin', new THREE.BufferAttribute(bSpin, 1));

    const p2 = initialTheme.palette[2];
    const tintMax = Math.max(1, p2[0], p2[1], p2[2]);
    this.blossomUniforms = {
      u_time: { value: 0 },
      u_pixelScale: { value: 500 },
      u_intro: { value: 0 },
      u_tint: { value: new THREE.Vector3(p2[0] / tintMax, p2[1] / tintMax, p2[2] / tintMax) },
    };
    this.blossomMaterial = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: this.blossomUniforms,
      vertexShader: BLOSSOM_VS,
      fragmentShader: BLOSSOM_FS,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.blossomPoints = new THREE.Points(this.blossomGeometry, this.blossomMaterial);
    this.blossomPoints.frustumCulled = false;

    this.group.add(this.points);
    this.group.add(this.starPoints);
    this.group.add(this.blossomPoints);
  }

  rebuild(qualityScale, sizeBoost = 1.14) {
    const data = generateSheepParticleData(qualityScale);
    this.particleCount = data.particleCount;
    this.uniforms.u_densityNormalizer.value = clamp(Math.pow(0.70 / qualityScale, 0.52), 0.78, 2.05);
    this.uniforms.u_sizeBoost.value = sizeBoost;

    this.geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    this.geometry.setAttribute('aScatterPos', new THREE.BufferAttribute(data.scatterPositions, 3));
    this.geometry.setAttribute('aColorSpec', new THREE.BufferAttribute(data.colorSpecs, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(data.phases, 1));
    this.geometry.setAttribute('aKind', new THREE.BufferAttribute(data.kinds, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(data.speeds, 1));
    this.geometry.computeBoundingSphere();

    return this.particleCount;
  }

  triggerPulse(worldPos) {
    this.uniforms.u_pulseOrigin.value.copy(worldPos);
    this.uniforms.u_pulseAge.value = 0;
    this.uniforms.u_pulseStrength.value = 1.0;
  }

  prepareCountdown() {
    this.uniforms.u_digits.value ??= createDigitTexture();
  }

  setSubjectVisible(visible) {
    this.uniforms.u_subjectVisible.value = visible;
    this.starPoints.visible = visible;
    this.starDepthPoints.visible = visible;
  }

  update(dt, elapsed, pixelScale, scatterFactor, introProgress = 1, countdown = -1, countdownRestore = 0) {
    this.uniforms.u_time.value = elapsed;
    this.uniforms.u_pixelScale.value = pixelScale;
    this.uniforms.u_scatter.value = scatterFactor;
    this.uniforms.u_intro.value = introProgress;
    this.uniforms.u_countdown.value = countdown;
    this.uniforms.u_countdownRestore.value = countdownRestore;

    this.starUniforms.u_time.value = elapsed;
    this.starUniforms.u_pixelScale.value = pixelScale;
    this.starUniforms.u_scatter.value = scatterFactor;
    this.starUniforms.u_intro.value = introProgress;
    this.starUniforms.u_countdownVisibility.value =
      1 - smooth(countdown / 0.58) * (1 - smooth(scatterFactor)) * (1 - countdownRestore);

    this.blossomUniforms.u_time.value = elapsed;
    this.blossomUniforms.u_pixelScale.value = pixelScale;
    this.blossomUniforms.u_intro.value = introProgress;

    if (this.uniforms.u_pulseStrength.value > 0.001) {
      this.uniforms.u_pulseAge.value += dt;
      if (this.uniforms.u_pulseAge.value > 3.2) {
        this.uniforms.u_pulseStrength.value = 0;
      }
    }
  }

  setLerpedTheme(paletteVectors, starBody, starCore, skyGlow) {
    for (let i = 0; i < 5; i++) {
      this.uniforms.u_palette.value[i].copy(paletteVectors[i]);
    }
    if (skyGlow) {
      this.uniforms.u_skyAtmo.value.copy(skyGlow);
    }
    this.uniforms.u_starCore.value.copy(starCore);
    this.starUniforms.u_starBody.value.copy(starBody);
    this.starUniforms.u_starCore.value.copy(starCore);

    const p2 = paletteVectors[2];
    const tintMax = Math.max(1, p2.x, p2.y, p2.z);
    this.blossomUniforms.u_tint.value.set(p2.x / tintMax, p2.y / tintMax, p2.z / tintMax);
  }

  starBodyDepthAtNDC(camera, ndcX, ndcY, width, height, hardwarePointLimit) {
    const u = this.starUniforms;
    const reveal = smooth((u.u_intro.value - 0.70) / 0.22) * u.u_countdownVisibility.value;
    if (reveal <= 0.001) return Infinity;

    const star = this._starHitPoint.fromBufferAttribute(this.starGeometry.getAttribute('position'), 0);
    star.y = THREE.MathUtils.lerp(star.y, SEAL_SCATTER_HEIGHT, smooth(u.u_scatter.value));
    camera.updateMatrixWorld();
    this.starPoints.localToWorld(star).applyMatrix4(camera.matrixWorldInverse);
    const depth = -star.z;
    if (depth < camera.near || depth > camera.far) return Infinity;

    star.applyMatrix4(camera.projectionMatrix);
    const pop = reveal * (1 + 0.30 * Math.sin(Math.PI * reveal));
    const pointSize = clamp(
      (1.28 * SEAL_UV_SCALE * u.u_pixelScale.value * pop) / Math.max(depth, 0.1),
      2,
      Math.min(SEAL_PIXEL_LIMIT, hardwarePointLimit)
    );
    const radius = pointSize * 0.35;
    const dx = (ndcX - star.x) * width * 0.5;
    const dy = (ndcY - star.y) * height * 0.5;
    return Math.hypot(dx, dy) <= radius ? depth : Infinity;
  }

  dispose() {
    this.uniforms.u_digits.value?.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.starGeometry.dispose();
    this.starMaterial.dispose();
    this.starDepthPoints.material.dispose();
    this.blossomGeometry.dispose();
    this.blossomMaterial.dispose();
  }
}
