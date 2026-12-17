 // Client only remembers a room hint and a receipt number. No balances, seeds,
 // credentials or pending write bodies are placed in browser storage.
 const D=GardenDoor;
 let saveState='',uncertain='',gaveNotice='',pendingRoom='',checkingKey=false;
 const saveTime=t=>Number.isFinite(t)?new Date(t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei'}):'已連線';
 const proofRoom=r=>'garden.check.v3.'+r;
 const serverReceipt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 function prepareRequest(x){
  const room=x.room??net?.room;
  const body={room,rev:net?.me.rev,...x};
  if(x.op==='join'&&room){
   const pending=D.read(proofRoom(room));
   if(/^[a-f0-9]{32}$/.test(pending))body.checkReceipt=pending;
   if(D.roomMemo(room).joined)body.returning=1
  }
  if(net&&!['join','registry','trail','lineage','issueCode','revokeCode','bindKey','unbindKey'].includes(x.op)){
   body.receipt=serverReceipt();uncertain=body.receipt;
   D.store(proofRoom(room),body.receipt)
  }
  return body
 }
 function synced(data,body){
  const room=data.room,last=D.roomMemo(room),stamp=data.me.savedAt||last.saved||data.now;
  if(body.receipt||body.checkReceipt){
   if(body.checkReceipt)gaveNotice=data.confirmed?'已確認上次操作 · 沒有重送':'已取回最新進度 · 未查到該筆回條，請先核對';
   if(D.read(proofRoom(room))===(body.checkReceipt||body.receipt))D.store(proofRoom(room),'');
   uncertain=''
  }
  pendingRoom='';saveState='已同步';D.activeRoom(room);
  if(!net&&last.joined&&data.me.lastLift?.at>last.at)gaveNotice='第 '+data.me.lastLift.id+' 盆已自動提起';
  D.store(D.resumeKey(room),JSON.stringify({joined:true,at:data.now,saved:stamp}));
  if(!net&&last.joined&&last.at&&data.now-last.at>60000)rememberAbsence(data,last);
  if(body.op==='join'&&data.me.lastLift?.at>last.at)gaveNotice='第 '+data.me.lastLift.id+' 盆已自動提起';
  A.dataset.sync='ok'
 }
 function connectionIssue(error,x){
  connected=false;saveState='等待核對';A.dataset.sync='offline';
  if(x.op==='join'&&x.room)pendingRoom=x.room;
  const known=error?.safe;
  const detail=known?error.message:uncertain?'可能已存入。先核對上次操作，不會再扣一次。':'網路暫時中斷，請保留瀏覽器資料。';
  const room=!net&&entry==='room'&&!pendingRoom;
  open(known?'需要核對':'連線中斷','<p id="saveIssue"></p>'+btn('rejoin',Wharf.icon('reset')+(room?'回好友房':'重新連線'))+'<a class="saveExit" href="?welcome">回首頁 · 接回花園</a>');
  $('saveIssue').textContent=detail
 }
 const hasKey=()=>!!net?.protection?.bound;
 function openProtection(){
  if(!net)return;
  const rec=net.protection||{},until=rec.rescueUntil,active=until>now();
  const t=net.me.savedAt||D.roomMemo(net.room).saved;
  const bound=hasKey();
  open('存檔與換機',`<section class="protectGarden">
   <div class="syncCard"><b>${isHall()?'我的花園':'好友房 '+net.room} · 園主 ${s.no}</b><small>${navigator.onLine===false?'暫時離線':saveState||'已同步'}　${saveTime(t)}</small></div>
   <p>訪客靠瀏覽器辨識。清除資料或換機前，先留一種接回方式。</p>
   ${btn('rescueAsk',Wharf.icon('journal')+(active?'更新救援碼':'領取救援碼'))}
   ${active?'<small>有效至 '+new Date(until).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'})+' · 只限本園</small>'+btn('rescueRevoke','作廢舊碼'):''}
   ${bound?btn('unbindAsk','已綁定通行密鑰 · 管理'):D.passkeyReady()?btn('bindStart','綁定通行密鑰'):'<small>這個瀏覽器不支援通行密鑰，可改用救援碼。</small>'}
   <details><summary>怎麼在另一台裝置接回？</summary><p>到首頁點「接回花園」，使用救援碼或已同步的通行密鑰。好友房請記住房號。接回後原裝置會登出這一園，其他園區不受影響。</p></details>
   ${btn('quietMenu','回選單')}</section>`)
 }
 async function changeProtection(op){
  const id=s.focus;
  if(!await request({op}))return;
  s.focus=id;
  const code=net.rescueCode;delete net.rescueCode;openProtection();
  if(code)showRescueCard(code,net.protection.rescueUntil);
  else alertBox('已更新保管方式')
 }
 async function bindStart(){
  if(!net||checkingKey)return;
  checkingKey=true;
  const focus=s.focus;
  try{
   const proof=await D.keyProof('bind',net.room,s.rev);
   if(await request(proof)){s.focus=focus;openProtection();alertBox('已綁定通行密鑰')}
  }catch(e){open('未完成綁定','<p id="passkeyMessage"></p>'+btn('protection','回到存檔'));$('passkeyMessage').textContent=e.safe?e.message:'已取消或裝置未支援。也可以用救援碼。'}
  finally{checkingKey=false}
 }
 async function previewRoom(room){
  if(!D.roomOK(room)||busy)return;
  busy=true;
  try{
   await establishGarden();
   const preview=await D.post({op:'peek',room});
   if(preview.room!==room||!Number.isInteger(preview.count))throw Error('room');
   open('好友的邀請',`<div class="inviteCard"><span>好友房</span><strong>${room}</strong><small>${preview.count} / 32 位園主 · 10×</small></div>
    <p>這間房有獨立的花園和金幣。</p>${btn('confirmRoom',preview.joined?'回到這間房':'加入這間房',room)}${btn('lobby','其他房號')}<a class="saveExit" href="?welcome">回首頁</a>`)
  }catch(e){open('無法查看房間','<p>請核對房號與連線。</p>'+btn('lobby','回好友房')+'<a class="saveExit" href="?welcome">回首頁</a>')}
  finally{busy=false}
 }
 const inviteLink=()=>location.origin+location.pathname+'?welcome#room='+net.room;
 function roomShare(){
  if(!net||isHall())return;
  open('邀請親友',`<div class="inviteCard"><span>好友房號</span><strong>${net.room}</strong><small>${net.count} / 32 位園主 · 各房分開存檔</small></div>
   <p>有連結的人可加入，請只分享給親友。</p>
   <input class="roomLink" aria-label="邀請網址" readonly>
   <div class="townGrid">${btn('copyRoom','複製房號')}${btn('copyInvite','複製邀請連結')}</div>
   ${navigator.share?btn('sendInvite',Wharf.icon('share')+'用手機分享'):''}
   <a class="saveExit" target="_blank" rel="noopener noreferrer" href="https://line.me/R/share?text=${encodeURIComponent('一起種多肉吧！ '+inviteLink())}">用 LINE 分享</a>${btn(showingSeed()?'close':'board','回好友房')}`);
  modal.querySelector('.roomLink').value=inviteLink()
 }
 async function shareInvitation(a){
  if(!net||isHall())return;
  const text=a==='copyRoom'?net.room:inviteLink();
  try{
   if(a==='sendInvite'&&navigator.share)return await navigator.share({title:'我的開心多肉園',url:text});
   await navigator.clipboard.writeText(text);alertBox(a==='copyRoom'?'已複製房號':'已複製邀請連結')
  }catch(e){
   if(e.name==='AbortError')return;
   const el=modal.querySelector('.roomLink');if(el){el.value=text;el.select();alertBox('已選取，請長按複製')}
  }
 }
 function keeperAction(a,v){
  if(a==='confirmRoom'&&D.roomOK(v)){refreshRoom(v,false);return true}
  if(a==='options'){D.options();return true}
  if(!net)return false;
  if(checkingKey)return true;
  if(a==='protection'){D.store(coachSlot()+'.save','1');openProtection()}
  else if(a==='rescueAsk')open('一次性救援碼','<p>只顯示一次，請私下保管。產生新碼會讓上一組立即失效。</p>'+btn('rescueIssue','產生新碼')+btn('protection','取消'));
  else if(a==='rescueIssue')changeProtection('issueCode');
  else if(a==='rescueRevoke')open('作廢這一組？','<p>作廢後不能用舊碼接回。</p>'+btn('forgetCode','確認作廢')+btn('protection','取消'));
  else if(a==='forgetCode')changeProtection('revokeCode');
  else if(a==='bindStart')bindStart();
  else if(a==='unbindAsk')open('管理通行密鑰','<p>解除後，這把通行密鑰無法再用來接回本園。</p>'+btn('unbindNow','解除綁定')+btn('protection','保留'));
  else if(a==='unbindNow')changeProtection('unbindKey');
  else if(a==='roomShare')roomShare();
  else if(['copyRoom','sendInvite','copyInvite'].includes(a))shareInvitation(a);
  else return false;
  return true
 }
 window.addEventListener('offline',()=>{if(net){saveState='暫時離線';A.dataset.sync='offline';alertBox('離線了 · 等恢復連線再操作')}});
 window.addEventListener('online',()=>{if(net&&!busy){saveState='等待核對';alertBox('網路已恢復，可重新核對進度')}});
 document.addEventListener('garden-interrupted',()=>{cancelWaterInput();stopVoice()});
