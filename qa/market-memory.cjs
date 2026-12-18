const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),G=require('../src/model.js');
const assert=require('node:assert/strict');
// Run the real request handler with a private, in-memory object store. Never connects to a live room.
function marketHarness({random=[],legacyGarden,existingFive=false,model=G,play,delay=0}={}){
 const files=new Map(),stats={reads:0,lists:0,writes:0,collisions:0};
 if(legacyGarden){
  const room='0123456789',secret=crypto.createHash('sha256').update('local-qa-only-1').digest('hex');
  const key=crypto.createHash('sha256').update(room+secret).digest('hex');
  const db={room,epoch:1800000000000,members:{[key]:structuredClone(legacyGarden)}};
  files.set('garden-v2/'+room+'/1.json',JSON.stringify(db))
 }
 const tick=()=>new Promise(resolve=>delay?setTimeout(resolve,delay):setImmediate(resolve));
 let clock=1800000000000;
 const store={
  async list({prefix,cursor,limit}){stats.lists++;
   await tick();
   const keys=[...files.keys()].filter(k=>k.startsWith(prefix)),i=Number(cursor)||0;
   return {blobs:keys.slice(i,i+limit).map(pathname=>({pathname})),cursor:i+limit<keys.length?String(i+limit):undefined}
  },
  async get(file,options){
   await tick();assert.equal(options.access,'private');assert.equal(options.useCache,false);stats.reads++;
   if(!files.has(file))return null;
   return {stream:new Response(files.get(file)).body}
  },
  async put(file,body,options){
   await tick();
   assert.equal(options.allowOverwrite,false);assert.equal(options.access,'private');
   if(files.has(file)){stats.collisions++;throw Error('version already exists')}
   files.set(file,body);stats.writes++;return {pathname:file}
  }
 };
 class MockDate extends Date{static now(){return clock}}
 const mod={exports:{}};
 // Optional deterministic plant seeds. The garden engine still executes in full in the isolated room.
 let engine=model;
 if(random.length){
  const code=readFileSync(path.join(__dirname,'../src/model.js'),'utf8'),sandbox={module:{exports:{}},Date:MockDate,structuredClone,crypto:{getRandomValues(buffer){
   if(random.length){buffer.fill(random.shift());return buffer}
   return crypto.getRandomValues(buffer)
  }}};
  new vm.Script(code,{filename:'room-model.js'}).runInNewContext(sandbox);engine=sandbox.module.exports;
 }
 // Explicit pre-update room fixture. Only the old starting inventory differs.
 // All transactions, save validation and server permissions run through the live source.
 if(existingFive){
  const original=engine;
  engine={...original,openGarden(t){const me=original.initial(t);me.guide=false;me.breeding=true;return me}}
 }
 const context=vm.createContext({module:mod,exports:mod.exports,Response,Date:MockDate,console,require(name){
   if(name==='@vercel/blob')return store;
   if(name==='../lib/rooms.js')return require('../lib/rooms.js');
   if(name==='../lib/play.js')return {service:play||require('../lib/play.js').createPlay({active:()=>false})};
   if(name==='node:crypto')return crypto;
   if(name==='../lib/model.js')return engine;
   if(name==='../lib/keepers.js')return require('../lib/keepers.js');
   if(name==='../lib/notebook.js')return require('../lib/notebook.js');
   throw Error('Unexpected dependency '+name)
 }});
 const source=readFileSync(path.join(__dirname,'../lib/legacy-market.js'),'utf8');
 new vm.Script(source,{filename:'market-handler.cjs'}).runInContext(context);
 const handle=mod.exports;
 async function post(body,headers={}){
  const out={};
  const request={method:'POST',headers:{host:'garden.test',origin:'https://garden.test','content-type':'application/json',...headers},body:JSON.parse(JSON.stringify(body))};
  const response={setHeader(k,v){out[k]=v},status(status){out.code=status;return this},json(value){out.json=JSON.parse(JSON.stringify(value))}};
  await handle(request,response);
  assert.equal(out['Cache-Control'],'private, no-store');
  if(out.code===200&&!['session','peek','checkGarden','keyBegin','playPurchase'].includes(body.op)){assert(model.valid(out.json.me),'invalid player snapshot');assert.equal(out.json.me.roomOnly,true)}
  return out
 }
 const jar=new Map();
 async function client(idx,legacy){
  const out=await post({op:'session',legacy});assert.equal(out.code,200);assert(out.json.ready);
  const cookie=out['Set-Cookie'];assert(cookie&&cookie.includes('HttpOnly'));return cookie.split(';')[0]
 }
 function player(idx){
  let state;const secret=crypto.createHash('sha256').update('local-qa-only-'+idx).digest('hex');
  return {get data(){return state},async send(op,props={},code=200){
   if(!jar.has(idx))jar.set(idx,client(idx,legacyGarden&&idx===1?secret:undefined));
   const cookie=await jar.get(idx);
   const result=await post({op,room:state?.room,rev:state?.me.rev,...props},{cookie});
   assert.equal(result.code,code,op+' '+JSON.stringify(result.json.error));
   if(result.code===200&&result.json.me)state=result.json;
   return result.json
  }}
 }
 return {post,player,client,stats,advance:n=>clock+=n}
}
const returningHarness=opts=>marketHarness({...opts,existingFive:true});
module.exports={marketHarness,returningHarness};
