'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createPlay,checkOrder,googlePublisher}=require('../lib/play.js');
const {marketHarness}=require('./market-memory.cjs');
const G=require('../src/model.js');
const {generateKeyPairSync,verify:verifySignature}=require('node:crypto');
const room='PUBLIC',name='tw.pioter.succulentgarden';
const money=units=>({currencyCode:'TWD',units:String(units)});
const account='c'.repeat(64);
const baseToken='test-receipt-never-a-real-purchase';
function pair(sku=30,paid=sku,buyer=account,token=baseToken,id='GPA.test-reference'){
 const productId='garden_coffee_'+sku;
 return {
  p:{obfuscatedExternalAccountId:buyer,purchaseStateContext:{purchaseState:'PURCHASED'},orderId:id,
   productLineItem:[{productId,productOfferDetails:{quantity:1,refundableQuantity:1,consumptionState:'CONSUMPTION_STATE_YET_TO_BE_CONSUMED'}}]},
  o:{orderId:id,state:'PROCESSED',purchaseToken:token,total:money(paid),lineItems:[{productId,total:money(paid),oneTimePurchaseDetails:{quantity:1}}]}
 }
}
test('Only the final paid TWD total is multiplied by 100, including a discounted order and fractional units',()=>{
 for(const [tier,paid] of [[30,30],[60,60],[100,100],[100,19]]){
  const {p,o}=pair(tier,paid);assert.equal(checkOrder(p,o,baseToken,account).coins,paid*100)
 }
 const {p,o}=pair(30,28);o.total.nanos=o.lineItems[0].total.nanos=500000000;
 assert.equal(checkOrder(p,o,baseToken,account).coins,2850)
});
test('A pending, refunded, test, foreign currency or incomplete order, wrong player, product or receipt is rejected',()=>{
 const change=[
  ({p})=>p.purchaseStateContext.purchaseState='PENDING',({p})=>p.purchaseStateContext.purchaseState='CANCELLED',
  ({p})=>p.testPurchaseContext={},({p})=>delete p.orderId,({p})=>p.obfuscatedExternalAccountId='x'.repeat(64),
  ({p})=>p.productLineItem[0].productOfferDetails.quantity=2,({p})=>p.productLineItem[0].productOfferDetails.refundableQuantity=0,
  ({p})=>p.productLineItem[0].productOfferDetails.preorderOfferDetails={},({p})=>p.productLineItem[0].productId='other',
  ({p})=>p.productLineItem.push(p.productLineItem[0]),({p})=>delete p.productLineItem[0].productOfferDetails.consumptionState,
  ({o})=>o.state='PENDING_REFUND',({o})=>o.state='CANCELED',({o})=>o.state='REFUNDED',({o})=>o.state='PARTIALLY_REFUNDED',
  ({o})=>o.state='PENDING',({o})=>o.orderId='GPA.not.the.same',({o})=>o.purchaseToken='not-the-same',
  ({o})=>delete o.total,({o})=>o.total.currencyCode='JPY',({o})=>o.total.units='NaN',
  ({o})=>o.total.nanos=1,({o})=>o.total.nanos=-500000000,({o})=>o.lineItems=[],
  ({o})=>o.lineItems[0].productId='garden_coffee_60',({o})=>o.lineItems[0].oneTimePurchaseDetails.quantity=0,
  ({o})=>o.lineItems[0].total.units='99',({o})=>o.lineItems[0].total.currencyCode='USD',
  ({o})=>o.total.units=o.lineItems[0].total.units='0'
 ];
 for (const f of change){const d=pair();f(d);assert.throws(()=>checkOrder(d.p,d.o,baseToken,account),e=>e.safe===true,String(f))}
});
async function sandbox(){
 const sales=new Map(),consumed=[],attempts=[];
 const live={active:()=>true,
  async purchase(token){attempts.push(token);return structuredClone(sales.get(token)?.p)},
  async order(id){return structuredClone(Array.from(sales.values()).find(t=>t.o.orderId===id)?.o)},
  async consume(sku,token){
   const row=sales.get(token);assert(row);assert.equal(sku,row.p.productLineItem[0].productId);
   if(live.lost)throw Error('Consume timeout');
   row.p.productLineItem[0].productOfferDetails.consumptionState='CONSUMPTION_STATE_CONSUMED';
   consumed.push(token)
  }
 };
 const m=marketHarness({play:createPlay(live)}),player=m.player(12),other=m.player(13);
 await player.send('join',{room});await other.send('join',{room});
 const cookie=await m.client('new');
 const first=await m.post({op:'join',room},{cookie}),holder=first.json.play.account;
 const add=(token,tier=30,paid=tier,id='GPA.'+token)=>sales.set(token,pair(tier,paid,holder,token,id));
 const send=(token=baseToken,more={})=>m.post({op:'playPurchase',room,token,...more},{cookie});
 const load=async()=> (await m.post({op:'join',room},{cookie})).json;
 add(baseToken);return {m,sales,live,consumed,attempts,player,other,cookie,first:first.json,holder,add,send,load}
}
test('No provider, no payment. JS cannot manufacture a balance or change a purchase amount',async()=>{
 const m=marketHarness(),cookie=await m.client(1);
 const active=(await m.post({op:'join',room},{cookie})).json;assert(!active.play);
 const before=m.stats.writes;
 const r=await m.post({op:'playPurchase',room,token:baseToken},{cookie});assert.equal(r.code,409);assert.equal(m.stats.writes,before);
 const env=await sandbox();
 for(const fields of [{coins:5000000},{price:1},{currencyCode:'TWD'},{room:'1234567890'},{receipt:'f'.repeat(32)},{rev:1},{account:env.holder},{token:0}]){
  assert.equal((await env.send(baseToken,fields)).code,409)
 }
 assert.equal((await env.m.post({op:'playPurchase',room,token:baseToken})).code,409);
 assert.equal(env.attempts.length,0);assert.equal((await env.load()).me.cash,150)
});
test('Different owners and friend rooms cannot redeem a purchase. The receipt never leaves the server in a snapshot',async()=>{
 const s=await sandbox();
 assert.match(s.holder,/^[a-f0-9]{64}$/);assert.notEqual(s.other.data.play.account,s.holder);
 const wrong=await s.m.client('other');await s.m.post({op:'join',room},{cookie:wrong});
 assert.equal((await s.m.post({op:'playPurchase',room,token:baseToken},{cookie:wrong})).code,409);
 const privateRoom=(await s.m.post({op:'join'},{cookie:s.cookie})).json;
 assert(!privateRoom.play);assert.equal((await s.send(baseToken,{room:privateRoom.room})).code,409);
 const r=await s.send();assert.equal(r.code,200);assert.deepEqual(r.json,{saved:true,consumed:true});
 const state=await s.load();assert.equal(state.me.cash,3150);assert.equal(state.play.thanks.coins,3000);
 assert.equal(state.me.ledger[0].amount,3000);assert(G.valid(state.me));
 assert(!JSON.stringify(state).includes(baseToken));assert(!JSON.stringify(state).includes('GPA.'));
 await s.other.send('join');assert.equal(s.other.data.me.cash,150);assert.equal(s.other.data.play.thanks,undefined);
 assert(!JSON.stringify(s.other.data).includes(s.holder))
});
test('A missing consume acknowledgement, reloads and concurrent retries credit one time and recover the consumable',async()=>{
 const s=await sandbox();s.live.lost=true;
 const responses=await Promise.all([s.send(),s.send()]);assert(responses.every(r=>r.code===200&&!r.json.consumed));
 const first=await s.load();assert.equal(first.me.cash,3150);assert(s.m.stats.collisions>=1);
 s.live.lost=false;assert((await s.send()).json.consumed);assert((await s.send()).json.consumed);
 assert.deepEqual(s.consumed,[baseToken]);assert.deepEqual(await s.load(),first);
 const second=baseToken+'-new';s.add(second,100,85);
 await s.send(second);const next=await s.load();assert.equal(next.me.cash,11650);
 assert.notEqual(next.play.thanks.id,first.play.thanks.id);assert.equal(next.me.ledger.filter(x=>x.label.includes('咖啡')).length,2);
});
test('A previously consumed purchase, a reused order number, and a failed commit never cause extra coins',async()=>{
 const s=await sandbox(),row=s.sales.get(baseToken);
 row.p.productLineItem[0].productOfferDetails.consumptionState='CONSUMPTION_STATE_CONSUMED';
 assert.equal((await s.send()).code,409);assert.equal((await s.load()).me.cash,150);
 row.p.productLineItem[0].productOfferDetails.consumptionState='CONSUMPTION_STATE_YET_TO_BE_CONSUMED';
 const service=createPlay(s.live);let writes=0;
 const rooms={read:async()=>({version:1,db:{room,members:{x:structuredClone(s.first.me)},playProfiles:{[s.first.me.no]:{account:s.holder}}}}),commit:async()=>{writes++;throw Error('unavailable')}};
 await assert.rejects(service.settle({token:baseToken,rooms,key:'x',validate:()=>{},model:G,now:Date.now}),/unavailable/);
 assert.equal(writes,4);assert.equal(s.consumed.length,0);assert.equal((await s.load()).me.cash,150);
 assert((await s.send()).json.saved);
 const id=row.o.orderId;s.sales.delete(baseToken);s.add('test-second-token',30,30,id);
 assert.equal((await s.send('test-second-token')).code,409);
 assert.equal((await s.load()).me.cash,3150)
});
test('Play Publisher OAuth is server-only, signed and reused. Tokens are path encoded and requests use fixed hosts',async()=>{
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const service={type:'service_account',client_email:'example@invalid.test',private_key:privateKey.export({type:'pkcs8',format:'pem'})};
 const env={GARDEN_PLAY_MODE:'live',GARDEN_PLAY_SERVICE_ACCOUNT_JSON:JSON.stringify(service)};
 const requests=[];
 const stub=async(url,params)=>{
  assert.equal(params.redirect,'error');requests.push(url);
  if(url==='https://oauth2.googleapis.com/token'){
   const [h,b,signature]=params.body.get('assertion').split('.');
   assert(verifySignature('RSA-SHA256',Buffer.from(h+'.'+b),publicKey,Buffer.from(signature,'base64url')));
   const body=JSON.parse(Buffer.from(b,'base64url'));assert.equal(body.aud,url);assert.equal(body.iss,service.client_email);
   assert.equal(body.scope,'https://www.googleapis.com/auth/androidpublisher');
   return Response.json({access_token:'fixture-only',expires_in:3600})
  }
  assert.equal(params.headers.Authorization,'Bearer fixture-only');
  return params.method==='POST'?new Response(null,{status:204}):Response.json({ok:true})
 };
 const api=googlePublisher(env,stub);
 await api.purchase('a/b?#');await api.order('GPA.998');await api.consume('garden_coffee_30','a/b?#');
 const base='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+name;
 assert.deepEqual(requests,['https://oauth2.googleapis.com/token',base+'/purchases/productsv2/tokens/a%2Fb%3F%23',
  base+'/orders/GPA.998',base+'/purchases/products/garden_coffee_30/tokens/a%2Fb%3F%23:consume'])
});
