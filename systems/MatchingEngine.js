class MatchingEngine {
  static calculate(client, dream) {
    if (dream.buggy) {
      return Phaser.Math.Between(-20, 20);
    }
    // Особый протокол всегда даёт идеальный результат — в этом его соблазн
    if (dream.special_control) {
      return 25;
    }
    let score = 0;
    dream.tags.forEach(tag => {
      if (client.tags_preferred.includes(tag)) score += 10;
      if (client.tags_forbidden.includes(tag)) score -= 15;
    });
    return score;
  }

  static result(score) {
    if (score >= 20) return 'excellent';
    if (score > 0) return 'ok';
    return 'fail';
  }

  static pointsForResult(result) {
    if (result === 'excellent') return 30;
    if (result === 'ok') return 10;
    return 0;
  }

  static labelForResult(result) {
    if (result === 'excellent') return 'ОТЛИЧНО!';
    if (result === 'ok') return 'НЕПЛОХО';
    return 'ПРОВАЛ';
  }

  static colorForResult(result) {
    if (result === 'excellent') return '#4caf82';
    if (result === 'ok') return '#d4cfc8';
    return '#c94f4f';
  }
}
