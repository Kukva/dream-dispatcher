class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    const W = 1280, H = 720;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 160, W, 160);
    deco.lineBetween(0, 580, W, 580);

    this.add.text(W / 2, 100, 'DREAM DISPATCHER', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '64px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 135, 'Диспетчер сновидений', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#7a8599',
      letterSpacing: 4,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // Весь контентный блок (описание + 4 кнопки) центрируется между линиями y=160 и y=580
    const LINE_TOP = 160, LINE_BOT = 580;
    const DESC_H = 46, BTN_GAP = 30, BTN_STEP = 62, HALF_BTN = 20;
    const hasSave = SaveSystem.exists();
    const buttons = [
      { label: 'НОВАЯ ИГРА',  color: '#e8a838', hover: '#ffffff', cb: () => {
        SaveSystem.clear();
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('DialogueScene', { key: 'intro', next: 'GameScene', nextData: { night: 1, score: 0 } });
        });
      }},
      { label: 'ПРОДОЛЖИТЬ', color: hasSave ? '#d4cfc8' : '#2e4057', hover: hasSave ? '#e8a838' : '#2e4057', cb: () => {
        if (!hasSave) return;
        const save = SaveSystem.load();
        this.cameras.main.fadeOut(300);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('GameScene', { night: save.current_night, score: save.total_score });
        });
      }},
      { label: 'ДОСТИЖЕНИЯ', color: '#7a8599', hover: '#d4cfc8', cb: () => {
        this.input.enabled = false;
        this.scene.launch('AchievementsScene', { from: 'MainMenuScene' });
      }},
      { label: 'НАСТРОЙКИ',  color: '#7a8599', hover: '#d4cfc8', cb: () => {
        this.input.enabled = false;
        this.scene.launch('SettingsScene', { from: 'MainMenuScene' });
      }},
      { label: 'ОБ ИГРЕ',    color: '#7a8599', hover: '#d4cfc8', cb: () => {
        this.input.enabled = false;
        this.scene.launch('AboutScene', { from: 'MainMenuScene' });
      }}
    ];
    const totalH  = DESC_H + BTN_GAP + (buttons.length - 1) * BTN_STEP + HALF_BTN * 2;
    const blockTop = Math.round((LINE_TOP + LINE_BOT - totalH) / 2);
    const descY    = blockTop + DESC_H / 2;
    const btn1Y    = blockTop + DESC_H + BTN_GAP + HALF_BTN;

    this.add.text(W / 2, descY, 'Каждую ночь — новые клиенты.\nКаждый сон — ответственность.', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px',
      color: '#4a5568',
      align: 'center',
      lineSpacing: 8,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    buttons.forEach((btn, i) => {
      this.makeButton(W / 2, Math.round(btn1Y + BTN_STEP * i), btn.label, btn.color, btn.hover, btn.cb);
    });

    this.add.text(W / 2, 650, 'мышь: клик для выбора / перетащить сон на клиента', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#2e4057',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.cameras.main.fadeIn(400);
  }

  makeButton(x, y, label, color, hoverColor, callback) {
    const btnW = 320, half = btnW / 2;
    const style = { fontFamily: "'IBM Plex Mono', monospace", fontSize: '26px', color, resolution: RESOLUTION };

    const lBrace = this.add.text(x - half + 6, y, '[', { ...style }).setOrigin(0, 0.5);
    const rBrace = this.add.text(x + half - 6, y, ']', { ...style }).setOrigin(1, 0.5);
    const lbl    = this.add.text(x, y, label, { ...style }).setOrigin(0.5, 0.5);

    const zone = this.add.zone(x, y, btnW, 40).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { lBrace.setColor(hoverColor); rBrace.setColor(hoverColor); lbl.setColor(hoverColor); });
    zone.on('pointerout',  () => { lBrace.setColor(color); rBrace.setColor(color); lbl.setColor(color); });
    zone.on('pointerdown', callback);
  }
}
