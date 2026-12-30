// Time is in 24 fps frames. The print, the shot, and the wheel all share the same clock.
const WindowCues=(()=>{
 const ramp=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const settings=(f)=>({
    title:1-ramp(21,54,f),hint:1-ramp(2,19,f),skip:1-ramp(315,335,f),
    air:1-ramp(0,8,f),lens:1-ramp(326,336,f),plate:ramp(306,335,f),
    sweep:1-ramp(329,354,f),
    pin:ramp(330,336,f),etch:ramp(336,343,f),
    settle:1-ramp(332,342,f),marker:ramp(330,339,f),
    prop:ramp(333,351,f),ui:ramp(343,360,f)
 });
 // Fade the room first. The narrow engraved band and its 2.8 marker survive until
 // both arcs coincide. The live album is already rendered in the layer underneath.
 function mask(c,f,cx,cy,r,s){
   if(f<=306)return;
   const m=settings(f);
   const outer=1-m.plate;
   const g=c.createRadialGradient(cx,cy,0,cx,cy,r*1.67);
   const add=(dist,opacity)=>g.addColorStop(Math.min(1,Math.max(0,dist/(r*1.67))),'rgba(0,0,0,'+opacity+')');
   // Light returns from within the lens. Keep the moving knurled band
   // continuous for a few frames longer than the optical reflection.
   const glass=1-ramp(306,331,f),rim=1-ramp(311,336,f);
   add(0,glass);add(r*.71,glass);add(r*.838,outer);
   add(r*.909,mix(outer,m.lens,.24));add(r*.948,m.lens);
   add(r*1.003,m.lens);add(r*1.066,rim);add(r*1.66,rim);
   c.save();c.globalCompositeOperation='destination-in';c.fillStyle=g;
   const t=c.getTransform();
   const w=c.canvas.width/t.a,h=c.canvas.height/t.d;
   c.fillRect(0,0,w,h);
   if(h>cy+.2*r){
     // On tall phones the far rim intersects the lower two corners.
     // Keep the registration mask only on the near, engraved edge.
     const spill=c.createLinearGradient(0,cy+.12*r,0,cy+.72*r);
     spill.addColorStop(0,'#000');
     spill.addColorStop(1,'rgba(0,0,0,'+(1-ramp(306,327,f))+')');
     c.fillStyle=spill;c.fillRect(0,0,w,h);
   }
   c.restore();
 }
 // The silhouette, the outermost petal and the open print form a triangle.
 // Keep them inside the first composition and return to the optical centre
 // before reaching the book. Use the same crop on the poster and idle video.
 function composition(w,h,tall=w<=h){
   const shape=w/h,base=tall?9/16:16/9;
   const visible=Math.min(1,shape/base),v=Math.min(1,base/shape);
   const cut=1-visible;
   const tip=tall?.915:.962;
   const align=tall?.5:.615;
   const max=tall?.748:.906;
   const goal=cut?Math.max(align,(tip-.971*visible)/cut):align;
   const x=Math.min(max,goal,cut?(tall?.166:.293)/cut:1);
   const y=tall?.52:Math.min(.548,.052/Math.max(.01,1-v));
   return {x,y};
 }
 // Fit the physical sensor to the viewport, then register the etched aperture
 // witness to the active lens dial, accounting for CSS scaling and safe areas.
 function fit(w,h,iw,ih,f,cx,top,s){
   const yGate=iw<ih;
   const p=ramp(246,330,f);
   const indexX=(yGate?.50:.68),indexY=(yGate?.1747:.2333);
   const cover=Math.max(w/iw,h/ih);
   // Reserve just enough overscan for browsers with a capped dial type size.
   const aim=top+60*s;
   const registered=Math.max(cover,cx/(indexX*iw),(w-cx)/((1-indexX)*iw),aim/(indexY*ih),(h-aim)/((1-indexY)*ih));
   const scale=mix(cover,registered,ramp(205,322,f));
   const width=scale*iw,height=scale*ih;
   const place=composition(w,h,yGate);
   // Use existing overscan on tall phones to follow the two photographs,
   // then leave a margin for the side dial as the camera comes back into view.
   // At both native film ratios there is no crop, hence no extra motion.
   const lift=ramp(117,170,f)*(1-ramp(174,224,f));
   const sweep=yGate?.055*ramp(54,101,f)*(1-ramp(117,170,f))-.162*lift:0;
   const anchor=mix(place.x,.5,ramp(18,102,f))+sweep;
   const horizon=mix(place.y,yGate?.52:.53,ramp(18,102,f))-(yGate?0:.083*lift);
   const offset=top+60*s-indexY*height;
   const x=mix((w-width)*anchor,cx-indexX*width,p);
   const y=mix((h-height)*horizon,offset,p);
   return [Math.max(w-width,Math.min(0,x)),Math.max(h-height,Math.min(0,y)),width,height];
 }
 return {ramp,mix,settings,composition,mask,fit,match:330,length:360,fps:24};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WindowCues;
