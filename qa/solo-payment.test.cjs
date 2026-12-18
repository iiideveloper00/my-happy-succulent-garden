'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createVerifier,handler}=require('../lib/coffee-verifier');
const {createKeeper}=require('../lib/solo');
const {createHash}=require('node:crypto');
const G=require('../src/model'),notebook=require('../lib/notebook');
const digest=s=>createHash('sha256').update(s).digest('hex');
const now=Date.parse('2026-12-18T10:00:00+08:00');
function fixture(){
 const rules=createKeeper(G,notebook),state=rules.apply(null,{op:'join'},now).db;
 const account=state.account,token='test-only-offline-receipt',sku='garden_coffee_60';
 const files=new Map(),orderId='GPA.test-single-player';
 const total={units:'58',currencyCode:'TWD'},productOfferDetails={quantity:1,refundableQuantity:1,consumptionState:'CONSUMPTION_STATE_YET_TO_BE_CONSUMED'};
 const product={orderId,obfuscatedExternalAccountId:account,purchaseStateContext:{purchaseState:'PURCHASED'},productLineItem:[{productId:sku,productOfferDetails}]};
 const order={orderId,purchaseToken:token,state:'PROCESSED',total,lineItems:[{productId:sku,oneTimePurchaseDetails:{quantity:1},total}]};
 const stats={queries:0,consumes:0,dropped:false,on:true};
 const api=createVerifier({
   active:()=>stats.on,
   purchase:async k=>{stats.queries++;assert.equal(k,token);return structuredClone(product)},
   order:async id=>{assert.equal(id,orderId);return structuredClone(order)},
   consume:async(id,t)=>{
    assert.equal(id,sku);assert.equal(t,token);
    if(stats.dropped)throw Error('unavailable');
    stats.consumes++;productOfferDetails.consumptionState='CONSUMPTION_STATE_CONSUMED'
   }
  },{
   get:async k=>files.has(k)?{stream:new Response(files.get(k)).body}:null,
   put:async(k,data,opts)=>{
    assert.equal(opts.allowOverwrite,false);assert.equal(opts.access,'private');assert(!data.includes(token));assert(!data.includes(orderId));
    if(files.has(k))throw Error('conflict');files.set(k,data)
   }
  });
 return {api,files,stats,product,order,rules,state,request:{op:'verify',token,account}}
}
test('Only Play determines TWD value. A lost reply or concurrent verify credits the local store exactly once before consuming',async()=>{
 const {api,stats,request,files,rules,state}=fixture();
 const [p,q]=await Promise.all([api.transact(request),api.transact(request)]);
 assert.deepEqual(p,q);assert.equal(p.id,digest(request.token));assert.equal(files.size,1);
 assert.equal(p.amount,5800);assert.equal(stats.consumes,0);assert.equal(state.me.cash,150);
 const done={...request,op:'finish',confirmation:p.confirmation};
 await assert.rejects(api.transact({...done,confirmation:'a'.repeat(64)}));
 assert(rules.credit(state,p,now));stats.dropped=true;await assert.rejects(api.transact(done));
 const restored=JSON.parse(JSON.stringify(state));assert(rules.validateTransfer(restored));
 assert(!rules.credit(restored,await api.transact(request),now+1));assert.equal(restored.me.cash,5950);
 stats.dropped=false;
 assert((await api.transact(done)).consumed);assert((await api.transact(done)).consumed);
 await assert.rejects(api.transact(request));assert.equal(stats.consumes,1);assert.equal(files.size,1)
});
test('Solo checkout fails closed for arbitrary amounts, canceled, foreign-currency, wrong owner, test, pending and refunded orders',async()=>{
 for(const tweak of [
  x=>x.request.cash=100000,x=>x.request.amount=1,x=>x.request.account='0'.repeat(64),
  x=>x.order.state='REFUNDED',x=>x.order.state='CANCELED',x=>x.order.total.currencyCode='USD',
  x=>x.order.total.units='101',x=>x.product.testPurchaseContext={},x=>x.product.purchaseStateContext.purchaseState='PENDING',
  x=>x.product.productLineItem[0].productOfferDetails.refundableQuantity=0,x=>x.product.productLineItem[0].productId='other',
  x=>x.order.lineItems[0].oneTimePurchaseDetails.quantity=10,x=>x.order.purchaseToken='another-token'
 ]){
  const f=fixture();tweak(f);await assert.rejects(f.api.transact(f.request));
  assert.equal(f.state.me.cash,150);assert.equal(f.files.size,0);assert.equal(f.stats.consumes,0)
 }
});
test('Payment route is off by default, rejects browser posts, never sends a garden or a raw receipt back',async()=>{
 const {api,stats,request}=fixture(),post=handler(api);
 const send=async(headers={},method='POST')=>{
  const res={setHeader(k,v){this[k]=v},status(s){this.statusCode=s;return this},json(r){this.body=r}};
  await post({method,body:request,headers:{'content-type':'application/json',...headers}},res);
  assert.equal(res['Cache-Control'],'private, no-store');
  assert(!JSON.stringify(res.body).includes(request.token));return res
 };
 stats.on=false;assert.equal((await send()).statusCode,503);
 stats.on=true;
 assert.equal((await send({},'GET')).statusCode,405);assert.equal((await send({origin:'https://garden.test'})).statusCode,400);
 assert.equal(stats.queries,0);const success=await send();assert.equal(success.statusCode,200);
 assert.deepEqual(Object.keys(success.body).sort(),['account','amount','confirmation','id'])
});
