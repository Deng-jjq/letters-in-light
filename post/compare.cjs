// A private local comparison of the original and new browser captures.
const fs=require('node:fs');
const sharp=require('sharp');
const draft=process.argv.includes('--draft');
const dirs=['working/daylight-source/test-return',process.env.WINDOW_CHECKS||(draft?'working/test-closed':'working/test-web')];
const titles=[
 ['窗边','日记合在桌上。两张相纸靠在一起，封面上压着三枝郁金香。'],
 ['封面','第六张照片收好，先停在封面。轻点或向右拖动，再翻开日记。'],
 ['彩线','发辫旁贴了三根彩线，隔页的两种蓝用同一条纸胶带固定。'],
 ['相纸','开头留在桌上的两张照片，翻到这里，都已经收进了手账。'],
 ['写信','最后一张纸翻过去，左边是一封信，右边是写给你的几句话。']
];
const files=[
 ['key112',['leaf-56','closed-diary'],'leaf-34','leaf-12','written'],
 ['phone112',['touch-56','touch-cover'],'touch-34','touch-12','tall-letter']
];
async function build(){
 const gates=[];
 for(const names of files){
   const frames=[];
   for(const name of names){
     const pair=dirs.map((dir,i)=>fs.readFileSync(dir+'/'+(Array.isArray(name)?name[i]:name)+'.jpg'));
     const [a,b]=await Promise.all(pair.map(p=>sharp(p).metadata()));
     if(a.width!==b.width||a.height!==b.height)throw Error('Different viewport for '+name);
     frames.push({ratio:a.width+'/'+a.height,src:pair.map(p=>'data:image/jpeg;base64,'+p.toString('base64'))});
   }
   gates.push(frames);
 }
 const out=(draft?'working/look/':'')+'Window-Compare.html';
 const data=JSON.stringify({gates,titles});
 const html=fs.readFileSync('post/compare.html','utf8').replace('/*CAPTURES*/',()=>data);
 fs.writeFileSync(out,html);
 console.log(out,Buffer.byteLength(html),'bytes');
}
build().catch(e=>{console.error(e.message);process.exitCode=1});

