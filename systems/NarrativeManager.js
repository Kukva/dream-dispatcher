class NarrativeManager {

  // Возвращает клиента с применённым вариантом для текущей ночи
  static resolveClient(client, currentNight) {
    if (!client.variants) return client;
    const variant = NarrativeManager._pickVariant(client, currentNight);
    if (!variant) return client;
    return {
      ...client,
      description:    variant.description    ?? client.description,
      tags_preferred: variant.tags_preferred ?? client.tags_preferred,
      tags_forbidden: variant.tags_forbidden ?? client.tags_forbidden
    };
  }

  static _pickVariant(client, currentNight) {
    const v = client.variants;
    if (!v) return null;

    const save    = SaveSystem.load() || SaveSystem.defaultSave();
    const history = (save.client_history || {})[client.id] || [];

    const isFinal = client.appears_on_nights[client.appears_on_nights.length - 1] === currentNight;
    if (isFinal && v.final_visit) return v.final_visit;

    if (history.length === 0) return v.first_visit || null;

    const lastResult = history[history.length - 1].result;
    const wasGood    = lastResult === 'excellent' || lastResult === 'ok';
    return (wasGood ? v.after_good_dream : v.after_bad_dream) || v.first_visit || null;
  }

  // Записывает визит клиента в client_history
  static recordVisit(clientId, night, dreamId, result) {
    const save = SaveSystem.load() || SaveSystem.defaultSave();
    if (!save.client_history) save.client_history = {};
    if (!save.client_history[clientId]) save.client_history[clientId] = [];
    save.client_history[clientId].push({ night, dream_id: dreamId, result });
    SaveSystem.save(save);
  }

  // Возвращает историю конкретного клиента
  static getHistory(clientId) {
    const save = SaveSystem.load();
    return save ? (save.client_history || {})[clientId] || [] : [];
  }
}
