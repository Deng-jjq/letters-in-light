(() => {
const $ = id => document.getElementById(id);
const top_ = $('top'), row = $('row'), catcher = $('catch'), hint = $('hint'), copy = $('copy'), view = $('view'),
  fly = $('fly'), flip = $('flip'), front = $('front'), tools = $('tools'), tip = $('tip');
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const UPRIGHT = matchMedia('(max-aspect-ratio:21/20)');
const RATIO = .65, D2R = Math.PI / 180, GAP = 11;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const bez = (a, b, c, d) => x => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let l = 0, h = 1, m = .5;
  for (let i = 0; i < 22; i++) { m = (l + h) / 2; (3 * a * m * (1 - m) ** 2 + 3 * c * m * m * (1 - m) + m ** 3 < x) ? l = m : h = m; }
  return 3 * b * m * (1 - m) ** 2 + 3 * d * m * m * (1 - m) + m ** 3;
};
const inOut = bez(.42, 0, .58, 1), soft = bez(.16, .84, .3, 1), glide = bez(.45, 0, .15, 1);

// A number belongs to a print even after the prints are rearranged.
const PRINTS = [
  {
    id: 'sleeve', src: 'assets/01-sleeve.webp', title: '藏在袖口', focus: '48% 58%',
    alt: '用条纹袖口遮着脸，只露出一双眼睛',
    copy: '你把脸藏进袖口，\n眼睛却一直看着镜头。',
    note: '我猜你在笑。\n\n至于猜对了没有，\n下次见面，\n你再告诉我。',
    sign: 'Just a guess.'
  },
  {
    id: 'camera', src: 'assets/camera.webp', title: '窗边的相机', focus: '48% 52%',
    alt: '午后的光落在木桌上的银色胶片相机上',
    copy: '窗框的影子一点点往右挪，\n最后，停在快门上。',
    note: '难得给相机\n也拍一张。\n\n平时它总躲在\n照片的另一边。',
    sign: 'Behind the scenes.'
  },
  {
    id: 'card', card: true, title: '一张便签',
    alt: '画着胶卷小人的黑色手写便签',
    copy: '写到最后才想起，\n还有一件小事忘了问你。',
    note: '下次拍照，\n能不能把相机\n放在窗台上？\n\n定时十秒，\n够我跑到你身边。',
    sign: 'Ten seconds.'
  },
  {
    id: 'cap', src: 'assets/04-cap.webp', title: '粉色帽檐', focus: '46% 45%',
    alt: '戴粉色棒球帽，托着脸，帽檐下露出一只眼睛',
    copy: '帽檐再低一点，\n就看不见你偷偷瞄过来的那一眼了。',
    note: '只露出一只眼睛，\n还偏要嘟着嘴。\n\n这张我没舍得裁，\n帽檐也一起留下了。',
    sign: 'Peekaboo.'
  },
  {
    id: 'sun', src: 'assets/05-sun.webp', title: '晴天的绿', focus: '21% 48%',
    alt: '阳光照亮发梢，靠在绿叶旁微笑',
    copy: '叶子绿得发亮。\n你一笑，我才发现阳光落在了哪里。',
    note: '相纸背面，\n本来该写日期。\n\n记不清了，\n就写「晴天」吧。',
    sign: 'In the sun.'
  },
  {
    id: 'mirror', src: 'assets/06-mirror.webp', title: '镜子里的你', focus: '11% 40%',
    alt: '穿格子衬衫，别着蓝色发夹，对着镜子自拍',
    copy: '翻到最后这一张，\n按快门的人也在照片里。',
    note: '我正要写下\n「左边的蓝发夹」，\n\n才想起来，\n这张是在镜子里。',
    sign: 'Through your eyes.'
  }
];
const INTRO = '手账翻到了最后一页。\n这几张没贴进去的，也想给你看看。';
const SLOTS = [
  { x: 168, v: 283, a: 7, b: -3.5, z: 1 }, { x: 346, v: 207, a: -12.5, b: -4.5, z: 2 },
  { x: 593, v: 276, a: 4.5, b: 2.5, z: 3 }, { x: 811, v: 256, a: -8, b: 4.5, z: 5 },
  { x: 1018, v: 286, a: -6.5, b: 4, z: 4 }, { x: 1300, v: 250, a: 7.7, b: 4.5, z: 6 }
];
const cardHTML = '<div class="paper card"><p class="hand" lang="en"><span>Save a frame</span><span>for the two</span><span>of us.</span></p><div class="mascot"><div class="body"><img src="assets/mascot.webp" alt="" draggable="false"><span class="eye l"><i></i></span><span class="eye r"><i></i></span></div></div></div>';
const photoHTML = p => '<div class="paper"><div class="pic"><img src="' + p.src + '" alt="" style="object-position:' + p.focus + '" draggable="false"></div></div>';
const number = index => String(index + 1).padStart(2, '0');
const stage = $('stage'), index = $('index'), turnButton = $('turn');
PRINTS.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.to = p.id;
  b.innerHTML = '<span>' + number(i) + '</span>' + p.title;
  index.append(b);
});
if (location.protocol !== 'file:') $('replay').href = '/';
const say = [INTRO, ...PRINTS.map(p => p.copy)].map((t, i) => {
  const p = document.createElement('p'); p.textContent = t; if (!i) p.className = 'on'; else p.setAttribute('aria-hidden', 'true'); copy.append(p); return p;
});
const spring = v => ({ v, to: v, s: 0 });
const step = (o, k, c, dt) => { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { o.s += (k * (o.to - o.v) - c * o.s) * h; o.v += o.s * h; } if (Math.abs(o.to - o.v) < .002 && Math.abs(o.s) < .02) { o.v = o.to; o.s = 0; } };

