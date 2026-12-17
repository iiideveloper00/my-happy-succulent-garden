const I=(()=>{
 const edge='#603a29',jade='#4c9e7b',warm='#ffbe58',milk='#fff6d8',blue='#65bfde',clayColor='#de7b4b';
 const p=(d,f='none',c=edge,w=2.5)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
 const o=(x,y,r,f,c=edge,w=2.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
 const box=(x,y,w,h,k,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${f}" stroke="${edge}" stroke-width="2.5"/>`;
 const g=(s,x=0,y=0,k=1,rot=0)=>`<g transform="translate(${x} ${y}) scale(${k}) rotate(${rot} 24 24)">${s}</g>`;
 const sprout=p('M24 37V24Q5 29 5 8Q22 6 24 22Q25 6 43 6Q44 23 24 24','#8bc568')+p('M24 24L14 16M24 24L34 14','none','#457449',2);
 const pot=p('M9 25L13 42Q24 47 35 42L39 25Z',clayColor)+box(6,21,36,8,3,'#ffa965')+p('M18 35Q24 38 30 35','none','#ffeaba',3);
 const head=(c=jade,n=7)=>Array.from({length:n},(_,i)=>g(p('M24 27Q11 13 24 2Q37 13 24 27Z',c,edge,2.1),0,0,1,i*360/n)).join('')+o(24,24,7,'#dded8c',edge,2);
 const plant=pot+g(head(),8,-1,.66),multi=pot+g(head(),0,5,.46)+g(head(),24,5,.46)+g(head('#7abb70'),11,-2,.56);
 const leaf=p('M8 39Q4 14 34 4Q55 26 14 42L9 42Z','#95d3ae')+p('M10 38L25 21','none','#48856d',2.5)+p('M20 16L26 12','none',milk,3);
 const tray=box(4,22,40,19,5,jade)+box(3,18,42,11,5,'#a57047')+o(12,23,1.8,milk,'none')+o(29,25,2,warm,'none');
 const camera=box(3,11,42,32,6,'#ffe6a3')+box(15,5,17,9,3,clayColor)+o(24,27,11,'#48a79c')+o(21,24,3,'#fff','none')+o(38,17,2,clayColor,'none');
 const tick=p('M10 24L20 34L39 13','none','#387756',6);
 const water=p('M24 4C19 15 9 22 9 30a15 15 0 0 0 30 0C39 22 29 15 24 4Z',blue)+p('M15 29q0 6 5 7','none',milk,3);
 const build=g(p('M18 6H33L43 16H31L27 22H17L12 17H4V7H13V11L18 6Z','#aabeb7')+box(17,20,11,25,3,clayColor)+p('M20 26V36','none','#ffd584',2),0,0,1,33);
 const a={
  plant,pot,keep:multi,group:multi,leaf,camera,build,water:p('M33 18Q48 9 45 24Q42 34 34 33M15 28L5 15L2 20L17 38','none',edge,6)+p('M33 18Q48 9 45 24Q42 34 34 33M15 28L5 15L2 20L17 38','none',blue,3)+box(13,18,23,23,4,blue)+box(15,13,19,6,3,'#c2edec')+g(water,16,19,.34),drop:water,
  drain:g(pot,7,-3,.86,37)+g(water,-1,24,.5),
  cut:p('M19 31L37 3Q45 17 25 28L30 34M28 32L10 4Q2 16 22 28','#d5e5dc')+o(14,35,8,'#ff8758')+o(34,35,8,'#ff8758')+o(14,35,3,milk)+o(34,35,3,milk)+o(24,24,3,warm),
  one:g(multi,0,1,.72)+g(plant,21,19,.56),
  split:g(plant,0,13,.53)+g(plant,22,13,.53)+p('M24 14V5M24 7L8 14M24 7L40 14'),
  several:g(plant,9,-2,.6)+g(plant,-2,19,.6)+g(plant,21,19,.6),
  offset:g(head('#a6cc6c',5),-1,-1,.72)+g(head('#cdeb8b',4),22,18,.56)+p('M26 9L41 5l-3 11'),
  0:p('M5 42L9 24L17 32L22 9L29 28L41 17L37 41Z','#8aba59'),
  1:box(7,25,6,17,1,wood)+box(33,25,6,17,1,wood)+box(4,17,40,10,2,plank)+g(plant,13,-6,.5),
  2:p('M8 42V13H40V42','none',wood,4)+p('M2 19L8 7H40L46 19Q41 28 35 19Q29 27 24 19Q18 27 13 19Q7 28 2 19Z',jade)+g(plant,14,23,.44),
  3:p('M24 3V12M6 43H42','none',edge,4)+box(5,8,38,9,3,blue)+p('M12 22l-4 8M24 22v5M36 22l4 8','none','#d68c26',3)+g(plant,13,23,.47),
  4:g(head(),2,7,.49)+g(head('#ffc06c'),15,0,.54)+g(head('#ef979a'),26,13,.43)+box(3,27,42,14,3,plank)+p('M11 28v12m9 -12v12m9 -12v12m9 -12v12'),
  5:box(5,29,25,12,5,'#c1aa8e')+box(18,15,24,12,5,'#c7c8b3')+box(7,4,17,10,5,'#e0c8a1'),
  flowers:head('#ed956f',5),tree:p('M19 44L21 23H27L30 44Z',wood)+o(15,22,11,jade)+o(33,22,11,jade)+o(24,12,11,'#9eca62'),
  swing:p('M4 42L10 9H38L44 42M15 9V34M33 9V34','none',edge,3)+box(10,31,28,7,3,warm)+box(5,5,38,7,3,clayColor),
  fountain:p('M5 28H43Q41 46 24 45Q7 46 5 28Z',blue)+p('M23 26Q14 7 6 20M24 25Q34 9 42 20M24 24V13','none','#348cad',3)+o(24,9,5,blue),
  move:p('M24 3L16 11H21V20H11V15L3 24L11 33V28H21V37H16L24 45L32 37H27V28H37V33L45 24L37 15V20H27V11H32Z','#7fc3b0'),
  back:p('M40 24H9M22 10L8 24L22 38','none',edge,5),
  close:p('M11 11L37 37M11 37L37 11','none',edge,5),
  zoom:o(20,19,14,'#b1e4e3')+p('M31 30L43 42M12 19H28M20 11V27','none',edge,4),
  reset:p('M5 18V6H17M43 18V6H31M5 30V42H17M43 30V42H31','none',edge,4)+g(plant,10,9,.59),
  book:p('M24 12Q16 6 4 9V37Q13 34 24 41Q32 34 44 37V9Q33 6 24 12V41','#f9dda5')+p('M10 17l8 2M10 24l8 2M30 19l8 -2M30 26l8 -2'),
  sound:p('M3 18H12L23 8V40L12 30H3Z',jade)+p('M30 16Q39 24 30 32M37 10Q50 24 37 38','none',edge,3),
  mute:p('M3 18H12L23 8V40L12 30H3Z','#e8be7e')+p('M31 18L43 30M31 30L43 18','none',edge,4),
  cc:box(3,8,42,32,7,milk)+p('M10 21H18M23 21H38M10 29H27M32 29H38','none',edge,3),
  album:box(3,7,37,37,4,jade)+g(box(7,4,36,37,3,milk)+g(head(),11,7,.56)+p('M15 35H33'),0,0,1,8),
  bud:head('#9bc46f',5),sprout:head('#98cf73',5),
  tray:tray+g(leaf,10,-1,.67),
  clock:o(24,24,19,'#ffe6a2')+p('M24 10V24L34 31','none',edge,4)+o(24,24,3,clayColor),
  repot:pot+p('M6 16H42M13 9L6 16L13 21M35 9L42 16L35 21','none',edge,3.2),
  hand:p('M13 25V9a4 4 0 0 1 8 0V20Q26 15 29 20Q36 17 37 23Q45 23 42 34L36 44H16L4 29Q2 22 9 24L13 28Z','#fffbea')+box(14,38,24,8,3,warm),
  roof:p('M7 22V41H41V22Z',milk)+p('M3 24L24 4L45 24L41 28L24 13L7 28Z',clayColor)+box(18,25,12,16,2,jade),
  color:box(7,19,34,22,4,clayColor)+p('M10 20V12Q24 -2 38 12V20',milk)+o(22,27,6,blue)+o(13,33,4,warm)+o(32,35,4,jade),
  add:p('M24 7V41M7 24H41','none','#336a4b',6),yes:tick,
  sun:o(24,24,11,'#ffce52')+Array.from({length:8},(_,i)=>g(p('M24 3V8','none',edge,3),0,0,1,i*45)).join(''),
  whole:leaf,broken:p('M17 34L12 25L5 28Q4 12 33 4Q47 16 30 30L24 26Z','#97d2b5')+p('M14 37L23 45M14 45L23 37','none','#973d2b',3),
  full:o(24,24,20,'#fff0b8')+p('M12 18H36M12 25H36M12 32H36','none',edge,4),
  bird:o(23,25,18,'#d58843')+o(23,28,15,'#fff1c4','none')+o(16,26,2.7,edge,'none')+o(30,26,2.7,edge,'none')+p('M19 30H27L23 34Z',warm)+box(12,4,22,11,5,'#ffd571')+box(4,12,39,6,3,warm)
 };
 a.lamp=a[3];a.shade=a[2];a.nursery=a.plant;
 a.left=a.back;a.right=g(a.back,0,0,1,180);a.up=g(a.back,0,0,1,90);a.down=g(a.back,0,0,1,-90);
 a.turn=p('M41 20Q40 7 25 6Q8 4 6 22Q4 39 22 42Q35 45 41 33M32 16L42 23L45 11','none',edge,4)+g(plant,11,11,.56);
 return (id,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${a[id]||a.plant}</svg>`;
})();
