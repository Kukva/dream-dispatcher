class AchievementsScene extends Phaser.Scene {
  constructor() {
    super('AchievementsScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;
    const GRID_TOP = 120, GRID_BOT = 630;
    const COLS = 5, CW = 200, CH = 180, GAP = 14;
    const GRID_W  = COLS * CW + (COLS - 1) * GAP;
    const START_X = (W - GRID_W) / 2;
    const START_Y = 138;

    // ── BACKGROUND ────────────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, GRID_TOP, W, GRID_TOP);
    deco.lineBetween(0, GRID_BOT, W, GRID_BOT);

    // ── HEADER ────────────────────────────────────────────
    this.add.text(W / 2, 48, t('btn_achievements'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '48px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const achievements  = MetaProgressionSystem.getAchievements();
    const unlockedIds   = achievements.filter(a => a.unlocked).map(a => a.id);
    this._unlockedIds   = unlockedIds;
    const unlocked      = unlockedIds.length;

    this.add.text(W / 2, 95, t('ach_unlocked_count', { n: unlocked, total: achievements.length }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#4a5568',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── SCROLLABLE GRID ───────────────────────────────────
    const gridContainer = this.add.container(0, START_Y);

    // Mask clips to the grid area in world coordinates
    const maskGfx = this.make.graphics();
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(0, GRID_TOP, W, GRID_BOT - GRID_TOP);
    gridContainer.setMask(maskGfx.createGeometryMask());

    achievements.forEach((ach, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const cx  = START_X + col * (CW + GAP);
      const cy  = row * (CH + GAP);            // relative to container
      this._drawCard(cx, cy, CW, CH, ach, gridContainer);
    });

    // ── SCROLL LOGIC ──────────────────────────────────────
    const rows = Math.ceil(achievements.length / COLS);
    const totalH  = rows * (CH + GAP) - GAP;
    const visibleH = GRID_BOT - START_Y;
    const maxScroll = Math.max(0, totalH - visibleH);

    this._scrollY  = 0;
    this._maxScroll = maxScroll;
    this._gridContainer = gridContainer;
    this._gridStartY    = START_Y;

    if (maxScroll > 0) {
      // Scrollbar track
      const SBX = W - 14, SBW = 5;
      const sbTrack = this.add.graphics().setDepth(5);
      sbTrack.fillStyle(0x1a2233);
      sbTrack.fillRect(SBX, GRID_TOP, SBW, GRID_BOT - GRID_TOP);

      this._sbThumb = this.add.graphics().setDepth(5);
      this._sbX = SBX; this._sbW = SBW;
      this._sbTop = GRID_TOP; this._sbH = GRID_BOT - GRID_TOP;
      this._sbTotalH = totalH;
      this._drawScrollbar();

      this.input.on('wheel', (_ptr, _go, _dx, dy) => {
        this._scrollY = Phaser.Math.Clamp(this._scrollY + dy * 0.5, 0, maxScroll);
        gridContainer.y = START_Y - this._scrollY;
        this._drawScrollbar();
      });
    }

    // ── BACK BUTTON ───────────────────────────────────────
    const back = this.add.text(W / 2, 665, t('btn_arc_back'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });
    back.on('pointerover', () => back.setColor('#d4cfc8'));
    back.on('pointerout',  () => back.setColor('#7a8599'));
    back.on('pointerdown', () => this._close());

    this.input.keyboard.on('keydown-ESC', () => this._close());

    this.cameras.main.fadeIn(300);
  }

  _canClickAberration(ach) {
    const ids = this._unlockedIds || [];
    const endingIds = ['ach_ending_neutral', 'ach_ending_control', 'ach_ending_resistance'];
    if (ach.id === 'ach_all_endings') {
      return endingIds.every(id => ids.includes(id));
    }
    if (endingIds.includes(ach.id)) {
      return ids.includes('ach_first_run');
    }
    return true;
  }

  _drawScrollbar() {
    if (!this._sbThumb) return;
    const { _sbX: x, _sbW: w, _sbTop: top, _sbH: h,
            _scrollY: sY, _maxScroll: sMax, _sbTotalH: total } = this;
    const thumbH = Math.max(20, Math.round(h * (h / (total + this._gridStartY - 138 + h))));
    const thumbY = top + (sMax > 0 ? Math.round((sY / sMax) * (h - thumbH)) : 0);
    this._sbThumb.clear();
    this._sbThumb.fillStyle(0x2e4057);
    this._sbThumb.fillRect(x, thumbY, w, thumbH);
  }

  _drawCard(x, y, w, h, ach, container) {
    const col    = parseInt(ach.color, 16);
    const bgCol  = parseInt(ach.bg, 16);
    const objs   = [];
    const cx     = x + w / 2;
    const iconY  = y + 12;
    const iconSize = 52;

    // ── SPECIAL: aberration locked card ─────────────────────
    if (!ach.unlocked && ach.aberration) {
      const sub = this.add.container(0, 0);

      // Card: static, never redrawn
      const cardGfx = this.add.graphics();
      cardGfx.fillStyle(0x0d1117);
      cardGfx.fillRect(x, y, w, h);
      cardGfx.lineStyle(1, 0x1e2d45, 1);
      cardGfx.strokeRect(x, y, w, h);

      // Icon box fill (static)
      const ibgFill = this.add.graphics();
      ibgFill.fillStyle(0x1a2233);
      ibgFill.fillRect(cx - iconSize / 2, iconY, iconSize, iconSize);

      // Icon box border: animated layers (cyan back → red → main front)
      const bCyan = this.add.graphics().setAlpha(0);
      const bRed  = this.add.graphics().setAlpha(0);
      const bMain = this.add.graphics();

      const redrawIbg = (mainCol, rOx, rAlpha, cOx, cAlpha) => {
        bMain.clear();
        bMain.lineStyle(1, mainCol);
        bMain.strokeRect(cx - iconSize / 2, iconY, iconSize, iconSize);

        bRed.setAlpha(rAlpha);
        bRed.clear();
        if (rAlpha > 0) {
          bRed.lineStyle(1, 0xff3250);
          bRed.strokeRect(cx - iconSize / 2 + rOx, iconY, iconSize, iconSize);
        }

        bCyan.setAlpha(cAlpha);
        bCyan.clear();
        if (cAlpha > 0) {
          bCyan.lineStyle(1, 0x00d4f0);
          bCyan.strokeRect(cx - iconSize / 2 + cOx, iconY, iconSize, iconSize);
        }
      };
      redrawIbg(0x2e4057, 0, 0, 0, 0);

      const qMark = this.add.text(cx, iconY + iconSize / 2, '?', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '28px', color: '#1e2d45', resolution: RESOLUTION
      }).setOrigin(0.5, 0.5);

      // Name: main + two simultaneous ghost copies (CSS drop-shadow style)
      const nameCyan = this.add.text(cx - 2, iconY + iconSize + 12, '???', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12), color: '#00d4f0', fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(0.5, 0).setAlpha(0);
      const nameRed = this.add.text(cx + 2, iconY + iconSize + 12, '???', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12), color: '#ff3250', fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(0.5, 0).setAlpha(0);
      const nameTxt = this.add.text(cx, iconY + iconSize + 12, '???', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12), color: '#1e2d45', fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(0.5, 0);

      const descCyan = this.add.text(cx - 2, iconY + iconSize + 30, '', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10), color: '#00d4f0',
        wordWrap: { width: w - 20 }, align: 'center', resolution: RESOLUTION
      }).setOrigin(0.5, 0).setAlpha(0);
      const descRed = this.add.text(cx + 2, iconY + iconSize + 30, '', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10), color: '#ff3250',
        wordWrap: { width: w - 20 }, align: 'center', resolution: RESOLUTION
      }).setOrigin(0.5, 0).setAlpha(0);
      const descTxt = this.add.text(cx, iconY + iconSize + 30, '', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10), color: '#3a5060',
        wordWrap: { width: w - 20 }, align: 'center', resolution: RESOLUTION
      }).setOrigin(0.5, 0).setAlpha(0);

      const canClick = this._canClickAberration(ach);
      const hintLbl = this.add.text(cx, y + h - 16, t('ach_click_hint'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '9px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(0.5, 0.5).setAlpha(canClick ? 1 : 0);

      sub.add([cardGfx, ibgFill, bCyan, bRed, bMain,
               qMark, nameCyan, nameRed, nameTxt, descCyan, descRed, descTxt, hintLbl]);

      // Multi-frame burst on icon box border + name text (card border stays static)
      const doBurst = () => {
        redrawIbg(0x3a5a70,  2, 0.9, -2, 0.9);
        nameRed.setAlpha(0.8); nameCyan.setAlpha(0.8); nameTxt.setColor('#5a8aaa');
        this.time.delayedCall(80, () => {
          redrawIbg(0x3a5a70, -3, 1.0,  3, 1.0);
          this.time.delayedCall(80, () => {
            redrawIbg(0x2e4057,  1, 0.4, -1, 0.4);
            nameTxt.setColor('#2e4057');
            this.time.delayedCall(80, () => {
              redrawIbg(0x2e4057,  0, 0,   0, 0);
              nameRed.setAlpha(0); nameCyan.setAlpha(0);
              this.time.delayedCall(80, () => {
                redrawIbg(0x2e4057, -2, 0.65, 2, 0.65);
                nameRed.setAlpha(0.5); nameCyan.setAlpha(0.5);
                this.time.delayedCall(80, () => {
                  redrawIbg(0x2e4057, 0, 0, 0, 0);
                  nameRed.setAlpha(0); nameCyan.setAlpha(0);
                  nameTxt.setColor('#1e2d45');
                  this.time.delayedCall(Phaser.Math.Between(3100, 4500), doBurst);
                });
              });
            });
          });
        });
      };
      this.time.delayedCall(Phaser.Math.Between(400, 1600), doBurst);

      if (canClick) {
        let descVisible = false;
        const GLITCH = '|/\\!?#@╬╫';
        const zone = this.add.zone(cx, y + h / 2, w, h)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => {
            if (descVisible) return;
            descVisible = true;
            const glitched = ach.description.split('').map(c =>
              c !== ' ' && Math.random() < 0.28
                ? GLITCH[Math.floor(Math.random() * GLITCH.length)] : c
            ).join('');
            descTxt.setText(glitched).setAlpha(1);
            descRed.setText(glitched).setAlpha(0);
            descCyan.setText(glitched).setAlpha(0);
            hintLbl.setAlpha(0);

            // Periodic aberration bursts while visible (same style as name)
            const descBurst = () => {
              if (!descVisible) return;
              const b = glitched.split('').map(c =>
                c !== ' ' && Math.random() < 0.4
                  ? GLITCH[Math.floor(Math.random() * GLITCH.length)] : c
              ).join('');
              descTxt.setText(b).setColor('#5a8aaa');
              descRed.setText(b).setAlpha(0.8);
              descCyan.setText(b).setAlpha(0.8);
              this.time.delayedCall(100, () => {
                if (!descVisible) return;
                descTxt.setText(glitched).setColor('#3a5060');
                descRed.setAlpha(0); descCyan.setAlpha(0);
                this.time.delayedCall(Phaser.Math.Between(700, 1400), descBurst);
              });
            };
            this.time.delayedCall(Phaser.Math.Between(300, 800), descBurst);

            this.time.delayedCall(3000, () => {
              descTxt.setText('').setAlpha(0).setColor('#3a5060');
              descRed.setText('').setAlpha(0);
              descCyan.setText('').setAlpha(0);
              hintLbl.setAlpha(1);
              descVisible = false;
            });
          });
        sub.add(zone);
      }

      container.add(sub);
      return;
    }

    // ── STANDARD CARD ────────────────────────────────────────
    const cardGfx = this.add.graphics();
    cardGfx.fillStyle(ach.unlocked ? bgCol : 0x0d1117);
    cardGfx.fillRect(x, y, w, h);
    cardGfx.lineStyle(1, ach.unlocked ? col : 0x1e2d45, 1);
    cardGfx.strokeRect(x, y, w, h);
    objs.push(cardGfx);

    if (ach.unlocked) {
      const ibgGfx = this.add.graphics();
      ibgGfx.fillStyle(col, 0.15);
      ibgGfx.fillRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      ibgGfx.lineStyle(1, col, 0.4);
      ibgGfx.strokeRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      objs.push(ibgGfx);

      const iconGfx = this.add.graphics();
      this._drawIcon(iconGfx, ach.icon, cx, iconY + iconSize / 2, iconSize * 0.72, col);
      objs.push(iconGfx);

      objs.push(this.add.text(cx, iconY + iconSize + 12, ach.name, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12), color: '#' + ach.color, fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(0.5, 0));

      objs.push(this.add.text(cx, iconY + iconSize + 30, ach.description, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10), color: '#7a8599',
        wordWrap: { width: w - 20 }, align: 'center', resolution: RESOLUTION
      }).setOrigin(0.5, 0));

      if (ach.grants && ach.grants.dream_id) {
        const rewardBg = this.add.graphics();
        rewardBg.fillStyle(col, 0.12);
        rewardBg.fillRect(x + 6, y + h - 46, w - 12, 40);
        objs.push(rewardBg);
        objs.push(this.add.text(cx, y + h - 44, `★ ${ach.notify}`, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '9px', color: '#' + ach.color,
          wordWrap: { width: w - 20 }, align: 'center',
          resolution: RESOLUTION
        }).setOrigin(0.5, 0));
      }

    } else {
      const isSecret = ach.secret;

      const ibgGfx = this.add.graphics();
      ibgGfx.fillStyle(0x1a2233);
      ibgGfx.fillRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      ibgGfx.lineStyle(1, 0x2e4057);
      ibgGfx.strokeRect(cx - iconSize / 2, iconY, iconSize, iconSize);
      objs.push(ibgGfx);

      objs.push(this.add.text(cx, iconY + iconSize / 2, '?', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '28px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(0.5, 0.5));

      objs.push(this.add.text(cx, iconY + iconSize + 12,
        isSecret ? '???' : ach.name, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(12), color: '#2e4057', fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(0.5, 0));

      objs.push(this.add.text(cx, iconY + iconSize + 30,
        isSecret ? '???' : ach.description, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10), color: '#1e2d45',
        wordWrap: { width: w - 20 }, align: 'center', resolution: RESOLUTION
      }).setOrigin(0.5, 0));

      objs.push(this.add.text(cx, y + h - 16, t('ach_locked'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '9px', color: '#1e2d45', resolution: RESOLUTION
      }).setOrigin(0.5, 0.5));
    }

    container.add(objs);
  }

  // Периодически слегка портит текст (читаемо, но лагает)
  _softGlitch(obj, originalText) {
    const GLITCH = '|/\\!?#@';
    const corrupt = () => originalText.split('').map(c =>
      c !== ' ' && Math.random() < 0.22
        ? GLITCH[Math.floor(Math.random() * GLITCH.length)] : c
    ).join('');

    const runBurst = () => {
      const steps = Phaser.Math.Between(2, 4);
      let step = 0;
      this.time.addEvent({
        delay: 65, repeat: steps,
        callback: () => {
          step++;
          if (step > steps) {
            obj.setText(originalText);
            this.time.delayedCall(Phaser.Math.Between(1800, 3800), runBurst);
            return;
          }
          obj.setText(corrupt());
        }
      });
    };
    this.time.delayedCall(Phaser.Math.Between(400, 1400), runBurst);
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
        gfx.fillPoints([
          { x: cx + h * 0.28, y: cy - h * 0.9  },
          { x: cx - h * 0.1,  y: cy - h * 0.04 },
          { x: cx + h * 0.3,  y: cy - h * 0.04 },
          { x: cx - h * 0.28, y: cy + h * 0.9  },
          { x: cx + h * 0.1,  y: cy + h * 0.06 },
          { x: cx - h * 0.3,  y: cy + h * 0.06 }
        ], true, true);
        break;
      }
      case 'shield': {
        gfx.fillPoints([
          { x: cx - h * 0.78, y: cy - h * 0.7 },
          { x: cx + h * 0.78, y: cy - h * 0.7 },
          { x: cx + h * 0.78, y: cy + h * 0.1 },
          { x: cx,            y: cy + h * 0.9  },
          { x: cx - h * 0.78, y: cy + h * 0.1  }
        ], true, true);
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
        const bW = h * 1.58, bH = h * 0.34, bTop = cy + h * 0.4;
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
        const sy = cy - (3 * bH + 2 * gap) / 2;
        for (let i = 0; i < 3; i++) gfx.fillRect(cx - bW / 2, sy + i * (bH + gap), bW, bH);
        break;
      }
      case 'clock': {
        const lw = Math.max(2, size * 0.1);
        gfx.lineStyle(lw, colorInt, 1);
        gfx.strokeCircle(cx, cy, h * 0.78);
        gfx.beginPath(); gfx.moveTo(cx, cy);
        gfx.lineTo(cx + Math.cos(Phaser.Math.DegToRad(-60)) * h * 0.46,
                   cy + Math.sin(Phaser.Math.DegToRad(-60)) * h * 0.46);
        gfx.strokePath();
        gfx.beginPath(); gfx.moveTo(cx, cy); gfx.lineTo(cx, cy - h * 0.62); gfx.strokePath();
        gfx.fillCircle(cx, cy, h * 0.1);
        break;
      }
      case 'arrows': {
        const tri = (ox, oy) => gfx.fillPoints([
          { x: cx + ox,           y: cy + oy - h * 0.44 },
          { x: cx + ox + h * 0.4, y: cy + oy + h * 0.26 },
          { x: cx + ox - h * 0.4, y: cy + oy + h * 0.26 }
        ], true, true);
        tri(-h * 0.3, h * 0.14); tri(h * 0.3, -h * 0.14);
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
      default: gfx.fillCircle(cx, cy, h * 0.7); break;
    }
  }

  _close() {
    const caller = this.scene.get(this.fromScene);
    if (caller) caller._achOpen = false;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('AchievementsScene');
    });
  }
}
