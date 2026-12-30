// Package the local scene without a server, bundler, or outside network requests.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const mime = { '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const files = new Map();
function embed(file) {
  if (!files.has(file)) {
    const input = fs.readFileSync(path.join(__dirname, file));
    const type = mime[path.extname(file)];
    if (!type || !input.length) throw Error('Invalid local media: ' + file);
    files.set(file, 'data:' + type + ';base64,' + input.toString('base64'));
  }
  return files.get(file);
}
const script = read('ending.js');
new vm.Script(script, {filename:'ending.js'});
const out = read('index.html')
  .replace('<link rel="stylesheet" href="ending.css">', () => '<style>\n' + read('ending.css') + '\n</style>')
  .replace('<script src="ending.js"></script>', () => '<script>\n' + script + '\n</script>')
  .replace('href="../Window.html"', 'href="Window.html"')
  .replace(/assets\/[\w-]+\.(?:webp|svg|woff2)/g, embed);
if (out.includes('assets/') || /https?:\/\//i.test(out)) throw Error('Unbundled dependency');
if ([...files.keys()].filter(f => f.endsWith('.webp')).length !== 6) throw Error('Expected five photos and one illustrated note.');
new vm.Script(out.match(/<script>([\s\S]+)<\/script>/)[1], {filename:'Ending.html'});
const target = path.join(__dirname, '..', 'Ending.html');
fs.writeFileSync(target, out);
console.log('Ending.html', files.size, 'local assets,', Buffer.byteLength(out), 'bytes');
