// Branch-based plants share the same leaf IDs across the nursery tray, raycasts and growth journal.
function stemPath(p,radius,axis,t){
 const arch=Garden.sprig(p),type=arch.form,lean=(p.look%41/41-.5)*.38;
 const h=1+.105*(p.stretch||0),spread=axis===0?0:1,juvenile=p.size<3;
 let x=0,y=0,z=0;
 if(type==='tail'){
  const angle=(axis?-1.04:.46)+lean*.6;
  const extent=(.66/radius+.14)*Math.sin(Math.min(1,t*2.23)*Math.PI/2)+.1*t;
  x=extent*Math.sin(angle);z=extent*Math.cos(angle);
  y=.24*Math.sin(Math.PI*t*1.53)-Math.max(0,t-.46)*(juvenile?.66:axis?.78:1.02);
 }else if(type==='jade'){
  const angle=axis*2.4+(p.look%29/29-.5)*.72;
  const r=spread*.58*t;
  x=Math.cos(angle)*r;z=-Math.sin(angle)*r;
  y=axis?.36+.51*t:1.25*t
 }else if(type==='mat'){
  const angle=axis*2.4+lean,dist=(axis?.74:.18)*t;
  x=dist*Math.cos(angle);z=dist*Math.sin(angle);y=.07+.24*t*t+.04*Math.cos(angle)
 }else{
  const side=axis===0?0:axis===1?-1:1;
  x=(lean*t+side*.57*Math.sin(t*1.63))*(type==='bean'?1.07:1);
  y=(type==='rabbit'?1.3:type==='paw'?1.06:.9)*(axis?.16+.6*t:t);
  z=(axis===1?.29:axis===2?.14:-.18)*t+.05*Math.sin(t*4);
  if(type==='bean'||type==='club')y+=.055*Math.sin(t*3+axis*1.8)
 }
 return [x*radius,y*radius*h,z*radius]
}
function twigBlade(p,style,phase,id=phase){
 const g=p.gene,pat=(p.look+phase)%12,sp=Garden.species(p);
 const digits=style==='paw'?4+((p.look^id)>>>0)%3:0;
 const name=['twig',sp,pat,g?.hue,g?.stripe,g?.tier,digits].join('/');
 return cached(name,()=>{
  const points=[],cols=[],idx=[],steps=digits?25:style==='rabbit'?28:18,sides=digits?digits*12:style==='rabbit'?28:16,d=Garden.profile(p);
  const paw=style==='paw',rabbit=style==='rabbit',jade=style==='jade',dense=style==='mat',tail=style==='tail',bean=style==='bean',club=style==='club';
  const w=({paw:.394,rabbit:.215,jade:.306,bean:.237,club:.167,mat:.37,tail:.226})[style];
  const thickness=({paw:.16,rabbit:.094,jade:.091,bean:.236,club:.17,mat:.298,tail:.214})[style];
  const c=new T.Color(d.c),end=new T.Color(d.d);
  if(paw)c.set('#79a551');
  if(rabbit)c.set('#93ae98');
  if(dense)c.set('#8ab8ae');
  if(jade)c.set('#459057');
  const geneHue=g?[.46,.77,.97,.08,.57,.25][g.hue]:0;
  for(let j=0;j<=steps;j++){
   const t=j/steps;
   const r=Math.sin(Math.PI*Math.pow(t,paw?1.62:rabbit?1.27:tail?1.116:1.43));
   const body=Math.pow(Math.max(.000001,r),tail?.62:bean?.446:club?.39:paw?.44:.57);
   for(let i=0;i<sides;i++){
    const theta=i*TAU/sides,along=Math.sin(theta);
    const u=paw?(2/Math.PI)*Math.asin(along):along;
    const v=paw?Math.sign(Math.cos(theta))*Math.sqrt(Math.max(0,1-u*u)):Math.cos(theta);
    const rise=(paw||rabbit?.093:tail?.177:bean?.065:dense?.03:.097)*t*t;
    const fold=.036*u*u*body+(paw?.045:0)*body;
    const drift=(pat%4-1.5)*.015*t*t;
    const toe=paw?Math.abs(Math.sin((u+1)*Math.PI*.5*digits))**1.45:0;
    if(paw){
     const end=T.MathUtils.smoothstep(t,.686,1);
     const f=(.448+.562*Math.sin(Math.min(.813,t)*1.94)**1.14)*(.985-.092*end);
     const h=Math.sin(Math.PI*t**1.41)**.57;
     const tipLift=end*(.023+.024*toe);
     const toeCurve=.11*t*t+.02*Math.sin(t*3.6);
     const z=t*(1-.122*end*u*u)+end*(.122*toe-.038);
     const y=toeCurve+tipLift+h*(thickness*v+.031*u*u)+end*.018*toe*v*(1-t**9);
     points.push(w*f*u+drift,y,z)
    }else points.push(w*u*body+drift,rise+fold+thickness*v*body,t);
    const hue=c.clone().offsetHSL(.0024*(pat-6),.003*(pat-6),.017*(phase-1));
    hue.lerp(new T.Color('#ebedcd'),(paw?.23:rabbit?.39:.107)*t);
    if(g){
     hue.lerp(new T.Color().setHSL(geneHue,.46,.34+.36*t),.25);
     if(g.tier&&Math.abs(u-(g.stripe-1)*.3)<.14)hue.lerp(new T.Color('#fff4c3'),.61);
     if(g.tier>=2&&Math.abs(u)>.8)hue.lerp(new T.Color('#f1db88'),.52)
    }
    if(bean||club)hue.lerp(end,Math.min(1,Math.max(0,(t-.64-.014*(pat%7))/.26)));
    if(jade&&Math.abs(u)>.95)hue.lerp(new T.Color('#be6e33'),.24);
    if(tail||dense)hue.lerp(end,.42*t);
    if(paw){
     const stain=T.MathUtils.smoothstep(t+.114*toe,.964,1.067);
     hue.lerp(new T.Color('#b8763c'),stain*.88);
     hue.lerp(new T.Color('#7f432d'),stain*stain*.83)
    }
    if(rabbit){
     const depth=Math.abs(u)+Math.max(0,t-.86)*.99;
     const spots=.53+.42*Math.cos(t*37.3+Math.sin(pat+3)*1.19+u);
     hue.lerp(end,(t>.952?.96:T.MathUtils.smoothstep(t,.4,.59)*T.MathUtils.smoothstep(depth+.151*spots,.968,1.077))*.91)
    }
    const shine=Math.pow(Math.max(0,.47*u+.87*v),16)*Math.exp(-44*(t-.65)**2);
    hue.multiplyScalar(.76+.27*t+.105*v);
    hue.lerp(new T.Color('#fffce9'),shine*(bean?.36:jade?.21:.08));
    cols.push(hue.r,hue.g,hue.b);
    if(j){const a=j*sides+i,b=j*sides+(i+1)%sides;idx.push(a-sides,a,b,b,b-sides,a-sides)}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();
  if(paw||rabbit)geo.userData.pane={steps,sides,section:paw?17:18};
  else if(tail)geo.userData.lamina={steps,sides};
  return geo
 })
}
function pads(leaf,p,id,style){
 if(style==='paw'||style==='rabbit'){
  // Fine pale hairs use the same surface as the leaf, even on its lower side.
  const geo=leaf.geometry,a=geo.attributes,{steps,sides}=geo.userData.pane;
  const root=new T.Vector3(),normal=new T.Vector3();
  for(let i=0;i<21;i++){
   const row=3+((i*17+id*5)%(steps-5));
   const f=i%2?.25:.75;
   const angle=(Math.round(f*sides)+((i*11+id*17)%7)-3+sides)%sides;
   const at=row*sides+angle;
   root.fromBufferAttribute(a.position,at);normal.fromBufferAttribute(a.normal,at).normalize();
   const end=root.clone().addScaledVector(normal,.013+.005*Math.sin(id+3*i));end.z+=.009;
   const len=root.distanceTo(end);
   const hair=shape(leaf,cached('soft-bristle',()=>new T.ConeGeometry(1,1,4)),'#e8ebcc',(root.x+end.x)/2,(root.y+end.y)/2,(root.z+end.z)/2,.0024,len,.0024);
   hair.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(root).normalize())
  }
 }
}
function sprigPlant(parent,p,base,radius){
 const arch=Garden.sprig(p),style=arch.form;
 const a=group(parent,0,base,0),all=Garden.rankLeaves(p,0,p.growing||0);
 const jade=style==='jade',tail=style==='tail',mat=style==='mat',paired=arch.paired;
 const thickness=jade?.067:tail?.036:mat?.026:.044;
 for(let axis=0;axis<arch.counts.length;axis++){
  if(axis&&p.size<3||axis>1&&p.size===3)continue;
  let prev=stemPath(p,radius,axis,0);
  if(jade&&axis)stick(a,stemPath(p,radius,0,.288),prev,.042,'#936754');
  for(let n=1;n<=12;n++){
   const point=stemPath(p,radius,axis,n/12);
   stick(a,prev,point,thickness*radius*(1-.33*n/12),jade?'#956f50':'#73975a');
   prev=point
  }
 }
 for(const blade of all){
  const {i,n,axis,rank,stage,id,burn}=blade,juvenile=p.size<3;
  const near=stage==='new',faded=stage==='fading',dry=stage==='dry';
  const t=paired?(Math.floor(i/2)+1)/(n/2):(i+1)/n;
  const pos=stemPath(p,radius,axis,t);
  const link=group(a,...pos);
  const g=group(link),angle=paired?(rank%2)*Math.PI+Math.floor(rank/2)*Math.PI/2+axis*.79+.42:rank*2.39996+axis*1.36;
  g.rotation.y=angle+(p.look%23)*.05;
  if(tail&&t>.39){
   const v=stemPath(p,radius,axis,Math.max(0,t-.06)),dir=new T.Vector3(...pos).sub(new T.Vector3(...v)).normalize();
   link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
  }
  const thickness=Garden.thin(p,id)?.75:1;
  const width=({paw:.56,rabbit:.69,bean:.45,club:.51,mat:.29,tail:.354,jade:.535})[style];
  const f=(1+.086*Math.sin(p.look*.021+id*31))*(axis&&!mat?.93:1)*(dry?.94:faded?.94:near?.73+.22*blade.step:1);
  const len=width*radius*f*(juvenile?1.16:1);
  const leaf=shape(g,twigBlade(p,style,id%3,id),0xffffff,0,0,.015,len*(p.gene?[.91,1,1.09][p.gene.form]:1),len*thickness,len);
  leaf.rotation.x=-(tail?.46:jade?.145+.31*t:style==='rabbit'?.52+.62*t:paired?.16+.44*t:.25+.78*t)+.1*Math.cos(p.look+id)+(dry?.54:faded?.32:0);
  leaf.rotation.z=.107*Math.sin(id*13+p.look);
  livingBlade(leaf,p,id,{dry:dry||faded,burn});
  if(!dry)pads(leaf,p,id,style);
  if(faded||dry)leaf.geometry=witheredBlade(leaf.geometry,id,p.look,stage);
  if(burn&&!dry){
   const y=paired?.16:.235;
   ball(leaf,0,y,.68,.142,.069,.135,'#904834');ball(leaf,0,y+.042,.683,.111,.05,.107,'#f7cea0')
  }
  const watching=p.picking==='watch';
  if(watching||(p.picking==='tidy'?dry:p.picking==='leaf'&&!dry&&!faded)&&(!p.allowed||p.allowed.includes(id))){
   leaf.userData.part=id;
   if(p.selected?.includes(id)){
    if(!dry)leaf.material=material('#eaa32e');ball(leaf,0,.23,.66,.102,.1,.105,'#fffdeb')
   }else if(p.target===id)leaf.material=material('#ffe490')
  }
 }
}

// The stems run across the mix, arch over the actual rim and then hang under
// gravity. A single growth seed fixes each shoot, its pairs and their mottling.
function vineBlade(form,variant){
 return cached('vine/'+form+'/'+variant,()=>{
  const bead=form==='pearls',heart=form==='hearts',n=heart?32:bead?22:17,steps=heart?15:bead?12:9;
  const pts=[],col=[],idx=[],v=variant*.917;
  const dark=new T.Color(bead?'#367343':heart?'#285742':'#507441');
  const light=new T.Color(bead?'#abd66e':heart?'#c3d4c0':'#bacc69');
  const back=new T.Color(heart?'#6e3d5b':'#668c48');
  const vein=new T.Color(bead?'#174d2d':heart?'#a7bca7':'#cdce94');
  for(let j=0;j<=steps;j++){
   const t=j/steps,rho=Math.sin(Math.PI*t),pole=Math.cos(Math.PI*t);
   for(let i=0;i<n;i++){
    const a=i*TAU/n,c=Math.cos(a),u=Math.sin(a);
    let x,y,z;
    const color=dark.clone();
    if(bead){
     const facing=.41+pole*.34+.22*u;
     const waist=rho*(.968+.08*pole+.04*Math.sin(v+4*a));
     x=u*waist;y=pole-.22*Math.pow(t,19);z=c*waist;
     const stripe=c>.2?1-T.MathUtils.smoothstep(Math.abs(u+.052*Math.sin(8*t+v)),.049,.29):0;
     const channel=stripe*T.MathUtils.smoothstep(t,.13,.32)*(1-T.MathUtils.smoothstep(t,.84,.97));
     color.lerp(light,Math.max(0,.48+.21*facing+.111*Math.sin(v)));
     color.lerp(vein,channel*.89);
     if(t>.94)color.lerp(new T.Color('#a68b4b'),.47)
    }else{
     // Radial shells close at the margin. The vein and the back belong to
     // the same surface and rotate with it.
     const w=heart?Math.pow(u,3):u*(.978+.045*c);
     const h=heart?(13*c-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17:c;
     x=w*rho*(1+.03*Math.cos(v+a*3));
     y=h*rho-(1-rho)*(heart?.174:.003);
     z=pole*(heart?.159:.27)+.106*x*x+.094*y*y+.034*Math.sin(a*5+v)*rho;
     const line=1-T.MathUtils.smoothstep(Math.abs(x),.012,.087);
     const depth=.56+.21*Math.cos(a*3+v)+.17*Math.sin(x*8+y*2+v);
     if(heart){
      const width=Math.abs(x);
      const fork=y+.26-.54*width-.16*Math.sin(width*3+v*.56);
      const field=Math.sin(fork*17+2*width+v*.9)+.48*Math.cos(16*x+9*y-v)+.32*Math.cos(16*y+v);
      const veins=T.MathUtils.smoothstep(field,-.22,.92)*T.MathUtils.smoothstep(width,.07,.43);
      if(pole<0)color.copy(back).lerp(new T.Color('#ae7186'),.16+.32*width+.21*line);
      else color.lerp(light,.065+.19*depth+.67*veins+.055*rho);
      if(pole>0)color.lerp(vein,.53*line)
     }else{
      color.lerp(light,Math.max(.03,.34+.15*depth+.157*Math.cos(v)+.10*y+.11*rho));
      if(pole<0)color.lerp(back,.59);
      color.lerp(vein,.24*line*(.5+.5*y))
     }
    }
    pts.push(x,y,z);
    const texture=.967+.026*Math.sin(x*24.4+v)*Math.sin(y*16.2-2*v);
    col.push(color.r*texture,color.g*texture,color.b*texture);
    if(j){
     const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
     if(bead)idx.push(a,a+n,b,b,a+n,b+n);
     else idx.push(a,b,a+n,b,b+n,a+n)
    }
   }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geom.setIndex(idx);geom.computeVertexNormals();return geom
 })
}
function trailingPlant(root,p,radius,form){
 const bead=form==='pearls',heart=form==='hearts';
 const noise=k=>((Math.imul((p.look>>>0)^Math.imul(2654435761,k+165),0x7feb352d)>>>0)%10007)/10007;
 const ratio=(.79+p.pot*.15)/radius;
 const maturity=Math.min(1,p.size/6),vines=2+Math.floor((bead?5:4)*maturity);
 const stem=bead?'#658b43':heart?'#826151':'#65824e';
 for(let k=0;k<vines;k++){
  const angle=(.47+k*2.399963+.55*noise(k+53))%TAU;
  const spread=angle+1.94*(noise(611+k)-.5);
  const reach=(.728+noise(k+41)*.045)*ratio;
  const descent=Math.max(.005,.586*ratio*maturity*(.55+.53*noise(k+32)));
  const length=Math.min(1,.38+.72*maturity+noise(k+15)*.135);
  const curl=Math.pow(-1,k)*(.16+.27*noise(k+4));
  const point=(u)=>{
   const t=Math.min(1,u/.637),after=Math.max(0,(u-.637)/.363);
   const a=spread+(angle-spread)*t+curl*Math.sin(t*Math.PI)+curl*.233*Math.sin(4.3*after);
   const r=.045+reach*(1-Math.pow(1-t,1.45))+.047*Math.sin(3.62*after)+.032*after;
   const h=(.088+.108*Math.sin(t*Math.PI)+.02*Math.sin(8.71*t+1.2*k))*ratio;
   const y=h-descent*(.16*after+.84*after**1.14);
   return new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r)
  };
  const howMany=Math.round((bead?12.4:heart?6.5:8.3)*length+.7*noise(k+21));
  let last=point(0);
  stick(root,[last.x,0,last.z],last.toArray(),.021,stem);
  for(let n=1;n<=howMany;n++){
   const key=k*73+n,even=(n%2?1:-1);
   const u=(n+(noise(key+313)-.5)*.211)/howMany*length;
   const here=point(u),a=Math.atan2(here.x,here.z);
   const mid=point(Math.max(0,u-.48*length/howMany));
   const thickness=(bead?.014:.0125)*(1-.35*u);
   stick(root,last.toArray(),mid.toArray(),thickness,stem);
   stick(root,mid.toArray(),here.toArray(),thickness,stem);
   last=here;
   // Follow each section of stem. The two leaves of a pair face outward.
   const up=point(Math.max(0,u-.028)).sub(point(u+.028)).normalize();
   const right=new T.Vector3(Math.cos(a),0,-Math.sin(a));
   const front=right.clone().cross(up).normalize();
   right.crossVectors(up,front).normalize();
   const node=group(root,here.x,here.y,here.z);
   node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,front));
   node.rotateY((noise(key+219)-.5)*.64);
   if(bead){
    const w=(.079+.021*noise(key+13))*(1-.133*u);
    const sign=even*w*(.4+.53*noise(key+12));
    const piece=shape(node,vineBlade(form,key%8),0xffffff,sign,-.018,w*.54,w,w*1.075,w*.984);
    piece.rotation.z=.38*even+.45*(noise(key+202)-.5);
    piece.rotation.y=.37*even+.89*(noise(key+302)-.5)
   }else{
    const w=(heart?.134:.103)*(.87+.23*noise(key+9))*(1-.188*u);
    for(const sign of [-1,1]){
     const dx=sign*w*1.081,dy=-w*(.66+noise(key+sign+16)*.283);
     const hinge=.033+.035*noise(key+sign+7);
     stick(node,[0,0,0],[dx*.846,dy*.79,hinge],.0097,stem);
     const part=shape(node,vineBlade(form,(key+sign+3)%8),0xffffff,dx,dy,hinge,w,w*(heart?1.21:1),w);
     part.rotation.z=sign*(.79+.327*(noise(key+31)-.5));
     part.rotation.x=-.19+.58*(noise(key+sign*13+142)-.5);
     part.rotation.y=sign*(.22+.32*noise(key+sign+52))
    }
   }
  }
 }
}