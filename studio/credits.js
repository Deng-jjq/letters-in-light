// Read only text fields from a selected local file. Use bounded slices and
// skip artwork and audio payloads even if the MP4 index follows the music.
export function clean(s){
 return typeof s==='string'?Array.from(s.replace(/[\x00-\x1f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()).slice(0,100).join(''):'';
}
const decode=(a,charset='utf-8')=>new TextDecoder(charset).decode(a);
const code=(a,offset,n=4)=>String.fromCharCode(...a.subarray(offset,offset+n));
const word=(a,i,bits=8,n=4)=>{
 let out=0;
 for(let j=i;j<i+n;j++)out=out*2**bits+(a[j]&(2**bits-1));
 return out;
};
const text=(a,charset)=>clean(decode(a,charset));
const limit=2*1024*1024;
const idTags={TIT2:'title',TPE1:'artist',TCOM:'composer',TT2:'title',TP1:'artist',TCM:'composer'};
function mp3(b,tags){
 const ver=b[3],small=ver===2;
 if(ver<2||ver>4)return;
 const end=Math.min(b.length,10+word(b,6,7));
 let at=10;
 if(b[5]&64)at+=ver===4?word(b,at,7):4+word(b,at);
 for(let i=0;i<256&&at+(small?6:10)<=end;i++){
   const field=idTags[code(b,at,small?3:4)];
   const n=small?word(b,at+3,8,3):word(b,at+4,ver===4?7:8);
   at+=small?6:10;
   if(!n||at+n>end)break;
   if(field&&n>1&&n<8192){
     const charset=['windows-1252',b[at+1]===254?'utf-16be':'utf-16le','utf-16be','utf-8'][b[at]];
     if(charset)tags[field]=text(b.subarray(at+1,at+n),charset);
   }
   at+=n;
 }
}
const mpFields={'©nam':'title','©ART':'artist',aART:'artist','©wrt':'composer'};
function mpList(b,start,end,tags,depth=0){
 if(depth>5)return;
 for(let i=0,p=start;i<512&&p+8<=end;i++){
   const key=code(b,p+4),n=word(b,p);
   if(n<8||p+n>end)break;
   if(['udta','meta','ilst'].includes(key)){
     mpList(b,p+(key==='meta'?12:8),p+n,tags,depth+1);
   }else if(mpFields[key]&&n>24&&n<8192&&code(b,p+12)==='data'){
     if(key!=='aART'||!tags.artist)tags[mpFields[key]]=text(b.subarray(p+24,p+n),b[p+19]===2?'utf-16be':'utf-8');
   }
   p+=n;
 }
}
function comments(b,start,tags){
 let p=start;
 const length=()=>{if(p+4>b.length)return limit+1;const n=new DataView(b.buffer,b.byteOffset+p,4).getUint32(0,true);p+=4;return n};
 const vendor=length();p+=vendor;
 const count=Math.min(512,length());
 for(let i=0;i<count&&p+4<=b.length;i++){
   const n=length();
   if(p+n>b.length)return;
   if(n<8192){
     const s=decode(b.subarray(p,p+n)),at=s.indexOf('='),field=s.substring(0,at).toLowerCase();
     if(['title','artist','composer'].includes(field))tags[field]=clean(s.slice(at+1));
   }
   p+=n;
 }
}
export async function readCredits(file){
 const tags={};
 try{
   const bytes=async(at,n)=>new Uint8Array(await file.slice(at,at+n).arrayBuffer());
   const head=await bytes(0,32);
   if(code(head,0,3)==='ID3'){
     mp3(await bytes(0,Math.min(limit,10+word(head,6,7))),tags);
   }else if(code(head,4)==='ftyp'){
     for(let i=0,p=0;i<64&&p+8<=file.size;i++){
       const h=p?await bytes(p,16):head;
       const large=word(h,0)===1,n=large?word(h,8,8,8):word(h,0),size=large?16:8;
       if(n<size||p+n>file.size)break;
       if(code(h,4)==='moov'){
         const box=await bytes(p+size,Math.min(limit,n-size));
         mpList(box,0,box.length,tags);break;
       }
       p+=n;
     }
   }else if(code(head,0)==='fLaC'){
     const b=await bytes(0,limit);
     for(let p=4;p+4<b.length;){
       if((b[p]&127)===4){comments(b,p+4,tags);break}
       if(b[p]&128)break;
       p+=4+word(b,p+1,8,3);
     }
   }
 }catch{/* A malformed tag must never interrupt audio playback. */}
 for(const key of Object.keys(tags))if(!tags[key])delete tags[key];
 return tags;
}
