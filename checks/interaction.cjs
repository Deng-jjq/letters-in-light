// Extra checks for orientation, focus order and the narrowest useful compositions.
// Uses the same local Chromium session and the normal site controls as browser.cjs.
module.exports=async function exercise({p,delay,seek,shot,state,waitIndex,report}){
 const problems=[];
 function inspect(pass,why,detail={}){
   if(!pass){console.error('ISSUE',why,JSON.stringify(detail));problems.push(why)}
   else console.log('OK',why);
 }
 const resize=async(width,height)=>{
   await p.setViewportSize({width,height});
   await p.waitForFunction(([w,h])=>W===w&&H===h,[width,height]);
   await delay(195);
 };
 const choose=async i=>{await p.locator('.frames button').nth(i).click();await waitIndex(i)};
 const openMenu=async()=>{
   if(await p.locator('#menu').isVisible()&&!await p.locator('nav').isVisible())await p.click('#menu');
 };
 const go=async fragment=>{
   if(await p.locator('#albumIndex').isVisible())await p.click('#albumIndex .close-sheet');
   if(await p.locator('#desk').isVisible()){
      await p.click('#backDial');
      await p.waitForSelector('#desk[hidden]',{state:'attached'});await delay(350);
      if(fragment==='album')return;
   }
   await openMenu();await p.click('nav a[href="#'+fragment+'"]');
   await p.waitForFunction(hash=>!scrollFrame&&Math.abs(scrollY-(hash==='album'?lead:$('#'+hash).offsetTop))<2,fragment);
   if(fragment!=='album')await p.waitForFunction(()=>!$('#backDial').closest('[inert]'));
   await delay(380);
 };
 const section=()=>p.evaluate(()=>({
   value:document.querySelector('nav a.on')?.hash,
   letter:document.querySelector('#letter').getBoundingClientRect().top,
   top:document.querySelector('#timeline').getBoundingClientRect().top,
   scroll:scrollY,lead,end,current
 }));
 await p.keyboard.press('Enter');
 await p.waitForFunction(()=>scrollY>40);
 await p.keyboard.press('Space');await delay(115);
 const held=await state();await delay(160);
 inspect(held.y===(await state()).y&&(await p.locator('#pauseFilm').getAttribute('aria-label'))==='继续播放开场','Keyboard pause and continuation');
 await p.keyboard.press('Escape');await delay(310);
 const at=await state();
 inspect(at.f==='fire'&&at.current===0&&at.still,'Skip focuses the first shutter',at);
 await p.keyboard.press('Space');await p.waitForSelector('#shot.printing');
 await p.keyboard.press('Escape');await delay(180);
 inspect(!(await state()).shot,'Escape during ejection frees the controls');
 // A fast wheel gesture should still show the rotating collar before the live album.
 await seek(239,false);
 await p.evaluate(()=>{
   const el=$('#windowScene');window.seen=[];
   window.watch=new MutationObserver(()=>seen.push(+el.dataset.frame));
   watch.observe(el,{attributeFilter:['data-frame']});
 });
 await p.mouse.wheel(0,2300);await p.waitForFunction(()=>scrollY===lead);
 const seen=await p.evaluate(()=>{watch.disconnect();return [...new Set(seen)]});
 inspect(seen.filter(v=>v>=248&&v<=326).length>=24&&seen.some(v=>v>=321),'A long wheel gesture shows the collar turning before the album',seen);
 // Several very large steps, including a reverse across the real film / ring seam.
 for(const f of [329,315,348,360,349,321,112,9,0,244,322,358,359,330])await seek(f,false);
 await resize(390,844);await p.waitForFunction(()=>Number(document.querySelector('#windowScene').dataset.frame)===330);
 await seek(330,'tall-engraving');
 await resize(844,390);await seek(330,'wide-engraving');
 const gate=await state();
 inspect(gate.frame==='330'&&Math.abs(gate.y/gate.lead-330/360)<.002,'Orientation changes preserve the lens position',gate);
 // Simulate the final inertial scroll of a swipe followed by a separate finger.
 await seek(305,false);
 const landed=await p.evaluate(async()=>{
   const target=document.querySelector('#film'),point=new Touch({identifier:1,target,clientX:180,clientY:120});
   target.dispatchEvent(new TouchEvent('touchmove',{touches:[point],bubbles:true}));
   scrollTo(0,lead+segment*2);await new Promise(done=>setTimeout(done,115));
   const first=scrollY;
   document.querySelector('.stage').dispatchEvent(new TouchEvent('touchstart',{touches:[point],bubbles:true}));
   scrollTo(0,lead+segment);await new Promise(done=>setTimeout(done,165));
   return {first,second:scrollY,lead,segment};
 });
 inspect(landed.first===landed.lead&&Math.abs(landed.second-landed.lead-landed.segment)<1,'One touch stops at the first camera and a new gesture advances',landed);
 await choose(4);
 await resize(375,812);
 const rotated=await state();
 inspect(rotated.current===4&&rotated.still,'Selected camera survives rotation',rotated);
 await openMenu();await p.click('nav a[href="#letter"]');await p.waitForSelector('#letterPage[open]');
 inspect(await p.evaluate(()=>$('#desk').hidden&&current===4),'Reading directly keeps camera five selected');
 await p.click('#letterPage .close-sheet');await go('timeline');await p.click('#toLetter');
 await p.waitForFunction(()=>!scrollFrame&&Math.abs(scrollY-$('#letter').offsetTop)<2&&+$('#paperScene').dataset.frame===290);
 await shot('letter-narrow');
 const narrow=await section();
 await resize(1024,720);
 const wide=await section();await shot('letter-after-turn');
 await resize(390,844);
 const returned=await section();await shot('letter-returned');
 inspect([narrow,wide,returned].every(x=>x.value==='#letter'&&Math.abs(x.letter)<16),'Letter stays on screen after two rotations',{narrow,wide,returned});
 await go('timeline');
 await resize(1366,768);const timeline=await section();
 inspect(timeline.value==='#timeline'&&Math.abs(timeline.top)<3,'Timeline stays on screen after rotation',timeline);
 await go('album');await waitIndex(0);
 await p.click('.actions .heart');await go('timeline');
 await p.click('#showIndex');await p.locator('.filter button').last().click();await delay(150);
 inspect(await p.locator('#grid .storyCard:visible').count()===1,'Saved-photo filter shows exactly one photograph');
 await p.click('#grid .storyCard:visible');await p.waitForSelector('#close:visible');
 await p.keyboard.press('ArrowRight');
 inspect(await p.evaluate(()=>selected===1&&dialog.open),'Next story by keyboard');
 await p.keyboard.press('Escape');
 await p.click('#grid .heart:visible');
 inspect(await p.locator('#empty').isVisible(),'Removing the last saved photograph restores the empty state');
 await p.click('#empty button');
 inspect(await p.locator('#grid .storyCard:visible').count()===6,'All photos return');
 await go('album');await waitIndex(0);
 await seek(144,false);await p.emulateMedia({reducedMotion:'reduce'});await delay(240);
 const reduced=await state();
 inspect(reduced.still&&reduced.y===0&&reduced.lead===0,'Reduced motion activated mid-shot reveals camera 1',reduced);
 await choose(3);await p.emulateMedia({reducedMotion:'no-preference'});await delay(280);
 const resumed=await state();
 inspect(resumed.still&&resumed.current===3&&resumed.lead>0,'Restoring motion leaves the same camera selected',resumed);
 await p.emulateMedia({reducedMotion:'reduce'});await delay(220);
 const layouts=[[320,568],[375,667],[390,844],[412,915],[568,320],[640,360],[667,375],[844,390],[885,584],[1024,768],[1090,730],[1366,768],[1440,810],[1900,800]];
 const misses=[];
 for(const [width,height] of layouts){
   await resize(width,height);
   await choose(5);
   const check=async selector=>p.evaluate(selector=>{
     const misses=[];
     for(const el of document.querySelectorAll(selector)){
       const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
       if(!width||!height)continue;
       const x=left+width/2,y=top+height/2;
       const other=document.elementFromPoint(x,y);
       if(left < -1||right>innerWidth+1||top< -1||bottom>innerHeight+1||!el.contains(other))misses.push([el.id||el.className||el.nodeName,...[left,top,right,bottom].map(Math.round),other?.className]);
     }
     return misses;
   },selector);
   const stage=await check('header a,header button,#fire,.actions button,.controls button,.frames button');
   if(stage.length)misses.push([width,'stage',stage]);
   if([320,390,568,667,844,885,1366].includes(width))await shot('last-'+width);
   await p.click('#fire');await p.waitForSelector('#shot[open]');
   await p.evaluate(()=>printImage.decode());await delay(80);
   const ticket=await check('#story,#nextCamera,#backCamera,#shot .print');
   if(await p.evaluate(()=>{
     const caption=document.querySelector('#shot .caption'),a=caption.firstElementChild,b=caption.lastElementChild;
     return a.offsetTop<b.offsetTop+b.offsetHeight&&b.offsetTop<a.offsetTop+a.offsetHeight&&a.offsetLeft+a.offsetWidth>b.offsetLeft-3;
   }))ticket.push('Caption has insufficient separation');
   if(ticket.length)misses.push([width,'paper',ticket]);
   if([320,390,568,667,844,885,1366].includes(width))await shot('print-'+width);
   await p.keyboard.press('Escape');await delay(100);
 }
 inspect(!misses.length,'Header, thumbnails and portrait print fit at '+layouts.length+' sizes',misses);
 report(!problems.length,'Interaction tests, unresolved checks '+problems.join(', '));
};


