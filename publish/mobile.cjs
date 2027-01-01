'use strict';

const {readFileSync} = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const sharp = require(require.resolve('sharp', {paths:[path.resolve(__dirname, '../studio')]}));
const makeReader = require('./reel.cjs');

const digest = data => createHash('sha256').update(data).digest('hex').slice(0,16);
// Indices are the actual decoder keys used by the two canvas players.
// Transparent flying paper and the desk are simultaneous separate exposures.
const ranges = [[1,330],[1800,1830],[412,968]];
const holds = new Set([176,330,1800,468,524,568,612,656,700,744,788,866,968]);
function framePath(id) {
  if (id >= 1800) return 'film/tall/' + pad(id-1000);
  if (id >= 789) return 's/letter/tall/' + pad(id-400);
  if (id >= 613) return 's/ink/tall/' + pad(id-400);
  return 'film/tall/' + pad(id);
}
function pad(n) {
  return String(n).padStart(4,'0') + '.webp';
}
async function build(out, put) {
  const batches = [];
  // Small transfer units make a reverse scrub or a jump to another page cheap.
  for (const [lo,hi] of ranges) {
    for (let from=lo; from<=hi; from+=12) {
      batches.push([from,Math.min(hi,from+11)]);
    }
  }
  let original=0, packed=0, cursor=0;
  const manifest = new Array(batches.length);
  async function worker() {
    while (cursor < batches.length) {
      const index=cursor++, [from,last]=batches[index];
      const frames=[];
      for (let id=from;id<=last;id++) {
        const source=readFileSync(path.join(out,framePath(id)));
        original+=source.length;
        // Keep the original exposure at the reading stops. The poster (0) is
        // already in the browser's image cache, and is never duplicated here.
        frames.push(holds.has(id) ? source : await sharp(source)
          .resize({height:832,withoutEnlargement:true})
          .webp({quality:id<412 ? 65 : 62, effort:3, alphaQuality:90}).toBuffer());
      }
      const data=Buffer.concat(frames), name='s/mobile/'+from+'.'+digest(data)+'.bin';
      put(name,data);
      packed+=data.length;
      manifest[index]=[from, './'+name, frames.map(f=>f.length)];
    }
  }
  await Promise.all(Array.from({length:4},worker));
  console.log('Portrait motion, excluding the shared poster: '+original+' -> '+packed+
    ' bytes, '+manifest.length+' bundles. Desktop and recovery masters retained.');
  return manifest;
}

// Keep all print, camera and font bytes unchanged. The ending iframe and the
// main page have different bases, but share identical files in HTTP cache.
function stills(put) {
  const saved=new Set();
  return (html,prefix)=>html.replace(/data:(image\/jpeg|image\/webp|font\/woff2);base64,([a-zA-Z0-9+/=]+)/g,
    (_,type,b64)=>{
      const file=Buffer.from(b64,'base64');
      const ext=type==='image/jpeg'?'jpg':type.split('/')[1];
      const name='s/stills/'+digest(file)+'.'+ext;
      if(!saved.has(name)) { put(name,file); saved.add(name); }
      return prefix+name;
    });
}

