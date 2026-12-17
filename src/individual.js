// Colour at the actual vertex, never a screen-space decal. `bake` copies it to
// the finished mesh so that shared species geometry is never written to.
function livingBlade(leaf,p,id,options={}){
 const q=Garden.leafTraits(p),h=q.key^Math.imul((id+317)|0,0x9e3779b9);
 const asym=((h>>>13)%8192)/4095.5-1,angle=((h>>>1)%1024)/511.5-1;
 leaf.scale.x*=q.wide*(1+asym*.046);
 leaf.scale.y*=q.thick;
 leaf.scale.z*=q.length*(1+angle*.048);
 if(!options.still){
  leaf.rotation.x-=q.rise*(options.outer===false?.62:1)+asym*.031;
  leaf.rotation.z+=q.twist*.062+angle*.064
 }
 if(!options.dry&&!options.burn){
  const flap=Garden.flap(p);
  leaf.userData.skin={warm:q.hue*(flap?.47:1),wax:q.wax,
   phase:q.twist*3.14+asym*.91,scale:3.7+q.fold*1.4,vein:q.fold,
   sparkle:.034+((h>>>7)%256)/3800,
   intensity:p.morph||p.ivory?.46:flap?.55:1}
 }
 return leaf
}
function paintLivingVertex(a,i,c,key,buffer,j){
 let r=c.r*(a.color?.getX(i)??1),g=c.g*(a.color?.getY(i)??1),b=c.b*(a.color?.getZ(i)??1);
 if(key?.petal){
  const light=1+key.shine*.105+.046*a.position.getY(i);
  r*=light*(1+key.warm*.025);g*=light;b*=light*(1-key.warm*.036)
 }else if(key){
  const depth=a.position.getZ(i),x=a.position.getX(i),strength=key.intensity;
  // Each leaf has its own offset on the plant's margin and powder pattern.
  const ridge=Math.sin(depth*key.scale+key.phase);
  const off=Math.abs(x-.075*ridge-.035*key.vein);
  const stripe=Math.max(0,1-off*10.5),margin=Math.min(1,off*off*10);
  const shade=(1+strength*(.13*key.wax+.056*ridge+key.sparkle*(stripe+.53*margin)));
  const powder=strength*Math.max(0,key.wax+.3)*.103*(.33+.38*depth+.29*margin);
  const warmth=key.warm*strength;
  r=r*shade*(1+.248*warmth)+powder*.88;
  g=g*shade*(1+.027*warmth)+powder*.96;
  b=b*shade*(1-.188*warmth)+powder
 }
 buffer.setXYZ(j,r,g,b)
}
function specialFinish(group,p){
 const trait=Garden.leafTraits(p);
 group.rotation.y+=.227*trait.twist;
 group.scale.x*=trait.wide;
 group.scale.z*=trait.length;
 group.scale.y*=trait.thick*(1+trait.growth*.049*(p.size/8));
 let i=0;
 group.traverse(o=>{
  if(!o.isMesh||o.userData.skin)return;
  const phase=i++*2.39996;
  o.userData.skin={warm:trait.hue,wax:trait.wax,phase:phase+trait.twist,scale:trait.fold+4.6,
   vein:trait.fold,sparkle:.06,intensity:.68};
 })
}
// Hair roots spread over the medium. Taller root bundles remain reserved for upright cuttings.
function leafRootFan(a,k,sp){
 const g=group(a,0,0,0,k);
 for(let i=0;i<7;i++){
  const z=i*2.17+.41,t=(.23+.12*Math.sin(z*2.4))*(sp===69?.88:1);
  const row=group(g);row.rotation.y=-.55+i*.365;
  const mid=[t*.54,-.045,.045*Math.cos(z)],tip=[t,-.109+.025*Math.sin(z),.098*Math.sin(z)];
  stick(row,[0,0,0],mid,.019,i%3?'#ffe9c7':'#ebb592');
  stick(row,mid,tip,.013,'#f3d9ac');
  stick(row,mid,[t*.76,-.105,-.083*Math.sin(z)],.008,'#fff8de')
 }
}