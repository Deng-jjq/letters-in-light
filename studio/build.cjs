// Build an optional edition from the verified preview, never rewrite its source.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=__dirname,out=path.join(base,'public');
const modules=[path.join(base,'node_modules'),path.join(base,'../../opening-study/node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)].filter(Boolean);
const dependency=name=>require(require.resolve(name,{paths:modules}));
const esbuild=dependency('esbuild'),icons=dependency('lucide');
const file=f=>path.join(base,f),read=f=>fs.readFileSync(file(f),'utf8').replaceAll('\r\n','\n');
const write=(f,body)=>fs.writeFileSync(path.join(out,f),body);
// A close reading begins with the actual camera that photographed the desk.
// Keep its four paper corners so the live camera can travel to the same spot
// without downloading any of the optional post-edit film tracks.
const fits={};
for(const gate of ['take','tall']){
 const data=require('node:zlib').gunzipSync(fs.readFileSync(path.join(out,'layers','fold-'+gate+'.dat.gz')));
 fits[gate]=Array.from({length:4},(_,i)=>[[2,0],[3,17],[2,144],[3,161]].map(([surface,point])=>{
   const at=(43+44*i)*3888+surface*972+point*6;
   return [0,2,4].map(k=>+((data.readUInt16LE(at+k)-16000)/30000).toFixed(7));
 }));
}
write('layers/poses.json',JSON.stringify(fits));
function symbols(text){
 return text.replace(/@icon\((\w+)\)/g,(_,id)=>{
  if(!icons[id])throw Error('Unknown Lucide icon '+id);
  const xml=icons[id].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
  fs.mkdirSync(path.join(out,'icons'),{recursive:true});
  write('icons/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff9ef" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+xml+'</svg>');
  return '<img class="vicon" width="20" height="20" draggable="false" src="/s/icons/'+id+'.svg" alt="">';
 });
}
let html=read('../preview/index.html');
function change(a,b){
 if(!html.includes(a))throw Error('Source changed at '+a.slice(0,60));
 html=html.replace(a,()=>b);
}
let controls=read('controls.html');
change('<title>光影来信 · 写给你的六帧记忆</title>','<title>光影来信 · 午后电台</title>');
change('<div id="windowTools">','<div id="windowTools"><button id="lookEnter" type="button" title="左右拖动也能进入">@icon(Orbit)自由视角</button>');
change('film.style.setProperty(\'--roll\',m.hint);','document.getElementById("lookEnter").hidden=m.hint<=.1;film.style.setProperty(\'--roll\',m.hint);');
change('return {setPosition,stop,wheel,keydown,arrival,remember,reflow};','return {setPosition,stop,wheel,keydown,arrival,remember,reflow,play};');
change('return {layout,reflow,setPosition,arrival,wheel,keydown,navigate,updateCamera,','return {jump,travel,stopMotion,layout,reflow,setPosition,arrival,wheel,keydown,navigate,updateCamera,');
change('cursor,at,distance,stops:()=>steps.slice()', `cursor,at,distance,box:reel.box,stops:()=>steps.slice(),
 syncFrame(){
   // Restored scroll can paint the last exposure before the deferred
   // viewer has subscribed. Replay the geometry without decoding it again.
   const f=reel.current();
   if(!active||f===-100||!paper.dataset.gate)return;
   const key=f<=30?f:Math.round(f);
   window.viewer?.deskFrame?.(key,reel.box(key));
 },
 retarget(){if(active && paper.dataset.gate){
   const f=Number(paper.dataset.frame);hot=-1;
   hotspots(f,reel.box(f),PaperMarks[paper.dataset.gate])
 }}`);
if(!fs.existsSync(path.join(out,'breeze-tall.mp4'))||!fs.existsSync(path.join(out,'breeze-take.mp4')))
  change('function wind(){','function wind(){return;');
else change("url('film/'+gate+'-coda.mp4')","'/s/breeze-'+gate+'.mp4'");
change('function rendered(f,bounds,bookmarks){','function rendered(f,bounds,bookmarks){ window.viewer?.deskFrame?.(f,bounds);');
change('function leave(){\n    if(!active)return;', 'function leave(){\n    if(!active)return;window.viewer?.leaveDesk?.();');
change('reading?\'看向窗边\'','reading?\'听收音机\'');
change("make(hit.left,'阅读左页的信',()=>openSheet(mail),'seal');","make(hit.left,'跟随信封看向收音机',()=>travel(lastStep),'seal');");
change("$('#replay').focus({preventScroll:true});","window.viewer?.focusStation?.();");
change('写给你\',\'回到窗边\'', '写给你\',\'窗边的收音机\'');
let additions='',css=read('studio.css');
if(fs.existsSync(file('diary.cjs')))html=require('./diary.cjs')(html,read);
html=require('./camera.cjs')(html,read);
css+='\n'+read('flow.css');
for(const name of ['album','collage','player']){
 if(fs.existsSync(file(name+'.js'))){
   additions+='import "./'+name+'.js";\n';
   controls+='\n'+read(name+'.html');
   css+='\n'+read(name+'.css');
 }
}
change('</head>','<link rel="stylesheet" href="/s/studio.css"></head>');
change('<body class="prologue">','<body class="prologue">'+controls);
change('</body>',`<script>
window.DeskStory={
 read,photos(){return images.slice(0,N).map((src,i)=>({src,name:memories[i][0]}))},
 stop(){cancelMotion();stopPlay();opening.stop(true);book.stopMotion();},
 home(){this.stop();resetExposures();scrollTo(0,0);track()},
 page(n){this.stop();let i=n==='letter'?book.stops().length-2:n==='radio'?book.stops().length-1:n;
   if(!document.body.classList.contains('with-book')){scrollTo(0,document.querySelector(i===1?'#timeline':'#letter').offsetTop);return;}
   scrollTo(0,book.distance(book.stops()[i]));track()},
 ready(destination){
   if(destination==='iris')return !lead||Number(document.getElementById('windowScene').dataset.frame)===176;
   return !document.body.classList.contains('with-book')||
     Math.abs(Number(document.getElementById('paperScene').dataset.frame)-(destination==='book'?68:book.stops().at(-1)))<.6;
 },
 crop(destination){
   if(destination==='iris'){
     const tall=W<=H;
     return WindowCues.fit(W,H,tall?810:1536,tall?1440:864,176,CX,topY,scale);
   }
   return book.box(destination==='book'?68:book.stops().at(-1));
 },
 play(f=176,run=true){this.stop();if(!lead){step(0);return}scrollTo(0,Math.round(lead*f/WindowCues.length));track();if(run)opening.play()},
 resume(){if(lead)opening.play()},
 go(i){book.travel(i)},
 retarget(){book.retarget()},
 syncFrame(){book.syncFrame()},
 frameBox(f){return book.box(f)},
 letter(){book.travel(book.stops().length-2)},
 back(){book.back?.()},
 count(){return book.stops().length},
 reduced(){return reduced.matches}
};
</script><script src="/s/studio.js" defer></script></body>`);
for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(js);
const entry='import "./look.js";\n'+additions+'\nwindow.viewer.start();';
esbuild.buildSync({stdin:{contents:entry,resolveDir:base},nodePaths:modules,bundle:true,format:'iife',loader:{'.gif':'dataurl','.wav':'binary'},outfile:path.join(out,'studio.js'),minify:true,target:['chrome107','safari16'],legalComments:'inline'});
write('index.html',symbols(html));
write('studio.css',css);
let ending=read('../Ending.html')
 .replace('手账翻到了最后一页。\\n这几张没贴进去的，也想给你看看。','有几张相片，我没贴进手账。\\n翻到背面，还有几行字。')
 .replace('function frame(now) {',`let running = false;
function frame(now) {
  if (!running) return;`)
 .replace('requestAnimationFrame(t => { last = t; started = quiet = performance.now(); frame(t); });',`
  if (parent === window) {
    running = true;
    requestAnimationFrame(t => { last = t; started = quiet = performance.now(); frame(t); });
  } else {
    // The LCD already shows a developed stack. Skipping the original
    // slide-in must also release the paused develop animation.
    for(const it of items){
      it.intro = 1;
      it.el.classList.add('done');
    }
    started = quiet = last = performance.now();
    paint(0);
  }`)
 .replace('ready.then(go); setTimeout(go, 6000);',`ready.then(go); setTimeout(go, 6000);
if(parent!==window)addEventListener('message',ev=>{
  if(ev.origin!==location.origin||ev.source!==parent)return;
  if(ev.data==='letters:hide'){running=false;return}
  const preview=ev.data==='letters:preview'||ev.data==='letters:preview-music';
  if(!preview&&ev.data!=='letters:show')return;
  if(preview){
    say[0].textContent=ev.data==='letters:preview-music'
      ?'有几张相片，我没贴进手账。\\n留给你，和刚才的歌一起收好。':INTRO;
    if(!V)raise(null);
    scrollTo(0,0);
  }
  go();layout();paint(0);
  if(ev.data==='letters:show'&&!running){
    last=quiet=performance.now();running=true;requestAnimationFrame(frame);
  }
});`)
 .replaceAll('信封里的几张相片','最后的几张相片')
 .replaceAll('信封里的<br>几张相片','最后的<br>几张相片')
 .replaceAll('信封里有几张散落的相片','这里有几张没贴进手账的相片')
 .replace('<a id="replay" href="Window.html">重看开场</a>','<a id="radioBack" href="/?view=radio">回到电台</a><a id="replay" href="/">重看开场</a>')
 .replace('</head>',`<style>
  @media (max-width:720px){.menu{gap:12px}.menu a,.menu button{font-size:12px}.brand{gap:6px;font-size:15px}}
  @media (max-width:510px){.brand span{display:none}.brand img{width:28px}.menu{gap:3.1vw}.menu a,.menu button{font-size:clamp(10.5px,3.12vw,13px);letter-spacing:0}}
  @media (max-width:344px){.brand img{width:22px}.menu{gap:2.65vw}}
  html{scrollbar-width:none}
  html::-webkit-scrollbar{display:none}
  @media(prefers-reduced-motion:reduce){.row .pic img{animation:none!important;opacity:1}}
 </style></head>`)
 .replace('</body>',`<script>
 if(parent!==window){
   for(const pair of [['radioBack','radio'],['replay','replay']]){
     document.getElementById(pair[0]).addEventListener('click',ev=>{
       ev.preventDefault();parent.postMessage('letters:'+pair[1],location.origin);
     });
   }
   addEventListener('keydown',ev=>{
     if(ev.key==='Escape'&&!document.getElementById('view').classList.contains('on') &&
        document.getElementById('view').getAttribute('aria-hidden')==='true')parent.postMessage('letters:radio',location.origin);
   },true);
 }
 </script></body>`);
if(!ending.includes("it.el.classList.add('done')")||!ending.includes('letters:preview'))throw Error('Missing radio handoff');
write('ending.html',ending);
console.log('Studio built. Original files unmodified.');
