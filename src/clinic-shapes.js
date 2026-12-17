// Magnified inspection scenes. Plant identities, leaf tints and proportions come from the actual specimen.
function inspectionBug(a,kind,scale=1){
 const b=group(a,0,0,0,scale);
 if(kind==='shield'){
  ball(b,0,0,0,.100,.148,.054,'#743e21');
  ball(b,0,.008,.024,.084,.127,.056,'#ba7339');
  ball(b,.012,.026,.045,.057,.081,.042,'#d8984f');
  ball(b,-.004,.038,.073,.018,.028,.015,'#f5cb81');return
 }
 const soil=kind==='soilBug';
 const color=soil?'#f1ddcd':'#fff7e9';
 ball(b,0,0,0,.068,.128,.048,soil?'#c29186':'#c3aa9e');
 for(let i=-3;i<=3;i++){
  const w=1-.025*i*i;
  ball(b,0,.032*i,.014,.078*w,.023,.047*w,color);
  if(!soil)for(const dir of [-1,1])stick(b,[dir*.045,i*.032,0],[dir*(.106-.002*i*i),.036*i,.045],.008,'#fffbea')
 }
 if(!soil)for(const sign of [-1,1])stick(b,[.024*sign,-.10,.018],[.063*sign,-.168,.053],.007,'#fff7eb');
 for(const sign of [-1,1]){
  ball(b,.032*sign,.092,.038,.007,.008,.006,'#654343');
  for(let j=0;j<3;j++)stick(b,[.028*sign,j*.049-.047,-.008],[.094*sign,(j-1)*.073,.002],.004,'#a1705a')
 }
}
function colony(a,p,k,index,spots){
 const pos=spots[index],c=group(a,...pos);
 c.rotation.z=(index-1)*.62;
 if(k!=='shield'){
  const wax=k==='meal'?'#fffbef':'#f6f4e8';
  for(let i=0;i<10;i++){
   const x=.092*Math.cos(i*2.4),y=.112*Math.sin(i*2.4);
   ball(c,x,y,-.018,.028+.007*(i%3),.03,.024,wax)
  }
 }
 inspectionBug(c,k,k==='soilBug'?.72:1);
 const small=group(c,-.125,.08,.009);small.rotation.z=-.56;
 inspectionBug(small,k,.45)
}
function inspectionAnt(){
 const a=group();
 const dark='#49251d';
 ball(a,0,.024,-.055,.029,.024,.041,'#43211c');
 ball(a,0,.026,.002,.019,.017,.028,'#73402a');
 ball(a,0,.029,.044,.027,.025,.025,dark);
 for(const k of [-1,1]){
  stick(a,[.013*k,.041,.048],[.027*k,.055,.088],.003,dark);
  stick(a,[.027*k,.055,.088],[.052*k,.046,.089],.003,dark);
  for(let j=-1;j<=1;j++){
   stick(a,[0,.031,j*.016],[k*.043,.044,j*.043],.004,dark);
   stick(a,[k*.043,.044,j*.043],[k*.067,0,j*.065],.004,dark)
  }
 }
 return bake(a)
}
function clinicalRoots(a,p,k,cleared){
 const src=group(),cap=group(a,0,.71,0,.79);
 const copy={...p,bareRoots:true,guard:false,bloom:null,phase:'idle',grass:[],wet:0,rot:0,shell:0,mix:0,peck:false};
 plant(cap,copy,true);
 const base=.71+.79*.67*(.79+p.pot*.15);
 const fail=k==='root'&&!cleared,contacts=[];
 cyl(a,0,base-.07,0,.162,.099,.20,'#95743d',16);
 for(let i=0;i<14;i++){
  if(cleared&&k==='root'&&i%3!==0)continue;
  const damaged=fail&&(i%3!==0),seed=((p.look+i*3271)>>>0)%47/47;
  const theta=i*2.399+.24;
  const r=.24+.241*seed;
  const tone=damaged?(i%2?'#5d3a2e':'#3c2724'):cleared?'#fae6be':'#dab981';
  const length=(damaged?.49:.72)+.23*(1-seed);
  // Two foreground strands are inspected separately. After care the surviving left strand is visible.
  const focus=k==='root'&&[1,3,6].includes(i);
  const at=t=>focus?[(i===3?.31:i===6?-.43:-.29)*Math.sin(t*1.95)+.027*Math.sin(i+t*9),base-.045-t*length,
   (i===6?.386:.58)*Math.sin(t*1.7)+.021*Math.cos(13*t+i)]:[Math.cos(theta)*r*Math.sin(t*1.63)+.043*Math.sin(i+t*11),base-.045-t*length,Math.sin(theta)*r*Math.sin(t*1.7)+.036*Math.cos(t*13+i)];
  if(focus&&i===(cleared?6:1))contacts[0]=at(.67);
  if(focus&&i===3)contacts[1]=at(.67);
  for(let j=0;j<8;j++){
   const A=at(j/8),B=at((j+1)/8),w=(damaged?.047:.029)*(1-j*.088);
   stick(src,A,B,w,tone);
   if(j===2||j===4||j===6){
    const pt=[B[0]+.13*Math.cos(theta+2*j),B[1]-.116,B[2]+.097*Math.sin(theta+2*j)];
    stick(src,B,pt,w*.62,tone);
    stick(src,pt,[pt[0]+.048*Math.sin(i*j),pt[1]-.085,pt[2]-.026],w*.35,tone)
   }
   if(damaged&&(j+2*i)%4===0)ball(src,...B,w*1.6,w*1.88,w*1.55,tone)
  }
 }
 const roots=group(a,0,0,0,1);roots.add(src);
 if(k==='soilBug'&&!cleared){
  const pos=[[-.30,base-.43,.295],[.235,base-.32,.32],[.017,base-.73,.43]];
  for(let i=0;i<3;i++)colony(a,p,'soilBug',i,pos)
 }
 // The plant has been temporarily lifted. Its pot remains at the side of the bench.
 const empty=group(a,-.726,0,-.18,.46);empty.rotation.z=.18;
 clay(empty,0,0,0,1,p.paint,p.wet);
 return contacts.length===2?contacts:[[.032,base-.55,.446]]
}
function clinicalLeaf(a,p,k,cleared){
 const site=group(a,0,.082,0);
 const isPaddle=Garden.flap(p),type=Garden.sprig(p);
 const spot=Garden.leaves(p)[0]||0;
 const geo=type?twigBlade(p,type.form,spot%3):isPaddle?paddleGeo(p.blush):leafGeo(p.kind,false,p.gene,p.look%24,p.sp,mutationTint(p,spot));
 const leaf=shape(site,geo,0xffffff,0,0,0,isPaddle?1:2.23,1.31,1.69);
 leaf.rotation.x=-1.46;
 // A second leaf behind the first shows the protected axil at the stem.
 cyl(site,0,.12,-.03,.086,.098,.28,'#62804d');
 for(const dir of [-1,1]){
  const side=group(site,0,.068,-.25,.63);
  side.rotation.z=dir*.82;side.rotation.y=-.38*dir;
  const l=shape(side,geo,0xffffff,0,0,0,1,1,.99);l.rotation.x=-1.13
 }
 const spots=[[-.195,.668,.211],[.202,1.09,.141],[-.009,.32,.164]];
 if(!cleared&&Garden.handClean(k)){
  for(let i=0;i<3;i++)if(!(p.exam?.removed&(1<<i)))colony(a,p,k,i,spots);
  if(k==='meal'){
   for(let i=0;i<4;i++)ball(a,.20+.107*Math.sin(i*2.4),.47+.043*i,.17,.039,.038,.038,'#efb74d')
  }
 }
 return spots
}
function clinicalModel(a,p){
 const k=Garden.caseKind(p),cleared=['recheck','watch'].includes(p.exam?.phase);
 const copy={...p,phase:'idle',guard:false,bloom:null,peck:false,rot:0};
 const scale=.79+p.pot*.15;
 const h=.67*scale;
 if(p.clinicLens===3)return clinicalRoots(a,p,k,cleared);
 if(p.clinicLens===1)return clinicalLeaf(a,p,k,cleared);
 const sick=p.clinicLens===2&&k==='heart'&&!cleared;
 plant(a,{...copy,heartSign:sick},true);
 if(p.clinicLens===2){
  const base=h+(p.kind===0||Garden.profile(p).dual?Garden.stemHeight(p):.12)+.42;
  if(sick){
   // Collapsing young leaves, asymmetric lesions and a shallow, wet centre.
   ball(a,-.029,base+.02,.012,.139,.073,.177,'#3a3026');
   for(const [x,z,turn,length,width,c] of [[-.109,.04,.33,.24,.071,'#654135'],[.04,-.09,1.91,.18,.072,'#3d2621'],[.041,.033,2.8,.142,.063,'#6b472d'],[.02,.038,.994,.20,.083,'#75513a']]){
    const leaf=group(a,x,base+.037,z);
    leaf.rotation.y=turn;leaf.rotation.x=.27;
    gem(leaf,0,-.016,.062,width,.040,length,c).rotation.z=.26;
    gem(leaf,.006,.006,.054,width*.7,.028,length*.81,'#443029');
    stick(leaf,[.01,.023,-.014],[-.021,.017,.076],.009,'#927759')
   }
   ball(a,-.012,base+.085,-.004,.09,.014,.058,'#6a604d');
   ball(a,-.039,base+.103,-.014,.029,.006,.012,'#d3bfa6')
  }
  return [[0,base+.1,0]]
 }
 return [[0,h+.045,.61*scale]]
}
