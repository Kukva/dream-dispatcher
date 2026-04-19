class DialogueScene extends Phaser.Scene {
  constructor() {
    super('DialogueScene');
  }

  init(data) {
    this.dialogueKey = data.key || 'intro';
    this.nextScene   = data.next || 'MainMenuScene';
    this.nextData    = data.nextData || {};
    this.lineIndex   = 0;
    this.isTyping    = false;
    this.typeTimer   = null;
    this.fullText    = '';
  }

  create() {
    const W = 1280, H = 720;
    const dialogues = this.cache.json.get('dialogues');
    this.lines = dialogues[this.dialogueKey] || [];

    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const portraitGfx = this.add.graphics();
    portraitGfx.fillStyle(0x1a2233);
    portraitGfx.fillRect(80, 200, 200, 260);
    portraitGfx.lineStyle(2, 0x2e4057);
    portraitGfx.strokeRect(80, 200, 200, 260);

    const personGfx = this.add.graphics();
    personGfx.fillStyle(0x2e4057);
    personGfx.fillCircle(180, 260, 35);
    personGfx.fillRect(145, 300, 70, 100);

    this.speakerText = this.add.text(180, 472, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#e8a838',
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0.5);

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
      lineSpacing: 6,
      resolution: RESOLUTION
    });

    this.lineIndicator = this.add.text(1160, 444, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(1, 1);

    this.nextBtn = this.add.text(W / 2, 530, '[ ДАЛЕЕ ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.nextBtn.on('pointerover', () => this.nextBtn.setColor('#ffffff'));
    this.nextBtn.on('pointerout',  () => this.nextBtn.setColor('#e8a838'));
    this.nextBtn.on('pointerdown', () => this.advance());

    const skipBtn = this.add.text(1240, 680, 'пропустить', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px',
      color: '#2e4057',
      resolution: RESOLUTION
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });

    skipBtn.on('pointerover', () => skipBtn.setColor('#7a8599'));
    skipBtn.on('pointerout',  () => skipBtn.setColor('#2e4057'));
    skipBtn.on('pointerdown', () => this.finish());

    // Space / Enter тоже продвигают диалог
    this.input.keyboard.on('keydown-SPACE', () => this.advance());
    this.input.keyboard.on('keydown-ENTER', () => this.advance());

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
    this.lineIndicator.setText(`${index + 1} / ${this.lines.length}`);
    this.nextBtn.setText(index === this.lines.length - 1 ? '[ НАЧАТЬ ]' : '[ ДАЛЕЕ ]');
    this.typeText(line.text || '');
  }

  typeText(fullText) {
    if (this.typeTimer) {
      this.typeTimer.remove();
      this.typeTimer = null;
    }

    this.fullText = fullText;

    // Если анимации выключены — показать весь текст сразу
    if (!window.ANIM_ENABLED) {
      this.dialogueText.setText(fullText);
      this.isTyping = false;
      return;
    }

    this.isTyping = true;
    this.dialogueText.setText('');

    let charIndex = 0;
    const CHAR_DELAY = 28; // мс на символ

    this.typeTimer = this.time.addEvent({
      delay: CHAR_DELAY,
      repeat: fullText.length - 1,
      callback: () => {
        charIndex++;
        const done = charIndex >= fullText.length;
        // Курсор мигает пока текст печатается, исчезает когда готово
        this.dialogueText.setText(done ? fullText : fullText.slice(0, charIndex) + '▌');
        if (done) {
          this.isTyping  = false;
          this.typeTimer = null;
        }
      }
    });
  }

  advance() {
    if (this.isTyping) {
      // Первый клик пока идёт печать → завершить текст мгновенно
      if (this.typeTimer) {
        this.typeTimer.remove();
        this.typeTimer = null;
      }
      this.dialogueText.setText(this.fullText);
      this.isTyping = false;
    } else {
      // Текст уже показан → перейти к следующей реплике
      this.lineIndex++;
      this.showLine(this.lineIndex);
    }
  }

  finish() {
    if (this.typeTimer) {
      this.typeTimer.remove();
      this.typeTimer = null;
    }
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(this.nextScene, this.nextData);
    });
  }
}
