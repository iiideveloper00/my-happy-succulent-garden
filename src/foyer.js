// The first screen needs no network or renderer in the Android app.
const GardenDoor=(()=>{
 const by=id=>document.getElementById(id),hall=by('entryHall'),game=by('game'),sheet=by('doorSheet'),wait=by('doorWait');
 const params=new URLSearchParams(location.search),secure=window.isSecureContext&&['http:','https:'].includes(location.protocol);
 const read=(name,fallback='')=>{try{return localStorage.getItem(name)??fallback}catch{return fallback}};
 const store=(name,value)=>{try{localStorage.setItem(name,value);return true}catch{return false}};
 const parse=(name)=>{try{return JSON.parse(read(name,'{}'))||{}}catch{return {}}};
 let target='',room='',lite=false,starting=false,loaded=false,previewOnly=false,timer,activeOptions=null;
 const action=(a,t,main=false)=>'<button type="button" class="'+(main?'doorMain':'doorSoft')+'" data-door="'+a+'">'+t+'</button>';
 const nav=(url,t)=>'<a class="doorSoft" href="'+url+'">'+t+'</a>';
 const home=nav('?welcome','回到首頁');
 const prefs=parse('garden.interface.v3'),systemQuiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!['auto','high','mid','low'].includes(prefs.quality))prefs.quality='auto';
 const quality=()=>prefs.quality!=='auto'?prefs.quality:(navigator.deviceMemory<=3||navigator.hardwareConcurrency<=4?'low':'mid');
 const reduced=()=>!!prefs.still||systemQuiet();
 function reflect(){
  document.documentElement.classList.toggle('stillGarden',reduced());
  document.documentElement.dataset.gardenDetail=quality()
 }
 reflect();
 const vibrate=pattern=>{if(prefs.vibration&&navigator.vibrate&&!document.hidden)try{navigator.vibrate(pattern)}catch{}};
 const resumeKey=()=> 'garden.solo.last.v1';
 const roomMemo=r=>parse(resumeKey(r));
 const soundName='plan30.succulent.sound.v2';
 const soundOn=()=>parse(soundName).on===true;
 function panel(title,body,back=true){
  sheet.innerHTML='<header><h2></h2>'+(back?'<button type="button" class="doorClose" data-door="cancel" aria-label="關閉">×</button>':'')+'</header>'+body;
  sheet.querySelector('h2').textContent=title;
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0
 }
 const line=(a,t)=>'<div class="doorLine"><b>'+a+'</b><small>'+t+'</small></div>';
 /* COFFEE */
 /* STORE_POLICY */function options(){
  const toggle=(key,t,on)=>'<label class="doorToggle">'+t+'<input type="checkbox" data-opt="'+key+'" '+(on?'checked':'')+'></label>';
  const before=prefs.quality;
  panel('花園偏好','<label class="doorToggle">3D 畫質<select data-opt="quality" aria-label="畫質">'+
   [['auto','自動'],['low','省電'],['mid','均衡'],['high','細緻']].map(([k,n])=>'<option value="'+k+'" '+(prefs.quality===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
   toggle('on','遊戲聲音',soundOn())+toggle('vibration','操作震動',prefs.vibration)+toggle('still','減少動態效果',reduced())+toggle('coach','園藝助手',prefs.coach!==false)+toggle('automatic','泡盆預設自動提起',prefs.automatic!==false)+
   '<small>省電模式減少陰影與粒子。震動依裝置支援。開啟系統減少動態時會沿用系統偏好。</small><p id="optionNote" role="status"></p>'+/* STORE_LINK */action('cancel','完成',true));
  if(systemQuiet())sheet.querySelector('[data-opt=still]').disabled=true;
  activeOptions=before
 }
 function modes(){
  panel('溫室的時光',line('我的花園　10×','買苗、繁殖、布置和接任務。想空出架位，可以把多肉賣回商店。')+line('新手村　100×','試種第一盆，跟著四個小任務認識繁殖。進度獨立，沒有商店。')+'<p>左右滑動換封面，點盆栽就進園。花園會存在這台裝置。</p>'+action('twod','使用輕量花園')+action('cancel','知道了',true))
 }
 function supported(){
  try{
   const c=document.createElement('canvas'),attrs={powerPreference:'low-power',antialias:false};
   const gl=c.getContext('webgl2',attrs)||c.getContext('webgl',attrs);
   if(!gl||gl.isContextLost())return false;
   gl.getExtension('WEBGL_lose_context')?.loseContext();return true
  }catch{return false}
 }
 function failure(kind='graphics'){
  clearTimeout(timer);wait.hidden=true;starting=false;
  if(target==='viewer'){
   target='';
   panel('暫時看不到 3D','<p>確認瀏覽器的 WebGL 設定後，可以再試一次。</p>'+action('viewer','再試一次')+action('cancel','回到封面',true));
   return
  }
  const lesson=['lesson','village'].includes(target);
  const message=kind==='load'?['花園沒有載完','請重新開啟，保留這台裝置上的遊戲資料。']:
   kind==='lost'?['畫面暫時中斷','瀏覽器中斷了 3D 顯示。重新開啟會核對已儲存的進度，沒有再送一次操作。']:
   ['這裡暫時看不到 3D','瀏覽器未能啟動 WebGL。可以先用輕量畫面，或開啟硬體加速後重新檢測。'];
  panel(message[0],'<p>'+message[1]+'</p>'+action('retry',kind==='graphics'?'重新檢測':'重新載入',true)+
   (kind==='load'&&lite?'':action('twod',lesson?'輕量新手村':'輕量花園'))+
   '<details><summary>相容性與進度</summary><small>請更新 Android System WebView、Chrome 或 Safari。省電模式仍需要 WebGL，輕量花園可沿用同一份存檔做基本照護。</small></details>'+home,false);
  sheet.dataset.required='true'
 }
 async function launch(to,forceLite=false,confirmed=false){
  if(starting)return;
  if(!secure||!['garden','lesson','village','viewer'].includes(to))return;
  if(to==='garden'&&!confirmed&&previousGarden())return separateSaves(forceLite);
  room='';target=to;lite=forceLite;
  if(sheet.open)sheet.close();delete sheet.dataset.required;
  if(!forceLite&&!supported())return failure();
  if(loaded&&(!previewOnly||forceLite)){
   // Discard stale renderer handlers after a lost context. Never replay
   // a command across a reload.
   const u=new URL(location.href);
   u.searchParams.set('resumeView',to);
   if(forceLite)u.searchParams.set('lite','1');else u.searchParams.delete('lite');
   location.replace(u.href);return
  }
  starting=true;wait.hidden=false;wait.querySelector('b').textContent=forceLite?'打開照護簿':'載入溫室';
  const ready=async()=>{
   loaded=true;clearTimeout(timer);
   wait.querySelector('b').textContent='準備工作台';
   try{
    if(forceLite?typeof openLightGarden!=='function':typeof startGardenApp!=='function')return failure('load');
    if(to==='viewer'){
     previewOnly=true;starting=false;wait.hidden=true;
     GardenGate.inspect(sheet,caption.textContent,covers.map(c=>c[1]));target='';return
    }
    previewOnly=false;
    game.hidden=false;hall.hidden=true;
    if(to==='garden'&&!params.has('start'))history.replaceState(null,'',location.pathname+'?start');
    if(forceLite)await openLightGarden(game,to,room);
    else await startGardenApp();
    starting=false;
    if(to==='garden'&&swAvailable())setTimeout(()=>prepareOffline(),1800)
   }catch(err){console.warn('Garden startup',err?.name);failure('load')}
  };
  if(previewOnly)return ready();
  const bundle=document.createElement('script');
  if(forceLite){bundle.src='/* LITE_URL */';bundle.integrity='/* LITE_SRI */'}
  else{bundle.src='/* BUNDLE_URL */';bundle.integrity='/* BUNDLE_SRI */'}
  bundle.crossOrigin='anonymous';
  bundle.onerror=()=>{bundle.remove();failure('load')};
  bundle.onload=ready;
  timer=setTimeout(()=>{if(!loaded){bundle.onload=bundle.onerror=null;bundle.remove();failure('load')}},30000);
  document.head.appendChild(bundle)
 }
 function onCanvas(canvas){
  canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();
   if(canvas.isConnected){document.dispatchEvent(new Event('garden-interrupted'));failure('lost')}
  },{once:true})
 }
 // Cover art is local decoration. It is never an input to a garden, a
 // purchase, or the choice of a new player's first seedling.
 const covers=[
  ['moonstone','桃美人','粉色卵葉的小群生與山水瓷盆'],
  ['paws','熊童子','帶著紅色小爪的絨葉與暖陶盆'],
  ['windows','玉露','陽光穿過玉露的葉窗'],
  ['paddles','唐印','成對展開的闊葉染上紅邊'],
  ['pearls','佛珠','一串串圓葉垂過象牙色盆沿'],
  ['nightrose','黑法師','枝頭上的深紫色蓮座']
 ];
 const coverKey='garden.cover.v1',plant=hall.querySelector('.hallPlant'),caption=by('hallQuote'),marks=by('hallFolio');
 let coverShown=-1,coverWanted=-1,loadingCover,gesture,noTap=false;
 function coverAt(index,step=0,backup=false){
  const [name,title,alt]=backup?['rosette','石蓮','晨光下的石蓮與小側芽']:covers[index];
  coverWanted=index;
  // The previous image stays in place until the requested one is ready.
  if(loadingCover){
   loadingCover.onload=loadingCover.onerror=null;loadingCover.removeAttribute('src');loadingCover=null
  }
  if(index===coverShown&&plant.dataset.cover===name){plant.removeAttribute('aria-busy');return}
  const shown=plant.querySelector('img');
  const img=loadingCover=shown.hidden&&!shown.hasAttribute('src')?shown:new Image();
  img.draggable=false;img.alt=alt;img.fetchPriority='high';
  plant.setAttribute('aria-busy','true');
  img.onload=()=>{
   if(loadingCover!==img)return;
   loadingCover=img.onload=img.onerror=null;
   plant.removeAttribute('aria-busy');
   if(img!==shown)shown.replaceWith(img);
   img.hidden=false;plant.dataset.cover=name;coverShown=index;
   const entry=hall.querySelector('.enter span').textContent;
   plant.setAttribute('aria-label',title+'，'+entry);
   caption.textContent=secure?title:'請使用 HTTPS 開啟花園。';
   marks.replaceChildren();
   if(!backup&&secure){
    for(const item of covers){
     const mark=document.createElement('i');if(item===covers[index])mark.className='selected';marks.append(mark)
    }
    store(coverKey,name)
   }
   if(step&&!reduced()&&img.animate)img.animate([{opacity:.48,transform:'translateX('+step*9+'px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
  };
  img.onerror=()=>{
   if(loadingCover!==img)return;
   loadingCover=img.onload=img.onerror=null;
   plant.removeAttribute('aria-busy');
   if(coverShown<0&&!backup)return coverAt(index,0,true);
   if(coverShown<0)caption.textContent='暫時無法顯示封面'
  };
  img.src=backup?'artwork/rosette.webp':'artwork/cover-'+name+'.webp'
 }
 function coverShelf(){
  const position=slug=>covers.findIndex(item=>item[0]===slug);
  const chosen=position(params.get('cover')),last=position(read(coverKey));
  const next=last>=0?(last+1)%covers.length:Math.floor(Math.random()*covers.length);
  coverAt(chosen>=0?chosen:next);
  if(!secure)return;
  const turn=dir=>{
   if(!starting&&!hall.hidden)coverAt((coverWanted+dir+covers.length)%covers.length,dir)
  };
  for(const btn of hall.querySelectorAll('[data-flip]'))btn.addEventListener('click',()=>turn(Number(btn.dataset.flip)));
  hall.addEventListener('keydown',e=>{
   if(!e.target.closest('.hallPlant,.hallBrowse')||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
  });
  plant.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0){noTap=true;gesture=null;return}
   noTap=false;gesture={x:e.clientX,y:e.clientY,id:e.pointerId};
   plant.setPointerCapture(e.pointerId)
  });
  plant.addEventListener('pointermove',e=>{
   if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)noTap=true
  });
  plant.addEventListener('pointerup',e=>{
   if(gesture?.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
   if(Math.hypot(dx,dy)>12)noTap=true;
   if(Math.abs(dx)>=28&&Math.abs(dx)>Math.abs(dy)*1.25)turn(dx<0?1:-1)
  });
  plant.addEventListener('pointercancel',()=>{gesture=null;noTap=true})
 }
 function targetLabel(){
  const saved=roomMemo('LOCAL');
  if(saved?.joined===true){
   hall.querySelector('.enter span').textContent='繼續我的花園';
  }
 }
 const msg=(el,t)=>{if(el)el.textContent=t};
 /* SOLO_ENTRY */
 sheet.addEventListener('cancel',e=>{if(sheet.dataset.required||sheet.querySelector('button:disabled'))e.preventDefault()});
 sheet.addEventListener('close',()=>{if(!sheet.open){sheet.innerHTML='';delete sheet.dataset.required;activeOptions=null}});
 sheet.addEventListener('change',e=>{
  const t=e.target,k=t.dataset.opt;if(!k)return;
  if(k==='on'){
   if(loaded&&typeof GardenSound!=='undefined')GardenSound.set('on',t.checked);
   else store(soundName,JSON.stringify({...parse(soundName),on:t.checked}))
  }else{
   prefs[k]=k==='quality'?t.value:t.checked;
   if(!store('garden.interface.v3',JSON.stringify(prefs)))msg(by('optionNote'),'這次設定只會留到關閉網頁。');
   if(k==='vibration')vibrate(18);reflect();
   if(loaded&&prefs.quality!==activeOptions)msg(by('optionNote'),'下次進園會套用新畫質。')
  }
 });
 document.addEventListener('click',async e=>{
  const node=e.target.closest('[data-door]');
  if(!node||!secure)return;
  const a=node.dataset.door;
  e.preventDefault();e.stopPropagation();
  if(node===plant&&noTap&&e.detail!==0)return;
  if(a==='modes')modes();
  else if(a==='coffee')coffee();
  else if(a==='cancel')sheet.close();
  /* STORE_ACTION */else if(a==='options')options();
  else if(a==='recover')recovery();
  else if(a==='offline')prepareOffline(true);
  else if(a==='localLite'||a==='localStart')launch('garden',a==='localLite',true);
  else if(a==='archive'||a==='restore')transferLocal(node,a);
  else if(a==='copyBackup')copyBackup(node);
  else if(a==='retry')launch(target,lite,true);
  else if(a==='twod')launch(target||'garden',true,!!target);
  else launch(a)
 },true);
 function init(){
  targetLabel();
  if(!secure){
   for(const el of hall.querySelectorAll('button'))el.hidden=true;
   hall.querySelectorAll('a.gatePath').forEach(el=>el.removeAttribute('href'));
   hall.querySelector('.hallPlant').hidden=false;hall.querySelector('.hallPlant').disabled=true;
   hall.querySelector('.enter span').textContent='請使用安全連線';
   coverShelf();return
  }
  const special=['practice','rescue','weather','cuts','cluster','mutation','bloom','clinic','visitors'].some(p=>params.has(p));
  const resume=params.get('resumeView');
  if(params.has('village')||special)launch(special?'lesson':'village',params.has('lite'));
  else if(resume==='garden'||params.has('start')||params.has('lite'))launch('garden',params.has('lite'));
  else{coverShelf();if(params.has('coffee'))coffee()}
 }
 queueMicrotask(init);
 return {setCoffeeContext,get entry(){return target},get lite(){return lite},native,params,read,store,parse,quality,reduced,prefs,vibrate,roomMemo,resumeKey,options,post,failure,onCanvas,reflect,recovery,show:panel}
})();
