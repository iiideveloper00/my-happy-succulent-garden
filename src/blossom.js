// Flowers use procedural geometry, with one axis local to every blossom.
function spike(parent,p,y,radius){
 const info=Garden.flower(p);
 if(!info)return;
 const type=info[0],bud=p.bloom==='bud',open=p.bloom==='open',faded=p.bloom==='faded',short=p.bloom==='trimmed';
 // One stable inflorescence per individual, with slightly different florets.
 // All positions remain anchored to the species-specific stem. Rendering never
 // consumes the propagation random stream or changes a saved plant.
 const traits=Garden.leafTraits(p);
 const vary=i=>{
  let a=traits.key^Math.imul(i+1,0x6a09e667);
  a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);
  return ((a^(a>>>16))>>>0)/2147483648-1
 };
 let floret=0,petal=0;
 const tone=faded?'#a5885e':'#7b9c51',seedAngle=(p.look%19-9)*.028+traits.twist*.12;
 const a=group(parent,0,y,0);a.rotation.y=seedAngle;
 const reach=(short?.29:bud?.58:open||faded?1:.8)*(1+.075*traits.bloom);
 const brown=c=>faded?'#bf8751':c;
 const bead=(o,x,y,z,w,h,d,color)=>{
  const i=43*floret+(petal++),bias=vary(i+87);
  const m=shape(o,cached('pollen',()=>new T.SphereGeometry(1,7,5)),brown(color),x,y,z,w*(1+.066*bias),h*(1+.052*vary(i+23)),d*(1+.046*bias));
  if(!faded&&color!==tone)m.userData.skin={petal:true,shine:.55*traits.bloom+.34*vary(floret*31)+.11*bias,warm:traits.hue};
  return m
 };
 const line=(v,w,r=.018,c=tone)=>stick(a,v,w,r,c);
 function orient(at,axis,s=1){
  const id=++floret;petal=0;
  const o=group(a,...at,s*(1+.082*traits.bloom+.07*vary(id)));o.userData.floret=true;
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...axis).normalize());
  o.rotateY(.11*traits.twist+.12*vary(id+721));o.rotateX(.09*vary(id+337));return o
 }
 function path(pos,width=.025){
  for(let i=1;i<=10;i++)line(pos((i-1)*.1),pos(i*.1),width)
 }
 function bloom(at,axis,color,scale=1,n=5,marked=false){
  const face=orient(at,axis,scale);
  if(!open){bead(face,0,.063,0,.052,.094,.052,color);return}
  for(let j=0;j<n;j++){
   const g=group(face);g.rotation.y=j*TAU/n+vary(floret*149+j)*Math.min(.046,.44/n);
   const w=n>7?.026:.049;
   bead(g,0,.024,.09,w,.018,.1,color).rotation.x=-.18;
   if(marked)for(let k=0;k<3;k++)bead(g,.013*(k%2?1:-1),.046,.066+k*.033,.009,.008,.012,'#b12847')
  }
  bead(face,0,.051,0,n>7?.068:.045,.033,n>7?.068:.045,'#eea632');
  for(let j=0;j<6;j++)bead(face,.042*Math.cos(j*1.047),.072,.042*Math.sin(j*1.047),.013,.018,.013,'#ffe275')
 }
 // A shared tube curls back on itself at each petal edge. Shape and colour
 // gradients belong to the plant group; each flower has its own local pose.
 function corolla(calyx,body,tip,lobes,veins){
  return cached('petals'+[calyx,body,tip,lobes,veins].join('|'),()=>{
   const geo=new T.BufferGeometry(),vertices=[],colors=[],triangles=[];
   const rows=[
    [.034,.031,0,0,0],[.053,.054,0,.12,0],[.074,.067,0,.25,0],
    [.116,.068,0,.52,0],[.147,.057,.003,.75,0],[.17,.052,.016,.91,0],
    [.172,.048,.042,.99,0],[.17,.047,.064,1,0],
    [.167,.043,.058,1,.09],[.16,.041,.037,.92,.27],[.15,.038,0,.75,.48],[.119,.024,0,.55,.57]
   ];
   const W=lobes*10;
   for(let i=0;i<rows.length;i++)for(let j=0;j<W;j++){
    const [y,r,h,weight,shadow]=rows[i],theta=TAU*j/W;
    const bump=(1+Math.cos(theta*lobes))*.5;
    const ridge=bump**.7;
    const flare=h*(veins?1:.51)*ridge;
    const radius=r*(.871+.129*ridge)+flare;
    const rise=y+h*ridge*(veins?.72:1);
    vertices.push(radius*Math.sin(theta),rise,radius*Math.cos(theta));
    const c=new T.Color(calyx).lerp(new T.Color(body),Math.min(1,weight*1.9));
    c.lerp(new T.Color(tip),Math.max(0,weight-.5)*2);
    if(veins)c.lerp(new T.Color('#8c6655'),Math.pow(bump,10)*.76);
    c.multiplyScalar((1-shadow)*(.81+.19*ridge));
    colors.push(c.r,c.g,c.b);
    if(i){
     const a=(i-1)*W+j,b=(i-1)*W+(j+1)%W;
     triangles.push(a,b,a+W,b,b+W,a+W)
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.setIndex(triangles);geo.computeVertexNormals();return geo
  })
 }
 function bell(at,axis,s,calyx,body,tip,petals=5,veins=false,show=open){
  const o=orient(at,axis,s);
  bead(o,0,.032,0,.049,.043,.049,calyx);
  if(!show){bead(o,0,.109,0,.051,.078,.052,body);return}
  const cup=shape(o,corolla(calyx,body,tip,petals,veins),0xffffff,0,0,0,1);
  cup.scale.y=1+vary(floret+190)*.077;cup.scale.x=1+vary(floret+193)*.05;
  cup.userData.skin={petal:true,shine:traits.bloom*.51+vary(floret*53)*.39,warm:traits.hue};
  for(let j=0;j<petals;j++){
   const m=group(o);m.rotation.y=(j+.5)*TAU/petals+.028*vary(floret*149+j);
   bead(m,0,.061,.051,.016,.046,.009,calyx).rotation.x=.45;
   if(!veins){
    const dy=.191+vary(floret*108+j)*.009;
    stick(m,[0,.127,.011],[0,dy,.023],.0029,'#ffcf52');
    bead(m,0,dy,.023,.006,.008,.005,'#f8aa20')
   }
  }
 }
 if(type==='stone'){
  if(short)return;
  const h=.2*radius+.28*reach;
  line([0,.16*radius,0],[0,h,0],.035);
  bloom([0,h,0],[.04,1,.2],['#fff8e4','#ffe93d','#ffca78'][p.look%3],1.48,21);
  return
 }
 if(type==='jade'){
  for(let j=0;j<4;j++){
   a.rotation.y=0;
   const [x,h,z0]=stemPath(p,radius,j,1),z=-z0,l=.34*reach;
   line([x,h, -z],[x,h+l,-z],.02);
   if(short)continue;
   for(let i=0;i<7;i++){
    const angle=i*2.4,r=i?.22*reach:0,end=[x+r*Math.cos(angle),h+l+(i?.06:.15),-z+r*Math.sin(angle)];
    line([x,h+l*.78,-z],end,.012);
    bloom(end,[Math.cos(angle)*.55,1,Math.sin(angle)*.55],open?'#fff7f5':'#e78ca6',.65)
   }
  }
  return
 }
 if(type==='tail'){
  a.rotation.y=0;
  const top=stemPath(p,radius,0,1),k=[top[0]-.12*reach,top[1]-.16*reach,top[2]+.22*reach];
  line(top,k,.025);if(short)return;
  for(let i=0;i<5;i++){
   const t=i*TAU/5,end=[k[0]+.22*reach*Math.cos(t),k[1]+.18*reach*Math.sin(t),k[2]+.09];
   line(k,end,.017);
   bloom(end,[.32*Math.cos(t),.15+.44*Math.sin(t),1],'#ef487d',.79)
  }
  return
 }
 if(type==='pearl'){
  for(let j=0;j<3;j++){
   const theta=.52+j*2.1,x=.61*Math.cos(theta),z=.61*Math.sin(theta);
   const origin=[x*.55,.07,z*.55],end=[x,(.62+j*.1)*reach,z];
   line(origin,end,.019);if(short)continue;
   const head=orient(end,[x*.48,1,z*.48]);
   bead(head,0,.052,0,.088,.12,.088,tone);
   if(open){
    for(let i=0;i<22;i++){
     const t=i*2.4,r=.121*Math.sqrt(i/22),x=r*Math.sin(t),z=r*Math.cos(t),y=.215-.047*i/22;
     bead(head,x,y-.04,z,.029,.059,.029,'#fffce6');
     if(i%2===0){
      stick(head,[x,y,z],[x*1.44,y+.099,z*1.44],.007,'#a82e3d');
      bead(head,x*1.44,y+.099,z*1.44,.015,.017,.015,'#ffbd27')
     }
    }
   }
  }
  return
 }
 if(type==='paddle'||type==='torch'||type==='ebony'||type==='panda'){
  const base=type==='ebony'?radius:type==='panda'?radius*1.3:0;
  const h=({paddle:2.13,torch:2.02,ebony:1.06,panda:.81})[type]*reach;
  const pos=t=>[t*t*(type==='torch'?.52:.09),base+h*t,.04*t];
  path(pos,type==='torch'?.011:type==='paddle'?.037:.026);
  if(short)return;
  const n=({paddle:31,torch:12,ebony:29,panda:15})[type];
  for(let i=0;i<n;i++){
   const t=i/n,theta=2.4*i,c=Math.cos(theta),v=Math.sin(theta);
   const start=pos(1-(type==='torch'?.52:.37)*t);
   const r=(type==='torch'?.069:(.047+t*(type==='ebony'?.44:.28)))*reach;
   const end=[start[0]+r*c,start[1]+(faded?-.03:.07),start[2]+r*v];
   line(start,end,type==='torch'?.008:.014);
   if(type==='ebony')bloom(end,[c,.47,v],'#ffdf27',.59,9);
   else if(type==='torch')bell(end,[c,i<5?.55:-.18,v],.88,'#92a35b','#fffef9','#fffcf7',6,true,open&&i>=5&&i<9);
   else if(type==='panda')bell(end,[c,-.25,v],.89,'#72974e','#bec952','#f2d542',4);
   else bell(end,[c,i<4?.8:.18,v],.79,'#9fb981','#e9ebbf','#fffcec',4)
  }
  return
 }
 const cluster=['ghost','bear','ruby'].includes(type);
 const extent=(cluster?.42:1.1)*(1+traits.twist*.19);
 const h=({bear:1.54,ruby:1.42,ghost:1.51,moon:1.68})[type]||1.75;
 const twig=Garden.sprig(p),root=twig?stemPath(p,radius,0,1):[0,0,0];
 if(twig)a.rotation.y=0;
 const stem=t=>[root[0]+.06+extent*reach*t*t,root[1]+(.11+((twig?.64:h)*t+.26*Math.sin(t*Math.PI)))*reach,root[2]+.09+t*.14];
 line(root,stem(0),.023);
 path(stem,.024);
 if(short)return;
 for(let j=0;j<(type==='yellow'?3:2);j++)if(!(j===1&&p.bractTaken)){
  const o=group(a,...stem(.33+j*.117));o.rotation.y=j*2+1;o.rotation.x=-.56;
  bead(o,0,0,.14,.071,.037,.167,type==='yellow'?'#9cc89c':'#85ac69')
 }
 const n=type==='ghost'?7:type==='ruby'?9:6;
 for(let i=0;i<n;i++){
  const t=i/n,angle=i*2.4+.7+.26*traits.fold+.072*vary(331+i),start=stem(1-t*(cluster?.16:.32));
  const r=reach*(cluster?.37:.16),c=Math.cos(angle),v=Math.sin(angle);
  const u=[start[0]+r*c,start[1]+(cluster?.21:.09)+(faded?-.17:0),start[2]+r*v];
  line(start,u,.016);
  const axis=[c*.67+.2,-.96,v*.74+.35];
  if(type==='ghost'||type==='ruby')bloom(u,[c*.7,.9,.4+v*.74],type==='ghost'?'#fff9f4':'#ffe624',.84,5,type==='ghost');
  else if(type==='lantern')bell(u,axis,1.28,'#e04933','#ff9c28','#ffde3d');
  else if(type==='moon')bell(u,axis,1.18,'#abcab4','#c64840','#e9473a');
  else if(type==='pink')bell(u,axis,1.23,'#8baa66','#ee7e89','#ffe557');
  else if(type==='bear')bell(u,axis,1.17,'#89a045','#fa832c','#ffc235');
  else bell(u,axis,1.08,'#71ab68','#ffba32','#ffe95e')
 }
}