/** Local, isolated transport tests. All paths are fulfilled from the chosen
 * staging folder. The deliberately failed resources never hit a real server. */
module.exports.delivery=async function delivery({b,delay,folder,report}){
 const origin='http://127.0.0.1:5177',path=require('node:path');
 const problems=[];
 const inspect=(ok,label,detail={})=>{
   console.log(ok?'OK':'ISSUE',label,JSON.stringify(detail));
   if(!ok)problems.push(label);
 };
 for(const variant of ['delayed','save','unavailable','missing-book','missing-cover','no-ending','no-breeze']){
   const p=await b.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
   p.setDefaultTimeout(8500);
   const requested=new Set(),errors=[];
   let cold=false;
   p.on('pageerror',e=>errors.push(e.message));
   if(variant==='save')await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
   await p.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin!==origin)return route.abort();
     const f=u.pathname.replace(/^\//,'')||'index.html';
     if(f!=='index.html'&&!/^film\/(take|tall)(-(?:air|coda)\.mp4|\/\d{4}\.webp)$/.test(f))return route.fulfill({status:204});
     requested.add(f);
     const index=f.endsWith('.webp')?Number(f.slice(-9,-5)):-1;
     if(variant==='missing-cover'&&[468,524,568].includes(index))return route.fulfill({status:404});
     if(variant==='no-ending'&&[790,791,792].includes(index)||variant==='no-breeze'&&f.endsWith('-coda.mp4'))return route.fulfill({status:404});
     if(index===112||variant==='unavailable'&&index!==-1||variant==='missing-book'&&index>=400&&index<900)return route.fulfill({status:404});
     if(cold&&index>=0)await delay(220);
     if(!p.isClosed())await route.fulfill({path:path.resolve(folder,f)});
   });
   const read=()=>p.evaluate(()=>{
     const c=document.getElementById('windowScene'),poster=document.getElementById('windowPoster');
     return {shown:!c.hidden,poster:!poster.hidden,frame:Number(c.dataset.frame),album:!document.querySelector('main').inert,ring:getComputedStyle(document.getElementById('ring')).opacity};
   });
   const go=frame=>p.evaluate(frame=>scrollTo(0,Math.round(lead*frame/360)),frame);
   const loaded=frame=>p.waitForFunction(frame=>!document.getElementById('windowScene').hidden&&Number(document.getElementById('windowScene').dataset.frame)===frame,frame);
   await p.goto(origin+'/',{waitUntil:'load'});
   if(variant==='no-ending'||variant==='no-breeze'){
     await loaded(0);await p.click('#bypass');await delay(200);
     await p.evaluate(()=>{scrollTo(0,book.distance(392));track()});
     if(variant==='no-ending'){
        await p.waitForFunction(()=>$('#desk').hidden&&!document.body.classList.contains('with-book'));
        inspect(await p.evaluate(()=>$('#letter').offsetHeight>0&&Math.abs($('#letter').getBoundingClientRect().top)<H),
          'If the last three images are gone, the reader can still finish the letter');
     }else{
        await p.waitForFunction(()=>$('#lastBreeze').error&&+$('#paperScene').dataset.frame===392);
        inspect(await p.evaluate(()=>$('#lastBreeze').style.opacity==='0'&&!$('#desk').hidden&&!$('#afterword').inert),
          'An unavailable wind loop leaves the whole last frame and controls');
        await p.click('#firstFrame');await p.waitForFunction(()=>current===0&&scrollY===lead);
     }
   }else if(variant==='missing-cover'){
     await loaded(0);await p.click('#bypass');await p.click('nav a[href="#timeline"]');
     await p.waitForSelector('[data-hit=cover]');
     inspect(requested.has('film/take/0468.webp')&&await p.evaluate(()=>Math.abs(book.at(scrollY)-68)<.15),'A missing cover frame keeps its handle and stop');
     await p.click('[data-hit=cover]');
     await p.waitForFunction(()=>!scrollFrame&&$('#photoTargets [data-hit=photo]'));
     await p.locator('#photoTargets [data-hit=photo]').first().click();await p.waitForSelector('#close:visible');
     inspect(await p.evaluate(()=>dialog.open&&selected===5),'A missing still can still open the correct story');
     await p.click('#close');await p.click('#nextLeaf');
     await p.waitForFunction(()=>!scrollFrame&&$('#photoTargets [data-hit=photo]')&&Math.abs(book.at(scrollY)-168)<.1);
     inspect(await p.locator('#photoTargets [data-hit=photo]').count()===2,'An isolated lost page never disables the other photographs');
   }else if(variant==='missing-book'){
     await loaded(0);await p.click('#bypass');await p.click('nav a[href="#timeline"]');
     await p.waitForFunction(()=>$('#desk').hidden&&!document.body.classList.contains('with-book')&&$('#timeline #grid').offsetHeight);
     await delay(400);
     inspect(await p.locator('#grid .storyCard:visible').count()===6&&await p.evaluate(()=>Math.abs($('#timeline').getBoundingClientRect().top)<4),'Missing paper images leave the original six-photo gallery usable');
     await p.locator('#grid .storyCard').nth(3).click();await p.waitForSelector('#close:visible');
     inspect(await p.evaluate(()=>selected===3&&dialog.open),'The fallback gallery opens the full story');
   }else if(variant==='unavailable'){
     await p.waitForFunction(()=>document.getElementById('film').hidden);
     inspect(await p.evaluate(()=>current===0&&!document.querySelector('main').inert&&scrollY===lead),'Failed frames still leave a working album');
     await p.click('#fire');await p.waitForSelector('#shot.printing');
     await p.keyboard.press('Escape');
   }else{
     await loaded(0);await delay(520);
     const stills=[...requested].filter(f=>f.endsWith('.webp')).length,air=[...requested].some(f=>f.endsWith('.mp4'));
     if(variant==='save'){
       inspect(stills===1&&!air,'Save-Data fetches only the opening still until input',{stills,air});
     }else{
       inspect(stills<=4&&air,'Opening does not fetch the travel sequence while parked',{stills,air});
     }
     await go(112);await p.waitForFunction(()=>Math.abs(Number(document.getElementById('windowScene').dataset.frame)-112)===1);
     inspect((await read()).shown,'A missing journal frame is bridged');
     await go(114);await loaded(114);await delay(150);
     cold=true;await go(326);await delay(95);
     const interim=await read();
     inspect(interim.shown&&!interim.poster,'Fast travel holds a frame while the glass decodes',interim);
     await loaded(326);
     await go(360);await p.waitForFunction(()=>document.getElementById('film').hidden);
     await go(324);await delay(90);
     const backwards=await read();
     inspect(!backwards.poster&&(backwards.shown&&backwards.frame>=300||Number(backwards.ring)>.95),'Reverse from the dial keeps a visible lens',backwards);
     await loaded(324);cold=false;await go(0);await loaded(0);
     if(variant==='save'){
        await p.click('#bypass');await p.evaluate(()=>{scrollTo(0,book.distance(392));track()});
        await p.waitForFunction(()=>+$('#paperScene').dataset.frame===392);
        await delay(350);
        inspect(![...requested].some(f=>f.endsWith('.mp4'))&&await p.evaluate(()=>$('#lastBreeze').paused&&!$('#lastBreeze').hasAttribute('src')),
           'Save-Data keeps the last window still without downloading either loop');
     }
   }
   inspect(!errors.length,'No JS errors in '+variant,errors);
   await p.close();
 }
 report(!problems.length,'All loading checks completed. Problems '+problems.join(', '));
};

