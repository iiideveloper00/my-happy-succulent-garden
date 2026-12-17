// The village shares the real plant transitions. Only the demonstration seed,
// short stage lengths and the separate 100× timeline differ.
function VillageStory(G){
 const rate=100,slot=G.key+'.village.tour',clockStart=8*3600000;
 const units=['認識盆土','朧月葉插','七福神砍頭','玉露分株','入園紀念'];
 // Durations below are simulated seconds in this short example, not cultivation advice.
 const steps={
  hello: [0,2,'這盆朧月已經回乾','幫它澆一次水。','water','澆水','water','drink'],
  drink: [0,2,'水流進介質了','等盆土回乾，再看新葉。',350,'clock','fresh'],
  fresh: [1,2,'心葉長出來了','把朧月轉過來，找一片健康葉。','leaf','選葉',null,'pick'],
  pick:  [1,2,'點一片飽滿的葉','也可以點下方葉子，選外圈的一片。','whole','選外葉',null,'take'],
  take:  [1,2,'保留完整的葉基','再點另一片可以改選。','leaf','取下這片','pluck','seal'],
  seal:  [1,2,'葉基完整','讓傷口先穩定。',320,'clock','plant'],
  plant: [1,2,'傷口已經乾了','把葉片放到透氣的苗盤。','tray','放苗盤','tray','roots'],
  roots: [1,2,'葉基貼近介質','看看細根從哪裡伸出。',420,'clock','bud'],
  bud:   [1,2,'先看到根了','這一株接著會冒出小芽。',370,'sprout','pot'],
  pot:   [1,2,'新芽冒出來了','幫小朧月找個家。','pot','分到小盆','pot','baby'],
  baby:  [1,'new','第一盆小苗','這是剛才那片葉長出來的。','plant','去看七福神',null,'see'],
  see:   [2,1,'這盆七福神有明顯的莖','進入砍頭視角，母株會留在原處。','cut','找莖',null,'aim'],
  aim:   [2,1,'先找葉叢下方的莖','點莖的中間，或點下方選中段。','zoom','看中段',null,'line'],
  line:  [2,1,'上下都留一段莖','這次示範從中段分離，頂芽也能養。','cut','分離頂芽','snip:50','ends'],
  ends:  [2,1,'兩邊都有新傷口','傷口要分開看，先等兩邊穩定。',430,'clock','separate'],
  separate:[2,1,'這次兩邊都乾燥硬實','把頂芽放上排水盤，留下母樁。','tray','安放頂芽','tray','crown'],
  crown: [2,1,'看看切口下方','發根後才能分盆。',380,'clock','crownPot'],
  crownPot:[2,1,'頂芽有新根了','給頂芽一個盆。','repot','頂芽上盆','pot','stump'],
  stump: [2,1,'回到原來的母樁','等葉腋出現側芽。',380,'clock','shoot'],
  shoot: [2,1,'這次長出六個側芽','再等一下，小蓮座就會展開。',365,'clock','choice'],
  choice:[2,1,'要怎麼養這六頭？','留下整叢，或把五個側芽分開。','keep','留群生','keep','group'],
  split: [2,1,'留下母樁上的一頭','其他五頭各自發根。','several','分出五頭','several','sideDry'],
  sideDry:[2,1,'側芽也有傷口','先等傷口穩定。',280,'clock','sideTray'],
  sideTray:[2,1,'小蓮座準備好了','分開放在苗盤上。','tray','放苗盤','tray','sideRoot'],
  sideRoot:[2,1,'小蓮座正在發根','每個側芽都要自己長根。',350,'clock','sidePot'],
  sidePot:[2,1,'這次五頭都長根了','各自分到一個小盆。','pot','五頭分盆','pot','group'],
  group: [2,1,'七福神的新家','輕輕滑動，看一圈剛才的成果。','offset','去看玉露',null,'offset'],
  offset:[3,3,'玉露旁邊有帶根側芽','這盆從側芽開始。','offset','分出側芽','offset','settle'],
  settle:[3,3,'讓側芽適應新環境','葉片的透明區域叫做葉窗。',300,null,'settled'],
  settled:[3,3,'小玉露準備好了','讓自己的根住進新盆。','repot','玉露上盆','pot','finish'],
  finish:[4,'new','歡迎成為園主','在自己的花園，時間走 10 倍。',null]
 };
 function fresh(t){
  const s=G.initial();
  s.practice=s.guided=true;s.guide=false;s.cash=0;s.breeding=false;
  s.village={v:1,stage:'hello',origin:t,elapsed:0,made:[],stageAt:0};
  s.focus=2;
  return s
 }
 function age(s,t){return Math.max(s.village.elapsed,Math.floor((t-s.village.origin)*rate))}
 function active(s){return steps[s.village.stage]}
 function subject(s){
  const key=active(s)[1];
  return G.by(s,key==='new'?s.village.made.at(-1):key)
 }
 function duration(s){const ms=active(s)[4];return Number.isInteger(ms)?ms*1000:0}
 function remaining(s,t){return Math.max(0,duration(s)-(age(s,t)-s.village.stageAt))}
 function transition(s,k,t,arg){
  if(!s?.practice||!s.guided||s.village?.v!==1||!Object.hasOwn(steps,s.village.stage))return false;
  const j=s.village,u=active(s),waiting=duration(s)>0,choice=j.stage==='choice'&&k==='split';
  if(j.stage==='finish'||!choice&&(k!==(waiting?'due':j.stage)||waiting&&remaining(s,t)>0))return false;
  const p=subject(s),n=s.plants.length;
  let action=choice?'split':waiting?u[5]:u[6],next=choice?'split':waiting?u[6]:u[7];
  if(!p)return false;
  if(k==='pick'){
   const leaves=G.leaves(p);
   if(!leaves.includes(arg))return false;
   j.selected=arg
  }
  if(action==='pluck'){
   if(!G.leaves(p).includes(j.selected))return false;
   action='pluck:'+j.selected
  }
  if(action&&!G.act(s,p,action,t))return false;
  if(k==='choice'||choice)j.decision=choice?'split':'keep';
  if(s.plants.length>n)j.made.push(...s.plants.slice(n).map(p=>p.id));
  j.elapsed=age(s,t);j.stage=next;j.stageAt=j.elapsed;
  s.focus=subject(s).id;
  return true
 }
 function valid(s){
  const j=s?.village;
  return !!(s?.practice&&s.guided&&j?.v===1&&Object.hasOwn(steps,j.stage)&&
   [j.origin,j.elapsed,j.stageAt].every(n=>Number.isSafeInteger(n)&&n>=0)&&j.stageAt<=j.elapsed&&
   Array.isArray(j.made)&&new Set(j.made).size===j.made.length&&j.made.every(id=>!!G.by(s,id))&&subject(s)&&G.valid(s))
 }
 function time(s,t){
  const seconds=Math.floor((clockStart+age(s,t))/1000);
  return [Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
 }
 return {rate,slot,units,steps,fresh,subject,valid,active,transition,duration,remaining,time,age}
}
if(typeof module!=='undefined'&&module.exports)module.exports=VillageStory;