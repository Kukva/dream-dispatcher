class AchievementsScene extends Phaser.Scene {
  constructor() {
    super('AchievementsScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;

    // ── BACKGROUND ────────────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 120, W, 120);
    deco.lineBetween(0, 630, W, 630);

    // ── HEADER ────────────────────────────────────────────
    this.add.text(W / 2, 48, 'ДОСТИЖЕНИЯ', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '48px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const achievements = MetaProgressionSystem.getAchievements();
    const unlocked = achievements.filter(a => a.unlocked).length;

    this.add.text(W / 2, 95, `${unlocked} / ${achievements.length} разблокировано`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#4a5568',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── GRID ──────────────────────────────────────────────
    const COLS    = 5;
    const CW      = 200, CH = 180;
    const GAP     = 14;
    const GRID_W  = COLS * CW + (COLS - 1) * GAP;
    const START_X = (W - GRID_W) / 2;
    const START_Y = 138;

    achievements.forEach((ach, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const cx  = START_X + col * (CW + GAP);
      const cy  = START_Y + row * (CH + GAP);
      this._drawCard(cx, cy, CW, CH, ach);
    });

    // ── BACK BUTTON ───────────────────────────────────────
    const back = this.add.text(W / 2, 665, '[ НАЗАД ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerover', () => back.setColor('#d4cfc8'));
    back.on('pointerout',  () => back.setColor('#7a8599'));
    back.on('pointerdown', () => this._close());

    this.input.keyboard.on('keydown-ESC', () => this._close());

    this.cameras.main.fadeIn(300);
  }

  _drawCard(x, y, w, h, ach) {
    const col = parseInt(ach.color, 16);
    const bgCol = parseInt(ach.bg, 16);

    // Card background
    const cardGfx = this.add.graphics();
    cardGfx.fillStyle(ach.unlocked ? bgCol : 0x0d1117);
    cardGfx.fillRect(x, y, w, h);
    cardGfx.lineStyle(1, ach.unlocked ? col : 0x1e2d45, 1);
    cardGfx.strokeRect(x, y, w, h);

    const cx = x + w / 2;
    const iconY = y + 12;
    const iconSize = 52;

    if (ach.unlocked) {
      // Colored icon background
      const ibgGfx = this.add.graphics();
      ibgGfx.fillStyle(col, 0.15);
      ibgGfx.fillRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      ibgGfx.lineStyle(1, col, 0.4);
      ibgGfx.strokeRect(cx - iconSize / 2, iconY, iconSize, iconSize);

      // Icon shape
      const iconGfx = this.add.graphics();
      this._drawIcon(iconGfx, ach.icon, cx, iconY + iconSize / 2, iconSize * 0.72, col);

      // Name
      this.add.text(cx, iconY + iconSize + 12, ach.name, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12),
        color: '#' + ach.color,
        fontStyle: 'bold',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0);

      // Description
      this.add.text(cx, iconY + iconSize + 30, ach.description, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#7a8599',
        wordWrap: { width: w - 20 },
        align: 'center',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0);

      // Dream reward badge
      if (ach.grants && ach.grants.dream_id) {
        const rewardBg = this.add.graphics();
        rewardBg.fillStyle(col, 0.12);
        rewardBg.fillRect(x + 6, y + h - 26, w - 12, 20);
        this.add.text(cx, y + h - 16, '★ сон разблокирован', {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '9px',
          color: '#' + ach.color,
          resolution: RESOLUTION
        }).setOrigin(0.5, 0.5);
      }

    } else {
      // Locked — icon placeholder
      const ibgGfx = this.add.graphics();
      ibgGfx.fillStyle(0x1a2233);
      ibgGfx.fillRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      ibgGfx.lineStyle(1, 0x2e4057);
      ibgGfx.strokeRect(cx - iconSize / 2, iconY, iconSize, iconSize);

      this.add.text(cx, iconY + iconSize / 2, '?', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '28px',
        color: '#2e4057',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0.5);

      // Name (hidden if secret)
      this.add.text(cx, iconY + iconSize + 12,
        ach.secret ? '???' : ach.name, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12),
        color: '#2e4057',
        fontStyle: 'bold',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0);

      // Description
      this.add.text(cx, iconY + iconSize + 30,
        ach.secret ? '???' : ach.description, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#1e2d45',
        wordWrap: { width: w - 20 },
        align: 'center',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0);

      // Lock status
      this.add.text(cx, y + h - 16, 'заблокировано', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '9px',
        color: '#1e2d45',
        resolution: RESOLUTION
      }).setOrigin(0.5, 0.5);
    }
  }

  // ── ICON DRAWING ──────────────────────────────────────────

  _drawIcon(gfx, type, cx, cy, size, colorInt) {
    const h = size / 2;
    gfx.fillStyle(colorInt, 1);
    gfx.lineStyle(Math.max(2, size * 0.1), colorInt, 1);

    switch (type) {
      case 'star': {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI / 5) - Math.PI / 2;
          const r = i % 2 === 0 ? h * 0.9 : h * 0.38;
          pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
        }
        gfx.fillPoints(pts, true, true);
        break;
      }
      case 'ring': {
        const lw = Math.max(3, size * 0.14);
        gfx.lineStyle(lw, colorInt, 1);
        gfx.strokeCircle(cx, cy, h * 0.7);
        gfx.fillCircle(cx, cy, h * 0.18);
        break;
      }
      case 'lightning': {
        // Bolt: top-right → middle-left → bottom-right
        const pts = [
          { x: cx + h * 0.28, y: cy - h * 0.9 },
          { x: cx - h * 0.1,  y: cy - h * 0.04 },
          { x: cx + h * 0.3,  y: cy - h * 0.04 },
          { x: cx - h * 0.28, y: cy + h * 0.9 },
          { x: cx + h * 0.1,  y: cy + h * 0.06 },
          { x: cx - h * 0.3,  y: cy + h * 0.06 }
        ];
        gfx.fillPoints(pts, true, true);
        break;
      }
      case 'shield': {
        const pts = [
          { x: cx - h * 0.78, y: cy - h * 0.7 },
          { x: cx + h * 0.78, y: cy - h * 0.7 },
          { x: cx + h * 0.78, y: cy + h * 0.1 },
          { x: cx,            y: cy + h * 0.9  },
          { x: cx - h * 0.78, y: cy + h * 0.1  }
        ];
        gfx.fillPoints(pts, true, true);
        break;
      }
      case 'heart': {
        const r = h * 0.43;
        gfx.fillCircle(cx - r * 0.8, cy - h * 0.15, r);
        gfx.fillCircle(cx + r * 0.8, cy - h * 0.15, r);
        gfx.fillPoints([
          { x: cx - h * 0.76, y: cy - h * 0.02 },
          { x: cx + h * 0.76, y: cy - h * 0.02 },
          { x: cx,            y: cy + h * 0.85  }
        ], true, true);
        break;
      }
      case 'crown': {
        const bW = h * 1.58, bH = h * 0.34;
        const bTop = cy + h * 0.4;
        gfx.fillRect(cx - bW / 2, bTop, bW, bH);
        const peak = (px, py) => gfx.fillPoints([
          { x: px - h * 0.26, y: bTop },
          { x: px + h * 0.26, y: bTop },
          { x: px, y: py }
        ], true, true);
        peak(cx, cy - h * 0.6);
        peak(cx - bW * 0.37, cy - h * 0.18);
        peak(cx + bW * 0.37, cy - h * 0.18);
        break;
      }
      case 'archive': {
        const bW = h * 1.5, bH = h * 0.22, gap = h * 0.2;
        const total = 3 * bH + 2 * gap;
        const sy = cy - total / 2;
        for (let i = 0; i < 3; i++) {
          gfx.fillRect(cx - bW / 2, sy + i * (bH + gap), bW, bH);
        }
        break;
      }
      case 'clock': {
        const lw = Math.max(2, size * 0.1);
        gfx.lineStyle(lw, colorInt, 1);
        gfx.strokeCircle(cx, cy, h * 0.78);
        gfx.beginPath();
        gfx.moveTo(cx, cy);
        gfx.lineTo(cx + Math.cos(Phaser.Math.DegToRad(-60)) * h * 0.46,
                   cy + Math.sin(Phaser.Math.DegToRad(-60)) * h * 0.46);
        gfx.strokePath();
        gfx.beginPath();
        gfx.moveTo(cx, cy);
        gfx.lineTo(cx, cy - h * 0.62);
        gfx.strokePath();
        gfx.fillCircle(cx, cy, h * 0.1);
        break;
      }
      case 'arrows': {
        const tri = (ox, oy) => gfx.fillPoints([
          { x: cx + ox,           y: cy + oy - h * 0.44 },
          { x: cx + ox + h * 0.4, y: cy + oy + h * 0.26 },
          { x: cx + ox - h * 0.4, y: cy + oy + h * 0.26 }
        ], true, true);
        tri(-h * 0.3, h * 0.14);
        tri(h * 0.3, -h * 0.14);
        break;
      }
      case 'key': {
        const lw = Math.max(2, size * 0.1);
        gfx.lineStyle(lw, colorInt, 1);
        gfx.strokeCircle(cx - h * 0.36, cy - h * 0.12, h * 0.36);
        gfx.fillRect(cx - h * 0.06, cy - h * 0.12, h * 1.1, h * 0.24);
        gfx.fillRect(cx + h * 0.42, cy + h * 0.12, h * 0.2, h * 0.32);
        gfx.fillRect(cx + h * 0.68, cy + h * 0.12, h * 0.16, h * 0.24);
        break;
      }
    }
  }

  _close() {
    const caller = this.scene.get(this.fromScene);
    if (caller && caller.input) caller.input.enabled = true;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('AchievementsScene');
    });
  }
}
