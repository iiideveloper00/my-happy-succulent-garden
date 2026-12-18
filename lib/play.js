'use strict';

// No payment amount or player number is accepted from the phone. See android/README.md.
const {createHash,randomBytes,sign}=require('node:crypto');
const packageName='tw.pioter.succulentgarden';
const coffee=new Set(['garden_coffee_30','garden_coffee_60','garden_coffee_100']);
const prefix='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+packageName;
const oauth='https://oauth2.googleapis.com/token';
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
const nonce=n=>randomBytes(n).toString('hex');
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const safe=(ok,msg='這筆 Google Play 付款尚未通過核對')=>{
 if(!ok)throw Object.assign(Error(msg),{safe:true})
};
const matches=(a,b)=>typeof a==='string'&&a.length>0&&a===b;
const amount=(o)=>{
 // The Orders API total includes buyer discounts and taxes. Work in TWD
 // hundredths, without binary floating point multiplication of money.
 safe(o?.currencyCode==='TWD'&&typeof o.units==='string'&&/^(0|[1-9][0-9]{0,5})$/.test(o.units));
 const n=o.nanos??0;
 safe(Number.isInteger(n)&&n>=0&&n<1e9&&n%10000000===0);
 const coins=Number(o.units)*100+n/10000000;
 safe(coins>0&&coins<100000000);
 return coins
};
function inspectPurchase(p,account){
 safe(p&&matches(p.obfuscatedExternalAccountId,account),'請到當時付款的正式花園接回訂單');
 safe(p.purchaseStateContext?.purchaseState==='PURCHASED'&&!p.testPurchaseContext);
 safe(typeof p.orderId==='string'&&/^[a-zA-Z0-9._-]{6,128}$/.test(p.orderId));
 safe(Array.isArray(p.productLineItem)&&p.productLineItem.length===1);
 const row=p.productLineItem[0],offer=row?.productOfferDetails;
 safe(coffee.has(row?.productId)&&offer?.quantity===1&&offer.refundableQuantity===1);
 safe(!offer.preorderOfferDetails&&!offer.rentOfferDetails);
 safe(['CONSUMPTION_STATE_YET_TO_BE_CONSUMED','CONSUMPTION_STATE_CONSUMED'].includes(offer.consumptionState));
 return row
}
function checkOrder(p,o,token,account){
 const row=inspectPurchase(p,account);
 safe(o?.state==='PROCESSED'&&matches(o.orderId,p.orderId)&&matches(o.purchaseToken,token));
 safe(Array.isArray(o.lineItems)&&o.lineItems.length===1);
 const line=o.lineItems[0],item=line?.oneTimePurchaseDetails;
 safe(matches(line?.productId,row.productId)&&item?.quantity===1&&!item.preorderDetails&&!item.rentalDetails);
 const coins=amount(o.total);
 safe(coins===amount(line.total));
 return {coins,sku:row.productId,order:digest(o.orderId),token:digest(token),account,
   consumed:row.productOfferDetails.consumptionState==='CONSUMPTION_STATE_CONSUMED'}
}

