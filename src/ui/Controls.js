import { THEMES, THEME_ORDER } from '../config/themes.js';
import {
  DEFAULT_NEW_YEAR_GREETING,
  DEFAULT_NEW_YEAR_BLESSING,
  BLESSING_PRESETS,
  validateBlessingInput,
  buildExportFilename,
  buildStandaloneBlessingHtml,
} from '../export/SinglePageExporter.js';
import { normalizeImageFile } from '../storage/PhotoStore.js';

const STORAGE_GREETING = 'goldenSheepGreeting_v1';
const STORAGE_BLESSING = 'goldenSheepBlessing_v1';

function loadStoredGreeting() {
  try {
    const saved = localStorage.getItem(STORAGE_GREETING);
    if (saved && saved.trim()) return saved.trim().slice(0, 36);
  } catch {}
  return DEFAULT_NEW_YEAR_GREETING;
}

function loadStoredBlessing() {
  try {
    const raw = localStorage.getItem(STORAGE_BLESSING);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.lines) && parsed.lines.length) {
        return {
          to: String(parsed.to ?? ''),
          lines: parsed.lines.slice(0, 10),
          sender: String(parsed.sender ?? ''),
          fireworkText: String(parsed.fireworkText || DEFAULT_NEW_YEAR_BLESSING.fireworkText),
        };
      }
    }
  } catch {}
  return {
    ...DEFAULT_NEW_YEAR_BLESSING,
    lines: [...DEFAULT_NEW_YEAR_BLESSING.lines],
  };
}

export class Controls {
  constructor({ experience, sound, photoStore, blessingFinale }) {
    this.exp = experience;
    this.sound = sound;
    this.photoStore = photoStore;
    this.blessingFinale = blessingFinale;

    this.greetingText = loadStoredGreeting();
    this.blessing = loadStoredBlessing();
    this.poetryTimers = [];
    this.toastTimer = 0;
    this.latestExportHtml = '';
    this.latestExportFilename = '';
    this.dockCollapsed = false;

    this._cacheElements();
    this._renderThemes();
    this._renderPresets();
    this._applyThemeCss(this.exp.targetTheme);
    this._syncGreetingDom();
    this._bindActions();
    this._bindKeyboard();
    this.syncUI();
  }

  _cacheElements() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      greeting: $('greeting'),
      trackName: $('track-name'),
      btnMusicNext: $('btn-music-next'),
      btnSound: $('btn-sound'),
      introPoetry: $('intro-poetry'),
      poetryLetter: $('poetry-letter'),
      poetryTo: $('poetry-to'),
      poetryLines: $('poetry-lines'),
      poetrySender: $('poetry-sender'),
      toast: $('toast'),

      btnRotate: $('btn-rotate'),
      selectCamera: $('select-camera'),
      btnMode: $('btn-mode'),
      modeLabel: $('mode-label'),
      btnFireworks: $('btn-fireworks'),
      themeGroup: $('theme-group'),
      btnBlessing: $('btn-blessing'),
      btnExport: $('btn-export'),
      btnPhotos: $('btn-photos'),
      photoBadge: $('photo-badge'),
      btnReplay: $('btn-replay'),
      btnDockHide: $('btn-dock-hide'),
      btnDockShow: $('btn-dock-show'),

      blessingModal: $('blessing-modal'),
      blessingForm: $('blessing-form'),
      blessingPresets: $('blessing-presets'),
      inputGreeting: $('input-blessing-greeting'),
      inputTo: $('input-blessing-to'),
      inputBody: $('input-blessing-body'),
      inputSender: $('input-blessing-sender'),
      inputFirework: $('input-blessing-firework'),
      blessingError: $('blessing-error'),
      btnBlessingClose: $('btn-blessing-close'),
      btnBlessingCancel: $('btn-blessing-cancel'),
      btnBlessingReset: $('btn-blessing-reset'),

