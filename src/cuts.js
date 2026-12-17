 const cutCaptions={dry:'等傷口穩定',tray:'安置插穗',root:'等待發根',wound:'切後觀察 · 頂芽變軟',decay:'盤中積水 · 切端變軟',failed:'頂芽未發根',rooted:'已經發根',saved:'頂芽已另盆安置'};
 function sizeBenchTools(){
  const side=$('side'),file=side.querySelector('.cutFile');
  const room=Math.max(4,Math.floor((A.clientHeight*.88-181)/49));
  if(file&&side.childElementCount>room){file.classList.add('leftFile');$('top').append(file)}
  if(side.childElementCount>room){
   const extra=[...side.children].filter(e=>['moveHere','paint','family','act'].includes(e.dataset.a)&&(!e.dataset.v||e.dataset.v==='nextBatch'));
   const n=Math.min(extra.length,side.childElementCount-room+1);
   if(n>1){
    const drawer=document.createElement('details');
    drawer.className='sideMenu';
    drawer.innerHTML='<summary aria-label="更多盆栽工具">•••</summary><div></div>';
    for(const btn of extra.slice(0,n))drawer.lastElementChild.append(btn);
    side.prepend(drawer)
   }
  }
 }
 const cutPhrase=r=>({wound:'cutWound',failed:'cutFailed',decay:'cutDecay'})[r?.step]||'observe';
 function seenCut(p){
  if(!G.unreadCut(p))return;
  if(!net){G.readCut(p);save();return}
  const id=p.id;
  request({op:'act',id,action:'readCut'}).then(ok=>{if(ok)s.focus=id})
 }
 function cutNow(p){
  const r=G.latestCut(p);return r&&!p.stalk&&G.route(p)===0?r:null
 }
 function cutPanel(index=0){
  const p=current(),r=p?.cutNotes?.[index];if(!r)return;
  const {context,why,help}=G.cutDetails(r),failed=G.badCut(r);
  const w=r.after,baseRisk=w?.bottom==='soft';
  if(!index&&(failed||baseRisk))seenCut(p);
  const original=w?.source||{...samplePlant(r.sp),size:r.size,heads:1,stretch:r.stretch,look:p.look,gene:p.gene,pot:r.size>=6?2:r.size>=3?1:0,
   paint:p.paint,style:p.style,flush:r.flush,morph:r.morph,burnt:r.burnt,missing:r.missing};
  const rootChance=G.chanceOfRoot(r),notYet=r.step==='wound';
  const stages=[['✂️','分離',notYet&&!w?'×':'✓'],['🪴','上盤',notYet||['dry','tray'].includes(r.step)?'—':r.bed==='wet'?'💧':'✓'],['🌱','發根',notYet?'—':failed?'×':['rooted','saved'].includes(r.step)?'✓':'…']];
  const recent=p.cutNotes.length>1?`<div class="leafTabs">${p.cutNotes.map((x,k)=>careButton('cutPanel',k?'前'+k+'次':'最近',k,k===index?'picked':'')).join('')}</div>`:'';
  const pair=!!(!index&&activeSides(p));
  const counted=r.rise||r.foot||r.line;
  const slicePct=r.rise?Math.round(G.cutAtRecord(r)/(r.height+r.rise)*100):r.level;
  const tab=(v,t,active)=>careButton('woundView',t,v,active?'primary':'');
  const ports=p.stalk&&!index&&w?btn('cutResume','✂️ 切回母樁與頂芽'):pair?`<div class="endChoices">${tab('base','🪴 '+(baseRisk?'搶救母樁':'看母樁'),baseRisk)}${G.topLive(p)?tab('top','🍃 '+(G.topTrouble(p)?'搶救頂芽':'看頂芽'),G.topTrouble(p)):''}</div>`:'';
  const stump=['stump','shoot','choice','divide'].includes(p.phase);
  open(baseRisk?'母樁切口變軟':w?.top==='discarded'?'母樁留養中':cutCaptions[r.step],`<section class="cutAnalysis">
   ${recent}
   <div class="cutDiagram"><img alt="${G.flora[r.sp].name}切前示意" src="${view.portrait(original)}"><div class="slice" style="--pct:${slicePct}%"><i></i></div>
    <div><strong>頂芽　${counted?r.above+' 葉':100-r.level+'%'}</strong><span>✂️ ${G.cutLabel(r.level)}</span><strong>母樁　${counted?r.below+' 葉':r.level+'%'}</strong></div></div>
   <div class="cutStages">${stages.map(([x,y,z])=>`<span>${x} ${y} <b>${z}</b></span>`).join('')}</div>
   ${w?`<p>🍃 頂芽 · ${woundLabels[w.top]}<br>🪴 母樁 · ${woundLabels[w.bottom]}</p>`:''}
   ${ports}
   <div class="whyAudio"><p class="reason">${baseRisk?'母樁頂面變暗、發軟，側芽先暫停。可修掉軟化段，另外檢查頂芽。':w?.top==='discarded'?'保留母樁和分開的葉片，繼續照顧。':why}</p>${failed?b('repeatCue','sound','重聽這次結果','',cutPhrase(r)):''}</div>
   ${stump&&index===0?`<strong>🪴 母樁還在　→　${p.phase==='stump'?'觀察側芽':'已長出 '+p.heads+' 頭'}</strong>`:''}
   ${help&&!w?.closed?`<p>${help}</p>`:''}
   ${btn('close',stump?'🪴 回母樁':'回工作室')}
   ${w?`<details><summary>兩端照護紀錄 · ${w.events.length}</summary><ol class="woundList">${w.events.map(event=>`<li>${String(event).replaceAll('&','&amp;').replaceAll('<','&lt;')}</li>`).join('')}</ol></details>`:''}
   <details><summary>查看切點與遊戲機率</summary>
   <p>${context}${r.foot?'本次選位以新芽為準，母樁含前次保留的葉。':''}${r.rise?'葉間高度從葉叢下緣起算。葉數記錄分離當下，含乾葉。圖中比例為遊戲示意。':'圖中比例是可見莖長的遊戲值。'}</p>
   <p>${w?`頂芽切後軟化 ${G.woundOdds(r)}%。母樁${w.bottomCuts>=2?'已結束修切觀察':`軟化 ${G.woundOdds(r,true)}%`}。通風、修切和盆底積水可能影響兩端判定。`:`舊版判定 ${r.wound}%。`}${notYet?'尚未進入發根階段。':`完整切口發根機率 ${rootChance}%。${r.bed==='wet'?'積水盤已減 25 個百分點。':'排水盤沒有額外扣減。'}`}</p>
   <p>這份紀錄解釋這一局的判定。植株實際能否成活要視種類與當時狀態而定，無法用百分比診斷。</p>
   <a href="https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents" target="_blank" rel="noopener">愛荷華州大 · 插穗與母樁</a>
   <a href="https://www.ucanr.edu/site/uc-marin-master-gardeners/propagating-succulents" target="_blank" rel="noopener">加州大學 · 介質水分</a>
   </details>${cutsDemo?btn('cutsMenu','回'+cutLessonName()):'<a href="?cuts">✂️ 新手村 · 切點對照</a>'}
  </section>`);
  if(failed)voice(false,cutPhrase(r))
 }
 function cutLessonName(){return params.has('studio')?'切口照護':'切點對照'}
 function cutMenu(){
  const cards=s.plants.slice(0,5).map((p,i)=>{
   const r=G.latestCut(p);
   const status=r?cutCaptions[r.step]:['頂芽救援 · 試試 85%','中段 · 排水盤','中段 · 積水盤','母樁救援 · 試試中段','朧月 · 試試葉間放大'][i];
   return `<button class="traitBook" data-a="cutExercise" data-v="${p.id}"><img src="${view.portrait(p)}" alt=""><span>${'ＡＢＣＤＥ'[i]}　${status}<small>${G.profile(p).name} · ${r?'看切後紀錄':'點選或拖動切線'}</small></span><b>›</b></button>`
  }).join('');
  open('✂️ 新手村 · '+cutLessonName(),`<p>密葉擋住了莖？點「葉間」放大，再點「看莖」。拖動切線或右側滑軌，確認才剪。Ｂ、Ｃ是同株排水對照。傷口與發根為教學縮時。</p>${cards}${btn('confirmResetCuts','↻ 重設五盆')}<a href="?village&topics">🏡 回新手村</a>`)
 }
 function cutStage(p){
  const r=cutNow(p);
  if(r?.step==='tray'&&p.phase==='tray'){
   $('message').innerHTML=`<div class="cutBed">${['airy','wet'].map((b,i)=>careButton('act',i?'💧 積水盤':'🪴 排水盤','bed:'+b,'',`aria-pressed="${b===r.bed}"`)).join('')}</div>`
  }
  if(p.cutNotes?.length)$('side').innerHTML+=careButton('cutPanel',Wharf.icon('journal')+(G.unreadCut(p)?' !':''),0,'trays cutFile','aria-label="砍頭紀錄與原因"');
  if(G.unreadCut(p)&&!p.exam&&!p.rot&&!p.peck&&!p.tipped&&!$('message').querySelector('.gardenJobs,[data-a="flowers"],.cutBed')){
   $('message').innerHTML=careButton('cutPanel','✂️ <span class="txt">'+cutCaptions[G.latestCut(p).step]+'</span>　🔎 ›',0,'cutAlert')
  }
  if(cutsDemo)$('top').innerHTML+=careButton('cutsMenu','✂️ 五盆','',activeSides(p)?'demoCases':'traitShortcut')
 }
 function cutActions(a,v){
  if(a==='cutPanel')cutPanel(+v);
  else if(a==='cutResume'&&current()?.stalk){dismiss();act('nextBatch')}
  else if(!cutsDemo)return false;
  else if(a==='cutsMenu')cutMenu();
  else if(a==='cutExercise'){
   const q=G.by(s,+v);if(!q)return false;
   enter(q.id);
   if(G.latestCut(q))cutPanel();else if(G.canTop(s,q))choosePart('cut')
  }else if(a==='confirmResetCuts')open('重設這五盆？','<p>只清除「'+cutLessonName()+'」的五盆進度。「'+(params.has('studio')?'切點對照':'切口照護')+'」與自己的花園都會保留。</p>'+btn('close','取消')+btn('resetCuts','重設五盆'));
  else if(a==='resetCuts'){localStorage.removeItem(saveKey);location.reload()}
  else return false;
  return true
 }
