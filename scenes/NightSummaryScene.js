class NightSummaryScene extends Phaser.Scene {
  constructor() {
    super('NightSummaryScene');
  }

  init(data) {
    this.night           = data.night           || 1;
    this.score           = data.score           || 0;
    this.stats           = data.stats           || { total: 0, excellent: 0, ok: 0, fail: 0 };
    this.nightLog        = data.nightLog        || [];
    this.narrativeEvents = data.narrativeEvents || [];
    this.penaltyCount    = data.penaltyCount    ?? null;
    this.newUnlocks      = data.newUnlocks      || [];
    this.scrollY    = 0;
    this.popup      = null;
    this._maxScroll = 0;
  }

  create() {
    const W = 1280, H = 720;

    // ── LAYOUT ────────────────────────────────────────
    const LIST_Y = 252;
    const LIST_H = 338;
    const ROW_H  = 63;
    const PAD_L  = 90;

    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.35);
    deco.lineBetween(0, LIST_Y - 4, W, LIST_Y - 4);
    deco.lineBetween(0, LIST_Y + LIST_H + 4, W, LIST_Y + LIST_H + 4);

    // ── HEADER ────────────────────────────────────────
    this.add.text(W / 2, 52, t('summary_title', { n: this.night }), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '44px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const rating      = this.getRating();
    const ratingColor = this.getRatingColor(rating);

    const rBox = this.add.graphics();
    rBox.fillStyle(0x1a2233);
    rBox.fillRect(W / 2 - 40, 100, 80, 76);
    rBox.lineStyle(2, ratingColor);
    rBox.strokeRect(W / 2 - 40, 100, 80, 76);

    const ratingTxt = this.add.text(W / 2, 138, rating, {
      fontFamily: "'Special Elite', cursive",
      fontSize: '50px',
      color: ratingColor,
      resolution: RESOLUTION
    }).setOrigin(0.5).setAlpha(0).setScale(0);

    this.tweens.add({
      targets: ratingTxt,
      alpha: 1,
      scaleX: { from: 0, to: 1.2 },
      scaleY: { from: 0, to: 1.2 },
      duration: dur(280),
      ease: 'Back.Out',
      onComplete: () => this.tweens.add({ targets: ratingTxt, scaleX: 1, scaleY: 1, duration: dur(140) })
    });

    const hasSkipped = this.nightLog.some(e => e.result === 'skipped');

    const RINA = {
      S: t('summary_rina_s'),
      A: t('summary_rina_a'),
      B: t('summary_rina_b'),
      C: t('summary_rina_c'),
      D: t('summary_rina_d')
    };

    const RINA_SKIP = {
      S: t('summary_rina_skip_s'),
      A: t('summary_rina_skip_a'),
      B: t('summary_rina_skip_b'),
      C: t('summary_rina_skip_c'),
      D: t('summary_rina_skip_d')
    };

    const rinaComment = (hasSkipped ? RINA_SKIP[rating] : RINA[rating]) || '';

    this.add.text(W / 2, 192, rinaComment, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── CONDITIONAL RINA EVENTS ────────────────────────────
    const save = SaveSystem.load();
    const victorHistory = ((save && save.client_history) || {})['client_010'] || [];
    const totalPenalties = this.penaltyCount !== null ? this.penaltyCount : ((save && save.penalty_count) || 0);

    let specialLine = null;
    if (this.narrativeEvents.includes('dasha_healed')) {
      specialLine = t('summary_dasha');
    } else if (victorHistory.length >= 3 && victorHistory.every(e => e.result === 'fail')) {
      specialLine = t('summary_victor');
    } else if (this.night === 5 && totalPenalties === 0) {
      specialLine = t('summary_no_penalties');
    }

    const statsY = specialLine ? 235 : 222;

    if (specialLine) {
      this.add.text(W / 2, 210, specialLine, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: '#e8a838',
        resolution: RESOLUTION
      }).setOrigin(0.5);
    }

    // Stats summary
    const { total, excellent, ok, fail } = this.stats;
    const parts = [
      { text: t('stat_clients', { n: total }),   color: '#4a5568' },
      { text: '  ·  ',                            color: '#2e4057' },
      { text: t('stat_excellent', { n: excellent }), color: '#4caf82' },
      { text: '  ·  ',                            color: '#2e4057' },
      { text: t('stat_ok', { n: ok }),            color: '#d4cfc8' },
      { text: '  ·  ',                            color: '#2e4057' },
      { text: t('stat_fail', { n: fail }),        color: '#c94f4f' },
      { text: '  ·  ',                            color: '#2e4057' },
      { text: t('stat_points', { n: this.score }), color: '#e8a838' }
    ];
    const statObjs = parts.map(p => this.add.text(0, statsY, p.text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: p.color,
      resolution: RESOLUTION
    }));
    const totalW = statObjs.reduce((a, t) => a + t.width, 0);
    let cx = W / 2 - totalW / 2;
    statObjs.forEach(t => { t.x = cx; cx += t.width; });

    // ── MATCH LIST ────────────────────────────────────
    this.listContainer = this.add.container(0, LIST_Y);

    const maskGfx = this.make.graphics();
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(0, LIST_Y, W, LIST_H);
    this.listContainer.setMask(maskGfx.createGeometryMask());

    if (this.nightLog.length === 0) {
      this.listContainer.add(this.add.text(W / 2, LIST_H / 2, t('popup_no_data'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '16px',
        color: '#2e4057',
        resolution: RESOLUTION
      }).setOrigin(0.5));
    }

    this.nightLog.forEach((entry, i) => {
      const ry = i * ROW_H;

      // Hover background (drawn first, below everything)
      const rowBg = this.add.graphics();

      if (i > 0) {
        const sep = this.add.graphics();
        sep.lineStyle(1, 0x1a2233);
        sep.lineBetween(PAD_L, ry, W - PAD_L, ry);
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
        fontSize: '15px', color: skipped ? '#3a4a5e' : '#d4cfc8', resolution: RESOLUTION
      });

      let subStr, subCol;
      if (skipped) {
        subStr = entry.bestDreamName
          ? t('entry_best_fit', { d: entry.bestDreamName })
          : t('entry_no_fit');
        subCol = '#4a5568';
      } else if (entry.result === 'fail') {
        subStr = entry.bestDreamName
          ? t('entry_should_give', { d: entry.bestDreamName })
          : t('entry_no_better');
        subCol = '#7a8599';
      } else {
        subStr = entry.result === 'excellent' ? t('entry_perfect') : t('entry_decent');
        subCol = col;
      }

      const subTxt = this.add.text(PAD_L + 28, ry + 36, subStr, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '12px', color: subCol, resolution: RESOLUTION
      });

      const pts    = skipped ? null : MatchingEngine.pointsForResult(entry.result);
      const ptsTxt = this.add.text(W - PAD_L, ry + 13,
        (pts !== null && pts > 0) ? `+${pts}` : '—', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '15px', color: (pts !== null && pts > 0) ? col : '#2e4057',
        fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(1, 0);

      // Click hint (right side, dimmer)
      const hintTxt = this.add.text(W - PAD_L - 10, ry + 38, t('entry_details'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(1, 0);

      // Interactive zone
      const zone = this.add.zone(W / 2, ry + ROW_H / 2, W, ROW_H).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        rowBg.clear();
        rowBg.fillStyle(0x1e2d45);
        rowBg.fillRect(0, ry, W, ROW_H);
        hintTxt.setColor('#7a8599');
      });
      zone.on('pointerout', () => {
        rowBg.clear();
        hintTxt.setColor('#2e4057');
      });
      zone.on('pointerdown', () => this.showDreamPopup(entry));

      this.listContainer.add([rowBg, zone, iconTxt, mainTxt, subTxt, ptsTxt, hintTxt]);
    });

    // ── SCROLLBAR ─────────────────────────────────────
    this._maxScroll = Math.max(0, this.nightLog.length * ROW_H - LIST_H);
    this._listY     = LIST_Y;
    this._listH     = LIST_H;
    this._rowH      = ROW_H;

    if (this._maxScroll > 0) {
      this.sbTrack = this.add.graphics();
      this.sbTrack.fillStyle(0x1a2233);
      this.sbTrack.fillRect(W - 16, LIST_Y, 5, LIST_H);

      this.sbThumb = this.add.graphics();
      this._drawScrollbar();

      this.input.on('wheel', (pointer, go, dx, dy) => {
        if (this.popup) return;
        this.scrollY = Phaser.Math.Clamp(this.scrollY + dy * 0.45, 0, this._maxScroll);
        this.listContainer.y = this._listY - this.scrollY;
        this._drawScrollbar();
      });
    }

    // ── BUTTONS ───────────────────────────────────────
    const isLastNight = this.night >= 10;
    if (!isLastNight) {
      this.makeButton(W / 2, 618, t('btn_next_night'), '#e8a838', '#ffffff', () => {
        if (this.popup) return;
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          const nextNight = this.night + 1;
          const save      = SaveSystem.load();
          const accepted  = save?.narrative_flags?.control_dreams_accepted || 0;
          const refused   = save?.narrative_flags?.control_dreams_refused  || 0;
          const nextData  = { night: nextNight, score: this.score };

          const _meta = MetaProgressionSystem.load();
          let dialogueKey = null;
          if (nextNight === 6 && _meta.endings_seen.includes('neutral')) {
            dialogueKey = 'night_6_pre';
          } else if (nextNight === 7) {
            dialogueKey = (accepted >= 1 && accepted >= refused)
              ? 'night_7_control_accepted'
              : (refused >= 1 ? 'night_7_control_refused' : null);
          }

          if (dialogueKey) {
            this.scene.start('DialogueScene', { key: dialogueKey, next: 'GameScene', nextData });
          } else {
            this.scene.start('GameScene', nextData);
          }
        });
      });
    } else {
      this.makeButton(W / 2, 618, t('btn_end_shift'), '#e8a838', '#ffffff', () => {
        if (this.popup) return;
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('EndingScene', {
            night: this.night, score: this.score, newUnlocks: this.newUnlocks
          });
        });
      });
    }

    // Кнопка возврата в кабинет (пропустить — побыть в комнате перед следующей ночью)
    if (!isLastNight) {
      this.makeButton(W / 2, 655, t('btn_to_room'), '#4a6a8a', '#7ab8e8', () => {
        if (this.popup) return;
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('RoomScene', { night: this.night + 1, score: this.score });
        });
      });
    }

    this.makeButton(W / 2, isLastNight ? 655 : 692, t('btn_main_menu'), '#7a8599', '#d4cfc8', () => {
      if (this.popup) return;
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });

    // ESC закрывает попап
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.popup) this.closePopup();
    });

    this.cameras.main.fadeIn(400);
    if (this.newUnlocks.length > 0) {
      this.time.delayedCall(600, () => this._showUnlockNotifications(this.newUnlocks));
    }

    this.cameras.main.once('camerafadeincomplete', () => {
      // Разблокировать записки по событию dasha_healed
      if (this.narrativeEvents.includes('dasha_healed')) {
        const allNotes = this.cache.json.get('archive_notes');
        MetaProgressionSystem.unlockNotesForEvent(allNotes, 'dasha_healed');
      }

      const delay = this.newUnlocks.length > 0 ? 4200 : 900;
      this.time.delayedCall(delay, () => {
        if (this.popup) return;
        const allNotes = this.cache.json.get('archive_notes');
        const note = MetaProgressionSystem.rollArchiveNote(allNotes, this.night);
        if (note) this._showNotePopup(note);
      });
    });
  }

  _showNotePopup(note) {
    const W = 1280, H = 720;
    const PW = 640, PH = 380;
    const PX = W / 2 - PW / 2, PY = H / 2 - PH / 2;

    const container = this.add.container(0, 0).setDepth(110);

    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.72)
      .setInteractive()
      .on('pointerdown', close);
    container.add(overlay);

    const bg = this.add.graphics();
    bg.fillStyle(0x0d1117);
    bg.fillRect(PX, PY, PW, PH);
    bg.lineStyle(1, 0x2e4057);
    bg.strokeRect(PX, PY, PW, PH);
    bg.lineStyle(1, 0x2e4057, 0.4);
    bg.lineBetween(PX, PY + 54, PX + PW, PY + 54);
    container.add(bg);

    container.add(this.add.text(PX + 18, PY + 14, t('note_header'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px', color: '#2e4057', letterSpacing: 3, resolution: RESOLUTION
    }));

    container.add(this.add.text(PX + PW - 18, PY + 14, t('note_found'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(1, 0));

    container.add(this.add.text(PX + 18, PY + 66, note.title, {
      fontFamily: "'Special Elite', cursive",
      fontSize: '22px', color: '#e8a838', resolution: RESOLUTION
    }));

    container.add(this.add.text(PX + 18, PY + 98, note.text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px', color: '#7a8599',
      lineSpacing: 6, wordWrap: { width: PW - 36 }, resolution: RESOLUTION
    }));

    container.add(this.add.text(W / 2, PY + PH - 18, t('popup_close_hint'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(0.5));

    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: 1, duration: dur(300) });

    const onEsc = () => close();
    this.input.keyboard.once('keydown-ESC', onEsc);

    const self = this;
    function close() {
      self.input.keyboard.off('keydown-ESC', onEsc);
      self.tweens.add({
        targets: container, alpha: 0, duration: dur(250),
        onComplete: () => container.destroy()
      });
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
      panel.add(this.add.text(W / 2, baseY, t('unlock_notif', { name: u.name }), {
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

  // ── DREAM POPUP ───────────────────────────────────

  showDreamPopup(entry) {
    if (this.popup) return;

    const W = 1280, H = 720;
    const allDreams  = this.cache.json.get('dreams');
    const allClients = this.cache.json.get('clients');

    const skipped       = entry.result === 'skipped';
    const assignedDream = (!skipped && allDreams)
      ? allDreams.find(d => d.name === entry.dreamName)    : null;
    const bestDream     = (entry.bestDreamName && allDreams)
      ? allDreams.find(d => d.name === entry.bestDreamName) : null;
    const client        = allClients ? allClients.find(c => c.name === entry.clientName)   : null;

    const hasBest = !!bestDream;
    // skipped: only best card (or nothing); else: assigned + maybe best
    const showAssigned = !skipped;
    const PW = (showAssigned && hasBest) ? 880 : 560;
    const PH = 360;
    const PX = W / 2 - PW / 2;
    const PY = H / 2 - PH / 2;

    this.popup = this.add.container(0, 0).setDepth(100);

    // Overlay
    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75)
      .setInteractive()
      .on('pointerdown', () => this.closePopup());
    this.popup.add(overlay);

    // Panel
    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x0d1117);
    panelBg.fillRect(PX, PY, PW, PH);
    panelBg.lineStyle(2, 0x2e4057);
    panelBg.strokeRect(PX, PY, PW, PH);
    this.popup.add(panelBg);

    // Client header
    const HEADER_H = client ? 76 : 0;
    if (client) {
      const nameC = this.add.text(PX + 20, PY + 14, t('client_name_age', { name: client.name, age: client.age }), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '14px', color: client.vip ? '#e8a838' : '#d4cfc8',
        fontStyle: 'bold', resolution: RESOLUTION
      });
      const prefC = this.add.text(PX + 20, PY + 35, t('client_wants', { tags: client.tags_preferred.join(', ') }), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '12px', color: '#4caf82', resolution: RESOLUTION
      });
      const forbC = this.add.text(PX + 20, PY + 53, t('client_forbidden', { tags: client.tags_forbidden.join(', ') }), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '12px', color: '#c94f4f', resolution: RESOLUTION
      });
      const divH = this.add.graphics();
      divH.lineStyle(1, 0x2e4057, 0.5);
      divH.lineBetween(PX + 10, PY + 72, PX + PW - 10, PY + 72);
      this.popup.add([nameC, prefC, forbC, divH]);
    }

    // Cards area
    const CARD_TOP  = PY + HEADER_H + 8;
    const CARD_BOT  = PY + PH - 36;
    const CARD_H    = CARD_BOT - CARD_TOP;
    const CARD_W    = hasBest ? (PW / 2 - 30) : (PW - 40);

    if (showAssigned) {
      const labAssigned = this.add.text(PX + 20, CARD_TOP - 14, t('popup_assigned'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: '#7a8599', resolution: RESOLUTION
      });
      this.popup.add(labAssigned);
      this.drawDreamCard(PX + 20, CARD_TOP, CARD_W, CARD_H, assignedDream, entry.result);

      if (hasBest) {
        const midX = PX + PW / 2 + 10;
        const labBest = this.add.text(midX, CARD_TOP - 14, t('popup_should_give'), {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '10px', color: '#4caf82', resolution: RESOLUTION
        });
        this.popup.add(labBest);
        this.drawDreamCard(midX, CARD_TOP, CARD_W, CARD_H, bestDream, 'best');
      }
    } else {
      // skipped — показываем только лучший вариант
      const labBest = this.add.text(PX + 20, CARD_TOP - 14,
        hasBest ? t('popup_could_fit') : t('popup_no_suitable'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: hasBest ? '#4caf82' : '#3a4a5e', resolution: RESOLUTION
      });
      this.popup.add(labBest);
      if (hasBest) {
        this.drawDreamCard(PX + 20, CARD_TOP, CARD_W, CARD_H, bestDream, 'best');
      }
    }

    // Close hint
    const closeHint = this.add.text(W / 2, PY + PH - 14, t('popup_close_hint2'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(0.5);
    this.popup.add(closeHint);
  }

  drawDreamCard(x, y, w, h, dream, result) {
    if (!dream) {
      const noData = this.add.text(x + w / 2, y + h / 2, t('popup_no_data'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#2e4057', resolution: RESOLUTION
      }).setOrigin(0.5);
      this.popup.add(noData);
      return;
    }

    const borderCol = result === 'excellent' ? 0x4caf82
      : result === 'ok' ? 0xe8a838
      : result === 'fail' ? 0xc94f4f
      : 0x4caf82; // 'best'

    const bg = this.add.graphics();
    bg.fillStyle(0x1a2233);
    bg.fillRect(x, y, w, h);
    bg.lineStyle(2, borderCol);
    bg.strokeRect(x, y, w, h);
    this.popup.add(bg);

    const nameColor = result === 'best' ? '#4caf82'
      : MatchingEngine.colorForResult(result);

    const nameTxt = this.add.text(x + 12, y + 12, dream.name, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px', color: nameColor, fontStyle: 'bold', resolution: RESOLUTION
    });

    const tagTxt = this.add.text(x + 12, y + 34, dream.tags.join('  ·  '), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px', color: '#7a8599',
      wordWrap: { width: w - 24 }, resolution: RESOLUTION
    });

    const descTxt = this.add.text(x + 12, y + 58, dream.description, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#4a5568',
      wordWrap: { width: w - 24 }, resolution: RESOLUTION
    });

    this.popup.add([nameTxt, tagTxt, descTxt]);

    if (dream.buggy) {
      const bugTxt = this.add.text(x + 12, y + h - 18, t('dream_buggy_label'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px', color: '#c94f4f', resolution: RESOLUTION
      });
      this.popup.add(bugTxt);
    }

    if (result && result !== 'best') {
      const resTxt = this.add.text(x + w - 12, y + h - 18,
        MatchingEngine.labelForResult(result), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '12px', color: MatchingEngine.colorForResult(result),
        fontStyle: 'bold', resolution: RESOLUTION
      }).setOrigin(1, 0);
      this.popup.add(resTxt);
    }
  }

  closePopup() {
    if (!this.popup) return;
    this.popup.destroy();
    this.popup = null;
  }

  // ── HELPERS ───────────────────────────────────────

  _drawScrollbar() {
    const totalH  = this.nightLog.length * this._rowH;
    const thumbH  = Math.max(24, Math.round(this._listH * this._listH / totalH));
    const thumbY  = this._listY + Math.round((this.scrollY / this._maxScroll) * (this._listH - thumbH));
    this.sbThumb.clear();
    this.sbThumb.fillStyle(0x2e4057);
    this.sbThumb.fillRect(1280 - 16, thumbY, 5, thumbH);
  }

  getRating() {
    const total = this.stats.total;
    if (total === 0) return 'D';
    const r = this.stats.excellent / total;
    if (r >= 0.9) return 'S';
    if (r >= 0.7) return 'A';
    if (r >= 0.5) return 'B';
    if (r >= 0.3) return 'C';
    return 'D';
  }

  getRatingColor(rating) {
    return { S: '#e8a838', A: '#4caf82', B: '#d4cfc8', C: '#7a8599', D: '#c94f4f' }[rating] || '#d4cfc8';
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '24px', color, resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout',  () => btn.setColor(color));
    btn.on('pointerdown', () => {
      this.input.enabled = false;
      callback();
    });
    return btn;
  }
}
