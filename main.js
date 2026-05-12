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
    RoomScene,
    GameScene,
    NightSummaryScene,
    GameOverScene,
    EndingScene,
    PauseScene,
    SettingsScene,
    AboutScene,
    ArchiveScene,
    AdminScene
  ]
};

// Глитч-эффект для "почти-недоступных" объектов (кнопки, заголовки).
// textObjects — массив Phaser.GameObjects.Text
// Текст читаем большую часть времени, периодически корраптируется.
function glitchText(scene, textObjects) {
  const GLITCH = '▓░▒╬╫╪┼▄▀■╗╚┐└│─';
  const originals = textObjects.map(obj => ({ obj, text: obj.text, origX: obj.x }));

  const runBurst = () => {
    let step = 0;
    const total = Phaser.Math.Between(4, 7);
    scene.time.addEvent({
      delay: 42, repeat: total,
      callback: () => {
        step++;
        const last = step > total;
        originals.forEach(o => {
          if (last) {
            o.obj.setText(o.text);
            o.obj.x = o.origX;
            o.obj.setAlpha(1);
          } else {
            o.obj.setText(o.text.split('').map(c =>
              c !== ' ' && c !== '\n' && Math.random() < 0.38
                ? GLITCH[Math.floor(Math.random() * GLITCH.length)] : c
            ).join(''));
            o.obj.x = o.origX + Phaser.Math.Between(-3, 3);
            o.obj.setAlpha(0.32 + Math.random() * 0.5);
          }
        });
      }
    });
  };

  const schedule = () => {
    scene.time.delayedCall(Phaser.Math.Between(900, 2800), () => { runBurst(); schedule(); });
  };
  schedule();
}

const game = new Phaser.Game(config);

// Применяем настройки после инициализации
game.events.once('ready', () => applySettings());
