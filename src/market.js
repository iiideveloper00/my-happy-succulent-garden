 const coffeeEntry=()=>'<button class="coffeeLink" type="button" data-door="coffee"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2.5a2.75 2.75 0 0 1 0 5.5H17M2 22h17M7 6C5 4 9 3 7 1M12 6c-2-2 2-3 0-5"/></svg><span>贈送開發者一杯咖啡</span><b aria-hidden="true">›</b></button>';
 // One shop, with the same grade table in the rulebook and the receipt.
 const ownerText=()=> '我的花園';
 const codeOf=u=>G.hallmark({origin:u});
 const incomeLinks=()=>`<div class="soloWays">
  <button data-a="quests">${Wharf.icon('journal')}做任務</button>
  <button data-a="shop" data-v="sale">${Wharf.icon('basket')}賣回商店</button>
 </div>`;
 function buybackGuide(){
  const list=G.fixedPrices.map((n,i)=>`<div><small>${G.grades[i]}</small><b>${Wharf.cash(n)}</b></div>`).join('');
  return `<section class="soloPrices"><h3>批發回收 <small>每盆定價</small></h3>
   <div>${list}</div><p>照顧一輪後可賣回。至少留一盆，造型盆會退回。</p>
   </section><div class="soloWays">
    <button data-a="records">${Wharf.icon('journal')}回收紀錄</button>
    <button data-a="quests">${Wharf.icon('sprout')}做任務</button>
   </div>`
 }
 function saleReservation(p){
  if(!s.plants.some(other=>other!==p))return '至少留一盆在家';
  if(p.style&&s.stock[p.style]>=9999)return '造型盆櫃已滿';
  return ''
 }
 function confirmBuyback(id){
  const q=G.by(s,id),price=q&&!saleReservation(q)&&G.fixedQuote(q);
  if(!price)return shop('sale');
  const next=s.cash+price;
  open('賣回花園商店',`<section class="soloBill">
   <img src="${view.portrait(q)}" alt="${G.profile(q).name}">
   <span>${G.grades[G.grade(q)]} · ${ageText(q)}</span><h3>${pretty(q)}</h3>
   <div>回收定價 <strong>＋${Wharf.cash(price)}</strong></div>
   <div>賣出後餘額 <b>${Wharf.cash(s.cash)} → ${Wharf.cash(next)}</b></div>
   <p>${q.style?'「'+pots[q.style]+'」退回盆櫃。':''}賣出後無法取回植株。</p>
   <div class="soloWays"><button data-a="shop" data-v="sale">再養一陣</button><button class="primarySale" data-a="sell" data-v="${q.id}" data-seal="${G.accession(q)}" data-price="${price}">確認賣回</button></div>
   </section>`)
 }
 async function cashOut(id){
  const c=modal.querySelector('[data-a="sell"]'),p=G.by(s,id);
  if(!c||c.disabled||!p||G.accession(p)!==c.dataset.seal||G.fixedQuote(p)!==+c.dataset.price||saleReservation(p))return;
  c.disabled=true;
  const held=p.style,price=+c.dataset.price;
  if(!await request({op:'wholesale',id,price,seal:c.dataset.seal})){c.disabled=false;return}
  home();shop('sale');sound.fx('settle');
  alertBox('賣回成功　＋'+price+' 金幣'+(held?' · 造型盆已退回':''))
 }
 let registryView={page:0,all:false};
 async function registry(v=''){
  const [page,all]=String(v).split(',').map(Number),focus=s.focus;
  if(!await request({op:'registry',page:page||0,all:!!all}))return;
  s.focus=focus;
  const r=registryView=net.registry;
  open('花園手札',`<div class="soloWays"><button data-a="records" data-v="0,0">離園紀錄</button><button data-a="records" data-v="0,1">全部植株</button></div>`+
   r.rows.map(x=>`<button class="merch" data-a="trail" data-v="${x.u},records"><span><b>${G.flora[x.sp].name}</b> <small>${codeOf(x.u)}</small></span><strong>${x.owner?'園內':x.kind==='wholesale'?'已賣回':'已離園'} ›</strong></button>`).join('')+
   (r.total?'':'<p>還沒有離園的植株。</p>')+
   (r.page?btn('records','上一頁',(r.page-1)+','+Number(r.all)):'')+
   ((r.page+1)*10<r.total?btn('records','下一頁',(r.page+1)+','+Number(r.all)):'')+
   btn('shop','回花園商店','sale'))
 }
 async function trail(v){
  const [seal,back]=v.split(','),focus=s.focus;
  if(!net||!await request({op:'trail',seal}))return;
  s.focus=focus;
  const r=net.trail,p=s.plants.find(q=>G.accession(q)===seal);
  const goBack=back==='records'||!p?btn('records','回手札',registryView.page+','+Number(registryView.all)):btn(back==='passport'?'passport':'panel','回植株',p.id+(back==='passport'?'':','+(back||'inspect')));
  open('植株履歷',`<div class="traceHero">${p?'<img src="'+view.portrait(p)+'" alt="">':I('plant')}<div><strong>${p?pretty(p):G.flora[r.sp].name}</strong><code>${codeOf(seal)}</code><b>生長 ${r.age||0} 天</b></div></div>
   ${r.ancestor?'<p>親株 '+codeOf(r.ancestor)+'</p>':''}
   <ol class="traceList"><li><b>${r.source}</b><small>${timeAt(r.at)}</small></li>
   ${r.moves.map(m=>`<li><b>${m.k==='wholesale'?'賣回商店　＋'+m.price+' 金幣':'回收空盆'}</b><small>${timeAt(m.at)}</small></li>`).join('')}</ol>${goBack}`)
 }
 function marketAction(a,v){
  if(practice||!net)return false;
  if(a==='ask')confirmBuyback(+v);
  else if(a==='sell')cashOut(+v);
  else if(a==='records')registry(v);
  else if(a==='trail')trail(v);
  else return false;
  return true
 }
