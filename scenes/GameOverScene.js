class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.night      = data.night      || 1;
    this.score      = data.score      || 0;
    this.nightLog   = data.nightLog   || [];
    this.reason     = data.reason     || 'penalties';
    this.stats      = data.stats      || { total: 0, excellent: 0, ok: 0, fail: 0 };
    this.newUnlocks = data.newUnlocks || [];
    this.scrollY    = 0;
    this.popup      = null;
  }

  _rinaDialogueKey() {
    if (this.reason === 'penalties') return 'game_over_penalties';
    if (this.stats.total === 0)      return 'game_over_timer_empty';
    const onlyGood = this.stats.fail === 0;
    return onlyGood ? 'game_over_timer_good' : 'game_over_timer_mixed';
  }

  create() {
    const W = 1280, H = 720;

    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    // Красная полоса сверху
    const accent = this.add.graphics();
    accent.fillStyle(0xc94f4f);
    accent.fillRect(0, 0, W, 4);

    // ── ЗАГОЛОВОК ─────────────────────────────────────
    this.add.text(W / 2, 52, t('over_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '48px',
      color: '#c94f4f',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 100, t('over_subtitle'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#3a4a5e',
      letterSpacing: 6,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // Разделитель
    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.35);
    deco.lineBetween(0, 122, W, 122);
    deco.lineBetween(0, 552, W, 552);

    // ── ЛЕВАЯ ПАНЕЛЬ: портрет + реплика Рины ──────────
    const PANEL_LEFT_W = 280;
    const PANEL_Y = 130;
    const PANEL_H = 418;

    const portGfx = this.add.graphics();
    portGfx.fillStyle(0x1a2233);
    portGfx.fillRect(40, PANEL_Y + 10, 120, 150);
    portGfx.lineStyle(2, 0x2e4057);
    portGfx.strokeRect(40, PANEL_Y + 10, 120, 150);

    const pGfx = this.add.graphics();
    pGfx.fillStyle(0x2e4057);
    pGfx.fillCircle(100, PANEL_Y + 50, 25);
    pGfx.fillRect(75, PANEL_Y + 80, 50, 65);

    this.add.text(100, PANEL_Y + 170, t('rina_remove_title'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const dialogues = this.cache.json.get('dialogues');
    const lines = dialogues[this._rinaDialogueKey()] || [];
    const quote = lines.map(l => l.text).join('\n\n');
    this.add.text(40, PANEL_Y + 190, quote, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#7a8599',
      wordWrap: { width: PANEL_LEFT_W - 10 },
      lineSpacing: 6,
      resolution: RESOLUTION
    });

    // ── ПРАВАЯ ПАНЕЛЬ: лог матчей ─────────────────────
    const LOG_X   = 340;
    const LOG_Y   = 130;
    const LOG_W   = W - LOG_X - 20;
    const LOG_H   = PANEL_H;
    const ROW_H   = 62;
    const PAD_L   = LOG_X + 12;

    // Заголовок лога
    this.add.text(LOG_X, LOG_Y - 18, t('over_log_title'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px',
      color: '#2e4057',
      letterSpacing: 2,
      resolution: RESOLUTION
    });

    this.listContainer = this.add.container(0, LOG_Y);

    const maskGfx = this.make.graphics();
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(LOG_X, LOG_Y, LOG_W, LOG_H);
    this.listContainer.setMask(maskGfx.createGeometryMask());

    if (this.nightLog.length === 0) {
      this.listContainer.add(this.add.text(LOG_X + LOG_W / 2, LOG_H / 2, t('over_no_matches'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '14px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(0.5));
    }

    this.nightLog.forEach((entry, i) => {
      const ry = i * ROW_H;

      const rowBg = this.add.graphics();

      if (i > 0) {
        const sep = this.add.graphics();
        sep.lineStyle(1, 0x1a2233);
        sep.lineBetween(LOG_X, ry, W - 20, ry);
        this.listContainer.add(sep);
      }

      const skipped = entry.result === 'skipped';
      const col  = skipped ? '#3a4a5e' : MatchingEngine.colorForResult(entry.result);
      const icon = entry.result === 'excellent' ? '✓'
                 : entry.result === 'ok'        ? '·'
                 : skipped                      ? '—'
                 :                               '✗';

      const iconTxt = this.add.text(PAD_L, ry + 13, icon, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '18px', color: col, fontStyle: 'bold', resolution: RESOLUTION
      });

      const mainStr = skipped
        ? t('entry_skipped', { c: entry.clientName })
        : t('entry_assigned', { c: entry.clientName, d: entry.dreamName });
      const mainTxt = this.add.text(PAD_L + 28, ry + 13, mainStr, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '14px', color: skipped ? '#3a4a5e' : '#d4cfc8', resolution: RESOLUTION
      });

      let subStr, subCol;
      if (skipped) {
        subStr = entry.bestDreamName ? t('entry_best_fit', { d: entry.bestDreamName }) : t('entry_no_fit');
        subCol = '#4a5568';
      } else if (entry.result === 'fail') {
        subStr = entry.bestDreamName ? t('entry_should_give', { d: entry.bestDreamName }) : t('entry_no_better');
        subCol = '#7a8599';
      } else {
        subStr = entry.result === 'excellent' ? t('entry_perfect') : t('entry_decent');
        subCol = col;
      }

      const subTxt = this.add.text(PAD_L + 28, ry + 35, subStr, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '11px', color: subCol, resolution: RESOLUTION
      });

      const hintTxt = this.add.text(W - 30, ry + 37, t('entry_details'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(1, 0);

      const zone = this.add.zone((LOG_X + W) / 2, ry + ROW_H / 2, LOG_W, ROW_H)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        rowBg.clear();
        rowBg.fillStyle(0x1e2d45);
        rowBg.fillRect(LOG_X, ry, LOG_W, ROW_H);
        hintTxt.setColor('#7a8599');
      });
      zone.on('pointerout', () => { rowBg.clear(); hintTxt.setColor('#2e4057'); });
      zone.on('pointerdown', () => this.showDreamPopup(entry));

      this.listContainer.add([rowBg, zone, iconTxt, mainTxt, subTxt, hintTxt]);
    });

    // Scrollbar
    this._maxScroll = Math.max(0, this.nightLog.length * ROW_H - LOG_H);
    this._logY = LOG_Y; this._logH = LOG_H; this._rowH = ROW_H;

    if (this._maxScroll > 0) {
      this.sbTrack = this.add.graphics();
      this.sbTrack.fillStyle(0x1a2233);
      this.sbTrack.fillRect(W - 16, LOG_Y, 5, LOG_H);
      this.sbThumb = this.add.graphics();
      this._drawScrollbar();
      this.input.on('wheel', (pointer, go, dx, dy) => {
        if (this.popup) return;
        this.scrollY = Phaser.Math.Clamp(this.scrollY + dy * 0.45, 0, this._maxScroll);
        this.listContainer.y = this._logY - this.scrollY;
        this._drawScrollbar();
      });
    }

    // ── НИЖНЯЯ ПАНЕЛЬ ─────────────────────────────────
    this.add.text(W / 2 - 200, 576, t('over_night', { n: this.night }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '15px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2 + 40, 576, t('over_score', { n: this.score }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '15px', color: '#e8a838', fontStyle: 'bold', resolution: RESOLUTION
    }).setOrigin(0, 0.5);

    this.makeButton(W / 2 - 120, 632, t('btn_restart'), '#e8a838', '#ffffff', () => {
      if (this.popup) return;
      SaveSystem.clear();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('DialogueScene', { key: 'intro', next: 'GameScene', nextData: { night: 1, score: 0 } });
      });
    });

    this.makeButton(W / 2 + 120, 632, t('btn_menu'), '#7a8599', '#d4cfc8', () => {
      if (this.popup) return;
      SaveSystem.clear();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });

    this.input.keyboard.on('keydown-ESC', () => { if (this.popup) this.closePopup(); });

    this.cameras.main.fadeIn(400);
    if (this.newUnlocks.length > 0) {
      this.time.delayedCall(600, () => this._showUnlockNotifications(this.newUnlocks));
    }
  }

  _showUnlockNotifications(unlocks) {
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
        this.time.delayedCall(3200, () => {
          this.tweens.add({
            targets: panel, alpha: 0, duration: dur(400),
            onComplete: () => panel.destroy()
          });
        });
      }
    });
  }

  // ── POPUP (идентично NightSummaryScene) ───────────

  showDreamPopup(entry) {
    if (this.popup) return;

    const W = 1280, H = 720;
    const allDreams  = this.cache.json.get('dreams');
    const allClients = this.cache.json.get('clients');

    const skipped       = entry.result === 'skipped';
    const assignedDream = (!skipped && allDreams) ? allDreams.find(d => d.name === entry.dreamName) : null;
    const bestDream     = (entry.bestDreamName && allDreams) ? allDreams.find(d => d.name === entry.bestDreamName) : null;
    const client        = allClients ? allClients.find(c => c.name === entry.clientName) : null;

    const showAssigned = !skipped;
    const hasBest      = !!bestDream;
    const PW = (showAssigned && hasBest) ? 880 : 560;
    const PH = 360;
    const PX = W / 2 - PW / 2;
    const PY = H / 2 - PH / 2;

    this.popup = this.add.container(0, 0).setDepth(100);

    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75)
      .setInteractive()
      .on('pointerdown', () => this.closePopup());
    this.popup.add(overlay);

    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x0d1117);
    panelBg.fillRect(PX, PY, PW, PH);
    panelBg.lineStyle(2, 0x2e4057);
    panelBg.strokeRect(PX, PY, PW, PH);
    this.popup.add(panelBg);

    const HEADER_H = client ? 76 : 0;
    if (client) {
      const nameC = this.add.text(PX + 20, PY + 14, t('client_name_age', { name: client.name, age: client.age }), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '14px', color: client.vip ? '#e8a838' : '#d4cfc8', fontStyle: 'bold', resolution: RESOLUTION
      });
      const prefC = this.add.text(PX + 20, PY + 35, t('client_wants', { tags: client.tags_preferred.join(', ') }), {
        fontFamily: "'IBM Plex Mono', monospace", fontSize: '12px', color: '#4caf82', resolution: RESOLUTION
      });
      const forbC = this.add.text(PX + 20, PY + 53, t('client_forbidden', { tags: client.tags_forbidden.join(', ') }), {
        fontFamily: "'IBM Plex Mono', monospace", fontSize: '12px', color: '#c94f4f', resolution: RESOLUTION
      });
      const divH = this.add.graphics();
      divH.lineStyle(1, 0x2e4057, 0.5);
      divH.lineBetween(PX + 10, PY + 72, PX + PW - 10, PY + 72);
      this.popup.add([nameC, prefC, forbC, divH]);
    }

    const CARD_TOP = PY + HEADER_H + 8;
    const CARD_H   = PH - HEADER_H - 44;
    const CARD_W   = (showAssigned && hasBest) ? (PW / 2 - 30) : (PW - 40);

    if (showAssigned) {
      const labA = this.add.text(PX + 20, CARD_TOP - 14, t('popup_assigned'), {
        fontFamily: "'IBM Plex Mono', monospace", fontSize: '10px', color: '#7a8599', resolution: RESOLUTION
      });
      this.popup.add(labA);
      this.drawDreamCard(PX + 20, CARD_TOP, CARD_W, CARD_H, assignedDream, entry.result);

      if (hasBest) {
        const midX = PX + PW / 2 + 10;
        const labB = this.add.text(midX, CARD_TOP - 14, t('popup_should_give'), {
          fontFamily: "'IBM Plex Mono', monospace", fontSize: '10px', color: '#4caf82', resolution: RESOLUTION
        });
        this.popup.add(labB);
        this.drawDreamCard(midX, CARD_TOP, CARD_W, CARD_H, bestDream, 'best');
      }
    } else {
      const labB = this.add.text(PX + 20, CARD_TOP - 14,
        hasBest ? t('popup_could_fit') : t('popup_no_suitable'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: hasBest ? '#4caf82' : '#3a4a5e', resolution: RESOLUTION
      });
      this.popup.add(labB);
      if (hasBest) this.drawDreamCard(PX + 20, CARD_TOP, CARD_W, CARD_H, bestDream, 'best');
    }

    const closeHint = this.add.text(W / 2, PY + PH - 14, t('popup_close_hint2'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(0.5);
    this.popup.add(closeHint);
  }

  drawDreamCard(x, y, w, h, dream, result) {
    if (!dream) {
      this.popup.add(this.add.text(x + w / 2, y + h / 2, t('popup_no_data'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(0.5));
      return;
    }

    const borderCol = result === 'excellent' ? 0x4caf82
      : result === 'ok'   ? 0xe8a838
      : result === 'fail' ? 0xc94f4f
      : 0x4caf82;

    const bg = this.add.graphics();
    bg.fillStyle(0x1a2233);
    bg.fillRect(x, y, w, h);
    bg.lineStyle(2, borderCol);
    bg.strokeRect(x, y, w, h);
    this.popup.add(bg);

    const nameColor = result === 'best' ? '#4caf82' : MatchingEngine.colorForResult(result);
    const nameTxt = this.add.text(x + 12, y + 12, dream.name, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px', color: nameColor, fontStyle: 'bold', resolution: RESOLUTION
    });
    const tagTxt = this.add.text(x + 12, y + 34, dream.tags.join('  ·  '), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px', color: '#7a8599', wordWrap: { width: w - 24 }, resolution: RESOLUTION
    });
    const descTxt = this.add.text(x + 12, y + 58, dream.description, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#4a5568', wordWrap: { width: w - 24 }, resolution: RESOLUTION
    });
    this.popup.add([nameTxt, tagTxt, descTxt]);

    if (dream.buggy) {
      this.popup.add(this.add.text(x + 12, y + h - 18, t('dream_buggy_label'), {
        fontFamily: "'IBM Plex Mono', monospace", fontSize: '10px', color: '#c94f4f', resolution: RESOLUTION
      }));
    }
    if (result && result !== 'best') {
      this.popup.add(this.add.text(x + w - 12, y + h - 18, MatchingEngine.labelForResult(result), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '12px', color: MatchingEngine.colorForResult(result),
        fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(1, 0));
    }
  }

  closePopup() {
    if (!this.popup) return;
    this.popup.destroy();
    this.popup = null;
  }

  _drawScrollbar() {
    const totalH = this.nightLog.length * this._rowH;
    const thumbH = Math.max(24, Math.round(this._logH * this._logH / totalH));
    const thumbY = this._logY + Math.round((this.scrollY / this._maxScroll) * (this._logH - thumbH));
    this.sbThumb.clear();
    this.sbThumb.fillStyle(0x2e4057);
    this.sbThumb.fillRect(1280 - 16, thumbY, 5, thumbH);
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '24px', color, resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout',  () => btn.setColor(color));
    btn.on('pointerdown', callback);
    return btn;
  }
}
