 // One tab per actual tray. The first six finished batches are retained on their parent.
 const trayTitles={head:'側芽',offset:'帶根分株',leaf:'葉插',base:'母樁下葉',bract:'花梗苞片'};
 function slipRows(p){
  const partner=G.partner(p);
  const active=[p,...(partner?[partner]:[]),...(p.pending||[])].map((q,tray)=>({r:q.slip,phase:q.phase,due:q.due,tray})).filter(z=>z.r);
  return active.concat((p.growNotes||[]).map(r=>({r,phase:'done'})))
 }
 function slipLink(p){
  return p?.slip||p?.growNotes?.length||G.partner(p)?.slip||p?.pending?.some(row=>row.slip)?btn('growBook','📒 育苗紀錄',p.id):''
 }
 function slipText(r){
  const left=r.ids.length-G.lostBases(r),all=r.ids.length;
  if(r.kind==='offset')return r.lost.length?'分株未適應':r.planted.length?'已分盆':'分株適應中';
  if(r.kind==='head')return r.tested?'發根 '+left+' / '+all:'分出 '+all+' 頭';
  if(r.kind==='bract')return r.lost.length?'苞片沒發根':r.planted.length?'已分盆':r.tested?'苞片已發根':'苞片育苗中';
  if(G.checkedBases(r))return (r.planted.length?'已成苗 ':r.tested?'可繼續 ':'帶芽點 ')+left+' / '+all;
  return (r.tested?'發根 ':'完整 ')+left+' / '+all
 }
 function slipReason(r){
  const parts=[];
  if(r.noBud?.length)parts.push(r.noBud.length+' 片沒帶到可長芽的組織，沒有放入育苗盤。');
  if(r.rootOnly?.length)parts.push(r.rootOnly.length+' 片曾長根，這輪沒有長出芽，不能分盆。');
  if(r.broken.length)parts.push('有 '+r.broken.length+' 片葉基破損，取下時就沒進盤。母株仍會保留缺口。');
  if(r.lost.length){
   if(r.kind==='offset')parts.push('帶根側芽分離後沒適應。這次已用掉一份盆材。讓母株再健康生長兩輪，才有下一個分株機會。');
   else if(r.kind==='head')parts.push('有 '+r.lost.length+' 頭在盤上沒長根。分開的每一頭分別判定，留在母樁的側芽可以繼續長。');
   else if(r.kind==='bract')parts.push('苞片沒有發根。這支花梗已取過一次，母株仍可繼續養。');
   else parts.push('有 '+r.lost.length+' 片葉基完整，但在發根階段沒長出根。可以先照顧留下的葉片。');
   parts.push('這是本局的機率結果，沒有其他病因線索。')
  }
  return parts.join('')
 }
 function slipIcon(r,id,state){
  const head=['head','offset'].includes(r.kind),thin=r.thin.includes(id);
  const failed=state==='broken'||state==='lost',rooted=state==='rooted'||state==='bud'||state==='planted';
  const inside=head?Array.from({length:7},(_,i)=>`<ellipse cx="24" cy="11" rx="6" ry="10" transform="rotate(${i*360/7} 24 20)" fill="${i%2?'#86cc9c':'#b5d680'}" stroke="#377460" stroke-width="1.2"/>`).join('')+`<circle cx="24" cy="20" r="5.8" fill="#dfec9b" stroke="#3c745b"/>`:
  `<g transform="rotate(30,24,21) translate(${thin?5:0} 0) scale(${thin?.8:1} 1)"><path d="M24 2Q0 12 17 33${state==='broken'?'L20 29 24 32 26 27 31 33':'Q24 44 31 33'}Q48 12 24 2Z" fill="${failed?'#d1cb99':'#89cda1'}" stroke="#416952" stroke-width="1.7"/><path d="M24 7Q17 14 23 27" fill="none" stroke="#f7f3c6" stroke-linecap="round" stroke-width="3"/></g>`;
  const cx=head?24:16,cy=head?36:34;
  const roots=rooted?`<path d="M${cx} ${cy}q-6 4 -5 10m5 -10q5 6 3 11m-3 -11q9 1 11 8" stroke="#995432" fill="none" stroke-width="2.1" stroke-linecap="round"/>`:'';
  const sign=failed?`<circle cx="37" cy="34" r="9" fill="#a5422d"/><path d="M33 30l8 8m0 -8l-8 8" stroke="white" stroke-width="2.7" stroke-linecap="round"/>`:state==='bud'||state==='planted'?`<path d="M${cx} ${cy}q6 -17 17 -12q-2 12 -17 12q-2 -14 -11 -11q-2 10 11 11Z" stroke="#386545" stroke-width="1.7" fill="#d6ef71"/>`:'';
  return `<svg aria-hidden="true" viewBox="0 0 48 48">${inside}${roots}${sign}</svg>`
 }
 function seedRow(p,r,id,phase){
  const pair=r.planted.find(a=>a[0]===id),child=pair&&!r.foreign&&G.by(s,pair[1]);
  const go=child&&child.parent===p.id&&p.offspring.includes(child.id);
  const state=budState(r,id,phase);
  const kind=r.kind,detail=kind==='base'||kind==='leaf'?r.thin.includes(id)?'偏薄':'飽滿':'';
  const stage={dry:'傷口穩定中',splitdry:'傷口穩定中',tray:'待放盤',splittray:'待放盤',root:'等發根',splitroot:'等發根',bud:'適應中'}[phase];
  const caption={noBud:'沒帶到芽點',rootOnly:'只長根，未出芽',broken:'葉基破損',lost:kind==='offset'?'未適應':'未發根',rooted:'已發根',bud:'已出芽',planted:go?'已分盆':r.foreign?'原園分盆':'已離園',waiting:stage||'觀察中'}[state];
  const label=G.slipLabel(r,id),mark=G.checkedBases(r)&&state==='waiting'?'帶芽點':detail;
  const icon=G.checkedBases(r)?baseBadge(p,r,id,state):slipIcon(r,id,state);
  return `<div class="sprigRow" data-sprig="${state}">${icon}<span><b>${label}</b><small>${mark?mark+' · ':''}${caption}</small></span>${go?careButton('enter','🪴 #'+child.id+' ›',child.id,'',`aria-label="看 ${label} 的子株 ${child.id} 號"`):`<i aria-hidden="true">${state==='planted'?'✓':state==='waiting'?'◷':state==='rooted'||state==='bud'?'🌱':'—'}</i>`}</div>`
 }
 function growBook(id,index=0){
  const p=G.by(s,id);if(!p)return;
  const rows=slipRows(p),item=rows[index];if(!item)return;
  const {r,phase}=item,reason=slipReason(r),combined=G.lostBases(r);
  const step=progressPath(item);
  const outcome=[r.noBud?.length?'沒帶芽點 '+r.noBud.length:'',r.rootOnly?.length?'只有根 '+r.rootOnly.length:'',r.broken.length?'葉基破損 '+r.broken.length:'',r.lost.length?(r.kind==='offset'?'未適應 ':'未發根 ')+r.lost.length:''].filter(Boolean).join(' · ');
  const nav=rows.length>1?`<div class="sprigNav">${careButton('growBook','‹',id+','+(index-1),'',`aria-label="上一盤" ${index?'':'disabled'}`)}<strong>${index+1} / ${rows.length} · ${phase==='done'?'已結束':'照護中'}</strong>${careButton('growBook','›',id+','+(index+1),'',`aria-label="下一盤" ${index+1<rows.length?'':'disabled'}`)}</div>`:'';
  const odds={leaf:'完整葉基在遊戲中也可能沒發根。飽滿葉 70%，偏薄葉 53%。',base:'完整下葉的遊戲發根機率為飽滿葉 70%、偏薄葉 53%。',bract:'這次是子持白蓮的苞片。其他花和葉片不套用這條規則。',head:'手選側芽在遊戲中各有 80% 的發根機會。',offset:'自己的花園的帶根側芽有 90% 適應機會。'}[r.kind];
  open('育苗紀錄 · #'+id,`<section class="sprigBook">${nav}<div class="sprigHead"><span>${trayTitles[r.kind]}</span><b>${slipText(r)}</b></div>
   ${step}
   ${G.checkedBases(r)?budOverview(p,r,phase):''}
   <div class="sprigCounts"><span>取得 ${r.ids.length}</span><span>未成 ${combined}</span><span>已分 ${r.planted.length}</span></div>
   ${reason?`<details class="sprigWhy"><summary>${outcome||'這次的結果'}　·　原因</summary><p class="sprigReason">${reason}</p></details>`:''}
   ${r.ids.map(id=>seedRow(p,r,id,phase)).join('')}
   <details><summary>這盤的遊戲機率</summary><p class="fine">${G.checkedBases(r)?'葉基有可再生組織仍可能沒有發根，或只長根不出芽。完整葉的遊戲成苗機會為飽滿葉 70%、偏薄葉 53%。圖中的芽點是遊戲記號，實物未必肉眼可見。':odds} 保留進行中與最近六批。</p></details>
   ${phase==='done'?(net?treeLink(p):'')+btn('enter','看看母株',p.id):btn('chooseBatch',item.tray?'切到這一盤':'回工作台',p.id+','+item.tray)}
   </section>`);
  refreshProgress()
 }
 function growBadge(p){
  if(!p.slip||G.partner(p)||p.pending?.length)return;
  const buds=G.checkedBases(p.slip);
  const badge=buds?'<span>葉基<br>紀錄</span>':'📒'+(G.lostBases(p.slip)?' !':'');
  $('side').innerHTML+=careButton('growBook',badge,p.id,'trays sprigBadge'+(buds?' baseBadge':''),'aria-label="育苗紀錄"')
 }
 function failedBatch(p){
  const i=slipRows(p).findIndex(z=>z.phase==='done');
  if(i<0)return false;
  const r=p.growNotes[0];if(r.ids.length!==G.lostBases(r))return false;
  growBook(p.id,i);return true
 }
 // Separate paths: a rooted offset adapts; a side rosette roots;
 // a leaf first grows roots and only then can produce a visible shoot.
 function progressPath({r,phase,due}){
  const offset=r.kind==='offset',head=r.kind==='head',ended=phase==='done';
  const labels=offset?['帶根分離','適應新盆','獨立植株']:
   head?['分出側芽','等傷口穩定','放上苗盤','觀察發根','可以分盆','獨立植株']:
   [r.kind==='bract'?'取苞片':'取得葉片','等傷口穩定','放上苗盤','觀察發根','已發根，等待出芽','已出芽，可以分盆','獨立植株'];
  const failure=ended&&!r.planted.length;
  const index=ended?failure?r.broken.length+(r.noBud?.length||0)===r.ids.length?0:r.rootOnly?.length?4:offset?1:3:labels.length-1:
   offset?1:({dry:1,splitdry:1,tray:2,splittray:2,root:3,splitroot:3,rooted:4,splitready:4,bud:5})[phase]??0;
  const title=failure?(index===0&&r.noBud?.length?'這批沒有帶到芽點':index===4?'只長根，沒有出芽':'這次沒有分出新苗'):labels[index];
  const next=ended?r.planted.length?'看看新家':'回母株照護':(due?'接著觀察 · ':'下一步 · ')+labels[index+1];
  const stages=labels.map((t,j)=>`<li class="${j<index?'past':j===index?'here':''}" ${j===index?'aria-current="step"':''}><i></i><span>${t}</span></li>`).join('');
  return `<div class="growthPath ${failure?'halted':''}"><b>${title}</b>
    ${due?'<small data-sprig-due="'+due+'"></small>':''}
    <small>${next}</small><details><summary>第 ${index+1}／${labels.length} 段</summary><ol>${stages}</ol></details></div>`
 }
 function refreshProgress(){
  const el=modal.open&&modal.querySelector('[data-sprig-due]');if(!el)return;
  const due=Number(el.dataset.sprigDue);
  el.textContent=now()<due?'還有 '+remaining(due)+' · 實際時間':'時間到了，回工作台看看'
 }
 function announceGrowth(previous,p){
  if(!net||!p||p.phase===previous||!['rooted','bud','splitready','shoot'].includes(p.phase))return;
  const label=({rooted:'看見新根了',bud:'新芽冒出來了',splitready:'側芽有根了',shoot:'母樁長出側芽'})[p.phase];
  if(p.phase==='bud'&&p.slip?.kind==='offset')return;
  sound.fx('unfurl');D.vibrate(12);alertBox(label);
  if(D.reduced()||D.quality()==='low')return;
  const dots=document.createElement('div');dots.className='firstRoots';dots.setAttribute('aria-hidden','true');
  dots.innerHTML=Array.from({length:9},(_,j)=>'<i style="--arc:'+j*40+'deg;--wait:'+((j*47)%200)+'ms"></i>').join('');
  A.appendChild(dots);setTimeout(()=>dots.remove(),1280)
 }
 function potWelcome(summary,mother,children){
  const entries=children.map(q=>`<article><button data-a="enter" data-v="${q.id}">
    <i data-portrait="${q.id}"></i>
    <b>${pretty(q)}</b><small>${strain(q)} · ${q.reason}</small></button>
    <button data-a="nameCard" data-v="${q.id},story">取名字</button></article>`).join('');
  open(summary,`<section class="potWelcome">${entries}</section><div class="journalWays">${treeLink(mother)}
    ${btn('enter',mother.phase==='stump'?'看看母樁':'回母株',mother.id)}</div>${slipLink(mother)}`);
  portraitList();D.vibrate([10,60,12])
 }
