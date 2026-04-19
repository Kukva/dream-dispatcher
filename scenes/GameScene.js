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
    this.adminSpeedMult = 1;
    this.adminVisible = window.__adminMode || false;
  }

  create() {
    const allClients = this.cache.json.get('clients');
    const allDreams = this.cache.json.get('dreams');

    let nightClients = allClients.filter(c => c.appears_on_nights.includes(this.night));
    if (nightClients.length === 0) {
      nightClients = Phaser.Utils.Array.Shuffle([...allClients]).slice(0, 4);
    }
    this.pendingClients = nightClients.slice(0, 5);
    this.availableDreams = this.buildAvailableDreams(this.pendingClients, allDreams);

    this.createBackground();
    this.createHUD();
    this.createClientCards();
    this.createDreamCards();
    this.createBottomPanel();
    this.setupDragHandlers();
    this.setupESC();
    this.createAdminPanel();
    this.adminPanel.setVisible(this.adminVisible);
    this.setupAdminTrigger();
    this.startNightTimer();

    this.cameras.main.fadeIn(400);
  }

  // ── LAYOUT ─────────────────────────────────────────────

  createBackground() {
    this.add.rectangle(640, 360, 1280, 720, 0x0d1117);
    const gfx = this.add.graphics();
    gfx.lineStyle(1, 0x2e4057, 0.5);
    gfx.lineBetween(460, 60, 460, 600);
    gfx.lineBetween(0, 600, 1280, 600);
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
    pauseBtn.on('pointerdown', () => { if (!this.isEnding) { this.scene.launch('PauseScene'); this.scene.pause(); } });

    this.add.text(82, 30, `НОЧЬ ${this.night}`, {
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

    this.scoreText = this.add.text(1260, 30, `ОЧКИ: ${this.totalScore}`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#d4cfc8',
      resolution: RESOLUTION
    }).setOrigin(1, 0.5);

    this.add.text(16, 63, 'ОЧЕРЕДЬ КЛИЕНТОВ', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px',
      color: '#2e4057',
      letterSpacing: 2,
      resolution: RESOLUTION
    });
    this.add.text(476, 63, 'СКЛАД СНОВ', {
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

    const ageLabel = this.add.text(-w / 2 + 12, -h / 2 + 30, `${client.age} лет`, {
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
      const vipLabel = this.add.text(w / 2 - 10, -h / 2 + 10, 'VIP', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(11),
        color: '#e8a838',
        fontStyle: 'bold',
        resolution: RESOLUTION
      }).setOrigin(1, 0);
      container.add(vipLabel);
    }

    if (client.personal_timer) {
      const timerLabel = this.add.text(w / 2 - 10, -h / 2 + 27, `⏱ ${client.personal_timer}с`, {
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

    this.availableDreams.forEach((dream, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = col === 0 ? COL0_CX : COL1_CX;
      const cy = SY + row * (DH + ROW_GAP) + DH / 2;

      const container = this.buildDreamCard(cx, cy, DW, DH, dream);
      container.__origX = cx;
      container.__origY = cy;
      container.__dreamData = dream;
      this.dreamContainers.push(container);

      container.on('pointerdown', () => this.onDreamClick(container));
      container.on('pointerover', () => this.drawCardBg(container.__bg, DW, DH, false, true));
      container.on('pointerout', () => this.drawCardBg(container.__bg, DW, DH, false, false));
    });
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
      const bugLabel = this.add.text(-w / 2 + 12, h / 2 - 18, '⚠ ГЛЮЧНЫЙ', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: fs(10),
        color: '#c94f4f',
        resolution: RESOLUTION
      });
      container.add(bugLabel);
    } else if (dream.special_control) {
      const specLabel = this.add.text(-w / 2 + 12, h / 2 - 18, '★ ОСОБЫЙ', {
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
    });

    this.input.on('drag', (pointer, obj, dragX, dragY) => {
      obj.x = dragX;
      obj.y = dragY;
    });

    this.input.on('dragend', (pointer, obj) => {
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
      this.scene.launch('PauseScene');
      this.scene.pause();
    });
  }

  // ── ASSIGNMENT LOGIC ───────────────────────────────────

  performAssignment(clientIndex, dreamContainer) {
    if (this.isEnding) return;

    const client = this.pendingClients[clientIndex];
    const dream = dreamContainer.__dreamData;
    if (!client || !dream) return;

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

    this.stats.total++;
    this.stats[result]++;
    this.totalScore += points;
    this.scoreText.setText(`ОЧКИ: ${this.totalScore}`);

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
    const label = this.add.text(x, y - 10, MatchingEngine.labelForResult(result), {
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
    const panelGfx = this.add.graphics();
    panelGfx.fillStyle(0x0e1926);
    panelGfx.fillRect(0, 600, 1280, 120);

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

    this.add.text(640, 710, 'клик по клиенту → выбрать  |  клик по сну → назначить  |  перетащить сон на клиента  |  ESC — пауза', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px',
      color: '#1e3050',
      resolution: RESOLUTION
    }).setOrigin(0.5, 1);
  }

  updateBottomPanel(client) {
    this.btName.setText(`${client.name}, ${client.age} лет`);
    this.btDesc.setText(client.description);
    this.btPreferred.setText(`Желает: ${client.tags_preferred.join(', ')}`);
    this.btForbidden.setText(`Запрет:  ${client.tags_forbidden.join(', ')}`);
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
    if (this.timeLeft <= 0) this.endNight();
  }

  updateTimerDisplay() {
    const m = Math.floor(this.timeLeft / 60);
    const s = this.timeLeft % 60;
    this.timerText.setText(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    this.timerText.setColor(this.timeLeft < 20 ? '#c94f4f' : '#d4cfc8');
    this.drawTimerBar(this.timeLeft / this.nightDuration);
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
    SaveSystem.save({
      current_night: this.night + 1,
      total_score: this.totalScore,
      penalty_count: (existingSave.penalty_count || 0) + this.stats.fail,
      narrative_flags: existingSave.narrative_flags || SaveSystem.defaultSave().narrative_flags
    });

    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('NightSummaryScene', {
        night:    this.night,
        score:    this.totalScore,
        stats:    { ...this.stats },
        nightLog: [...this.nightLog]
      });
    });
  }

  triggerGameOver(reason = 'penalties') {
    if (this.isEnding) return;
    this.isEnding = true;
    if (this.nightTimer) { this.nightTimer.remove(); this.nightTimer = null; }
    this._addUnservedToLog();

    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameOverScene', {
        night:    this.night,
        score:    this.totalScore,
        nightLog: [...this.nightLog],
        reason,
        stats:    { ...this.stats }
      });
    });
  }

  // ── ADMIN MODE ─────────────────────────────────────────

  createAdminPanel() {
    // Все координаты — локальные относительно контейнера
    const PAW = 398, PAH = 52;
    const INIT_X = 812, INIT_Y = 4;

    const panel = this.add.container(INIT_X, INIT_Y);
    panel.setDepth(50).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x05080f, 0.98);
    bg.fillRect(0, 0, PAW, PAH);
    bg.lineStyle(1, 0xc94f4f);
    bg.strokeRect(0, 0, PAW, PAH);
    panel.add(bg);

    const TY = 17;

    panel.add(this.add.text(8, TY, '⚙', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px', color: '#c94f4f', resolution: RESOLUTION
    }));

    const makeBtn = (lx, label, onClick) => {
      const t = this.add.text(lx, TY, label, {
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

    makeBtn(34,  '[ТАЙМЕР→0]',    () => { if (!this.isEnding) this.timeLeft = 1; });
    makeBtn(140, '[НОЧЬ✓]',       () => { if (!this.isEnding) this.adminSkipNight(); });
    this.adminSpeedLabel = makeBtn(218, '[СКОРОСТЬ: 1x]', () => this.toggleAdminSpeed());

    // Иконка-подсказка что панель можно двигать
    panel.add(this.add.text(PAW - 8, TY, '⠿', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px', color: '#2e4057', resolution: RESOLUTION
    }).setOrigin(1, 0));

    this.adminPanel = panel;
    this._adminPAW = PAW;
    this._adminPAH = PAH;
  }

  setupAdminTrigger() {
    const zone = this.add.zone(20, 700, 40, 40).setInteractive();
    zone.on('pointerdown', () => this.toggleAdminMode());

    this.input.keyboard.on('keydown-D', (e) => {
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
    this.scoreText.setText(`ОЧКИ: ${this.totalScore}`);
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

  // ── DREAM SELECTION ────────────────────────────────────

  buildAvailableDreams(clients, allDreams, maxSlots = 6) {
    const nonBuggy = allDreams.filter(d => !d.buggy);
    const guaranteed = new Set();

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
    const extras = Phaser.Utils.Array.Shuffle(allDreams.filter(d => !guaranteed.has(d)));
    for (const d of extras) {
      if (pool.length >= maxSlots) break;
      pool.push(d);
    }

    return Phaser.Utils.Array.Shuffle(pool);
  }
}
