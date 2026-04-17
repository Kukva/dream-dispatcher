class DialogueScene extends Phaser.Scene {
  constructor() {
    super('DialogueScene');
  }

  init(data) {
    this.dialogueKey = data.key || 'intro';
    this.nextScene = data.next || 'MainMenuScene';
    this.nextData = data.nextData || {};
    this.lineIndex = 0;
  }

  create() {
    const W = 1280, H = 720;
    const dialogues = this.cache.json.get('dialogues');
    this.lines = dialogues[this.dialogueKey] || [];

    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    // Portrait area
    const portraitGfx = this.add.graphics();
    portraitGfx.fillStyle(0x1a2233);
    portraitGfx.fillRect(80, 200, 200, 260);
    portraitGfx.lineStyle(2, 0x2e4057);
    portraitGfx.strokeRect(80, 200, 200, 260);

    // Portrait placeholder person shape
    const personGfx = this.add.graphics();
    personGfx.fillStyle(0x2e4057);
    personGfx.fillCircle(180, 260, 35);
    personGfx.fillRect(145, 300, 70, 100);

    this.speakerText = this.add.text(180, 472, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#e8a838',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Text panel
    const textGfx = this.add.graphics();
    textGfx.fillStyle(0x1a2233);
    textGfx.fillRect(320, 200, 860, 260);
    textGfx.lineStyle(2, 0x2e4057);
    textGfx.strokeRect(320, 200, 860, 260);

    this.dialogueText = this.add.text(340, 220, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px',
      color: '#d4cfc8',
      wordWrap: { width: 820 },
      lineSpacing: 6
    });

    // Line indicator
    this.lineIndicator = this.add.text(1160, 444, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      color: '#7a8599'
    }).setOrigin(1, 1);

    // Next button
    this.nextBtn = this.add.text(W / 2, 530, '[ ДАЛЕЕ ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#e8a838'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.nextBtn.on('pointerover', () => this.nextBtn.setColor('#ffffff'));
    this.nextBtn.on('pointerout', () => this.nextBtn.setColor('#e8a838'));
    this.nextBtn.on('pointerdown', () => this.advance());

    // Skip button
    const skipBtn = this.add.text(1240, 680, 'пропустить', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#2e4057'
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });

    skipBtn.on('pointerover', () => skipBtn.setColor('#7a8599'));
    skipBtn.on('pointerout', () => skipBtn.setColor('#2e4057'));
    skipBtn.on('pointerdown', () => this.finish());

    this.cameras.main.fadeIn(350);
    this.showLine(0);
  }

  showLine(index) {
    if (index >= this.lines.length) {
      this.finish();
      return;
    }
    const line = this.lines[index];
    this.speakerText.setText(line.speaker || '');
    this.dialogueText.setText(line.text || '');
    this.lineIndicator.setText(`${index + 1} / ${this.lines.length}`);

    const isLast = index === this.lines.length - 1;
    this.nextBtn.setText(isLast ? '[ НАЧАТЬ ]' : '[ ДАЛЕЕ ]');
  }

  advance() {
    this.lineIndex++;
    this.showLine(this.lineIndex);
  }

  finish() {
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(this.nextScene, this.nextData);
    });
  }
}
