/**
 * 金羊新年主题配色与渲染画质预设
 * 整体采用克制雅致的青花蓝白夜空基调，搭配温润香槟金与月白高光，避免生硬高饱和纯色。
 */

export const THEMES = {
  imperialBlueGold: {
    id: 'imperialBlueGold',
    name: '霁蓝流金',
    swatch: 'linear-gradient(135deg, #2b5fa8 0%, #e9c983 100%)',
    accent: '#e9ca85',
    accentSoft: 'rgba(233, 202, 133, 0.22)',
    uiAccent: '#3b74c4',
    palette: [
      [2.60, 1.88, 0.72], // 0: 温润香槟金（金羊主绒毛）
      [2.10, 1.44, 0.56], // 1: 琥珀暖金（卷毛层次与祥云）
      [2.55, 2.38, 2.15], // 2: 暖玉象牙白（面庞与柔光高光）
      [2.45, 1.18, 1.24], // 3: 绯霞浅腮（腮红与新春项圈）
      [3.65, 2.75, 1.12], // 4: 鎏金星芒（螺旋金角、金铃与星辉）
    ],
    starBody: [3.20, 2.32, 0.88],
    starCore: [6.8, 6.2, 4.8],
    skyBase: [0.008, 0.019, 0.048],
    skyGlow: [0.018, 0.042, 0.095],
    floorHaze: [0.022, 0.048, 0.098],
    ribbonColor: [2.65, 2.24, 1.42],
    textColor: '#f5f8ff',
    textShadow: '0 2px 10px rgba(4, 14, 34, 0.85), 0 0 18px rgba(155, 198, 255, 0.42)',
    sparkColors: [
      [3.8, 3.0, 1.5],
      [2.1, 2.9, 4.1],
      [4.0, 3.85, 3.45],
    ],
    fireworkHex: ['#f2d28b', '#8cb9f5', '#f7efe0', '#e39a93'],
  },
  celadonGold: {
    id: 'celadonGold',
    name: '青瓷鎏金',
    swatch: 'linear-gradient(135deg, #2d6f85 0%, #e7d19a 100%)',
    accent: '#e4cf98',
    accentSoft: 'rgba(228, 207, 152, 0.22)',
    uiAccent: '#36829b',
    palette: [
      [2.38, 2.02, 1.18], // 0: 淡雅鎏金
      [1.38, 2.18, 2.12], // 1: 青瓷天青
      [3.08, 3.12, 3.05], // 2: 霜瓷月白
      [2.05, 1.42, 1.38], // 3: 浅桃腮红
      [3.55, 3.02, 1.88], // 4: 暖金星点
    ],
    starBody: [3.35, 2.72, 1.32],
    starCore: [8.8, 9.0, 8.4],
    skyBase: [0.007, 0.022, 0.040],
    skyGlow: [0.015, 0.048, 0.075],
    floorHaze: [0.018, 0.056, 0.082],
    ribbonColor: [2.15, 2.65, 2.48],
    textColor: '#eef8fc',
    textShadow: '0 2px 10px rgba(4, 18, 28, 0.85), 0 0 18px rgba(154, 218, 232, 0.40)',
    sparkColors: [
      [3.6, 3.0, 1.7],
      [1.9, 3.3, 3.4],
      [3.9, 4.0, 3.8],
    ],
    fireworkHex: ['#ecd79d', '#7ecad4', '#eef7fa', '#e0a69c'],
  },
  crimsonIndigo: {
    id: 'crimsonIndigo',
    name: '绛云靛蓝',
    swatch: 'linear-gradient(135deg, #27477a 0%, #c96f6b 100%)',
    accent: '#f0c88a',
    accentSoft: 'rgba(240, 200, 138, 0.24)',
    uiAccent: '#486ba3',
    palette: [
      [2.68, 2.02, 0.98], // 0: 瑞金主绒
      [2.32, 1.24, 1.12], // 1: 雅致绛绯（与靛蓝协调）
      [3.18, 2.98, 2.76], // 2: 暖玉象牙白
      [2.45, 1.05, 1.08], // 3: 朱砂柔红（项圈与腮红）
      [3.88, 3.05, 1.58], // 4: 煌金铃角
    ],
    starBody: [3.80, 2.55, 0.96],
    starCore: [9.5, 8.7, 7.2],
    skyBase: [0.010, 0.017, 0.042],
    skyGlow: [0.028, 0.032, 0.074],
    floorHaze: [0.038, 0.035, 0.068],
    ribbonColor: [2.85, 1.85, 1.48],
    textColor: '#fdf4e7',
    textShadow: '0 2px 10px rgba(8, 12, 28, 0.88), 0 0 18px rgba(236, 178, 124, 0.45)',
    sparkColors: [
      [3.9, 2.9, 1.3],
      [3.5, 1.7, 1.6],
      [2.2, 2.8, 3.9],
    ],
    fireworkHex: ['#f3ca82', '#de867e', '#8eb4eb', '#fbf0dc'],
  },
  moonlightSilver: {
    id: 'moonlightSilver',
    name: '月白星银',
    swatch: 'linear-gradient(135deg, #254b82 0%, #dce8fa 100%)',
    accent: '#c8defa',
    accentSoft: 'rgba(200, 222, 250, 0.22)',
    uiAccent: '#3d72ba',
    palette: [
      [2.55, 2.68, 2.95], // 0: 星银绒白
      [1.72, 2.22, 2.95], // 1: 晴岚淡蓝
      [3.25, 3.25, 3.35], // 2: 皎洁月白
      [2.15, 1.56, 1.68], // 3: 轻樱浅颊
      [3.65, 3.06, 1.92], // 4: 霜金角铃
    ],
    starBody: [3.25, 2.88, 1.98],
    starCore: [9.0, 9.2, 9.8],
    skyBase: [0.007, 0.018, 0.052],
    skyGlow: [0.016, 0.044, 0.105],
    floorHaze: [0.020, 0.052, 0.112],
    ribbonColor: [2.25, 2.62, 3.20],
    textColor: '#f2f7ff',
    textShadow: '0 2px 10px rgba(4, 14, 38, 0.88), 0 0 18px rgba(178, 212, 255, 0.48)',
    sparkColors: [
      [2.4, 3.1, 4.1],
      [3.7, 3.1, 1.9],
      [4.0, 4.1, 4.3],
    ],
    fireworkHex: ['#d8e8ff', '#ebd298', '#8bb8f2', '#f7fbff'],
  },
};

export const THEME_ORDER = ['imperialBlueGold', 'celadonGold', 'crimsonIndigo', 'moonlightSilver'];

export const QUALITY_PRESETS = {
  low: {
    id: 'low',
    label: '流畅',
    scaleDesktop: 0.22,
    scaleMobile: 0.15,
    maxDpr: 1.0,
    maxDim: 1280,
    sizeBoost: 1.24,
  },
  medium: {
    id: 'medium',
    label: '标准',
    scaleDesktop: 0.38,
    scaleMobile: 0.24,
    maxDpr: 1.35,
    maxDim: 1600,
    sizeBoost: 1.14,
  },
  high: {
    id: 'high',
    label: '精细',
    scaleDesktop: 0.62,
    scaleMobile: 0.38,
    maxDpr: 1.6,
    maxDim: 1920,
    sizeBoost: 1.04,
  },
};
