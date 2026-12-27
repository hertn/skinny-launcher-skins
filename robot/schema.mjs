// Everything a skin.json can hold, as in the app's Skin.kt and Scene.kt. test.mjs compares the words with the app's source.
// num(min, max), and a * after a word means it must be there.
const num = (min = -1e4, max = 1e4) => ({ num: [min, max] }), T = 'text', B = 'bool', C = 'colour', F = 'file', FONT = 'font', one = (...of) => ({ of }), list = item => ({ list: item });
const speed = num(.25, 4), size = num(8, 600), weight = num(100, 900), pos = num(0), wide = num(10), line = num(0, 40);
const words = { 'x*': num(), 'y*': num(), 'size*': size, weight, 'color*': C, align: one('left', 'right'), shadow: C, blink: B, idle: T, forward: T, back: T, font: FONT };
const picked = { grow: num(1, 2), border: C, borderWidth: line, color: C, background: C, shadow: num(0, 1), borderGap: line };
const frame = { 'x*': num(), 'y*': num(), 'width*': wide, corner: pos, border: C, borderWidth: line, background: C, teletext: B, height: wide, settings: F };
const overlay = { 'image*': F, x: num(), y: num() };
const thing = { 'image*': F, frames: num(1, 100), fps: num(0, 60), at: 'places', depth: num(0, 4), speed: num(-2000, 2000), every: num(0, 3600), shown: num(0, 3600), start: num(0, 3600), wave: num(0, 500), waveSeconds: num(.1, 600) };
const keys = { columns: num(1, 4), x: num(), y: num(), width: wide, height: wide, gap: pos, rowGap: pos, corner: pos, size: num(8, 200), valueSize: num(8, 200), weight, color: C, valueColor: C, shadow: C, background: C, iconSize: num(0, 400), iconColor: C, iconBackground: C, iconOn: C, iconLit: C, ownColors: B, shine: C, glass: B, bend: num(0, 200), push: num(0, 400), hideOff: B, style: one('side', 'stacked', 'icon'), iconX: pos, iconY: pos, textX: pos, textY: pos, overlay, selectedOverlay: overlay, selected: picked, font: FONT };
const { x, y, width, height, size: _size, color, selected, ...rest } = keys, BUTTONS = ['wifi', 'bluetooth', 'sleep', 'sound', 'inputs', 'accessibility', 'settings', 'off', 'note', 'search', 'controller', 'launcher', 'profile'], MORE = ['search', 'controller', 'launcher', 'profile'], each = rule => Object.fromEntries(BUTTONS.map(b => [b, rule]));
export const SKIN = {
  'name*': T, version: T, screen: one('16:9', '4:3'), font: FONT, uppercase: B, settingsName: T, clock: words, date: words, status: words, page: words,
  shelf: { 'title*': words, about: words, width: num(100), posters: { 'x*': num(), 'bottom*': num(), 'height*': num(50, 900), gap: pos, corner: pos, headingSize: num(8, 200), color: C, font: FONT, selected: picked }, hint: { 'y*': num(), seconds: num(0, 600), x: num(), text: T, size: num(8, 200), color: C, weight, font: FONT }, dots: num(0, 1080), shade: num(0, 1), seconds: num(3, 600), logo: { 'x*': num(), 'bottom*': num(), width: num(50), height: num(20) } },
  animations: { move: one('instant', 'smooth', 'bouncy', 'steps'), moveSpeed: speed, selected: one('none', 'pulse', 'glow', 'float', 'shake'), selectedSpeed: speed, open: one('none', 'fade', 'zoom', 'off', 'static'), openSpeed: speed, background: one('cut', 'fade', 'slide', 'static'), backgroundSpeed: speed },
  decorations: list({ glass: B, corner: pos, background: C, shine: C, bend: num(0, 200), push: num(0, 400), hug: pos, image: F, choices: list(F), text: T, 'x*': num(), 'y*': num(), width: pos, height: pos, solid: num(0, 1), sharp: B, frames: num(1, 100), fps: num(.1, 30), wave: num(0, 500), waveSeconds: num(.2, 600), blink: num(0, 60), size, color: C, weight, font: FONT, align: one('left', 'center', 'right'), room: pos, front: B, on: one('home', 'settings', 'both') }),
  icons: { any: F }, credits: { any: T },
  'apps*': { 'layout*': one('row', 'grid', 'list'), 'x*': num(), 'y*': num(), 'width*': wide, gap: pos, rowGap: pos, columns: num(1, 12), corner: pos, numbers: B, pages: num(0, 899), numberColor: C, rowHeight: pos, size, color: C, 'selected*': picked, shine: C, pixels: num(0, 20), spread: B, overlay, selectedOverlay: overlay, shape: num(.5, 3),
    dock: { 'x*': num(), 'y*': num(), 'width*': wide, 'height*': wide, corner: pos, background: C, open: num(0, 1000), names: B, glass: one('frosted', 'clear'), bend: num(0, 200), push: num(0, 400), shine: C, restOverlay: overlay, restSelectedOverlay: overlay }, font: FONT, name: { color: C, size: num(8, 200), show: one('selected', 'never'), font: FONT } },
  picture: frame, settingsButton: { 'x*': num(), 'y*': num(), 'size*': num(20, 400), 'color*': C, background: C, 'selected*': picked, corner: pos, image: F, ownColors: B, opens: one('settings', 'control'), choices: list(F), textSize: num(0, 200), font: FONT, gap: pos, names: { 'size*': num(8, 200), color: C }, buttons: list({ 'does*': one('inputs', 'store', 'skins', 'light', 'settings'), image: F, color: C, ownColors: B }) },
  controlCenter: { 'x*': num(), 'y*': num(), 'width*': num(100), corner: pos, pixels: num(0, 20), height: num(0, 1080), pad: pos, background: C, backgroundEnd: C, border: C, borderWidth: line, dim: num(0, 1), picture: overlay, foot: pos, open: one('slide', 'drop', 'fade', 'static'), clock: words, date: words, title: words, extra: list(one(...MORE)), start: one(...BUTTONS), hidesClock: B, blur: B,
    'buttons*': { ...rest, 'x*': num(), 'y*': num(), 'width*': wide, 'height*': wide, 'size*': num(8, 200), 'color*': C, 'selected*': picked }, note: keys, settings: keys, pieces: Object.fromEntries(BUTTONS.filter(b => b !== 'note').map(b => [b, { ...keys, 'x*': num(), 'y*': num() }])), names: each(T), icons: each(F) },
  dark: 'dark',
  'menu*': { 'x*': num(), 'y*': num(), 'width*': wide, 'rowHeight*': wide, 'size*': size, 'color*': C, corner: pos, background: C, rowBackground: C, preview: frame, 'title*': words, 'selected*': picked, font: FONT }, 'options*': frame,
  'background*': { image: F, color: C, shade: num(0, 1), shadeLeft: num(0, 1), videos: list(F), onMove: one('wind'), scene: { width: num(16, 1920), height: num(16, 1080), step: num(0, 1000), snow: num(0, 10), things: list(thing) } },
  effects: { scanlines: num(0, 10), static: num(0, 16), fringe: num(0, 10), roundScreen: num(0, 200), squiggle: B, glass: B, smooth: B }, sounds: { forward: F, back: F, open: F, close: F },
};
export const NAME = /^[A-Za-z0-9 _-][A-Za-z0-9 ._-]*$/;

