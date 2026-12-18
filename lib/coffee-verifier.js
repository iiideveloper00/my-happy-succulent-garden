'use strict';

// Private, two-phase verification of a Google Play consumable. No room,
// inventory or garden upload. Only the signed APK uses this endpoint.
const {randomBytes}=require('node:crypto');
const {checkOrder}=require('./play.js');
function check(ok){
 if(!ok)throw Object.assign(Error('付款資料無法核對'),{safe:true})
}
function createVerifier(publisher,blobs){
 async function read(key){
  const file=await blobs.get(key,{access:'private',useCache:false});
  if(!file)return null;
  return new Response(file.stream).json()
 }
 async function transact(x){
  check(x&&typeof x==='object'&&['verify','finish'].includes(x.op));
  const {account,token,op}=x;
  check(typeof account==='string'&&/^[a-f0-9]{64}$/.test(account)&&
        typeof token==='string'&&/^[!-~]{12,2048}$/.test(token));
  check(Object.keys(x).every(k=>['op','token','account'].includes(k)||k==='confirmation'&&op==='finish'));
  if(op==='finish')check(typeof x.confirmation==='string'&&/^[a-f0-9]{64}$/.test(x.confirmation));
  check(publisher.active());
  const p=await publisher.purchase(token);
  check(p?.obfuscatedExternalAccountId===account&&!p.testPurchaseContext&&
   typeof p.orderId==='string'&&/^[a-zA-Z0-9._-]{6,128}$/.test(p.orderId));
  const v=checkOrder(p,await publisher.order(p.orderId),token,account);
  check(v.coins<=10000);
  const key='solo-coffee/v1/'+v.order+'.json';
  let row=await read(key);
  if(!row&&op==='verify'){
   check(!v.consumed);
   const entry={id:v.token,sku:v.sku,account,amount:v.coins,confirmation:randomBytes(32).toString('hex')};
   try{
    await blobs.put(key,JSON.stringify(entry),{
     contentType:'application/json',access:'private',allowOverwrite:false,addRandomSuffix:false
    });
    row=entry
   }catch(e){
    row=await read(key);if(!row)throw e
   }
  }
  check(row&&row.account===account&&row.id===v.token&&row.amount===v.coins&&row.sku===v.sku);
  if(op==='verify'){
   // Never issue new credit for a previously consumed order. The APK's
   // authenticated journal also rejects a duplicate before consumption.
   check(!v.consumed);
   return {id:row.id,account,amount:row.amount,confirmation:row.confirmation}
  }
  check(x.confirmation===row.confirmation);
  if(!v.consumed)await publisher.consume(row.sku,token);
  return {consumed:true}
 }
 return {transact,active:publisher.active}
}
function handler(service){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST')return res.status(405).json({error:'僅供應用程式核對訂單'});
  if(!service.active())return res.status(503).json({error:'Google Play 贊助尚未開放'});
  if(!/^application\/json(?:;|$)/i.test(req.headers?.['content-type']||'')||
     req.headers?.origin||req.headers?.['sec-fetch-site']||Number(req.headers?.['content-length']||0)>5000)
   return res.status(400).json({error:'請透過應用程式開啟'});
  try{return res.status(200).json(await service.transact(req.body))}
  catch(e){return res.status(e.safe?409:503).json({error:'訂單待核對，請勿重複付款'})}
 }
}
module.exports={createVerifier,handler};
