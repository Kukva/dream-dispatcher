class SaveSystem {
  static save(data) {
    localStorage.setItem('dream_dispatcher_save', JSON.stringify(data));
  }

  static load() {
    const raw = localStorage.getItem('dream_dispatcher_save');
    return raw ? JSON.parse(raw) : null;
  }

  static clear() {
    localStorage.removeItem('dream_dispatcher_save');
  }

  static exists() {
    return !!localStorage.getItem('dream_dispatcher_save');
  }

  static saveSettings(data) {
    localStorage.setItem('dream_dispatcher_settings', JSON.stringify(data));
  }

  static loadSettings() {
    const VALID_FONT_SIZE = ['обычный', 'крупный'];
    const defaults = { fontSize: 'обычный', animEnabled: true };

    const raw = localStorage.getItem('dream_dispatcher_settings');
    if (!raw) return { ...defaults };

    const saved = JSON.parse(raw);
    return {
      fontSize:    VALID_FONT_SIZE.includes(saved.fontSize) ? saved.fontSize : defaults.fontSize,
      animEnabled: typeof saved.animEnabled === 'boolean'   ? saved.animEnabled : defaults.animEnabled
    };
  }

  static defaultSave(night = 1) {
    return {
      current_night:        night,
      total_score:          0,
      penalty_count:        0,
      total_excellent_run:  0,
      total_assignments:    0,
      narrative_flags: {
        rina_revealed_secret:       false,
        control_dreams_accepted:    0,
        control_dreams_refused:     0,
        consecutive_control_refused: 0,
        control_permanently_refused: false,
        rina_offer_shown:           false
      },
      client_history: {}
    };
  }
}
