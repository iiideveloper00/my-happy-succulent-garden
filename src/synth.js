// Purpose-built source/filter voice for short Mandarin game cues.
// No phoneme recordings or external voice files. Times and contours are authored for this character.
const LeafVoice=(()=>{
 const rate=22050;
 const prompts={
  0:'wan2 zheng3 de5 ye4 zi5',1:'fang4 dao4 miao2 pan2',2:'kai1 deng1',3:'kan4 yi2 kan4',4:'zhao3 gen1',5:'zhao2 xiao3 ya2',6:'yi2 dao4 pen2 li3',7:'pai1 zhang1 zhao4',8:'shou1 hao3 la5',
  broken:'huan4 yi2 pian4',find:'zai4 kan4 kan5',
  cut:'jian3 xia4 lai2',choice:'fen1 pen2 hai2 shi4 yi4 qi3 yang3',keep:'yi4 qi3 yang3',split:'fen1 pen2',clock:'deng3 yi2 deng3',water:'jiao1 shui3',repot:'huan4 pen2',drain:'dao4 shui3',garden:'dian3 yi4 pen2',place:'fang4 zhe4 li3',giant:'pai1 zhang1 zhao4'
 };
 const fv={
  a:[840,1320,2850],aa:[835,1560,2880],o:[510,970,2700],e:[550,1590,2740],ee:[530,2060,2990],i:[315,2590,3200],u:[365,865,2480],
  en:[495,1585,2680],eng:[566,1500,2640],zz:[445,1740,2810],n:[270,1530,2580],ng:[300,1260,2340],l:[345,1360,2820],m:[265,1030,2430]
 };
 const finals={
  an:['a','a','n'],ang:['a','a','ng'],ao:['a','a','o','u'],ai:['a','aa','i'],en:['en','en','n'],eng:['eng','eng','ng'],i:['i','i'],e:['e','e'],ie:['i','ee','ee'],ia:['i','aa','a'],iao:['i','aa','o','u'],ian:['i','ee','ee','n'],ou:['o','o','u'],uan:['u','a','a','n'],a:['a','a'],zz:['zz','zz']
 };
 const vowels={
  jian:['x','ian'],xia:['x','ia'],lai:['l','ai'],fen:['f','en'],hai:['h','ai'],shi:['sh','zz'],qi:['x','i'],yang:['','iang'],jiao:['x','iao'],shui:['sh','ui'],dian:['d','ian'],zhe:['zh','e'],
  wan:['','uan'],zheng:['zh','eng'],de:['d','e'],ye:['','ie'],zi:['z','zz'],fang:['f','ang'],dao:['d','ao'],miao:['m','iao'],pan:['p','an'],kai:['k','ai'],deng:['d','eng'],kan:['k','an'],yi:['','i'],zhao:['zh','ao'],gen:['g','en'],xiao:['x','iao'],ya:['','ia'],pen:['p','en'],li:['l','i'],pai:['p','ai'],zhang:['zh','ang'],shou:['sh','ou'],hao:['h','ao'],la:['l','a'],huan:['h','uan'],pian:['p','ian'],zai:['z','ai']
 };
 const cons={p:[.085,1400,1000,.21],d:[.023,3750,1560,.19],g:[.030,1530,965,.22],k:[.083,1800,1510,.19],sh:[.135,3080,1390,.27],zh:[.086,3240,1230,.3],z:[.066,4980,1825,.27],x:[.12,4580,1520,.3],f:[.115,3640,2020,.12],h:[.082,1100,1070,.16]};
 finals.iang=['i','a','a','ng'];finals.ui=['u','ee','i'];
 const mix=(a,b,x)=>a+(b-a)*x;
 const tones={1:[236,237,235,229],2:[176,166,191,251],3:[171,143,133,157],4:[256,228,177,133],5:[166,157,145,139]};
 function render(key){
  let seed=779;
  const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1;
  const out=[],silence=d=>{for(let i=0;i<d*rate;i++)out.push(0)};
  function band(){
   let a=0,b=0;
   return (x,hz,bw)=>{
    const r=Math.exp(-Math.PI*bw/rate),p=(2*Math.PI*hz)/rate;
    const y=2*r*Math.cos(p)*a-r*r*b+x*(1-r)*Math.sin(p);
    b=a;a=y;return y;
   }
  }
  silence(.03);
  const words=prompts[key].split(' ');
  words.forEach((word,j)=>{
   const t=Number(word.at(-1)),[initial,ending]=vowels[word.slice(0,-1)];
   const c=cons[initial],parts=[...finals[ending]];
   if(c){
    const f=band(),g=band(),len=Math.floor(c[0]*rate);
    for(let i=0;i<len;i++){
     const u=i/len,x=random(),stop=['k','p','g','d'].includes(initial);
     const env=stop?(.20+.85*Math.exp(-u*10)):.12+.88*Math.sin(Math.PI*u)**.7;
     out.push((f(x,c[1],c[2])+g(x,5200,2700)*.13)*env*c[3]*.52);
    }
   }
   if(initial==='m'||initial==='l')parts.unshift(initial);
   const length=Math.floor((t===5?.152:.258+(j===words.length-1?.081:0)+(t===2?.037:0)+(['l','m'].includes(initial)?.055:0))*rate);
   const formants=[band(),band(),band(),band(),band()];
   let phase=0,last=0;
   const contour=tones[t];
   for(let i=0;i<length;i++){
    const u=i/length,progress=Math.min(.9999,u*1.08),pos=progress*(parts.length-1),idx=Math.floor(pos);
    const frac=Math.max(0,Math.min(1,(pos-idx-.09)/.82)),blend=frac*frac*(3-2*frac);
    const left=parts[idx],right=parts[idx+1];
    const freq=k=>mix(fv[left][k],fv[right][k],blend);
    const nasal=x=>['n','ng','m'].includes(x)?1:0;
    const n=mix(nasal(left),nasal(right),blend),tp=u*3,ti=tp|0;
    const pitch=(mix(contour[ti],contour[ti+1],tp-ti)-3*j)*.93*(1+.007*random());
    phase=(phase+pitch/rate)%1;
    const wave=phase<.57?(1-Math.cos(phase*Math.PI/.57))*.5:phase<.71?Math.cos((phase-.57)*Math.PI/.28):0;
    const source=(wave-last)*8+.04*random();last=wave;
    const level=(.87+.13*Math.sin(Math.PI*u))*(1-.37*n)*Math.min(1,i/(rate*.016),(length-i)/(rate*.043));
    const signal=formants[0](source,freq(0),90)*1.2+formants[1](source,freq(1),145)*(1-.83*n)+formants[2](source,freq(2),180)*(.68-.57*n)+formants[3](source,3700,270)*.26+formants[4](source,4500,390)*.11;
    out.push(level*signal);
   }
   silence(t===5?.023:.014);
  });
  silence(.08);
  const max=out.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  return Float32Array.from(out,v=>.75*Math.tanh(v*1.6/max));
 }
 return {rate,render,prompts};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LeafVoice;
