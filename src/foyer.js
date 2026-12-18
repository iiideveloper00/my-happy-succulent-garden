// Small, renderer-independent entrance. Nothing contacts a room merely by
// visiting a link or discovering that the browser has no graphics context.
const GardenDoor=(()=>{
 const by=id=>document.getElementById(id),hall=by('entryHall'),game=by('game'),sheet=by('doorSheet'),wait=by('doorWait');
 const params=new URLSearchParams(location.search),secure=location.protocol==='https:',base='https://yaya-succulent-island-test-1214.vercel.app/';
 const read=(name,fallback='')=>{try{return localStorage.getItem(name)??fallback}catch{return fallback}};
 const store=(name,value)=>{try{localStorage.setItem(name,value);return true}catch{return false}};
 const parse=(name)=>{try{return JSON.parse(read(name,'{}'))||{}}catch{return {}}};
 const roomOK=room=>typeof room==='string'&&/^[A-F0-9]{10}$/.test(room);
 const pickRoom=new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase();
 const invite=roomOK(pickRoom)?pickRoom:'';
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
 const resumeKey=r=>'garden.last.v3.'+r;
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
 function options(){
  const toggle=(key,t,on)=>'<label class="doorToggle">'+t+'<input type="checkbox" data-opt="'+key+'" '+(on?'checked':'')+'></label>';
  const before=prefs.quality;
  panel('花園偏好','<label class="doorToggle">3D 畫質<select data-opt="quality" aria-label="畫質">'+
   [['auto','自動'],['low','省電'],['mid','均衡'],['high','細緻']].map(([k,n])=>'<option value="'+k+'" '+(prefs.quality===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
   toggle('on','遊戲聲音',soundOn())+toggle('vibration','操作震動',prefs.vibration)+toggle('still','減少動態效果',reduced())+toggle('coach','園藝助手',prefs.coach!==false)+toggle('automatic','泡盆預設自動提起',prefs.automatic!==false)+
   '<small>省電模式減少陰影與粒子。震動依裝置支援。開啟系統減少動態時會沿用系統偏好。</small><p id="optionNote" role="status"></p>'+action('cancel','完成',true));
  if(systemQuiet())sheet.querySelector('[data-opt=still]').disabled=true;
  activeOptions=before
 }
 function modes(){
  panel('挑一處栽培',line('我的花園　10×','連線存檔，最多 80 位園主。育苗、收藏、批發回收與拍賣。')+line('好友房　10×','建立或加入親友專屬花園，最多 32 位園主。每個房號各有一份進度。')+line('新手村　100×','跟著四個小任務照顧多肉，進度留在這個瀏覽器，沒有商城。')+'<p>三種進度與金幣分開。左右滑動換封面，點盆栽就進園。封面不影響隨機贈苗。</p>'+action('viewer','3D 賞株')+action('twod','改用輕量花園')+action('cancel','知道了',true))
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
   panel('暫時看不到 3D','<p>確認連線和瀏覽器的 WebGL 設定後，可以再試一次。</p>'+action('viewer','再試一次')+action('cancel','回到封面',true));
   return
  }
  const lesson=['lesson','village'].includes(target);
  const message=kind==='load'?['花園沒有載完','網路可能暫時中斷。檢查連線後再載入，不必清除瀏覽器資料。']:
   kind==='lost'?['畫面暫時中斷','瀏覽器中斷了 3D 顯示。重新開啟會核對已儲存的進度，沒有再送一次操作。']:
   ['這裡暫時看不到 3D','瀏覽器未能啟動 WebGL。可以先用輕量畫面，或開啟硬體加速後重新檢測。'];
  panel(message[0],'<p>'+message[1]+'</p>'+action('retry',kind==='graphics'?'重新檢測':'重新載入',true)+
   (kind==='load'&&lite?'':action('twod',lesson?'輕量新手村':target==='room'?'輕量好友房':'輕量花園'))+
   '<details><summary>相容性與進度</summary><small>可用更新後的 Chrome 或 Safari 開啟。省電畫質仍需要 WebGL。更換瀏覽器前，先在原裝置的花園選單保管救援碼。輕量版可做基本照護，連線園沿用同一份存檔。教學另存。</small></details>'+home,false);
  sheet.dataset.required='true'
 }
 async function launch(to,forceLite=false,destination=''){
  if(starting)return;
  if(!secure){location.assign(base+(to==='village'?'?village':to==='room'?'?friends':'?start&market'));return}
  room=destination||'';target=to;lite=forceLite;
  if(sheet.open)sheet.close();delete sheet.dataset.required;
  if(!forceLite&&!supported())return failure();
  if(loaded&&(!previewOnly||forceLite)){
   // Discard stale renderer handlers after a lost context. Only a validated
   // room hint and mode may cross the reload. Never replay a command.
   const u=new URL(location.href);
   u.searchParams.set('resumeView',to);
   if(roomOK(room))u.hash='room='+room;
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
    if(!['lesson','village'].includes(to)&&!params.has('market'))history.replaceState(null,'',location.pathname+'?start&market'+location.hash);
    if(forceLite)await openLightGarden(game,to,room);
    else await startGardenApp();
    starting=false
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
   caption.textContent=secure?title:'請連線到花園遊玩。';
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
  const saved=roomMemo('PUBLIC');
  if(saved?.joined===true){
   hall.querySelector('.enter span').textContent='繼續我的花園';
  }
  if(params.has('market'))hall.querySelector('.enter').dataset.a='connectGarden'
 }
 const msg=(el,t)=>{if(el)el.textContent=t};
 async function post(x){
  const ctrl=new AbortController(),alarm=setTimeout(()=>ctrl.abort(),18000);
  try{
   const response=await fetch('/api/market',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',body:JSON.stringify(x),signal:ctrl.signal});
   const data=await response.json();
   if(!response.ok)throw Object.assign(Error(data.error||'請再試一次'),{safe:true});return data
  }finally{clearTimeout(alarm)}
 }
 const locks=fn=>navigator.locks?navigator.locks.request('yaya-garden-browser',fn):fn();
 const ensure=()=>locks(()=>{const old=read('yaya.visitor');return post({op:'session',legacy:/^[a-f0-9]{64}$/.test(old)?old:undefined})});
 const passkeyReady=()=>!!(window.PublicKeyCredential?.parseCreationOptionsFromJSON&&PublicKeyCredential.parseRequestOptionsFromJSON&&PublicKeyCredential.prototype.toJSON&&navigator.credentials);
 async function keyProof(kind,r,rev){
  if(!passkeyReady())throw Object.assign(Error('這部瀏覽器不支援通行密鑰，請用救援碼。'),{safe:true});
  const bind=kind==='bind';
  const {options,nonce,stamp}=await post({op:'keyBegin',kind,room:r,rev});
  const c=bind?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(options)}):
    await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(options)});
  return {op:bind?'bindKey':'useKey',room:r,proof:JSON.stringify(c.toJSON()),nonce,stamp}
 }
 function recovery(){
  panel('接回我的花園','<p>換到這個瀏覽器後，原裝置會登出這座花園。現有進度不會合併。</p><label>一次性救援碼<input id="rescueText" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SG1-…" maxlength="85"></label>'+
   action('claim','用救援碼接回',true)+
   (passkeyReady()?'<details><summary>已綁定通行密鑰</summary><label>好友房號，正式園請留空<input id="boundRoom" maxlength="10" autocapitalize="characters" autocomplete="off"></label>'+action('authenticate','使用通行密鑰')+'</details>':'')+
   '<small>原裝置的「選單 → 存檔與換機」可領取救援碼。不要把救援碼當作邀請碼分享。</small><p role="status"></p>');
  if(by('boundRoom'))by('boundRoom').value=invite
 }
 async function reclaim(key){
  const output=sheet.querySelector('[role=status]');
  let r,body;
  if(key){
   r=by('boundRoom').value.trim().toUpperCase()||'PUBLIC';
   if(r!=='PUBLIC'&&!roomOK(r))return msg(output,'請核對十碼房號。')
  }else{
   const m=/^SG1-(PUBLIC|[A-F0-9]{10})-([A-F0-9]{5}(?:-[A-F0-9]{5}){7})$/.exec(by('rescueText').value.trim().toUpperCase().replace(/\s/g,''));
   if(!m)return msg(output,'請貼上整組救援碼，包含 SG1 和分隔線。');
   r=m[1];body={op:'recover',room:r,code:m[2].replaceAll('-','')}
  }
  const buttons=sheet.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  msg(output,'正在核對花園…');let verifying=false;
  try{
   await ensure();
   if(key)body=await keyProof('return',r);
   verifying=true;
   const data=await post(body);
   if(!data.recovered||!data.me?.roomOnly||data.room!==r)throw Error('Unexpected reply');
   if(by('rescueText'))by('rescueText').value='';
   store(resumeKey(r),JSON.stringify({joined:true,at:data.now}));
   if(r!=='PUBLIC')store('yaya.room',r);
   panel('花園已接回','<p>園主 '+data.me.no+' · '+data.me.plants.length+' 盆</p><p>'+(key?'原裝置已登出這一園。':'舊救援碼已作廢，通行密鑰已解除。請入園後重新保管。')+'</p>'+action('resumeSaved','進入花園',true)+home);
   room=r
  }catch(err){
   msg(output,err.safe?err.message:err.name==='NotAllowedError'?'已取消或逾時。':verifying?'沒有收到回覆，請先在此瀏覽器回原園確認，再決定是否重試。':'尚未送出，請確認網路後再試。');
   if(verifying&&!err.safe){room=r;output.insertAdjacentHTML('afterend',action('checkSaved','確認目前身分'))}
  }finally{buttons.forEach(b=>b.disabled=false)}
 }
 function transfer(r){launch(r==='PUBLIC'?'garden':'room',false,r)}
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
  else if(a==='options')options();
  else if(a==='recover')recovery();
  else if(a==='authenticate'||a==='claim')reclaim(a==='authenticate');
  else if(a==='resumeSaved')transfer(room);
  else if(a==='checkSaved'){
   const status=sheet.querySelector('[role=status]');
   try{const ok=await post({op:'checkGarden',room});if(ok.joined)transfer(room);else msg(status,'尚未接回，請再試一次。')}catch{msg(status,'檢查連線後再試。')}
  }
  else if(a==='retry')launch(target,lite,room);
  else if(a==='twod')launch(target||'garden',true,room);
  else launch(a)
 },true);
 function init(){
  targetLabel();
  if(!secure){
   for(const el of hall.querySelectorAll('button'))el.hidden=true;
   hall.querySelectorAll('a.gatePath').forEach(el=>el.href=base+el.getAttribute('href'));
   hall.querySelector('.hallPlant').hidden=false;hall.querySelector('.hallPlant').disabled=true;
   hall.querySelector('.enter span').textContent='前往連線花園';
   coverShelf();return
  }
  const special=['practice','rescue','weather','cuts','cluster','mutation','bloom','clinic','visitors'].some(p=>params.has(p));
  const resume=params.get('resumeView');
  if(params.has('village')||special)launch(special?'lesson':'village',params.has('lite'));
  else if(invite&&!resume)launch('room',params.has('lite'));
  else if(['room','garden'].includes(resume))launch(resume,params.has('lite'),resume==='garden'?'PUBLIC':invite&&roomMemo(invite).joined?invite:'');
  else if(params.has('friends'))launch('room');
  else{coverShelf();if(params.has('coffee'))coffee()}
 }
 queueMicrotask(init);
 function activeRoom(r){
  if(r==='PUBLIC'||roomOK(r)){room=r;target=r==='PUBLIC'?'garden':'room'}
 }
 return {activeRoom,setCoffeeContext,get entry(){return target},get destination(){return room},get lite(){return lite},invite,roomOK,params,read,store,parse,quality,reduced,prefs,vibrate,roomMemo,resumeKey,options,post,ensure,passkeyReady,keyProof,failure,onCanvas,reflect,show:panel}
})();
