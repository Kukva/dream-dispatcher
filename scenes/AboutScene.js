class AboutScene extends Phaser.Scene {
  constructor() {
    super('AboutScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;

    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 108, W, 108);
    deco.lineBetween(0, 640, W, 640);

    this.add.text(W / 2, 44, 'ОБ ИГРЕ', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '48px', color: '#e8a838', resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 85, 'СПРАВОЧНИК ДИСПЕТЧЕРА', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px', color: '#2e4057', letterSpacing: 3, resolution: RESOLUTION
    }).setOrigin(0.5);

    const meta     = MetaProgressionSystem.load();
    const unlocked = meta.endings_seen.includes('neutral');

    const COL_Y = 126;
    const L_X   = 64;
    const R_X   = 672;
    const COL_W = 560;

    // ══ LEFT COLUMN ═══════════════════════════════════════

    let ly = COL_Y;

    ly = this._section(L_X, ly, 'КАК ИГРАТЬ');
    ly = this._body(L_X, ly, [
      'Слева — очередь клиентов, справа — склад снов.',
      'Кликни на клиента, затем на подходящий сон.',
      'Можно перетащить сон прямо на карточку клиента.',
      'На всё — ограниченное время. Таймер не ждёт.'
    ], COL_W);

    ly += 18;
    ly = this._section(L_X, ly, 'ТЕГИ');
    ly = this._body(L_X, ly, [], COL_W);
    [
      { text: '+ Желаемые теги: +10 очков за каждое совпадение', color: '#4caf82' },
      { text: '− Запрещённые теги: −15 очков за каждое совпадение', color: '#c94f4f' },
      { text: 'Смотри теги клиента внизу экрана при его выборе.', color: '#7a8599' }
    ].forEach(l => {
      this.add.text(L_X, ly, l.text, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: l.color, resolution: RESOLUTION
      });
      ly += 20;
    });

    ly += 18;
    ly = this._section(L_X, ly, 'РЕЗУЛЬТАТЫ');
    [
      { label: 'ОТЛИЧНО', sub: 'score ≥ 20  →  +30 очков', col: '#4caf82' },
      { label: 'НЕПЛОХО', sub: 'score > 0   →  +10 очков', col: '#d4cfc8' },
      { label: 'ПРОВАЛ',  sub: 'score ≤ 0   →   0 очков, штраф', col: '#c94f4f' }
    ].forEach(r => {
      this.add.text(L_X, ly, r.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: r.col, fontStyle: 'bold', resolution: RESOLUTION
      });
      this.add.text(L_X + 110, ly, r.sub, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#4a5568', resolution: RESOLUTION
      });
      ly += 22;
    });

    ly += 18;
    ly = this._section(L_X, ly, 'ШТРАФЫ И ТАЙМЕР');
    ly = this._body(L_X, ly, [
      '3 провала подряд — смена заканчивается досрочно.',
      'Если таймер истёк и есть необслуженные клиенты —',
      'тоже конец. Один провал прерывает серию штрафов.',
    ], COL_W);

    ly += 12;

    // АРХИВ ЗАПИСОК — в левой колонке
    if (unlocked) {
      ly = this._section(L_X, ly, 'АРХИВ ЗАПИСОК');
      ly = this._body(L_X, ly, [
        'Бюро хранит записки предыдущего диспетчера.',
        'Они выпадают после ночей или при особых событиях.',
        'Доступен в главном меню. Всего 15 записок.'
      ], COL_W);
    } else {
      const ly0 = ly;
      ly = this._lockedSectionBlock(L_X, ly, 'АРХИВ ЗАПИСОК', [
        'Бюро хранит записки предыдущего диспетчера.',
        'Они выпадают после ночей или при особых событиях.',
        'Доступен в главном меню. Всего 15 записок.'
      ]);
      this._applyVariantC(L_X, ly0, ly);
    }

    // ══ RIGHT COLUMN ══════════════════════════════════════

    let ry = COL_Y;

    ry = this._section(R_X, ry, 'ТИПЫ СНОВ');

    [
      { label: 'Обычный',    color: '#d4cfc8',
        lines: ['Стандартный матчинг по тегам. Результат', 'зависит от совпадений с предпочтениями клиента.'] },
      { label: '⚠ ГЛЮЧНЫЙ', color: '#c94f4f',
        lines: ['Результат случайный: от −20 до +20.', 'Иногда спасёт — иногда нет.'] }
    ].forEach(d => {
      this.add.text(R_X, ry, d.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: d.color, fontStyle: 'bold', resolution: RESOLUTION
      });
      ry += 19;
      d.lines.forEach(line => {
        this.add.text(R_X + 14, ry, line, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '12px', color: '#7a8599', resolution: RESOLUTION
        });
        ry += 17;
      });
      ry += 10;
    });

    // ★ ОСОБЫЙ — locked until neutral ending
    if (unlocked) {
      this.add.text(R_X, ry, '★ ОСОБЫЙ', {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#e8a838', fontStyle: 'bold', resolution: RESOLUTION
      });
      ry += 19;
      ['Появляется после первого прохождения.',
       'Всегда «Отлично» — при назначении требует подтверждения.'].forEach(line => {
        this.add.text(R_X + 14, ry, line, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '12px', color: '#7a8599', resolution: RESOLUTION
        });
        ry += 17;
      });
      ry += 10;
    } else {
      const ry0 = ry;
      ry = this._lockedEntry(R_X, ry, '★ ОСОБЫЙ', [
        'Появляется после первого прохождения.',
        'Всегда «Отлично» — при назначении требует подтверждения.'
      ]);
      this._applyVariantC(R_X, ry0, ry, 460);
    }

    ry += 8;

    // ОСОБЫЙ ПРОТОКОЛ — locked until neutral ending
    if (unlocked) {
      ry = this._section(R_X, ry, 'ОСОБЫЙ ПРОТОКОЛ');
      ry = this._body(R_X, ry, [
        'С новой игры появляется сон «★ ОСОБЫЙ».',
        'Он всегда даёт «Отлично», но требует подтверждения.',
        'Три отказа подряд — Рина предложит убрать его навсегда.',
        'Выбор влияет на концовку после 10-й ночи.'
      ], COL_W);
    } else {
      const ry0 = ry;
      ry = this._lockedSectionBlock(R_X, ry, 'ОСОБЫЙ ПРОТОКОЛ', [
        'С новой игры появляется сон «★ ОСОБЫЙ».',
        'Он всегда даёт «Отлично», но требует подтверждения.',
        'Три отказа подряд — Рина предложит убрать его навсегда.',
        'Выбор влияет на концовку после 10-й ночи.'
      ]);
      this._applyVariantC(R_X, ry0, ry);
    }

    ry += 14;

    ry = this._section(R_X, ry, 'КОНЦОВКА');
    ry = this._body(R_X, ry, [
      'После 10 ночей — финальный отчёт с рангом D→S.',
      'Три варианта финала — зависит от твоих выборов.'
    ], COL_W);

    // ── CLOSE BUTTON ──────────────────────────────────────
    const closeBtn = this.add.text(W / 2, 668, '[ ЗАКРЫТЬ ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '24px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => closeBtn.setColor('#d4cfc8'));
    closeBtn.on('pointerout',  () => closeBtn.setColor('#7a8599'));
    closeBtn.on('pointerdown', () => this._close());

    this.input.keyboard.on('keydown-ESC', () => this._close());
    this.cameras.main.fadeIn(200);
  }

  // Scanline + noise overlay (Variant C) — используется для всех заблокированных блоков
  _applyVariantC(x, y0, y1, w = 490) {
    // Статичные горизонтальные сканлайны — рисуются один раз
    const scanGfx = this.add.graphics();
    scanGfx.lineStyle(1, 0x0d1117, 0.28);
    for (let sy = y0 + 1; sy < y1; sy += 3) {
      scanGfx.lineBetween(x, sy, x + w, sy);
    }

    // Шумовые прямоугольники — появляются, держатся, пропадают, пауза, повтор
    const noiseGfx = this.add.graphics();

    const flashNoise = () => {
      noiseGfx.clear();
      for (let n = 0; n < Phaser.Math.Between(1, 3); n++) {
        noiseGfx.fillStyle(0x2e4057, 0.25 + Math.random() * 0.35);
        noiseGfx.fillRect(
          x + Math.random() * (w - 40),
          y0 + Math.random() * (y1 - y0 - 4),
          Math.random() * 70 + 8,
          Math.random() * 3 + 1
        );
      }
      // держатся 120–220ms, потом пропадают
      this.time.delayedCall(Phaser.Math.Between(120, 220), () => {
        noiseGfx.clear();
        // пауза перед следующей вспышкой
        this.time.delayedCall(Phaser.Math.Between(500, 1000), flashNoise);
      });
    };

    this.time.delayedCall(Phaser.Math.Between(200, 600), flashNoise);
  }

  // Заблокированная запись типа сна — плейсхолдер + rect-линии
  _lockedEntry(x, y, realLabel, realLines) {
    const placeholder = this._makePlaceholder(realLabel.length, 13);
    this.add.text(x, y, placeholder, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px', color: '#1e2d3a', fontStyle: 'bold', resolution: RESOLUTION
    });
    y += 19;

    const gfx = this.add.graphics();
    gfx.fillStyle(0x1a2233, 0.55);
    const lineWidths = [0.72, 0.88];
    realLines.forEach((_, i) => {
      gfx.fillRect(x + 14, y + i * 17 + 4, Math.round(440 * lineWidths[i % lineWidths.length]), 6);
    });
    y += realLines.length * 17 + 10;
    return y;
  }

  // Заблокированная секция — плейсхолдер + разделитель + rect-линии
  _lockedSectionBlock(x, y, realTitle, realLines) {
    const placeholder = this._makePlaceholder(realTitle.length, 11);
    this.add.text(x, y, placeholder, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#1e2d3a', letterSpacing: 2, resolution: RESOLUTION
    });
    y += 18;

    const divGfx = this.add.graphics();
    divGfx.lineStyle(1, 0x1a2233);
    divGfx.lineBetween(x, y, x + 240, y);
    y += 8;

    const gfx = this.add.graphics();
    gfx.fillStyle(0x1a2233, 0.55);
    const lineWidths = [0.88, 0.95, 0.76, 0.91, 0.68];
    realLines.forEach((_, i) => {
      gfx.fillRect(x, y + i * 19 + 5, Math.round(490 * lineWidths[i % lineWidths.length]), 7);
    });
    y += realLines.length * 19;
    return y;
  }

  // Строит ASCII-плейсхолдер из дефисов по длине строки
  _makePlaceholder(len, fontSize) {
    const step = fontSize >= 13 ? 2 : 2;
    const count = Math.ceil(len / step);
    return Array.from({ length: count }, (_, i) => i % 2 === 0 ? '-' : ' ').join('');
  }

  _section(x, y, title) {
    this.add.text(x, y, title, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#e8a838', letterSpacing: 2, resolution: RESOLUTION
    });
    y += 18;
    const gfx = this.add.graphics();
    gfx.lineStyle(1, 0x1e2d45);
    gfx.lineBetween(x, y, x + 240, y);
    return y + 8;
  }

  _body(x, y, lines, _w) {
    lines.forEach(line => {
      this.add.text(x, y, line, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px', color: '#4a5568', resolution: RESOLUTION
      });
      y += 19;
    });
    return y;
  }

  _close() {
    const caller = this.scene.get(this.fromScene);
    if (caller && caller.input) caller.input.enabled = true;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.stop());
  }
}
