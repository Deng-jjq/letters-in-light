// Regression run for the independent preview, extending the previous album's test.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const flag=k=>process.argv.includes('--'+k);
const desktopOnly=flag('wide'),fullFilm=flag('play'),packed=flag('offline');
const folder=process.env.WINDOW_STAGE||'preview';
const out=process.env.WINDOW_CHECKS||'working/test-'+(packed?'portable':'web');
const file=packed?(process.env.WINDOW_STAGE?folder+'/Window.html':'Window.html'):folder+'/index.html';
const url=flag('http')?'http://127.0.0.1:5177/':pathToFileURL(path.resolve(file)).href;
const report=(v,t)=>{assert.ok(v,t);console.log('OK',t)};
const delay=n=>new Promise(resolve=>setTimeout(resolve,n));
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 const errors=[],fail=[],bad=[];
 try{
   if(flag('comparison'))return await require('./interaction.cjs').comparison({b,delay,out,report,draft:flag('draft')});
   if(flag('network'))return await require('./interaction.cjs').delivery({b,delay,folder,report});
   const p=await b.newPage({viewport:{width:1440,height:810},locale:'zh-CN',colorScheme:'dark'});
   p.setDefaultTimeout(11000);
   p.on('pageerror',e=>{console.error('Script error',e.message.slice(0,170));errors.push(e.message)});
   p.on('requestfailed',q=>{if(!q.url().startsWith('data:')&&!q.failure().errorText.includes('ABORT'))fail.push([q.url().slice(0,120),q.failure().errorText])});
   p.on('response',r=>{if(r.status()>=400)bad.push([r.status(),r.url().slice(0,120)])});
   if(!flag('http'))await p.context().setOffline(true);
   const shot=async name=>p.screenshot({path:out+'/'+name+'.jpg',quality:91,timeout:6000});
   const state=()=>p.evaluate(()=>({
     y:scrollY,lead,end,current,pos,still:document.querySelector('#film').hidden,
     air:{playing:!document.querySelector('#windowAir').paused,t:document.querySelector('#windowAir').currentTime},
     shot:shot.open,photo:captured,frame:document.querySelector('#windowScene').dataset.frame,
     f:document.activeElement.id
   }));
   const seek=async(n,save=true)=>{
     await p.evaluate(n=>scrollTo(0,Math.round(lead*n/360)),n);
     if(n<340){
       await p.waitForFunction(n=>!document.querySelector('#windowScene').hidden&&Number(document.querySelector('#windowScene').dataset.frame)===Math.min(n,330),n);
     }else await delay(130);
     await delay(85);if(save)await shot(save===true?'key'+n:save);
   };
   const imageHash=async()=>crypto.createHash('sha256').update(await p.locator('#windowScene').screenshot()).digest('hex');
   const waitIndex=i=>p.waitForFunction(i=>current===i&&Math.abs(pos-i)<.002&&!scrollFrame,i);
   if(flag('proof')||flag('save-data')){
     await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
   }
   await p.goto(url,{waitUntil:'load'});
   await p.waitForSelector('#windowScene[data-frame="0"]:visible');await delay(450);
   await shot('opening');const init=await state();
   console.log('initial',JSON.stringify(init));
   report(!init.still&&init.lead>0&&init.frame==='0','The opening is visible at frame zero');
   const codec=await p.evaluate(()=>document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"'));
   if(flag('proof')||flag('save-data'))report(!init.air.playing,'Save-Data suppresses the idle video');
   else if(codec)report(init.air.playing&&init.air.t>0,'The wind is animating before scrolling');
   else console.log('H.264 unavailable in this browser');
   if(flag('book')){
     await require('./book.cjs')({b,p,delay,shot,state,waitIndex,report,url,flag,out});
     if(errors.length||bad.length||fail.length)console.log({errors,bad,fail});
     report(!errors.length&&!bad.length&&!fail.length,'No errors while turning or reading');
     return;
   }
   if(flag('edges')){
     await require('./interaction.cjs')({p,delay,seek,shot,state,waitIndex,report});
     report(!errors.length&&!bad.length&&!fail.length,'Interaction checks had no request or script errors');return;
   }
   if(flag('proof')){
     for(const [width,height] of [[1672,941],[1329,889],[1024,768],[768,1024],[390,844],[412,915],[384,882],[360,680],[320,568],[844,390],[640,360],[1900,810]]){
       await p.setViewportSize({width,height});await delay(190);
       for(const f of [0,112,183,360])await seek(f,'proof-'+width+'-'+f);
     }
     await p.setViewportSize({width:1440,height:810});await delay(200);
     await seek(360,'album');
     await p.click('nav a[href="#timeline"]');await delay(1400);await shot('timeline');
     await p.click('#showIndex');await delay(490);await shot('index');
     await p.locator('#grid .storyCard').first().click();await delay(600);await shot('story');
     await p.click('#close');await p.click('#albumIndex .close-sheet');await p.click('#toLetter');await p.waitForFunction(()=>Math.abs(Number($('#paperScene').dataset.frame)-290)<1&&!scrollFrame);await delay(520);await shot('letter');
     report(!errors.length&&!bad.length&&!fail.length,'All review sizes loaded');
     return;
   }
   await p.click('#roll');await p.waitForSelector('#pauseFilm:visible');await delay(1060);await p.click('#pauseFilm');
   const paused=await state();await delay(300);
   report(paused.y>0&&paused.y===(await state()).y,'Play, then pause');
   await p.click('#pauseFilm');await delay(540);
   report((await state()).y>paused.y,'Resume from the paused frame');
   await p.mouse.wheel(0,305);await delay(640);
   const held=await state();await delay(130);
   report(Math.abs(held.y-(await state()).y)<2,'Manual input cancels automatic movement');
   // Keep the cursor clear of both buttons and their hover transitions for the two pixel checks.
   await p.mouse.move(730,447);await delay(365);
   await seek(112);const forward=await imageHash();
   for(let n of [168,269,303,321,330,332,334,337,340,347,354])await seek(n);
   await seek(112,'back');const reverse=await imageHash();
   report(forward===reverse,'The journal pixels are identical in both directions');
   await p.click('#bypass');await delay(270);
   let s=await state();report(s.y===s.lead&&s.current===0&&s.still,'Skip to the first camera');
   await p.mouse.wheel(0,-530);await delay(750);s=await state();
   report(s.y<s.lead&&!s.still,'Roll back from the dial to the film');
   await p.mouse.wheel(0,960);await p.waitForFunction(()=>scrollY===lead,null,{timeout:2400});await delay(250);s=await state();
   report(s.y===s.lead&&s.current===0&&s.still,'Return to the first camera without selecting the second');
   await shot('album');
   for(let i=0;i<6;i++){
     await p.locator('.camera[aria-hidden="false"]:visible').click();
     await p.waitForSelector('#shot.printing');
     report(await p.evaluate(i=>captured===i&&printImage.src===images[i]&&face.src===gear[cameras[i].key]&&Math.abs(scrollY-lead-i*segment)<1.5,i),'Shutter, camera mask and matching image '+(i+1));
     if(i===0){await delay(670);await shot('feed');await p.waitForSelector('#shot[open]:not(.printing)');await shot('printed')}
     else {await p.mouse.click(18,91);await p.waitForSelector('#shot[open]:not(.printing)')}
     if(i<5){await p.click('#nextCamera');await waitIndex(i+1)}
   }
   await p.click('#story');await p.waitForSelector('dialog[aria-labelledby=storyTitle][open]');
   await p.click('.large');report(await p.locator('dialog.full').isVisible(),'Full image');
   await p.keyboard.press('Escape');await p.click('#close');
   await p.click('nav a[href="#timeline"]');await p.waitForFunction(()=>!scrollFrame&&Math.abs(Number($('#paperScene').dataset.frame)-68)<.2);await delay(145);
   report(await p.evaluate(()=>Math.abs(scrollY-document.querySelector('#timeline').offsetTop)<2),'Timeline navigation');
   await p.click('#backDial');await waitIndex(0);await delay(355);
   report(await p.evaluate(()=>Math.abs(scrollY-lead)<1&&document.querySelector('#film').hidden),'Navigation returns to the correct origin');
   await p.click('.actions .heart');
   report(await p.locator('.actions .heart').getAttribute('aria-pressed')==='true','Favorite works after arrival');
   await p.click('.actions .heart');
   await p.click('.frames button:nth-child(4)');await waitIndex(3);
   await p.click('.controls .prev');await waitIndex(2);
   await p.click('.controls .next');await waitIndex(3);
   await p.click('.frames button:first-child');await waitIndex(0);
   await p.click('#play');await p.waitForSelector('#play.running');await p.click('#play');
   report(await p.locator('#play').getAttribute('aria-hidden')!=='true'&&!(await p.locator('#play.running').count()),'The original auto carousel can be started and stopped');
   await p.click('nav a[href="#letter"]');await delay(1100);
   report(await p.evaluate(()=>$('#letterPage').open&&$('#desk').hidden),'Letter navigation keeps the diary closed');
   await p.click('#letterPage .close-sheet');await waitIndex(0);await delay(355);await delay(210);
   await p.mouse.move(980,435);await p.mouse.down();
   await p.mouse.move(259,449,{steps:18});await delay(170);await p.mouse.up();await delay(600);
   console.log('Settled after drag',JSON.stringify(await state()));await waitIndex(1);
   await p.click('.frames button:first-child');await waitIndex(0);
   report(await p.evaluate(()=>current===0&&Math.abs(scrollY-lead)<2),'Thumbnail and drag gestures');
   await seek(354,false);
   await p.click('#fire');await p.waitForSelector('#shot.printing');
   report(await p.evaluate(()=>shot.open&&captured===0&&document.querySelector('#film').hidden),'Visible buttons work even if the last wheel step stops just before the end');
   await p.keyboard.press('Escape');await delay(250);
   async function playback(page,touch=false){
     await page.evaluate(()=>{
        const canvas=document.querySelector('#windowScene');
        window.seenFrames=[0];
        window.frameObserver=new MutationObserver(()=>window.seenFrames.push(Number(canvas.dataset.frame)));
        window.frameObserver.observe(canvas,{attributeFilter:['data-frame']});
     });
     const started=Date.now();if(touch)await page.tap('#roll');else await page.click('#roll');
     await page.waitForSelector('#film[hidden]',{state:'attached',timeout:31000});
     report(await page.evaluate(()=>scrollY===lead&&current===0),'Autoplay reaches the first camera');
     const seq=await page.evaluate(()=>{window.frameObserver.disconnect();return window.seenFrames.filter((n,i,list)=>!i||n!==list[i-1])});
     const gaps=seq.slice(1).map((v,i)=>v-seq[i]);
     console.log(touch?'Portrait':'Desktop','Automatic duration',Date.now()-started,'ms. Frames shown',seq.length,'max delta',Math.max(...gaps));
     report(seq.length>=294&&Math.max(...gaps)<7,'Keep the camera travel smooth');
     if(flag('cadence')){
       const missing=Array.from({length:331},(_,i)=>i).filter(i=>!seq.includes(i));
       report(missing.length===0&&gaps.every(d=>d===1),'Show every decoded frame in order. Missing frames ['+missing.join(', ')+']');
     }
   }
   if(fullFilm){await seek(0,false);await playback(p)}
   if(flag('framing')){
     for(const [width,height] of [[1329,889],[1672,941],[1024,768],[1900,810]]){
       await p.setViewportSize({width,height});await delay(180);
       for(const f of [0,112,330,340,360])await seek(f,'view-'+width+'-'+f);
     }
   }
   if(!desktopOnly){
     await p.setViewportSize({width:390,height:844});await delay(400);
     for(const n of [0,65,112,168,269,315,326,330,332,334,336,339,342,350,360])await seek(n,'phone'+n);
     await p.click('#fire');await p.waitForFunction(()=>shot.open&&!printMotion.length);
     await shot('phone-out');await p.click('#backCamera');s=await state();
     report(s.still&&s.y===s.lead&&s.current===0,'Portrait playback, arrival and printing');
     await seek(112,false);await p.setViewportSize({width:1329,height:889});await delay(580);
     s=await state();report(Math.abs(s.y/s.lead-112/360)<.002&&s.frame==='112','Resize preserves the current moment');
     await p.keyboard.press('Escape');await delay(300);
     await p.emulateMedia({reducedMotion:'reduce'});await delay(300);
     report(await p.evaluate(()=>lead===0&&document.querySelector('#film').hidden&&!document.querySelector('main').inert),'Reduced motion skips the film');
   }
   if(!desktopOnly){
     const m=await b.newPage({viewport:{width:390,height:844},locale:'zh-CN',isMobile:true,hasTouch:true,deviceScaleFactor:2});
     m.setDefaultTimeout(10500);
     if(!flag('http'))await m.context().setOffline(true);
     m.on('pageerror',e=>errors.push(e.message));
     await m.goto(url,{waitUntil:'load'});await m.waitForSelector('#windowScene[data-frame="0"]:visible');
     await m.waitForFunction(()=>document.querySelector('#windowAir').currentTime>.22);
     report(await m.evaluate(()=>document.querySelector('#windowAir').videoHeight>document.querySelector('#windowAir').videoWidth),'Touch viewport chooses the moving vertical gate');
     await m.tap('#roll');await m.waitForFunction(()=>Number(document.querySelector('#windowScene').dataset.frame)>=26);
     await m.tap('#pauseFilm');const before=await m.evaluate(()=>scrollY);await delay(300);
     report(await m.evaluate(y=>Math.abs(scrollY-y)<=.75,before),'Pause by touch');
     await m.tap('#bypass');await m.waitForSelector('.camera[aria-hidden="false"]:visible');
     await m.tap('.camera[aria-hidden="false"]:visible');await m.waitForSelector('#shot.printing');await m.waitForFunction(()=>shot.open&&!printMotion.length);
     await m.tap('#backCamera');await m.tap('.controls .next');await m.waitForFunction(()=>current===1&&Math.abs(pos-1)<.002);
     report(await m.evaluate(()=>current===1&&!shot.open&&document.querySelector('#film').hidden),'Touch shutter, print, next');
     if(fullFilm&&flag('cadence')){
       await m.waitForFunction(()=>!scrollFrame);
       await m.evaluate(()=>scrollTo(0,0));
       await m.waitForSelector('#windowScene[data-frame="0"]:visible');
       await playback(m,true);
     }
     await m.close();
   }
   if(errors.length||bad.length||fail.length)console.log({errors,bad,fail});
   report(!errors.length&&!bad.length&&!fail.length,'No script errors or failed media requests');
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,680));process.exitCode=1})
