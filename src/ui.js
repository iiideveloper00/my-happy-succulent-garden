async function startGardenApp(){
 const $=id=>document.getElementById(id),G=Garden,A=$('game'),modal=$('modal');
 const params=GardenDoor.params,weatherDemo=params.has('weather'),rescue=!weatherDemo&&params.has('rescue'),bloomDemo=!weatherDemo&&!rescue&&params.has('bloom'),clusterDemo=!weatherDemo&&!rescue&&!bloomDemo&&params.has('cluster'),mutationDemo=!clusterDemo&&!weatherDemo&&!rescue&&!bloomDemo&&params.has('mutation'),cutsDemo=!mutationDemo&&!clusterDemo&&!weatherDemo&&!rescue&&!bloomDemo&&params.has('cuts'),clinicDemo=!cutsDemo&&!mutationDemo&&!clusterDemo&&!weatherDemo&&!rescue&&!bloomDemo&&params.has('clinic'),visitDemo=!clinicDemo&&!cutsDemo&&!mutationDemo&&!clusterDemo&&!weatherDemo&&!rescue&&!bloomDemo&&params.has('visitors'),practice=visitDemo||clinicDemo||cutsDemo||mutationDemo||clusterDemo||weatherDemo||rescue||bloomDemo||params.has('practice'),saveKey=G.key+(visitDemo?'.visitors':clinicDemo?'.clinic':cutsDemo?(params.has('studio')?'.cuts.aftercare':'.cuts'):mutationDemo?'.mutation':clusterDemo?'.cluster':weatherDemo?'.weather':bloomDemo?".bloom":rescue?'.rescue':practice?(params.has('dry')?'.dry':'.practice'):'');
 // The title screen only remembers the artwork. The server grants the first plant after a deliberate tap.
 // A non-secure copy is a signpost only. Never read or initialize a device garden.
 if(location.protocol!=='https:'){GardenGate.gate(A,false);return}
 if(params.has('village')){
  if(!params.has('topics'))return startVillage(A);
  GardenGate.gate(A,true);return
 }
 const entry=practice?null:GardenDoor.entry;
 let routeAfterJoin=entry==='garden'?['water','audio','tw','atlas','photo','prints','ideas'].find(k=>params.has(k)):'';
 const lesson=practice&&params.has('lesson')?GardenGate.match(params):null;
 let anchor=0,nextCheck=0;
 const now=()=>net?Math.floor(net.now+performance.now()-anchor):Date.now();
 let s=practice?G.initial():null;
 if(clinicDemo){
  Object.assign(s,{practice:true,clinicDemo:true,breeding:true,guide:false});
  G.birth(s,0,0,0,'新入園',4);
  ['meal','shield','ants','soilBug','root','heart'].forEach((kind,i)=>{
   const q=s.plants[i];
   Object.assign(q,{size:4,pot:1,site:2,look:9293+i*8869,guard:false,adapt:1});
   if(kind==='root'){q.rot=1;q.stress=2;q.log.push('過去多次積水')}
   if(kind==='heart')q.log.push('中心新葉軟化，旁邊仍有健康葉');
   G.patient(s,q,kind)
  })
 }
 if(cutsDemo){
  Object.assign(s,{practice:true,cutsDemo:true,breeding:true,guide:false});
  [0,0,0,69,1].forEach((sp,i)=>Object.assign(s.plants[i],{sp,kind:G.flora[sp].kind,size:5,pot:1,look:[15938,8733,8733,19737,12777][i],site:2,adapt:1,paint:[3,1,1,2,0][i],flush:i===0?4:0,blush:i===3?.77:0}))
 }
 if(mutationDemo){
  Object.assign(s,{practice:true,breeding:true,guide:false,focus:3});
  [3,1,2,8,17].forEach((sp,k)=>{
   const q=s.plants[k];
   Object.assign(q,{sp,kind:G.flora[sp].kind,size:5,pot:1,look:1732+sp,adapt:1,site:2,cycles:2});
   if(sp===2)Object.assign(q,{ivory:'bud',whiteSize:2,whiteAt:0});
   else q.morph=G.forms[sp];
   q.log.push('新手村 · '+G.traitName(q))
  });
 }
 if(clusterDemo){
  Object.assign(s,{practice:true,breeding:true,guide:false,focus:1});
  Object.assign(s.plants[0],{heads:5,size:5,pot:1,look:19399,cut:1,adapt:1});
  s.plants[0].log.push('新手村 · 母樁已留五頭群生')
 }
 if(weatherDemo){
  Object.assign(s,{practice:true,weatherDemo:true,demoSky:0,rainTrial:0,guide:false});
  for(const q of s.plants.slice(0,2))Object.assign(q,{sp:1,kind:1,size:4,pot:1,guard:true,adapt:1,look:492,site:0});
  G.install(s,6,G.preset(3));G.install(s,7,{...G.preset(3),cover:true});
  G.growGrass(s.plants[1],3)
 }
 if(bloomDemo){
  for(const [i,sp] of [[1,69],[4,73],[3,69]])Object.assign(s.plants[i],{sp,kind:1,size:i===4?6:7,cycles:3,pot:2,blush:i===1?.84:0,bloom:i===3?undefined:'bud',guard:false});
  s.focus=2;s.guide=false
 }
 if(rescue){
  s.practice=true;
  const [stem,rot,bird]=s.plants;
  Object.assign(stem,{phase:'stump',size:1,level:60,cut:1,seed:15});stem.log.push('頂芽受損，留下母樁');
  for(const a of ['water','water','drain','water','drain'])G.act(s,rot,a);
  bird.look=1;G.act(s,bird,'water');G.act(s,bird,'clock')
 }
 if(visitDemo){
  Object.assign(s,{practice:true,visitDemo:true,breeding:true,guide:false,focus:1});
  for(const x of [0,2,9,11])G.birth(s,1,x,0,'庭院來客',4);
  s.plants.forEach((q,i)=>Object.assign(q,{kind:1,sp:1,size:4,pot:1,paint:[2,4,1,3,5,0,4,2,1][i],look:8203,flush:i===8?4:0,site:1,adapt:1}))
 }
 if(practice&&saveKey===G.key+'.dry'){
  Object.assign(s,{practice:true,breeding:true,guide:false,focus:2});
  Object.assign(s.plants[1],{size:5,flush:4,pot:1,look:8203});Object.assign(s.plants[0],{sp:69,kind:1,blush:.45,flush:3,pot:1,size:5})
 }
 // Fixed comparison exhibits are the same subjects under different conditions.
 if(cutsDemo||weatherDemo||visitDemo)for(const p of s.plants)delete p.ink;
 const vault=practice?GardenVault(saveKey,true):null,loaded=practice?await vault.load():null;
 if(loaded===false)return;
 if(loaded)s=loaded;
 else if(!practice){
  // Never create a local grant just for looking at the online entry screen.
  s={...G.bareGarden(),epoch:Date.now(),cash:0,fields:[],page:0,goods:[0,0,0,0],stock:[0,0,0,0],shelves:[]};
 }
 for(const q of s.plants)q.since??=Date.now();
 if(practice){s.practice=true;if(params.has('guided'))s.guided=true;else delete s.guided}
 else s.guide=false;
 let net=null,busy=false;
 const save=()=>{
  if(!practice||!vault)return;
  if(mode==='yard'||mode==='loose')s.yardMemo=[s.focus,mode==='loose'?looseID:0,+(yardOrigin===s.focus)];else delete s.yardMemo;
  if(mode==='clinic')s.inspectView=[s.focus,lensID];else delete s.inspectView;
  G.record(s);return vault.write(JSON.stringify(s));
 };
 let view,mode='home',edit=null,dest=null,source=0,wrong=false,flashTimer,gestureTimer,pointer=null,fromNursery=false;
 const current=()=>G.by(s,s.focus),tag=p=>G.profile(p).name+' #'+p.id;
 function alertBox(msg){
  clearTimeout(flashTimer);$('alert').hidden=false;$('alert').textContent=msg;Wharf.stamp($('alert'));
  flashTimer=setTimeout(()=>$('alert').hidden=true,2400);
 }
 try{view=new View($('view'));GardenDoor.onCanvas($('view'))}catch{
  GardenDoor.failure();return
 }
 const b=(a,icon,label,cls='',val='',show=false)=>`<button type="button" data-a="${a}" data-v="${val}" aria-label="${label}" class="${cls}">${(!practice||a==='close'||a==='exitClinic'||a==='reviewBack'||cls==='caseReplay')&&['close','back','left','right','audioHint','add','yes','sound','mute','cut','leaf','turn','reset','up','down','book','print'].includes(icon)?Wharf.icon(icon==='book'?'journal':icon):cls.startsWith('tool')&&!practice?Wharf.toolSign(a,icon,val):I(icon)}${show?`<span class="txt">${label}</span>`:''}</button>`;
 const tool=(a,icon,label,val='',main=false)=>b(a,icon,label,'tool'+(main?' main':''),val,true);
 function open(title,html){
  drawerClose();endReel();
  clearTimeout(gestureTimer);stopVoice();$('fx').innerHTML='';
  modal.innerHTML=`<div class="head"><strong class="txt">${title}</strong>${b('close','close','關閉')}</div><div class="inside">${html}</div>`;
  Wharf.stamp(modal);
  if(!modal.open)modal.showModal();
 }
 function dismiss(){if(modal.open)modal.close()}
 const copy={
  cut:'點剪刀，留下頂芽和母樁',leaf:'選一片連著完整葉基的葉',offset:'分出帶根的側芽',whole:'找下端完整的葉片',dry:'先讓傷口穩定，翻到下一幕',tray:'把插穗放上苗盤',root:'翻到插穗發根的觀察畫面',rooted:'頂芽發根了，放進小盆',sprout:'接著看看葉基的小芽',pot:'讓小苗住進自己的盆',stump:'回到母樁，找找新芽',shoot:'看側芽長成小蓮座',choice:'一起長大，或分開住？',divide:'分一盆，或留下主芽分其餘',splitdry:'分出的側芽先等傷口穩定',splittray:'把側芽移到育苗盤',splitroot:'翻到側芽發根的觀察畫面',splitready:'每個側芽各住一盆',water:'盆土已乾，澆透再瀝水',clock:'盆土仍濕，等回乾再觀察',drain:'托盤積水了，先倒掉',repot:'根團擠滿了，換大一號的盆',camera:'巨無霸養成！拍照留念',shade:'幫玉露加一片遮陰棚',lamp:'補光後再觀察新葉'
 };
 const careIcon={potOne:'pot',molt:'sprout',isolate:'move',renew:'repot',protect:'roof',guard:'roof'};
 Object.assign(copy,{isolate:'積水後先看根團',renew:'隔離中，清理受損處、換介質',protect:'有鳥碰過，先讓小鳥離開'});
 const actions={cutReason:'切口',clinic:'檢查',trait:'白芽',potOne:'先種一盆',flowers:'花期',molt:'觀察換葉',isolate:'隔離',renew:'整理換土',protect:'趕走小鳥',guard:'設置防護',cut:'砍頭',leaf:'取葉',offset:'分株',water:'澆水',clock:'下一幕',tray:'放苗盤',pot:'分盆',sprout:'看芽',split:'分出去',keep:'留群生',one:'分一盆',several:'分多盆',back:'返回',camera:'留影',repot:'換大盆',drain:'倒水',lamp:'補光架',shade:'遮陰棚',whole:'完整葉',broken:'缺口葉'};
 function suggestion(p){
  let q=G.recommend(s,p);
  if(['cut','leaf','offset'].includes(q)&&!G.space(s))q='water';
  if(p.phase==='choice')q='choice';
  if(p.phase==='divide')q='divide';
  return q;
 }
/* WEATHER_PLAY */
 const sound=GardenSound;
 sound.warning(alertBox);
 let lastSpoken='',noticeTimer,listenFor='';
 function cue(){
  const p=current();
  if(mode==='clinic'&&p)return clinicCue(p);
  if(mode==='variants'&&p)return comparing?'observe':G.attached(p)?'whiteBud':p.morph==='crest'?'crest':p.morph==='sector'?'cream':'observe';
  if(picking?.type==='cluster')return 'cluster';
  if(picking?.type==='weed')return !grassCount(grassOwner())?'weedFinish':$('tools').querySelector('[data-a="tug"]')?.textContent.includes('↔')?'firstLoosen':'weeds';
  if(picking?.clean)return 'papery';
  if(picking)return picking.type==='leaf'?(picking.ids.length?'pluck':'choose'):'snip';
  if(!p)return mode==='home'?(A.querySelector('.quick.clinic,.zoneAlert[data-care]')?'goCare':'garden'):'place';
  if(wrong)return 'broken';
  if(p.exam||p.rot)return 'goCare';
  if(mode==='yard')return current().lastVisit?'fallen':'visitor';
  if(mode==='loose')return G.looseItem(p,looseID)?.onFloor?'fallen':'observe';
  if(mode==='paper')return 'papery';
  if(G.topTrouble(p))return cutPhrase(G.latestCut(p));
  if(G.baseTrouble(p))return 'cutWound';
  if(p.phase==='tray'&&cutNow(p))return G.latestCut(p).bed==='wet'?'cutBed':'airTray';
  if(G.unreadCut(p))return cutPhrase(G.latestCut(p));
  if(['root','splitroot'].includes(p.phase))return 'root';
  if(p.phase==='shoot')return 'sprout';
  if(['dry','splitdry'].includes(p.phase))return 'dry';
  if(p.soaked&&G.raining(s,p,now()))return 'weather';
  if(p.bloom==='bud'&&p.phase==='idle')return 'flowers';
  const a=suggestion(p);
  return ({whole:'leaf',several:'divide',one:'divide',split:'divide',molt:'observe'})[a]||a
 }
 function voice(manual=false,phrase=cue()){
  if(!manual&&(!sound.status().ready||!sound.prefs.auto||!sound.prefs.on||!sound.prefs.speech||!practice&&current()?.due&&mode==='bench'&&!phrase.startsWith('cut')))return;
  if(manual&&(!sound.prefs.on||!sound.prefs.speech)){listenFor=phrase;return soundPanel(true)}
  const key=[current()?.id,phrase,current()?.phase].join('-');
  if(!manual&&lastSpoken===key)return;
  lastSpoken=key;
  sound.speak(sound.prompts[phrase]?phrase:'observe',manual)
 }
 function soundPanel(listen=false){
  const a=sound.prefs;
  if(!listen)listenFor='';
  const rows=[['music','🎵','配樂'],['sky','🌧️','風雨'],['fx','💦','操作'],['speech','💬','語音']].map(([k,icon,t])=>
   `<label><b>${icon} ${t}</b><input aria-label="${t}音量" type="range" min="0" max="100" step="1" value="${a[k]}" data-volume="${k}"><output>${a[k]}</output></label>`).join('');
  open('花園的聲音',`<div class="soundBox"><div class="soundActions">
    <button data-a="master" aria-pressed="${a.on}">${a.on?'🔊 開啟中':'🔇 已靜音'}</button>
    <button data-a="narrator" aria-pressed="${a.auto}">${a.auto?'💬 自動提示':'👆 點了才唸'}</button>
   </div>${rows}
   <div class="soundActions"><button data-a="voiceSample">💬 ${listen?'開啟並聽一句':'聽一句'}</button><button data-a="fxSample">💧 聽澆水</button></div>
   <p>點花園上方的喇叭可隨時靜音。${!a.on?'試聽會開啟聲音。':''}提醒只唸一句，配樂與風雨聲會暫時變小。</p><details><summary>配樂和人聲</summary>
   <p>《盆栽散步日》與《新苗落盆》使用 Walzer 製作。中文短句由 Kokoro 生成，音檔隨遊戲提供。全程不使用麥克風。</p></details></div>`)
 }
 function soundSwitch(on){
  sound.set('on',on);s.sound=on;
  const switcher=$('top').querySelector('[data-a="sound"]');
  if(switcher){switcher.innerHTML=I(on?'sound':'mute');switcher.setAttribute('aria-label',on?'全部靜音':'開啟聲音')}
  save()
 }
 function soundAction(a,v){
  const prefs=sound.prefs;
  if(a==='audioPanel'){soundPanel()}
  else if(a==='repeatCue'){if(sound.status().speaking)stopVoice();else voice(true,v||cue())}
  else if(a==='sound'){
   soundSwitch(!prefs.on);
   clearTimeout(noticeTimer);
   let el=$('mixNotice');if(!el){el=document.createElement('button');el.id='mixNotice';el.dataset.a='audioPanel';A.append(el)}
   el.textContent=prefs.on?'🎵 音量與語音 ›':'🔇 已靜音 · 調整 ›';el.hidden=false;
   noticeTimer=setTimeout(()=>el.hidden=true,3000)
  }else if(a==='narrator'){sound.set('auto',!prefs.auto);soundPanel()}
  else if(a==='master'){soundSwitch(!prefs.on);soundPanel()}
  else if(a==='fxSample'||a==='voiceSample'){
   if(!prefs.on)soundSwitch(true);
   const requested=listenFor||cue(),isSpeech=a==='voiceSample',k=isSpeech?'speech':'fx';
   if(!prefs[k])sound.set(k,60);
   soundPanel();
   if(isSpeech)voice(true,requested);else sound.fx('water')
  }else if(a==='voice'){dismiss();voice(true)}
  else return false;
  return true
 }
 document.addEventListener('input',e=>{
  const k=e.target.dataset.volume;if(!k)return;
  const n=Number(e.target.value);e.target.nextElementSibling.textContent=n;sound.set(k,n)
 });
 function gardenTabs(){
  const tabs=isles.slice(0,s.fields.length+1).map((name,i)=>{
   const here=i===s.page;
   return `<button data-a="gardenTab" data-v="${i}" aria-label="${name}" aria-pressed="${here}"><span aria-hidden="true">${Wharf.icon(['nursery','sun','moon'][i])}</span><small class="txt">${name}</small></button>`
  });
  return '<nav class="gardenTabs" aria-label="切換花園">'+tabs.join('')+'</nav>'
 }
 function header(){
  if(mode!=='home')$('gardenGuide')?.remove();
  const p=current();
  A.classList.toggle('building',mode!=='home'&&!p);
  A.classList.toggle('workshop',!!p);
  A.classList.toggle('silentText',!s.cc);
  $('top').innerHTML=(p||mode!=='home'?b('home','back','回花園','round'):'' )+
   (p?`<button type="button" data-a="nameCard" data-v="${p.id},studio" aria-label="為這株取名" class="title studioTitle"><span class="txt">${pretty(p)} ✎</span><span class="meter" aria-label="生長階段 ${p.size}">${Array.from({length:G.limits[p.kind]},(_,i)=>`<i class="${i<p.size?'filled':''}"></i>`).join('')}</span></button>`:
    mode==='home'&&s.fields.length?gardenTabs():`<div class="title">${I('plant')}<span class="txt">${net?(isHall()?'正式園':'好友園'):practice?isles[s.page]:'花園'}</span></div>`)+
    `<div class="end">${b('sound',sound.prefs.on?'sound':'mute',sound.prefs.on?'全部靜音':'開啟聲音')}${b('album','album','成長相簿')}${b('info','book','想知道更多')}</div>${mode==='home'||p?`${practice?'<a class="wallet villageRoom" href="?village">入門故事</a>':`<button class="wallet" data-a="shop" aria-label="商城">${Wharf.icon('shop')}${Wharf.cash(s.cash)}</button>`}<button class="dna" aria-label="育種與分享" data-a="dna">${s.breeding?'🧬':'🌱'}<small>${s.breeding?'★':'＋'}</small></button><button class="friends" data-a="friends" aria-label="${practice?'新手村主題':'好友市集'}">${practice?'🏡':'🤝'}</button><button class="time" data-a="time"></button>${mode==='home'?'<button class="bookShortcut" data-a="atlas" aria-label="收藏圖鑑">📖 <span class="txt">圖鑑</span></button>':''}<button class="journal" data-a="${p?'sheet':'shelf'}" data-v="${p?.id||'all'}">${I('plant')}<span>${p?'看盆':'巡園'}</span></button>`:'' }`;
  if(!p&&mode==='home'){patrolBadge();postPin()}
  if(!practice&&['home','bench','move','build','place'].includes(mode)&&!picking)quietHeader(p);
  displayTime();
 }
 function bubble(text){
  const controls=mode==='move'&&source?`<div class="adjust">${['left','up','down','right','turn','center'].map((dir,i)=>b('nudge',dir==='center'?'reset':dir,['左移','後移','前移','右移','旋轉','置中'][i],'',dir)).join('')}</div>`:'';
  $('message').innerHTML=controls+`<div class="bubble">${b('hint',practice?'bird':'audioHint','手勢及語音提示','bird')}<span class="txt">${text}</span></div>`;Wharf.stamp($('message'));
 }
 function pointerAt(x,y){
  clearTimeout(gestureTimer);
  $('fx').innerHTML=`<div class="gesture" style="left:${x}px;top:${y}px">${I('hand')}</div>`;
  gestureTimer=setTimeout(()=>$('fx').innerHTML='',3300);
 }
 function hint(){
  const p=current();let sel;
  if(p){
   const a=suggestion(p);
   sel=a==='choice'?'[data-v="keep"]':a==='divide'?'[data-v="one"]':`#tools [data-v="${a}"]`;
   }else sel=mode==='home'?(A.querySelector('.zoneAlert,.quick.clinic,.quick.cutReason')?'.zoneAlert,.quick.clinic,.quick.cutReason':'.quick.leaf'):mode==='move'&&!source?'[data-slot="6"]':'#spots button.valid';
  const el=A.querySelector(sel)||A.querySelector('#tools button');
  if(el){const r=el.getBoundingClientRect(),g=A.getBoundingClientRect();pointerAt(r.x+r.width*(el.classList.contains("quick")?.85:.5)-g.x,r.y+r.height*.44-g.y)}
 }
 function shortcut(p){
  if((p?.exam||p?.rot&&!practice)&&!p.offer)return 'clinic';
  if(p&&!p.offer&&G.unreadCut(p))return 'cutReason';
  if(p&&!p.offer&&(p.peck||p.rot||p.wet===2))return G.recommend(s,p);
  if(p?.ivory&&!p.offer&&p.phase==='idle'&&p.ivory!=='kept')return 'trait';
  if(p?.bloom&&!p.offer&&p.phase==='idle'&&!['trimmed','rising'].includes(p.bloom))return 'flowers';
  if(G.canPrune(s,p))return G.canPrune(s,p);
  if(!p||p.offer||p.due||p.wet||!G.ready(p)||!G.space(s)||G.needsPot(p)||!G.suitable(s,p)||p.kind===1&&G.leaves(p).length<=4)return '';
  return ['cut','leaf','offset'][p.kind]
 }
 let preferTable=false,tagsFolded=false;
 // Local viewing preference only. It never changes a plant or a room save.
 const tagPreference=G.key+'.photo-quiet';
 try{tagsFolded=localStorage.getItem(tagPreference)==='1'}catch{}
 function aloneOnBench(){
  if(mode!=='home'||practice||s.firstSpecies===undefined||s.land.some(c=>c.decor||c.base||c.plan))return null;
  const shown=s.plants.filter(q=>q.slot>=0&&!q.park);
  return shown.length===1?shown[0].slot%G.N:null
 }
 function populateSpots(){
  if(showingSeed())return seedTargets();
  const active=mode!=='home';
  const only=!active&&!practice&&s.plants.filter(q=>q.slot>=0&&!q.park).length===1;
  const lens=aloneOnBench()!==null,close=lens&&!preferTable;
  const frame=lens?`<button class="tableLens" data-a="frame" aria-label="${close?'看全桌':'近看這盆'}">${Wharf.icon(close?'table':'zoom')}<span>${close?'全桌':'近看'}</span></button>`:'';
  $('spots').classList.toggle('closeTable',close);
  $('spots').innerHTML=s.land.map((cell,i)=>{
   const pots=G.zone(s,i),p=pots[0],target=source&&p?.id===source;
   const ok=mode==='place'?!cell.decor&&!p?.display&&pots.length<G.Zone:mode==='move'?source?!cell.decor:!!p:mode==='build'?typeof edit==='number'||!p:false;
   let marker='';
   if(active){
    if(target)marker=Wharf.icon('yes');
    else if(ok)marker=Wharf.icon(mode==='move'&&p?'move':'add');
    else if(cell.decor||p)marker=Wharf.icon('close');
   }else if(!p&&!cell.decor)return '';
   const title=p?fullName(p):cell.decor?'調整擺設':'這一格';
   const action=!active&&pots.length===1&&shortcut(p);
   const both=action&&['cut','leaf'].includes(action)&&G.canTake(s,p)&&G.canTop(s,p);
   const other=both&&(action==='cut'?'leaf':'cut');
   const pair=other&&!practice&&only;
   const quickIcon=type=>type==='clinic'?Wharf.icon('survey'):type==='cutReason'?Wharf.icon('cut'):type==='trait'?Wharf.icon('sprout'):type==='flowers'?Wharf.icon('plant'):Wharf.icon(careIcon[type]||type);
   const twin=type=>{
    const main=type===action,alignment=type==='leaf'?'first':'second';
    const cls=pair?'quick paired '+alignment+' '+type:main?'quick twin '+type:'secondTip';
    return `<button class="${cls}" data-a="${main?'quick':'quickAlt'}" data-tool="${type}" data-v="${p.id}" ${pair?'data-anchor="'+i+'"':''} aria-label="${title} ${actions[type]}">${quickIcon(type)}</button>`
   };
   const badge=both&&!practice?
    (pair?twin('leaf')+twin('cut'):`<div class="cutTag" data-anchor="${i}" role="group" aria-label="${title}">${twin('leaf')}${twin('cut')}</div>`):
    action?`<button class="quick ${action}${both?' dual':''}" data-a="quick" data-v="${p.id}" data-anchor="${i}" aria-label="${title} ${actions[action]}${both?'，也可切換取葉或砍頭':''}">${quickIcon(action)}${both?'<i>'+quickIcon(other)+'</i>':''}<span class="txt">${action==='leaf'?'拔葉':actions[action]}</span></button>`:'';
   const plaque=only&&p?`<span class="clayName">${nickname(p)||G.profile(p).name}</span>`:'';
   return (pots.length>1&&!active?zoneMarker(i,pots):badge)+`<button data-a="slot" data-slot="${i}" data-v="${i}" aria-label="${title}" class="spot ${ok?'valid':''} ${target?'source':''} ${active?'editing':''} ${p?'planted':''}" >${marker}${plaque}${!active&&p&&G.giant(p)?`<span class="spark" aria-label="展示株">${Wharf.icon('rosette')}</span>`:''}</button>`;
  }).join('')+frame+(active||close?'':`<button data-a="roof" class="spot roof" aria-label="切換棚頂與桌框顏色"></button>`);
  const showSwitch=!active&&!practice&&!only&&$('spots').querySelector('.cutTag,.quick.leaf,.quick.cut,.quick.offset,.spark');
  $('spots').classList.toggle('tagsFolded',!!showSwitch&&tagsFolded);
  if(showSwitch)$('spots').insertAdjacentHTML('beforeend',`<button class="tableLens markerLens" data-a="toggleTags" aria-label="${tagsFolded?'顯示繁殖盆牌':'收起繁殖盆牌'}" aria-pressed="${!tagsFolded}">${Wharf.icon(tagsFolded?'placard':'foldTag')}<span>${tagsFolded?'盆牌':'收牌'}</span></button>`);
 }
 // Keep the plant and each tool individually tappable. A small label sits
 // in the gap between rows, with a short stem pointing back at its own pot.
 function plantPin(pos,desired,tag,plants,placed,frame){
  const half=tag?Math.min(42,Math.max(26,frame.column*.425)):22,margin=half+1;
  const stride=Math.max(28,Math.min(42,frame.column*.43)),rise=Math.min(43,Math.max(24,frame.row*.52));
  const left=frame.turn>=0?-1:1;
  const crowded=plants.length>4||plants.some(q=>q!==pos&&Math.abs(q.y-desired)<36&&Math.abs(q.x-pos.x)<half+18);
  const baseX=crowded?left*stride:0,baseY=crowded?-rise:desired-pos.y;
  let best=Infinity,answer;
  // A fixed ordering breaks ties the same way across consecutive renders.
  const options=[[baseX,baseY],[left*stride,-rise],[-left*stride,-rise],[0,desired-pos.y],
   [left*31,-28],[left*34,-19],[-left*31,-28],[-left*34,-19],[0,-41],[0,-33],
   [left*38,-9],[-left*38,-9],[left*28,-35],[-left*28,-35],[left*21,-23],[-left*21,-23]];
  for(const [dx,dy] of options){
   const x=Math.min(frame.w-margin,Math.max(margin,pos.x+dx)),y=Math.max(frame.wide?Math.min(95,frame.h*.213):98,pos.y+dy);
   let cost=Math.abs(pos.x+baseX-x)+Math.abs(pos.y+baseY-y);
   for(const q of plants){
    const ex=Math.abs(q.x-x),ey=Math.abs(q.y-y);
    const distance=tag?Math.hypot(Math.max(0,ex-19),Math.max(0,ey-8))-7:Math.hypot(ex,ey)-19;
    if(distance<0)cost+=2e4-distance*800;
    else cost+=Math.max(0,10-distance)**2*2
   }
   for(const q of placed){
    const ex=Math.abs(q.x-x),ey=Math.abs(q.y-y);
    if(ex<half+q.half+1&&ey<37)cost+=Math.min(half+q.half+1-ex,37-ey)*42
   }
   if(cost<best){best=cost;answer={x,y,half}}
   if(best===0)break
  }
  placed.push(answer);return answer
 }
 function locate(){
  if(mode==='craft')return locateCraft();
  if(mode==='pouring')return locateWater();
  if(mode==='framing')return locatePicture();
  if(mode==='yard'){yardLocate();return}
  if(mode==='clinic'||mode==='reviewCare'){clinicSpots();return}
  if(mode==='bench'){
   if(picking?.type==='cut'){locateCutLine();return}
   if(picking?.type==='cluster'){headLocate();return}
   if(picking?.basal){placeLowerLeaves();return}
   if(picking?.type==='weed'){grassLocate();return}
   for(const t of $('spots').querySelectorAll('[data-leaf]')){
    const pos=view.project(+t.dataset.leaf*.78,.51,1.17);
    t.style.left=pos.x+'px';t.style.top=pos.y+'px';
   }
   return;
  }
  const spots=view.targets();
  if(!spots.length)return;
  const w=A.clientWidth;
  const cells=$('spots').querySelectorAll('[data-slot]'),placed=[],plants=[];
  cells.forEach(el=>{
    const pos=spots[+el.dataset.slot];plants.push(pos);
    el.style.left=pos.x+'px';el.style.top=pos.y+'px';
    if(pos.bottom)el.style.setProperty('--labelY',Math.min(pos.bottom-pos.y+13,A.clientHeight-pos.y-144)+'px');
    el.style.setProperty('--hit',(view.isClose()?Math.max(88,Math.min(pos.width||w*.335,A.clientHeight*.31)):Math.max(44,Math.min(w*.144*view.zoom(),90)))+'px');
  });
  const frame=!practice&&mode==='home'&&!view.isClose()&&cells.length>1?view.lattice():null;
  $('spots').querySelectorAll('[data-anchor]').forEach(el=>{
   if(tagsFolded&&$('spots').classList.contains('tagsFolded')&&el.matches('.cutTag,.quick.leaf,.quick.cut,.quick.offset'))return;
   const pos=spots[+el.dataset.anchor];
   let x=pos.x,y=pos.y-23-Math.min(w*.104*view.zoom(),90);
   const slot=+el.dataset.anchor,plan=s.land[slot]?.plan;
   if(plan&&(plan.shade||plan.cover||plan.air||plan.lamp||G.indoor(plan)))y-=Math.min(w*.085,32)*view.zoom();
   const pin=!!frame&&!el.classList.contains('paired');
   el.classList.toggle('pinned',pin);
   if(pin){
    if(frame.wide)y=pos.y-Math.min(frame.row*.56,frame.h*.114);
    if(el.classList.contains('cutTag'))el.style.setProperty('--pinHalf',Math.min(42,Math.max(26,frame.column*.425))+'px');
    const picked=plantPin(pos,y,el.classList.contains('cutTag'),plants,placed,frame);
    x=picked.x;y=picked.y;
    el.style.setProperty('--tip',Math.max(-15,Math.min(15,(pos.x-x)*.49))+'px');
    el.style.setProperty('--lean',Math.atan2(x-pos.x,pos.y-y)+'rad');
   }else if(spots.some((o,i)=>i!==+el.dataset.anchor&&G.at(s,i)&&Math.abs(x-o.x)<32&&Math.abs(y-o.y)<32)){
    y=pos.y-29;x+=pos.x<w/2?-22:22
   }
   if(el.classList.contains('paired')){
    const mid=Math.max(48,Math.min(w-48,x));
    x=mid+(el.dataset.tool==='cut'?23:-23);
    y+=Math.min(10,w*.02);
   }
   if(view.isClose())y=Math.max(109,(pos.top||pos.y-58)-42);
   el.style.left=x+'px';el.style.top=y+'px'
  });
  const house=A.querySelector('.roof');
  if(house){const a=spots[1],b=spots[4];house.style.left=(a.x+(a.x-b.x)*1.5)+'px';house.style.top=(a.y-(b.y-a.y)*1.81)+'px'}
 }
 view.onRender(locate);
 function makeHome(render=true){
  wrong=false;header();clearTimeout(gestureTimer);$('fx').innerHTML='';
  const changed=view.tableLens(preferTable?null:aloneOnBench());
  if(showingSeed())$('spots').classList.remove('closeTable');
  populateSpots();
  if(showingSeed())return startSeed();
  const stash=s.plants.filter(p=>!p.park&&p.slot<0).length;
  $('side').innerHTML=b('zoom','zoom','放大')+b('reset','reset','回正視角');
  if(mode==='home'){
   $('tools').innerHTML=`<div class="bar">${tool('zones','plant','盆架')}${tool('palette','build','建造')}${practice?'':tool('waterDesk','hose','澆水','hose')}${tool('move','move','搬家','',true)}${tool('nursery','plant',stash&&!practice?'花房 '+(stash>99?'99+':stash):'花房')}${stash&&practice?'<i class="noticeDot"></i>':''}</div>`;

   bubble(A.querySelector('.zoneAlert,.quick.clinic,.quick.cutReason')?'有盆栽要查看，點提示找它':stash?'花房有新苗，幫它找位置':A.querySelector('.quick')?'點盆栽上的圖示，開始繁殖':'點盆架放多肉，點盆栽照護');
  }else{
   const label=mode==='build'?(practice?'點要設置的位置':labels[paletteItems.indexOf(edit)]+' · 每區 🪙 '+G.construction[edit]):mode==='place'?'點空位安置新盆':source?'箭頭微調，點另一格搬家或互換':'選一盆，再點新位置';
   const change=mode==='build'?'palette':mode==='place'?'nursery':'move';
   $('tools').innerHTML=`<div class="bar">${tool('home','close','離開')}${tool(change,mode==='build'?edit:mode==='place'?'plant':'move',mode==='move'?'重選':'換一種','',true)}${net&&mode==='move'&&waitingPots().length?tool('batchMove','plant','一起上架',-1):''}${tool('home','yes','完成')}</div>`;
   bubble(label);
  }
  weatherHome();pawBadge();
  if(render||changed)view.garden(s);else locate();
  if(mode==='home'&&s.guide){hint();s.guide=false}
  showGuide();save();
 }
 function home(){
  endCraft();
  if(wetDesk)releaseWater();
  if(folio){folio=null;A.classList.remove('photograph');view.tableLens(null);view.reset()}
  picking=null;patrolReturn=false;
  dismiss();s.focus=0;mode='home';source=0;dest=null;edit=null;stopVoice();makeHome();
 }
 const stageName=q=>G.flowerNames[q.bloom]||'養成中';
 function flowerSample(i,bloom='open'){
  const q={...samplePlant(i),size:6,pot:2,bloom};
  if(i===69)q.blush=.72;
  return q
 }
 function blossomCard(q,name,small,a,v,extra=''){
  return `<button class="floraCard" data-a="${a}" data-v="${v}" ${extra}><img src="${view.portrait(q)}" alt=""><span>${name}<small>${small}</small></span></button>`
 }
 function bloomLibrary(){
  const records=s.flowers||[],entries=Object.keys(G.flowers).map(Number);
  const list=entries.map(i=>{
   const record=records.find(r=>r.sp===i);
   const demo=flowerSample(i);
   if(record)Object.assign(demo,record);
   return blossomCard(demo,G.flora[i].name,record?`✓ 第 ${record.day} 天 · ${record.rounds} 次`:'圖鑑示意',bloomDemo?'flowerVisit':record?'flowerMemory':'plantInfo',i)
  }).join('');
  open('花信簿 · '+records.length+' / '+entries.length,`<div class="data">${bloomDemo?'<a href="?village">🏡 回新手村</a>':'<a href="?bloom">🌷 新手村 · 開花</a>'}${btn('album','📷 相簿')}</div><p class="fine">${bloomDemo?'點一盆觀察花期。新手村的收藏和花園分開。':'每款留下最近盛開的樣子，離開時開過也會記下來。'}</p><div class="petalGrid">${list}</div>`)
 }
 function flowerMemory(i){
  const r=s.flowers?.find(o=>o.sp===i);if(!r)return;
  const q={...flowerSample(i),...r};
  open('花信簿 · '+G.flora[i].name,`<div class="memory"><img src="${view.portrait(q)}" alt=""><b>第 ${r.day} 天 · #${r.source}</b><em>${G.flora[i].latin}</em><small>依花期紀錄重繪 · 共 ${r.rounds} 次</small></div>
   <p>${G.flowers[i][1]}</p>${G.by(s,r.source)?btn('enter','🪴 回到這盆',r.source):''}
   <div class="data">${btn('bloomLibrary','花信簿')}${btn('plantInfo','圖鑑',i)}</div>`)
 }
 function flowerVisit(i){
  if(!bloomDemo||!G.flowers[i])return;
  let q=s.plants.find(q=>G.species(q)===i&&q.bloom);
  if(!q){
   q=G.birth(s,G.flora[i].kind,-1,0,'新手村 · 開花',6);
   if(!q)return alertBox('花房已滿');
   Object.assign(q,{sp:i,site:2,guard:false,bloom:'bud',cycles:3,blush:i===69?.84:0})
  }
  enter(q.id)
 }
 function flowers(){
  const p=current(),stage=p.bloom,k=G.flap(p),i=G.species(p),data=G.flower(p);
  if(!data)return;
  const opt=(a,i,t)=>b('flowerAct',i,t,'wide',a,true);
  const wait=p.wet===2||p.peck||p.rot;
  let body='';
  if(wait)body=btn('close','回去先處理 · '+actions[G.recommend(s,p)]);
  else{
   if(stage==='bud')body+=opt('keepFlower','plant','留下花梗');
   if(stage==='rising')body+=practice?opt('openDemo','clock','🌼 觀察開花'):`<p>約 ${Math.max(1,Math.ceil((p.flowerAt-now())/60000))} 現實分鐘後開放</p>`;
   if(G.prolific(p)&&!p.bractTaken&&['bud','rising','open'].includes(stage))body+=opt('bract','leaf','取花梗苞片 → 葉插');
   if(['bud','rising'].includes(stage))body+=opt('trimFlower','cut','摘除花梗');
   if(stage==='open'||stage==='faded'){
    if(stage==='open'&&!practice)body+='<small>再過約 '+Math.max(1,Math.ceil((p.fadeAt-now())/60000))+' 現實分鐘花謝。花信簿已收錄。</small>';
    body+=p.wet?'<p>等盆底乾後再整理花梗。</p>':opt('flowerDone','cut',k?'整理花後 · 母蓮座衰退':i===53?'整理花後 · 保留旁枝':stage==='open'?'摘下花序':'整理殘花')
   }
   if(stage==='spent'){
    body+=opt('savePup','pot','側芽分盆 · 用 1 組盆土');
    body+=p.keepSafe?'<p>解除珍藏後，還可選擇在原盆續養。</p>':btn('askPup','🌱 留在原盆續養')
   }
   if(stage==='retired'){
    if(G.by(s,p.offspring.at(-1)))body+=btn('enter','🌱 去看側芽',p.offspring.at(-1));
    body+=p.keepSafe?'<p>解除珍藏後才能回收空盆。</p>':btn('askRetire','♻ 回收空盆，保留花信')
   }
   if(!stage||stage==='trimmed')body+=`<p>健康生長 ${Math.min(2,p.flowerCare||0)}/2 輪　大小 ${p.size}/6${k&&p.heads>1?'　需單頭':''}</p>`
  }
  const other={...p,bloom:stage==='open'?'bud':'open',guard:false,phase:'idle'};
  const top=`<div class="flowerHero"><img src="${view.portrait(other)}" alt=""><div><b>${stage==='open'?'含苞':'盛開'}示意</b><small>${data[1]}</small></div></div>`;
  const quick=bloomDemo?`<div class="demoGarden">${[[2,'秋冬唐印'],[4,'綠葉試砍'],[5,'子持白蓮']].filter(([id])=>G.by(s,id)).map(([id,t])=>`<button data-a="enter" data-v="${id}">${t}</button>`).join('')}</div>`:'';
  if(['bud','rising','open','faded'].includes(stage))body+=btn('bloomLens','🔎 賞花 · 旋轉特寫');
  open(G.profile(p).name+' · '+stageName(p),top+`<div class="petalActions">${body}</div>`+quick+
    btn('bloomLibrary',bloomDemo?'🌷 換一款試開花':'🌷 打開花信簿')+
    `<details><summary>花期與照護依據</summary><p>${G.careText(i,s)}</p><p>季節是來源記載的環境，未換算臺灣花期。遊戲滿 6 階且健康生長至少兩輪、沒有徒長時才出花芽。留梗後 120 現實分鐘開花，維持 4 遊戲天。花數、時間與成活率為遊戲設定，摘梗不保證延壽。</p><a target="_blank" rel="noopener" href="${data[2]}">查閱花形資料 ↗</a>${i===53?'<a target="_blank" rel="noopener" href="https://hort.extension.wisc.edu/articles/aeonium/">蓮座花後變化 ↗</a>':''}</details>`+
    (bloomDemo?b('bloomRestart','reset','重新觀察花期','wide','',true):''))
 }
 async function retireMother(){
  const p=current();
  if(!p||p.bloom!=='retired')return;
  if(net){if(!await request({op:'retire',id:p.id}))return}
  else if(!G.retire(s,p))return;
  home();alertBox('已回收育苗盆 ×1，側芽與花信保留')
 }
 function work(effect='',demo=false){
  if(wetDesk)releaseWater();
  picking=null;
  const p=current();
  if(!p){home();return}
  dismiss();mode='bench';header();wakeWeather();$('spots').innerHTML='';$('fx').innerHTML='';
  const q=suggestion(p);
  let which=[q],text=q==='wounds'?(G.topTrouble(p)?'檢查頂芽底端':'看看母樁傷口'):copy[p.phase]||copy[q];
  if(p.phase==='choice')which=p.baseTray?['keep']:['keep','split'];
  if(p.phase==='divide')which=['back','one','several'];
  if(p.phase==='select'){
   which=p.id%2?['whole','broken']:['broken','whole'];
   if(wrong)text='葉基缺了一塊，換一片';
   $('spots').innerHTML=which.map((v,i)=>`<button class="spot leafHit" data-a="act" data-v="${v}" data-leaf="${i*2-1}" aria-label="${actions[v]}">${wrong&&v==='broken'?I('close'):''}</button>`).join('');
  }
  if(p.phase==='rooted'&&(G.route(p)===1||p.stalk))text=copy.sprout;
  if(p.phase==='idle'&&['cut','leaf','offset'].includes(q))which=[q,'water'];
  if(p.phase==='idle'&&q==='clock')which=['clock','water'];
  if(p.phase==='idle'&&q==='water'&&G.ready(p)&&G.space(s))which=['water',['cut','leaf','offset'][p.kind]];
  if(p.phase==='idle'&&q==='camera')which=['camera','water',...(G.ready(p)&&G.space(s)?[['cut','leaf','offset'][p.kind]]:[])];
  if(q==='lamp'||q==='shade'){which=[q,'water'];text=q==='lamp'?'光線偏弱，注意新葉間距':'光線太強，先避開直曬'}
  if(q==='drain'||q==='repot')text=copy[q];
  if(q==='water'&&G.slowing(s,p))text=G.season(s)+'季慢長 · 先看盆底再補水';
  if(p.phase==='idle'&&q==='water'&&p.heads>1)text='群生長大中，盆乾再澆水';
  const waiting=!practice&&p.due,prune=G.canPrune(s,p);
  if(!waiting&&prune&&!which.includes(prune))which.push(prune);
  if(waiting)text=({dry:'傷口穩定中',splitdry:'側芽傷口穩定中',root:'插穗發根中',splitroot:'側芽發根中',stump:'等待側芽',shoot:'側芽長大中',rooted:'等待出芽',bud:'分株適應中'})[p.phase]||'盆土回乾中，先不用澆水';
  if(waiting&&p.phase==='idle'&&G.moisture(p,now())<=.5)text='表層已乾，點「看盆」查盆底';
  if(!['choice','divide'].includes(p.phase)&&G.basal(p).length&&prune==='leaf')text='母樁可取葉，也能留下等側芽';
  if(G.partner(p))text=(p.stalk?'🍃 母樁葉':'🪴 母樁與頂芽')+' · 右側切換苗盤';
  if(p.trayIds||G.checkedBases(p.slip))text=(p.trayIds?'🍃 '+p.trayIds.length+' / '+p.harvest+'　':'')+({dry:G.checkedBases(p.slip)?'帶芽點 · 等傷口穩定':'完整葉，等傷口穩定',tray:'整批放上苗盤',root:'發根中',rooted:'已發根，等小芽',bud:'出芽了，一起分盆'}[p.phase]||text);
  if(p.kind===1&&p.phase==='idle'&&G.leaves(p).length<=4)which=which.filter(a=>a!=='leaf');
  if(G.profile(p).shape==='stones'){
   which=which.filter(a=>a!=='water');
   if(q==='molt'||p.rest)text=p.rest?'換葉中 · 觀察中央新葉，不補水':'觀察裂縫中的新葉 · 換葉情境'
  }
  if(G.canTake(s,p)&&!waiting&&!which.includes('leaf'))which.push('leaf');
  if(G.canTop(s,p)&&!waiting&&!which.includes('cut'))which.push('cut');
  if(p.phase==='idle'&&p.offsetWait&&q==='water')text='側芽再長 '+p.offsetWait+' 輪 · 盆乾再補水';
  if(G.benchCount(p)>1&&q==='pot'){
   which.unshift('potOne');
   text='🌱 '+G.benchCount(p)+' 苗 · 🪴 '+(practice?'已備好材料':'材料可種 '+Math.min(...s.goods.slice(0,3))+' 盆')
  }
  if(!practice&&G.wateringReason(s,p,now()))which=which.filter(a=>a!=='water');
  if(G.finished(p))which=[];
  if(G.blockedPlant(p)&&p.phase==='idle'&&p.wet!==2){which=[];text=clinicLabel(p)}
  if(practice&&q==='clock'&&p.soaked&&G.raining(s,p,now()))which=which.filter(a=>a!=='clock'&&a!=='water');
  let buttons=waiting?sunClock(p):which.map(a=>a==='water'&&!practice?tool('waterDesk','can','澆水','can',a===q):a==='wounds'?careButton('woundView',G.topTrouble(p)?'🍃 搶救':'🪴 切口',G.topTrouble(p)?'top':'base','tool main woundMain'):tool('act',careIcon[a]||a,a==='pot'&&G.benchCount(p)>1?'全部分盆':actions[a],a,which.length===1||which.length===2&&a===q&&!['whole','broken'].includes(a))).join('');
  if(waiting&&G.canTake(s,p)&&prune!=='leaf')buttons+=tool('act','leaf','拔葉','leaf');
  if(waiting&&G.canTop(s,p)&&prune!=='cut')buttons+=tool('act','cut','砍頭','cut');
  if(waiting&&prune)buttons+=tool('act',prune,prune==='leaf'?'拔葉':'砍頭',prune);
  if((p.exam||p.rot&&!practice)&&p.phase==='idle')buttons+=careButton('clinic',Wharf.icon('survey')+'<span class="txt">檢查</span>',p.id,'tool main');
  if(G.clusterable(p)&&G.space(s)>0)buttons+=tool('pickHeads','group','挑側芽');
  $('tools').innerHTML=`<div class="bar ${p.phase==='select'?'compare':''}">${buttons}</div>`;
  $('side').innerHTML=`${b('paint','color','換盆色')}${b('family','plant','親株與小苗')}${b('moveHere','move','選擇位置')}`;
  if(clusterDemo)$('side').innerHTML+=b('clusterReset','reset','從頭再來');
  if(G.partner(p)||p.pending?.length)$('side').innerHTML+='<button data-a="act" data-v="nextBatch" aria-label="切換苗盤" class="trays">↻ 🪴'+(G.partner(p)?p.stalk?'✂️':'🍃':p.pending.length+1)+'</button>'+careButton('trayPanel','苗盤','', 'trays','aria-label="所有苗盤"');
  if(p.phase==='idle'&&!p.exam&&!p.rot&&!p.peck&&!G.finished(p)){
   $('side').innerHTML+=careButton('gearBook',cashIcon(p),p.id,'guard','aria-label="防護設備和鄰居代顧"');
   if(waiting&&p.wet===1)$('side').innerHTML+='<button data-a="act" data-v="water" aria-label="再次澆水" class="extraWater">'+I('water')+'+</button>';
   if(G.basal(p).length&&G.space(s))$('side').innerHTML+=b('baseLeaf','leaf','母樁剩葉')
  }
  if(p.floodDue)text='積水中 · 先排水，久濕可能爛根';
  else if(G.canFinishPour(p))text='表土微濕 · 可補水';
  else if(waiting&&p.phase==='idle'&&p.dose?.amount>100)text='盆土偏濕 · 先等回乾';
  bubble(text||'繼續觀察');displayTime();
  if(G.flowering(p)&&!p.exam&&p.phase==='idle'&&(p.bloom||bloomDemo)){
   const caption=p.bloom==='bud'?'花芽 · 留花或摘除':p.bloom==='spent'?'花後 · 安置側芽':p.bloom==='retired'?'已分盆 · 回收空盆':p.bloom?stageName(p):'花期與株形';
   if(p.rot||p.peck||p.wet===2||!bloomDemo&&(q==='repot'||q==='lamp'||q==='shade'||waiting)){
    $('side').innerHTML+='<button data-a="flowers" aria-label="'+caption+'">🌼</button>'
   }else $('message').innerHTML='<button class="bubble floralHint" data-a="flowers">🌼 <span class="txt">'+caption+'</span> ›</button>'
  }
  if(!['select','dry','tray','root','rooted','bud','splitdry','splittray','splitroot','splitready'].includes(p.phase))$('side').innerHTML+='<button data-a="orbit" aria-label="旋轉一圈">360°</button>';
  if(net&&pluckableGrass(p))$('side').innerHTML+=careButton('weed',Wharf.icon('sprout')+'<small>拔草</small>',p.id,'sunSide','aria-label="拔雜草"');
  if(!net&&!G.finished(p)){
   const weed=grassCount(p),pour=p.soaked&&G.raining(s,p,now());
   if(weed||p.tipped||pour||p.rescued){
    const weatherAction=careButton('sky',p.rescued?'🏠 暫避中':pour?'🌧 淋雨中':'🌦 天氣');
    const aux=[p.tipped?careButton('secure','🪴 扶正',p.id):'',weed?careButton('weed','🌱 拔草 ×'+weed,p.id):'',pour||p.rescued?weatherAction:''].join('');
    const old=$('message').querySelector('[data-a="flowers"]');
    if(old)$('side').innerHTML+=careButton('flowers','🌼');
    $('message').innerHTML='<div class="gardenJobs">'+aux+'</div>'
   }
  }
  if(p.phase==='idle'&&!G.finished(p))$('top').innerHTML+='<button data-a="exhibit" class="enjoy">賞株</button>';
  cutStage(p);growBadge(p);cuttingBar(p);
  if(p.lastVisit||p.peck||p.askew||net&&p.tipped)$('side').innerHTML+=careButton('yardView',iconFor(p),p.id,'yardGuard','aria-label="查看腳印和落葉"');
  if(!G.finished(p)&&p.phase==='idle')$('top').innerHTML+=careButton('clinic',Wharf.icon('survey')+(G.visibleCase(p)?' !':''),''+p.id,'careShortcut'+(G.visibleCase(p)?' alertCase':''),'aria-label="巡診檢查"');
  if(G.variation(p)&&p.phase==='idle')$('top').innerHTML+=careButton('traitView',traitIcon[G.variation(p)]+(p.ivory?' 白芽':' '+G.traitName(p)),p.id,'traitShortcut');
  if(patrolReturn)$('top').innerHTML+=careButton('patrolBack','‹ 巡園','','patrolBack');
  else if(p.slot>=0&&G.zone(s,p.slot%G.N).length>1)$('top').innerHTML+=careButton('rackBack','‹ 盆架','','patrolBack');
  if(!practice)$('side').querySelectorAll('[data-a=paint],[data-a=moveHere],[data-a=family],[data-a=gearBook],.extraWater').forEach(el=>el.remove());
  if(!practice&&which.includes('water')&&!waiting&&!G.wateringReason(s,p,now())){
   $('side').innerHTML+='<button class="bathShortcut" data-a="waterDesk" data-v="basin" aria-label="提起這盆泡盆，或換其他澆水工具">'+Wharf.icon('basin')+'<span>泡盆</span></button>'
  }
  if(!practice&&G.canFinishPour(p)){
   $('side').innerHTML+='<button class="bathShortcut" data-a="waterDesk" data-v="can" aria-label="細嘴壺補水">'+Wharf.icon('can')+'<span>補水</span></button>'
  }
  if(net)$('side').innerHTML+=sunButton(p);
  sizeBenchTools();
  if(effect!=='confirmedCut')view.observe(livePlant(p),effect);
  save();if(practice&&demo&&!waiting&&!G.unreadCut(p))hint();if(!G.unreadCut(p))voice();
  if(effect==='grow'&&q==='camera'){
   $('fx').innerHTML='<div class="shine"><i>✦</i><i>✧</i><i>✦</i></div>';
  }
 }
 function enter(id){const q=G.by(s,id);if(net&&q?.offer)return board();if(!q){dismiss();alertBox('這盆已售出');return}if(q.park&&net)return arrangeGarden({op:'visitGarden',index:q.park[0]},()=>enter(id));if(q.park)G.visit(s,q.park[0]);s.focus=id;wrong=false;work('',!G.by(s,id).cut&&G.by(s,id).phase==='idle')}
 const paletteItems=[0,1,2,3,4,5,'flowers','swing','fountain','tree'];
 const labels=['清空設施',...G.grounds.slice(1),'小花叢','鞦韆','噴泉','花樹'];
 function palette(cell=null){
  dest=cell;
  const price=v=>practice?'':Wharf.cash(G.construction[v]);
  const controls=net&&mode==='home'?'<div class="craftShortcuts">'+['dish','moss','picket'].map(k=>careButton('walkGo',walkArt(k)+walkTitle[k],k)).join('')+'</div>':net?'':`<div class="climateNav">${careButton(cell!==null?'environment':'climateMap',Wharf.icon('lamp')+'架區環境',cell??'')}${careButton('sky',Wharf.icon('sky')+'天氣站')}</div>`;
  const choices=paletteItems.slice(1).map((v,i)=>`<button data-a="build" data-v="${i+1}" class="choice" aria-label="${labels[i+1]}${practice?'':' '+G.construction[v]+' 金幣'}"><span data-sample="${i+1}"></span><b>${labels[i+1]}</b>${price(v)}</button>`).join('');
  const helpers=`<div class="fitControls">
   <button data-a="build" data-v="0" class="choice">${Wharf.icon('clear')}<span>清空設施</span></button>
   <button data-a="roof" class="choice">${Wharf.icon('color')}<span>換棚色</span></button>
  </div>`;
  const lead=practice?'新手村提供設施。':(s.roomOnly||s.firstSpecies!==undefined)&&s.page===0?'起始園每區第一盆免開架費，新架首次使用 20 金幣。':'標價按區收取，新架首次使用另付 20 金幣。';
  open(practice?'新手村 · 布置花園':'布置花園　'+Wharf.cash(s.cash.toLocaleString('zh-TW')),
   `<div class="fittings">${controls}<div class="grid">${choices}</div>${helpers}
    <p class="txt">${lead}木架、遮陰棚、植物燈架和花圃可放盆。擺設會占用整區。換棚色只改外觀。</p></div>`);
  const queue=[...modal.querySelectorAll('[data-sample]')];
  function furnish(){
   const el=queue.shift();if(!el?.isConnected||!modal.open)return;
   const img=new Image();img.alt='';img.src=view.portrait({furniture:paletteItems[+el.dataset.sample]});el.append(img);
   if(queue.length)requestAnimationFrame(furnish)
  }
  requestAnimationFrame(furnish);
 }
 const nameIcons=['plant','leaf','offset'];
 function list(plants,kind='family'){
  return plants.length?collection(plants,kind,q=>plantTile(q)):''
 }
 function nursery(){
  if(practice)return open('新手村 · 花房',btn('atlas','📖 收藏圖鑑')+list(s.plants)+gateLinks());
  const waiting=s.plants.filter(p=>!p.park&&p.slot===-1);
  open('花房',moveCall()+(waiting.length?`<h3 class="txt">待安置 · ${waiting.length} 盆</h3>${list(waiting,'waiting')}`:'')+
    `<div class="trayLinks">${setRow('shop','plants',Wharf.icon('shop')+' 選購多肉')}${setRow('atlas',0,Wharf.icon('journal')+' 圖鑑')}</div><h3 class="txt">已在花園</h3>${list(s.plants.filter(p=>p.slot>=0),'placed')}<small>全園與花房共用 ${G.capacity(s)} 盆的空間。</small>`);
 }
 function startMove(id){
  s.focus=0;source=id;mode='move';dismiss();makeHome();
 }
 let zoneId=0,rackPage=0,rackPick=-1;
 const rackBtn=(a,v,t,flag='')=>`<button data-a="${a}" data-v="${v}" ${flag}>${t}</button>`;
 function rackMap(){
  rackPick=-1;
  open('選架區 · '+isles[s.page],moveCall()+`<div class="zoneGrid">${s.land.map((c,i)=>{
   const group=G.zone(s,i);
   return rackBtn('zone',i,`${i+1} 區<small>${c.decor?'擺設':group[0]?.display?'展示台':group.length+' / 600'}</small>`,c.decor?'disabled':'')
  }).join('')}</div><p>每區 12 架，每架 50 個位置。${net?'各架共用容量，每擴建一園多 50 盆。':''}</p>`)
 }
 function showRack(i=zoneId,page=0){
  zoneId=i;rackPage=page;rackPick=-1;
  const pots=G.zone(s,i),map=new Map(pots.map(q=>[q.slot,q])),solo=pots.length===1&&pots[0].display;
  const grid=Array.from({length:25},(_,j)=>{
   const n=page*25+j,id=i+n*G.N,q=map.get(id),signal=q&&rackNeed(q);
   return rackBtn('seat',id,q?`<span data-portrait="${q.id}"></span><i>${signal?signal.icon:attention(q)?'⚠':q.wet?'💧':shortcut(q)==='cut'?'✂':shortcut(q)==='leaf'?'🍃':''}</i><small>#${q.id}</small>`:`＋<small>${1+n%50}</small>`,`${!q&&solo?'disabled':''} ${signal?'class="rackHelp"':''} aria-label="${q?tag(q)+(signal?' '+signal.label:''):'空位 '+(1+n%50)}"`)
  }).join('');
  open(`${i+1} 區 · ${pots.length} 盆`, `${dishActions(i)}${mode==='home'&&!solo?moveCall(i+page*25*G.N):''}${rackCallout(pots)}<div class="rackMenu">${rackBtn('zones',0,'全園')}<select id="rackNum" aria-label="盆架">${Array.from({length:12},(_,k)=>`<option value="${k}" ${k===Math.floor(page/2)?'selected':''}>${k+1} 架 · ${pots.filter(q=>Math.floor(q.slot/G.N/50)===k).length}/50</option>`).join('')}</select>${rackBtn('rackPage',page^1,page%2?'前半':'後半')}</div>
  <small class="rackTotal">${practice?'新手村提供架位':(G.fee(s,i+Math.floor(page/2)*50*G.N)?'首次開架 🪙 20':'✓ 已開架')+'　餘額 🪙 '+s.cash}</small><div class="rackGrid">${grid}</div><div class="rackMenu">${rackBtn('rackPage',(page+23)%24,'‹')}<strong>${mode==='place'?'點空位放母株':mode==='move'?(source?'選位置或交換':'選一盆搬家'):page%2?'26–50 · 點盆照護':'1–25 · 點盆照護'}</strong>${rackBtn('rackPage',(page+1)%24,'›')}</div>
  <div class="climateNav">${careButton('environment',Wharf.icon('sky')+'架區光雨',i)}${careButton('sky',Wharf.icon('wind')+'防風巡園')}</div>${!practice&&mode==='home'&&pots.some(q=>Math.floor(q.slot/G.N/50)===Math.floor(page/2))?'<button class="rackShower" data-a="waterDesk" data-v="rack">'+Wharf.icon('hose')+'澆這一架</button>':''}${mode==='home'&&pots.length===1?displayOption(pots[0]):''}`);
  const queue=[...modal.querySelectorAll('[data-portrait]')].sort((a,b)=>Number(b.parentElement.classList.contains('rackHelp'))-Number(a.parentElement.classList.contains('rackHelp')));
  function paintRack(){
   const el=queue.shift();if(!el?.isConnected||!modal.open)return;
   el.style.backgroundImage=`url("${view.portrait(G.by(s,+el.dataset.portrait))}")`;
   if(queue.length)requestAnimationFrame(paintRack)
  }
  requestAnimationFrame(paintRack)
 }
 function displayOption(q){
  const days=G.ageDays(q,now());
  return `<div class="rackMenu">${rackBtn('displayPot',q.id,q.display?'放回盆架':`獨立展示 · ${days} 天`,q.display||G.large(q,now())?'':'disabled')}<small>滿 365 遊戲天<br>且長到第 6 階</small></div>`
 }
 function seat(n){
  const p=G.at(s,n);
  if(mode==='move'){
   if(!source){if(p)startMove(p.id);return}
   return paidMove(source,n)
  }
  if(p){if(mode==='home')enter(p.id);return}
  if(!G.empty(s,n))return;
  if(mode==='place')return placeMother(edit,n);
  rackPick=n;
  const wait=s.plants.filter(q=>q.slot<0&&!q.park);
  if(practice)return open('放入盆架',wait.map(q=>rackBtn('rackMove',q.id,tag(q))).join('')+(wait.length?'':'<p>花房目前沒有待安置的盆栽。</p>')+rackBtn('rackPage',rackPage,'返回盆架'));
  if(waitingPots().length)return startBasket('ready',0,{to:n,back:'rack'});
  open('放入盆架',`<p>普通母株　${Wharf.cash(25)} / 盆</p><div class="grid">${G.names.map((name,i)=>b('rackPlant',nameIcons[i],name,'choice',i,true)).join('')}</div>${btn('shop','挑其他品種','plants')}${btn('rackPage','返回盆架',rackPage)}`)
 }
 function slot(i){
  if(showingSeed())return settleSeed(i);
  const group=G.zone(s,i),p=group[0];
  if(!s.land[i].decor&&((mode==='home'&&group.length>1)||mode==='move'&&group.length>0&&(source||group.length>1)||mode==='place'&&p))return showRack(i,Math.floor((p?.slot||0)/G.N/25));
  if(mode==='home'){if(p)enter(p.id);else palette(i);return}
  if(mode==='build'){
   if(!practice&&s.cash<G.construction[edit])return alertBox("建造餘額不足");
   if(net)return arrangeGarden({op:'build',index:i,kind:edit},()=>{sound.fx('settle');makeHome()});
   if(!G.construct(s,i,edit))return blocked(i);sound.fx('settle');
  }else if(mode==='move'){
   if(!source){if(p){source=p.id;makeHome(false)}else blocked(i);return}
   return paidMove(source,i);
   home();return;
  }else if(mode==='place'){
   if(!G.empty(s,i)||!G.space(s))return blocked(i);
   return placeMother(edit,i);
  }
  makeHome();
 }
 function blocked(i){
  const target=A.querySelector(`[data-slot="${i}"]`);
  if(target){target.classList.add('shake');setTimeout(()=>target.classList.remove('shake'),450)}
  if(s.cc)alertBox('這格放不下，選有加號的空位');
 }
 function info(){
  open('想知道更多',`<div class="settings">${b('cc','cc',s.cc?'隱藏文字':'顯示文字','choice','',true)}${b('voice','sound','聽提示','choice','',true)}${b('hint','hand','看手勢','choice','',true)}</div>
  <button class="mixLink" data-a="audioPanel">${Wharf.icon('sound')}音量與語音${Wharf.icon('right')}</button>
  ${net?'':gateLinks()}
  <details><summary>澆水與泡盆</summary><p>花灑與細嘴壺按住出水，鬆手停。單盆選單可一鍵澆透。土還濕時，選「再次澆水」會先看到剩餘水量。泡盆時，點「提起瀝水」或離開澆水台就會提盆。直接關頁仍會泡著。</p><p>水量格是遊戲刻度。看到積水可先排水，久濕有爛根風險。請依每一盆的狀態決定。</p></details>
  <details><summary>盆架與大型展示</summary><p>左下角「盆架」可選架區。每區 12 架，每架 50 個位置，分前後兩頁。${net?'連線花園起初可養 50 盆。擴建一園多 50 盆，各架共用容量。':''}總覽只畫部分盆栽，點數字看整架。盆架共用所在區的設施。滿 365 遊戲天、達第 6 階的多肉可在獨占一區時切換成展示台。每個遊戲日為現實 2 小時 24 分。舊株從首次載入新版開始計齡。架位與尺寸為遊戲設定。</p></details><details><summary>怎麼玩</summary><p>碰盆栽就進入工作室。盆牌左邊是拔葉，右邊是剪刀。多盆時，右上角可收牌或顯示盆牌。剪刀表示保留頂芽並留下母樁。等側芽長大後，可以整叢留下，或分出一個、分出其他全部側芽。先看盆重與介質，澆水後等候回乾與新葉。根團長滿再換盆。積水時先倒掉。頂端葉片是這一盆的養成進度。</p>
  <p>點花園下方的「建造」選設施，點位置放下。點「搬家」可移盆或互換。選中植株後，用方向鍵微調位置，圓箭頭轉盆。花房能買母株、找小苗。滑動畫面轉動視角，雙指放大後拖曳平移。右邊可放大或回正。點桌後的捲棚，能換棚頂和桌框顏色。</p></details>
  <details><summary>葉心與外葉</summary><p>外圈老葉可能逐漸乾枯，單憑一片乾葉無法判斷缺水。賞株時點「追蹤一片葉」，可觀察新葉與原葉的變化。玉扇與萬象依葉形合併顯示部分生長位置。葉數、速度和預演輪次為遊戲設定，預演假設持續健康生長，不會扣款或推進時間。</p><a href="https://www.ucanr.edu/site/uc-marin-master-gardeners/succulent-care" target="_blank" rel="noopener">加州大學推廣教育 · 多肉照護</a></details><details><summary>看盆與光照</summary><p>素燒盆比釉陶盆快乾，顆粒多與保水多是兩種介質情境。盆重、根系剖面、光線、回乾時間和每輪反應皆為遊戲示意。光線以本輪澆水時的環境結算。遊戲以植物燈下健康成長一輪代表逐步適應，不是實際馴光時程。回乾不代表一定要立即澆水。</p>
  <a href="https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors">愛荷華州立大學 · 盆器與乾濕</a>
  <a href="https://ucanr.edu/sites/default/files/2025-03/Succulents_250330.pdf">加州大學 · 光線與曬斑</a></details>
  <details><summary>母樁、腐爛與鳥害</summary>
  <p>七福神砍頭後，母樁若還有完整健康葉，可挑葉另育，或留著等側芽。已變黑軟的材料不作繁殖。葉插完成後回母樁。</p>
  <p>遊戲裡，長時間積水可能出現褐色軟根。先看根團，再隔離。換土後最多退一階，等候複查。沒用營養液不會直接引發黑腐。真實病因無法單靠顏色確認。</p>
  <p>戶外可能遇到鳥、貓狗或風災。點盾牌可為這一盆添購防護，仍有機會碰落葉片。可撿回育苗或留在原地觀察。事件機率與時間均為遊戲設計。</p>
  <a href="https://plants.ces.ncsu.edu/plants/echeveria-secunda/common-name/blue-echeveria/">北卡州立大學 · 石蓮花繁殖</a>
  <a href="https://ucanr.edu/site/uc-master-gardeners-santa-clara-county/succulents">加州大學 · 水分與施肥</a>
  <a href="https://ask.ifas.ufl.edu/publication/UW371.pdf">佛州大學 · 防鳥屏障</a></details>
  <details><summary>三種多肉和繁殖依據</summary>
  <p>朧月可轉動母株挑葉，確認後葉片會從原位移除。觀察葉片是否飽滿與取下時葉基是否完整。七福神可點莖高預覽頂芽帶莖和母樁長度。切點百分比、葉片厚薄差異、留四葉限制、失敗率與側芽數皆為遊戲設計，不是田間試驗值。</p>
  <a href="https://extension.wvu.edu/lawn-gardening-pests/indoor-plants/succulents-101" target="_blank" rel="noopener">西維吉尼亞大學 · 葉片健康與傷口</a>
  <p>七福神案例採 <i>Echeveria secunda</i>。有莖的母株在分離頂芽後，母樁可能長出多個側芽。等它們長大，可再作插穗發根，也可保留群生。這是屬級繁殖原則搭配物種案例。分離動畫只示意植物的構造。</p>
  <a href="https://kmweb.moa.gov.tw/knowledge_view.php?id=10709" target="_blank" rel="noopener">桃園區農改場專家回覆</a><a href="https://plants.ces.ncsu.edu/plants/echeveria-secunda/common-name/blue-echeveria/" target="_blank" rel="noopener">北卡州立大學 · 七福神</a>
  <p>朧月 <i>Graptopetalum paraguayense</i> 選完整葉基，傷口穩定後放介質表面，再看根芽。玉露案例 <i>Haworthia cooperi var. pilifera</i> 採帶根分株，放明亮避直曬處。每種只示範已選定的繁殖方式。</p>
  <a href="https://plants.ces.ncsu.edu/plants/graptopetalum-paraguayense/" target="_blank" rel="noopener">北卡州立大學 · 朧月</a><a href="https://www.tss.gov.tw/ws.php?id=6083" target="_blank" rel="noopener">種苗改良繁殖場 · 玉露</a>
  <a href="https://kmweb.moa.gov.tw/knowledge_view.php?id=10453" target="_blank" rel="noopener">臺南區農改場 · 玉露的光線</a>
  <a href="https://ucanr.edu/sites/default/files/2025-03/Succulents_250330.pdf#page=2" target="_blank" rel="noopener">加州大學推廣資料 · 葉片傷口</a>
  <a href="https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents" target="_blank" rel="noopener">愛荷華州立大學 · 莖插、葉插和分株</a>
  <a href="https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors" target="_blank" rel="noopener">愛荷華州立大學 · 補光、盆器與水分</a></details>
  <details><summary>時間與存檔</summary><p>正式園和好友房由伺服器分別存檔，花園時間是現實的 10 倍。請固定用同一個瀏覽器，清掉 Cookie 可能找不回花園。新手村進度獨立。</p><p>水量、等待時間、芽數和成長速度是遊戲設定。實際照護要看盆器、介質和植株。</p></details>`);
 }
 function album(){
  open('巨無霸相簿',(net?btn('walkAlbum',Wharf.icon('album')+' 我的相片'):'')+btn('bloomLibrary','🌼 花信簿 · '+(s.flowers?.length||0)+' / '+Object.keys(G.flowers).length)+(s.album.length?`<div class="photos">${s.album.map(p=>`<button data-a="photo" data-v="${p.id}"><img src="${p.image}" alt="多肉展示株"><b class="txt">${tag(p)} · ${p.heads} 頭</b></button>`).join('')}</div>`:
    `<div class="empty">${I('plant')}${I('camera')}</div><p class="txt">養成展示株後，點相機留下這一盆。</p>`));
 }
 let watch=null,frameLeaf=-1;
 function livePlant(q){
  if(practice||q.phase!=='idle'||q.wet!==1||G.sipPot(q)||q.exposure!=='fit'||!q.due)return q;
  const copy=structuredClone(q),test={...s,goals:structuredClone(s.goals),plants:[copy],flowers:structuredClone(s.flowers||[])};
  G.sync(test,q.due);
  return copy.flush>(q.flush||0)?{...q,growing:Math.floor((1-G.moisture(q,now()))*48)/48}:q
 }
 function openWatch(){
  const q=current();
  let id=visibleRanks(q)[0]?.id??0;
  try{const saved=localStorage.getItem(privateKey(q)+'.leaf');if(saved!==null)id=+saved}catch{}
  // Bookmarks from the older dense window model need the nearest visible
  // blade only when that underlying position is still on the plant.
  if([38,39].includes(q.sp)){
   const branch=Math.floor(id/1e8),actual=G.rankLeaves(q,branch).find(l=>l.id===id%1e8);
   const nearby=visibleRanks(q,branch);
   if(actual&&nearby.length)id=branch*1e8+nearby.reduce((a,l)=>Math.abs(l.rank-actual.rank)<Math.abs(a.rank-actual.rank)?l:a).id
  }
  watch={id,step:0};
  drawWatch(0,true)
 }
 function drawWatch(delta=0,start=false){
  const q=current(),p=structuredClone(watch.step?q:livePlant(q));
  for(let i=0;i<watch.step;i++){G.growLeaves(p);p.size=Math.min(G.limits[p.kind],p.size+1)}
  const leaves=Array.from({length:p.heads||1},(_,branch)=>visibleRanks(p,branch).map(l=>({...l,key:branch*1e8+l.id}))).flat();
  const index=leaves.findIndex(l=>l.key===watch.id);
  if(delta&&leaves.length)watch.id=leaves[((index<0?(delta>0?-1:0):index)+delta+leaves.length)%leaves.length].key;
  const blade=leaves.find(l=>l.key===watch.id),id=watch.id%1e8;
  if(!watch.step&&blade)try{localStorage.setItem(privateKey(q)+'.leaf',watch.id)}catch{}
  const desc=blade?({new:'新葉',mature:'展開',fading:'消耗中',dry:'已乾枯'}[blade.stage]+(blade.burn?' · 曬斑':'')):p.missing?.includes(id)?'已取下':id>=80&&!G.rankLeaves(p,Math.floor(watch.id/1e8)).some(l=>l.id>=id)?'尚未長出':'已脫落';
  $('lens').innerHTML=`<div><button data-a="walkLeaf" data-v="-1" aria-label="上一片">‹</button><strong>${p.heads>1?'第'+(1+Math.floor(watch.id/1e8))+'頭 · ':''}${G.labelLeaf(id)} · ${desc}</strong><button data-a="walkLeaf" data-v="1" aria-label="下一片">›</button></div>
   <small>${watch.step?'健康生長預演 · 不存檔':'點葉面追蹤'}　新葉 ${leaves.filter(x=>x.stage==='new').length} · 乾葉 ${leaves.filter(x=>x.stage==='dry').length}</small>
   <div>${[0,1,2,3,6].map(n=>`<button data-a="previewLeaf" data-v="${n}" aria-pressed="${n===watch.step}">${n?'＋'+n+'輪':'現在'}</button>`).join('')}<button data-a="endWatch" aria-label="關閉追蹤">×</button></div>`;
  $('top').querySelector('[data-a="printShow"]').disabled=!!watch.step;
  view.expose({...p,picking:'watch',selected:[watch.id]},!start);
  if(start)viewAngle('top')
 }
 function viewAngle(v){
  for(const node of document.querySelectorAll('.turntable [data-a="angle"]'))node.setAttribute('aria-pressed',String(node.dataset.v===v));
  view.angle(v)
 }
 function exhibit(){
  const q=current();if(!q||q.phase!=='idle')return;
  watch=null;mode='exhibit';stopVoice();dismiss();clearTimeout(gestureTimer);
  $('message').innerHTML=$('spots').innerHTML=$('side').innerHTML=$('fx').innerHTML='';
  $('top').innerHTML=b('exitShow','back','回工作室')+'<div class="exName"><strong>'+pretty(q)+'</strong><i>'+zhGenus(G.profile(q))+' · '+G.profile(q).latin+'</i></div>'+b('printShow','print','製作圖卡');
  $('tools').innerHTML=`<div class="leafBox"><div id="lens">${G.special(q)?'<button data-a="plantInfo" data-v="'+G.species(q)+'">'+Wharf.icon('journal')+'照護卡</button>':'<button data-a="watch">'+Wharf.icon('leaf')+'追蹤一片葉</button>'}<button class="sealMini" data-a="passport" data-v="${q.id}">${Wharf.icon('print')}收藏卡</button><button data-a="specimenStill" aria-label="儲存賞株相片">${Wharf.icon('album')}拍照</button></div><div class="turntable">${[['side','側面'],['top','俯視'],['macro','葉心'],...(['bud','rising','open','faded'].includes(q.bloom)?[['flower','🌼']]:[])].map(([v,t])=>`<button data-a="angle" aria-label="${v==='flower'?'花朵特寫':t}" aria-pressed="${v==='side'}" data-v="${v}">${v==='flower'?Wharf.icon('flowers'):t}</button>`).join('')}<button data-a="orbit">360°</button></div></div>`;
  view.expose(livePlant(q))
 }
 function family(p){
  if(net)return familyBook(p.id);
  const relatives=[p.parent,...p.offspring].map(id=>G.by(s,id)).filter(Boolean);
  open(tag(p),`${slipLink(p)}<div class="lineage">${I(p.heads>1?'keep':'plant')}<p class="txt">${p.reason}${p.branchFrom!=null?' · 原第 '+(p.branchFrom+1)+' 頭':''} · ${p.heads} 頭 · ${p.cycles} 次照護<br>${p.log.join(' → ')}</p></div>${relatives.length?list(relatives):''}
  ${clinicDemo?btn('clinicCases','🔎 六盆巡診'):''}
  ${p.cutNotes?.length?btn('cutPanel','✂️ 查看砍頭紀錄'):''}
  ${p.slot!==-1?'<button class="wide" data-a="shelve">移回花房，保留這盆</button>':''}`);
 }
 async function act(a){
  if(busy)return;let p=current();if(a==='guard')return guardShop(p);const n=s.plants.length,logs=p.log.length,priorBatch=p.batch,priorSlip=p.slip;
  if(!practice&&p.due&&!['keepFlower','trimFlower','bract','leaf','cut','nextBatch','water','guard','protect'].includes(a)&&!/^(pluck|snip|base|branches):/.test(a))return;
  if(a==='cut'||a==='leaf'&&!(practice&&params.has('guided')&&p.phase==='idle'&&a===['cut','leaf','offset'][p.kind]&&!p.wet))return choosePart(a);
  if(!practice&&p.rot&&['isolate','renew'].includes(a))return clinic(p.id,3);
  if(a==='broken'){wrong=true;work();A.querySelector('[data-v="broken"]')?.classList.add('shake');return}
  if(restock(p,a))return;
  if(net&&a==='camera'){card(p);return}
  if(a==='camera'){
   if(!G.snap(s,p))return;
   s.album[0].image=view.photo();save();album();return;
  }
  const motion={};
  if(net){
   if(!await request({op:'act',id:p.id,action:a},motion)){picking=null;return}
   s.focus=p.id;p=current();
  }else if(!(practice?G.act(s,p,a):G.timed(s,p,a,now()))){if(/^snip:(?:inner|line):/.test(a)&&G.canTop(s,p)){choosePart('cut');alertBox('葉片已變化，請重新選切點');return}if(!G.space(s))alertBox('花房已滿，先留群生');else hint();return}
  if(a==='water'&&!p.before)p.before=view.photo(210);
  const noise=s.plants.length>n?'unfurl':a==='water'||a==='drain'?'water':a==='cut'||a==='trimFlower'||a.startsWith('snip:')?'snip':/^(leaf|pluck:|base:|bract|branches:)/.test(a)?'pluck':/^(pot|repot|tray|renew|offset|one|several|keep)$/.test(a)?'settle':null;
  if(noise&&!motion.split)sound.fx(noise);
  wrong=false;
  const cut=motion.split&&G.latestCut(p);
  const same=cut&&p.phase==='dry'&&p.id===motion.split.id&&p.look===motion.split.look&&
    cut.level===motion.split.level&&cut.above===motion.split.above&&cut.below===motion.split.below;
  work(same?'confirmedCut':motion.split?'':a==='cut'||a.startsWith('snip:')?'cut':a==='drain'?'drain':a==='water'?'water':'grow');
  if(net&&/^(?:pluck|base):/.test(a)&&baseResult(p,a))return;
  if(a==='protect')alertBox('小鳥離開了，記得看看地上');
  if(G.unreadCut(p)&&(a.startsWith('snip:')||a==='clock'))return cutPanel();
  if(p.log.length>logs&&(p.log.at(-1)==='這次未成活'||p.log.at(-1)==='葉基破損，取葉失敗')&&p.phase!=='stump'&&failedBatch(p))return;
  if(!(practice&&params.has('guided'))&&(p.seed!==undefined||s.plants.length>n&&priorSlip)){
    if(p.log.length>logs&&a!=='nextBatch'&&p.log.at(-1)?.endsWith('失敗')){
     open(p.log.at(-1),`<div class="deal">🥀 → 🪴</div><p>${a.startsWith('pluck:')||a.startsWith('base:')?'葉基沒完整帶下來。這片葉不會進苗盤，母株仍保留缺口。':'頂芽無法使用。留著母樁，觀察側芽。'}</p>${b('close','plant','回母株','wide','',true)}`);return
    }
    if(p.log.length>logs&&p.log.at(-1)==='這次未成活'){
     open('這次沒成活',`<div class="deal">🥀 → 🪴</div><p class="txt">${p.phase==='stump'?'母樁還在，繼續照顧剩下的芽。':'母株還在，可再試一次。'}</p>${b('close','plant','回母株','wide','',true)}`);return
    }
    if(priorBatch&&p.phase==='splitready'&&a!=='potOne')alertBox('🌱 '+p.batch+' / '+priorBatch);
    if(s.plants.length>n){
     const total=priorSlip?priorSlip.planted.length+(net?s.plants.length-n:0):0;
     const summary=a==='potOne'?'已安置一盆 · 剩 '+G.benchCount(p)+' 苗':priorSlip?'分盆 '+total+' / '+priorSlip.ids.length:p.harvest&&a==='pot'?'安置 '+(s.plants.length-n)+' 盆':'育種成果';
     if(net)return potWelcome(summary,p,s.plants.slice(n));
     open(summary,(priorSlip?slipLink(p):'')+s.plants.slice(n).map(q=>`<button class="merch" data-a="enter" data-v="${q.id}">${I(nameIcons[q.kind])} #${q.id} <span class="txt">${strain(q)}</span> ${stars(q)}</button>`).join('')+b('close','back',p.phase==='stump'?'回去看母樁':'回母株','wide','',true));return
    }
   }
   if(s.plants.length>n){
    const children=s.plants.slice(n);
    $('fx').innerHTML=`<div class="born">${children.map(child=>I(nameIcons[child.kind])).join('')}</div>`;
    if(s.cc)alertBox(`新增 ${children.length} 盆，點右邊盆栽找小苗`);
  }
 }
 let filter='all',draft=null,trial;

 function rackLabel(q){
  const n=q.park?.[1]??q.slot;
  return n<0||net?'':(n%G.N+1)+'區 '+(Math.floor(n/G.N/50)+1)+'架 '+(Math.floor(n/G.N)%50+1)+'號'
 }
 const fieldName=q=>q.park?isles[q.park[0]]:q.slot<0?'花房':net?isHall()?'正式園':'好友園':isles[s.page];
 const privateKey=q=>saveKey+'.tag.'+(net?net.room:'village')+'.'+q.look+'.'+q.id;
 function state(q){
  if(q.offer)return '已上架';
  if(q.exam)return clinicLabel(q);
  if(q.rot)return q.rot===1?'待檢查根團':'隔離照護';
  if(q.heartScar)return '葉心恢復中';
  if(q.tipped||q.askew)return '盆歪待扶正';
  if(grassCount(q))return '有雜草 × '+grassCount(q);
  if(q.peck)return '鳥啄傷';
  if(q.wet===2)return '積水';
  if(q.bloom&&q.phase==='idle'&&q.bloom!=='trimmed')return stageName(q);
  if(q.phase!=='idle')return q.due?'育苗中':actions[G.recommend(s,q)]||'觀察';
  if(G.needsPot(q))return '根滿盆';
  if(G.light(s,q)!=='fit')return G.light(s,q)==='dim'?'光線偏弱':'強光風險';
  return q.wet?'回乾中':G.giant(q)?'展示株':G.profile(q).shape==='stones'?'觀察換葉':'盆土已乾'
 }
 function profileSoil(q){
  const m=G.moisture(q,now()),top=Math.max(0,2*m-1),bottom=Math.min(1,m*1.55);
  const tone=n=>n>.64?'濕':n>.13?'微濕':'乾';
  const soilColor=n=>`hsl(26 38% ${61-38*n}%)`;
  const full=G.needsPot(q),length=full?1:Math.min(.94,.36+q.size*.12-q.pot*.11);
  let roots='',rocks='';
  for(let i=0;i<9;i++){
   const x=(i-4)*10.5,y=31+(72-3*Math.abs(i-4)-i%3*6)*length;
   const mid=28+(y-28)*.6;
   roots+=`<path d="M87 26 C${87+x*.4} 35 ${87+x*.94} ${mid-10} ${87+x*.8} ${mid} q${i%2?-6:6} 9 ${x*.13} ${y-mid} M${87+x*.8} ${mid}l${i%2?6:-6} 5 l2 5"/>`
  }
  for(let i=0;i<50;i++){
   const y=30+i*17%69,x=87+(((i*i*13+17*i)%101)-50)*(1.1-(y-30)/250);
   rocks+=`<ellipse cx="${x}" cy="${y}" rx="${q.mix===1?3:2}" ry="1.8" fill="${q.mix===1?'#fff1cf':'#67391f'}" opacity=".6"/>`
  }
  return `<svg class="profile" viewBox="0 0 270 127" role="img" aria-label="盆土剖面"><defs><linearGradient id="soilMix" x2="0" y2="1"><stop stop-color="${soilColor(top)}"/><stop offset="1" stop-color="${soilColor(bottom)}"/></linearGradient></defs>
  <path d="M17 18H157L138 115H36Z" fill="url(#soilMix)" stroke="${q.shell?'#438b88':'#ba6041'}" stroke-width="9" stroke-linejoin="round"/>${rocks}
  <g fill="none" stroke="${q.rot?'#43261f':'#ffe5ab'}" stroke-width="1.8" stroke-linecap="round">${roots}${full?'<path d="M43 91 Q81 117 133 93 Q93 122 43 99 M49 89L52 104L125 104"/>':''}</g>
  <rect x="10" y="12" width="154" height="13" rx="6" fill="${q.shell?'#73b9ae':'#e79360'}"/>
  <g stroke="#765733" fill="none" stroke-dasharray="3 3"><path d="M143 34H198M135 83H198"/></g>
  <g font-size="13" font-weight="bold" fill="#314d43"><text x="202" y="39">表層 ${tone(top)}</text><text x="202" y="88">盆底 ${tone(bottom)}</text></g></svg>
  <div class="weight"><span>輕</span>${Array.from({length:8},(_,i)=>`<i class="${i<Math.round(2+6*m)?'heavy':''}"></i>`).join('')}<span>重</span></div>`
 }
 function report(q){
  const m=G.moisture(q,now());
  if(q.offer)return '上架中，撤架後才能調整。';
  if(G.finished(q))return q.bloom==='spent'?'花後留下基部側芽。回工作室選擇原盆續養或另行分盆。':'側芽已分出。可回收空盆，花信會保留。';
  if(q.exam)return q.exam.phase==='watch'?'獨立觀察中，等候複查。':clinicLabel(q)+'，先看近景。';
  if(q.rot)return '先前曾反覆積水，掀盆檢查根的顏色與軟硬。';
  if(q.heartScar)return '葉心留下傷痕，觀察新葉和受損範圍。';
  if(G.profile(q).shape==='stones')return G.careText(G.species(q),s);
  if(q.rot||q.peck||q.wet===2)return copy[G.recommend(s,q)];
  if(q.phase!=='idle')return '母株和苗盤各自計時，剖面顯示母株。';
  if(G.needsPot(q))return '根團擠到盆邊了，回工作室換盆。';
  if(q.wet)return m<=.5?'表面看似乾了，盆底還有水。先別補澆。':'剛吸飽水，等盆底也乾再判斷。';
  if(G.light(s,q)==='dim')return '光線不足。繼續在這裡養，新葉間距會拉開。';
  if(G.light(s,q)==='hot')return q.kind===2?'午後直曬偏強，換到明亮散射光。':'還沒適應強光。先用植物燈養一輪。';
  return q.scar||q.stretch?'環境已調整，觀察新葉。舊葉痕跡會保留。':'盆底也已乾，回工作室看植株再決定。'
 }
 const examples=[
  ['盆身','素燒','釉陶','002','102'],
  ['介質','顆粒多','保水多','012','022'],
  ['光照','植物燈','背光角落','002','004'],
  ['馴光','植物燈','突然直曬','002','003']
 ];
 function pairData(q){
  const config=examples[trial.case];
  return config.slice(3).map((setup,i)=>{
   const p={...structuredClone(q),wet:0,guard:true,phase:'idle',site:+setup[2],shell:+setup[0],mix:+setup[1],adapt:trial.case===3?0:q.adapt,rot:0,peck:false,offer:null,pending:[],stalk:undefined,due:undefined,waterDue:undefined,records:[],log:[],pot:Math.max(q.pot,q.size>=6?2:q.size>=3?1:0)};
   const simulation={...s,goals:structuredClone(s.goals),plants:[p]};
   G.timed(simulation,p,'water',0);
   const duration=p.due/60000;
   G.sync(simulation,trial.minutes*60000);
   return {p,duration,name:config[i+1]}
  })
 }
 function trialPanel(q){
  if(G.finished(q)||q.phase!=='idle'||q.exam||q.rot||q.peck||q.offer)return '<p>完成這批繁殖、照護或撤架後再做對照，讓兩邊從同一個健康狀態開始。</p>';
  const pairs=pairData(q),end=Math.max(...pairs.map(x=>x.duration));
  return `<div class="experiment"><div class="options">${examples.map((r,i)=>`<button data-a="testPair" data-v="${q.id},${i}" class="${trial.case===i?'picked':''}">${r[0]}</button>`).join('')}</div>
   <div id="trialShots">${trialCards(pairs)}</div>
   <div class="times"><b>觀察時間</b><output id="trialTime">0 分</output></div>
   <input type="range" id="sweep" aria-label="預覽經過的現實分鐘" min="0" max="${end}" value="0" data-id="${q.id}">
   <div class="options">${[0,Math.ceil(end/2),end].map((t,i)=>`<button data-a="stepPair" data-v="${q.id},${t}">${['剛澆水','中途','回乾後'][i]}</button>`).join('')}</div>
   <p class="fine">同株預覽，不改變花園進度。兩邊各澆一次，假設已防鳥、盆徑合適。${trial.case===3?'先假設兩盆都剛離開弱光。':trial.case<2?'兩盆同用植物燈。':'兩盆同用素燒盆與均衡介質。'}時間為遊戲估算。</p></div>`
 }
 function trialCards(pairs){
  return `<div class="pair">${pairs.map(({p,name,duration})=>{
   const m=G.moisture(p,trial.minutes*60000);
   return `<figure><img src="${view.portrait(p)}"><b>${name}</b><div class="wetline"><i style="width:${m*100}%"></i></div><small>${m>0?(m>.5?'仍濕':'表乾底濕'):'已乾'} · ${duration} 分</small><div>${m?'觀察中':p.log.at(-1)||'回乾'}</div></figure>`
  }).join('')}</div>`
 }
 function drawTrial(q){
  $('trialTime').textContent=trial.minutes+' 分';
  $('sweep').value=trial.minutes;
  $('trialShots').innerHTML=trialCards(pairData(q))
 }
 document.addEventListener('input',e=>{
  if(e.target.id!=='sweep')return;
  trial.minutes=+e.target.value;drawTrial(G.by(s,+e.target.dataset.id))
 });
 function sheet(id,tab='inspect',retain=false){
  const q=G.by(s,id);if(!q)return;
  holdShelf(id);
  if(tab==='trial'&&!retain)trial={minutes:0,case:0};
  if(!retain)draft={mix:q.mix||0,shell:q.shell||0,site:q.site||0};
  const preview={...q,...draft},ready=!q.wet&&q.phase==='idle'&&!q.rot&&!q.exam;
  if([1,4].includes(G.site(s,q))&&G.site(s,preview)===3)preview.adapt=0;
  const header=`<div class="leafTabs">${[['inspect','看盆'],['setup','栽培'],['story','履歷'],['trial','對照']].map(([v,t])=>`<button class="${tab===v?'picked':''}" data-a="panel" data-v="${id},${v}">${t}</button>`).join('')}</div>`;
  let body='';
  if(tab==='trial'){
   body=G.profile(q).shape==='stones'?'<p>換葉情境不進行澆水對照。請從工作室觀察葉縫。</p>':trialPanel(q);
  }else if(tab==='inspect'){
   body=`<div class="specHero"><img src="${view.portrait(q)}" alt="${G.profile(q).name}"><div><strong>${state(q)}</strong><small>${G.grades[G.grade(q)]} · ${G.traitName(q)||(q.juvenile?'幼苗':G.giant(q)?'展示株':'成長中')}</small><small>${zhGenus(G.profile(q))}</small><em>${G.profile(q).latin}</em><small>${G.sites[G.site(s,q)]} · ${q.heads} 頭</small></div></div>${namePlate(q)}${registryChip(q)}${historyChip(q)}
    <button class="rootPeek" data-a="probe" data-bottom="${G.moisture(q,now())>.09?'偏重，還有水':'已輕，觀察葉片'}"><span>掂盆看根　↗</span>${profileSoil(q)}</button>
    <p class="finding">${report(q)}</p>${!q.offer&&q.phase==='idle'&&G.caseKind(q)?btn('clinic','🔎 檢查近景',q.id):!q.offer&&q.lastExam?btn('careHistory','🔎 上次巡診前後',q.id):''}<div class="data">${btn('shelfRestore','巡園',filter)}${btn('enter','看實株',id)}</div>`;
  }else if(tab==='setup'&&G.finished(q)){
   body='<p>'+report(q)+'</p>'+btn('enter','回工作室',q.id)
  }else if(tab==='setup'){
   const opt=(field,arr,enabled)=>`<div class="options">${arr.map((label,i)=>`<button ${!enabled?'disabled':''} class="${draft[field]===i?'picked':''}" data-a="sample" data-v="${id},${field},${i}">${label}</button>`).join('')}</div>`;
   body=`<div class="forecast"><small>下輪回乾 · 遊戲估算</small><strong>${Math.round(G.duration(s,q)/60000)} → ${Math.round(G.duration(s,preview)/60000)} 分</strong><small>現實分鐘　${G.sites[G.site(s,preview)]} · ${{dim:'偏暗',fit:'適合',hot:'曬傷風險'}[G.light(s,preview)]}</small></div>
    ${btn("plantInfo","📖 "+G.profile(q).name+" · 照護卡",G.species(q))}<p class="fine">${G.careText(G.species(q),s)}</p>${inventory()}${btn('shop','📦 資材庫與補貨','supplies')}
   ${G.profile(q).shape==='stones'?'':G.slowing(s,q)?'<p>本季慢長，暫停施肥。</p>':q.fed?'<p>已施肥，等待健康生長。</p>':ready&&!G.needsPot(q)?btn('feed','🌿 施肥 ×1 · 下輪健康生長額外換葉一次',id):''}
   <h4>換盆身用 1 盆 · 有排水孔</h4>${opt('shell',G.shells,ready)}
   <h4>換介質用土與顆粒各 1</h4>${opt('mix',G.media,ready)}
   <h4>光線 · 隨位置會跟著搬家</h4>${opt('site',G.sites,true)}
   <p class="fine">${ready?'造型盆與盆身分開選，設定從下次澆水生效。':'目前可調下輪光線，盆身和介質等乾盆且育苗完成再換。'}</p>
   ${q.offer?'請先撤架':btn('applyCare','確認栽培設定',id)}`;
  }else if(net){body=journal(q)}else{
   const r=q.records||[],first=r[0],older=first?{...q,...first,flush:first.flush||0,juvenile:first.juvenile,burnt:first.burnt||null,guard:false,peck:false,rot:0,wet:0}:null;
   body=`<div class="pair">${older?`<figure><img src="${view.portrait(older)}"><figcaption>初見</figcaption></figure>`:''}<figure><img src="${view.portrait(q)}"><figcaption>現在 · ${q.cycles} 輪</figcaption></figure></div>
   ${registryChip(q)}${historyChip(q,'story')}${nameField(q,'story')}
    <p class="fine">珍藏鎖可防止賣出或交換。</p>
   ${q.offer?'':btn('hold',q.keepSafe?'🔒 已珍藏 · 解除鎖定':'♡ 鎖定珍藏',id)}
   <p>${q.reason} · ${q.parent?'親株 #'+q.parent:q.ancestor?'親株 '+G.hallmark({origin:q.ancestor}):'起始親株'} · ${q.offspring.length} 株後代</p>
   ${slipLink(q)}${list([q.parent,...q.offspring].map(n=>G.by(s,n)).filter(Boolean))}
   ${r.slice(1).reverse().map(z=>`<div class="entry"><img src="${view.portrait({...q,...z,guard:false,peck:false,rot:0,wet:0})}"><span>第 ${Number(z.cycles)} 輪 · ${z.label}<br>${G.shells[z.shell||0]} · ${G.media[z.mix||0]}</span></div>`).join('')}
   <details><summary>操作紀錄</summary><p>${q.log.join(' → ')}</p></details>`
  }
  open(pretty(q),(net?plantControls(q,tab):'')+header+body);
  if(net){modal.classList.add('plantDrawer');toggleDrawer(drawerTall);guardPanel()}
  modal.querySelector('.inside').classList.add('notebook')
 }
 async function configure(id,action){
  const q=G.by(s,id),focus=s.focus;
  if(q&&restock(q,action))return;
  if(!q||q.offer)return;
  if(net){
   if(!await request({op:'act',id,action}))return;
   s.focus=focus
  }else if(!G.act(s,q,action))return;
  if(current())work();else home();
  sheet(id,action==='lock'?'story':'inspect')
 }
 function desk(a,v){
  const [n,field,index]=(v||'').split(','),id=+n;
  if(a==='testPair'){trial={minutes:0,case:+field};sheet(id,'trial',true)}
  else if(a==='stepPair'){trial.minutes=+field;drawTrial(G.by(s,id))}
  else if(a==='potQuery')searchPots(v==='reset');
  else if(a==='patrolJump')patrolJump(id);
  else if(a==='trayPanel')trayPanel();
  else if(a==='growBook')growBook(id,+field||0);
  else if(a==='mySpecies')open(G.flora[id].name+' · 我的收藏',btn('plantInfo','📖 回到圖鑑',id)+list(s.plants.filter(q=>G.species(q)===id),'species'));
  else if(a==='chooseBatch')showBatch(id,+field);
  else if(a==='patrolBack'){patrolReturn=false;home();restoreShelf()}
  else if(a==='adjacentPlant'){if(id)sheet(id,field||'inspect')}
  else if(a==='plantExpand')toggleDrawer(!drawerTall)
  else if(a==='shelfRestore')restoreShelf()
  else if(a==='shelfPage')shelf(filter,id);
  else if(a==='shelf')shelf(v||'all');
  else if(a==='sheet'||a==='panel')sheet(id,field||'inspect');
  else if(a==='probe'){
   const el=modal.querySelector('.rootPeek'),shown=el.classList.toggle('openRoot');
   el.querySelector('span').textContent=shown?'盆底 '+el.dataset.bottom+' · 遊戲剖面':'掂盆看根　↗';
  }
  else if(a==='sample'){draft[field]=+index;sheet(id,'setup',true)}
  else if(a==='applyCare')configure(id,'setup:'+draft.shell+draft.mix+draft.site);
  else if(a==='hold')configure(id,'lock');
  else if(a==='nameCard')editName(id,field);
  else if(a==='rename')nameCommit(id,field);
  else return false;
  return true
 }

 function handle(a,v){
  if(mode==='pouring'&&wetDesk&&a==='waterBack'&&wetDesk.pending){wetDesk.stop=true;waterMessage('正在收水…');return}
  if(busy){
   if(nudging&&mode==='move'&&source===nudging.id){
    if(a==='home')nudging.finish=true;
    if(a==='nudge'&&!nudging.finish)queueNudge(v)
   }
   return
  }
  if(letterAction(a,v))return;
  if(!practice&&(printActions(a,v)||craftAction(a,v)||leisureAction(a,v)||gardenWeeding(a,v)||sunAction(a,v)||guideAction(a,v)||keeperAction(a,v)||storyAction(a,v)))return;
  if(a==='rejoin'&&!practice){
   if(!net&&entry==='room'&&!pendingRoom)return lobby();
   dismiss();return refreshRoom(pendingRoom||net?.room||'PUBLIC',false)
  }
  if(entry&&!net&&!['close','join','connectGarden','lobby','friends'].includes(a))return;
  if(a==='waterDesk'&&net&&!picking&&['bench','home'].includes(mode))return openWater(v);
  if(mode==='pouring'&&wetDesk&&!modal.open)return waterAction(a,v);
  if(a==='sampleLook'&&modal.open&&canSeeSpecimen())return browseSpecimen(+v);
  if(mode==='catalogue'&&specimen){
   if(a==='sampleExit')return closeSpecimen(v==='index');
   if(a==='sampleStep')return nextSpecimen(+v);
   if(a==='sampleState')return drawSpecimen(v);
   if(a==='angle'){specimen.angle=v;return viewAngle(v)}
   if(a==='orbit')return view.orbit();
   return
  }
  if(a==='close'&&net&&modal.classList.contains('plantDrawer'))return bedReturn();
  if(a==='close'&&entry&&!net){location.replace('?welcome');return}
  if(budLensAction(a,v)||trayAction(a,v)||quietAction(a,v))return;
  if(a==='toggleTags'&&mode==='home'&&!practice&&!showingSeed()){
   tagsFolded=!tagsFolded;
   try{localStorage.setItem(tagPreference,tagsFolded?'1':'0')}catch{}
   const keyboard=$('spots').querySelector('.markerLens:focus-visible');
   populateSpots();locate();
   if(keyboard)$('spots').querySelector('.markerLens')?.focus({preventScroll:true});
   return
  }
  if(a==='sliceReview'&&picking?.type==='cut'&&!modal.open)return previewSlice();
  if(a==='pieceView'&&picking?.type==='cut'&&modal.open&&picking.preview)return pieceDetail(v);
  if(a==='commitPart'&&picking?.type==='cut'){
   if(!modal.open||!modal.querySelector('.sliceCheck')||!picking.preview||picking.preview!==cutAction())return;
   dismiss();picking.preview=null
  }
  if(practice&&['shop','buy','order','expand','payMove','species','buyPlaced','adopt','kit','supply','ask','sell','rackPlant','join','price','pick','publish','claim','quests','plaza'].includes(a))return;
  if($('mixNotice'))$('mixNotice').hidden=true;
  if(guestActions(a,v)||yardActions(a,v)||surgeryActions(a,v)||soundAction(a,v)||clusterActions(a,v)||traitActions(a,v)||cutActions(a,v)||careActions(a,v))return;
  if(!net&&environmentalActions(a,v))return;
  if(picking&&!modal.open){
   if(a==='abortPart'||a==='home')return work();
   if(a==='switchPart'&&G.canTake(s,current())&&G.canTop(s,current()))return choosePart(picking.type==='leaf'?'cut':'leaf');
   if(a==='baseLayer'&&picking.basal){picking.whole=!picking.whole;drawPart();return}
   if(a==='pickLower'&&picking.basal&&!picking.whole)return toggleLeaf(+v);
   if(a==='cyclePart')return selectPart(+v);
   if(a==='togglePart')return toggleLeaf(picking.id);
   if(a==='commitPart'&&picking.id!==null){
    if(picking.type==='leaf'){if(picking.ids.length)return act((picking.basal?'base:':'pluck:')+picking.ids.join(','));return}
    if(['bud','rising','open'].includes(current()?.bloom))return open('砍頭會中斷這次開花','<p>這個切點會連同花梗取下，無法再保留這一支花。</p>'+btn('close','保留花梗')+btn('snipWithFlower','確認砍頭'));
    return act(cutAction())
   }
   return
  }
  if(a==='snipWithFlower'&&picking?.type==='cut'){dismiss();return act(cutAction())}
  if(a==='baseLeaf'&&current()&&G.basal(current()).length)return choosePart('leaf',true);
  if((a==='quick'||a==='quickAlt')&&mode==='home'){
   const q=G.by(s,+v);if(!q||q.park||q.slot<0)return;
   let op=shortcut(q);if(!op)return;
   if(a==='quickAlt'){
    if(!['leaf','cut'].includes(op)||!G.canTake(s,q)||!G.canTop(s,q))return;
    op=op==='cut'?'leaf':'cut'
   }
   s.focus=q.id;work();
   if(op==='clinic')return clinic(q.id);
   if(op==='cutReason')return cutPanel();
   if(op==='trait')return traitView(q.id);
   if(op==='flowers')return flowers();
   if(careIcon[op]||op==='drain')return;
   if(op!=='offset')return choosePart(op);
   return open('分出帶根側芽？',`<div class="deal">${I('offset')} → ${I('pot')}</div><div class="data">${b('close','close','取消','wide','',true)}${b('takeOffset','yes','分株','wide','',true)}</div>`)
  }
  if(a==='takeOffset'){dismiss();return act('offset')}
  if(marketAction(a,v)||postAction(a,v)||desk(a,v))return;
  if(a==='time')return net||practice&&!weatherDemo?clockInfo():sky();
  if(a==='passport')return passport(+v);
  if(a==='showSeals')return passport(...v.split(',').map(Number));
  if(a==='orbit')return view.orbit();
  if(a==='exhibit')return exhibit();
  if(a==='bloomLens'){exhibit();return viewAngle('flower')}
  if(a==='watch')return openWatch();
  if(a==='walkLeaf')return drawWatch(+v);
  if(a==='previewLeaf'){watch.step=+v;return drawWatch()}
  if(a==='endWatch')return exhibit();
  if(a==='exitShow'){watch=null;return work()}
  if(a==='angle')return viewAngle(v);
  if(a==='specimenStill'&&mode==='exhibit'&&!watch){
   const frame=view.still();
   if(frame)return printFrame(frame,'賞株留影','多肉園-植株-'+current().id+'.png');
   return alertBox('這部裝置暫時無法產生相片')
  }
  if(a==='printShow')return card(current());
  if(practice&&a==='friends')return clockInfo();
  if(a==='friends')return net?refreshRoom():lobby();
  if(a==='connectGarden'&&!net&&!practice)return refreshRoom('PUBLIC',false);
  if(a==='join'){$('code').setCustomValidity('');const room=$('code').value.trim().toUpperCase();if(v==='old'&&!/^[A-F0-9]{10}$/.test(room)){$('code').setCustomValidity('請輸入十碼房號');$('code').reportValidity();return}return v==='new'?refreshRoom(''):previewRoom(room)}
  if(a==='leave'&&net)return location.assign('?welcome');
  if(a==='bloomRestart'&&bloomDemo){localStorage.removeItem(saveKey);location.reload();return}
  if(a==='bloomLibrary')return bloomLibrary();
  if(a==='flowerMemory')return flowerMemory(+v);
  if(a==='flowerVisit'&&bloomDemo)return flowerVisit(+v);
  if(a==='askRetire')return open('回收空盆？','<p>移走衰退母株，保留已分盆的側芽、花信與相簿。回收一個育苗盆和這盆的造型盆。無法還原。</p>'+btn('retire','確認回收')+btn('flowers','取消'));
  if(a==='retire')return retireMother();
  if(a==='askPup')return open('在原盆接續？','<p>側芽留在原盆，從幼株重新計齡。保留盆號與履歷，不再分出另一株。</p>'+btn('flowerAct','留在原盆','reusePup')+btn('flowers','取消'));
  if(a==='flowers')return flowers();
  if(a==='flowerAct'){dismiss();return act(v)}
  if(net&&onlineClick(a,v))return;
  const n=Number(v),p=current();
  switch(a){
   case 'home':{
    const last=p?.slot;home();
    if(last>=0&&G.zone(s,last%G.N).length>1)showRack(last%G.N,Math.floor(last/G.N/25));
    break
   }
   case 'dna':lab();break;
   case 'breed':s.breeding=!s.breeding;save();header();lab();break;
   case 'card':card(p);break;
   case 'send':sendCard();break;
   case 'shop':shop(v||'plants');break;
   case 'buy':if(G.trade(s,a,n)){save();header();choose(n)}break;
   case 'choose':choose(n);break;
   case 'wear':{const [id,k]=v.split(',').map(Number);if(G.equip(s,G.by(s,id),k))enter(id);break}
   case 'gardenTab':if(net||mode!=='home'||n===s.page)return;
   case 'visit':G.visit(s,n);home();break;
   case 'expand':if(G.trade(s,a,n))home();break;
   case 'zones':rackMap();break;
   case 'zoneBadge':showRack(n,firstCarePage(n));break;
   case 'rackCheck':rackCheck(n);break;
   case 'rackBack':returnToRack();break;
   case 'zone':showRack(n);break;
   case 'rackPage':showRack(zoneId,n);break;
   case 'seat':seat(n);break;
   case 'rackPlant':return placeMother(n,rackPick);
   case 'rackMove':return paidMove(n,rackPick);
    case 'payMove':{const [id,to]=v.split(',').map(Number);if(G.move(s,id,to)){sound.fx('settle');home()}break}
   case 'buyPlaced':{const [kind,to]=v.split(',').map(Number);if(G.purchase(s,kind,0,to)){const stay=mode==='home';home();if(stay)showRack(to%G.N,Math.floor(to/G.N/25))}break}
   case 'atlas':atlas();break;
   case 'findPlant':bookQuery=$('findPlant').value.trim();bookPage=0;atlas();break;
   case 'bookPage':bookPage+=n;atlas();break;
   case 'plantInfo':plantInfo(n);break;
   case 'species':plantKind=n;shop('plants');break;
   case 'order':case 'supply':return checkout(a,n);
   case 'feed':return configure(n,'feed');
   case 'displayPot':{
    const q=G.by(s,n);if(q&&G.zone(s,q.slot%G.N).length===1&&(q.display||G.large(q,now()))){q.display=!q.display;home()}break}
   case 'slot':slot(n);break;
   case 'hint':dismiss();hint();if(sound.prefs.on&&sound.prefs.speech)voice(true);break;
   case 'cc':s.cc=!s.cc;A.classList.toggle('silentText',!s.cc);save();dismiss();break;
   case 'close':dismiss();break;
   case 'info':info();break;
   case 'zoom':view.magnify(1.36);break;
   case 'frame':preferTable=!preferTable;makeHome(false);break;
   case 'reset':if(mode==='home'&&view.isClose()){preferTable=true;makeHome(false)}else view.reset();break;
   case 'palette':palette();break;
   case 'build':
    edit=paletteItems[n];if(!practice&&s.cash<G.construction[edit]){dismiss();return alertBox("建造餘額不足")}dismiss();
    if(dest!==null){const cell=dest;dest=null;if(G.construct(s,cell,edit))home();else blocked(cell)}
    else{mode='build';source=0;makeHome(false)}
    break;
   case 'roof':s.roof=(s.roof+1)%4;dismiss();makeHome();break;
   case 'move':startMove(0);break;
   case 'nudge':G.adjust(G.by(s,source),v);makeHome();break;
   case 'moveHere':startMove(p.id);break;
   case 'paint':if(p.style&&!practice){shop();break}p.paint=(p.paint+1)%paint.length;stopVoice();view.observe(p,'grow');save();break;
   case 'family':family(p);break;
   case 'act':act(v);break;
   case 'nursery':nursery();break;
   case 'shelve':delete p.display;p.slot=-1;home();break;
   case 'adopt':
    if(G.space(s)<=0){dismiss();alertBox('花房已滿');return}
    if(s.cash<25){shop('plants');return}
    if(!s.land.some((c,i)=>net?G.empty(s,i):!c.decor&&G.zone(s,i).length<G.Zone)){dismiss();alertBox('先把一盆移回花房或移除擺設');return}
    mode='place';edit=n;source=0;dismiss();makeHome(false);break;
   case 'enter':enter(n);break;
   case 'album':album();break;
   case 'photo':{
    const shot=s.album.find(t=>t.id===n);
    open('成長紀錄',`<img class="shot" src="${shot.image}" alt="展示株"> ${letterKey('letterOld')}<div class="then">${shot.before?`<img src="${shot.before}" alt="初次澆水前">${I('right')}`:''}<p class="txt">${tag(shot)} · ${shot.heads} 頭 · ${shot.cycles} 次照護<br>${shot.log.join(' → ')}</p></div><div class="settings">${b('album','album','相簿','choice','',true)}${b('enter','plant','回到這盆','choice',shot.id,true)}</div>`);break;
   }

  }
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='rackNum')return showRack(zoneId,2*Number(e.target.value))
 });
 const isles=['向陽園','晴光園','星月園'],pots=['陶盆','海鹽珍珠','櫻花糖','寶石皇冠'];
 const vase=k=>`<img class="planter" src="${view.portrait({planterOnly:true,style:k,look:k})}" alt="">`;
 function choose(k){
  open(`${pots[k]} × ${s.stock[k]} · 選一盆`, `<div class="deal">${vase(k)} → 🪴</div>${collection(localPots().filter(q=>k?(q.style!==k):q.style),'pot',q=>plantTile(q,'wear',q.id+','+k))}<button class="wide" data-a="shop">🏪 <span class="txt">先收起來</span></button>`);
 }
 function localPots(){return s.plants.filter(q=>!q.park).sort((a,b)=>Number(b.id===s.focus)-Number(a.id===s.focus))}
 const icons=['🪴','🟫','🪨','🌿'];
 let plantKind=0;
 function inventory(){
  return `<div class="stores">${G.supplies.map((name,i)=>`<span>${Wharf.icon(['pot','soil','stone','feed'][i])} ${name} <b>${s.goods[i]}</b></span>`).join('')}</div>`
 }
 function restock(q,a){
  const req=G.needs(q,a);
  if(G.enough(s,req))return false;
  const missing=req.map((v,i)=>v>s.goods[i]?G.supplies[i]+' ×'+(v-s.goods[i]):'').filter(Boolean);
  shop('supplies');modal.querySelector('.inside').insertAdjacentHTML('afterbegin',`<p class="need">還缺 ${missing.join('、')}。補貨後回原盆操作。</p>`);return true
 }
 const genusNames={
  Portulaca:['馬齒莧屬'],'×Graptoveria':['雜交石蓮類','風車石蓮'],Crassula:['青鎖龍屬'],
  Curio:['弦月類','千里光屬'],Ceropegia:['吊燈花屬','吊金錢屬'],Portulacaria:['馬齒莧樹屬'],
  Lithops:['生石花屬'],Fenestraria:['棒葉花屬','窗玉屬'],Adromischus:['天錦章屬'],
  Opuntia:['仙人掌屬'],Dischidia:['眼樹蓮屬'],Kroenleinia:['金琥類','金琥屬'],Mammillaria:['乳突球屬'],
  Echeveria:['擬石蓮花屬','石蓮花屬'],Graptopetalum:['風車草屬','朧月屬'],
  Haworthia:['寶草屬','十二卷屬','軟葉十二卷屬'],Tacitus:['美麗蓮屬','風車草屬','Graptopetalum bellum'],
  Pachyphytum:['厚葉草屬'],Sedum:['景天屬','佛甲草屬'],Cotyledon:['銀波錦屬'],
  Kalanchoe:['伽藍菜屬'],Aeonium:['蓮花掌屬'],Haworthiopsis:['硬葉十二卷屬','小型硬葉十二卷屬']
 };
 const genusOf=d=>d.latin.split(' ')[0],zhGenus=d=>genusNames[genusOf(d)][0];
 let bookFilter='all',bookPage=0,bookQuery='',bookIds=[],specimen=null;
 function samplePlant(sp){
  return {sp,catalogueView:true,kind:G.flora[sp].kind,look:173+sp,paint:sp%6,size:5,heads:1,phase:'idle',pot:1,wet:0,angle:0}
 }
 function atlas(){
  G.record(s);
  const have=new Set(s.plants.map(G.species)),seen=new Set(s.found);
  const entries=G.flora.map((d,i)=>({...d,i})).filter(({i,latin,name,detail})=>
   (bookFilter==='all'||bookFilter==='morph'&&kindOfTrait(i)||bookFilter==='flower'&&G.flowers[i]||bookFilter==='tw'&&(G.flora[i].tw!==undefined||G.flora[i].local)||bookFilter==='mine'&&have.has(i)||bookFilter==='need'&&!seen.has(i)||G.flora[i].origin?.includes(bookFilter)||latin.startsWith(bookFilter+' '))&&
    (name+latin+(G.flora[i].alias||'')+genusNames[genusOf(G.flora[i])].join(' ')+detail+(G.flora[i].origin||'')).toLowerCase().includes(bookQuery.toLowerCase()));
  if(bookFilter==='tw')entries.sort((a,b)=>Number(!!a.local)-Number(!!b.local));
  bookIds=entries.map(d=>d.i);
  const pages=Math.max(1,Math.ceil(entries.length/6));bookPage=Math.min(bookPage,pages-1);
  open(`收藏圖鑑 · ${seen.size} / ${G.flora.length}`,`<div class="bookFind"><input placeholder="中文屬名、學名、葉形" id="findPlant" maxlength="45" aria-label="搜尋圖鑑"><button data-a="findPlant" aria-label="搜尋圖鑑">${Wharf.icon('survey')}</button></div>
  <select id="bookGroup" aria-label="圖鑑篩選">${[['all','全部'],['morph','🧬 變異觀察 · 5 款'],['flower','開花觀察 · '+Object.keys(G.flowers).length+' 款'],['tw','🇹🇼 臺灣賣場選集 · 36 款'],['mine','現有收藏'],['need','還沒收集'],...['墨西哥','南非','加那利群島','馬達加斯加','非洲東南部'].map(v=>[v,'🌍 '+v]),...[...new Set(G.flora.map(d=>d.latin.split(' ')[0]))].map(x=>[x,genusNames[x][0]+' · '+x])].map(([v,l])=>`<option value="${v}" ${bookFilter===v?'selected':''}>${l}</option>`).join('')}</select>
  <div class="bookGrid">${entries.slice(bookPage*6,bookPage*6+6).map(({name,detail,i})=>`<button data-a="plantInfo" data-v="${i}"><span class="stamp">${have.has(i)?'✓':seen.has(i)?'曾有':'#'+(i+1)}</span><img src="${view.portrait(samplePlant(i))}" alt=""><b>${G.flowers[i]?Wharf.icon('flowers'):''}${name}</b><small>${detail}</small></button>`).join('')||'查無符合的款式'}</div>
  <div class="rackMenu">${rackBtn('bookPage',-1,'‹',bookPage?'':'disabled')}<span>${bookPage+1} / ${pages} · ${entries.length} 款</span>${rackBtn('bookPage',1,'›',bookPage+1>=pages?'disabled':'')}</div>`);
  $('findPlant').value=bookQuery;
  $('findPlant').onkeydown=e=>{if(e.key==='Enter'){bookQuery=e.target.value.trim();bookPage=0;atlas()}};
  $('bookGroup').onchange=e=>{bookFilter=e.target.value;bookPage=0;atlas()}
 }
 // A temporary catalogue specimen reuses the live turntable. No garden
 // mutation, adoption, trade, advance or photo-book actions are available here.
 function canSeeSpecimen(){
  return !picking&&!watch&&!practice&&['home','bench','exhibit'].includes(mode)
 }
 function browseSpecimen(i){
  if(!G.flora[i])return;
  const ids=bookIds.includes(i)?bookIds.slice():G.flora.map((_,j)=>j);
  specimen={origin:mode,ids,i,angle:'side',state:'adult',filtered:bookIds.includes(i)};
  mode='catalogue';stopVoice();dismiss();clearTimeout(gestureTimer);
  $('spots').innerHTML=$('fx').innerHTML=$('message').innerHTML=$('side').innerHTML='';
  A.classList.add('specimenBook');
  drawSpecimen('adult')
 }
 function nextSpecimen(step){
  const {ids,i,state}=specimen;
  if(!ids.length||Math.abs(step)!==1)return;
  specimen.i=ids[(ids.indexOf(i)+step+ids.length)%ids.length];
  drawSpecimen(state)
 }
 function drawSpecimen(state){
  const {i,ids}=specimen,d=G.flora[i];
  const phases=[['seed','幼苗'],['adult','成株']];
  if(i===69)phases.push(['red','轉色']);
  if(G.flowers[i])phases.push(['flower','開花']);
  if(!phases.some(z=>z[0]===state))state='adult';
  specimen.state=state;
  const q={...(state==='flower'?flowerSample(i):samplePlant(i)),id:-1-i,cycles:0,dx:0,dz:0,log:[],offspring:[]};
  if(state==='seed')Object.assign(q,{size:1,pot:0,juvenile:true});
  if(state==='red')q.blush=.91;
  if(state!=='flower'&&specimen.angle==='flower')specimen.angle='side';
  const which=ids.indexOf(i)+1;
  $('top').innerHTML=`<button data-a="sampleExit" data-v="card" aria-label="回到這款照護卡">${Wharf.icon('back')}</button>
   <div class="exName" aria-live="polite"><strong>${d.name}</strong><i>${zhGenus(d)} · ${d.latin}</i></div>
   <button data-a="sampleExit" data-v="index" aria-label="回圖鑑目錄">${Wharf.icon('journal')}</button>`;
  const button=(a,k,t,v)=>`<button data-a="${a}" data-v="${v}" aria-label="${t}">${Wharf.icon(k)}</button>`;
  const poses=[['side','側面'],['top','俯視'],['macro','葉心']];
  if(state==='flower')poses.push(['flower','花朵']);
  $('tools').innerHTML=`<div class="leafBox sampleTray">
   <div class="sampleLabel">${ids.length>1?button('sampleStep','left','上一款',-1):''}
    <span>圖鑑示意　${which} / ${ids.length}</span>${ids.length>1?button('sampleStep','right','下一款',1):''}
   </div>
   <div id="lens">${phases.map(([k,t])=>`<button data-a="sampleState" data-v="${k}" aria-pressed="${k===state}">${Wharf.icon(k==='flower'?'flowers':k==='seed'?'sprout':k==='red'?'color':'plant')}${t}</button>`).join('')}</div>
   <div class="turntable">${poses.map(([k,t])=>`<button data-a="angle" data-v="${k}" aria-pressed="${k===specimen.angle}">${t}</button>`).join('')}<button data-a="orbit" aria-label="自動旋轉一圈">360°</button></div></div>`;
  view.expose(q);viewAngle(specimen.angle)
 }
 function closeSpecimen(index){
  const {origin,i,ids,filtered}=specimen;specimen=null;
  A.classList.remove('specimenBook');
  if(filtered)bookPage=Math.floor(ids.indexOf(i)/6);
  else{bookQuery='';bookFilter='all';bookPage=Math.floor(i/6)}
  mode=origin;
  if(origin==='exhibit'&&current())exhibit();
  else if(origin==='bench'&&current())work();
  else{mode='home';makeHome()}
  if(index)atlas();else plantInfo(i,true)
 }
 document.addEventListener('keydown',e=>{
  if(mode!=='catalogue'||!specimen||modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){e.preventDefault();closeSpecimen(false)}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();nextSpecimen(e.key==='ArrowRight'?1:-1)}
 });
 const formRefs={
  34:'https://hort.extension.wisc.edu/articles/burros-tail-sedum-morganianum/',
  35:'https://www.rhs.org.uk/plants/327513/cotyledon-tomentosa-subsp-tomentosa/details',
  36:'https://plants.ces.ncsu.edu/plants/kalanchoe-tomentosa/',
  38:'https://www.worldfloraonline.org/taxon/wfo-0000653565',
  39:'https://biodiversityadvisor.sanbi.org/search/detail/8559a73b-33b6-4c81-a51b-666fe401e9b7',
  40:'https://worldfloraonline.org/taxon/wfo-0000652998',
  41:'https://pza.sanbi.org/haworthia-cymbiformis',
  42:'https://www.worldfloraonline.org/taxon/wfo-0000649285',
  43:'https://www.worldfloraonline.org/taxon/wfo-0000651903',
  44:'https://www.worldfloraonline.org/taxon/wfo-0000650461',
  45:'https://www.worldfloraonline.org/taxon/wfo-0000649425',
  46:'https://haworthiaupdates.org/2021/10/17/haworthia-species-mystery-supplement/',
  55:'https://plants.ces.ncsu.edu/plants/curio-rowleyanus/',
  56:'https://plants.ces.ncsu.edu/plants/ceropegia-woodii/',
  61:'https://hort.extension.wisc.edu/articles/living-stones-lithops/',
  67:'https://www.nparks.gov.sg/florafaunaweb/flora/1/3/1385'
 };
 function plantInfo(i,returning=false){
  if(!G.flora[i])return;
  if(!returning)observeForPost('read',i);
  const d=G.flora[i],owned=s.plants.filter(q=>G.species(q)===i);
  const plate=`<img src="${view.portrait(samplePlant(i))}" alt="${d.name}">`;
  const specimenLink=canSeeSpecimen()?`<button class="plateLink" data-a="sampleLook" data-v="${i}" aria-label="360 度轉看${d.name}的圖鑑示意株">${plate}<span>${Wharf.icon('turn')}360° 賞株</span></button>`:plate;
  open('圖鑑 '+(i+1)+' · '+d.name,`<div class="plantCard">${specimenLink}<b class="zhGenus">${zhGenus(d)}</b><em>${d.latin}</em>
  <b>${d.detail}</b>${d.alias?'<small>也叫 '+d.alias+'</small>':''}${d.local?'<small>臺灣賣場選集 · 同名商品</small>':''}${d.tw!==undefined?'<small>臺灣賣場選集 · '+(d.grouped?'商品群，學名僅供對照':'外型示意')+'</small>':''}${d.origin?'<small>🌍 分布或來源紀錄 · '+d.origin+'</small>':''}<small>中文為遊戲暱稱 · 本園 ${owned.length} 盆</small></div>
  <div class="rackMenu">${rackBtn('atlas',0,Wharf.icon('back')+'圖鑑')}${practice?'':rackBtn('species',i,Wharf.icon('shop')+'選購')}</div>
  ${kindOfTrait(i)?traitStamp(i):''}
  ${owned.length>1?btn('mySpecies','🪴 看我的 '+owned.length+' 盆',i):owned.length?btn('enter','查看我的 '+tag(owned[0]),owned[0].id):''}
  ${G.flowers[i]?`<div class="flowerHero"><img src="${view.portrait(flowerSample(i))}" alt=""><small>${G.flowers[i][1]}</small></div><a href="${G.flowers[i][2]}" target="_blank" rel="noopener">查看花形來源 ↗</a>${!net?'<a href="?bloom&sp='+i+'">🌷 到新手村看這款開花</a>':''}`:''}
  <p>${G.careText(i,s)}</p><small>模擬季節由春季起算，每 365 遊戲天循環。慢長期隔輪換葉。</small><p>${d.locked?'目前開放養成與收藏，繁殖方式待核對。':i===69?'葉插 · 高難度砍頭 · 花後側芽':i===73?'葉插 · 花梗苞片':d.dual?'可取葉，也可砍頭留頂芽':'遊戲繁殖 · '+['砍頭','葉插','分株'][d.kind]}</p>
  ${i===2?'<a href="https://www.worldfloraonline.org/taxon/wfo-0000650023" target="_blank" rel="noopener">查閱玉露葉窗與縱紋資料 ↗</a>':''}
  ${formRefs[i]?`<a href="${formRefs[i]}" target="_blank" rel="noopener">查看${d.name}形態參考 ↗</a>`:''}
  ${d.leafRef?`<a href="${d.leafRef}" target="_blank" rel="noopener">查閱葉插依據 ↗</a>`:''}
  ${d.dual?`<a href="${d.dual}" target="_blank" rel="noopener">查閱莖插與葉插依據 ↗</a>`:''}<a href="${d.url}" target="_blank" rel="noopener">查閱植物資料 ↗</a><p class="fine">造型與照護為遊戲模擬。沒有進口批次或產地證明，不代表實際進口。</p>`)
 }
 function plantList(row){
  const card=G.catalog.map((_,i)=>{
   const {tier,count,size,years,price}=G.lot(plantKind,i);
   const name=G.grades[tier]+(years?` · ${years} 年老叢`:'')+` ×${count}`;
   return row('order',i,`<span class="shopPlant" data-sample="${i}"></span>`,`${name}<small>第 ${size} 階 · 含盆土</small>`,`🪙 ${price}`,s.cash<price||G.space(s)<count)
  }).join('');
  return `<button class="openBook" data-a="atlas">${Wharf.icon('journal')} 收藏圖鑑 · ${G.flora.length} 款　›</button>${plantKind>=3?btn("plantInfo",G.flora[plantKind].name+" · 照護卡",plantKind):""}<div class="options">${G.names.map((name,i)=>`<button data-a="species" data-v="${i}" class="${i===plantKind?'picked':''}">${name}</button>`).join('')}</div>${card}<p>點品項選數量，再選桌面、盆架或花房。</p><details><summary>到貨與初查</summary><p>每盆外觀隨機。入園三分鐘後初查，有異狀先巡診。稀有度與株齡是遊戲設定。</p></details>`
 }
 function samples(){
  for(const el of modal.querySelectorAll('[data-sample]')){
   const {tier,size}=G.lot(plantKind,+el.dataset.sample);
   const q={sp:plantKind,kind:G.flora[plantKind].kind,size,heads:1,phase:'idle',pot:size>=6?2:1,look:173+plantKind,paint:plantKind%6,wet:0};
   if(tier)q.gene={tier,form:1,hue:tier,stripe:2,code:123,gen:0};
   el.style.backgroundImage=`url("${view.portrait(q)}")`
  }
 }
 async function checkout(a,i){
  const op=a==='order'?'purchase':'supply',focus=s.focus;
  const ok=net?await request(op==='purchase'?{op,index:i,kind:plantKind}:{op,index:i}):op==='purchase'?G.purchase(s,plantKind,i):G.supply(s,i);
  if(!ok)return;
  s.focus=focus;
  if(current())work();else home();
  if(op==='purchase'){
   const lot=G.lot(plantKind,i);
   open('已送入花房',`<div class="deal">🪴 ${G.flora[plantKind].name} ×${lot.count}　−${lot.price}</div>${practice?'':'<p>🔎 初查需現實 3 分鐘。期間能看盆、照護。完成初查再出售或交換。</p>'}${btn('nursery','🏡 前往花房')}${btn('shop','繼續選購','plants')}`)
  }else shop('supplies')
 }
 function paidMove(id,n,approved=false){
  if(!approved&&G.fee(s,n))return open('新架位',`<p>本架 50 個位置，首次使用 🪙 20，之後可重複使用。餘額 ${s.cash}</p>${s.cash>=20?btn('payMove','開架並搬入',id+','+n):'餘額不足'}`);
  if(net)return arrangeGarden({op:'move',id,to:n},()=>{sound.fx('settle');home()});
  if(G.move(s,id,n)){sound.fx('settle');home()}
 }
 function placeMother(kind,n){
  if(net)return startBasket('plant',0,{kind,to:n,back:'rack'});
  const cost=25+G.fee(s,n);
  open('購入普通母株',`<p>${G.names[kind]} 含盆土 🪙 25 ${cost>25?'＋ 首次開架 🪙 20':''}</p><p>餘額 ${s.cash} → ${s.cash-cost}</p>${s.cash>=cost?btn('buyPlaced',`確認支付 🪙 ${cost}`,kind+','+n):'餘額不足，請改選已開架的位置。'}`)
 }
 function shop(tab='pots'){
  if(practice)return;
  const row=(a,v,img,title,val='',off=false)=>`<button class="merch" data-a="${a}" data-v="${v}" ${off?'disabled':''}>${img}<span class="txt">${title}</span><strong>${val}</strong></button>`;
  const groups=['plants','supplies','pots','sale','land'];
  const groupIcons={plants:['plant','買多肉'],supplies:['box','資材庫'],pots:['pot','買盆'],sale:['basket','出售'],land:['nursery','擴建']};
  let h=marketTabs(tab==='sale'?1:0)+`<div class="shopTabs">${groups.map(x=>`<button data-a="shop" data-v="${x}" class="choice ${x===tab?'waiting':''}"><span>${Wharf.icon(groupIcons[x][0])}</span><span class="txt">${groupIcons[x][1]}</span></button>`).join('')}</div>`;
  if(!net&&(tab==='supplies'||tab==='plants'&&s.cash<25))h+=shiftTile();
  if(tab==='plants'){
   h+=plantList(row)
  }else if(tab==='supplies'){
   h+=inventory()+(net?stockDrop():'')+'<p class="stockNote">分盆或換盆時，每盆消耗盆、土、顆粒各 1 份。肥料從「看盆 → 栽培」使用。效果、價格為遊戲設定。</p>';
   h+=row('kit',0,Wharf.icon('basket'),'分盆小包<small>盆、土、顆粒各 1</small>','🪙 16',s.cash<16);
   G.supplies.forEach((name,i)=>h+=row('supply',i,Wharf.icon(['pot','soil','stone','feed'][i]),name+' ×'+G.packs[i],'🪙 '+G.costs[i],s.cash<G.costs[i]));
   h+='<p>造型盆庫存　'+s.stock.slice(1).map((n,i)=>pots[i+1]+' ×'+n).join('、')+'</p>'
  }else if(tab==='pots'){
   h+='<p class="txt">買好後再挑植株，換下的盆會放回架上。造型不影響根團空間。</p>';
   for(const k of [1,2,3]){
    h+=row('buy',k,vase(k),pots[k],`🪙 ${G.prices[k]}`,s.cash<G.prices[k]);
    if(s.stock[k])h+=row('choose',k,'↳','使用庫存','× '+s.stock[k]);
   }
   if(localPots().some(q=>q.style))h+=row('choose',0,vase(0),'換回陶盆','↩');
  }else if(tab==='sale'){
   if(!net&&!practice&&G.sync(s,now()))save();
   h+='<div class="townGrid">'+btn('records',Wharf.icon('journal')+'植株流向')+btn('auction',Wharf.icon('bell')+'拍賣場 · '+bidShelf().length)+'</div><p class="marketQuiet">批發市場 · 連盆回收，先照顧一輪。依級別、尺寸、整年株齡與頭數估值，回收八成，另計造型盆。送拍後不另分得標金。</p>';
   h+=collection(localPots(),'sale',saleRow);
  }else{
   h+=`<p class="txt">${net?'伺服器存檔 · 每座園增加 50 盆總容量。起始園各區第一格免開架費。':''}每架首次使用 🪙 20，50 個位置共用。舊盆所在架已開放。已開放 ${(s.fields.length+1)*18} 區。跨園搬家可先移回花房，再到新園安置。</p>`;
   isles.forEach((x,i)=>{const cost=G.rents[i-1];if(i<=s.fields.length)h+=row('visit',i,Wharf.icon(['nursery','sun','moon'][i]),x,i===s.page?'✓':'→');else if(i===s.fields.length+1)h+=row('expand',i-1,Wharf.icon('palette'),x+' +18 區','🪙 '+cost,s.cash<cost)});
  }
  if(isHall())h+=coffeeEntry();
  h+=`<details><summary><span class="txt">最近收支 · 遊戲幣</span></summary>${s.ledger.map(t=>`<p>${t.label} ${t.label==='出售'?'#'+t.v:t.label==='買盆'?pots[t.v]:t.label==='擴建'?isles[t.v+1]:''}　${t.amount>0?'+':''}${t.amount}</p>`).join('')}</details>`;
  open('花園商店',h);if(tab==='plants')samples();modal.querySelector('.head strong').outerHTML=`<strong class="shopSign">${Wharf.icon('shop')}<span>花園商店<small>遊戲幣</small></span>${Wharf.cash(s.cash.toLocaleString('zh-TW'))}</strong>`;
 }
 const strain=q=>G.traitName(q)||(q.gene?['薄荷','紫霧','桃露','蜜橙','晴空','青梨'][q.gene.hue]+['素葉','星點','霞尖','金環'][q.gene.tier]:'原色');
 const stars=q=>'★'.repeat(1+(q.gene?.tier||0));
 function lab(){
  const q=current();
  open('育種小屋',`${btn('traitBook','🧬 變異圖鑑 · 白化、斑錦、綴化')}${mutationDemo?'':'<a href="?mutation">🪴 新手村 · 變異花室</a>'}<button class="merch" data-a="breed">${s.breeding?'🧬 隨機育種 ✓':'🌱 原色繁殖 ✓'}　⇄</button>
  ${q?`<div class="deal">${tag(q)} · ${strain(q)} ${stars(q)}</div>${q.phase==='idle'?'<button class="merch" data-a="card">📸 製作分享卡</button>':'<p>完成這批後就能製作分享卡。</p>'}`:''}
  <p>切換從下一批開始。原色模式也可能取葉或砍頭失敗。隨機育種的成活率、外觀和星級全是遊戲設定，沒有真實行情或保育意義。</p>
  <p>🍃 取葉有 12% 葉基破損，完整葉的發根率為飽滿葉 70%、偏薄葉 53%。<br>✂️ 莖高由下往上計。分離當下保留頂芽和母樁。稍後分開觀察。七福神與朧月超過 75% 的切點有 18% 頂芽切端軟化機會，其餘為 6%。切口完好的頂芽發根率為低段 66%、中段 80%、高段 42%。低於 25% 時母樁最多長 3 芽。<br>唐印在中段 35–65% 的切後軟化風險為 30%，完整頂芽發根率為 48%，偏離中段則分別是 62%、25%。紅尖龍舌、月影與麗娜蓮在中段分別為 17%、66%，其他切點為 36%、43%。<br>🪴 玉露分株 90%　🌱 側芽每盆 80%<br>母樁長 1～6 芽。失敗可回到母株繼續養。</p>
  <p>手選切下的頂芽延續原有葉紋與星等。隨機育種的新苗有 20% 機會升一星，上限四星。第一代隨機配色，後代有 75% 機會直接沿用主色，其餘重新選色。葉寬與斑紋也會變化。</p>
  ${collection(s.plants.filter(x=>x.gene||G.variation(x)),'traits',x=>plantTile(x,'enter',x.id,true))}`);
 }
 let shared;
 async function card(q){
  const pic=new Image();pic.src=view.photo(720);await pic.decode();
  const c=document.createElement('canvas');c.width=800;c.height=1020;
  const ctx=c.getContext('2d');ctx.fillStyle='#17594b';ctx.fillRect(0,0,800,1020);
  ctx.fillStyle='#fff6d8';ctx.fillRect(22,22,756,976);
  ctx.drawImage(pic,40,40,720,720);ctx.textAlign='center';
  function line(t,y,size,col='#17594b'){ctx.font=`bold ${size}px sans-serif`;ctx.fillStyle=col;ctx.fillText(t,400,y,680)}
  line((nickname(q)?nickname(q)+'  ·  ':'')+G.profile(q).name+'  ·  '+strain(q)+'   '+stars(q),830,48);
  line('第 '+(q.gene?.gen||0)+' 代   /   '+q.heads+' 頭   /   '+(practice?q.cycles+' 次照護':'生長 '+ageText(q)+'（遊戲）'),893,34);
  line('我的開心多肉園   ✦   '+G.hallmark(q),956,32,'#9c5436');
  const blob=await new Promise(resolve=>c.toBlob(resolve));
  shared=new File([blob],'我的開心多肉園-'+q.id+'.png',{type:'image/png'});
  open('分享這盆',`<img class="shot" style="max-height:46dvh;object-fit:contain" src="${c.toDataURL()}">${letterKey('letterOld')}<button class="merch" data-a="send">${Wharf.icon('share')}分享圖片</button><a class="shareDownload" download="${shared.name}" href="${c.toDataURL()}">${Wharf.icon('setdown')}儲存圖卡</a>`);
 }
 async function sendCard(){
  const data={files:[shared]};
  try{if(navigator.canShare?.(data)){await navigator.share(data);return}}catch(e){if(e.name==='AbortError')return}
  modal.querySelector('a[download]').click()
 }
 const roomKey='yaya.room',ticket='yaya.visitor';
 let connected=false,migrationReady=false;
 async function establishGarden(){
  if(connected)return;
  const old=D.read(ticket),legacy=/^[a-f0-9]{64}$/.test(old)?old:undefined;
  const start=()=>D.post({op:'session',legacy});
  const j=await (navigator.locks?navigator.locks.request('yaya-garden-browser',start):start());
  if(!j.ready)throw Error('session');
  migrationReady=j.migrating&&legacy;connected=true
 }
 const btn=(a,t,v='')=>`<button class="merch" data-a="${a}" data-v="${v}">${t}</button>`;
 function lobby(){marketStart()}
 // Only project the geometry. Currency, identity, inventory, survival,
 // history and the next enabled action still come from the committed room.
 function previewCommand(cmd,motion){
  if(!net||!view||modal.open||wetDesk||D.lite)return;
  if(cmd.op==='move'||cmd.op==='adjust'){
   if(!['move','home','place'].includes(mode)&&!showingSeed())return;
   const copy=structuredClone(s),plant=G.by(copy,cmd.id);
   if(!plant||plant.offer||plant.park||plant.dipAt!=null)return;
   if(cmd.op==='move'){
    if(plant.slot===cmd.to||G.at(copy,cmd.to)?.offer||!G.move(copy,plant.id,cmd.to,now()))return
   }else{
    for(const dir of cmd.action.split(','))G.adjust(plant,dir);
    motion.draft=copy;
    for(const dir of motion.waiting||[])G.adjust(plant,dir)
   }
   motion.moved=true;
   A.dataset.preview='move';
   view.garden(copy)
  }else if(cmd.op==='act'&&cmd.action?.startsWith('snip:')&&picking?.type==='cut'&&picking.review?.plant){
   const draft=picking.review.plant,cut=G.latestCut(draft);
   if(!cut||draft.id!==cmd.id||cutAction()!==cmd.action||!G.topLive(draft))return;
   motion.split={id:draft.id,look:draft.look,level:cut.level,above:cut.above,below:cut.below};
   A.dataset.preview='split';
   sound.fx('snip');view.observe(draft,'cut')
  }
 }
 async function request(x,motion={}){
  if(busy)return false;
  busy=true;A.classList.add('syncing');
  const progress=document.createElement('div');
  progress.id='gardenProgress';progress.setAttribute('role','status');progress.setAttribute('aria-live','polite');
  progress.innerHTML=Wharf.icon('sprout')+'<strong>'+(A.classList.contains('joining')?'正在打開花園':'正在同步')+'</strong><i aria-hidden="true"></i>';
  A.appendChild(progress);
  try{
   await establishGarden();
   const body=prepareRequest(x);
   const response=D.post(body);
   // Start the network request before drawing any expensive 3D geometry.
   try{previewCommand(x,motion)}catch{delete motion.split;delete A.dataset.preview}
   const data=await response;
   if(!data.me?.roomOnly||data.me.practice||!G.valid(data.me))throw Error('invalid snapshot');
   try{
    if(migrationReady&&localStorage.getItem(ticket)===migrationReady)localStorage.removeItem(ticket);
    migrationReady=false;
    if(data.room!=='PUBLIC')localStorage.setItem(roomKey,data.room)
   }catch{}

   const delta=net&&x.op==='claim'?data.me.cash-s.cash:0;
   synced(data,body);A.classList.remove('joining');net=data;anchor=performance.now();s=data.me;
   D.setCoffeeContext(isHall()?net.play:null,refreshCoffee);
   if(delta>0)setTimeout(()=>coinFlight(delta),120);
   if(gaveNotice){const message=gaveNotice;gaveNotice='';setTimeout(()=>alertBox(message),160)}
   return true
  }catch(e){
   try{
    if(motion.moved)view.garden(s);
    if(motion.split&&current())view.observe(livePlant(current()))
   }finally{connectionIssue(e,x)}
   return false
  }finally{delete A.dataset.preview;progress.remove();busy=false;A.classList.remove('syncing')}
 }
 let coffeeQueued=0;
 function refreshCoffee(){
  clearTimeout(coffeeQueued);
  if(!isHall())return;
  if(busy||wetDesk?.pending){coffeeQueued=setTimeout(refreshCoffee,300);return}
  const focus=s.focus,amount=s.cash;
  request({op:'join'}).then(ok=>{
   if(!ok)return;
   s.focus=G.by(s,focus)?focus:0;
   const el=A.querySelector('.coinPill');
   if(el){
    el.setAttribute('aria-label','商城 · '+s.cash+' 金幣');
    el.innerHTML=Wharf.cash(s.cash.toLocaleString('zh-TW'))+'<span class="shopHint">商店</span>'
   }
   if(s.cash>amount)coinFlight(s.cash-amount)
  })
 }
 function followGardenLink(){
  if(!routeAfterJoin||!net||wetDesk||showingSeed())return;
  const k=routeAfterJoin;routeAfterJoin='';
  if(k==='water')openWater('hose');
  else if(k==='audio')soundPanel();
  else if(k==='photo')goWalk('photo');
  else if(k==='prints')walkAlbum();
  else if(k==='ideas')walkList();
  else if(k==='atlas'||k==='tw'){if(k==='tw')bookFilter='tw';atlas()}
 }
 async function refreshRoom(room=net?.room,showMarket=true){
  if(await request({op:'join',room})){
   home();
   if(resumeBath()){routeAfterJoin='';return}
   if(showMarket&&!showingSeed())board();else followGardenLink()
  }
 }
 async function deal(x){
  if(await request(x)){home();board()}
 }
 const motifs=['奶油邊','中線','橫帶','星點','波紋','雪尖'];
 const desc=q=>marketItem(q,true);
 const cost=o=>o.price?'🪙 '+o.price:'⇄ '+G.flora[o.kind].name+' '+ '★'.repeat(1+o.tier)+'以上';
 const eligible=G.listable;
 function board(){marketBoard()}
  async function arrangeGarden(command,done=home){
  const focus=s.focus;
  if(!await request(command))return;
  s.focus=focus;done()
 }
 // Let the player keep tapping the same pot while a save is in flight.
 // Only relative adjustments can be combined. A failed write cancels the rest.
 let nudging=null;
 function queueNudge(dir){
  const job=nudging;
  if(!['up','down','left','right','turn','center'].includes(dir))return;
  if(job.waiting.length>=64){$('gardenProgress').querySelector('strong').textContent='正在存放位置，請稍候';return}
  job.waiting.push(dir);
  const draft=job.motion.draft;
  if(!draft)return;
  G.adjust(G.by(draft,job.id),dir);
  if(!job.frame)job.frame=requestAnimationFrame(()=>{
   job.frame=0;
   if(nudging===job&&job.motion.draft===draft&&A.dataset.preview==='move'){
    view.garden(draft);
    A.dataset.steps=String(job.waiting.length)
   }
  })
 }
 async function nudgeGarden(first){
  if(!source||nudging)return;
  const job=nudging={id:source,waiting:[],frame:0,finish:false};
  try{
   let steps=[first];
   while(steps.length){
    job.motion={waiting:job.waiting};
    const focus=s.focus;
    const ok=await request({op:'adjust',id:job.id,action:steps.join(',')},job.motion);
    cancelAnimationFrame(job.frame);job.frame=0;
    if(!ok)return;
    s.focus=focus;steps=job.waiting.splice(0,16)
   }
   if(job.finish)home();else makeHome()
  }finally{cancelAnimationFrame(job.frame);delete A.dataset.steps;nudging=null}
 }
 function onlineLayout(a,v){
  const n=Number(v),p=current(),id=p?.id;
  switch(a){
   case 'gardenTab':case 'visit':
    if(n!==s.page)arrangeGarden({op:'visitGarden',index:n});return true;
   case 'expand':arrangeGarden({op:'expand',index:n});return true;
   case 'buy':arrangeGarden({op:'pot',index:n},()=>{header();choose(n)});return true;
   case 'wear':{
    const [plant,index]=v.split(',').map(Number);
    arrangeGarden({op:'equip',id:plant,index},()=>enter(plant));return true
   }
   case 'payMove':{
    const [plant,to]=v.split(',').map(Number);paidMove(plant,to,true);return true
   }
   case 'buyPlaced':{
    const [kind,to]=v.split(',').map(Number),stay=mode==='home';
    arrangeGarden({op:'purchase',kind,index:0,to},()=>{home();if(stay)showRack(to%G.N,Math.floor(to/G.N/25))});return true
   }
   case 'shelve':if(id)arrangeGarden({op:'shelve',id});return true;
   case 'displayPot':arrangeGarden({op:'display',id:n});return true;
   case 'nudge':nudgeGarden(v);return true;
   case 'paint':if(!id)return true;if(p.style)shop();else arrangeGarden({op:'paint',id},()=>work('grow'));return true;
   case 'roof':arrangeGarden({op:'roof'},()=>{dismiss();makeHome()});return true;
   case 'build':
    if(dest===null)return false;
    arrangeGarden({op:'build',index:dest,kind:paletteItems[n]});return true;
   default:return false
  }
 }
 function onlineClick(a,v){
  if(onlineLayout(a,v))return true;
  if(mode==='preview'&&a==='close'){home();board();return true}
  const q=net.offers[Number(v)];
  if(['home','slot','hint','sound','voice','cc','close','info','album','zoom','reset','act','enter','card','send','shop','order','supply','species','feed','atlas','findPlant','bookPage','plantInfo','palette','build','move','moveHere','zones','zoneBadge','rackCheck','rackBack','zone','rackPage','seat','rackPlant','rackMove','choose','adopt','nursery','family'].includes(a))return false;

  if(a==='dna'&&current()?.phase==='idle')card(current());
  else if(a==='pick')offerChoices();
  else if(a==='post'){
   const p=G.by(s,+v);
   if(p)openPricing(p)
  }else if(a==='price'||a==='swap'){
   const [id,price=0]=v.split(',').map(Number);
   const o={id,price,kind:+($('want')?.value||0),tier:+($('rank')?.value||0)};
   const plant=G.by(s,id);if(!plant||!eligible(plant))return offerChoices();
   open('確認上架',marketItem(plant)+`<div class="receiptStrip"><span>${price?'成交可收':'希望交換'}</span><b>${cost(o)}</b></div>
    <p class="marketQuiet">成交後，本株還可交易 ${G.remaining(plant)-1} 次。名稱與流向會公開。</p>`+btn('publish','確認上架',[id,price,o.kind,o.tier].join(','))+btn('board','取消'))
  }else if(a==='publish'){
   const [id,price,kind,tier]=v.split(',').map(Number);deal({op:'list',id,price,kind,tier})
  }else if(a==='cancelOffer')deal({op:'cancel',id:q.id,token:q.offer.token});
  else if(a==='inspect'){
   const o=q.offer;
   const possible=s.plants.filter(p=>eligible(p)&&s.invite?.id!==p.id&&G.species(p)===o.kind&&(p.gene?.tier||0)>=o.tier);
   offerView(q,v,possible)
  }else if(a==='preview'){
   dismiss();mode='preview';$('spots').innerHTML=$('side').innerHTML=$('fx').innerHTML=$('message').innerHTML='';
   $('tools').innerHTML='<div class="bar">'+btn('orbit','360°')+btn('inspect','↩ 回攤位',v)+'</div>';
   view.observe({...q,phase:'idle',pot:q.pot??(q.size>=6?2:q.size>=3?1:0),angle:0,cut:q.cut,paint:q.paint,missing:q.missing,level:q.level,stripped:q.stripped,guard:q.guard,wet:0});
  }else if(a==='confirm'){
   const [i,id]=v.split(',').map(Number),item=net.offers[i];
   dealReview(item,i,id);
  }else if(a==='take'){
   const [i,id]=v.split(',').map(Number),item=net.offers[i],button=modal.querySelector('[data-a=take]');
   if(!item||!button||button.dataset.v!==v||item.offer.token!==button.dataset.token||button.disabled)return board();
   button.disabled=true;
   deal({op:'take',id,token:item.offer.token})
  }else{home();board()}
  return true;
 }
 function displayTime(){
  const badge=A.querySelector('.time'),t=now(),p=current();
  const min=480+Math.floor(Math.max(0,t-(net?.epoch??s.epoch??t))/6000);
  const w=G.weather(s,t);sound.scene(net?0:w.kind);
  const h=Math.floor(min/60)%24,pad=x=>String(x).padStart(2,'0');
  if(badge?.closest('.miniTime'))badge.textContent=pad(h)+':'+pad(min%60);
  else if(badge?.closest('.isleTime')){
   const value=Wharf.weather(w,h)+pad(h)+':'+pad(min%60)+' · 10×';
   if(badge._clock!==value){badge._clock=value;badge.innerHTML=value}
  }
  else if(badge)badge.textContent=practice?(weatherDemo?skyLabel(w)+' · 新手村':'🏡 新手村'):`${w.kind>=2?w.icon:h>=6&&h<18?w.icon:'🌙'} ${pad(h)}:${pad(min%60)} · 10×`;
  const tagDay=A.querySelector('.deskTicket small');
  if(p&&tagDay){const label='第 '+(G.ageDays(p,t)+1)+' 天';if(tagDay.textContent!==label)tagDay.textContent=label}
  if(!practice&&p?.due&&$('remain')){
   const left=Math.max(0,Math.ceil((p.due-t)/1000));
   $('remain').textContent=`實際 ${pad(Math.floor(left/60))}:${pad(left%60)}`;
   $('growth').value=1-(p.due-t)/G.delay(p)
  }
 }
 function gateLinks(){
  return '<nav class="entryLinks"><a href="?village&topics">🏡 '+(practice?'換個主題':'新手村')+'</a>'+(practice?'<a href="?start&amp;market">進入花園</a>':'<a href="?welcome">回入口</a>')+'</nav>'
 }
 function clockInfo(){
  if(practice)return open('新手村'+(lesson?' · '+lesson[1]:''),`<p>在這裡可以手動推進。盆栽、遊戲幣和時間都和自己的花園分開。</p>${gateLinks()}<a href="?welcome">回到遊戲入口</a>`);
  open('🕰️ 花園時鐘',`<p>第 ${1+Math.floor((480+Math.max(0,now()-(net?.epoch??s.epoch))/6000)/1440)} 天 · 10×</p><p>現實 1 分鐘＝花園 10 分鐘。離開後這一段仍會走完，下一次照護等你決定。倒數顯示現實分秒。</p><p>左右滑轉盆，上下滑看葉心，雙指縮放。按 360° 自動轉一圈。</p><p>等待長度與日夜是遊戲設定。</p>${net?'好友房也使用 10 倍時鐘。':gateLinks()}`);
 }
 async function tick(){
  if(document.hidden||practice||entry&&!net||$('doorSheet')?.open)return;
  rollPost();tickLots();refreshProgress();tickSun();walkTimer();
  if(mode==='loose'||mode==='wounds')return tickExtra();
  if(mode==='clinic')return tickClinic();
  if(mode==='variants')return tickTrait();
  displayTime();
  const watering=mode==='pouring'&&wetDesk;
  if(picking||busy||modal.open||pointer||(watering?watering.pending||watering.drag||watering.keyTouch||watering.keyHold:!['bench','home','exhibit'].includes(mode)))return;
  const t=now();
  if((mode==='bench'||mode==='exhibit'&&!watch?.step)&&current()?.wet===1){
   const q=livePlant(current());
   if(q.growing&&frameLeaf!==q.growing){frameLeaf=q.growing;if(mode==='bench')view.observe(q);else if(watch)drawWatch();else view.expose(q,true)}
  }
  const stamp=!net?Math.floor((t-s.epoch)/360000):0,changedHour=stamp!==(watering?watering.hour:lastHour);
  if(watering)watering.hour=stamp;else lastHour=stamp;
  const scatterDue=net&&s.rimDay&&G.day(s,t)>s.rimDay;
  if(!changedHour&&!scatterDue&&!s.plants.some(q=>!q.offer&&(G.waterDeadline(q)?G.waterDeadline(q)<=t:q.loose?.some(l=>l.until&&l.until<=t)||(G.afterCut(q)?.until&&G.afterCut(q).until<=t)||(q.exam?.until&&q.exam.until<=t)||(q.arrivalAt&&q.arrivalAt<=t&&q.phase==='idle'&&!q.rot&&!q.exam&&!q.peck&&!q.ivory&&!G.finished(q))||(q.whiteDue&&q.whiteDue<=t)||(q.fadeAt&&q.fadeAt<=t)||(q.flowerAt&&q.flowerAt<=t)||(q.due&&q.due<=t)||(q.waterDue&&q.waterDue<=t)||(G.partner(q)?.due&&G.partner(q).due<=t)||q.pending?.some(r=>r.due&&r.due<=t))))return;
  const id=s.focus,prior=current()?.log.length,oldPhase=current()?.phase;
  let changed=true;
  if(net){
   if(performance.now()<nextCheck)return;
   nextCheck=performance.now()+5000;
   if(!await request({op:'join'})){
    if(watering&&wetDesk===watering){releaseWater();s.focus=0;mode='home';makeHome()}
    return
   }
   s.focus=id&&G.by(s,id)?id:0
  }else changed=G.sync(s,t);
  if(watering){
   if(wetDesk!==watering)return;
   if(!net&&changed)save();
   if(changed||changedHour)updateWateringClock(watering);
   return
  }
  if(mode==='exhibit'&&current()?.phase==='idle'){
   save();if(watch)drawWatch();else view.expose(livePlant(current()),true);return
  }
  if(current()){
   work('grow');
   announceGrowth(oldPhase,current());
   if(G.unreadCut(current())&&current().log.length>prior)cutPanel();
   else if(current().log.length>prior&&current().log.at(-1)==='這次未成活'&&!failedBatch(current()))alertBox('這次沒成活，回母株繼續養');
  }else home()
 }
 setInterval(tick,500);
 document.addEventListener('visibilitychange',tick);
 let picking=null;
 function choosePart(type,base=false){
  const p=current(),leaf=type==='leaf',basal=leaf&&(base||!G.canTake(s,p)&&!!G.basal(p).length);
  if(leaf&&!basal&&G.leaves(p).length<=4)return alertBox('先留下最後四片葉');
  picking={type,basal,id:null,ids:[],limit:leaf?Math.min(basal?G.basal(p).length:G.leaves(p).length-4,G.space(s),41):1};stopVoice();clearTimeout(gestureTimer);
  $('fx').innerHTML=$('spots').innerHTML=$('side').innerHTML='';
  $('top').innerHTML=b('abortPart','back','取消')+`<div class="title partTitle artPart">${leaf?'點葉可多選':'點莖選切點'}</div>`+(!basal&&G.canTake(s,p)&&G.canTop(s,p)?b('switchPart',leaf?'cut':'leaf',leaf?'改砍頭':'改取葉','otherRoute','',true):'')+b('sound',sound.prefs.on?'sound':'mute',sound.prefs.on?'全部靜音':'開啟聲音');
  $('side').innerHTML=b('voice','sound','聽提示','partVoice');
  drawPart()
 }
 function toggleLeaf(id){
  if(id===null)return;
  if(picking.allowed&&!picking.allowed.includes(id))return;
  if(picking.basal&&!G.basal(current()).includes(id))return;
  const {ids,limit}=picking,i=ids.indexOf(id);
  picking.id=id;
  if(i>=0)ids.splice(i,1);
  else if(ids.length<limit)ids.push(id);
  else alertBox(picking.basal?'沒有空位，先安置小苗':'已達上限，需留四葉和足夠盆位');
  drawPart()
 }
 function selectPart(dir){
  if(picking.type==='cut')return stepAim(dir*5);
  const p=current(),ids=picking.allowed||(picking.basal?G.basal(p):G.leaves(p)),i=ids.indexOf(picking.id);
  picking.id=ids[i<0?0:(i+dir+ids.length)%ids.length];
  drawPart()
 }
 function placeLowerLeaves(){
  const used=[];
  for(const el of $('spots').querySelectorAll('.lowerPin')){
   const m=view.lowerPoint(+el.dataset.v);
   if(!m||m.x<23||m.x>A.clientWidth-23||m.y<120||m.y>A.clientHeight-170||used.some(v=>Math.hypot(v.x-m.x,v.y-m.y)<42)){el.hidden=true;continue}
   used.push(m);el.hidden=false;el.style.left=m.x+'px';el.style.top=m.y+'px'
  }
 }
 function drawPart(){
  const p=current(),{id,type}=picking,leaf=type==='leaf';
  if(picking.allowed)return drawExtra(p);
  if(type==='cut'){
   const specimen={...p,phase:'idle',picking:type,target:id,growing:practice?0:G.cutProgress(p,now())};
   picking.growth=specimen.growing;picking.axis=G.cutAxis(specimen);
   view.observe(specimen);
   return writeCutControls(p)
  }
  const layered=picking.basal&&['shoot','choice','idle'].includes(p.phase);
  if(picking.basal){
   $('top').querySelector('.partTitle').textContent=layered&&picking.whole?'母樁全株':'母樁下葉';
   const preview=$('side').querySelector('.lowerMode');if(preview)preview.remove();
   if(layered)$('side').innerHTML+=careButton('baseLayer',`<img alt="" src="${view.portrait({...p,phase:'idle',guard:false})}"><small>${picking.whole?'看下葉':'看全株'}</small>`,'','lowerMode',`aria-label="${picking.whole?'只看下葉':'看母株全貌'}" aria-pressed="${!!picking.whole}"`);
   $('spots').innerHTML=picking.whole?'':G.basal(p).map((i,j)=>careButton('pickLower',`<span>${picking.ids.includes(i)?'✓':i<6?i+1:j+1}</span>`,i,'lowerPin',`aria-label="${G.basalLabel(i)}" aria-pressed="${picking.ids.includes(i)}"`)).join('')
  }
  view.observe({...livePlant(p),showCanopy:picking.whole,phase:picking.basal?(['shoot','choice','idle'].includes(p.phase)?p.phase:'stump'):'idle',picking:type,basalPick:picking.basal,target:id,selected:picking.ids});
  const desc=picking.whole?'全株對照 · 切回下葉即可選取':id===null?layered?'暫時隱藏上方側芽':'點葉選取，再點取消':picking.basal?'母樁 · '+G.basalLabel(id):`${G.labelLeaf(id)} · ${G.thin(p,id)?'偏薄':'飽滿'}`;
  $('message').innerHTML=`<div class="bubble partTip">${net?budPicker(p):''}<span>${desc}<br><small>已選 ${picking.ids.length} / ${picking.limit}${picking.ids.length?' · 再點取消':''}</small></span></div>`;
  $('tools').innerHTML=`<div class="bar pruning">${b('cyclePart','left','上一個','',-1)}${id!==null?b('togglePart',picking.ids.includes(id)?'close':'add','選取或取消'):b('abortPart','close','取消')}${picking.ids.length?`<button data-a="commitPart" aria-label="確認拔取" class="pluckAll">${Wharf.icon('leaf')} 取下 ${picking.ids.length} 片</button>`:''}${b('cyclePart','right','下一個','',1)}</div>`
 }
 let ignoreUntil=0,handledTap=null;
 document.addEventListener('click',e=>{
  if((performance.now()<ignoreUntil||handledTap)&&e.detail!==0)return;
  const el=e.target.closest('button[data-a]');if(mode==='pouring'&&e.detail!==0&&el?.closest('#spots'))return;if(el)handle(el.matches('.quick.dual')&&e.target.closest('i')?'quickAlt':el.dataset.a,el.dataset.v);
 });
 const contacts=new Map(),distance=()=>{const [a,b]=[...contacts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 let prior=0;
 function coords(e){const r=A.getBoundingClientRect();return {x:e.clientX-r.x,y:e.clientY-r.y}}
 function nearest(pt){
  let best=100,found=-1;
  view.targets().forEach((v,i)=>{
   const d=Math.hypot(pt.x-v.x,pt.y-v.y);
   if(d<best&&d<Math.max(35,A.clientWidth*.119*view.zoom())){best=d;found=i}
  });return found;
 }
 A.addEventListener('pointerdown',e=>{
  handledTap=null;
  if(e.target.closest('#gardenGuide')){ignoreUntil=0;return}
  if(mode==='craft'||mode==='pouring'||modal.open||e.target.closest('header,section,#side,#message,.headTarget')||e.button!==0)return;
  const q=coords(e);contacts.set(e.pointerId,q);
  if(contacts.size>1){
   prior=distance();
   if(pointer){
    if(pointer.slice&&!pointer.multi&&pointer.slice===picking)aimAt(pointer.original);
    pointer.multi=true
   }
   return
  }
  if(picking?.type==='cut'){
   const rail=!!e.target.closest('#cutRail');
   pointer={slice:picking,original:picking.id,start:q,prev:q,rail,drag:false,id:e.pointerId};
   A.setPointerCapture(e.pointerId);
   if(rail)aimAt(railPick(e.clientY));
   return
  }
  const hit=e.target.closest('[data-slot]'),slot=hit?+hit.dataset.slot:-1;
  pointer={start:q,prev:q,slot,drag:false,id:e.pointerId,plant:mode==='move'&&slot>=0&&G.zone(s,slot).length===1&&G.at(s,slot)?.id};
 });
 A.addEventListener('pointermove',e=>{
  if(!contacts.has(e.pointerId)||!pointer)return;
  const q=coords(e);contacts.set(e.pointerId,q);
  if(contacts.size>1){const d=distance();if(prior>0){const [a,b]=contacts.values();view.magnify(d/prior,(a.y+b.y)/2)}prior=d;return}
  if(pointer.multi||e.pointerId!==pointer.id)return;
  if(pointer.slice){
   if(picking!==pointer.slice)return;
   const dx=q.x-pointer.start.x,dy=q.y-pointer.start.y;
   if(!pointer.drag&&Math.hypot(dx,dy)>5){
    pointer.drag=true;pointer.turn=!pointer.rail&&Math.abs(dx)>Math.abs(dy)*1.15;
    $('cutRail').classList.toggle('tracking',!pointer.turn)
   }
   if(pointer.drag){
    if(pointer.turn)view.drag(q.x-pointer.prev.x,0);
    else aimAt(pointer.rail?railPick(e.clientY):view.cutPick(q.y),!pointer.rail)
   }
   pointer.prev=q;
   return
  }
  if(Math.hypot(q.x-pointer.start.x,q.y-pointer.start.y)>7){
   if(!pointer.drag)A.setPointerCapture(e.pointerId);pointer.drag=true;
  }
  if(pointer.drag){
   $('fx').innerHTML='';
   if(pointer.plant){$('fx').innerHTML=`<div class="floatPlant" style="left:${q.x}px;top:${q.y}px">${I('plant')}</div>`}
   else view.drag(q.x-pointer.prev.x,q.y-pointer.prev.y);
  }
  pointer.prev=q;
 });
 function end(e){
  const registered=contacts.delete(e.pointerId);
  if(!pointer||!registered)return;
  if(pointer.slice){
   if(!contacts.size){
    if(pointer.slice===picking){
     $('cutRail')?.classList.remove('tracking');
     if(e.type==='pointercancel')aimAt(pointer.original);
     else if(!pointer.multi&&!pointer.turn){
      const q=coords(e);
      const hit=pointer.rail?railPick(e.clientY):pointer.drag?view.cutPick(q.y):view.cutTap(q.x,q.y);
      if(hit==null)outOfSlice(q.y);else aimAt(hit,!pointer.rail)
     }
    }
    pointer=null
   }
   return
  }
  if(!pointer.drag&&!pointer.multi&&pointer.slot>=0&&e.type==='pointerup'&&e.pointerType==='touch'){
   const button=e.target.closest('[data-slot]');
   if(button&&+button.dataset.slot===pointer.slot){handledTap=button;slot(pointer.slot)}
  }else if(pointer.drag||pointer.multi){
   ignoreUntil=performance.now()+95;$('fx').innerHTML='';
   if(!pointer.multi&&pointer.plant&&e.type==='pointerup'){
    source=pointer.plant;const i=nearest(coords(e));if(i>=0)slot(i);else makeHome(false);
   }
  }
  if(!contacts.size)pointer=null;
 }
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
 $('view').addEventListener('click',e=>{
  if(performance.now()<ignoreUntil||handledTap)return;
  if(['craft','pouring','catalogue','variants','clinic','reviewCare','loose','wounds','paper','yard','framing'].includes(mode))return;
  if(mode==='exhibit'){
   if(watch){const pos=coords(e),id=view.hit(current(),pos.x,pos.y);if(id!=null){watch.id=id;drawWatch()}}
   return
  }
  if(mode==='bench'){
   if(picking?.type==='weed')return;
   const pos=coords(e),p=current(),q=suggestion(p);
   if(picking&&!modal.open){
    if(['weed','cluster','cut'].includes(picking.type))return;
    if(picking.basal&&picking.whole){picking.whole=false;drawPart();return}
    const id=view.hit(p,pos.x,pos.y);
    if(id!==undefined){if(picking.type==='leaf')return toggleLeaf(id);picking.id=id;drawPart()}
    else alertBox(picking.type==='leaf'?'點葉面或按左右箭頭':'點莖或按上下箭頭');
    return
   }
   if(!modal.open&&p&&activeSides(p)){
    const side=view.pairHit(pos.x,pos.y);
    if(side)return showWound(side)
   }
   if(!p?.exam&&p?.bloom&&p.phase==='idle'&&view.flowerHit(pos.x,pos.y))return flowers();
   if(Math.abs(pos.x-A.clientWidth/2)<A.clientWidth*.39&&Math.abs(pos.y-A.clientHeight/2)<A.clientWidth*.34){
    if(['tray','pot','sprout','clock','water','drain','repot','camera','offset','leaf'].includes(q))act(q);
    else hint();
   }
   return;
  }
  const i=nearest(coords(e));if(i>=0)slot(i);
 });
 $('view').addEventListener('wheel',e=>{e.preventDefault();view.magnify(e.deltaY<0?1.14:.88,coords(e).y)},{passive:false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
 s.sound=sound.prefs.on;
 if(lesson&&s.practice&&lesson[7]!=null&&saveKey===G.key+'.practice'){
  const q=s.plants.find(q=>G.species(q)===lesson[7]&&!q.parent);
  if(q){s.focus=q.id;s.guide=false}
 }
 if(entry){
  A.classList.add('joining');
  modal.addEventListener('cancel',e=>{if(!net){e.preventDefault();location.replace('?welcome')}});
  if(entry==='garden')await refreshRoom('PUBLIC',false);
  else if(GardenDoor.destination&&GardenDoor.roomOK(GardenDoor.destination))await refreshRoom(GardenDoor.destination,false);
  else if(GardenDoor.invite)await previewRoom(GardenDoor.invite);else lobby();
  return
 }

 const savedLens=s.inspectView,savedYard=s.yardMemo;
 if(current()&&savedLens?.[0]===s.focus&&[0,1,2,3].includes(savedLens[1]))clinic(s.focus,savedLens[1]);
 else if(current())work();else home();
 if(visitDemo||savedYard)startYard(savedYard);
 else if(clinicDemo){
  const id=['meal','shield','ants','soilBug','root','heart'].indexOf(params.get('case'))+1;
  const match=id&&G.by(s,id);
  if(match&&s.focus!==id){
   if(match.lastExam&&!match.exam)careHistory(id);
   else clinic(id,id===5?3:id===6?2:0)
  }else if(!current())clinicCases()
 }
 else if(cutsDemo){
  const letter=params.get('case'),id=letter?.length===1?'ABCDE'.indexOf(letter.toUpperCase())+1:0,match=id&&G.by(s,id);
  if(match&&s.focus!==id)cutActions('cutExercise',String(id));else if(!current())cutMenu()
 }
 else if(mutationDemo){
  const q=params.has('sp')?s.plants.find(q=>G.species(q)===Number(params.get('sp'))):current();
  if(params.has('book'))traitBook();else if(q&&q.phase==='idle'&&(G.variation(q)||q.id<=5))traitView(q.id)
 }
 else if(weatherDemo&&params.has('station'))sky();
 else if(params.has('audio'))soundPanel();

 else if(bloomDemo&&params.has('sp'))flowerVisit(+params.get('sp'));
 else if(bloomDemo&&params.has('flowers'))bloomLibrary();
 else if(params.has('tw')){bookFilter='tw';atlas()}
 else if(params.has('atlas')&&mode==='home')atlas();
 else if(practice&&params.has('dry')&&!weatherDemo&&!bloomDemo&&!rescue){
  const plant=s.plants.find(p=>G.species(p)===1&&G.dried(p,false).length);
  if(plant){s.focus=plant.id;work();extraSelect(false,true);openPaper('dry',true)}
 }else if(practice&&params.has('life')){
  const sample=s.plants.find(q=>q.kind===1&&q.phase==='idle');
  if(sample){s.focus=sample.id;exhibit();openWatch()}
 }else if(practice&&params.has('compare')){
  const eligible=s.plants.filter(q=>q.phase==='idle'&&!q.rot&&!q.peck&&!q.offer);
  const sample=eligible.find(q=>q.kind===1)||eligible[0];
  if(sample)sheet(sample.id,'trial');else shelf()
 }

 if(practice)GardenGate.remember(params,saveKey);
}
