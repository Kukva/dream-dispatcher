class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    const cx = 640, cy = 360;

    this.add.text(cx, cy - 60, 'DREAM DISPATCHER', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '32px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    const barBg = this.add.graphics();
    barBg.fillStyle(0x1a2233);
    barBg.fillRect(cx - 200, cy - 12, 400, 24);
    barBg.lineStyle(1, 0x2e4057);
    barBg.strokeRect(cx - 200, cy - 12, 400, 24);

    const bar = this.add.graphics();

    const loadText = this.add.text(cx, cy + 24, 'загрузка...', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.load.on('progress', value => {
      bar.clear();
      bar.fillStyle(0xe8a838);
      bar.fillRect(cx - 198, cy - 10, 396 * value, 20);
    });

    this.load.on('complete', () => {
      loadText.setText('готово');
    });

    this.load.json('clients',           'data/clients.json');
    this.load.json('dreams',            'data/dreams.json');
    this.load.json('dialogues',         'data/dialogues.json');
    this.load.json('lida_quips',        'data/lida_quips.json');
    this.load.json('achievements',    'data/achievements.json');
    this.load.json('archive_notes',   'data/archive_notes.json');
  }

  create() {
    MetaProgressionSystem.init(this.cache.json.get('achievements') || []);
    document.fonts.ready.then(() => {
      this.cameras.main.fadeOut(200);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });
  }
}
