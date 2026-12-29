const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text; // textContent only: file contents are never treated as HTML
  if (cls) n.className = cls;
  return n;
};

const SAMPLE_OLD = 'id,customer,amount,status\n1,Acme,120.50,paid\n2,Birch,80.00,open\n3,Cedar,42.10,paid\n4,Dune,15.00,open\n';
const SAMPLE_NEW = 'id,customer,amount,status\n1,Acme,120.50,paid\n2,Birch,80,open\n3,Cedar,42.10,refunded\n5,Elm,9.99,open\n';

function show(r) {
  const box = $('result');
  box.replaceChildren(el('p', r.match ? 'Match: no differences found.' : 'Not a match: check the differences below.', r.match ? 'ok' : 'bad'));
  box.append(el('p', `Old rows: ${r.oldRows}. New rows: ${r.newRows}. Columns compared: ${r.shared.length}.`));
  const line = (label, items) => {
    if (items.length) box.append(el('p', `${label} (${items.length}): ${items.slice(0, 20).join(', ')}${items.length > 20 ? ' …' : ''}`));
  };
  line('Missing in new', r.missing);
  line('Only in new', r.added);
  line('Columns only in old', r.onlyOld);
  line('Columns only in new', r.onlyNew);
  line('Repeated IDs (only the last row of each was compared)', r.duplicates);
  if (!r.changed.length) return;
  box.append(el('p', `Changed values: ${r.changed.length}${r.changed.length > 100 ? ' (first 100 shown)' : ''}`));
  const wrap = el('div', undefined, 'scroll'), table = el('table'), head = el('tr');
  ['ID', 'Column', 'Old', 'New'].forEach(h => head.append(el('th', h)));
  table.append(head);
  for (const c of r.changed.slice(0, 100)) {
    const tr = el('tr');
    [c.id, c.col, c.was, c.now].forEach(v => tr.append(el('td', v)));
    table.append(tr);
  }
  wrap.append(table);
  box.append(wrap);
}

const fail = e => $('result').replaceChildren(el('p', e.message, 'bad'));

$('sample').onclick = () => { $('key').value = 'id'; show(compareCSV(SAMPLE_OLD, SAMPLE_NEW, 'id')); };

$('run').onclick = async () => {
  try {
    const files = [$('old').files[0], $('new').files[0]];
    if (!files[0] || !files[1]) throw new Error('Choose both CSV files.');
    if (files.some(f => f.size > 5e6)) throw new Error('Each file must be under 5 MB.');
    const [a, b] = await Promise.all(files.map(f => f.text()));
    show(compareCSV(a, b, $('key').value.trim()));
  } catch (e) { fail(e); }
};

// GitHub Pages serves files only and cannot receive a form, so do not offer one there.
if (location.hostname.endsWith('.github.io')) {
  $('talk').hidden = true;
  document.querySelectorAll('a[href="#talk"]').forEach(a => a.remove());
}

$('lead').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, out = $('sent'), button = form.querySelector('button');
  button.disabled = true;
  try {
    // URL-encoded to "/" is what Netlify Forms accepts; server.js accepts the same locally.
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    });
    if (!res.ok) throw new Error('the server answered ' + res.status + '. Please try again.');
    form.reset();
    out.className = 'ok';
    out.textContent = 'Received. We will reply by email.';
  } catch (err) {
    out.className = 'bad';
    out.textContent = 'Not sent: ' + err.message;
  }
  button.disabled = false;
};
