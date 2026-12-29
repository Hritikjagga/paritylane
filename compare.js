// Compares two CSV exports by a key column. Runs in the browser; also loadable in Node for tests.
function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (quoted) throw new Error('A quoted value is never closed.');
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.length > 1 || r[0] !== '');
}

function compareCSV(oldText, newText, key) {
  const load = (text, label) => {
    const [head, ...body] = parseCSV(text);
    if (!head) throw new Error(label + ' file is empty.');
    if (new Set(head).size !== head.length) throw new Error(label + ' file repeats a column name.');
    const k = head.indexOf(key);
    if (k < 0) throw new Error(`${label} file has no column "${key}". Its columns: ${head.join(', ')}`);
    const map = new Map(), duplicates = [];
    body.forEach((r, i) => {
      if (r.length !== head.length) throw new Error(`${label} file, record ${i + 1}: expected ${head.length} values, found ${r.length}.`);
      if (map.has(r[k])) duplicates.push(r[k]);
      map.set(r[k], Object.fromEntries(head.map((h, j) => [h, r[j]])));
    });
    return { head, map, duplicates, count: body.length };
  };
  const a = load(oldText, 'Old'), b = load(newText, 'New');
  const shared = a.head.filter(h => h !== key && b.head.includes(h));
  const missing = [], changed = [];
  for (const [id, row] of a.map) {
    const other = b.map.get(id);
    if (!other) { missing.push(id); continue; }
    for (const col of shared) if (row[col] !== other[col]) changed.push({ id, col, was: row[col], now: other[col] });
  }
  const added = [...b.map.keys()].filter(id => !a.map.has(id));
  const onlyOld = a.head.filter(h => !b.head.includes(h));
  const onlyNew = b.head.filter(h => !a.head.includes(h));
  const duplicates = [...a.duplicates.map(id => 'old: ' + id), ...b.duplicates.map(id => 'new: ' + id)];
  return {
    oldRows: a.count, newRows: b.count, shared, missing, added, changed, onlyOld, onlyNew, duplicates,
    match: !(missing.length || added.length || changed.length || onlyOld.length || onlyNew.length || duplicates.length)
  };
}

if (typeof module !== 'undefined') module.exports = { parseCSV, compareCSV };
