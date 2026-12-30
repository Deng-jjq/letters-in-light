// Song keys stay fixed when the listener changes the running order.
import playlist from './playlist.json';
import {readCredits,clean} from './credits.js';
const fields=['title','artist','composer'];
function edits(t,values){
 for(const k of fields){
   const v=values?.[k];
   t[k]=k!=='title'&&typeof v==='string'?clean(v):clean(v)||t.original[k]||'';
 }
}
const storageKey=t=>'letters.station.v1.'+t.key;
export function reviseTrack(t,values){
 edits(t,values);
 t.edited=!!values;
 if(t.local)return true;
 try{
   if(!values)localStorage.removeItem(storageKey(t));
   else localStorage.setItem(storageKey(t),JSON.stringify(Object.fromEntries(fields.map(k=>[k,t[k]]))));
   return true;
 }catch{return false}
}
export function credit(t){
 if(t.composer&&t.artist===t.composer)return '演唱、作曲 '+t.artist;
 if(t.composer)return (t.artist?t.artist+'  ·  ':'')+'作曲 '+t.composer;
 return t.artist||'本地音乐';
}
export function collection(){
 return playlist.map(({key,duration,companion,trimDb=0,title,artist,composer})=>{
   const t={key,src:'/s/'+key+'.mp3',duration,companion,trimDb,original:{title,artist,composer}};
   let saved;
   try{saved=JSON.parse(localStorage.getItem(storageKey(t)))}catch{}
   edits(t,saved);return t;
 });
}
export const isMusic=f=>/^audio\//i.test(f.type)||/\.(mp3|mp4|wav|flac|m4a|ogg|opus|aac|webm)$/i.test(f.name);
export function localTrack(file){
 const title=clean(file.name.replace(/\.[^.]+$/,''))||'本地音乐';
 const t={local:true,src:URL.createObjectURL(file),duration:0,original:{title,artist:'',composer:''}};
 edits(t);
 t.tags=readCredits(file).then(tags=>{
   if(t.removed)return;
   Object.assign(t.original,tags);
   if(!t.edited)edits(t);
 });
 return t;
}
export function release(t){
 if(!t.local||t.removed)return;
 if(t.probe){
   t.probe.onloadedmetadata=t.probe.onerror=null;
   t.probe.removeAttribute('src');t.probe.load();t.probe=null;
 }
 t.removed=true;URL.revokeObjectURL(t.src);
}
