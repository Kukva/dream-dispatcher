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

const config = {
  type: Phaser.AUTO,
  backgroundColor: '#0d1117',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720
  },
  scene: [
    BootScene,
    MainMenuScene,
    DialogueScene,
    GameScene,
    NightSummaryScene,
    GameOverScene
  ]
};

const game = new Phaser.Game(config);
