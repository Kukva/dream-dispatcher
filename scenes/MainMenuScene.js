class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    const W = 1280, H = 720;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 160, W, 160);
    deco.lineBetween(0, 580, W, 580);

    this.add.text(W / 2, 100, t('main_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '64px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 135, t('main_subtitle'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#7a8599',
      letterSpacing: 4,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // Весь контентный блок (описание + кнопки) центрируется между линиями y=160 и y=580
    const LINE_TOP = 160, LINE_BOT = 580;
    const DESC_H = 46, BTN_GAP = 24, BTN_STEP = 52, HALF_BTN = 20;
    const hasSave = SaveSystem.exists();
    const meta = MetaProgressionSystem.load();
    const archiveUnlocked = meta.unlocked_conditions.includes('ach_ending_neutral')
      || meta.endings_seen.includes('neutral');
    const buttons = [
      { label: t('btn_new_game'),  color: '#e8a838', hover: '#ffffff', cb: () => {
        this.input.enabled = false;
        SaveSystem.clear();
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('DialogueScene', { key: 'intro', next: 'RoomScene', nextData: { night: 1, score: 0 } });
        });
      }},
      { label: t('btn_continue'), color: hasSave ? '#7a8599' : '#2e4057', hover: hasSave ? '#d4cfc8' : '#2e4057', cb: () => {
        if (!hasSave) return;
        this.input.enabled = false;
        const save = SaveSystem.load();
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('RoomScene', { night: save.current_night, score: save.total_score });
        });
      }},
      { label: t('btn_achievements'), color: '#7a8599', hover: '#d4cfc8', cb: () => {
        if (this._achOpen) return;
        this._achOpen = true;
        this.scene.launch('AchievementsScene', { from: 'MainMenuScene' });
        this.scene.bringToTop('AchievementsScene');
      }},
      { label: t('btn_settings'),  color: '#7a8599', hover: '#d4cfc8', cb: () => {
        this.input.enabled = false;
        this.scene.launch('SettingsScene', { from: 'MainMenuScene' });
      }},
      { label: t('btn_about'),    color: '#7a8599', hover: '#d4cfc8', cb: () => {
        this.input.enabled = false;
        this.scene.launch('AboutScene', { from: 'MainMenuScene' });
      }},
      { label: t('btn_archive'),
        color: archiveUnlocked ? '#7a8599' : '#3a1515',
        hover: archiveUnlocked ? '#d4cfc8' : '#3a1515',
        cb: () => {
          if (!archiveUnlocked) return;
          this.input.enabled = false;
          this.scene.launch('ArchiveScene', { from: 'MainMenuScene' });
        }
      }
    ];
    const totalH  = DESC_H + BTN_GAP + (buttons.length - 1) * BTN_STEP + HALF_BTN * 2;
    const blockTop = Math.round((LINE_TOP + LINE_BOT - totalH) / 2);
    const descY    = blockTop + DESC_H / 2;
    const btn1Y    = blockTop + DESC_H + BTN_GAP + HALF_BTN;

    this.add.text(W / 2, descY, t('main_desc'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px',
      color: '#4a5568',
      align: 'center',
      lineSpacing: 8,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    buttons.forEach((btn, i) => {
      const btnY = Math.round(btn1Y + BTN_STEP * i);
      const refs = this.makeButton(W / 2, btnY, btn.label, btn.color, btn.hover, btn.cb);
      if (btn.label === t('btn_archive') && !archiveUnlocked) {
        refs.lBrace.setAlpha(0);
        refs.rBrace.setAlpha(0);
        refs.lbl.setAlpha(0);
        this._createArchiveHTMLGlitch(btnY);
        refs.zone.removeAllListeners('pointerover');
        refs.zone.removeAllListeners('pointerout');
        refs.zone.removeAllListeners('pointerdown');
        refs.zone.on('pointerover', () => {
          if (this._archiveGlitchDiv) this._archiveGlitchDiv.classList.add('hov');
        });
        refs.zone.on('pointerout', () => {
          if (this._archiveGlitchDiv) this._archiveGlitchDiv.classList.remove('hov');
        });
        refs.zone.on('pointerdown', () => {
          const d = this._archiveGlitchDiv;
          if (!d) return;
          d.classList.remove('hov');
          d.classList.add('locked-click');
          this.time.delayedCall(450, () => {
            if (this._archiveGlitchDiv) this._archiveGlitchDiv.classList.remove('locked-click');
          });
        });
      }
    });

    // Lang switcher — по центру между нижней линией и подсказкой
    const langY = 610;
    const LANG_GAP = 48; // расстояние между кнопками
    const langs = LocaleSystem.langs;
    const totalLangW = langs.length * LANG_GAP - LANG_GAP / 2;
    langs.forEach((lang, i) => {
      const isActive = LocaleSystem.lang === lang;
      const lx = W / 2 - totalLangW / 2 + i * LANG_GAP;
      if (i > 0) {
        this.add.text(lx - LANG_GAP / 2, langY, '·', {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '13px', color: '#2e4057', resolution: RESOLUTION
        }).setOrigin(0.5);
      }
      const btn = this.add.text(lx, langY, lang.toUpperCase(), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: isActive ? '#e8a838' : '#2e4057',
        resolution: RESOLUTION
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => { if (!isActive) btn.setColor('#7a8599'); });
      btn.on('pointerout',  () => { if (!isActive) btn.setColor('#2e4057'); });
      btn.on('pointerdown', () => { LocaleSystem.setLang(lang); this.scene.restart(); });
    });

    this.add.text(W / 2, 650, t('main_hint'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#2e4057',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.input.keyboard.on('keydown-F', (e) => {
      if (e.ctrlKey && e.shiftKey) {
        this.input.enabled = false;
        this.scene.launch('AdminScene', { from: 'MainMenuScene' });
      }
    });

    this.cameras.main.fadeIn(400);
  }

  _createArchiveHTMLGlitch(gameY) {
    const canvas = this.sys.game.canvas;

    // Three spans mirror Phaser's lBrace / lbl / rBrace layout
    const div = document.createElement('div');
    div.className = 'chroma-glitch-btn';
    div.style.display        = 'flex';
    div.style.justifyContent = 'space-between';
    div.style.alignItems     = 'center';
    div.style.boxSizing      = 'border-box';
    div.innerHTML = `<span>[</span><span>${t('btn_archive')}</span><span>]</span>`;
    document.body.appendChild(div);
    this._archiveGlitchDiv = div;

    const reposition = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const sx   = rect.width  / 1280;
      const sy   = rect.height / 720;
      const btnW = Math.round(320 * sx);
      div.style.fontSize    = Math.round(26 * sx) + 'px';
      div.style.width       = btnW + 'px';
      div.style.paddingLeft = div.style.paddingRight = Math.round(6 * sx) + 'px';
      div.style.left        = (rect.left + (640 - 160) * sx) + 'px';
      div.style.top         = (rect.top  + gameY * sy) + 'px';
      div.style.transform   = 'translateY(-50%)';
    };
    reposition();

    this._archiveResizeFn = () => requestAnimationFrame(reposition);
    window.addEventListener('resize', this._archiveResizeFn);

    this.events.once('shutdown', () => {
      if (this._archiveGlitchDiv) {
        this._archiveGlitchDiv.remove();
        this._archiveGlitchDiv = null;
      }
      window.removeEventListener('resize', this._archiveResizeFn);
    });
  }

  update() {
    if (!this._archiveGlitchDiv) return;
    const overlayOpen = ['AboutScene', 'SettingsScene', 'AchievementsScene', 'ArchiveScene', 'AdminScene']
      .some(k => this.scene.isActive(k));
    if (overlayOpen) { this._archiveGlitchDiv.style.visibility = 'hidden'; return; }
    this._archiveGlitchDiv.style.visibility = 'visible';
    const fade = this.cameras.main.fadeEffect;
    this._archiveGlitchDiv.style.opacity = (fade.isRunning || fade.isComplete)
      ? String(Math.max(0, 1 - fade.alpha))
      : '1';
  }

  makeButton(x, y, label, color, hoverColor, callback) {
    const btnW = 320, half = btnW / 2;
    const style = { fontFamily: "'IBM Plex Mono', monospace", fontSize: '26px', color, resolution: RESOLUTION };

    const lBrace = this.add.text(x - half + 6, y, '[', { ...style }).setOrigin(0, 0.5);
    const rBrace = this.add.text(x + half - 6, y, ']', { ...style }).setOrigin(1, 0.5);
    const lbl    = this.add.text(x, y, label, { ...style }).setOrigin(0.5, 0.5);

    const zone = this.add.zone(x, y, btnW, 40).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { lBrace.setColor(hoverColor); rBrace.setColor(hoverColor); lbl.setColor(hoverColor); });
    zone.on('pointerout',  () => { lBrace.setColor(color); rBrace.setColor(color); lbl.setColor(color); });
    zone.on('pointerdown', callback);
    return { lBrace, rBrace, lbl, zone };
  }
}