const items = PRINTS.map((p, i) => {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'print'; el.setAttribute('aria-label', '打开第 ' + (i+1) + ' 张，' + p.alt);
  el.innerHTML = p.card ? cardHTML : photoHTML(p);
  el.dataset.print = p.id;
  el.setAttribute('aria-haspopup', 'dialog');
  row.append(el);
  const it = { p, i, el, slot: i, sf: spring(i), pop: { v: 0, from: 0, to: 0, t: 1 }, lean: spring(0), rl: spring(0), dx: spring(0), dy: spring(0), tilt: spring(0), intro: RM ? 1 : 0, front: false };
  el.addEventListener('focus', () => {
    if (el.matches(':focus-visible')) { if (rail) pos.to = it.slot; raise(it); }
  });
  el.addEventListener('blur', () => { if (!V && active === it && !pointerIn) raise(null); });
  el.addEventListener('click', () => { opener = el; open(it); });
  el.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { const n = items.find(o => o.slot === it.slot + d); if (n) n.el.focus(); e.preventDefault(); }
  });
  return it;
});
const cardItem = items.find(i => i.p.card);

let W = 0, H = 0, u = 1, pw = 0, ph = 0, rail = false, spread = 0, active = null, pointerIn = false, mouse = { x: innerWidth / 2, y: innerHeight / 3 };
const pos = spring(.48);
let drag = null, last = performance.now(), quiet = last, waveAmp = 0, started = 0;
let safeTop = 0;

