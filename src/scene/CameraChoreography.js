/**
 * 自动电影运镜编排引擎（纯函数模块，供主场景、单元测试与导出的离线单页 HTML 共用）
 */

export const CAMERA_MODES = [
  {
    id: 'cinematic',
    label: '电影巡游',
    description: '开场仰角推进、正面3/4特写、环绕全景与烟花远景流畅切换',
  },
  {
    id: 'orbit',
    label: '柔光环绕',
    description: '围绕金羊匀速柔和环绕，伴随轻柔呼吸起伏',
  },
  {
    id: 'showcase',
    label: '特写漫游',
    description: '在萌趣面庞特写与全身祥云构图间缓缓游移',
  },
  {
    id: 'manual',
    label: '自由交互',
    description: '轻缓自转，优先响应鼠标拖拽与滚轮缩放',
  },
];

export const CAMERA_MODE_IDS = CAMERA_MODES.map((m) => m.id);

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * 采样当前时刻的自动运镜姿态
 * 坐标系约定：金羊面朝 +Z，yaw = Math.PI * 0.5 为正前方，yaw = Math.PI * 0.36 为最佳 3/4 萌颜视角。
 */
export function sampleCameraChoreography(mode, elapsed, { portrait = false } = {}) {
  const t = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  const baseDist = portrait ? 21.5 : 18.6;
  const baseTargetY = portrait ? 4.45 : 3.92;

  if (mode === 'orbit') {
    const yaw = Math.PI * 0.36 + t * 0.14;
    const pitch = 0.24 + 0.11 * Math.sin(t * 0.31);
    const distance = baseDist + 1.35 * Math.sin(t * 0.24);
    const targetY = baseTargetY + 0.18 * Math.sin(t * 0.28);
    return { yaw, pitch, distance, targetY };
  }

  if (mode === 'showcase') {
    const cycle = t % 18;
    const closeWave = Math.sin((cycle / 18) * Math.PI * 2);
    const focus = 0.5 - 0.5 * Math.cos((cycle / 18) * Math.PI * 2); // 0 -> 1 -> 0
    const yaw = Math.PI * 0.42 + 0.46 * Math.sin(t * 0.27);
    const pitch = lerp(0.30, 0.15, focus) + 0.04 * closeWave;
    const distance = lerp(baseDist * 1.04, baseDist * 0.70, focus);
    const targetY = lerp(baseTargetY, baseTargetY + 0.85, focus);
    return { yaw, pitch, distance, targetY };
  }

  if (mode === 'manual') {
    return {
      yaw: Math.PI * 0.38 + t * 0.065,
      pitch: 0.24,
      distance: baseDist,
      targetY: baseTargetY,
    };
  }

  // 默认：cinematic 电影巡游（28 秒无缝循环多幕运镜）
  const duration = 28;
  const phase = t % duration;

  // 定义 5 个首尾完全衔接的关键机位（确保 t=0 与 t=28 平滑无跳变）
  const keys = [
    { at: 0, yaw: Math.PI * 0.32, pitch: 0.14, dist: baseDist * 1.12, ty: baseTargetY - 0.25 },
    { at: 6.5, yaw: Math.PI * 0.48, pitch: 0.21, dist: baseDist * 0.84, ty: baseTargetY + 0.42 },
    { at: 13.0, yaw: Math.PI * 0.74, pitch: 0.32, dist: baseDist * 0.96, ty: baseTargetY + 0.20 },
    { at: 20.5, yaw: Math.PI * 1.48, pitch: 0.26, dist: baseDist * 1.08, ty: baseTargetY - 0.05 },
    { at: 28.0, yaw: Math.PI * 2.32, pitch: 0.14, dist: baseDist * 1.12, ty: baseTargetY - 0.25 },
  ];

  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (phase >= keys[i].at && phase <= keys[i + 1].at) {
      idx = i;
      break;
    }
  }
  const a = keys[idx];
  const b = keys[idx + 1];
  const localT = smoothstep(a.at, b.at, phase);

  // 加上连续圈数偏移，确保循环跨界时 yaw 单调平滑无回弹
  const loops = Math.floor(t / duration);
  const yaw = lerp(a.yaw, b.yaw, localT) + loops * Math.PI * 2;
  const pitch = clamp(lerp(a.pitch, b.pitch, localT) + 0.025 * Math.sin(t * 0.45), -0.05, 0.95);
  const distance = clamp(lerp(a.dist, b.dist, localT), 11.5, 32.0);
  const targetY = lerp(a.ty, b.ty, localT);

  return { yaw, pitch, distance, targetY };
}
