// Right-bound album. For a chosen point of contact, interpolate the
// projected 3 x 3 sample grid of a page moving through the real scene.
// Work in normalized coordinates so the same solver fits either camera.
function paperGrip(frames, reverse, u, v, width) {
  const {mix}=WindowCues;
  const start=reverse?frames.at(-1):frames[0];
  const x=(p,k)=>p[k][0],y=(p,k)=>p[k][1];
  const portion=(a,b,t)=>clamp((t-a)/(b-a||1));
  // Project back to the rectangular, resting surface. At rest the page
  // is planar. Alternate across and along the spine to recover its UV.
  let across=.8,down=.5;
  for(let i=0;i<5;i++){
    const edge=(k)=>mix(x(start,k),x(start,k+6),down);
    across=portion(edge(0),edge(2),u);
    const row=(k)=>mix(y(start,k),y(start,k+2),across);
    down=portion(row(0),row(6),v);
  }
  // The moving camera can temporarily carry the bound edge backwards.
  // Map a grab very close to the binding to the nearest usable lever arm.
  across=Math.max(.49,across);
  const a=Math.min(1,Math.floor(across*2)),b=Math.min(1,Math.floor(down*2));
  const idx=3*b+a, ax=2*across-a,ay=2*down-b;
  const sample=p=>mix(mix(x(p,idx),x(p,idx+1),ax),mix(x(p,idx+3),x(p,idx+4),ax),ay);
  const x0=sample(frames[0]),span=Math.max(.08,sample(frames.at(-1))-x0);
  const last=frames.length-1;
  // A little resistance near rest prevents small finger tremors from
  // lifting the edge abruptly, or stalling on a perspective reversal.
  let high=0;
  const travel=frames.map((p,k)=>{
     high=Math.max(high,clamp((sample(p)-x0)/span));
     return mix(high,k/last,.21);
  });
  const reach=clamp(span*width,Math.min(110,W*.29),Math.min(.72*W,.9*H));
  function at(dx){
     const s=clamp((reverse?1:0)+dx/reach);
     let a=0,b=last;
     while(a+1<b){
        const m=(a+b)>>1;
        if(travel[m]<=s)a=m;else b=m;
     }
     return (a+portion(travel[a],travel[b],s))/last;
  }
  return {at,reach};
}
