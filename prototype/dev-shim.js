// Local stand-in for the Claude artifact runtime (window.claude.use), so the prototype runs in any browser.
// Data is kept in this browser's localStorage and syncs between tabs.
// URL options:  ?owner=1 → driver view   ?user=priya → act as another rider   ?reset=1 → clear data
(function () {
  const q = new URLSearchParams(location.search);
  const KEY = 'carpool-proto-db';
  if (q.get('reset')) localStorage.removeItem(KEY);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let store = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(store));
  const docSubs = [], colSubs = [];
  const colSnap = c => ({ metadata: { fromCache: false }, docs: Object.keys(store).filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(k => ({ id: k.split('/')[1], data: () => store[k] })) });
  const docSnap = p => ({ exists: p in store, data: () => store[p] });
  const notify = () => { docSubs.forEach(([p, f]) => f(docSnap(p))); colSubs.forEach(([c, f]) => f(colSnap(c))); };
  window.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });
  const db = {
    doc: p => ({
      set: async v => { store[p] = JSON.parse(JSON.stringify(v)); save(); notify(); },
      delete: async () => { delete store[p]; save(); notify(); },
      get: async () => docSnap(p),
      onSnapshot: f => { docSubs.push([p, f]); setTimeout(() => f(docSnap(p)), 0); return () => {}; }
    }),
    collection: c => ({ onSnapshot: f => { colSubs.push([c, f]); setTimeout(() => f(colSnap(c)), 0); return () => {}; } })
  };
  const isOwner = q.get('owner') === '1';
  const uid = isOwner ? 'driver' : (q.get('user') || 'ravi');
  const nice = s => s.charAt(0).toUpperCase() + s.slice(1);
  const user = {
    isOwner: async () => isOwner,
    canEdit: async () => isOwner,
    id: async () => uid,
    me: async () => ({ id: uid, name: nice(uid) }),
    profiles: async ids => Object.fromEntries(ids.map(i => [i, { id: i, name: nice(i) }]))
  };
  window.claude = { use: async n => (n === 'db' ? db : n === 'user' ? user : null) };
})();
