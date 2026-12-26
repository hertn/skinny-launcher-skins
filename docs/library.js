'use strict';
// The skins stay with their makers. A download is put together here, from exactly the version the robot checked.
const $ = id => document.getElementById(id), make = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };
const ISSUES = 'https://github.com/hertn/skinny-launcher-skins/issues/new?template=report.yml', path = p => p.split('/').map(encodeURIComponent).join('/');
const base = s => 'https://raw.githubusercontent.com/' + s.repo + '/' + s.sha + '/' + (s.path ? path(s.path) + '/' : ''), size = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const id = s => (s.repo + (s.path ? '/' + s.path : '')).toLowerCase(), words = s => [...new Set([...(s.keywords || []), ...(s.traits || [])])];
const out = a => Object.assign(a, { target: '_blank', rel: 'noopener' });

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
const crc = b => { let c = -1; for (const v of b) c = TABLE[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
/** files: [name, bytes]. Stored, not squeezed: pictures and videos are small already. */
function zip(files) {
  const parts = [], index = []; let at = 0, indexSize = 0;
  for (const [name, b] of files) {
    const n = new TextEncoder().encode(name), head = (sign, more) => { const h = new DataView(new ArrayBuffer(more ? 46 : 30)), o = more ? 2 : 0; h.setUint32(0, sign, true); if (more) h.setUint16(4, 20, true); h.setUint16(4 + o, 20, true); h.setUint16(6 + o, 0x800, true); h.setUint16(12 + o, 0x5a21, true); h.setUint32(14 + o, sum, true); h.setUint32(18 + o, b.length, true); h.setUint32(22 + o, b.length, true); h.setUint16(26 + o, n.length, true); if (more) h.setUint32(42, at, true); return h; }, sum = crc(b);
    parts.push(head(0x04034b50), n, b); index.push(head(0x02014b50, true), n); at += 30 + n.length + b.length; indexSize += 46 + n.length;
  }
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, indexSize, true); end.setUint32(16, at, true); return new Blob([...parts, ...index, end], { type: 'application/zip' });
}
async function download(s, button) {
  button.disabled = true; button.textContent = 'Getting it…'; $('note').textContent = '';
  try {
    const folder = s.name.replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'skin', files = await Promise.all(s.files.map(async f => { const r = await fetch(base(s) + encodeURIComponent(f)); if (!r.ok) throw 0; return [folder + '/' + f, new Uint8Array(await r.arrayBuffer())]; }));
    files.push([folder + '/library.json', new TextEncoder().encode(JSON.stringify({ skin: id(s) }))]);   // so the TV can tell when there is a newer one
    const u = URL.createObjectURL(zip(files)); new Image().src = 'https://hertn.goatcounter.com/count?e=true&p=' + encodeURIComponent('skin-download/' + id(s)) + '&t=' + encodeURIComponent(s.name) + '&rnd=' + Math.random();   // counts the download, without cookies
     make('a', { href: u, download: folder + '.zip' }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  } catch { $('note').textContent = '"' + s.name + '" could not be downloaded. Its maker may have just taken it down.'; }
  button.disabled = false; button.textContent = 'Download';
}
function card(s) {
  const owner = s.repo.split('/')[0], get = make('button', { type: 'button', className: 'btn', textContent: 'Download' }); get.onclick = () => download(s, get);
  return make('li', {}, make('img', { src: 'previews/' + s.preview + '?' + s.sha.slice(0, 7), width: 960, height: 540, loading: 'lazy', alt: 'The skin ' + s.name + ' on a TV' }), make('div', { className: 'in' },
    make('div', {}, make('h2', { textContent: s.name }), make('p', {}, 'by ', out(make('a', { href: 'https://github.com/' + owner, textContent: owner })), (s.version ? ' · version ' + s.version : '') + ' · ' + size(s.size) + (count[id(s)]?.[1] ? ' · ' + count[id(s)][1] + (count[id(s)][1] === 1 ? ' download' : ' downloads') : '')), make('p', { className: 'words', textContent: words(s).join(' · ') })),
    make('div', { className: 'do' }, out(make('a', { className: 'btn primary', href: 'https://hertn.github.io/skinny-launcher/try.html?skin=' + encodeURIComponent(base(s)), textContent: 'Try it' })), get, out(make('a', { className: 'btn', href: 'https://github.com/' + s.repo + (s.path ? '/tree/HEAD/' + path(s.path) : ''), textContent: 'GitHub', ariaLabel: s.name + ' on GitHub' })), out(make('a', { className: 'bad', href: ISSUES + '&title=' + encodeURIComponent('Report: ' + s.name) + '&skin=' + encodeURIComponent(s.repo + (s.path ? '/' + s.path : '')), textContent: 'Report' })))));
}
let all = [], count = {}; const on = new Set();
const ORDER = { new: (a, b) => b.added.localeCompare(a.added), name: (a, b) => a.name.localeCompare(b.name), popular: (a, b) => (count[id(b)]?.[0] || 0) - (count[id(a)]?.[0] || 0), most: (a, b) => (count[id(b)]?.[1] || 0) - (count[id(a)]?.[1] || 0) };
function show() {
  const q = $('find').value.trim().toLowerCase(), some = all.filter(s => (s.name + ' ' + s.repo.split('/')[0] + ' ' + words(s).join(' ')).toLowerCase().includes(q) && [...on].every(w => words(s).includes(w))).sort(ORDER[$('sort').value]);
  $('list').replaceChildren(...some.map(card)); $('note').textContent = !all.length ? 'No skins yet. Yours can be the first.' : !some.length ? 'No skin fits that.' : some.length < all.length ? some.length + ' of ' + all.length + ' skins' : some.length + (some.length === 1 ? ' skin' : ' skins');
}
function tags() {
  const n = {}; for (const s of all) for (const w of words(s)) n[w] = (n[w] || 0) + 1;
  $('tags').replaceChildren(...Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)).slice(0, 16).map(w => { const b = make('button', { type: 'button', className: 'tag', textContent: w }); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { on.has(w) ? on.delete(w) : on.add(w); b.setAttribute('aria-pressed', on.has(w)); show(); }; return b; }));
}
$('find').oninput = $('sort').onchange = show;
const get = (f, none) => fetch(f).then(r => r.ok ? r.json() : none);
Promise.all([get('skins.json'), get('downloads.json', {}).catch(() => ({}))]).then(([list, n]) => {
  all = list; count = n; if (Object.values(n).some(x => x[1])) $('sort').prepend(make('option', { value: 'popular', textContent: 'Popular this month' }), make('option', { value: 'most', textContent: 'Most downloaded' }));
  tags(); show();
}).catch(() => { $('note').textContent = 'The list could not be loaded. Try again in a moment.'; });
