 let lensID=0,localProbe=0,probing=false;
 const examIcons=['pot','leaf','rosette','rootView'].map(Wharf.icon),examNames=['盆沿','葉背','葉心','根團'];
 function clinicCue(q){
  const d=q.exam,k=G.caseKind(q),op=$('tools').querySelector('.careMain');
  if(d?.phase==='watch')return 'recover';
  if(op?.dataset.a==='lens')return k==='ants'||k==='soilBug'?'inspect':['rim','under','center','roots'][+op.dataset.v];
  if(op?.dataset.a==='prepareCare')return 'fresh';
  if(op?.dataset.v==='close')return k==='ants'?'antsOnly':'returnPot';
  if(op?.dataset.v==='hold')return 'isolate';
  if(op?.dataset.v?.startsWith('lift:'))return 'clean';
  if(op?.dataset.v==='heart')return 'dryCenter';
  if(d?.phase==='recheck')return 'review';
  return ['rim','under','center','roots'][lensID]
 }
 function clinicCases(){
  open('新手村 · 巡診',`<div class="careMenu">${s.plants.slice(0,6).map((p,i)=>{
   const issue=G.visibleCase(p),d=p.exam,rec=!issue&&p.lastExam;
   const state=rec?'已複查':d?.phase==='watch'?'隔離觀察':d?.isolate?'已隔離':issue?.hint||'看近景';
   return `<button data-a="${rec?'careHistory':'clinic'}" data-v="${p.id}" aria-label="第 ${i+1} 盆，${state}">
    <span>${'ABCDEF'[i]}</span><img src="${view.portrait(p)}" alt=""><strong>${rec?'✓ ':''}${state}</strong></button>`
  }).join('')}</div><div class="careLinks">${btn('resetCareAsk',Wharf.icon('reset')+'重設六盆')}<a href="?village&topics">${Wharf.icon('back')}回新手村</a></div><small class="careModel">教學情境 · 植株為 3D 示意</small>`)
 }
 function clinicHelp(){
  open('看見異狀怎麼辦',`<p>盆沿的螞蟻是再查葉背和根團的線索。亮斑、白粉或單片枯葉都不足以判定蟲害。</p>
  <p>先跟其他盆分開。保留全株、葉腋、根團與介質照片，記錄日期、澆水及近期天氣。實際處置請找當地植物診療單位。</p>
  <a target="_blank" rel="noopener" href="https://www.aphia.gov.tw/ws.php?id=11933">臺灣植物診療與求助 ↗</a>
  <a target="_blank" rel="noopener" href="https://ipm.acri.gov.tw/Info.aspx">當地病蟲害資訊 ↗</a>
  <details><summary>遊戲假設與參考資料</summary>
  <p>病蟲、根和軟硬變化均為辨識示意。出現時間、照護代價、兩個遊戲小時的複查間隔和複查結果是遊戲設定。隔離、清除和換盆不能保證處理成功。遊戲不提供用藥或診斷。</p>
  <a target="_blank" rel="noopener" href="https://ipm.ucanr.edu/home-and-landscape/mealybugs/">加州大學 · 粉介殼蟲</a>
  <a target="_blank" rel="noopener" href="https://ipm.ucanr.edu/home-and-landscape/scales/">加州大學 · 介殼蟲與蜜露</a>
  <a target="_blank" rel="noopener" href="https://ipm.ucanr.edu/agriculture/floriculture/ground-root-mealybugs/">加州大學 · 根團與螞蟻線索</a>
  <a target="_blank" rel="noopener" href="https://hort.extension.wisc.edu/articles/scale-insects/">威斯康辛大學 · 巡查與清理</a>
  <a target="_blank" rel="noopener" href="https://yardandgarden.extension.iastate.edu/how-to/common-problems-and-issues-succulents">愛荷華州大 · 多肉根腐與受損組織</a>
  <a target="_blank" rel="noopener" href="https://extension.umd.edu/resource/root-rots-indoor-plants">馬里蘭大學 · 根部變色與軟化</a>
  <a target="_blank" rel="noopener" href="https://www.piedmontmastergardeners.org/article/succeeding-with-succulents/">維吉尼亞園藝推廣志工 · 葉心積水</a></details>
  ${!clinicDemo?'<a href="?clinic">🩺 新手村 · 六盆巡診</a>':btn('clinicCases','回六盆巡診')}`)
 }
 function evidence(p,lens){
  const d=p.exam,kind=G.caseKind(p),seen=(d?.seen??localProbe)&(1<<lens);
  if(!seen)return ['觀察盆沿與托盤','看葉背與葉腋','輕碰中心葉 · 看軟硬','掀盆檢查 · 碰根看軟硬'][lens];
  if(d?.phase==='recheck'&&lens===G.visibleCase(p).part)return ['螞蟻路徑已記錄','複查看不到原來的蟲體','軟化沒有擴大，繼續觀察',kind==='root'?'保留的根較硬實':'根團未見原來的蠟絮'][lens];
  if(d?.phase==='watch')return '分開觀察中 · 複查後再回原架';
  if(lens===0)return G.visibleCase(p)?.ants?'有螞蟻，還要看葉背和根團':p.wet===2?'托盤有積水':'未見螞蟻活動';
  if(lens===1)return kind==='meal'?'葉腋有蠟絮和分節蟲體':kind==='shield'?'葉背有褐色、隆起的蟲體':'葉背未見蟲體';
  if(lens===2)return kind==='heart'?'中心葉濕暗，輕碰發軟':'中心葉仍硬實';
  return kind==='root'?'有些根褐黑發軟，仍有硬實根':kind==='soilBug'?'根團外緣有粉狀蠟和小蟲':'根仍硬實，未見粉蠟蟲體'
 }
 function clinicLabel(p){
  const d=p.exam;
  if(d?.phase==='watch')return '隔離觀察中';
  if(d?.phase==='recheck')return '複查原處';
  if(G.caseReady(d))return G.visibleCase(p).label;
  return G.visibleCase(p)?.hint|| (p.lastExam?'已複查 · 繼續觀察':'日常巡查')
 }
 function clinicSpots(){
  if(mode!=='clinic'&&mode!=='reviewCare')return;
  let previous;
  for(const e of $('spots').querySelectorAll('.carePin')){
   const r=view.examPoint(+e.dataset.point);
   e.style.left=Math.min(A.clientWidth-26,Math.max(26,r.x))+'px';
   let y=Math.max(136,Math.min(A.clientHeight-203,r.y));
   if(previous&&Math.abs(previous.x-r.x)<48&&Math.abs(previous.y-y)<52)y=previous.y+55>A.clientHeight-203?previous.y-54:previous.y+54;
   previous={x:r.x,y};e.style.top=y+'px'
  }
 }
 function clinic(id=s.focus,lens=0,preserve=false){
  const p=G.by(s,id);if(!p||p.offer)return;
  if(p.park)G.visit(s,p.park[0]);
  if(s.focus!==id||mode!=='clinic')localProbe=0;
  $('alert').hidden=true;s.focus=id;mode='clinic';watch=picking=null;stopVoice();dismiss();clearTimeout(gestureTimer);
  lensID=lens;A.classList.add('workshop');A.classList.remove('building');
  const d=p.exam,kind=G.caseKind(p),known=G.caseReady(d),mask=d?.seen??localProbe;
  const checked=!!(mask&(1<<lens));
  const name=clinicLabel(p);
  $('top').innerHTML=b('exitClinic','back','回工作室')+`<div class="exName"><strong>${pretty(p)}</strong><i>${name}</i></div>`+careButton('clinicInfo',Wharf.icon('info'),'','round','aria-label="巡診說明"');
  $('top').innerHTML+=`<div class="patientBar">${clinicDemo?careButton('clinicCases',Wharf.icon('rosette')+'六盆'):''}
   ${d?.phase==='recheck'||!d&&p.lastExam&&!p.rot?careButton('careHistory',Wharf.icon('journal')+'前後',id):d?.phase==='watch'?'':d?.isolate?'<strong>隔離中</strong>':d&&!known?careButton('careAct',Wharf.icon('tray')+'隔離','hold'):''}
   ${careButton('orbit','360°','','','aria-label="轉動一圈"')}${b('repeatCue','sound','重聽巡診提示','caseReplay')}</div>`;
  $('side').innerHTML=$('message').innerHTML=$('fx').innerHTML=$('spots').innerHTML='';
  const click=(name,op,extra='')=>careButton('careAct',name,op,'careMain '+extra);
  const inspect=click(Wharf.icon('survey')+['看盆沿','翻葉背','碰葉心','碰根團'][lens],'see:'+lens);
  const pin=(i,op,symbol,label)=>careButton('careAct',symbol,op,'carePin',`data-point="${i}" aria-label="${label}"`);
  let op=inspect,tip=evidence(p,lens),status='';
  const openPart=n=>careButton('lens',examIcons[n]+examNames[n]+' →',n,'careMain');
  const target=G.visibleCase(p)?.part,needed=(kind==='ants'||kind==='soilBug'&&d.phase==='survey')?[0,1,3].find(i=>!(mask&(1<<i))):target;
  if(d?.phase==='watch'){
   op=practice?click(Wharf.icon('survey')+'看複查','later'):`<div class="careMain timer" id="reviewTime">${remaining(d.until)}</div>`;
   status=practice?'新手村 · 快轉觀察':'距離複查'
  }else if(d?.phase==='recheck'&&known||known&&kind==='ants'){
   op=click(kind==='ants'?'✓ 記錄觀察':'✓ 回原架','close');
   if(kind==='ants')tip='目前只見螞蟻，未見介殼蟲體'
  }else if(known&&d.phase==='survey'){
   if(!d.isolate)op=click(Wharf.icon('tray')+'暫時隔離','hold');
   else if(lens!==target)op=openPart(target);
   else if(G.handClean(kind)){
    const rest=[0,1,2].filter(i=>!(d.removed&(1<<i)));
    op=click(Wharf.icon('clear')+'清一處 · '+rest.length,'lift:'+rest[0]);tip='點亮圈，移除可見蟲體';
    $('spots').innerHTML=rest.map(i=>pin(i,'lift:'+i,'↗','清除第 '+(i+1)+' 處')).join('')
   }else if(kind==='heart')op=click(Wharf.icon('wind')+'移除積水、通風','heart');
   else op=careButton('prepareCare',Wharf.icon('pot')+(kind==='root'?'保留硬根、換土':'隔離舊土、換盆'),'','careMain')
  }else if(checked){
   if(needed!==undefined&&needed!==lens)op=openPart(needed);
   else op=careButton('exitClinic','✓ 回原盆','','careMain')
  }
  if(!checked&&!$('spots').innerHTML&&d?.phase!=='watch'&&!known)$('spots').innerHTML=pin(0,'see:'+lens,'👆','檢查'+examNames[lens]);
  if(kind==='root'&&lens===3&&checked&&d?.phase!=='watch')$('spots').innerHTML=rootPins();
  $('tools').innerHTML=`<div class="careTools"><div class="careViews">${examNames.map((v,i)=>careButton('lens',`<b>${examIcons[i]}</b><span>${v}${mask&(1<<i)?' ✓':''}</span>`,i,'',`aria-pressed="${lens===i}"`)).join('')}</div>
   <div role="status" class="careTip">${status||tip}</div>${op}</div>`;
  view.examine(p,lens,preserve);clinicSpots();save();voice()
 }
 async function examineAction(v){
  if(probing||mode!=='clinic')return;const p=current();if(!p)return;
  const id=p.id,op='clinic:'+v,lens=lensID;
  probing=true;
  try{
   if(v.startsWith('see:')&&!G.caseKind(p))localProbe|=1<<lens;
   else if(v==='replace'&&!G.enough(s,G.needs(p,op)))return prepareCare();
   else if(net){
    if(!await request({op:'act',id,action:op}))return;s.focus=id
   }else if(!G.enough(s,G.needs(p,op)))return restock(p,op);
   else if(!G.act(s,p,op,now()))return;
   if(v==='close'){
    sound.fx('settle');work();alertBox('✓ 巡查已記錄，記得繼續觀察');return
   }
   sound.fx(v.startsWith('lift:')?'weed':'settle');
   const next=v==='later'?G.visibleCase(current())?.part:lens;
   clinic(id,next,v!=='later');
   if(v.startsWith('see:')&&lens>=2){
    const q=current(),kind=G.caseKind(q);
    view.feelTissue(lens,q.exam?.phase==='survey'&&(kind==='root'&&lens===3||kind==='heart'&&lens===2))
   }else if(v.startsWith('see:')){$('view').animate?.([{filter:'brightness(1.1)'},{filter:'brightness(1)'}],{duration:200})}
  }finally{probing=false}
 }
  let comparedCare=null;
 const rootPins=()=>[0,1].map(i=>careButton('pressTissue','<span>'+(i+1)+'</span>',i,'carePin sensePin',`data-point="${i}" aria-label="碰第 ${i+1} 處根" aria-pressed="false"`)).join('');
 function pressTissue(point){
  if(!['clinic','reviewCare'].includes(mode)||![0,1].includes(point))return;
  const p=current(),sign=mode==='reviewCare'?comparedCare?.kind:G.caseKind(p);
  if(sign!=='root')return;
  const before=mode==='reviewCare'?comparedCare.before:p.exam?.phase==='survey',soft=before&&point===0;
  view.feelTissue(3,soft,point);
  for(const e of $('spots').querySelectorAll('.sensePin'))e.setAttribute('aria-pressed',String(+e.dataset.point===point));
  const label=$('tools').querySelector('.careTip');if(!label)return;
  label.innerHTML=`<span class="tissueMeter ${soft?'squish':''}" aria-hidden="true"></span><strong>${point+1}　${soft?'褐黑、輕碰發軟':'較硬實，外形穩定'}</strong>`
 }
 function careHistory(id=s.focus,before=true,keep=false){
  const p=G.by(s,id);if(!p||p.offer)return;
  const record=p.exam?.phase==='recheck'?p.exam:p.lastExam;if(!record)return;
  const k=record.kind,info=G.cases[k],lens=info.part;
  if(p.park)G.visit(s,p.park[0]);
  s.focus=id;mode='reviewCare';stopVoice();dismiss();watch=picking=null;clearTimeout(gestureTimer);
  A.classList.add('workshop');A.classList.remove('building');
  $('alert').hidden=true;
  comparedCare={id,before,kind:k};
  const original=record.startSize||p.size,after=record.endSize||p.size;
  const projected={...p,size:before?original:after,wet:0,phase:'idle',offer:null,rot:0,bloom:null,cutNotes:undefined,grass:[],tipped:false,
   exam:{kind:k,phase:before||k==='ants'?'survey':'recheck',seen:15,removed:before?0:7,isolate:false}};
  const date=before?record.start||record.day:record.day||G.day(s,now());
  const care=({root:'換介質，複查保留的根',soilBug:'分開舊土，複查根團',meal:'移除可見蟲體，複查葉腋',shield:'移除可見蟲體，複查葉背',heart:'移除積水、通風後再觀察',ants:'當時沒看到介殼蟲，持續巡查'})[k];
  const clue=k==='ants'&&!before?'已看葉背和根團，未見蟲體':evidence(projected,lens);
  $('top').innerHTML=b('reviewBack','back','回本盆巡診')+`<div class="exName"><strong>${pretty(p)}</strong><i>${info.label}</i></div>`+careButton('clinicInfo',Wharf.icon('info'),'','round','aria-label="巡診說明"');
  $('top').innerHTML+=`<div class="patientBar">${clinicDemo?careButton('clinicCases',Wharf.icon('rosette')+'六盆'):''}<strong>第 ${date} 天 · 示意</strong>${careButton('orbit','360°','','','aria-label="轉動一圈"')}</div>`;
  $('message').innerHTML=$('side').innerHTML=$('fx').innerHTML='';
  $('spots').innerHTML=k==='root'?rootPins():'';
  $('tools').innerHTML=`<div class="careTools"><div class="careViews reviewViews">
   ${[true,false].map(bit=>careButton('reviewStep',bit?'最初觀察':k==='ants'?'記錄':'複查',bit?1:0,'',`aria-pressed="${before===bit}"`)).join('')}
   </div><div role="status" class="careTip">${clue}</div><div class="careSummary">${care}</div>
   ${careButton('reviewBack',p.exam?'↩ 繼續複查':'↩ 回這盆','','careMain')}</div>`;
  view.examine(projected,lens,keep);clinicSpots()
 }
 function careNeeds(p){
  const e=p?.exam;
  return e?.isolate&&e.phase==='survey'&&G.caseReady(e)&&['root','soilBug'].includes(e.kind)
   ?G.needs(p,'clinic:replace'):null
 }
 function prepareCare(){
  const p=current(),req=careNeeds(p);if(!req)return;
  const enough=G.enough(s,req),root=p.exam.kind==='root';
  const quote=G.missingMix(s,p,'clinic:replace'),missing=quote?.cost||0;
  const rows=req.map((n,i)=>{
   if(!n)return '';
   const have=s.goods[i],label=G.supplies[i],price=G.costs[i],pack=G.packs[i];
   const stocked=practice||have>=n;
   return `<div class="carePack">${Wharf.icon(['pot','soil','stone'][i])}
    <span>${label}<small>${practice?'新手村提供':'庫存 '+have} · 用 ${n}${quote?' · 餘 '+quote.stock[i]:''}</small></span>
    ${stocked?'<b>✓ 備妥</b>':`<button type="button" data-a="carePack" data-v="${i}" aria-label="買 ${pack} 份${label}，${price} 金幣" ${s.cash<price?'disabled':''}>買 ${pack} ${Wharf.cash(price)}</button>`}</div>`
  }).join('');
  open(root?'保留硬根，換土':'隔離舊土，換盆',`<section class="carePacks">
   <header><strong>${pretty(p)}</strong>${practice?'':Wharf.cash(s.cash)}</header>
   ${rows}${!enough&&quote?'<div class="careTotal">合計 '+Wharf.cash(missing)+'<span>'+(quote.left>=0?'換土後餘 '+quote.left:'差 '+(-quote.left))+' 金幣</span></div>':''}<div role="status">${enough?(root&&p.size>1?'換土後退一階，隔離觀察':'換盆後隔離觀察'):missing>s.cash?'補齊還差 '+(missing-s.cash)+' 金幣，可稍後再來':'可分開買入庫，或一次買齊並換土'}</div></section>
   ${enough?btn('careAct',Wharf.icon('pot')+'確認換盆材','replace'):quote?.left>=0?btn('careKitAsk','買齊並換土 · '+missing+' 金幣'):''}${btn('close','先不換')}`)
 }
 async function buyCarePack(i){
  if(!net||practice||probing||busy||mode!=='clinic'||!modal.open||!modal.querySelector('.carePacks'))return;
  const p=current(),req=careNeeds(p);
  if(!req||!Number.isInteger(i)||!(req[i]>s.goods[i])||s.cash<G.costs[i])return;
  const id=p.id,button=modal.querySelector(`[data-a="carePack"][data-v="${i}"]`);
  if(!button||button.disabled)return;
  probing=true;button.disabled=true;button.textContent='入庫中';
  try{
   if(!await request({op:'supply',index:i}))return;
   if(mode!=='clinic')return;
   s.focus=id;
   if(modal.open&&modal.querySelector('.carePacks'))prepareCare()
  }finally{probing=false}
 }
 function confirmCareKit(){
  const p=current();if(!net||!careNeeds(p))return;
  const q=G.missingMix(s,p,'clinic:replace');if(!q?.cost||q.left<0)return;
  const rows=q.need.map((n,i)=>n?`<div><b>${G.supplies[i]}</b>　${q.buy[i]?'買 '+G.packs[i]+' 份':'用庫存'} · 用 ${n} · 餘 ${q.stock[i]}</div>`:'').join('');
  open('確認買齊並換土',`<div class="mixCheck"><strong>${pretty(p)}</strong>${rows}<p>${Wharf.cash(s.cash)} － ${q.cost} ＝ ${Wharf.cash(q.left)}</p><small>${p.exam.kind==='root'&&p.size>1?'換土後退一階，':''}隔離觀察後再複查。</small></div>`+btn('careKitBuy','確認付款並換土',q.cost)+btn('prepareCare','返回'))
 }
 async function spendCareKit(price){
  const p=current();if(!net||!careNeeds(p)||!modal.open||!modal.querySelector('.mixCheck')||probing)return;
  probing=true;const id=p.id;
  try{
   if(!await request({op:'careKit',id,price,action:'clinic:replace'}))return;
   s.focus=id;clinic(id,3,true);sound.fx('settle');alertBox('已換土 · 剩 '+s.cash+' 金幣')
  }finally{probing=false}
 }
 function careActions(a,v){
  if(a==='careKitAsk'&&mode==='clinic')confirmCareKit();
  else if(a==='careKitBuy'&&mode==='clinic')spendCareKit(+v);
  else if(a==='pressTissue')pressTissue(+v);
  else if(a==='careHistory')careHistory(+v||s.focus);
  else if(a==='reviewStep'&&mode==='reviewCare')careHistory(s.focus,v==='1',true);
  else if(a==='reviewBack'&&mode==='reviewCare')clinic(s.focus,G.cases[comparedCare.kind].part);
  else if(a==='time'&&clinicDemo)clinicCases();
  else if(a==='clinic')clinic(+v||s.focus);
  else if(a==='clinicCases'&&clinicDemo)clinicCases();
  else if(a==='lens'&&mode==='clinic')clinic(s.focus,+v);
  else if(a==='clinicInfo')clinicHelp();
  else if(a==='exitClinic')work();
  else if(a==='careAct')examineAction(v);
  else if(a==='prepareCare'&&mode==='clinic')prepareCare();
  else if(a==='carePack'&&mode==='clinic')buyCarePack(+v);
  else if(a==='resetCareAsk'&&clinicDemo)open('重設新手村的巡診？','<p>只會重設六盆巡診。</p>'+btn('close','取消')+btn('resetCare','重設'));
  else if(a==='resetCare'&&clinicDemo){localStorage.removeItem(saveKey);location.reload()}
  else return false;
  return true
 }
 async function tickClinic(){
  const p=current(),t=now();if(!p||practice||modal.open||probing||busy||pointer)return;
  const end=p.exam?.until;
  if($('reviewTime'))$('reviewTime').textContent=remaining(end,t);
  if(![p.due,p.waterDue,p.arrivalAt,p.flowerAt,end].some(x=>x&&x<=t))return;
  const id=p.id;
  if(net){if(!await request({op:'join'}))return;s.focus=id}
  else if(!G.sync(s,t))return;
  if(current())clinic(id,lensID,true);else home()
 }
