class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.night = data.night || 1;
    this.score = data.score || 0;
  }

  create() {
    const W = 1280, H = 720;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const accentGfx = this.add.graphics();
    accentGfx.fillStyle(0xc94f4f);
    accentGfx.fillRect(0, 0, W, 4);

    this.add.text(W / 2, 110, 'СМЕНА ЗАВЕРШЕНА', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '52px',
      color: '#c94f4f',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 165, 'досрочно', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#3a4a5e',
      letterSpacing: 6,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const portGfx = this.add.graphics();
    portGfx.fillStyle(0x1a2233);
    portGfx.fillRect(W / 2 - 360, 210, 120, 160);
    portGfx.lineStyle(2, 0x2e4057);
    portGfx.strokeRect(W / 2 - 360, 210, 120, 160);
    const pGfx = this.add.graphics();
    pGfx.fillStyle(0x2e4057);
    pGfx.fillCircle(W / 2 - 300, 255, 25);
    pGfx.fillRect(W / 2 - 325, 285, 50, 70);

    this.add.text(W / 2 - 300, 378, 'Рина', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const dialogues = this.cache.json.get('dialogues');
    const lines = dialogues['game_over'] || [];
    const quoteText = lines.map(l => l.text).join('\n\n');
    this.add.text(W / 2 - 200, 230, quoteText, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '17px',
      color: '#7a8599',
      wordWrap: { width: 560 },
      lineSpacing: 8,
      resolution: RESOLUTION
    });

    const scoreBox = this.add.graphics();
    scoreBox.fillStyle(0x1a2233);
    scoreBox.fillRect(W / 2 - 160, 420, 320, 80);
    scoreBox.lineStyle(2, 0x2e4057);
    scoreBox.strokeRect(W / 2 - 160, 420, 320, 80);

    this.add.text(W / 2, 438, `Ночь: ${this.night}`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '16px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 460, `Итоговый счёт: ${this.score}`, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '20px',
      color: '#e8a838',
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.makeButton(W / 2 - 120, 560, '[ ЗАНОВО ]', '#e8a838', '#ffffff', () => {
      SaveSystem.clear();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('DialogueScene', { key: 'intro', next: 'GameScene', nextData: { night: 1, score: 0 } });
      });
    });

    this.makeButton(W / 2 + 120, 560, '[ МЕНЮ ]', '#7a8599', '#d4cfc8', () => {
      SaveSystem.clear();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });

    this.cameras.main.fadeIn(400);
  }

  makeButton(x, y, text, color, hoverColor, callback) {
    const btn = this.add.text(x, y, text, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '24px',
      color: color,
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor(hoverColor));
    btn.on('pointerout', () => btn.setColor(color));
    btn.on('pointerdown', callback);
    return btn;
  }
}
