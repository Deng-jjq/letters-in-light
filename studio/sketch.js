// Ink is attached to the leaf, in tenths of a millimetre. A stroke can be
// erased without erasing photo material or the handwriting of the master.
export const colours=['#49372f','#b84647','#d78085','#df9d3b','#568261','#396196','#816091'];
export const patterns=['原页','素纸','点阵','方格','横线'];
export const widths={pen:[.52,1.04,2.1],marker:[2.25,4.65,8],rubber:[3.6,7.2,13.5]};
export const clean=()=>({under:0,strokes:[]});
export function valid(layer){
 return layer&&Number.isInteger(layer.under)&&layer.under>=0&&layer.under<patterns.length&&
  Array.isArray(layer.strokes)&&layer.strokes.every(s=>s&&Object.hasOwn(widths,s.tool)&&
  colours.includes(s.color)&&widths[s.tool].includes(s.width)&&Array.isArray(s.path)&&s.path.length>=2&&
  !(s.path.length%2)&&s.path.every(n=>Number.isInteger(n)&&n>=-30&&n<=2000));
}
export function blank(g,under,w,h){
 g.save();g.fillStyle='#fbf3e7';g.fillRect(0,0,w,h);
 if(under===2){
   g.fillStyle='#b49779aa';
   for(let y=9;y<h-8;y+=5.4)for(let x=8;x<w-6;x+=5.4)g.fillRect(x,y,.46,.46);
 }else if(under!==1){
   const lattice=under===3;
   g.lineWidth=.14;g.strokeStyle=lattice?'#86a29866':'#ae8d7466';g.beginPath();
   for(let y=11;y<h-8;y+=lattice?6.21:8.14){g.moveTo(8,y);g.lineTo(w-8,y)}
   if(lattice)for(let x=8;x<w-7;x+=6.21){g.moveTo(x,11);g.lineTo(x,h-5.14)}
   g.stroke();
 }
 g.restore();
}
export function stroke(g,{path:p,width,color,tool}){
 if(!p.length)return;
 g.save();g.globalAlpha=tool==='marker'?.39:tool==='pen'?.97:1;
 if(tool==='rubber')g.globalCompositeOperation='destination-out';
 g.fillStyle=g.strokeStyle=color;g.lineWidth=width;g.lineCap=g.lineJoin='round';
 g.beginPath();
 if(p.length===2){g.arc(p[0]/10,p[1]/10,width/2,0,Math.PI*2);g.fill()}
 else{
   g.moveTo(p[0]/10,p[1]/10);
   for(let i=2;i<p.length-2;i+=2){
     g.quadraticCurveTo(p[i]/10,p[i+1]/10,(p[i]+p[i+2])/20,(p[i+1]+p[i+3])/20);
   }
   g.lineTo(p.at(-2)/10,p.at(-1)/10);g.stroke();
 }
 g.restore();
}
// Match the paper texture resolution. Cache both the mount and the old ink
// for the duration of one gesture so a frame never decodes a negative again.
export function overlay(canvas,base,committed,draft,w,h){
 const copy=(ctx,source)=>{
    ctx.save();ctx.resetTransform();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(source,0,0);ctx.restore();
 };
 const fresh=()=>{
    const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
    const g=layer.getContext('2d');g.scale(layer.width/w,layer.height/h);return g;
 };
 let cache;
 if(draft){
   if(!draft.buffers){
      const background=fresh(),ink=fresh();
      copy(background,base);committed.forEach(s=>stroke(ink,s));
      draft.buffers={background,ink,now:fresh()};
   }
   cache=draft.buffers;
 }
 const g=canvas.getContext('2d');
 g.save();g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 if(cache){
    const {background,ink,now}=cache;
    copy(g,background.canvas);
    now.clearRect(0,0,w,h);copy(now,ink.canvas);
    draft.list.forEach(s=>stroke(now,s));copy(g,now.canvas);
 }else if(committed.length){
    const ink=fresh();committed.forEach(s=>stroke(ink,s));copy(g,ink.canvas);
 }
 g.restore();
}
