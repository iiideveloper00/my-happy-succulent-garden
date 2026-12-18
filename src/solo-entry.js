 // No HTTP transport for gameplay. APK dispatch stays in the private app.
 const keeperBridge=window.GardenKeeper;
 const native=!!keeperBridge||/GardenSolo\//.test(navigator.userAgent);
 const failureText=message=>Object.assign(Error(message),{safe:true});
 const pending=new Map();
 let ticket=0,opening;
 if(keeperBridge)keeperBridge.onmessage=e=>{
  let item;try{item=JSON.parse(e.data)}catch{return}
  const task=pending.get(item.seq);
  if(!task)return;
  pending.delete(item.seq);clearTimeout(task.alarm);
  if(item.error)task.reject(failureText(item.error));else task.resolve(item.result)
 };
 function appCommand(action){
  return new Promise((resolve,reject)=>{
   if(!keeperBridge)return reject(failureText('請先更新 Android System WebView 才能開啟受保護的花園。'));
   const seq=++ticket;
   const alarm=setTimeout(()=>{
    pending.delete(seq);reject(failureText('儲存還未確認，請重新開啟花園核對進度。'))
   },['archive','restore'].includes(action.op)?300000:18000);
   pending.set(seq,{resolve,reject,alarm});
   try{keeperBridge.postMessage(JSON.stringify({seq,action}))}
   catch{pending.delete(seq);clearTimeout(alarm);reject(failureText('未能讀取本機存檔。'))}
  })
 }
 async function post(x){
  if(native)return appCommand(x);
  if(!opening)opening=new Promise((yes,no)=>{
   const tag=document.createElement('script');
   tag.src='/* KEEPER_URL */';tag.integrity='/* KEEPER_SRI */';tag.crossOrigin='anonymous';
   tag.onload=()=>window.localGarden?yes():no(failureText('請重新開啟花園。'));
   tag.onerror=()=>{opening=null;tag.remove();no(failureText('遊戲檔還沒有載完，請重新開啟花園。'))};
   document.head.append(tag)
  });
  await opening;return window.localGarden(x)
 }
 const previousGarden=()=>!roomMemo().joined&&(parse('garden.last.v3.PUBLIC').joined===true||!!read('yaya.room'));
 function separateSaves(lite){
  panel('開一座單機花園',line('舊版雲端進度另存','這個版本只在這台裝置存檔。舊園的植株、金幣不會合併或覆蓋。')+
   action(lite?'localLite':'localStart','開始單機花園',true)+action('cancel','先回首頁'))
 }
 const swAvailable=()=>!native&&secure&&'serviceWorker' in navigator&&['/','/index.html'].includes(location.pathname);
 let installing;
 function offlineReady(){
  const worker=navigator.serviceWorker?.controller;
  if(!worker)return Promise.resolve(false);
  return new Promise(resolve=>{
   const channel=new MessageChannel();
   const finish=value=>{clearTimeout(alarm);channel.port1.close();resolve(value)};
   const alarm=setTimeout(()=>finish(false),1800);
   channel.port1.onmessage=e=>finish(e.data===true);
   try{worker.postMessage('offline-check',[channel.port2])}catch{finish(false)}
  })
 }
 async function offlineLabel(){
  const b=by('offlineButton');if(!b)return;
  if(!swAvailable()){b.hidden=true;return}
  const ready=await offlineReady();
  b.textContent=ready?'✓ 已備妥離線遊戲':installing?'正在儲存遊戲素材…':'儲存離線遊戲 · 約 12 MB';
  b.disabled=ready||!!installing
 }
 function prepareOffline(explicit=false){
  if(!swAvailable()||installing)return;
  const c=navigator.connection;
  if(!explicit&&(c?.saveData||/2g/.test(c?.effectiveType)))return;
  installing=(async()=>{
   const reg=await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});
   if(await offlineReady())return true;
   // An older tab may still own the current worker. No forced page reload
   // while a player is watering, cutting or exporting a backup.
   if(reg.waiting&&reg.active)return false;
   let stop;
   const done=new Promise(resolve=>{
    const test=()=>{if(navigator.serviceWorker.controller)resolve(true)};
    const alarm=setTimeout(()=>resolve(false),60000);
    stop=()=>{clearTimeout(alarm);navigator.serviceWorker.removeEventListener('controllerchange',test)};
    navigator.serviceWorker.addEventListener('controllerchange',test);test()
   });
   const ok=await done;stop();return ok&&await offlineReady()
  })().catch(()=>false).then(ok=>{
   installing=null;offlineLabel();
   if(explicit&&!ok)msg(by('localMsg'),'還沒存好離線素材，請連上網路後關閉舊分頁再重開。花園進度不受影響。')
  });
  offlineLabel()
 }
 const dateLine=t=>new Date(t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
 async function recovery(){
  panel('我的存檔','<section id="localDesk"><p role="status">正在查看這台裝置…</p></section>');
  const el=by('localDesk');
  try{
   const info=await post({op:'info'});if(!el.isConnected)return;
   const target=native?'Android 版':'網頁版';
   el.innerHTML=(info.joined?
    line('花園裡有 '+info.count+' 盆','上次存檔 · '+dateLine(info.time))+
     '<p>進度在這台裝置自動儲存。換機前，請將備份檔和換機碼分開保管。</p>'+action('archive','匯出加密備份',true):
    line('這裡還沒有存檔','在新裝置接回同版本的花園。')+
     (native?'':'<label>網頁版備份檔<input type="file" id="saveAttachment" accept=".garden,application/octet-stream"></label>')+
     '<label>換機碼<input maxlength="96" id="migrationPhrase" autocomplete="off" spellcheck="false" placeholder="匯出時產生的換機碼"></label>'+action('restore','接回花園',true))+
    '<small>'+target+'的備份只在相同平台使用。相簿、偏好與新手村另存。清除資料或解除安裝前，請先備份。</small>'+(swAvailable()?'<button id="offlineButton" class="doorSoft" data-door="offline">查看離線素材</button>':'')+'<p id="localMsg" role="status"></p>';
   offlineLabel()
  }catch(e){el.textContent=e.safe?e.message:'這台裝置的存檔無法開啟。'}
 }
 async function transferLocal(node,op){
  const el=by('localMsg');if(!el||node.disabled)return;
  const file=by('saveAttachment')?.files?.[0],code=by('migrationPhrase')?.value.trim();
  if(op==='restore'&&(!code||!native&&!file))return msg(el,'請備妥檔案和換機碼。');
  node.disabled=true;msg(el,op==='archive'?'正在打包…':'正在核對…');
  try{
   const r=await post({op,file,code});
   if(!el.isConnected)return;
   if(r.cancelled){msg(el,'已取消。');return}
   if(op==='archive'){
    if(!native){
     const a=document.createElement('a');
     a.href=URL.createObjectURL(r.file);a.download='多肉花園-'+Date.now()+'.garden';
     document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }
    panel('保管換機碼','<p>請確認檔案已儲存，並另外抄下這組碼。每次匯出的檔案都有自己的換機碼。</p><label>本次換機碼<input id="backupSecret" readonly autocomplete="off"></label><small>這組碼只顯示一次。請勿傳給其他人。</small>'+action('copyBackup','複製換機碼')+action('cancel','收好了',true));
    by('backupSecret').value=r.code
   }else if(r.restored){
    store(resumeKey('LOCAL'),JSON.stringify({joined:true,at:r.time,saved:r.time}));targetLabel();
    panel('花園已接回',line('共 '+r.count+' 盆','進度 · '+dateLine(r.time))+action('garden','進入花園',true))
   }
  }catch(e){msg(el,e.safe?e.message:'無法處理備份，沒有變更花園。')}
  finally{node.disabled=false}
 }
 async function copyBackup(node){
  const code=by('backupSecret');if(!code)return;
  try{await navigator.clipboard.writeText(code.value);node.textContent='已複製'}
  catch{code.select();node.textContent='長按複製'}
 }
