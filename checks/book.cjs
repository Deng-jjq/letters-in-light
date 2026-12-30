// The entire path through the diary must work offline and without a mouse.
const crypto=require('node:crypto');
module.exports=async function({b,p,delay,shot,state,waitIndex,report,url,flag,out}){
 const check=f=>p.waitForFunction(f=>!scrollFrame&&!$('#desk').hidden&&
    Math.abs(Number($('#paperScene').dataset.frame)-f)<.15&&Math.abs(book.at(scrollY)-f)<.15,f);
 const seek=async f=>{
   await p.evaluate(f=>{scrollTo(0,book.distance(f));track()},f);await check(f);
 };
 const turn=async (name,f)=>{await p.click('#'+name);await check(f)};
 const choose=async i=>{await p.locator('.frames button').nth(i).click();await waitIndex(i)};
 let shotNo=0;
 const paperHash=async()=>{
    await p.mouse.move(6,4);
    const png=await p.locator('#paperScene').screenshot({path:out+'/mid-arc-'+(++shotNo)+'.png',animations:'disabled'});
    return crypto.createHash('sha256').update(png).digest('hex');
 };
 const samples=()=>p.evaluate(()=>{
    window.observed=[];
    const ob=new MutationObserver(()=>observed.push(+$('#paperScene').dataset.frame));
    ob.observe($('#paperScene'),{attributes:true,attributeFilter:['data-frame']});
    window.stopFrames=()=>{ob.disconnect();return observed};
 });
 const resize=async(width,height,f)=>{
   await p.setViewportSize({width,height});
   await p.waitForFunction(([w,h])=>W===w&&H===h&&$('#paperScene').dataset.gate===(w/h<1.125?'tall':'take'),[width,height]);
   await delay(130);await check(f);
 };
 const targets=async n=>{
   await p.waitForFunction(n=>document.querySelectorAll('#photoTargets [data-hit=photo]').length===n,n);
   report(await p.evaluate(()=>[...document.querySelectorAll('#photoTargets [data-hit=photo]')].every(el=>{
     const r=el.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5;
     return document.elementFromPoint(x,y)===el&&r.width>36&&r.height>36;
   })),'Projected print centres are live and unobstructed');
 };
 await p.click('#bypass');await waitIndex(0);await delay(300);await choose(5);
 report(await p.locator('.bookshelf').isVisible(),'The last camera offers a return to the desk');
 await samples();await p.click('.bookshelf');
 await p.waitForFunction(()=>+$('#paperScene').dataset.frame>6&&+$('#paperScene').dataset.frame<48);
 await shot('in-flight');await check(68);
 const roll=await p.evaluate(()=>stopFrames());
 console.log('roll',roll.length,'frames',roll[0],'to',roll.at(-1));
 report(roll.some(v=>v< -20)&&roll.some(v=>v>0&&v<28)&&roll.at(-1)===68,'The exit actually passes through the outlet and desk');
 await delay(400);await shot('closed-diary');
 report(await p.evaluate(()=>Math.abs(book.at(scrollY)-68)<.02&&$('#photoTargets [data-hit=cover]')&&!$('#photoTargets [data-hit=photo]')),
    'The photo stays inside the closed diary until a new gesture');
 // Follow a point of contact, check the unfinished fold, then release.
 const pull=async (x,dx,expected,released,rest=175)=>{
   await p.mouse.move(x,439);await p.mouse.down();
   await p.mouse.move(x+dx,447,{steps:10});await delay(rest);
   const half=await p.evaluate(()=>[book.at(scrollY),+$('#paperScene').dataset.frame]);
   await p.mouse.up();
   report(expected[0]<half[0]&&expected[1]>half[0]&&Math.abs(half[0]-half[1])<2,'The visible page follows the grab at frame '+half[0].toFixed(1));
   await check(released);await delay(250);
   report(!await p.locator('dialog[open]').count(),'Dragging a print does not open a story');
 };
 await pull(520,44,[68,94],68);
 await pull(520,358,[89,123],124);
 await p.mouse.move(500,530);await shot('leaf-56');await targets(2);
 await seek(145);const forward=await paperHash();await seek(168);await seek(145);
 report(forward===await paperHash(),'Reverse scrubbing reproduces the same page mid-turn');
 await seek(124);
 await pull(393,420,[144,168.01],168);
 await pull(1050,-403,[123.99,147],124);
 await p.locator('[data-tab="2"]').click();await check(212);
 await p.locator('[data-tab="0"]').click();await check(124);
 report(await p.locator('[data-hit=tab]').count()===4,'Bookmarks travel with each sheet and return to their destination');
 await turn('closeDiary',68);await p.locator('[data-hit=cover]').click();await check(124);
 for(const [f,start] of [[124,5],[168,3],[212,1]]){
   if(f!==124)await turn('nextLeaf',f);
   await targets(2);await shot('leaf-'+start+(start+1));
   for(const n of [0,1]){
      await p.locator('#photoTargets [data-hit=photo]').nth(n).click();
      await p.waitForSelector('dialog[aria-labelledby=storyTitle][open]');
      report(await p.evaluate(i=>selected===i&&dialog.open,start-n),'Opened the right story for print '+(start-n+1));
      if(start-n===4){
         await p.click('.large');report(await p.locator('dialog.full').isVisible(),'Original picture at full size');
         await p.keyboard.press('Escape');
      }
      await p.click('#close');await check(f);
   }
 }
 // Rotating during an automatic turn must not reset the turn.
 await p.keyboard.press('ArrowLeft');
 await p.waitForFunction(()=>+$('#paperScene').dataset.frame>174&&+$('#paperScene').dataset.frame<205);
 await p.setViewportSize({width:390,height:844});await check(168);await targets(2);
 await resize(1440,810,168);
 await p.mouse.wheel(0,169);await check(212);
 await delay(235);await p.mouse.wheel(0,-168);
 await p.waitForFunction(()=>+$('#paperScene').dataset.frame<203&&+$('#paperScene').dataset.frame>173);
 await p.mouse.wheel(0,170);await check(212);
 report(true,'Reversing the wheel mid-turn returns to the same pair');
 await resize(390,844,212);await targets(2);await shot('tall-leaf-12');
 await p.locator('#photoTargets [data-hit=photo]').first().click();await p.waitForSelector('#close:visible');
 await p.keyboard.press('Escape');await check(212);
 await resize(844,390,212);await targets(2);await shot('landscape-leaf-12');
 await resize(390,844,212);await turn('nextLeaf',290);await shot('tall-letter');
 await p.click('#pageCentre');await p.waitForSelector('#letterPage[open]');await shot('tall-reader');
 await p.keyboard.press('Escape');await check(290);
 await resize(1440,810,290);await shot('written');
 await p.click('#photoTargets button[aria-label="展开信纸"]');await p.waitForSelector('#letterPage[open]');
 await p.click('#letterPage .close-sheet');await check(290);
 report(await p.evaluate(()=>!$('#lastBreeze').hasAttribute('src')),'No epilogue download while reading the diary');
 await turn('nextLeaf',392);
 await p.waitForFunction(()=>$('#lastBreeze').currentTime>.25&&+getComputedStyle($('#lastBreeze')).opacity>.95);
 report(await p.evaluate(()=>{
    const v=$('#lastBreeze'),r=v.getBoundingClientRect();
    return v.loop&&v.muted&&!v.paused&&r.left<=.1&&r.right>=W-.1&&Math.abs(r.height-H)<2;
 }),'The silent window pass holds the final framing');
 await shot('home-again');
 await p.keyboard.press('ArrowLeft');await check(290);
 report(await p.evaluate(()=>$('#lastBreeze').paused&&$('#lastBreeze').style.opacity==='0'),'Rewinding pauses the wind and restores the writing');
 await turn('nextLeaf',392);
 await p.click('#replay');await p.waitForFunction(()=>scrollY===0&&document.activeElement.id==='roll');await delay(400);
 report(!(await state()).still,'Replaying the afternoon restores the first frame and keyboard focus');
 report(await p.evaluate(()=>$('#lastBreeze').paused&&!$('#lastBreeze').hasAttribute('src')),'Replaying releases the epilogue decoder');
 await p.click('#bypass');await waitIndex(0);await delay(325);await choose(5);await p.click('#fire');
 await p.waitForSelector('#shot[open]:not(.printing)');
 await shot('print-to-book');await samples();
 await p.evaluate(()=>{
   const r=printImage.getBoundingClientRect();
   window.originDrift=Infinity;
   const probe=new MutationObserver(()=>{
     const image=$('#desk .print img');
     if(!image)return;
     const next=image.getBoundingClientRect();
     window.originDrift=Math.max(...['left','top','right','bottom'].map(q=>Math.abs(next[q]-r[q])));
     probe.disconnect();
   });
   probe.observe($('#desk'),{childList:true});
 });
 await turn('pressBook',68);
 report(await p.evaluate(()=>originDrift<.55&&!$('#desk .print')),'The original print stays registered through the handoff and clears after landing');
 const carried=await p.evaluate(()=>stopFrames());
 report(carried[0]>=-3.1&&carried[0]<15&&!carried.some(x=>x< -3.1),'Carry the existing sixth print without a second ejection');
 await delay(400);await check(68);
 // Trackpad deltas settle on one leaf even if the swipe has momentum.
 await p.evaluate(()=>{
   const el=$('#desk');
   for(let j=0;j<55;j++)el.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:34.75}));
 });
 await delay(410);await check(124);
 report(await p.evaluate(()=>Math.abs(book.at(scrollY)-124)<.1),'A single trackpad burst can only turn one page');
 await p.keyboard.press('ArrowLeft');await check(68);await delay(225);
 await p.click('#showIndex');await p.waitForSelector('#albumIndex[open]');
 report(await p.locator('#grid .storyCard:visible').count()===6,'The six pictures are also available in the index');
 await p.keyboard.press('Escape');await check(68);
 await p.click('#prevLeaf');await waitIndex(5);await p.waitForSelector('#desk[hidden]',{state:'attached'});
 report(Math.abs((await state()).y-(await state()).end)<2,'The paper can rewind into the last camera');
 await choose(0);await p.click('nav a[href="#letter"]');await p.waitForSelector('#letterPage[open]');
 report(await p.evaluate(()=>$('#desk').hidden&&current===0),'A menu shortcut reads the text without opening the physical diary');
 await p.mouse.move(730,430);await p.mouse.wheel(0,-520);await delay(510);
 report(await p.evaluate(()=>$('#letterPage').open&&$('#film').hidden&&scrollY===lead),'Scrolling up in the letter does not rewind the film behind it');
 await p.keyboard.press('Escape');await p.waitForSelector('#letterPage[open]',{state:'detached'});await delay(260);
 await p.click('nav a[href="#timeline"]');await check(68);await delay(420);
 await p.emulateMedia({reducedMotion:'reduce'});await delay(290);
 report(await p.evaluate(()=>$('#desk').hidden&&!$('.bookshelf').offsetWidth&&$('#timeline #grid').offsetHeight&&Math.abs($('#timeline').getBoundingClientRect().top)<3),'Reduced motion keeps an ordinary accessible gallery at the correct section');
 await p.emulateMedia({reducedMotion:'no-preference'});await delay(300);await check(68);
 await p.click('#toLetter');await check(290);await delay(400);await turn('nextLeaf',392);
 await p.click('#firstFrame');await waitIndex(0);await delay(420);
 report(await p.locator('#fire').isVisible()&&await p.locator('#desk').isHidden(),'A second route from the epilogue returns to camera one');
 if(!flag('wide'))await exercisePhone({b,flag,report,url,out});
};

