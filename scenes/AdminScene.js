class AdminScene extends Phaser.Scene {
  constructor() {
    super('AdminScene');
  }

  init(data) {
    this.fromScene = data.from || 'MainMenuScene';
  }

  create() {
    const W = 1280, H = 720;
    this._W  = W;
    this._H  = H;
    this._allNotes = this.cache.json.get('archive_notes') || [];
    this._allAchs  = this.cache.json.get('achievements')  || [];

    const MX = W / 2; // midpoint divider

    // ── BACKGROUND ───────────────────────────────────────
    this.add.rectangle(W / 2, H / 2, W, H, 0x030609);
    const frame = this.add.graphics();
    frame.lineStyle(1, 0xc94f4f, 0.7);
    frame.lineBetween(0, 50, W, 50);
    frame.lineBetween(0, H - 56, W, H - 56);
    frame.lineStyle(1, 0x2e4057, 0.5);
    frame.lineBetween(MX, 50, MX, H - 56);

    // ── HEADER ───────────────────────────────────────────
    this.add.text(20, 25, '⚙  ADMIN — META', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '15px', color: '#c94f4f', resolution: RESOLUTION
    }).setOrigin(0, 0.5);

    const closeBtn = this.add.text(W - 16, 25, '[ESC / ЗАКРЫТЬ]', {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px', color: '#7a8599', resolution: RESOLUTION
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerover', () => closeBtn.setColor('#d4cfc8'));
    closeBtn.on('pointerout',  () => closeBtn.setColor('#7a8599'));
    closeBtn.on('pointerdown', () => this._close());

    // ── COLUMN CONTROLS ───────────────────────────────────
    this._buildColHeader(16,     56, 'ЗАПИСКИ',     'notes');
    this._buildColHeader(MX + 16, 56, 'ДОСТИЖЕНИЯ', 'achs');

    // ── LISTS ─────────────────────────────────────────────
    this._ROW_H    = 34;
    this._LIST_TOP = 98;
    this._LIST_BOT = H - 56;
    this._COL_W    = MX - 4;

    this._notesGroup = null;
    this._achsGroup  = null;
    this._rebuildNotes();
    this._rebuildAchs();

    // ── FOOTER ────────────────────────────────────────────
    this._makeBtn(MX - 180, H - 28, '[СБРОСИТЬ ВСЮ META]', '#c94f4f', () => {
      MetaProgressionSystem.clear();
      this._rebuildNotes();
      this._rebuildAchs();
    });

    this._makeBtn(MX + 180, H - 28, '[РАЗБЛОКИРОВАТЬ ВСЁ]', '#4caf82', () => {
      const m = this._loadMeta();
      this._allNotes.forEach(n => {
        if (!m.archive_notes_found.includes(n.id)) m.archive_notes_found.push(n.id);
      });
      this._allAchs.forEach(a => {
        if (!m.unlocked_conditions.includes(a.id)) {
          m.unlocked_conditions.push(a.id);
          if (a.grants?.dream_id && !m.unlocked_dreams.includes(a.grants.dream_id))
            m.unlocked_dreams.push(a.grants.dream_id);
        }
      });
      ['neutral', 'control', 'resistance'].forEach(e => {
        if (!m.endings_seen.includes(e)) m.endings_seen.push(e);
      });
      MetaProgressionSystem.save(m);
      this._rebuildNotes();
      this._rebuildAchs();
    });

    this.input.keyboard.on('keydown-ESC', () => this._close());
    this.cameras.main.fadeIn(150);
  }

  // ── COLUMN HEADER (title + give-all / remove-all) ────────
  _buildColHeader(x, y, title, type) {
    this.add.text(x, y + 8, title, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '11px', color: '#e8a838', letterSpacing: 2, resolution: RESOLUTION
    });

    this._makeBtn(x + 130, y + 8, '[ДАТЬ ВСЕ]', '#4caf82', () => {
      const m = this._loadMeta();
      if (type === 'notes') {
        this._allNotes.forEach(n => {
          if (!m.archive_notes_found.includes(n.id)) m.archive_notes_found.push(n.id);
        });
      } else {
        this._allAchs.forEach(a => {
          if (!m.unlocked_conditions.includes(a.id)) {
            m.unlocked_conditions.push(a.id);
            if (a.grants?.dream_id && !m.unlocked_dreams.includes(a.grants.dream_id))
              m.unlocked_dreams.push(a.grants.dream_id);
          }
          this._applyEndingMeta(m, a, true);
        });
      }
      MetaProgressionSystem.save(m);
      type === 'notes' ? this._rebuildNotes() : this._rebuildAchs();
    });

    this._makeBtn(x + 240, y + 8, '[УБРАТЬ ВСЕ]', '#c94f4f', () => {
      const m = this._loadMeta();
      if (type === 'notes') {
        m.archive_notes_found = [];
      } else {
        m.unlocked_conditions = [];
        m.unlocked_dreams     = [];
        m.endings_seen        = [];
      }
      MetaProgressionSystem.save(m);
      type === 'notes' ? this._rebuildNotes() : this._rebuildAchs();
    });

    const divGfx = this.add.graphics();
    divGfx.lineStyle(1, 0x1a2233);
    divGfx.lineBetween(x, y + 24, x + this._W / 2 - 20, y + 24);
  }

  // ── REBUILD NOTES LIST ────────────────────────────────────
  _rebuildNotes() {
    if (this._notesGroup) this._notesGroup.destroy(true);
    this._notesGroup = this.add.group();

    const meta  = this._loadMeta();
    const found = meta.archive_notes_found || [];
    const COL_X = 0;
    const W_COL = this._W / 2 - 4;

    this._allNotes.forEach((note, i) => {
      const isFount = found.includes(note.id);
      const ry      = this._LIST_TOP + i * this._ROW_H;
      this._buildRow(this._notesGroup, COL_X, ry, W_COL, note.id, note.title, isFount, () => {
        this._toggleNote(note.id);
      });
    });
  }

  // ── REBUILD ACHIEVEMENTS LIST ─────────────────────────────
  _rebuildAchs() {
    if (this._achsGroup) this._achsGroup.destroy(true);
    this._achsGroup = this.add.group();

    const meta     = this._loadMeta();
    const unlocked = meta.unlocked_conditions || [];
    const MX       = this._W / 2;
    const W_COL    = this._W / 2 - 4;

    this._allAchs.forEach((ach, i) => {
      const isUnlocked = unlocked.includes(ach.id);
      const ry         = this._LIST_TOP + i * this._ROW_H;
      const label      = (ach.secret ? '★ ' : '') + ach.name;
      this._buildRow(this._achsGroup, MX, ry, W_COL, ach.id, label, isUnlocked, () => {
        this._toggleAch(ach.id);
      });
    });
  }

  // ── SINGLE ROW ───────────────────────────────────────────
  _buildRow(group, colX, ry, colW, id, label, active, onToggle) {
    const PAD = 14;

    const bg = this.add.graphics();
    bg.fillStyle(active ? 0x0a1c10 : 0x0d1117);
    bg.fillRect(colX, ry, colW, this._ROW_H - 2);
    group.add(bg);

    const toggleLabel = active ? '[−]' : '[+]';
    const toggleColor = active ? '#4caf82' : '#7a8599';
    const toggle = this.add.text(colX + PAD, ry + this._ROW_H / 2, toggleLabel, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px', color: toggleColor, fontStyle: 'bold', resolution: RESOLUTION
    }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

    toggle.on('pointerover', () => toggle.setColor('#ffffff'));
    toggle.on('pointerout',  () => toggle.setColor(toggleColor));
    toggle.on('pointerdown', onToggle);
    group.add(toggle);

    const nameTxt = this.add.text(colX + PAD + 34, ry + this._ROW_H / 2, label, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px', color: active ? '#d4cfc8' : '#4a5568', resolution: RESOLUTION
    }).setOrigin(0, 0.5);
    group.add(nameTxt);

    // Dim separator
    if (true) {
      const sep = this.add.graphics();
      sep.lineStyle(1, 0x0d1a2a);
      sep.lineBetween(colX, ry + this._ROW_H - 2, colX + colW, ry + this._ROW_H - 2);
      group.add(sep);
    }
  }

  // ── TOGGLE NOTE ──────────────────────────────────────────
  _toggleNote(noteId) {
    const m = this._loadMeta();
    const idx = m.archive_notes_found.indexOf(noteId);
    if (idx >= 0) m.archive_notes_found.splice(idx, 1);
    else m.archive_notes_found.push(noteId);
    MetaProgressionSystem.save(m);
    this._rebuildNotes();
  }

  // ── TOGGLE ACHIEVEMENT ───────────────────────────────────
  _toggleAch(achId) {
    const m   = this._loadMeta();
    const ach = this._allAchs.find(a => a.id === achId);
    if (!ach) return;

    const idx = m.unlocked_conditions.indexOf(achId);
    if (idx >= 0) {
      // Remove
      m.unlocked_conditions.splice(idx, 1);
      if (ach.grants?.dream_id) {
        const di = m.unlocked_dreams.indexOf(ach.grants.dream_id);
        if (di >= 0) m.unlocked_dreams.splice(di, 1);
      }
      this._applyEndingMeta(m, ach, false);
    } else {
      // Add
      m.unlocked_conditions.push(achId);
      if (ach.grants?.dream_id && !m.unlocked_dreams.includes(ach.grants.dream_id))
        m.unlocked_dreams.push(ach.grants.dream_id);
      this._applyEndingMeta(m, ach, true);
    }
    MetaProgressionSystem.save(m);
    this._rebuildAchs();
  }

  // Синхронизирует endings_seen при добавлении/удалении достижения-концовки
  _applyEndingMeta(meta, ach, adding) {
    const endingMap = {
      ach_ending_neutral:    'neutral',
      ach_ending_control:    'control',
      ach_ending_resistance: 'resistance'
    };
    const ending = endingMap[ach.id];
    if (!ending) return;
    if (adding) {
      if (!meta.endings_seen.includes(ending)) meta.endings_seen.push(ending);
    } else {
      const ei = meta.endings_seen.indexOf(ending);
      if (ei >= 0) meta.endings_seen.splice(ei, 1);
    }
  }

  // ── HELPERS ──────────────────────────────────────────────
  _loadMeta() {
    return MetaProgressionSystem.load();
  }

  _makeBtn(x, y, label, color, cb) {
    const btn = this.add.text(x, y, label, {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '13px', color, resolution: RESOLUTION
    }).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setAlpha(0.75));
    btn.on('pointerout',  () => btn.setAlpha(1));
    btn.on('pointerdown', cb);
    return btn;
  }

  _close() {
    this.cameras.main.fadeOut(150);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const caller = this.scene.get(this.fromScene);
      if (caller && caller.input) caller.input.enabled = true;
      this.scene.stop();
    });
  }
}
