'use strict';
// Export a new, public-only folder. Never publish the working directory.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'output');
const source=f=>fs.readFileSync(path.join(root,f));
const hash=(b,fmt='hex')=>crypto.createHash('sha256').update(b).digest(fmt);
const files=source('android/assets.txt').toString().trim().split(/\s+/);
const worker=source('sw.js'),release=JSON.parse(worker.toString().match(/^const release=(\{.*\});$/m)[1]);
assert.deepEqual(files,Object.keys(release.digests));
assert.equal(files.length,19);
const staticFiles=new Map();
for(const name of files){
 assert.match(name,/^(?:index\.html|(?:garden|care|keeper)\.js|artwork\/[A-Za-z0-9_-]+\.(?:webp|woff2)|music\/out\/sounds\.json)$/);
 const bytes=source(name);
 assert.equal(hash(bytes,'base64'),release.digests[name],'Rebuild '+name);
 staticFiles.set(name,bytes)
}
staticFiles.set('sw.js',worker);
function exportFiles(){
 fs.mkdirSync(out,{recursive:true});
 const dest=fs.mkdtempSync(path.join(out,'solo-public-'+hash(worker).slice(0,10)+'-'));
 for(const [name,buf] of staticFiles){
  const target=path.join(dest,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,buf,{flag:'wx'});
  assert.equal(hash(fs.readFileSync(target)),hash(buf))
 }
 console.log('Public files verified:',staticFiles.size,'\n'+path.relative(root,dest))
}
async function compare(){
 const home='https://yaya-succulent-island-test-1214.vercel.app/';
 const get=name=>fetch(home+name,{redirect:'error',signal:AbortSignal.timeout(30000)});
 for(const [name,buf] of [...staticFiles,['?welcome',staticFiles.get('index.html')]]){
  const r=await get(name);assert.equal(r.status,200,name);assert.equal(hash(Buffer.from(await r.arrayBuffer())),hash(buf),name)
 }
 for(const name of ['api/market','api/restore','api/coffee']){
  const r=await get(name);assert.equal(r.status,404,name);await r.arrayBuffer()
 }
 console.log('Static files, entry and disabled routes verified on test site.')
}
if(process.argv.includes('--check-site'))compare().catch(e=>{console.error(e.message);process.exitCode=1});
else exportFiles();
