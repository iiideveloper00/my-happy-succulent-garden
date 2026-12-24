 // A single work surface for the garden and the plant. Advanced operations stay
 // in the drawer and still use the same handlers and server checks.
 let later=false,seedDrag=null,folio=null;
 const showingSeed=()=>!practice&&mode==='home'&&!later&&G.firstSeedling(s)&&s.page===0;
 const dotsIcon=Wharf.icon('menu');
 const coinIcon=Wharf.coin;
 // Follow physical table order, then depth within each rack. Never cross gardens.
 function benchNeighbors(p){
  const list=s.plants.filter(q=>!q.park&&!q.offer&&(p.slot<0?q.slot<0:q.slot>=0))
   .sort((a,b)=>a.slot%G.N-b.slot%G.N||a.slot-b.slot||a.id-b.id);
  const at=list.findIndex(q=>q.id===p.id),count=list.length;
  if(count<2||at<0)return '';
  const arrow=(step,label)=>{
   const id=list[(at+step+count)%count].id;
   return `<button type="button" data-a="enter" data-v="${id}" aria-label="${label}，盆號 ${id}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${step<0?'M15 5L8 12L15 19':'M9 5L16 12L9 19'}"/></svg></button>`
  };
  return `<nav class="benchFlip" aria-label="${p.slot<0?'花房':'本園'}逐盆查看">${arrow(-1,'上一盆')}<span aria-live="polite">${at+1} / ${count}</span>${arrow(1,'下一盆')}</nav>`
 }
 function quietHeader(p){
  const top=$('top'),design=G.gardenDesign(s),waiting=showingSeed();
  const title=top.querySelector('.studioTitle')?.outerHTML,back=top.querySelector('[data-a=home]')?.outerHTML;
  if(!p&&mode!=='home'){
   const action=mode==='move'?'搬家':mode==='build'?'布置花園':'安置盆栽';
   top.innerHTML=`<div class="quietNav quietWork">${back}<b>${action}</b><span class="workBudget">${Wharf.cash(s.cash.toLocaleString('zh-TW'))}</span></div>`;
   return
  }
  const tabs=top.querySelector('.gardenTabs')?.outerHTML;
  const notice=!p&&!waiting&&(top.querySelector('.journal[data-count]')||top.querySelector('.questPin i'));
  const who=net?'我的花園':'新手村';
  const name=`<button class="isleTime" data-a="time" aria-label="${who} · ${design.name} · 花園時間"><b>${design.name}</b><small class="time"></small></button>`;
  const menu=`<button data-a="quietMenu" class="quietMore" aria-label="開啟選單">${dotsIcon}${notice?'<i></i>':''}</button>`;
  const clock='<button class="miniTime" data-a="time" aria-label="花園時鐘"><span class="time"></span></button>';
  const cash=`<button data-a="shop" class="coinPill" aria-label="商城 · ${s.cash} 金幣">${Wharf.cash(s.cash.toLocaleString('zh-TW'))}<span class="shopHint">商店</span></button>`;
  top.innerHTML=`<div class="quietNav ${p?'quietStudio':waiting?'quietArrival':'quietGarden'}" data-theme="${design.theme}">
    ${p?back+title+clock:(tabs||name)}${!p&&!waiting?cash:''}${menu}</div>`;
  if(p){
   top.querySelector('.studioTitle').classList.add('quietName');
   if(p.phase==='idle'&&!p.bloom&&!p.exam&&!p.tipped&&!p.peck&&!p.rot&&p.size<6){
    const days=G.ageDays(p,now()),species=G.profile(p);
    top.insertAdjacentHTML('beforeend',`<div class="deskTicket">${benchNeighbors(p)}<i>${species.latin||''}</i><small>第 ${days+1} 天</small></div>`)
   }
  }
 }
 function quietAction(a,v){
  if(a==='quietMenu'){quietMenu();return true}
  if(modal.open&&modal.querySelector('.foldMenu'))dismiss();
  if(a==='cameraWalk'&&mode==='home'&&!showingSeed()&&!practice){
   const areas=[];
   for(let i=0;i<s.land.length;i++){
    const group=G.zone(s,i),c=s.land[i];
    if(group.length||c.decor||c.base||c.plan)areas.push(i)
   }
   if(!areas.length){alertBox('先放一盆或布置桌面');return true}
   $('gardenGuide')?.remove();folio={areas,at:-1};mode='framing';clearTimeout(gestureTimer);stopVoice();
   A.classList.add('photograph');frameArea(-1);return true
  }
  if(mode==='framing'&&folio){
   if(a==='close')dismiss();
   if(a==='closeWalk'||a==='home')home();
   if(a==='pictureArea')frameArea(+v);
   if(a==='pictureAll')frameArea(-1);
   if(a==='pictureNext'){
    const list=folio.areas,i=folio.at<0?(+v>0?-1:0):list.indexOf(folio.at);
    frameArea(list[(list.length+i+Number(v))%list.length])
   }
   if(a==='pictureStill')takeStill();
   return true
  }
  if(a==='saveSeed'){later=true;home();return true}
  if(a==='placeSeed'){later=false;home();return true}
  if(a==='selectSeed'){
   const ring=A.querySelector('.seedAim');if(!ring)return true;
   const spots=A.querySelectorAll('.seedTarget'),n=[...spots].indexOf(ring);
   ring.classList.remove('seedAim');spots[(n+1)%spots.length]?.classList.add('seedAim');
   return true
  }
  return false
 }
 // Photography is a view of the current table. An area is a registered
 // position on this page, never a plant id or a request to move a pot.
 function areaCaption(i){
  const pots=G.zone(s,i),c=s.land[i],label=pots.length>1?pots.length+' 盆':pots[0]?pretty(pots[0]):c.decor?labels[paletteItems.indexOf(c.decor)]:c.base?G.grounds[c.base]:'架區';
  return '第 '+(i+1)+' 區 · '+label
 }
 function frameArea(index){
  if(index!==-1&&!folio.areas.includes(index))return;
  folio.at=index;
  const full=index<0,design=G.gardenDesign(s);
  const viewName=full?(s.fields.length?isles[s.page]:design.name):areaCaption(index);
  const controls=(a,key,t,v='')=>`<button data-a="${a}" data-v="${v}" aria-label="${t}">${Wharf.icon(key)}<span>${t}</span></button>`;
  $('top').innerHTML=`<nav class="photoBar">${controls('closeWalk','back','回園')}<strong>${viewName}</strong>${controls('pictureAll',full?'reset':'table',full?'回正':'全桌')}</nav>`;
  $('tools').innerHTML=`<div class="photoDock">${controls('pictureNext','left','上一區',-1)}
   <button data-a="pictureStill" aria-label="拍下眼前的花園">${Wharf.icon('album')}</button>
   ${controls('pictureNext','right','下一區',1)}</div>`;
  $('message').innerHTML=`<span class="photoHint">${full?'點一盆近看 · 雙指縮放':'左右環看 · 上下調視角'}</span>`;
  $('fx').innerHTML=$('side').innerHTML='';
  $('spots').classList.remove('closeTable');
  $('spots').innerHTML=full?folio.areas.map(i=>`<button class="spot photoSubject" data-a="pictureArea" data-v="${i}" aria-label="近看${areaCaption(i)}"></button>`).join(''):'';
  const c=s.land[index];
  view.tableLens(full?null:index,true,!full&&(G.zone(s,index).length>1||!!c.base||!!c.plan));
  view.garden(s)
 }
 function locatePicture(){
  const pts=view.targets();
  for(const button of $('spots').querySelectorAll('.photoSubject')){
   const pos=pts[Number(button.dataset.v)];
   if(!pos)continue;
   button.style.left=pos.x+'px';button.style.top=pos.y+'px';
   button.style.setProperty('--hit',Math.max(44,Math.min(82,A.clientWidth*.141*view.zoom()))+'px')
  }
 }
 function takeStill(){
  if(modal.open||!folio)return;
  const shot=view.still();if(!shot)return alertBox('這部裝置暫時無法產生相片');
  const place=folio.at<0?'全桌':'第'+(folio.at+1)+'區';
  printFrame(shot,'花園留影','多肉園-'+(s.page+1)+'-'+place+'.png',{full:folio.at<0})
 }
 function printFrame(shot,title,filename,options={}){
  const {id='',source=shot,layout=null,full=false}=options;
  const draft=options.draft||(layout?null:{crop:!full,time:Date.now()});
  open(title,`<figure class="picturePrint"><img alt="多肉園留影">
   ${letterKey('letterBegin',id?'編輯副本':layout?'調整題字':'題字排版')}
   ${localPrintTools(id)}
   <div class="printLinks"><a download>${Wharf.icon('setdown')}${layout?'下載成品':'下載原圖'}</a>${layout?'<button data-a="letterRaw">看原圖</button>':''}</div></figure>`);
  const fig=modal.querySelector('.picturePrint'),a=fig.querySelector('a');
  fig._print={shot,title,filename,id,source,layout,draft,full};
  fig.querySelector('img').src=a.href=shot;
  a.download=layout?filename.replace(/\.png$/, '')+'-題字.png':filename;
  if(layout)offerPrintShare(fig)
 }
 document.addEventListener('keydown',e=>{
  if(mode!=='framing'||!folio||modal.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){e.preventDefault();home()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();quietAction('pictureNext',e.key==='ArrowLeft'?-1:1)}
 });
 function quietMenu(){
  const p=current(),design=G.gardenDesign(s),seed=showingSeed(),ready=G.firstSeedling(s);
  const item=(a,label,icon,v='')=>`<button data-a="${a}" data-v="${v}"><span aria-hidden="true">${Wharf.menuSign(a,icon)}</span>${label}</button>`;
  const row=(...items)=>`<div class="foldRow">${items.join('')}</div>`;
  const scope=net?'本機存檔 · 10×':'新手村';
  const soundKey=item('sound','聲音','i:'+(sound.prefs.on?'sound':'mute'));
  const more=item('info','說明','i:book'),clock=item('time','花園時間','🕒');
  const basics=item('album','相簿','i:album'),book=item('atlas','圖鑑','i:book');
  let body='';
  if(seed){
   body=`<button class="seedLater" data-a="saveSeed">${I('plant')}先收進花房</button>`+row(soundKey,clock,more)
  }else if(!p){
   const offer=G.missionPage(s,now())?.ready,amount=s.plants.filter(q=>attention(q)).length;
   body=(net&&mode==='home'?'<button class="gardenIdeas" data-a="walkList">'+walkArt('dish')+'<b>花園小事</b><small>拍照 · 組盆 · 拔草</small> ›</button>':'')+(ready&&s.page===0?`<button class="seedLater" data-a="placeSeed">${I('leaf')}安置${G.profile(ready).name}</button>`:'')+
    row(item('quests','任務'+(offer?' · '+offer:''),'🎁'),item('shop','賣回商店','i:basket','sale'),book,
     item('shelf','巡園'+(amount?' · '+amount:''),'i:zoom','all'),item('yardAll','庭院來客','🐾'),basics,
     item('dna','育種分享','🧬'),item('sky','天氣','🌦️'),item('roof','換棚色','i:roof'))+
    row(item('cameraWalk','賞園','i:album'),item('zoom','放大','i:zoom'),item('reset','回正','i:reset'),soundKey,more)
  }else{
   const look=item('exhibit','賞株','i:zoom');
   body=row(item('sheet','看盆','i:pot',p.id),item('moveHere','移盆','i:move'),item('paint','換盆色','i:color'),
     item('family','親株小苗','i:plant'),item('dna','分享','🧬'),p.phase==='idle'&&!p.exam&&!p.rot&&!p.peck&&!G.finished(p)?item('gearBook','防護','🛡️',p.id):'',
     item('shop','商城',coinIcon),item('quests','任務','🎁'),basics,
     p.phase==='idle'&&!G.finished(p)?look:'',p.phase==='idle'&&!G.finished(p)?item('clinic','巡診','🔎',p.id):'',
     G.canFinishPour(p)?item('waterDesk','補水','i:can','can'):!G.wateringReason(s,p,now())?item('act','一鍵澆透','i:water','water'):G.canRewater(s,p,now())?item('waterDesk','再次澆水','i:can','again'):'')+
    row(soundKey,clock,more)
  }
  if(p&&!practice)body=benchNeighbors(p)+body;
  if(net)body+=coffeeEntry();
  const link='<a href="?welcome">回入口</a>';
  open(p?pretty(p):design.name,`<div class="foldMenu"><small>${scope}</small>${body}${net?'<div class="keepLine">'+btn('protection',Wharf.icon('journal')+'我的存檔')+btn('options','偏好設定')+'</div>':''}<nav>${link}<a href="?village">新手村</a></nav></div>`)
 }
 function seedTargets(){
  const open=s.land.map((cell,i)=>G.empty(s,i)?i:-1).filter(i=>i!==-1);
  const mark=open.includes(7)?7:open[0];
  $('spots').innerHTML=open.map(i=>`<button type="button" class="spot seedTarget${i===mark?' seedAim':''}" data-a="slot" data-v="${i}" data-slot="${i}" aria-label="放在第 ${i+1} 區"><i></i></button>`).join('');
 }
 function startSeed(){
  const p=G.firstSeedling(s);
  $('side').innerHTML='';$('fx').innerHTML='';$('message').innerHTML='';
  view.garden(s);wakeWeather();
  const name=G.profile(p).name;
  $('tools').innerHTML=`<div class="seedTray">
    <button data-a="selectSeed" aria-label="${name}幼苗，可拖往空地，也能直接點位置" class="seedPreview"><img alt="" draggable="false" src="${view.portrait(p)}"></button>
    <div class="seedTag"><small>幼苗 · ${G.profile(p).shape==='stones'?'看換葉':p.kind===2?'看側芽':'看葉形'}</small><b>${name}</b></div>
    <span>${Wharf.icon('setdown')}點空地放下</span></div>`;
  locate();save()
 }
 function settleSeed(i){
  const p=G.firstSeedling(s);
  if(!p||!G.empty(s,i)||i<0||i>=G.N||busy)return;
  const finish=()=>{sound.fx('settle');firstGuide();home();const item=A.querySelector('[data-slot="'+i+'"]');item?.classList.add('justPlanted');followGardenLink()};
  if(net)return arrangeGarden({op:'move',id:p.id,to:i},finish);
 }
 function dragPreview(e){
  if(!seedDrag||seedDrag.id!==e.pointerId)return;
  const d=seedDrag,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(Math.hypot(dx,dy)<7&&!d.active)return;
  if(!d.active){d.active=true;d.el.classList.add('carriedSeed')}
  d.el.style.transform='translate('+dx+'px,'+dy+'px)';
  const i=nearest(coords(e));
  for(const t of A.querySelectorAll('.seedTarget'))t.classList.toggle('seedAim',+t.dataset.slot===i);
  d.slot=i
 }
 function dropPreview(e){
  if(!seedDrag||seedDrag.id!==e.pointerId)return;
  const d=seedDrag;seedDrag=null;
  d.el.style.transform='';d.el.classList.remove('carriedSeed');
  if(d.active){
   ignoreUntil=performance.now()+300;
   if(e.type==='pointerup'&&d.slot>=0&&showingSeed())settleSeed(d.slot);
   else A.querySelector('[data-slot="7"]')?.classList.add('seedAim')
  }
 }
 A.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.seedPreview');
  if(!el||!showingSeed()||busy||seedDrag)return;
  el.setPointerCapture(e.pointerId);
  seedDrag={id:e.pointerId,el,x:e.clientX,y:e.clientY,slot:-1}
 });
 A.addEventListener('pointermove',dragPreview);
 A.addEventListener('pointerup',dropPreview);
 A.addEventListener('pointercancel',dropPreview);
