class RoomScene extends Phaser.Scene {
  constructor() {
    super('RoomScene');
  }

  init(data) {
    this.night = data.night || 1;
    this.score = data.score || 0;
    this.state = 'overview';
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
        this._ovTooltip.setText('доска').setPosition(ptr.x + 16, ptr.y - 12).setVisible(true);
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
      this._ovTooltip.setText('рабочий стол').setPosition(ptr.x + 16, ptr.y - 12).setVisible(true);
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
    this.overview.add(this.add.text(W / 2, 18, `НОЧЬ  ${this.night}`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(13),
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5, 0));

    // ── Close-up ────────────────────────────────────────────────────────────
    this.closeup = this.add.container(0, 0).setVisible(false);

    const tableIn = this.add.image(W / 2, H / 2, 'table_in').setDisplaySize(W, H);
    this.closeup.add(tableIn);

    // Tooltip follows cursor
    this.tooltip = this.add.text(0, 0, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(13),
      color: '#e8a838',
      backgroundColor: '#0d111799',
      padding: { x: 7, y: 4 },
      resolution: RESOLUTION
    }).setDepth(20).setVisible(false);

    // Interactive objects — hit zones + highlight overlays
    const items = [
      {
        key: 'table_book',  label: 'журнал клиентов',
        cx: W * 0.502, cy: H * 0.544, w: W * 0.272, h: H * 0.526,
        action: () => this.onBookClick()
      },
      {
        key: 'table_phone', label: 'телефон',
        cx: W * 0.856, cy: H * 0.253, w: W * 0.24, h: H * 0.436,
        action: () => this.onPhoneClick()
      },
      {
        key: 'table_bell',  label: 'начать ночь',
        cx: W * 0.109, cy: H * 0.706, w: W * 0.118, h: H * 0.194,
        action: () => this.onBellClick()
      },
    ];

    items.forEach(item => {
      let glow = null;
      if (this.textures.exists(item.key)) {
        glow = this.add.image(W / 2, H / 2, item.key)
          .setDisplaySize(W, H).setAlpha(0);
        this.closeup.add(glow);
      }

      const zone = this.add.zone(item.cx, item.cy, item.w, item.h)
        .setInteractive({ useHandCursor: true });
      this.closeup.add(zone);

      zone.on('pointerover', ptr => {
        if (glow) this.tweens.add({ targets: glow, alpha: 1, duration: dur(120) });
        this.tooltip.setText(item.label)
          .setPosition(ptr.x + 16, ptr.y - 12)
          .setVisible(true);
      });
      zone.on('pointermove', ptr => {
        this.tooltip.setPosition(ptr.x + 16, ptr.y - 12);
      });
      zone.on('pointerout', () => {
        if (glow) this.tweens.add({ targets: glow, alpha: 0, duration: dur(120) });
        this.tooltip.setVisible(false);
      });
      zone.on('pointerdown', () => item.action());
    });

    // Back button
    const backBtn = this.add.text(36, 28, '← назад', {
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
    this.state = 'closeup';
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.overview.setVisible(false);
      this.closeup.setVisible(true);
      this.cameras.main.fadeIn(200);
    });
  }

  exitCloseup() {
    this.state = 'overview';
    this.tooltip.setVisible(false);
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.closeup.setVisible(false);
      this.overview.setVisible(true);
      this.cameras.main.fadeIn(200);
    });
  }

  onBellClick() {
    this.tooltip.setVisible(false);
    // Сохраняем checkpoint перед началом ночи
    const _cp = SaveSystem.load() || SaveSystem.defaultSave();
    SaveSystem.save({ ..._cp, current_night: this.night, total_score: this.score });
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { night: this.night, score: this.score });
    });
  }

  onBookClick() {
    // Открыть архив
    this.scene.launch('ArchiveScene');
  }

  onPhoneClick() {
    // Зарезервировано для будущей механики
  }
}
