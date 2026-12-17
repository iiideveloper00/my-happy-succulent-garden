 // A batch entry always refers to a real tray. Switching never changes its clock or seed.
 function trays(p){
  if(!p||p.phase==='idle'||p.offer)return [];
  const pair=G.partner(p);
  return [p,...(pair?[pair]:p.pending||[])].map((row,index)=>{
   const q=index?{...p,method:undefined,trayIds:undefined,stalk:p.baseTray?p:null,baseTray:null,...row}:p,phase=q.phase,due=row.due;
   const route=G.route(q);
   const phaseNames={select:'選葉',dry:'傷口穩定',tray:'放上苗盤',root:'等發根',rooted:route===1||q.stalk?'等出芽':'頂芽上盆',bud:'小苗上盆',stump:'觀察母樁',shoot:'等待側芽',choice:'留群或分開',divide:'選擇分株',splitdry:'側芽傷口',splittray:'側芽放盤',splitroot:'等待發根',splitready:'側芽上盆'};
   const label=phaseNames[phase]||'觀察';
   const type=phase.startsWith('split')?'🌱 側芽':row.trayIds?.[0]===90000000?'🌼 苞片':q.stalk?'🍃 母樁葉':['stump','shoot','choice','divide'].includes(phase)?'🪴 母樁':route===2?'🌿 分株':route===1?'🍃 葉插':'✂️ 頂芽';
   return {index,phase,due,label,type,n:row.trayIds?.length||row.batch||1}
  })
 }
 function remaining(deadline,t=now()){
  if(!deadline)return '可操作';
  const n=Math.max(0,Math.ceil((deadline-t)/1000));
  if(!n)return '可以刷新';
  return n>=3600?Math.floor(n/3600)+' 小時 '+Math.floor(n/60)%60+' 分':Math.floor(n/60)+' 分 '+two(n%60)+' 秒'
 }
 function trayPanel(){
  const q=current();if(!q)return;
  const list=trays(q);
  open(pretty(q)+' · 育苗',`<p class="trayCaption">每盤各自計時 · 切換不影響進度</p>${list.map(r=>`<button class="trayRow ${r.index?'':'here'}" data-a="chooseBatch" data-v="${q.id},${r.index}"><span>${r.type} ×${r.n}<small>${r.index?'':'目前 · '}${r.label}</small></span><strong>${r.due?'⏳':'✓'} ${remaining(r.due)}</strong></button>`).join('')}${q.waterDue?`<p class="trayCaption">💧 母株回乾另計 · ${remaining(q.waterDue)}</p>`:''}${slipLink(q)}${btn('close','回工作室')}`)
 }
 async function showBatch(id,index){
  const q=G.by(s,id);
  if(!q||!trays(q)[index]){shelf('nursery');return}
  patrolReturn=true;
  if(index){
   if(net){if(!await request({op:'act',id,action:'batch:'+index}))return}
   else if(!G.act(s,q,'batch:'+index))return
  }
  enter(id);
 }
 function job(q){
  if(q.offer)return null;
  if(q.tipped)return {rank:0,label:'🪴 扶正',act:'enter'};
  if(q.exam)return {rank:1,label:'🔎 '+clinicLabel(q),act:'clinic'};
  if(q.rot)return {rank:1,label:'🔎 看根團',act:'clinic'};
  if(G.unreadCut(q))return {rank:2,label:'✂️ 看切後異狀',act:'cutReason'};
  if(q.wet===2)return {rank:2,label:'💧 倒積水',act:'enter'};
  if(q.ivory==='bud'||q.ivory==='lost')return {rank:3,label:q.ivory==='bud'?'🤍 白化側芽':'🪴 整理觀察盤',act:'trait'};
  if(q.peck)return {rank:3,label:'🐦 防鳥',act:'enter'};
  if(['spent','retired'].includes(q.bloom))return {rank:4,label:q.bloom==='spent'?'🌱 花後側芽':'🪴 空盆',act:'flowers'};
  const batch=trays(q).find(r=>!r.due);
  if(batch)return {rank:5,label:'🌱 '+batch.label,act:'batch',batch:batch.index};
  if(q.phase==='idle'&&['bud','faded'].includes(q.bloom))return {rank:6,label:q.bloom==='bud'?'🌼 留花或摘花':'🥀 整理花梗',act:'flowers'};
  if(!G.finished(q)&&grassCount(q))return {rank:7,label:'🌱 拔草 ×'+grassCount(q),act:'weed'};
  if(q.soaked&&q.rainChoice!==q.rainId&&G.raining(s,q,now()))return {rank:8,label:'🌧 接雨或移盆',act:'sky'};
  if(q.phase!=='idle'||q.due||G.finished(q))return null;
  if(G.needsPot(q))return {rank:9,label:'🪴 換盆',act:'enter'};
  const light=G.light(s,q);
  if(light!=='fit'&&!(G.localPlan(s,q)&&G.weather(s,now()).kind>=2&&light==='dim'))return {rank:10,label:light==='hot'?'⛱ 遮陰':'💡 補光',act:'enter'};
  return null
 }
 let query='',patrolPage=0,patrolReturn=false;
 const attention=q=>Boolean(job(q));
 function patrolBadge(){
  const mark=$('top').querySelector('.journal[data-a="shelf"]');
  if(!mark)return;
  let n=0;
  for(const q of s.plants)if(attention(q)&&++n>99)break;
  if(n)mark.dataset.count=n>99?'99+':String(n);
  else delete mark.dataset.count
 }
 function patrolJump(id){
  const q=G.by(s,id);if(!q)return shelf(filter);
  holdShelf(id);
  if(net&&q.park)return arrangeGarden({op:'visitGarden',index:q.park[0]},()=>patrolJump(id));
  const item=filter==='grass'&&grassCount(q)?{act:'weed'}:filter==='health'&&G.caseKind(q)?{act:'clinic'}:filter==='cutlog'&&q.cutNotes?.length?{act:'cutReason'}:job(q);
  patrolReturn=true;
  if(item?.act==='batch')return showBatch(id,item.batch);
  if(item?.rank===10){patrolReturn=false;return sheet(id,'setup')}
  const openCan=!item&&net&&(!G.wateringReason(s,q,now())||G.canFinishPour(q)||q.dipAt!=null);
  enter(id);
  if(openCan)return openWater(q.dipAt!=null?'basin':'can');
  if(item?.act==='cutReason')cutPanel();
  if(item?.act==='trait')traitView(id);
  if(item?.act==='clinic')clinic(id);
  if(item?.act==='flowers')flowers();
  if(item?.act==='weed')beginGrass(id);
  if(item?.act==='sky'&&!net)sky()
 }
 // Grouped pots keep their specific warnings. A waiting observation should never hide a plant that can be helped now.
 function rackNeed(p){
  if(p.offer)return null;
  if(p.exam?.phase==='watch')return {rank:5,icon:'⌛',label:'隔離觀察中',clinic:true};
  if(p.exam||p.rot)return {rank:0,icon:'🔎',label:p.exam?clinicLabel(p):'檢查根團',clinic:true};
  if(p.tipped)return {rank:1,icon:'🪴',label:'扶正倒盆'};
  if(p.wet===2)return {rank:2,icon:'💧',label:'排掉積水'};
  if(p.peck)return {rank:3,icon:'🐦',label:'查看鳥害'};
  if(G.unreadCut(p))return {rank:4,icon:'✂️',label:'看砍頭結果',cut:true};
  return null
 }
 function rackNeeds(group){
  let first=null,urgent=0,watching=0;
  for(const q of group){
   const flag=rackNeed(q);if(!flag)continue;
   if(flag.rank===5)watching++;else urgent++;
   if(!first||first.flag.rank>flag.rank)first={flag,q}
  }
  return first?{...first,count:urgent||watching}:null
 }
 function zoneMarker(index,pots){
  const need=rackNeeds(pots);
  const label=need?`${need.count} 盆${need.flag.rank===5?'觀察中':'需要照護'}，`:'';
  return `<button class="quick${need?' zoneAlert':''}" data-a="zoneBadge" ${need?.flag.clinic?'data-care':''} data-v="${index}" data-anchor="${index}" aria-label="第 ${index+1} 區，${label}共 ${pots.length} 盆">${need?`<span>${need.flag.icon}${need.count}</span><small>${Wharf.icon('zones')}${pots.length}</small>`:`<small>${Wharf.icon('zones')}${pots.length}</small>`}</button>`
 }
 function rackCallout(pots){
  if(mode!=='home'||net)return '';
  const need=rackNeeds(pots);if(!need)return '';
  const {q,flag,count}=need,n=Math.floor(q.slot/G.N);
  return `<button class="rackCallout" data-a="rackCheck" data-v="${q.id}"><b>${flag.icon}</b><span>#${q.id}　${Math.floor(n/50)+1} 架 ${n%50+1} 號<small>${flag.label}</small></span>›</button>`
 }
 function rackCheck(id){
  const p=G.by(s,id);if(mode!=='home'||!p||p.offer||p.slot<0)return;
  const flag=rackNeed(p);enter(id);
  if(flag?.clinic){
   const part=G.caseKind(p);
   clinic(id,part==='root'?3:part==='heart'?2:part==='meal'||part==='shield'?1:0)
  }else if(flag?.cut)cutPanel()
 }
 function returnToRack(){
  const p=current();if(!p||p.slot<0||net)return;
  const n=p.slot;home();showRack(n%G.N,Math.floor(n/G.N/25))
 }
 function firstCarePage(index){
  const first=rackNeeds(G.zone(s,index));
  return first?Math.floor(first.q.slot/G.N/25):0
 }
 function portraitList(root=modal){
  const queue=[...root.querySelectorAll('[data-portrait]')];
  function renderNext(){
   if(!queue[0]?.isConnected||!modal.open)return;
   const el=queue.shift(),q=G.by(s,+el.dataset.portrait);
   if(q)el.style.backgroundImage=`url("${view.portrait(q)}")`;
   if(queue.length)requestAnimationFrame(renderNext)
  }
  renderNext()
 }
 function matchesQuery(q,search=query){
  const term=search.trim().toLowerCase();
  if(!term)return true;
  if(/^#?\d+$/.test(term))return q.id===Number(term.replace('#',''));
  const d=G.profile(q);
  return [d.name,d.latin,d.alias||'',...genusNames[genusOf(d)],fieldName(q),rackLabel(q),strain(q)].some(v=>String(v).toLowerCase().includes(term))||nickname(q).toLowerCase().includes(term)
 }
 function shelf(sort='all',page=0){
  if(!net&&!practice&&G.sync(s,now()))save();
  filter=sort;patrolOrigin=null;drawerTall=false;patrolReturn=false;
  const all=s.plants,per=24;
  const rows=all.filter(q=>matchesQuery(q)).map(q=>({q,task:job(q)}));
  const items=rows.filter(({q,task})=>sort==='all'||sort==='todo'&&task||sort==='held'&&q.keepSafe||sort==='nursery'&&q.phase!=='idle'||sort==='flowers'&&q.bloom&&q.bloom!=='trimmed'||sort==='grass'&&grassCount(q)||sort==='health'&&(G.caseKind(q)||q.arrivalAt||q.heartScar||q.peck)||sort==='cutlog'&&q.cutNotes?.length||sort==='weather'&&(q.rescued||q.tipped||G.cellOf(s,q)?.indoor||G.raining(s,q,now())));
  const deadline=q=>Math.min(...trays(q).map(r=>r.due||0),q.flowerAt||Infinity);
  if(sort==='grass')items.sort((a,b)=>G.grassReport(b.q)[2]-G.grassReport(a.q)[2]||grassCount(b.q)-grassCount(a.q));
  if(sort==='cutlog')items.sort((a,b)=>Number(G.unreadCut(b.q))-Number(G.unreadCut(a.q))||a.q.id-b.q.id);
  if(sort==='todo'||sort==='nursery'||sort==='health')items.sort((a,b)=>(a.task?.rank??100)-(b.task?.rank??100)||deadline(a.q)-deadline(b.q)||a.q.id-b.q.id);
  page=Math.max(0,Math.min(page,Math.ceil(items.length/per)-1));patrolPage=page;
  const count=rows.filter(x=>x.task).length;
  const tabs=[['all','全園'],['todo','待辦 '+count],['nursery','育苗'],['held','珍藏']];
  const chips=[['health','🔎 巡診'],['cutlog','✂️ 切口'],['flowers','🌼 花期'],['grass','🌱 雜草'],['weather','🌧 風雨']];
  const buttons=choices=>choices.map(([id,t])=>careButton('shelf',choices===chips?`<b>${t.split(' ')[0]}</b><span>${t.split(' ')[1]}</span>`:t,id,sort===id?'picked':'')).join('');
  const pager=items.length>per?`<div class="rackMenu">${rackBtn('shelfPage',page-1,'‹',page?'':'disabled')}<small>${page+1} / ${Math.ceil(items.length/per)} · ${items.length} 盆</small>${rackBtn('shelfPage',page+1,'›',(page+1)*per>=items.length?'disabled':'')}</div>`:'';
  const cards=items.slice(page*per,(page+1)*per).map(({q,task})=>folioCard(q,task,sort)).join('');
  open('巡園 · '+items.length+' 盆',`<div class="patrol"><div class="leafTabs">${buttons(tabs)}</div>
   <div class="searchGarden"><input id="potSearch" type="search" maxlength="36" placeholder="盆號、暱稱、學名、園區" aria-label="找盆栽">${careButton('potQuery',Wharf.icon('survey'),'','','aria-label="搜尋"')}${query?careButton('potQuery','×','reset','', 'aria-label="清除"'):''}</div>
   ${net?'':`<div class="leafTabs chipTabs">${buttons(chips)}</div>`}
   ${pager}<div class="specimens">${cards}</div>${cards?'':`<p>${query?'這個分類找不到符合的盆栽。':sort==='todo'?'這一輪沒有待辦。':'這裡目前沒有植株。'}</p>`}${pager}</div>`);
  modal.querySelector('.inside').classList.add('notebook');
  $('potSearch').value=query;portraitList();guardPanel()
 }
 function searchPots(reset=false){
  query=reset?'':$('potSearch').value.trim().slice(0,36);shelf(filter,0)
 }
 document.addEventListener('keydown',e=>{
  if(e.target.id==='potSearch'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();searchPots()}
 });

 // Keep the shelf, including the search and the exact visible row, when
 // checking several individuals. This lives in the tab, not in the room.
 let patrolOrigin=null,drawerGesture=null,drawerTall=false;
 const frameKey='gardenPlantPanel';
 function holdShelf(id){
  const root=modal.querySelector('.patrol');if(!modal.open||!root)return;
  patrolOrigin={ids:[...root.querySelectorAll('.potCard .spec')].map(el=>+el.dataset.v),id,
   top:modal.querySelector('.inside').scrollTop,filter,query,page:patrolPage};
 }
 function restoreShelf(){
  const old=patrolOrigin;if(!old)return shelf(filter,patrolPage);
  query=old.query;filter=old.filter;
  shelf(filter,old.page);
  const inside=modal.querySelector('.inside');
  inside.scrollTop=old.top;
  const target=inside.querySelector('.potCard .spec[data-v="'+old.id+'"]');
  if(target){
   target.focus({preventScroll:true});
   const rc=target.getBoundingClientRect(),ri=inside.getBoundingClientRect();
   if(rc.top>=ri.bottom-10||rc.bottom<=ri.top+10)target.scrollIntoView({block:'nearest'})
  }
 }
 function cardAdvice(q,task,sort){
  let label=state(q),go='看看它',mark='zoom',mood='rest';
  if(sort==='grass'&&grassCount(q))return ['雜草 '+grassCount(q)+' 株','去除草','sprout','act'];
  if(sort==='health'&&G.caseKind(q))return [q.exam?clinicLabel(q):'有異狀','去檢查','zoom','risk'];
  if(sort==='cutlog')return [cutCaptions[G.latestCut(q).step],'看切口','cut','act'];
  if(q.offer)return ['已上架','看攤位','journal','rest'];
  if(task){
   mood=task.rank<=2?'risk':'act';
   if(task.act==='clinic')go='去檢查';
   else if(task.act==='cutReason'){go='看切口';mark='cut';label='切口有變化'}
   else if(task.act==='batch'){
    const r=trays(q)[task.batch];mark='sprout';label=({bud:'已有新芽',rooted:'已發根',splitready:'側芽有根',tray:'傷口已穩定',splittray:'傷口已穩定',choice:'側芽展開'})[r.phase]||'育苗待照護';
    go=['bud','splitready'].includes(r.phase)?'去分盆':r.label
   }else if(q.wet===2&&!q.tipped){mark='can';go='去排水'}
   else if(task.rank===10){mark='journal';go=G.light(s,q)==='hot'?'去遮陰':'調整光線'}
   else if(task.act==='flowers'){go='看花期';mark='sprout'}
   else if(task.act==='trait')go='看芽點';
   else{go=task.label.replace(/^[^\p{Script=Han}]+/u,'').replace(/ ×\d+$/,'');mark=task.act==='weed'?'sprout':'plant'}
  }else if(q.dipAt!=null)return ['泡盆中','去提盆','can','risk'];
  else if(q.phase!=='idle'){label=trays(q)[0]?.label||'育苗中';go='看苗盤';mark='sprout'}
  else if(net&&G.canFinishPour(q))return ['表土微濕','繼續補水','can','drink'];
  else if(net&&!G.wateringReason(s,q,now()))return ['盆土已乾','去澆水','can','drink'];
  else if(q.slot<0&&!q.park)label='在花房';
  return [label,go,mark,mood]
 }
 function folioCard(q,task,sort){
  const [label,go,mark,mood]=cardAdvice(q,task,sort),sp=G.profile(q).name;
  const badge=G.traitName(q)||(q.heads>1?q.heads+' 頭':G.giant(q)?'展示':q.juvenile?'幼苗':'');
  const name=nickname(q)||sp,loc=nickname(q)?sp+' #'+q.id:fieldName(q)+' · #'+q.id;
  const grade=G.grade(q);
  return `<article class="potCard" data-health="${mood}">
   <button class="spec" data-a="sheet" data-v="${q.id}" aria-label="${name}，${loc}，${G.grades[grade]} ${badge}，${label}。查看詳情">
    <span class="preview" data-portrait="${q.id}">
     ${q.keepSafe?Wharf.icon('keep'):''}
     ${grade||badge?'<i class="potSeal">'+[grade?G.grades[grade]:'',badge].filter(Boolean).join(' · ')+'</i>':''}
    </span><strong>${name}</strong><small>${loc}</small></button>
   <button class="taskBtn" data-a="patrolJump" data-v="${q.id}" aria-label="${name}，${label}，${go}">
   <span>${label}</span><b>${Wharf.icon(mark)}${go} ${Wharf.icon('right')}</b></button></article>`
 }
 function plantControls(q,tab){
  const inList=patrolOrigin?.ids.includes(q.id),ids=inList?patrolOrigin.ids:s.plants.map(p=>p.id);
  const index=ids.indexOf(q.id);
  if(inList)patrolOrigin.id=q.id;
  const n=(to,label,arrow)=>`<button type="button" data-a="adjacentPlant" aria-label="${label}" data-v="${to},${tab}" ${to?'':'disabled'}>${Wharf.icon(arrow)}</button>`;
  return `<div class="drawerControl">${n(ids[index-1],'上一盆','left')}
    <button data-a="plantExpand" aria-expanded="${drawerTall}"><i></i><span>${fieldName(q)} · 第 ${index+1}／${ids.length} 盆</span></button>
    ${n(ids[index+1],'下一盆','right')}</div>`
 }
 function bedReturn(){
  if(patrolOrigin&&modal.classList.contains('plantDrawer'))return restoreShelf();
  dismiss()
 }
 function drawerClose(){
  drawerGesture=null;modal.classList.remove('plantDrawer','plantTall')
 }
 function toggleDrawer(full){
  drawerTall=full;modal.classList.toggle('plantTall',full);
  modal.querySelector('[data-a=plantExpand]')?.setAttribute('aria-expanded',String(full))
 }
 modal.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||!modal.classList.contains('plantDrawer')||busy)return;
  ignoreUntil=0;
  if(!e.target.closest('.drawerControl,.specHero'))return;
  drawerGesture={x:e.clientX,y:e.clientY,id:e.pointerId,grip:!!e.target.closest('[data-a=plantExpand]'),button:e.target.closest('.drawerControl button')}
 });
 modal.addEventListener('pointercancel',()=>drawerGesture=null);
 modal.addEventListener('pointerup',e=>{
  const g=drawerGesture;drawerGesture=null;
  if(!g||e.pointerId!==g.id||busy||!modal.classList.contains('plantDrawer'))return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(e.pointerType==='touch'&&g.button&&!g.button.disabled&&Math.hypot(dx,dy)<14&&document.elementFromPoint(e.clientX,e.clientY)?.closest('button')===g.button){
   handledTap=g.button;desk(g.button.dataset.a,g.button.dataset.v);return
  }
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25){
   ignoreUntil=performance.now()+220;
   const to=modal.querySelectorAll('[data-a=adjacentPlant]')[dx>0?0:1];
   if(to&&!to.disabled)desk('adjacentPlant',to.dataset.v)
  }else if(g.grip&&Math.abs(dy)>28){
   ignoreUntil=performance.now()+220;
   if(dy<0)toggleDrawer(true);else if(drawerTall)toggleDrawer(false);else bedReturn()
  }
 });
 modal.addEventListener('click',e=>{
  if(e.target!==modal||busy||!modal.classList.contains('plantDrawer'))return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)bedReturn()
 });
 modal.addEventListener('cancel',e=>{
  if(!net)return;
  if(busy||modal.classList.contains('plantDrawer')){e.preventDefault();if(!busy)bedReturn()}
 });
 function guardPanel(){
  if(!net||history.state?.[frameKey])return;
  try{history.pushState({[frameKey]:true},'',location.href)}catch{}
 }
 window.addEventListener('popstate',()=>{
  if(!net||!modal.open||history.state?.[frameKey])return;
  if(busy){guardPanel();return}
  bedReturn()
 });
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  drawerClose();
  if(!patrolReturn)patrolOrigin=null;
  if(history.state?.[frameKey])history.back()
 });
