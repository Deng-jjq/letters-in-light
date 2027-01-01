// Run against the directory we actually deploy. Test both mounting paths.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const vm = require('node:vm');
const {createHash}=require('node:crypto');
const mobile=require('./mobile.cjs');
const root = path.join(__dirname, '..');
const live = path.join(root, 'studio', 'public');
const out = path.resolve(root,process.argv[2] || 'dist');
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
assert(Buffer.byteLength(html)<500000 && Buffer.byteLength(ending)<120000,'Inline asset regression');
for (const [page,original,prefix] of [[html,'index.html','./'],[ending,'ending.html','../']]) {
  const source=fs.readFileSync(path.join(live,original),'utf8');
  const exported=[...page.matchAll(/(\.\.?\/)s\/stills\/([0-9a-f]{16}\.\w+)/g)];
  const originals=[...source.matchAll(/data:(?:image\/jpeg|image\/webp|font\/woff2);base64,([\w+/=]+)/g)];
  assert.equal(exported.length,originals.length);
  for(const [i,[,base,name]] of exported.entries()){
    assert.equal(base,prefix);
    assert(read('s/stills/'+name).equals(Buffer.from(originals[i][1],'base64')),name);
  }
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
for (const line of read('checksums.sha256').toString().trim().split('\n')) {
  const [hash,name]=line.split('  ');
  assert.equal(hash,createHash('sha256').update(read(name)).digest('hex'),name);
}
const manifest=JSON.parse(html.match(/\}\)\((\[\[1,"\.\/s\/mobile\/[^\n]+\])\);/)[1]);
const exposed=new Set();
let motion=0, masters=0;
for(const [start,url,sizes] of manifest){
  const data=read(url);
  assert.equal(url,'./s/mobile/'+start+'.'+mobile.digest(data)+'.bin');
  motion+=data.length;
  let offset=0;
  for(const [i,length] of sizes.entries()){
    const id=start+i;
    assert(!exposed.has(id));exposed.add(id);
    const frame=data.subarray(offset,offset+length);
    offset+=length;
    assert.equal(frame.toString('ascii',0,4),'RIFF');
    assert.equal(frame.toString('ascii',8,12),'WEBP');
    assert.equal(frame.readUInt32LE(4)+8,length);
    const full=read(mobile.framePath(id));
    masters+=full.length;
    if(mobile.holds.has(id))assert(frame.equals(full),'Changed reading stop '+id);
  }
  assert.equal(offset,data.length);
}
for(const [first,last] of mobile.ranges)for(let i=first;i<=last;i++)assert(exposed.has(i),i);
assert.equal(exposed.size,918);
assert(manifest.length<=80 && motion<masters*.31);
console.log('OK  '+exposed.size+' mobile exposures, '+manifest.length+' requests, '+
  (100*(1-motion/masters)).toFixed(1)+'% fewer bytes. Full-resolution stops and original prints checked.');
console.log('OK  Both URL roots, scene data, letter, camera frames, '+songs.length+' recordings, radio and ending. '+
  (bytes/1048576).toFixed(1)+' MiB ready to publish.');
require('./test-reel.cjs')(manifest,read).catch(e=>{console.error(e);process.exitCode=1});