function googlePublisher(env,send=fetch,clock=Date.now){
 let cached,login;
 const active=()=>env.GARDEN_PLAY_MODE==='live'&&!!env.GARDEN_PLAY_SERVICE_ACCOUNT_JSON;
 const call=(url,options)=>send(url,{...options,redirect:'error',signal:AbortSignal.timeout(6500)});
 async function authenticate(){
  const service=JSON.parse(env.GARDEN_PLAY_SERVICE_ACCOUNT_JSON);
  if(service.type!=='service_account'||!service.client_email||!service.private_key)throw Error('Play account not ready');
  const iat=Math.floor(clock()/1000);
  const unsigned=b64({alg:'RS256',typ:'JWT'})+'.'+b64({
   iss:service.client_email,scope:'https://www.googleapis.com/auth/androidpublisher',
   aud:oauth,iat,exp:iat+3600
  });
  const assertion=unsigned+'.'+sign('RSA-SHA256',Buffer.from(unsigned),service.private_key).toString('base64url');
  const r=await call(oauth,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
   body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
  if(!r.ok)throw Error('Play authorisation unavailable');
  const data=await r.json();
  if(!data.access_token||!Number.isFinite(data.expires_in))throw Error('Play authorisation missing');
  cached={value:data.access_token,end:clock()+(Math.min(3600,data.expires_in)-120)*1000};
  return cached.value
 }
 async function bearer(){
  if(cached&&clock()<cached.end)return cached.value;
  if(!login)login=authenticate().finally(()=>{login=null});
  return login
 }
 async function api(path,method='GET'){
  const r=await call(prefix+path,{method,headers:{Authorization:'Bearer '+await bearer(),Accept:'application/json'}});
  if(r.status===401)cached=null;
  if(r.status===404||r.status===400)safe(false);
  if(!r.ok)throw Error('Play temporarily unavailable');
  return method==='GET'?r.json():null
 }
 return {active,
  purchase:token=>api('/purchases/productsv2/tokens/'+encodeURIComponent(token)),
  order:id=>api('/orders/'+encodeURIComponent(id)),
  consume:(sku,token)=>api('/purchases/products/'+encodeURIComponent(sku)+'/tokens/'+encodeURIComponent(token)+':consume','POST')
 }
}

function createPlay(publisher){
 function profile(db,me){
  if(db.room!=='PUBLIC'||!me?.no||me.practice)return {changed:false};
  const ready=publisher.active(),info=db.playProfiles?.[me.no];
  if(!ready&&!info?.thanks)return {changed:false};
  if(!info)(db.playProfiles??={})[me.no]={account:nonce(32)};
  const current=db.playProfiles[me.no];
  return {changed:!info,view:{account:ready?current.account:undefined,thanks:current.thanks}}
 }
 async function verify(token,account){
  safe(publisher.active(),'Google Play 暫未開放');
  safe(typeof token==='string'&&/^[!-~]{12,2048}$/.test(token));
  safe(typeof account==='string'&&/^[a-f0-9]{64}$/.test(account));
  const purchase=await publisher.purchase(token);
  inspectPurchase(purchase,account);
  return checkOrder(purchase,await publisher.order(purchase.orderId),token,account)
 }
 function apply(db,me,verified,model,now){
  const owner=db.playProfiles?.[me?.no];
  safe(db.room==='PUBLIC'&&me?.roomOnly===true&&!me.practice&&owner&&matches(owner.account,verified.account));
  const {coins,sku,token,order,consumed}=verified;
  const already=db.playReceipts?.[token];
  if(already){
   safe(already.no===me.no&&already.order===order&&already.coins===coins&&already.sku===sku&&db.playOrders?.[order]===token);
   return false
  }
  safe(!consumed&&!db.playOrders?.[order]);
  safe(Number.isSafeInteger(me.cash)&&me.cash>=0&&me.cash+coins<100000000,'請保留訂單並聯絡開發者核對餘額');
  const id=nonce(12);
  // These records live for the lifetime of the room. Neither a short UI history
  // nor the rolling command receipts are used as the payment idempotency key.
  (db.playReceipts??={})[token]={no:me.no,order,sku,coins,at:now,id};
  (db.playOrders??={})[order]=token;
  owner.thanks={id,coins};
  model.account(me,'咖啡 · 爆擊獎勵',coins);
  me.history=['咖啡 · 爆擊獎勵 ＋'+coins.toLocaleString('zh-TW'),...me.history].slice(0,10);
  me.rev++;me.savedAt=now;
  return true
 }
 // Consume after the atomic, durable credit. A dropped connection or retry
 // cannot grant another copy. Play returns unconsumed items on the next query.
 async function settle({token,rooms,key,validate,model,now}){
  safe(publisher.active(),'Google Play 暫未開放');
  let proof;
  for(let i=0;i<4;i++){
   const {version,db}=await rooms.read('PUBLIC',now());
   const me=db?.members[key],account=db?.playProfiles?.[me?.no]?.account;
   safe(me&&account&&!db.retiredSessions?.[key],'請先接回原本的正式花園');
   proof??=await verify(token,account);
   const fresh=apply(db,me,proof,model,now());
   if(fresh){
    validate(me);
    try{await rooms.commit('PUBLIC',version,db,now())}
    catch(e){if(i<3)continue;throw e}
   }
   let done=proof.consumed;
   if(!done)try{await publisher.consume(proof.sku,token);done=true}catch{}
   return {saved:true,consumed:done}
  }
  throw Error('Room busy')
 }
 return {profile,settle}
}
const service=createPlay(googlePublisher(process.env));
module.exports={service,createPlay,googlePublisher,checkOrder};
