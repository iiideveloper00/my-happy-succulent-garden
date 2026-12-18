'use strict';
// Google Play, its network and the store are all replaced by local fixtures.
// The published HTML, room API, balance logic and rendering run unmodified.
const assert=require('node:assert/strict');
const {launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const {returningHarness}=require('./market-memory.cjs'),{createPlay}=require('../lib/play.js');
const site=process.argv.includes('--site');
const rootName=site?'coffee-site-':'coffee-';
const costs=[30,60,100],ids=costs.map(n=>'garden_coffee_'+n);
async function check(browser,w,h){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 const errors=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
 const receipt='qa-only-consumable-'+w,orderId='GPA.example-order-'+w;
 let user,headers,orders=0,consumed=false;
 const publisher={
  active:()=>true,
  async purchase(token){
   assert.equal(token,receipt);
   return {orderId,obfuscatedExternalAccountId:user,purchaseStateContext:{purchaseState:'PURCHASED'},
    productLineItem:[{productId:ids[2],productOfferDetails:{quantity:1,refundableQuantity:1,
      consumptionState:consumed?'CONSUMPTION_STATE_CONSUMED':'CONSUMPTION_STATE_YET_TO_BE_CONSUMED'}}]}
  },
  async order(id){
   assert.equal(id,orderId);
   const total={currencyCode:'TWD',units:'100'};
   return {orderId,state:'PROCESSED',purchaseToken:receipt,total,lineItems:[{productId:ids[2],total,oneTimePurchaseDetails:{quantity:1}}]}
  },
  async consume(sku,token){assert.equal(sku,ids[2]);assert.equal(token,receipt);consumed=true}
 };
 const backend=returningHarness({play:createPlay(publisher)}),original=backend.post;
 backend.post=async(x,h)=>{
  const res=await original(x,h);
  if(x.op==='join'&&x.room==='PUBLIC'){user=res.json.play.account;headers=h}
  return res
 };
 const g=await attach(p,{backend,site,wall:false});
 const tap=async selector=>{await p.locator(selector+':visible').first().tap();await p.waitForTimeout(160)};
 const action=a=>tap('[data-a="'+a+'"]');
 const shot=async key=>{
  const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],dialog[open] .inside,.cupPage')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.id,e.scrollWidth,e.clientWidth]));
  assert.deepEqual(wide,[]);await snap(p,rootName+key+'-'+w,false)
 };
 const hidden=async()=>{
  const text=await p.locator('#doorSheet').innerText();
  assert.match(text,/免費遊玩，自由支持/);
  assert.doesNotMatch(text,/金幣|遊戲幣|倍|爆擊|獎勵|回饋|餘額|試算|幣值/)
 };
 try{
  await g.open('?coffee');await p.locator('.cupStill img').evaluate(img=>img.decode());
  assert.equal(g.calls.length,0);await hidden();
  assert.equal(await p.locator('#cupPay:visible').count(),0);await shot('free');
  await tap('#cupBack');await p.locator('.hallCup').waitFor();await tap('.hallCup');await hidden();
  assert.equal(g.calls.length,0);await tap('#cupBack');
  await p.exposeFunction('mockPurchase',async msg=>{
   assert.equal(msg.account,user);assert.equal(msg.sku,ids[2]);orders++;
   const r=await original({op:'playPurchase',room:'PUBLIC',token:receipt},headers);
   assert.equal(r.code,200);assert(r.json.saved&&r.json.consumed);return 'saved'
  });
  await p.addInitScript(()=>{
   window.intent='cancelled';window.androidPurchases=[];
   window.GardenPlay={postMessage:body=>{
    const m=JSON.parse(body);
    const send=(state,rows)=>window.GardenPlay.onmessage({data:JSON.stringify({state,account:m.account,rows})});
    if(m.op==='prepare')setTimeout(()=>{
     send('ready');
     send('catalog',[30,60,100].map(price=>({price,sku:'garden_coffee_'+price})))
    },10);
    if(m.op==='buy'){
     window.androidPurchases.push(m);send('inPlay');
     if(window.intent==='saved')window.mockPurchase(m).then(send);
     else setTimeout(()=>send(window.intent),40)
    }
   }}
  });
  await g.open('?welcome');await g.enter();await p.locator('.quietGarden').waitFor();
  const start=g.me.cash,rev=g.me.rev;
  await action('quietMenu');await tap('.foldMenu .coffeeLink');
  await p.locator('#cupPay:visible').waitFor();await hidden();await shot('choices');
  assert.deepEqual(await p.locator('[data-cup] b').allTextContents(),costs.map(n=>'NT$'+n));
  for(const [i,price] of costs.entries()){
   await tap('[data-cup="'+i+'"]');assert((await p.locator('#cupPay').innerText()).endsWith('NT$'+price));
   assert.equal(await p.locator('[data-cup][aria-pressed=true]').count(),1);
   await hidden();assert.equal(g.me.cash,start)
  }
  await tap('#cupPay');assert.match(await p.locator('.coffeeState').innerText(),/已取消/);
  await p.evaluate(()=>window.intent='pending');await tap('#cupPay');
  assert.match(await p.locator('.coffeeState').innerText(),/處理中/);assert.equal(g.me.rev,rev);
  assert.equal(await p.locator('#cupPay').innerText(),'重新確認');await tap('#cupPay');
  await p.waitForFunction(()=>document.querySelector('#cupPay')?.textContent.includes('贊助'));
  await p.evaluate(()=>window.intent='saved');await tap('#cupPay');await p.locator('.cupSurprise').waitFor();
  assert.match(await p.locator('.cupSurprise').innerText(),/爆擊獎勵[\s\S]*10,000/);
  assert.equal(g.me.cash,start+10000);assert.equal(g.me.ledger[0].amount,10000);assert(consumed);assert.equal(orders,1);
  await p.waitForTimeout(570);await shot('surprise');await tap('#cupBack');await action('close');
  await g.open('?welcome');await g.enter();await p.locator('.quietGarden').waitFor();await p.waitForTimeout(650);
  assert.equal(g.me.cash,start+10000);assert.equal(await p.locator('.cupSurprise').count(),0);
  await action('shop');await p.locator('.marketTabs').waitFor();await action('closedMarket');
  assert.equal(await p.locator('.marketPause h3').innerText(),'尚未開放，敬請期待');
  assert.equal(await p.locator('#modal [data-a=pick],#modal [data-a=take],#modal .marketActions').count(),0);
  assert.equal(g.calls.filter(x=>['take','list','cancel'].includes(x.op)).length,0);await shot('closed');
  await tap('.marketPause [data-a=shop]');await tap('#modal .coffeeLink');await hidden();await tap('#cupBack');await p.locator('#modal .marketTabs').waitFor();
  await g.clean();assert.deepEqual(errors,[]);console.log(JSON.stringify({w,h,orders,consumed,hiddenUntilPaid:true,publicWrites:0}))
 }catch(e){
  console.error(errors,(await p.locator('body').innerText()).slice(-260));await shot('failure');throw e
 }finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await check(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
