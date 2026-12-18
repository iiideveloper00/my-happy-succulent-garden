// A single counter for shop orders, nursery batches, and empty rack seats.
// Local rulebook recalculates every charge and position at checkout.
let basket=null;
modal.addEventListener('close',()=>{if(!modal.open)basket=null});
const waitingPots=()=>s.plants.filter(q=>G.canArrange(s,q));
const rackPlace=(zone,level)=>zone+G.N*G.Rack*level;
const levelOf=n=>Math.floor(n/(G.N*G.Rack));
const benchSpots=(layout,to)=>G.batchPlaces(s,layout,to)||[];
const seatText=n=>1+Math.floor(n/G.N)%G.Rack;
const setRow=(a,v,t,cls='',opts='')=>`<button type="button" class="${cls}" data-a="${a}" data-v="${v}" ${opts}>${t}</button>`;
function moveCall(to=-1){
 if(!net)return '';
 const n=waitingPots().length;
 if(!n)return '';
 const title=to<0?'一起擺上架':'放上這一架';
 return setRow('batchMove',to,Wharf.icon('zones')+`<span>${title} <small>花房有 ${n} 盆</small></span><strong>›</strong>`,'trayCall')
}
function pickRack(){
 // Prefer an already opened shelf. Never default to a new fee if the
 // first position of another zone is still available for a single pot.
 for(const key of s.shelves){
  if(Math.floor(key/216)!==s.page)continue;
  const to=rackPlace(Math.floor((key%216)/12),key%12);
  if(benchSpots('rack',to).length)return to
 }
 const free=benchSpots('table',0)[0];
 if(free!=null)return free;
 const z=s.land.findIndex((c,i)=>!c.decor&&!G.zone(s,i).some(p=>p.display));
 if(z>=0)for(let i=0;i<12;i++){const n=rackPlace(z,i);if(benchSpots('rack',n).length)return n}
 return 0
}
function startBasket(item,index=0,{kind=plantKind,to=-1,ids=null,back='shop'}={}){
 if(!net||practice)return;
 const plant=item==='plant',ready=item==='ready',growing=plant||ready;
 const at=to>=0?to:pickRack(),forTable=benchSpots('table',0);
 const list=ready?waitingPots():[],selected=ids?list.filter(p=>ids.includes(p.id)):list;
 if(ready&&!selected.length)return nursery();
 const layout=to>=0?'rack':forTable.length?'table':ready?'rack':'house';
 const qty=ready?selected.length:plant?G.lot(kind,index).count:1;
 const x={item,page:s.page,index:plant&&index===1?0:index};
 if(plant)x.kind=kind;
 if(growing)Object.assign(x,{layout,to:layout==='rack'?at:0});
 basket={x,plant,ready,growing,qty,at,back,initial:to,choice:[],selected:selected.map(p=>p.id),list,pictures:new Map()};
 refreshBasket()
}
function renderSeed(p){
 if(!basket.pictures.has(p.id))basket.pictures.set(p.id,view.portrait(p));
 return `<img alt="" src="${basket.pictures.get(p.id)}">`
}
function setPlaces(layout,to,reset=true){
 const b=basket;
 if(layout==='rack')b.at=to;
 b.x.layout=layout;b.x.to=to;
 if(reset)b.choice=[];
 refreshBasket()
}
function readCart(){
 const {x,ready,growing,selected}=basket;
 const c=G.counter(s,x,basket.choice),qty=ready?Math.min(selected.length,c.positions.length):basket.qty;
 const seats=c.positions.slice(0,qty);
 const order={op:'orderBatch',...x,qty};
 if(ready)order.ids=selected.slice(0,qty).join(',');
 if(growing&&x.layout!=='house')order.seats=seats.join(',');
 const bill=G.batchQuote(s,order);
 if(bill)order.price=bill.total;
 return {order,bill,c,seats,qty}
}
function basketName(){
 const {x,plant,ready}=basket;
 return ready?'從花房移出':plant?G.flora[x.kind].name:x.item==='kit'?'分盆小包':x.item==='supply'?G.supplies[x.index]:pots[x.index]
}
function basketPreview(c){
 const {x,ready,plant}=basket,i=x.index;
 if(ready){
  const set=new Set(basket.selected),total=basket.list.length;
  const shots=basket.list.filter(q=>set.has(q.id)).slice(0,3).map(renderSeed).join('');
  return setRow('trayChoose',0,`<div class="miniTray">${shots||Wharf.icon('leaf')}</div><span>已選 ${set.size} / ${total} 盆</span><small>挑選 ›</small>`,'trayChoice')
 }
 const lot=plant?G.lot(x.kind,i):null,k=x.item==='supply',pack=k?G.packs[i]:1;
 const image=plant?`<span class="shopPlant" data-sample="${x.index}"></span>`:x.item==='pot'?vase(i):Wharf.icon(k?['pot','soil','stone','feed'][i]:'basket');
 const unit=plant?'盆':pack>1?'包':x.item==='pot'?'個':'份';
 const detail=plant?G.grades[lot.tier]+(lot.years?' · '+lot.years+' 年老叢':'')+' · 含盆土':k?'每包 '+pack+' 份':x.item==='kit'?'盆、土、顆粒各 1 份':'造型盆 · 不含植株';
 return `<div class="trayProduct"><div>${image}</div><span><b>${basketName()}</b><small>${detail}</small></span><b>${Wharf.cash(c.price)} / ${unit}</b></div>
 <div class="trayStep">${setRow('trayDelta',-1,'−','','aria-label="減少數量"')}<input id="trayQty" aria-label="購買數量" type="text" inputmode="numeric" maxlength="4" autocomplete="off" value="${basket.qty}">${setRow('trayDelta',1,'＋','','aria-label="增加數量"')}${setRow('trayMax',0,'MAX <b>'+c.cap+'</b>','maxBtn',c.cap?'':'disabled')}</div>`
}
function mapPick(){
 const {x}=basket,{seats,c}=readCart();
 const table=x.layout==='table',from=table?0:rackPlace(x.to%G.N,levelOf(x.to));
 const cells=Array.from({length:table?G.N:G.Rack},(_,j)=>{
  const n=from+j*(table?1:G.N),rank=seats.indexOf(n),q=table?G.zone(s,n)[0]:G.at(s,n),free=c.positions.includes(n);
  const label=(table?'第 '+(n+1)+' 區':'位置 '+seatText(n))+(rank>=0?' · 這批第 '+(rank+1)+' 盆':free?' · 空位':' · 已使用');
  return setRow('traySpot',n,`<small>${j+1}</small>${q?renderSeed(q):rank>=0?'<b>'+ (rank+1)+'</b>':free?'＋':'—'}`,'traySpot'+(rank>=0?' planned':''),'aria-label="'+label+'" '+(free?'':'disabled'))
 }).join('');
 open(table?'選桌面位置':'挑架位',`<section class="basketBox"><div class="trayMapNote"><span>依點選順序擺放<br><small>其餘自動補空位</small></span>${setRow('trayReset',0,'重新排')}</div><div class="trayMap ${table?'tablePlan':'rackPlan'}">${cells}</div>
 <div class="trayFoot">${setRow('trayReturn',0,'選好 '+seats.length+' 個位置','trayPay')}</div></section>`)
}
function trayChoose(){
 const ids=new Set(basket.selected);
 const items=basket.list.map(p=>setRow('trayToggle',p.id,`<span data-slotlook="${p.id}"></span><strong>${G.cleanName(p.given)||G.profile(p).name}</strong><small>#${p.id}</small><i>✓</i>`,'trayTile','aria-pressed="'+ids.has(p.id)+'"')).join('');
 open('要搬哪幾盆',`<section class="basketBox"><div class="trayMapNote">${setRow('trayMany',1,'全選')}${setRow('trayMany',0,'清空')}</div><div class="trayChoices">${items}</div><div class="trayFoot">${setRow('trayReturn',0,'選好 '+ids.size+' 盆','trayPay',ids.size?'':'disabled')}</div></section>`);
 const pending=[...modal.querySelectorAll('[data-slotlook]')];
 function fill(){
  const el=pending.shift();if(!el?.isConnected||!modal.open||!basket)return;
  el.innerHTML=renderSeed(G.by(s,+el.dataset.slotlook));if(pending.length)requestAnimationFrame(fill)
 }
 requestAnimationFrame(fill)
}
function trayWhere(){
 const {x,ready}=basket,labels=[['table','分放桌面'],['rack','同一架'],['house','先留花房']];
 const tabs=labels.slice(0,ready?2:3).map(([v,name])=>setRow('trayLocation',v,name,'','aria-pressed="'+(x.layout===v)+'"')).join('');
 const rack=x.layout==='rack',n=x.to%G.N,level=levelOf(x.to);
 const sections=rack?s.land.map((c,i)=>`<option value="${i}" ${i===n?'selected':''} ${c.decor||G.zone(s,i).some(q=>q.display)?'disabled':''}>第 ${i+1} 區</option>`).join(''):'';
 const rows=rack?Array.from({length:12},(_,i)=>{
  const pos=benchSpots('rack',rackPlace(n,i));
  return `<option value="${i}" ${i===level?'selected':''} ${pos.length?'':'disabled'}>${i+1} 架 · 空 ${pos.length} 格</option>`
 }).join(''):'';
 return `<div class="trayTabs">${tabs}</div>${rack?'<div class="trayWhere"><select aria-label="選區" id="trayZone">'+sections+'</select><select aria-label="選架" id="trayRack">'+rows+'</select></div>':''}<div id="trayReceipt" aria-live="polite"></div>`
}
function redrawTotal(){
 const {plant,growing,ready,x}=basket,{c,bill,qty,seats}=readCart();
 const table=x.layout==='table',rack=x.layout==='rack',enough=bill&&bill.left>=0;
 const unplaced=(ready?basket.selected.length:qty)-seats.length;
 const pack=x.item==='supply'?G.packs[x.index]:1;
 let warn='',notice='',label;
 if(!qty&&ready&&!basket.selected.length)warn='先選幾盆';
 else if(growing&&x.layout!=='house'&&!c.positions.length)warn=table?'桌面已滿，換到同一架':'這架沒空位，換一架';
 else if(!qty)warn='請輸入數量';
 else if(qty>c.room)warn='空間還能放 '+c.room+(plant?' 盆':' 件');
 else if(!bill)warn='請重選位置';
 else if(!enough)warn=bill.rent&&s.cash<bill.rent?'開架費不足，可改放免費桌位':'還差 '+(-bill.left)+' 金幣';
 if(growing){
  const action=table?'擺上桌':rack?'放上架':'送花房';
  label=ready?'一起'+action+' · '+qty+' 盆':'買 '+qty+' 盆 · '+action;
  if(x.layout==='house')notice='先收進花房，稍後可一起擺放';
  else{
   const names=seats.map(n=>table?n+1:seatText(n)),end=names.length>5?' 等 '+names.length+' 格':'';
   const text=seats.length?(table?'桌面 ':'架位 ')+names.slice(0,5).join('、')+end:'沒有空位';
   notice=setRow('trayMap',0,text+'<b>挑位置 ›</b>','trayPositions',seats.length?'':'disabled');
   if(unplaced>0&&seats.length)notice+=`<small>擺好 ${seats.length} 盆，另 ${unplaced} 盆留花房</small>`;
   if(!ready&&unplaced>0&&seats.length)label='買 '+qty+' 盆 · 放上 '+seats.length+' 盆'
  }
 }else{
  label='確認購買 '+(qty*pack)+(x.item==='pot'?' 個':' 份');
  if(x.item==='supply')notice='庫存 '+s.goods[x.index]+' → '+(s.goods[x.index]+qty*pack)+' 份';
  if(x.item==='kit')notice='盆、土、顆粒各增加 '+qty+' 份';
  if(x.item==='pot')notice='庫存 '+s.stock[x.index]+' → '+(s.stock[x.index]+qty)+' 個'
 }
 const info=$('trayReceipt');
 info.innerHTML=`<div class="trayDetail">${notice}</div>
 ${bill?`<div class="trayMoney"><span>${ready?'搬盆免費':'小計 '+bill.subtotal}${bill.rent?' ＋ 開架 '+bill.rent:''}</span><strong>${bill.total?Wharf.cash(bill.total):'免開架費'}</strong></div><div class="trayMoney"><span>${bill.left<0?'目前持有':'餘額'}</span><b>${s.cash}${bill.left<0?'':' → '+bill.left}</b></div>`:''}${warn?'<strong class="trayWarning">'+warn+'</strong>':''}`;
 if(bill&&bill.left<0)info.insertAdjacentHTML('beforeend',incomeLinks());
 const submit=modal.querySelector('[data-a="trayPay"]');submit.textContent=label;submit.disabled=!enough;
 if(!ready){
  const minus=modal.querySelector('[data-a=trayDelta][data-v="-1"]'),plus=modal.querySelector('[data-a=trayDelta][data-v="1"]');
  minus.disabled=qty<=1;plus.disabled=qty>=c.cap
 }
}
function refreshBasket(){
 const {x,ready,growing,back}=basket,c=G.counter(s,x,basket.choice);
 if(!c)return home();
 const caption=ready?'一起擺上架':'選數量';
 const exit=back==='shop'?'回商店':back==='rack'?'回盆架':'回花房';
 open(caption,`<section class="basketBox">${basketPreview(c)}${growing?trayWhere():'<div id="trayReceipt" aria-live="polite"></div>'}<div class="trayFoot">${setRow('trayBack',0,exit,'trayBack')}${setRow('trayPay',0,'確認','trayPay')}</div></section>`);
 if(ready&&back==='rack'){
  const more=document.createElement('button');more.type='button';more.dataset.a='trayShop';more.className='trayStocked';more.textContent='也可買新盆栽放進這架 ›';
  modal.querySelector('.trayFoot').before(more)
 }
 if(basket.plant)samples();
 redrawTotal()
}
modal.addEventListener('input',e=>{
 if(!basket||e.target.id!=='trayQty')return;
 const text=e.target.value.replace(/\D/g,'').slice(0,4);e.target.value=text;
 basket.qty=Number(text);redrawTotal()
});
modal.addEventListener('change',e=>{
 const id=e.target.id,n=Number(e.target.value);
 if(!basket||!['trayZone','trayRack'].includes(id))return;
 if(id==='trayRack')return setPlaces('rack',rackPlace(basket.x.to%G.N,n));
 const level=Array.from({length:12},(_,k)=>k).find(k=>benchSpots('rack',rackPlace(n,k)).length);
 setPlaces('rack',rackPlace(n,level||0))
});
async function payTray(){
 const {order,bill,seats,qty}=readCart();
 if(!bill||bill.left<0||busy)return;
 const {x,plant,ready,growing}=basket;
 const serial=s.serial,focus=s.focus,shopTab=plant?'plants':x.item==='pot'?'pots':'supplies';
 const label=basketName();
 modal.querySelector('[data-a=trayPay]').disabled=true;
 if(!await request(order))return;
 basket=null;
 sound.fx('settle');
 if(!growing){
  s.focus=focus;header();
  if(x.item==='pot')choose(x.index);else shop(shopTab);
  alertBox(label+' 已入庫');return
 }
 const left=plant?s.plants.filter(p=>p.id>=serial&&G.canArrange(s,p)).map(p=>p.id):waitingPots().map(p=>p.id);
 home();
 if(plant&&left.length){
  const name=label+' ×'+qty;
  open(name,`<section class="basketBox"><div class="traySaved"><div class="miniTray">${left.slice(0,3).map(id=>'<img alt="" src="'+view.portrait(G.by(s,id))+'">').join('')}</div><b>${seats.length?'已擺 '+seats.length+' 盆，':''}花房收到 ${left.length} 盆</b><small>已付 ${bill.total} · 餘額 ${s.cash}</small></div>${setRow('batchRecent',left.join(','),'把這批擺上架','trayPay')}${setRow('shop','plants','繼續選購','trayBack')}${setRow('nursery',0,'看看花房','trayBack')}</section>`);
  return
 }
 if(x.layout==='rack'&&seats.length)showRack(seats[0]%G.N,Math.floor(seats[0]/G.N/25));
 const note='擺好 '+seats.length+' 盆'+(ready&&left.length?' · 花房還有 '+left.length+' 盆':'');
 if(!modal.open)alertBox(note);
 else{
  const e=modal.querySelector('.rackTotal');if(e)e.textContent=note+' · 餘額 '+s.cash
 }
}
function trayAction(a,v){
 if(!net||practice)return false;
 if(a==='batchMove'){startBasket('ready',0,{to:+v,back:+v>=0?'rack':'nursery'});return true}
 if(a==='batchRecent'){startBasket('ready',0,{ids:v.split(',').map(Number),back:'nursery'});return true}
 if(a==='order'){startBasket('plant',+v);return true}
 if(a==='buy'||a==='supply'||a==='kit'&&modal.querySelector('.shopTabs')){startBasket(a==='buy'?'pot':a,+v);return true}
 if(!a.startsWith('tray')||!basket||!modal.querySelector('.basketBox'))return false;
 const b=basket,{x,ready}=b;
 if(a==='trayPay')payTray();
 else if(a==='trayShop')startBasket('plant',0,{kind:plantKind,to:b.at,back:'rack'});
 else if(a==='trayBack'){
  basket=null;
  if(b.back==='rack')showRack(b.initial%G.N,Math.floor(b.initial/G.N/25));
  else if(b.back==='shop')shop(b.plant?'plants':x.item==='pot'?'pots':'supplies');
  else nursery()
 }else if(a==='trayLocation')setPlaces(v,v==='rack'?b.at:0);
 else if(a==='trayDelta'||a==='trayMax'){
  const max=G.counter(s,x,basket.choice).cap;
  b.qty=a==='trayMax'?max:Math.max(1,Math.min(max,b.qty+Number(v)));
  $('trayQty').value=b.qty;redrawTotal()
 }else if(a==='trayMap')mapPick();
 else if(a==='trayReset'){b.choice=[];mapPick()}
 else if(a==='traySpot'){
  const n=Number(v),j=b.choice.indexOf(n);
  if(j>=0)b.choice.splice(j,1);
  else{if(b.choice.length>=readCart().qty)b.choice.shift();b.choice.push(n)}
  const offset=modal.querySelector('.inside').scrollTop;
  mapPick();modal.querySelector('.inside').scrollTop=offset
 }else if(a==='trayChoose')trayChoose();
 else if(a==='trayToggle'||a==='trayMany'){
  const el=modal.querySelector('[data-a=trayToggle][data-v="'+v+'"]');
  if(a==='trayToggle'){
   const j=b.selected.indexOf(+v);
   if(j>=0)b.selected.splice(j,1);else b.selected.push(+v);
   el.setAttribute('aria-pressed',j<0?'true':'false')
  }else{
   b.selected=+v?b.list.map(p=>p.id):[];
   for(const key of modal.querySelectorAll('[data-a=trayToggle]'))key.setAttribute('aria-pressed',+v?'true':'false')
  }
  const act=modal.querySelector('[data-a=trayReturn]');act.textContent='選好 '+b.selected.length+' 盆';act.disabled=!b.selected.length
 }else if(a==='trayReturn')refreshBasket();
 else return false;
 return true
}
