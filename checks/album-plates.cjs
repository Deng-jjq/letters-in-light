// Reference snapshots from the local project at the two exact film gates.
// Export the actual turning underlay, without film glass or transport controls.
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs');
const cue=require('../motion/cues.js');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [tag,width,height,deviceScaleFactor] of [['landscape',1440,810,4/3],['portrait',450,800,2]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor,locale:'zh-CN',reducedMotion:'no-preference'});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.resolve(process.env.WINDOW_STAGE||'preview','index.html')).href);
    await page.evaluate(()=>{scrollTo(0,lead);track()});
    await page.waitForFunction(()=>$('#film').hidden&&!$('main').inert&&stage.dataset.metal);
    await page.addStyleTag({content:'#film{visibility:hidden!important} *,*::before,*::after{animation:none!important;transition:none!important}'});
    await page.waitForSelector('.camera[aria-hidden="false"]:visible');
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(210);
    const shot=suffix=>page.screenshot({path:'motion/'+tag+'-'+suffix+'.png',animations:'disabled'});
    const folder='working/match/'+tag;
    fs.mkdirSync(folder,{recursive:true});
    await shot('full');
    for(let f=307;f<cue.length;f++){
      // Override only the head position. The same CSS, plate and clock as
      // during playback handle the pointer, dial, camera, text and controls.
      await page.evaluate(n=>opening.setPosition(lead*n/WindowCues.length),f);
      await page.screenshot({path:folder+'/'+f+'.png'});
    }
    await page.evaluate(()=>opening.setPosition(lead));
    await page.addStyleTag({content:'header, .stage .copy, .stage .filmbar { visibility:hidden!important }'});
    await shot('focus');
    await page.addStyleTag({content:'.stage .turn, .stage .mark { visibility:hidden!important }'});
    await shot('plate');
    await page.addStyleTag({content:'#ring {visibility:hidden!important}'});
    await shot('bare');
    // Composite the actual title, including its responsive type and shadow,
    // into the silent films. Do not include the interactive transport controls.
    await page.addStyleTag({content:`
      html, body {background:transparent!important}
      body > :not(#film), #film > :not(#windowTitle) {display:none!important}
      body > #film, #film > #windowTitle {display:block!important;opacity:1!important;visibility:visible!important}
    `});
    await page.evaluate(()=>{document.getElementById('film').hidden=false;document.getElementById('windowTitle').hidden=false});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'motion/'+tag+'-title.png',animations:'disabled',omitBackground:true});
    await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
