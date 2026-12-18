 // Pricing shown to the player is advisory until a verified server operation
 // succeeds. Local plants and money never enter a connected room.
 const isHall=()=>net?.room==='PUBLIC';
 const coffeeEntry=()=>'<button class="coffeeLink" type="button" data-door="coffee"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2.5a2.75 2.75 0 0 1 0 5.5H17M2 22h17M7 6C5 4 9 3 7 1M12 6c-2-2 2-3 0-5"/></svg><span>贈送開發者一杯咖啡</span><b aria-hidden="true">›</b></button>';
 const yardLabel=()=>isHall()?'正式園':net?'好友房 '+net.room:'花園';
 const codeOf=u=>G.hallmark({origin:u});
 const ownerText=n=>!n?'系統':!net?'我':n===s.no?'我 · '+n:'園主 '+n;
 const initialNo=()=>net?s.no:1;
 const allPals=()=>s.pals||[];
 const sayAmount=n=>'🪙 '+n.toLocaleString('zh-TW');
 const actionKey=(a,v)=>`data-a="${a}" data-v="${v}"`;
 const marketTabs=(selected='')=>`<div class="marketTabs">${[['shop','plants','shop','商城'],['shop','sale','basket','批發市場'],[net&&!isHall()?'board':'closedMarket','','pals',net&&!isHall()?'好友市場':'自由市場'],['auction','','bell','拍賣場']].map(([a,v,icon,label],i)=>`<button ${actionKey(a,v)} ${a==='closedMarket'?'class="closedMarket" aria-label="自由市場，尚未開放，敬請期待"':''} aria-pressed="${selected===i}"><b>${a==='closedMarket'?'<span class="marketSoon">尚未開放</span>':Wharf.icon(icon)}</b>${label}</button>`).join('')}</div>`;
 function marketStart(){
  const intro='<div class="townIntro"><b>正式連線園</b><p>獨立存檔 · 若清除 Cookie 可能失去花園。</p></div>';

  const netInfo='<p class="marketQuiet">開園有 150 金幣與一株隨機幼苗。每株最多交易 3 次。</p>';

  let last='';
  try{last=localStorage.getItem(roomKey)||''}catch{}
  if(entry==='room'){
   open('好友房',`<div class="friendDoor"><label for="code">${Wharf.icon('pals')}一起玩的房號</label>
    <input id="code" maxlength="10" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="輸入 10 碼房號">
    ${btn('join','進入好友房'+Wharf.icon('right'),'old')}${btn('join',Wharf.icon('add')+'建立新房','new')}
    <small>每間房各自存檔。請用同一個瀏覽器回來，並保留 Cookie。</small></div>`);
   $('code').value=last;return
  }
  open('🤝 玩家市集',intro+btn('connectGarden','🌱 進入我的正式園　›')+btn('closedMarket','自由市場 · 尚未開放')+netInfo+
   `<h3>和親友開獨立花園</h3>${btn('join','🏡 建立新房','new')}<input id="code" aria-label="房號" maxlength="10" placeholder="輸入好友房號">${btn('join','🤝 加入或回到房間','old')}<small>好友房各有獨立的植株、金幣和拍賣場。</small>`);
  $('code').value=last
 }
 function marketItem(q,small=false,detail=true){
  const label=safeName(q);
  return `<div class="marketItem">${small?I(nameIcons[q.kind]):`<img src="${view.portrait({...q,phase:'idle',wet:0})}" alt="">`}<div><strong>${label?label+' · ':''}${G.profile(q).name}</strong><code>${G.hallmark(q)}</code><small>${strain(q)} ${stars(q)}　${q.heads} 頭 · 第 ${q.size} 階</small><small>生長 ${ageText(q)} · 遊戲</small><b>${quotaText(q)}</b>${detail&&G.misses(q)?'<small>本株曾流拍 '+G.misses(q)+' 次</small>':''}</div></div>`
 }
 let booth={room:'',page:0,key:'all',text:''};
 function publicRows(){
  if(booth.room!==net.room)booth={room:net.room,page:0,key:'all',text:''};
  if(booth.visit&&!allPals().includes(booth.visit))delete booth.visit;
  if(!booth.visit&&!net.offers.length)return `<p class="marketQuiet">還沒有攤位。把上方房號分享給親友，再點更新。</p>`;
  const tidy=str=>str.toLowerCase().replace(/[ ·－-]/g,'');
  const matches=q=>tidy([safeName(q),G.profile(q).name,G.profile(q).latin,G.accession(q),G.profile(q).alias||'',palNote(q.no),'玩家'+q.no].join(' ')).includes(tidy(booth.text));
  const filter=q=>(!booth.visit||q.no===booth.visit)&&({all:true,price:q.offer.price>0,swap:!q.offer.price,mine:q.no===s.no,pal:allPals().includes(q.no)})[booth.key];
  const rows=net.offers.map((q,i)=>({q,i})).filter(({q})=>filter(q)&&matches(q));
  const pages=Math.max(1,Math.ceil(rows.length/6));
  const page=booth.page=Math.min(pages-1,Math.max(0,booth.page));
  const row=({q,i})=>`<article class="saleTile"><button class="offerMain" ${actionKey(q.no===s.no?'ownOffer':'inspect',i)}>${marketItem(q)}<span><strong>${cost(q.offer)}</strong><small>${q.no===s.no?'我的攤位':(allPals().includes(q.no)?palName(q.no):'玩家 '+q.no)} ›</small></span></button>${q.no===s.no?btn('cancelOffer','撤架',i):''}</article>`;
  const tabs=[['all','全部'],['price','出售'],['swap','交換'],['pal','好友'],['mine','我的']];
  const visit=booth.visit?'<div class="visitPal"><b>'+palName(booth.visit)+' 的攤位</b><div class="townGrid">'+btn('pals','回好友清單')+btn('filterOffer','看全部','reset')+'</div></div>':'';
  return visit+`<div class="boothTabs">${tabs.map(([key,title])=>`<button ${actionKey('filterOffer',key)} aria-pressed="${key===booth.key}">${title}</button>`).join('')}</div>
   <div class="moneyInput"><input id="plantQuery" maxlength="40" enterkeyhint="search" autocomplete="off" aria-label="搜尋攤位" placeholder="品種、名字或編號">${btn('queryOffer','搜尋')}</div>
   ${rows.slice(page*6,page*6+6).map(row).join('')||(booth.visit?'<p>這位好友目前沒有符合的攤位。</p>':'<p>沒有符合的攤位。</p>'+btn('filterOffer','看全部','reset'))}
   ${pages>1?`<div class="boothPages"><button data-a="offerPage" data-v="${page-1}" ${page?'':'disabled'}>‹</button><b>${page+1} / ${pages}</b><button data-a="offerPage" data-v="${page+1}" ${page+1<pages?'':'disabled'}>›</button></div>`:''}`
 }
 function marketFilter(a,v){
  if(a==='offerPage')booth.page=+v;
  else{
   booth.page=0;booth.text=$('plantQuery')?.value.trim()||'';
   if(a==='filterOffer'){delete booth.visit;booth.key=v}
   if(v==='reset'){booth.text='';booth.key='all'}
  }
  marketBoard();modal.querySelector('.boothTabs')?.scrollIntoView({block:'nearest'})
 }
 modal.addEventListener('keydown',e=>{
  if(e.target.id==='palMemo'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();palSave(+modal.querySelector('[data-a="saveMemo"]').dataset.v)}
  if(e.target.id==='plantQuery'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();marketFilter('queryOffer','')}
 });
 function shutteredMarket(){
  open('自由市場',marketTabs(2)+`<section class="marketPause">
    <svg viewBox="0 0 128 94" aria-hidden="true"><g fill="none" stroke="#355343" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
     <path d="M20 80h88M31 80V33h66v47" fill="#f7e8bc"/><path d="M39 43h50v24H39z" fill="#d9b887"/><path d="M39 50h50M39 57h50M39 64h50"/>
     <path d="M22 33 33 12h62l11 21v3q-8 10-17 0-9 10-17 0-8 10-16 0-9 10-17 0-9 10-17 0z" fill="#a5bf9c"/>
     <path d="M43 13 38 34M56 13l-1 21M72 13l1 21M85 13l5 21M27 68h74v4H27z" fill="#f9f1ce"/>
     <path d="M61 61v-4a4 4 0 0 1 8 0v4m-11 0h14v10H58z" fill="#f2c36f"/>
     <path d="M103 69Q90 66 92 57q9 1 11 12 0-10 8-13 4 8-8 13M95 69h16l-3 11H98z" fill="#98bb89"/>
    </g></svg>
    <h3>尚未開放，敬請期待</h3>
    <button class="merch" data-a="shop" data-v="plants">逛逛商城</button>
   </section>`)
 }
 function socialBoard(){
  open('花園好友',`<div class="socialLedger"><p>我的園主編號 · ${s.no}</p>
   <div class="townGrid">${btn('pals',Wharf.icon('pals')+'好友清單'+(s.askFrom?.length?' · '+s.askFrom.length:''))}${btn('guestBoard',Wharf.icon('plant')+'拜訪好友'+(net.invitations?.length?' · '+net.invitations.length:''))}${btn('records',Wharf.icon('journal')+'植株流向')}${btn('friends',Wharf.icon('reset')+'更新')}</div>
   ${s.history.length?`<details><summary>花園消息</summary>${s.history.map(x=>`<p>${x}</p>`).join('')}</details>`:''}</div>`)
 }
 function marketBoard(){
  if(isHall())return socialBoard();
  open('好友房 · '+net.room,marketTabs(2)+
   `<div class="townHead"><strong>🪙 ${s.cash}　玩家 ${s.no}</strong><small>${net.count} 人 · 好友房 · 伺服器存檔</small></div>
    <div class="townGrid marketActions">${btn('pick',Wharf.icon('tradeTag')+'賣出／交換')}${btn('records',Wharf.icon('journal')+'植株流向')}${btn('pals',Wharf.icon('pals')+'好友清單 '+allPals().length+(s.askFrom?.length?' · ＋'+s.askFrom.length:''))}${btn('guestBoard',Wharf.icon('plant')+'拜訪好友'+(net.invitations?.length?' · '+net.invitations.length:''))}${btn('friends',Wharf.icon('reset')+'更新')}${btn('close',Wharf.icon('back')+'回花園')}</div>
    ${btn('roomShare',Wharf.icon('share')+'分享邀請連結')}${publicRows()}
    ${s.history.length?`<details><summary>最新消息 · ${s.history.length}</summary>${s.history.map(x=>`<p>${x}</p>`).join('')}</details>`:''}`);
  if($('plantQuery'))$('plantQuery').value=booth.text
 }
 function ownerOffer(i){
  const p=net.offers[i];if(!p||p.no!==s.no)return;
  open('我的攤位',marketItem(p)+historyChip(p,'board')+btn('cancelOffer','撤架',i)+btn('board','回市集'))
 }
 // Indicate the same reservation constraints the room will check at settlement.
 function saleReservation(p){
  if(p.offer)return '市集已上架';
  if(s.invite?.id===p.id)return '先收回這盆的拜訪邀請';
  if(!s.plants.some(other=>other!==p&&!other.offer))return '至少留一盆在家';
  return ''
 }
 function offerChoices(){
  const homePots=s.plants.filter(p=>!p.offer),back=btn('board','回市集');
  if(homePots.length<=1){
   const p=homePots[0],offered=s.plants.length>homePots.length;
   const returnTo=p?btn('enter','照顧這一盆',p.id):'';
   const why=offered?'其他盆都已上架。先撤下一盆，或把新苗分盆後再來。':'這是你最後一盆。養出小苗並分盆，或買入第二盆，就能上架。';
   return open('留一盆在家',`<div class="onlyPot">${p?marketItem(p):''}<p>${why}</p><div>${returnTo}${btn('shop','逛商城','plants')}</div>${back}</div>`)
  }
  const listed=homePots.filter(p=>G.listable(p)&&!saleReservation(p));
  const remaining=homePots.filter(p=>!listed.includes(p));
  const rows=listed.map(p=>btn('post',desc(p)+' #'+p.id,p.id)).join('');
  const blocked=remaining.map(p=>{
   const reason=saleReservation(p)||(p.wet===1?'等盆土回乾':G.saleBlock(p))||'先看盆況';
   return btn('enter',`<span>${safeName(p)||G.profile(p).name} #${p.id}</span><small>${reason}</small>`,p.id)
  }).join('');
  const details=blocked?`<details class="saleNotes" ${listed.length?'':'open'}><summary>暫時無法上架 · ${remaining.length}</summary>${blocked}</details>`:'';
  open('選擇上架的植株',`<p class="marketQuiet">留一盆在家。點一株定價或指定交換。</p>${rows}${details}${back}`)
 }
 function openPricing(p){
  if(!G.listable(p)||saleReservation(p))return offerChoices();
  const rec=G.suggested(p,now());
  open('自由定價 · '+G.profile(p).name,marketItem(p)+
   `<div class="priceBlock"><label for="askPrice">建議 ${sayAmount(rec)} · 可自行改價</label><div class="moneyInput"><input id="askPrice" aria-label="自訂售價" value="${rec}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off">${btn('customPrice','定價出售',p.id)}</div>
    <small id="priceHelp">1 到 9,999 遊戲幣。依尺寸、年齡、群生、盆器與變異估算。</small></div>
    <div class="grid priceTags">${[20,25,50,100,150,200,300].map(n=>btn('price','🪙 '+n,p.id+','+n)).join('')}</div><p>或指定想換的種類與最低星級</p><div class="data"><select id="want">${G.flora.map((n,i)=>`<option value="${i}">${n.name}</option>`).join('')}</select><select id="rank">${[0,1,2,3].map(n=>`<option value="${n}">${'★'.repeat(n+1)}</option>`).join('')}</select></div>${btn('swap','⇄ 上架交換',p.id)}${btn('board','回市集')}`)
 }
 function customPrice(id){
  const n=$('askPrice')?.value.trim();
  if(!/^[1-9][0-9]{0,3}$/.test(n)){$('priceHelp').textContent='請輸入 1 至 9,999 的整數。';$('askPrice').focus();return}
  onlineClick('price',id+','+n)
 }
 function confirmBuyback(id){
  const q=G.by(s,id),price=q&&!saleReservation(q)&&G.quote(q,now());if(!price)return shop('sale');
  open('批發市場 · 連盆回收',marketItem(q,false,false)+
   `<div class="buyback"><strong>收到 ${sayAmount(price)}</strong><small>拍賣底價 ${price} × 5 ＝ ${price*5} 金幣</small>
    <p>回收後立即送拍。回收與得標合計 1 次，交付後剩 ${G.remaining(q)-1} 次。本株已流拍 ${G.misses(q)} 次，還有 ${G.maxMissed-G.misses(q)} 輪。每輪現實 24 小時，累計第 5 次流拍永久銷毀。</p><small>拍賣只在這個花園內進行。</small></div>
    <div class="data">${b('shop','close','取消','wide','sale',true)}${b('sell','yes','確認出售','wide',id,true)}</div>`);
  const ok=modal.querySelector('[data-a="sell"]');ok.dataset.price=price;ok.dataset.seal=G.accession(q)
 }
 async function cashOut(id){
  const c=modal.querySelector('[data-a="sell"]'),p=G.by(s,id);
  if(!c||!p||G.accession(p)!==c.dataset.seal||!+c.dataset.price)return;
  if(!net||!await request({op:'wholesale',id,price:+c.dataset.price,seal:c.dataset.seal}))return
  home();shop('sale')
 }
 // Personal labels stay in this browser. The room, self and peer numbers isolate each garden.
 const palKey=no=>G.key+'.pal.'+net.room+'.'+s.no+'.'+no;
 function palNote(no){
  if(!net||!allPals().includes(no))return '';
  try{return G.cleanName(localStorage.getItem(palKey(no)))||''}catch{return ''}
 }
 function palName(no){
  const name=palNote(no);
  return name?name+' · '+no:'好友 '+no
 }
 function palEdit(no){
  if(!allPals().includes(no))return pals();
  open('好友 '+no+' · 私人備註','<p>只存這個瀏覽器。對方和其他玩家都看不到。留空可清除。</p>'+
   '<label for="palMemo">怎麼稱呼這位好友？</label><input id="palMemo" autocomplete="off" maxlength="48" enterkeyhint="done" placeholder="最多 12 個字">'+
   '<small id="memoHelp" role="status"></small><div class="townGrid">'+btn('pals','取消')+btn('saveMemo','儲存',no)+'</div>');
  $('palMemo').value=palNote(no)
 }
 function palSave(no){
  if(!allPals().includes(no)||!$('palMemo'))return pals();
  const label=G.cleanName($('palMemo').value);
  if(label===null){$('memoHelp').textContent='請用 12 字內的文字、數字或簡單表情。';return}
  try{
   if(label)localStorage.setItem(palKey(no),label);
   else localStorage.removeItem(palKey(no))
  }catch{$('memoHelp').textContent='這個瀏覽器無法儲存備註。';return}
  pals()
 }
 function palStall(no){
  if(!allPals().includes(no))return pals();
  booth={room:net.room,page:0,key:'pal',text:'',visit:no};
  marketBoard();
  modal.querySelector('.visitPal')?.scrollIntoView({block:'start'})
 }
 function palSearch(){
  const word=$('palQuery').value.trim().toLowerCase().replace(/^#/,'');
  let hits=0;
  for(const box of modal.querySelectorAll('.palGroup')){
   let seen=0;
   for(const row of box.querySelectorAll('[data-friend-no]')){
    const n=row.dataset.friendNo,show=!word||n===word||palNote(+n).toLowerCase().includes(word);
    row.hidden=!show;if(show)seen++
   }
   hits+=seen;box.hidden=!!word&&!seen
  }
  $('palMiss').hidden=!!hits||!word
 }
 function pals(){
  if(!net)return;
  const row=(no,actions)=>`<div class="palRow" data-friend-no="${no}"><b>👤 ${no}</b><div>${actions.map(([name,label])=>btn('pal',label,name+','+no)).join('')}</div></div>`;
  const friend=no=>{
   const lots=net.offers.filter(q=>q.no===no).length;
   return `<div class="palTile" data-friend-no="${no}"><b>👤 ${palName(no)}</b><div class="townGrid">${isHall()?'':btn('palStall','逛攤位 · '+lots,no)}${btn('guestPlants','邀來訪',no)}${btn('palEdit',palNote(no)?'改備註':'加備註',no)}${btn('pal','移除','removeAsk,'+no)}</div></div>`
  };
  const group=(title,content)=>`<section class="palGroup"><h3>${title}</h3>${content}</section>`;
  const known=new Set([s.no,...allPals(),...s.askFrom,...s.sentTo]);
  const rest=Array.from({length:net.count},(_,i)=>i+1).filter(no=>!known.has(no));
  open('好友清單 · '+allPals().length,`<div class="townHead"><strong>我的編號 ${s.no}</strong><small>${yardLabel()}</small></div>
   <div class="townGrid">${btn('pal','↻ 更新','refresh,0')}${btn('board',isHall()?'回好友頁':'回市集')}</div>
   <input type="search" id="palQuery" autocomplete="off" aria-label="搜尋同園玩家編號或好友備註" placeholder="輸入編號或好友備註" maxlength="48">
   <p id="palMiss" role="status" hidden>查無這位玩家，請確認彼此在同一座花園。</p>
   ${s.askFrom.length?group('好友邀請',s.askFrom.map(n=>row(n,[['accept','接受'],['decline','婉拒']])).join('')):''}
   ${group('我的好友',allPals().map(friend).join('')||'<p>雙方確認後就能互相邀請照顧植株。</p>')}
   ${s.sentTo.length?group('等候回覆',s.sentTo.map(n=>row(n,[['cancel','收回']])).join('')):''}
   ${rest.length?group('同園玩家',rest.map(no=>row(no,[['add','＋ 加好友']])).join('')):''}
   <p class="marketQuiet">備註只存這個瀏覽器。拜訪時由主人指定一盆和可做的事。</p>`);
  $('palQuery').addEventListener('input',palSearch)
 }
 async function palAction(v){
  const [action,num]=v.split(','),no=+num;
  if(action==='removeAsk')return open('移除好友 '+no+'？','這裡的備註會清除，尚未使用的拜訪邀請也會一起收回。'+btn('pal','確認移除','remove,'+no)+btn('pals','取消'));
  const f=s.focus;
  if(await request(action==='refresh'?{op:'join'}:{op:'friend',action,no})){
   if(action==='remove')try{localStorage.removeItem(palKey(no))}catch{}
   s.focus=f;pals()
  }
 }

 let registryView={page:0,all:false};
 async function registry(v=''){
  const [n,all]=v.split(',').map(Number),page=n||0;let r;
  if(!net)return;
  const f=s.focus;if(!await request({op:'registry',page,all:!!all}))return;
  s.focus=f;r=net.registry;
  registryView={page,all:!!all};
  const prev=page>0,next=page*10+10<r.total;
  open('植株流向 · '+r.total,`<div class="townGrid">${btn('records','曾送出','0,0')}${btn('records','全部經手','0,1')}</div>
   <p class="marketQuiet">${all?'本園所有經手紀錄':'包含已賣出、交換、送拍及已銷毀的盆栽'}。點選可看同一株的後續流向。</p>`+r.rows.map(x=>{
    const status=x.owner?ownerText(x.owner):x.kind==='retire'?'已回收空盆':x.kind==='destroy'?'永久銷毀':'競拍中';
    return `<button class="traceLine" ${actionKey('trail',x.u+',records')}><span><b>${G.flora[x.sp].name}</b><code>${codeOf(x.u)}</code></span><span><b>${status}</b><small>${x.unknownTransfers?'待核對':'交易 '+x.trades+' / 3'} ›</small></span></button>`
   }).join('')+(r.total?'':'<p>還沒有送出的植株。選「全部經手」查看手上的盆栽。</p>')+
   `<div class="townGrid">${prev?btn('records','上一頁',page-1+','+Number(!!all)):''}${next?btn('records','下一頁',page+1+','+Number(!!all)):''}</div>`+btn(net?'board':'shop',isHall()?'回好友頁':net?'回市集':'回批發市場','sale'))
 }
 function traceEvent(m){
  const action=({sale:'買賣',swap:'交換',wholesale:'回收送拍',award:'拍賣得標',retire:'花後回收空盆',destroy:'永久銷毀'})[m.k]||'登錄';
  return `<li class="${m.k==='destroy'?'lost':''}"><b>${action}　${m.price?sayAmount(m.price):''}</b>
   <div>${m.from?ownerText(m.from):'拍賣場'} → ${m.to?ownerText(m.to):m.k==='destroy'?'銷毀':m.k==='retire'?'空盆':'拍賣場'}</div>
   ${m.given?`<small>當時名為 ${G.cleanName(m.given)||''}</small>`:''}
   ${m.peer?`<small>互換對象 ${codeOf(m.peer)}</small>`:''}
   <small>生長 ${m.age} 天 · 交易 ${m.used}／3 次${m.missed!==undefined?' · 流拍 '+m.missed+' 次':''}</small>
   <small>${timeAt(m.at)}${m.ref?' · 收據 '+m.ref.slice(0,8):''}</small></li>`
 }
 async function trail(v){
  const [seal,back]=v.split(',');let r;
  if(!net)return;
  const focus=s.focus;if(!await request({op:'trail',seal}))return;
  s.focus=focus;r=net.trail
  if(!r)return;
  const p=s.plants.find(q=>G.accession(q)===seal),parent=r.ancestor&&s.plants.find(q=>G.accession(q)===r.ancestor);
  const end=r.moves.at(-1)?.k,who=r.owner?ownerText(r.owner):end==='destroy'?'永久銷毀':end==='retire'?'空盆已回收':'拍賣場';
  const lot=r.auction;
  const goBack=back==='records'?btn('records','回流向清單',registryView.page+','+Number(registryView.all)):back==='board'?btn('board','回市集'):back==='auction'?btn('auction','回拍賣場'):p?btn(back==='passport'?'passport':'panel','回植株',p.id+(back==='passport'?'':','+(back||'inspect'))):btn('records','回流向清單');
  open('植株履歷 · '+G.flora[r.sp].name,`<div class="traceHero">${p?`<img src="${view.portrait(p)}" alt="">`:I('plant')}<div><strong>${p?pretty(p):G.flora[r.sp].name}</strong><code>${codeOf(seal)}</code><b>${end==='destroy'||end==='retire'?'交易 '+r.used+'／3 次 · 已終止交易':quotaText({trades:r.used,unknownTransfers:r.unknownTransfers})}</b></div></div>
   <div class="townHead"><strong>${who}</strong><small>${end==='destroy'||end==='retire'?'止於':'生長'} ${r.age} 遊戲日</small></div>
   ${r.ancestor?`<p class="marketQuiet">親株 ${codeOf(r.ancestor)}${parent?' · '+pretty(parent):''}</p>`:''}
   ${lot?lotStatus(lot):''}
   <ol class="traceList"><li><b>${r.source}　→　${ownerText(r.first)}</b>
    <small>${timeAt(r.at)}${r.initialAge?' · 登錄時 '+r.initialAge+' 天':''}</small>
    ${r.legacy?'<small>舊版登錄前的流向未記錄</small>':''}
    ${r.carried?`<small>原頂芽沿用 ${r.carried} 次交易</small>`:''}</li>${r.moves.map(traceEvent).join('')}</ol>
    <small class="marketQuiet">時間為臺灣實際時間，生長天數為遊戲值。每株上限 3 次，買賣與互換會記次。批發送拍到得標算同一次。改名、上架與撤架不記次。</small>
    ${goBack}`)
 }
 const bidClock=t=>{
  const seconds=Math.max(0,Math.ceil((t-now())/1000)),pad=n=>String(n).padStart(2,'0');
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join(' ∶ ')
 };
 function lotStatus(lot){
  return `<div class="auctionClock ${lot.round===5?'lastRound':''}">
   <div><b>第 ${lot.round} 輪</b><span data-count="${lot.close}">${bidClock(lot.close)}</span></div>
   <strong>已流拍 ${lot.missed} 次 · 第 5 次流拍永久銷毀</strong>
   <small>${lot.round===5?'最後一輪！':'本輪截止 '}${timeAt(lot.close)}（臺灣）</small></div>`
 }
 function bidShelf(){
  return net?.lots||[]
 }
 let auctionPage=0;
 function auctionBoard(page=0){
  if(!net)return;
  const lots=bidShelf(),pages=Math.max(1,Math.ceil(lots.length/5));
  auctionPage=page=Math.min(Math.max(page,0),pages-1);
  open('拍賣場 · '+lots.length,marketTabs(3)+`<div class="townHead"><b>🪙 ${s.cash}</b><small>${s.bidHolds?'已預扣 '+s.bidFunds+' · 預留 '+s.bidHolds+' 位':yardLabel()}</small></div>
   <div class="townGrid">${btn('auction','↻ 更新',page)}${btn('records','流向與結果')}</div>
   <div class="lotList">${lots.slice(page*5,page*5+5).map(r=>{
    const mine=r.high===initialNo();
    return `<article class="lotTile">${marketItem(r.item,false,false)}${lotStatus(r)}<div class="lotPrice"><small>回收 ${r.coins} × 5 ＝ 起標 ${r.floor}</small><strong>${r.bid?'最高 '+sayAmount(r.bid):'尚無出價'}</strong></div>
     <div class="townGrid">${btn('trail','查流向',r.u+',auction')}${mine?'<strong class="leader">✓ 目前領先</strong>':btn('offerBid','出價 '+r.min,r.u)}</div></article>`
   }).join('')||'<div class="noLots">'+Wharf.icon('bell')+'<h3>還沒有待拍植株</h3><p>完成一輪照護後，可在批發市場連盆送拍。</p>'+btn('shop','前往批發市場','sale')+'</div>'}</div>
   ${pages>1?`<div class="townGrid">${page?btn('lotPage','上一頁',page-1):''}${page+1<pages?btn('lotPage','下一頁',page+1):''}</div>`:''}
   <details class="folioAside"><summary>${Wharf.icon('info')}競拍小記</summary>
    <p>每輪 24 小時，從回收價的 5 倍起標，每次至少加 1 金幣。出價會預扣金幣並留一個盆位，有人出價更高就退回。</p>
    <p>截止時由最高價得標。無人出價就再開一輪，累計第 5 次流拍永久銷毀。換主人也不歸零。</p>
   </details>
   `)
 }
 async function fetchLots(page){
  if(net){
   const f=s.focus;
   if(!await request({op:'join'}))return;
   s.focus=f
  }
  if(mode==='bench'||mode==='home')header();
  auctionBoard(page)
 }
 function bidPrompt(seal){
  const r=bidShelf().find(x=>x.u===seal);if(!r||r.high===initialNo())return auctionBoard();
  open('競拍出價',marketItem(r.item,false,false)+lotStatus(r)+
   `<div class="priceBlock"><label for="bidPrice">至少 ${r.min} · 可用 ${s.cash} 金幣</label>
    <div class="moneyInput"><input type="text" id="bidPrice" aria-label="本次出價" inputmode="numeric" value="${r.min}" maxlength="8">${btn('checkBid','下一步',[r.u,r.close,r.bid].join(','))}</div>
    <small id="bidHelp">超過最高出價，才會預扣金幣。</small></div>`+btn('lotPage','取消',auctionPage))
 }
 function checkBid(v){
  const [u,close,previous]=v.split(','),n=$('bidPrice').value.trim(),r=bidShelf().find(x=>x.u===u);
  if(!r||now()>=+close)return fetchLots(auctionPage);
  if(!/^[1-9]\d{0,6}$/.test(n)||+n<r.min||+n>s.cash||G.space(s)<1){
   $('bidHelp').textContent=G.space(s)<1?'需要預留一個花房空位。':'請輸入至少 '+r.min+' 的整數，且不能超過可用金幣。';$('bidPrice').focus();return
  }
  open('確認競拍',marketItem(r.item,false,false)+lotStatus(r)+`<p>預扣 ${n} 金幣，剩 ${s.cash-n} 金幣。預留一個花房空位。出價後不能自行撤回，被超價才退款。</p>`+btn('placeBid','預扣並出價 '+sayAmount(+n),[u,close,previous,n].join(','))+btn('lotPage','取消',auctionPage))
 }
 async function submitBid(v){
  const [seal,close,previous,price]=v.split(','),focus=s.focus;
  if(!net||!await request({op:'bid',seal,price:+price,close:+close,previous:+previous}))return;
  s.focus=focus
  if(mode==='bench'||mode==='home')header();
  auctionBoard(auctionPage)
 }
 function tickLots(){
  if(practice||busy)return;
  const displays=modal.open?[...modal.querySelectorAll('[data-count]')]:[];
  let expired=false;
  for(const el of displays){
   const t=+el.dataset.count;el.textContent=bidClock(t);
   if(now()>=t)expired=true
  }
  if(expired)return fetchLots(auctionPage);

 }
 function marketAction(a,v){
  if(practice)return false;
  if(a==='closedMarket'||a==='plaza'||isHall()&&['filterOffer','queryOffer','offerPage','ownOffer','palStall','customPrice','pick','post','price','swap','publish','cancelOffer','inspect','preview','confirm','take'].includes(a))shutteredMarket();
  else if(a==='ask')confirmBuyback(+v);
  else if(a==='sell')cashOut(+v);
  else if(a==='records')registry(v);
  else if(a==='trail')trail(v);
  else if(a==='auction')fetchLots(+v||0);
  else if(a==='lotPage')auctionBoard(+v);
  else if(a==='offerBid')bidPrompt(v);
  else if(a==='checkBid')checkBid(v);
  else if(a==='placeBid')submitBid(v);
  else if(!net)return false;
  else if(['filterOffer','queryOffer','offerPage'].includes(a))marketFilter(a,v);
  else if(a==='ownOffer')ownerOffer(+v);
  else if(a==='pals')pals();
  else if(a==='palEdit')palEdit(+v);
  else if(a==='saveMemo')palSave(+v);
  else if(a==='palStall')palStall(+v);
  else if(a==='pal')palAction(v);
  else if(a==='customPrice')customPrice(+v);
  else if(a==='board'){home();board()}
  else return false;
  return true
 }

 // Repeat the actual plant, owner and post-trade balance at the irreversible step.
 function tradeReadout(q){
  const marks=[q.stretch?'有徒長紀錄':'',q.scar||q.burnt?.length?'葉面有舊傷':'',q.missing?.length?'留有葉缺':'',q.bloom?'花期紀錄':''].filter(Boolean);
  const history=q.prices?.map(r=>`<li>${timeAt(r.at).slice(0,10)} · ${r.k==='sale'?'買賣':'得標'} <b>${r.price} 金幣</b></li>`).join('');
  return `<div class="tradeReadout"><span>${marks.join(' · ')||'上架時無待處理的巡診'}</span>
   ${history?'<details><summary>歷次成交</summary><ul>'+history+'</ul></details>':'<small>未記錄成交價</small>'}</div>`
 }
 function offerView(q,v,possible){
  const o=q.offer;
  const idle=o.price>s.cash?'還差 '+(o.price-s.cash)+' 金幣':!G.space(s)?'先空出一個位置':'';
  const choose=o.price?idle?'<p class="marketQuiet">'+idle+'</p>':btn('confirm','買入 · '+o.price+' 金幣',v+',0'):
   '挑一盆交換'+(possible.map(p=>btn('confirm',desc(p)+' #'+p.id,v+','+p.id)).join('')||' · 暫無符合的植株');
  open('園主 '+q.no+' 的植株',marketItem(q)+tradeReadout(q)+
   `<div class="receiptStrip"><span>建議 ${sayAmount(G.suggested(q,now()))}</span><b>${cost(o)}</b></div>`+
    '<div class="townGrid">'+btn('trail','成交流向',G.accession(q)+',board')+btn('preview',Wharf.icon('zoom')+' 360° 賞株',v)+'</div>'+choose+btn('board','返回'))
 }
 function dealReview(item,i,id){
  if(!item||!item.offer||item.no===s.no)return board();
  const {price,token}=item.offer,other=id?G.by(s,id):null;
  if(price?price>s.cash||!G.space(s)||id:!other||!G.listable(other)||other.id===s.invite?.id||G.species(other)!==item.offer.kind||(other.gene?.tier||0)<item.offer.tier)return board();
  const amount=price?`<div class="transactionCost"><span>目前 <b>${s.cash}</b></span><span>付給園主 ${item.no} <b>− ${price}</b></span><span>成交後剩餘 <b>${s.cash-price} 金幣</b></span></div>`:
   `<h3>用這一盆交換</h3>${marketItem(other)}<p>交出後只剩 ${G.remaining(other)-1} 次交易。金幣不變。</p>`;
  open(price?'確認買入':'確認交換',`<div class="transaction">
   ${marketItem(item)}<small>來自園主 ${item.no} · 到手後還可交易 ${G.remaining(item)-1} 次</small>
   ${amount}
   <div class="transactionFoot">${btn('inspect','再看看',i)}<button class="merch signTrade" data-a="take" data-v="${i},${id}" data-token="${token}">${price?'付 '+price+' 金幣':'確認交換'}</button></div></div>`)
 }
