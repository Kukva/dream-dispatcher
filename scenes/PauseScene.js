class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.callerScene = data.from || 'GameScene';
  }

  create() {
    const W = 1280, H = 720;

    // Полупрозрачный оверлей
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117, 0.88);

    const border = this.add.graphics();
    border.lineStyle(2, 0x2e4057, 0.6);
    border.strokeRect(W / 2 - 200, 162, 400, 388);
    border.fillStyle(0x1a2233, 0.95);
    border.fillRect(W / 2 - 200, 162, 400, 388);

    this.add.text(W / 2, 210, t('pause_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '40px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.makeButton(W / 2, 285, t('pause_resume'),    '#d4cfc8', '#e8a838', () => this.resume());
    this.makeButton(W / 2, 345, t('btn_achievements'), '#d4cfc8', '#e8a838', () => this.openAchievements());
    this.makeButton(W / 2, 405, t('btn_settings'),     '#d4cfc8', '#e8a838', () => this.openSettings());
    this.makeButton(W / 2, 465, t('pause_exit'),       '#d4cfc8', '#e8a838', () => this.showConfirm());

    // Группа подтверждения (скрыта по умолчанию)
    this.confirmGroup = this.add.container(W / 2, H / 2 + 80).setVisible(false);

    const cfBg = this.add.graphics();
    cfBg.fillStyle(0x0d1117, 0.97);
    cfBg.fillRect(-280, -80, 560, 160);
    cfBg.lineStyle(2, 0xc94f4f);
    cfBg.strokeRect(-280, -80, 560, 160);

    const cfText = this.add.text(0, -45, t('pause_confirm'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '17px',
      color: '#d4cfc8',
      align: 'center',
      lineSpacing: 6,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const yesBtn = this.add.text(-80, 30, t('btn_yes'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#c94f4f',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    yesBtn.on('pointerover', () => yesBtn.setColor('#ffffff'));
    yesBtn.on('pointerout', () => yesBtn.setColor('#c94f4f'));
    yesBtn.on('pointerdown', () => this.quit());

    const noBtn = this.add.text(80, 30, t('btn_no'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    noBtn.on('pointerover', () => noBtn.setColor('#d4cfc8'));
    noBtn.on('pointerout', () => noBtn.setColor('#7a8599'));
    noBtn.on('pointerdown', () => this.confirmGroup.setVisible(false));

    this.confirmGroup.add([cfBg, cfText, yesBtn, noBtn]);

    // ESC снова закрывает паузу
    this.input.keyboard.on('keydown-ESC', () => this.resume());
  }

  makeButton(x, y, label, color, hoverColor, callback) {
    const btnW = 300, half = btnW / 2;
    const style = { fontFamily: "'IBM Plex Mono', monospace", fontSize: '24px', color, resolution: RESOLUTION };

    const lBrace = this.add.text(x - half + 6, y, '[', { ...style }).setOrigin(0, 0.5);
    const rBrace = this.add.text(x + half - 6, y, ']', { ...style }).setOrigin(1, 0.5);
    const lbl    = this.add.text(x, y, label, { ...style }).setOrigin(0.5, 0.5);

    const zone = this.add.zone(x, y, btnW, 40).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { lBrace.setColor(hoverColor); rBrace.setColor(hoverColor); lbl.setColor(hoverColor); });
    zone.on('pointerout',  () => { lBrace.setColor(color); rBrace.setColor(color); lbl.setColor(color); });
    zone.on('pointerdown', callback);
  }

  resume() {
    if (this.scene.isSleeping(this.callerScene)) {
      this.scene.wake(this.callerScene);
    } else {
      this.scene.resume(this.callerScene);
    }
    this.scene.stop('PauseScene');
  }

  openAchievements() {
    if (this._achOpen) return;
    this._achOpen = true;
    this.scene.launch('AchievementsScene', { from: 'PauseScene' });
    this.scene.bringToTop('AchievementsScene');
  }

  openSettings() {
    this.scene.stop('PauseScene');
    this.scene.launch('SettingsScene', { from: 'PauseScene' });
  }

  showConfirm() {
    this.confirmGroup.setVisible(true);
  }

  quit() {
    this.scene.stop('PauseScene');
    this.scene.stop(this.callerScene);
    this.scene.start('MainMenuScene');
  }
}
