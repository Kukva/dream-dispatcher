class ArchiveScene extends Phaser.Scene {
  constructor() {
    super('ArchiveScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
    this._scrollY   = 0;
    this._maxScroll = 0;
    this._selectedId = null;
    this._rowObjects = [];  // { noteId, bg, titleTxt, hintTxt, rowY }
  }

  create() {
    const W = 1280, H = 720;
    const LIST_X = 0, LIST_W = 310;
    const DIV_X  = LIST_W;
    const DETAIL_X = LIST_W + 12, DETAIL_W = W - LIST_W - 24;
    const TOP = 118, BOT = 660;
    const VISIBLE_H = BOT - TOP;
    const ROW_H = 52, ROW_GAP = 2;

    const allNotes = this.cache.json.get('archive_notes') || [];
    const meta     = MetaProgressionSystem.load();
    const found    = meta.archive_notes_found || [];

    // ── BACKGROUND ──────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d1117);

    // Left panel bg
    const lpBg = this.add.graphics();
    lpBg.fillStyle(0x0a1120);
    lpBg.fillRect(LIST_X, TOP, LIST_W, VISIBLE_H);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x2e4057, 0.35);
    deco.lineBetween(0, TOP - 8, W, TOP - 8);
    deco.lineBetween(0, BOT + 6, W, BOT + 6);
    deco.lineStyle(1, 0x1a2233);
    deco.lineBetween(DIV_X, TOP, DIV_X, BOT);

    // ── HEADER ──────────────────────────────────────
    this.add.text(LIST_W / 2, 44, t('arc_title'), {
      fontFamily: "'Special Elite', cursive",
      fontSize: '38px', color: '#e8a838', resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(LIST_W / 2, 82, t('arc_progress', { found: found.length, total: allNotes.length }), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#2e4057', letterSpacing: 2, resolution: RESOLUTION
    }).setOrigin(0.5);

    this.add.text(LIST_W + (W - LIST_W) / 2, 62, t('arc_header'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#2e4057', letterSpacing: 3, resolution: RESOLUTION
    }).setOrigin(0.5);

    // ── DETAIL PANEL (right side) ─────────────────
    this._detailContainer = this.add.container(0, 0).setDepth(5);
    this._renderDetail(null, found, allNotes, DETAIL_X, DETAIL_W, TOP, VISIBLE_H);

    // ── SCROLLABLE LIST (left side) ──────────────
    this._listContainer = this.add.container(LIST_X, TOP).setDepth(10);

    const maskGfx = this.make.graphics();
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(LIST_X, TOP, LIST_W, VISIBLE_H);
    this._listContainer.setMask(maskGfx.createGeometryMask());

    allNotes.forEach((note, i) => {
      const isFount = found.includes(note.id);
      const rowY = i * (ROW_H + ROW_GAP);
      this._buildRow(note, isFount, rowY, ROW_H, LIST_W, found, allNotes, DETAIL_X, DETAIL_W, TOP, VISIBLE_H);
    });

    // ── SCROLLBAR ────────────────────────────────
    const totalContentH = allNotes.length * (ROW_H + ROW_GAP);
    this._maxScroll = Math.max(0, totalContentH - VISIBLE_H);

    if (this._maxScroll > 0) {
      const sbX = LIST_W - 6;
      const sbTrack = this.add.graphics().setDepth(11);
      sbTrack.fillStyle(0x1a2233);
      sbTrack.fillRect(sbX, TOP, 4, VISIBLE_H);

      this._sbThumb = this.add.graphics().setDepth(11);
      this._sbX = sbX; this._sbTop = TOP; this._sbH = VISIBLE_H;
      this._totalContentH = totalContentH;
      this._drawScrollbar();

      this.input.on('wheel', (pointer, go, dx, dy) => {
        if (pointer.x > LIST_W) return;
        this._scrollY = Phaser.Math.Clamp(this._scrollY + dy * 0.45, 0, this._maxScroll);
        this._listContainer.y = TOP - this._scrollY;
        this._drawScrollbar();
      });
    }

    // ── BACK BUTTON ──────────────────────────────
    const back = this.add.text(LIST_W / 2, 688, t('btn_arc_back'), {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '20px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });
    back.on('pointerover', () => back.setColor('#d4cfc8'));
    back.on('pointerout',  () => back.setColor('#7a8599'));
    back.on('pointerdown', () => this._close());

    this.input.keyboard.on('keydown-ESC', () => this._close());
    this.cameras.main.fadeIn(300);
  }

  _buildRow(note, isFount, rowY, ROW_H, LIST_W, found, allNotes, DX, DW, TOP, VH) {
    const PAD = 10;

    const bg = this.add.graphics();
    bg.fillStyle(0x0a1120);
    bg.fillRect(0, rowY, LIST_W, ROW_H);
    this._listContainer.add(bg);

    const titleColor = isFount ? '#d4cfc8' : '#2e4057';
    const title = this.add.text(PAD, rowY + 10, isFount ? note.title : '???', {
      fontFamily: isFount ? "'Special Elite', cursive" : "'IBM Plex Mono', monospace",
      fontSize: isFount ? '16px' : '14px',
      color: titleColor, resolution: RESOLUTION
    });
    this._listContainer.add(title);

    const hintColor = isFount ? '#4a5568' : '#1e2d3a';
    const hintTxt = isFount ? t('arc_found_dot') : '—';
    const hint = this.add.text(PAD, rowY + 32, hintTxt, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '10px', color: hintColor, resolution: RESOLUTION
    });
    this._listContainer.add(hint);

    // Status dot
    const dot = this.add.graphics();
    const dotColor = isFount ? 0x4caf82 : 0x1e2d3a;
    dot.fillStyle(dotColor);
    dot.fillCircle(LIST_W - 14, rowY + ROW_H / 2, 4);
    this._listContainer.add(dot);

    // Interactive zone
    const zone = this.add.zone(LIST_W / 2, rowY + ROW_H / 2, LIST_W, ROW_H)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x111e32);
      bg.fillRect(0, rowY, LIST_W, ROW_H);
      title.setColor(isFount ? '#e8a838' : '#3a4a5e');
    });
    zone.on('pointerout', () => {
      const isSelected = this._selectedId === note.id;
      bg.clear();
      bg.fillStyle(isSelected ? 0x0e1c30 : 0x0a1120);
      bg.fillRect(0, rowY, LIST_W, ROW_H);
      title.setColor(isSelected ? '#e8a838' : titleColor);
    });
    zone.on('pointerdown', () => {
      this._selectedId = note.id;
      this._refreshRowHighlights(allNotes);
      this._renderDetail(note, found, allNotes, DX, DW, TOP, VH);
    });

    this._listContainer.add(zone);
    this._rowObjects.push({ noteId: note.id, bg, title, rowY, ROW_H, LIST_W, titleColor });
  }

  _refreshRowHighlights(allNotes) {
    this._rowObjects.forEach(r => {
      const isSelected = this._selectedId === r.noteId;
      r.bg.clear();
      r.bg.fillStyle(isSelected ? 0x0e1c30 : 0x0a1120);
      r.bg.fillRect(0, r.rowY, r.LIST_W, r.ROW_H);
      r.title.setColor(isSelected ? '#e8a838' : r.titleColor);
    });
  }

  _renderDetail(note, found, allNotes, DX, DW, TOP, VH) {
    this._detailContainer.removeAll(true);

    if (!note) {
      // Placeholder
      this._detailContainer.add(this.add.text(DX + DW / 2, TOP + VH / 2,
        t('arc_placeholder'), {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '14px', color: '#1e2d3a', resolution: RESOLUTION
        }).setOrigin(0.5));
      return;
    }

    const isFount = found.includes(note.id);
    const PAD = 20;
    let cy = TOP + PAD;

    if (isFount) {
      // Title
      this._detailContainer.add(this.add.text(DX, cy, note.title, {
        fontFamily: "'Special Elite', cursive",
        fontSize: '28px', color: '#e8a838', resolution: RESOLUTION
      }));
      cy += 38;

      // Author + divider
      this._detailContainer.add(this.add.text(DX, cy, `— ${note.author}`, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '11px', color: '#2e4057', resolution: RESOLUTION
      }));
      cy += 18;

      const div = this.add.graphics();
      div.lineStyle(1, 0x1a2233);
      div.lineBetween(DX, cy, DX + DW, cy);
      this._detailContainer.add(div);
      cy += 14;

      // Note body
      this._detailContainer.add(this.add.text(DX, cy, note.text, {
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '14px', color: '#7a8599',
        lineSpacing: 7, wordWrap: { width: DW }, resolution: RESOLUTION
      }));

    } else {
      // Locked state
      this._detailContainer.add(this.add.text(DX, cy, '???', {
        fontFamily: "'Special Elite', cursive",
        fontSize: '28px', color: '#1e2d3a', resolution: RESOLUTION
      }));
      cy += 44;

      this._detailContainer.add(this.add.text(DX, cy,
        t('arc_not_found'), {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '13px', color: '#2e4057', resolution: RESOLUTION
        }));
      cy += 28;

      this._detailContainer.add(this.add.text(DX, cy,
        t('arc_unlock_hint', { hint: note.unlock_hint || '—' }), {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '13px', color: '#3a4a5e',
          wordWrap: { width: DW }, resolution: RESOLUTION
        }));
    }

    // Unlock hint footer (for found notes too)
    if (isFount) {
      this._detailContainer.add(this.add.text(DX, TOP + VH - 14,
        t('arc_unlock_hint', { hint: note.unlock_hint || '—' }), {
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '11px', color: '#1e2d3a', resolution: RESOLUTION
        }));
    }
  }

  _drawScrollbar() {
    const thumbH = Math.max(20, Math.round(this._sbH * this._sbH / this._totalContentH));
    const thumbY = this._sbTop + Math.round(
      (this._maxScroll > 0 ? this._scrollY / this._maxScroll : 0) * (this._sbH - thumbH)
    );
    this._sbThumb.clear();
    this._sbThumb.fillStyle(0x2e4057);
    this._sbThumb.fillRect(this._sbX, thumbY, 4, thumbH);
  }

  _close() {
    this.cameras.main.fadeOut(250);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const caller = this.scene.get(this.fromScene);
      if (caller) caller.input.enabled = true;
      this.scene.stop();
    });
  }
}
