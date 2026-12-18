'use strict';
// Loopback for a clean checkout. Serve only the signed game's public assets
// and its browser cache worker. Never expose the root or recurse into output.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.js':'application/javascript; charset=utf-8','.html':'text/html; charset=utf-8',
 '.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const files=fs.readFileSync(path.join(root,'android/assets.txt'),'utf8').trim().split(/\s+/);
const allowed=new Set([...files,'sw.js']);
function createServer(onAsset=()=>{}){
 const assets=new Map();
 for(const name of allowed){
  if(!/^(?:index\.html|garden\.js|care\.js|keeper\.js|sw\.js|music\/out\/sounds\.json|artwork\/[A-Za-z0-9_-]+\.(?:webp|woff2))$/.test(name))
   throw Error('Unexpected asset '+name);
  assets.set('/'+name,fs.readFileSync(path.join(root,name)))
 }
 const app=http.createServer((req,res)=>{
  const here='127.0.0.1:'+app.address().port;
  let file=req.url.split('?')[0];
  if(file==='/')file='/index.html';
  if(req.headers.host!==here||!assets.has(file)||!['GET','HEAD'].includes(req.method)){
   res.writeHead(404);res.end();return
  }
  onAsset(file.slice(1));
  const body=assets.get(file);
  res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-cache',
   'Content-Length':body.length,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"frame-ancestors 'none'",'Cross-Origin-Resource-Policy':'same-origin'});
  res.end(req.method==='HEAD'?null:body)
 });
 return app
}
if(require.main===module){
 const port=Number(process.argv[2]||4173);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Select a port between 1024 and 65535.');
 const app=createServer();
 app.listen(port,'127.0.0.1',()=>console.log('我的開心多肉園　http://127.0.0.1:'+port+'/?welcome'));
}
module.exports={allowed,createServer};
