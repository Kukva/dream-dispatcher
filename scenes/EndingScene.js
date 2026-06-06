class EndingScene extends Phaser.Scene {
  constructor() {
    super('EndingScene');
  }

  init(data) {
    this.night      = data.night      || 10;
    this.score      = data.score      || 0;
    this.newUnlocks = data.newUnlocks || [];
  }

  create() {
    const W = 1280, H = 720;

    const save             = SaveSystem.load();
    const totalExcellent   = save ? (save.total_excellent_run || 0) : 0;
    const totalAssignments = save ? (save.total_assignments   || 0) : 0;

    const rank = this._computeRank(totalExcellent, totalAssignments);
    const RANK_COLORS = {
      S: { str: '#e8a838', hex: 0xe8a838 },
      A: { str: '#4caf82', hex: 0x4caf82 },
      B: { str: '#d4cfc8', hex: 0xd4cfc8 },
      C: { str: '#7a8599', hex: 0x7a8599 },
      D: { str: '#c94f4f', hex: 0xc94f4f }
    };
    const rc = RANK_COLORS[rank] || RANK_COLORS.D;

    // Тип концовки по флагам протокола
    const accepted           = save?.narrative_flags?.control_dreams_accepted    || 0;
    const permanentlyRefused = save?.narrative_flags?.control_permanently_refused || false;
    const endingType = (accepted >= 2)  ? 'control'
                     : permanentlyRefused ? 'resistance'
                     : 'neutral';

    // recordRunEnd — начисляем ачивки за завершённый забег
    const runUnlocks = MetaProgressionSystem.recordRunEnd({
      nights:           this.night,
      score:            this.score,
      rank,
      reason:           'completed',
      totalExcellentRun: totalExcellent,
      endingType
    });
    const allNotes = this.cache.json.get('archive_notes');
    MetaProgressionSystem.unlockNotesForEnding(allNotes, endingType);
    const allUnlocks = [...this.newUnlocks, ...runUnlocks];

    // ── BACKGROUND ──────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.35);
    deco.lineBetween(0, 160, W, 160);
    deco.lineBetween(0, 580, W, 580);

    // ── HEADER ──────────────────────────────────────
    this.add.text(W / 2, 78, t('ending_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize:   '56px',
      color:      '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const SUBTITLES = {
      neutral:    t('ending_sub_neutral'),
      control:    t('ending_sub_control'),
      resistance: t('ending_sub_resistance')
    };
    this.add.text(W / 2, 133, t('ending_night_line', { n: this.night, sub: SUBTITLES[endingType] }), {
      fontFamily:    "'IBM Plex Mono', monospace",
      fontSize:      '13px',
      color:         '#2e4057',
      letterSpacing: 3,
      resolution:    RESOLUTION
    }).setOrigin(0.5);

    // ── RANK BOX ────────────────────────────────────
    const rBox = this.add.graphics();
    rBox.fillStyle(0x1a2233);
    rBox.fillRect(W / 2 - 44, 184, 88, 88);
    rBox.lineStyle(2, rc.hex);
    rBox.strokeRect(W / 2 - 44, 184, 88, 88);

    const rankTxt = this.add.text(W / 2, 228, rank, {
      fontFamily: "'Special Elite', cursive",
      fontSize:   '58px',
      color:      rc.str,
      resolution: RESOLUTION
    }).setOrigin(0.5).setAlpha(0).setScale(0);

    this.tweens.add({
      targets:  rankTxt,
      alpha:    1,
      scaleX:   { from: 0, to: 1.2 },
      scaleY:   { from: 0, to: 1.2 },
      duration: dur(320),
      delay:    dur(300),
      ease:     'Back.Out',
      onComplete: () =>
        this.tweens.add({ targets: rankTxt, scaleX: 1, scaleY: 1, duration: dur(140) })
    });

    // ── RINA QUOTE (три варианта по типу концовки) ──
    const RINA_END = {
      neutral: {
        S: t('ending_rina_neutral_S'),
        A: t('ending_rina_neutral_A'),
        B: t('ending_rina_neutral_B'),
        C: t('ending_rina_neutral_C'),
        D: t('ending_rina_neutral_D')
      },
      control: {
        S: t('ending_rina_control_S'),
        A: t('ending_rina_control_A'),
        B: t('ending_rina_control_B'),
        C: t('ending_rina_control_C'),
        D: t('ending_rina_control_D')
      },
      resistance: {
        S: t('ending_rina_resistance_S'),
        A: t('ending_rina_resistance_A'),
        B: t('ending_rina_resistance_B'),
        C: t('ending_rina_resistance_C'),
        D: t('ending_rina_resistance_D')
      }
    };

    this.add.text(W / 2, 322, (RINA_END[endingType] || RINA_END.neutral)[rank] || '', {
      fontFamily:  "'IBM Plex Mono', monospace",
      fontSize:    '16px',
      color:       '#7a8599',
      align:       'center',
      lineSpacing: 8,
      resolution:  RESOLUTION
    }).setOrigin(0.5);

    // ── STATS LINE ──────────────────────────────────
    const parts = [
      { text: t('ending_stats_nights',    { n: this.night }),    color: '#4a5568' },
      { text: '  ·  ',                                            color: '#2e4057' },
      { text: t('ending_stats_excellent', { n: totalExcellent }), color: '#4caf82' },
      { text: '  ·  ',                                            color: '#2e4057' },
      { text: t('ending_stats_score',     { n: this.score }),    color: '#e8a838' }
    ];
    const statObjs = parts.map(p => this.add.text(0, 400, p.text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize:   '14px',
      color:      p.color,
      resolution: RESOLUTION
    }));
    const totalW = statObjs.reduce((s, t) => s + t.width, 0);
    let cx = W / 2 - totalW / 2;
    statObjs.forEach(t => { t.x = cx; cx += t.width; });

    // ── CLOSING NOTE ────────────────────────────────
    const divGfx = this.add.graphics();
    divGfx.lineStyle(1, 0x1a2233);
    divGfx.lineBetween(W / 2 - 220, 425, W / 2 + 220, 425);

    const CLOSING = {
      neutral:    t('ending_close_neutral'),
      control:    t('ending_close_control'),
      resistance: t('ending_close_resistance')
    };
    this.add.text(W / 2, 443, CLOSING[endingType], {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize:   '13px',
      color:      '#2e4057',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── BUTTONS ─────────────────────────────────────
    this.makeButton(W / 2, 516, t('btn_main_menu_full'), '#e8a838', '#ffffff', () => {
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        SaveSystem.clear();
        this.scene.start('MainMenuScene');
      });
    });

    this.makeButton(W / 2, 562, t('btn_play_again'), '#7a8599', '#d4cfc8', () => {
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        SaveSystem.clear();
        this.scene.start('DialogueScene', {
          key: 'intro', next: 'GameScene', nextData: { night: 1, score: 0 }
        });
      });
    });

    this.cameras.main.fadeIn(500);

    if (allUnlocks.length > 0) {
      this.time.delayedCall(900, () => this._showUnlocks(allUnlocks));
    }
  }

  _computeRank(excellent, total) {
    if (total === 0) return 'D';
    const r = excellent / total;
    if (r >= 0.9) return 'S';
    if (r >= 0.7) return 'A';
    if (r >= 0.5) return 'B';
    if (r >= 0.3) return 'C';
    return 'D';
  }

  _showUnlocks(unlocks) {
    const W = 1280;
    const rowH = 46, PW = 660, PH = unlocks.length * rowH + 20;
    const PX = W / 2 - PW / 2, PY = 16;

    const panel = this.add.container(0, 0).setDepth(90).setAlpha(0);

    const bg = this.add.graphics();
    bg.fillStyle(0x071a07, 0.96);
    bg.fillRect(PX, PY, PW, PH);
    bg.lineStyle(1, 0x4caf82, 0.8);
    bg.strokeRect(PX, PY, PW, PH);
    panel.add(bg);

    unlocks.forEach((u, i) => {
      const baseY = PY + 10 + i * rowH;
      panel.add(this.add.text(W / 2, baseY, `★  «${u.name}»`, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#4caf82', resolution: RESOLUTION
      }).setOrigin(0.5, 0));
      if (u.grants) {
        panel.add(this.add.text(W / 2, baseY + 20, u.notify, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '11px', color: '#2e9a5c', resolution: RESOLUTION
        }).setOrigin(0.5, 0));
      }
    });

    this.tweens.add({
      targets: panel, alpha: 1, duration: dur(350),
      onComplete: () => {
        this.time.delayedCall(4000, () => {
          this.tweens.add({
            targets: panel, alpha: 0, duration: dur(400),
            onComplete: () => panel.destroy()
          });
        });
      }
    });
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize:   '24px',
      color,
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout',  () => btn.setColor(color));
    btn.on('pointerdown', callback);
    return btn;
  }
}
