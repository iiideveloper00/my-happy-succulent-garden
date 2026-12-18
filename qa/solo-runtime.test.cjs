'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const G=require('../src/model.js');
const file=s=>fs.readFileSync(path.resolve(__dirname,'..',s),'utf8');
const at=Date.parse('2026-12-18T12:00:00+08:00'),day=86400000;
function runtime(saved=''){
 const target={};
 const context=vm.createContext({crypto:crypto.webcrypto,structuredClone,window:target,location:{origin:'https://rules.succulent.invalid'}});
 new vm.Script(file('keeper.js'),{filename:'keeper.js'}).runInContext(context);
 const invoke=(op,input,clock)=>{
  const raw=target.runGardenRule(op,input,clock);
  const [meta,data,reply]=raw.split('\n');
  return {...JSON.parse(meta),clear:data,reply:reply&&JSON.parse(reply)}
 };
 const ack=invoke('load',saved,0);assert.equal(ack.ready,true);
 const apply=(body,elapsed,wall=at+elapsed,boot=6)=>invoke('apply',body,{boot,elapsed,wall});
 return {apply,invoke}
}
test('Native rulebook uses monotonic time under same-boot wall-clock changes and persists across a restart',()=>{
 const {apply}=runtime();
 const opening=apply({op:'join'},3000,at);
 assert.equal(opening.reply.me.cash,150);assert(opening.rotate);assert.equal(opening.reply.now,at);
 const claim={op:'claim',category:'check',index:0,day:G.civilDay(at),rev:opening.step};
 const paid=apply(claim,4000,at+4*day);
 assert.equal(paid.reply.now,at+1000);assert.equal(paid.reply.me.cash,155);assert(paid.rotate);
 const second=runtime(paid.clear);
 const early=second.apply({...claim,day:claim.day+1,rev:paid.step},5000,at+day);
 assert(early.error);
 const restored=second.apply({op:'join'},6000,at-day);
 assert.equal(restored.reply.now,at+3000);assert.equal(restored.reply.me.cash,155);
 const tomorrow=second.apply({...claim,day:claim.day+1,rev:restored.step},day+4000,at+day*8);
 assert.equal(tomorrow.reply.me.cash,160);assert.equal(tomorrow.reply.now,at+day+1000);
 const reboot=runtime(tomorrow.clear).apply({op:'join'},12,at,7);
 assert.equal(reboot.reply.now,tomorrow.reply.now);
 assert.equal(reboot.reply.me.cash,160)
});
test('Rulebook exports no balance setter and keeps the last valid checkpoint across invalid requests',()=>{
 const a=runtime(),first=a.apply({op:'join'},0);
 for(const x of [{op:'play',amount:10000},{op:'join',cash:999},{op:'orderBatch',qty:0},{op:'join',action:{cash:1000}}]){
  assert(a.apply({...x,rev:first.step},1).error)
 }
 const only=a.apply({op:'join'},10);assert.equal(only.step,first.step);assert(!only.changed);
 assert.equal(only.reply.me.cash,150);
 const cmd={op:'orderBatch',item:'plant',index:0,kind:0,page:0,qty:1,layout:'table',seats:'0',to:0,price:25,rev:only.step,receipt:'0'.repeat(32)};
 const purchase=a.apply(cmd,500);assert.equal(purchase.reply.me.cash,125);assert(purchase.rotate);
 const replay=runtime(purchase.clear).apply(cmd,800);assert(replay.reply.confirmed);
 assert(!replay.changed&&!replay.rotate);assert.equal(replay.reply.me.cash,125);
 const bad=JSON.parse(purchase.clear);bad.me.cash=150;assert(a.invoke('transfer',JSON.stringify(bad),0).error)
});
test('Delivery allowlist has one offline shell, no remote gameplay handlers and matching SHA-256 digests',()=>{
 const assets=file('android/assets.txt').trim().split(/\s+/),worker=file('sw.js');
 const release=JSON.parse(worker.match(/^const release=(\{.*\});$/m)[1]);
 assert.deepEqual(Object.keys(release.digests),assets);
 for(const item of assets){
  assert.match(item,/^(?:index\.html|(?:garden|care|keeper)\.js|artwork\/[\w-]+\.(?:webp|woff2)|music\/out\/sounds\.json)$/);
  assert.equal(release.digests[item],crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..',item))).digest('base64'))
 }
 assert(!fs.existsSync(path.join(__dirname,'../api/market.js')));
 const source=file('android/AndroidManifest.xml');
 for(const permission of ['android.permission.INTERNET','com.android.vending.BILLING'])assert(source.includes('android:name="'+permission+'" tools:node="remove"'));
 assert(source.includes('android:allowBackup="false"'));
 assert(file('android/build.gradle').includes("'PLAY_ENABLED', 'false'"))
});

test('Android independently checks every current mission reward and every fixed buyback grade',()=>{
 const wallet=file('android/java/tw/pioter/succulentgarden/GardenWallet.java');
 const me=G.openGarden(at);me.solo=true;me.roomOnly=true;
 const list=G.missionPage(me,at);
 for(const [group,code] of [['daily','DAILY'],['narrative','STORY'],['shelf','COLLECTION']]){
  const values=wallet.match(new RegExp(code+' = \\{([0-9, ]+)\\}'))[1].split(',').map(Number);
  assert.deepEqual(values,list[group].map(r=>r.prize[0]==='cash'?r.prize[1]:0))
 }
 assert.deepEqual([...wallet.matchAll(/\bdelta == (\d+)\b/g)].map(m=>Number(m[1])).filter(n=>n>0&&n!==G.shiftPay),G.fixedPrices);
 assert(wallet.includes('delta == '+G.shiftPay));
 assert(wallet.includes('START = '+me.cash+';'));
 const claim=G.claim(me,'check',0,G.civilDay(at),at);
 assert(claim&&wallet.includes('index == 0 ? '+(me.cash-150)+' : 0'))
});
test('The local launcher serves only game files, without exposing source, transaction routes or directory listings',async()=>{
 const {createServer}=require('./solo-serve.cjs'),app=createServer();
 const url=await new Promise(resolve=>app.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+app.address().port)));
 try{
  for(const name of ['/?welcome','/garden.js','/keeper.js','/sw.js','/music/out/sounds.json']){
   const r=await fetch(url+name,{method:'HEAD'});assert.equal(r.status,200);assert(Number(r.headers.get('Content-Length'))>0)
  }
  for(const name of ['/android/','/artwork/','/output/','/api/coffee','/api/market','/lib/solo.js','/qa/','/README.md']){
   const r=await fetch(url+name);assert.equal(r.status,404);assert.equal(await r.text(),'')
  }
  assert.equal((await fetch(url+'/',{method:'POST'})).status,404)
 }finally{app.closeAllConnections();await new Promise(resolve=>app.close(resolve))}
});