// A touch surface, including kinetic vertical scroll and horizontal swipes.
async function exercisePhone({b,flag,report,url,out}){
 const m=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-CN',deviceScaleFactor:2});
 if(!flag('http'))await m.context().setOffline(true);
 const failure=[];m.setDefaultTimeout(10000);m.on('pageerror',e=>failure.push(e.message));
 const session=await m.context().newCDPSession(m);
 const finger=async (x0,y0,x1,y1,n=13)=>{
  for(let j=0;j<=n;j++){
    const t=j/n;
    const point={x:x0+(x1-x0)*t,y:y0+(y1-y0)*t,id:43};
    await session.send('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[point]});
    await m.waitForTimeout(21);
  }
  await m.waitForTimeout(85);
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 const steady=async f=>m.waitForFunction(f=>!scrollFrame&&Math.abs(book.at(scrollY)-f)<.2&&Math.abs(+$('#paperScene').dataset.frame-f)<.2,f);
 const mobile=async n=>m.screenshot({path:out+'/'+n+'.jpg',quality:94});
 await m.goto(url,{waitUntil:'load'});
 await m.tap('#bypass');await m.tap('.frames button:last-child');
 await m.waitForFunction(()=>current===5&&Math.abs(pos-5)<.002&&!scrollFrame);
 await mobile('touch-last');
 await m.tap('#fire');await m.waitForSelector('#shot[open]:not(.printing)');await mobile('touch-photo');
 await m.tap('#pressBook');await steady(68);await mobile('touch-cover');
 await finger(55,456,316,464);await steady(124);await mobile('touch-56');
 await m.locator('#photoTargets [data-hit=photo]').nth(1).tap();await m.waitForFunction(()=>dialog.open);await m.tap('#close');
 await finger(55,415,325,419);await steady(168);await mobile('touch-34');
 await finger(185,555,185,325);await steady(212);await mobile('touch-12');
 await finger(170,348,170,634);await steady(168);await mobile('touch-back');
 await m.tap('#toLetter');await steady(290);await m.waitForTimeout(360);
 await m.tap('#pageCentre');await m.waitForSelector('#letterPage[open]');await m.tap('#letterPage .close-sheet');
 await m.tap('#nextLeaf');await steady(392);
 await m.waitForFunction(()=>$('#lastBreeze').currentTime>.3&&+getComputedStyle($('#lastBreeze')).opacity>.95);
 report(await m.evaluate(()=>{const r=$('#lastBreeze').getBoundingClientRect();return r.left<=0&&r.top<.5&&r.right>=W&&r.bottom>=H-.5}),'Portrait epilogue and still have the same frame');
 await mobile('touch-window');
 await m.tap('#firstFrame');await m.waitForFunction(()=>!scrollFrame&&current===0&&$('#desk').hidden&&Math.abs(scrollY-lead)<1);
 report(!failure.length,'Mobile touch, ejection, print, swipe, letter and return');
 await m.close();
}
