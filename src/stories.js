 // 阿芽 already writes the chapter letters. A single, optional prompt
 // points to the same real actions and rewards as the daily mission board.
 let awayNote=null,coachStep='',justEarned=null;
 const coachSlot=()=>net?'garden.welcome.v3.'+net.room+'.'+s.no:'';
 function setCoach(value){
  coachStep=value;
  if(net)D.store(coachSlot(),value)
 }
 function firstGuide(){
  if(!net||practice||!D.prefs||D.prefs.coach===false||!G.by(s,1))return;
  setCoach('start')
 }
 function rememberAbsence(data,previous){
  const changes=[];
  for(const p of data.me.plants){
   const item=p.gardenDiary?.filter(e=>e.at>previous.at)?.at(-1);
   if(item)changes.push({id:p.id,text:item.text,at:item.at})
  }
  const urgent=data.me.plants.filter(p=>p.floodDue||p.exam||p.rot||p.peck||p.phase==='bud'||p.phase==='splitready');
  changes.sort((a,b)=>b.at-a.at);
  if(changes.length||urgent.length)awayNote={changes,urgent:urgent.length};
 }
 function finishGuide(){
  setCoach('done');$('gardenGuide')?.remove()
 }
 function showGuide(){
  $('gardenGuide')?.remove();
  if(!net||mode!=='home'||showingSeed()||picking||D.prefs.coach===false||document.hidden)return;
  const guide=coachStep||D.read(coachSlot()),p=G.by(s,1),m=G.missionPage(s,now());
  let label='',act='',icon='sprout',hint='',value='';
  if(p&&guide==='start'&&!p.offer&&p.slot>=0&&!p.park&&p.phase==='idle'){
   const dry=!G.wateringReason(s,p,now()),add=G.canFinishPour(p);
   if(p.exam||p.rot||p.floodDue){
    icon='zoom';label=p.floodDue?'去排水':'看看根部';act=p.floodDue?'guidePool':'clinic';hint='先看看這盆';value='1'
   }else if((dry||add)&&!m?.daily[2]?.done){
    icon='can';label=add?'繼續補水':'拿細嘴壺';hint=add?'只濕了表土':'盆土已乾';act='guideWater'
   }else if(!nickname(p)){
    icon='journal';label='為它取名';act='guideName';hint=p.wet?'等盆土回乾':'認識這盆'
   }else if(m?.daily[2]?.done&&!m.daily[2].paid){
    icon='keep';label='收下 '+m.daily[2].prize[1]+' 金幣';act='guideClaim';hint='澆水任務完成';value=String(m.day)
   }else if(!m?.daily[0]?.done){
    icon='journal';label='看收藏卡';act='guideLook';hint='看看葉片花紋'
   }else if(!m.daily[0].paid){
    icon='keep';label='收下 '+m.daily[0].prize[1]+' 金幣';act='guideClaimLook';hint='收藏卡任務';value=String(m.day)
   }else setCoach('done')
  }
  if(!act&&awayNote){
   const {changes,urgent}=awayNote;
   act='awayNews';label='去看看';icon='journal';hint=urgent?urgent+' 盆待照護':changes.length+' 盆有變化'
  }
  if(!act&&net.protection&&!net.protection.bound&&!net.protection.rescueUntil&&!D.read(coachSlot()+'.save')&&s.plants.some(q=>G.grade(q)>0||q.morph)){
   act='protection';icon='keep';hint='珍貴新收藏';label='保管進度'
  }
  if(!act)return suggestWalk();
  const card=document.createElement('div');card.id='gardenGuide';card.setAttribute('role','group');card.setAttribute('aria-label','園藝助手阿芽');
  card.innerHTML=`<button data-a="${act}" data-v="${value}">${Wharf.icon(icon)}<span>${hint}</span><b>${label} ›</b></button><button aria-label="略過這次提示" data-a="skipGuide" data-v="${act}">×</button>`;
  attachGuide(card)
 }
 function attachGuide(card){
  // Mobile browsers may suppress the compatibility click just after a drag.
  // Accept only an end on the same button, with no intervening swipe.
  let touch=null;
  card.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'&&e.isPrimary)touch={id:e.pointerId,x:e.clientX,y:e.clientY,node:e.target.closest('button')};
   else touch=null
  });
  card.addEventListener('pointercancel',()=>{touch=null});
  card.addEventListener('pointerup',e=>{
   const t=touch;touch=null;
   if(!t||t.id!==e.pointerId||!t.node||Math.hypot(t.x-e.clientX,t.y-e.clientY)>14||
     document.elementFromPoint(e.clientX,e.clientY)?.closest('button')!==t.node)return;
   handledTap=t.node;handle(t.node.dataset.a,t.node.dataset.v)
  });
  A.appendChild(card);
 }
 function letterHome(){
  if(!awayNote)return;
  const {urgent,changes}=awayNote;awayNote=null;$('gardenGuide')?.remove();
  open('離開這段時間',`<div class="letterHome">${urgent?btn('shelf','先看 '+urgent+' 盆待照護','todo'):''}
    ${changes.slice(0,12).map(z=>{const p=G.by(s,z.id);return p?btn('sheet','<span>'+pretty(p)+'</span><small>'+z.text+' ›</small>',p.id):''}).join('')}
    ${btn('shelf','巡園','all')}</div>`)
 }
 async function claimGuide(index,day){
  const entry=G.missionPage(s,now())?.daily[index];
  if(!entry?.done||entry.paid||entry.prize[0]!=='cash'||day!==G.civilDay(now()))return postOffice('daily');
  if(!await request({op:'claim',category:'daily',index,day}))return;
  finishGuide();home();alertBox('任務完成 · 收到 '+entry.prize[1]+' 金幣')
 }
 function coinFlight(n){
  const dest=A.querySelector('.coinPill');if(!dest||n<=0||D.reduced())return;
  const coin=document.createElement('span');coin.className='coinTrip';coin.innerHTML=Wharf.cash('+'+n);
  const ref=dest.getBoundingClientRect(),area=A.getBoundingClientRect();
  coin.style.setProperty('--endX',(ref.x+ref.width/2-area.x-area.width/2)+'px');
  coin.style.setProperty('--endY',(ref.y+ref.height/2-area.y-area.height*.56)+'px');
  A.appendChild(coin);setTimeout(()=>coin.remove(),980)
 }
 function guideAction(a,v){
  if(!net)return false;
  if(a==='skipGuide'){
   if(v==='awayNews')awayNote=null;
   else if(v==='protection')D.store(coachSlot()+'.save','1');
   else finishGuide();$('gardenGuide')?.remove()
  }else if(a==='awayNews')letterHome();
  else if(a==='guideWater'){
   const p=G.by(s,1);if(!p)return true;
   openWater('can');
   if(wetDesk?.ids.includes(1))drawWater(1)
  }else if(a==='guidePool'){openWater('hose');if(wetDesk)waterRefused(G.by(s,1),'積水')}
  else if(a==='guideName')editName(1,'welcome');
  else if(a==='guideLook')passport(1);
  else if(a==='guideClaim'||a==='guideClaimLook')claimGuide(a==='guideClaim'?2:0,+v);
  else return false;
  return true
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='home'&&net)showGuide()});
 document.addEventListener('close',e=>{
  if(e.target.id==='doorSheet'&&mode==='home'&&net)showGuide()
 },true);


 // A photograph is a view of a saved growth state. No made-up days are
 // inserted between observations, including in the optional slide show.
 const treeLink=q=>btn('familyBook',Wharf.icon('sprout')+' 家族樹',q.id);
 function journal(q){
  const days=(q.gardenDiary||[]).slice().reverse(),looks=q.records||[];
  const frames=looks.length+1;
  return `<div class="gardenJournal">
   <div class="gardenReel" data-reel="${q.id}">
    <figure><img src="${view.portrait(q)}" alt="${pretty(q)}現在的樣子"><figcaption><b>今天的樣子</b><small>生長 ${ageText(q)} · ${q.heads} 頭</small></figcaption></figure>
    ${looks.length?`<div class="reelNav"><button data-a="reel" data-v="-1" aria-label="前一張">${Wharf.icon('left')}</button>
    <button data-a="reelPlay" data-v="${q.id}" ${D.reduced()?'disabled':''}>${D.reduced()?'逐張看':'播放'} · ${frames}／${frames}</button>
    <button data-a="reel" data-v="1" aria-label="後一張" disabled>${Wharf.icon('right')}</button></div>`:''}
   </div>
   <div class="journalWays">${treeLink(q)}${q.offer?'':btn('nameCard',nickname(q)?'改名':'為它取名',q.id+',story')}</div>
   ${days.length?`<section class="datebook"><h3>成長日記 <small>臺灣時間</small></h3>
    <ol>${days.map(row=>`<li><time>${timeAt(row.at).replaceAll('-','/')}</time><span>${row.text}</span></li>`).join('')}</ol></section>`:'<p class="fine">下一次有變化，從那一刻開始記。</p>'}
   </div>
   ${historyChip(q,'story')}${registryChip(q)}${slipLink(q)}
   ${q.offer?'':btn('hold',q.keepSafe?'已珍藏 · 解除鎖定':'鎖定珍藏 · 避免誤售',q.id)}
   <details><summary>操作紀錄</summary><p>${q.reason} · ${q.log.join(' → ')}</p></details>`
 }
 let reelTimer=0;
 function endReel(){clearTimeout(reelTimer);reelTimer=0}
 function showFrame(where,playing=false){
  endReel();
  const reel=modal.querySelector('.gardenReel');
  if(!modal.open||!reel)return;
  const q=G.by(s,+reel.dataset.reel);if(!q)return;
  const frames=q.records||[],i=Math.max(0,Math.min(frames.length,where));
  const frame=frames[i],picture=frame?{...q,...frame,flush:frame.flush||0,burnt:frame.burnt||null,guard:false,peck:false,rot:0,wet:0}:q;
  reel.dataset.page=String(i);
  const heading=frame?(i===0?'初見':frame.label||'成長紀錄'):'今天的樣子';
  const image=reel.querySelector('img');image.src=view.portrait(picture);image.alt=pretty(q)+' · '+heading;
  reel.querySelector('figcaption b').textContent=heading;
  reel.querySelector('figcaption small').textContent=frame?'第 '+frame.cycles+' 輪 · '+frame.heads+' 頭':'生長 '+ageText(q)+' · '+q.heads+' 頭';
  reel.querySelector('[data-v="-1"]').disabled=i===0;
  reel.querySelector('[data-v="1"]').disabled=!frame;
  const auto=playing&&!!frame&&!D.reduced()&&!document.hidden;
  reel.querySelector('[data-a=reelPlay]').textContent=(auto?'暫停':D.reduced()?'逐張看':'播放')+' · '+(i+1)+'／'+(frames.length+1);
  if(auto)reelTimer=setTimeout(()=>{if(reel.isConnected)showFrame(i+1,true)},1180)
 }
 modal.addEventListener('close',endReel);
 async function familyBook(id){
  const q=G.by(s,id);if(!q||!net)return;
  const seal=G.accession(q),focus=s.focus;
  if(!await request({op:'lineage',seal}))return;
  s.focus=focus;
  const {plant,ancestors,children,count,generation}=net.tree||{};
  if(!plant||plant.seal!==seal)return;
  const twig=(row,label,self=false)=>{
   const match=row.held&&G.by(s,row.held),live=match&&G.accession(match)===row.seal?match:null;
   const action=live?'panel':'trail',where=live?live.id+',story':row.seal+',records';
   const title=live?pretty(live):G.flora[row.sp].name;
   return `<button class="twig ${self?'here':''}" data-a="${action}" data-v="${where}">
    ${live?`<span data-portrait="${live.id}"></span>`:Wharf.icon('sprout')}
    <span><small>${label} · ${row.source}</small><b>${title}</b><code>${G.hallmark({origin:row.seal})}</code>
    <small>${live?'生長 '+ageText(live):row.owner?ownerText(row.owner):'查流向'} · ${row.transfers==null?'交易待核對':row.transfers+' 次交易'}</small></span>${Wharf.icon('right')}</button>`
  };
  const mapper=(r,i)=>twig(r,i===0?'親株':'往上 '+(i+1)+' 代');
  const more=ancestors.length>3?'<details><summary>更早的 '+(ancestors.length-3)+' 代</summary>'+ancestors.map(mapper).slice(3).reverse().join('')+'</details>':'';
  open('家族樹 · '+pretty(q),`<div class="plantTree">
    ${more}${ancestors.slice(0,3).map(mapper).reverse().join('')}
    ${twig(plant,generation?'第 '+generation+' 代':'世代未詳',true)}
    <h3>子代 · ${count} 株</h3>
    ${children.map((r,i)=>twig(r,'子代 '+(count-i))).join('')||'<p>分出的新苗，會在這裡接下一枝。</p>'}
    <small>只列自己持有過的植株${count>children.length?'，顯示最近 '+children.length+' 株子代':''}。</small>
    ${btn('panel','回成長日記',id+',story')}${slipLink(q)}
    ${q.cutNotes?.length&&id===s.focus?btn('cutPanel','查看砍頭紀錄'):''}
    ${q.slot!==-1&&id===s.focus&&mode==='bench'?btn('shelve','移回花房，保留這盆'):''}
   </div>`);
  portraitList()
 }
 function storyAction(a,v){
  if(a==='familyBook')familyBook(+v);
  else if(a==='reel'||a==='reelPlay'){
   const reel=modal.querySelector('.gardenReel');if(!reel)return true;
   const frame=+(reel.dataset.page??G.by(s,+reel.dataset.reel)?.records?.length??0);
   if(a==='reel')showFrame(frame+Number(v));
   else if(reelTimer)showFrame(frame);
   else showFrame(frame===G.by(s,+reel.dataset.reel)?.records?.length?0:frame,true)
  }else return false;
  return true
 }