function enhance(html, manifest, icon) {
  // Fail the release if a studio update moves an integration point.
  function replace(needle,replacement) {
    assert.equal(html.split(needle).length,2,'Expected one studio integration point: '+needle);
    html=html.replace(needle,()=>replacement);
  }
  replace('const opening=(()=>{',
    'const mobileFilm=('+makeReader.toString()+')('+JSON.stringify(manifest)+');\nconst opening=(()=>{');
  // A link directly into the journal or the radio should not compete with
  // the first two opening bundles and a looping 2 MB ambient video.
  replace("let mode='',density=1,active=false,generation=0,position=-1,airReady=false;",
    `let mode='',density=1,active=false,generation=0,position=-1,airReady=false;
 let landing=['book','collage','draw','letter','radio','desk'].includes(new URLSearchParams(location.search).get('view'));`);
  replace("if(!navigator.connection?.saveData)ambient.src=source('film/'+mode+'-air.mp4');",
    "if(!landing&&!navigator.connection?.saveData)ambient.src=source('film/'+mode+'-air.mp4');");
  replace("if(!active||busy>=3||position<0||document.hidden)return;",
    "if(!active||busy>=3||position<0||document.hidden||(landing&&position<.5&&!autoplay))return;");
  replace("if(!active||position>8||document.hidden||reduced.matches||navigator.connection?.saveData)return;",
    `if(!active||landing||position>8||document.hidden||reduced.matches||navigator.connection?.saveData)return;
   if(!ambient.hasAttribute('src'))ambient.src=source('film/'+mode+'-air.mp4');`);
  replace('const changed=position!==f;', 'const changed=position!==f;if(f>.5)landing=false;');
  // Warm only the photo facing the user, while the shutter is still at rest.
  replace('function copy(i,instant){',
    `let readyPhoto,photoTimer;
function preparePhoto(i){
  clearTimeout(photoTimer);
  if(navigator.connection?.saveData||document.hidden)return;
  photoTimer=setTimeout(()=>{
    if(i!==current||scrollY<lead*.83||scrollY>end+1)return;
    readyPhoto=new Image();readyPhoto.decoding='async';readyPhoto.fetchPriority='low';
    readyPhoto.src=images[i];
  },100);
}
function copy(i,instant){
 preparePhoto(i);`);
  // Initialization runs at the end of the script. Only schedule once when
  // crossing the last part of the opening, even during continuous scrolling.
  replace('if(visible!==active||film.hidden===visible)toggle(visible);',
    `if(!visible&&active)preparePhoto(current);
   if(visible!==active||film.hidden===visible)toggle(visible);`);
  replace('const prop=new Image();prop.alt=',"const prop=new Image();prop.fetchPriority='low';prop.decoding='async';prop.alt=");
  replace('camera.innerHTML=\'<img draggable=', 'camera.innerHTML=\'<img decoding="async" fetchpriority="low" draggable=');
  replace('dot.innerHTML=\'<img src=', 'dot.innerHTML=\'<img decoding="async" fetchpriority="low" src=');
  replace('const photo=(i,alt=true)=>`<img src=',
    'const photo=(i,alt=true)=>`<img loading="lazy" decoding="async" fetchpriority="low" src=');
  replace('image.src=url(i);','mobileFilm.assign(image,i,url(i),mode,()=>done(null));');
  replace('img.src=url(file);','mobileFilm.assign(img,id,url(file),gate,()=>done(null));');
  replace('loading.delete(i);busy--;','loading.delete(i);busy--;if(ok===null){pump();return}');
  replace('img.onload=img.onerror=null;pending.delete(id);',
    'img.onload=img.onerror=null;pending.delete(id);if(ok===null){demand();return}');
  replace("const ahead=navigator.connection?.saveData?2:(n>=3&&n<=32)?4:gate==='tall'?7:9;",
    "const ahead=navigator.connection?.saveData?2:(n>=3&&n<=32)?(gate==='tall'?3:4):gate==='tall'?7:9;");
  replace('const stationary=position<.5&&!autoplay&&!failed.size;',
    `const stationary=position<.5&&!autoplay&&!failed.size;
   if(mode==='tall')mobileFilm.look(requested,direction,stationary);`);
  replace('if(requested!==index){direction=index>requested?1:-1;requested=index}',
    `if(requested!==index){
     direction=index>requested?1:-1;requested=index;
     if(mode==='tall')mobileFilm.look(requested,direction);
   }`);
  replace('if(f!==target)heading=f>target?1:-1;',
    `if(f!==target)heading=f>target?1:-1;
   if(gate==='tall')mobileFilm.desk(f,heading);`);
  replace('priority=key(f);demand();',
    `priority=key(f);
   if(gate==='tall')mobileFilm.desk(f,1);
   demand();`);
  replace('if(y>end-segment*.92)reel.prepare();',
    `if(y>end-segment*.92)reel.prepare();
     else if(y>end-segment*2&&W/H<1.125&&!navigator.connection?.saveData)mobileFilm.desk(0,1);`);
  replace('const from=forceStart??at(scrollY),to=steps[i];',
    `const from=forceStart??at(scrollY),to=steps[i];
    if(W/H<1.125&&!reduced.matches)mobileFilm.desk(from,Math.sign(to-from)||1);`);
  replace('density=Math.min(devicePixelRatio||1,1.85,2304/Math.max(W,H));',
    'density=Math.min(devicePixelRatio||1,gate==="tall"?1.55:1.85,2304/Math.max(W,H));');
  // Desk lettering stays at the original resolution. Reduce the cost of
  // repeated image interpolation, and don't rebuild all four canvases while
  // a mobile browser animates the address bar.
  replace("c.imageSmoothingQuality='high';painted=-1;",
    "c.imageSmoothingQuality=gate==='tall'?'medium':'high';painted=-1;");
  replace("c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';",
    "c.imageSmoothingEnabled=true;c.imageSmoothingQuality=gate==='tall'?'medium':'high';");
  replace("addEventListener('resize',resize);updateList();resize();",
    `let viewportTimer;
function syncViewport(){
  clearTimeout(viewportTimer);
  if(W===innerWidth&&H===innerHeight)return;
  if(W===innerWidth&&W<H&&innerHeight>W&&Math.abs(H-innerHeight)<180){
    viewportTimer=setTimeout(()=>{if(W!==innerWidth||H!==innerHeight)resize()},125);
  }else resize();
}
addEventListener('resize',syncViewport);updateList();resize();`);
  // Tiny controls were each making a separate round trip before the poster.
  return html.replace(/src="\.\/s\/icons\/([\w-]+\.svg)"/g,(_,file)=>
    'src="data:image/svg+xml;base64,'+icon(file).toString('base64')+'"');
}
module.exports={build,enhance,stills,holds,ranges,framePath,digest};
