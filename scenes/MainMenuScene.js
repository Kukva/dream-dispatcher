class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    const W = 1280, H = 720;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    // Decorative lines
    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 160, W, 160);
    deco.lineBetween(0, 560, W, 560);

    // Title
    this.add.text(W / 2, 100, 'DREAM DISPATCHER', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '64px',
      color: '#e8a838'
    }).setOrigin(0.5);

    this.add.text(W / 2, 135, 'Диспетчер сновидений', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#7a8599',
      letterSpacing: 4
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(W / 2, 300, 'Каждую ночь — новые клиенты.\nКаждый сон — ответственность.', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px',
      color: '#4a5568',
      align: 'center',
      lineSpacing: 8
    }).setOrigin(0.5);

    // New Game button
    this.makeButton(W / 2, 420, '[ НОВАЯ ИГРА ]', '#e8a838', '#ffffff', () => {
      SaveSystem.clear();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('DialogueScene', {
          key: 'intro',
          next: 'GameScene',
          nextData: { night: 1, score: 0 }
        });
      });
    });

    // Continue button
    const hasSave = SaveSystem.exists();
    const continueColor = hasSave ? '#d4cfc8' : '#2e4057';
    const continueHover = hasSave ? '#e8a838' : '#2e4057';
    this.makeButton(W / 2, 490, '[ ПРОДОЛЖИТЬ ]', continueColor, continueHover, () => {
      if (!hasSave) return;
      const save = SaveSystem.load();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameScene', {
          night: save.current_night,
          score: save.total_score
        });
      });
    });

    this.add.text(W / 2, 620, 'мышь: клик для выбора / перетащить сон на клиента', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#2e4057'
    }).setOrigin(0.5);

    this.cameras.main.fadeIn(400);
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '26px',
      color: color
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout', () => btn.setColor(color));
    btn.on('pointerdown', callback);
    return btn;
  }
}