function layout() {
  const r = top_.getBoundingClientRect(), tag = document.querySelector('.tag');
  W = r.width; H = r.height; rail = UPRIGHT.matches;
  u = parseFloat(getComputedStyle(tag).left) / (rail ? 21 : 53);
  // Use the longest caption. Hover, swipe and text changes share a single clear area.
  const copyEnd = copy.parentElement.offsetTop + copy.offsetTop + Math.max(...say.map(p => p.offsetHeight));
  safeTop = Math.max(tag.offsetTop + tag.offsetHeight, copyEnd) + Math.max(12, 15 * u);
  const room = Math.max(90, H - safeTop);
  if (rail) {
    pw = Math.min(184 * u, W * .49, (room - GAP * u) / (1 / RATIO + .082));
    spread = pw * .94;
  } else {
    pw = Math.min(W / 5.55, room / 1.42, 232 * u * clamp(H / u / 634, 1, 1.15));
  }
  hint.querySelector('span').textContent = rail ? '左右滑动，点开看背面' : '拖动换位，点开看背面';
  ph = pw / RATIO;
  row.style.setProperty('--pw', pw + 'px'); row.style.setProperty('--ph', ph + 'px'); row.style.setProperty('--u', u + 'px');
  catcher.style.top = Math.max(0, H - ph * 1.1) + 'px';
  sizeView();
}
function slotAt(f) {
  const a = clamp(Math.floor(f), 0, 5), b = Math.min(5, a + 1), t = f - a, A = SLOTS[a], B = SLOTS[b], q = {};
  for (const k of ['x', 'v', 'a', 'b']) q[k] = mix(A[k], B[k], t);
  return q;
}
/* rest and raised pose of a print, in row pixels, as centre + angle */
function pose(it, sf = it.sf.v) {
  const s = slotAt(sf), k = pw / 232, v = (rail ? Math.max(s.v, 252) : s.v) * k, sa = Math.sin(s.a * D2R), ca = Math.cos(s.a * D2R);
  const tx = rail ? W / 2 + (sf - pos.v) * spread : s.x / 1440 * W;
  const rest = { x: tx - (rail ? 0 : sa * ph / 2), y: H - v + ca * ph / 2, a: s.a };
  const sb = Math.abs(Math.sin(s.b * D2R)), cb = Math.cos(s.b * D2R);
  const half = (sb * pw + cb * ph) / 2;
  const up = { x: tx - (rail ? 0 : sa * ph * .28), y: Math.max(safeTop + half, H - GAP * u - half), a: s.b };
  return { rest, up };
}
function inside(px, py, c, below) {
  const a = -c.a * D2R, dx = px - c.x, dy = py - c.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= pw / 2 && ly >= -ph / 2 && (below || ly <= ph / 2);
}
function hit(px, py) {
  if (py < 0 || py > H) return null;
  if (active && inside(px, py, active.now || pose(active).up)) return active;
  for (const it of [...items].sort((a, b) => SLOTS[b.slot].z - SLOTS[a.slot].z)) {
    const q = pose(it, it.slot);
    if (inside(px, py, q.rest) || (it === active && inside(px, py, q.up, true))) return it;
  }
  return null;
}
function tween(it, to) { if (it.pop.to === to) return; it.pop = { v: it.pop.v, from: it.pop.v, to, t: RM ? 1 : 0, d: to ? .25 : .24 }; }
function raise(it) {
  if (active === it) return;
  active = it;
  for (const o of items) {
    tween(o, o === it ? 1 : 0);
    const d = it ? o.slot - it.slot : 0;
    o.lean.to = d ? Math.sign(d) * 20 / Math.abs(d) : 0; o.rl.to = d ? Math.sign(d) * 2.4 / Math.abs(d) : 0;
  }
  say.forEach((p, i) => { const on = i === (it ? it.i + 1 : 0); p.classList.toggle('on', on); on ? p.removeAttribute('aria-hidden') : p.setAttribute('aria-hidden', 'true'); });
  $('folio').textContent = it ? 'PRINT  ' + number(it.i) + '   /   06' : 'AFTERWORD';
  document.querySelectorAll('[data-to]').forEach(a => a.classList.toggle('on', !!it && a.dataset.to === it.p.id));
}

