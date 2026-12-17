 // A pot number belongs to one garden, a plant code follows an individual.
 const safeName=p=>G.cleanName(p?.given)||'';
 function nickname(q){
  if(!q)return '';
  if(q.given!==undefined)return safeName(q);
  try{return G.cleanName(localStorage.getItem(privateKey(q)))||''}catch{return ''}
 }
 const pretty=q=>nickname(q)||tag(q);
 const fullName=q=>nickname(q)?nickname(q)+' · '+tag(q):tag(q);
 function namePlate(p,tab='inspect'){
  const n=nickname(p);
  if(p.offer)return '<div class="nameLine"><strong>'+fullName(p)+'</strong><small>撤架後能改名</small></div>';
  return `<button class="nameLine" data-a="nameCard" data-v="${p.id},${tab}"><span>${n?`<strong>${n}</strong><small>${tag(p)}</small>`:`<strong>${tag(p)}</strong>`}</span><b>✎ ${n?'改名':'取名'}</b></button>`
 }
 function nameField(p,tab){
  if(p.offer)return '';
  return `<div class="tagForm"><label for="nick">這株的名字 <small>至多 12 字</small></label>
   <div class="data"><input id="nick" autocomplete="off" aria-label="這株的名字" placeholder="取個名字" value="${nickname(p)}" maxlength="24" enterkeyhint="done">${btn('rename','存名字',p.id+','+tab)}</div>
   <p class="tagHelp" role="status">${net?'名字會隨植株轉手，也會出現在攤位和圖卡。請避開個人資料。':'名字會存進這株的履歷和分享圖卡。'}${nickname(p)?'清空再儲存，可恢復品種名。':''}</p></div>`
 }
 function editName(id,tab){
  const p=G.by(s,id);if(!p||p.offer)return;
  open('為這株取名',`<div class="tagHero"><img src="${view.portrait(p)}" alt=""><div><strong>${tag(p)}</strong><code>${G.hallmark(p)}</code></div></div>`+nameField(p,tab));
  const input=$('nick');input.focus();input.select()
 }
 async function nameCommit(id,tab){
  const p=G.by(s,id),input=$('nick');
  if(!p||!input||p.offer)return;
  const name=G.cleanName(input.value);
  if(name===null){
   modal.querySelector('.tagHelp').textContent='請用 1 至 12 個中文字、英文字母、數字或小圖案。清空可移除名字。';
   input.setAttribute('aria-invalid','true');input.focus();return
  }
  const seal=G.accession(p),focus=s.focus;
  if(net){
   if(!await request({op:'rename',id,name,seal}))return;
   s.focus=focus
  }else{
   if(!G.rename(s,id,name,seal))return;
   save()
  }
  if(mode==='home'||mode==='bench')header();
  if(mode==='home')populateSpots();
  if(tab==='welcome'){home();showGuide()}
  else if(tab==='passport')passport(id);
  else if(tab==='studio'){dismiss();if(mode==='bench')work()}
  else sheet(id,tab==='story'?'story':'inspect');
  if(!modal.open)alertBox(name?'現在叫 '+name:'恢復品種名')
 }
 modal.addEventListener('input',e=>{
  if(e.target.id==='nick'&&e.target.hasAttribute('aria-invalid')){
   e.target.removeAttribute('aria-invalid');
   modal.querySelector('.tagHelp').textContent=net?'名字會隨植株轉手，請避開個人資料。':'名字會存進這株的履歷和分享圖卡。'
  }
 });
 modal.addEventListener('keydown',e=>{
  if(e.target.id==='nick'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();modal.querySelector('[data-a="rename"]')?.click()}
 });
 function ageText(p,t=now()){
  if(!Number.isSafeInteger(p?.since))return '未記錄';
  const days=G.ageDays(p,t);
  if(days)return days+' 天';
  const h=Math.floor(Math.max(0,t-p.since)/360000);
  return h?h+' 小時':'未滿 1 小時'
 }
 function timeAt(t){return t?new Date(t+28800000).toISOString().slice(0,16).replace('T',' '):'未記錄'}
 function ageBadge(p){
  if(practice)return '';
  const t=now(),base=p.homedAt||p.registeredAt;
  const arrived=base?'在本園 '+ageText({since:base},t):'入園日未記錄';
  return `<div class="ageLine"><strong>生長 ${ageText(p,t)}</strong><small>${arrived} · 遊戲時間</small></div>`
 }
 const quotaText=p=>p.unknownTransfers?'舊交易次數待核對':`交易 ${G.transfers(p)}／${G.maxTransfers} 次 · ${G.remaining(p)?'剩 '+G.remaining(p)+' 次':'留園珍藏'}`;
 function historyChip(p,tab='inspect'){
  if(practice)return '';
  return ageBadge(p)+`<button class="tradeChip" data-a="trail" data-v="${G.accession(p)},${tab}"><span><strong>${quotaText(p)}</strong><small>累計流拍 ${G.misses(p)}／5 · 查流向及親株</small></span><b aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=G.transfers(p)?'stamped':''}">${n<=G.transfers(p)?'✓':n}</i>`).join('')} ›</b></button>`
 }
