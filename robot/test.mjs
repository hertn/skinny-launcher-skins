// node robot/test.mjs <folder of the launcher project>. A pretend GitHub with good and bad skins; nothing goes on the internet.
import assert from 'assert'; import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path'; import { execFile } from 'child_process';
import { checkSkin, SKIN } from './schema.mjs'; import { readLink } from './robot.mjs';
const app = process.argv[2], skins = path.join(app, 'app/src/main/assets/skins'), read = (...p) => fs.readFileSync(path.join(...p));

// the same words as the app
const source = ['Skin.kt', 'Scene.kt'].map(f => read(app, 'app/src/main/java/app/skinnylauncher', f).toString()).join('\n'), mine = new Set(), theirs = new Set([...source.matchAll(/\b\w+\.(?:num|flag|str|file|files|color|block|blocks|points|needed)\("(\w+)"/g)].map(m => m[1]));
(function walk(o) { for (const [k, v] of Object.entries(o)) { if (k === 'num' || k === 'of') { if (Array.isArray(v)) continue; } if (k !== 'list' && k !== 'any') mine.add(k.replace('*', '')); if (v && typeof v === 'object') walk(v); } })(SKIN);
assert.deepEqual([...theirs].filter(k => !mine.has(k)), []); assert.deepEqual([...mine].filter(k => !theirs.has(k) && k !== 'font'), []);
for (const d of ['standard', 'vcr', 'village']) checkSkin(read(skins, d, 'skin.json').toString()); const standard = JSON.parse(read(skins, 'standard/skin.json')), bad = (change, why) => { const s = structuredClone(standard); change(s); assert.throws(() => checkSkin(JSON.stringify(s)), why); };
bad(s => s.script = 'x', /not something/); bad(s => s.clock.x = '5', /number/); bad(s => delete s.menu, /missing/); bad(s => s.background.image = '../x.png', /name of a file/); bad(s => s.apps.columns = 99, /between/); bad(s => s.font = 'http://x/y.ttf', /name of a file/); bad(s => s.constructor = {}, /not something/);
assert.deepEqual(readLink('https://github.com/ann/one/tree/main/my%20skin/'), { repo: 'ann/one', branch: 'main', path: 'my skin' }); for (const l of ['https://evil.com/ann/one', 'https://github.com/ann/one/tree/main/../x', 'https://github.com/ann/one?x', 'http://github.com/ann/one', 'https://github.com/ann/..', '$(id)']) assert.throws(() => readLink(l));

const dir = d => Object.fromEntries(fs.readdirSync(d).filter(f => !f.startsWith('.')).map(f => [f, read(d, f)])), village = dir(path.join(skins, 'village')), arcade = dir(path.join(app, 'examples/Space Arcade'));
const repos = {
  'ann/village': { ...village, 'README.md': Buffer.from('hi'), 'virus.apk': Buffer.from('PK') }, 'ann/many': Object.fromEntries(Object.entries(arcade).map(([k, v]) => ['skins/my arcade/' + k, v])),
  'bob/fake': { ...village, 'sky.png': Buffer.from('MZ this is a program') }, 'bob/broken': { ...village, 'sky.png': Buffer.concat([village['sky.png'].subarray(0, 60), Buffer.alloc(50)]) }, 'bob/typo': { ...village, 'skin.json': Buffer.from(village['skin.json'].toString().replace('"clock"', '"clokc"')) },
  'bob/lost': Object.fromEntries(Object.entries(village).filter(([k]) => k !== 'town.png')), 'bob/none': { 'a.txt': Buffer.from('a') }, 'eve/bad': village,
}, sha = {}; for (const r in repos) sha[r] = 'a'.repeat(39) + '1'; const heard = []; let down = false;
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]), json = o => { a.setHeader('content-type', 'application/json'); a.end(JSON.stringify(o)); }, no = c => { a.statusCode = c; a.end('{}'); }; a.setHeader('access-control-allow-origin', '*');
  if (q.method !== 'GET') { let b = ''; q.on('data', d => b += d).on('end', () => { heard.push([q.method, u, JSON.parse(b)]); json({}); }); return; }
  if (down) return no(down); let m; if (m = /^\/repos\/([^/]+\/[^/]+)$/.exec(u)) return repos[m[1]] ? json({ full_name: m[1], private: false, default_branch: 'main' }) : no(404);
  if (m = /^\/repos\/([^/]+\/[^/]+)\/commits\/main$/.exec(u)) return json({ sha: sha[m[1]] });
  if (m = /^\/repos\/([^/]+\/[^/]+)\/git\/trees\//.exec(u)) return json({ truncated: false, tree: Object.entries(repos[m[1]]).map(([p, b]) => ({ path: p, type: 'blob', mode: '100644', size: b.length })) });
  if (m = /^\/raw\/([^/]+\/[^/]+)\/\w{40}\/(.*)$/.exec(u)) return repos[m[1]]?.[m[2]] ? a.end(repos[m[1]][m[2]]) : no(404); no(404);
}); await new Promise(r => server.listen(0, '127.0.0.1', r)); const at = 'http://127.0.0.1:' + server.address().port;

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'library-')); fs.mkdirSync(path.join(ROOT, 'docs/previews'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'docs/skins.json'), '[]'); fs.writeFileSync(path.join(ROOT, 'blocked.txt'), '# none\neve\n');
const run = (what, event) => new Promise(ok => { const f = path.join(ROOT, 'event.json'); fs.writeFileSync(f, JSON.stringify(event || {})); execFile(process.execPath, [path.join(import.meta.dirname, 'robot.mjs'), what], { env: { ...process.env, API: at, RAW: at + '/raw', ROOT, GITHUB_EVENT_PATH: f, LAUNCHER: path.join(app, 'docs') } }, (e, out, err) => ok({ code: e ? e.code : 0, out: out + err })); });
const list = () => JSON.parse(read(ROOT, 'docs/skins.json')), ask = async (who, link, ticks = 3) => { heard.length = 0; const r = await run('issue', { issue: { number: 7, user: { login: who }, body: `### Link to your skin\n\n${link}\n\n### Rules\n\n${'- [X] yes\n'.repeat(ticks)}` } }); return { ...r, said: heard.find(h => h[0] === 'POST')?.[2].body, state: heard.find(h => h[0] === 'PATCH')?.[2] }; };

