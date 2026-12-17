// A GPU-independent basic care desk. It reads the same versioned room
// with the same command checks, and never invents its own game balance.
async function openLightGarden(A,to,handoff){
 const G=Garden,D=GardenDoor,lesson=['village','lesson'].includes(to),friends=to==='room';
 const button=(key,text,id='',primary='')=>`<button class="${primary?'liteMain':''}" data-lite="${key}" data-n="${id}">${text}</button>`;
 const image=p=>{
  const idx=G.species(p),cols=10,rows=Math.ceil(G.flora.length/cols);
  return `<i class="liteImage" aria-label="品種示意 · ${G.profile(p).name}" role="img" style="background-size:${cols*100}% ${rows*100}%;background-position:${(idx%cols)*100/(cols-1)}% ${Math.floor(idx/cols)*100/(rows-1)}%"></i>`
 };
 A.className='liteRoom';
 A.innerHTML='<div class="liteArea"><header><a href="?welcome">‹ 首頁</a><h1>'+(lesson?'輕量新手村':friends?'輕量好友房':'輕量花園')+'</h1><button data-door="options" aria-label="設定">設定</button></header><div id="liteBody"></div><output role="status" id="liteState"></output></div>';
 const part=A.querySelector('#liteBody'),status=A.querySelector('#liteState'),tell=text=>status.textContent=text;
 if(lesson){
  const V=VillageStory(G),vault=GardenVault(V.slot,true),stored=await vault.load();
  if(stored===false)return;
  const s=stored||V.fresh(Date.now());
  if(!V.valid(s)){tell('這段進度暫時無法讀取，請回首頁再試。');return}
  function paint(){
   const [i,,title,guide,,label]=V.active(s),stage=s.village.stage,p=V.subject(s);
   part.innerHTML=`<article class="liteLesson" data-stage="${stage}"><small>${V.units[i]} · 100× 教學</small><strong>${G.profile(p).name}</strong>${image(p)}
    <h2>${title}</h2><p>${guide}</p>
    ${V.duration(s)?'<progress max="1"></progress>':stage==='finish'?'<a href="?welcome">完成 · 回首頁</a>':button(stage,label,'',true)}
    ${stage==='choice'?button('split','分開養'):''}</article>`;
   tell('品種圖示意 · 教學進度與 3D 新手村共用')
  }
  function next(k){
   const t=Date.now(),p=V.subject(s);
   if(!V.transition(s,k,t,k==='pick'?G.leaves(p).at(-1):undefined))return;
   G.record(s);vault.write(JSON.stringify(s));GardenSound.fx(['plant','pot','crownPot','sidePot'].includes(k)?'unfurl':'tap');paint()
  }
  A.addEventListener('click',e=>{const b=e.target.closest('[data-lite]');if(b)next(b.dataset.lite)});
  paint();setInterval(()=>{
   if(document.hidden||!V.duration(s))return;
   const left=V.remaining(s,Date.now());
   if(left)part.querySelector('progress').value=1-left/V.duration(s);else next('due')
  },170);return
 }
 let net=null,locked=false,room=handoff||(friends?D.invite:'PUBLIC'),offset=0;
 const now=()=>Math.floor(performance.now()+offset);
 const note=p=>p.dipAt!=null?p.liftAt?'泡盆中 · 自動提盆':'手動泡盆中':p.floodDue?'托盤積水':p.exam||p.rot?'待巡診':p.offer?'已上架':p.inTray?'等待安置':p.slot<0?'花房內':G.wateringReason(net.me,p,now())||'盆土已乾';
 function row(p){
  const s=net.me,sp=G.profile(p);
  const act=p.offer||p.park?'':p.dipAt!=null?button('lift','提起瀝水',p.id,true):p.floodDue?button('drain','立即排水',p.id,true):p.inTray?button('put','安置幼苗',p.id,true):!G.wateringReason(s,p,now())?button('water','一鍵澆透',p.id,true):'';
  return `<article class="litePot">${image(p)}<div><strong>${G.cleanName(p.given)||sp.name} #${p.id}</strong><small>${G.cleanName(p.given)?sp.name+' · ':''}第 ${G.ageDays(p,now())+1} 天 · ${note(p)}</small>${act}</div></article>`
 }
 function show(){
  const s=net.me;
  part.innerHTML=`<div class="liteMeta"><b>${friends?room:'我的花園'} · ${s.plants.length} 盆</b>${button('reload','更新')}</div><small>10× · 連線存檔 · 品種圖示意</small>`+
   s.plants.slice().sort((a,b)=>(b.dipAt!=null)-(a.dipAt!=null)||!!b.floodDue-!!a.floodDue).map(row).join('')+
   '<p>繁殖、巡診和交易請回 3D 園區操作。</p>'+button('protect','保管存檔')+'<a href="?welcome">返回首頁</a>'
 }
 const showRoom=()=>{
  part.innerHTML='<p>好友房與正式園分開存檔</p><label>十碼好友房號<input id="liteCode" maxlength="10" autocomplete="off"></label>'+button('join','進入好友房','',true);
  part.querySelector('input').value=room||D.read('yaya.room')
 };
 async function send(x,info='已同步'){
  if(locked)return;
  locked=true;tell('核對花園中…');
  try{
   if(!net)await D.ensure();
   const key='garden.check.v3.'+room,request={room,rev:net?.me.rev,...x},pending=D.read(key);
   if(x.op==='join'){
    if(D.roomMemo(room).joined)request.returning=1;
    if(/^[a-f0-9]{32}$/.test(pending))request.checkReceipt=pending
   }else if(['act','move'].includes(x.op)){
    request.receipt=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    D.store(key,request.receipt)
   }
   const data=await D.post(request);
   if(data.room!==room||!data.me?.roomOnly||!G.valid(data.me))throw Error('room');
   net=data;offset=data.now-performance.now();
   if(request.checkReceipt)info=data.confirmed?'上次操作已確認，沒有重複執行。':'已取回最新進度，請先核對。';
   if((request.receipt||request.checkReceipt)===D.read(key))D.store(key,'');
   if(data.me.lastLift?.at>D.roomMemo(room).at&&x.op==='join')info='第 '+data.me.lastLift.id+' 盆已自動提起。';
   D.store(D.resumeKey(room),JSON.stringify({joined:true,at:net.now,saved:data.me.savedAt||net.now}));D.activeRoom(room);
   if(friends)D.store('yaya.room',room);
   show();tell(info);
   if(data.rescueCode){showRescueCard(data.rescueCode,data.protection.rescueUntil);delete net.rescueCode}
  }catch(e){
   tell(e.safe?e.message:'連線中斷，先更新進度再繼續。');
   if(!net&&friends)showRoom();else part.innerHTML=button('reload','重新核對進度','',true)
  }finally{locked=false}
 }
 async function confirmRoom(){
  if(locked)return;
  locked=true;tell('正在查看房間…');
  try{
   await D.ensure();
   const preview=await D.post({op:'peek',room});
   if(preview.room!==room||!Number.isInteger(preview.count))throw Error('room');
   part.innerHTML='<h2>好友房 '+room+'</h2><p>'+preview.count+' / 32 位園主 · 10×</p><small>花園與金幣分開存檔</small>'+button('approve',preview.joined?'回到這間房':'加入這間房','',true)+button('different','其他房號');
   tell('')
  }catch{showRoom();tell('請核對房號與連線。')}finally{locked=false}
 }
 A.addEventListener('click',e=>{
  const b=e.target.closest('[data-lite]');if(!b||locked)return;
  const {lite:k,n}=b.dataset,id=+n;
  if(k==='join'){
   room=part.querySelector('input').value.trim().toUpperCase();
   if(!D.roomOK(room))return tell('請輸入十碼房號。');
   return confirmRoom()
  }
  if(k==='different')return showRoom();
  if(k==='approve'||k==='reload')return send({op:'join'});
  if(k==='protect'){
   part.innerHTML='<p>救援碼能在另一台裝置接回這座花園。只給自己保存，新碼會取代舊碼。</p>'+button('rescue','產生新救援碼','',true)+button('reload','取消');return
  }
  if(k==='rescue')return send({op:'issueCode'});
  const p=G.by(net.me,id);
  if(k==='put'){
   part.innerHTML='<p>選一個空位</p><div class="liteSlots">'+net.me.land.map((c,i)=>G.empty(net.me,i)?button('slot',i+1,i):'').join('')+'</div>'+button('reload','取消');return
  }
  if(k==='slot')return send({op:'move',id:G.firstSeedling(net.me)?.id,to:id},'已經安置好了');
  if(p&&['water','lift','drain'].includes(k))return send({op:'act',id,action:{water:'water',lift:'irrigate:basin:out',drain:'drain'}[k]},k==='water'?'澆好了，等介質回乾。':'已經瀝水。')
 });
 setInterval(()=>{if(!locked&&!document.hidden&&net?.me.plants.some(p=>p.liftAt&&p.liftAt<=now())&&part.querySelector('.litePot'))send({op:'join'},'已自動提盆。')},900);
 if(friends&&!handoff)return D.roomOK(room)?confirmRoom():showRoom();
 await send({op:'join'})
}
function showRescueCard(code,until){
 const date=new Date(until).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'});
 GardenDoor.show('請把救援碼收好','<p>只顯示這一次。換機時，在首頁按「接回花園」。</p><textarea id="ownRescue" rows="3" readonly spellcheck="false" aria-label="私人救援碼"></textarea><small>只用一次，有效至 '+date+'。知道這組碼的人能接管花園，請勿分享。</small><button type="button" id="saveCode" class="doorMain">複製救援碼</button><button class="doorSoft" data-door="cancel">我收好了</button>');
 const field=document.getElementById('ownRescue'),button=document.getElementById('saveCode');
 field.value=code;
 button.onclick=async()=>{try{await navigator.clipboard.writeText(field.value);button.textContent='已複製 · 請私人保存'}catch{field.focus();field.select();button.textContent='已選取，請長按複製'}}
}
