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

  static defaultSave(night = 1) {
    return {
      current_night: night,
      total_score: 0,
      penalty_count: 0,
      narrative_flags: {
        rina_revealed_secret: false,
        control_dreams_accepted: 0,
        control_dreams_refused: 0
      }
    };
  }
}
