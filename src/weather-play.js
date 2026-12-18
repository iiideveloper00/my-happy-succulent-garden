 // Shared closure with ui.js. The lesson has its own namespace and never advances the formal clock.
 let climateZone=-1,proposal=null,lastHour=practice?0:Math.floor((Date.now()-s.epoch)/360000),weedHold=null;
 const careButton=(action,label,value='',type='',attrs='')=>`<button class="${type}" data-a="${action}" data-v="${value}" ${attrs}>${label}</button>`;
 const two=n=>String(n).padStart(2,'0');
 const grassCount=q=>G.weeds(q).length;
 const meterName=o=>o?G.corners[o.place]:'原本架位';
 function wakeWeather(sceneKind){
  const w=sceneKind==null?G.weather(s,now()):{kind:sceneKind};
  const outdoors=mode==='yard'||!current();
  A.classList.toggle('rainy',outdoors&&w.kind>=2);
  A.classList.toggle('typhoon',outdoors&&w.kind===3);
  sound.scene(w.kind);
  const old=$('islandRain');
  if(old&&w.kind<2)old.remove();
  if(w.kind>=2&&!old){
   const el=document.createElement('div');
   el.id='islandRain';el.setAttribute('aria-hidden','true');
   el.innerHTML=Array.from({length:46},(_,i)=>`<i style="left:${(i*37)%127-12}%;animation-delay:-${(i*29)%78/43}s;--fall:${.65+(i%7)*.088}s;opacity:${.25+(i%4)*.14}"></i>`).join('');
   $('view').after(el)
  }
 }
 function skyLabel(w){
  return w.kind===3?'🌀 颱風中':w.kind===2?'🌧️ 連雨中':w.night?'🌙 入夜':w.icon+' '+w.name
 }
 function currentWeather(){
  const t=now(),forecast=G.outlook(s,t),w=forecast.days[0];
  const time=forecast.arrival?Math.ceil((forecast.arrival-t)/60000):null;
  const text=forecast.storm?'🌀 強風和雨已到達':forecast.warning?(weatherDemo?'🌀 颱風將至 · 新手村':'🌀 颱風將至 · 約 '+(time>60?Math.floor(time/60)+' 時 '+time%60:time)+' 分鐘後（現實）'):skyLabel(w);
  return {w,forecast,text}
 }
 function weatherControls(){
  const storm=s.demoSky===4;
  return `<div class="weatherKeys">${careButton('demoSky','☀️<small>放晴</small>',0)}${careButton('demoSky','🌧️<small>下雨</small>',2)}${careButton('demoSky',storm?'🌀<small>風來了</small>':'📣<small>預告</small>',storm?3:4)}${careButton('sky','🪴<small>搶救</small>','','keyCare')}</div>`
 }
 function weatherHome(){
  wakeWeather();
  if(mode!=='home'||current())return;
  const {forecast,w}=currentWeather();
  if(weatherDemo)$('message').innerHTML=weatherControls();
  else if(forecast.warning||forecast.storm||w.kind===2&&s.land.some(c=>c.plan)){
   const hasRisk=s.plants.filter(p=>p.slot>=0&&(G.windRisk(s,p)||p.tipped||p.soaked)).length;
   const desc=forecast.warning?'颱風預告':forecast.storm?'颱風中':'連雨中';
   $('message').innerHTML=careButton('sky',`${forecast.storm||forecast.warning?'🌀':'🌧️'} ${desc} · ${hasRisk?hasRisk+' 盆待看':'巡園'}　›`,'','bubble weatherNotice')
  }
 }
 function dailyStrip(o,w){
  const l=G.lightPlan(o,w),show=(values,icon,title,type)=>`<div class="hoursRow" aria-label="${title} ${values.length} 小時"><b>${icon}</b><div>${Array.from({length:24},(_,hh)=>`<i class="${values.includes(hh)?type:''} ${hh===w.hour?'now':''}"></i>`).join('')}</div><small>${values.length}h</small></div>`;
  return `<div class="hourClock">${show(l.sun,o.shade?'⛱':'☀️',o.shade?'遮網下':'直射',o.shade?'netSun':'sunlight')}${show(l.lamp,'💡','補光','bulb')}<div class="legendTime"><small>0</small><small>6</small><small>12</small><small>18</small><small>24</small></div></div>`
 }
 function statusOnRack(q){
  const o=G.localPlan(s,q);
  return q.tipped?'⚠️ 盆栽傾斜':q.rescued||G.cellOf(s,q)?.indoor?'🏠 避風中':q.site?'🪴 單盆位置':!o?'🪴 未啟用':G.indoor(o)?'🏠 在室內':o.cover?'☂️ 有雨棚':q.soaked?'🌧️ 淋雨中':'🌤 露天'
 }
 function lightText(v){return ({hot:'強光風險',fit:'光線合適',dim:'偏暗'})[v]}
 function tempCard(q){
  const t=now(),wet=G.moisture(q,t),o=G.cellOf(s,q)?.plan,where=q.slot%G.N,identity=q.id;
  const label=weatherDemo&&[1,2].includes(q.id)?q.id===2?'Ａ · 左邊':'Ｂ · 中間':tag(q);
  const top=careButton('enter',`<img alt="" src="${view.portrait({...q,picking:null})}"><strong>${label}</strong>`,q.id,'weatherPortrait');
  return `<article class="weatherPot">${top}<small>${statusOnRack(q)}</small>
   <div class="waterGraph" style="--depth:${Math.round(wet*100)}%"><i></i></div>
   <small>${q.wet===2?'托盤積水':wet>.62?'💧 盆重':wet>.1?'仍有水分':'盆輕'}${grassCount(q)?' 🌱 ×'+grassCount(q):''}</small>
   ${q.tipped?careButton('secure','扶正固定',identity,'bright'):''}
   ${G.exposed(o)&&!q.site&&!G.cellOf(s,q).indoor?careButton('potRescue',q.rescued?'☀ 回原架':'🏠 移室內',identity):''}
   ${G.exposed(o)&&!q.site&&!G.cellOf(s,q)?.indoor&&!o.cover&&[2,3].includes(G.weather(s,t).kind)?careButton('letRain','🌧 留在架上',identity):''}
   ${grassCount(q)?careButton('weed','🌱 拔草',identity):''}
   ${q.slot>=0?careButton('environment','🛠 調整架區',where,'plain'):''}</article>`
 }
 function sky(){
  if(net&&(!s.solo||picking||mode==='pouring'))return clockInfo();
  const {w,forecast:f,text}=currentWeather(),date=weatherDemo?'新手村':`第 ${w.day} 天 · ${w.season} · ${two(w.hour)}:${two(w.minute)}`;
  const forecast=`<div class="skyPanel ${f.storm||f.warning?'danger':''}"><strong>${text}</strong><small>${date} · 遊戲天氣</small>
   <div class="threeDays">${f.days.map((r,i)=>`<div>${['今天','明天','後天'][i]}<b>${r.icon}</b><strong>${r.name}</strong></div>`).join('')}</div></div>`;
  const weatherTips=f.warning||f.storm?'雨棚擋水，風仍能吹歪盆栽。先移入室內或固定托盤。':w.kind===2?'要接雨水還是遮雨？搬進室內仍要等原來的水分回乾。':'開啟架區環境後，這區才會受風雨影響。';
  const toolbar=weatherDemo?weatherControls():`<div class="climateNav">${careButton('climateMap','🛠 調整架區')}${careButton('clockInfo','🕰 10× 時鐘')}</div>`;
  const q=current(),show=weatherDemo?[G.by(s,2),G.by(s,1)].filter(Boolean):q?.slot>=0?[q]:[];
  const status=show.length?`<div class="comparePots">${show.map(tempCard).join('')}</div>`:'';
  const all=weatherDemo?s.plants.filter(p=>p.slot>=0):s.plants.filter(p=>p.slot>=0&&G.cellOf(s,p)?.plan);
  const shelter=all.some(p=>G.exposed(G.cellOf(s,p)?.plan))?`<div class="climateNav">${careButton('evacuate','🏠 本園暫避',1)}${careButton('evacuate','☀ 回原架',0)}</div>`:'';
  const cells=s.land.map((c,i)=>[c,i]).filter(([c])=>c.plan&&!c.decor).sort((a,b)=>Number(!!a[0].indoor)-Number(!!b[0].indoor));
  open((weatherDemo?'新手村 · ':isles[s.page]+' · ')+'天氣站',`<section class="weatherBox">${forecast}${toolbar}${status}<p>${weatherTips}</p>${shelter}
   ${weatherDemo?`<div class="climateNav">${careButton('climateMap','🛠 看全園')}${careButton('restartWeather','↻ 重來')}</div>`:''}
   ${cells.map(([c,i])=>areaRow(c,i)).join('')}
   ${!weatherDemo?'<a href="?weather">🌧️ 新手村 · 下雨、颱風與拔草</a>':'<a href="?village&topics">🏡 回新手村</a>'}
   ${careButton('audioPanel','🎵 配樂與雨聲','','mixLink')}
   <details><summary>天氣和照護依據</summary>
   <p>本島採遊戲日程，請勿用作實際氣象警報。首次颱風排在第 7 天。光照、風雨、雜草數和生長速度都是遊戲參數。離開時，已開始的倒數繼續。回來會套用當下天氣，不補算整段離線的風害。</p>
   <a href="https://kmweb.moa.gov.tw/files/document/252242/3573ba512a34691c4105426569dcbbab_v1.html" target="_blank" rel="noopener">臺中區農改場 · 盆花防風與排水</a>
   <a href="https://kmweb.moa.gov.tw/redirect_files.php?id=502409&theme=knowledgebase" target="_blank" rel="noopener">農業知識庫 · 遮雨和通風</a>
   <a href="https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/lighting-for-indoor-plants" target="_blank" rel="noopener">明尼蘇達大學 · 補光強度和時間</a>
   <p>露天架上的草會逐日長大，結籽時同盆可能多一株。遊戲設定為 3 株起競爭、2 個遊戲日到結籽，達上限就不再增加。可自己拔或付費請人整理。</p>
   <a href="https://ipm.ucanr.edu/agriculture/floriculture-and-ornamental-nurseries/container-nurseries/" target="_blank" rel="noopener">加州大學 · 盆栽雜草巡查與手拔</a>
   <a href="https://ask.ifas.ufl.edu/publication/EP644" target="_blank" rel="noopener">佛羅里達大學 · 盆栽與雜草競爭</a></details></section>`)
 }
 function areaRow(c,i){
  const all=G.zone(s,i),g=all.reduce((a,p)=>a+grassCount(p),0),tilt=all.filter(p=>p.tipped).length,ex=G.exposed(c.plan),wet=all.filter(p=>p.soaked&&G.raining(s,p,now())).length;
  const risk=all.filter(p=>G.windRisk(s,p)).length;
  return `<div class="areaRow"><div class="climateNav">${careButton('environment',`${i+1} 區 · ${c.indoor?'室內暫避':meterName(c.plan)}`,i)}${careButton('zone','🪴 '+all.length+' 盆',i)}</div>
   <small>${wet?'🌧 '+wet+' 盆淋雨':c.plan.cover?'☂ 有雨棚':'無淋雨'}　${risk?'風口 '+risk+' 盆':c.plan.tie?'已固定':'室內或無盆'}</small>
   <div class="climateNav">${ex?careButton('areaRescue',c.indoor?'☀ 回原架':'🏠 搬全區',i):''}${tilt?careButton('secureArea','🪴 扶正 '+tilt+' 盆',i,'bright'):''}${g?careButton('weedArea','🌱 整理 '+g+' 株',i):''}</div>
  </div>`
 }
 function climateMap(){
  open('架區環境 · '+isles[s.page],`<div class="weatherBox"><div class="climateNav">${careButton('sky','🌦 天氣站')}${careButton('zones','🪴 盆架')}</div><div class="zoneGrid">${s.land.map((c,i)=>{
   const z=G.zone(s,i),o=c.plan;
   return careButton('environment',`${i+1} 區<small>${c.decor?'擺設':o?['🪟','🌇','💡','🌿'][o.place]+G.corners[o.place]:z.length+' 盆'}</small>`,i,o?'chosen':'',c.decor?'disabled':'')
  }).join('')}</div><p>選一區預覽光線和乾濕。未啟用的區域沿用原本設定。</p></div>`)
 }
 function environment(index,retain=false){
  const cell=s.land[index];
  if(!cell||cell.decor)return climateMap();
  if(!retain||index!==climateZone){climateZone=index;proposal=G.planFor(cell)}
  const w=G.weather(s,now()),o=proposal,price=G.estimate(cell,o),z=G.zone(s,index);
  const q=z.find(q=>q.id===current()?.id&&!q.site)||z.find(q=>!q.site)||current()||s.plants[0];
  const direct=z.filter(q=>q.site||q.rescued).length;
  const simulated={...s,land:s.land.slice()};
  simulated.land[index]={...cell,plan:o,indoor:false};
  const sample=q&&{...q,site:0,rescued:false,slot:index,park:null};
  const p=G.lightPlan(o,w);
  const toggles=[['shade','⛱ 網'],['cover','☂ 棚'],['air','🌀 扇'],['tie','⚓ 固定']];
  const trigger=(id,label,selected=false,disabled=false)=>careButton('propose',label,id,selected?'chosen':'',`aria-pressed="${selected}" ${disabled?'disabled':''}`);
  const sampleTime=sample&&G.raining(simulated,sample,now())?'待停雨':sample?Math.round(G.duration(simulated,sample)/60000)+' 分':'';
  const old=sample&&G.raining(s,sample,now())?'待停雨':sample?Math.round(G.duration(s,sample)/60000)+' 分':'';
  const preview=sample?`<div class="lightCompare"><strong>${tag(sample)} · 假設此刻入盆</strong>
   <small>${lightText(G.light(s,sample))} → ${lightText(G.planLight(sample,o,w))}　${old} → ${sampleTime}</small></div>`:'';
  const before=retain?modal.querySelector('.inside')?.scrollTop:0;
  open(`${index+1} 區 · ${z.length} 盆${practice?'':'　🪙 '+s.cash}`, `<div class="weatherBox"><div class="planPlace">${G.corners.map((label,i)=>trigger('place-'+i,['🪟','🌇','💡','🌿'][i]+' '+label,o.place===i)).join('')}</div>
   ${dailyStrip(o,w)}
   <div class="lightLine"><small>${w.icon} ${p.wet?'露天淋雨':p.inside?'室內':'可避雨或晴天'} ｜ ${p.direct?'直曬中':o.shade?'隔網':'無直曬'} ｜ ${p.lit?'亮燈':'未亮燈'}</small></div>
   <div class="planKits">${toggles.map(([k,t])=>trigger(k,t,o[k],G.indoor(o)&&['cover','tie'].includes(k))).join('')}</div>
   <div class="planKits">${G.lightNames.map((label,i)=>trigger('lamp-'+i,label,o.lamp===i)).join('')}</div>
   ${o.lamp?`<div class="hoursSet">${trigger('start-down','−')}<strong>${two(o.start)} 時開燈</strong>${trigger('start-up','＋')}${trigger('hours-down','−',false,o.hours===4)}<strong>補 ${o.hours} 小時</strong>${trigger('hours-up','＋',false,o.hours===16)}</div>`:''}
   ${preview}
   ${direct||cell.indoor&&!G.indoor(o)?`<small>${cell.indoor&&!G.indoor(o)?'本區暫避中，回原架才套用。':''}${direct?direct+' 盆採個別設定或暫避中。':''}</small>`:''}
   <div class="payEnvironment"><small>${practice?'新手村提供設施':price.items.length?'本區首次裝設 '+price.items.join('、'):'本區已購設施可重用'}</small><div class="climateNav">${careButton('climateMap','其他區')}${careButton('applyEnvironment',practice?'✓ 套用':s.cash<price.cost?'餘額不足':'✓ '+(cell.plan?'套用':'啟用')+' 🪙 '+price.cost,index,'bright',!practice&&s.cash<price.cost?'disabled':'')}</div></div>
   <details><summary>光線、雨棚與回乾</summary><p>時數、光強與回乾分鐘為遊戲設定。黃格表示直射時段，綠格有網，紫格是補光。扇子加快回乾。雨棚不擋風，固定托盤不遮雨。單盆另選位置時優先採用該盆設定。澆水後的光照於入水時記錄，下一輪才使用新的光線。</p></details>
  </div>`);
  if(before)modal.querySelector('.inside').scrollTop=before
 }
 function propose(value){
  if(!proposal)return;
  const [k,arg]=value.split('-'),o=proposal;
  if(k==='place'){
   o.place=+arg;
   if(G.indoor(o)){o.cover=false;o.tie=false}
   if(o.place===2&&!o.lamp)o.lamp=2;
  }else if(k==='start')o.start=(o.start+(arg==='up'?1:23))%24;
  else if(k==='hours')o.hours=Math.min(16,Math.max(4,o.hours+(arg==='up'?2:-2)));
  else if(k==='lamp')o.lamp=+arg;
  else if(['air','tie','cover','shade'].includes(k))o[k]=!o[k];
  environment(climateZone,true)
 }
 function updateClimate(reopen=true,message=''){
  if(current())work();else home();
  if(reopen)sky();
  if(message&&!reopen)alertBox(message)
 }
 // Only the preview changes in the renderer. Apply equipment, costs and
 // actual exposure together through one validated local transaction.
 async function confirmClimate(command,reopen=true,message=''){
  const focus=s.focus;
  if(!await request({page:s.page,...command}))return;
  s.focus=G.by(s,focus)?focus:0;
  proposal=null;sound.fx(command.op==='hireBed'?'weed':'settle');
  updateClimate(reopen,message)
 }
 function localWeather(a,v){
  if(!s.solo)return false;
  if(['sky','clockInfo','climateMap','environment','propose','weedArea','handArea'].includes(a))return environmentalActions(a,v);
  const index=+v;
  if(a==='applyEnvironment'){
   if(!proposal||climateZone!==index||!s.land[index])return true;
   const {place,lamp,start,hours,shade,cover,air,tie}=proposal;
   const bits=(shade?1:0)+(cover?2:0)+(air?4:0)+(tie?8:0),settings=[place,lamp,start,hours,bits].join(',');
   const price=G.estimate(s.land[index],proposal).cost;
   confirmClimate({op:'rackPlan',index,settings,price},false,'第 '+(index+1)+' 區已設定'+(price?' · −'+price+' 金幣':''))
  }else if(a==='secure'||a==='potRescue'||a==='letRain'){
   const q=G.by(s,index);if(!q)return true;
   const action=a==='secure'?'secure':a==='letRain'?'rain':q.rescued?'outside':'inside';
   confirmClimate({op:'potWeather',id:index,action},a!=='letRain'&&modal.open,
     a==='letRain'?'留在架上 · 雨後再看盆底':'這盆已扶正')
  }else if(a==='areaRescue'||a==='secureArea'){
   confirmClimate({op:'rackWeather',index,action:a==='secureArea'?'secure':s.land[index]?.indoor?'outside':'inside'})
  }else if(a==='evacuate'){
   confirmClimate({op:'shelter',action:index?'inside':'outside'})
  }else if(a==='hireHelp'){
   const [zone,price]=v.split(',').map(Number);
   confirmClimate({op:'hireBed',index:zone,price},false,'整理完成 · −'+price+' 金幣')
  }else return false;
  return true
 }
 function environmentalActions(a,v){
  const id=+v,t=now();
  if(a==='clockInfo')clockInfo();
  else if(a==='sky')sky();
  else if(a==='climateMap')climateMap();
  else if(a==='environment')environment(id);
  else if(a==='propose')propose(v);
  else if(a==='applyEnvironment'){
   if(climateZone!==id||!proposal||!G.install(s,id,proposal,t)){alertBox('尚未套用，請確認架區與餘額');return true}
   proposal=null;sound.fx('settle');updateClimate(false,'已套用第 '+(id+1)+' 區')
  }else if(a==='demoSky'&&weatherDemo){
   const shown=modal.open;G.setDemoSky(s,id,t);updateClimate(shown);
   if(!shown&&sound.prefs.auto)voice(false,id===4?'storm':id===3?'stormHit':id===2?'weather':'observe')
  }else if(a==='potRescue'){
   const q=G.by(s,id);
   if(q&&G.rescuePot(s,q,!q.rescued,t)){sound.fx('settle');updateClimate()}
  }else if(a==='letRain'){
   const q=G.by(s,id);
   if(q){
    if(q.rescued)G.rescuePot(s,q,false,t);
    if(G.raining(s,q,t)&&q.rainChoice!==q.rainId){q.rainChoice=q.rainId;q.log.push('留在原架接雨水，記得先看盆底')}
    updateClimate(false,'留在原架 · 雨後再看盆底')
   }
  }else if(a==='areaRescue'){
   if(G.shelterArea(s,id,!s.land[id]?.indoor,t)){sound.fx('settle');updateClimate()}
  }else if(a==='evacuate'){
   for(let i=0;i<s.land.length;i++)G.shelterArea(s,i,!!id,t);
   if(!id)for(const q of s.plants)if(q.slot>=0&&q.rescued)G.rescuePot(s,q,false,t);
   sound.fx('settle');updateClimate()
  }else if(a==='secure'){
   if(G.secure(s,G.by(s,id))){sound.fx('settle');updateClimate(modal.open,'已扶正，這陣風先固定好')}
  }else if(a==='secureArea'){
   for(const q of G.zone(s,id))G.secure(s,q);
   sound.fx('settle');updateClimate()
  }else if(a==='weed'&&grassCount(G.by(s,id)||{}))beginGrass(id);
  else if(a==='tug')tug(id);
  else if(a==='weedArea')grassQuote(id);
  else if(a==='handArea')nextGrass(id);
  else if(a==='hireHelp'){
   const [zone,cost]=v.split(',').map(Number);
   if(G.hireBed(s,zone,cost)){sound.fx('weed');updateClimate()}else grassQuote(zone)
  }
  else if(a==='shiftInfo')shiftInfo();
  else if(a==='takeShift')takeShift();
  else if(a==='abortPart'&&picking?.type==='weed')leaveGrass();
  else if(a==='restartWeather'&&weatherDemo)open('重設天氣站？','<p>只會重設新手村的天氣站，其他花園的存檔會保留。</p>'+btn('resetWeather','重新開始')+btn('sky','取消'));
  else if(a==='resetWeather'&&weatherDemo){localStorage.removeItem(saveKey);location.reload()}
  else return false;
  return true
 }
 // Neighbour work never adds a pot to inventory. Connected gardens authorize
 // each movement separately and settle on the last removal only.
 function gardenWeeding(a,v){
  if(!net)return false;
  if(a==='helpGrass'){takeShift();return true}
  if(a==='weed'&&mode!=='pouring'){
   const id=Number(v),q=G.by(s,id);
   if(!q||!grassCount(q)||q.offer||G.finished(q))return true;
   if(q.park)arrangeGarden({op:'visitGarden',index:q.park[0]},()=>beginGrass(id));
   else beginGrass(id);
   return true
  }
  if(picking?.type!=='weed'||modal.open)return false;
  if(a==='tug')tug(+v);
  else if(a==='abortPart'||a==='home')leaveGrass();
  else return false;
  return true
 }
 function shiftTile(){
  const mode=G.shiftState(s,now());if(mode==='disabled')return '';
  const n=s.shift?.pot?.pulled||0;
  return `<button class="shiftTile" data-a="shiftInfo"><b>🧺</b><span>${mode==='paid'?'今天已幫忙':mode==='resume'?'繼續幫鄰居拔草':'幫鄰居拔草'}<small>${mode==='paid'?'下個花園日再來':n+' / 5 株　·　花房小差事'}</small></span><strong>${mode==='paid'?'✓':'🪙 +'+G.shiftPay} ›</strong></button>`
 }
 function shiftInfo(){
  const state=G.shiftState(s,now());if(state==='disabled')return;
  const n=s.shift?.pot?.pulled||0;
  open('鄰居的陽台',`<div class="shiftIntro"><div class="shiftSign"><span>🪴</span><i>🌱🌱🌱🌱🌱</i><span>🧺</span></div>
   ${state==='paid'?`<p>🪙 今天已收到 ${G.shiftPay} 枚遊戲幣。下個花園日再來。</p>`:`<p>拔完五株草，領 🪙 ${G.shiftPay} 枚遊戲幣。金色草穗先鬆動再拔，點兩次也可以。</p>
   ${careButton('takeShift',n?'🧺 繼續　'+n+' / 5':'🧺 去拔草　→','','takeShift')}`}
   <p class="fine">自己的花園每天一份。沒有倒數限制，做到一半可離開。草的成長、工資和動作是遊戲設定。</p></div>${btn('shop','🏪 回商店','supplies')}`)
 }
 async function takeShift(){
  if(net){
   const state=G.choreState(s,now());
   if(state==='paid'){alertBox('今天拔完了 · 明天再來');return}
   if(state==='open'&&!await request({op:'handWeed',id:0,step:'start'}))return;
   s.focus=0
  }
  const q=net?s.handBed?.pot:G.startShift(s,now());if(!q)return net?home():shiftInfo();
  save();dismiss();stopVoice();clearTimeout(gestureTimer);
  mode='bench';A.classList.add('workshop');A.classList.remove('building');
  $('gardenGuide')?.remove();
  picking={type:'weed',total:5,initial:0,shift:q};
  grassDesk()
 }
 function grassQuote(index){
  const {pots,count,fee}=G.bedQuote(s,index);
  if(!count)return sky();
  if(practice)return nextGrass(index);
  const seeds=pots.reduce((n,q)=>n+G.grassReport(q)[2],0);
  open('第 '+(index+1)+' 區 · 整理盆面',`<div class="shiftIntro"><div class="deal">🪴 ${pots.length}　🌱 ${count}　🌾 ${seeds}</div>
    ${careButton('handArea','🧺 自己逐盆拔　免費',index,'takeShift')}
    <p>剩下 ${count} 株，已有 ${seeds} 株結籽。找幫手每盆 1 枚、每株 1 枚遊戲幣。</p>
    ${careButton('hireHelp','🤝 請人整理　🪙 −'+fee,`${index},${fee}`,'takeShift help',s.cash<fee?'disabled':'')}
    <p class="fine">持有 🪙 ${s.cash}　${s.cash<fee?'餘額不足':'本次費用 '+fee+' 枚'}</p></div>${btn('sky','返回')}`)
 }
 function nextGrass(index){
  const next=G.bedQuote(s,index).pots[0];
  if(next)beginGrass(next.id,index);else updateClimate()
 }
 function beginGrass(id,area){
  const q=G.by(s,id);if(!q||q.offer||G.finished(q))return;
  if(q.park)G.visit(s,q.park[0]);if(current()?.id!==id)enter(id);else dismiss();
  picking={type:'weed',total:grassCount(q),initial:q.pulled||0,area};stopVoice();clearTimeout(gestureTimer);
  grassDesk()
 }
 function grassDesk(){
  if(net)$('top').innerHTML=b('abortPart','back',picking.shift?'回花園':'回工作室')+'<strong class="partTitle artPart">'+(picking.shift?'鄰居的陽台':'整理盆面')+'</strong><span class="grassPay">'+(picking.shift?Wharf.cash(G.shiftPay):'')+'</span>';
  else $('top').innerHTML=b('abortPart','back',picking.shift?'回商店':'回工作室')+'<div class="title partTitle">🌱 '+(picking.shift?'鄰居的陽台':'整理盆面')+'</div>'+careButton('voice','💬','','','aria-label="聽提示"')+b('sound',sound.prefs.on?'sound':'mute','開關聲音');
  $('side').innerHTML='';$('fx').innerHTML='';
  drawGrass(true);voice()
 }
 function leaveGrass(){
  const shift=picking?.shift,paid=picking?.paid;
  weedHold=null;picking=null;
  if(current())work();else home();
  if(shift){
   if(!net)shop('supplies');
   if(paid)alertBox('已領 '+G.shiftPay+' 枚 · 持有 '+s.cash);
   else if(net)alertBox('已留好進度，隨時能繼續')
  }
 }
 const grassOwner=()=>picking?.shift||current();
 const grassSpecimen=()=>picking?.shift?G.shiftSpecimen(picking.shift):current();
 function grassLocate(){
  if(picking?.type!=='weed')return;
  const q=grassSpecimen();if(!q)return;
  for(const el of $('spots').querySelectorAll('.weedTarget')){
   const hit=view.weedPoint(q,+el.dataset.v);
   el.style.left=Math.min(A.clientWidth-27,Math.max(27,hit.x))+'px';
   el.style.top=Math.min(A.clientHeight-158,Math.max(100,hit.y))+'px'
  }
 }
 function drawGrass(reset=false,focus){
  const q=grassOwner(),n=grassCount(q),count=picking.total-n;
  if(reset)view.observe({...grassSpecimen(),phase:'idle',picking:'weed',guard:false,bloom:null});
  const order=[...G.weeds(q)].sort((a,b)=>G.weedAge(q,b)-G.weedAge(q,a));
  const next=order.includes(focus)?focus:order[0],hard=G.grassHard(q,next),ready=!!q.loosened?.includes(next);
  $('spots').innerHTML=order.map((id,i)=>{
   const old=G.grassHard(q,id),easy=q.loosened?.includes(id);
   return careButton('tug',`<span>${old?'↔':'↑'}</span>`,id,'weedTarget'+(old?' tough':easy?' loose':''),`aria-label="${old?'鬆動':'拔'}第 ${i+1} 株小草"`)
  }).join('');
  const more=!n&&picking.area!==undefined?G.bedQuote(s,picking.area).pots.length:0;
  const action=n?careButton('tug',hard?'🌾 ↔ <span class="txt">鬆動</span>':'🌱 ↑ <span class="txt">拔一株</span>',next,'bright'):more?careButton('handArea','🪴 '+more+' →',picking.area,'bright','aria-label="繼續下一盆"'):b('abortPart','yes','完成','tool main','',true);
  if(net){
   const prize=picking.paid?Wharf.cash('+'+G.shiftPay):'';
   const caption=hard?'左右鬆土':ready?'拔出這株':'拔一株';
   const dots=Array.from({length:picking.total},(_,i)=>`<i class="${i<count?'inBag':''}">${Wharf.icon('sprout')}</i>`).join('');
   $('tools').innerHTML=`<div class="bar grassBar indoorGrass"><div class="grassBasket">${dots}<strong>${count} / ${picking.total}</strong></div>${n?careButton('tug',(hard?'↔ ':'↑ ')+caption,next,'bright'):careButton('abortPart','完成 '+prize,'','bright')}</div>`;
   $('message').innerHTML=`<div class="grassTip" role="status">${!n?picking.paid?'鄰居送來謝禮':'盆面乾淨了':hard?'金色草穗先點鬆，再往上拔':ready?'鬆了，往上拔':'輕點小草，或向上拔起'}</div>`;
   grassLocate();return
  }
  $('tools').innerHTML=`<div class="bar grassBar"><div class="grassBasket"><b>🧺</b><span>${'🌱'.repeat(count)}</span><strong>${count} / ${picking.total}</strong></div>${action}</div>`;
  const tip=!n?picking.paid?'🧺 ✓　'+Wharf.cash('+'+G.shiftPay):more?'🪴 ✓　<span class="txt">下一盆</span> →':'🌱 ✓ <span class="txt">盆面整理好了</span>':ready?'↑　🌱 <span class="txt">鬆了，再拔一下</span>':hard?'🌾 ↔ <span class="txt">先點草穗鬆動，再拔</span>':'👆 ↑ <span class="txt">點一下，或往上拉小草</span>';
  $('message').innerHTML=`<div class="bubble partTip" role="status">${tip}</div>`;
  grassLocate()
 }
 async function tug(id){
  let q=grassOwner();if(!q||busy||picking?.type!=='weed'||!G.weeds(q).includes(id))return;
  const target=$('spots').querySelector(`[data-a="tug"][data-v="${id}"]`);
  const loc=view.weedPoint(grassSpecimen(),id);
  let result;
  if(net){
   const shared=!!picking.shift,plant=shared?0:q.id,loosen=G.grassHard(q,id);
   if(!await request({op:'handWeed',id:plant,index:id,step:loosen?'loosen':'pull'})){view.liftWeed(id,0);return}
   s.focus=plant;
   if(shared){
    picking.shift=s.handBed?.pot||{...q,grass:[],pulled:5};
    q=picking.shift
   }else q=current();
   result=shared&&!s.handBed?.pot?'paid':loosen?'loose':'cleared';
   if(result==='paid'){coinFlight(G.shiftPay);D.vibrate([9,65,12])}
  }else result=G.tend(s,q,id,now());
  if(!result)return;
  const loose=result==='loose';if(result==='paid')picking.paid=true;
  sound.fx(loose?'settle':'weed');save();view.releaseWeed(id,loose);drawGrass(false,id);
  if(!loose){
   const t=document.createElement('div');t.className='tugLeaf';t.textContent='🌱';
   t.style.left=(target?.style.left||loc.x+'px');t.style.top=(target?.style.top||loc.y+'px');
   const dest=$('tools').querySelector('.grassBasket').getBoundingClientRect(),box=A.getBoundingClientRect();
   t.style.setProperty('--dx',dest.left+dest.width*.5-box.left-parseFloat(t.style.left)+'px');
   t.style.setProperty('--dy',dest.top+dest.height*.5-box.top-parseFloat(t.style.top)+'px');
   $('fx').append(t);setTimeout(()=>t.remove(),770)
  }
  if(!grassCount(q))voice(false,'weedFinish');else if(loose)voice(false,'weeds')
 }
 $('spots').addEventListener('pointerdown',e=>{
  const target=e.target.closest('.weedTarget');if(!target||weedHold)return;
  e.stopPropagation();target.setPointerCapture(e.pointerId);weedHold={el:target,id:e.pointerId,y:e.clientY};
 });
 $('spots').addEventListener('pointermove',e=>{
  if(!weedHold||e.pointerId!==weedHold.id)return;
  const d=Math.min(62,Math.max(0,weedHold.y-e.clientY));
  view.liftWeed(+weedHold.el.dataset.v,d);weedHold.el.style.setProperty('--lift',-d+'px')
 });
 function weedEnd(e){
  if(!weedHold||weedHold.id!==e.pointerId)return;
  const {el,y}=weedHold;weedHold=null;
  el.style.removeProperty('--lift');
  if(e.type==='pointerup'&&y-e.clientY>14){handledTap=el;tug(+el.dataset.v)}else view.liftWeed(+el.dataset.v,0)
 }
 window.addEventListener('pointerup',weedEnd);window.addEventListener('pointercancel',weedEnd)
