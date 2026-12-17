 // Keep the same plant, camera and leaf identities through selection, separation and aftercare.
 let sideUnder='top',looseID=null,paperFrom=null;
 const woundLabels={fresh:'新切口',soft:'切端變暗發軟',watch:'修切後觀察',firm:'乾燥硬實',unrooted:'這次未發根',rooting:'發根中',rooted:'已發根',saved:'已分盆',discarded:'已結束'};
 const activeSides=p=>!p.stalk&&G.afterCut(p)&&(G.topLive(p)||G.baseTrouble(p)||p.phase==='stump');
 // Scale the side rail to the selected plant's actual lower and upper cut limits.
 // Interacting directly with the plant uses its projected, unscaled 3D heights.
 const slideIndex=n=>G.inCrown(n)?n-5:n;
 const fromSlide=n=>n>95?n+5:n;
 function cutAction(){
  const {axis,id}=picking;
  if(practice&&s.guided&&id===50)return 'snip:50';
  return G.lineCommand(axis,id)
 }
 function railPosition(axis,n){
  const low=G.axisHeight(axis,5),high=G.axisHeight(axis,axis.span?199:95);
  return Math.max(0,Math.min(100,100*(G.axisHeight(axis,n)-low)/(high-low)))
 }
 function outOfSlice(touchY){
  if(!picking||picking.type!=='cut')return;
  aimAt(null);picking.preview=null;
  const frame=view.cutProjection(),high=touchY<(frame?.tip.y??0);
  $('aimTitle').textContent='未選到莖';
  $('aimText').textContent=high?'葉尖不能當切點':'點虛線，或用滑軌選位';
  if(frame?.full){$('aimText').textContent='請選虛線，或按「近看」';return}
  if(!$('showJoints').matches('[aria-pressed="true"]'))showJoints();
  if(high&&!picking.focused){picking.focused=true;view.cutCloseup()}
 }
 // The centre of the visible stem can still be above an entire whorl.
 // Offer a different gap only on request. Never change the level while previewing.
 function layerChoice(n,split){
  const {axis,layers,priorLevel}=picking;
  if(priorLevel!=null)return priorLevel;
  if(!G.inCrown(n)||!layers.length)return null;
  if(split.top>3&&split.top!==G.cutPreview(axis,199).top)return null;
  for(let i=layers.length-1;i>=0;i--){
   if(layers[i]>=n)continue;
   const lower=G.cutPreview(axis,layers[i]);
   if(lower.top>split.top&&lower.bottom>0)return layers[i]
  }
  return null
 }
 function previewSlice(){
  if(picking.id==null)return;
  const p=current(),n=picking.id,expected=G.cutPreview(picking.axis,n),study=G.cutStudy(p,n,picking.growth);
  const r=G.latestCut(study);
  if(!r||r.above!==expected.top||r.below!==expected.bottom){
   aimAt(null);return alertBox('株形已變，請重新選位')
  }
  const [base,tip]=view.slicePictures(study);
  picking.preview=cutAction();
  const label=G.cutLabel(n),alternative=layerChoice(n,expected);
  let note='';
  if(alternative!=null){
   const back=picking.priorLevel!=null,amount=G.cutPreview(picking.axis,alternative).top;
   const title=back?'回原切線':'往下一層';
   note=cutButton('pieceView',title+'，上段從 '+r.above+' 葉變 '+amount+' 葉，只移線不剪',
    '<span>'+I(back?'up':'down')+title+'</span><b>上段 '+r.above+' → '+amount+' 葉</b>','layer','class="layerStep"')
  }else if(!r.below||r.above<=3){
   note='<p class="splitAlert">'+(r.below===0?'母樁不會留下葉片':'上段只剩 '+r.above+' 片葉')+'</p>'
  }
  const picture=(src,id,label)=>`<button class="zoomPiece" type="button" data-a="pieceView" data-v="${id}" aria-label="放大檢查${label}"><img src="${src}" alt="${label}"><i>${I('zoom')}</i></button>`;
  const html=`<div class="sliceCheck">
   <div class="aimNote">${G.profile(p).name}　·　${label}</div>
   <div class="splitImages"><figure>${picture(base,0,'母樁留在原盆')}<figcaption>留在盆裡 <b>${r.below} 葉</b></figcaption></figure><figure>${picture(tip,1,'取下的頂段')}<figcaption>取下上段 <b>${r.above} 葉</b></figcaption></figure></div>
   ${note}
   <div class="splitChoices">${cutButton('close','返回微調','再微調')}${cutButton('commitPart','確認按照預覽切開',I('cut')+'照線剪')}</div>
  </div>`;
  picking.review={html,plant:study,alternative};open('分開後的樣子',html)
 }
 function pieceDetail(v){
  const check=picking.review;
  if(!check||picking.preview!==cutAction())return;
  if(v==='return'){open('分開後的樣子',check.html);return}
  if(v==='layer'){
   if(check.alternative==null||!modal.querySelector('.layerStep'))return;
   const old=picking.id,back=picking.priorLevel!=null;
   dismiss();aimAt(check.alternative);
   if(!back)picking.priorLevel=old
   return
  }
  if(v==='0'||v==='1'){
   check.detail={part:Number(v),turn:0,face:false}
  }else if(!check.detail)return;
  const d=check.detail;
  if(v==='face')d.face=!d.face;
  if(v==='left'||v==='right')d.turn=(d.turn+(v==='left'?11:1))%12;
  const name=d.part?'取下上段':'留在原盆的母樁';
  const r=G.latestCut(check.plant),count=d.part?r.above:r.below;
  const image=view.slicePictures(check.plant,d)[d.part];
  const rotate=(amount,label,icon)=>cutButton('pieceView',label,I(icon),amount);
  if(v==='0'||v==='1'){
   open(name,`<div class="sliceCheck detailPiece">
    <div class="aimNote">${G.cutLabel(r.level)}　·　${count} 葉</div>
    <div class="lensField ${d.part?'upper':'lower'}">
     <img alt="${name}放大圖" draggable="false">
     ${rotate('left','向左轉三十度','left')}${rotate('right','向右轉三十度','right')}
    </div>
    <div class="pieceChoices">${cutButton('pieceView','看切口','看切口','face')}${cutButton('pieceView','回到兩段對照','兩段對照','return')}</div>
   </div>`);
   const imageField=modal.querySelector('.lensField');
   let swipe=null;
   imageField.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||swipe||!e.isPrimary)return;
    swipe={x:e.clientX,id:e.pointerId};imageField.setPointerCapture(e.pointerId)
   });
   imageField.addEventListener('pointermove',e=>{
    if(!swipe||e.pointerId!==swipe.id||!modal.open||!picking?.preview)return;
    const delta=e.clientX-swipe.x;
    if(Math.abs(delta)<30)return;
    swipe.x=e.clientX;pieceDetail(delta<0?'left':'right')
   });
   for(const event of ['pointercancel','pointerup','lostpointercapture'])imageField.addEventListener(event,()=>swipe=null);
  }
  const field=modal.querySelector('.lensField');if(!field)return;
  field.querySelector('img').src=image;
  const flip=modal.querySelector('[data-v=face]');
  flip.textContent=d.face?'看側面':'看切口';flip.setAttribute('aria-label',flip.textContent);
  field.dataset.turn=d.turn;field.dataset.face=d.face?'cut':'side'
 }
 function cutOptions(axis){
  const heights=[...new Set(axis.rows.map(l=>l.h).filter(h=>h>=0&&h<axis.span).concat([axis.span]))].sort((a,b)=>a-b);
  const stops=[];
  for(let i=1;i<heights.length;i++){
   const a=heights[i-1],b=heights[i],n=Math.round((a+b)*500/axis.span)/10;
   if(n>=1&&n<=99&&n*axis.span/100>a&&n*axis.span/100<b)stops.push(Math.round((100+n)*10)/10)
  }
  return stops
 }
 function nextLayer(){
  const {layers,id}=picking;
  if(!layers.length)return;
  const balance=h=>{const r=G.cutPreview(picking.axis,h);return Math.abs(r.bottom-r.top)};
  const n=G.inCrown(id)?layers.find(h=>h>id)||layers[0]:layers.reduce((a,b)=>balance(a)<=balance(b)?a:b);
  aimAt(n);
  const frame=view.cutProjection();
  if(frame&&picking.axis.span){
   // Reserve enough vertical pixels to land between adjacent whorls on short compact plants.
   const target=Math.min(126,Math.max(88,A.clientHeight*.17));
   const factor=target/(frame.innerUnit*picking.axis.span);
   if(factor>1.05)view.cutZoom(factor)
  }
 }
 function stepAim(step){
  const {axis,id}=picking;
  const a=id??50;
  let next=Math.round((a+step)*10)/10;
  if(next>95&&next<101)next=a<=95?101:95;
  aimAt(Math.min(axis.span?199:95,Math.max(5,next)))
 }
 function aimAt(id,onPlant=false){
  if(picking?.type!=='cut'||modal.open||busy||id===picking.id||id===undefined)return;
  picking.id=id;picking.preview=null;picking.review=null;picking.priorLevel=null;
  view.cutAim(id,onPlant);
  updateAim()
 }
 function hintSlice(){
  const {id,axis,joints}=picking;
  const hint=A.querySelector('.sliceHint');if(!hint)return;
  const copy=joints?(id==null?'虛線範圍內選位':'● 上段　■ 母樁'):id===199?'最高切點':G.inCrown(id)?'點「看莖」核對葉基':'上下選位　左右轉盆';
  if(hint.textContent!==copy)hint.textContent=copy
 }
 function updateAim(){
  const {id,axis}=picking,chosen=id!=null;
  const guide=$('aimLine'),rail=$('cutRail'),control=$('commitSlice');
  if(!rail)return;
  const val=chosen?slideIndex(id):50;
  if(chosen){
   const split=G.cutPreview(axis,id);
   $('aimTitle').textContent=G.cutLabel(id);
   $('aimText').textContent=`頂芽 ${split.top} 葉 · 母樁 ${split.bottom} 葉`;
   $('aimText').dataset.zone=split.high?'inner':'stem';
   if(!guide.firstElementChild)guide.innerHTML='<i class="cutGuide"></i>';
   rail.style.setProperty('--pos',railPosition(axis,id)+'%');
   rail.setAttribute('aria-valuetext',G.cutLabel(id)+'，'+$('aimText').textContent);
   rail.classList.add('is-set');control.dataset.a='sliceReview';control.disabled=false;control.setAttribute('aria-label','預覽分開的兩段')
  }else{
   $('aimTitle').textContent='上下滑選切點';
   $('aimText').textContent=axis.start?'老樁留盆 · 點選新芽':axis.span?'點葉叢或拖右側滑軌':current().morph==='crest'?'綴化扇面下方選莖':'在葉心下方選莖';
   rail.setAttribute('aria-valuetext','尚未選擇切點');
   rail.classList.remove('is-set');guide.innerHTML='';
   delete control.dataset.a;control.disabled=true;control.setAttribute('aria-label','先選切點')
  }
  rail.setAttribute('aria-valuenow',Math.round((val-5)*10)/10);
  for(const btn of A.querySelectorAll('[data-a="fineCut"],[data-a="cyclePart"]'))btn.disabled=+btn.dataset.v<0?val<=5:val>=(axis.span?194:95);
  $('jumpLayer')?.setAttribute('aria-pressed',String(G.inCrown(id)));
  $('jumpStem').setAttribute('aria-pressed',String(id===50));
  hintSlice();locateCutLine()
 }
 const cutButton=(action,label,inside,v='',more='')=>`<button type="button" aria-label="${label}" data-a="${action}" data-v="${v}" ${more}>${inside}</button>`;
 function writeCutControls(p){
  const axis=picking.axis;
  picking.layers=cutOptions(axis);
  const inner=picking.layers.length>0;
  $('top').querySelector('.partTitle').textContent=axis.start?'新芽選位':'砍頭選位';
  $('side').innerHTML=`<div class="sliceLens">
   ${cutButton('cutLens','放大莖段','<b>＋</b><small>放大</small>')}
   <output id="cutScale" aria-label="鏡頭倍率"></output>
   ${cutButton('cutBack','縮小莖段','<b>−</b><small>縮小</small>')}
   </div>${cutButton('cutFrame','全株或回到近看','全株','','id="showWhole"')}
   ${cutButton('pieceSpin','轉盆一圈','360°')}
   ${cutButton('cutReveal','顯示葉片著生處','看莖','','id="showJoints" aria-pressed="false"')}`;
  $('message').innerHTML=`<div class="sliceReadout">
   ${cutButton('fineCut','降低零點一格','−<small>0.1</small>',-.1)}
   <div role="status"><b id="aimTitle"></b><small id="aimText"></small></div>
   ${cutButton('fineCut','升高零點一格','＋<small>0.1</small>',.1)}
  </div>`;
  $('tools').innerHTML=`<div class="cutPick sliceTools">
   ${cutButton('cyclePart','降低切點五格',Wharf.icon('down'),-1)}
   ${cutButton('midCut','選擇莖中段','莖中','','id="jumpStem"')}
   ${inner?cutButton('cutLayer','先選葉數相近的間隙，再逐層往上','葉間','','id="jumpLayer"'):''}
   ${cutButton('cyclePart','升高切點五格',Wharf.icon('up'),1)}
   <button type="button" id="commitSlice" disabled><span>預覽</span></button>
  </div>`;
  const pip=(n,kind)=>`<i class="railTick ${kind}" style="bottom:${railPosition(axis,n)}%"></i>`;
  const stems=axis.nodes.map(l=>pip(Math.min(95,Math.max(5,100*l.h/axis.stem)),'low')).join('');
  const tiers=axis.span?[...new Set(axis.rows.filter(l=>l.h>=0&&l.h<=axis.span).map(l=>Math.max(101,Math.min(199,Math.round(1000+l.h/axis.span*1000)/10))))].map(n=>pip(n,'high')).join(''):'';
  $('spots').innerHTML=`<div class="railWindow" id="axisWind"><div id="traceStem"></div><div id="traceCrown"></div><div id="axisRuler"></div><div id="aimLine" aria-hidden="true"></div></div>
  <div class="sliceHint">↕ 選位　↔ 轉盆　⤢ 縮放</div>
  <div id="cutRail" role="slider" tabindex="0" aria-label="砍頭切點" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="${axis.span?189:90}">
   <b>${axis.span?'葉間':'頂'}</b><div id="railZone" class="${axis.span?'twoZones':''}">${stems}${tiers}<i id="railKnob">↕</i></div><b>莖底</b>
  </div>`;
  $('cutRail').style.setProperty('--join',railPosition(axis,95)+'%');
  $('cutRail').addEventListener('keydown',e=>{
   const offset=({ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:5,PageDown:-5})[e.key];
   if(offset){e.preventDefault();stepAim(offset*(e.altKey&&Math.abs(offset)===1?.1:1))}
   if(e.key==='Home'||e.key==='End'){e.preventDefault();aimAt(e.key==='Home'?5:axis.span?199:95)}
  });
  updateAim()
 }
 function locateCutLine(){
  if(picking?.type!=='cut'||!$('cutRail'))return;
  const frame=view.cutProjection();if(!frame)return;
  const {pos,unit,zoom,full}=frame;
  $('cutScale').textContent=Number(zoom.toFixed(1))+'×';
  $('showWhole').textContent=full?'近看':'全株';
  $('side').querySelector('[data-a="cutLens"]').disabled=zoom>=15.99;
  $('side').querySelector('[data-a="cutBack"]').disabled=zoom<=1;
  const axis=picking.axis;
  function segment(el,n,m){
   const a=view.axisProjection(G.axisHeight(axis,n)),b=view.axisProjection(G.axisHeight(axis,m));
   el.style.left=a.x+'px';el.style.top=a.y+'px';
   el.style.height=Math.hypot(b.x-a.x,b.y-a.y)+'px';
   el.style.transform='translateX(-50%) rotate('+Math.atan2(a.x-b.x,b.y-a.y)+'rad)'
  }
  segment($('traceStem'),5,95);
  if(axis.span)segment($('traceCrown'),101,199);
  else $('traceCrown').hidden=true;
  if(picking.joints){
   const ruler=$('axisRuler');
   let previous=Infinity;
   for(const el of ruler.children){
    const level=Number(el.dataset.height),pt=view.axisProjection(level);
    const show=previous-pt.y>5;
    el.hidden=!show;
    if(!show)continue;
    el.style.left=pt.x+'px';el.style.top=pt.y+'px';
    el.classList.toggle('retained',picking.id!=null&&level<=G.axisHeight(axis,picking.id)+1e-8);
    previous=pt.y
   }
  }
  const line=$('aimLine').firstElementChild;
  if(line&&pos){
   line.style.left=pos.x+'px';line.style.top=pos.y+'px';
   line.style.setProperty('--lineW',Math.max(55,Math.min(A.clientWidth-152-Math.abs(pos.x-A.clientWidth*.5)*2,unit*.35))+'px')
  }
 }
 function showJoints(){
  if(picking?.type!=='cut')return;
  const a=picking.axis,active=picking.joints=!picking.joints;
  $('showJoints').setAttribute('aria-pressed',active);
  $('showJoints').textContent=active?'原貌':'看莖';
  view.openSection(active);
  const ruler=$('axisRuler');
  const marks=[...new Set(a.nodes.map(r=>r.h).concat(a.rows.map(r=>a.stem+r.h).filter(y=>y>=a.stem&&y<=a.total)))];
  ruler.innerHTML=active?marks.sort((a,b)=>a-b).map(h=>`<i data-height="${h}"></i>`).join(''):'';
  $('showJoints').setAttribute('aria-label',active?'恢復前排葉片':'暫藏前排葉，查看葉片著生處');
  hintSlice();
  ruler.classList.toggle('active',active);
  locateCutLine()
 }
 function railPick(y){
  const r=$('railZone').getBoundingClientRect();
  const f=Math.max(0,Math.min(1,(r.bottom-y)/r.height));
  const a=picking.axis,low=G.axisHeight(a,5),high=G.axisHeight(a,a.span?199:95);
  return G.levelAt(a,low+f*(high-low),10)
 }
 function cuttingBar(p){
  const w=G.afterCut(p);
  if(activeSides(p)){
   const badge=(name,text,alert)=>careButton('woundView',Wharf.icon(name==='top'?'leaf':'pot')+text,name,alert?'warn':'');
   const right=G.topLive(p)?badge('top',G.topTrouble(p)?'搶救頂芽':G.pieceLimit(p)?'頂芽取葉':'看頂芽',G.topTrouble(p)):'';
   $('top').innerHTML+=`<div class="cutPair">${badge('base','母樁'+(w.bottom==='soft'?' !':''),w.bottom==='soft')}${right}</div>`
  }
  if(G.hasLoose(p))$('side').innerHTML+=careButton('looseList','🍃 '+p.loose.length,p.id,'trays sprigBadge','aria-label="落葉與頂芽葉插盤"');
  if(G.dried(p,false).length)$('side').innerHTML+=careButton('pickDry','🧹 '+G.dried(p,false).length,'base','trays','aria-label="清掉乾葉"')
 }
 function showWound(side='top',keep=false){
  const p=current();if(!p||!activeSides(p))return work();
  const w=G.afterCut(p),r=G.latestCut(p),top=side==='top'&&G.topLive(p);
  sideUnder=top?'top':'base';$('alert').hidden=true;
  const state=top?w.top:w.bottom,tries=top?w.topCuts:w.bottomCuts;
  picking=null;mode='wounds';dismiss();stopVoice();clearTimeout(gestureTimer);
  $('side').innerHTML=careButton('closerEnd',Wharf.icon('zoom')+'<small>切面</small>','','pieceLens','aria-label="放大或縮小切面"')+careButton('pieceSpin','360°','','trays')+b('repeatCue','sound','聽一次','partVoice',state==='soft'?'cutWound':state==='fresh'?'trimEnds':state==='unrooted'?'usable':'observe');
  $('fx').innerHTML=$('spots').innerHTML=$('message').innerHTML='';
  const opt=(a,t,v='',main=false)=>{
   const mark={woundAct:'wind',trimAsk:'cut',topPluck:'leaf',pickDry:'clear',deskBase:'leaf',finishAsk:'back',stepEnds:'clock',backDesk:'back'}[a];
   return careButton(a,Wharf.icon(mark)+t.replace(/^\S+ /u,''),v,main?'primary':'')
  };
  const tab=(key,text)=>careButton('woundView',text,key,'',`aria-pressed="${sideUnder===key}"`);
  $('top').innerHTML=b('backDesk','back','回工作室')+`<strong class="partTitle artPart">${pretty(p).slice(0,12)}</strong>`+b('cutPanel','book','查看切後紀錄','',0)+`<div class="endsNav">${tab('base',Wharf.icon('pot')+'母樁')}${G.topLive(p)?tab('top',Wharf.icon('leaf')+'頂芽'):''}</div>`;
  const live=top?G.topLeaves(p):G.basal(p),dry=G.dried(p,true);
  let buttons='',tip=top?(G.pieceLimit(p)?'手指轉動，放大看切面':'手指轉動，觀察下方切面'):'觀察留在盆裡的切面';
  const issue=state==='soft'||state==='unrooted';
  if(state==='fresh'){
   const air=top?1:2;
   if(!(w.air&air))buttons+=opt('woundAct','🌬 移到通風處',top?'airTop':'airBase',true);
   else tip='已通風，仍需等下一次觀察';
  }
  if(state==='soft'){
   tip=tries<2?'可修掉軟化段，再等一次':'剩下的莖太短，先留健康葉';
   if(tries<2)buttons+=opt('trimAsk','✂ 修掉軟化段',sideUnder,true)
  }
  if(top){
   if(G.pieceLimit(p))buttons+=opt('topPluck','🍃 挑葉 ×'+live.length,'',!issue);
   if(dry.length)buttons+=opt('pickDry','🧹 乾葉 ×'+dry.length,'top');
   if(issue)buttons+=opt('finishAsk','↩ 放棄這段頂芽');
   if(state==='unrooted')tip='沒有軟化跡象，可把葉片留下育苗';
  }else{
   if(live.length&&G.space(s)>0)buttons+=opt('deskBase','🍃 母樁取葉 ×'+live.length);
   if(state==='watch')tip='修掉的莖段不會長回，留樁複查';
   if(state==='firm')tip='留樁續養，等頂芽處理完再看側芽'
  }
  if(state==='watch'&&practice)buttons+=opt('woundAct','⏳ 看複查','checkBase',true);
  if(state==='fresh'&&practice&&p.phase==='dry')buttons+=opt('stepEnds','⏳ 觀察切口');
  else if(!issue&&state!=='watch')buttons+=opt('backDesk','↩ 回工作室');
  if(G.hasLoose(p))$('side').innerHTML+=careButton('looseList','🍃 '+p.loose.length,p.id,'trays');
  const due=state==='watch'?w.until:state==='fresh'?p.due:null;
  $('tools').innerHTML=`<section class="woundTools"><strong>${top?'頂芽底端':'母樁頂面'} · ${woundLabels[state]}</strong><small>${tip}</small>${due?`<small class="woundClock" data-due="${due}">${remaining(due)}</small>`:''}<div>${buttons}</div></section>`;
  if(top)view.observe({...p,phase:'idle',picking:'tip',topOnly:true});
  else view.observe({...p,phase:'stump',picking:'bottom'});
  save()
 }
 function extraSelect(top,clean){
  const p=current(),ids=clean?G.dried(p,top):G.topLeaves(p);
  if(!ids.length)return;
  picking={type:'leaf',fromTop:top,clean,allowed:ids,id:null,ids:[],basal:false,limit:clean?Math.min(41,ids.length):G.pieceLimit(p)};
  mode='bench';dismiss();stopVoice();clearTimeout(gestureTimer);
  $('top').innerHTML=b('abortPart','back','取消')+`<strong class="partTitle artPart">${clean?'選要清理的乾葉':'從頂芽挑葉'}</strong>`+b('sound',sound.prefs.on?'sound':'mute','聲音');
  $('side').innerHTML=careButton('pieceSpin','360°','','trays');
  if(clean)$('side').innerHTML+=careButton('inspectDry','🔍<small>乾葉</small>','','pieceLens','aria-label="放大這片乾葉"');
  $('spots').innerHTML=$('fx').innerHTML='';drawPart()
 }
 function drawExtra(p){
  const {id,ids,clean,fromTop,limit,allowed}=picking;
  view.observe({...p,phase:'idle',topOnly:fromTop,picking:clean?'tidy':'leaf',allowed,selected:ids,target:id});
  const tag=id==null?clean?'選褐色乾葉':'點活葉或按左右箭頭':G.leafKey(id);
  $('message').innerHTML=`<div class="bubble partTip">${net&&!clean?budPicker(p):''}<span>${tag} · 已選 ${ids.length} / ${limit}<br><small>${clean?'只清乾葉，不會送去葉插':'留住葉基 · 再點取消'}</small></span></div>`;
  $('tools').innerHTML=`<div class="bar pruning">${b('cyclePart','left','上一片','',-1)}${id!==null?b('togglePart',ids.includes(id)?'close':'add','選取或取消'):b('abortPart','close','取消')}${ids.length?careButton('commitPart',Wharf.icon(clean?'clear':'leaf')+(clean?'清掉 ':'取下 ')+ids.length+' 片','','pluckAll',`aria-label="${clean?'清掉乾葉':'送去葉插'}"`):''}${b('cyclePart','right','下一片','',1)}</div>`
 }
 async function actionExtra(cmd){
  if(busy)return false;
  const p=current();if(!p||p.offer)return false;
  if(!G.enough(s,G.needs(p,cmd))){picking=null;work();restock(p,cmd);return false}
  if(net){
   const id=p.id;
   if(!await request({op:'act',id,action:cmd}))return false;
   s.focus=id
  }else if(!(practice?G.act(s,p,cmd,now()):G.timed(s,p,cmd,now()))){alertBox('先查看目前狀態與可用盆位');return false}
  save();return true
 }
 async function commitExtra(){
  const a=picking,{fromTop,clean,ids}=a;
  if(!ids.length)return;
  const first=(current().leafSerial||0)+1;
  if(!await actionExtra((clean?fromTop?'topDry':'cleanDry':'topLeaf')+':'+ids.join(',')))return;
  sound.fx(clean?'weed':'pluck');picking=null;
  if(clean){if(fromTop)showWound();else work();alertBox('🧹 清掉 '+ids.length+' 片乾葉');return}
  work();looseList(current().id,first)
 }
 async function woundAction(cmd){
  if(!await actionExtra('wound:'+cmd))return;
  sound.fx(cmd.startsWith('trim')?'snip':'settle');
  if(cmd==='finishTop')return work();
  showWound(cmd.endsWith('Base')?'base':'top')
 }
 async function tickExtra(){
  if(busy||pointer||modal.open)return;
  const el=$('tools').querySelector('[data-due]');
  if(!el)return;
  const due=+el.dataset.due;
  if(due>now()){el.textContent=remaining(due);return}
  const p=current();if(!p)return;
  if(net){
   if(performance.now()<nextCheck)return;
   nextCheck=performance.now()+4000;
   if(!await request({op:'join'}))return;
   s.focus=p.id
  }else G.sync(s,now());
  if(mode==='wounds')showWound(sideUnder);else if(mode==='loose')looseBench(looseID)
 }
 function openPaper(stage='dry',start=false){
  const p=current();if(!p)return;
  if(start){
   const loose=mode==='loose'?G.looseItem(p,looseID):null;
   const id=loose?.leaf??picking?.id??picking?.allowed?.[0]??G.dried(p,false)[0];
   if(id==null)return;
   const source=loose?G.looseSource(p,loose):picking?.fromTop?G.crownPiece(p):p;
   paperFrom={id,source,mode,pick:picking};
   picking=null;stopVoice();dismiss();clearTimeout(gestureTimer);$('alert').hidden=true;
   $('fx').innerHTML=$('message').innerHTML=$('spots').innerHTML='';
   mode='paper'
  }
  if(!paperFrom)return;
  const {source,id}=paperFrom;
  const labels={mature:'飽滿',fading:'消耗',dry:'乾癟'};
  $('top').innerHTML=b('exitPaper','back','回去')+'<strong class="partTitle artPart">'+G.profile(source).name+'　'+G.leafKey(id)+'</strong>'+careButton('paperWhy','？');
  $('side').innerHTML=careButton('pieceSpin','360°','','trays')+b('repeatCue','sound','聽提示','partVoice',stage==='dry'?'papery':'observe');
  $('tools').innerHTML=`<section class="woundTools paperTools"><strong>🍂 同一葉形 · 外觀對照</strong><small>${stage==='dry'?'乾縮老葉只清理，無法送去葉插':stage==='fading'?'厚度變薄，邊緣開始皺起':'原本的葉型示意'}</small><div>${Object.entries(labels).map(([key,name])=>careButton('paperStage',name,key,key===stage?'primary':'',`aria-pressed="${key===stage}"`)).join('')}</div>${careButton('exitPaper','↩ 回去看原株或落葉')}</section>`;
  view.observe({...p,phase:'idle',picking:'paper',paper:{source,id,stage}})
 }
 function exitPaper(){
  const from=paperFrom;paperFrom=null;
  if(from?.mode==='loose')return looseBench(looseID);
  if(from?.pick?.clean){
   extraSelect(from.pick.fromTop,true);
   if(picking){picking=from.pick;drawPart()}return
  }
  work()
 }
 function surgeryActions(a,v){
  const p=current();
  if(a==='inspectDry')openPaper('dry',true);
  else if(a==='paperStage'&&mode==='paper')openPaper(v);
  else if(a==='exitPaper')exitPaper();
  else if(a==='paperWhy')open('乾葉的線索','<p>這是同一葉型的三種外觀示意。厚度和皺褶沒有實測比例。健康蓮座也會自然消耗下葉，少數老葉乾掉不能單獨判定缺水或生病。</p><a target="_blank" rel="noopener" href="https://yardandgarden.extension.iastate.edu/how-to/common-problems-and-issues-succulents">愛荷華州立大學 · 下葉乾枯與異常</a>');
  else if(a==='cutLens'&&picking?.type==='cut')view.cutZoom(1.65);
  else if(a==='cutBack'&&picking?.type==='cut')view.cutZoom(1/1.65);
  else if(a==='cutFrame'&&picking?.type==='cut')view.cutZoom(0,!view.cutProjection()?.full);
  else if(a==='cutReveal'&&picking?.type==='cut')showJoints();
  else if(a==='cutLayer'&&picking?.type==='cut')nextLayer();
  else if(a==='fineCut'&&picking?.type==='cut')stepAim(+v);
  else if(a==='closerEnd')view.showEnd();
  else if(a==='pieceSpin')view.orbit();
  else if(a==='midCut'&&picking?.type==='cut')aimAt(50);
  else if(a==='backDesk')work();
  else if(a==='woundView')showWound(v);
  else if(a==='woundAct')woundAction(v);
  else if(a==='stepEnds'&&practice){work();act('clock')}
  else if(a==='trimAsk'&&mode==='wounds'){
   const top=v==='top',w=G.afterCut(p),r=G.latestCut(p);
   const count=G.trimLeaves(p,top);
   open(top?'修短頂芽底端？':'修短母樁頂面？',`<p>修掉軟化段，留下的莖會更短。兩個切面分開照護。修切後需要重新觀察，仍可能沒有恢復。</p>${count?`<p>有 ${count} 片葉連在這段上。可以先取消，留下能用的葉片。</p>`:''}${btn('woundAct','✂ 確認修切',top?'trimTop':'trimBase')}${btn('close','↩ 先不修')}`)
  }
  else if(a==='finishAsk')open('結束頂芽搶救？',`<p>放棄後無法再取這顆頂芽上的葉子。已經取下的葉片和原來的母樁會保留。</p>${G.pieceLimit(p)?btn('topPluck','🍃 先留下健康葉'):''}${btn('woundAct','結束頂芽搶救','finishTop')}${btn('close','取消')}`);
  else if(a==='topPluck')extraSelect(true,false);
  else if(a==='pickDry')extraSelect(v==='top',true);
  else if(a==='deskBase'){work();choosePart('leaf',true)}
  else if((a==='abortPart'||a==='home')&&picking?.allowed){if(picking.fromTop)showWound();else work()}
  else if(a==='commitPart'&&picking?.allowed)commitExtra();
  else if(a==='looseList'){
   if(mode!=='yard'&&mode!=='loose')yardOrigin=0;
   looseList(+v||p?.id)
  }
  else if(a==='looseSelect'){const [id,n]=v.split(',').map(Number);openLeaf(id,n)}
  else if(a==='looseAct')doLoose(v);
  else return false;
  return true
 }
 const looseWords={whole:'葉基完整',noBud:'沒帶到芽點',rootOnly:'只有根，沒成苗',floor:'留在地面',dry:'等葉基穩定',ready:'可以放盤',rooting:'等待發根',roots:'已有新根',bud:'已經出芽',rot:'變暗腐爛',spent:'乾縮未發根',broken:'葉基破損',dryLeaf:'乾枯葉',unverified:'未開放葉插',damaged:'葉片受損'};

 function looseList(id,first){
  const p=G.by(s,id);if(!p?.loose?.length)return work();
  const rows=[...p.loose].sort((a,b)=>Number(b.id>=first)-Number(a.id>=first));
  const cards=rows.map(r=>`<button data-a="looseSelect" data-v="${p.id},${r.id}" class="looseCard">
   <i class="folioArt" data-leaf-print="${r.id}" aria-hidden="true"></i>
   <span class="folioName"><b>${G.leafKey(r.leaf)}</b><small>${G.litterReasons[r.cause]}${r.budCheck&&!r.onFloor&&r.quality==='whole'?' · 帶芽點':''}</small></span>
   <span class="folioTask">${looseWords[r.step]} ${Wharf.icon('right')}</span></button>`).join('');
  const back=looseBack(p)?btn('backYard',Wharf.icon('back')+'回地面'):btn('enter',Wharf.icon('pot')+'回原盆',id);
  open('落葉與葉插 · #'+id,`<div class="plantFolio">
    <div class="fallenGrid">${cards}</div>
    <div class="folioLinks">${slipLink(p).replace('📒 ',Wharf.icon('journal'))}${back}</div>
    <details class="folioAside"><summary>${Wharf.icon('info')}葉插小記</summary>
     <p>每片葉各自生長，落地也可能發根、乾縮或腐爛。</p>
     <p>沒帶到芽點、葉基破損、已乾枯或未核實的種類不入盤。</p>
     <small>待處理 ${p.loose.length} ／ ${p.loose.length+G.emptyTray(p)} 片</small>
    </details></div>`);
  const queue=Array.from(modal.querySelectorAll('[data-leaf-print]'));
  function drawLeaf(){
   const el=queue.shift();if(!el?.isConnected||!modal.open)return;
   const r=G.looseItem(p,+el.dataset.leafPrint);
   if(r)el.style.backgroundImage=`url("${view.portrait({...p,looseView:r})}")`;
   if(queue.length)requestAnimationFrame(drawLeaf)
  }
  drawLeaf()
 }
 function openLeaf(id,n){
  const q=G.by(s,id);if(!q||q.offer||!G.looseItem(q,n))return;
  if(q.park)G.visit(s,q.park[0]);s.focus=id;looseBench(n)
 }
 function looseBench(n){
  const p=current(),r=G.looseItem(p,n);
  if(!r)return work();
  picking=null;mode='loose';wakeWeather();looseID=n;dismiss();stopVoice();clearTimeout(gestureTimer);
  $('fx').innerHTML=$('spots').innerHTML=$('message').innerHTML='';
  const idx=p.loose.indexOf(r),len=p.loose.length;
  const prev=careButton('looseSelect',Wharf.icon('left'),p.id+','+p.loose[(idx+len-1)%len].id,'','aria-label="上一片"');
  const next=careButton('looseSelect',Wharf.icon('right'),p.id+','+p.loose[(idx+1)%len].id,'','aria-label="下一片"');
  $('top').innerHTML=b(looseBack(p)?'backYard':'backDesk','back',looseBack(p)?'回地面':'回原盆')+
   `<strong class="partTitle artPart">${G.profile(p).name} #${p.id}</strong>`+
   careButton('looseList',Wharf.icon('leaf')+' '+len,p.id,'trays',`aria-label="落葉與葉插，共 ${len} 片"`)+
   `<div class="endsNav leafNav">${len>1?prev:''}<span>${len>1?`${idx+1} / ${len}　`:''}${G.leafKey(r.leaf)}</span>${len>1?next:''}</div>`;
  $('side').innerHTML=careButton('pieceSpin','360°','','trays');
  $('side').innerHTML+=b('repeatCue','sound','聽提示','partVoice',['dryLeaf','spent'].includes(r.step)?'papery':r.onFloor?'fallen':r.step==='roots'?'root':r.step==='bud'?'pot':'observe');
  if(net)$('side').innerHTML+=sunButton(p,r.id);
  if(['dryLeaf','spent'].includes(r.step))$('side').innerHTML+=careButton('inspectDry',Wharf.icon('survey')+'<small>乾癟</small>','','pieceLens');
  const opt=(op,icon,text,main=false)=>careButton('looseAct',Wharf.icon(icon)+text,op,main?'primary':'');
  let controls='',hint=r.onFloor?(r.wet?'地面潮濕':'地面乾爽'):'';
  if(r.onFloor&&['floor','roots','bud'].includes(r.step))controls+=opt('pick','basket','撿起來',true);
  if(['dry','floor','rooting','roots'].includes(r.step)){
   if(practice)controls+=opt('wait','clock',r.step==='floor'?'留在地上':'下一幕',!r.onFloor);
   else controls+=careButton(looseBack(p)?'backYard':'backDesk',Wharf.icon('back')+'稍後再看')
  }else if(r.step==='ready')controls+=opt('plant','tray','放上育苗盤',true);
  else if(r.step==='bud')controls+=opt('pot','pot','分盆',true);
  else{controls+=opt('clear','clear','清理這一片',true);hint='無法葉插'}
  $('tools').innerHTML=`<section class="woundTools leafTools"><strong>${r.budCheck&&['dry','ready','rooting'].includes(r.step)?'帶芽點 · ':''}${looseWords[r.step]}${hint?` · ${hint}`:''}</strong>${r.until?`<small data-due="${r.until}">${remaining(r.until)}</small>`:''}<div>${controls}</div></section>`;
  view.observe({...p,phase:'idle',looseView:r,picking:'loose'});save()
 }
 async function doLoose(op){
  if(mode!=='loose')return;
  const p=current(),r=G.looseItem(p,looseID);if(!r)return;
  if(op==='pot'&&G.space(s)<1)return alertBox('先整理花園，留一個盆位');
  if(!await actionExtra('loose:'+op+':'+looseID))return;
  sound.fx(op==='pot'?'unfurl':op==='pick'?'pluck':'settle');
  const q=current();
  if(op==='pot'){
   const child=G.by(s,q.offspring.at(-1));if(looseBack(q))yardMain(q);else work();
   open('葉片住進新盆',`<div class="pair plantOrigin"><figure><img src="${view.portrait(q)}" alt=""><figcaption>親株 #${q.id}</figcaption></figure><figure><img src="${view.portrait(child)}" alt=""><figcaption>小苗 #${child.id}</figcaption></figure></div><p class="seedOrigin">${child.reason}</p>${btn('enter',Wharf.icon('sprout')+'看小苗',child.id)}${G.hasLoose(q)?btn('looseList',Wharf.icon('leaf')+'看其他葉片',q.id):''}${btn('close',Wharf.icon('back')+'回親株')}`)
  }else if(op==='clear'){
   if(looseBack(q))yardMain(q);else {work();if(G.hasLoose(q))looseList(q.id)}
  }else looseBench(looseID)
 }
