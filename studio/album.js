// A high-resolution, optional reading mode for the small handwriting.
// The paper and print coordinates are exactly the ones baked into Blender.
import art from './public/paper/list.json';
import photos from './journal.json';
const story=window.DeskStory,view=window.viewer;
const pageTitles=['花开的时候','我的小角落','下课以后','去吹吹风'];
const $=id=>document.getElementById(id),paper=$('scraps'),pages=$('drawnPages');
const previous=$('beforePage'),next=$('afterPage');
const single=matchMedia('(max-aspect-ratio: 63/50) and (orientation:portrait), (max-width:760px) and (min-height:520px)');
let index=0,origin,dragged=0,from=0,old=0,lock;
const ids=Object.keys(art);
function build(id){
 const leaf=document.createElement('div');leaf.className='printLeaf '+(id.endsWith('l')?'left':'right');
 const stock=new Image();
 stock.src='/s/paper/'+id+'.webp';stock.draggable=false;stock.alt='';
 leaf.append(stock);
 for(const {key,cx,cy,w,h,angle} of art[id].photos){
    const i=photos.findIndex(p=>p[0]===key);
    const hit=document.createElement('button'),print=new Image();
    hit.type='button';hit.className='heldPrint';
    print.src='/s/prints/'+key+'.jpg';print.alt=photos[i].at(-2);print.draggable=false;
    hit.setAttribute('aria-label','阅读《'+photos[i][1]+'》');
    Object.assign(hit.style,{left:cx*100/134.5+'%',top:cy*100/196.2+'%',width:w*100/134.5+'%',height:h*100/196.2+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)'});
    hit.append(print);leaf.append(hit);
    hit.onclick=e=>{if(e.detail&&performance.now()<dragged)return;story.read(6+i)};
 }
 return leaf;
}
function draw(direction=0){
 if(!single.matches)index&=~1;
 const sides=single.matches?1:2;
 const ix=Math.floor(index/2);
 $('scrapTitle').textContent=pageTitles[ix];
 $('sideNo').textContent=(index+1)+(sides===1?'':' – '+(index+2))+'  /  8';
 previous.disabled=index===0;
 next.disabled=index+sides>=ids.length;
 previous.lastChild.nodeValue=sides===1?'上一面':'上一页';
 next.firstChild.nodeValue=sides===1?'下一面':'下一页';
 pages.classList.toggle('one',single.matches);
 pages.replaceChildren(...ids.slice(index,index+sides).map(build));
 if(direction&&!story.reduced())pages.animate([{opacity:.44,transform:'translateX('+(direction*11)+'px)'},{opacity:1,transform:'none'}],{duration:250,easing:'ease-out'});
}
function step(n){
 const k=index+n*(single.matches?1:2);if(k<0||k>=ids.length)return;
 index=k;draw(n);
}
view.reading=()=>paper.open;
view.enlarge=i=>{
 story.stop();origin=document.activeElement;old=i;
 index=i*2;draw();lock=document.body.style.overflow;
 paper.showModal();document.body.style.overflow='hidden';
};
previous.onclick=()=>step(-1);next.onclick=()=>step(1);
$('shrinkLeaf').onclick=$('shutLeaf').onclick=()=>paper.close();
paper.addEventListener('close',()=>{
 document.body.style.overflow=lock||'';
 const i=Math.floor(index/2);
 if(i!==old)story.page(5+i);
 if(origin?.isConnected)origin.focus({preventScroll:true});
});
paper.addEventListener('click',e=>{if(e.target===paper||e.target===$('paperLight'))paper.close()});
pages.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY]});
paper.addEventListener('pointerup',e=>{
 if(!from)return;
 const dx=e.clientX-from[0];const dy=e.clientY-from[1];from=0;
 if(Math.abs(dx)<47||Math.abs(dx)<Math.abs(dy)*1.5)return;
 dragged=performance.now()+400;step(dx<0?1:-1);
});
paper.addEventListener('pointercancel',()=>from=0);
paper.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();step(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);
 }
});
paper.addEventListener('wheel',e=>{e.stopPropagation()},{passive:true});
single.addEventListener('change',()=>{if(paper.open)draw()});
