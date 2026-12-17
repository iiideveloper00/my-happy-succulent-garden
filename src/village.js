// A fresh, self-contained teaching bench. No market, money, network, or career rewards.
async function startVillage(A){
 const G=Garden,V=VillageStory(G),vault=GardenVault(V.slot,true),sound=GardenSound;
 const now=()=>Date.now(),stored=await vault.load();
 if(stored===false)return;
 let s=stored||V.fresh(now()),view,active=0,suppressUntil=0;
 const elem=id=>document.getElementById(id);
 const villageLink='?village&topics';
 const sign=k=>Wharf.icon(({book:'journal',whole:'leaf',repot:'pot',several:'zones',split:'offset',hand:'gesture'})[k]||k);
 A.className='newVillage';
 A.innerHTML=`<canvas id="view" aria-label="可左右轉動的教學植株"></canvas>
 <div class="villageStrip"><a data-a="welcome" href="?welcome" aria-label="回入口">${sign('back')}</a><button data-a="menu" class="vTour">新手村 ${sign('book')}</button><button class="vMusic" data-a="sound" aria-label="切換音效"></button><a class="vStart" data-a="start" href="?start&amp;market">進入花園</a></div>
 <div class="vProgress"></div><div class="vPlace">${sign('clock')}<time></time><span>100×</span></div>
 <div id="tourCue" aria-hidden="true"></div><section id="vPanel" aria-live="polite"></section>
 <dialog id="modal"></dialog>`;
 const c=elem('view'),modal=elem('modal'),panel=elem('vPanel');
 const at=sel=>A.querySelector(sel);
 const linkbar=`<nav class="entryLinks"><a href="${villageLink}" data-a="topics">更多教學</a><a href="?start&amp;market" data-a="start">進入花園</a></nav>`;
 function drawSound(){at('.vMusic').innerHTML=sign(sound.prefs.on?'sound':'mute')}
 function menu(title,body){
  modal.innerHTML=`<div class="head"><strong>${title}</strong><button data-a="dismiss" aria-label="關閉">${sign('close')}</button></div><div class="inside">${body}</div>`;
  if(!modal.open)modal.showModal()
 }
 function resetAsk(){
  menu('重玩入門故事？',`<p>只重設這四個教學任務。其他主題和自己的花園都會保留。</p><button data-a="retry" class="merch">重新開始</button><button data-a="dismiss" class="merch">先不要</button>`)
 }
 function help(){
  const i=V.active(s)[0];
  menu('新手村 · 100×',`<div class="vStops">${V.units.slice(0,4).map((x,k)=>`<div>${sign(['water','leaf','cut','offset'][k])}<b>${k+1}　${x}</b><em>${k<i?'完成':k===i?'現在':'接下來'}</em></div>`).join('')}</div>
  <p>跟著小手操作。現實 1 秒等於這裡的 100 秒。教學用短時間示範順利成活的案例。遇到要你選擇的地方，會停在那裡等你。</p><p>這裡材料由花房提供。自己的花園走 10 倍時間，成活、變異和側芽數都會變化，進度分開保存。</p>${linkbar}
  <button class="merch" data-a="reset">重玩入門故事</button>`)
 }
 try{view=new View(c)}catch{
  A.innerHTML='<p class="fatal">請用開啟 WebGL 的 Chrome 或 Safari 進入。<br><a href="?welcome">回入口</a></p>';return
 }
 if(!V.valid(s)){
  menu('這一段暫時讀不進來',linkbar+'<button data-a="reset" class="merch">重玩入門故事</button>');
  A.querySelector('[data-a=reset]').onclick=()=>{resetAsk();at('[data-a=retry]').onclick=()=>{s=V.fresh(now());vault.write(JSON.stringify(s)).then(()=>location.reload())}};
  return
 }
 function save(){G.record(s);vault.write(JSON.stringify(s))}
 function soundAction(key){
  const fx=({hello:'water',take:'pluck',line:'snip',offset:'pluck',pot:'unfurl',crownPot:'unfurl',sidePot:'unfurl',settled:'unfurl'})[key];
  sound.fx(fx||'settle')
 }
 function change(k,arg){
  if(modal.open||active)return;
  const stage=s.village.stage;
  if(k!=='due'&&k!=='split'&&k!==stage)return;
  if(!V.transition(s,k,now(),arg))return;
  if(k!=='due')soundAction(stage);
  const effect=stage==='line'?'cut':stage==='hello'?'water':['baby','see','aim','pick','fresh','take','group','choice'].includes(k)?'':'grow';
  active=1;save();render(effect);active=0
 }
 function cue(){
  if(!view||!elem('tourCue'))return;
  const k=s.village.stage,r=elem('tourCue');
  if(k==='aim'||k==='line'){
   const mark=view.cutMark(V.subject(s),50);
   r.style.left=mark.x+'px';r.style.top=mark.y+'px'
  }else{r.style.left='50%';r.style.top='48%'}
 }
 function display(t){
  at('.vPlace time').textContent=V.time(s,t);
  if(!V.duration(s))return;
  const remain=V.remaining(s,t);
  if(!remain&&!active&&!modal.open&&!document.hidden){change('due');return}
  const bar=at('.vElapsed');
  if(bar){bar.value=1-remain/V.duration(s);at('.vSeconds').textContent=remain?Math.ceil(remain/(V.rate*1000))+' 秒':'已到時間'}
 }
 function button(key,label,icon,main=true){
  return `<button data-a="learn" data-v="${key}" class="vAction ${main?'vLead':''}">${sign(icon)}<span>${label}</span>${main?'<i class="vHand">'+sign('hand')+'</i>':''}</button>`
 }
 function render(effect=''){
  const j=s.village,k=j.stage,p=V.subject(s);
  const [part,who,headline,guide,icon,label]=V.active(s);
  const end=k==='finish',waiting=V.duration(s)>0,select=k==='pick'||k==='take',cut=k==='aim'||k==='line';
  const model=select?{...p,picking:'leaf',target:j.selected??null,selected:j.selected==null?[]:[j.selected]}:
   cut?{...p,picking:'cut',cutFull:true,target:k==='line'?50:null}:p;
  A.dataset.stage=k;
  view.observe(model,effect);
  elem('tourCue').innerHTML=k==='aim'?'<span class="vRing"></span>':k==='line'?'<span class="vLine"></span>':'';
  cue();drawSound();
  at('.vProgress').innerHTML=`<span>${end?'✓':part+1+' / 4'}　${V.units[part]}</span><div>${V.units.slice(0,4).map((u,i)=>`<i class="${i<part?'vDone':i===part?'vNow':''}"></i>`).join('')}</div>`;
  let body=guide,buttons='';
  if(k==='group')body=j.decision==='keep'?'六頭留在一起，慢慢長成大群生。':'分出五盆。母樁也留下了一頭。';
  if(k==='take')body=G.leafKey(j.selected)+' · 再點其他葉可以改選。';
  if(k==='finish'){
   body='你親手養出 '+j.made.length+' 盆。'+(j.decision==='keep'?'七福神留了六頭群生。':'五株側芽都已分盆。');
   buttons=`<div class="vBabies">${j.made.map(id=>`<img alt="${G.profile(G.by(s,id)).name}" src="${view.portrait(G.by(s,id))}">`).join('')}</div><nav class="vActions"><a href="${villageLink}" data-a="topics" class="vAction">${sign('book')}其他教學</a><a class="vAction vLead" data-a="start" href="?start&amp;market">${sign('plant')}進入花園</a></nav>`
  }else if(waiting){
   buttons='<div class="vWait">'+sign('clock')+'<progress class="vElapsed" value="0" max="1"></progress><b class="vSeconds"></b></div>'
  }else{
   buttons='<div class="vActions">'+button(k,label,icon,k!=='choice')+(k==='choice'?button('split','分出去','split',false):'')+'</div>'
  }
  panel.innerHTML=`<strong>${headline}</strong><span>${body}</span>${buttons}<small>${end?'紀念盆留在新手村 · 自己的花園走 10 倍時間':'教學示範 · 100 倍時鐘 · 成長過程已縮短'}</small>`;
  if(waiting||k==='choice')at('.vProgress span').title=G.profile(p).name;
  if(sound.prefs.auto&&sound.prefs.on&&sound.prefs.speech&&k!=='finish'){
   const phrase=({hello:'water',fresh:'leaf',pick:'choose',take:'pluck',plant:'tray',bud:'root',pot:'pot',see:'cut',aim:'snip',line:'snip',ends:'dry',crownPot:'pot',shoot:'sprout',choice:'choice',sideTray:'tray',offset:'offset'})[k];
   if(phrase&&sound.prompts[phrase])sound.speak(phrase)
  }
  display(now())
 }
 function showSelection(id){
  if(s.village.stage==='pick')change('pick',id);
  else if(s.village.stage==='take'&&G.leaves(V.subject(s)).includes(id)){
   s.village.selected=id;save();render()
  }
 }
 A.addEventListener('click',e=>{
  const b=e.target.closest('button[data-a]');if(!b)return;
  const {a,v}=b.dataset;
  if(a==='dismiss')modal.close();
  if(a==='menu')help();
  if(a==='reset')resetAsk();
  if(a==='retry'){modal.close();s=V.fresh(now());save();render()}
  if(a==='sound'){sound.set('on',!sound.prefs.on);drawSound()}
  if(a==='learn'&&performance.now()>=suppressUntil){
   if(v==='pick')showSelection(G.leaves(V.subject(s))[0]);
   else change(v);
   suppressUntil=performance.now()+180
  }
 });
 let touch;
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);touch={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}});
 c.addEventListener('pointermove',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
  if(!touch.drag&&Math.hypot(dx,dy)<6)return;
  touch.drag=true;view.drag(dx,dy);touch.x=e.clientX;touch.y=e.clientY
 });
 c.addEventListener('pointercancel',()=>touch=null);
 c.addEventListener('pointerup',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const tap=!touch.drag;touch=null;if(!tap)return;
  const k=s.village.stage;
  if(!['aim','pick','take'].includes(k))return;
  const r=c.getBoundingClientRect(),hit=view.hit(V.subject(s),e.clientX-r.left,e.clientY-r.top);
  if(hit===undefined)return;
  if(k==='aim')change('aim');else showSelection(hit)
 });
 view.onRender(cue);
 save();render();
 setInterval(()=>{if(!document.hidden)display(now())},125);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)display(now())})
}
