// A loopback-only review. No project-root file server, uploads or external URLs.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const base=path.join(__dirname,'public'),roll=path.join(__dirname,'..','preview','film');
const port=Number(process.argv[2]||5180);
const mime={'.html':'text/html; charset=UTF-8','.css':'text/css; charset=UTF-8','.js':'text/javascript; charset=UTF-8','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg','.dat':'application/octet-stream'};
function resolve(url){
 const p=url.split('?')[0];
 if(p==='/'||p==='/index.html')return path.join(base,'index.html');
 if(['/ending/','/ending','/Ending.html'].includes(p))return path.join(base,'ending.html');
 if(/^\/s\/(?:[a-zA-Z0-9_-]+\/){0,3}[\w-]+\.(?:webp|woff2|mp3|mp4|jpg|js|css|dat|json|svg)$/.test(p))
   return path.join(base,p.slice(3));
 const m=/^\/film\/(take|tall)\/(\d{4})\.webp$/.exec(p);
 if(m){
   if(+m[2]>=690&&+m[2]<=792)return path.join(base,'station',m[1],m[2]+'.webp');
   return path.join(roll,p.slice(6));
 }
 if(/^\/film\/(?:take|tall)-air\.mp4$/.test(p))return path.join(roll,p.slice(6));
 return '';
}
const server=http.createServer((req,res)=>{
 const abort=code=>{res.writeHead(code);res.end()};
 if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(req.headers.host||''))return abort(403);
 if(req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')return abort(403);
 if(!['GET','HEAD'].includes(req.method))return abort(405);
 if(req.url.startsWith('/favicon'))return abort(204);
 const file=resolve(req.url);
 if(!file)return abort(404);
 const ext=path.extname(file),zipped=ext==='.dat';
 const filename=file+(zipped?'.gz':'');
 const stat=fs.statSync(filename,{throwIfNoEntry:false});
 if(!stat?.isFile()||!mime[ext])return abort(404);
 const size=stat.size,tag='"'+size+'-'+Math.round(stat.mtimeMs)+'"';
 res.setHeader('Content-Type',mime[ext]);
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('X-Frame-Options','SAMEORIGIN');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cache-Control',['.html','.js','.css','.json'].includes(ext)?'private, no-cache':'private, max-age=240');
 res.setHeader('ETag',tag);
 if(zipped)res.setHeader('Content-Encoding','gzip');
 if(!req.headers.range&&req.headers['if-none-match']===tag)return abort(304);
 let start=0,end=size-1,status=200;
 if(!zipped){
  res.setHeader('Accept-Ranges','bytes');
  if(req.headers.range){
   const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
   if(!m||+m[1]>=size)return abort(416);
   start=+m[1];end=m[2]?Math.min(+m[2],size-1):end;
   if(end<start)return abort(416);
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);status=206;
  }
 }
 res.setHeader('Content-Length',end-start+1);res.writeHead(status);
 if(req.method==='HEAD')return res.end();
 const src=fs.createReadStream(filename,{start,end});
 src.on('error',()=>res.destroy());res.on('close',()=>src.destroy());src.pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
