 const traitSpecies=[2,1,3,8,17];
 const morphSources={
  1:'https://worldofsucculents.com/graptopetalum-paraguayense-variegatum/',
  2:'https://www.haworthia.com/offset-propagation/',
  3:'https://worldofsucculents.com/echeveria-agavoides-cristata/',
  8:'https://www.llifle.com/Encyclopedia/SUCCULENTS/Family/Crassulaceae/12359/Echeveria_setosa_f._cristata',
  17:'https://worldofsucculents.com/echeveria-minima-cristata/'
 };
 const traitIcon={sector:'🍃',ivory:'🤍',crest:'🪭'};
 const kindOfTrait=sp=>sp===2?'ivory':G.forms[sp];
 let comparing=false;
 function traitSample(sp,plain=false){
  const q={...samplePlant(sp),look:1732+sp,guard:false};
  if(!plain){if(sp===2)Object.assign(q,{ivory:'bud',whiteSize:3});else q.morph=G.forms[sp]}
  return q
 }
 function traitText(sp){
  return {1:'灰綠葉片上有不規則奶油色或粉黃斑。斑錦仍有綠色組織，繁殖後外觀可能改變。',
   2:'這裡模擬完全缺乏葉綠素的十二卷屬側芽。它仰賴綠色母株，分開後難以獨立生長。白粉、日灼和褪色也會使葉面變白，單看顏色無法診斷。',
   3:'尖葉變窄，在扁平而起伏的莖頂密集排列。綴化的生長帶與群生的各個蓮座不同。',
   8:'帶細毛的葉片沿扇形莖頂排列，保留銀色細毛。實際形態可能有差異。',
   17:'一排短尖的厚葉擠在扁莖上，葉緣略紅。轉到側面，看看生長帶有多薄。'}[sp]
 }
 function traitStamp(sp){
  const kind=kindOfTrait(sp);
  return `<button class="traitBook" data-a="traitInfo" data-v="${sp}"><img src="${view.portrait(traitSample(sp))}" alt=""><span>${traitIcon[kind]} ${G.mutationNames[kind]}<small>${s.variations?.includes(sp)?'已觀察':'查看示意'}</small></span><b>›</b></button>`
 }
 function traitBook(){
  G.record(s);
  open('變異圖鑑 · '+(s.variations?.length||0)+' / 5',`<section class="variantsList">
   ${!mutationDemo?'<a href="?mutation">🪴 進入 新手村 · 變異花室</a>':'<a href="?village&topics">🏡 回新手村</a>'}
   ${traitSpecies.map(i=>`<div><strong>${G.flora[i].name}</strong>${traitStamp(i)}</div>`).join('')}
   <details><summary>怎麼遇到變異</summary>
   <p>以下為遊戲機率。啟用隨機育種後，朧月新苗有 8% 出現斑錦，斑錦母株的新苗為 32%。紅尖龍舌、姬蓮、錦司晃新苗的綴化機率為 4%，綴化母株的新苗為 12%。完整頂芽直接沿用原形。每輪新側芽的玉露有 10% 機會出現白化側芽。</p>
   <p>星級、一般花紋與這些性狀分開記錄。機率與演變速度不能拿來預測實際栽培。新手村裡的五盆是預先設計的示例。</p></details>
   ${mutationDemo?btn('askResetTraits','重新看這五盆'):''}</section>`)
 }
 function traitInfo(i){
  const form=kindOfTrait(i),d=G.flora[i];if(!d||!form)return;
  const have=s.plants.filter(q=>G.species(q)===i&&G.variation(q)&&!q.offer);
  const body=`<div class="mutantPair">${[true,false].map(n=>`<figure><img alt="" src="${view.portrait(traitSample(i,n))}"><figcaption>${n?'一般株':G.mutationNames[form]}</figcaption></figure>`).join('')}</div>`;
  const extra=form==='crest'?'綴化可能有不同成因，不能從外觀判斷是否遺傳。':form==='ivory'?'十二卷屬的全白側芽現象用玉露模型示意，沒有這個變種的實測發生率。':'遊戲只模擬部分缺綠的表現，並非所有淺色斑紋都由同一原因形成。';
  const source=form==='crest'?'https://hort.extension.wisc.edu/articles/fascinating-fasciation/':'https://propg.ifas.ufl.edu/03-genetic-selection/04-genetic-chimera.html';
  open(d.name+' · '+G.mutationNames[form],`${body}<em>${d.latin}</em><p>${traitText(i)}</p>
   ${have.slice(0,12).map(q=>btn(q.phase==='idle'?'traitView':'enter','🔎 '+pretty(q),q.id)).join('')}
   ${!mutationDemo?`<a href="?mutation&sp=${i}">🪴 新手村 · 近看這一盆</a>`:''}
   ${btn('traitBook','變異圖鑑')}
   <details><summary>來源與模擬範圍</summary><p>${extra}</p><a href="${morphSources[i]}" target="_blank" rel="noopener">查閱植株與示例 ↗</a>
   <a href="${source}" target="_blank" rel="noopener">大學推廣資料 ↗</a></details>`)
 }
 function traitView(id,keep=false){
  let q=G.by(s,id);if(!q||q.offer)return traitBook();
  if(q.phase!=='idle')return enter(id);
  if(q.park)G.visit(s,q.park[0]);
  s.focus=id;stopVoice();clearTimeout(gestureTimer);dismiss();picking=null;watch=null;
  if(!keep)comparing=false;
  mode='variants';A.classList.add('workshop');A.classList.remove('building');
  $('message').innerHTML=$('spots').innerHTML=$('side').innerHTML=$('fx').innerHTML='';
  const sp=G.species(q),label=G.traitName(q)||'一般株';
  $('top').innerHTML=b('exitTrait','back','回工作室')+`<div class="exName"><strong>${pretty(q)}</strong><i>${comparing?'一般株參照':label}${mutationDemo?' · 新手村':''}</i></div>`+careButton('traitBook','📖','','round','aria-label="變異圖鑑"');
  const peers=mutationDemo?traitSpecies.map(i=>s.plants.find(x=>G.species(x)===i&&x.id<=5&&x.phase==='idle')).filter(Boolean):[];
  if(peers.length)$('top').innerHTML+=`<div class="traitStrip">${peers.map(x=>`<button data-a="traitView" data-v="${x.id}" aria-label="${pretty(x)} ${G.traitName(x)}" aria-pressed="${x.id===q.id}"><img alt="" src="${view.portrait({...x,guard:false})}"></button>`).join('')}</div>`;
  let controls='',tip='';
  if(comparing)tip='一般株參照 · 不會改動實株';
  else if(q.ivory){
   if(G.attached(q)){
    controls=(q.ivory==='bud'?careButton('whiteAct','🌿 🤍 留著','whiteKeep','keepWhite'):careButton('exitTrait','💧 養母株','','keepWhite'))+careButton('askWhite','🤍 ↗ 分開');
    tip=q.ivory==='bud'?'白芽連著綠色母株':'留在母株上 · '+q.whiteSize+' / 3 階'
   }else if(q.ivory==='lost'){
    tip='全白側芽未成活，母株仍在';
    controls=careButton('whiteAct','🪴 整理觀察盤','whiteEnd','keepWhite')
   }else{
    tip=q.ivory==='apart'?'離開母株，消耗自身儲備':'葉片逐漸萎縮，缺少綠色組織';
    controls=practice?careButton('whiteAct','👁 下一幕','whiteWatch','keepWhite'):`<div class="mutantTimer" id="whiteClock">${remaining(q.whiteDue)}</div>`
   }
  }else if(q.morph){
   tip=q.morph==='crest'?'扇形生長帶 · 轉動看側面':'一片葉也有綠色與奶油色區塊';
   if(G.canTake(s,q))controls+=careButton('traitLeaf','🍃 拔葉','','keepWhite');
   if(G.canTop(s,q))controls+=careButton('traitCut','✂️ 砍頭');
   controls+=careButton('traitShare','📸','','','aria-label="製作圖卡"')
  }else{
   tip='綠色母株留下了';
   controls=careButton('exitTrait','🪴 回工作室','','keepWhite')+(mutationDemo?careButton('askResetTraits','↻ 重試'):'')
  }
  $('tools').innerHTML=`<div class="variantTools"><div class="variantTip" role="status">${tip}</div>
   <div class="traitRow"><button data-a="traitCompare" aria-pressed="${comparing}">${comparing?'看實株':'比原型'}</button><button data-a="angle" data-v="top">俯視</button><button data-a="angle" data-v="side">側面</button><button data-a="orbit">360°</button><button data-a="traitInfo" data-v="${sp}" aria-label="觀察說明">ⓘ</button></div>
   ${controls?`<div class="traitRow mainTraits">${controls}</div>`:''}</div>`;
  const shown=comparing?{...q,morph:undefined,ivory:undefined,whiteSize:undefined,offsetWait:0,missing:[],burnt:[],stretch:0,growing:0}:q;
  $('top').insertAdjacentHTML('beforeend',b('repeatCue','sound','重聽變異提示','traitReplay'));
  view.expose(shown,keep);save();voice()
 }
 async function takeWhite(a){
  const p=current();if(!p||!p.ivory)return;
  const id=p.id;
  if(net){if(!await request({op:'act',id,action:a}))return;s.focus=id}
  else if(!(practice?G.act(s,p,a):G.timed(s,p,a,now())))return alertBox('先處理積水、病徵或正在進行的繁殖');
  sound.fx(a==='whiteLift'?'pluck':'settle');traitView(id,true)
 }
 function traitActions(a,v){
  if(a==='traitView')traitView(+v||s.focus);
  else if(a==='traitCompare'){comparing=!comparing;traitView(s.focus,true)}
  else if(a==='traitShare'&&!comparing)card(current());
  else if(a==='traitBook')traitBook();
  else if(a==='traitInfo')traitInfo(+v);
  else if(a==='exitTrait')work();
  else if(a==='traitLeaf'||a==='traitCut'){work();choosePart(a==='traitCut'?'cut':'leaf')}
  else if(a==='whiteAct')takeWhite(v);
  else if(a==='askWhite'){
   open('讓白色側芽離開母株？',`<div class="deal">🌿 🤍　→　🤍 🥀</div>
    <p>這顆側芽完全缺綠，無法靠自己長久生長。分離後會逐漸萎縮，無法接回，也不能獨立出售。綠色母株會留下。</p>
    ${btn('close','🌿 🤍 留在一起')}${btn('whiteAct','確認分開觀察','whiteLift')}`)
  }else if(a==='askResetTraits'&&mutationDemo){
   open('重設變異花室？','<p>只有變異花室的五盆會重設，自己的花園不受影響。</p>'+btn('close','取消')+btn('resetTraits','從頭再來'))
  }else if(a==='resetTraits'&&mutationDemo){localStorage.removeItem(saveKey);location.reload()}
  else return false;
  return true
 }
 async function tickTrait(){
  let q=current();if(!q||modal.open||busy||pointer||practice)return;
  const t=now();
  if($('whiteClock'))$('whiteClock').textContent=remaining(q.whiteDue,t);
  if(![q.due,q.whiteDue,q.flowerAt,q.fadeAt].some(x=>x&&x<=t))return;
  const id=q.id;
  if(net){if(!await request({op:'join'}))return;s.focus=id}else G.sync(s,t);
  if(current())traitView(id,true);else home()
 }
