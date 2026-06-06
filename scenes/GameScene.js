class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.night = data.night || 1;
    this.totalScore = data.score || 0;
    this.consecutivePenalties = 0;
    this.stats = { total: 0, excellent: 0, ok: 0, fail: 0 };
    this.isEnding = false;
    this.selectedClientIndex = -1;
    this.clientContainers = [];
    this.dreamContainers = [];
    this.pendingClients = [];
    this.availableDreams = [];
    this.nightLog = [];
    this.lidaVipShown       = false;
    this.lidaShowing        = false;
    this.adminSpeedMult     = 1;
    this.adminVisible       = window.__adminMode || false;
    this._pendingMetaUnlocks    = [];
    this._controlAccepted       = 0;

    this.hintCharges     = 3;
    this.slowCharges     = 2;
    this.slowCooldownLeft  = 0;
    this.slowActive        = false;
    this.slowDurationLeft  = 0;
    this._controlRefused        = 0;
    this._controlRefusedActive  = false;  // активный отказ через модалку в эту ночь

    const _s = SaveSystem.load();
    this._consecutiveRefusals      = _s?.narrative_flags?.consecutive_control_refused || 0;
    this._rinaOfferShown           = _s?.narrative_flags?.rina_offer_shown            || false;
    this._controlPermanentlyRefused = _s?.narrative_flags?.control_permanently_refused || false;
  }

  create() {
    if (this.night > 10) {
      const save = SaveSystem.load();
      this.scene.start('EndingScene', { night: 10, score: save ? save.total_score : this.totalScore });
      return;
    }

    // Checkpoint: сохраняем текущую ночь в начале — чтобы перезагрузка и выход через паузу не теряли прогресс
    const _checkpoint = SaveSystem.load() || SaveSystem.defaultSave();
    SaveSystem.save({ ..._checkpoint, current_night: this.night, total_score: this.totalScore });

    const allClients = this.cache.json.get('clients');
    const allDreams = MetaProgressionSystem.getAvailableDreams(
      this.cache.json.get('dreams')
    );

    let nightClients = allClients.filter(c => c.appears_on_nights.includes(this.night));
    if (nightClients.length === 0) {
      nightClients = Phaser.Utils.Array.Shuffle([...allClients]).slice(0, 4);
    }
    this.pendingClients = nightClients.slice(0, 5)
      .map(c => NarrativeManager.resolveClient(c, this.night));
    this.availableDreams = this.buildAvailableDreams(this.pendingClients, allDreams);

    this.createBackground();
    this.createHUD();
    this.createClientCards();
    this.createDreamCards();
    this.createBottomPanel();
    // this.createToolItems(); // временно отключено
    this.setupDragHandlers();
    this.setupESC();
    this.setupLida();
    this.createAdminPanel();
    this.adminPanel.setVisible(this.adminVisible);
    this.setupAdminTrigger();
    this.startNightTimer();

    this.cameras.main.fadeIn(400);
  }

  // ── LAYOUT ─────────────────────────────────────────────

  createBackground() {
    // Bureau background (pre-generated via tools/generate_assets.html)
    if (this.textures.exists('bureau_bg')) {
      this.add.image(640, 360, 'bureau_bg').setDisplaySize(1280, 720);
    } else {
      // Fallback if asset not generated yet
      this.add.rectangle(640, 360, 1280, 720, 0x0d1117);
    }

    // Layout dividers
    const divGfx = this.add.graphics();
    divGfx.lineStyle(1, 0x2e4057, 0.5);
    divGfx.lineBetween(460, 60, 460, 600);
    divGfx.lineBetween(0, 600, 1280, 600);

    // Crack layer (hidden by default, shown on night 5+)
    this._bureauCrackGfx = this.add.graphics().setAlpha(0).setDepth(5);
    this._bureauCrackVisible = false;
    this._drawBureauCracks(this._bureauCrackGfx);
  }

  _drawBureauCracks(g) {
    g.clear();
    // Each crack: a jagged polyline
    const cracks = [
      // upper-left wall
      [[42, 80], [55, 95], [48, 115], [60, 140]],
      // upper-right wall
      [[1190, 90], [1178, 108], [1185, 125], [1170, 150]],
      // mid-left
      [[30, 280], [50, 295], [38, 320]],
      // mid-right
      [[1240, 310], [1220, 330], [1235, 360]],
      // floor crack
      [[300, 610], [340, 620], [380, 612], [410, 625]],
    ];
    cracks.forEach(pts => {
      g.lineStyle(1, 0x3a5070, 0.8);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokePath();
      // highlight edge (slightly lighter inner line)
      g.lineStyle(0.5, 0x5080a0, 0.4);
      g.beginPath();
      g.moveTo(pts[0][0] + 1, pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + 1, pts[i][1]);
      g.strokePath();
    });
  }

  bureauBreak() {
    if (this._bureauCrackVisible) return;
    this._bureauCrackVisible = true;
    // Quick white flash
    const flash = this.add.rectangle(640, 360, 1280, 720, 0x8ab0c8).setAlpha(0).setDepth(6);
    this.tweens.add({
      targets: flash, alpha: 0.18, duration: dur(60), yoyo: true,
      onComplete: () => flash.destroy()
    });
    // Shake camera
    this.cameras.main.shake(dur(240), 0.004);
    // Fade in cracks
    this.tweens.add({
      targets: this._bureauCrackGfx, alpha: 1, duration: dur(400)
    });
  }

  bureauRepair() {
    if (!this._bureauCrackVisible) return;
    this._bureauCrackVisible = false;
    // Warm light pulse
    const pulse = this.add.rectangle(640, 360, 1280, 720, 0xe8a838).setAlpha(0).setDepth(6);
    this.tweens.add({
      targets: pulse, alpha: 0.06, duration: dur(500), yoyo: true,
      onComplete: () => pulse.destroy()
    });
    // Fade out cracks slowly
    this.tweens.add({
      targets: this._bureauCrackGfx, alpha: 0, duration: dur(1200)
    });
  }

  createHUD() {
    const hudGfx = this.add.graphics();
    hudGfx.fillStyle(0x121e30);
    hudGfx.fillRect(0, 0, 1280, 60);
    hudGfx.lineStyle(1, 0x2e4057);
    hudGfx.lineBetween(0, 60, 1280, 60);

    // Кнопка паузы (слева сверху)
    const PBX = 12, PBY = 14, PBW = 54, PBH = 32;
    const pbCX = PBX + PBW / 2, pbCY = PBY + PBH / 2;
    const pauseGfx = this.add.graphics();
    const drawPauseBtn = (hover) => {
      pauseGfx.clear();
      pauseGfx.fillStyle(hover ? 0x2e4057 : 0x1e2d45);
      pauseGfx.fillRect(PBX, PBY, PBW, PBH);
      pauseGfx.lineStyle(1, hover ? 0x4a6080 : 0x2e4057);
      pauseGfx.strokeRect(PBX, PBY, PBW, PBH);
    };
    drawPauseBtn(false);

    const pauseBtn = this.add.text(pbCX, pbCY, '[ESC]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Rectangle(PBX, PBY, PBW, PBH), hitAreaCallback: Phaser.Geom.Rectangle.Contains });
    pauseBtn.on('pointerover', () => { pauseBtn.setColor('#d4cfc8'); drawPauseBtn(true); });
    pauseBtn.on('pointerout',  () => { pauseBtn.setColor('#7a8599'); drawPauseBtn(false); });
    pauseBtn.on('pointerdown', () => { if (!this.isEnding) { this.scene.launch('PauseScene', { from: 'GameScene' }); this.scene.pause(); } });

    this.add.text(82, 30, t('hud_night', { n: this.night }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#e8a838',
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0, 0.5);

    this.timerText = this.add.text(640, 22, '01:30', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '20px',
      color: '#d4cfc8',
      resolution: RESOLUTION
    }).setOrigin(0.5, 0);

    const barBg = this.add.graphics();
    barBg.fillStyle(0x0d1117);
    barBg.fillRect(480, 44, 320, 8);

    this.timerBarGfx = this.add.graphics();
    this.drawTimerBar(1.0);

    this.scoreText = this.add.text(1260, 30, t('hud_score', { n: this.totalScore }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#d4cfc8',
      resolution: RESOLUTION
    }).setOrigin(1, 0.5);

    this.add.text(16, 63, t('hud_clients'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px',
      color: '#2e4057',
      letterSpacing: 2,
      resolution: RESOLUTION
    });
    this.add.text(476, 63, t('hud_dreams'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px',
      color: '#2e4057',
      letterSpacing: 2,
      resolution: RESOLUTION
    });
  }

  drawTimerBar(progress) {
    const barColor = this.timeLeft !== undefined && this.timeLeft < 20 ? 0xc94f4f : 0xe8a838;
    this.timerBarGfx.clear();
    this.timerBarGfx.fillStyle(barColor);
    this.timerBarGfx.fillRect(480, 44, Math.max(0, 320 * progress), 8);
  }

  // ── CLIENT CARDS ───────────────────────────────────────

  createClientCards() {
    const CW = 440, CH = 95, GAP = 10, SX = 10, SY = 78;

    this.pendingClients.forEach((client, i) => {
      const cx = SX + CW / 2;
      const cy = SY + i * (CH + GAP) + CH / 2;
      const container = this.buildClientCard(cx, cy, CW, CH, client);
      container.__clientIndex = i;
      container.__origX = cx;
      container.__origY = cy;
      this.clientContainers.push(container);

      container.on('pointerdown', () => this.selectClient(i));
      container.on('pointerover', () => {
        if (this.selectedClientIndex !== i) this.recolorClientBorder(container, CW, CH, 'hover');
      });
      container.on('pointerout', () => {
        if (this.selectedClientIndex !== i) this.recolorClientBorder(container, CW, CH, 'normal');
      });
    });
  }

  buildClientCard(cx, cy, w, h, client) {
    const container = this.add.container(cx, cy);
    container.setSize(w, h);
    container.setInteractive({ useHandCursor: true });

    const bg = this.add.graphics();
    this.drawCardBg(bg, w, h, false, false);
    container.__bg = bg;
    container.__clientData = client;

    const nameColor = client.vip ? '#e8a838' : '#d4cfc8';
    const nameLabel = this.add.text(-w / 2 + 12, -h / 2 + 10, client.name, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(15),
      color: nameColor,
      fontStyle: 'bold',
      resolution: RESOLUTION
    });

    const ageLabel = this.add.text(-w / 2 + 12, -h / 2 + 30, t('client_age', { n: client.age }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11),
      color: '#7a8599',
      resolution: RESOLUTION
    });

    const descLabel = this.add.text(-w / 2 + 12, -h / 2 + 46, client.description, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11),
      color: '#7a8599',
      wordWrap: { width: w - 110 },
      resolution: RESOLUTION
    });

    const preferred = client.tags_preferred.slice(0, 3).map(t => '+' + t).join(' ');
    const tagLabel = this.add.text(-w / 2 + 12, h / 2 - 17, preferred, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(10),
      color: '#4caf82',
      resolution: RESOLUTION
    });

    container.add([bg, nameLabel, ageLabel, descLabel, tagLabel]);

    if (client.vip) {
      const vipLabel = this.add.text(w / 2 - 10, -h / 2 + 10, t('client_vip'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(11),
        color: '#e8a838',
        fontStyle: 'bold',
        resolution: RESOLUTION
      }).setOrigin(1, 0);
      container.add(vipLabel);
    }

    if (client.personal_timer) {
      const timerLabel = this.add.text(w / 2 - 10, -h / 2 + 27, t('client_timer', { n: client.personal_timer }), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#c94f4f',
        resolution: RESOLUTION
      }).setOrigin(1, 0);
      container.add(timerLabel);
    }

    return container;
  }

  drawCardBg(gfx, w, h, selected, hover) {
    gfx.clear();
    const fillColor = selected ? 0x1e2d45 : hover ? 0x1c2840 : 0x1a2233;
    const borderColor = selected ? 0xe8a838 : hover ? 0x4a6080 : 0x2e4057;
    gfx.fillStyle(fillColor);
    gfx.fillRect(-w / 2, -h / 2, w, h);
    gfx.lineStyle(2, borderColor);
    gfx.strokeRect(-w / 2, -h / 2, w, h);
  }

  recolorClientBorder(container, w, h, state) {
    this.drawCardBg(container.__bg, w, h, state === 'selected', state === 'hover');
  }

  selectClient(index) {
    const CW = 440, CH = 95;
    if (this.selectedClientIndex >= 0) {
      const prev = this.clientContainers[this.selectedClientIndex];
      if (prev && prev.active) this.recolorClientBorder(prev, CW, CH, 'normal');
    }
    this.clearDreamHints();
    this.selectedClientIndex = index;
    const cur = this.clientContainers[index];
    if (cur && cur.active) {
      this.recolorClientBorder(cur, CW, CH, 'selected');
      this.updateBottomPanel(this.pendingClients[index]);
      if (this.adminVisible) this.highlightDreamsForClient(this.pendingClients[index]);
    }
  }

  highlightDreamsForClient(client) {
    const DW = 385, DH = 155;
    this.dreamContainers.forEach(dc => {
      if (!dc || !dc.active) return;
      const dream = dc.__dreamData;
      const hg = dc.__hintGfx;
      if (!dream || !hg) return;
      hg.clear();
      if (dream.buggy) return;
      const score = MatchingEngine.calculate(client, dream);
      const result = MatchingEngine.result(score);
      if (result === 'excellent') {
        hg.lineStyle(2, 0x4caf82, 1);
        hg.strokeRect(-DW / 2, -DH / 2, DW, DH);
      } else if (result === 'ok') {
        hg.lineStyle(2, 0xe8a838, 1);
        hg.strokeRect(-DW / 2, -DH / 2, DW, DH);
      }
    });
  }

  clearDreamHints() {
    this.dreamContainers.forEach(dc => {
      if (dc && dc.active && dc.__hintGfx) dc.__hintGfx.clear();
    });
  }

  // ── DREAM CARDS ────────────────────────────────────────

  createDreamCards() {
    const DW = 385, DH = 155, ROW_GAP = 12;
    const COL0_CX = 470 + DW / 2;
    const COL1_CX = 470 + DW + 15 + DW / 2;
    const SY = 78;
    const AREA_X = 460, AREA_TOP = 60, AREA_BOT = 600, AREA_W = 820;
    const AREA_H = AREA_BOT - AREA_TOP;

    this._dreamScrollY   = 0;
    this._dreamDW        = DW;
    this._dreamDH        = DH;
    this._dreamROW_GAP   = ROW_GAP;
    this._dreamSY        = SY;
    this._dreamAreaTop   = AREA_TOP;
    this._dreamAreaBot   = AREA_BOT;

    const rows = Math.ceil(this.availableDreams.length / 2);
    const contentBottom = SY + (rows - 1) * (DH + ROW_GAP) + DH + 10;
    this._dreamMaxScroll = Math.max(0, contentBottom - AREA_BOT);

    // Geometry mask clips the dream area
    const maskGfx = this.make.graphics();
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(AREA_X, AREA_TOP, AREA_W, AREA_H);
    this._dreamMask = maskGfx.createGeometryMask();

    this.availableDreams.forEach((dream, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = col === 0 ? COL0_CX : COL1_CX;
      const cy = SY + row * (DH + ROW_GAP) + DH / 2;

      const container = this.buildDreamCard(cx, cy, DW, DH, dream);
      container.__origX  = cx;
      container.__origY  = cy;
      container.__baseY  = cy;
      container.__dreamData = dream;
      container.setMask(this._dreamMask);
      this.dreamContainers.push(container);

      container.on('pointerdown', () => this.onDreamClick(container));
      container.on('pointerover', () => this.drawCardBg(container.__bg, DW, DH, false, true));
      container.on('pointerout', () => this.drawCardBg(container.__bg, DW, DH, false, false));
    });

    if (this._dreamMaxScroll > 0) {
      this._createDreamScrollbar(AREA_TOP, AREA_H);

      this.input.on('wheel', (pointer, _go, _dx, dy) => {
        if (this.isEnding || pointer.x < AREA_X) return;
        this._dreamScrollY = Phaser.Math.Clamp(
          this._dreamScrollY + dy * 0.5, 0, this._dreamMaxScroll
        );
        this._applyDreamScroll();
        this._updateDreamScrollbar();
      });
    }
  }

  _applyDreamScroll() {
    this.dreamContainers.forEach(dc => {
      if (!dc || !dc.active) return;
      const newY = dc.__baseY - this._dreamScrollY;
      dc.y = newY;
      dc.__origY = newY;
    });
  }

  _createDreamScrollbar(areaTop, areaH) {
    const SBX = 1270, SBW = 5;
    this._dreamSbTrack = this.add.graphics().setDepth(5);
    this._dreamSbTrack.fillStyle(0x1a2233);
    this._dreamSbTrack.fillRect(SBX, areaTop, SBW, areaH);
    this._dreamSbThumb = this.add.graphics().setDepth(5);
    this._dreamSbAreaTop = areaTop;
    this._dreamSbAreaH   = areaH;
    this._dreamSbX       = SBX;
    this._dreamSbW       = SBW;
    this._updateDreamScrollbar();
  }

  _updateDreamScrollbar() {
    if (!this._dreamSbThumb) return;
    const { _dreamSbAreaTop: aT, _dreamSbAreaH: aH,
            _dreamSbX: sbX, _dreamSbW: sbW,
            _dreamScrollY: sY, _dreamMaxScroll: sMax } = this;
    const rows = Math.ceil(this.availableDreams.length / 2);
    const DH = this._dreamDH, RG = this._dreamROW_GAP, SY = this._dreamSY;
    const totalH = SY + (rows - 1) * (DH + RG) + DH + 10 - this._dreamAreaTop;
    const visH   = this._dreamAreaBot - this._dreamAreaTop;
    const thumbH = Math.max(20, Math.round(aH * visH / totalH));
    const thumbY = aT + (sMax > 0 ? Math.round((sY / sMax) * (aH - thumbH)) : 0);
    this._dreamSbThumb.clear();
    this._dreamSbThumb.fillStyle(0x2e4057);
    this._dreamSbThumb.fillRect(sbX, thumbY, sbW, thumbH);
  }

  buildDreamCard(cx, cy, w, h, dream) {
    const container = this.add.container(cx, cy);
    container.setSize(w, h);
    container.setInteractive({ useHandCursor: true });
    this.input.setDraggable(container);

    const bg = this.add.graphics();
    this.drawCardBg(bg, w, h, false, false);
    container.__bg = bg;

    const hintGfx = this.add.graphics();
    container.__hintGfx = hintGfx;

    const nameLabel = this.add.text(-w / 2 + 12, -h / 2 + 12, dream.name, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(14),
      color: '#d4cfc8',
      fontStyle: 'bold',
      resolution: RESOLUTION
    });

    const tagStr = dream.tags.slice(0, 4).join(' · ');
    const tagLabel = this.add.text(-w / 2 + 12, -h / 2 + 34, tagStr, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(10),
      color: '#7a8599',
      wordWrap: { width: w - 24 },
      resolution: RESOLUTION
    });

    const descLabel = this.add.text(-w / 2 + 12, -h / 2 + 70, dream.description, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11),
      color: '#3a4a5e',
      wordWrap: { width: w - 24 },
      resolution: RESOLUTION
    });

    container.add([bg, hintGfx, nameLabel, tagLabel, descLabel]);

    if (dream.buggy) {
      const bugLabel = this.add.text(-w / 2 + 12, h / 2 - 18, t('dream_buggy'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#c94f4f',
        resolution: RESOLUTION
      });
      container.add(bugLabel);
    } else if (dream.special_control) {
      const specLabel = this.add.text(-w / 2 + 12, h / 2 - 18, t('dream_special'), {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#e8a838',
        resolution: RESOLUTION
      });
      container.add(specLabel);
    }

    return container;
  }

  onDreamClick(dreamContainer) {
    if (this.isEnding || this.selectedClientIndex < 0) return;
    const idx = this.selectedClientIndex;
    const cc = this.clientContainers[idx];
    if (!cc || !cc.active) return;
    this.performAssignment(idx, dreamContainer);
  }

  // ── DRAG & DROP ────────────────────────────────────────

  setupDragHandlers() {
    const CW = 440, CH = 95;

    this.input.on('dragstart', (pointer, obj) => {
      obj.setDepth(20);
      obj.clearMask(); // allow dragging outside the clip region
    });

    this.input.on('drag', (pointer, obj, dragX, dragY) => {
      obj.x = dragX;
      obj.y = dragY;
    });

    this.input.on('dragend', (pointer, obj) => {
      if (this._dreamMask) obj.setMask(this._dreamMask); // restore clip
      if (this.isEnding) {
        this.tweens.add({ targets: obj, x: obj.__origX, y: obj.__origY, duration: dur(180) });
        return;
      }
      obj.setDepth(0);

      let targetIndex = -1;
      this.clientContainers.forEach((cc, i) => {
        if (!cc || !cc.active) return;
        const dx = Math.abs(obj.x - cc.x);
        const dy = Math.abs(obj.y - cc.y);
        if (dx < CW / 2 && dy < CH / 2) targetIndex = i;
      });

      if (targetIndex >= 0) {
        this.selectClient(targetIndex);
        this.performAssignment(targetIndex, obj);
      } else {
        this.tweens.add({ targets: obj, x: obj.__origX, y: obj.__origY, duration: dur(220), ease: 'Power2' });
      }
    });
  }

  setupESC() {
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.isEnding) return;
      this.scene.launch('PauseScene', { from: 'GameScene' });
      this.scene.pause();
    });
  }

  // ── ASSIGNMENT LOGIC ───────────────────────────────────

  performAssignment(clientIndex, dreamContainer, skipControlCheck = false) {
    if (this.isEnding) return;

    const client = this.pendingClients[clientIndex];
    const dream = dreamContainer.__dreamData;
    if (!client || !dream) return;

    if (dream.special_control && !skipControlCheck) {
      this._showControlModal(client, dream,
        () => {
          this._controlAccepted++;
          this._consecutiveRefusals = 0; // принял — сброс серии
          this.performAssignment(clientIndex, dreamContainer, true);
        },
        () => {
          this._controlRefused++;
          this._controlRefusedActive = true;
          this._consecutiveRefusals++;

          // Затемнить карточку — отказ на эту ночь
          dreamContainer.disableInteractive();
          this.tweens.add({ targets: dreamContainer, alpha: 0.3, duration: dur(200) });

          // Сохранить счётчик немедленно (между ночами не теряется)
          const _s = SaveSystem.load() || SaveSystem.defaultSave();
          const _f = { ...(_s.narrative_flags || {}) };
          _f.consecutive_control_refused = this._consecutiveRefusals;
          SaveSystem.save({ ..._s, narrative_flags: _f });

          // Рина предлагает убрать протокол навсегда на 3-й отказ
          if (this._consecutiveRefusals >= 3 && !this._rinaOfferShown) {
            this.time.delayedCall(350, () => this._showRinaPermanentModal());
          }
        }
      );
      return;
    }

    const score  = MatchingEngine.calculate(client, dream);
    const result = MatchingEngine.result(score);
    const points = MatchingEngine.pointsForResult(result);

    // Лучший альтернативный сон — находим до того, как этот сон уничтожается
    const bestDreamName = result === 'fail'
      ? this.findBestDreamFor(client, dream)
      : null;

    this.nightLog.push({
      clientName:    client.name,
      dreamName:     dream.name,
      result,
      score,
      bestDreamName
    });

    NarrativeManager.recordVisit(client.id, this.night, dream.id, result);

    // Мета-события
    if (result === 'excellent' && client.vip) {
      const u = MetaProgressionSystem.recordEvent('excellent_on_vip');
      this._pendingMetaUnlocks.push(...u);
      u.forEach(a => this.time.delayedCall(500, () => this._showAchievementToast(a)));
    }
    if (result === 'fail' && client.age < 18) {
      const u = MetaProgressionSystem.recordEvent('fail_on_child');
      this._pendingMetaUnlocks.push(...u);
      u.forEach(a => this.time.delayedCall(500, () => this._showAchievementToast(a)));
    }

    // Триггеры Лиды
    if (client.vip && !this.lidaVipShown) {
      this.lidaVipShown = true;
      this.time.delayedCall(200, () => this.showLidaQuip('first_vip_of_night'));
    }
    if (result === 'fail' && this.consecutivePenalties + 1 >= 3) {
      this.time.delayedCall(600, () => this.showLidaQuip('three_fails_in_row'));
    }
    if (result === 'excellent' && client.vip) {
      this.time.delayedCall(400, () => this.showLidaQuip('excellent_on_vip'));
    }

    this.stats.total++;
    this.stats[result]++;
    this.totalScore += points;
    this.scoreText.setText(t('hud_score', { n: this.totalScore }));

    if (result === 'fail') {
      this.consecutivePenalties++;
    } else {
      this.consecutivePenalties = 0;
    }

    const clientContainer = this.clientContainers[clientIndex];
    this.showResultLabel(clientContainer.x, clientContainer.y, result);

    this.tweens.add({
      targets: dreamContainer,
      alpha: 0,
      scaleX: 0.8,
      scaleY: 0.8,
      duration: dur(260),
      onComplete: () => {
        dreamContainer.destroy();
        const di = this.dreamContainers.indexOf(dreamContainer);
        if (di >= 0) this.dreamContainers[di] = null;
      }
    });

    if (result === 'fail') {
      const origX = clientContainer.x;
      const shakeSeq = [origX - 6, origX + 6, origX - 5, origX + 5, origX - 3, origX];
      let step = 0;
      const doShake = () => {
        if (step >= shakeSeq.length) {
          clientContainer.x = origX;
          clientContainer.destroy();
          this.clientContainers[clientIndex] = null;
          if (this.consecutivePenalties >= 3 && !this.isEnding) {
            this.triggerGameOver('penalties');
          } else {
            this.checkAllServed();
          }
          return;
        }
        this.tweens.add({
          targets: clientContainer,
          x: shakeSeq[step],
          duration: dur(55),
          ease: 'Linear',
          onComplete: () => { step++; doShake(); }
        });
      };
      doShake();
    } else {
      const flyY = result === 'excellent' ? clientContainer.y - 70 : clientContainer.y - 40;
      this.tweens.add({
        targets: clientContainer,
        y: flyY,
        alpha: 0,
        duration: result === 'excellent' ? dur(400) : dur(280),
        ease: 'Power2',
        onComplete: () => {
          clientContainer.destroy();
          this.clientContainers[clientIndex] = null;
          this.checkAllServed();
        }
      });
    }

    this.selectedClientIndex = -1;
    this.clearDreamHints();
    this.clearBottomPanel();
  }

  showResultLabel(x, y, result) {
    const RESULT_LABELS = { 'ОТЛИЧНО': t('result_excellent'), 'НЕПЛОХО': t('result_ok'), 'ПРОВАЛ': t('result_fail') };
    const rawLabel = MatchingEngine.labelForResult(result);
    const localizedLabel = RESULT_LABELS[rawLabel] || rawLabel;
    const label = this.add.text(x, y - 10, localizedLabel, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: MatchingEngine.colorForResult(result),
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(30);

    this.tweens.add({
      targets: label,
      y: y - 60,
      alpha: 0,
      duration: dur(900),
      ease: 'Power2Out',
      onComplete: () => label.destroy()
    });
  }

  checkAllServed() {
    if (this.isEnding) return;
    const remaining = this.clientContainers.filter(c => c && c.active);
    if (remaining.length === 0) {
      this.time.delayedCall(300, () => this.endNight());
    }
  }

  _addUnservedToLog() {
    this.clientContainers.forEach((cc, i) => {
      if (!cc || !cc.active) return;
      const client = this.pendingClients[i];
      if (!client) return;
      this.nightLog.push({
        clientName:   client.name,
        dreamName:    null,
        result:       'skipped',
        score:        null,
        bestDreamName: this.findBestDreamFor(client, null)
      });
    });
  }

  findBestDreamFor(client, excludeDream) {
    let bestName = null, bestScore = -Infinity;
    this.dreamContainers.forEach(dc => {
      if (!dc || !dc.active) return;
      const d = dc.__dreamData;
      if (!d || d === excludeDream || d.buggy) return;
      const s = MatchingEngine.calculate(client, d);
      if (s > bestScore) { bestScore = s; bestName = d.name; }
    });
    return bestName;
  }

  // ── BOTTOM PANEL ───────────────────────────────────────

  createBottomPanel() {
    // No panel fill — background shows through

    this.btName = this.add.text(20, 612, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(15),
      color: '#e8a838',
      fontStyle: 'bold',
      resolution: RESOLUTION
    });

    this.btDesc = this.add.text(20, 633, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(12),
      color: '#7a8599',
      resolution: RESOLUTION
    });

    this.btPreferred = this.add.text(20, 660, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11),
      color: '#4caf82',
      resolution: RESOLUTION
    });

    this.btForbidden = this.add.text(20, 678, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11),
      color: '#c94f4f',
      resolution: RESOLUTION
    });

    this.add.text(640, 710, t('hud_hint'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px',
      color: '#7a8599',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: RESOLUTION
    }).setOrigin(0.5, 1).setAlpha(0.6);
  }

  updateBottomPanel(client) {
    this.btName.setText(t('client_name_age', { name: client.name, age: client.age }));
    this.btDesc.setText(client.description);
    this.btPreferred.setText(t('client_wants', { tags: client.tags_preferred.join(', ') }));
    this.btForbidden.setText(t('client_forbidden', { tags: client.tags_forbidden.join(', ') }));
  }

  clearBottomPanel() {
    this.btName.setText('');
    this.btDesc.setText('');
    this.btPreferred.setText('');
    this.btForbidden.setText('');
  }

  // ── NIGHT TIMER ────────────────────────────────────────

  startNightTimer() {
    let seconds;
    if (this.night <= 3) seconds = 90;
    else if (this.night <= 7) seconds = 75;
    else seconds = 60;

    this.nightDuration = seconds;
    this.timeLeft = seconds;
    this.updateTimerDisplay();

    this.nightTimer = this.time.addEvent({
      delay: 1000,
      callback: this.tickTimer,
      callbackScope: this,
      repeat: seconds - 1
    });
  }

  tickTimer() {
    this.timeLeft = Math.max(0, this.timeLeft - this.adminSpeedMult);
    this.updateTimerDisplay();
    this._tickSlowdown();
    if (this.timeLeft <= 0) this.endNight();
  }

  updateTimerDisplay() {
    const total = Math.ceil(this.timeLeft);
    const m = Math.floor(total / 60);
    const s = total % 60;
    this.timerText.setText(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    if (this.slowActive) {
      this.timerText.setColor('#80c4e8');
    } else {
      this.timerText.setColor(this.timeLeft < 20 ? '#c94f4f' : '#d4cfc8');
    }
    // Math.ceil даёт целые шаги: при замедлении хотбар двигается той же величиной,
    // но реже — раз в (1 / adminSpeedMult) реальных секунд.
    this.drawTimerBar(Math.ceil(this.timeLeft) / this.nightDuration);
  }

  // ── SCENE TRANSITIONS ──────────────────────────────────

  endNight() {
    if (this.isEnding) return;
    if (this.nightTimer) { this.nightTimer.remove(); this.nightTimer = null; }

    const hasUnserved = this.clientContainers.some(cc => cc && cc.active);
    if (hasUnserved) {
      this.triggerGameOver('timer');
      return;
    }

    this.isEnding = true;
    this._addUnservedToLog();

    const existingSave = SaveSystem.load() || SaveSystem.defaultSave();
    const flags = { ...(existingSave.narrative_flags || SaveSystem.defaultSave().narrative_flags) };
    flags.control_dreams_accepted = (flags.control_dreams_accepted || 0) + this._controlAccepted;
    if (this._controlRefusedActive) {
      flags.control_dreams_refused = (flags.control_dreams_refused || 0) + 1;
    }
    // Сброс серии отказов: принял → сброс; проигнорировал → сброс (нейтральное поведение)
    if (this._controlAccepted > 0) {
      flags.consecutive_control_refused = 0;
    } else if (this.night >= 6 && !this._controlRefusedActive && !flags.control_permanently_refused) {
      flags.consecutive_control_refused = 0;
    }

    // Флаг Даши: три визита подряд с excellent
    const dashaHistory = (existingSave.client_history || {})['client_011'] || [];
    const wasHealed = !!flags.dasha_healed;
    if (dashaHistory.length >= 3 && dashaHistory.every(e => e.result === 'excellent')) {
      flags.dasha_healed = true;
    }

    const newPenaltyCount      = (existingSave.penalty_count      || 0) + this.stats.fail;
    const totalExcellentRun    = (existingSave.total_excellent_run || 0) + this.stats.excellent;
    const totalAssignments     = (existingSave.total_assignments   || 0) + this.stats.total;

    SaveSystem.save({
      current_night:       this.night + 1,
      total_score:         this.totalScore,
      penalty_count:       newPenaltyCount,
      total_excellent_run: totalExcellentRun,
      total_assignments:   totalAssignments,
      narrative_flags:     flags,
      client_history:      existingSave.client_history || {}
    });

    // Нарративные события для NightSummaryScene
    const narrativeEvents = [];
    if (flags.dasha_healed && !wasHealed) narrativeEvents.push('dasha_healed');

    // Мета-разблокировки
    const nightRating   = this._computeRating(this.stats);
    const nightUnlocks  = MetaProgressionSystem.recordNightEnd({
      night: this.night, stats: this.stats,
      rating: nightRating, totalExcellentRun, penaltyCount: newPenaltyCount
    });
    const newUnlocks = [...this._pendingMetaUnlocks, ...nightUnlocks];
    this._pendingMetaUnlocks = [];

    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('NightSummaryScene', {
        night:          this.night,
        score:          this.totalScore,
        stats:          { ...this.stats },
        nightLog:       [...this.nightLog],
        narrativeEvents,
        penaltyCount:   newPenaltyCount,
        newUnlocks
      });
    });
  }

  triggerGameOver(reason = 'penalties') {
    if (this.isEnding) return;
    this.isEnding = true;
    if (this.nightTimer) { this.nightTimer.remove(); this.nightTimer = null; }
    this._addUnservedToLog();

    const existingSave      = SaveSystem.load() || SaveSystem.defaultSave();
    const totalExcellentRun = (existingSave.total_excellent_run || 0) + this.stats.excellent;
    const runRating         = this._computeRating(this.stats);
    const runUnlocks        = MetaProgressionSystem.recordRunEnd({
      nights: this.night, score: this.totalScore,
      rank: runRating, reason: 'failed', totalExcellentRun
    });
    const newUnlocks = [...this._pendingMetaUnlocks, ...runUnlocks];
    this._pendingMetaUnlocks = [];

    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameOverScene', {
        night:    this.night,
        score:    this.totalScore,
        nightLog: [...this.nightLog],
        reason,
        stats:    { ...this.stats },
        newUnlocks
      });
    });
  }

  _computeRating(stats) {
    if (!stats || !stats.total) return 'D';
    const r = stats.excellent / stats.total;
    if (r >= 0.9) return 'S';
    if (r >= 0.7) return 'A';
    if (r >= 0.5) return 'B';
    if (r >= 0.3) return 'C';
    return 'D';
  }

  // ── ACHIEVEMENT TOAST ─────────────────────────────────

  _showAchievementToast(ach) {
    if (this.isEnding) return;
    const TW = 340, TH = 44, TX = 1280 - TW - 6, TY = 565;
    const col = parseInt(ach.color, 16);

    const bg = this.add.graphics({ x: TX + TW, y: TY }).setDepth(45).setAlpha(0);
    bg.fillStyle(parseInt(ach.bg, 16) || 0x0d1117, 0.97);
    bg.fillRect(-TW, 0, TW, TH);
    bg.lineStyle(1, col, 0.8);
    bg.strokeRect(-TW, 0, TW, TH);

    const iconGfx = this.add.graphics().setDepth(46).setAlpha(0);
    this._drawToastIcon(iconGfx, ach.icon, TX + 22, TY + TH / 2, 20, col);

    const label = this.add.text(TX + 40, TY + 8, t('achievement_label'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(9), color: '#' + ach.color, resolution: RESOLUTION
    }).setDepth(46).setAlpha(0);

    const name = this.add.text(TX + 40, TY + 22, ach.name, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11), color: '#d4cfc8', fontStyle: 'bold', resolution: RESOLUTION
    }).setDepth(46).setAlpha(0);

    const targets = [bg, iconGfx, label, name];

    // Slide in from right
    bg.x = TX + TW + TW;
    this.tweens.add({
      targets: bg, x: TX + TW, duration: dur(260), ease: 'Power2'
    });
    this.tweens.add({
      targets, alpha: 1, duration: dur(260),
      onComplete: () => {
        this.time.delayedCall(2800, () => {
          this.tweens.add({
            targets, alpha: 0, duration: dur(300),
            onComplete: () => targets.forEach(t => t.destroy())
          });
        });
      }
    });
  }

  _drawToastIcon(gfx, type, cx, cy, size, colorInt) {
    const h = size / 2;
    gfx.fillStyle(colorInt, 1);
    gfx.lineStyle(Math.max(1, size * 0.12), colorInt, 1);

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
      case 'ring':    gfx.lineStyle(Math.max(2, size*0.16), colorInt, 1); gfx.strokeCircle(cx, cy, h * 0.72); break;
      case 'lightning': gfx.fillPoints([
        { x: cx + h*0.28, y: cy - h*0.9  }, { x: cx - h*0.1,  y: cy - h*0.04 },
        { x: cx + h*0.3,  y: cy - h*0.04 }, { x: cx - h*0.28, y: cy + h*0.9  },
        { x: cx + h*0.1,  y: cy + h*0.06 }, { x: cx - h*0.3,  y: cy + h*0.06 }
      ], true, true); break;
      case 'shield': gfx.fillPoints([
        { x: cx - h*0.78, y: cy - h*0.7 }, { x: cx + h*0.78, y: cy - h*0.7 },
        { x: cx + h*0.78, y: cy + h*0.1 }, { x: cx,           y: cy + h*0.9 },
        { x: cx - h*0.78, y: cy + h*0.1 }
      ], true, true); break;
      case 'heart':
        gfx.fillCircle(cx - h*0.8, cy - h*0.15, h*0.43);
        gfx.fillCircle(cx + h*0.8, cy - h*0.15, h*0.43);
        gfx.fillPoints([{ x: cx - h*0.76, y: cy }, { x: cx + h*0.76, y: cy }, { x: cx, y: cy + h*0.85 }], true, true);
        break;
      case 'crown': {
        const bW = h*1.58, bTop = cy + h*0.4;
        gfx.fillRect(cx - bW/2, bTop, bW, h*0.34);
        const p = (px, py) => gfx.fillPoints([{ x: px - h*0.26, y: bTop }, { x: px + h*0.26, y: bTop }, { x: px, y: py }], true, true);
        p(cx, cy - h*0.6); p(cx - bW*0.37, cy - h*0.18); p(cx + bW*0.37, cy - h*0.18);
        break;
      }
      case 'archive': {
        const bW = h*1.5, bH = h*0.22, gap = h*0.2, sy = cy - (3*bH+2*gap)/2;
        for (let i = 0; i < 3; i++) gfx.fillRect(cx - bW/2, sy + i*(bH+gap), bW, bH);
        break;
      }
      default: gfx.fillCircle(cx, cy, h * 0.7); break;
    }
  }

  // ── SPECIAL CONTROL MODAL ────────────────────────────

  _showControlModal(client, dream, onAccept, onRefuse) {
    const W = 1280, H = 720;
    const PW = 620, PH = 310;
    const PX = W / 2 - PW / 2;
    const PY = H / 2 - PH / 2;
    const els = [];

    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75)
      .setDepth(200).setInteractive();
    els.push(overlay);

    const panelBg = this.add.graphics().setDepth(201);
    panelBg.fillStyle(0x0d1117);
    panelBg.fillRect(PX, PY, PW, PH);
    panelBg.lineStyle(2, 0xc94f4f);
    panelBg.strokeRect(PX, PY, PW, PH);
    els.push(panelBg);

    els.push(this.add.text(W / 2, PY + 30, t('modal_protocol_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '26px', color: '#c94f4f', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));

    els.push(this.add.text(W / 2, PY + 72, `«${dream.name}»`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px', color: '#e8a838', fontStyle: 'bold', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));

    els.push(this.add.text(W / 2, PY + 100, t('modal_protocol_client', { name: client.name }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));

    const div = this.add.graphics().setDepth(202);
    div.lineStyle(1, 0x2e4057);
    div.lineBetween(PX + 20, PY + 120, PX + PW - 20, PY + 120);
    els.push(div);

    els.push(this.add.text(W / 2, PY + 170, t('modal_protocol_body'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px', color: '#d4cfc8', align: 'center',
      lineSpacing: 6, resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));

    const acceptBtn = this.add.text(W / 2 - 110, PY + PH - 40, t('modal_accept'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '20px', color: '#c94f4f', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    acceptBtn.on('pointerover', () => acceptBtn.setColor('#ffffff'));
    acceptBtn.on('pointerout',  () => acceptBtn.setColor('#c94f4f'));
    els.push(acceptBtn);

    const refuseBtn = this.add.text(W / 2 + 110, PY + PH - 40, t('modal_refuse'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '20px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    refuseBtn.on('pointerover', () => refuseBtn.setColor('#d4cfc8'));
    refuseBtn.on('pointerout',  () => refuseBtn.setColor('#7a8599'));
    els.push(refuseBtn);

    const cleanup = () => els.forEach(e => e.destroy());
    acceptBtn.on('pointerdown', () => { cleanup(); onAccept(); });
    refuseBtn.on('pointerdown', () => { cleanup(); onRefuse(); });
  }

  // ── МОДАЛКА РИНЫ: постоянное удаление протокола ────────

  _showRinaPermanentModal() {
    const W = 1280, H = 720;
    const PW = 680, PH = 330;
    const PX = W / 2 - PW / 2, PY = H / 2 - PH / 2;
    const els = [];

    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82)
      .setDepth(200).setInteractive();
    els.push(overlay);

    const panelBg = this.add.graphics().setDepth(201);
    panelBg.fillStyle(0x080e18);
    panelBg.fillRect(PX, PY, PW, PH);
    panelBg.lineStyle(2, 0xe8a838);
    panelBg.strokeRect(PX, PY, PW, PH);
    els.push(panelBg);

    // Портрет Рины
    const portGfx = this.add.graphics().setDepth(202);
    portGfx.fillStyle(0x1a2233);
    portGfx.fillRect(PX + 22, PY + 18, 48, 48);
    portGfx.lineStyle(1, 0xe8a838, 0.6);
    portGfx.strokeRect(PX + 22, PY + 18, 48, 48);
    els.push(portGfx);
    els.push(this.add.text(PX + 46, PY + 42, 'Р', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '26px', color: '#e8a838', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));
    els.push(this.add.text(PX + 82, PY + 34, t('rina_remove_title'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px', color: '#e8a838', fontStyle: 'bold', resolution: RESOLUTION
    }).setDepth(202));

    const divGfx = this.add.graphics().setDepth(202);
    divGfx.lineStyle(1, 0x2e4057);
    divGfx.lineBetween(PX + 20, PY + 76, PX + PW - 20, PY + 76);
    els.push(divGfx);

    els.push(this.add.text(W / 2, PY + 148, t('rina_remove_body'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '15px', color: '#d4cfc8',
      align: 'center', lineSpacing: 6, resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202));

    const removeBtn = this.add.text(W / 2 - 140, PY + PH - 42, t('rina_remove_btn'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px', color: '#c94f4f', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    removeBtn.on('pointerover', () => removeBtn.setColor('#ffffff'));
    removeBtn.on('pointerout',  () => removeBtn.setColor('#c94f4f'));
    els.push(removeBtn);

    const keepBtn = this.add.text(W / 2 + 140, PY + PH - 42, t('rina_keep_btn'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    keepBtn.on('pointerover', () => keepBtn.setColor('#d4cfc8'));
    keepBtn.on('pointerout',  () => keepBtn.setColor('#7a8599'));
    els.push(keepBtn);

    const saveFlag = (permanently) => {
      this._rinaOfferShown = true;
      this._consecutiveRefusals = 0;
      if (permanently) this._controlPermanentlyRefused = true;
      const _s = SaveSystem.load() || SaveSystem.defaultSave();
      const _f = { ...(_s.narrative_flags || {}) };
      _f.rina_offer_shown           = true;
      _f.consecutive_control_refused = 0;
      _f.control_permanently_refused = permanently;
      SaveSystem.save({ ..._s, narrative_flags: _f });
    };

    const cleanup = () => els.forEach(e => e.destroy());
    removeBtn.on('pointerdown', () => { cleanup(); saveFlag(true);  });
    keepBtn.on('pointerdown',   () => { cleanup(); saveFlag(false); });
  }

  // ── ЛИДА ──────────────────────────────────────────────

  setupLida() {
    this.lidaQuips  = this.cache.json.get('lida_quips') || {};
    this.lidaActive = []; // стек активных сообщений
    if (this.night >= 2) {
      this.time.delayedCall(1200, () => this.showLidaQuip('night_start'));
    }
    // Bureau cracks appear on night 5, self-repair on night 8 via Lida's quip
    if (this.night === 5) {
      this.time.delayedCall(2200, () => this.bureauBreak());
    }
    if (this.night === 8) {
      this.time.delayedCall(2600, () => {
        this.showLidaQuip('night_8_walls');
        this.time.delayedCall(800, () => this.bureauRepair());
      });
    }
    // Keep cracks visible from night 5 onward until repair on night 8
    if (this.night > 5 && this.night < 8) {
      this._bureauCrackGfx.setAlpha(1);
      this._bureauCrackVisible = true;
    }
  }

  showLidaQuip(trigger) {
    if (this.isEnding) return;
    const pool = this.lidaQuips[trigger];
    if (!pool || pool.length === 0) return;
    const quipText = pool[Phaser.Math.Between(0, pool.length - 1)];
    this._displayLidaMessage(quipText);
  }

  _lidaBaseY()  { return 66; }
  _lidaGap()    { return 5; }
  _lidaPX()     { return 1280 - 270 - 10 * 2 - 6; } // правый край экрана

  _getNextLidaY() {
    if (this.lidaActive.length === 0) return this._lidaBaseY();
    const last = this.lidaActive[this.lidaActive.length - 1];
    return last.y + last.ph + this._lidaGap();
  }

  _displayLidaMessage(quipText) {
    const PAD = 10, TW = 270;
    const PX  = this._lidaPX();
    const PY  = this._getNextLidaY();

    const label = this.add.text(PX + PAD, PY + PAD, t('lida_label'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(10), color: '#4a6080', resolution: RESOLUTION
    }).setDepth(41).setAlpha(0);

    const txt = this.add.text(PX + PAD, PY + PAD + 16, quipText, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11), color: '#7a8599',
      wordWrap: { width: TW }, resolution: RESOLUTION
    }).setDepth(41).setAlpha(0);

    const PH = PAD + 16 + txt.height + PAD;
    const PW = TW + PAD * 2;

    const bg = this.add.graphics({ x: PX, y: PY }).setDepth(40).setAlpha(0);
    bg.fillStyle(0x0d1a2e, 0.65);
    bg.fillRect(0, 0, PW, PH);
    bg.lineStyle(1, 0x2e4057, 0.55);
    bg.strokeRect(0, 0, PW, PH);

    // Интерактивная зона для закрытия по клику
    const zone = this.add.zone(PX + PW / 2, PY + PH / 2, PW, PH)
      .setDepth(42).setInteractive({ useHandCursor: true });

    const entry = { bg, label, txt, zone, y: PY, ph: PH, fading: false, timer: null };
    this.lidaActive.push(entry);

    zone.on('pointerdown', () => this._dismissLidaEntry(entry));

    this.tweens.add({
      targets: [bg, label, txt], alpha: 1, duration: dur(280),
      onComplete: () => {
        entry.timer = this.time.delayedCall(3800, () => this._dismissLidaEntry(entry));
      }
    });
  }

  _dismissLidaEntry(entry) {
    if (entry.fading) return;
    entry.fading = true;
    if (entry.timer) { entry.timer.remove(); entry.timer = null; }
    this.tweens.killTweensOf([entry.bg, entry.label, entry.txt]);
    this.tweens.add({
      targets: [entry.bg, entry.label, entry.txt], alpha: 0, duration: dur(220),
      onComplete: () => {
        entry.bg.destroy(); entry.label.destroy();
        entry.txt.destroy(); entry.zone.destroy();
        const idx = this.lidaActive.indexOf(entry);
        if (idx >= 0) this.lidaActive.splice(idx, 1);
        this._shiftLidaUp();
      }
    });
  }

  _shiftLidaUp() {
    let targetY = this._lidaBaseY();
    this.lidaActive.forEach(entry => {
      const dy = entry.y - targetY;
      if (Math.abs(dy) > 0.5) {
        this.tweens.add({ targets: entry.bg,    y: targetY,              duration: dur(210), ease: 'Power2' });
        this.tweens.add({ targets: entry.label, y: entry.label.y - dy,   duration: dur(210), ease: 'Power2' });
        this.tweens.add({ targets: entry.txt,   y: entry.txt.y   - dy,   duration: dur(210), ease: 'Power2' });
        this.tweens.add({ targets: entry.zone,  y: targetY + entry.ph / 2, duration: dur(210), ease: 'Power2' });
        entry.y = targetY;
      }
      targetY += entry.ph + this._lidaGap();
    });
  }

  // ── ADMIN MODE ─────────────────────────────────────────

  createAdminPanel() {
    // Все координаты — локальные относительно контейнера
    const PAW = 398, PAH = 88;
    const INIT_X = window.__adminPanelPos ? window.__adminPanelPos.x : 812;
    const INIT_Y = window.__adminPanelPos ? window.__adminPanelPos.y : 4;

    const panel = this.add.container(INIT_X, INIT_Y);
    panel.setDepth(50).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x05080f, 0.98);
    bg.fillRect(0, 0, PAW, PAH);
    bg.lineStyle(1, 0xc94f4f);
    bg.strokeRect(0, 0, PAW, PAH);
    // Разделитель между строками
    bg.lineStyle(1, 0x1a0808);
    bg.lineBetween(0, 48, PAW, 48);
    panel.add(bg);

    const TY = 17;

    panel.add(this.add.text(8, TY, '⚙', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px', color: '#c94f4f', resolution: RESOLUTION
    }));

    const makeBtn = (lx, ly, label, onClick) => {
      const t = this.add.text(lx, ly, label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '11px',
        color: '#7a8599',
        resolution: RESOLUTION
      }).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => t.setColor('#e8a838'));
      t.on('pointerout',  () => t.setColor('#7a8599'));
      t.on('pointerdown', onClick);
      panel.add(t);
      return t;
    };

    makeBtn(34,  TY, '[ТАЙМЕР→0]',    () => { if (!this.isEnding) this.timeLeft = 1; });
    makeBtn(140, TY, '[НОЧЬ✓]',       () => { if (!this.isEnding) this.adminSkipNight(); });
    this.adminSpeedLabel = makeBtn(218, TY, '[СКОРОСТЬ: 1x]', () => this.toggleAdminSpeed());

    // Иконка-подсказка что панель можно двигать
    panel.add(this.add.text(PAW - 8, TY, '⠿', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(1, 0));

    // ── СТРОКА 2: переход к ночи ─────────────────────────
    const TY2 = 64;
    this._adminTargetNight = this.night;

    panel.add(this.add.text(8, TY2, 'НОЧЬ:', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#4a5568', resolution: RESOLUTION
    }));

    makeBtn(88, TY2, '◀', () => {
      this._adminTargetNight = this._adminTargetNight > 1
        ? this._adminTargetNight - 1 : 10;
      this.adminNightLabel.setText(String(this._adminTargetNight));
    });

    this.adminNightLabel = this.add.text(108, TY2, String(this._adminTargetNight), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#e8a838', fontStyle: 'bold', resolution: RESOLUTION
    });
    panel.add(this.adminNightLabel);

    makeBtn(124, TY2, '▶', () => {
      this._adminTargetNight = this._adminTargetNight < 10
        ? this._adminTargetNight + 1 : 1;
      this.adminNightLabel.setText(String(this._adminTargetNight));
    });

    makeBtn(148, TY2, '[ПЕРЕЙТИ]', () => {
      if (this.isEnding) return;
      const s = SaveSystem.defaultSave();
      s.current_night = this._adminTargetNight;
      SaveSystem.save(s);
      if (this._adminTargetNight >= 6) {
        const m = MetaProgressionSystem.load();
        if (!m.endings_seen.includes('neutral')) {
          m.endings_seen.push('neutral');
          MetaProgressionSystem.save(m);
        }
      }
      this.scene.start('GameScene', { night: this._adminTargetNight, score: 0 });
    });

    this.adminPanel = panel;
    this._adminPAW = PAW;
    this._adminPAH = PAH;
  }

  setupAdminTrigger() {
    const zone = this.add.zone(20, 700, 40, 40).setInteractive();
    zone.on('pointerdown', () => this.toggleAdminMode());

    this.input.keyboard.on('keydown-F', (e) => {
      if (e.ctrlKey && e.shiftKey) this.toggleAdminMode();
    });

    // Ручной drag панели через события сцены (не через Phaser setDraggable —
    // оно не работает надёжно с интерактивными детьми внутри Container)
    const PAW = this._adminPAW, PAH = this._adminPAH;
    let pending = false, dragging = false;
    let startX = 0, startY = 0, ox = 0, oy = 0;

    this.input.on('pointerdown', (ptr) => {
      if (!this.adminVisible) return;
      const p = this.adminPanel;
      const lx = ptr.x - p.x;
      const ly = ptr.y - p.y;
      if (lx >= 0 && lx <= PAW && ly >= 0 && ly <= PAH) {
        pending = true;
        startX = ptr.x;
        startY = ptr.y;
        ox = p.x - ptr.x;
        oy = p.y - ptr.y;
      }
    });

    this.input.on('pointermove', (ptr) => {
      if (pending && !dragging) {
        if (Math.abs(ptr.x - startX) > 6 || Math.abs(ptr.y - startY) > 6) {
          dragging = true;
          pending = false;
          this.adminPanel.setDepth(60);
        }
      }
      if (dragging) {
        this.adminPanel.x = Phaser.Math.Clamp(ptr.x + ox, 0, 1280 - PAW);
        this.adminPanel.y = Phaser.Math.Clamp(ptr.y + oy, 0, 720 - PAH);
        window.__adminPanelPos = { x: this.adminPanel.x, y: this.adminPanel.y };
      }
    });

    this.input.on('pointerup', () => {
      pending = false;
      if (dragging) {
        dragging = false;
        this.adminPanel.setDepth(50);
      }
    });
  }

  toggleAdminMode() {
    this.adminVisible = !this.adminVisible;
    window.__adminMode = this.adminVisible;
    this.adminPanel.setVisible(this.adminVisible);
    if (this.adminVisible && this.selectedClientIndex >= 0) {
      const client = this.pendingClients[this.selectedClientIndex];
      if (client) this.highlightDreamsForClient(client);
    } else {
      this.clearDreamHints();
    }
  }

  adminSkipNight() {
    if (this.isEnding) return;
    this.clientContainers.forEach((cc, i) => {
      if (!cc || !cc.active) return;
      const client = this.pendingClients[i];
      if (!client) return;
      this.nightLog.push({
        clientName:   client.name,
        dreamName:    '(ADMIN)',
        result:       'excellent',
        score:        30,
        bestDreamName: null
      });
      this.stats.total++;
      this.stats.excellent++;
      this.totalScore += MatchingEngine.pointsForResult('excellent');
      cc.destroy();
      this.clientContainers[i] = null;
    });
    this.scoreText.setText(t('hud_score', { n: this.totalScore }));
    this.endNight();
  }

  toggleAdminSpeed() {
    const speeds = [1, 2, 5];
    const idx = speeds.indexOf(this.adminSpeedMult);
    this.adminSpeedMult = speeds[(idx + 1) % speeds.length];
    if (this.adminSpeedLabel) {
      this.adminSpeedLabel.setText(`[СКОРОСТЬ: ${this.adminSpeedMult}x]`);
    }
  }

  // ── TOOL ITEMS (bell + ashtray) ────────────────────────

  createToolItems() {
    // Blocker: поглощает клики в зоне нижней панели, не пропуская их к карточкам снов.
    // Создаётся ДО хит-зон инструментов — Phaser отдаёт приоритет последним добавленным,
    // поэтому bell/ashtray-зоны, добавленные позже, перехватят события первыми.
    this.add.zone(640, 660, 1280, 120).setInteractive();

    const BELL_X = 34, BELL_Y = 683;
    const ASH_X  = 1246, ASH_Y = 683;
    const bellW  = 38, ashW = 34;

    // Bell — base image
    if (this.textures.exists('bell')) {
      this._bellBase = this.add.image(BELL_X, BELL_Y, 'bell');
      this._bellBase.setDisplaySize(bellW, bellW * this._bellBase.height / this._bellBase.width);
    } else { this._bellBase = null; }

    // Bell — light overlay
    if (this.textures.exists('bell_light')) {
      this._bellLight = this.add.image(BELL_X, BELL_Y, 'bell_light');
      if (this._bellBase) this._bellLight.setDisplaySize(this._bellBase.displayWidth, this._bellBase.displayHeight);
      this._bellLight.setAlpha(0);
    } else { this._bellLight = null; }

    // Bell — charge dots
    this._bellChargeText = this.add.text(BELL_X, BELL_Y + 24, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '9px', color: '#e8a838', resolution: RESOLUTION
    }).setOrigin(0.5, 0).setDepth(10);
    this._updateBellUI();

    // Bell — hit zone
    const bellZone = this.add.zone(BELL_X, BELL_Y, 54, 54).setInteractive({ useHandCursor: true });
    bellZone.on('pointerover', () => {
      if (this._bellLight) this.tweens.add({ targets: this._bellLight, alpha: 1, duration: dur(100) });
    });
    bellZone.on('pointerout', () => {
      if (this._bellLight) this.tweens.add({ targets: this._bellLight, alpha: 0, duration: dur(100) });
    });
    bellZone.on('pointerdown', () => this.useBellHint());

    // Ashtray — base image
    if (this.textures.exists('ashtray')) {
      this._ashBase = this.add.image(ASH_X, ASH_Y, 'ashtray');
      this._ashBase.setDisplaySize(ashW, ashW * this._ashBase.height / this._ashBase.width);
    } else { this._ashBase = null; }

    // Ashtray — light overlay
    if (this.textures.exists('ashtray_light')) {
      this._ashLight = this.add.image(ASH_X, ASH_Y, 'ashtray_light');
      if (this._ashBase) this._ashLight.setDisplaySize(this._ashBase.displayWidth, this._ashBase.displayHeight);
      this._ashLight.setAlpha(0);
    } else { this._ashLight = null; }

    // Ashtray — charge dots
    this._ashChargeText = this.add.text(ASH_X, ASH_Y + 24, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '9px', color: '#e8a838', resolution: RESOLUTION
    }).setOrigin(0.5, 0).setDepth(10);

    // Ashtray — cooldown bar
    this._ashCooldownBg   = this.add.graphics().setDepth(10);
    this._ashCooldownFill = this.add.graphics().setDepth(10);
    this._drawAshCooldown(1);
    this._updateAshUI();

    // Ashtray — hit zone
    const ashZone = this.add.zone(ASH_X, ASH_Y, 54, 54).setInteractive({ useHandCursor: true });
    ashZone.on('pointerover', () => {
      if (this._ashLight) this.tweens.add({ targets: this._ashLight, alpha: 1, duration: dur(100) });
    });
    ashZone.on('pointerout', () => {
      if (this._ashLight) this.tweens.add({ targets: this._ashLight, alpha: 0, duration: dur(100) });
    });
    ashZone.on('pointerdown', () => this.useAshtraySlowdown());
  }

  _updateBellUI() {
    const dots = Array(3).fill(0).map((_, i) => i < this.hintCharges ? '♦' : '·').join(' ');
    this._bellChargeText.setText(dots);
  }

  _updateAshUI() {
    const dots = Array(2).fill(0).map((_, i) => i < this.slowCharges ? '♦' : '·').join(' ');
    this._ashChargeText.setText(dots);
  }

  _drawAshCooldown(fraction) {
    const BAR_W = 38, BAR_H = 3;
    const bx = 1246 - BAR_W / 2, by = 683 + 30;
    this._ashCooldownBg.clear();
    this._ashCooldownBg.fillStyle(0x1a2233);
    this._ashCooldownBg.fillRect(bx, by, BAR_W, BAR_H);
    this._ashCooldownFill.clear();
    if (fraction > 0) {
      this._ashCooldownFill.fillStyle(fraction < 1 ? 0x4a6080 : 0xe8a838);
      this._ashCooldownFill.fillRect(bx, by, BAR_W * fraction, BAR_H);
    }
  }

  useBellHint() {
    if (this.isEnding) return;
    if (this.hintCharges <= 0) {
      const phrases = [t('bell_empty_1'), t('bell_empty_2'), t('bell_empty_3')];
      this._showToolGlitch(this._bellBase, this._bellLight);
      this._showToolPhrase(34, 660, Phaser.Utils.Array.GetRandom(phrases));
      return;
    }
    if (this.selectedClientIndex < 0) {
      this._showToolPhrase(34, 660, t('bell_no_client'));
      return;
    }
    this.hintCharges--;
    this._updateBellUI();
    const client = this.pendingClients[this.selectedClientIndex];
    if (client) this.highlightDreamsForClient(client);
  }

  useAshtraySlowdown() {
    if (this.isEnding) return;
    if (this.slowCharges <= 0 || this.slowCooldownLeft > 0 || this.slowActive) {
      const phrases = [t('ash_empty_1'), t('ash_empty_2'), t('ash_empty_3')];
      this._showToolGlitch(this._ashBase, this._ashLight);
      this._showToolPhrase(1246, 660, Phaser.Utils.Array.GetRandom(phrases));
      return;
    }
    this.slowCharges--;
    this._updateAshUI();
    this.slowActive = true;
    this.slowDurationLeft = 8;
    this.adminSpeedMult = 0.25;
    if (this.timerText) this.timerText.setColor('#80c4e8');
    this._drawAshCooldown(0);
  }

  _tickSlowdown() {
    if (this.slowActive) {
      this.slowDurationLeft--;
      if (this.slowDurationLeft <= 0) {
        this.slowActive = false;
        this.adminSpeedMult = 1;
        if (this.timerText) this.timerText.setColor('#d4cfc8');
        this.slowCooldownLeft = 25;
      }
    } else if (this.slowCooldownLeft > 0) {
      this.slowCooldownLeft--;
      const fraction = 1 - this.slowCooldownLeft / 25;
      this._drawAshCooldown(fraction);
    }
  }

  _showToolGlitch(baseImg, lightImg) {
    if (!baseImg) return;
    const ox = baseImg.x;
    const targets = [baseImg, lightImg].filter(Boolean);
    this.tweens.add({
      targets,
      x: ox + 4, duration: dur(45), yoyo: true, repeat: 3,
      onComplete: () => targets.forEach(t => { t.x = ox; })
    });
    baseImg.setTint(0xff4444);
    this.time.delayedCall(dur(280), () => { if (baseImg.active) baseImg.clearTint(); });
  }

  _showToolPhrase(x, y, text) {
    const t = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: fs(11), color: '#7a8599',
      stroke: '#000000', strokeThickness: 2,
      resolution: RESOLUTION
    }).setOrigin(0.5, 1).setDepth(30).setAlpha(0);
    this.tweens.add({
      targets: t, alpha: 1, y: y - 12, duration: dur(180),
      onComplete: () => {
        this.tweens.add({
          targets: t, alpha: 0, y: y - 34, duration: dur(700),
          delay: dur(500),
          onComplete: () => { if (t.active) t.destroy(); }
        });
      }
    });
  }

  // ── DREAM SELECTION ────────────────────────────────────

  buildAvailableDreams(clients, allDreams, maxSlots = 10) {
    // special_control-сны: с ночи 6, после нейтральной концовки и если протокол не убран
    const _meta = MetaProgressionSystem.load();
    const showSpecial = this.night >= 6
      && !this._controlPermanentlyRefused
      && (_meta.endings_seen.includes('neutral') || this.adminVisible);
    const dreamsForNight = showSpecial
      ? allDreams
      : allDreams.filter(d => !d.special_control);

    const nonBuggy = dreamsForNight.filter(d => !d.buggy);
    const guaranteed = new Set();

    // Особый сон всегда присутствует на полке начиная с ночи 6
    if (showSpecial) {
      const specialDream = dreamsForNight.find(d => d.special_control);
      if (specialDream) guaranteed.add(specialDream);
    }

    for (const client of clients) {
      let topEx = null, topExScore = -Infinity;
      let topOk = null, topOkScore = -Infinity;

      for (const dream of nonBuggy) {
        const s = MatchingEngine.calculate(client, dream);
        const r = MatchingEngine.result(s);
        if (r === 'excellent' && s > topExScore) { topExScore = s; topEx = dream; }
        if (r === 'ok'        && s > topOkScore) { topOkScore = s; topOk = dream; }
      }

      if (topEx) guaranteed.add(topEx);
      if (topOk) guaranteed.add(topOk);
    }

    const pool = [...guaranteed];
    const extras = Phaser.Utils.Array.Shuffle(dreamsForNight.filter(d => !guaranteed.has(d)));
    for (const d of extras) {
      if (pool.length >= maxSlots) break;
      pool.push(d);
    }

    // Always even count so cards fill both columns cleanly
    if (pool.length % 2 !== 0) {
      const extra = extras.find(d => !pool.includes(d));
      if (extra) {
        pool.push(extra);
      } else {
        const lastIdx = pool.length - 1;
        if (!guaranteed.has(pool[lastIdx])) pool.pop();
      }
    }

    return Phaser.Utils.Array.Shuffle(pool);
  }
}