      exportModal: $('export-modal'),
      exportSummaryGreeting: $('export-summary-greeting'),
      exportSummaryFirework: $('export-summary-firework'),
      exportCameraMode: $('export-camera-mode'),
      exportTheme: $('export-theme'),
      exportAutoFw: $('export-auto-fw'),
      exportStatus: $('export-status'),
      btnExportClose: $('btn-export-close'),
      btnExportCancel: $('btn-export-cancel'),
      btnExportPreview: $('btn-export-preview'),
      btnExportDownload: $('btn-export-download'),

      previewModal: $('preview-modal'),
      previewIframe: $('preview-iframe'),
      btnPreviewClose: $('btn-preview-close'),
      btnPreviewDownload: $('btn-preview-download'),

      photoModal: $('photo-modal'),
      photoInput: $('photo-input'),
      photoGrid: $('photo-grid'),
      btnPhotoClose: $('btn-photo-close'),
      btnPhotoAdd: $('btn-photo-add'),
      btnPhotoClear: $('btn-photo-clear'),
    };
  }

  _renderThemes() {
    this.el.themeGroup.innerHTML = '';
    this.el.exportTheme.innerHTML = '';
    for (const id of THEME_ORDER) {
      const theme = THEMES[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-swatch';
      btn.dataset.themeId = id;
      btn.title = `配色：${theme.name}`;
      btn.setAttribute('aria-label', `切换为${theme.name}配色`);
      btn.style.background = theme.swatch;
      btn.addEventListener('click', () => this.selectTheme(id));
      this.el.themeGroup.appendChild(btn);

      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = theme.name;
      this.el.exportTheme.appendChild(opt);
    }
  }

  _renderPresets() {
    this.el.blessingPresets.innerHTML = '';
    for (const preset of BLESSING_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.addEventListener('click', () => {
        this.el.inputGreeting.value = preset.greeting;
        this.el.inputTo.value = preset.to;
        this.el.inputBody.value = preset.lines.join('\n');
        this.el.inputSender.value = preset.sender;
        this.el.inputFirework.value = preset.fireworkText;
        this._clearBlessingError();
      });
      this.el.blessingPresets.appendChild(btn);
    }
  }

  _applyThemeCss(theme) {
    if (!theme) return;
    const root = document.documentElement.style;
    root.setProperty('--text-main', theme.textColor);
    root.setProperty('--text-shadow', theme.textShadow);
    root.setProperty('--accent-gold', theme.accent);
  }

  _syncGreetingDom() {
    this.el.greeting.textContent = this.greetingText;
  }

  showToast(message, durationMs = 2400) {
    clearTimeout(this.toastTimer);
    this.el.toast.textContent = message;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, durationMs);
  }

  selectTheme(id) {
    if (!THEMES[id]) return;
    this.exp.setTheme(id);
    this._applyThemeCss(THEMES[id]);
    this.sound.playSfx('theme');
    this.syncUI();
    this.showToast(`已切换「${THEMES[id].name}」配色`);
  }

  toggleDock(collapsed) {
    this.dockCollapsed = typeof collapsed === 'boolean' ? collapsed : !this.dockCollapsed;
    document.body.classList.toggle('dock-collapsed', this.dockCollapsed);
    this.el.btnDockShow.classList.toggle('hidden', !this.dockCollapsed);
  }

  revealIntroUI() {
    document.body.classList.remove('intro-pending');
  }

  hideIntroUI() {
    document.body.classList.add('intro-pending');
    this.stopPoetry();
  }

  stopPoetry() {
    for (const id of this.poetryTimers) clearTimeout(id);
    this.poetryTimers = [];
    this.el.introPoetry.classList.remove('visible', 'fading');
    this.el.introPoetry.classList.add('hidden');
    this.el.introPoetry.setAttribute('aria-hidden', 'true');
  }

  playBlessingPoetry() {
    this.stopPoetry();
    const { to, lines, sender } = this.blessing;
    if (!to && (!lines || !lines.length)) return;

    this.el.poetryTo.textContent = '';
    this.el.poetryLines.innerHTML = '';
    this.el.poetrySender.textContent = '';
    this.el.introPoetry.classList.remove('hidden', 'fading');
    this.el.introPoetry.setAttribute('aria-hidden', 'false');

    const cursor = document.createElement('span');
    cursor.className = 'poetry-cursor';

    requestAnimationFrame(() => {
      this.el.introPoetry.classList.add('visible');
    });

    let t = 180;
    const toChars = Array.from(to || '');
    for (let i = 0; i < toChars.length; i++) {
      const idx = i;
      this.poetryTimers.push(
        window.setTimeout(() => {
          this.el.poetryTo.textContent = toChars.slice(0, idx + 1).join('');
          this.el.poetryTo.appendChild(cursor);
        }, t)
      );
      t += 40;
    }

    t += 150;
    for (const line of lines || []) {
      const lineEl = document.createElement('div');
      this.el.poetryLines.appendChild(lineEl);
      const chars = Array.from(line);
      for (let ci = 0; ci < chars.length; ci++) {
        const idx = ci;
        this.poetryTimers.push(
          window.setTimeout(() => {
            lineEl.textContent = chars.slice(0, idx + 1).join('');
            lineEl.appendChild(cursor);
          }, t)
        );
        t += 42;
      }
      t += 130;
    }

    this.poetryTimers.push(
      window.setTimeout(() => {
        if (sender) {
          this.el.poetrySender.textContent = `—— ${sender}`;
        }
        cursor.remove();
      }, t + 110)
    );

    this.poetryTimers.push(
      window.setTimeout(() => {
        this.el.introPoetry.classList.add('fading');
      }, t + 4200)
    );

    this.poetryTimers.push(
      window.setTimeout(() => {
        this.stopPoetry();
      }, t + 6500)
    );
  }

  _clearBlessingError() {
    this.el.blessingError.textContent = '';
    this.el.blessingError.classList.add('hidden');
  }

  _showBlessingError(msg) {
    this.el.blessingError.textContent = msg;
    this.el.blessingError.classList.remove('hidden');
  }

  openBlessingModal() {
    this.el.inputGreeting.value = this.greetingText;
    this.el.inputTo.value = this.blessing.to || '';
    this.el.inputBody.value = (this.blessing.lines || []).join('\n');
    this.el.inputSender.value = this.blessing.sender || '';
    this.el.inputFirework.value = this.blessing.fireworkText || '';
    this._clearBlessingError();
    this.el.blessingModal.classList.remove('hidden');
    this.el.inputGreeting.focus();
  }

  closeBlessingModal() {
    this.el.blessingModal.classList.add('hidden');
  }

  _saveBlessingFromForm(e) {
    e.preventDefault();
    const result = validateBlessingInput({
      greeting: this.el.inputGreeting.value,
      to: this.el.inputTo.value,
      body: this.el.inputBody.value,
      sender: this.el.inputSender.value,
      fireworkText: this.el.inputFirework.value,
    });

    if (!result.valid) {
      this._showBlessingError(result.errors.join('；'));
      return;
    }

    this.greetingText = result.normalized.greeting;
    this.blessing = {
      to: result.normalized.to,
      lines: result.normalized.lines,
      sender: result.normalized.sender,
      fireworkText: result.normalized.fireworkText,
    };

    try {
      localStorage.setItem(STORAGE_GREETING, this.greetingText);
      localStorage.setItem(STORAGE_BLESSING, JSON.stringify(this.blessing));
    } catch {}

    this._syncGreetingDom();
    this.closeBlessingModal();
    this.sound.playSfx('theme');
    this.playBlessingPoetry();
    this.showToast('新年祝福已保存');
  }

  openExportModal() {
    this.el.exportSummaryGreeting.textContent = this.greetingText;
    this.el.exportSummaryFirework.textContent = this.blessing.fireworkText || DEFAULT_NEW_YEAR_BLESSING.fireworkText;
    const camMode = this.exp.cameraMode === 'manual' ? 'cinematic' : this.exp.cameraMode;
    this.el.exportCameraMode.value = camMode;
    this.el.exportTheme.value = this.exp.themeId;
    this.el.exportStatus.classList.add('hidden');
    this.el.exportModal.classList.remove('hidden');
  }

  closeExportModal() {
    this.el.exportModal.classList.add('hidden');
  }

  _buildCurrentExport() {
    const html = buildStandaloneBlessingHtml({
      greeting: this.greetingText,
      blessing: this.blessing,
      themeId: this.el.exportTheme.value || this.exp.themeId,
      cameraMode: this.el.exportCameraMode.value || 'cinematic',
      autoFireworksLoop: this.el.exportAutoFw.checked,
    });
    const filename = buildExportFilename(this.blessing.to || this.blessing.sender);
    this.latestExportHtml = html;
    this.latestExportFilename = filename;
    return { html, filename };
  }

  _downloadLatestExport() {
    const { html, filename } = this._buildCurrentExport();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);

    const sizeKb = Math.max(1, Math.round(blob.size / 1024));
    this.el.exportStatus.textContent = `已生成并开始下载「${filename}」（约 ${sizeKb} KB），双击即可离线打开并自动运镜放映。`;
    this.el.exportStatus.classList.remove('hidden');
    this.showToast(`已导出 ${filename}`);
  }

  openExportPreview() {
    const { html } = this._buildCurrentExport();
    this.el.previewIframe.srcdoc = html;
    this.el.previewModal.classList.remove('hidden');
  }

  closeExportPreview() {
    this.el.previewModal.classList.add('hidden');
    this.el.previewIframe.srcdoc = '';
  }

  async openPhotoModal() {
    await this.renderPhotoGrid();
    this.el.photoModal.classList.remove('hidden');
  }

  closePhotoModal() {
    this.el.photoModal.classList.add('hidden');
  }

  async syncPhotosFromStore() {
    const items = await this.photoStore.getAll();
    this.exp.photoWall.clear();
    for (const item of items) {
      this.exp.photoWall.addPhoto(item.id, item.dataUrl, item.width, item.height);
    }
    this._updatePhotoBadge(items.length);
  }

  _updatePhotoBadge(count) {
    this.el.photoBadge.textContent = String(count);
    this.el.photoBadge.classList.toggle('hidden', count === 0);
  }

  async renderPhotoGrid() {
    const items = await this.photoStore.getAll();
    this._updatePhotoBadge(items.length);
    this.el.photoGrid.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'photo-empty';
      empty.textContent = '还没有添加照片，点击上方「选择照片」装点你的新年星河。';
      this.el.photoGrid.appendChild(empty);
      return;
    }
    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'photo-card';
      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = '新年回忆照片';
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'photo-remove';
      del.textContent = '×';
      del.setAttribute('aria-label', '删除此照片');
      del.addEventListener('click', async () => {
        await this.photoStore.remove(item.id);
        await this.syncPhotosFromStore();
        await this.renderPhotoGrid();
      });
      card.append(img, del);
      this.el.photoGrid.appendChild(card);
    }
  }

  async _handlePhotoFiles(files) {
    const list = Array.from(files || []).slice(0, 12);
    if (!list.length) return;
    let added = 0;
    for (const file of list) {
      try {
        const normalized = await normalizeImageFile(file, { maxSide: 960, quality: 0.86 });
        await this.photoStore.add({
          id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          dataUrl: normalized.dataUrl,
          width: normalized.width,
          height: normalized.height,
        });
        added++;
      } catch {}
    }
    if (added > 0) {
      await this.syncPhotosFromStore();
      await this.renderPhotoGrid();
      this.showToast(`已添加 ${added} 张新年照片`);
    }
  }

  syncSoundButton() {
    const playing = this.sound.isPlaying;
    const muted = !this.sound.enabled;
    this.el.btnSound.classList.toggle('playing', playing);
    this.el.btnSound.classList.toggle('muted', muted);
    this.el.btnSound.classList.toggle('pending', this.sound.isPendingUnlock);
    this.el.btnSound.setAttribute('aria-pressed', String(!muted));
    this.el.trackName.textContent = this.sound.currentTrack?.name || '金羊踏春';
  }

  syncUI() {
    const isScatter = this.exp.mode === 'SCATTER';
    this.el.modeLabel.textContent = isScatter ? '凝聚金羊' : '星云散开';
    this.el.btnMode.classList.toggle('active', isScatter);

    this.el.btnRotate.textContent = this.exp.autoRotate ? '❚❚' : '▶';
    this.el.btnRotate.classList.toggle('active', !this.exp.autoRotate);

    this.el.selectCamera.value = this.exp.cameraMode;

    const fwPlaying = Boolean(this.exp.photoFireworks?.playing);
    this.el.btnFireworks.classList.toggle('active', fwPlaying);
    this.el.btnFireworks.setAttribute('aria-pressed', String(fwPlaying));

    for (const btn of this.el.themeGroup.querySelectorAll('.theme-swatch')) {
      btn.classList.toggle('active', btn.dataset.themeId === this.exp.themeId);
    }

    this.syncSoundButton();
  }

  _bindActions() {
    this.el.greeting.addEventListener('click', () => this.openBlessingModal());
    this.el.poetryLetter.addEventListener('click', () => this.openBlessingModal());

    this.el.btnRotate.addEventListener('click', () => {
      this.exp.setAutoRotate(!this.exp.autoRotate);
      this.syncUI();
      this.showToast(this.exp.autoRotate ? '已继续自动运镜' : '已暂停自动运镜');
    });

    this.el.selectCamera.addEventListener('change', (e) => {
      const mode = e.target.value;
      this.exp.setCameraMode(mode);
      this.syncUI();
      const label = e.target.options[e.target.selectedIndex]?.textContent || '';
      if (label) this.showToast(`已切换运镜：${label}`);
    });

    this.el.btnMode.addEventListener('click', () => {
      const next = this.exp.mode === 'SHEEP' ? 'SCATTER' : 'SHEEP';
      this.exp.setMode(next);
      this.sound.playSfx(next === 'SCATTER' ? 'explode' : 'gather');
      this.syncUI();
    });

    this.el.btnFireworks.addEventListener('click', () => {
      this.sound.unlock({ fromGesture: true });
      if (this.exp.photoFireworks.playing) {
        this.exp.photoFireworks.stop();
        this.blessingFinale.cancel();
        this.syncUI();
        return;
      }
      this.stopPoetry();
      this.exp.startPhotoFireworks();
      this.syncUI();
    });

    this.el.btnBlessing.addEventListener('click', () => this.openBlessingModal());
    this.el.btnExport.addEventListener('click', () => this.openExportModal());
    this.el.btnPhotos.addEventListener('click', () => this.openPhotoModal());

    this.el.btnReplay.addEventListener('click', () => {
      this.blessingFinale.cancel();
      this.exp.replayIntro();
      this.syncUI();
    });

    this.el.btnDockHide.addEventListener('click', () => this.toggleDock(true));
    this.el.btnDockShow.addEventListener('click', () => this.toggleDock(false));

    this.el.btnSound.addEventListener('click', async () => {
      await this.sound.toggle();
      this.syncSoundButton();
    });

    this.el.btnMusicNext.addEventListener('click', async () => {
      const track = await this.sound.nextTrack();
      this.syncSoundButton();
      if (track?.name) this.showToast(`正在播放：${track.name}`);
    });

    // 祝福编辑弹窗
    this.el.blessingForm.addEventListener('submit', (e) => this._saveBlessingFromForm(e));
    this.el.btnBlessingClose.addEventListener('click', () => this.closeBlessingModal());
    this.el.btnBlessingCancel.addEventListener('click', () => this.closeBlessingModal());
    this.el.btnBlessingReset.addEventListener('click', () => {
      this.el.inputGreeting.value = DEFAULT_NEW_YEAR_GREETING;
      this.el.inputTo.value = DEFAULT_NEW_YEAR_BLESSING.to;
      this.el.inputBody.value = DEFAULT_NEW_YEAR_BLESSING.lines.join('\n');
      this.el.inputSender.value = DEFAULT_NEW_YEAR_BLESSING.sender;
      this.el.inputFirework.value = DEFAULT_NEW_YEAR_BLESSING.fireworkText;
      this._clearBlessingError();
    });
    this.el.blessingModal.addEventListener('click', (e) => {
      if (e.target === this.el.blessingModal) this.closeBlessingModal();
    });

    // 导出弹窗
    this.el.btnExportClose.addEventListener('click', () => this.closeExportModal());
    this.el.btnExportCancel.addEventListener('click', () => this.closeExportModal());
    this.el.btnExportDownload.addEventListener('click', () => this._downloadLatestExport());
    this.el.btnExportPreview.addEventListener('click', () => this.openExportPreview());
    this.el.exportModal.addEventListener('click', (e) => {
      if (e.target === this.el.exportModal) this.closeExportModal();
    });

    // 预览弹窗
    this.el.btnPreviewClose.addEventListener('click', () => this.closeExportPreview());
    this.el.btnPreviewDownload.addEventListener('click', () => this._downloadLatestExport());
    this.el.previewModal.addEventListener('click', (e) => {
      if (e.target === this.el.previewModal) this.closeExportPreview();
    });

    // 照片弹窗
    this.el.btnPhotoClose.addEventListener('click', () => this.closePhotoModal());
    this.el.btnPhotoAdd.addEventListener('click', () => this.el.photoInput.click());
    this.el.photoInput.addEventListener('change', async (e) => {
      await this._handlePhotoFiles(e.target.files);
      e.target.value = '';
    });
    this.el.btnPhotoClear.addEventListener('click', async () => {
      await this.photoStore.clear();
      await this.syncPhotosFromStore();
      await this.renderPhotoGrid();
      this.showToast('已清空照片挂件');
    });
    this.el.photoModal.addEventListener('click', (e) => {
      if (e.target === this.el.photoModal) this.closePhotoModal();
    });
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.el.previewModal.classList.contains('hidden')) {
          this.closeExportPreview();
          return;
        }
        if (!this.el.exportModal.classList.contains('hidden')) {
          this.closeExportModal();
          return;
        }
        if (!this.el.blessingModal.classList.contains('hidden')) {
          this.closeBlessingModal();
          return;
        }
        if (!this.el.photoModal.classList.contains('hidden')) {
          this.closePhotoModal();
          return;
        }
        if (this.exp.mode === 'FOCUS') {
          this.exp.exitFocus();
          this.syncUI();
        }
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        this.el.btnRotate.click();
      } else if (key === 'x') {
        this.el.btnMode.click();
      } else if (key === 'w') {
        this.el.btnFireworks.click();
      } else if (key === 'b') {
        this.openBlessingModal();
      } else if (key === 'e') {
        this.openExportModal();
      } else if (key === 'g') {
        this.openPhotoModal();
      } else if (key === 'i') {
        this.el.btnReplay.click();
      } else if (key === 'h') {
        this.toggleDock();
      } else if (key === 'm') {
        this.el.btnSound.click();
      } else if (key === 'n') {
        this.el.btnMusicNext.click();
      } else if (key === 'r') {
        this.exp.resetView();
        this.syncUI();
      }
    });
  }
}
