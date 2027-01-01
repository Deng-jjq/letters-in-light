// Portable static edition with mobile transport and original fallback frames.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const mobile = require('./mobile.cjs');
const root = path.join(__dirname, '..');
const source = path.join(root, 'studio', 'public');
const film = path.join(root, 'preview', 'film');
const out = path.resolve(root,process.argv[2] || 'dist');
assert(out===path.join(root,'dist')||out.startsWith(path.join(root,'tmp')+path.sep));
const tracks = new Set(require('../studio/playlist.json').map(t => t.key));
if (fs.existsSync(out) && fs.readdirSync(out).length) {
  throw Error('dist must be empty. Archive the previous export or build in a fresh checkout.');
}
const files = new Set();
const checksums=[];
function put(name, data) {
  assert(!files.has(name), 'Duplicate export: ' + name);
  assert(/^[\w./-]+$/.test(name) && !name.includes('..') && !name.startsWith('/'));
  const target = path.join(out, name);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.writeFileSync(target, data, {flag:'wx'});
  files.add(name);
  checksums.push(createHash('sha256').update(data).digest('hex')+'  '+name);
}
function take(folder, name) {
  return fs.readFileSync(path.join(folder, name));
}
// Match only quoted URLs and CSS url() so embedded photographs are untouched.
function relative(text) {
  return text.replace(/(["'(\x60])\/s\//g, '$1./s/')
             .replace(/(["'])\/ending\/\1/g, '$1./ending/$1');
}
function asset(name, data) {
  const hash = createHash('sha256').update(data).digest('hex').slice(0,12);
  put('s/' + name, data);
  return './s/' + name + '?v=' + hash;
}
const js = relative(take(source, 'studio.js').toString());
const css = take(source, 'studio.css').toString().replace(/url\((["']?)\/s\//g, 'url($1./');
const main = relative(take(source,'index.html').toString())
  .replace('src="./s/studio.js"', 'src="' + asset('studio.js', js) + '"')
  .replace('href="./s/studio.css"', 'href="' + asset('studio.css', css) + '"');
const ending = take(source,'ending.html').toString()
  .replaceAll('href="/?view=radio"', 'href="../?view=radio"')
  .replaceAll('href="/"', 'href="../"')
  .replace("$('replay').href = '/';", "$('replay').href = '../';");
put('.nojekyll', '');
put('s/world/map.json', take(source, 'world/map.json'));
for (const screen of ['take','tall']) {
  const air = screen + '-air.mp4';
  put('film/' + air, take(film, air));
  for (const clip of ['arrive-', 'breeze-']) {
    const name = clip + screen + '.mp4';
    put('s/' + name, take(source, name));
  }
  const wide = 'wide-' + screen + '.webp';
  put('s/' + wide, take(source, wide));
  for (const frame of fs.readdirSync(path.join(film, screen))) {
    if (!/^\d{4}\.webp$/.test(frame)) continue;
    const id = parseInt(frame, 10);
    const folder = id >= 690 && id <= 792 ? path.join(source, 'station') : film;
    put('film/' + screen + '/' + frame, take(folder, path.join(screen, frame)));
  }
}
for (const dir of ['icons','ink','layers','letter','paper','prints','world']) {
  const folder = path.join(source,dir);
  for (const file of fs.readdirSync(folder, {recursive:true})) {
    const name = file.split(path.sep).join('/');
    if (!/\.(?:webp|jpg|svg|dat\.gz)$/.test(name)) continue;
    const raw = take(folder,file);
    // The local server adds Content-Encoding: gzip for surface and audio data.
    // A plain file server must instead return those bytes already expanded.
    put('s/' + dir + '/' + name.replace(/\.gz$/, ''), name.endsWith('.gz') ? gunzipSync(raw) : raw);
  }
}
for (const key of tracks) {
  assert(/^[a-z0-9-]+$/.test(key));
  put('s/' + key + '.mp3', take(source, key + '.mp3'));
  for (const ext of ['.dat', '-eq.dat']) {
    const name = 'station/' + key + ext;
    put('s/' + name, gunzipSync(take(source, name + '.gz')));
  }
}
async function finish(){
  const manifest=await mobile.build(out,put);
  const extract=mobile.stills(put);
  const home=mobile.enhance(extract(main,'./'),manifest,file=>take(source,'icons/'+file));
  put('index.html',home);
  put('ending/index.html',extract(ending,'../'));
  put('checksums.sha256',checksums.sort().join('\n')+'\n');
  console.log('Exported ' + files.size + ' files to '+path.relative(root,out)+'.');
}
finish().catch(err=>{console.error(err);process.exitCode=1});