/** The skin with [change] put over it, block by block. A list is replaced as a whole. */
const isBlock = v => v && typeof v === 'object' && !Array.isArray(v), over = (base, change) => { const r = { ...base }; for (const k of Object.keys(change)) if (k !== '__proto__') r[k] = isBlock(change[k]) && isBlock(base[k]) ? over(base[k], change[k]) : change[k]; return r; };

/** Checks a skin and gives the files it uses. Throws an Error that its maker can act on. */
export function checkSkin(text) {
  let skin; try { skin = JSON.parse(text); } catch (e) { throw Error('skin.json is not valid: a comma, quote or bracket is missing or extra'); }
  const files = new Map(), fail = (path, why) => { throw Error(`"${path}" ${why}`); };
  const file = (path, v) => { if (typeof v !== 'string' || !NAME.test(v)) fail(path, 'must be the name of a file in the skin folder'); files.set(v, /(^|\.)font$/.test(path) ? 'font' : /^sounds\./.test(path) ? 'sound' : /\.videos$/.test(path) ? 'video' : 'picture'); };
  const check = (path, v, rule) => {
    if (rule === T) { if (typeof v !== 'string') fail(path, 'must be text in quotes'); if (v.length > 200) fail(path, 'is too long'); }
    else if (rule === B) { if (typeof v !== 'boolean') fail(path, 'must be true or false'); }
    else if (rule === C) { if (!/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) fail(path, 'must be a colour like #ffe94a or #ffe94acc'); }
    else if (rule === F) file(path, v); else if (rule === FONT) { if (v !== 'sans') file(path, v); }
    else if (rule === 'dark') { if (!v || typeof v !== 'object' || Array.isArray(v)) fail(path, 'must be a block in { }'); }
    else if (rule === 'places') { if (!Array.isArray(v) || v.some(p => !Array.isArray(p) || p.length !== 2 || p.some(n => typeof n !== 'number'))) fail(path, 'must be a list of places like [[10, 20], [30, 40]]'); }
    else if (rule.num) { if (typeof v !== 'number') fail(path, 'must be a number'); if (v < rule.num[0] || v > rule.num[1]) fail(path, `must be between ${rule.num[0]} and ${rule.num[1]}`); }
    else if (rule.of) { if (!rule.of.includes(v)) fail(path, 'must be one of: ' + rule.of.join(', ')); }
    else if (rule.list) { if (!Array.isArray(v) || v.length > 200) fail(path, 'must be a list'); v.forEach(x => check(path, x, rule.list)); }
    else block(path, v, rule);
  };
  const block = (path, v, rules) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(path || 'skin.json', 'must be a block in { }');
    for (const k of Object.keys(rules)) if (k.endsWith('*') && v[k.slice(0, -1)] == null) fail((path ? path + '.' : '') + k.slice(0, -1), 'is missing');
    for (const [k, x] of Object.entries(v)) { const at = (path ? path + '.' : '') + k, rule = rules.any || (Object.hasOwn(rules, k) ? rules[k] : Object.hasOwn(rules, k + '*') ? rules[k + '*'] : null); if (!rule) fail(at.slice(0, 80), 'is not something a skin can set'); if (x !== null) check(at, x, rule); }
  };
  block('', skin, SKIN);
  if (skin.dark) { const { dark, ...light } = skin; try { block('', over(light, dark), { ...SKIN, dark: null }); } catch (e) { throw Error('In "dark": ' + e.message); } }
  if (skin.version && !/^\d{1,6}(\.\d{1,6}){0,3}$/.test(skin.version)) fail('version', 'must be a number like "1.0" or "1.2.3"');
  if (!skin.name.trim() || skin.name.length > 40) fail('name', 'must be 1 to 40 letters');
  for (const s of [skin, skin.dark || {}]) if (s.settingsButton?.buttons?.length && !s.settingsButton.buttons.some(b => b.does === 'settings')) throw Error('"settingsButton.buttons" needs one that does "settings"');
  for (const d of [...skin.decorations || [], ...skin.dark?.decorations || []]) if (d.glass ? d.image || d.text || !d.width || !d.height : !d.image === !d.text) throw Error('each of the "decorations" needs an "image" or a "text", and not both, or "glass" with "width" and "height"');
  for (const d of [...skin.decorations || [], ...skin.dark?.decorations || []]) if (d.choices?.length && (!d.choices.includes(d.image) || d.choices.length > 12)) throw Error('"choices" can have up to 12 pictures, and "image" must be one of them');
  for (const s of [skin, skin.dark || {}]) if (s.settingsButton?.choices?.length && (!s.settingsButton.choices.includes(s.settingsButton.image) || s.settingsButton.choices.length > 12)) throw Error('"settingsButton.choices" can have up to 12 pictures, and "image" must be one of them');
  if (skin.controlCenter?.pieces) for (const b of BUTTONS) if (b !== 'note' && !MORE.includes(b) && !skin.controlCenter.pieces[b] && !(b === 'settings' && skin.controlCenter.settings)) throw Error(`"controlCenter.pieces" has no place for "${b}"`);
  if (skin.apps.layout === 'list' && (skin.apps.rowHeight == null || skin.apps.size == null)) throw Error('a list needs "apps.rowHeight" and "apps.size"');
  return { skin, files };
}

const starts = (b, ...bytes) => bytes.every((x, i) => b[i] === x), word = (b, at, w) => b.subarray(at, at + w.length).toString('latin1') === w;
/** What a file really is, whatever it is called. */
export function kind(b) {
  if (starts(b, 0x89, 0x50, 0x4e, 0x47) || starts(b, 0xff, 0xd8, 0xff) || word(b, 0, 'RIFF') && word(b, 8, 'WEBP')) return 'picture';
  if (starts(b, 0, 1, 0, 0) || word(b, 0, 'OTTO') || word(b, 0, 'true')) return 'font';
  if (word(b, 0, 'RIFF') && word(b, 8, 'WAVE') || word(b, 0, 'OggS') || word(b, 0, 'ID3') || b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return 'sound';
  if (word(b, 4, 'ftyp') || starts(b, 0x1a, 0x45, 0xdf, 0xa3)) return 'video';
  return 'unknown';
}
