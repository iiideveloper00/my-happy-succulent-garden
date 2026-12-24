 // An invitation, never an automatic transaction. Every suggested action
 // is calculated from the current room, and is checked again when tapped.
 const walks=['photo','dish','moss','grass','picket'];
 const walkTitle={photo:'拍照',dish:'組盆',moss:'玩水苔',grass:'拔雜草',picket:'蓋護欄'};
 const walkKey=()=>coachSlot()+'.ideas';
 const herbArt=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 7V-4" stroke="#48664e" stroke-width="2"/><path fill="#93b07f" d="M0 3Q-14 0-13-12Q0-11 0 3"/><path fill="#6c9566" d="M0 4Q1-11 13-11Q14 0 0 4"/><path fill="#b8cd95" d="M0 1Q-9-9 0-18Q8-10 0 1"/></g>`;
 function walkArt(k){
  const pictures={
   photo:`<path d="M18 18h6l3-6h13l4 6h7a5 5 0 0 1 5 5v19q0 5-6 5H13q-5 0-5-5V23q0-5 5-5z" fill="#f8efd8"/><path d="M8 27h48v12H8z" fill="#d69e72"/><circle cx="33" cy="33" r="12" fill="#fff6d7"/><circle cx="33" cy="33" r="8.5" fill="#447568"/><circle cx="36" cy="30" r="2.7" fill="#d0ebda" stroke="none"/><path d="M14 14h6v4h-6z" fill="#b98c53"/><path d="M49 8v8m-4-4h8" stroke="#9b6b2f"/>`,
   dish:`<path d="M9 34q0 18 22 18t23-18" fill="#ba7857"/><ellipse cx="31.5" cy="33" rx="23" ry="7" fill="#f2c195"/><ellipse cx="31.5" cy="32" rx="20" ry="5" fill="#875b40"/>${herbArt(28,23,1.05)}${herbArt(43,28,.72)}${herbArt(17,30,.59)}<path d="M15 45q16 7 32 0" stroke="#efce99"/>`,
   moss:`<path d="M9 32c3-15 8-11 13-14s19-9 24 2q14 3 10 16-9 14-31 9Q9 47 9 32Z" fill="#d8ba77"/><path d="M12 32q10-18 17-5t15-6m-29 16q12-14 19 1t19-11M25 18q-4 7 4 16t13-3 10 4M19 44q-8-7 4-12t9-11m-4 24q11 0 15-12t-11-17" stroke="#936837" stroke-width="1.6"/><path d="M41 8q-13 15 0 17 13-2 0-17" fill="#91c0ba"/><path d="M39 17q-1 4 2 4" stroke="#f1f8ec"/>`,
   grass:`${herbArt(25,26,1.06)}<path d="M25 28l-3 12 4 6m-1-15 6 10-1 6m-5-16-9 8m8-4 1 5" stroke="#af7643"/><path d="M42 32l8-10 8 7-8 11-11 3z" fill="#b4cab8"/><path d="M51 26l9-13" stroke-width="5" stroke="#ae7243"/><ellipse cx="21" cy="52" rx="13" ry="2.5" fill="#d6bc92" stroke="none"/>`,
   picket:`<path d="M7 28h49v5H7zm0 12h49v4H7z" fill="#a76d45"/>${[10,26,42].map(x=>`<path d="M${x} 23l5-7 5 7v26h-10z" fill="#e6b889"/><path d="M${x+5} 28v1m0 10v1" stroke="#70482e" stroke-width="2.3"/>`).join('')}${herbArt(46,45,.58)}`
  };
  return `<svg class="walkArt" aria-hidden="true" viewBox="0 0 64 60" fill="none" stroke="#345449" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${pictures[k]||pictures.dish}</svg>`
 }
 const pluckableGrass=q=>!q.park&&!q.offer&&!G.finished(q)&&!q.floodDue&&!q.exam&&q.dipAt==null&&s.invite?.id!==q.id&&G.weeds(q).length;
 function nearestEvent(t){
  let row;
  for(const p of s.plants){
   if(p.offer)continue;
   const check=(due,text)=>{if(due>t&&(!row||due<row.due))row={due,id:p.id,text}};
   for(const o of G.sunChoices(s,p,t))check(o.at,o.name);
   check(p.due,'生長觀察');check(p.waterDue,'回乾');check(p.exam?.until,'複查');
   check(p.arrivalAt,'新苗變化');check(p.flowerAt,'花期');check(G.partner(p)?.due,'另一盤');
   for(const q of p.pending||[])check(q.due,'育苗');
   for(const r of p.loose||[])check(r.until,'落葉觀察')
  }
  return row
 }
 function walkStatus(){
  const t=now(),out=s.plants.filter(p=>!p.park&&!p.offer&&p.slot>=0),weeds=s.plants.filter(pluckableGrass);
  const ready=waitingPots().length,shift=G.choreState(s,t),paid=shift==='paid',m=G.missionPage(s,t);
  const crafts=s.plants.filter(p=>G.canCraft(s,p)),fences=out.filter(p=>G.canFence(s,p));
  const gardenArt=out.length>0||s.land.some(c=>c.decor||c.base||c.plan);
  const choices={
   photo:[gardenArt?'取景，存下這一刻':'先放一盆',gardenArt],
   dish:[crafts.length>1?'挑幾株相伴':crafts.length?'試擺一株小景':'等植株空下來',crafts.length>0],
   moss:[crafts.length?'鋪一圈，噴點水':'等植株空下來',crafts.length>0],
   grass:[weeds.length?'自家有 '+weeds.reduce((n,p)=>n+G.weeds(p).length,0)+' 株':paid?'今天已幫忙':(shift==='resume'?'接著拔 '+(s.handBed.pot.pulled||0)+'/5':'鄰居的陽台')+' · ＋'+G.shiftPay,weeds.length||!paid],
   picket:[fences.some(p=>G.paidFor(p,'pets'))?'試裝或收起':fences.length?'每盆 '+G.safetyKit.pets.cost+' 金幣':'先安置一盆',fences.length>0]
  };
  const urgent=s.plants.find(p=>!p.offer&&(p.dipAt!=null||p.floodDue||p.exam||p.rot||G.unreadCut(p)));
  const tray=s.plants.find(p=>!p.offer&&trays(p).some(row=>!row.due));
  const next=nearestEvent(t),tips=[];
  if(urgent)tips.push({key:'care',icon:'survey',name:urgent.dipAt!=null?'先提盆':urgent.floodDue?'先排水':'看看異狀',id:urgent.id});
  if(tray)tips.push({key:'tray',icon:'sprout',name:trays(tray).find(row=>!row.due).label,id:tray.id});
  if(ready)tips.push({key:'rack',icon:'table',name:ready+' 盆上架'});
  if(m?.ready)tips.push({key:'prize',icon:'journal',name:'有獎勵可領'});
  if(weeds.length||shift==='resume')tips.push({key:'grass',name:'拔雜草'});
  const seen=D.read(walkKey()+'.last')||'',offset=(1+walks.indexOf(seen))%walks.length;
  const free=walks.slice(offset).concat(walks.slice(0,offset)).filter(k=>choices[k][1]&&(k!=='picket'||s.cash>=G.safetyKit.pets.cost||fences.some(p=>G.paidFor(p,'pets'))));
  const primary=tips.find(row=>row.key==='care'||row.key==='tray'||row.key==='rack'||row.key==='grass')||{key:free[0]||'book',name:walkTitle[free[0]]||'逛圖鑑'};
  return {choices,tips,primary,next,weeds,shift}
 }
 function walkLabel(key){
  return ({care:'先來看看',tray:'育苗有進展',rack:'花房有新苗',prize:'任務完成'})[key]||'接下來'
 }
 function suggestWalk(){
  if(!net||!A.querySelector('.quietGarden')||D.read(walkKey())==='hide'||A.clientHeight<450)return;
  const {primary:r}=walkStatus();
  const card=document.createElement('div');card.id='gardenGuide';card.className='dayPrompt';card.setAttribute('role','group');card.setAttribute('aria-label','花園小事');
  card.innerHTML=`<button data-a="walkGo" data-v="${r.key}" aria-label="${r.name}">${r.icon?Wharf.icon(r.icon):walkArt(r.key)}<span>${walkLabel(r.key)}<b>${r.name} ›</b></span></button>
   <button data-a="walkList" aria-label="看看還能做什麼">換一個</button><button data-a="walkHide" aria-label="收起花園小事">×</button>`;
  attachGuide(card);locate()
 }
 function walkList(){
  const {choices,tips,next}=walkStatus();
  const folded=D.read(walkKey())==='hide';
  const timer=next?`<button class="walkTime" data-a="walkNext" data-v="${next.id}">${Wharf.icon('clock')}<span>＃${next.id} · ${next.text}</span><time data-walk-due="${next.due}">${remaining(next.due)}</time> ›</button>`:'';
  open('花園小事',`<section class="strollList">
   ${tips.length?`<nav>${tips.slice(0,3).map(o=>`<button data-a="walkGo" data-v="${o.key}">${Wharf.icon(o.icon||'sprout')}${o.name} ›</button>`).join('')}</nav>`:''}
   <div class="walkCards">${walks.map(k=>`<button data-a="walkGo" data-v="${k}" ${choices[k][1]?'':'disabled'}>${walkArt(k)}<span><b>${walkTitle[k]}</b><small>${choices[k][0]}</small></span></button>`).join('')}</div>
   ${timer}
   <footer>${btn('walkAlbum','我的相片')}${D.prefs.coach!==false?btn('walkToggle',folded?'顯示提示':'收起提示'):''}</footer></section>`)
 }
 function walkTimer(){
  if(!modal.open)return;
  const el=modal.querySelector('[data-walk-due]');if(!el)return;
  const at=+el.dataset.walkDue;el.textContent=now()<at?remaining(at):'去看看'
 }
 function goWalk(k){
  const {choices,weeds,tips}=walkStatus();
  if(walks.includes(k)){
   if(!choices[k][1])return walkList();
   D.store(walkKey()+'.last',k)
  }
  const task=tips.find(o=>o.key===k);
  dismiss();
  if(k==='photo')return quietAction('cameraWalk','');
  if(k==='grass'){
   if(weeds.length)return beginGrass(weeds[0].id);
   return takeShift()
  }
  if(k==='picket')return picketList();
  if(k==='dish'||k==='moss')return arrangeDesk(k);
  if(k==='rack')return handle('batchMove','-1');
  if(k==='prize')return handle('quests','');
  if(k==='book')return handle('atlas','');
  if(task?.id){
   const p=G.by(s,task.id);
   if(p?.dipAt!=null)return resumeBath();
   if(p?.floodDue){openWater('hose');if(wetDesk)waterRefused(p,'積水');return}
   return patrolJump(task.id)
  }
  showGuide()
 }
 function leisureAction(a,v){
  if(!net)return false;
  if(a==='walkList'&&mode==='home')walkList();
  else if(a==='walkGo'&&mode==='home')goWalk(v);
  else if(a==='walkHide'){D.store(walkKey(),'hide');$('gardenGuide')?.remove();alertBox('選單裡可再開「花園小事」')}
  else if(a==='walkToggle'){D.store(walkKey(),D.read(walkKey())==='hide'?'show':'hide');dismiss();showGuide()}
  else if(a==='walkNext')enter(+v);
  else if(a==='walkAlbum')walkAlbum();
  else return false;
  return true
 }
