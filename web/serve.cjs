// Local preview only. No upload or directory listing. Chrome/Safari can range-seek the silent opening and closing loops.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const project=path.resolve(__dirname,'..');
const port=Number(process.argv[2]||5177);
const files={
  '/':['preview/index.html','text/html; charset=UTF-8'],
  '/index.html':['preview/index.html','text/html; charset=UTF-8'],
  '/ending/':['Ending.html','text/html; charset=UTF-8'],
  '/ending':['Ending.html','text/html; charset=UTF-8'],
  '/Ending.html':['Ending.html','text/html; charset=UTF-8'],
  '/Window.mp4':['Window.mp4','video/mp4'],
  '/Window.html':['Window.html','text/html; charset=UTF-8']
};
const server=http.createServer((req,res)=>{
 const pathname=(req.url||'').split('?')[0];
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 const end=status=>{res.writeHead(status);res.end()};
 if(!['GET','HEAD'].includes(req.method))return end(405);
 if(pathname==='/favicon.ico')return end(204);
 let pair=Object.hasOwn(files,pathname)?files[pathname]:null;
 if(/^\/film\/(?:tall|take)\/\d{4}\.webp$/.test(pathname))pair=['preview'+pathname,'image/webp'];
 if(/^\/film\/(?:tall|take)-(?:air|coda)\.mp4$/.test(pathname))pair=['preview'+pathname,'video/mp4'];
 if(!pair)return end(404);
 const [name,type]=pair,file=path.join(project,name);
 const stat=fs.statSync(file,{throwIfNoEntry:false});
 if(!stat||!stat.isFile())return end(404);
 const etag='"'+stat.size+'-'+Math.round(stat.mtimeMs)+'"';
 res.setHeader('Cache-Control',type==='image/webp'?'private, max-age=600':'private, no-cache');
 res.setHeader('ETag',etag);
 if(!req.headers.range&&req.headers['if-none-match']===etag)return end(304);
 const size=stat.size;
 let start=0,stop=size-1,status=200;
 res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Type',type);
 if(req.headers.range){
   const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
   if(!match)return end(416);
   start=Number(match[1]);if(match[2])stop=Math.min(stop,Number(match[2]));
   if(start>stop||start<0||start>=size)return end(416);
   res.setHeader('Content-Range','bytes '+start+'-'+stop+'/'+size);status=206;
 }
 res.setHeader('Content-Length',String(stop-start+1));
 res.writeHead(status);
 if(req.method==='HEAD'){res.end();return}
 const source=fs.createReadStream(file,{start,end:stop});
 source.on('error',()=>res.destroy());res.on('close',()=>source.destroy());
 source.pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
