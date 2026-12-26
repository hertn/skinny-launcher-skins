// The librarian. `node robot/robot.mjs issue` handles one "Add a skin" form, `node robot/robot.mjs nightly` looks at every listed skin again.
// It only reads data: nothing from a skin is ever run. Nothing here needs a package.
import fs from 'fs'; import path from 'path'; import http from 'http'; import os from 'os'; import { spawn } from 'child_process';
import { checkSkin, kind, NAME } from './schema.mjs';

const env = process.env, API = env.API || 'https://api.github.com', RAW = env.RAW || 'https://raw.githubusercontent.com', ROOT = env.ROOT || path.join(import.meta.dirname, '..'), HOME = env.GITHUB_REPOSITORY || 'hertn/skinny-launcher-skins';
const PAUSE = Number(env.PAUSE || 3000), COUNTER = env.COUNTER || 'https://hertn.goatcounter.com', MOST = 25 << 20, FILES = 200, EACH = 20, LIST = path.join(ROOT, 'docs/skins.json');
const nap = ms => new Promise(r => setTimeout(r, ms));
/** The maker's mistake, with an answer for them. Any other error is ours or GitHub's and changes nothing. */
class Refused extends Error {}
class Gone extends Refused {}
const refuse = why => { throw new Refused(why); };

/** Reads something. GitHub is sometimes busy for a moment, so it is asked up to 4 times. */
async function read(url, options = {}, seconds = 30) {
  for (let n = 1; ; n++) {
    let r, wrong; try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(seconds * 1000) }); if (r.status < 500 && r.status !== 429) return r; } catch (e) { wrong = e; }
    if (n === 4) { if (wrong) throw wrong; return r; } await nap(n * PAUSE);
  }
}
async function api(where, options = {}) {
  const ask = options.method ? (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(30000) }) : read;   // a comment must not be written twice
  const r = await ask(API + where, { ...options, headers: { accept: 'application/vnd.github+json', authorization: 'Bearer ' + env.GITHUB_TOKEN, 'user-agent': 'skin-library' } });
  if (r.status === 404 || r.status === 451 || r.status === 409) throw new Gone('I cannot find that repository. It has to be public and not empty.');
  if (!r.ok) throw Error(`GitHub answered ${r.status} for ${where}`); return r.status === 204 ? null : r.json();
}
const encoded = p => p.split('/').map(encodeURIComponent).join('/');
export const base = s => `${RAW}/${s.repo}/${s.sha}/${s.path ? encoded(s.path) + '/' : ''}`;