/* ---------- pointer on the row ---------- */
const local = e => { const r = top_.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const wake = () => { quiet = performance.now(); };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (e.pointerType === 'mouse') wake(); }, { passive: true });
catcher.addEventListener('pointermove', e => {
  const [x, y] = local(e);
  pointerIn = true;
  if (drag && drag.id === e.pointerId) return moveDrag(e, x, y);
  if (e.pointerType !== 'mouse') return;
  const it = hit(x, y); raise(it); catcher.style.cursor = it ? 'pointer' : '';
});
catcher.addEventListener('pointerleave', e => { if (drag || V) return; pointerIn = false; if (e.pointerType === 'mouse') raise(null); });
catcher.addEventListener('pointerdown', e => {
  if (e.button || drag) return; wake();
  const [x, y] = local(e), it = hit(x, y), touch = e.pointerType !== 'mouse';
  if (!it && !(rail || touch)) return;
  drag = { id: e.pointerId, it, x0: x, y0: y, x, y, t: e.timeStamp, vx: 0, vy: 0, on: false, swipe: rail || touch, p0: pos.v };
  try { catcher.setPointerCapture(e.pointerId); } catch (_) {}
});
function moveDrag(e, x, y) {
  const g = drag, dt = Math.max(1, e.timeStamp - g.t) / 1000; wake();
  g.vx = mix(g.vx, (x - g.x) / dt, .35); g.vy = mix(g.vy, (y - g.y) / dt, .35); g.x = x; g.y = y; g.t = e.timeStamp;
  if (!g.on && Math.hypot(x - g.x0, y - g.y0) > 6) {
    g.on = true;
    if (!g.swipe) { const c = g.it.now; g.ox = x - c.x; g.oy = y - c.y; g.it.front = true; raise(g.it); catcher.style.cursor = 'grabbing'; }
  }
  if (!g.on) return;
  if (g.swipe) {
    if (rail) { pos.v = pos.to = clamp(g.p0 - (x - g.x0) / spread, -.35, 5.35); pos.s = 0; raise(items.find(i => i.slot === clamp(Math.round(pos.v), 0, 5))); }
    else raise(hit(x, y) || active);
    return;
  }
  reorder(g.it, x - g.ox);
}
function reorder(it, cx) {
  let best = it.slot, bd = 1e9;
  SLOTS.forEach((s, i) => { const d = Math.abs(s.x / 1440 * W - cx) - (i === it.slot ? 24 * u : 0); if (d < bd) { bd = d; best = i; } });
  if (best === it.slot) return;
  const from = it.slot, dir = Math.sign(best - from);
  for (const o of items) if (o !== it && (o.slot - from) * dir > 0 && (o.slot - best) * dir <= 0) { o.slot -= dir; o.sf.to = o.slot; }
  it.slot = best; it.sf.to = best;
  const a = active; active = null; raise(a);
}
function endDrag(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const g = drag, it = g.it; drag = null; wake();
  if (!g.on) { if (e.type === 'pointerup' && it) tap(it, g.x, g.y); return; }
  if (g.swipe) {
    if (rail) { const n = clamp(Math.round(pos.v - clamp(g.vx / spread * .13, -.62, .62)), 0, 5); pos.to = n; pos.s = clamp(-g.vx / spread, -6, 6); raise(items.find(i => i.slot === n)); }
    else raise(null);
    return;
  }
  if (e.type === 'pointerup') reorder(it, g.x - g.ox + clamp(g.vx, -2500, 2500) * .09);
  it.dx.s = clamp(g.vx, -2600, 2600); it.dy.s = clamp(g.vy, -2600, 2600); it.dx.to = it.dy.to = 0; it.flying = true;
  catcher.style.cursor = ''; raise(null);
}
catcher.addEventListener('pointerup', endDrag);
catcher.addEventListener('pointercancel', endDrag);
catcher.addEventListener('wheel', e => {
  if (!rail || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
  e.preventDefault(); wake(); pos.v = pos.to = clamp(pos.v + e.deltaX / spread, 0, 5);
  raise(items.find(i => i.slot === Math.round(pos.v)));
  clearTimeout(catcher.w); catcher.w = setTimeout(() => { pos.to = Math.round(pos.v); }, 120);
}, { passive: false });
function tap(it, x, y) {
  if (it.p.card && it.pop.v > .6 && !rail && !RM) {
    const c = it.now, a = -c.a * D2R, dx = x - c.x, dy = y - c.y, lx = (dx * Math.cos(a) - dy * Math.sin(a)) / pw + .5, ly = (dx * Math.sin(a) + dy * Math.cos(a)) / ph + .5;
    if (lx > .35 && ly > .6) return hop(it.el);
  }
  open(it);
}
function hop(root) {
  const b = root.querySelector('.body'), m = root.querySelector('.mascot');
  if (RM || b.getAnimations().length) return;
  const h = m.offsetHeight;
  b.animate([
    { transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.12,.84)', offset: .14, easing: 'cubic-bezier(.2,.7,.4,1)' },
    { transform: `translateY(${-h * .42}px) rotate(-9deg) scale(.95,1.07)`, offset: .4, easing: 'cubic-bezier(.6,0,.8,.4)' },
    { transform: 'scale(1.1,.87)', offset: .62, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(${-h * .13}px) rotate(5deg)`, offset: .78, easing: 'cubic-bezier(.6,0,.8,.4)' },
    { transform: 'scale(1.04,.96)', offset: .91, easing: 'ease-out' }, { transform: 'none' }], { duration: 900 });
  m.classList.remove('blink'); void m.offsetWidth; m.classList.add('blink');
}

/* ---------- links ---------- */
document.querySelectorAll('[data-to]').forEach(a => {
  const it = items.find(i => i.p.id === a.dataset.to);
  const on = () => { wake(); if (rail) pos.to = it.slot; raise(it); };
  const off = () => { if (!V) raise(null); };
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); });
  a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) on(); }); a.addEventListener('blur', off);
  a.addEventListener('click', e => { e.preventDefault(); opener = a; if (rail) { pos.v = pos.to = it.slot; pos.s = 0; paint(0); } open(it); });
});
document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });

/* ---------- developing (WebGL) ---------- */
const MW = 64, MH = 104, chem = new Float32Array(MW * MH), dev = new Float32Array(MW * MH), bytes = new Uint8Array(MW * MH);
function createLab() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 992;
  const g = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!g) return null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
  const pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}'));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D img,msk;uniform vec2 fit;uniform float red;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  float m=texture2D(msk,v).r,w=n(v*vec2(9.,15.))*.6+n(v*vec2(26.,42.))*.4;
  float d=clamp(m+(w-.5)*1.3*m*(1.-m)*1.6,0.,1.);
  vec3 c=texture2D(img,(v-.5)*fit+.5).rgb;float L=dot(c,vec3(.3,.59,.11));
  float t=smoothstep(L*.62,L*.62+.38,d);
  vec3 early=vec3(L)*vec3(1.,.95,.88);
  vec3 paper=vec3(.955,.945,.915)-.025*(h(floor(v*vec2(600.,992.)))-.5);
  vec3 o=mix(paper,mix(early,c,smoothstep(.62,1.,d)),t);
  float wet=m*(1.-m)*4.;o+=wet*.07*(w-.35);
  float l=dot(o,vec3(.3,.59,.11));
  float lit=1.12-.5*length((v-vec2(.46,.3))*vec2(.8,.95));
  vec3 safe=vec3(.95,.53,.43)*(l*.95+.03)*lit+vec3(.03,.10,.11)*l*l*lit;
  gl_FragColor=vec4(mix(o,safe,red),1.);
}`));
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null; g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const attr = g.getAttribLocation(pr, 'p');
  g.enableVertexAttribArray(attr); g.vertexAttribPointer(attr, 2, g.FLOAT, false, 0, 0);
  const U = k => g.getUniformLocation(pr, k), uF = U('fit'), uR = U('red'); g.uniform1i(U('img'), 0); g.uniform1i(U('msk'), 1);
  const tex = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.activeTexture(g.TEXTURE1); tex(); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, MW, MH, 0, g.LUMINANCE, g.UNSIGNED_BYTE, bytes);
  const T = {};
  return {
    c, T,
    load(id, im) { try { g.activeTexture(g.TEXTURE0); const t = tex(); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); T[id] = { t, r: im.naturalWidth / im.naturalHeight }; this.draw(id, 0); } catch (_) { delete T[id]; } },
    size(w, h) { w = Math.round(w); h = Math.round(h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; g.viewport(0, 0, w, h); } },
    draw(id, red) {
      const k = T[id]; if (!k) return; const a = c.width / c.height;
      for (let i = 0; i < bytes.length; i++) bytes[i] = dev[i] * 255;
      g.activeTexture(g.TEXTURE1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, MW, MH, g.LUMINANCE, g.UNSIGNED_BYTE, bytes);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, k.t);
      g.uniform2f(uF, a < k.r ? a / k.r : 1, a < k.r ? 1 : k.r / a); g.uniform1f(uR, red); g.drawArrays(g.TRIANGLES, 0, 3);
    }
  };
}
// Keep the same reveal gesture on devices without WebGL, including offline browsers.
function createPaperLab() {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const mask = document.createElement('canvas');
  mask.width = MW; mask.height = MH;
  const ink = mask.getContext('2d'), layer = ink.createImageData(MW, MH), T = {};
  return {
    c, T,
    load(id, img) { T[id] = img; },
    size(w, h) { c.width = Math.round(w); c.height = Math.round(h); },
    draw(id, red) {
      for (let i = 0; i < dev.length; i++) layer.data[i * 4 + 3] = dev[i] * 255;
      ink.putImageData(layer, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(T[id], 0, 0, c.width, c.height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask, 0, 0, c.width, c.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(175, 70, 48,' + (.5 * red) + ')';
      ctx.fillRect(0, 0, c.width, c.height);
    }
  };
}
let lab = null;

/* ---------- opened print ---------- */
let keys = false;
addEventListener('keydown', () => { keys = true; }, true); addEventListener('pointerdown', () => { keys = false; }, true);
let V = null, opener = null, vw = 0, vh = 0, home = null;
function sizeView() {
  const w = innerWidth, h = innerHeight;
  const im = V?.photo && V.it.el.querySelector('.pic img');
  // The paper has a border on all four sides, each 3% of the paper width.
  const ratio = im && im.naturalWidth ? 1 / (.94 * im.naturalHeight / im.naturalWidth + .06) : RATIO;
  vh = Math.max(90, Math.min(h - Math.max(132, h * .2), Math.min(w * .85, 720) / ratio, 1090));
  vw = vh * ratio;
  view.style.setProperty('--vw', vw + 'px'); view.style.setProperty('--vh', vh + 'px');
  home = { x: w / 2, y: (h - 92) / 2 + 6, a: -1.4, s: 1 };
  tools.style.top = home.y + vh / 2 + 16 + 'px';
  if (lab && V?.live) { const d = Math.min(devicePixelRatio || 1, 2); lab.size(vw * .94 * d, (vh - vw * .06) * d); }
}
const fromRow = it => { const r = top_.getBoundingClientRect(), c = it.now; return { x: c.x + r.left, y: c.y + r.top, a: c.a, s: pw / vw }; };
function open(it) {
  if (V || !it.now) return;
  const photo = !it.p.card;
  raise(it);
  if (photo && !RM && !it.developed) {
    if (!lab) lab = createLab() || createPaperLab();
    const img = it.el.querySelector('.pic img');
    if (img.naturalWidth && !lab.T[it.p.id]) lab.load(it.p.id, img);
  }
  V = { it, photo, live: !!(photo && !it.developed && lab?.T[it.p.id] && !RM), t: 0, p: 0, red: 0, blank: 0, turn: 0, turnTo: 0, turnT: 1, turnFrom: 0, done: !photo, since: 0, ring: 0, rubbed: false, closing: false, cx: .5, cy: .45 };
  sizeView();
  if (!V.live) V.done = true;
  V.cur = V.from = fromRow(it);
  front.innerHTML = V.live ? '<div class="paper"><div class="pic"></div></div>' : photo ? photoHTML(it.p) : cardHTML;
  if (V.live) { dev.fill(1); chem.fill(0); lab.c.style.objectPosition = it.p.focus; front.querySelector('.pic').append(lab.c); lab.draw(it.p.id, 0); }
  $('note').textContent = it.p.note; $('sign').textContent = it.p.sign;
  $('backNumber').textContent = 'No. ' + number(it.i);
  view.setAttribute('aria-label', number(it.i) + ' ' + it.p.alt);
  stage.inert = true;
  view.classList.add('on'); it.el.style.visibility = 'hidden';
  document.documentElement.style.overflow = 'hidden';
  updateTools();
  (keys ? turnButton : view).focus({ preventScroll: true });
}
function updateTools() {
  const back = !!V.turnTo;
  front.setAttribute('aria-hidden', String(back)); $('back').setAttribute('aria-hidden', String(!back));
  turnButton.textContent = V.done ? (back ? '翻回正面' : '翻到背面') : (V.finishing ? '显影中…' : '直接显影');
  tip.textContent = V.done ? (number(V.it.i) + '　' + V.it.p.title) : '轻擦相纸，照片会慢慢浮现';
}
function close() {
  if (!V || V.closing) return;
  V.closing = true; V.t = 0; V.p0 = V.p; V.cur0 = { ...V.cur }; if (V.turnTo) turn(0); tools.classList.remove('on');
}
function turn(to) { V.turnFrom = V.turn; V.turnTo = to; V.turnT = RM ? 1 : 0; updateTools(); }
function finish() { if (!V.finishing) { V.finishing = true; V.ring = 0; updateTools(); } }
function rub(e) {
  if (!V || !V.live || V.done || V.closing || V.p < .75) return;
  const r = lab.c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const ax = V.lx ?? x, ay = V.ly ?? y; V.lx = x; V.ly = y;
  if (x < -.1 || x > 1.1 || y < -.1 || y > 1.1) return;
  V.since = 0; V.rubbed = true; V.cx = x; V.cy = y;
  const n = Math.min(24, Math.ceil(Math.hypot(x - ax, y - ay) / .04) + 1), R = .15;
  const aspect = vw / vh;
  for (let k = 1; k <= n; k++) {
    const cx = mix(ax, x, k / n), cy = mix(ay, y, k / n);
    for (let j = Math.max(0, Math.floor((cy - R) * MH)); j < Math.min(MH, (cy + R) * MH); j++) for (let i = Math.max(0, Math.floor((cx - R) * MW)); i < Math.min(MW, (cx + R) * MW); i++) {
      const d = Math.hypot((i + .5) / MW - cx, ((j + .5) / MH - cy) / aspect) / R; if (d < 1) { const q = 1 - d * d; if (q > chem[j * MW + i]) chem[j * MW + i] = q; }
    }
  }
}
view.addEventListener('pointermove', e => {
  if (!V || V.done) return;
  if (V.start && Math.hypot(e.clientX - V.start.x, e.clientY - V.start.y) > 6) V.moved = true;
  rub(e);
});
view.addEventListener('pointerdown', e => {
  if (!V) return;
  V.start = { x:e.clientX, y:e.clientY }; V.moved = false;
  V.lx = V.ly = null;
  if (fly.contains(e.target)) rub(e);
});
function activate() {
  if (!V || V.closing) return;
  if (V.done) turn(V.turnTo ? 0 : 1);
  else finish();
}
turnButton.addEventListener('click', activate);
view.addEventListener('click', e => {
  if (!V || V.closing || tools.contains(e.target) && e.target.id !== 'put') return;
  if (e.target.id === 'put' || !fly.contains(e.target)) return close();
  if (V.p < .6) return;
  if (!RM && e.target.closest('.mascot') && !V.turnTo) return hop(front);
  if (!V.moved) activate();
});
addEventListener('keydown', e => {
  if (!V) return;
  if (e.key === 'Escape') close();
  if (e.key === 'Tab') {
    e.preventDefault();
    (document.activeElement === turnButton ? $('put') : turnButton).focus();
  }
  if ((e.key === ' ' || e.key === 'Enter') && e.target === view) { e.preventDefault(); activate(); }
});
const dark = view.querySelector('.dark'), lamp = view.querySelector('.lamp');
function viewer(dt) {
  V.t += dt;
  const D = RM ? .01 : V.closing ? .55 : .7;
  if (V.closing) {
    const k = glide(V.t / D), it = V.it, r = top_.getBoundingClientRect(), q = pose(it), to = { x: q.up.x + r.left, y: q.up.y + r.top, a: q.up.a, s: pw / vw };
    V.cur = { x: mix(V.cur0.x, to.x, k), y: mix(V.cur0.y, to.y, k), a: mix(V.cur0.a, to.a, k), s: mix(V.cur0.s, to.s, k) }; V.p = V.p0 * (1 - k);
  } else { const k = V.p = glide(V.t / D); const a = V.from, b = home; V.cur = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), a: mix(a.a, b.a, k), s: mix(a.s, b.s, k) }; }
  if (V.live) {
    const wantRed = V.done || V.closing ? 0 : 1; V.red += clamp(wantRed - V.red, -dt / .9, dt / .55);
    if (!V.closing && !V.done) {
      if (V.blank < 1) { V.blank = Math.min(1, V.blank + dt / .6); dev.fill(1 - inOut(V.blank)); }
      else {
        V.since += dt; if (V.since > (V.rubbed ? 1.45 : 2.4)) finish();
        if (V.finishing) { V.ring += dt * 2.25; for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const d = Math.hypot(i / MW - V.cx, (j / MH - V.cy) * vh / vw), q = clamp((V.ring - d) * 3, 0, 1); if (q > chem[j * MW + i]) chem[j * MW + i] = q; } }
        let s = 0; for (let i = 0; i < dev.length; i++) { dev[i] = Math.min(1, dev[i] + chem[i] * dt / (V.finishing ? .7 : .95)); s += dev[i]; }
        s /= dev.length; if (s > .5) finish();
        if (s > .995) { dev.fill(1); V.done = V.it.developed = true; updateTools(); }
      }
    } else if (V.closing) for (let i = 0; i < dev.length; i++) dev[i] = Math.min(1, dev[i] + dt / .35);
    if (V.done && V.red === 0) {
      V.live = false;
      front.innerHTML = photoHTML(V.it.p);
    } else {
      lab.draw(V.it.p.id, V.red);
      front.firstChild.style.background = `rgb(${mix(250,225,V.red)},${mix(246,161,V.red)},${mix(238,144,V.red)})`;
    }
  }
  if (V.turnT < 1) { V.turnT = Math.min(1, V.turnT + dt / .65); V.turn = mix(V.turnFrom, V.turnTo, glide(V.turnT)); } else V.turn = V.turnTo;
  const c = V.cur, lift = 1 + Math.sin(V.turn * Math.PI) * .05;
  // Interpolate the aperture, not the photo. The first frame matches the cropped
  // thumbnail and the settled frame shows the full portrait without stretching it.
  const aperture = mix(vw / RATIO, vh, V.p);
  fly.style.height = aperture + 'px';
  fly.style.transform = `translate3d(${c.x - vw / 2}px,${c.y - aperture / 2}px,0) rotate(${c.a}deg) scale(${c.s * lift})`;
  flip.style.transform = `rotateY(${V.turn * 180}deg)`;
  dark.style.opacity = V.p; lamp.style.opacity = V.live ? V.red * V.p : 0;
  if (!V.closing && V.p > .9) tools.classList.add('on');
  if (V.closing && V.t >= D) {
    const it = V.it; it.pop = { v: 1, from: 1, to: 1, t: 1 }; it.el.style.visibility = ''; view.classList.remove('on'); document.documentElement.style.overflow = '';
    V = null; stage.inert = false; pointerIn = false; raise(null); tween(it, 0); wake();
    if (keys) (opener || it.el).focus({ preventScroll: true }); else document.activeElement.blur(); opener = null;
  }
}

