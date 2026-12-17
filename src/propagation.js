 // One tab per actual tray. The first six finished batches are retained on their parent.
 const trayTitles={head:'側芽',offset:'帶根分株',leaf:'葉插',base:'母樁下葉',bract:'花梗苞片'};
 function slipRows(p){
  const active=[p,G.partner(p),...(p.pending||[])].filter(q=>q?.slip).map(q=>({r:q.slip,phase:q.phase}));
  return active.concat((p.growNotes||[]).map(r=>({r,phase:'done'})))
 }
 function slipLink(p){
  return p?.slip||p?.growNotes?.length||G.partner(p)?.slip||p?.pending?.some(row=>row.slip)?btn('growBook','📒 育苗紀錄',p.id):''
 }
 function slipText(r){
  const left=r.ids.length-r.lost.length-r.broken.length,all=r.ids.length;
  if(r.kind==='offset')return r.lost.length?'分株未適應':r.planted.length?'已分盆':'分株適應中';
  if(r.kind==='head')return r.tested?'發根 '+left+' / '+all:'分出 '+all+' 頭';
  if(r.kind==='bract')return r.lost.length?'苞片沒發根':r.planted.length?'已分盆':r.tested?'苞片已發根':'苞片育苗中';
  return (r.tested?'發根 ':'完整 ')+left+' / '+all
 }
 function slipReason(r){
  const parts=[];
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
  const state=pair?'planted':r.broken.includes(id)?'broken':r.lost.includes(id)?'lost':r.tested?phase==='bud'?'bud':'rooted':'waiting';
  const kind=r.kind,detail=kind==='base'||kind==='leaf'?r.thin.includes(id)?'偏薄':'飽滿':'';
  const stage={dry:'傷口穩定中',splitdry:'傷口穩定中',tray:'待放盤',splittray:'待放盤',root:'等發根',splitroot:'等發根',bud:'適應中'}[phase];
  const caption={broken:'葉基破損',lost:kind==='offset'?'未適應':'未發根',rooted:'已發根',bud:'已出芽',planted:go?'已分盆':r.foreign?'原園分盆':'已離園',waiting:stage||'觀察中'}[state];
  const label=G.slipLabel(r,id);
  return `<div class="sprigRow" data-sprig="${state}">${slipIcon(r,id,state)}<span><b>${label}</b><small>${detail?detail+' · ':''}${caption}</small></span>${go?careButton('enter','🪴 #'+child.id+' ›',child.id,'',`aria-label="看 ${label} 的子株 ${child.id} 號"`):`<i aria-hidden="true">${state==='planted'?'✓':state==='waiting'?'◷':state==='rooted'||state==='bud'?'🌱':'—'}</i>`}</div>`
 }
 function growBook(id,index=0){
  const p=G.by(s,id);if(!p)return;
  const rows=slipRows(p),item=rows[index];if(!item)return;
  const {r,phase}=item,reason=slipReason(r),combined=r.broken.length+r.lost.length;
  const nav=rows.length>1?`<div class="sprigNav">${careButton('growBook','‹',id+','+(index-1),'',`aria-label="上一盤" ${index?'':'disabled'}`)}<strong>${index+1} / ${rows.length} · ${phase==='done'?'已結束':'照護中'}</strong>${careButton('growBook','›',id+','+(index+1),'',`aria-label="下一盤" ${index+1<rows.length?'':'disabled'}`)}</div>`:'';
  const odds={leaf:'完整葉基在遊戲中也可能沒發根。飽滿葉 70%，偏薄葉 53%。',base:'完整下葉的遊戲發根機率為飽滿葉 70%、偏薄葉 53%。',bract:'這次是子持白蓮的苞片。其他花和葉片不套用這條規則。',head:'手選側芽在遊戲中各有 80% 的發根機會。',offset:'自己的花園的帶根側芽有 90% 適應機會。'}[r.kind];
  open('育苗紀錄 · #'+id,`<section class="sprigBook">${nav}<div class="sprigHead"><span>${trayTitles[r.kind]}</span><b>${slipText(r)}</b></div>
   <div class="sprigCounts"><span>🍃 ${r.ids.length}</span><span>✕ ${combined}</span><span>🪴 ${r.planted.length}</span></div>
   ${reason?`<p class="sprigReason">${reason}</p>`:''}
   ${r.ids.map(id=>seedRow(p,r,id,phase)).join('')}
   <p class="fine">${odds} 圖示只標示階段，機率是遊戲設定。顯示進行中與最近六批。點盆號可看子株。</p>${btn('close','↩ 回到花園畫面')}</section>`)
 }
 function growBadge(p){
  if(!p.slip||G.partner(p)||p.pending?.length)return;
  $('side').innerHTML+=careButton('growBook','📒'+(p.slip.lost.length+p.slip.broken.length?' !':''),p.id,'trays sprigBadge','aria-label="育苗紀錄"')
 }
 function failedBatch(p){
  const i=slipRows(p).findIndex(z=>z.phase==='done');
  if(i<0)return false;
  const r=p.growNotes[0];if(r.ids.length!==r.broken.length+r.lost.length)return false;
  growBook(p.id,i);return true
 }