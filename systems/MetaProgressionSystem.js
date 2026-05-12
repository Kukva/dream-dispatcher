class MetaProgressionSystem {

  static defaultMeta() {
    return {
      runs_completed:              0,
      runs_failed:                 0,
      total_excellent_ever:        0,
      best_score:                  0,
      best_rank:                   null,
      nights_reached_max:          0,
      max_excellent_in_one_run:    0,
      first_ever_excellent_on_vip: false,
      first_ever_fail_on_child:    false,
      unlocked_dreams:             [],
      unlocked_conditions:         [],
      run_history:                 [],
      endings_seen:                [],
      archive_notes_found:         []
    };
  }

  static load() {
    try {
      const raw = localStorage.getItem('dream_dispatcher_meta');
      if (!raw) return this.defaultMeta();
      return { ...this.defaultMeta(), ...JSON.parse(raw) };
    } catch { return this.defaultMeta(); }
  }

  static save(meta) {
    localStorage.setItem('dream_dispatcher_meta', JSON.stringify(meta));
  }

  static clear() {
    localStorage.removeItem('dream_dispatcher_meta');
  }

  static init(achievements) {
    MetaProgressionSystem._achievements = achievements || [];
  }

  // Возвращает все достижения с флагом unlocked
  static getAchievements() {
    const meta = this.load();
    return MetaProgressionSystem._achievements.map(a => ({
      ...a,
      unlocked: meta.unlocked_conditions.includes(a.id)
    }));
  }

  static recordEvent(eventName) {
    const meta = this.load();
    const newUnlocks = [];

    if (eventName === 'excellent_on_vip' && !meta.first_ever_excellent_on_vip) {
      meta.first_ever_excellent_on_vip = true;
    }
    if (eventName === 'fail_on_child' && !meta.first_ever_fail_on_child) {
      meta.first_ever_fail_on_child = true;
    }

    for (const ach of MetaProgressionSystem._achievements) {
      if (meta.unlocked_conditions.includes(ach.id)) continue;
      if (ach.condition.type === 'event' && ach.condition.event === eventName) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
    }

    this.save(meta);
    return newUnlocks;
  }

  static recordNightEnd({ night, stats, rating, totalExcellentRun, penaltyCount }) {
    const meta = this.load();
    const newUnlocks = [];

    meta.total_excellent_ever += stats.excellent || 0;

    for (const ach of MetaProgressionSystem._achievements) {
      if (meta.unlocked_conditions.includes(ach.id)) continue;
      const c = ach.condition;

      if (c.type === 'night_rank' && c.night === night &&
          MetaProgressionSystem._rankGe(rating, c.min_rank)) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'excellent_in_run' && totalExcellentRun >= c.count) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'reach_night_no_penalties' && night >= c.night && penaltyCount === 0) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
    }

    this.save(meta);
    return newUnlocks;
  }

  static recordRunEnd({ nights, score, rank, reason, totalExcellentRun, endingType }) {
    const meta = this.load();
    const newUnlocks = [];

    if (reason === 'completed') meta.runs_completed++;
    else meta.runs_failed++;

    // Фиксируем увиденную концовку
    if (endingType && reason === 'completed' && !meta.endings_seen.includes(endingType)) {
      meta.endings_seen.push(endingType);
    }

    if (score > meta.best_score) meta.best_score = score;
    if (!meta.best_rank || MetaProgressionSystem._rankGe(rank, meta.best_rank)) {
      meta.best_rank = rank;
    }
    if (nights > meta.nights_reached_max) meta.nights_reached_max = nights;
    if (totalExcellentRun > meta.max_excellent_in_one_run) {
      meta.max_excellent_in_one_run = totalExcellentRun;
    }

    meta.run_history.unshift({
      date: new Date().toISOString().split('T')[0],
      nights, rank, score, reason
    });
    if (meta.run_history.length > 5) meta.run_history = meta.run_history.slice(0, 5);

    const totalRuns = meta.runs_completed + meta.runs_failed;

    for (const ach of MetaProgressionSystem._achievements) {
      if (meta.unlocked_conditions.includes(ach.id)) continue;
      const c = ach.condition;
      if (c.type === 'rank_reached' && MetaProgressionSystem._rankGe(rank, c.rank)) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'runs_count' && totalRuns >= c.count) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'completed_runs' && meta.runs_completed >= c.count) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'ending_reached' && reason === 'completed' && endingType === c.ending) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
      if (c.type === 'all_endings_seen' && reason === 'completed' &&
          ['neutral', 'control', 'resistance'].every(e => meta.endings_seen.includes(e))) {
        this._applyUnlock(meta, ach, newUnlocks);
      }
    }

    this.save(meta);
    return newUnlocks;
  }

  static getAvailableDreams(allDreams) {
    const meta = this.load();
    return allDreams.filter(d => !d.locked || meta.unlocked_dreams.includes(d.id));
  }

  static _applyUnlock(meta, ach, list) {
    meta.unlocked_conditions.push(ach.id);
    if (ach.grants && ach.grants.dream_id &&
        !meta.unlocked_dreams.includes(ach.grants.dream_id)) {
      meta.unlocked_dreams.push(ach.grants.dream_id);
    }
    list.push(ach);
  }

  static rollArchiveNote(allNotes, currentNight = 10) {
    if (!allNotes || allNotes.length === 0) return null;
    if (Math.random() > 0.40) return null;

    const meta  = this.load();
    const found = meta.archive_notes_found || [];

    const eligible = allNotes.filter(n => {
      if (found.includes(n.id)) return false;
      const u = n.unlock || {};
      if (u.type === 'random') return true;
      if (u.type === 'on_night') return currentNight >= (u.min_night || 1);
      return false;
    });
    if (eligible.length === 0) return null;

    const note = eligible[Math.floor(Math.random() * eligible.length)];
    meta.archive_notes_found = [...found, note.id];
    this.save(meta);
    return note;
  }

  static unlockNotesForEnding(allNotes, endingType) {
    if (!allNotes) return [];
    const meta  = this.load();
    const found = meta.archive_notes_found || [];
    const newly = [];

    allNotes.forEach(n => {
      if (found.includes(n.id)) return;
      const u = n.unlock || {};
      let unlock = false;
      if (u.type === 'on_ending' && u.ending === endingType) unlock = true;
      if (u.type === 'on_all_endings') {
        const seen = [...(meta.endings_seen || [])];
        if (!seen.includes(endingType)) seen.push(endingType);
        if (['neutral', 'control', 'resistance'].every(e => seen.includes(e))) unlock = true;
      }
      if (unlock) { newly.push(n); found.push(n.id); }
    });

    meta.archive_notes_found = found;
    this.save(meta);
    return newly;
  }

  static unlockNotesForEvent(allNotes, eventName) {
    if (!allNotes) return [];
    const meta  = this.load();
    const found = meta.archive_notes_found || [];
    const newly = [];

    allNotes.forEach(n => {
      if (found.includes(n.id)) return;
      const u = n.unlock || {};
      if (u.type === 'on_event' && u.event === eventName) {
        newly.push(n); found.push(n.id);
      }
    });

    meta.archive_notes_found = found;
    this.save(meta);
    return newly;
  }

  static _rankGe(a, b) {
    const order = ['D', 'C', 'B', 'A', 'S'];
    return order.indexOf(a) >= order.indexOf(b);
  }
}

MetaProgressionSystem._achievements = [];
