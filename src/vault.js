// Only the selected game mode's key is read here. Visitor credentials never enter a garden save.
function GardenVault(key,practice){
 const marker='@archive';
 let dbPromise,expected=null,stored=null,queued=null,saving=false,locked=false;
 // A standalone document can lose access to localStorage between two
 // navigations. Keep a validated same-tab mirror for the offline garden
 // only. It never holds credentials, remote rooms, or the tutorial saves.
 const tabKey=!practice&&typeof location!=='undefined'&&location.protocol==='file:'?
  key+'.file-tab.'+location.pathname:'';
 function remember(raw){
  if(!tabKey)return;
  try{if(raw===null)sessionStorage.removeItem(tabKey);else sessionStorage.setItem(tabKey,raw)}
  catch{try{sessionStorage.removeItem(tabKey)}catch{}}
 }
 if(tabKey)window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||e.key!==null&&e.key!==key)return;
  if(e.newValue===null||e.newValue===marker)return remember(e.newValue);
  try{parse(e.newValue);remember(e.newValue)}catch{remember(null)}
 });
 async function fromTab(){
  if(!tabKey||localStorage.length!==0)return null;
  let raw;try{raw=sessionStorage.getItem(tabKey)}catch{return null}
  if(!raw)return null;
  // Give the current storage partition time to open. Prefer an existing
  // record, even a damaged one. Never turn a parse error into a reset.
  await new Promise(resolve=>setTimeout(resolve,70));
  let other=localStorage.getItem(key);
  if(other!==null)return other;
  if(localStorage.length!==0)return null;
  stored=raw===marker?await readDB(key):raw;
  parse(stored);
  other=localStorage.getItem(key);
  if(other!==null)return other;
  if(localStorage.length!==0)return null;
  localStorage.setItem(key,raw);
  return raw
 }
 const db=()=>dbPromise??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('island-racks',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('gardens');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 const readDB=async name=>new Promise((resolve,reject)=>{
  db().then(d=>{
   const req=d.transaction('gardens').objectStore('gardens').get(name);
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  }).catch(reject);
 });
 function parse(raw){
  const obj=JSON.parse(raw);
  if(!Garden.valid(obj)||obj.roomOnly||!!obj.practice!==practice)throw Error('unreadable');
  return obj
 }
 function download(json,name='我的開心多肉園'){
  const a=document.createElement('a');a.download=name+'.json';
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function blocked(why,local,canRestore=false){
  locked=true;
  const pane=document.createElement('dialog');pane.id='vaultNotice';
  const card=document.createElement('div');card.className='inside';pane.append(card);
  card.innerHTML='<h3>🪴 '+why+'</h3><p>原進度沒有被這次操作覆蓋。可以先下載檔案，再重開花園。</p>';
  function control(title,fn){const b=document.createElement('button');b.textContent=title;b.className='wide';b.onclick=fn;card.append(b);return b}
  if(local)control('↓ 下載這一頁的進度',()=>download(local,'我的開心多肉園-保留'));
  control('↻ 重新開啟',()=>location.reload());
  if(canRestore){
   const restore=(raw,label)=>{
    const b=control(label,async()=>{
     if(!b.dataset.ok){b.dataset.ok='1';b.textContent='確認以這份進度修復';return}
     if(localStorage.getItem(key)!==expected)return location.reload();
     try{
      if(stored)download(stored,'我的開心多肉園-修復前');
      locked=false;await persist(raw);if(!locked)location.reload()
     }catch{locked=true;b.textContent='修復失敗，請先確認裝置空間'}
    })
   };
   try{const copy=localStorage.getItem(key+'.previous');if(copy){const prev=parse(copy);restore(copy,'還原最近備份 · '+prev.plants.length+' 盆')}}catch{}
   const field=document.createElement('input');field.type='file';field.accept='.json';field.hidden=true;
   const pick=control('從匯出檔復原',()=>field.click());card.append(field);
   field.onchange=async()=>{
    if(!field.files[0])return;
    try{
     const raw=await field.files[0].text(),obj=parse(raw);
     restore(raw,'從檔案復原 · '+obj.plants.length+' 盆');pick.disabled=true
    }catch{pick.textContent='非本模式的有效存檔，重新選擇'}
   };
  }
  document.body.append(pane);pane.oncancel=e=>e.preventDefault();pane.showModal()
 }
 async function load(){
  try{
   expected=localStorage.getItem(key);
   if(expected===null&&tabKey)expected=await fromTab();
   if(expected===null)return null;
   stored=expected===marker?await readDB(key):expected;
   const garden=parse(stored);remember(expected);return garden
  }catch{
   blocked('原存檔暫時讀不進來',stored,true);return false
  }
 }
 async function persist(json){
  if(locked||stored===json)return;
  if(localStorage.getItem(key)!==expected)return blocked('其他分頁已儲存新進度',json);
  if(expected!==marker&&json.length<1900000){
   try{
    localStorage.setItem(key,json);
    if(stored&&stored.length<700000)try{parse(stored);localStorage.setItem(key+'.previous',stored)}catch{}
    stored=expected=json;remember(json);return
   }catch{}
  }
  const database=await db();
  if(localStorage.getItem(key)!==expected)return blocked('其他分頁已儲存新進度',json);
  await new Promise((resolve,reject)=>{
   const tx=database.transaction('gardens','readwrite'),os=tx.objectStore('gardens');
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('archive'));
   const old=os.get(key);
   old.onsuccess=()=>{
    if((expected===marker&&old.result!==stored)||localStorage.getItem(key)!==expected){
     blocked('其他分頁已儲存新進度',json);tx.abort();return
    }
    os.put(json,key)
   }
  });
  if(localStorage.getItem(key)!==expected)return blocked('其他分頁已儲存新進度',json);
  localStorage.setItem(key,marker);stored=json;expected=marker;remember(marker)
 }
 async function write(json){
  if(locked)return;
  queued=json;if(saving)return;
  saving=true;
  try{while(queued&&!locked){json=queued;queued=null;await persist(json)}}
  catch{if(!locked)blocked('儲存失敗，請確認空間與瀏覽器權限',queued||json)}
  finally{saving=false}
 }
 return {load,write,download,parse}
}
