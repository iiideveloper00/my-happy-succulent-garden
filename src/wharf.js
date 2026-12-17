const Wharf=(()=>{
 const coin=`<svg class="coinGlyph" width="32" height="32" viewBox="0 0 32 32" focusable="false" aria-hidden="true">
  <circle cx="16" cy="16" r="15.1" fill="#bd8840" stroke="#684321" stroke-width=".9"/>
  <circle cx="16" cy="15.65" r="14" fill="#efc378" stroke="#ffe6a0" stroke-width="1"/>
  <circle cx="16" cy="15.65" r="11.2" fill="#d8a652" stroke="#9e692f" stroke-width="1"/>
  <g stroke="#805121" fill="#ffe5a8" stroke-width=".87">${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60} 16 16)" d="M16 16Q10 12 16 6.8Q22 12 16 16Z"/>`).join('')}</g>
  <circle cx="16" cy="16" r="2.5" fill="#b77825" stroke="#fee4a9" stroke-width="1.2"/>
  <path d="M5 8Q10 1 19 2" fill="none" stroke="#fff4c7" stroke-linecap="round" stroke-width="1.25"/>
 </svg>`;
  const cash=n=>`<span class="goldPair" aria-label="${n} 金幣">${coin}<span class="goldNumber"${String(n).length>6?' data-long':''}>${n}</span></span>`;
 // Convert amounts only in rendered text, never in HTML attributes, inputs, saves or command payloads.
 function stamp(el){
  const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const todo=[];
  for(let n=walk.nextNode();n;n=walk.nextNode()){
   if(n.data.includes('🪙')&&!n.parentElement.closest('textarea,option,input,svg,script,style,.goldPair,[contenteditable]'))todo.push(n)
  }
  for(const n of todo){
   const frag=document.createDocumentFragment(),t=n.data;
   let at=0;
   for(const m of t.matchAll(/🪙\uFE0F?(?:[ \t\u00A0]*([＋+−-]?\d+(?:,\d{3})*(?:\.\d+)?))?/gu)){
    frag.append(t.slice(at,m.index));
    const mark=document.createElement('template');
    mark.innerHTML=m[1]?cash(m[1]):coin;
    frag.append(mark.content);at=m.index+m[0].length
   }
   frag.append(t.slice(at));n.replaceWith(frag)
  }
  const shop=el.querySelector('.shopTabs');
  if(shop){
   const prices=shop.parentElement.querySelectorAll('.shopTabs~.merch>strong .goldNumber');
   const digits=Math.max(2,...Array.from(prices,price=>price.textContent.length));
   shop.parentElement.style.setProperty('--digits',digits+'ch');
  }
 }

  // Garden tools drawn as small etched marks. One path weight and an open ground
 // let the materials and the colours of the plants take visual precedence.
 const art={
  wind:'M4 13H19C26 13 26 5 20 5C17 5 16 7 16 8M7 18H26C35 18 34 9 29 9M3 23H20C27 23 27 31 21 31Q17 31 17 28',
  turn:'M8 10A13 13 0 1 1 6 23M8 3V11H16M11 15H25L23 24H13Z',
  add:'M18 5V31M5 18H31',
  yes:'M6 18L14 26L30 9',
  up:'M18 30V6M7 17L18 6L29 17',
  down:'M18 6V30M7 19L18 30L29 19',
  clear:'M7 9H29M11 9L12 4H24L25 9M9 13L11 31H25L27 13M15 14V27M21 14V27',
  roof:'M3 15L18 4L33 15M7 15L18 8L29 15V30H7ZM15 30V20H21V30',
  table:'M4 20L9 9H27L32 20V23H4ZM6 24V30M30 24V30M10 24V27M26 24V27M11 16H25M17 4H19',
  menu:'M6 10H30M6 18H30M6 26H23',
  close:'M9 9L27 27M9 27L27 9',
  back:'M27.5 18H6M16 8L6 18L16 28',
  right:'M8 18H29M20 9L29 18L20 27',
  left:'M28 18H7M16 9L7 18L16 27',
  next:'M4 18H32M25 12L32 18L25 24',
  drain:'M6 15L12 5L25 13L19 23ZM5 14L20 24M20 15L22 12M21 22Q26 15 31 22M30 24Q25 32 31 32Q36 31 30 24M4 30H23',
  shade:'M4 31V15M32 31V15M3 15H33L27 5H9ZM7 19H29M10 15L14 5M18 15V5M26 15L22 5M13 31H23L25 26H11ZM18 26Q12 26 12 21Q17 21 18 26Q19 21 24 21Q24 26 18 26',
  flowers:'M18 14C24 2 12 2 18 14C9 3 3 12 13 17C0 17 6 28 15 22Q9 34 19 31Q24 31 21 22C31 30 36 18 23 17C34 11 27 4 18 14ZM21 18A3 3 0 1 1 15 18A3 3 0 1 1 21 18',
  print:'M6 5H30V31H6ZM9 23H27M10 27H21M18 19Q12 19 11 13Q17 13 18 19Q20 12 25 13Q24 19 18 19M16 12L18 9L20 12',
  gesture:'M14 18V8C14 4 19 4 19 8V16C19 12 24 12 24 16V18C24 15 29 15 29 19V20C29 17 33 18 33 21V23C33 28 30 28 30 33H15L6 22C4 19 7 16 10 19L14 22ZM8 10C7 5 11 1 16 1C21 1 25 5 25 9M10 13L11 14',
  keep:'M5 19H31L28 31H8ZM4 19H32M11 24H25M12 19C7 19 4 16 4 11C9 11 12 14 12 19C12 14 14 12 17 12Q18 17 12 19M22 19Q16 18 17 9Q23 10 22 19C22 12 25 10 31 10Q30 18 22 19M14 11Q10 10 10 5Q14 5 16 8Q16 4 21 3Q21 7 19 8',
  zones:'M5 5V32M31 5V32M4 16H32M4 28H32M9 10H16L15 15H10ZM20 10H27L26 15H21ZM12.5 10Q8 10 8 5Q13 5 12.5 10Q13 4 17 4Q17 9 12.5 10M23.5 10Q19 9 19 4Q24 5 23.5 10Q24 6 28 6Q28 10 23.5 10M8 22H13L12 27H9ZM16 21H21L20 27H17ZM24 22H28L27 27H25ZM17 21L16 19M20 21L21 19',
  palette:'M5 29L19 15M21 18L9 31Q6 34 4 31L5 29M16 11L22 17L26 13L28 15L32 11L24 3L20 7L22 9L20 11L17 8L14 9ZM10 20L4 14Q2 11 5 5L11 11L15 8L14 5M23 21L31 29Q33 31 29 32L20 24',
  move:'M5 13L13 5H24L31 13V24L24 31H13L5 24ZM5 13H31M13 13V31M24 13V31M10 8L16 8M18 3V11M3 19H10M27 19H34M18 26V34',
  nursery:'M3 14L18 3L33 14M5 13V31H31V13M11 31V17L18 5L25 17V31M5 18H31M15 31V23H21V31M6 24H10M26 24H31',
  shop:'M5 13L8 5H28L31 13M5 17V31H31V17M5 13C4 19 12 20 12 13C12 19 18 19 18 13C18 19 24 19 24 13C24 19 32 20 31 13ZM12 13L14 5M18 13V5M24 13L22 5M9 31V22H16V31M21 22H27V26H21Z',
  basket:'M4 15H32L28 30H8ZM10 15L16 5M26 15L20 5M12 20L13 25M18 20V25M24 20L23 25',
  cut:'M13 24L28 4Q31 8 24 15L14 25M22 24L8 4Q4 8 11 15L21 25M14 27a4.5 4.5 0 1 0-9 0a4.5 4.5 0 1 0 9 0M31 27a4.5 4.5 0 1 0-9 0a4.5 4.5 0 1 0 9 0M17.8 18.3h.4',
  leaf:'M7 29C2 12 17 5 30 5C31 18 27 33 7 29ZM4 32L23 13M12 24L13 17M15 21L22 20',
  water:'M13 16H29V30H13ZM12 16H30M15 16C14 2 29 3 27 16M28 17C35 15 35 25 29 25M13 22L6 14L3 16L13 28ZM2 17L7 12M4 23L3 25M8 26L7 28M17 21H25',
  offset:'M3 22H14L12 31H5ZM22 22H33L31 31H24ZM8 22V17Q2 17 2 11Q8 11 8 16Q9 10 15 10Q15 17 8 17M27 22V18Q22 18 21 13Q27 13 27 18Q29 12 34 12Q34 18 27 18M12 6H26L22 3M26 6L22 9',
  sun:'M25 18a7 7 0 1 1-14 0a7 7 0 1 1 14 0M18 3V7M18 29V33M3 18H7M29 18H33M7 7L10 10M26 26L29 29M7 29L10 26M26 10L29 7',
  moon:'M30 22A13 13 0 1 1 14 5A13 13 0 0 0 30 22ZM25 4V14M20 9H30',
  sky:'M8 27C1 26 1 16 10 16C12 5 25 7 26 16C35 15 35 27 27 27ZM6 11C3 7 11 1 14 5',
  rain:'M8 22C1 21 1 12 10 12C12 2 25 3 26 12C35 11 35 22 27 22M13 20L9 30M20 19L16 29M27 20L23 30',
  gust:'M6 14H24C31 14 30 5 24 5Q20 5 20 9M3 20H28M9 25H21Q27 25 26 30T18 31',
  clock:'M32 18a14 14 0 1 1-28 0a14 14 0 1 1 28 0M18 8V18L25 22',
  album:'M4 12H10L13 7H23L26 12H32V29H4ZM24 20a6 6 0 1 1-12 0a6 6 0 1 1 12 0M27 16H28',
  survey:'M25 15a10 10 0 1 1-20 0a10 10 0 1 1 20 0M22 22L32 32M10 15Q10 10 16 10',
  zoom:'M25 15a10 10 0 1 1-20 0a10 10 0 1 1 20 0M22 22L32 32M10 15H20M15 10V20',
  reset:'M5 14V6H13M31 14V6H23M5 22V30H13M31 22V30H23M23 18a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
  journal:'M6 6Q12 4 18 8Q24 4 30 6V30Q24 28 18 32Q12 28 6 30ZM18 8V32M10 13L14 14M10 18L14 19M22 21Q20 14 26 12Q29 18 22 21Z',
  paw:'M18 17C14 17 6 26 9 30Q11 33 18 30Q25 33 27 30C30 26 22 17 18 17ZM9 15a3 4 0 1 1-6 0a3 4 0 1 1 6 0M16 9a3 4 0 1 1-6 0a3 4 0 1 1 6 0M26 9a3 4 0 1 1-6 0a3 4 0 1 1 6 0M33 15a3 4 0 1 1-6 0a3 4 0 1 1 6 0',
  box:'M4 11L18 4L32 11V25L18 32L4 25ZM4 11L18 18L32 11M18 18V32M11 8L25 15V20',
  share:'M22 9L12 16M22 27L12 20M12 18a4 4 0 1 1-8 0a4 4 0 1 1 8 0M30 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M30 29a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  lamp:'M5 32V5H29V12H9M11 17L10 20M19 17V20M27 17L28 20M12 25H26L24 32H14Z',
  tray:'M3 18L11 11H33V25L25 32H3ZM3 18H25L33 11M25 18V32M4 22H25L32 15M18 18V11Q11 11 11 4Q18 4 18 11Q18 4 25 4Q25 11 18 11',
  pot:'M6 10H30V15H6ZM8 15L12 30H24L28 15M11 19H25',
  plant:'M8 19H28L25 31H11ZM18 19Q6 18 5 8Q14 8 18 19Q21 8 31 8Q29 17 18 19ZM14 10L18 3L22 10M11 23H25',
  sprout:'M5 31Q18 22 31 31M18 26V16Q6 17 5 6Q16 6 18 16Q19 5 30 4Q29 16 18 16',
  gift:'M6 16V31H30V16M4 11H32V16H4ZM18 11V31M18 11C8 12 5 3 12 3Q16 3 18 11Q21 3 24 3C32 3 28 12 18 11',
  pals:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M3 29C3 17 21 17 21 29M22 6A6 6 0 0 1 22 18Q32 18 33 28',
  ward:'M18 3Q23 8 31 8Q31 25 18 33Q5 25 5 8Q13 8 18 3ZM12 17L17 22L24 13',
  bell:'M6 26Q9 23 9 16C9 2 27 2 27 16Q27 23 30 26ZM18 3V6M15 30Q18 34 21 30',
  info:'M32 18a14 14 0 1 1-28 0a14 14 0 1 1 28 0M18 16V25M16 16H18M16 25H20M18 10V11',
  feed:'M14 4H22V11Q29 12 29 17V31H7V17Q7 12 14 11ZM7 17H29M7 26H29M14 8H22',
  soil:'M10 10L8 5H28L26 10Q35 21 30 31H6Q2 23 10 10M10 10H26M12 25Q12 17 24 16Q23 26 12 25L18 21',
  stone:'M3 22L8 13L17 14L22 23L14 31L4 28ZM15 14L24 5L31 10L33 21L28 25L22 23M4 22H13L17 14M13 22L14 31',
  sound:'M5 14H11L19 6V30L11 22H5ZM24 12Q31 18 24 24M28 7Q39 18 28 29',
  mute:'M5 14H11L19 6V30L11 22H5ZM24 14L32 22M24 22L32 14',
  color:'M18 5C2 5-1 29 15 31Q22 32 20 26T26 21C37 24 35 5 18 5ZM11 12H12M18 10H19M25 13H26M9 20H10',
  setdown:'M6 25H3V31H9M27 31H33V25M18 3V23M11 16L18 23L25 16',
  placard:'M5 6H31V23H5ZM18 24V33M12 18Q10 10 22 10Q24 18 12 18ZM19 13L12 18',
  rootView:'M18 14C16 7 10 6 5 7Q6 17 18 14C20 5 25 4 31 5Q29 15 18 14L18 25L16 31M18 17Q12 19 10 24L5 27M11 22L12 29M18 17L24 21L26 30M24 21L31 24M18 22L21 28',
  tradeTag:'M4 7Q4 4 7 4H17L32 19L19 32L4 17ZM9 10a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0M14 22L22 14M18 26L26 18',
  foldTag:'M6 8V5H31V23H28M21 23H5V14M18 24V33M3 3L33 33M18 11Q20 10 23 10L22 14',
  rosette:'M18 28C15 26 8 19 18 5C28 19 21 26 18 28ZM13 17Q9 13 4 13Q4 26 18 28Q32 26 32 13Q27 13 23 17M11 31H25',
  hose:'M27 31Q36 19 29 11L21 4Q19 2 16 6L14 8M9 6L18 13L17 17L5 8ZM16 8L19 5L27 12L25 15ZM4 14L2 17M8 16L5 21M12 19L10 24M16 21L15 25M7 25L5 29M12 28L11 31M26 12L29 15',
  basin:'M11 5H25L23 15H13ZM10 5V3H26V5ZM18 10V22M15 19L18 22L21 19M4 17L8 29Q18 33 28 29L32 17M4 17Q7 20 12 18M24 18Q29 20 32 17M3 23Q7 21 11 23T19 23T27 23T33 23',
  can:'M14 14H27L28 28Q21 31 13 28ZM14 14Q13 4 20 4T27 14M27 16C34 13 35 25 28 25M14 22L8 12Q4 6 2 11M14 26L7 14M2 15V17M4 20V23M8 23V25M14 17H27',
  waterRound:'M3 21Q6 24 10 22T18 22T26 22T33 22M5 25L9 31H27L31 25M18 3Q8 14 13 17Q18 21 23 17Q28 14 18 3ZM15 12Q14 14 17 16',
  stamp:'M18 3V33M3 18H33M8 8L28 28M8 28L28 8'
 };
 Object.assign(art,{audioHint:art.sound,rack:art.zones,cam:art.album,camera:art.album,clinic:art.survey,trait:art.sprout,isolate:art.tray,guard:art.ward,protect:art.ward,cutReason:art.cut,renew:art.soil,group:art.offset,repot:art.pot,whole:art.leaf,clockFace:art.clock,split:art.offset,one:art.pot,several:art.zones});
 art.move='M4 13H32M7 17H29L26 27H10ZM12 27V31H6M24 27V31H30M8 8H28M4 8L8 4M4 8L8 12M32 8L28 4M32 8L28 12';
 const icon=k=>art[k]?`<svg class="icon wharfIcon wharf-${k}" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="${art[k]}"/></svg>`:I(k);
 const menuArt={quests:'gift',friends:'pals',atlas:'journal',time:'clock',shelf:'survey',yardAll:'paw',album:'album',dna:'share',sky:'sky',roof:'color',moveHere:'move',
  gearBook:'ward',shop:'shop',exhibit:'survey',sheet:'pot',clinic:'survey',family:'keep',info:'info'};
 const menuSign=(a,source)=>menuArt[a]?icon(menuArt[a]):source.startsWith('i:')?icon(source.slice(2)):source;
 const toolSign=(a,key,v)=>icon(a==='home'?key:['zones','palette','move','nursery'].includes(a)?a:a==='act'&&art[v]?v:key);
 const weather=(w,h)=>icon(w.kind===3?'gust':w.kind===2?'rain':h<6||h>=18?'moon':w.kind===1?'sky':'sun');
 return {icon,coin,cash,stamp,menuSign,toolSign,weather}
})();
