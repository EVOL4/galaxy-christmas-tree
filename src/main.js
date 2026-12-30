import './style.css';
import { Experience } from './scene/Experience.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { PhotoStore } from './storage/PhotoStore.js';
import { BlessingFinale } from './ui/BlessingFinale.js';
import { Controls } from './ui/Controls.js';

function showWebGLError(message) {
  const overlay = document.getElementById('webgl-error');
  const msgEl = document.getElementById('webgl-error-msg');
  if (msgEl && message) msgEl.textContent = message;
  overlay?.classList.remove('hidden');
}

async function boot() {
  const canvas = document.getElementById('scene');
  const finaleCanvas = document.getElementById('blessing-finale');
  if (!canvas || !finaleCanvas) return;

  const sound = new SoundEngine({ deferStart: true });
  const photoStore = new PhotoStore();
  await photoStore.init();

  let experience = null;
  let controls = null;

  const blessingFinale = new BlessingFinale(
    finaleCanvas,
    () => experience?.targetTheme,
    (type, detail) => sound.playFireworkEvent(type, detail)
  );

  try {
    experience = new Experience(canvas, {
      onError: (msg) => showWebGLError(msg),
      onFirstFrame: () => {
        sound.markSceneReady();
        controls?.syncSoundButton();
      },
      onIntroStart: () => {
        controls?.hideIntroUI();
      },
      onIntroReveal: () => {
        controls?.revealIntroUI();
      },
      onIntroComplete: () => {
        controls?.revealIntroUI();
        controls?.playBlessingPoetry();
      },
      onSpark: () => {
        sound.playSpark();
      },
      onCanvasTap: () => {
        sound.unlock({ fromGesture: true });
      },
      onFireworkSound: (type, detail) => {
        sound.playFireworkEvent(type, detail);
      },
      onPhotoFireworksChange: (playing) => {
        sound.setFireworksActive(playing);
        if (!playing) blessingFinale.cancel();
        controls?.syncUI();
      },
      onCameraModeChange: () => {
        controls?.syncUI();
      },
      playFireworksWithoutPhotos: (complete) => {
        if (!controls) {
          complete();
          return;
        }
        blessingFinale.play(controls.blessing, complete, { standalone: true });
      },
    });
  } catch (err) {
    console.error('WebGL initialization failed:', err);
    showWebGLError('当前设备或浏览器暂不支持 WebGL 3D 渲染，请尝试使用最新版 Chrome / Safari / Edge 打开。');
    return;
  }

  controls = new Controls({
    experience,
    sound,
    photoStore,
    blessingFinale,
  });

  sound.setOnChange(() => controls.syncSoundButton());
  await controls.syncPhotosFromStore();

  // 如果带有 ?autostart=1，首帧立即展现 UI 与祝福诗笺
  if (experience.autostart) {
    controls.revealIntroUI();
    controls.playBlessingPoetry();
  }

  // 首次用户交互解锁新年五声调式音乐
  const unlockOnce = () => {
    if (sound.enabled) {
      sound.unlock({ fromGesture: true });
    }
  };
  window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });

  document.addEventListener('visibilitychange', () => {
    sound.setPageHidden(document.hidden);
  });

  window.addEventListener('beforeunload', () => {
    blessingFinale.cancel();
    sound.dispose();
    experience?.dispose();
  });
}

boot();
