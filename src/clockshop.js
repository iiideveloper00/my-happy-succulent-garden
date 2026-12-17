 // A single normal timer is settled per confirmed use. A shelf quote is a
 // stock purchase only. No client request contains an elapsed-time delta.
 const sunArt=`<svg aria-hidden="true" viewBox="0 0 60 60" class="sunArt" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
  <path d="M12 7h36M12 53h36M16 8v5q0 9 12 17-12 9-12 17v5m28-44v5q0 9-12 17 12 9 12 17v5" fill="#ffedbd" stroke="#836333"/>
  <path d="M21 19h18l-9 8zM19 48q11-13 22 0" stroke="#d49739" fill="#d49739"/>
  <path d="M29 31v5m22-14v9m-4-5h8M7 33v8m-4-4h8" stroke="#cd973d"/>
  <path d="M30 46q0-10-9-9 0 7 9 9zm0 0q0-10 9-9 0 7-9 9z" stroke="#376755" fill="#81ad78"/></svg>`;
 let sunBill=null;
 function stockDrop(){
  return `<button data-a="sunShop" class="merch sunStock">${sunArt}<span>日光加速器<small>已存 ${G.sunStock(s)} 顆 · 一顆一段</small></span><strong>${Wharf.cash(G.sunPrice)}</strong></button>`
 }
 function sunShelf(count=1){
  const max=G.sunMax(s),n=Math.min(max,Math.max(1,count)),price=n*G.sunPrice;
  open('日光加速器',`<section class="sunPanel">
   <header>${sunArt}<div>一顆完成一段等待<small>庫存 ${G.sunStock(s)} / ${G.sunCapacity}　·　每顆 ${Wharf.cash(G.sunPrice)}</small></div></header>
   ${max?`<div class="sunCount"><button data-a="sunQty" data-v="${n-1}" aria-label="少買一顆" ${n===1?'disabled':''}>−</button><output>${n} 顆</output><button aria-label="多買一顆" data-a="sunQty" data-v="${n+1}" ${n>=max?'disabled':''}>＋</button><button data-a="sunQty" data-v="${max}">MAX</button></div>
   <div class="sunTotal"><span>持有 ${Wharf.cash(s.cash)}</span><span>買後 ${Wharf.cash(s.cash-price)}</span></div>
   <button class="useSun" data-a="sunBuy" data-v="${n}">買 ${n} 顆 · ${Wharf.cash(price)}</button>`:`<p>${s.cash<G.sunPrice?'金幣不足，可以先逛逛花園。':'庫存已滿，先用掉幾顆吧。'}</p>`}
   <small>點植株倒數下的「加速」。葉片仍可能不發根或不出芽。</small>
   ${btn('shop','回資材庫','supplies')}</section>`)
 }
 function sunClock(p){
  const meter='<strong id="remain"></strong><progress id="growth" max="1"></progress>';
  if(!net||!G.sunChoices(s,p,now()).some(o=>o.key.startsWith('main.')))return '<div class="count">'+meter+'</div>';
  return `<button class="count sunClock" data-a="sunAsk" data-v="${p.id}" aria-label="查看這段等待與加速器">${meter}<small>${sunArt}加速${G.sunStock(s)?' ×'+G.sunStock(s):''}</small></button>`
 }
 function sunButton(p,leaf=0){
  if(!net)return '';
  const list=G.sunChoices(s,p,now());
  if(leaf?!list.some(o=>o.key.startsWith('leaf.'+leaf+'.')):!list.length||list.some(o=>o.key.startsWith('main.')))return '';
  return `<button data-a="sunAsk" class="sunSide" data-v="${p.id}${leaf?','+leaf:''}" aria-label="查看加速器">${sunArt}<small>加速</small></button>`
 }
 function offerSun(value){
  const [id,leaf]=value.split(',').map(Number),p=G.by(s,id);
  if(!p||p.offer)return;
  const choices=G.sunChoices(s,p,now()).filter(o=>!leaf||o.key.startsWith('leaf.'+leaf+'.'));
  if(!choices.length){dismiss();alertBox('時間到了，看看新變化');return}
  sunBill={id,choices,price:G.sunStock(s)?0:G.sunPrice,leaf};
  open('想早點看看嗎？',`<section class="sunPanel">
   <header>${sunArt}<div>${pretty(p)}<small>庫存 ${G.sunStock(s)} 顆　${Wharf.cash(s.cash)}</small></div></header>
   ${choices.map((o,i)=>`<div class="sunOffer"><div><b>${o.name}</b><time data-sun-time="${o.at}">${remaining(o.at)}</time></div>
   <button data-a="sunUse" class="useSun" data-v="${i}" ${s.cash<sunBill.price?'disabled':''}>${sunBill.price?s.cash<sunBill.price?'金幣不足':'買一顆並使用 · '+Wharf.cash(sunBill.price):'使用一顆'}</button></div>`).join('')}
   <small>只加速這一段，仍可能失敗。${sunBill.price&&s.cash>=sunBill.price?'用後剩 '+Wharf.cash(s.cash-sunBill.price)+'。':''}</small>
   ${btn('close','讓它慢慢長')}</section>`)
 }
 function tickSun(){
  if(!modal.open||!sunBill)return;
  for(const e of modal.querySelectorAll('[data-sun-time]')){
   const due=Number(e.dataset.sunTime),elapsed=due<=now();
   e.textContent=elapsed?'時間到了':remaining(due);
   if(elapsed){const b=e.closest('.sunOffer').querySelector('[data-a=sunUse]');b.disabled=true;b.textContent='這一段已結束'}
  }
 }
 async function useDrop(i){
  const bill=sunBill,o=bill?.choices[i],p=bill&&G.by(s,bill.id);
  if(!o||!p||!modal.open||!modal.querySelector('.sunOffer'))return;
  if(o.at<=now()){dismiss();alertBox('時間到了，沒有扣款');return}
  const prev=p.phase;
  if(!await request({op:'useSun',id:p.id,key:o.key,due:o.at,price:bill.price}))return;
  sunBill=null;s.focus=p.id;
  const q=current();
  if(!q)return home();
  if(bill.leaf){looseBench(bill.leaf);sound.fx('unfurl');return}
  work('grow');announceGrowth(prev,q);
  if(G.unreadCut(q))cutPanel();
  else if(q.phase==='idle'&&['root','rooted','splitroot'].includes(prev)){
   if(!failedBatch(q))alertBox('未成活 · 可回母株查看')
  }else if(q.phase===prev||!['rooted','bud','splitready','shoot'].includes(q.phase)){
   sound.fx('settle');alertBox(o.name+' · 已用一顆')
  }
 }
 async function buyDrop(n){
  if(!modal.querySelector('[data-a=sunBuy]')||!n||n>G.sunMax(s))return;
  if(!await request({op:'buySun',qty:n,price:n*G.sunPrice}))return;
  header();sound.fx('settle');shop('supplies');alertBox('日光加速器 ＋'+n)
 }
 function sunAction(a,v){
  if(!net)return false;
  if(a==='sunShop')sunShelf();
  else if(a==='sunQty')sunShelf(+v);
  else if(a==='sunBuy')buyDrop(+v);
  else if(a==='sunAsk')offerSun(v);
  else if(a==='sunUse')useDrop(+v);
  else return false;
  return true
 }
