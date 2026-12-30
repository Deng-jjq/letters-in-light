// Extend only the review cut. The six sets of shutter assets, the original
// timing and the printed master are not duplicated or patched on disk.
const extra=require('./journal.json');
const letterFilm=require('./bind-letter.cjs');
const numbers=Object.fromEntries(extra.map(([key],i)=>[key,i+7]));
module.exports=function insert(html,read){
 function patch(from,to){
   const at=html.indexOf(from);
   if(at<0)throw new Error('Missing reel cue '+from);
   html=html.slice(0,at)+to+html.slice(at+from.length);
 }
 const anchor='const PaperMarks=',at=html.indexOf(anchor)+anchor.length;
 const serialized=html.slice(at,html.indexOf(';',at)),marks=JSON.parse(serialized);
 for(const gate of ['take','tall']){
    const photos=JSON.parse(read('public/ink/'+gate+'/marks.json'));
    const m=marks[gate];
    m.hits[466]=m.hits[290];m[466]=m[290];
    const left=m.hits[256]; // all three mounted photo leaves are now on the right
    const oldLetter=m.turns[3];
    for(const [f,images] of Object.entries(photos)){
       m.hits[f]=left;
       m[f]=Object.fromEntries(Object.entries(images).map(([k,pts])=>[numbers[k],pts]));
    }
    m.turns.splice(3,1,...Array(4).fill(m.turns[2]),oldLetter);
 }
 patch(anchor+serialized,anchor+JSON.stringify(marks));
 // The camera count N stays six. The single physical darkroom has ten extra
 // image records and uses the original reader, collection and zoom gestures.
 const patternStart=html.indexOf("const li=document.createElement('li');",html.indexOf('const items=cameras.map'));
 const end=html.indexOf('return {unit,dot,li,heart,camera,props};',patternStart);
 if(patternStart<0||end<=patternStart)throw Error('Photo card template missing');
 const template=html.slice(patternStart,end).replace('Frame ${num(i)}','Note ${num(i-N)}');
 const index='const disc=';patch(index,`
 const looseNotes=${JSON.stringify(extra)};
 const allPrints=items.concat(looseNotes.map(([key,...record],k)=>{
   const i=k+N;
   images.push('/s/prints/'+key+'.jpg');memories.push(record);
   const [title,,verse]=record;
   ${template}
   li.classList.add('scrapPhoto');li.dataset.print=key;
   return {li,heart};
 }));
 `+index);
 patch('items.forEach(({li,heart},i)','allPrints.forEach(({li,heart},i)');
 patch('function read(i){\n stopPlay();cancelMotion();selected=(i+N)%N;',`let printCount=N;
function read(i){
 stopPlay();cancelMotion();
 if(!dialog.open)printCount=scrollY>end+1||i>=N?allPrints.length:N;
 selected=(i+printCount)%printCount;`);
 patch("'FRAME '+num(selected)+' / 06'","(selected>=N?'NOTE '+num(selected-N)+' / '+(allPrints.length-N):'FRAME '+num(selected)+' / 06')");
 patch("if(scrollY<=end+1){scrollTo(0,lead+selected*segment)", "if(selected<N&&scrollY<=end+1){scrollTo(0,lead+selected*segment)");
 patch("$('.large img').src=images[selected];", "dialog.classList.toggle('small-negative',[9,11,12,13].includes(selected));$('.large img').src=images[selected];");
 // Virtual frame ids keep the original 31-frame transparent print pass in a
 // separate band. All time mapping is done before requesting a real file.
 const rs=html.indexOf('function makeReturnReel('),re=html.indexOf('function paperGrip(',rs);
 if(rs<0||re<0)throw Error('Original desk reel missing');
 let reel=html.slice(rs,re);
 const shift={800:1800,830:1830,792:968,392:568,386:562,391:567,255:431,290:466,344:520,256:432,334:510,333:509,383:559};
 reel=reel.replace(/\b(800|830|792|392|386|391|255|290|344|256|334|333|383)\b/g,m=>shift[m]);
 const img="const file='film/'+gate+'/'+String(id).padStart(4,'0')+'.webp';";
 if(!reel.includes(img))throw Error('Missing file map');
 // The last turn and the move to the radio are one continuous printed take.
 // Keep the original transparent photo exposures in their separate range.
 const {first,last}=letterFilm.verify();
 reel=reel.replace(img,`const letter=id>=${400+first}&&id<=${400+last},insert=id>612&&id<${400+first};
   const frameId=(letter||insert)?id-400:id>=1800?id-1000:id>=832?id-176:id;
   const file=(letter?'/s/letter/':insert?'/s/ink/':'film/')+gate+'/'+String(frameId).padStart(4,'0')+'.webp';`);
 html=html.slice(0,rs)+reel+html.slice(re);
 // The originals were held at 124, 168, 212. Give every new curl 44 actual
 // exposures too, in both directions, before moving on to the letter.
 patch('const steps=[-46,68,124,168,212,290,392];','const steps=[-46,68,124,168,212,256,300,344,388,466,568];');
 patch("'第三页，花间回眸，窗边的光','写给你'", "'第三页，花间回眸，窗边的光','第四页，花开的时候','第五页，我的小角落','第六页，下课以后','第七页，去吹吹风','写给你'");
 patch('3.58*H','7.58*H');
 patch('marks=[end,first,spread,spread+H,spread+2*H,read,final];','marks=[end,first,...Array.from({length:7},(_,i)=>spread+H*i),read,final];');
 // Fractional device pixels can put the scroll stop a few hundredths of
 // a frame away from the actual exposure after rotating a phone.
 patch('last=at(y);','const stop=near(y);last=!internal&&Math.abs(marks[stop]-y)<.7?steps[stop]:at(y);');
 patch('const on=!reduced.matches&&!failed;','const on=!failed;');
 patch('if(Math.abs(from-to)<.08)','if(reduced.matches||Math.abs(from-to)<.08)');
 patch('if(segment<0||segment>=4)','if(segment<0||segment>=8||reduced.matches)');
 patch('const beforeLetter=g.i===4;','const beforeLetter=g.i===letterStep-1;');
 patch('mix(290,256,ramp(0,run,-dx)):mix(212,256,g.curve.at(pull))','mix(466,432,ramp(0,run,-dx)):mix(388,432,g.curve.at(pull))');
 patch('beforeLetter?256:','beforeLetter?432:');
 patch('f>=254?letter','f>=430?letter');patch('last>=254?letter','last>=430?letter');
 patch('ramp(358,388,f)','ramp(534,564,f)');patch('ramp(293,327,f)','ramp(469,503,f)');
 patch("i===4?'翻到信件'", "i===letterStep-1?'翻到信件'");
 patch("for(const [number,pts] of Object.entries(bookmarks[k]).reverse()){",
       "if(!window.viewer?.customTargets?.(k,make)) for(const [number,pts] of Object.entries(bookmarks[k]).reverse()){");
 patch('f<234?4:f<366?5:6;', 'f<234?4:f<278?5:f<322?6:f<366?7:f<410?8:f<542?9:10;');
 patch("(['I','II','III','IV'][id-2]||'IV')+'   /   IV'","(['I','II','III','IV','V','VI','VII','VIII'][id-2]||'VIII')+'   /   VIII'");
 patch("id===4?'读信'", "id===letterStep-1?'读信'");
 // Keep the action distinct from the reading hint. A page turn can change
 // the hint into the letter opener while a pointer is still down.
 patch('<button id="pageCentre">',`<button type="button" id="editSpread" aria-haspopup="dialog" aria-controls="studioBook" title="涂鸦、拼贴照片或调整排版" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.8 5.2l4 4M3.5 20.5l1.1-5L16.7 3.4a2.8 2.8 0 0 1 4 4L8.5 19.5zM13 20.5h7.5"/></svg>
      <span>编辑本页</span>
    </button>
    <button id="pageCentre">`);
 patch("const centre=$('#pageCentre'),",`const editSpread=$('#editSpread');
 const firstScrap=5,lastScrap=8;
 const editable=i=>i>=firstScrap&&i<=lastScrap;
 const centre=$('#pageCentre'),`);
 patch("if(id!==leaf){",`// Do not flash the editor while jumping straight to the letter.
   const showEdit=editable(id)&&(auto===null||editable(auto))
     &&f>=steps[firstScrap]-2&&f<=steps[lastScrap]+2;
   if(editSpread.hidden===showEdit)editSpread.hidden=!showEdit;
   if(id!==leaf){`);
 patch('centre.disabled=!reading&&!closed;','centre.hidden=editable(id);centre.disabled=!reading&&!closed;');
 patch("else if(leaf===letterStep)openSheet(mail)};",`else if(leaf===letterStep){openSheet(mail);window.DeskStory.page('letter')}};
 editSpread.onclick=()=>{
   if(!active||editSpread.hidden||!editable(leaf)||grip?.engaged)return;
   window.viewer.enlarge(leaf-firstScrap,'draw');
 };`);
 patch("if(index.panel.open||mail.panel.open)return true;", "if(index.panel.open||mail.panel.open||window.viewer?.reading?.())return true;");
 patch("const flag=make(point(pos,r,d),'书签 · '+names[j+2],()=>travel(j+2),'tab');",
  "const page=j===3?5:j+2;const flag=make(point(pos,r,d),'书签 · '+names[page],()=>travel(page),'tab');");
 patch('if(steps[j+2]===k)flag.setAttribute', 'if(steps[page]===k)flag.setAttribute');
 html=html.replaceAll("#desk[data-page='5']","#desk[data-page='9']").replaceAll('#desk[data-page="5"]','#desk[data-page="9"]');
 patch('轻点相纸读故事，页签可以跳页。','轻点相纸读故事，页签可以跳页。第四到第七页，点下方的「编辑本页」即可涂鸦、拼贴照片。读完最后一页，轻点信封，镜头将向右移到收音机。');

 return html;
};
