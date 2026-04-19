class NightSummaryScene extends Phaser.Scene {
  constructor() {
    super('NightSummaryScene');
  }

  init(data) {
    this.night = data.night || 1;
    this.score = data.score || 0;
    this.stats = data.stats || { total: 0, excellent: 0, ok: 0, fail: 0 };
  }

  create() {
    const W = 1280, H = 720;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 150, W, 150);
    deco.lineBetween(0, 630, W, 630);

    this.add.text(W / 2, 90, `НОЧЬ ${this.night} — ИТОГИ`, {
      fontFamily: "'Special Elite', cursive",
      fontSize: '46px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const rating = this.getRating();
    const ratingColor = this.getRatingColor(rating);

    const rBox = this.add.graphics();
    rBox.fillStyle(0x1a2233);
    rBox.fillRect(W / 2 - 60, 168, 120, 80);
    rBox.lineStyle(2, ratingColor);
    rBox.strokeRect(W / 2 - 60, 168, 120, 80);

    const ratingText = this.add.text(W / 2, 208, rating, {
      fontFamily: "'Special Elite', cursive",
      fontSize: '52px',
      color: ratingColor,
      resolution: RESOLUTION
    }).setOrigin(0.5).setAlpha(0).setScale(0);

    this.tweens.add({
      targets: ratingText,
      alpha: 1,
      scaleX: { from: 0, to: 1.2 },
      scaleY: { from: 0, to: 1.2 },
      duration: 250,
      ease: 'Back.Out',
      onComplete: () => {
        this.tweens.add({ targets: ratingText, scaleX: 1, scaleY: 1, duration: 150 });
      }
    });

    const total = this.stats.total;
    const excellentPct = total > 0 ? Math.round(this.stats.excellent / total * 100) : 0;

    const rows = [
      { label: 'Клиентов обслужено', value: String(total) },
      { label: 'Отлично',            value: `${this.stats.excellent}  (${excellentPct}%)`, color: '#4caf82' },
      { label: 'Неплохо',            value: String(this.stats.ok),                         color: '#d4cfc8' },
      { label: 'Провалы',            value: String(this.stats.fail),                       color: '#c94f4f' },
      { label: 'Итого очков',        value: String(this.score),                            color: '#e8a838' }
    ];

    rows.forEach((row, i) => {
      const y = 280 + i * 48;
      this.add.text(W / 2 - 220, y, row.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '20px',
        color: '#7a8599',
        resolution: RESOLUTION
      });
      this.add.text(W / 2 + 220, y, row.value, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '20px',
        color: row.color || '#d4cfc8',
        fontStyle: 'bold',
        resolution: RESOLUTION
      }).setOrigin(1, 0);

      const lineGfx = this.add.graphics();
      lineGfx.lineStyle(1, 0x1e2d3e);
      lineGfx.lineBetween(W / 2 - 220, y + 28, W / 2 + 220, y + 28);
    });

    this.makeButton(W / 2, 556, '[ СЛЕДУЮЩАЯ НОЧЬ ]', '#e8a838', '#ffffff', () => {
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameScene', { night: this.night + 1, score: this.score });
      });
    });

    this.makeButton(W / 2, 604, '[ ГЛАВНОЕ МЕНЮ ]', '#7a8599', '#d4cfc8', () => {
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });

    this.cameras.main.fadeIn(400);
  }

  getRating() {
    const total = this.stats.total;
    if (total === 0) return 'D';
    const ratio = this.stats.excellent / total;
    if (ratio >= 0.9) return 'S';
    if (ratio >= 0.7) return 'A';
    if (ratio >= 0.5) return 'B';
    if (ratio >= 0.3) return 'C';
    return 'D';
  }

  getRatingColor(rating) {
    const map = { S: '#e8a838', A: '#4caf82', B: '#d4cfc8', C: '#7a8599', D: '#c94f4f' };
    return map[rating] || '#d4cfc8';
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
