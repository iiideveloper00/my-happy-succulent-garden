// Direct room invitations, never shared outside the room by the game.
 const guestMode={watch:'👒 代顧一次',help:'🧺 幫忙整理',prank:'🙃 把盆擺歪'};
 const guestExplain={watch:'下一次碰落時幫忙撿一片，並整理盆邊。志工代顧不收費。',help:'幫忙撿回一片落葉、扶正、趕鳥或拔一株草。',prank:'這盆會歪一邊，主人可立即擺回。不會掉葉、失去物品或停止生長。'};
 function guestBoard(){
  if(!net)return;
  const outgoing=s.invite,receive=net.invitations||[],available=(isHall()?allPals().length:net.count-1)>0&&!outgoing;
  const entries=receive.map((v,i)=>btn('guestRead',`${guestMode[v.kind]}<small>玩家 ${v.owner} · ${G.flora[v.sp].name} #${v.id}</small>`,i)).join('');
  open('🤝 鄰居拜訪',`<div class="guestIntro">
   <p>你是玩家 ${s.no}，房內共 ${net.count} 人。主人指定對象和一盆植物，收到邀請的一方可以接受或婉拒。</p>
   ${outgoing?`<div class="guestTicket">🎟️ 已邀請玩家 ${outgoing.visitor}<br>${guestMode[outgoing.kind]} · #${outgoing.id}<br><small>剩 ${remaining(outgoing.until)}</small>${btn('guestWithdraw','收回邀請')}</div>`:''}
   ${isHall()?btn('pals','👥 好友清單'):''}
   ${available?btn('guestChoose','＋ 邀一位鄰居'):net.count===1?'<p>等親友加入同一個房間後，按更新就能邀請。</p>':''}
   ${entries?'<h3>收到的邀請</h3>'+entries:'<p>目前沒有待回覆的邀請。</p>'}
   ${btn('guestRefresh','↻ 更新拜訪')}${btn('guestBack',isHall()?'回好友頁':'🤝 回市集')}
   <small>一張邀請限用一次，一個遊戲日後失效。只有被指定的人看得到這張邀請。</small></div>`)
 }
 function guestChoose(){
  open('選一位親友',`<div class="fallenGrid">${Array.from({length:net.count},(_,k)=>k+1).filter(no=>no!==s.no&&(!isHall()||allPals().includes(no))).map(no=>`<button class="looseCard" data-a="guestPlants" data-v="${no}">🏡 <b>玩家 ${no}</b></button>`).join('')}</div>${btn('guestBoard','↩ 拜訪')}`)
 }
 function guestPlants(no){
  const options=s.plants.filter(p=>Object.keys(guestMode).some(k=>G.friendAllowed(p,k)));
  const cards=options.map(p=>`<button class="visitRow" data-a="guestKind" data-v="${no},${p.id}"><b>🪴</b><span>${tag(p)}<small>${Object.keys(guestMode).filter(k=>G.friendAllowed(p,k)).map(k=>guestMode[k].split(' ')[1]).join(' · ')}</small></span><i>›</i></button>`).join('');
  open('邀玩家 '+no+' 到哪一盆？',`<div class="visitStack">${cards||'<p>先完成照護或解除珍藏，再邀朋友。</p>'}</div>${btn('guestChoose','↩ 改選其他人')}`)
 }
 function guestKind(v){
  const [no,id]=v.split(',').map(Number),p=G.by(s,id);if(!p)return guestBoard();
  const buttons=Object.keys(guestMode).filter(k=>G.friendAllowed(p,k)).map(k=>btn('guestAsk',guestMode[k],v+','+k)).join('');
  open('拜訪 '+tag(p),`<p>這次只允許玩家 ${no} 做一件事。</p>${buttons}${btn('guestPlants','↩ 換一盆',no)}`)
 }
 async function guestDo(op,value=''){
  if(busy||!net)return;
  const focus=s.focus;
  let command={op};
  if(op==='invite'){
   const [to,id,kind]=value.split(',');
   Object.assign(command,{visitor:+to,id:+id,kind})
  }else if(op==='withdraw')command.token=s.invite?.token;
  else if(op==='pass'||op==='visit'){
   const v=net.invitations?.[+value];if(!v)return guestBoard();
   const {owner,id,token,kind}=v;Object.assign(command,{owner,id,token,kind})
  }
  if(!await request(command))return;
  s.focus=focus;
  if(current())work();else home();
  guestBoard()
 }
 function guestActions(a,v){
  if(!net)return false;
  if(a==='guestBoard')guestBoard();
  else if(a==='guestChoose')guestChoose();
  else if(a==='guestPlants')guestPlants(+v);
  else if(a==='guestKind')guestKind(v);
  else if(a==='guestAsk'){
   const [no,id,k]=v.split(','),p=G.by(s,+id);if(!p)return false;
   open(guestMode[k],`<p>邀請玩家 ${no} 到 ${tag(p)}。</p><p>${guestExplain[k]}</p>${btn('guestIssue','🎟️ 發給玩家 '+no,v)}${btn('guestBoard','先不要')}`)
  }
  else if(a==='guestIssue')guestDo('invite',v);
  else if(a==='guestRead'){
   const row=net.invitations[+v];if(!row)return false;
   open(guestMode[row.kind],`<p>玩家 ${row.owner} 邀你來看 ${G.flora[row.sp].name} #${row.id}。</p><p>${guestExplain[row.kind]}</p><p>邀請剩 ${remaining(row.until)}</p>${btn('guestAccept','接受 · '+guestMode[row.kind],v)}${btn('guestPass','婉拒',v)}${btn('guestBoard','稍後再看')}`)
  }
  else if(a==='guestAccept')guestDo('visit',v);
  else if(a==='guestPass')guestDo('pass',v);
  else if(a==='guestWithdraw')guestDo('withdraw');
  else if(a==='guestRefresh')guestDo('join');
  else if(a==='guestBack')board();
  else return false;
  return true
 }