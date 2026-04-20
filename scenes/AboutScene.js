class AboutScene extends Phaser.Scene {
  constructor() {
    super('AboutScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;

    // ── BACKGROUND ────────────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.4);
    deco.lineBetween(0, 108, W, 108);
    deco.lineBetween(0, 640, W, 640);

    // ── HEADER ────────────────────────────────────────────
    this.add.text(W / 2, 44, 'ОБ ИГРЕ', {
      fontFamily: "'Special Elite', cursive",
      fontSize: '48px',
      color: '#e8a838',
      resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(W / 2, 85, 'СПРАВОЧНИК ДИСПЕТЧЕРА', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      color: '#2e4057',
      letterSpacing: 3,
      resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── TWO-COLUMN LAYOUT ─────────────────────────────────
    const COL_Y  = 126;
    const L_X    = 64;
    const R_X    = 672;
    const COL_W  = 560;

    // LEFT COLUMN ─────────────────────────────────────────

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

    // Теги с цветом вручную
    const tagLines = [
      { text: '+ Желаемые теги: +10 очков за каждое совпадение', color: '#4caf82' },
      { text: '− Запрещённые теги: −15 очков за каждое совпадение', color: '#c94f4f' },
      { text: 'Смотри теги клиента внизу экрана при его выборе.', color: '#7a8599' }
    ];
    tagLines.forEach(l => {
      this.add.text(L_X, ly, l.text, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: l.color,
        resolution: RESOLUTION
      });
      ly += 20;
    });

    ly += 18;
    ly = this._section(L_X, ly, 'РЕЗУЛЬТАТЫ');

    const results = [
      { label: 'ОТЛИЧНО', sub: 'score ≥ 20  →  +30 очков', col: '#4caf82' },
      { label: 'НЕПЛОХО', sub: 'score > 0   →  +10 очков', col: '#d4cfc8' },
      { label: 'ПРОВАЛ',  sub: 'score ≤ 0   →   0 очков, штраф', col: '#c94f4f' }
    ];
    results.forEach(r => {
      this.add.text(L_X, ly, r.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: r.col,
        fontStyle: 'bold',
        resolution: RESOLUTION
      });
      this.add.text(L_X + 110, ly, r.sub, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: '#4a5568',
        resolution: RESOLUTION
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

    // RIGHT COLUMN ────────────────────────────────────────

    let ry = COL_Y;

    ry = this._section(R_X, ry, 'ТИПЫ СНОВ');

    const dreamTypes = [
      {
        label:  'Обычный',
        color:  '#d4cfc8',
        lines:  ['Стандартный матчинг по тегам. Результат', 'зависит от совпадений с предпочтениями клиента.']
      },
      {
        label:  '⚠ ГЛЮЧНЫЙ',
        color:  '#c94f4f',
        lines:  ['Результат случайный: от −20 до +20.', 'Иногда спасёт — иногда нет.']
      },
      {
        label:  '★ ОСОБЫЙ',
        color:  '#e8a838',
        lines:  ['Появляется с ночи 6. Всегда даёт «Отлично»', 'для любого клиента — но требует подтверждения.']
      }
    ];

    dreamTypes.forEach(d => {
      this.add.text(R_X, ry, d.label, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '13px',
        color: d.color,
        fontStyle: 'bold',
        resolution: RESOLUTION
      });
      ry += 19;
      d.lines.forEach(line => {
        this.add.text(R_X + 14, ry, line, {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '12px',
          color: '#7a8599',
          resolution: RESOLUTION
        });
        ry += 17;
      });
      ry += 10;
    });

    ry += 10;
    ry = this._section(R_X, ry, 'ОСОБЫЙ ПРОТОКОЛ');
    ry = this._body(R_X, ry, [
      'С 6-й ночи Рина сообщает об особом инструменте.',
      'Сон «★ ОСОБЫЙ» всегда даёт идеальный результат,',
      'но система запросит подтверждение при назначении.',
      '«Принять» — результат зафиксирован в отчёте.',
      '«Отказаться» — сон возвращается на полку.',
      'Твой выбор (или отказ от выбора) влияет',
      'на концовку после 10-й ночи.'
    ], COL_W);

    ry += 18;
    ry = this._section(R_X, ry, 'КОНЦОВКА');
    ry = this._body(R_X, ry, [
      'После 10 ночей — финальный отчёт с рангом',
      '(D → C → B → A → S по доле «Отлично»).',
      'Три варианта финала зависят от протокола.'
    ], COL_W);

    // ── CLOSE BUTTON ──────────────────────────────────────
    const closeBtn = this.add.text(W / 2, 668, '[ ЗАКРЫТЬ ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '24px',
      color: '#7a8599',
      resolution: RESOLUTION
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => closeBtn.setColor('#d4cfc8'));
    closeBtn.on('pointerout',  () => closeBtn.setColor('#7a8599'));
    closeBtn.on('pointerdown', () => this._close());

    this.input.keyboard.on('keydown-ESC', () => this._close());

    this.cameras.main.fadeIn(200);
  }

  _section(x, y, title) {
    this.add.text(x, y, title, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px',
      color: '#e8a838',
      letterSpacing: 2,
      resolution: RESOLUTION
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
        fontSize: '13px',
        color: '#4a5568',
        resolution: RESOLUTION
      });
      y += 19;
    });
    return y;
  }

  _close() {
    const caller = this.scene.get(this.fromScene);
    if (caller && caller.input) caller.input.enabled = true;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop();
    });
  }
}
