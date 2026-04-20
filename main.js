const COLORS = {
  bg:          0x0d1117,
  card:        0x1a2233,
  cardBorder:  0x2e4057,
  accent:      0xe8a838,
  success:     0x4caf82,
  fail:        0xc94f4f,
  textMain:    '#d4cfc8',
  textSub:     '#7a8599'
};

const RESOLUTION = Math.max(2, (window.devicePixelRatio || 1) * 2);

// Глобальные переменные настроек — читаются сценами при создании
window.ANIM_ENABLED = true;   // false → все tweens мгновенные
window.FONT_SCALE   = 1.0;    // 1.0 нормальный / 1.2 крупный

// Вызывается при старте и после сохранения настроек
function applySettings() {
  const s = SaveSystem.loadSettings();
  window.ANIM_ENABLED = s.animEnabled !== false;
  window.FONT_SCALE   = s.fontSize === 'крупный' ? 1.2 : 1.0;
}

// Хелпер: умножает размер шрифта на FONT_SCALE
function fs(px) {
  return Math.round(px * (window.FONT_SCALE || 1)) + 'px';
}

// Хелпер: длительность анимации (0 если ANIM_ENABLED=false)
function dur(ms) {
  return window.ANIM_ENABLED ? ms : 1;
}

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#0d1117',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720
  },
  render: {
    antialias: true,
    antialiasGL: true,
    pixelArt: false,
    roundPixels: false,
    resolution: window.devicePixelRatio || 1
  },
  scene: [
    BootScene,
    MainMenuScene,
    AchievementsScene,
    DialogueScene,
    GameScene,
    NightSummaryScene,
    GameOverScene,
    EndingScene,
    PauseScene,
    SettingsScene,
    AboutScene
  ]
};

const game = new Phaser.Game(config);

// Применяем настройки после инициализации
game.events.once('ready', () => applySettings());
