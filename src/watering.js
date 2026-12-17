 // One temporary station. Gestures record contact time per pot.
 // The model resolves each dose and the garden clock times an immersion.
 let wetDesk=null;
 const waterButton=(a,k,t,v='',cls='')=>`<button type="button" data-a="${a}" data-v="${v}" aria-label="${t}" class="${cls}">${k?Wharf.icon(k):''}<span>${t}</span></button>`;
 const waterPause=ms=>new Promise(resolve=>setTimeout(resolve,GardenDoor.reduced()?32:ms));
 const waterToolNames=['hose','basin','can'];
 function waterPlants(){
  return s.plants.filter(p=>!p.park&&!p.inTray&&p.slot>=0).sort((a,b)=>(a.slot%G.N-b.slot%G.N)||a.slot-b.slot)
 }
 function resumeBath(){
  if(practice||wetDesk)return false;
  const p=s.plants.find(q=>q.dipAt!=null);
  if(!p)return false;
  openWater('basin');return !!wetDesk
 }
 const waterWords={light:'微濕',deep:'適量',heavy:'偏濕',pool:'積水'};
 const waterSigns={light:'◔ ',deep:'✓ ',heavy:'≈ ',pool:'! '};
 const waterShort=(band,n,w)=>w.digits?n+' 格 · '+waterWords[band]:waterSigns[band]+waterWords[band];
 function wetFeedback(w,band,id){
  if(w.sensed===id+band)return;
  const old=w.sensed;w.sensed=id+band;
  if(old&&band==='deep'){D.vibrate(16);sound.fx('settle')}
  if(band==='pool')D.vibrate([40,60,40])
 }
 const flowStep=()=>Math.max(0,performance.now());
 const flowSpan=(hold,id,t=flowStep())=>Math.min(60000,Math.max(0,Math.round((hold.times?.get(id)||0)+(hold.current===id?t-hold.since:0))));
 function changeFlow(hold,id){
  if(hold.current===id)return;
  const t=flowStep();
  if(hold.current)hold.times.set(hold.current,flowSpan(hold,hold.current,t));
  hold.current=id;hold.since=t
 }
 function stopMeasure(w){
  if(!w)return;
  clearTimeout(w.measure);w.measure=0;sound.flow(0);
  const bar=$('wetScale');if(bar)bar.hidden=true;
  w.rig?.flow(false)
 }
 function measure(w,p,ms,amount){
  const bar=$('wetScale');if(!bar||!p)return;
  const t=now(),kind=w.tool;
  if(p.liftAt&&w.stage==='bath')ms=Math.min(ms,p.liftAt-p.dipAt);
  const units=amount??G.pourPlan(p,kind,ms,w.topDue?G.retained(p,t):0).amount;
  const band=G.waterBand(p,units),max=G.poolLimit(p);
  const label=waterShort(band,units,w);w.measurement={id:p.id,ms,units};
  const seconds=ms<60000?(ms/1000).toFixed(1)+' 秒':Math.floor(ms/60000)+':'+String(Math.floor(ms/1000%60)).padStart(2,'0');
  const note=(w.stage==='bath'||w.stage==='can'||!w.focus?seconds+'  ·  ':'')+label;
  if($('wetNote').textContent!==note)$('wetNote').textContent=note;
  bar.hidden=false;bar.dataset.band=band;bar.style.setProperty('--level',units/2+'%');
  bar.style.setProperty('--pool',max/2+'%');bar.setAttribute('aria-valuenow',String(units));bar.setAttribute('aria-valuetext',label);
  if(w.stage==='bath'||w.drag||w.keyTouch||w.keyHold)wetFeedback(w,band,p.id);
  if(w.stage==='bath'){
   const auto=p.liftAt!=null,seconds=Math.max(0,Math.ceil(((p.liftAt||p.dipAt+G.dipLimit(p))-t)/1000));
   let hint=band==='light'?'盆底吸水中':band==='deep'?'已濕透 · 可提起':'水分偏多 · 先提起';
   if(auto)hint=seconds?'自動提盆倒數 '+seconds+' 秒 · 可提前提起':'正在核對自動提盆';
   else if(band==='pool')hint='積水 · 提起後排水，久濕可能爛根';
   else hint=seconds+' 秒後積水 · '+(band==='light'?'吸水中':'請提起');
   if(auto)$('wetNote').textContent=(w.digits?units+' 格 · ':'')+(units<G.waterTarget?'◔ 吸水中':'✓ 適量');
   if($('wetHint')?.textContent!==hint)waterMessage(hint)
  }
 }
 function followMeasure(w){
  if(w.measure)return;
  const pulse=()=>{
   w.measure=0;
   if(wetDesk!==w||w.pending||!$('wetScale'))return;
   const hold=w.drag||w.keyTouch||w.keyHold,id=w.stage==='bath'?w.focus:hold?.current;
   if(id){
    const q=G.by(s,id);if(!q)return;
    const ms=w.stage==='bath'?Math.max(0,now()-q.dipAt):flowSpan(hold,id);
    measure(w,q,ms);
    if(w.stage!=='bath'&&ms>95&&ms<60000)sound.flow((w.tool==='hose'?.61:.34)*Math.min(1,.43+ms/700));
    else sound.flow(0);
    if(!w.focus){
     const hit=$('spots').querySelector('[data-water-id="'+id+'"]');
     if(hit){
      hit.dataset.amount=$('wetScale').getAttribute('aria-valuenow');
      hit.dataset.band=$('wetScale').dataset.band;hit.dataset.waterword=waterShort(hit.dataset.band,hit.dataset.amount,w)
     }
    }
   }
   if(!id)sound.flow(0);
   if(w.stage==='bath'||hold?.times)w.measure=setTimeout(pulse,80)
  };
  pulse()
 }
 function openWater(start){
  if(!net||practice||busy||picking||wetDesk)return;
  const single=mode==='bench'&&current();

  const immersed=s.plants.find(q=>q.dipAt!=null);
  if(immersed)start='basin';
  const again=start==='again';
  if(again){
   if(!G.canRewater(s,single,now())){dismiss();work();alertBox('盆況已改變，請再看一次');return}
   start='can'
  }
  const rack=start==='rack';
  const ids=waterPlants().filter(q=>!rack||q.slot%G.N===zoneId&&Math.floor(q.slot/G.N/50)===Math.floor(rackPage/2)).map(q=>q.id);
  if(!ids.length){alertBox('先在桌上放一盆多肉');return}
  const id=immersed?.id||single?.id||0;
  if(id&&!ids.includes(id)){alertBox('先把這盆移到桌上');return}
  wetDesk={ids,assist:D.prefs.automatic!==false,digits:D.prefs.amount===true,scope:rack?`${zoneId+1} 區 · 第 ${1+Math.floor(rackPage/2)} 架`:'澆水台',
   from:immersed?s.focus===id?id:0:id,rack:rack?[zoneId,rackPage]:null,tool:waterToolNames.includes(start)?start:'hose',page:id?Math.floor(ids.indexOf(id)/9):0,
   visible:[],focus:null,done:new Set(),pending:false,rig:null,stage:'table',drag:null,
   hour:net?0:Math.floor((now()-s.epoch)/360000),
   layout:net?s.plants.map(q=>[q.id,q.slot,q.origin,q.park?.[0]]):null,garden:s.page};
  stopVoice();clearTimeout(gestureTimer);dismiss();mode='pouring';
  A.classList.add('watering');A.classList.remove('building','workshop');
  $('spots').classList.remove('closeTable','tagsFolded');$('side').innerHTML=$('fx').innerHTML='';
  drawWater(start==='basin'||start==='can'?id:0,again)
 }
 function releaseWater(){
  const old=wetDesk;if(!old)return;
  old.stop=true;endWaterTouch(true);stopMeasure(old);wetDesk=null;
  A.classList.remove('watering','wateringBusy');delete A.dataset.waterTool;delete A.dataset.waterState;
  $('spots').classList.remove('wetTargets');$('message').classList.remove('wetReply')
 }
 function leaveWater(force=false,inspect=0){
  const w=wetDesk;if(!w)return;
  if(w.pending){w.stop=true;waterMessage('正在收水…');return}
  if(w.stage==='bath')return liftFromBath(()=>leaveWater(force,inspect));
  if(!force&&w.focus&&!w.from)return drawWater();
  releaseWater();

  const id=inspect||w.from;
  if(id&&G.by(s,id)){s.focus=id;work();return}
  home();if(w.rack)showRack(...w.rack)
 }
 // When an open table crosses a drying deadline or the weather changes, use
 // the same clock and authoritative state as the garden. Never start watering
 // just because a pot has become dry since the player first touched it.
 function updateWateringClock(w){
  if(w!==wetDesk)return;
  if(net&&(w.garden!==s.page||w.layout.length!==s.plants.length||
   w.layout.some(([id,slot,origin,page])=>{const q=G.by(s,id);return !q||q.slot!==slot||q.origin!==origin||q.park?.[0]!==page}))){
   releaseWater();home();alertBox('盆架已調整，請重新選盆');return
  }
  for(const id of w.done)if(!G.by(s,id)?.wet)w.done.delete(id);
  if(!w.focus){drawWater();return}
  const q=G.by(s,w.focus);
  if(!q){releaseWater();home();return}
  if(q.dipAt!=null){
   if(w.stage!=='bath'){w.tool='basin';drawWater(q.id)}
   return
  }
  const why=G.wateringReason(s,q,now());
  if(w.stage==='bath'&&q.wet&&q.dose?.method==='basin'&&!q.floodDue){
   stopMeasure(w);w.rig.soak(false);w.rig.refresh(livePlant(q));w.stage='drained';
   w.done.add(q.id);$('spots').querySelector('.wetLift')?.remove();waterControls();waterMessage('已自動提盆 · 等介質回乾');return
  }
  if(w.stage==='bath'||(['wet','drained'].includes(w.stage)&&!q.wet)){
   drawWater();
   if(why)waterRefused(q,q.rot?'根部異常':why);else waterMessage(G.profile(q).name+' · 已回乾');
   return
  }
  if(['lift','can'].includes(w.stage)&&((why&&!w.topDue)||(w.topDue&&!samePour(w,q,now())))){
   drawWater();waterRefused(q,why||'盆況已改變');return
  }
  w.rig?.refresh(livePlant(q));waterControls()
 }
 function waterNext(w){
  const i=w.ids.indexOf(w.focus);
  for(let step=1;step<=(i<0?w.ids.length:w.ids.length-1);step++){
   const id=w.ids[(i+step)%w.ids.length];
   if(!G.wateringReason(s,G.by(s,id),now()))return id
  }
  return 0
 }
 function waterMessage(text){
  if($('wetHint')&&$('wetHint').textContent!==text)$('wetHint').textContent=text
 }
 function waterCaption(){
  const w=wetDesk;
  if(!w)return;
  const q=w.focus&&G.by(s,w.focus),n=Math.ceil(w.ids.length/9);
  const ready=w.visible.filter(id=>!G.wateringReason(s,G.by(s,id),now())).length;
  const label=q?pretty(q):w.scope;
  $('wetName').textContent=label;
  $('wetNote').textContent=q?`${G.shells[q.shell||0]} · ${G.media[q.mix||0]}介質`:
    `${n>1?`${w.page+1} / ${n}　`:''}本頁乾盆 ${ready}　已澆 ${w.done.size}`;
  if(!q){
   const info=ready===0?'這頁沒有乾盆':w.tool==='hose'?'按住出水 · 滑向下一盆':
    w.tool==='basin'?'選一盆泡水':'選一盆沿邊澆水';
   waterMessage(info)
  }
 }
 function waterMark(){
  const w=wetDesk;if(!w||w.focus)return;
  for(const el of $('spots').querySelectorAll('[data-water-id]')){
   const id=+el.dataset.waterId,q=G.by(s,id);if(!q)continue;
   const why=G.wateringReason(s,q,now());
   if(!q.wet)w.done.delete(id);
   const state=q.wet===2?'wait':w.done.has(id)?'done':!why?'dry':q.wet===1?'wet':'wait';
   if(el.dataset.moist&&state!==el.dataset.moist&&el.dataset.moist!=='running')w.rig?.refresh(livePlant(q));
   el.dataset.moist=state;
   if(q.dose)el.dataset.amount=q.dose.amount;else delete el.dataset.amount;
   el.dataset.band=q.floodDue?'pool':q.dose?G.waterBand(q,q.dose.amount):'';
   if(q.dose)el.dataset.waterword=waterShort(el.dataset.band,q.dose.amount,w);else delete el.dataset.waterword;
   el.setAttribute('aria-label',`${pretty(q)} · ${G.canFinishPour(q)?'微濕，可補水':why||'乾盆'}${q.dose?' · '+q.dose.amount+' 格':''}`);
   const icon=state==='done'?'M5 13L10 18L20 6':state==='dry'?'M12 3C9 8 5 11 6 15A6 6 0 0 0 18 15C19 11 15 8 12 3ZM9 15Q9 17 11 18':
    state==='wet'?'M3 9Q5 7 8 9T13 9T18 9T22 9M3 15Q5 13 8 15T13 15T18 15T22 15':'M7 6V18M17 6V18';
   el.innerHTML=`<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg></i>`
  }
  waterCaption()
 }
 function waterControls(){
  const w=wetDesk;if(!w)return;
  const p=w.focus&&G.by(s,w.focus),n=Math.ceil(w.ids.length/9),isDip=w.tool==='basin';
  A.dataset.waterTool=w.tool;A.dataset.waterState=w.stage;
  const headIcon=(a,icon,label)=>waterButton(a,icon,label,'','wetTopKey');
  $('top').innerHTML=`<div class="wetNav">${headIcon('waterBack','back',p&&!w.from?'回水台':w.from?'回單盆':w.rack?'回盆架':'回花園')}
   <div><button data-a="waterMeter" aria-label="切換水量格數" aria-pressed="${w.digits}"><strong id="wetName"></strong><small id="wetNote"></small></button><div id="wetScale" hidden role="meter" aria-label="遊戲水量" aria-valuemin="0" aria-valuemax="200"><i></i></div></div>${p?headIcon('waterSee','pot','工作室'):headIcon('waterGuide','info','澆法')}</div>`;
  $('tools').innerHTML='<div class="wetTools">'+waterToolNames.map(v=>`<button type="button" data-a="waterMode" data-v="${v}" aria-pressed="${v===w.tool}">${Wharf.icon(v)}<span>${G.waterTools[v]}</span></button>`).join('')+'</div>';
  const action=(name,icon,txt)=>waterButton(name,icon,txt,'','wetCommit');
  const step=(v,label)=>waterButton('waterPage',v<0?'left':'right',label,v,'wetPager');
  let middle='';
  if(!p)middle=`${n>1?step(-1,'上一頁'):''}<output id="wetHint" aria-live="polite"></output>${n>1?step(1,'下一頁'):''}`;
  else{
   const next=waterNext(w),back=waterButton('waterGrid','zones','選盆','','wetChange');
   const done=['drained','wet'].includes(w.stage);
   const pool=!!p.floodDue,canAdd=G.canFinishPour(p),d=p.dose;
   const help=done?(pool?'先排水 · 久濕可能爛根':canAdd?'表土微濕':d?.amount>100?'盆土偏濕 · 先等回乾':'等待盆土回乾'):isDip?
    w.stage==='lift'?w.assist?'適量時自動提盆':'手動提盆 · 離線仍會吸水':'盆底吸水中':w.again?'盆底仍濕 · 建議先放回':w.topDue?'按住補水 · 鬆手就停':'按住盆緣或下方水壺';
   const advance=next?action('waterNext','right','下一盆'):action('waterFinish','setdown','放回');
   const main=done?(pool?action('waterDrain','drain','立即排水'):canAdd?waterButton('waterBoost','can','補水',p.id,'wetChange')+advance:advance):isDip?
    w.stage==='lift'?action('waterLower','down','放入淺盤'):action('waterRaise','up','提起瀝水'):
    w.again?waterButton('waterFine','can','再澆','','wetRisk')+advance:
    action('waterFine','can',w.topDue?'按住補水':'按住澆水');
   const assist=isDip&&w.stage==='lift'?'<button data-a="waterAssist" aria-pressed="'+w.assist+'">'+(w.assist?'✓ 自動提盆':'手動提盆')+'</button>':'';
   middle=`<output id="wetHint" aria-live="polite">${help}</output><div class="waterOperation">${assist||back}${main}</div>`
  }
  $('message').classList.add('wetReply');$('message').innerHTML=`<div class="wetWords ${p?'closeWater':''}">${middle}</div>`;
  waterCaption();
  if(w.stage==='bath')followMeasure(w);
  else if(p?.dose&&['wet','drained'].includes(w.stage))measure(w,p,p.dose.ms,p.dose.amount);
  else if(p&&w.topDue)measure(w,p,0,G.retained(p,now()))
 }
 function samePour(w,q,t){
  return q&&w.topDue===q.due&&t<q.due&&(w.again?G.canRewater(s,q,t):G.canFinishPour(q))
 }
 function drawWater(id=0,again=false){
  const w=wetDesk;if(!w)return;
  endWaterTouch(true);stopMeasure(w);w.keyTouch=w.keyHold=null;
  if(id)w.page=Math.floor(w.ids.indexOf(id)/9);
  w.focus=id||0;w.rig=null;w.stage=id?(w.tool==='basin'?'lift':'can'):'table';
  const currentPot=id&&G.by(s,id);
  if(currentPot?.dipAt!=null)w.stage='bath';
  w.again=again;
  w.topDue=w.stage==='can'&&(again||G.canFinishPour(currentPot))?currentPot.due:0;
  w.visible=id?[id]:w.ids.slice(w.page*9,w.page*9+9);
  const pots=w.visible.map(id=>G.by(s,id)).filter(Boolean);
  if(!pots.length)return leaveWater(true);
  waterControls();const box=$('spots');box.classList.add('wetTargets');
  if(!id){
   box.innerHTML=w.visible.map(k=>`<button type="button" class="wetPot" data-a="waterTarget" data-v="${k}" data-water-id="${k}"></button>`).join('');
   waterMark()
  }else if(w.tool==='basin'){
   box.innerHTML=`<button type="button" class="wetLift" data-a="waterTouch" aria-label="${w.stage==='bath'?'提起瀝水':'放入淺盤'}"><i>${w.stage==='bath'?'↑':'↓'}</i></button>`
  }else{
   box.innerHTML=`<button type="button" data-a="waterFine" class="wetAim" aria-label="沿盆緣澆水"><svg aria-hidden="true" viewBox="-60 -8 120 67"><path d="M-52 3C-47 61 47 61 52 3"/><circle cx="0" cy="46" r="3"/></svg></button><i class="wetGlint"></i>`
  }
  w.rig=view.waterStage(pots.map(q=>livePlant(q)),w.tool,!!id);
  if(w.stage==='bath')w.rig.raise(1);
  locateWater()
 }
 function locateWater(){
  const w=wetDesk;if(!w?.rig)return;
  const pts=w.rig.hits();w.points=pts;
  if(!w.focus){
   if(w.fixed===w.rig&&w.dim===A.clientWidth+'_'+A.clientHeight)return;
   w.fixed=w.rig;w.dim=A.clientWidth+'_'+A.clientHeight;
   for(const p of pts){
    const el=$('spots').querySelector(`[data-water-id="${p.id}"]`);
    if(!el)continue;
    Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',height:p.w+'px'})
   }
   return
  }
  const pt=pts[0];if(!pt)return;
  const box=$('spots'),drag=box.querySelector('.wetLift'),aim=box.querySelector('.wetAim'),glint=box.querySelector('.wetGlint');
  if(drag)Object.assign(drag.style,{left:pt.x+'px',top:pt.y+'px',width:pt.w+'px',height:Math.max(pt.w,78)+'px'});
  if(aim){
   const r=pt.reach;
   Object.assign(aim.style,{left:(pt.x-1.24*r)+'px',top:(pt.y-.045*r)+'px',width:2.48*r+'px',height:Math.max(44,1.16*r)+'px'});
   Object.assign(glint.style,{left:pt.tip.x+'px',top:pt.tip.y+'px'})
  }
 }
 function showWaterGuide(){
  const w=wetDesk,rows=w.visible.map(id=>G.by(s,id)).filter(Boolean);
  const recent=rows.flatMap(q=>{const line=[...q.log].reverse().find(a=>/^(花灑|細嘴壺|泡盆|及時排除|未及排水|久積水)/.test(a));return line?[[q,line]]:[]});
  open('澆水台',`<div class="waterGuide plantFolio">
   <div>${Wharf.icon('hose')}<strong>花灑</strong><span>按住，滑到下一盆</span></div>
   <div>${Wharf.icon('basin')}<strong>泡盆</strong><span>放下吸水，提起瀝乾</span></div>
   <div>${Wharf.icon('can')}<strong>細嘴壺</strong><span>按住盆邊，放開停水</span></div>
   <details class="folioAside"><summary>${Wharf.icon('water')}水量怎麼看</summary>
    <p>點上方盆名可切換遊戲格數。◔ 微濕可補水，✓ 適量先停，≈ 偏濕等回乾，! 積水先排水。金線間是 70 到 100 格。</p>
    <p>花灑按每盆停留時間算，移開暫停。泡盆預設適量時自動提起，也可以提早拿起。若改手動，斷線或關閉後仍會吸水，久濕可能爛根。</p>
    <p>花灑略過濕盆。表土微濕可補水。想再澆一次，從單盆選單拿細嘴壺。遊戲刻度不代表現實用量。</p>
    <a rel="noopener" target="_blank" href="https://kmweb.moa.gov.tw/ws.php?id=18">農業部 · 多肉植物給水</a>
    <a rel="noopener" target="_blank" href="https://ext.vt.edu/content/pubs_ext_vt_edu/en/SPES/spes-804.html">維吉尼亞理工 · 盆底吸水</a>
    <a rel="noopener" target="_blank" href="https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors">愛荷華州立大學 · 排水與根腐</a>
   </details>
   ${recent.length?`<details class="folioAside"><summary>${Wharf.icon('journal')}本頁澆水紀錄</summary>
    <dl>${recent.map(([q,line])=>`<dt>${tag(q)}</dt><dd>${line}</dd>`).join('')}</dl>
   </details>`:''}</div>`)
 }
 function waterRefused(q,reason){
  if(!wetDesk)return;
  waterMessage((q?G.profile(q).name+' · ':'')+reason);
  if(!wetDesk.focus&&q){
   const box=$('wetHint');
   box.innerHTML='';
   const button=document.createElement('button');button.type='button';
    button.dataset.v=q.id;
    if(q.floodDue){button.dataset.a='waterDrain';button.textContent='積水 · 立即排水 ›'}
    else if(G.canFinishPour(q)){button.dataset.a='waterBoost';button.textContent=waterShort('light',q.dose.amount,wetDesk)+' · 補水 ›'}
    else{button.dataset.a='waterVisit';button.textContent=reason+'　看盆 ›'}
    box.append(button)
  }
 }
 async function applyWater(ids,times=new Map()){
  const w=wetDesk;if(!w||w.pending||!ids.length||busy)return;
  const method=w.tool,distinct=[...new Set(ids)].filter(id=>w.visible.includes(id));
  if(!distinct.length)return;
  w.pending=true;w.stop=false;A.classList.add('wateringBusy');
  let completed=0,skipped=0,why='',recent=null,firstPool=null;
  try{
   for(const id of distinct){
    if(w!==wetDesk||w.stop||document.hidden)break;
    const t=now();

    const q=G.by(s,id),add=w.topDue&&w.focus===id&&method==='can';
    why=add?samePour(w,q,t)?'':'盆況已改變':G.wateringReason(s,q,t);
    if(why||!q){skipped++;continue}
    const ms=times.get(id)||0;
    const action=method==='basin'?(w.assist?'irrigate:basin:auto':'irrigate:basin:in'):`irrigate:${method}:ms:${ms}`+(add?`:${w.again?'again':'add'}:${w.topDue}`:'');
    const duration=method==='can'?420:distinct.length>1?285:450;
    const plantName=G.profile(q).name;
    waterMessage(`${plantName} · 確認盆況`);
    if(!await waterCommit(w,id,action))return
    const currentPot=G.by(s,id);
    if(!currentPot||!currentPot.wet){w.stop=true;why='盆況已改變，請重新整理';break}
    completed++;recent=currentPot;
    if(method==='basin'){
     w.rig.soak(true);break
    }
    w.done.add(id);if(currentPot.floodDue&&!firstPool)firstPool=currentPot;
    w.rig.sprinkle(id,duration,ms>220);
    waterMessage(plantName+' · '+(distinct.length>1?`${completed} / ${distinct.length}`:'收水'))
    if(!w.lastSound||performance.now()-w.lastSound>860){sound.fx('water',ms>220?.30:method==='can'?.53:.72);w.lastSound=performance.now()}
    const hit=$('spots').querySelector(`[data-water-id="${id}"]`);
    if(hit)hit.dataset.moist='running';
    await waterPause(duration*.42);if(w!==wetDesk)return;
    w.rig.refresh(livePlant(currentPot));
    if(hit)hit.dataset.moist='done';
    await waterPause(duration*.58);if(w!==wetDesk)return
   }
  }finally{
   if(w===wetDesk){w.pending=false;A.classList.remove('wateringBusy')}
  }
  if(w!==wetDesk)return;
  if(w.focus&&completed){
   w.stage=method==='basin'?'bath':'wet';w.topDue=0;w.again=false;waterControls();
   if(w.stop){leaveWater(true);return}
   const el=$('spots').querySelector('.wetLift');
   if(el){el.setAttribute('aria-label','提起瀝水');el.querySelector('i').textContent='↑'}
   return
  }
  if(w.stop){leaveWater(true);return}
  if(w.focus&&!completed&&why)drawWater();
  if(!w.focus){waterMark();$('spots').querySelectorAll('.markedForWater').forEach(x=>x.classList.remove('markedForWater'))}
  if(firstPool)waterRefused(firstPool,'積水');
  else if(completed===1&&G.canFinishPour(recent))waterRefused(recent,'表土微濕');
  else if(completed)waterMessage(completed===1&&recent.dose?waterShort(G.waterBand(recent,recent.dose.amount),recent.dose.amount,w):`已澆 ${completed} 盆`+(skipped?` · 略過 ${skipped} 盆`:''));
  else if(distinct.length===1)waterRefused(G.by(s,distinct[0]),why||'先看盆土');
  else waterMessage('已略過濕盆和待處理的盆栽')
 }
 async function waterCommit(w,id,action){
  // A dropped response can still mean a committed dose. Reconnect by
  // reading the room. Never duplicate the command or resolve it locally.
  if(!net||!await request({op:'act',id,action})){
   releaseWater();s.focus=0;mode='home';makeHome();return false
  }
  if(w!==wetDesk)return false;
  s.focus=w.from||0;return true
 }
 async function drainWater(id){
  const w=wetDesk;if(!w||w.pending||!w.visible.includes(id)||!G.by(s,id)?.floodDue)return;
  w.pending=true;A.classList.add('wateringBusy');
  const ok=await waterCommit(w,id,'drain');
  if(w!==wetDesk)return;
  w.pending=false;A.classList.remove('wateringBusy');
  if(w.stop)return leaveWater(true);
  if(!ok)return updateWateringClock(w);
  w.rig.refresh(livePlant(G.by(s,id)));
  if(w.focus){w.stage='drained';waterControls()}else waterMark();
  sound.fx('water');
  const next=w.visible.map(i=>G.by(s,i)).find(q=>q?.floodDue);
  if(next&&!w.focus)return waterRefused(next,'積水');
  waterMessage('已排水 · 等盆土回乾')
 }
 async function liftFromBath(after){
  const w=wetDesk;if(!w||w.stage!=='bath'||w.pending)return;
  w.pending=true;stopMeasure(w);A.classList.add('wateringBusy');A.dataset.waterState='draining';
  waterMessage('提起瀝水');
  w.rig.soak(false);
  const ok=await waterCommit(w,w.focus,'irrigate:basin:out');
  if(w!==wetDesk)return;
  const p=G.by(s,w.focus);
  if(!ok||!p||p.dipAt!=null){
   w.pending=false;A.classList.remove('wateringBusy');
   if(p?.dipAt!=null)return drawWater(p.id);
   if(after){w.stage='drained';after()}else updateWateringClock(w);
   return
  }
  if(p.wet)w.done.add(p.id);
  w.rig.refresh(livePlant(p));
  if(p.dose)measure(w,p,p.dose.ms,p.dose.amount);
  sound.fx('water');await waterPause(after?220:1320);
  if(w!==wetDesk)return;
  w.pending=false;A.classList.remove('wateringBusy');w.stage='drained';
  if(w.stop)leaveWater(true);else if(after)after();else waterControls()
 }
 function selectWaterPot(id){
  const w=wetDesk;if(!w||!w.visible.includes(id)||w.pending)return;
  const p=G.by(s,id);if(!p)return;
  const why=G.wateringReason(s,p,now());if(why)return waterRefused(p,why);
  if(w.tool==='hose')return applyWater([id]);
  drawWater(id)
 }
 function waterAction(a,v){
  const w=wetDesk;if(!w)return;
  if(a==='waterBack')return leaveWater();
  if(w.pending)return;
  if(a==='waterAssist'&&w.stage==='lift'){
   w.assist=!w.assist;waterControls();return
  }
  if(a==='waterMeter'){
   w.digits=!w.digits;D.prefs.amount=w.digits;D.store('garden.interface.v3',JSON.stringify(D.prefs));
   if(!w.focus)waterMark();
   waterControls();
   if(!w.measurement&&!w.focus)waterMessage(w.digits?'顯示遊戲格數':'顯示水分狀態');
   return
  }
  if(w.stage==='bath'&&['waterSee','waterGrid','waterFinish','waterMode'].includes(a)){
   if(a==='waterMode'&&w.tool===v)return;
   return liftFromBath(()=>waterAction(a,v))
  }
  if(a==='waterDrain')return drainWater(+v||w.focus);
  if(a==='waterBoost'){
   const id=+v||w.focus;
   if(!w.visible.includes(id)||!G.canFinishPour(G.by(s,id)))return;
   w.tool='can';return drawWater(id)
  }
  if(a==='waterGuide')return showWaterGuide();
  if(a==='waterVisit'&&w.visible.includes(+v))return leaveWater(true,+v);
  if(a==='waterSee'&&w.focus)return leaveWater(true,w.focus);
  if(a==='waterGrid'){w.from=0;return drawWater()}
  if(a==='waterFinish')return leaveWater(true);
  if(a==='waterNext'&&w.focus){
   const id=waterNext(w);if(!id)return leaveWater(true);
   if(w.from)w.from=id;return drawWater(id)
  }
  if(a==='waterPage'&&!w.focus){
   const n=Math.ceil(w.ids.length/9);
   w.page=(w.page+(+v===1?1:-1)+n)%n;return drawWater()
  }
  if(a==='waterMode'&&waterToolNames.includes(v)){
   if(w.tool===v)return;
   const id=w.focus&&v!=='hose'&&!G.wateringReason(s,G.by(s,w.focus),now())?w.focus:0;
   w.tool=v;return drawWater(id)
  }
  if(a==='waterTarget'&&!w.focus)return selectWaterPot(+v);
  if(a==='waterFine'&&w.stage==='can')return applyWater([w.focus]);
  if((a==='waterTouch'||a==='waterLower')&&w.stage==='lift')return applyWater([w.focus]);
  if((a==='waterTouch'||a==='waterRaise')&&w.stage==='bath')return liftFromBath()
 }
 function waterContact(w,p){
  return w.points.find(pt=>Math.hypot(pt.x-p.x,pt.y-p.y)<pt.w*.565)
 }
 function waterStroke(w,p){
  const d=w.drag,a=d.prev,dx=p.x-a.x,dy=p.y-a.y,len=dx*dx+dy*dy;
  const range=pt=>len?Math.max(0,Math.min(1,((pt.x-a.x)*dx+(pt.y-a.y)*dy)/len)):1;
  // Segment hit testing also catches a middle pot when two touch events
  // arrive far apart on a slow phone. Preserve the order along the gesture.
  for(const pt of w.points.map(pt=>({...pt,along:range(pt)})).sort((a,b)=>a.along-b.along)){
   const dist=Math.hypot(a.x+dx*pt.along-pt.x,a.y+dy*pt.along-pt.y);
   if(dist>pt.w*.498||d.selected.has(pt.id))continue;
   d.selected.add(pt.id);
   const pot=G.by(s,pt.id),why=G.wateringReason(s,pot,now());
   const el=$('spots').querySelector(`[data-water-id="${pt.id}"]`);
   if(!why&&el?.dataset.moist==='dry'){
    d.marked.push(pt.id);el.classList.add('markedForWater')
   }
  }
  d.prev=p;
  const near=waterContact(w,p);
  const id=near&&d.marked.includes(near.id)?near.id:0;
  changeFlow(d,id);
  if(id){w.rig.aim(id);followMeasure(w)}
  else w.rig.aim('free',p.x,p.y);
  if(d.selected.size)waterMessage(d.marked.length?'已選 '+d.marked.length+' 盆 · 放開停水':'這裡沒有乾盆')
 }
 function aimFineWater(w,p){
  const e=w.points[0],dx=p.x-e.x,dy=p.y-e.y,r=e.reach;
  const ellipse=Math.hypot(dx,dy/.818);
  const inArc=dy>=-6&&Math.abs(ellipse-r)<=Math.max(16,r*.37)&&Math.abs(dx)<r+20;
  if(w.drag){
   changeFlow(w.drag,inArc?w.focus:0);w.rig.flow(inArc);
   if(inArc)followMeasure(w)
  }
  if(inArc){
   w.rig.nozzle(Math.atan2(dx,Math.max(.1,dy/.818)));
   waterMessage('放開停水')
  }else waterMessage('移到盆緣的亮線上');
  return inArc
 }
 function endWaterTouch(abort,event){
  const w=wetDesk,d=w?.drag;if(!d)return;
  changeFlow(d,0);
  if(w.stage!=='bath')stopMeasure(w);
  w.drag=null;
  const holder=$('spots');if(holder.hasPointerCapture(d.pointer))holder.releasePointerCapture(d.pointer);
  const p=event?coords(event):d.prev;
  if(!w.focus){
   w.rig?.aim(false);
   holder.querySelectorAll('.markedForWater').forEach(x=>x.classList.remove('markedForWater'));
   if(abort){waterMark();return}
   if(w.tool==='hose'){
    // A crossed wet pot can dry between pointerdown and pointerup. Restrict
    // the command list to the same rings that were shown during this drag.
     if(d.marked.length)return applyWater(d.marked,d.times);
    if(d.selected.size===1){
     const q=G.by(s,d.selected.values().next().value);
     return waterRefused(q,G.wateringReason(s,q,now())||'盆況已變更')
    }
    if(d.selected.size)return waterMessage('已略過濕盆和待處理的盆栽');
    waterCaption()
   }else{
    const pt=waterContact(w,p);if(pt&&pt.id===d.first)selectWaterPot(pt.id)
   }
   return
  }
  if(w.stage==='can'){
   if(!abort&&aimFineWater(w,p))applyWater([w.focus],d.times);
   else{waterCaption();waterMessage('按住盆緣或下方水壺')}
   return
  }
  if(w.stage==='lift'||w.stage==='bath'){
   const lift=w.stage==='lift',y=(p.y-d.start.y)*(lift?1:-1);
   const touch=Math.hypot(p.x-d.start.x,p.y-d.start.y)<9;
   if(!abort&&(touch||y>Math.min(44,d.width*.32)))return waterAction('waterTouch');
   w.rig.raise(lift?0:1)
  }
 }
 // End the exact hold that started on this control. A synthetic click after a
 // touch lift must not give a second dose or activate the newly rendered UI.
 function startFine(w,key){
  key.times=new Map();changeFlow(key,w.focus);
  w.rig.flow(true);followMeasure(w);waterMessage('放開停水')
 }
 function endFine(w,key,cancel){
  changeFlow(key,0);stopMeasure(w);
  if(cancel){waterControls();return}
  applyWater([w.focus],key.times)
 }
 function waterKeyDown(e){
  const w=wetDesk;
  if(!w||mode!=='pouring'||modal.open)return;
  const el=e.target.closest('#top button[data-a],#message button[data-a],#tools button[data-a]');
  if(e.pointerType!=='touch'&&el?.dataset.a!=='waterFine')return;
  if(!e.isPrimary||w.keyTouch||w.drag||w.keyHold){
   if(w.keyTouch){w.keyTouch.moved=true;if(w.keyTouch.times)stopMeasure(w)}
   endWaterTouch(true);return
  }
  if(!el||!el.dataset.a.startsWith('water'))return;
  const k=w.keyTouch={el,id:e.pointerId,x:e.clientX,y:e.clientY,
   moved:e.button!==0||((busy||w.pending)&&el.dataset.a!=='waterBack')};
  if(!k.moved&&el.dataset.a==='waterFine'&&w.stage==='can'){
   e.preventDefault();el.setPointerCapture(e.pointerId);startFine(w,k)
  }
 }
 function waterKeyEnd(e){
  const w=wetDesk,k=w?.keyTouch;
  if(!k||k.id!==e.pointerId)return;
  const over=k.el===document.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-a]');
  if(k.times?!over:Math.hypot(e.clientX-k.x,e.clientY-k.y)>16)k.moved=true;
  if(e.type==='pointermove'){
   if(k.moved&&k.times)stopMeasure(w);
   return
  }
  w.keyTouch=null;handledTap=k.el;
  const cancel=k.moved||e.type!=='pointerup'||mode!=='pouring'||modal.open||document.hidden||!k.el.isConnected||!over;
  if(k.times)return endFine(w,k,cancel);
  if(!cancel)handle(k.el.dataset.a,k.el.dataset.v)
 }
 function keyboardFlow(e){
  const w=wetDesk;if(!w||w.pending||busy||modal.open||e.code!=='Space')return;
  if(e.type==='keyup'&&w.keyHold){
   e.preventDefault();
   const key=w.keyHold;w.keyHold=null;
   if(w.stage==='can')return endFine(w,key,e.target!==key.el);
   changeFlow(key,0);stopMeasure(w);w.rig.aim(false);
   if(e.target===key.el)return applyWater([key.id],key.times);
   return waterMark()
  }
  const el=e.target.closest?.('button[data-a]'),a=el?.dataset.a;
  if(a!=='waterFine'&&!(a==='waterTarget'&&w.tool==='hose'))return;
  e.preventDefault();
  if(e.type!=='keydown'||e.repeat||w.drag||w.keyTouch||w.keyHold)return;
  const id=w.focus||+el.dataset.v;
  if(!w.focus&&G.wateringReason(s,G.by(s,id),now()))return selectWaterPot(id);
  const key=w.keyHold={el,id,times:new Map()};
  if(w.stage==='can')return startFine(w,key);
  changeFlow(key,id);w.rig.aim(id);followMeasure(w)
 }
 function cancelWaterInput(){
  const w=wetDesk;if(!w)return;
  if(w.keyHold||w.keyTouch){
   if(w.keyTouch)handledTap=w.keyTouch.el;
   w.keyTouch=w.keyHold=null;
   if(w.stage!=='bath'){stopMeasure(w);w.rig?.aim(false);if(!w.focus)waterMark();else waterCaption()}
  }
  endWaterTouch(true)
 }
 window.addEventListener('blur',cancelWaterInput);
 for(const t of ['keydown','keyup'])document.addEventListener(t,keyboardFlow);
 A.addEventListener('contextmenu',e=>{if(wetDesk&&e.target.closest('.wetTargets,[data-a="waterFine"]'))e.preventDefault()});
 A.addEventListener('pointerdown',waterKeyDown,true);
 for(const t of ['pointerup','pointermove','pointercancel','lostpointercapture'])window.addEventListener(t,waterKeyEnd,true);
 const handSurface=$('spots');
 handSurface.addEventListener('pointerdown',e=>{
  const w=wetDesk;if(!w||mode!=='pouring'||busy||modal.open||!w.rig||!w.points?.length||e.button!==0||w.pending)return;
  if(w.drag||w.keyTouch||w.keyHold||(e.pointerType==='touch'&&!e.isPrimary)){endWaterTouch(true);return}
  const p=coords(e),pt=waterContact(w,p);
  if(w.focus&&w.stage!=='can'&&(!['bath','lift'].includes(w.stage)||!e.target.closest('.wetLift')&&!pt))return;
  w.drag={pointer:e.pointerId,start:p,prev:p,first:pt?.id,times:new Map(),selected:new Set(),marked:[],width:w.points[0].w};
  e.preventDefault();handSurface.setPointerCapture(e.pointerId);
  if(!w.focus&&w.tool==='hose')waterStroke(w,p);
  else if(w.stage==='can')aimFineWater(w,p)
 });
 handSurface.addEventListener('pointermove',e=>{
  const w=wetDesk,d=w?.drag;
  if(!d||d.pointer!==e.pointerId)return;
  const p=coords(e);
  if(!w.focus&&w.tool==='hose')return waterStroke(w,p);
  if(w.stage==='can')aimFineWater(w,p);
  if(w.stage==='lift'||w.stage==='bath')w.rig.raise((w.stage==='bath'?1:0)+(p.y-d.start.y)/Math.max(42,d.width*.56));
  d.prev=p
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])handSurface.addEventListener(event,e=>{
  const w=wetDesk;if(!w?.drag||w.drag.pointer!==e.pointerId)return;
  if(event==='pointerup'&&w.tool==='hose'&&!w.focus)waterStroke(w,coords(e));
  endWaterTouch(event!=='pointerup',e)
 });
 document.addEventListener('visibilitychange',()=>{
  if(!wetDesk)return;
  if(!document.hidden){
   if(wetDesk.stage==='bath'){
    nextCheck=0;
    if(!G.by(s,wetDesk.focus)?.liftAt)waterMessage('手動泡盆中 · 請提起瀝水')
   }
   return
  }
  cancelWaterInput();if(wetDesk.pending)wetDesk.stop=true
 });
 document.addEventListener('keydown',e=>{
  if(wetDesk&&mode==='pouring'&&e.key==='Escape'&&!modal.open){
   e.preventDefault();if(wetDesk.drag||wetDesk.keyHold||wetDesk.keyTouch)cancelWaterInput();else leaveWater()
  }
 });
