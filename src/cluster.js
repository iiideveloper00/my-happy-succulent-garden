 function startCluster(){
  const p=current();if(!G.clusterable(p))return;
  if(G.space(s)<1)return alertBox('先在花房留一個空位');
  dismiss();stopVoice();clearTimeout(gestureTimer);
  picking={type:'cluster',ids:[],limit:Math.min(p.heads-1,G.space(s))};
  $('fx').innerHTML=$('side').innerHTML='';
  $('top').innerHTML=b('abortPart','back','取消')+'<div class="title partTitle">🪴 挑側芽</div>'+careButton('voice','💬','','','aria-label="聽提示"')+b('sound',sound.prefs.on?'sound':'mute','開關聲音');
  drawCluster();voice(false,'cluster')
 }
 function headLocate(){
  if(picking?.type!=='cluster')return;
  for(const el of $('spots').querySelectorAll('[data-a="head"]')){
   const m=view.headPoint(current(),+el.dataset.v);
   el.style.left=Math.max(24,Math.min(A.clientWidth-24,m.x))+'px';
   el.style.top=Math.max(90,Math.min(A.clientHeight-158,m.y))+'px'
  }
 }
 function toggleHead(k){
  if(picking?.type!=='cluster'||!G.heads(current()).includes(k))return;
  const idx=picking.ids.indexOf(k);
  if(idx>=0)picking.ids.splice(idx,1);
  else if(picking.ids.length===picking.limit)return alertBox('母盆至少留一頭，也要有空位');
  else picking.ids.push(k);
  drawCluster()
 }
 function drawCluster(){
  const p=current(),chosen=picking.ids;
  const all=G.heads(p),n=chosen.length;
  view.observe({...p,guard:false,phase:'idle',picking:'cluster',selectedHeads:chosen,bloom:null});
  $('spots').innerHTML=all.map(k=>careButton('head',`<span>${chosen.includes(k)?'✓':k+1}</span>`,k,'headTarget '+(chosen.includes(k)?'marked':''),`aria-pressed="${chosen.includes(k)}" aria-label="選取第 ${k+1} 頭"`)).join('');
  $('message').innerHTML=`<div class="bubble partTip"><span>🪴 × ${p.heads-n}　→　🌱 × ${n}<br><small class="txt">點芽選取 · 每頭另算發根機會</small></span></div>`;
  $('tools').innerHTML=`<div class="bar headBar">${careButton('abortPart','🪴 <span class="txt">不分</span>')}${careButton('manyHeads',n?'↶ <span class="txt">重選</span>':'🌱 <span class="txt">留一頭</span>')}${careButton('commitHeads','✓ <span class="txt">分出</span> ×'+n,'','bright',n?'':'disabled')}</div>`;
  headLocate()
 }
 function clusterActions(a,v){
  if(a==='pickHeads')startCluster();
  else if(a==='head')toggleHead(+v);
  else if(a==='manyHeads'&&picking?.type==='cluster'){
   picking.ids=picking.ids.length?[]:G.heads(current()).slice(1,picking.limit+1);drawCluster()
  }else if(a==='commitHeads'&&picking?.type==='cluster'&&picking.ids.length){
   act('branches:'+picking.ids.join(','))
  }else if(a==='kit')buyKit();
  else if(a==='clusterReset'&&clusterDemo)open('重設新手村的群生盆？',btn('clusterRestart','重新開始')+btn('close','取消'));
  else if(a==='clusterRestart'&&clusterDemo){localStorage.removeItem(saveKey);location.reload()}
  else return false;
  return true
 }
 async function buyKit(){
  const id=s.focus;
  if(net?!await request({op:'kit'}):!G.potKit(s))return;
  s.focus=id;sound.fx('settle');
  if(current())work();else home();
  alertBox('🪴 分盆小包到貨 · 盆、土、顆粒各 1')
 }