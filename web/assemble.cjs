// Build a standalone review. All dependencies here are read from disk.
// Never write to the album, the first opening, or the project home page.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const source='../memory-album/index.html';
const dest=process.env.WINDOW_STAGE||'preview';
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n');
let html=read(source);
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
function replace(a,b){
 if(!html.includes(a))throw Error('Unexpected change to original album: '+a.slice(0,100));
 html=html.replaceAll(a,()=>b);
}
const doc=read('web/open.html')+read('web/return.html');
const positions={take:JSON.parse(read('motion/paper-take.json')),tall:JSON.parse(read('motion/paper-tall.json'))};
// A new book can share the very last lens frame with an older edition.
// Include both film gates when issuing URLs, even for incremental rebuilds.
const revision=crypto.createHash('sha256');
for(const gate of ['take','tall']){
   const root=path.join(dest,'film',gate);
   for(const scene of ['air','coda']){
      const m=fs.statSync(path.join(dest,'film',gate+'-'+scene+'.mp4'),{throwIfNoEntry:false});
      if(m)revision.update([gate,scene,m.size,m.mtimeMs].join('/')+'\n');
   }
   for(const filename of fs.readdirSync(root).sort()){
      if(!filename.endsWith('.webp'))continue;
      const meta=fs.statSync(path.join(root,filename));
      revision.update([gate,filename,meta.size,meta.mtimeMs].join('/')+'\n');
   }
}
const stamp=revision.update(read('motion/cues.js')).digest('hex').slice(0,12);
const sourceCode=[read('motion/cues.js'),read('web/player.js'),
  'const PaperMarks='+JSON.stringify(positions)+';',read('web/folio-reel.js'),read('web/page-grip.js'),read('web/return.js'),''].join('\n');
replace('</head>','<style>\n'+read('web/open.css')+'\n'+read('web/daylight.css')+'\n'+read('web/return.css')+'\n</style></head>');
replace('<body>','<body class="prologue">\n'+doc+'\n');
// Keep unchanged shutter and camera controls. Only the substrate and ink
// of the original canvas change. Its live rotation math is preserved.
const substrate=html.slice(html.indexOf('function drawDisc()'),html.indexOf('function draw(force=false)'));
if(!substrate.includes('function paint(a)'))throw new Error('Missing plate');
replace(substrate,read('web/daylight.js')+'\n');
replace('scale=small?clamp(W/600,.61,.83):clamp(Math.min(W/1440,H/900),.66,1.4);','scale=small?W/600:W/1440;');
replace("$('h1').textContent=title;", "$('h1').textContent=title;subtitle.textContent=memories[i][1];");
replace('current=i;\n $(\'#model\')','current=i;book.updateCamera(i);\n $(\'#model\')');
replace('drawDisc();prevAngle=null;', 'drawDisc();prevAngle=null;book.layout();');
replace('if(y>end+2)stopPlay();','if(y>end+2)stopPlay();book.setPosition(y);');
replace('if(el.hash===', 'if(book.navigate(el.hash))return;\n if(el.hash===');
replace('let W,H,R','let lead=0;\nlet W,H,R');
replace('const oldEnd=end,relative=scrollY/segment;', 'const oldEnd=end,relative=(book.cursor()-lead)/segment,ratio=lead?scrollY/lead:1;');
replace('segment=.8*H;end=segment*(N-1);','lead=reduced.matches?0:Math.round((small?4.2:4.65)*H);segment=.8*H;end=lead+segment*(N-1);');
replace('if(oldEnd&&relative<=N-1&&relative>=0)scrollTo(0,relative*segment);','if(oldEnd)scrollTo(0,opening.reflow(relative,ratio));');
replace('track();pos=target;draw(true);','opening.setPosition(scrollY,true);track();pos=target;draw(true);');
replace('function track(){\n const y=scrollY;', 'function track(){\n const y=book.arrival(opening.arrival(scrollY));');
replace('target=clamp(y/segment,0,N-1);','opening.remember(y);opening.setPosition(y);tabletop.load();target=clamp((y-lead)/segment,0,N-1);');
replace("toggle('past',y>40)","toggle('past',y>lead+40)");
replace('go(Math.round(target)*segment,400)','go(lead+Math.round(target)*segment,400)');
for(const i of ['i','j','p','selected'])replace('scrollTo(0,'+i+'*segment)','scrollTo(0,lead+'+i+'*segment)');
replace('else go(j*segment)','else go(lead+j*segment)');
replace('go(clamp(Math.round(prev+fling)','go(lead+clamp(Math.round(prev+fling)');
replace("!e.target.closest('#play')","!e.target.closest('#play,#desk,.book-sheet')");
replace('function wheel(e){','function wheel(e){\n if(book.wheel(e)||opening.wheel(e))return;');
replace('if(e.altKey||e.metaKey||e.ctrlKey||shot.open)return;', 'if(e.altKey||e.metaKey||e.ctrlKey||shot.open)return;\n if(book.keydown(e)||opening.keydown(e))return;');
replace('const observer=new IntersectionObserver',sourceCode+'const observer=new IntersectionObserver');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:'preview/index.html'});
// Cache-bust the online edit without changing the internal names in a
// portable reel. The poster and the first decoded frame share one URL.
fs.mkdirSync(dest,{recursive:true});
const hosted=html.replaceAll(/"film\/(?:tall|take)\/0000\.webp"/g,s=>s.slice(0,-1)+'?v='+stamp+'"').replaceAll('__WINDOW_REV__',stamp);
fs.writeFileSync(dest+'/index.html',hosted);
console.log(dest+'/index.html',Buffer.byteLength(hosted),digest(fs.readFileSync(source)));
if(process.argv.includes('--portable')){
 const media={};
 const add=(p,mime='image/webp')=>{
    const file=fs.readFileSync(path.join(dest,p));
    if(file.length<500)throw Error('Missing file '+p);
    media[p]='data:'+mime+';base64,'+file.toString('base64');
 };
 for(const dir of ['take','tall']){
   for(let i=0;i<=330;i++)add('film/'+dir+'/'+String(i).padStart(4,'0')+'.webp');
   for(let f=400;f<=792;f++)add('film/'+dir+'/'+String(f).padStart(4,'0')+'.webp');
   for(let f=800;f<=830;f++)add('film/'+dir+'/'+String(f).padStart(4,'0')+'.webp');
   for(const f of [900,914,925])add('film/'+dir+'/0'+f+'.webp');
   add('film/'+dir+'-air.mp4','video/mp4');
   add('film/'+dir+'-coda.mp4','video/mp4');
   // Make each poster available to the preload scanner, even before JS runs.
   const src='film/'+dir+'/0000.webp';
   replace('"'+src+'"','"'+media[src]+'"');
 }
 replace('<script>','<script>\n\'use strict\';\nconst windowReel='+JSON.stringify(media)+';\n');
 html=html.replaceAll('__WINDOW_REV__',stamp);
 fs.writeFileSync(process.env.WINDOW_STAGE?dest+'/Window.html':'Window.html',html);
 console.log('Window.html',Object.keys(media).length, 'assets', Buffer.byteLength(html));
}
