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

    // Scene background
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    // Portrait box — original size 200×260, aligned with text panel
    const PX = 80, PY = 200, PW = 200, PH = 260;

    // Solid base — prevents transparency bleed
    const portraitGfx = this.add.graphics();
    portraitGfx.fillStyle(0x1e2129);
    portraitGfx.fillRect(PX, PY, PW, PH);

    // Wall background inside portrait box
    if (this.textures.exists('wall_new')) {
      this.add.image(PX + PW / 2, PY + PH / 2, 'wall_new')
        .setDisplaySize(PW, PH)
        .setOrigin(0.5);
    }

    // Border
    const borderGfx = this.add.graphics();
    borderGfx.lineStyle(2, 0x2e4057);
    borderGfx.strokeRect(PX, PY, PW, PH);

    // Rina (no background) on top of wall
    if (this.textures.exists('portrait_rina')) {
      const maskGfx = this.make.graphics({ x: 0, y: 0, add: false });
      maskGfx.fillStyle(0xffffff);
      maskGfx.fillRect(PX + 1, PY + 1, PW - 2, PH - 2);
      this.add.image(PX + PW / 2, PY + 145, 'portrait_rina')
        .setOrigin(0.5)
        .setScale(1 / 3.75)
        .setMask(maskGfx.createGeometryMask());
    } else {
      const personGfx = this.add.graphics();
      personGfx.fillStyle(0x2e4057);
      personGfx.fillCircle(PX + PW / 2, PY + 80, 35);
      personGfx.fillRect(PX + PW / 2 - 35, PY + 120, 70, 100);
    }

    this.speakerText = this.add.text(PX + PW / 2, PY + PH + 18, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '14px',
      color: '#e8a838',
      fontStyle: 'bold',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // Text panel — original position
    const TX = 320, TY = 200, TW = 860, TH = 260;
    const textGfx = this.add.graphics();
    textGfx.fillStyle(0x1a2233);
    textGfx.fillRect(TX, TY, TW, TH);
    textGfx.lineStyle(2, 0x2e4057);
    textGfx.strokeRect(TX, TY, TW, TH);

    this.dialogueText = this.add.text(TX + 18, TY + 18, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '18px',
      color: '#d4cfc8',
      wordWrap: { width: TW - 36 },
      lineSpacing: 6,
      resolution: RESOLUTION
    });

    this.lineIndicator = this.add.text(TX + TW - 8, TY + TH - 8, '', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(1, 1);

    this.nextBtn = this.add.text(W / 2, TY + TH + 50, t('dlg_next'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '22px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.nextBtn.on('pointerover', () => this.nextBtn.setColor('#ffffff'));
    this.nextBtn.on('pointerout',  () => this.nextBtn.setColor('#e8a838'));
    this.nextBtn.on('pointerdown', () => this.advance());

    const skipBtn = this.add.text(1240, 680, t('dlg_skip'), {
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
    this.nextBtn.setText(index === this.lines.length - 1 ? t('dlg_start') : t('dlg_next'));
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
