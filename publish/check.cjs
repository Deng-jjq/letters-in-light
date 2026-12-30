// Run against the directory we actually deploy. Test both mounting paths.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const live = path.join(root, 'studio', 'public');
const out = path.join(root, 'dist');
const read = name => fs.readFileSync(path.join(out, name));
const same = (a, b) => assert(read(a).equals(fs.readFileSync(b)), a);
const html = read('index.html').toString();
const markup = html.replace(/<script>[\s\S]*?<\/script>/g, '');
const js = read('s/studio.js').toString();
const css = read('s/studio.css').toString();
const ending = read('ending/index.html').toString();
new vm.Script(js);
for (const page of [html, ending]) {
  for (const [,source] of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(source);
}
for (const prefix of ['/', '/letters-in-light/']) {
  const base = new URL('https://site.invalid' + prefix);
  function get(ref, from=base) {
    const url = new URL(ref, from);
    assert(url.origin === base.origin && url.pathname.startsWith(prefix), ref + ' escaped ' + prefix);
    const name = url.pathname.slice(prefix.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
    assert(read(name).length > 0, name);
    return url;
  }
  for (const [,ref] of markup.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    if (!ref.startsWith('data:') && !ref.startsWith('#')) get(ref);
  }
  for (const [,ref] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (!ref.startsWith('data:')) get(ref, new URL('s/studio.css',base));
  }
  const endURL = get('./ending/');
  for (const id of ['radioBack', 'replay']) {
    const [,href] = ending.match(new RegExp('id="' + id + '" href="([^"]+)"'));
    assert.equal(get(href, endURL).pathname, base.pathname);
  }
}
assert(html.includes('id="editSpread"') && html.includes('编辑本页'));
assert(js.includes('./ending/') && js.includes('./s/world/'));
for (const content of [html, js, css]) assert(!/["'(\x60]\/(?:s|ending)\//.test(content));
assert(!ending.includes("href = '/';"));
const mesh = JSON.parse(read('s/world/map.json'));
for (const [name, obj] of Object.entries(mesh)) {
  assert(read('s/world/' + name + '.webp').length > 100);
  if (obj.n) assert(read('s/world/' + name + '.dat').length >= obj.n * 6);
}
for (const screen of ['take','tall']) {
  for (const n of [0,176,330,400,612,689,690,792,830]) {
    const frame = screen + '/' + String(n).padStart(4,0) + '.webp';
    const alt = n >= 690 && n <= 792;
    same('film/'+frame, path.join(alt ? path.join(live,'station') : path.join(root,'preview','film'), frame));
  }
  for (const [dir,first,last] of [['ink',213,388],['letter',389,568]]) {
    for (let n=first; n<=last; n++) {
      const frame=dir+'/'+screen+'/'+String(n).padStart(4,0)+'.webp';
      same('s/'+frame, path.join(live,frame));
    }
  }
}
const songs = require('../studio/playlist.json');
for (const {key} of songs) {
  same('s/' + key + '.mp3', path.join(live,key+'.mp3'));
  for (const ext of ['.dat','-eq.dat']) {
    const asset='station/'+key+ext;
    assert(read('s/'+asset).equals(zlib.gunzipSync(fs.readFileSync(path.join(live,asset+'.gz')))));
  }
}
let bytes = 0;
for (const name of fs.readdirSync(out, {recursive:true})) {
  const info = fs.lstatSync(path.join(out, name));
  assert(!info.isSymbolicLink());
  if (!info.isFile()) continue;
  assert(!/\.(?:gz|cjs|py|ps1|cmd|env|key|pem)$/.test(name), name);
  bytes += info.size;
}
assert(bytes < 1e9);
console.log('OK  Both URL roots, scene data, letter, camera frames, '+songs.length+' recordings, radio and ending. '+
  (bytes/1048576).toFixed(1)+' MiB ready to publish.');
