const rooms=require('../lib/rooms.js').createRooms(require('@vercel/blob')),G=require('../lib/model.js'),{createHash,randomUUID,randomBytes}=require('node:crypto');
const keepers=require('../lib/keepers.js'),notebook=require('../lib/notebook.js'),play=require('../lib/play.js').service;
const check=(ok,msg='請重新整理市集')=>{if(!ok)throw Object.assign(new Error(msg),{safe:true})};
const free=G.listable;
const hall='PUBLIC';
const active=(db,entry)=>Object.values(db.members).find(m=>m.no===entry.owner)?.plants.find(p=>G.accession(p)===entry.u);
// A plant has one durable id, unlike the local pot number, and one current owner.
// Only committed moves enter this register. No player identities, account keys, room
// credentials, arbitrary text or revision tokens are included in the receipt.
function enroll(db,owner,p,now,how){
 const book=db.registry;
 let u=G.accession(p);
 if(book[u]){
  // A saved plant is checked by both its owner and its current pot. A newly
  // issued collision is given a fresh identifier, never attached to another plant.
  if(book[u].owner===owner.no&&book[u].pot===p.id){
   check(book[u].used===G.transfers(p)&&book[u].sp===G.species(p),'這株的流向需要核對');
   return false
  }
  check(!p.trades&&!p.offer&&how!=='existing','植株編號需重新核對');
  do{u=randomBytes(7).toString('hex').toUpperCase()}while(book[u])
 }
 p.origin=u;
 const parent=p.parent&&G.by(owner,p.parent);
 if(parent)p.ancestor=G.accession(parent);
 const legacy=how==='existing';
 if(legacy&&p.reason==='玩家交易'){
  // The preceding release did not keep an authoritative counter. Do not turn
  // an unknown transaction history into a fresh allowance.
  p.unknownTransfers=true;delete p.offer
 }
 if(!legacy){p.registeredAt=now;p.homedAt=now}
 book[u]={u,sp:G.species(p),first:owner.no,owner:owner.no,pot:p.id,ancestor:p.ancestor||'',
  at:now,since:p.since??null,initialAge:G.ageDays(p,now),source:legacy?'舊版登錄':how==='new'&&!p.parent?(owner.firstSpecies!==undefined?'開園幼苗':'開園贈株'):p.reason,
  legacy,missCount:G.misses(p),unknownTransfers:!!p.unknownTransfers,used:G.transfers(p),carried:G.transfers(p),moves:[]};
 return true
}
function historyMove(db,a,b,p,k,price,now,ref,peer=''){
 const e=db.registry[G.accession(p)],paid=k!=='retire';
 check(e&&e.owner===a.no&&e.pot===p.id&&e.used+(k==='wholesale'?1:0)===G.transfers(p),'請重新核對持有人');
 if(paid){
  check(!e.unknownTransfers&&e.used<G.maxTransfers,'每株限交易三次');
  p.trades=++e.used
 }
 e.owner=b?.no||0;e.pot=b?.serial||0;
 e.moves.push({k,at:now,age:G.ageDays(p,now),from:a.no,to:e.owner,used:e.used,price,ref,peer,given:p.given||'',missed:G.misses(p)});
 if(b)p.homedAt=now;
 return e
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
  const e=db.registry[x.seal],p=e&&active(db,e);
  const lot=db.auctions[x.seal];
  check(e&&(held(e)||p?.offer||lot),'限本房持有過的植株或目前公開上架的植株');
  const {pot,...trail}=e;
  // The previous owner may follow the transfers, never the new owner's private garden.
  return {trail:{...trail,age:lot?G.ageDays(lot.item,now):p?G.ageDays(p,now):e.moves.at(-1)?.age,auction:lot?G.auction(lot,now):null,listed:!!p?.offer,own:e.owner===me.no}}
 }
 return {}
}
function transfer(a,b,p){
 p.origin=G.accession(p);
 a.sold??=[];a.sold.push(p.id);a.plants.splice(a.plants.indexOf(p),1);
 delete p.park;delete p.display;delete p.offer;p.id=b.serial++;p.parent=0;p.offspring=[];for(const r of p.growNotes||[])r.foreign=true;p.reason='玩家交易';p.dx=p.dz=0;
 p.slot=b.land.findIndex((_,i)=>G.empty(b,i));b.plants.push(p);
}
// A room visit is a one-use invitation from the target plant's owner to a specific
// numbered member. Ordinary room membership never grants write access to someone else's plants.
const permitted=(owner,now)=>{
 const v=owner.invite;
 return !!(v&&v.until>now&&G.friendAllowed(G.by(owner,v.id),v.kind))
};
function publicPlant(p){
 const fields=['id','kind','size','heads','gene','offer','look','paint','cut','sp','origin','ink','given','ancestor','trades','missCount','unknownTransfers','cutHeight','cutNodes','stemNodes','cutRise','cutStem','carryGrowth','originalFlush','crownFrom','morph','ivory','whiteSize','headOrder','offsetWait','branchFrom','bloom','blush','bractTaken','spentStem','since','pot','style','missing','level','stripped','guard','stretch','scar','flush','juvenile','burnt','mix','shell'];
 const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>obj[k]!==undefined).map(k=>[k,obj[k]]));
 const result=pick(p,fields),source=p.cutRise&&G.inCrown(p.level)&&G.latestCut(p)?.after?.source;
 const parts=['kind','sp','size','heads','look','ink','style','paint','pot','flush','juvenile','stretch','blush','scar','missing','burnt','morph','gene','headOrder','growing','cutStem','carryGrowth','originalFlush','stemNodes','crownFrom','motherSlice','fixedCollar'];
 if(source)result.baseSource=pick(source,parts);
 if(p.wood)result.wood={height:p.wood.height,nodes:p.wood.nodes,layers:p.wood.layers.map(row=>({at:row.at,tags:row.tags,plant:pick(row.plant,parts)}))};
 if(G.regrowth(p))result.closedCrown=true;
 return result
}
function auctionReport(db,me,now){
 const lots=Object.values(db.auctions);
 const rows=lots.map(r=>({...G.auction(r,now),u:r.u,from:r.from,at:r.at,coins:r.coins,high:r.high||0,item:publicPlant(r.item)}));
 return rows.sort((a,b)=>a.close-b.close||a.u.localeCompare(b.u))
}
const inbox=(m,text)=>{m.history=[text,...m.history].slice(0,10)};
function settleLots(db,all,now){
 let changed=false;
 for(const [seal,r] of Object.entries(db.auctions)){
  const status=G.auction(r,now);
  if(!status.done)continue;
  const e=db.registry[seal],a=all.find(m=>m.no===r.from);
  check(e&&!e.owner&&a&&e.used===G.transfers(r.item));
  const info={k:status.won?'award':'destroy',from:0,to:r.high||0,price:r.bid||0,ref:r.ref,
   age:G.ageDays(r.item,status.close),at:status.close,used:e.used,missed:status.missed};
  const name=G.profile(r.item).name+' · '+G.hallmark(r.item);
  if(status.won){
   const b=all.find(m=>m.no===r.high);check(b);
   const p=G.awardLot(b,r);check(p);
   e.owner=b.no;e.pot=p.id;
   inbox(b,'得標入園 · '+name+' 🪙 '+r.bid);b.rev++;
   if(a!==b)inbox(a,'已由玩家 '+b.no+' 得標 · '+name)
  }else inbox(a,'流拍五次，已永久銷毀 · '+name);
  e.missCount=status.missed;e.moves.push(info);a.rev++;
  delete db.auctions[seal];changed=true
 }
 return changed
}
function placeBid(db,me,all,x,now){
 const lot=G.sealOK(x.seal)&&db.auctions[x.seal];
 check(lot&&G.canBid(lot,now,x.price,x.close,x.previous),'拍賣輪次或最高價已有變動，請重新確認');
 check(lot.high!==me.no,'你已是最高出價者');
 check(G.reserveBid(me,x.price),'遊戲幣或花房空位不足');
 if(lot.high){
  const old=all.find(m=>m.no===lot.high);
  check(old&&G.releaseBid(old,lot.bid,true));
  inbox(old,'已被超價 · '+G.hallmark(lot.item)+' 退回 🪙 '+lot.bid);old.rev++
 }
 lot.high=me.no;lot.bid=x.price;lot.close=x.close;
 inbox(me,'競拍預扣 · '+G.hallmark(lot.item)+' 🪙 '+x.price)
}
function friendChange(me,other,action){
 check(other&&other!==me,'找不到這位玩家');
 const member=(a,b)=>a.pals.includes(b.no);
 const pending=(a,b)=>a.sentTo.includes(b.no)&&b.askFrom.includes(a.no);
 const remove=(a,k,id)=>{a[k]=a[k].filter(n=>n!==id)};
 const cancel=(a,b)=>{remove(a,'sentTo',b.no);remove(b,'askFrom',a.no)};
 if(action==='add'){
  check(!member(me,other)&&!pending(me,other)&&!pending(other,me),'請先處理原有好友邀請');
  me.sentTo.push(other.no);other.askFrom.push(me.no)
 }else if(['accept','decline'].includes(action)){
  check(pending(other,me),'好友邀請已結束');
  cancel(other,me);
  if(action==='accept'){me.pals.push(other.no);other.pals.push(me.no)}
 }else if(action==='cancel'){
  check(pending(me,other),'好友邀請已結束');cancel(me,other)
 }else if(action==='remove'){
  check(member(me,other)&&member(other,me),'好友關係已變更');
  remove(me,'pals',other.no);remove(other,'pals',me.no);
  if(me.invite?.visitor===other.no)delete me.invite;
  if(other.invite?.visitor===me.no)delete other.invite
 }else check(false);
 other.rev++
}
function transaction(db,key,x){
 let me=db.members[key],changed=false,prize;
 const fresh=!me,now=Date.now(),readOnly=['registry','trail','lineage'].includes(x.op);
 if(!me){
  check(x.op==='join'&&Object.keys(db.members).length<(db.room===hall?80:32),'房間已滿或身分已變更');
  me=db.members[key]=G.openGarden(now,Object.values(db.members));me.rev=0;me.history=[];me.no=Object.keys(db.members).length;changed=true;
 }
 // The public player market is closed. Release only this owner's old
 // reservations on their next sync. No sale, balance or lineage change.
 if(db.room===hall){
  check(!['list','take','cancel'].includes(x.op),'自由市場尚未開放，敬請期待');
  let returned=0;
  for(const p of me.plants)if(p.offer){delete p.offer;returned++}
  if(returned){me.history=['自由市場暫停 · 已收回 '+returned+' 盆',...me.history].slice(0,10);changed=true}
 }
 const all=Object.values(db.members);
 db.registry??={};db.auctions??={};
 for(const member of all){
  member.pals??=[];member.sentTo??=[];member.askFrom??=[];
  member.roomOnly=true;G.stockroom(member);G.record(member);
  for(const p of member.plants)if(enroll(db,member,p,now,fresh&&member===me?'new':'existing'))changed=true
 }
 if(me.gardenSeed===undefined){me.gardenSeed=G.gardenDesign(me).n;changed=true}
 if(!db.epoch){db.epoch=now;changed=true}
 for(const member of all)member.epoch=db.epoch;
 if(x.op!=='join')check(x.rev===me.rev,'花園已有更新，請重新整理');
 const before=fresh?new Map():notebook.snapshot(G,me);
 const pendingLift=x.op==='act'&&x.action==='irrigate:basin:out'&&G.by(me,x.id)?.liftAt;
 if(settleLots(db,all,now))changed=true;
 if(G.sync(me,now))changed=true;
 if(me.invite&&!permitted(me,now)){delete me.invite;changed=true}
 if(x.op!=='join'&&!readOnly){
  let p=G.by(me,x.id);
  if(Object.hasOwn(layoutFields,x.op)){
    check(arrange(me,p,x,now),'位置、金幣或庫存有變動，請重新核對')
   }else if(x.op==='retire'){
   check(G.retire(me,p,now),'須先完成分盆並解除珍藏');
   historyMove(db,me,null,p,'retire',0,now,randomUUID())
  }else if(x.op==='rename'){
   check(G.rename(me,x.id,x.name,x.seal),'請先撤架，再用 12 字以內的名字');
  }else if(x.op==='study'){
   check(G.study(me,x.kind,x.id,now),'找不到這盆或圖鑑');
  }else if(x.op==='claim'){
   prize=G.claim(me,x.category,x.index,x.day,now);
   check(prize,'請核對日期、獎勵狀態與花房空間');
  }else if(x.op==='wholesale'){
   const coins=G.quote(p,now);
   check(coins&&coins===x.price&&G.accession(p)===x.seal&&G.trade(me,'sell',x.id,now),'請重新看回收價，確認可交易並留一盆在家');
   const ref=randomUUID(),u=G.accession(p);
   check(!db.auctions[u]);historyMove(db,me,null,p,'wholesale',coins,now,ref);
   db.auctions[u]={u,from:me.no,item:p,coins,at:now,ref,missCount:G.misses(p)};
   me.history=['批發回收 · '+G.profile(p).name+' 🪙 '+coins,...me.history].slice(0,10);

  }else if(x.op==='bid'){
   placeBid(db,me,all,x,now)
  }else if(x.op==='friend'){
   friendChange(me,all.find(a=>a.no===x.no),x.action)
  }else if(x.op==='kit'){
   check(G.potKit(me),'餘額或資材空間不足');
  }else if(x.op==='supply'){
   check(G.supply(me,x.index),'餘額不足或資材庫已滿');
  }else if(x.op==='setFence'){
   check(G.setFence(me,x),'已裝過這款護欄或盆況有變，請重新核對')
  }else if(x.op==='plantDish'){
   check(G.plantDish(me,x,now),'架位、植株或組盆內容已改變，這次沒有扣款')
  }else if(x.op==='splitDish'){
   check(G.splitDish(me,x),'請先收回上架或借出的植株')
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
   check(p&&!p.offer&&typeof x.action==='string'&&(lifted||G.timed(me,p,x.action,now)),'無法操作，請先撤架或檢查生長階段');
   p.log=p.log.slice(-12);
  }else if(x.op==='invite'){
   check(!me.invite&&G.friendAllowed(p,x.kind),'請先確認這盆可以接待，再檢查有沒有尚未結束的邀請');
   check(Number.isInteger(x.visitor)&&x.visitor!==me.no&&all.some(a=>a.no===x.visitor),'請指定房間裡的另一名玩家');
   if(db.room===hall)check(me.pals.includes(x.visitor),'請先互加好友');
   me.invite={visitor:x.visitor,id:p.id,kind:x.kind,token:randomUUID(),until:now+8640000};
  }else if(x.op==='withdraw'){
   check(me.invite&&x.token===me.invite.token,'邀請已結束');delete me.invite;
  }else if(x.op==='visit'||x.op==='pass'){
   const owner=all.find(u=>u.invite&&u.invite.visitor===me.no&&u.invite.token===x.token);
   check(owner&&owner!==me&&permitted(owner,now),'這張邀請不適用或已過期');
   const v=owner.invite;
   check(x.kind===v.kind&&x.id===v.id&&owner.no===x.owner,'請重新確認邀請內容');
   if(x.op==='visit'){
    G.sync(owner,now);
    const target=G.by(owner,v.id);
    check(G.friendAction(owner,target,v.kind,now),'這盆狀態已改變，請主人重新邀請');
    target.log=target.log.slice(-12);
    const label=({help:'幫忙整理',watch:'代顧一次',prank:'把盆擺歪'})[v.kind]+' · '+G.profile(target).name+' #'+target.id;
    me.history=['到玩家 '+owner.no+' 家 '+label,...me.history].slice(0,10);
    owner.history=['玩家 '+me.no+' 來訪 '+label,...owner.history].slice(0,10)
   }
   delete owner.invite;owner.rev++;
  }else if(x.op==='list'){
   check(free(p)&&p.id!==me.firstPot&&me.plants.length>1&&me.invite?.id!==p.id,'請留一盆，先完成照護並收回這盆的拜訪邀請');
   check(Number.isSafeInteger(x.price)&&x.price>=1&&x.price<=9999||x.price===0&&Number.isInteger(x.kind)&&G.flora[x.kind]&&[0,1,2,3].includes(x.tier));
   check(me.plants.some(q=>q!==p&&!q.offer),'至少留一盆在家');
   p.offer={token:randomUUID(),price:x.price,kind:x.price?0:x.kind,tier:x.price?0:x.tier};
  }else if(x.op==='cancel'){
   check(p?.offer&&p.offer.token===x.token);delete p.offer;
  }else if(x.op==='take'){
   check(typeof x.token==='string');
   const owner=all.find(a=>a.plants.some(q=>q.offer?.token===x.token));
   check(owner&&owner!==me,'已成交或已撤架');
   const item=owner.plants.find(q=>q.offer?.token===x.token),o=item.offer;
   check(free({...item,offer:null}),'請攤主撤架，先檢查這一盆');
   let msg=G.profile(item).name;
   const ref=randomUUID();
   if(o.price){
    check(me.cash>=o.price&&G.space(me)>0&&owner.cash+o.price<100000000,'餘額或空位不足');
    historyMove(db,owner,me,item,'sale',o.price,now,ref);
    G.account(me,'市集買入 · '+msg,-o.price,me.serial);
    G.account(owner,'市集售出 · '+msg,o.price,item.id);
    msg+=' 🪙 '+o.price;
   }else{
    check(free(p)&&me.invite?.id!==p.id&&G.species(p)===o.kind&&(p.gene?.tier||0)>=o.tier,'交換條件不符');
    msg+=' ⇄ '+G.profile(p).name;
    historyMove(db,me,owner,p,'swap',0,now,ref,G.accession(item));
    historyMove(db,owner,me,item,'swap',0,now,ref,G.accession(p));
    transfer(me,owner,p);
   }
   transfer(owner,me,item);
   if(!o.price&&p.slot<0)p.slot=owner.land.findIndex((_,i)=>G.empty(owner,i));
   for(const a of [me,owner]){a.history.unshift((a===me?'收到':'送出')+' '+msg);a.history.length=Math.min(10,a.history.length)}
   G.marketCredit(owner,now);G.marketCredit(me,now);G.syncDishes(owner);G.record(owner);owner.rev++;
  }else check(false);
  changed=true;
 }
 if(me.invite&&!permitted(me,now)){delete me.invite;changed=true}
 for(const p of me.plants)if(enroll(db,me,p,now,'birth'))changed=true;
 if(G.syncDishes(me))changed=true;
 if(changed){notebook.record(G,me,before,x,now);me.rev++}
 G.record(me);
 const offers=db.room===hall?[]:all.flatMap(a=>a.plants.filter(p=>p.offer).map(p=>{
  const history=db.registry[G.accession(p)]?.moves||[];
  const prices=history.filter(e=>['award','sale'].includes(e.k)&&e.price>0).slice(-3).map(({k,price,at})=>({k,price,at}));
  return {...publicPlant(p),no:a.no,prices}
 }));
 const invitations=all.filter(a=>a.invite?.visitor===me.no&&permitted(a,now)).map(a=>{
  const {visitor,...invitation}=a.invite;
  return {...invitation,owner:a.no,sp:G.species(G.by(a,invitation.id))}
 });
 const extra=queryBook(db,me,x,now);
 return {changed,data:{...extra,prize,lots:auctionReport(db,me,now),now,epoch:db.epoch,me,offers,invitations,count:all.length,room:db.room}};
}
 // Authoritative game state lives in the room. Commands can name an intended
 // action but cannot submit a garden, a balance, a clock, a roll or new items.
 // Only a specific command can change a fixture, a position or a paid item.
 // Derive every charge, open position and item count from this player's saved garden.
 const layoutFields={
  pot:['index'],equip:['id','index'],paint:['id'],build:['index','kind'],roof:[],
  move:['id','to'],adjust:['id','action'],shelve:['id'],display:['id'],expand:['index'],visitGarden:['index']
 };
 function arrange(me,p,x,now){
  const owned=plant=>plant&&plant.dipAt==null&&!plant.park&&!plant.offer&&!plant.exam?.isolate&&me.invite?.id!==plant.id;
  if(layoutFields[x.op].includes('id'))check(owned(p),'請確認位置，並先撤架或收回好友邀請');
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
 const fields={
  ...layoutFields,session:['legacy'],join:['checkReceipt','returning'],peek:[],checkGarden:[],issueCode:[],revokeCode:[],unbindKey:[],recover:['code'],
  keyBegin:['kind'],bindKey:['stamp','nonce','proof'],useKey:['stamp','nonce','proof'],careKit:['id','action','price'],registry:['page','all'],lineage:['seal'],trail:['seal'],retire:['id'],rename:['id','name','seal'],
  study:['id','kind'],claim:['category','index','day'],wholesale:['id','price','seal'],bid:['seal','price','close','previous'],
  setFence:['page','id','rail','step','price'],plantDish:['page','index','step','layout','tone','moss','price','back'],splitDish:['page','index'],
  handWeed:['id','index','step'],buySun:['qty','price'],useSun:['id','key','due','price'],
  orderBatch:['item','page','kind','index','qty','layout','to','ids','seats','price'],
  friend:['no','action'],kit:[],supply:['index'],purchase:['kind','index','to'],act:['id','action'],
  invite:['id','kind','visitor'],withdraw:['token'],visit:['owner','id','kind','token'],pass:['owner','id','kind','token'],
  list:['id','price','kind','tier'],cancel:['id','token'],take:['id','token']
 };
 function command(x){
  if(x?.op==='playPurchase'){
   check(x.room===hall&&Object.keys(x).length===3&&typeof x.token==='string'&&/^[!-~]{12,2048}$/.test(x.token),'請從正式園核對 Google Play 訂單');
   return x
  }
  const proof=['bindKey','useKey'].includes(x?.op);
  check(x&&typeof x==='object'&&!Array.isArray(x)&&JSON.stringify(x).length<(proof?24000:x?.op==='orderBatch'?1800:900)&&typeof x.op==='string'&&Object.hasOwn(fields,x.op),'請重新整理遊戲後再試');
  const allowed=fields[x.op];
  for(const id of [x.receipt,x.checkReceipt])if(id!==undefined)check(typeof id==='string'&&/^[a-f0-9]{32}$/.test(id));
  if(x.receipt!==undefined)check(!['join','peek','checkGarden','session','keyBegin','bindKey','issueCode','revokeCode','unbindKey','useKey','recover','registry','trail','lineage'].includes(x.op));
  check(Object.keys(x).every(k=>k==='op'||x.op!=='session'&&(k==='room'||k==='rev'||k==='receipt')||allowed.includes(k)),'請求包含遊戲不接受的欄位，請重新整理');
  for(const k of allowed){
   const value=x[k];
   if(value===undefined)continue;
   check(typeof value==='string'&&value.length<(proof&&k==='proof'?23000:820)||Number.isSafeInteger(value)&&value>=0||typeof value==='boolean'&&k==='all','請求格式不正確')
  }
  if(!['session','join'].includes(x.op)){
   check(typeof x.room==='string'&&x.room.length>0,'請指定園區');
   if(!['recover','useKey','peek','checkGarden'].includes(x.op)&&!(x.op==='keyBegin'&&x.kind==='return'))check(Number.isSafeInteger(x.rev)&&x.rev>=0,'請由連線花園重新整理')
  }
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
  if(x.op==='purchase'||x.op==='list'&&x.kind!==undefined)check(Number.isSafeInteger(x.kind)&&x.kind>=0);
  if(x.op==='supply'||x.op==='purchase')check(Number.isSafeInteger(x.index));
  return x
 }
 const sessionName='__Host-yaya-island';
 const digest=value=>createHash('sha256').update(value).digest('hex');
 function readSession(req){
  const names=(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(sessionName+'='));
  if(!names.length)return null;
  const value=names[0].slice(sessionName.length+1);
  check(names.length===1&&/^[a-f0-9]{64}(?:\.[a-f0-9]{64})?$/.test(value),'瀏覽器身分異常，請用原來的瀏覽器');
  const [id,legacy]=value.split('.');
  return {id,legacy}
 }
 function openSession(req,res,x){
  const previous=readSession(req);
  check(x.legacy===undefined||typeof x.legacy==='string'&&/^[a-f0-9]{64}$/.test(x.legacy));
  // One credential per browser, reused across rooms. Never disclose it in the response JSON.
  // A second opaque component lets legacy owners claim their old rooms one by one.
  const {id,legacy}=previous||{id:randomBytes(32).toString('hex'),legacy:x.legacy};
  const value=id+(legacy?'.'+legacy:'');
  res.setHeader('Set-Cookie',sessionName+'='+value+'; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict');
  return res.status(200).json({ready:true,migrating:!!legacy&&legacy===x.legacy})
 }
 function validatePlayer(player){
  check(G.valid(player)&&player.roomOnly===true&&!player.practice&&Number.isSafeInteger(player.cash)&&player.cash>=0&&player.cash<100000000,'花園資料未通過核對，這次操作未寫入')
 }
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 try{
  check(req.method==='POST'&&req.headers['content-type']==='application/json'&&req.headers.origin==='https://'+req.headers.host);
  const x=command(req.body);
  check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin');
  if(x.op==='session')return openSession(req,res,x);
  const session=readSession(req);
  check(session,'需要這個網站的 Cookie 才能辨識連線花園。請允許 Cookie 後重整再試。');
  const room=x.room||randomBytes(5).toString('hex').toUpperCase();
  check(typeof room==='string'&&(room===hall||/^[A-F0-9]{10}$/.test(room)),'房號格式不正確');
  if(room===hall)check(!['list','take','cancel'].includes(x.op),'自由市場尚未開放，敬請期待');
  const key=digest('browser-v2:'+room+':'+session.id),began=Date.now();
  if(x.op==='playPurchase'){
   const data=await play.settle({rooms,key,token:x.token,validate:validatePlayer,model:G,now:Date.now});
   return res.status(200).json(data)
  }
  for(let i=0;i<4;i++){
   const warm=!i&&x.room&&rooms.propose(room,key,x,began);
   const {version,db:old}=warm||(x.room?await rooms.read(room,Date.now()):{version:0,db:null});
   check(old||!x.room||room===hall&&!version,'找不到房間');
   const db=old||{room,members:{}},loaded=Date.now();
   let migrated=false;
   if(x.op==='checkGarden')return res.status(200).json({joined:!!db.members[key]});
   if(x.op==='peek'){
    check(room!==hall&&old,'找不到房間');
    return res.status(200).json({room,count:Object.keys(db.members).length,joined:!!db.members[key]})
   }
   if(db.retiredSessions?.[key]&&!['recover','useKey','keyBegin'].includes(x.op))check(false,'花園已轉往其他裝置，請用該裝置或通行密鑰接回。');
   if(session.legacy&&x.op==='join'&&!db.members[key]){
    const oldKey=digest(room+session.legacy);
    if(db.members[oldKey]){
     db.members[key]=db.members[oldKey];delete db.members[oldKey];migrated=true;
     (db.claimed??={})[oldKey]=true
    }else check(!db.claimed?.[oldKey],'舊身分已接回，請使用原先接回花園的瀏覽器')
   }
   if(x.op==='join'&&x.returning)check(db.members[key],'這裡曾有進度，請回首頁使用「接回花園」，不會覆蓋原園。');
   const revisions=new Map(Object.values(db.members).map(member=>[member,member.rev]));
   let changed,data;
   const now=Date.now();
   if(x.op==='keyBegin'){
    ({changed,data}=await keepers.begin(db,key,x,req.headers.origin,now))
   }else{
    const moving=x.op==='recover'||x.op==='useKey',settings=['issueCode','revokeCode','bindKey','unbindKey'].includes(x.op);
    if(moving)await keepers.recover(db,key,x,req.headers.origin,now);
    const extra=settings?await keepers.manage(db,key,x,req.headers.origin,now):{};
    if(settings)db.members[key].rev++;
    const me=db.members[key],seen=db.receipts?.[me?.no]||[];
    const receipt=x.receipt&&seen.find(e=>e.id===x.receipt);
    if(receipt)check(receipt.digest===digest(JSON.stringify(x)),'請核對操作編號，未再次扣款');
    ({changed,data}=transaction(db,key,settings||moving||receipt?{op:'join',room}:x));
    if(x.receipt&&!receipt){
     const rows=(db.receipts??={})[data.me.no]??=[];
     rows.push({id:x.receipt,digest:digest(JSON.stringify(x)),at:now});
     if(rows.length>20)rows.shift();changed=true
    }
    if(x.checkReceipt)data.confirmed=seen.some(e=>e.id===x.checkReceipt);
    if(x.receipt)data.confirmed=true;
    if(settings||moving||changed||migrated)data.me.savedAt=now;
    changed ||= settings||moving;
    Object.assign(data,extra,{protection:keepers.status(db,data.me.no,now)});
    if(moving)data.recovered=true;
    if(room===hall){
     const details=play.profile(db,data.me);
     if(details.view)data.play=details.view;
     changed ||= details.changed
    }
   }
   const calculated=Date.now();
   if(warm&&!changed&&!migrated)continue;
   if(changed||migrated){
    for(const member of Object.values(db.members))if(member===data.me||member.rev!==revisions.get(member)){
     if(member.rev!==revisions.get(member))member.savedAt=now;
     validatePlayer(member)
    }
    try{await rooms.commit(room,version,db,Date.now())}
    catch(e){if(i<3)continue;throw e}
   }
   res.setHeader('Server-Timing','lookup;dur='+(loaded-began)+', garden;dur='+(calculated-loaded)+', save;dur='+(Date.now()-calculated)+', '+(warm?'optimistic':'verified'));
   return res.status(200).json(data)
  }
  check(false,'交易忙碌，請重新整理')
 }catch(e){if(!e.safe)console.error(e.constructor.name);res.status(e.safe?409:503).json({error:e.safe?e.message:'連線暫時失敗，請重新整理'})}
}
