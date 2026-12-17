// The highlight shows a region of the leaf. It is deliberately labelled as
// a game symbol. A tiny visible shoot is drawn only after the bud stage.
function budState(r,id,phase){
 if(r.planted.some(([n])=>n===id))return 'planted';
 if(r.broken.includes(id))return 'broken';
 if(r.noBud?.includes(id))return 'noBud';
 if(r.rootOnly?.includes(id))return 'rootOnly';
 if(r.lost.includes(id))return 'lost';
 return r.tested?phase==='bud'?'bud':'rooted':'waiting'
}
function budIllustration(p,state,small=false){
 const d=G.profile(p),flap=G.flap(p),ghost=G.species(p)===1,tone=ghost?'#d5bec1':d?.c||'#9bc6a8',edge=ghost?'#8b6270':d?.d||'#56735e';
 const absent=state==='noBud',torn=state==='broken',rooted=['rooted','rootOnly','bud','planted'].includes(state);
 const sprout=state==='bud'||state==='planted',mark=state==='before';
 const color=torn?'#98452f':absent?'#815b48':'#33634d',cx=48,cy=61;
 const base=torn?'L56 56 53 59 50 55 46 60 42 56 38 58':'Q56 64 48 65Q41 64 38 58';
 const outline=flap?'M38 58C14 50 5 19 26 10C41 2 70 3 77 20Q84 41 58 58':ghost?'M38 58C31 44 21 36 22 22Q23 10 39 8L48 4 57 8Q78 12 74 30C72 41 61 47 58 58':d?.shape==='pear'?'M38 58C17 48 24 8 48 5C73 8 79 48 58 58':'M38 58C27 46 18 31 36 13Q47 5 48 3Q51 7 61 14C75 27 70 43 58 58';
 const spot=torn?'<path d="M37 59l5 -4 4 4 5 -5 3 4 5 -3" stroke="#904532" stroke-width="2.2" fill="none"/>':`<ellipse cx="48" cy="61.5" rx="8.7" ry="3.8" fill="#d5ad84" stroke="#88684b" stroke-width="1.1"/>${absent?'':mark?'':'<ellipse cx="48" cy="61" rx="4.2" ry="2.6" fill="#fff3b8" stroke="#316957" stroke-width="1.2"/>'}`;
 const roots=rooted?'<g fill="none" stroke="#996349" stroke-width="1.85" stroke-linecap="round"><path d="M45 64 Q37 68 39 74 T32 83M47 65Q48 70 45 77L47 84M51 64Q56 70 54 74T60 82M52 64Q65 70 63 75"/><path d="M39 72l-5 3M55 70l6 2M46 76l-5 5" stroke-width="1"/></g>':'';
 const shoot=sprout?'<g fill="#bbd68f" stroke="#3f714b" stroke-width="1.6"><path d="M49 62Q33 62 32 50Q47 48 49 62M49 62Q51 48 64 49Q63 61 49 62"/><path d="M49 61Q41 48 49 43Q57 49 49 61Z" fill="#e3efaf"/></g>':'';
 const focus=mark||!rooted?`<circle cx="${cx}" cy="${cy}" r="14" stroke="${color}" stroke-width="1.6" fill="none" stroke-dasharray="3 2"/><path d="M64 61h15m-5 -5 5 5 -5 5" stroke="${color}" fill="none" stroke-width="2" transform="translate(143 0) scale(-1 1)"/>`:'';
 return `<svg aria-hidden="true" class="leafMacro" viewBox="${small?'13 0 70 86':'0 0 96 88'}">
 <ellipse cx="49" cy="43" rx="39" ry="38" fill="#f1ebda"/>
 <path d="${outline} ${base}Z" fill="${tone}" stroke="${edge}" stroke-width="1.2" stroke-linejoin="round"/>
 <path d="M34 23Q25 42 44 57Q33 33 43 15Z" fill="#fff" opacity=".26"/>
 <path d="M51 55Q64 38 62 24Q70 42 51 55" fill="#193e36" opacity=".13"/>
 <path d="M48 54Q47 32 49 12" stroke="#fffdf2" opacity=".47" stroke-linecap="round" fill="none"/>
 ${spot}${roots}${focus}${shoot}</svg>`
}
function budPicker(p){
 return careButton('seeBud',budIllustration(p,'before',true)+'<small>看芽點</small>','','budGuide','aria-label="放大葉基，看芽點位置"')
}
const baseCaptions={
 before:['取葉要留住這端','看葉片連著莖的地方。拔下後，才能看這片有沒有帶到芽點。'],
 noBud:['沒帶到芽點','這片外形完整，但沒帶到能長芽的組織，沒有送進育苗盤。'],
 broken:['葉基破損','接莖處缺了一塊，這片不入盤。下一片試著保住整個葉基。'],
 lost:['有芽點，未發根','取下時保住了葉基，這一輪沒有長出根。'],
 rootOnly:['長了根，沒出芽','這片曾經發根，但這輪沒有長成新芽，不能分盆。'],
 waiting:['帶芽點','這片有長芽的機會。等傷口穩定再放盤。'],
 rooted:['先看到根','細絲是新根。還要等新芽長出來，才能分盆。'],
 bud:['看見新芽了','葉基冒出小葉片，可以準備分盆。'],
 planted:['已經分盆','這片葉子已經有自己的下一代。']
};
function baseBadge(p,r,id,state){
 const row=slipRows(p).findIndex(q=>q.r===r);
 return careButton('seeBud',budIllustration(p,state,true),[p.id,row,id].join(','),'macroBtn','aria-label="放大'+G.slipLabel(r,id)+'，'+baseCaptions[state][0]+'"')
}
function budOverview(p,r,phase){
 const total=r.ids.length-r.broken.length-r.noBud.length;
 const bits=['帶芽點 '+total,r.noBud.length?'沒帶到 '+r.noBud.length:'',r.broken.length?'破損 '+r.broken.length:''].filter(Boolean);
 return `<small class="budSummary">取下時 · ${bits.join('　')}</small>`
}
function baseResult(p,cmd){
 const key=cmd.slice(cmd.indexOf(':')+1),kind=cmd.startsWith('base:')?'base':'leaf';
 const rows=slipRows(p),i=rows.findIndex(z=>z.r.kind===kind&&z.r.ids.join(',')===key&&G.checkedBases(z.r));
 if(i<0)return false;
 const {r,phase}=rows[i],usable=r.ids.length-r.broken.length-r.noBud.length;
 if(!usable){
  if(r.ids.length===1)seeBud(p,i,r.ids[0]);
  else growBook(p.id,i)
 }else{
  const stats=['帶芽點 '+usable,r.noBud.length?'沒帶到 '+r.noBud.length:'',r.broken.length?'破損 '+r.broken.length:''];
  alertBox(stats.filter(Boolean).join(' · '))
 }
 return true
}
function seeBud(p,i=-1,id=-1){
 const rows=slipRows(p),row=rows[i],r=row?.r;
 if(i>=0&&(!G.checkedBases(r)||!r.ids.includes(id)))return;
 const state=r?budState(r,id,row.phase):'before',pos=r?r.ids.indexOf(id):0;
 const [label,help]=baseCaptions[state];
 const baseSpecies=G.species(p)===1||/^Echeveria /.test(G.profile(p).latin);
 const text=state==='waiting'&&row?.phase==='root'?'已放上育苗盤，先等新根。':state==='before'&&!baseSpecies?'取下後看葉片有沒有保留能生芽的組織。圖中是遊戲示意。':help;
 const prev=j=>[p.id,i,r.ids[j]].join(',');
 const nav=r&&r.ids.length>1?`<div class="baseNav">${careButton('seeBud',Wharf.icon('left'),pos?prev(pos-1):'','','aria-label="上一片" '+(pos?'':'disabled'))}<span>${pos+1} / ${r.ids.length}</span>${careButton('seeBud',Wharf.icon('right'),pos+1<r.ids.length?prev(pos+1):'','','aria-label="下一片" '+(pos+1<r.ids.length?'':'disabled'))}</div>`:'';
 open(r?G.slipLabel(r,id)+' · 葉基':'葉基在哪裡',`<section class="baseMacro" data-base-kind="${state}">${nav}${budIllustration(p,state)}
  <h3>${label}</h3><p>${text}</p>
  ${r?btn('growBook','整批育苗紀錄',p.id+','+i):'<div class="basePair"><span>'+budIllustration(p,'waiting',true)+'帶芽點</span><span>'+budIllustration(p,'noBud',true)+'沒帶到</span><span>'+budIllustration(p,'broken',true)+'葉基破損</span></div>'}
  ${btn('close',r?'回工作台':'回去選葉')}
  <details><summary>遊戲記號與實物</summary><small>小點標出能生芽的組織。實物未必有肉眼可見的芽，各類多肉的再生位置也不同。本遊戲只讓已開放葉插的種類使用這個流程。</small>
  <a href="https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents" target="_blank" rel="noopener">葉片如何取下 ↗</a>
  <a href="https://kmweb.moa.gov.tw/theme_data.php?id=501&amp;theme=plant_illustration" target="_blank" rel="noopener">認識朧月 ↗</a></details></section>`)
}
function budLensAction(a,v){
 if(a!=='seeBud')return false;
 if(v){
  const [pid,i,id]=v.split(',').map(Number),p=G.by(s,pid);if(p)seeBud(p,i,id)
 }else if(picking?.type==='leaf'&&!picking.clean&&current())seeBud(current());
 return true
}
