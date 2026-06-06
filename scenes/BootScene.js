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

    const loadText = this.add.text(cx, cy + 24, t('boot_loading'), {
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
      loadText.setText(t('boot_done'));
    });

    this.load.json('clients',           'data/clients.json');
    this.load.json('dreams',            'data/dreams.json');
    this.load.json('dialogues',         'data/dialogues.json');
    this.load.json('lida_quips',        'data/lida_quips.json');
    this.load.json('achievements',    'data/achievements.json');
    this.load.json('archive_notes',   'data/archive_notes.json');

    this.load.image('portrait_rina',  'assets/portraits/rina_fon.png');
    this.load.image('wall_new',       'assets/backgrounds/wall_new.png');
    this.load.image('bureau_bg',      'assets/backgrounds/bureau_bg.png');

    // RoomScene assets
    this.load.image('wall_old',       'assets/backgrounds/wall_old.png');
    this.load.image('table_fon',       'assets/backgrounds/table_fon.png');
    this.load.image('table_fon_hover', 'assets/backgrounds/table_fon_hover.png');
    this.load.image('table_in',        'assets/backgrounds/table_in.png');
    this.load.image('table_inner',    'assets/backgrounds/table_inner.png');
    this.load.image('book',           'assets/backgrounds/book.png');
    this.load.image('book_light',     'assets/backgrounds/book_light.png');
    this.load.image('bell',           'assets/backgrounds/bell.png');
    this.load.image('bell_light',     'assets/backgrounds/bell_light.png');
    this.load.image('phone',          'assets/backgrounds/phone.png');
    this.load.image('phone_light',    'assets/backgrounds/phone_light.png');
    this.load.image('ashtray',        'assets/backgrounds/ashtray.png');
    this.load.image('ashtray_light',  'assets/backgrounds/ashtray_light.png');
    this.load.image('archives',       'assets/backgrounds/archives.png');
    this.load.image('archives_light', 'assets/backgrounds/archives_light.png');
    for (let i = 1; i <= 10; i++) {
      this.load.image(`board_night_${i}`, `assets/backgrounds/board_night_${i}.png`);
    }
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
