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
 function mark(){
  return `<h1 class="gardenLogo" aria-label="我的開心多肉園"><span>我的</span><b>開心多肉園</b><svg class="botanicSeal" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${Array.from({length:8},(_,i)=>'<path transform="rotate('+45*i+' 32 32)" d="M32 32 C19 24 29 13 32 5 C35 13 45 24 32 32Z"/>').join('')}<circle cx="32" cy="32" r="6" fill="currentColor"/></svg></h1>`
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
 function gate(A,village,onBegin=null){
  const last=recent(),seed=village?182171:porchSeed(),seedList=[6,23,35,0,36,30,9,26,4,69,17,3,29,11,34,8,27,38,47,5,28,53,43,2];
  const pick=seed%seedList.length,showcase=seedList.slice(pick).concat(seedList.slice(0,pick));
  const online=location.protocol==='https:';
  const start=online?'?start&amp;market':'https://yaya-succulent-island-test-1214.vercel.app/?start&amp;market';
  const main=`<a data-a="${location.search.includes('market')?'connectGarden':'secure'}" class="gatePath enter" href="${start}" aria-label="進入正式連線園"><span>進入花園</span>${Wharf.icon('next')}</a>`;
  const friend='<button data-a="lobby" class="welcome" aria-label="好友房">好友房</button>';
  const guide=`<a data-a="village" href="${online?'':'https://yaya-succulent-island-test-1214.vercel.app/'}?village" class="gatePath welcome" aria-label="新手村">新手村</a>`;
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
  A.className='porch'+(village?' village':' calmPorch');
  if(!village)A.dataset.sun=String((seed>>>9)%6);
  A.innerHTML=(village?clouds:'')+`<canvas id="view" role="img" aria-label="窗邊的多肉，可左右拖曳"></canvas>`+
   (village?`${head}<section class="bedNav"><div class="bedCaption">${last?`<a data-a="resume" href="${last[4]}">繼續「${last[1]}」${I('right')}</a>`:'<a href="?village">入門故事 · 100×</a>'}<small>另存的觀察示範</small></div><nav aria-label="新手村主題">${beds.map(([label],i)=>`<button data-a="bed" data-v="${i}" aria-pressed="false">${label}</button>`).join('')}</nav><div id="lessonList"></div></section>`:
    `${mark()}<section class="porchLabel" aria-label="品種展示，開園時另送一株隨機幼苗"><button aria-label="上一款" data-a="prevPlant">${Wharf.icon("left")}</button><span aria-live="polite"></span><button aria-label="下一款" data-a="nextPlant">${Wharf.icon("right")}</button></section><nav class="gatePaths" aria-label="選擇入口">${main}<div class="gateDuo">${online?friend:''}${guide}</div></nav>`);
  if(!village)A.insertAdjacentHTML('beforeend','<a class="showcaseExit" href="?welcome">‹ 回首頁</a>');
  if(village){
   const list=A.querySelector('#lessonList'),buttons=A.querySelectorAll('[data-a=bed]');
   function change(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
    list.innerHTML=beds[i][1].map(([id,name,title,info,url,sub,icon])=>
     `<a href="${url}" data-a="lesson" data-v="${id}"><i>${I(icon)}</i><span><b>${name}</b><em>${title}</em><small>${info}</small></span>${I('right')}</a>`).join('');
    list.scrollTop=0
   }
   buttons.forEach((b,i)=>b.onclick=()=>change(i));
   change(Math.max(0,beds.findIndex(x=>x[1].includes(last))))
  }
  let repaint;
  if(onBegin){
   const launch=(kind,e)=>{e.preventDefault();repaint?.dispose?.();onBegin(kind)};
   A.querySelector('.gatePath.enter').onclick=e=>launch('garden',e);
   A.querySelector('[data-a=lobby]').onclick=e=>launch('room',e)
  }
  try{
   repaint=frontPorch(A.querySelector('#view'),village,showcase[0],seed);
   if(!village){
    let n=0;
    const caption=A.querySelector('.porchLabel span');
    function cycle(delta){
     n=(n+showcase.length+delta)%showcase.length;
     const sp=showcase[n],info=Garden.flora[sp];
     if(delta)repaint(sp);
     caption.innerHTML='<b>'+info.name+'</b><i lang="la">'+info.latin+'</i>'
    }
    A.querySelector('[data-a="prevPlant"]').onclick=()=>cycle(-1);
    A.querySelector('[data-a="nextPlant"]').onclick=()=>cycle(1);
    cycle(0)
   }
  }catch(error){
   A.querySelector('.porchLabel')?.remove();
   console.warn('WebGL title unavailable',error?.message);
   A.querySelector('canvas').outerHTML='<div class="porchBackup"><img src="artwork/rosette.webp" alt="溫室裡的石蓮"></div>';GardenDoor.failure()
  }
 }
 async function choose(A){
  const original=[...A.childNodes],mode=await new Promise(resolve=>gate(A,false,resolve));
  A.replaceChildren(...original);A.className='';delete A.dataset.sun;
  try{if(!location.search.includes('market'))history.replaceState(null,'','?start&market')}catch{}
  return mode
 }
 return {gate,choose,match,remember}
})();
