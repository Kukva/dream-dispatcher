class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  init(data) {
    this.from = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;
    this.settings = SaveSystem.loadSettings();

    // ── LAYOUT ENGINE ─────────────────────────────────
    // To add a new setting: push one object to ROW_DEFS.
    // Panel height and all Y positions recalculate automatically.
    const ROW_H    = 88;  // px per setting row (label + hint + breathing room)
    const PH_HEAD  = 78;  // header zone height (title + top divider)
    const PH_FOOT  = 72;  // footer zone height (bottom divider + buttons)

    const ROW_DEFS = [
      {
        label: t('set_font_label'),
        hint:  t('set_font_hint'),
        build: (cx, ex, y) => this.buildSegments(cx, ex, y, 'fontSize', ['обычный', 'крупный'])
      },
      {
        label: t('set_anim_label'),
        hint:  t('set_anim_hint'),
        build: (cx, ex, y) => this.buildToggle(cx, y, 'animEnabled')
      },
      {
        label: t('set_fs_label'),
        hint:  null,
        build: (cx, ex, y) => this.buildFullscreenBtn(cx, y)
      }
    ];

    const PW = 560;
    const PH = PH_HEAD + ROW_DEFS.length * ROW_H + PH_FOOT;
    const PX = W / 2 - PW / 2;
    const PY = H / 2 - PH / 2;

    const LX    = PX + 24;
    const CX    = W / 2 + 10;
    const CEX   = PX + PW - 24;
    const hintW = CX - LX - 16;  // hint text confined to left column

    // ── PANEL ─────────────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117, 0.95);

    const panel = this.add.graphics();
    panel.fillStyle(0x1a2233);
    panel.fillRect(PX, PY, PW, PH);
    panel.lineStyle(2, 0x2e4057);
    panel.strokeRect(PX, PY, PW, PH);

    this.add.text(W / 2, PY + 38, t('set_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: fs(32),
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const divTop = this.add.graphics();
    divTop.lineStyle(1, 0x2e4057, 0.5);
    divTop.lineBetween(PX + 20, PY + 68, PX + PW - 20, PY + 68);

    // ── ROWS ──────────────────────────────────────────
    ROW_DEFS.forEach((row, i) => {
      const y = PY + PH_HEAD + i * ROW_H + ROW_H / 2;

      this.add.text(LX, y, row.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(16),
        color: '#7a8599',
        resolution: RESOLUTION
      }).setOrigin(0, 0.5);

      row.build(CX, CEX, y);

      if (row.hint) {
        this.add.text(LX, y + 22, row.hint, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: fs(10),
          color: '#2e4057',
          wordWrap: { width: hintW },
          resolution: RESOLUTION
        }).setOrigin(0, 0);
      }
    });

    // ── FOOTER ────────────────────────────────────────
    const footerTopY = PY + PH_HEAD + ROW_DEFS.length * ROW_H;

    const divBot = this.add.graphics();
    divBot.lineStyle(1, 0x2e4057, 0.5);
    divBot.lineBetween(PX + 20, footerTopY + 10, PX + PW - 20, footerTopY + 10);

    const btnY = footerTopY + 46;
    this.makeButton(W / 2 - 90, btnY, t('btn_save'), '#e8a838', '#ffffff', () => {
      SaveSystem.saveSettings(this.settings);
      applySettings();
      this.close();
    });
    this.makeButton(W / 2 + 90, btnY, t('btn_cancel'), '#7a8599', '#d4cfc8', () => this.close());
  }

  // ── HELPERS ───────────────────────────────────────

  buildSegments(cx, ex, y, key, values) {
    const totalW = ex - cx;
    const gap    = 8;
    const segW   = Math.floor((totalW - (values.length - 1) * gap) / values.length);
    const refs   = [];

    const fontDisplay = { 'обычный': t('set_font_normal'), 'крупный': t('set_font_large') };

    values.forEach((val, vi) => {
      const sx    = cx + vi * (segW + gap);
      const isSel = this.settings[key] === val;

      const bg  = this.add.graphics();
      const txt = this.add.text(sx + segW / 2, y, fontDisplay[val] || val, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize:   fs(13),
        color:      isSel ? '#0d1117' : '#7a8599',
        resolution: RESOLUTION
      }).setOrigin(0.5);

      this.drawSeg(bg, sx, y, segW, isSel, false);
      refs.push({ bg, txt, val, sx, segW });

      const zone = this.add.zone(sx + segW / 2, y, segW, 32).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => { if (this.settings[key] !== val) this.drawSeg(bg, sx, y, segW, false, true); });
      zone.on('pointerout',  () => { if (this.settings[key] !== val) this.drawSeg(bg, sx, y, segW, false, false); });
      zone.on('pointerdown', () => {
        this.settings[key] = val;
        refs.forEach(r => {
          const sel = r.val === val;
          this.drawSeg(r.bg, r.sx, y, r.segW, sel, false);
          r.txt.setColor(sel ? '#0d1117' : '#7a8599');
        });
      });
    });
  }

  drawSeg(gfx, sx, cy, w, selected, hover) {
    gfx.clear();
    gfx.fillStyle(selected ? 0xe8a838 : hover ? 0x2e4057 : 0x1e2d45);
    gfx.fillRect(sx, cy - 16, w, 32);
    gfx.lineStyle(1, selected ? 0xe8a838 : 0x2e4057);
    gfx.strokeRect(sx, cy - 16, w, 32);
  }

  buildToggle(cx, y, key) {
    const btnW = 120;
    const bg   = this.add.graphics();
    const txt  = this.add.text(cx + btnW / 2, y, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(14),
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const redraw = () => {
      const on = this.settings[key];
      bg.clear();
      bg.fillStyle(on ? 0x1e3d2e : 0x3d1e1e);
      bg.fillRect(cx, y - 16, btnW, 32);
      bg.lineStyle(2, on ? 0x4caf82 : 0xc94f4f);
      bg.strokeRect(cx, y - 16, btnW, 32);
      txt.setText(on ? t('set_anim_on') : t('set_anim_off'));
      txt.setColor(on ? '#4caf82' : '#c94f4f');
    };
    redraw();

    const zone = this.add.zone(cx + btnW / 2, y, btnW, 32).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => { this.settings[key] = !this.settings[key]; redraw(); });
  }

  buildFullscreenBtn(cx, y) {
    const btnW = 200;
    const bg   = this.add.graphics();
    const txt  = this.add.text(cx + btnW / 2, y, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(12),
      color: '#d4cfc8',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const redraw = () => {
      const isFS = this.scale.isFullscreen;
      bg.clear();
      bg.fillStyle(0x1e2d45);
      bg.fillRect(cx, y - 16, btnW, 32);
      bg.lineStyle(1, 0x4a6080);
      bg.strokeRect(cx, y - 16, btnW, 32);
      txt.setText(isFS ? t('set_fs_on') : t('set_fs_off'));
    };
    redraw();

    const zone = this.add.zone(cx + btnW / 2, y, btnW, 32).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { bg.clear(); bg.fillStyle(0x2e4057); bg.fillRect(cx, y - 16, btnW, 32); bg.lineStyle(1, 0xe8a838); bg.strokeRect(cx, y - 16, btnW, 32); });
    zone.on('pointerout',  () => redraw());
    zone.on('pointerdown', () => {
      this.scale.toggleFullscreen();
      this.time.delayedCall(100, () => redraw());
    });
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(19),
      color,
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout',  () => btn.setColor(color));
    btn.on('pointerdown', callback);
    return btn;
  }

  close() {
    const caller = this.scene.get(this.from);
    if (caller && caller.input) caller.input.enabled = true;
    this.scene.stop('SettingsScene');
    if (this.from === 'PauseScene') this.scene.launch('PauseScene');
  }
}
