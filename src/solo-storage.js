// Browser saves are isolated from Android. A non-exportable key and
// comparisons within one read-write transaction protect accidental edits
// and stale tabs. Browser code is not a trusted payment endpoint.
const bytes=s=>new TextEncoder().encode(s);
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const wait=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
const until=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('aborted'))});
const message=msg=>Object.assign(Error(msg),{safe:true});
const conflict=()=>message('另一個頁面剛存了進度，請重新開啟花園。');
const missing=()=>message('本機存檔無法核對，已保留原檔。');
const saveKey='solo-v1',table='beds',site='tw.garden.local.v1';
const open=async()=>{
 const req=indexedDB.open(site,1);
 req.onupgradeneeded=()=>req.result.createObjectStore(table);
 return wait(req)
};
const read=async db=>{
 const store=db.transaction(table,'readonly').objectStore(table);
 const [key,head,current,mirror]=await Promise.all(['key','head','current','mirror'].map(k=>wait(store.get(k))));
 if(key==null&&head==null&&current==null&&mirror==null)return {};
 if(!key||!head||!Number.isSafeInteger(head.step)||head.step<1)throw missing();
 for(const box of [current,mirror]){
  try{
   const clear=await crypto.subtle.decrypt(params(box.iv,saveKey,head),key,box.cipher);
   const state=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
   keeper.validate(state);
   if(state.thanks||Object.keys(state.orders).length)throw missing();
   if(state.step!==head.step||state.account!==head.account)throw missing();
   return {key,head,state}
  }catch{}
 }
 throw missing()
};
function params(iv,name,head){return {name:'AES-GCM',iv,tagLength:128,additionalData:bytes([name,head.account,head.step].join('/'))}}
async function write(db,old,state){
 const head={account:state.account,step:state.step};
 const key=old.key||await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const iv=random(12),cipher=await crypto.subtle.encrypt(params(iv,saveKey,head),key,bytes(JSON.stringify(state)));
 const tx=db.transaction(table,'readwrite'),store=tx.objectStore(table),done=until(tx);
 const r=store.get('head');
 r.onsuccess=()=>{
  if(r.result?.step!==old.head?.step||r.result?.account!==old.head?.account){tx.abort();return}
  if(!old.key)store.put(key,'key');
  store.put(head,'head');
  store.put({iv,cipher},'current');store.put({iv,cipher},'mirror')
 };
 try{await done}catch(e){if(tx.error?.name==='QuotaExceededError')throw message('儲存空間不足，請先騰出空間再試。');throw conflict()}
}
const codeKey=secret=>crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt']);
async function run(action){
 let db;
 try{
  db=await open();
  const old=await read(db);
  if(action.op==='info')return {joined:!!old.state,time:old.state?.me.savedAt,count:old.state?.me.plants.length,web:true};
  if(action.op==='archive'){
   if(!old.state)throw message('還沒有花園，先種下第一盆吧。');
   const secret=random(20),code=hex(secret),iv=random(12),key=await codeKey(await crypto.subtle.digest('SHA-256',secret));
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes('garden-web-transfer/1')},key,bytes(JSON.stringify(old.state)));
   return {file:new Blob([bytes('GARDENWEB1'),iv,encrypted],{type:'application/octet-stream'}),code:code.match(/.{5}/g).join('-')}
  }
  if(action.op==='restore'){
   if(old.state)throw message('這裡已有一座花園，無法蓋過目前進度。');
   const plain=action.code.replace(/[-\s]/g,'').toLowerCase();
   if(!/^[0-9a-f]{40}$/.test(plain)||action.file.size>12*1024*1024)throw missing();
   const data=new Uint8Array(await action.file.arrayBuffer());
   if(new TextDecoder().decode(data.subarray(0,10))!=='GARDENWEB1')throw message('請選擇網頁版匯出的備份檔。');
   const key=await codeKey(await crypto.subtle.digest('SHA-256',new Uint8Array(plain.match(/../g).map(s=>parseInt(s,16)))));
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(10,22),additionalData:bytes('garden-web-transfer/1')},key,data.subarray(22));
   const state=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
   keeper.validateTransfer(state);
   if(state.thanks||Object.keys(state.orders).length)throw missing();
   await write(db,old,state);
   return {restored:true,time:state.me.savedAt,count:state.me.plants.length}
  }
  const r=keeper.apply(old.state,action,Date.now());
  if(r.changed)await write(db,old,r.db);
  delete r.data.play;
  return r.data
 }catch(e){
  if(e?.safe)throw e;
  throw message(action.op==='restore'?'備份檔或換機碼不符，沒有匯入。':'無法開啟本機儲存空間，請檢查瀏覽器權限。')
 }finally{db?.close()}
}
const local=cmd=>navigator.locks?navigator.locks.request(site,()=>run(cmd)):run(cmd);
Object.defineProperty(window,'localGarden',{value:local});
