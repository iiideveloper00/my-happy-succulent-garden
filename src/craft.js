 // Composition, water moss and pickets share an editable preview only.
 // The displayed order is an intent. Positions, membership, inventory and
 // cost are checked against the live garden before they are committed.
 let craft=null,craftFinger=null;
 const plantCount=5;
 const craftEligible=(q,i=-1)=>G.canCraft(s,q)&&(G.dishAt(s,q)<0||G.dishAt(s,q)===i);
 const useZone=q=>q.slot>=0?'第 '+(q.slot%G.N+1)+' 區':'花房';
 const artKey=a=>JSON.stringify(a.tab==='picket'?[a.rail,a.mask]:a.form);
 const activeRow=()=>craft?.form?.rows.find(r=>r[0]===craft.id);
 const tidyList=(list,page)=>list.slice(page*10,page*10+10);
 function craftItem(p,action,on,detail,disabled=false){
  return `<button class="artRow ${on?'chosen':''}" data-a="${action}" data-v="${p.id}" ${disabled?'disabled':''} aria-pressed="${!!on}">
   <i data-portrait="${p.id}"></i><span><b>${pretty(p)}</b><small>${detail}</small></span><strong>${on?'✓':action==='fencePick'?'›':'＋'}</strong></button>`
 }
 function artPage(what,n,count){
  return count<=10?'':`<nav class="artPages">${careButton(what,'‹',n-1,'',n<=0?'disabled':'')}<small>${n+1} / ${Math.ceil(count/10)}</small>${careButton(what,'›',n+1,'',(n+1)*10>=count?'disabled':'')}</nav>`
 }
 function picketList(page=0){
  const all=s.plants.filter(q=>G.canFence(s,q)).sort((a,b)=>Number(b.fence)-Number(a.fence)||a.id-b.id);
  if(!all.length)return open('蓋護欄','<p>先放一盆在桌上，或等移出隔離區再來。</p>'+btn('walkList','回花園小事'));
  const rows=tidyList(all,page).map(q=>craftItem(q,'fencePick',q.fence,useZone(q)+' · '+(q.fence?'已裝好':G.paidFor(q,'pets')?'可免費裝回':'試蓋 '+Wharf.cash(G.safetyKit.pets.cost))));
  open('護欄蓋在哪一盆？',`<section class="artList"><small>${Wharf.cash(s.cash)}　先試擺，確認後才扣款。</small>${rows.join('')}${artPage('fencePage',page,all.length)}${btn('walkList','回花園小事')}</section>`);portraitList()
 }
 function arrangeDesk(tab,index){
  const existing=s.land.map((c,i)=>c.dish?i:-1).filter(i=>i>=0);
  if(index==null&&existing.length){
   const list=existing.map(i=>{
    const d=s.land[i].dish,q=G.by(s,d.rows[0][0]);
    const edit=d.rows.every(([id])=>craftEligible(G.by(s,id),i));
    return `<button class="artRow" data-a="${edit?'dishEdit':'zone'}" data-v="${edit?tab+',':''}${i}"><i data-portrait="${q.id}"></i><span>第 ${i+1} 區 · ${G.dishTones[d.tone]}<small>${d.rows.length} 株 · ${edit?'繼續調整':'先看架上狀態'}</small></span><strong>›</strong></button>`
   });
   return openCraftShelf(tab,list)
  }
  const editing=Number.isInteger(index)&&index>=0,form=editing?structuredClone(s.land[index].dish):null;
  let pool=s.plants.filter(q=>craftEligible(q)).sort((a,b)=>+(a.slot<0)-+(b.slot<0)||a.id-b.id);
  if(!editing&&!pool.length)return open('先找一株多肉','<p>先挑本園或花房裡的健康植株。育苗中、隔離中或已掛售的植株暫時無法組盆。</p>'+btn('shelf','去巡園','all')+btn('walkList','回花園小事'));
  if(editing&&(!form||form.rows.some(([id])=>!craftEligible(G.by(s,id),index))))return showRack(index);
  if(!form&&dest!=null&&s.land[dest])pool=pool.sort((a,b)=>+(b.slot>=0&&b.slot%G.N===dest)-+(a.slot>=0&&a.slot%G.N===dest));
  const d=form||{tone:0,moss:G.bareMoss,rows:G.dishAuto(pool.slice(0,tab==='moss'?1:2).map(q=>q.id))};
  startCraft({tab,form:d,edit:editing,index:editing?index:-1,id:d.rows[0][0],brush:1,top:true,yaw:0})
 }
 function openCraftShelf(tab,list){
  open(walkTitle[tab],`<section class="artList">${btn('dishNew','＋ 開一盆新景',tab)}${list.join('')}${btn('walkList','回花園小事')}</section>`);portraitList()
 }
 function startFence(id){
  const q=G.by(s,id);if(!G.canFence(s,q))return picketList();
  startCraft({tab:'picket',id,rail:q.rail||0,mask:q.fence?31:0,top:false,yaw:-.31})
 }
 function startCraft(data){
  dismiss();stopVoice();clearTimeout(gestureTimer);clearTimeout(flashTimer);$('alert').hidden=true;$('gardenGuide')?.remove();
  s.focus=0;mode='craft';A.classList.add('handDesk');A.classList.remove('workshop','building');
  $('spots').innerHTML=$('message').innerHTML=$('side').innerHTML=$('fx').innerHTML='';
  craft={...data,pad:169,history:[],page:0};craft.before=artKey(craft);
  craft.rig=view.craftStage();drawCraft()
 }
 function endCraft(){
  if(!craft)return;
  craftFinger=null;craft=null;A.classList.remove('handDesk')
 }
 function leaveCraft(){
  if(!craft)return;
  if(artKey(craft)!==craft.before)return open('要收起工作台嗎？',btn('close','繼續調整')+btn('artDiscard','放棄這次調整'));
  home()
 }
 function artUndoPoint(){
  const {form,mask,rail,id}=craft;
  craft.history.push(structuredClone({form,mask,rail,id}));
  if(craft.history.length>24)craft.history.shift()
 }
 function playKey(a,text,v='',icon='',cls='',off=false){
  return `<button class="${cls}" data-a="${a}" data-v="${v}" ${off?'disabled':''}>${icon?Wharf.icon(icon):''}<span>${text}</span></button>`
 }
 function drawCraft(){
  const c=craft;if(!c)return;
  const {tab,id,form:d,rail,mask,brush}=c,barrier=tab==='picket',fibre=tab==='moss';
  const q=G.by(s,id),free=G.paidFor(q,'pets'),n=barrier?mask.toString(2).replaceAll('0','').length:d.rows.length;
  const undo=playKey('artUndo','復原','','reset','',!c.history.length);
  const viewKey=playKey('artAngle',c.top?'側看':'俯看','','turn');
  const finish=barrier?(q.fence?'套用':free?'裝回':'建造'):'放上桌';
  $('top').innerHTML=`<nav class="artHead">${b('artExit','back','離開工作台')}<b>${walkTitle[tab]}</b>${playKey('artShot','拍照','','album')}${playKey('artApply',finish,'','','takeArt')}</nav>`;
  let title,tools;
  if(barrier){
   title=`<span>${pretty(q)}</span><small>${n} / 5　${free?'已持有':Wharf.cash(G.safetyKit.pets.cost)}</small>`;
   tools=playKey('railNext',G.railEdges[Math.floor(rail/3)],'','turn')+playKey('railTint',G.railTones[rail%3],'','color')+
    playKey('railFill',n===5?'重排':'補齊','','palette')+viewKey+undo
  }else if(fibre){
   title=`<span>托盤外圈 · ${[...d.moss].filter(n=>n!=='0').length} / 16</span><small>不影響根部水量</small>`;
   tools=`<div class="mossSwatches">${[[1,'稻金'],[2,'茶褐'],[3,'噴霧'],[0,'夾起']].map(([v,name])=>`<button data-a="fibreKind" data-v="${v}" aria-pressed="${v===brush}">${v===3?Wharf.icon('water'):v===0?Wharf.icon('clear'):`<i class="swatch fibre${v}"></i>`}${name}</button>`).join('')}</div>`
  }else{
   title=`<span>${pretty(q)}</span><small>${n} / 5 株</small>${playKey('dishPick','選植株','','','artAdd')}`;
   tools=playKey('dishTurn','轉這株','','turn')+playKey('dishTint',G.dishTones[d.tone],'','color')+
    playKey('dishAdjust','微調','','move')+viewKey+undo
  }
  const tip=barrier?(n<5?'點白圈插上木條，也能按補齊':'左右滑動，看看護欄'):!c.top?'左右滑動環看 · 俯看可調整':fibre?
   (brush===3?'輕噴已鋪好的水苔':brush===0?'點一下，夾起這一撮':'沿著盆緣輕輕鋪一圈'):'拖動植株，或點一下再點空位';
  const lower=barrier?`${q.fence?playKey('railTake','收起護欄'):playKey('railPickAgain','換一盆')}<small>只保護這盆 · 遊戲阻擋率 ${G.safetyKit.pets.block}%</small>`:
   (fibre?playKey('dishTab','回組盆','dish')+playKey('fibreAll',brush===0?'夾起全部':brush===3?'噴一圈':'鋪一圈')+viewKey+undo:
    playKey('dishTab','＋ 玩水苔','moss')+playKey('dishAuto','重新排列')+playKey('dishCycle','下一株',1,'','',n===1));
  $('tools').innerHTML=`<section class="playTray"><div class="artLine">${title}</div>
   <div class="artKeys">${tools}</div><nav>${lower}</nav></section>`;
  $('message').innerHTML=`<span class="artTip">${tip}</span>`;
  craftPins();sizeArt();updateCraft()
 }
 function updateCraft(){if(craft?.rig)craft.rig.update(s,craft)}
 function sizeArt(){
  if(!craft?.rig)return;
  const base=Math.ceil($('tools').getBoundingClientRect().height);
  A.style.setProperty('--bench-h',base+'px');
  const pad=A.clientHeight<=460&&A.clientWidth>A.clientHeight?-Math.floor(A.clientWidth*.48):base+49;
  if(craft.pad!==pad){craft.pad=pad;updateCraft()}
 }
 function craftPins(){
  const c=craft,spots=$('spots');if(!c)return;
  if(c.tab==='picket'){
   spots.innerHTML=Array.from({length:5},(_,i)=>c.mask&1<<i?'':`<button class="pegPoint" data-a="railPeg" data-v="${i}" aria-label="放第 ${i+1} 片木條">＋</button>`).join('')
  }else if(!c.top)spots.innerHTML='';
  else if(c.tab==='moss'){
   spots.innerHTML=Array.from({length:16},(_,i)=>`<button class="fibrePoint ${+c.form.moss[i]?'covered':''}" data-a="fibreMark" data-v="${i}" aria-label="第 ${i+1} 格水苔"></button>`).join('')
  }else{
   spots.innerHTML=c.form.rows.map(([id],j)=>`<button class="dishPoint ${c.id===id?'picked':''}" data-a="dishMark" data-v="${id}" aria-label="移動第 ${id} 盆" aria-pressed="${c.id===id}"><span>${j+1}</span></button>`).join('')
  }
 }
 function locateCraft(){
  if(!craft?.rig)return;
  const {rig,form:d,rail}=craft;
  for(const el of $('spots').querySelectorAll('[data-v]')){
   const n=+el.dataset.v,r=d?.rows.find(o=>o[0]===n);
   const pt=el.classList.contains('dishPoint')?r&&rig.plant(r[1],r[2]):el.classList.contains('pegPoint')?rig.peg(rail,n):rig.tuft(n);
   if(pt){el.style.left=pt.x+'px';el.style.top=pt.y+'px'}
  }
 }
 function chooseInserts(page=0){
  const c=craft,rows=c.form.rows;c.page=page;
  const pool=s.plants.filter(q=>craftEligible(q,c.edit?c.index:-1));
  const items=tidyList(pool,page).map(q=>{
   const on=rows.some(r=>r[0]===q.id);
   return craftItem(q,'dishChange',on,useZone(q)+(on?' · 已選':''),on?rows.length===1:rows.length>=plantCount)
  });
  open('挑選植株 · '+rows.length+' / 5',`<section class="artList"><div class="artDone">${btn('artBack','回工作台')}</div>${items.join('')}${artPage('dishPick',page,pool.length)}</section>`);
  portraitList()
 }
 function changeInsert(id){
  const c=craft,d=c.form,found=d.rows.find(r=>r[0]===id),q=G.by(s,id);
  if(!craftEligible(q,c.edit?c.index:-1)||found&&d.rows.length===1||!found&&d.rows.length>=plantCount)return;
  artUndoPoint();
  if(found){
   d.rows=d.rows.filter(r=>r!==found);if(c.id===id)c.id=d.rows[0][0]
  }else{
   // Prefer an unused region without disturbing the existing layout.
   const options=[[0,0]];
   for(let k=0;k<20;k++)options.push([Math.round(Math.cos(k*TAU/20)*60),Math.round(Math.sin(k*TAU/20)*60)]);
   const space=options.find(([x,z])=>G.dishClear(d.rows,id,x,z));
   if(space)d.rows.push([id,...space,0]);
   else autoDish([...d.rows.map(a=>a[0]),id]);
   c.id=id
  }
  sound.fx('settle');drawCraft();chooseInserts(c.page)
 }
 function autoDish(ids=craft.form.rows.map(r=>r[0])){
  const rows=craft.form.rows;
  craft.form.rows=G.dishAuto(ids).map(r=>{r[3]=rows.find(o=>o[0]===r[0])?.[3]||0;return r})
 }
 function artAdjust(){
  const c=craft,step=(a,t)=>playKey('dishNudge',t,a);
  open('微調 · '+pretty(G.by(s,c.id)),`<div class="nudgeArt">${step('up','↑')}${step('left','←')}${step('center','置中')}${step('right','→')}${step('down','↓')}</div>${btn('artBack','完成')}`)
 }
 function nudgeDish(dir){
  const r=activeRow(),move={left:[-6,0],right:[6,0],up:[0,-6],down:[0,6],center:[-r[1],-r[2]]}[dir];
  const x=r[1]+move[0],z=r[2]+move[1];
  if(!G.dishClear(craft.form.rows,r[0],x,z))return alertBox('留一些空間給旁邊的葉子');
  artUndoPoint();r[1]=x;r[2]=z;dismiss();drawCraft();sound.fx('settle')
 }
 function dabMoss(i){
  const c=craft,m=c.form.moss,v=Number(m[i]);
  if(c.tab!=='moss'||!Number.isInteger(i)||i<0||i>15)return false;
  const next=c.brush===3?v&&v<3?v+2:v:c.brush;
  if(v===next)return false;
  c.form.moss=m.slice(0,i)+next+m.slice(i+1);return true
 }
 function brushMarks(marks){
  const c=craft;if(c.tab!=='moss')return;
  const before=structuredClone(c.form);let hit=false;
  for(const i of marks)if(dabMoss(i))hit=true;
  if(!hit){if(c.brush===3)alertBox('先鋪一撮乾水苔');return}
  c.history.push({form:before,id:c.id});if(c.history.length>24)c.history.shift();
  sound.fx(c.brush===3?'settle':'weed');drawCraft()
 }
 function railPin(i){
  const c=craft;if(i<0||i>4||c.mask&1<<i)return;
  artUndoPoint();c.mask|=1<<i;sound.fx('settle');D.vibrate(9);drawCraft()
 }

 function deskOptions(){
  const c=craft;
  return s.land.map((cell,i)=>({i,quote:c.edit&&i!==c.index?null:G.dishQuote(s,i,c.form,c.edit)}))
 }
 function dishCheckout(index){
  const c=craft,form=c.form;
  if(c.edit&&artKey(c)===c.before){home();alertBox('組盆仍在原位');return}
  const options=deskOptions(),best=options.filter(item=>item.quote).sort((a,b)=>{
   const score=e=>e.quote.cost*1000-(e.i===index?100:0)-G.zone(s,e.i).length;
   return score(a)-score(b)
  });
  const chosen=options[index]?.quote?options[index]:best[0];
  if(!chosen)return open('沒有合適的架位',`<p>選一區空桌，或把同區的盆都放進組盆。育苗、交易、隔離中的盆要先安置好。</p>${btn('close','繼續調整')}${btn('artDiscard','回花園')}`);
  const {i,quote:q}=chosen;c.index=i;
  const map=c.edit?'':`<details class="dishMap"><summary>換位置</summary><div>${options.map(e=>`<button data-a="artZone" data-v="${e.i}" ${!e.quote?'disabled':''} aria-pressed="${e.i===i}">${e.i+1}</button>`).join('')}</div></details>`;
  const pay=q.cost>s.cash;
  open('放上桌',`<section class="artPay">
   <header>${walkArt('dish')}<div>第 ${i+1} 區 · ${form.rows.length} 株<small>${G.dishTones[form.tone]}外盆 · 各株分開照護</small></div></header>
   ${map}
   <div class="namesLine">${q.ids.map(id=>`<small>${pretty(G.by(s,id))}</small>`).join('')}</div>
   ${q.back.length?`<p>移回花房　${q.back.map(id=>pretty(G.by(s,id))).join('、')}</p>`:''}
   <div class="payLine">${q.cost?'首次開架 '+Wharf.cash(q.cost):'這次免費'}<small>${pay?'還差 '+Wharf.cash(q.cost-s.cash):'剩 '+Wharf.cash(s.cash-q.cost)}</small></div>
   ${playKey('artConfirm',pay?'金幣不足':c.edit?'儲存調整':q.cost?'確認開架並組盆':'確認組盆',i,'','artMain',pay)}${btn('close','回去調整')}</section>`)
 }
 async function saveDish(index){
  const c=craft;if(!modal.open||!modal.querySelector('.artPay')||index!==c.index)return;
  const {tone,moss,rows}=c.form,q=G.dishQuote(s,index,c.form,c.edit);
  if(!q||q.cost>s.cash)return;
  const op={op:'plantDish',page:s.page,index,layout:rows.map(r=>r.join(',')).join('|'),moss,tone,price:q.cost,step:c.edit?'edit':'new',back:q.back.join(',')};
  if(!await request(op))return;
  home();D.vibrate([8,60,10]);sound.fx('unfurl');
  alertBox('第 '+(index+1)+' 區 · '+rows.length+' 株組盆完成')
 }
 function railCheckout(removing=false){
  const c=craft,q=G.by(s,c.id),owned=G.paidFor(q,'pets'),price=owned?0:G.safetyKit.pets.cost;
  if(!removing&&c.mask!==31){alertBox('再補幾片木條，或點「補齊」');return}
  if(!removing&&q.fence&&c.rail===(q.rail||0)){home();alertBox('已裝好這道護欄');return}
  const pay=price>s.cash;
  open(removing?'收起護欄':'蓋好護欄',`<section class="artPay"><header>${walkArt('picket')}<div>${pretty(q)}<small>${removing?'留在這盆的工具裡':G.railTones[c.rail%3]+' · '+G.railEdges[Math.floor(c.rail/3)]}</small></div></header>
    <p>${removing?'收起後暫停防護，之後可免費裝回。':'只保護這盆。遊戲中有 '+G.safetyKit.pets.block+'％ 機會擋住貓狗。'}</p>
    <div class="payLine">${price?'護欄 '+Wharf.cash(price):'這次免費'}<small>${pay?'還差 '+Wharf.cash(price-s.cash):'剩 '+Wharf.cash(s.cash-price)}</small></div>
    ${playKey('railSave',pay?'金幣不足':removing?'確認收起':owned?'裝上護欄':'確認購買並裝上',removing?'remove':'build','','artMain',pay)}
    ${btn('close','繼續調整')}</section>`)
 }
 async function saveRail(step){
  const c=craft,q=G.by(s,c.id);if(!modal.open||!modal.querySelector('.artPay')||!q||step==='build'&&c.mask!==31)return;
  const price=G.paidFor(q,'pets')?0:G.safetyKit.pets.cost;
  if(!await request({op:'setFence',page:s.page,id:q.id,rail:c.rail,step,price}))return;
  home();sound.fx('settle');D.vibrate(12);alertBox(pretty(q)+(step==='remove'?' · 已收起':' · 護欄已裝好'))
 }
 function dishActions(i){
  const d=s.land[i]?.dish;if(!d||!net||mode!=='home')return '';
  return `<div class="craftShortcuts">${careButton('dishEdit',walkArt('dish')+'調整組盆','dish,'+i)}${careButton('dishEdit',walkArt('moss')+'水苔','moss,'+i)}${careButton('dishUnpack',Wharf.icon('move')+'拆開',i)}</div>`
 }
 async function unpackDish(i){
  if(!s.land[i]?.dish||!await request({op:'splitDish',page:s.page,index:i}))return;
  home();alertBox('各盆留在第 '+(i+1)+' 區，照護進度不變')
 }
 function craftAction(a,v){
  if(!net)return false;
  if(a==='fencePick'){startFence(+v);return true}
  if(a==='fencePage'){picketList(+v);return true}
  if(a==='dishNew'){arrangeDesk(v,-1);return true}
  if(a==='dishEdit'){
   const [k,i]=v.split(','),d=s.land[+i]?.dish;
   if(!d||d.rows.some(r=>!craftEligible(G.by(s,r[0]),+i)))alertBox('請先完成這盆的育苗、移出隔離或撤下交易');
   else arrangeDesk(k,+i);
   return true
  }
  if(a==='dishUnpack'){
   open('拆開第 '+(+v+1)+' 區組盆？','<p>各株仍留在這一架，外圈的水苔就會收起。</p>'+btn('close','先保留')+btn('dishSeparate','拆開，保留各株',v));return true
  }
  if(a==='dishSeparate'){unpackDish(+v);return true}
  const c=craft;if(!c||mode!=='craft')return false;
  const num=Number(v),d=c.form;
  if(a==='artExit'||a==='home')leaveCraft();
  else if(a==='artDiscard')home();
  else if(a==='artShot'){
   const shot=view.still();
   if(shot)printFrame(shot,walkTitle[c.tab]+'留影','多肉園-'+walkTitle[c.tab]+'.png');
   else alertBox('暫時無法產生相片')
  }
  else if(a==='artBack'){dismiss();drawCraft()}
  else if(a==='artApply'){if(c.tab==='picket')railCheckout();else dishCheckout(c.index)}
  else if(a==='artZone')dishCheckout(num);
  else if(a==='artConfirm')saveDish(num);
  else if(a==='artUndo'&&c.history.length){
   Object.assign(c,c.history.pop());drawCraft()
  }else if(a==='dishPick')chooseInserts(num||0);
  else if(a==='dishChange')changeInsert(num);
  else if(a==='dishAdjust')artAdjust();
  else if(a==='dishNudge')nudgeDish(v);
  else if(a==='dishCycle'||a==='dishMark'){
   c.id=a==='dishMark'?num:d.rows[(d.rows.findIndex(r=>r[0]===c.id)+1)%d.rows.length][0];drawCraft()
  }else if(a==='dishTurn'){artUndoPoint();const r=activeRow();r[3]=(r[3]+1)%12;drawCraft()}
  else if(a==='dishTint'){artUndoPoint();d.tone=(d.tone+1)%3;drawCraft()}
  else if(a==='dishAuto'){artUndoPoint();autoDish();drawCraft()}
  else if(a==='artAngle'){c.top=!c.top;c.yaw=c.top?0:-.31;drawCraft()}
  else if(a==='dishTab'){c.tab=v;c.top=true;c.yaw=0;drawCraft()}
  else if(a==='fibreKind'){c.brush=num;c.top=true;c.yaw=0;drawCraft()}
  else if(a==='fibreMark')brushMarks([num]);
  else if(a==='fibreAll')brushMarks([...Array(16).keys()]);
  else if(a==='railPeg')railPin(num);
  else if(a==='railTint'||a==='railNext'||a==='railFill'){
   artUndoPoint();
   if(a==='railNext'){c.rail=(c.rail+3)%12;if(c.mask!==31){c.top=true;c.yaw=0}}
   else if(a==='railTint')c.rail=3*Math.floor(c.rail/3)+(c.rail+1)%3;
   else{c.mask=c.mask===31?0:31;sound.fx('settle')}
   drawCraft()
  }else if(a==='railTake')railCheckout(true);
  else if(a==='railSave')saveRail(v);
  else if(a==='railPickAgain'){home();picketList()}
  else return false;
  return true
 }
 function craftDab(pt){
  const c=craft,v=c.rig.floor(pt.x,pt.y);
  if(!v||Math.hypot(v.x,v.z)<83||Math.hypot(v.x,v.z)>144)return;
  const index=(Math.round(Math.atan2(v.x,v.z)*16/TAU)+16)%16;
  if(!craftFinger.marks.has(index)&&dabMoss(index)){
   craftFinger.marks.add(index);updateCraft();
   $('spots').querySelector('[data-v="'+index+'"]')?.classList.toggle('covered',+c.form.moss[index]>0)
  }
 }
 function moveCutout(pt,tap){
  const c=craft,v=c.rig.floor(pt.x,pt.y),f=craftFinger,r=activeRow();
  if(!v||!r)return;
  const x=tap?v.x:f.before.rows[f.index][1]+v.x-f.floor.x;
  const z=tap?v.z:f.before.rows[f.index][2]+v.z-f.floor.z;
  f.invalid=!G.dishClear(c.form.rows,r[0],x,z);
  $('spots').classList.toggle('artOutside',f.invalid);
  if(!f.invalid){r[1]=x;r[2]=z;updateCraft()}
 }
 A.addEventListener('pointerdown',e=>{
  if(!craft||mode!=='craft'||modal.open||busy||!e.isPrimary||e.button!==0||!e.target.closest('#view,#spots'))return;
  const c=craft,pt=coords(e),floor=c.rig.floor(pt.x,pt.y);if(!floor)return;
  const peg=e.target.closest('.pegPoint'),marker=e.target.closest('.dishPoint');
  const index=c.form?c.form.rows.findIndex(row=>row[0]===(marker?+marker.dataset.v:c.id)):-1;
  if(marker)c.id=+marker.dataset.v;
  const type=peg?'peg':!c.top||c.tab==='picket'?'rotate':c.tab==='moss'?'dab':marker?'drag':'touch';
  craftFinger={id:e.pointerId,start:pt,floor,index,type,peg:peg&&+peg.dataset.v,yaw:c.yaw,before:structuredClone(c.form),marks:new Set()};
  if(type==='dab')craftDab(pt);
  if(type==='drag')c.rig.lift(c.id,true);
  A.setPointerCapture(e.pointerId);handledTap=e.target;e.preventDefault()
 });
 A.addEventListener('pointermove',e=>{
  const f=craftFinger,c=craft;if(!c||!f||e.pointerId!==f.id)return;
  const pt=coords(e),dx=pt.x-f.start.x;
  if(!f.drag&&Math.hypot(dx,pt.y-f.start.y)<5)return;
  f.drag=true;
  if(f.type==='rotate'){c.yaw=f.yaw-dx*.013;updateCraft()}
  if(f.type==='dab')craftDab(pt);
  if(f.type==='drag')moveCutout(pt,false)
 });
 function artRelease(e){
  const f=craftFinger,c=craft;if(!c||!f||e.pointerId!==f.id)return;
  const cancel=e.type!=='pointerup',pt=coords(e);
  $('spots').classList.remove('artOutside');
  if(cancel){c.form=f.before;c.yaw=f.yaw}
  else if(f.type==='peg'&&!f.drag)railPin(f.peg);
  else if(f.type==='touch'&&!f.drag)moveCutout(pt,true);
  else if(f.type==='drag'&&f.drag)moveCutout(pt,false);
  $('spots').classList.remove('artOutside');
  if(f.invalid){c.form=f.before;alertBox('這裡放不下，已回到原位')}
  else if(!cancel&&f.type==='dab'&&!f.marks.size&&c.brush===3)alertBox('先鋪乾水苔，再噴霧');
  if(f.type==='drag')c.rig.lift(c.id,false);
  if(!cancel&&JSON.stringify(c.form)!==JSON.stringify(f.before)){
   c.history.push({form:f.before,id:c.id});if(c.history.length>24)c.history.shift();
   sound.fx('settle');D.vibrate(8)
  }
  craftFinger=null;drawCraft()
 }
 window.addEventListener('pointerup',artRelease);window.addEventListener('pointercancel',artRelease);
 if(typeof ResizeObserver!=='undefined'){
  const artFit=new ResizeObserver(sizeArt);artFit.observe($('tools'))
 }