/* ---------- frame ---------- */
function paint(dt) {
  const now = performance.now();
  step(pos, 120, 22, dt);
  const calm = !RM && !active && !V && !drag && started && now - started > 4200 && now - quiet > 3500;
  waveAmp += clamp((calm ? 1 : 0) - waveAmp, -dt / .4, dt / .8);
  const ph_ = ((now - Math.max(quiet + 3500, started + 4200)) / 1000 % 6) / 2.6 * 9 - 2;
  for (const it of items) {
    if (it.pop.t < 1) { it.pop.t = Math.min(1, it.pop.t + dt / it.pop.d); it.pop.v = mix(it.pop.from, it.pop.to, inOut(it.pop.t)); }
    if (started && it.intro < 1) {
      const t = (now - started) / 1000 - .25 - it.slot * .11; it.intro = clamp(t / .85, 0, 1);
      if (t > .55) it.el.classList.add('dev');
    }
    for (const k of ['sf', 'lean', 'rl']) step(it[k], 210, 29, dt);
    const { rest, up } = pose(it), e = it.pop.v, held = drag && drag.on && !drag.swipe && drag.it === it;
    let x = mix(rest.x, up.x, e) + it.lean.v * u, y = mix(rest.y, up.y, e), a = mix(rest.a, up.a, e) + it.rl.v;
    if (held) {
      it.dx.v = it.dx.to = drag.x - drag.ox - x; it.dy.v = it.dy.to = drag.y - drag.oy - y; it.dx.s = it.dy.s = 0;
      if (now - last > 0) drag.vx *= Math.exp(-dt * 4);
      it.tilt.to = clamp(drag.vx * .008, -14, 14);
    } else { step(it.dx, 95, 17, dt); step(it.dy, 95, 17, dt); it.tilt.to = it.flying ? clamp(it.dx.s * .006, -14, 14) : 0; }
    step(it.tilt, 130, 20, dt);
    x += it.dx.v; y += it.dy.v; a += it.tilt.v;
    if (it.flying && Math.hypot(it.dx.v, it.dy.v) < pw * .12) { it.flying = false; it.front = false; }
    if (waveAmp > 0) { const q = Math.exp(-((it.slot - ph_) ** 2) / 1.1) * waveAmp; y -= 16 * u * q; a += 1.2 * q; }
    if (!held && !it.flying) y = Math.max(y, safeTop + (Math.abs(Math.sin(a * D2R)) * pw + Math.abs(Math.cos(a * D2R)) * ph) / 2);
    if (it.intro < 1) y += (1 - soft(it.intro)) * (H - rest.y + ph * .72);
    it.now = { x, y, a };
    const tf = `translate3d(${(x - pw / 2).toFixed(2)}px,${(y - ph / 2).toFixed(2)}px,0) rotate(${a.toFixed(3)}deg)`;
    if (tf !== it.tf) it.el.style.transform = it.tf = tf;
    const z = it.front ? 10 : active === it ? 9 : SLOTS[it.slot].z; if (z !== it.z) it.el.style.zIndex = it.z = z;
  }
}
function look() {
  const root = V && V.it === cardItem ? front : cardItem.el;
  if (root === cardItem.el && (V || cardItem.now?.x < -pw || cardItem.now?.x > W + pw)) return;
  const b = root.querySelector('.mascot').getBoundingClientRect(), dx = mouse.x - (b.left + b.width * .5), dy = mouse.y - (b.top + b.height * .47), l = Math.hypot(dx, dy) || 1, r = Math.min(1, l / (b.width * .7)) * 32;
  eye.x += (dx / l * r - eye.x) * .22; eye.y += (dy / l * r - eye.y) * .22;
  root.querySelectorAll('.eye i').forEach(i => { i.style.transform = `translate(${eye.x}%,${eye.y}%)`; });
}
const eye = { x: 0, y: 0 };
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  paint(dt); if (V) viewer(dt); if (!RM) look();
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { layout(); paint(0); });

/* ---------- start ---------- */
const imgs = items.map(i => i.el.querySelector('img'));
const ready = Promise.all([document.fonts.ready, ...imgs.map(i => i.decode().catch(() => {}))]);
let went = false;
function go() {
  if (went) return; went = true;
  layout();
  document.body.classList.remove('pre');
  items.forEach(i => i.el.addEventListener('animationend', () => i.el.classList.add('done')));
  requestAnimationFrame(t => { last = t; started = quiet = performance.now(); frame(t); });
}
$('again').addEventListener('click', () => {
  if (drag || V) return;
  raise(null);
  pos.v = pos.to = .48; pos.s = 0;
  for (const it of items) {
    it.developed = false; it.slot = it.i; it.sf = spring(it.i);
    it.intro = RM ? 1 : 0;
    it.el.classList.remove('dev','done');
  }
  started = quiet = performance.now();
  if (RM) open(items[0]);
});
ready.then(go); setTimeout(go, 6000);
})();