/** https://github.com/owner/repo, or a folder in it: .../tree/branch/folder */
export function readLink(text) {
  const m = /^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?(?:\/tree\/([A-Za-z0-9._-]+)(?:\/([^?#]*))?)?\/?$/.exec(text.trim());
  if (!m || m[2] === '.' || m[2] === '..') refuse('The link should look like `https://github.com/you/your-skin`, or `https://github.com/you/your-repo/tree/main/your-skin` for a folder.');
  let folder; try { folder = decodeURIComponent(m[4] || '').replace(/\/+$/, ''); } catch { refuse('I cannot read that link.'); }
  if (folder.split('/').some(p => p && (!NAME.test(p) || p === '..'))) refuse('Folder names may use only letters, digits, spaces, `.`, `-` and `_`.');
  return { repo: m[1] + '/' + m[2], branch: m[3] || '', path: folder };
}

/** From the form: up to 5 plain words. GitHub writes "_No response_" when it is left empty. */
export const readKeywords = body => { const line = /### Keywords\s+([^\n]*)/.exec(body)?.[1] || ''; return /^(_No response_|###)/.test(line) ? [] : [...new Set(line.toLowerCase().split(',').map(w => w.replace(/[^\p{L}\p{N} :-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim()).filter(Boolean))].slice(0, 5); };
/** What the skin itself tells, so that filters work without any keywords. */
const traits = s => [s.apps.layout, s.screen === '4:3' && '4:3', (s.apps.pixels || s.background.scene) && 'pixel art', s.background.videos?.length && 'video', s.sounds && 'sounds', s.icons && 'app icons'].filter(Boolean);
const blocked = () => fs.readFileSync(path.join(ROOT, 'blocked.txt'), 'utf8').split('\n').map(l => l.replace(/#.*/, '').trim().toLowerCase()).filter(Boolean);
const isBlocked = (repo, list = blocked()) => list.includes(repo.toLowerCase()) || list.includes(repo.split('/')[0].toLowerCase());

const SHOT = 'screenshot.jpg';
/** Width and height of a JPEG, or zeros when it is something else. */
export function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return [0, 0];
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  return [0, 0];
}

/** Reads and checks a skin at the newest state of its branch. Gives its entry for the list. */
export async function inspect({ repo, branch, path: folder }, known) {
  const about = await api('/repos/' + repo); if (about.private) throw new Gone('That repository is not public.');
  const real = about.full_name, on = branch || about.default_branch; if (isBlocked(real)) refuse('This skin or account is not allowed in the library.');
  const commit = await api(`/repos/${real}/commits/${encodeURIComponent(on)}`); if (known?.traits && known.version != null && known.sha === commit.sha) return known;
  const top = await api(`/repos/${real}/git/trees/${commit.sha}${folder ? '?recursive=1' : ''}`), lead = folder ? folder + '/' : '';
  const inside = top.tree.filter(t => t.path.startsWith(lead) && !t.path.slice(lead.length).includes('/')).map(t => ({ ...t, name: t.path.slice(lead.length) }));
  if (!inside.some(t => t.name === 'skin.json' && t.type === 'blob')) throw new Gone(top.truncated ? 'That repository is too big to look through. Put the skin in one of its own.' : `There is no \`skin.json\` ${folder ? 'in that folder' : 'at the top of that repository. If the skin is in a folder, open the folder on GitHub and copy that address'}.`);
  const entry = { repo: real, branch, path: folder, sha: commit.sha };
  const get = async name => {
    const t = inside.find(x => x.name === name); if (!t) refuse(`The file "${name}" is not in the skin.`); if (t.type !== 'blob' || t.mode === '120000') refuse(`"${name}" is not a normal file.`);
    if (t.size > MOST) refuse('The skin is bigger than 25 MB.'); const r = await read(base(entry) + encodeURIComponent(name), {}, 60); if (!r.ok) throw Error(`GitHub answered ${r.status} for a file`); return Buffer.from(await r.arrayBuffer());
  };
  const text = await get('skin.json'); if (text.length > 200000) refuse('`skin.json` is too long.');
  let found; try { found = checkSkin(text.toString('utf8')); } catch (e) { refuse(e.message + '.'); }
  // only files the skin uses, and its text files, go into the download. Anything else in the repository stays there
  const extra = inside.filter(t => t.type === 'blob' && t.mode !== '120000' && /^(CREDITS|LICEN[SC]E|OFL)(\.txt|\.md)?$/i.test(t.name) && t.size < 100000).map(t => t.name), names = [...new Set(['skin.json', ...found.files.keys(), ...extra])];
  if (names.length > FILES) refuse(`The skin has more than ${FILES} files.`);
  if (names.reduce((n, f) => n + (inside.find(t => t.name === f)?.size || 0), 0) > MOST) refuse('The skin is bigger than 25 MB.');
  let size = text.length; for (const f of names.slice(1)) { const b = await get(f); size += b.length; const wanted = found.files.get(f), is = kind(b); if (wanted ? is !== wanted : b.includes(0)) refuse(wanted ? `"${f}" should be a ${wanted}, but it is ${is === 'unknown' ? 'something else' : 'a ' + is}.` : `"${f}" is not a text file.`); }
  // a real picture of the skin on a TV, for the library only: it does not go into the download
  if (inside.some(t => t.name === SHOT)) { const b = await get(SHOT), [w, h] = jpegSize(b); if (b.length > 1 << 20 || w < 960 || w > 1920 || Math.abs(w / h - 16 / 9) > .01) refuse(`"${SHOT}" should be a JPEG in the shape of a TV (16:9), 960 to 1920 dots wide and at most 1 MB.`); }
  return Object.assign(entry, { name: found.skin.name.trim(), version: found.skin.version || '', files: names, size, traits: traits(found.skin) });
}

/** The preview: the skin drawn by the same code as the try-on page. A picture or font that does not open is found here. */
export async function draw(entry) {
  const site = env.LAUNCHER || path.join(ROOT, 'launcher/docs'), server = http.createServer((q, a) => { if (q.url === '/try.js') { a.setHeader('content-type', 'text/javascript'); a.end(fs.readFileSync(path.join(site, 'try.js'))); } else { a.setHeader('content-type', 'text/html'); a.end('<!DOCTYPE html><meta charset=utf-8><script src=/try.js></script>'); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skin-'));
  const chrome = spawn(env.CHROME || 'google-chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', 'about:blank'], { stdio: 'ignore' }); let died = false; chrome.on('error', () => died = true); chrome.on('exit', () => died = true);
  try {
    const file = path.join(dir, 'DevToolsActivePort'); for (let i = 0; !fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes('\n'); i++) { if (died || i > 150) throw Error('the browser did not start'); await nap(100); }
    let page; for (let i = 0; !page; i++) { if (i > 100) throw Error('the browser has no page'); page = (await (await fetch(`http://127.0.0.1:${fs.readFileSync(file, 'utf8').split('\n')[0]}/json`)).json()).find(t => t.type === 'page' && t.webSocketDebuggerUrl); if (!page) await nap(100); }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('no contact with the browser')); });
    let n = 0; const waiting = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result || {}); }; const send = (method, params = {}) => new Promise((ok, no) => { const id = ++n; waiting.set(id, ok); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => no(Error('the browser took too long')), 60000).unref(); });
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` }); for (let i = 0; i < 50; i++) { const r = await send('Runtime.evaluate', { expression: 'typeof snapshot' }); if (r.result?.value === 'function') break; if (i === 49) throw Error('the player did not load'); await nap(100); }
    const r = await send('Runtime.evaluate', { expression: `snapshot(${JSON.stringify(base(entry))}).then(p => ({ p }), e => ({ e: String(e && e.message || e) }))`, awaitPromise: true, returnByValue: true }), v = r.result?.value;
    if (!v?.p?.startsWith('data:image/jpeg;base64,')) refuse('A picture or font in the skin does not open' + (v?.e ? `: ${v.e.replace(/[`@<>]/g, '').slice(0, 150)}` : '') + '.');
    const own = await read(base(entry) + SHOT, {}, 60); if (own.ok) return Buffer.from(await own.arrayBuffer()); if (own.status !== 404) throw Error(`GitHub answered ${own.status} for a file`);   // checked in inspect, and this is the same version
    return Buffer.from(v.p.split(',')[1], 'base64');
  } finally { chrome.kill(); server.close(); await nap(200); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
}

const load = () => JSON.parse(fs.readFileSync(LIST, 'utf8')), idOf = s => (s.repo + (s.path ? '/' + s.path : '')).toLowerCase(), previewOf = s => idOf(s).replace(/[^a-z0-9]+/g, '-') + '.jpg', today = () => new Date().toISOString().slice(0, 10);
function save(list) {
  fs.writeFileSync(LIST, '[' + list.map(s => '\n  ' + JSON.stringify(s)).join(',') + '\n]\n'); const used = new Set(list.map(s => s.preview)), dir = path.join(ROOT, 'docs/previews');
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.jpg') && !used.has(f)) fs.rmSync(path.join(dir, f));
}
function put(list, entry, picture) { const file = previewOf(entry), old = list.findIndex(s => idOf(s) === idOf(entry)), done = { ...entry, keywords: entry.keywords || list[old]?.keywords || [], preview: file, added: old < 0 ? today() : list[old].added, updated: today() }; fs.writeFileSync(path.join(ROOT, 'docs/previews', file), picture); if (old < 0) list.unshift(done); else list[old] = done; }
function drop(list, s) { list.splice(list.indexOf(s), 1); }

export async function issue() {
  const { issue } = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8')), body = issue.body || '', at = `/repos/${HOME}/issues/${issue.number}`;
  const quiet = issue.user.login.toLowerCase() === HOME.split('/')[0].toLowerCase();   // every answer is an email: the owner of the library reads the log instead
  const answer = async (text, state, reason) => { if (quiet) return console.log(text); await api(at + '/comments', { method: 'POST', body: JSON.stringify({ body: text }) }); await api(at, { method: 'PATCH', body: JSON.stringify({ state, state_reason: reason }) }); };
  try {
    const link = readLink(/### Link to your skin\s+(\S+)/.exec(body)?.[1] || ''); if ((body.match(/- \[x\]/gi) || []).length < 3) refuse('Please tick all the boxes.');
    if (link.repo.split('/')[0].toLowerCase() !== issue.user.login.toLowerCase()) refuse('The repository has to be your own, on the account you are writing from.');
    const list = load(), entry = await inspect(link), old = list.find(s => idOf(s) === idOf(entry)), owner = entry.repo.split('/')[0].toLowerCase();
    // the name can differ from the link when a repository was moved to someone else
    if (owner !== issue.user.login.toLowerCase()) refuse('The repository has to be your own, on the account you are writing from.');
    if (!old && list.filter(s => s.repo.split('/')[0].toLowerCase() === owner).length >= EACH) refuse(`You have ${EACH} skins in the library already, and that is the most.`);
    entry.keywords = readKeywords(body); put(list, entry, await draw(entry)); save(list); if (quiet) return;
    fs.writeFileSync(path.join(ROOT, 'answer.json'), JSON.stringify({ at, text: `Your skin is in the library: https://hertn.github.io/skinny-launcher-skins/ (it can take a few minutes to show).\n\nWhen you change it, the library follows within a day. To take it out, delete the repository or make it private.` }));
  } catch (e) { if (!(e instanceof Refused)) { await answer('Something went wrong on my side, not with your skin. Edit this issue to try again.', 'open', null); throw e; } await answer(`${e.message}\n\nFix it, then edit this issue (any change will do) and I will look again.`, 'closed', 'not_planned'); }
}
/** Said only after the new list is really saved. */
export async function done() { const f = path.join(ROOT, 'answer.json'); if (!fs.existsSync(f)) return; const { at, text } = JSON.parse(fs.readFileSync(f)); await api(at + '/comments', { method: 'POST', body: JSON.stringify({ body: text }) }); await api(at, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) }); }

/** Downloads of the last 30 days and of all time, as the page counted them with GoatCounter. Without an answer the old numbers stay. */
async function downloads(list) {
  const file = path.join(ROOT, 'docs/downloads.json'), out = {}, from = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const ask = async (s, when) => { await nap(300); const r = await fetch(`${COUNTER}/counter/${encodeURIComponent('skin-download/' + idOf(s))}.json${when}`, { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return 0; if (!r.ok) throw Error(`the counter answered ${r.status}`); return Number(String((await r.json()).count).replace(/\D/g, '')) || 0; };
  try { for (const s of list) out[idOf(s)] = [await ask(s, '?start=' + from), await ask(s, '')]; } catch (e) { console.log('no download numbers:', e.message); return; }
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
}

export async function nightly() {
  const list = load(), no = blocked(), before = list.length; let wrong = 0, gone = 0;
  for (const s of [...list]) {
    if (isBlocked(s.repo, no)) { drop(list, s); console.log('blocked', idOf(s)); continue; }
    try { const now = await inspect(s, s); if (now === s) continue; if (idOf(now) !== idOf(s)) { drop(list, s); console.log('moved away', idOf(s)); continue; } put(list, now, await draw(now)); console.log('updated', idOf(s)); }
    catch (e) { if (e instanceof Gone) { gone++; drop(list, s); console.log('gone', idOf(s)); } else if (e instanceof Refused) console.log('kept the old version of', idOf(s), '-', e.message); else { wrong++; console.log('could not look at', idOf(s), '-', e.message); } }
  }
  // GitHub also says "not found" when it has trouble. That must not empty the library
  if (gone > 3 && gone > before / 3) throw Error(`${gone} of ${before} skins are gone at once. Nothing was changed`);
  save(list); await downloads(list); fs.writeFileSync(path.join(ROOT, 'docs/checked.txt'), today().slice(0, 7) + '\n');   // changes once a month: GitHub stops the timer of a repository where nothing happens for 60 days
  if (wrong) process.exitCode = 1;
}

if (process.argv[1] === import.meta.filename) await ({ issue, nightly, done })[process.argv[2]]();
