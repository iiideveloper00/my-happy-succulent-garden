 // A private album of rendered views, local to this browser. Only a user
 // press writes a copy. These PNGs never enter the plant or market save.
 const printOwner=()=>net.room+'/'+s.no,photoLimit=12;
 // A closed dialog can stay in the document until the next game action.
 // Drop its photos, file handles and editing canvases when leaving it.
 modal.addEventListener('close',()=>{
  if(!modal.open&&modal.querySelector('.picturePrint,.printRoll,.printErase,.letterPress'))modal.replaceChildren()
 });
 function makePrintPreview(img){
  const w=img.naturalWidth,h=img.naturalHeight,scale=Math.min(360/w,480/h);
  if(!w||!h||scale>=1)return '';
  const canvas=document.createElement('canvas');
  try{
   canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const thumb=canvas.toDataURL('image/jpeg',.9);
   return thumb.startsWith('data:image/jpeg;base64,')&&thumb.length<180000?thumb:''
  }catch{return ''}
  finally{canvas.width=canvas.height=0}
 }
 async function printThumbnail(row){
  if(typeof row.thumb==='string'&&row.thumb.length<180000&&row.thumb.startsWith('data:image/jpeg;base64,'))return row.thumb;
  // Early saves have no preview. Resize at most one original at a time
  // and leave the old record untouched.
  const img=new Image();
  try{
   img.src=row.png;await img.decode();
   return makePrintPreview(img)||row.png
  }catch{return row.png}
  finally{img.removeAttribute('src')}
 }
 function openPrints(){
  return new Promise((resolve,reject)=>{
   const init=indexedDB.open('garden-prints',1);
   init.onupgradeneeded=()=>{
    const box=init.result.createObjectStore('prints',{keyPath:'key'});
    box.createIndex('owner','owner')
   };
   init.onerror=init.onblocked=()=>reject(Error('album'));
   init.onsuccess=()=>resolve(init.result)
  })
 }
 async function printStore(op,id,record){
  const owner=printOwner(),db=await openPrints();
  try{
   return await new Promise((ok,no)=>{
    const txn=db.transaction('prints',['get','index'].includes(op)?'readonly':'readwrite'),box=txn.objectStore('prints');
    let result;
    txn.oncomplete=()=>ok(result);txn.onabort=txn.onerror=e=>no(e.target.error||Error('album'));
    const key=owner+'/'+id;
    if(op==='save'){
     const count=box.index('owner').count(owner);
     count.onsuccess=()=>{
      if(count.result>=photoLimit){result=false;return}
      box.add({...record,key,owner,id});result=true
     }
    }else if(op==='remove')box.delete(key);
    else if(op==='index'){
     const keys=box.index('owner').getAllKeys(owner);
     keys.onsuccess=()=>{result=keys.result.map(k=>k.slice(owner.length+1)).filter(s=>/^\d{10,16}-[a-f0-9]{8}$/.test(s)).sort().reverse().slice(0,photoLimit)}
    }else{
     const get=box.get(key);get.onsuccess=()=>{
      const row=get.result;
      if(row&&row.owner===owner&&row.id===id&&row.png?.startsWith('data:image/png;base64,')&&Number.isSafeInteger(row.time))result=row
     }
    }
   })
  }finally{db.close()}
 }
 const shotTime=t=>new Date(t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei'});
 function localPrintTools(id){
  return net?`<div class="printTools">${id?btn('walkAlbum','回相簿')+btn('printDiscard','刪除',id):btn('printSave','收進相簿')+btn('walkAlbum','我的相片')}</div><small class="printHint">相簿只存在這台裝置的瀏覽器。</small>`:''
 }
 async function keepPrint(){
  const frame=modal.querySelector('.picturePrint'),button=frame?.querySelector('[data-a=printSave]');
  if(!button||button.disabled)return;
  const png=frame._print.shot;if(!png.startsWith('data:image/png;base64,'))return;
  button.disabled=true;
  const time=Date.now(),id=time+'-'+serverReceipt().slice(0,8);
  try{
   const {source,layout,full,draft}=frame._print;
   const record={time,png,...(layout?{source,layout}:{full,captured:draft?.time||time})};
   const img=frame.querySelector('img'),thumb=img?.complete?makePrintPreview(img):'';
   let ok;
   try{ok=await printStore('save',id,thumb?{...record,thumb}:record)}
   catch(e){
    if(!thumb||e.name!=='QuotaExceededError')throw e;
    ok=await printStore('save',id,record)
   }
   if(!ok){button.disabled=false;frame.querySelector('.printHint').textContent='相簿已滿，請先下載相片或整理舊相片。';return}
   button.textContent='已收藏 ✓';D.vibrate(10);sound.fx('settle')
  }catch(e){button.disabled=false;frame.querySelector('.printHint').textContent=e.name==='QuotaExceededError'?'裝置空間不足，可直接下載相片。':'裝置未開放儲存，可直接下載相片。'}
 }
 async function walkAlbum(){
  open('我的相片','<section class="printRoll"><small>正在翻開相簿…</small></section>');
  const container=modal.querySelector('.printRoll');
  try{
   const keys=await printStore('index');
   if(!container.isConnected)return;
   container.innerHTML=`<div class="printIndex">${keys.map((id,i)=>`<button data-a="printOpen" data-v="${id}"><img alt="花園留影 ${i+1}"><b hidden></b><small></small></button>`).join('')}</div>
    ${keys.length?'':'<div class="noPhoto">'+walkArt('photo')+'<p>拍下你喜歡的那個角度。</p></div>'}
    <small>${keys.length} / ${photoLimit}　只保留在這台裝置的瀏覽器。清除資料前請先下載相片。</small>
    ${mode==='home'?btn('walkGo','去拍照','photo')+btn('walkList','回花園小事'):btn('close','回到鏡頭')}`;
   for(const b of container.querySelectorAll('[data-a=printOpen]')){
    if(!container.isConnected||!modal.open)return;
    const row=await printStore('get',b.dataset.v);if(!row){b.remove();continue}
    if(!b.isConnected||!modal.open)return;
    const src=await printThumbnail(row);
    if(!b.isConnected||!modal.open)return;
    b.querySelector('img').src=src;b.querySelector('small').textContent=shotTime(row.time);
    const title=b.querySelector('b'),line=[row.layout?.title,row.layout?.name,row.layout?.seal].find(v=>typeof v==='string'&&v.trim());
    if(line){title.textContent=line.trim().split('\n')[0].slice(0,60);title.hidden=false}
   }
  }catch{container.textContent='讀不到這台裝置的相簿，拍照時仍可下載原圖。'}
 }
 async function printAction(a,v){
  const place=modal.querySelector('.printRoll,.printErase');
  try{
   if(!place||!v||!/^\d{10,16}-[a-f0-9]{8}$/.test(v))return;
   if(a==='printRemove'&&place.classList.contains('printErase')){
    await printStore('remove',v);if(place.isConnected)walkAlbum();return
   }
   const row=await printStore('get',v);
   if(!place.isConnected||!modal.open)return;
   if(!row)return walkAlbum();
   const printed=row.layout&&printPng(row.source),full=row.full===true;
   printFrame(row.png,shotTime(row.time),'我的開心多肉園-'+row.time+'.png',{
    id:v,...(printed?{source:row.source,layout:row.layout}:{full,draft:{time:row.captured||row.time,crop:!full}})
   })
  }catch{if(place)place.textContent='讀取失敗，請再試一次。'}
 }
 function printActions(a,v){
  if(!net)return false;
  if(a==='printSave')keepPrint();
  else if(a==='printDiscard')open('刪除這張相片？','<section class="printErase"><p>這台裝置裡的相片將無法復原。</p>'+btn('printOpen','留下來',v)+btn('printRemove','刪除相片',v)+'</section>');
  else if(a==='printOpen'||a==='printRemove')printAction(a,v);
  else return false;
  return true
 }
