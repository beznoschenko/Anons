// Звідки кнопка «Оновити» бере книжки. Якщо сайт живе не на GitHub Pages, постав повну адресу:
// https://raw.githubusercontent.com/<логін>/<репозиторій>/main/books.json
const BOOKS_URL = 'books.json';

// База для сторінки: books.json + власні зміни, що зберігаються лише в цьому браузері.
window.claude = (() => {
  const KEY = 'anonsy-2027';
  let base = {}, mine = {}, cb = () => {};
  try { mine = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}

  const emit = () => cb({
    docs: [...new Set([...Object.keys(base), ...Object.keys(mine)])]
      .filter(id => mine[id] !== null)
      .map(id => ({ id, data: () => ({ ...base[id], ...mine[id] }) }))
      .filter(d => d.data().title),
  });
  const put = (id, value) => {
    const next = { ...mine, [id]: value };
    localStorage.setItem(KEY, JSON.stringify(next)); // якщо не збереглося, сторінка покаже помилку
    mine = next;
    emit();
  };
  const pull = async () => {
    const r = await fetch(BOOKS_URL, { cache: 'no-store' });
    if (!r.ok) throw Error(r.status);
    const next = await r.json(), old = base;
    base = next;
    emit();
    const ids = Object.keys(next);
    return {
      added: ids.filter(i => !old[i]).length,
      changed: ids.filter(i => old[i] && JSON.stringify(old[i]) !== JSON.stringify(next[i])).length,
      removed: Object.keys(old).filter(i => !next[i]).length,
    };
  };
  const doc = path => {
    const id = path.split('/')[1];
    return {
      set: async d => put(id, d),
      // Зберігаємо лише змінені поля, щоб решта й далі оновлювалася з books.json.
      update: async d => put(id, Object.fromEntries(Object.entries({ ...mine[id], ...d })
        .filter(([k, v]) => (base[id]?.[k] ?? '') !== v))),
      delete: async () => put(id, null),
    };
  };
  const db = { doc, pull, collection: () => ({ onSnapshot: (ok, bad) => { cb = ok; pull().catch(bad); } }) };
  return { use: async name => name === 'db' ? db : null };
})();
