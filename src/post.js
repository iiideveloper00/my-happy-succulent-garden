 // The postbox uses real Taipei days. Sending only an operation to the room
 // keeps remote balances, streaks, and milestones under the server's control.
 function postPin(){
  if(practice||mode!=='home'||current())return;
  const m=G.missionPage(s,now()),count=m?.ready||0;
  $('top').insertAdjacentHTML('beforeend',`<button class="questPin" data-a="quests" data-d="${m?.day||0}" aria-label="每日簽到與任務">🎁 <span class="txt">${m?.signed?'任務':'簽到'}</span>${count?`<i>${count}</i>`:''}</button>`)
 }
 function refreshPin(){
  const pin=document.querySelector('.questPin');if(!pin)return;
  pin.remove();postPin()
 }
 async function observeForPost(kind,id){
  if(practice)return;
  const m=G.missionPage(s,now());if(!m)return;
  if(kind==='look'&&(m.daily[4].done||s.goals?.day===m.day&&s.goals.looked.includes(id))||kind==='read'&&m.daily[1].done)return;
  if(net){
   const focus=s.focus;
   if(!await request({op:'study',kind,id}))return;
   s.focus=focus
  }else if(G.study(s,kind,id,now()))save();
  refreshPin()
 }
 function loot(prize){
  const [kind,n]=prize;return kind==='cash'?'🪙 '+n:kind==='food'?'肥料 ×'+n:n<0?'🌱 小苗 ×1':'🌱 '+G.flora[n].name
 }
 function postOffice(tab='',msg=null){
  if(practice)return;
  const m=G.missionPage(s,now());
  if(!m)return open('等待校時','本園紀錄比目前時間晚，請確認裝置日期。生長時鐘和簽到分開計算。');
  if(!['check','daily','narrative','shelf'].includes(tab))tab=m.signed?'daily':'check';
  const send=(k,i,row,caption='領取')=>`<button class="getPrize" data-a="claim" data-v="${k},${i},${m.day}">${caption} <b>${loot(row)}</b></button>`;
  const go=(op,label='前往')=>`<button class="postGo" data-a="pursue" data-v="${op}">${label} ›</button>`;
  const qty=m.daily.filter(d=>d.done).length,chapter=m.chapter;
  const earned=k=>m[k].filter(r=>r.done&&!r.paid).length;
  const tabs=[['check','簽到',+!m.signed],['daily','每日',earned('daily')],['narrative','故事',earned('narrative')],['shelf','集圖',earned('shelf')]];
  const nav=`<nav class="postTabs">${tabs.map(([k,label,num])=>`<button data-a="quests" data-v="${k}" aria-pressed="${tab===k}">${label}${num?'<sup>'+num+'</sup>':''}</button>`).join('')}</nav>`;
  const banner=msg?`<div class="giftFlash" role="status">${msg.newId?`<img src="${view.portrait(G.by(s,msg.newId))}" alt="">`:I('yes')}<span><small>${msg.label}</small><strong>${msg.award}</strong></span>${msg.newId?btn('enter','看小苗',msg.newId):''}</div>`:'';
  let body='';
  if(tab==='check'){
   const until=(m.day+1)*86400000-28800000;
   body=`<div class="checkin">
    <div class="daySprout"><img src="${view.portrait(s.plants.find(p=>!p.offer)||s.plants[0]||samplePlant(0))}" alt=""><span>連續簽到<b>${m.series}</b>天</span></div>
    <div class="dateRow">${Array.from({length:7},(_,i)=>{
     const t=new Date((m.day-6+i)*86400000),hit=m.signed?i>=7-m.series:i<6&&i>=6-m.series;
     return `<span class="${hit?'hasStamp':''}"><small>${t.getUTCDate()}日</small><i>${hit?'✓':i===6?'🎁':'·'}</i></span>`
    }).join('')}</div>
    ${m.signed?go('today','已簽到 · 看今天的任務'):send('check',0,['cash',5],'今日簽到')}
    <small>臺灣時間 ${m.date} · 午夜更新</small></div>
    <p class="quiet">還有 ${Math.floor((until-now())/3600000)} 小時 ${Math.floor((until-now())/60000)%60} 分。成長加速不會多算簽到。獎勵留在這座花園。</p>`
  }
  if(tab==='daily'){
   const card=(q,i)=>`<article class="job ${q.done?'met':''} ${q.paid?'stamped':''}">
    ${I(q.icon)}<span><b>${q.name}</b><small>${[i<4?'輕鬆':i<8?'照護':'進階',q.limit>1?q.count+' / '+q.limit:'',loot(q.prize)].filter(Boolean).join(' · ')}</small></span>
    ${q.paid?'<strong>✓ 已領</strong>':q.done?send('daily',i,q.prize):go(q.op)}</article>`;
   body=`<div class="goalMeter"><span>今日完成 ${qty} ／ 10</span><b>${m.date}</b><progress max="10" value="${qty}"></progress></div>`+
    m.daily.map(card).join('')+'<p class="quiet">臺灣時間午夜重置，記得領完獎勵。盆土未乾就先做別項，照顧過兩種才算兩種。</p>'
  }
  if(tab==='narrative'){
   const q=m.narrative[chapter],history=m.narrative.slice(0,chapter);
   const seed=s.plants.find(p=>p.parent)||s.plants[0]||samplePlant(0);
   body=`<section class="gardenStory"><div><img src="${view.portrait(seed)}" alt=""><span><small>阿芽的窗台 · ${Math.min(chapter+1,m.narrative.length)} / ${m.narrative.length}</small><strong>${q?.name||'一整年的信'}</strong></span></div>
    <p>${q?.text||'最後一枚葉印蓋在信紙上。再跟阿芽走一圈，看看從第一天就陪著你的那些盆栽吧。'}</p>
    ${chapter>=4&&m.route?`<small>第一次繁殖選了${m.route}${chapter>=6&&m.channel?'，第一筆成交在'+m.channel:''}。</small>`:''}
    ${q?`<strong>${q.target}</strong>${q.done?send('narrative',chapter,q.prize,'收信'):go(q.op,'前往 · '+loot(q.prize))}`:go('book','翻開圖鑑')}</section>
    ${history.length?`<details><summary>已讀來信 · ${history.length}</summary>${history.map((x,j)=>`<p><b>${j+1}　${x.name}</b><br>${x.text}</p>`).join('')}</details>`:''}`
  }
  if(tab==='shelf'){
   body=`<section class="stampBook"><strong>已收集 ${m.have} ／ ${G.flora.length} 款</strong><div>${[...new Set([...(s.found||[]),...s.plants.map(p=>G.species(p))])].slice(-6).map(i=>`<button data-a="plantInfo" data-v="${i}" aria-label="${G.flora[i].name}"><img src="${view.portrait(s.plants.find(p=>G.species(p)===i)||samplePlant(i))}" alt=""></button>`).join('')}</div>${go('book','查看全部圖鑑')}</section>`+
    m.shelf.map((r,i)=>`<article class="job ${r.done?'met':''}"><em>${r.n}</em><span><b>${r.name}</b><small>${Math.min(r.n,m.have)} / ${r.n} 款 · ${loot(r.prize)}</small></span>${r.paid?'<strong>✓ 已領</strong>':r.done?send('shelf',i,r.prize):go('shop','找多肉')}</article>`).join('')+
    '<p class="quiet">收藏記錄保留已送出的種類。同一款的不同個體只計一次，每個里程碑只送一次。</p>'
  }
  open('花園信箱　🪙 '+s.cash,`<div class="postbox" data-day="${m.day}">${nav}${banner}${body}</div>`)
 }
 async function takePrize(v){
  const [category,i,d]=v.split(','),index=+i,day=+d,t=now(),focus=s.focus;
  let prize;
  if(day!==G.civilDay(t))return postOffice('check',{label:'換日了',award:'請確認今天的獎勵'});
  if(net){
   if(!await request({op:'claim',category,index,day}))return;
   s.focus=focus;prize=net.prize
  }else{
   prize=G.claim(s,category,index,day,t);
   if(prize)save()
  }
  if(mode==='home'||mode==='bench')header();
  if(prize)sound.fx('settle');
  postOffice(category,prize||{label:'尚未領取',award:'先確認花房空位與庫存'})
 }
 function pursue(op){
  const available=s.plants.filter(q=>!q.offer),seen=s.goals?.day===G.civilDay(now())?s.goals:{looked:[],attended:[]};
  const dry=p=>!p.wet&&p.phase==='idle'&&!p.rot&&!p.exam&&!p.ivory&&!G.finished(p)&&G.profile(p).shape!=='stones';
  const first=available[0],clean=available.find(dry);
  if(op==='today')return postOffice('daily');
  if(!first)return shop('plants');
  if(op==='look')return passport((available.find(q=>!seen.looked.includes(q.id))||first).id);
  if(op==='read')return plantInfo(G.species(first));
  if(op==='favorite')return sheet((available.find(q=>!q.keepSafe)||first).id,'story');
  if(op==='book')return atlas();
  if(op==='market')return shop('sale');
  if(op==='shop')return shop('plants');
  if(op==='flower')return flowers();
  if(op==='child'&&available.some(p=>p.phase!=='idle'||p.pending?.length))return enter(available.find(p=>p.phase!=='idle'||p.pending?.length).id);
  if(op==='child'||op==='start'){
   const source=available.find(p=>G.canTake(s,p)||G.canTop(s,p));
   return source?enter(source.id):nursery()
  }
  if(op==='round'&&available.some(p=>p.wet===1))return enter(available.find(p=>p.wet===1).id);
  const pick=available.find(p=>dry(p)&&(op!=='attend'||!seen.attended.includes(G.species(p))))||clean;
  if(pick)return enter(pick.id);
  open('先等回乾','目前沒有適合補水的盆。等等再查看，或先翻開圖鑑。'+btn('atlas','翻開圖鑑')+btn('quests','回每日任務','daily'))
 }
 function postAction(a,v){
  if(practice)return false;
  if(a==='quests')postOffice(v);
  else if(a==='claim')takePrize(v);
  else if(a==='pursue')pursue(v);
  else return false;
  return true
 }
 function rollPost(){
  if(practice||busy)return;
  const m=modal.querySelector('.postbox'),pin=$('top').querySelector('.questPin');
  const day=G.civilDay(now());
  if(pin&&+pin.dataset.d!==day&&+pin.dataset.d>0)refreshPin();
  if(modal.open&&m&&+m.dataset.day!==day)postOffice('check',{label:'臺灣時間午夜',award:'今日任務已更新'})
 }
