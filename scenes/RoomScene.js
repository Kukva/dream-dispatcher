class RoomScene extends Phaser.Scene {
  constructor() {
    super('RoomScene');
  }

  init(data) {
    this.night = data.night || 1;
    this.score = data.score || 0;
    this.state = 'overview';
    this._transitioning = false;
  }

  create() {
    const W = 1280, H = 720;

    this.cameras.main.fadeIn(400);

    // ── Overview ────────────────────────────────────────────────────────────
    this.overview = this.add.container(0, 0);

    // Wall background
    const wall = this.textures.exists('wall_old')
      ? this.add.image(W / 2, H / 2, 'wall_old').setDisplaySize(W, H)
      : this.add.rectangle(W / 2, H / 2, W, H, 0x1a1410);
    this.overview.add(wall);

    // Board — upper-left area of the wall
    const boardKey = `board_night_${Math.min(this.night, 10)}`;
    if (this.textures.exists(boardKey)) {
      const board = this.add.image(W / 2, H * 0.32, boardKey);
      // Preserve aspect ratio — scale by width only
      board.setScale((W * 0.62 / 1.35) / board.width);

      const bw = board.displayWidth, bh = board.displayHeight;
      const bx = W / 2 - bw / 2, by = H * 0.32 - bh / 2;

      // Drop shadow
      const shadow = this.add.graphics();
      shadow.fillStyle(0x000000, 0.55);
      shadow.fillRect(bx + 4, by + 4, bw, bh);
      this.overview.add(shadow);

      // Darken board
      board.setTint(0x5c4a32);
      this.overview.add(board);

      // Surrounding shadow — vignette around board edges (lamp is on table below-left)
      const vign = this.add.graphics();
      const edgeSize = 48;
      // Top edge
      for (let i = 0; i < edgeSize; i++) {
        vign.fillStyle(0x000000, 0.28 * (1 - i / edgeSize));
        vign.fillRect(bx, by + i, bw, 1);
      }
      // Bottom edge
      for (let i = 0; i < edgeSize; i++) {
        vign.fillStyle(0x000000, 0.28 * (1 - i / edgeSize));
        vign.fillRect(bx, by + bh - 1 - i, bw, 1);
      }
      // Left edge
      for (let i = 0; i < edgeSize; i++) {
        vign.fillStyle(0x000000, 0.28 * (1 - i / edgeSize));
        vign.fillRect(bx + i, by, 1, bh);
      }
      // Right edge
      for (let i = 0; i < edgeSize; i++) {
        vign.fillStyle(0x000000, 0.35 * (1 - i / edgeSize));
        vign.fillRect(bx + bw - 1 - i, by, 1, bh);
      }
      this.overview.add(vign);

      // Board hover glow — tight multi-layer gradient (~8px outward, same visual size as before)
      const boardGlow = this.add.graphics().setAlpha(0);
      const glowLayers = 8;
      for (let i = 0; i < glowLayers; i++) {
        const pad = i + 1;
        const a = 0.7 * (1 - i / glowLayers);
        boardGlow.lineStyle(2, 0xe8a838, a);
        boardGlow.strokeRoundedRect(bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 4 + pad);
      }
      this.overview.add(boardGlow);

      // Invisible zone over board for hover
      const boardZone = this.add.zone(W / 2, H * 0.32, bw, bh).setInteractive({ useHandCursor: true });
      this.overview.add(boardZone);
      boardZone.on('pointerover', ptr => {
        this.tweens.add({ targets: boardGlow, alpha: 1, duration: dur(150) });
        this._ovTooltip.setText(t('room_board')).setPosition(ptr.x + 16, ptr.y - 12).setVisible(true);
      });
      boardZone.on('pointermove', ptr => this._ovTooltip.setPosition(ptr.x + 16, ptr.y - 12));
      boardZone.on('pointerout', () => {
        this.tweens.add({ targets: boardGlow, alpha: 0, duration: dur(150) });
        this._ovTooltip.setVisible(false);
      });

      // Lamp glow — radial gradient quarter circle, bright center → transparent edge
      const glow = this.add.graphics();
      const maxR = bw * 0.48;
      const steps = 32;
      for (let i = steps; i >= 1; i--) {
        const r = maxR * (i / steps);
        const a = 0.028 * (1 - i / steps);
        glow.fillStyle(0xe8b040, a);
        glow.slice(bx, by + bh, r, -Math.PI / 2, 0, false);
        glow.fillPath();
      }
      this.overview.add(glow);
    }

    // Table — bottom area (image only, not interactive itself)
    let table;
    if (this.textures.exists('table_fon')) {
      table = this.add.image(W / 2, H * 0.52, 'table_fon');
      const tScale = W / table.width;
      table.setScale(tScale);
    } else {
      table = this.add.rectangle(W / 2, H * 0.78, W, H * 0.44, 0x2a1a08);
    }
    this.overview.add(table);

    // Hover layer — same position/scale, fades in over base image
    let tableHoverImg = null;
    if (this.textures.exists('table_fon_hover')) {
      tableHoverImg = this.add.image(W / 2, H * 0.52, 'table_fon_hover')
        .setScale(W / this.textures.get('table_fon_hover').getSourceImage().width)
        .setAlpha(0);
      this.overview.add(tableHoverImg);
    }

    // Hit zone — starts near the actual table surface edge (~67% down)
    const tableZone = this.add.zone(W / 2, H * 0.842, W, H * 0.33)
      .setInteractive({ useHandCursor: true });
    this.overview.add(tableZone);

    tableZone.on('pointerover', ptr => {
      if (tableHoverImg) this.tweens.add({ targets: tableHoverImg, alpha: 1, duration: dur(150) });
      this._ovTooltip.setText(t('room_table')).setPosition(ptr.x + 16, ptr.y - 12).setVisible(true);
    });
    tableZone.on('pointermove', ptr => this._ovTooltip.setPosition(ptr.x + 16, ptr.y - 12));
    tableZone.on('pointerout', () => {
      if (tableHoverImg) this.tweens.add({ targets: tableHoverImg, alpha: 0, duration: dur(150) });
      this._ovTooltip.setVisible(false);
    });
    tableZone.on('pointerdown', () => this.enterCloseup());

    // Overview tooltip (follows cursor, same style as close-up tooltip)
    this._ovTooltip = this.add.text(0, 0, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(13),
      color: '#e8a838',
      backgroundColor: '#0d111799',
      padding: { x: 7, y: 4 },
      resolution: RESOLUTION
    }).setDepth(20).setVisible(false);
    this.overview.add(this._ovTooltip);

    // Night label
    this.overview.add(this.add.text(W / 2, 18, t('room_night', { n: this.night }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(13),
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5, 0));

    // ── Close-up ────────────────────────────────────────────────────────────
    this.closeup = this.add.container(0, 0).setVisible(false);

    // Пустой стол (только лампа)
    const tableInner = this.textures.exists('table_inner')
      ? this.add.image(W / 2, H / 2, 'table_inner').setDisplaySize(W, H)
      : this.add.rectangle(W / 2, H / 2, W, H, 0x1a1008);
    this.closeup.add(tableInner);

    // Tooltip follows cursor
    this.tooltip = this.add.text(0, 0, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(13),
      color: '#e8a838',
      backgroundColor: '#0d111799',
      padding: { x: 7, y: 4 },
      resolution: RESOLUTION
    }).setDepth(20).setVisible(false);

    // Объекты: base — нормальный вид, light — hover.
    // zones — массив хит-зон; если не задан, создаётся одна зона по cx/cy/w/zoneH.
    const items = [
      { base: 'book',     light: 'book_light',     label: t('room_journal'),
        cx: W*0.4909, cy: H*0.4882, w: W*0.2943, zoneH: H*0.5875,
        action: () => this.onBookClick() },
      { base: 'phone',    light: 'phone_light',    label: t('room_phone'),
        cx: W*0.8277, cy: H*0.2319, w: W*0.2664, zoneH: H*0.4028,
        action: () => this.onPhoneClick() },
      { base: 'bell',     light: 'bell_light',     label: t('room_bell'),
        cx: W*0.2039, cy: H*0.6778, w: W*0.1266, zoneH: H*0.2278,
        action: () => this.onBellClick() },
      { base: 'ashtray',  light: 'ashtray_light',  label: t('room_ashtray'),
        cx: W*0.7266, cy: H*0.5333, w: W*0.1047, zoneH: H*0.1833,
        action: () => {} },
      { base: 'archives', light: 'archives_light', label: t('room_archives'),
        cx: W*0.8406, cy: H*0.7715, w: W*0.3000, zoneH: H*0.4542,
        zones: [
          { cx: W*0.7703, cy: H*0.8278, w: W*0.1563, h: H*0.3000 },
          { cx: W*0.8984, cy: H*0.7333, w: W*0.1719, h: H*0.3500 },
        ],
        action: () => this.onArchivesClick() },
    ];

    items.forEach(item => {
      // Базовый объект — масштаб по ширине, высота пропорционально
      let baseImg = null, lightImg = null;
      if (this.textures.exists(item.base)) {
        baseImg = this.add.image(item.cx, item.cy, item.base);
        baseImg.setDisplaySize(item.w, item.w * baseImg.height / baseImg.width);
        this.closeup.add(baseImg);
      }
      // Hover (light) версия — та же позиция/размер, alpha=0
      if (this.textures.exists(item.light)) {
        lightImg = this.add.image(item.cx, item.cy, item.light);
        if (baseImg) lightImg.setDisplaySize(baseImg.displayWidth, baseImg.displayHeight);
        else lightImg.setDisplaySize(item.w, item.w);
        lightImg.setAlpha(0);
        this.closeup.add(lightImg);
      }

      // Хит-зоны: либо из item.zones, либо одна по умолчанию
      const zoneDefs = item.zones
        || [{ cx: item.cx, cy: item.cy, w: item.w, h: item.zoneH }];

      let hoverCount = 0; // сколько зон сейчас под курсором

      zoneDefs.forEach(zd => {
        const zone = this.add.zone(zd.cx, zd.cy, zd.w, zd.h)
          .setInteractive({ useHandCursor: true });
        this.closeup.add(zone);

        zone.on('pointerover', ptr => {
          hoverCount++;
          if (lightImg && hoverCount === 1)
            this.tweens.add({ targets: lightImg, alpha: 1, duration: dur(120) });
          this.tooltip.setText(item.label)
            .setPosition(ptr.x + 16, ptr.y - 12)
            .setVisible(true);
        });
        zone.on('pointermove', ptr => {
          this.tooltip.setPosition(ptr.x + 16, ptr.y - 12);
        });
        zone.on('pointerout', () => {
          hoverCount = Math.max(0, hoverCount - 1);
          if (hoverCount === 0) {
            if (lightImg) this.tweens.add({ targets: lightImg, alpha: 0, duration: dur(120) });
            this.tooltip.setVisible(false);
          }
        });
        zone.on('pointerdown', () => item.action());
      });
    });

    // Back button
    const backBtn = this.add.text(36, 28, t('btn_back'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(14),
      color: '#7a8599',
      resolution: RESOLUTION
    }).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#d4cfc8'));
    backBtn.on('pointerout',  () => backBtn.setColor('#7a8599'));
    backBtn.on('pointerdown', () => this.exitCloseup());
    this.closeup.add(backBtn);
    this.closeup.add(this.tooltip);

    // ESC — выход из приближения или открыть паузу
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.state === 'closeup') {
        this.exitCloseup();
      } else {
        this.scene.launch('PauseScene', { from: 'RoomScene' });
        this.scene.sleep();
      }
    });
  }

  enterCloseup() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.state = 'closeup';
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.overview.setVisible(false);
      this.closeup.setVisible(true);
      this.cameras.main.fadeIn(200);
      this.cameras.main.once('camerafadeincomplete', () => { this._transitioning = false; });
    });
  }

  exitCloseup() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.state = 'overview';
    this.tooltip.setVisible(false);
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.closeup.setVisible(false);
      this.overview.setVisible(true);
      this.cameras.main.fadeIn(200);
      this.cameras.main.once('camerafadeincomplete', () => { this._transitioning = false; });
    });
  }

  onBellClick() {
    if (this._transitioning) return;
    this._transitioning = true;
    this.input.enabled = false;
    this.tooltip.setVisible(false);
    const _cp = SaveSystem.load() || SaveSystem.defaultSave();
    SaveSystem.save({ ..._cp, current_night: this.night, total_score: this.score });
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { night: this.night, score: this.score });
    });
  }

  onBookClick() {
    this.onBellClick();
  }

  onArchivesClick() {
    if (this._transitioning) return;
    this.input.enabled = false;
    this.scene.launch('ArchiveScene', { from: 'RoomScene' });
  }

  onPhoneClick() {
    // Зарезервировано: звонок Рины (пре-ночной диалог)
  }
}
