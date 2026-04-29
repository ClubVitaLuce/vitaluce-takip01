// Vita Luce — Data store (localStorage-backed)
const STORAGE_KEY = 'vitaluce-data-v1';

const Store = (() => {
  let state = null;
  const listeners = [];

  async function load() {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      try { state = JSON.parse(cached); return state; } catch (e) {}
    }
    // First load: pull seed.json
    const res = await fetch('data/seed.json');
    state = await res.json();
    save();
    return state;
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    listeners.forEach(fn => fn(state));
  }

  function get() { return state; }
  function subscribe(fn) { listeners.push(fn); }

  // CRUD helpers
  function nextId(collection, prefix, padLen = 4) {
    const ids = state[collection].map(x => x.id || '');
    let max = 0;
    ids.forEach(id => {
      const m = id.match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1]));
    });
    return `${prefix}${String(max + 1).padStart(padLen, '0')}`;
  }

  function add(collection, item) {
    state[collection].push(item);
    save();
  }
  function update(collection, id, patch) {
    const idx = state[collection].findIndex(x => x.id === id);
    if (idx >= 0) {
      state[collection][idx] = { ...state[collection][idx], ...patch };
      save();
    }
  }
  function remove(collection, id) {
    state[collection] = state[collection].filter(x => x.id !== id);
    save();
  }

  // Computed helpers
  function clientById(id) {
    return state.clients.find(c => c.id === id);
  }
  function clientName(id) {
    const c = clientById(id);
    return c ? c.name : '';
  }
  function clientStats(id) {
    const sessions = state.sessions.filter(s => s.clientId === id);
    const completed = sessions.filter(s => s.status === 'Geldi');
    const payments = state.payments.filter(p => p.clientId === id);
    const fees = completed.reduce((sum, s) => sum + (parseFloat(s.fee) || 0), 0);
    const paid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    return {
      totalSessions: completed.length,
      firstSession: completed.length ? completed.map(s => s.date).sort()[0] : '',
      lastSession: completed.length ? completed.map(s => s.date).sort().slice(-1)[0] : '',
      totalPaid: paid,
      balance: Math.max(0, fees - paid)
    };
  }

  // Import / export
  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vitaluce-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(text) {
    const data = JSON.parse(text);
    if (!data.clients || !data.sessions) throw new Error('Geçersiz dosya formatı.');
    state = data;
    save();
  }

  function reset() {
    localStorage.removeItem(STORAGE_KEY);
    return load();
  }

  return {
    load, get, save, subscribe,
    nextId, add, update, remove,
    clientById, clientName, clientStats,
    exportJSON, importJSON, reset
  };
})();
