// Legacy chapter URLs and save slots remain valid across the name change.
const GardenGate=(()=>{
 const beds=[
  ['繁殖',[
   ['leaf','葉插','朧月','整片葉基到發根、冒芽','?practice&guided&lesson=leaf','.practice','tray',1],
   ['blade','砍頭','七福神','自己選切點，留群生或分盆','?practice&guided&lesson=blade','.practice','cut',0],
   ['offset','分株','玉露','找出帶根的側芽','?practice&guided&lesson=offset','.practice','offset',2],
   ['cluster','拆群生','五頭蓮座','旋轉選芽，決定留下哪幾頭','?cluster','.cluster','several'],
   ['batch','多片取葉','朧月','挑選不同葉片，跟到各自分盆','?practice&lesson=batch','.practice','whole',1]
  ]],
  ['照護',[
   ['after','切口照護','母樁與頂芽','看兩邊傷口，再決定如何搶救','?cuts&studio','.cuts.aftercare','cut'],
   ['paper','乾葉','朧月','轉動比較飽滿、消耗與乾癟','?practice&dry','.dry','leaf'],
   ['clinic','巡診','六盆待查','翻看葉背、葉心與根團','?clinic','.clinic','zoom'],
   ['yard','庭院來客','落葉','撿回來育苗，或留在原地觀察','?visitors','.visitors','bird'],
   ['rain','風雨天','遮雨與拔草','看看淋雨和有棚的兩盆','?weather','.weather','roof'],
   ['rescue','急救','受損的盆栽','處理母樁、積水與鳥襲','?rescue','.rescue','repot']
  ]],
  ['賞株',[
   ['flowers','開花','花信簿','留花、摘花，看看花梗上的葉','?bloom&flowers','.bloom','flowers'],
   ['trait','白化與綴化','變異花室','轉動植株，比對新芽和葉序','?mutation','.mutation','bud'],
   ['leafage','追蹤一片葉','觀察台','跟著一片葉，從葉心到外圈','?practice&life','.practice','album'],
   ['compare','環境對照','同一株','改變設施，觀察土壤回乾','?practice&compare','.practice','sun'],
   ['twins','切點對照','雙胞株','比較不同切點留下的莖與葉','?cuts','.cuts','split']
  ]]
 ];
 const lessons=beds.flatMap(x=>x[1]);
 const lastKey=Garden.key+'.village.last';
 const match=params=>{
  const exact=lessons.find(l=>l[0]===params.get('lesson')&&l[5]==='.practice'&&params.has('practice'));
  return exact||lessons.find(l=>[...new URLSearchParams(l[4])].every(([k,v])=>params.get(k)===v))||lessons.find(l=>params.has(l[4].slice(1).split('&')[0]))
 };
 function recent(){
  try{
   const id=localStorage.getItem(lastKey);
   return lessons.find(l=>l[0]===id&&localStorage.getItem(Garden.key+l[5]))
  }catch{}
 }
 function remember(params,key){
  const l=match(params);
  if(!l||Garden.key+l[5]!==key)return;
  try{if(localStorage.getItem(key))localStorage.setItem(lastKey,l[0])}catch{}
 }
 // Only an illustration preference is kept here. It cannot choose the server's gift.
 function porchSeed(){
  const key=Garden.key+'.front.look';
  const read=store=>{const raw=store.getItem(key);return /^\d{1,10}$/.test(raw)&&+raw<=4294967295?+raw:null};
  const fallback=crypto.getRandomValues(new Uint32Array(1))[0];
  try{
   const saved=read(localStorage);
   if(saved!=null)return saved;
   localStorage.setItem(key,String(fallback));return fallback
  }catch{
   try{const saved=read(sessionStorage);if(saved!=null)return saved;sessionStorage.setItem(key,String(fallback))}catch{}
   return fallback
  }
 }
 function gate(A,village){
  if(!village){A.hidden=true;document.getElementById('entryHall').hidden=false;return}
  const last=recent();
  const head=`<div class="villageHead"><a href="?welcome" aria-label="回入口" data-a="welcome">${I('back')}</a><h1>新手村</h1><a data-a="start" href="?start&amp;market">進入花園${I('right')}</a></div>`;
  const clouds=`<svg class="porchSky" viewBox="0 0 400 450" preserveAspectRatio="none" aria-hidden="true">
   <g fill="#ffffe4" opacity=".88"><path d="M-12 131Q1 113 22 117C16 76 78 68 81 109Q118 102 119 128Q63 141-12 131"/>
    <path d="M274 92Q288 67 321 75C324 44 371 37 383 67L408 64V95Q340 102 274 92"/>
    <path d="M64 189Q68 174 85 176C90 148 130 153 130 174Q149 175 149 188Z"/></g>
   <path d="M0 215Q48 154 134 212T273 191Q340 143 400 184V450H0" fill="#96caaa"/>
   <path d="M0 190Q45 180 110 232Q181 199 278 223Q365 184 400 208V450H0" fill="#72b18a"/>
   <path d="M0 223Q105 188 225 279Q319 229 400 235V450H0" fill="#549477"/>
   <path d="M0 252Q184 331 400 257V450H0" fill="#386f52"/>
   <g fill="#40704c" opacity=".92"><path d="M0 0H49Q42 23 24 25Q37 58 0 70"/><path d="M400 0H348Q359 21 386 25Q365 39 400 60"/></g>
   <g fill="#79a953"><path d="M0 0Q24 11 15 38Q0 30 0 0M0 0Q37 0 48 20Q17 23 0 0M400 0Q363 3 358 28Q387 23 400 0"/></g>
  </svg>`;
  A.className='porch village';
  A.innerHTML=clouds+`<canvas id="view" role="img" aria-label="窗邊的多肉，可左右拖曳"></canvas>`+
`${head}<section class="bedNav"><div class="bedCaption">${last?`<a data-a="resume" href="${last[4]}">繼續「${last[1]}」${I('right')}</a>`:'<a href="?village">入門故事 · 100×</a>'}<small>另存的觀察示範</small></div><nav aria-label="新手村主題">${beds.map(([label],i)=>`<button data-a="bed" data-v="${i}" aria-pressed="false">${label}</button>`).join('')}</nav><div id="lessonList"></div></section>`;
  const list=A.querySelector('#lessonList'),buttons=A.querySelectorAll('[data-a=bed]');
  function change(i){
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
   list.innerHTML=beds[i][1].map(([id,name,title,info,url,sub,icon])=>
    `<a href="${url}" data-a="lesson" data-v="${id}"><i>${I(icon)}</i><span><b>${name}</b><em>${title}</em><small>${info}</small></span>${I('right')}</a>`).join('');
   list.scrollTop=0
  }
  buttons.forEach((b,i)=>b.onclick=()=>change(i));
  change(Math.max(0,beds.findIndex(x=>x[1].includes(last))))
  try{frontPorch(A.querySelector('#view'),true,0,182171)}
  catch{GardenDoor.failure()}
 }
 // The 3D viewer is a read-only sheet. It owns no garden and no room.
 function inspect(dialog,title,titles){
  const art=titles.map(name=>Garden.flora.findIndex(f=>f.name===name)).filter(i=>i>=0);
  const specimens=[...new Set([...art,6,23,35,0,36,30,9,26,4,69,17,3,29,11,34,8,27,38,47,5,28,53,43,2])];
  let i=Math.max(0,specimens.findIndex(id=>Garden.flora[id].name===title));
  GardenDoor.show('3D 賞株',`<div class="coverStudy">
   <canvas role="img" aria-label="左右拖曳旋轉"></canvas>
   <div><button aria-label="上一株">${Wharf.icon('left')}</button><span aria-live="polite"><b></b><i lang="la"></i></span><button aria-label="下一株">${Wharf.icon('right')}</button></div>
   <small>左右拖曳，轉一轉這盆多肉</small></div>`);
  const view=dialog.querySelector('.coverStudy'),canvas=view.querySelector('canvas');
  const paint=frontPorch(canvas,false,specimens[i],porchSeed());
  function turn(by){
   i=(i+by+specimens.length)%specimens.length;
   const id=specimens[i],plant=Garden.flora[id];
   if(by)paint(id);
   canvas.setAttribute('aria-label',plant.name+'，左右拖曳旋轉');
   view.querySelector('b').textContent=plant.name;
   view.querySelector('i').textContent=plant.latin
  }
  view.querySelectorAll('button').forEach((button,n)=>button.onclick=()=>turn(n?1:-1));
  view.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
   e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)
  };
  const release=()=>{
   // A close event can arrive after the next sheet has already opened.
   if(dialog.open&&view.isConnected)return;
   dialog.removeEventListener('close',release);paint.dispose()
  };
  dialog.addEventListener('close',release);
  canvas.addEventListener('webglcontextlost',()=>{if(view.isConnected&&dialog.open)dialog.close()},{once:true});
  turn(0)
 }
 return {gate,inspect,match,remember}
})();
