 const visitIcons={cat:'🐈',dog:'🐕',bird:'🐦',wind:'🌬️',help:'🧑‍🌾',neighbor:'🧑‍🌾',prank:'🙃'};
 const stageList=[
  ['cat','貓咪路過','留地看根和芽'],['dog','小狗掃尾','扶正，再找落葉'],['bird','小鳥啄葉','趕走小鳥，找能用的葉'],
  ['wind','強風帶雨','撿起或留在濕地'],['safe','圍欄擋貓','先買圍欄，再試一次'],['leak','小狗越過圍欄','同款圍欄，仍有風險'],
  ['helper','請小芽代顧','先請鄰居，牠來時撿一片'],['neighbor','小芽來搗蛋','落葉、扶正、重新整理'],['dry','乾葉掉下來','看皺褶，試著清理']
 ];
 const caseFor=p=>p&&visitDemo?stageList[p.id-1]:null;
 const playerCase=p=>caseFor(p)?.[0];
 const actorFor=key=>({safe:'cat',leak:'dog',helper:'cat',dry:'cat'}[key]||key);
 const iconFor=(p,event=p?.lastVisit)=>visitIcons[event?.cause||actorFor(playerCase(p))]||'🐾';
 const cashIcon=p=>p.guard||p.windNet||p.fence?'🛡️✓':'🛡️';
 let yardPage=0,yardOrigin=0;
 const looseBack=p=>yardOrigin===p.id&&p.lastVisit;
 function yardMain(p,animate=false,page=0){
  if(!p||p.offer)return home();
  if(p.park)G.visit(s,p.park[0]);
  const e=p.lastVisit,trial=caseFor(p),key=trial?.[0],pending=!e&&!!trial;
  const subject=e?.cause||actorFor(key),icon=iconFor(p),all=G.floors(p).reverse();
  if(e)all.sort((a,b)=>Number(b.id>=e.first&&b.id<e.first+e.count)-Number(a.id>=e.first&&a.id<e.first+e.count)||a.id-b.id);
  const pages=Math.max(1,Math.ceil(all.length/3));
  yardPage=(page+pages)%pages;
  const leaves=all.slice(yardPage*3,yardPage*3+3);
  yardOrigin=p.id;
  picking=null;mode='yard';s.focus=p.id;dismiss();stopVoice();clearTimeout(gestureTimer);$('alert').hidden=true;
  $('fx').innerHTML=$('message').innerHTML=$('spots').innerHTML='';
  wakeWeather(subject==='wind'?3:e?.wet?2:pending||e?0:undefined);
  const title=trial?.[1]||G.guests[subject]||'庭院巡視';
  $('top').innerHTML=b('home','back','回花園')+`<div class="title yardTitle">${icon} <span class="txt">${title}</span></div>`+careButton('yardAll',visitDemo?'🐾 換來客':'🐾 巡園','','yardMenu')+b('sound',sound.prefs.on?'sound':'mute','聲音')+
   `<div class="yardMoney">${careButton('enter','🪴 '+G.profile(p).name+' #'+p.id,p.id)}${careButton('gearBook',practice?'🛡️ 防護':Wharf.cash(s.cash),p.id)}${visitDemo?'<a href="?village&topics">新手村</a>':''}</div>`;
  let info=pending?'輕點爪印，看看會發生什麼':e?.blocked?'防護擋住了，葉片都還在':e?.count?`${G.litterReasons[e.cause]} × ${e.count}`:'等下一位訪客';
  let clue=pending?trial[2]:leaves.length?'點地上的葉，撿回或留地觀察':'回原盆繼續照顧';
  if(e?.tasks)clue=String(e.tasks).replaceAll('&','&amp;').replaceAll('<','&lt;');
  if(e?.chance&&!e.blocked&&e.count)info='防護漏接 · '+info;
  if(e?.cause==='prank'||e?.cause==='help')info=G.guests[e.cause];
  const requireFence=pending&&['safe','leak'].includes(key)&&!p.fence;
  const requireHelp=pending&&key==='helper'&&!p.caretaker;
  const go=careButton('visitorArrives','🐾',''+p.id,'pawPlay','aria-label="讓訪客靠近"');
  $('side').innerHTML=careButton('gearBook',cashIcon(p),p.id,'yardGuard','aria-label="設置防護和請鄰居"')+(e?careButton('yardAgain','↻',p.id,'yardGuard','aria-label="重看事件，不重抽"'):'')+careButton('visitorWhy','？','','yardGuard','aria-label="遊戲條件"');
  if(pending&&!requireFence&&!requireHelp)$('spots').innerHTML=go;
  else if(!pending){
   $('spots').innerHTML=leaves.map((r,i)=>careButton('yardLeaf','<i>'+(r.step==='roots'?'〰':r.step==='bud'?'🌱':r.id)+'</i>',p.id+','+r.id,'groundPick'+(animate?' falling':''),`data-ground="${i}" aria-label="${G.leafKey(r.leaf)} · ${looseWords[r.step]}"`)).join('');
  }
  $('side').innerHTML+=b('repeatCue','sound','聽腳印提示','partVoice',pending?'visitor':leaves.length?'fallen':'observe');
  let tools=[];
  if(requireFence||requireHelp){
   info=requireHelp?'小芽可代顧一次':'這一輪，先試試圍欄';
   tools.push(careButton('gearBook',requireHelp?'🧑‍🌾 請小芽 · '+Wharf.cash(8):'🛡️ 圍欄 · '+Wharf.cash(24),p.id,'primary'))
  }else if(pending)tools.push(careButton('visitorArrives',icon+(subject==='wind'?' 風來了':subject==='neighbor'?' 邀他來玩':' 讓牠靠近'),p.id,'primary'));
  else{
   if(p.tipped||p.askew)tools.push(careButton('yardAct','🪴 扶正','visit:steady','primary'));
   if(p.peck)tools.push(careButton('yardAct','👏 趕鳥','protect','primary'));
   if(p.loose?.length)tools.push(careButton('looseList','🧺 葉片 '+p.loose.length,p.id,tools.length?'':'primary'));
   if(!tools.length)tools.push(careButton('enter','🪴 看這盆',p.id,'primary'));
   if(visitDemo&&tools.length<2)tools.push(careButton('yardAll','🐾 換來客'));
   if(!visitDemo&&tools.length<2)tools.push(careButton('gearBook','🛡️ 設防',p.id));
  }
  const pagesUI=pages>1?careButton('yardNext','› '+(yardPage+1)+'/'+pages,'','yardMore','aria-label="還有其他落葉"'):'';
  $('tools').innerHTML=`<section class="woundTools yardBox"><strong>${info}</strong><small>${clue}</small><div>${tools.join('')}</div>${pagesUI}</section>`;
  view.yardView(pending?{...p,lastVisit:{cause:subject,wet:subject==='wind'}}:p,leaves,animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  save()
 }
 function yardLocate(){
  const nodes=$('spots').querySelectorAll('[data-ground]');
  for(let i=0;i<nodes.length;i++){
   const v=view.yardTarget(i,nodes.length);nodes[i].style.left=v.x+'px';nodes[i].style.top=v.y+'px'
  }
 }
 function yardList(page=0){
  if(visitDemo){
   const rows=stageList.map(([k,title,clue],i)=>{
    const p=G.by(s,i+1);
    if(!p)return '';
    return `<button class="visitRow" data-a="yardView" data-v="${p.id}"><b>${visitIcons[actorFor(k)]}</b><span>${title}<small>${clue}</small></span><i>${p.lastVisit?'✓':'›'}</i></button>`
   });
   open('新手村 · 庭院來客',`<div class="visitStack">${rows.join('')}</div><p>每盆獨立保存。可清空這九個情境重試，自己的花園和好友園會保留。</p>${btn('visitorReset','↻ 重設九盆')}<a href="?village&topics">🏡 回新手村</a>`);return
  }
  const entries=s.plants.filter(p=>p.loose?.length||p.askew||p.tipped||p.peck||p.lastVisit&&!p.offer);
  const rank=p=>p.askew||p.peck||p.tipped?0:p.loose?.length?1:2;
  entries.sort((a,b)=>rank(a)-rank(b)||(b.lastVisit?.day||0)-(a.lastVisit?.day||0)||a.id-b.id);
  const small=entries.slice(page*12,page*12+12);
  const rows=small.map(q=>{
   const e=q.lastVisit,task=q.peck?'小鳥還在':q.askew||q.tipped?'請扶正':q.loose?.some(r=>r.step==='bud')?'已有小苗':G.floors(q).length?'地面 '+G.floors(q).length+' 片':q.loose?.length?'盤裡 '+q.loose.length+' 片':'已巡視';
   return `<button class="visitRow" data-a="${e||q.tipped||q.askew||q.peck?'yardView':'looseList'}" data-v="${q.id}">
    <i class="folioArt" data-portrait="${q.id}" aria-hidden="true"></i>
    <span class="folioName"><b>${pretty(q)}</b><small>${e?'第 '+e.day+' 天 · '+G.guests[e.cause]+'　':''}${task}</small></span>${Wharf.icon('right')}</button>`
  }).join('');
  const controls=page>0||entries.length>12?`<div class="data">${page?btn('yardAll','‹ 上一頁',page-1):''}${page*12+12<entries.length?btn('yardAll','下一頁 ›',page+1):''}</div>`:'';
  open('花園巡視 · '+entries.length+' 盆',`<div class="plantFolio">
   <div class="visitStack">${rows||'<p>今天還沒有訪客。</p>'}</div>${controls}
   <div class="folioLinks">${btn('visitorWhy',Wharf.icon('paw')+'來訪足跡')}${net?btn('guestBoard',Wharf.icon('pals')+'拜訪好友'):''}</div>
   <details class="folioAside"><summary>${Wharf.icon('journal')}新手村</summary>
    <a href="?visitors">貓狗、鳥和風災 ›</a><a href="?practice&dry">近看乾葉 ›</a>
   </details></div>`);
  portraitList()
 }
 function guardShop(p){
  if(!p||p.offer)return;
  let items='';
  const need=playerCase(p),hiring=need==='helper'&&!p.caretaker&&!p.lastVisit,fenceFirst=['safe','leak'].includes(need);
  for(const k of fenceFirst?['pets','bird','wind']:['bird','pets','wind']){
   const obj=G.safetyKit[k],has=G.paidFor(p,k),on=G.equipped(p,k);
   items+=`<button class="visitRow kit" data-a="yardAct" data-v="kit:${k}:${on?'off':has?'on':'buy'}" ${!practice&&!has&&s.cash<obj.cost?'disabled':''}>
    <b>${({pets:'🐕',bird:'🐦',wind:'🌀'})[k]}</b><span>${obj.name}<small>${on?'✓ 已啟用':has?'已備妥':'這一盆'} · 擋住 ${obj.block}%</small></span><i>${has?on?'收起':'裝上':practice?'領用':'🪙 '+obj.cost}</i></button>`
  }
  const help=`<button class="visitRow kit" data-a="yardAct" data-v="visit:hire" ${p.caretaker||!practice&&s.cash<8?'disabled':''}><b>🧑‍🌾</b><span>請小芽代顧<small>下次碰落時撿一片、幫忙整理</small></span><i>${p.caretaker?'已預約':practice?'預約':'🪙 8'}</i></button>`;
  const today=G.friendAllowed({...p,keepSafe:false},'help')?`<button class="visitRow kit" data-a="yardAct" data-v="visit:help" ${!practice&&s.cash<6?'disabled':''}><b>🧹</b><span>請小芽現在幫忙<small>撿一片、扶正、趕鳥或拔一株草</small></span><i>${practice?'請小芽來':'🪙 6'}</i></button>`:'';
  open(practice?'新手村 · 防護工具':'庭院工房 · 🪙 '+s.cash,`<p>${tag(p)}　${G.canDrop(s,p)?'戶外來客可能靠近':'暫時不在一般來客範圍'}</p><div class="visitStack">${hiring?help+items:items+help}${today}</div>
   <p>${practice?'村裡可以免費借防護工具，或請小芽示範代顧一次。':'這些是遊戲幣和設計機率。點金額購買並立即裝好，每盆各自持有。已買的裝備可免費收起再裝。代顧只收一次，不會自動續費。'}</p>
   ${!practice&&!net?'<p>室內燈架可暫避自然訪客。固定托盤能防風把盆吹歪，仍可能有落葉。</p>':''}
   ${net?btn('guestBoard','🤝 邀好友來訪'):''}${btn('close','↩ 先回去')}`)
 }
 function explainVisitors(){
  open('🐾 來客和落葉',`<div class="visitorInfo"><p>自然來客只會找室外、有足夠葉片、單頭且未上架的盆栽。繁殖中、室內燈架或隔離中的植株不會被選中。</p>
   <p>自己的花園以 10 倍時間推進。每個遊戲日最多一次自然來客或強風落葉，不補算離開的日子。遊戲中一般日有 69% 機會在白天遇到動物。強風日優先看風。實際是否碰到盆栽，還要看當時的擺放與防護。</p>
   <p>掉落葉仍屬於原盆。飽滿完整的落葉在乾地有 42% 機會發根，濕地 16%，薄葉各減 10 個百分點。先撿回觀察、穩定後放上育苗盤，發根機會改為 70% 或 53%。失敗可能腐爛或乾縮。遊戲中同一片重看不重抽。</p>
   <p>這些都是遊戲規則。圖鑑未開放的種類、乾枯葉與破損葉不進入育苗。少數老葉自然乾掉，不能單憑這一點判斷缺水。</p>
   <a href="https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents" rel="noopener" target="_blank">愛荷華州立大學 · 完整葉基與適用類群</a>
   <a href="https://yardandgarden.extension.iastate.edu/how-to/common-problems-and-issues-succulents" rel="noopener" target="_blank">下位葉乾枯與其他線索</a></div>
   ${visitDemo?btn('yardAll','🐾 選一位來客'):'<a href="?visitors">🐾 新手村 · 庭院來客</a>'}`)
 }
 async function yardCommand(cmd){
  if(busy)return;
  const p=current(),scene=mode==='yard',cause=playerCase(p),animate=!!cause&&cmd==='visit:'+actorFor(cause)||['safe','leak','dry'].includes(cause)&&cmd==='visit:'+cause;
  if(!await actionExtra(cmd))return;
  sound.fx(cmd==='protect'?'pluck':cmd==='visit:help'?'weed':'settle');
  const q=current();
  if(scene||cmd==='visit:help')yardMain(q,animate||cmd==='visit:help');
  else{work();if(cmd==='visit:hire')alertBox('🧑‍🌾 已預約小芽，僅一次')}
 }
 function pawBadge(){
  if(mode!=='home')return;
  const n=s.plants.reduce((sum,q)=>sum+Number(!q.offer&&!!(q.tipped||q.peck||q.askew||q.loose?.length)),0);
  $('side').innerHTML+=careButton('yardAll',(practice?'🐾':Wharf.icon('paw'))+(n?`<i>${n>99?'99+':n}</i>`:''),'','footprints','aria-label="腳印、落葉和防護"')
 }
 function yardActions(a,v){
  const p=current();
  if(a==='yardAll')yardList(+v||0);
  else if(a==='yardView')yardMain(G.by(s,+v));
  else if(a==='yardNext'&&mode==='yard')yardMain(p,false,yardPage+1);
  else if(a==='yardAgain'&&mode==='yard')yardMain(p,true,yardPage);
  else if(a==='yardLeaf'&&mode==='yard'){
   const [id,key]=v.split(',').map(Number);openLeaf(id,key)
  }
  else if(a==='gearBook')guardShop(G.by(s,+v));
  else if(a==='visitorWhy')explainVisitors();
  else if(a==='yardAct')yardCommand(v);
  else if(a==='visitorArrives'&&mode==='yard'&&visitDemo&&caseFor(p)&&!p.lastVisit){
   const k=playerCase(p);
   if(['safe','leak'].includes(k)&&!p.fence||k==='helper'&&!p.caretaker)guardShop(p);
   else yardCommand('visit:'+(k==='helper'?'cat':k))
  }
  else if(a==='visitorReset'&&visitDemo)open('重設腳印小花園？',`<p>九盆都會回到起點。自己的花園會保留。</p>${btn('close','先不要')}${btn('visitorConfirm','重設九盆')}`);
  else if(a==='visitorConfirm'&&visitDemo){localStorage.removeItem(saveKey);location.reload()}
  else if(a==='backYard'&&p)yardMain(p,false,yardPage);
  else return false;
  return true
 }
 function startYard(saved){
  const key=params.get('case'),n=stageList.findIndex(([id])=>id===key)+1;
  if(n&&visitDemo&&(!saved||saved[0]!==n))return yardMain(G.by(s,n));
  if(saved){
   const p=G.by(s,saved[0]);if(p&&!p.offer){
    if(saved[1]&&G.looseItem(p,saved[1])){
     yardOrigin=saved[2]?p.id:0;
     return openLeaf(p.id,saved[1])
    }
    if(saved[2])return yardMain(p)
   }
  }
  if(visitDemo){if(current()&&caseFor(current()))yardMain(current());else if(!current())yardList()}
 }