let r = await ask('Ann', 'https://github.com/ann/village'); assert.equal(r.code, 0, r.out); assert.equal(list().length, 1); assert(!list()[0].files.includes('virus.apk') && !list()[0].files.includes('README.md') && list()[0].files.includes('OFL.txt')); assert(read(ROOT, 'docs/previews', list()[0].preview).length > 20000);
assert.equal(r.said, undefined); await run('done'); assert.match(heard[0][2].body, /in the library/); assert.equal(heard[1][2].state, 'closed');
r = await ask('ann', 'https://github.com/ann/many/tree/main/skins/my%20arcade'); assert.equal(list().length, 2, r.said + r.out); assert.equal(list()[0].name, 'Space Arcade');
for (const [who, link, why, ticks] of [['bob', 'https://github.com/ann/village', /your own/], ['bob', 'https://github.com/bob/fake', /should be a picture/], ['bob', 'https://github.com/bob/broken', /does not open/], ['bob', 'https://github.com/bob/typo', /clokc/], ['bob', 'https://github.com/bob/lost', /town\.png/], ['bob', 'https://github.com/bob/none', /no `skin.json`/], ['bob', 'https://github.com/bob/nothing', /cannot find/], ['eve', 'https://github.com/eve/bad', /not allowed/], ['ann', 'https://github.com/ann/village', /tick/, 2], ['ann', 'hello', /should look like/]]) { r = await ask(who, link, ticks); assert.match(r.said || r.out, why); assert.equal(r.state.state, 'closed'); assert.equal(list().length, 2); }
down = 500; r = await ask('ann', 'https://github.com/ann/village'); assert.notEqual(r.code, 0); assert.match(r.said, /my side/); r = await run('nightly'); assert.notEqual(r.code, 0); assert.equal(list().length, 2); down = false;

sha['ann/village'] = 'b'.repeat(40); repos['ann/village']['skin.json'] = Buffer.from(repos['ann/village']['skin.json'].toString().replace('Snowy Village', 'Snowier Village')); delete repos['ann/many']; r = await run('nightly'); assert.equal(r.code, 0, r.out); assert.deepEqual(list().map(s => [s.name, s.sha[0]]), [['Snowier Village', 'b']]); assert.equal(fs.readdirSync(path.join(ROOT, 'docs/previews')).length, 1);
sha['ann/village'] = 'c'.repeat(40); repos['ann/village']['skin.json'] = Buffer.from('{'); r = await run('nightly'); assert.match(r.out, /kept the old/); assert.equal(list()[0].sha[0], 'b');
fs.writeFileSync(path.join(ROOT, 'blocked.txt'), 'Ann/Village # stolen\n'); await run('nightly'); assert.equal(list().length, 0);
fs.writeFileSync(path.join(ROOT, 'docs/skins.json'), JSON.stringify(Array.from({ length: 6 }, (_, i) => ({ repo: 'x/' + i, path: '', branch: '' })))); r = await run('nightly'); assert.notEqual(r.code, 0); assert.equal(list().length, 6);
server.close(); fs.rmSync(ROOT, { recursive: true }); console.log('all good');
