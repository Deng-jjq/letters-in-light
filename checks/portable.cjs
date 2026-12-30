// Assert every frame and movie is included, as well as the original 6 photos.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const vm=require('node:vm');
const stage=process.env.WINDOW_STAGE;
const file=fs.readFileSync(stage?stage+'/Window.html':'Window.html','utf8');
const reel='const windowReel=';
const at=file.indexOf(reel),last=file.indexOf(';\n',at);
assert.ok(at>0&&last>at,'Embedded film map');
const media=JSON.parse(file.slice(at+reel.length,last));
const groups=[[0,330],[400,792],[800,830],[900,900],[914,914],[925,925]];
const expected=2*(2+groups.reduce((v,[a,b])=>v+b-a+1,0));
assert.equal(Object.keys(media).length,expected);
for(const dir of ['take','tall']){
  for(const [lo,hi] of groups)for(let f=lo;f<=hi;f++)assert.ok(media['film/'+dir+'/'+String(f).padStart(4,'0')+'.webp']);
  assert.ok(media['film/'+dir+'-air.mp4']);
  assert.ok(media['film/'+dir+'-coda.mp4']);
}
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const [name,url] of Object.entries(media)){
  const body=Buffer.from(url.slice(url.indexOf(',')+1),'base64');
  assert.equal(digest(body),digest(fs.readFileSync((stage||'preview')+'/'+name)),name);
  if(name.endsWith('.webp'))assert.equal(body.toString('ascii',8,12),'WEBP');
  if(name.endsWith('.mp4'))assert.equal(body.toString('ascii',4,8),'ftyp');
}
const script=file.slice(file.indexOf('<script>')+8,file.lastIndexOf('</script>'));
new vm.Script(script);
const html=file.slice(0,file.indexOf('<script>'));
assert.equal((html.match(/(?:src|srcset)="film\//g)||[]).length,0);
assert.ok(!/(?:src|srcset|href)="(?:https?:)?\/\//.test(html));
const forPrint=[...script.matchAll(/"data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/g)].map(m=>digest(Buffer.from(m[1],'base64')));
assert.equal(new Set(forPrint).size,6);
for(const [i,n] of ['sun.jpg','flowers.jpg','print3.jpg','print4.jpg','print5.jpg','print6.jpg'].entries()){
 assert.equal(forPrint[i],digest(fs.readFileSync('scene/textures/'+n)),'Printed image is the same file as the one on the desk');
}
console.log('All',expected,'film assets and 6 original photographs verified. Offline file',Buffer.byteLength(file),'bytes.');