module.exports.comparison=async function compare({b,delay,out,report,draft}){
 const file=(draft?'working/look/':'')+'Window-Compare.html';
 const url=require('node:url').pathToFileURL(require('node:path').resolve(file)).href;
 const p=await b.newPage({viewport:{width:1440,height:810},locale:'zh-CN'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.context().setOffline(true);await p.goto(url);
 const check=()=>p.evaluate(async()=>{
   const [a,b]=document.querySelectorAll('.scene img');
   await Promise.all([a.decode(),b.decode()]);
   const box=a.getBoundingClientRect(),next=b.getBoundingClientRect();
   return a.naturalWidth>0&&a.naturalWidth===b.naturalWidth&&a.naturalHeight===b.naturalHeight&&box.width===next.width&&box.height===next.height&&document.body.scrollWidth<=innerWidth;
 });
 const save=name=>p.screenshot({path:out+'/comparison-'+name+'.jpg',quality:93,fullPage:true});
 await save('first');
 const bb=await p.locator('input').boundingBox();
 await p.mouse.move(bb.x+bb.width*.38,bb.y+bb.height/2);await p.mouse.down();
 await p.mouse.move(bb.x+bb.width*.72,bb.y+bb.height/2,{steps:12});await p.mouse.up();
 report(Math.abs(Number(await p.locator('input').inputValue())-72)<=1,'Split handle follows pointer movement');
 for(let i=0;i<2;i++){
   await p.locator('.angles button').nth(i).click();
   for(let k=0;k<5;k++){
     await p.locator('nav button').nth(k).click();
     report(await check(),'Comparison images align '+i+' / '+(k+1));
   }
 }
 await p.locator('.tools button').last().click();
 report(await p.locator('#guide').isHidden()&&Number(await p.locator('input').inputValue())===0,'Show new capture only');
 await p.locator('.tools button').first().click();
 report(Number(await p.locator('input').inputValue())===100,'Show previous capture only');
 await p.locator('.tools button').nth(1).click();
 await p.locator('nav button').first().click();
 await save('vertical');
 await p.setViewportSize({width:390,height:844});await p.reload();await delay(160);
 await p.locator('nav button').nth(1).click();
 report(await check(),'Phone comparison page fits viewport');
 await save('phone');
 report(!errors.length,'No script errors on offline comparison page');
};

