'use strict';

// A private, single-owner rulebook. Android runs this module in a second,
// network-disabled origin. The visible renderer can send actions only.
function createKeeper(G,notebook){
 const check=(ok,message='這次沒有存入，請重新選擇')=>{
  if(!ok)throw Object.assign(Error(message),{safe:true})
 };
 const randomUUID=()=>crypto.randomUUID();
 const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
 function enroll(db,owner,p,now,how){
  const book=db.registry;
  let u=G.accession(p);
  if(book[u]){
   if(book[u].owner===owner.no&&book[u].pot===p.id){
    check(book[u].used===G.transfers(p)&&book[u].sp===G.species(p),'植株履歷需要核對');
    return
   }
   do{u=id().slice(0,14).toUpperCase()}while(book[u])
  }
  p.origin=u;
  const parent=p.parent&&G.by(owner,p.parent);
  if(parent)p.ancestor=G.accession(parent);
  p.registeredAt??=now;p.homedAt??=now;
  book[u]={u,sp:G.species(p),first:owner.no,owner:owner.no,pot:p.id,ancestor:p.ancestor||'',
   at:now,since:p.since??null,initialAge:G.ageDays(p,now),source:how==='new'?'開園幼苗':p.reason||'新苗',
   legacy:how==='legacy',unknownTransfers:!!p.unknownTransfers,used:G.transfers(p),carried:G.transfers(p),moves:[]}
 }
 function historyMove(db,a,b,p,k,price,now,ref){
  const e=db.registry[G.accession(p)];
  check(e&&e.owner===a.no&&e.pot===p.id,'這盆已經離園');
  e.owner=0;e.pot=0;e.used=G.transfers(p);
  e.moves.push({k,at:now,age:G.ageDays(p,now),from:a.no,to:0,used:e.used,price,grade:G.grade(p),pot:p.id,ref,given:p.given||''})
 }
 function queryBook(db,me,x,now){
 const held=e=>e.first===me.no||e.moves.some(m=>m.to===me.no);
 const sold=e=>e.moves.some(m=>m.from===me.no);
 const summary=e=>({u:e.u,owner:e.owner,sp:e.sp,unknownTransfers:e.unknownTransfers,trades:e.used,at:e.moves.at(-1)?.at??e.at,kind:e.moves.at(-1)?.k||'start'});
 if(x.op==='registry'){
  const page=x.page??0;
  check(Number.isSafeInteger(page)&&page>=0&&page<100000);
  const rows=Object.values(db.registry).filter(e=>held(e)&&(x.all||sold(e))).map(summary)
   .sort((a,b)=>b.at-a.at||b.u.localeCompare(a.u));
  return {registry:{page,all:!!x.all,rows:rows.slice(page*10,page*10+10),total:rows.length}}
 }
 if(x.op==='lineage'){
  check(G.sealOK(x.seal));
  const tree=notebook.family(G,db,me,db.registry[x.seal]);
  check(tree,'只提供自己持有過的親株和子代');return {tree}
 }
 if(x.op==='trail'){
  check(G.sealOK(x.seal));

  const e=db.registry[x.seal],p=e&&G.by(me,e.pot);
  check(e&&held(e),'找不到這株的足跡');
  return {trail:{...e,age:p?G.ageDays(p,now):e.moves.at(-1)?.age,own:!!p}}
 }
 return {}
}
 const layoutFields={
  pot:['index'],equip:['id','index'],paint:['id'],build:['index','kind'],roof:[],
  move:['id','to'],adjust:['id','action'],shelve:['id'],display:['id'],expand:['index'],visitGarden:['index']
 };
 function arrange(me,p,x,now){
  const owned=plant=>plant&&plant.dipAt==null&&!plant.park&&!plant.offer&&!plant.exam?.isolate&&me.invite?.id!==plant.id;
  if(layoutFields[x.op].includes('id'))check(owned(p),'請確認位置，先完成泡盆或隔離');
  if(layoutFields[x.op].includes('index'))check(Number.isSafeInteger(x.index));
  switch(x.op){
   case 'pot':return G.trade(me,'buy',x.index,now);
   case 'equip':return G.equip(me,p,x.index);
   case 'paint':if(p.style)return false;p.paint=(p.paint+1)%6;return true;
   case 'build':{
    if(x.index>=G.N||!Object.hasOwn(G.construction,x.kind))return false;
    if(G.zone(me,x.index).some(q=>!owned(q)))return false;
    return G.construct(me,x.index,x.kind)
   }
   case 'roof':me.roof=(me.roof+1)%4;return true;
   case 'move':{
    if(!Number.isSafeInteger(x.to)||x.to>=G.N*G.Zone||p.slot===x.to)return false;
    const other=G.at(me,x.to);
    return (!other||owned(other))&&G.move(me,p.id,x.to,now)
   }
   case 'adjust':{
    // Apply only bounded directional presses to a single owned pot, in order.
    // Never trust a client-supplied final position or an arbitrary operation.
    if(p.slot<0||typeof x.action!=='string'||x.action.length>111)return false;
    const steps=x.action.split(',');
    if(steps.length>16||steps.some(dir=>!['up','down','left','right','turn','center'].includes(dir)))return false;
    for(const dir of steps)G.adjust(p,dir);
    return true
   }
   case 'shelve':if(p.slot<0)return false;delete p.display;p.slot=-1;return true;
   case 'display':if(p.slot<0||G.zone(me,p.slot%G.N).length!==1||!p.display&&!G.large(p,now))return false;
    p.display=!p.display;return true;
   case 'expand':return G.trade(me,'expand',x.index,now);
   case 'visitGarden':if(me.plants.some(q=>q.dipAt!=null)||x.index>me.fields.length||x.index===me.page)return false;
    G.visit(me,x.index);return true;
   default:return false
  }
 }

 // Only the rulebook may price, buy or reuse a rack's equipment. The
 // renderer describes controls, never a complete plan, kit mask or cash delta.
 function weatherAction(me,x,t){
  check(me.solo&&x.page===me.page,'請回到原來的花園');
  const pot=G.by(me,x.id),i=x.index;
  const onRack=q=>q&&q.slot>=0&&!q.park&&q.dipAt==null&&!q.floodDue;
  function available(n){
   const cell=me.land[n];
   return Number.isSafeInteger(n)&&n>=0&&n<G.N&&cell&&!cell.decor&&G.zone(me,n).every(onRack)
  }
  if(x.op==='rackPlan'){
   check(available(i)&&typeof x.settings==='string'&&/^\d,\d,\d{1,2},\d{1,2},\d{1,2}$/.test(x.settings));
   const [place,lamp,start,hours,bits]=x.settings.split(',').map(Number);
   const o={place,lamp,start,hours,shade:!!(bits&1),cover:!!(bits&2),air:!!(bits&4),tie:!!(bits&8)};
   check(bits<16&&G.planValid(o)&&(!G.indoor(o)||!o.cover&&!o.tie));
   check(G.estimate(me.land[i],o).cost===x.price,'設備價格變了，請重新確認');
   return G.install(me,i,o,t)
  }
  if(x.op==='hireBed')return available(i)&&G.hireBed(me,i,x.price);
  if(x.op==='potWeather'){
   if(!onRack(pot))return false;
   if(x.action==='secure')return G.secure(me,pot);
   if(x.action==='inside'||x.action==='outside')return G.rescuePot(me,pot,x.action==='inside',t);
   if(x.action!=='rain'||pot.site||pot.exam?.isolate)return false;
   if(pot.rescued&&!G.rescuePot(me,pot,false,t))return false;
   if(!G.raining(me,pot,t)||!pot.rainId||pot.rainChoice===pot.rainId)return false;
   pot.rainChoice=pot.rainId;pot.log.push('留在原架接雨水，記得先看盆底');return true
  }
  if(x.op==='rackWeather'){
   if(!available(i))return false;
   if(x.action==='secure'){
    let changed=false;for(const q of G.zone(me,i))if(G.secure(me,q))changed=true;
    return changed
   }
   return ['inside','outside'].includes(x.action)&&G.shelterArea(me,i,x.action==='inside',t)
  }
  if(x.op!=='shelter'||!['inside','outside'].includes(x.action))return false;
  const inward=x.action==='inside';let changed=false;
  for(let j=0;j<me.land.length;j++){
   if(!G.exposed(me.land[j]?.plan))continue;
   check(available(j),'先提起泡盆、倒掉積水，再搬整座花園');
   if(G.shelterArea(me,j,inward,t))changed=true
  }
  if(!inward)for(const q of me.plants)if(onRack(q)&&q.rescued&&G.rescuePot(me,q,false,t))changed=true;
  return changed
 }
 const climateFields={
  rackPlan:['page','index','settings','price'],hireBed:['page','index','price'],
  potWeather:['page','id','action'],rackWeather:['page','index','action'],shelter:['page','action']
 };
 const fields={
  ...climateFields,
  ...layoutFields,join:['returning','checkReceipt'],careKit:['id','action','price'],registry:['page','all'],lineage:['seal'],trail:['seal'],retire:['id'],rename:['id','name','seal'],
  study:['id','kind'],claim:['category','index','day'],wholesale:['id','price','seal'],
  setFence:['page','id','rail','step','price'],plantDish:['page','index','step','layout','tone','moss','price','back'],splitDish:['page','index'],
  handWeed:['id','index','step'],buySun:['qty','price'],useSun:['id','key','due','price'],
  orderBatch:['item','page','kind','index','qty','layout','to','ids','seats','price'],
  kit:[],supply:['index'],purchase:['kind','index','to'],act:['id','action']
 };
 function validateCommand(x){
  check(x&&typeof x.op==='string'&&Object.hasOwn(fields,x.op));
  const allowed=fields[x.op];
  check(Object.keys(x).every(k=>['op','rev','room','receipt'].includes(k)||allowed.includes(k)));
  check(x.room===undefined||x.room==='LOCAL');
  check(x.op==='join'&&x.rev===undefined||Number.isSafeInteger(x.rev)&&x.rev>=0);
  if(x.returning!==undefined)check(x.returning===1);
    for(const k of allowed){
   const value=x[k];
   if(value===undefined)continue;
   check(typeof value==='string'&&value.length<820||Number.isSafeInteger(value)&&value>=0||typeof value==='boolean'&&k==='all','請求格式不正確')
  }

  for(const name of ['receipt','checkReceipt'])if(x[name]!==undefined)check(typeof x[name]==='string'&&/^[a-f0-9]{32}$/.test(x[name]));
    for(const k of ['price','index','day','tier','visitor','owner','close','previous','page','no','id','to']){
   if(x[k]!==undefined)check(Number.isSafeInteger(x[k])&&x[k]>=0,'請求數字有誤')
  }


  if(x.op==='orderBatch'){
   check(['ready','plant','pot','supply','kit'].includes(x.item)&&Number.isSafeInteger(x.qty)&&x.qty>0);
   check(x.item==='plant'?Number.isSafeInteger(x.kind)&&x.kind>=0:x.kind===undefined);
   check(x.item==='ready'?typeof x.ids==='string':x.ids===undefined);
   if(x.item==='ready'||x.item==='plant'){
    check(['rack','house','table'].includes(x.layout)&&Number.isSafeInteger(x.to)&&x.to<G.N*G.Zone);
    check(x.layout==='house'?x.seats===undefined&&x.to===0:typeof x.seats==='string')
   }else check(x.layout===undefined&&x.to===undefined&&x.seats===undefined)
  }
 }
 function create(now){
  const me=G.openGarden(now);Object.assign(me,{no:1,rev:0,solo:true,history:[],pals:[],askFrom:[],sentTo:[],roomOnly:true});
  const db={format:2,account:id(),registry:{},me,orders:{},step:0,audit:{spent:0,rewards:{}}};
  for(const p of me.plants)enroll(db,me,p,now,'new');
  return db
 }
 // Separate from the short visible ledger. Reconcile the initial stake, every
 // earned award, the plant registry, platform receipts and cumulative debits.
 // Keep a versioned schedule when tuning a future season's reward values.
 function reconcile(db){
  const {audit,me}=db;
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  check(audit&&valid(audit.spent)&&audit.rewards&&db.orders);
  const book=G.missionPage(me,me.savedAt);
  check(book);
  let expected=150-audit.spent;
  const first=G.civilDay(me.epoch),last=G.civilDay(me.savedAt);
  for(const [key,amount] of Object.entries(audit.rewards)){
   const parts=/^(check|daily|narrative|shelf|weed)\/(0|[1-9]\d{0,2})\/(0|[1-9]\d{0,7})$/.exec(key);
   check(parts&&valid(amount)&&amount>0);
   const [,kind,slot,stamp]=parts,i=Number(slot),day=Number(stamp);
   check(['narrative','shelf'].includes(kind)?day===0:day>=first&&day<=last);
   if(kind==='check'&&day===last)check(book.signed);
   if(kind==='weed')check(me.handBed&&day<=me.handBed.day&&(day<me.handBed.day||!me.handBed.pot));
   if(kind==='weed'||kind==='check')check(i===0&&amount===(kind==='weed'?25:5));
   else{
    const task=book[kind][i];
    check(task?.prize?.[0]==='cash'&&task.prize[1]===amount);
    if(!day||day===last)check(task.paid&&task.done)
   }
   expected+=amount
  }
  for(const [id,amount] of Object.entries(db.orders)){
   check(/^[a-f0-9]{64}$/.test(id)&&valid(amount)&&amount>0&&amount<=10000);
   expected+=amount
  }
  const sold=new Set(me.sold);
  check(sold.size===me.sold.length);
  const rows=Object.entries(db.registry),refs=new Set();
  check(rows.length===sold.size+me.plants.length);
  for(const [id,row] of rows){
   check(G.sealOK(id)&&id===row.u&&row.first===1&&valid(row.sp)&&G.flora[row.sp]&&
    row.at>=me.epoch&&row.at<=me.savedAt&&Array.isArray(row.moves)&&row.moves.length<=1);
   if(!row.moves.length){check(row.owner===1);continue}
   const sale=row.moves[0];
   check(row.owner===0&&row.pot===0&&sale.from===1&&sale.to===0&&sold.delete(sale.pot));
   check(sale.at>=row.at&&sale.at<=me.savedAt&&typeof sale.ref==='string'&&!refs.has(sale.ref));
   refs.add(sale.ref);
   // After propagation the spent rosette can leave the garden as an
   // empty pot. It has a history, but earns no wholesale proceeds.
   if(sale.k==='retire'){check(sale.price===0);continue}
   check(sale.k==='wholesale'&&valid(sale.grade)&&sale.grade<G.fixedPrices.length&&sale.price===G.fixedPrices[sale.grade]);
   expected+=sale.price
  }
  check(db.step>=Number(db.step>0)+me.sold.length+Object.keys(db.orders).length+Object.keys(audit.rewards).length);
  check(!sold.size&&valid(expected)&&expected===me.cash,'收支無法核對，已保留上次存檔')
 }
 function validate(db){
  const me=db?.me;
  check(db?.format===2&&/^[a-f0-9]{64}$/.test(db.account)&&Number.isSafeInteger(db.step)&&db.step>=0&&
   me?.solo===true&&me.no===1&&me.roomOnly===true&&!me.practice&&me.plants.length>0&&
   Number.isSafeInteger(me.cash)&&me.cash>=0&&me.cash<100000000&&
   Number.isSafeInteger(me.rev)&&me.rev===db.step&&G.valid(me),'存檔無法核對，已保留原檔');
  for(const p of me.plants){
   const row=db.registry[G.accession(p)];
   check(!p.offer&&row?.owner===1&&row.pot===p.id&&row.used===G.transfers(p)&&row.sp===G.species(p),'植株編號需要核對')
  }
  reconcile(db);
  return true
 }
 // Called exclusively by the native receipt handler after purchase verification.
 // There is deliberately no corresponding action in the UI allowlist.
 function credit(db,proof,now){
  validate(db);
  check(proof&&proof.account===db.account&&/^[a-f0-9]{64}$/.test(proof.id)&&
   Number.isSafeInteger(proof.amount)&&proof.amount>0&&proof.amount<=10000);
  const me=db.me;
  if(db.orders[proof.id]){check(db.orders[proof.id]===proof.amount);return false}
  check(me.cash+proof.amount<100000000);
  db.orders[proof.id]=proof.amount;
  G.account(me,'咖啡 · 爆擊獎勵',proof.amount);
  db.thanks={id:proof.id.slice(0,24),coins:proof.amount};
  me.rev++;me.savedAt=Math.max(now,me.savedAt||0);db.step++;
  validate(db);return true
 }
 // The caller supplies a private copy. On any failure discard it in full.
 function apply(db,x,at){
  validateCommand(x);
  const fresh=!db;
  check(Number.isSafeInteger(at)&&at>0);
  if(fresh){check(x.op==='join'&&!x.returning,'原存檔無法開啟，已停止建立新園');db=create(at)}
  else validate(db);
  const me=db.me,now=Math.max(at,me.savedAt||0);
  const readOnly=['registry','trail','lineage'].includes(x.op);
  let changed=fresh,prize;
  const repeated=x.receipt&&x.receipt===db.last?.receipt;
  if(repeated)check(db.last.text===JSON.stringify(x));
  if(x.op!=='join'&&!repeated)check(x.rev===me.rev,'這座花園剛剛有更新，請重新開啟');
  const prior=me.cash;
  const before=fresh?new Map():notebook.snapshot(G,me);
  G.stockroom(me);G.record(me);
  const pendingLift=x.op==='act'&&x.action==='irrigate:basin:out'&&G.by(me,x.id)?.liftAt;
  if(G.sync(me,now))changed=true;
  if(x.op!=='join'&&!readOnly&&!repeated){
  let p=G.by(me,x.id);
  if(Object.hasOwn(layoutFields,x.op)){
    check(arrange(me,p,x,now),'位置、金幣或庫存有變動，請重新核對')
   }else if(Object.hasOwn(climateFields,x.op)){
    check(weatherAction(me,x,now),'架區或盆況有變，請再確認餘額、泡盆和積水')
   }else if(x.op==='retire'){
   check(me.plants.length>1&&G.retire(me,p,now),'須先完成分盆並解除珍藏');
   historyMove(db,me,null,p,'retire',0,now,randomUUID())
  }else if(x.op==='rename'){
   check(G.rename(me,x.id,x.name,x.seal),'請用 12 字以內的名字');
  }else if(x.op==='study'){
   check(G.study(me,x.kind,x.id,now),'找不到這盆或圖鑑');
  }else if(x.op==='claim'){
   prize=G.claim(me,x.category,x.index,x.day,now);
   check(prize,'請看看任務進度或花房空位');
  }else if(x.op==='wholesale'){
   check(p,'這盆已離園');const coins=G.fixedQuote(p);
   check(coins&&coins===x.price&&G.accession(p)===x.seal&&G.trade(me,'sell',x.id,now),'請重新看回收價，確認可交易並留一盆在家');
   const ref=randomUUID();
   historyMove(db,me,null,p,'wholesale',coins,now,ref);

   me.history=['賣回商店 · '+G.profile(p).name+' 🪙 '+coins,...me.history].slice(0,10);

  }else if(x.op==='kit'){   check(G.potKit(me),'餘額或資材空間不足');
  }else if(x.op==='supply'){
   check(G.supply(me,x.index),'餘額不足或資材庫已滿');
  }else if(x.op==='setFence'){
   check(G.setFence(me,x),'已裝過這款護欄或盆況有變，請重新核對')
  }else if(x.op==='plantDish'){
   check(G.plantDish(me,x,now),'架位、植株或組盆內容已改變，這次沒有扣款')
  }else if(x.op==='splitDish'){
   check(G.splitDish(me,x),'請先檢查組盆狀態')
  }else if(x.op==='handWeed'){
   check(G.handWeed(me,x,now),'這株草的狀況有變，請先重新確認')
  }else if(x.op==='buySun'){
   check(G.stockSun(me,x.qty,x.price),'金幣或庫存有變，這次沒有購買')
  }else if(x.op==='useSun'){
   check(G.useSun(me,x,now),'這段等待已結束或盆況有變，沒有扣除加速器或金幣')
  }else if(x.op==='orderBatch'){
   check(G.orderBatch(me,x,now),'金額、架位或植株已改變，請重新選擇。這筆沒有扣款。');
  }else if(x.op==='purchase'){
   check(x.to===undefined||x.to<G.N*G.Zone);
    check(G.purchase(me,x.kind,x.index,x.to??-1,now),'餘額或花房容量不足');
  }else if(x.op==='careKit'){
   const quote=G.missingMix(me,p,x.action);
   check(quote&&p&&!p.offer&&quote.cost===x.price&&quote.cost>0&&quote.left>=0,'請重新確認缺少的材料和金幣');
   for(const [index,count] of quote.buy.entries())if(count)check(count===1&&G.supply(me,index),'資材空間不足');
   check(G.timed(me,p,x.action,now),'植株狀態已改變，這次沒有扣款');
   p.log=p.log.slice(-12)
  }else if(x.op==='act'){
   const lifted=pendingLift&&pendingLift===me.lastLift?.at&&p?.id===me.lastLift.id&&p.dipAt==null;
   check(p&&!p.offer&&typeof x.action==='string'&&(lifted||G.timed(me,p,x.action,now)),'這盆的狀態變了，請再看看生長階段');
   p.log=p.log.slice(-12);

   }else check(false);
   if(x.receipt)db.last={receipt:x.receipt,text:JSON.stringify(x)};
   changed=true
  }
  for(const p of me.plants)enroll(db,me,p,now,'birth');
  if(G.syncDishes(me))changed=true;
  const delta=me.cash-prior;
  if(delta<0)db.audit.spent-=delta;
  if(delta>0&&x.op!=='wholesale'){
   check(x.op==='claim'||x.op==='handWeed');
   const kind=x.op==='claim'?x.category:'weed';
   const day=['narrative','shelf'].includes(kind)?0:G.civilDay(now);
   const key=kind+'/'+(kind==='weed'?0:x.index)+'/'+day;
   check(!db.audit.rewards[key]);
   db.audit.rewards[key]=delta
  }
  if(changed){
   notebook.record(G,me,before,x,now);
   me.rev++;me.savedAt=now;db.step++
  }
  G.record(me);validate(db);
  const extra=queryBook(db,me,x,now);
  return {db,changed,data:{...extra,prize,now,epoch:me.epoch,me,room:'LOCAL',
   confirmed:!!(x.receipt||x.checkReceipt&&x.checkReceipt===db.last?.receipt),
   play:{account:db.account,thanks:db.thanks}}}
 }
 function validateTransfer(db){
  function checkTree(node,depth=0){
   check(depth<=64);
   if(node&&typeof node==='object'){
    for(const key of Object.keys(node)){
     check(!['__proto__','constructor','prototype'].includes(key)&&!/[<>"'&]/.test(key));
     checkTree(node[key],depth+1)
    }
   }else if(typeof node==='string')check(!/[<>"'\u0000]/.test(node));
  }
  const {last,...body}=db;
  checkTree(body);validate(db);
  if(last){
   check(typeof last.text==='string'&&last.text.length<=12000);
   const action=JSON.parse(last.text);validateCommand(action);
   check(action.receipt===last.receipt&&Object.keys(last).length===2)
  }
  check(db.me.rev===db.step&&db.step>0&&db.orders&&!Array.isArray(db.orders)&&
   Object.keys(db.orders).every(k=>/^[a-f0-9]{64}$/.test(k)&&Number.isSafeInteger(db.orders[k])&&db.orders[k]>=1&&db.orders[k]<=10000));
  return true
 }
 return {apply,validate,credit,validateTransfer}
}
module.exports={createKeeper};
