 // The entrance is also available without a renderer, a login or Google Play.
 // Purchase credentials never cross the message channel. A message can request
 // a fresh room snapshot, but cannot supply a balance or a reward.
 const coffeeIds=['garden_coffee_30','garden_coffee_60','garden_coffee_100'];
 const coffeeSizes=['小杯','中杯','大杯'];
 const coffeeWords={
  loading:'正在查看 Google Play…',unavailable:'Google Play 暫未提供咖啡選項',
  disconnected:'暫時連不上 Google Play',inPlay:'請在 Google Play 確認金額',
  checking:'正在核對訂單，請勿重複付款',pending:'Google Play 處理中，請勿重複付款',
  otherGarden:'請用購買時的花園接回訂單',cancelled:'已取消，沒有扣款',
  retry:'訂單待確認，請勿重複付款',finishing:'已收到心意，正在完成訂單',saved:'謝謝你的支持！'
 };
 const bridge=window.GardenPlay,coffeeShown=new Set();
 let coffeeIndex=0,coffeeOwner='',coffeeSync=null,coffeeState='',coffeeRows=[],coffeeReady=false;
 let coffeeRefresh=null,coffeeTimer=0;
 function playMessage(op,sku){
  if(!bridge||!coffeeOwner)return false;
  try{bridge.postMessage(JSON.stringify({op,account:coffeeOwner,sku}));return true}catch{return false}
 }
 function requestPlay(){
  if(!coffeeOwner||!bridge)return;
  clearTimeout(coffeeTimer);coffeeReady=false;coffeeRows=[];coffeeState='loading';
  if(!playMessage('prepare'))coffeeState='unavailable';
  coffeeTimer=setTimeout(()=>{
   if(coffeeState==='loading'){coffeeState='disconnected';coffeeRefresh?.()}
  },11000);
  coffeeRefresh?.()
 }
 function setCoffeeContext(details,refresh){
  const current=/^[a-f0-9]{64}$/.test(details?.account)?details.account:'';
  coffeeSync=refresh;
  if(current!==coffeeOwner){
   if(coffeeOwner)playMessage('leave');
   coffeeOwner=current;coffeeRows=[];coffeeReady=false;coffeeState='';
   if(current&&bridge&&read('garden.play.pending')==='1')requestPlay();
   else coffeeRefresh?.()
  }
  const prize=details?.thanks;
  if(!/^[a-f0-9]{24}$/.test(prize?.id)||!Number.isSafeInteger(prize.coins)||prize.coins<=0)return;
  const key='garden.thanks.v1.'+prize.id;
  if(coffeeShown.has(key)||read(key))return;
  coffeeShown.add(key);store(key,'1');
  setTimeout(()=>{
   if(!hall.hidden||sheet.hasAttribute('data-required')||current!==coffeeOwner)return;
   const el=document.createElement('div');
   el.className='cupSurprise';el.setAttribute('role','status');
   el.innerHTML='<div aria-hidden="true">✦</div><b>爆擊獎勵</b><strong>＋'+prize.coins.toLocaleString('zh-TW')+' 遊戲幣</strong><small>謝謝你，陪花園一起長大。</small>';
   (sheet.open?sheet:game).appendChild(el);
   el.addEventListener('click',()=>el.remove(),{once:true});
   setTimeout(()=>el.remove(),4500)
  },340)
 }
 if(bridge)bridge.onmessage=e=>{
  let data;try{data=JSON.parse(e.data)}catch{return}
  if(!coffeeOwner||data?.account!==coffeeOwner)return;
  if(['saved','cancelled','ready'].includes(data.state))store('garden.play.pending','');
  if(['checking','pending','retry','finishing'].includes(data.state))store('garden.play.pending','1');
  if(data.state==='catalog'){
   if(!Array.isArray(data.rows))return;
   coffeeRows=data.rows.filter(o=>coffeeIds.includes(o?.sku)&&Number.isInteger(o.price)&&o.price>0&&o.price<=100);
   if(!coffeeRows.some(o=>o.sku===coffeeIds[coffeeIndex]))coffeeIndex=Math.max(0,coffeeIds.indexOf(coffeeRows[0]?.sku));
   if(coffeeState==='loading'&&coffeeReady)coffeeState=''
  }else if(data.state==='ready'){
   coffeeReady=true;
   if(coffeeRows.length&&['loading','otherGarden','pending','disconnected'].includes(coffeeState))coffeeState=''
  }else if(Object.hasOwn(coffeeWords,data.state)){
   coffeeState=data.state;
   if(['checking','pending','inPlay','retry','otherGarden','finishing','disconnected','unavailable'].includes(coffeeState))coffeeReady=false;
   if(coffeeState==='saved'||coffeeState==='cancelled')coffeeReady=true;
   if(coffeeState==='saved'||coffeeState==='finishing')coffeeSync?.()
  }else return;
  coffeeRefresh?.()
 };
 function coffee(){
  const inGarden=hall.hidden;
  if(coffeeState==='saved'){coffeeState='';coffeeRows=[];coffeeReady=false}
  panel('贈送開發者一杯咖啡',`<section class="cupPage" aria-label="自由支持">
   <div class="cupStill"><img alt="青釉拿鐵和一盆小石蓮" src="artwork/coffee.webp"></div>
   <p class="cupThanks">免費遊玩，自由支持</p>
   <p class="cupStory">請開發者喝杯咖啡，支持花園持續更新。<br>不贊助，也能享受完整的種植樂趣。</p>
   <div id="coffeeOptions" hidden>
    <div class="cupLabel"><span>一杯心意</span><span>Google Play · 單次付款</span></div>
    <div class="cupPrices" role="group" aria-label="選擇咖啡金額">${coffeeSizes.map((s,i)=>`<button type="button" data-cup="${i}" aria-pressed="false"><small>${s}</small><b></b></button>`).join('')}</div>
   </div>
   <div class="coffeeState" role="status" aria-live="polite"></div>
   <button class="doorMain" id="cupPay" type="button" hidden></button>
   <button class="doorMain" id="cupBack" data-door="cancel" type="button">${inGarden?'回到花園':'回到首頁'}</button>
  </section>`);
  const section=sheet.querySelector('.cupPage'),back=by('cupBack'),pay=by('cupPay');
  const status=sheet.querySelector('.coffeeState');
  let action='';
  function update(){
   if(!section.isConnected)return;
   const enabled=!!(coffeeOwner&&bridge);
   const locked=['checking','inPlay','pending','retry','otherGarden','finishing'].includes(coffeeState);
   const prices=!!coffeeRows.length&&enabled&&coffeeState!=='unavailable'&&coffeeState!=='saved';
   by('coffeeOptions').hidden=!prices;
   for(const el of section.querySelectorAll('[data-cup]')){
    const i=Number(el.dataset.cup),row=coffeeRows.find(o=>o.sku===coffeeIds[i]);
    el.hidden=!row;
    if(row)el.querySelector('b').textContent='NT$'+row.price;
    el.setAttribute('aria-pressed',i===coffeeIndex?'true':'false');
    el.setAttribute('aria-disabled',locked?'true':'false')
   }
   const selected=coffeeRows.find(o=>o.sku===coffeeIds[coffeeIndex]);
   const canPay=prices&&selected&&coffeeReady&&!locked;
   const retry=enabled&&['disconnected','retry','pending','finishing','unavailable'].includes(coffeeState);
   action=canPay?'buy':retry?'check':'';
   pay.hidden=!action;
   pay.textContent=canPay?'用 Google Play 贊助 NT$'+selected.price:retry?'重新確認':'';
   back.className=action?'doorSoft':'doorMain';
   status.textContent=enabled?(coffeeWords[coffeeState]||'由 Google Play 確認，不會自動續訂。'):
    bridge&&!inGarden?'在「我的花園」選單查看贊助狀態':'Google Play 贊助尚未開放';
  }
  for(const el of section.querySelectorAll('[data-cup]'))el.onclick=()=>{
   if(el.getAttribute('aria-disabled')==='true'||el.hidden)return;
   coffeeIndex=Number(el.dataset.cup);update()
  };
  pay.onclick=()=>{
   if(action==='check'){requestPlay();return}
   if(action!=='buy'||!coffeeReady||!coffeeOwner)return;
   coffeeState='inPlay';coffeeReady=false;store('garden.play.pending','1');
   if(!playMessage('buy',coffeeIds[coffeeIndex]))coffeeState='disconnected';
   update()
  };
  coffeeRefresh=update;
  if(coffeeOwner&&bridge&&!coffeeState&&!coffeeRows.length)requestPlay();
  update()
 }
 sheet.addEventListener('close',()=>{if(!sheet.open)coffeeRefresh=null});
