// Stable, object-space finish. The small baked atlas only supplies a surface;
// silhouettes, fractures and centres of the leaves stay on the picked meshes.
const ConservatoryFinish=(()=>{
 let r=108939;
 const next=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
 const light=new T.Color('#e8c697'),dark=new T.Color('#593823');
 const grain=()=>{
  const size=256,data=new Uint8Array(size*size*4);
  const seeds=new Float32Array(size*size);
  for(let i=0;i<seeds.length;i++)seeds[i]=next();
  const get=(x,y)=>seeds[(x&255)+size*(y&255)];
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y);
   const u=x-i,v=y-j;
   return (1-v)*((1-u)*get(i,j)+u*get(i+1,j))+v*((1-u)*get(i,j+1)+u*get(i+1,j+1))
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const a=(i+j*size)*4;
   data[a]=Math.round(255*get(i,j));
   data[a+1]=Math.round(255*(noise(i/4,j/4)*.48+noise(i/8,j/8)*.32+noise(i/16,j/16)*.20));
   data[a+2]=Math.round(255*(noise(i/32,j/32)*.7+noise(i/64,j/64)*.30));
   data[a+3]=116+Math.round(22*get(i,j))
  }
  // The fourth channel carries small chips and the shadow under each one.
  // A single texture serves the entire collection, including thumbnails.
  for(let i=0;i<3380;i++){
   const x=next()*size,y=next()*size,r=.54+2.67*next()**2.2;
   const h=.55+.67*next(),c=next()>.68?1:-1;
   for(let j=Math.floor(y-r*1.35);j<=y+1.35*r;j++)for(let k=Math.floor(x-r*1.37);k<=x+r*1.61;k++){
    const u=(k-x)/r,v=(j-y)/(r*h);
    const n=4*((k&255)+(j&255)*size)+3;
    const d=Math.hypot(u+v*.28,v);
    if(d<1)data[n]=Math.max(5,Math.min(251,141+c*63+45*(.5-v-d)+24*(next()-.5)));
    else if(Math.hypot(u-.22,v-.26)<1.03)data[n]=43
   }
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map
 };
 function setup(){
  const tex=grain();
  finishMat.shininess=26;finishMat.specular.set('#1b1c18');
  finishMat.onBeforeCompile=program=>{
   program.uniforms.glazeNoise={value:tex};
   program.vertexShader='attribute vec4 greenhouse; varying vec4 vBotanic;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBotanic=greenhouse;');
   program.fragmentShader=`varying vec4 vBotanic;
    uniform sampler2D glazeNoise;
    `+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float type=vBotanic.w;
    vec3 paper=vec3(0.5);
    if(type>0.5){
     vec2 uv=vBotanic.xy;
     paper=texture2D(glazeNoise,uv).rgb;
     vec3 grain=paper-0.5;
     float dust=smoothstep(0.845,0.995,paper.r);
     if(type<1.5){
      float tip=clamp(vBotanic.z,0.0,1.0);
      float wax=0.016+0.020*paper.b;
      diffuseColor.rgb*=0.70+0.29*smoothstep(-0.1,0.85,tip)+0.12*grain.r+0.19*grain.g+0.11*grain.b;
      diffuseColor.rgb+=vec3(0.78,0.93,0.94)*wax*(0.49+tip)*(0.55+grain.g+grain.r*0.54);
      float haze=smoothstep(.35,.69,paper.g+.25*grain.b);
      float pigment=smoothstep(.80,1.0,tip);
      diffuseColor.rgb*=1.0-.085*dust+.05*(haze-.5);
      diffuseColor.rgb+=vec3(.033,.016,.013)*pigment*(.55+grain.g);
     }else if(type<3.5){
      float height=vBotanic.z;
      float wheel=sin(height*422.0+grain.b*1.25)*0.020+sin(height*121.5+grain.g)*.018;
      float sherd=smoothstep(.90,.99,paper.r)*smoothstep(.45,.67,paper.g);
      float wash=type>2.5?.62:.8;
      float glaze=1.0+wash*(grain.r*.29+grain.g*.44+grain.b*.40)+wheel;
      diffuseColor.rgb*=glaze*(1.0-.51*sherd);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.46,.27),smoothstep(.64,.68,height)*(.44+grain.g*.4));
      diffuseColor.rgb*=.84+.16*smoothstep(.045,.44,height);
     }else if(type<4.5){
      vec2 top=uv-.5;
      float scatter=texture2D(glazeNoise,top*.85+vBotanic.z).a;
      float chips=texture2D(glazeNoise,top*.338+vBotanic.z+.104).a;
      float rim=1.-smoothstep(.415,.501,length(top));
      float coarse=.79+grain.r*.64+grain.g*.51+grain.b*.67+(scatter-.5)*.99+(chips-.5)*.91;
      diffuseColor.rgb*=max(.175,coarse)*(.52+.48*rim);
      diffuseColor.rgb+=vec3(.137,.083,.029)*smoothstep(.67,.84,chips)*(.86+.35*grain.g);
      diffuseColor.rgb+=vec3(.081,.069,.056)*smoothstep(.72,.86,scatter);

     }else if(type>16.5){
      float h=vBotanic.z;
      vec2 map=vec2(vBotanic.x*.39,h*.81)+vec2((type-floor(type))*8.,h*.16);
      vec3 pelt=texture2D(glazeNoise,map).rgb;
      float fuzz=pow(smoothstep(.56,.96,pelt.r),2.);
      float velvet=clamp(.847+.11*pelt.b+.18*pelt.g+.12*(pelt.r-.5),.66,1.3);
      diffuseColor.rgb*=velvet*(.62+.38*smoothstep(.03,.69,h));
      diffuseColor.rgb+=vec3(.091,.089,.063)*fuzz;
      diffuseColor.rgb+=vec3(.048,.056,.042)*pelt.b;
     }else if(type>9.5){
      float pane=floor(type+.5);
      float seed=(type-pane)*36.;
      float h=vBotanic.z;
      bool bar=pane<11.5;
      bool fan=pane<10.5;
      bool cymb=pane>15.5;
      vec2 st=vBotanic.xy;
      vec2 tex=bar?st*.245:vec2(st.x,h*2.-1.)*.272;
      vec3 rough=texture2D(glazeNoise,tex+seed*.31).rgb;
      float top=bar?smoothstep(.646,.721,h):smoothstep(cymb?.599:.469,cymb?.731:.56,h)*(cymb?.72+.28*st.y:smoothstep(.01,.244,st.y));
      float ridge=sin(uv.x*32.+seed+.86*rough.g);
      diffuseColor.rgb*=.78+.18*rough.b+.20*rough.g+.062*ridge;
      if(bar){
       float wall=smoothstep(.024,.51,h)*(1.-top);
       float bead=smoothstep(.73,.95,rough.r)*smoothstep(.32,.67,rough.b);
       diffuseColor.rgb+=vec3(.047,.068,.029)*bead*wall;
       float y=st.y+.035*sin(18.*st.x+seed);
       float line=abs(sin(6.3*y+st.x*2.+seed*.34+rough.g*.34));
       float bands=1.-smoothstep(.045,.18+fwidth(line)*.28,line);
       float field=sin(st.x*9.+.4+seed+sin(st.y*4.)*1.7)*cos(y*6.+st.x*2.);
       float veins=1.-smoothstep(.018,.122,abs(field-.12));
       float rim=1.-smoothstep(.7,.836,h);
       float haze=clamp(.41+.59*rough.b+.28*rough.g,.38,1.1);
       vec3 milk=vec3(.455,.525,.426);
       diffuseColor.rgb*=1.-.47*top;
       diffuseColor.rgb=mix(diffuseColor.rgb,milk,top*(.086+(.24*veins+.39*bands)*(fan?.90:.63))*haze);
       diffuseColor.rgb+=vec3(.022,.039,.041)*(top*haze+rim*top);
       diffuseColor.rgb+=vec3(.17,.17,.125)*bead*top;
      }else{
       float count=pane<12.5?8.:pane<13.5?3.:pane<14.5?4.:cymb?6.:4.;
       float line=(.50+.50*st.x+.009*sin(st.x*7.+seed+h*13.)+.008*rough.g)*count;
       float hMax=.857+.079*sin(floor(line)*3.2+seed);
       float fine=(1.-smoothstep(.016,.058+fwidth(line)*.37,abs(fract(line)-.5)))*(1.-smoothstep(hMax-.07,hMax+.018,h));
       float edge=smoothstep(.905,.968,abs(st.x));
       float speck=smoothstep(.775,.95,rough.r)*smoothstep(.31,.57,rough.g);
       vec3 vein=cymb?vec3(.058,.18,.063):vec3(.55,.656,.441);
       float range=pane>13.5&&!cymb?.73:.39;
       float fleck=range*speck*(pane==13.?0.:1.);
       float scatter=clamp(top*(.67*fine+(.09+.25*rough.g)*edge+fleck),0.,.83);
       diffuseColor.rgb*=.861+.46*(rough.b-.5);
       diffuseColor.rgb=mix(diffuseColor.rgb,vein,scatter);
      }
     }else if(type>8.5){
      // Closed, paired stone leaves. Pigment islands nest inside the rim.
      float marker=(type-9.)*34.;
      vec2 xy=vBotanic.xy;
      float h=vBotanic.z;
      float cap=smoothstep(.226,.269,h);
      vec3 m=texture2D(glazeNoise,xy*.68+marker*.077).rgb;
      float u=xy.x+.054*sin(7.*xy.y+marker)+m.b*.11;
      float v=xy.y+.066*sin(xy.x*7.+marker)+m.g*.05;
      float center=sin(u*11.+v*1.74+marker)*cos(v*12.-u*1.5)+m.g*.62+sin(u*4.+v*20.+.35*marker)*.33;
      float patches=smoothstep(.175,.275,center);
      float border=1.-smoothstep(.021,.079,abs(center-.223));
      float rim=smoothstep(.664,.955,length(vec2((xy.x-.454)*1.75,xy.y)));
      float dust=smoothstep(.69,.882,m.r);
      vec3 dark=vec3(.142,.071,.028),honey=vec3(.471,.248,.105);
      vec3 face=mix(dark,honey,patches*.94+border*.06);
      face=mix(face,vec3(.529,.358,.18),rim*.83+border*.11);
      face*=.81+.34*m.g+.21*(m.b-.5);
      face+=vec3(.179,.114,.059)*dust;
      diffuseColor.rgb*=.695+.36*m.g+.27*(m.b-.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,face,.78*cap);
      diffuseColor.rgb*=.57+.43*smoothstep(.0,.22,xy.x);
     }else if(type>7.5){
      vec2 top=uv-.5;
      float r=length(top);
      float gleam=sin(19.*top.x+2.*grain.b+top.y*29.);
      float waves=sin(148.*length(top-vec2(.125,.21))+grain.g*1.77);
      diffuseColor.rgb*=.71+.15*paper.b+gleam*.083-.29*smoothstep(.458,.503,r);
      diffuseColor.rgb+=vec3(.073,.106,.106)*smoothstep(.81,.97,gleam);
      diffuseColor.rgb+=vec3(.082,.113,.128)*smoothstep(.85,.99,waves)*smoothstep(.02,.3,r);
     }else if(type>6.5){
      // Translucent-window effect in local leaf coordinates. No per-frame
      // random speckles and no screen-space overlay that can slide on turns.
      float h=vBotanic.z;
      float side=vBotanic.y;
      float seed=(type-7.0)*11.0;
      float halfWidth=clamp(vBotanic.x,-1.,1.);
      float depth=abs(side);
      vec2 st=vec2(.22*halfWidth+.17*seed,h*.57);
      paper=texture2D(glazeNoise,st).rgb;
      float shift=(paper.g-.5)*.045+.016*sin(6.*h+seed);
      float edge=.531+shift+.09*(1.-depth)+.06*max(0.,-side);
      float win=smoothstep(edge-.013,edge+.009,h)*(1.-smoothstep(.97,1.,h));
      float veins=side>0.?6.:10.;
      float path=(.50+.50*halfWidth+shift*.34+.015*sin(seed+h*4.+halfWidth*4.)+.0045*cos(15.*halfWidth+h*8.+seed))*veins;
      float footprint=clamp(fwidth(path),.018,1.);
      float line=(1.-smoothstep(.012,.054+footprint*.4,abs(fract(path)-.5)))*(1.-smoothstep(.11,.82,footprint));
      float variety=sin(floor(path)*4.95+seed*.45);
      float fade=smoothstep(edge-.093,edge+.029,h)*(1.-smoothstep(.808+variety*.051,.963+variety*.032,h));
      float threads=fade*line*smoothstep(.07,.46,depth);
      float haze=.56+.40*paper.b+.32*(paper.g-.5);
      vec3 clear=vec3(.042,.170,.115)+vec3(.062,.102,.123)*depth;
      vec3 transmission=clear*(.50+.69*smoothstep(.46,.97,h))*haze;
      float bloom=smoothstep(.73,.91,h);
      transmission+=vec3(.083,.095,.082)*bloom*(.71+.43*paper.g);
      diffuseColor.rgb*=.42+.16*smoothstep(.015,.53,h);
      diffuseColor.rgb=mix(diffuseColor.rgb,transmission+diffuseColor.rgb*.21,.94*win);
      vec3 filament=mix(vec3(.016,.084,.023),vec3(.125,.061,.025),smoothstep(.74,.98,sin(seed*7.)));
      diffuseColor.rgb=mix(diffuseColor.rgb,filament,threads*(.60+.15*variety));
      diffuseColor.rgb+=vec3(.027,.046,.018)*(1.-smoothstep(.0,.014,abs(h-edge)));
      float awn=smoothstep(.99,1.035,h);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.73,.41),awn*.65);
     }else if(type>5.5){
      float h=vBotanic.z;
      float band=sin(uv.x*87.9646+1.8*grain.b+0.58*grain.g+uv.y*.77);
      float fibre=sin(uv.x*245.044+grain.g*2.82+uv.y*.42);
      float pore=smoothstep(.74,.87,paper.g)*smoothstep(.45,.85,paper.r);
      diffuseColor.rgb*=.84+band*.081+fibre*.028+grain.b*.34+grain.g*.2+grain.r*.18;
      diffuseColor.rgb*=.72+.34*smoothstep(-.1,.8,h);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.274,.177,.088),.17*(1.-h)+pore*.35);
      diffuseColor.rgb+=vec3(.034,.028,.018)*smoothstep(.85,1.,band);
     }else{
      diffuseColor.rgb*=1.0+grain.r*.31+grain.g*.42;
     }
    }`).replace('#include <opaque_fragment>',`
    if(type>0.5&&type<1.5){
     float fresnel=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
     outgoingLight+=fresnel*vec3(.068,.082,.073)*(.25+paper.g);
    }else if(type>16.5){
     float velvet=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.1);
     outgoingLight+=vec3(.13,.143,.104)*velvet*(.64+.59*paper.r);
    }else if(type>8.5){
     float cap=type>11.5?smoothstep(.53,.67,vBotanic.z)*smoothstep(.15,.42,vBotanic.y):type>9.5?smoothstep(.65,.723,vBotanic.z):smoothstep(.213,.27,vBotanic.z);
     vec3 look=normalize(vViewPosition);
     float edge=pow(1.-clamp(dot(normal,look),0.,1.),3.);
     float shine=pow(clamp(dot(reflect(-look,normal),normalize(vec3(-.24,.83,.53))),0.,1.),28.);
     outgoingLight+=vec3(.96,1.,.913)*((.026*edge+.006*paper.b)+cap*(.078*shine+.048*edge+.018*paper.g));
    }else if(type>7.5){
     vec3 reflected=reflect(-normalize(vViewPosition),normal);
     float clear=clamp(dot(reflected,normalize(vec3(-.27,.5,.69))),0.,1.);
     float glint=pow(clear,5.);
     float rim=smoothstep(.463,.493,length(vBotanic.xy-.5));
     outgoingLight+=vec3(.20,.24,.27)*(glint*(.74+.35*paper.b)+rim*.75);
    }else if(type>6.5){
     float h=vBotanic.z;
     vec3 eye=normalize(vViewPosition);
     float edge=.528+.09*(1.-abs(vBotanic.y))+.06*max(0.,-vBotanic.y);
     float win=smoothstep(edge-.01,edge+.057,h)*(1.-smoothstep(.98,1.015,h));
     float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),2.35);
     vec3 reflection=reflect(-eye,normal);
     float sky=smoothstep(-.3,.94,reflection.y)*(.52+.46*paper.b);
     float glint=pow(clamp(dot(reflection,normalize(vec3(-.45,.61,.69))),0.,1.),74.);
     float pane=pow(clamp(dot(reflection,normalize(vec3(.36,.86,.44))),0.,1.),24.);
     outgoingLight+=win*(vec3(.074,.108,.111)*sky+vec3(.115,.144,.152)*fresnel+vec3(1.,.98,.85)*(.48*glint+.133*pane));
    }else if(type>2.5&&type<3.5){
     float sheen=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
     outgoingLight+=vec3(.098,.104,.099)*sheen;
    }
    #include <opaque_fragment>`)
  };
  finishMat.customProgramCacheKey=()=> 'conservatory-finishes-v4'
 }
 function vertex(dst,index,o,a,i,p){
  const skin=o.userData.skin;
  const type=skin&&!skin.petal?1:o.userData.clay||0;
  if(!type)return;
  const win=o.geometry.userData.fenestra;
  const pane=o.geometry.userData.pane,stone=o.geometry.userData.lithops;
  const natural=type===1&&o.material.color.r===1&&o.material.color.g===1&&o.material.color.b===1;
  if(stone){
   dst.setXYZW(index,a.position.getX(i)/.29,a.position.getZ(i)/.273,a.position.getY(i),9+(o.userData.islands%8)*.019)
  }else if(natural&&pane){
   const angle=Math.PI*2*(i%pane.sides)/pane.sides;
   const flat=pane.section<=11,fan=pane.section===10;
   const x=flat?a.position.getX(i)/(fan?.336:.202):Math.sin(angle);
   const y=flat?(a.position.getY(i)-(fan?.048:.019))/(fan?.058:.181):Math.cos(angle);
   dst.setXYZW(index,x,y,Math.floor(i/pane.sides)/pane.steps,pane.section+(skin.phase||0)*.048)
  }else if(natural&&win){
   const phase=Math.PI*2*(i%win.sides)/win.sides;
   dst.setXYZW(index,Math.sin(phase),Math.cos(phase),Math.floor(i/win.sides)/win.rows,7+(skin.phase||0)*.08)
  }else if(type===1){
   const x=a.position.getX(i),z=a.position.getZ(i);
   dst.setXYZW(index,x*.754+(skin.phase||0),z*.87+a.position.getY(i)*.39,z,1)
  }else if(type===4||type===8){
   dst.setXYZW(index,.5+.5*a.position.getX(i),.5+.5*a.position.getZ(i),o.userData.grit||0,type)
  }else if(type===6){
   dst.setXYZW(index,a.uv.getX(i),a.uv.getY(i)*.739,.5+a.position.getY(i),6)
  }else if(type===2||type===3){
   dst.setXYZW(index,a.uv.getX(i)*3+(o.userData.glaze||0),a.position.getY(i)*.83,a.position.getY(i),type)
  }else{
   dst.setXYZW(index,p.x*1.14+p.y*.56,p.z*1.4+p.y*.82,p.y,type)
  }
 }
 function shell(style){
  return cached('ceramic-pot-'+style,()=>{
   const foot=[[.38,.028],[.38,.009],[.431,.009],[.447,.017],[.458,.035],[.457,.056],[.445,.079],[.451,.101]];
   const body=[
    [[.468,.12],[.505,.226],[.556,.394],[.594,.502],[.611,.531],[.613,.545],[.613,.565],[.629,.575],[.634,.622]],
    [[.468,.111],[.50,.14],[.539,.20],[.572,.30],[.61,.429],[.62,.507],[.611,.536],[.611,.578],[.617,.63]],
    [[.458,.11],[.502,.146],[.551,.225],[.599,.359],[.604,.431],[.595,.514],[.598,.576],[.61,.624]],
    [[.46,.11],[.581,.388],[.615,.436],[.614,.468],[.609,.505],[.617,.542],[.624,.59],[.626,.632]]
   ][style];
   const top=[[.62,.647],[.608,.657],[.59,.664],[.562,.662],[.545,.652],[.537,.63],[.537,.59],[.414,.119],[.001,.119]];
   const geo=new T.LatheGeometry([...foot,...body,...top].map(v=>new T.Vector2(...v)),style===3?12:48);
   const p=geo.attributes.position,c=[];
   const base=new T.Color();
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i),offset=Math.atan2(x,z);
    const rinse=Math.max(.28,Math.min(1,.45+y+Math.sin(offset*7+y*5)*.064));
    base.setRGB(1,1,1);
    if(style)base.multiplyScalar(.55+.62*rinse);
    if(y<.094)base.multiplyScalar(.72);
    if(y>.52&&y<.556)base.multiplyScalar(.73);
    if(y>.632)base.lerp(light,.36);
    if(y>.1&&Math.hypot(x,z)<.459)base.lerp(dark,.56);
    c.push(base.r,base.g,base.b)
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo
  })
 }
 function pot(b,style,col,tone){
  const body=shape(b,shell(style),col,0,0,0);
  body.userData.clay=style?3:2;body.userData.glaze=tone;
  if(!style){
   ring(b,0,.54,0,.612,.007,'#92623e');
   ring(b,0,.597,0,.632,.005,'#e7c092')
  }else{
   ring(b,0,.564,0,style===2?.597:.616,.008,style===1?'#c2c7a8':'#e3b972');
   for(let j=0;j<(style===1?12:8);j++){
    const m=group(b);m.rotation.y=j*TAU/(style===1?12:8);
    if(style===1){
     ball(m,0,.408,.601,.049,.048,.016,'#eedebc').rotation.x=.26;
     ball(m,.146,.365,.575,.016,.014,.011,'#efddbd')
    }else if(style===2){
     const f=group(m,0,.342,.595,.105);f.rotation.x=.21;
     for(let k=0;k<5;k++){
      const a=group(f);a.rotation.z=k*TAU/5;
      ball(a,0,.508,0,.281,.475,.101,k%2?'#f5dbbd':'#f1c7b3')
     }
     ball(f,0,0,.065,.185,.185,.103,'#d19960')
    }else{
     const f=group(m,0,.368,.574);f.rotation.x=.395;
     gem(f,0,0,0,.066,.105,.019,'#557f7a');gem(f,0,0,.012,.046,.079,.018,'#acc8ac')
    }
   }
  }
 }
 function dressing(b,wet,q,large){
  if(q?.planterOnly){cyl(b,0,.121,0,.104,.104,.007,'#33251b',20);return}
  const saturation=wet?Math.min(1,(q?.dose?.amount??100)/100):0;
  const earth=cyl(b,0,.628,0,.55,.55,.028,saturation>=.85?'#48342a':saturation>=.45?'#593c2c':wet?'#694733':'#75503d',36);earth.userData.clay=4;
  earth.userData.grit=((q?.ink??q?.look??145)%379)/379;
  if(wet===2)cyl(b,0,.654,0,.545,.545,.018,'#4a8490',64).userData.clay=8;
  // Keep each grit pattern tied to the plant, independently of wind, time or other pots.
  let h=(q?.ink??q?.look??145)>>>0;
  const pick=()=>((h=Math.imul(h,22695477)+1>>>0)/4294967296);
  const dry=['#cbac79','#b39265','#ebd6a6','#865d3b','#d3b282','#8d7458','#ead2a0','#756951','#9f7b5c','#dbc8a0'];
  const damp=['#805a3f','#544133','#815d42','#956d4b','#ae8d60','#795a44'];
  const dampGrain=i=>((i*73+13)%101)<saturation*101;
  const n=large?202:58;
  for(let i=0;i<n;i++){
   const k=.006+.033*Math.pow(pick(),1.72),rad=.47*Math.sqrt(pick())+.042,t=i*2.39996+pick()*.11;
   const stones=dampGrain(i)?damp:dry;
   const rock=gem(b,rad*Math.cos(t),.641+pick()*.009,rad*Math.sin(t),k*(1+pick()*.34),k*.605,k,stones[Math.floor(pick()*stones.length)]);
   rock.rotation.set(pick()*.52,t,pick()*.52);rock.userData.clay=5
  }
 }
 return {setup,vertex,pot,dressing}
})();
ConservatoryFinish.setup();
// A small brass gooseneck can above the actual pot. Flight time is shared by the
// head and tail of the stream. The illustration does not change watering time.
function brassGooseneck(parent){
 const handled=group(),spoutColor='#bf874c',lip='#e3bb78',body='#4d7769';
 const pipe=cached('bent-spout',()=>{
  const curve=new T.CatmullRomCurve3([[0,0,0],[.049,.128,.004],[.216,.245,.001],[.428,.234,-.009],[.738,.043,-.012],[1.128,-.283,-.047],[1.41,-.383,-.067]].map(v=>new T.Vector3(...v)));
  return new T.TubeGeometry(curve,32,.039,12,false)
 });
 shape(handled,pipe,spoutColor,0,0,0);
 const tip=group(handled,.011,.029,.003);tip.rotation.z=-.273;
 cyl(tip,0,0,0,.05,.047,.082,lip,20);
 cyl(tip,0,-.043,0,.038,.038,.006,'#614b32',16);
 ring(tip,0,.029,0,.049,.006,spoutColor);
 const can=group(handled,1.622,-.315,-.11);
 cyl(can,0,0,0,.382,.434,.694,body,40);
 cyl(can,0,-.328,0,.442,.426,.046,spoutColor,40);
 cyl(can,0,.341,0,.308,.382,.074,'#5b8072',40);
 ring(can,0,.351,0,.354,.018,lip);
 ring(can,0,-.219,0,.424,.011,lip);
 ring(can,0,.23,0,.397,.011,lip);
 cyl(can,0,.384,0,.229,.256,.053,body,32);
 cyl(can,0,.418,0,.194,.194,.016,'#364b3b',32);
 ring(can,0,.422,0,.208,.012,lip);
 const handle=ring(can,0,.433,0,.337,.038,spoutColor);handle.rotation.x=0;handle.scale.y=1.33;
 const metal=ring(can,.428,.007,0,.29,.024,spoutColor);metal.rotation.x=0;
 const nozzle=bake(handled);parent.add(nozzle);return nozzle
}
function wateringCan(parent,p){
 const nozzle=brassGooseneck(parent);
 const glaze=cached('can-water',()=>new T.MeshPhongMaterial({color:0xbce0e6,specular:0xffffff,shininess:110,opacity:.71,transparent:true,depthWrite:false}));
 const light=cached('water-glint',()=>new T.MeshBasicMaterial({color:0xfffee4,transparent:true,opacity:.82,depthWrite:false}));
 const sphere=cached('clear-bead',()=>new T.SphereGeometry(1,8,6));
 const beads=Array.from({length:28},(_,i)=>{
  const b=new T.Mesh(sphere,i%7===0?light:glaze);parent.add(b);return b
 });
 const splash=Array.from({length:12},(_,i)=>{
  const b=new T.Mesh(sphere,i%3?glaze:light);parent.add(b);return b
 });
 const scale=1.45*(.79+p.pot*.15),Y=.076+.652*scale,X=.407*scale,Z=.226*scale;
 const flight=.30,stop=.648,head=.185,high=1.48;
 const ramp=u=>1-(1-Math.max(0,Math.min(1,u)))**3;
 return t=>{
  const phase=t<head?1-ramp(t/head):ramp((t-stop)/(1-stop));
  nozzle.position.set(X+.423+1.293*phase,Y+high+.49*phase,Z+.066);
  nozzle.rotation.z=.201-.588*phase;
  for(let i=0;i<beads.length;i++){
   const b=beads[i],start=head+(stop-head)*i/(beads.length-1),f=(t-start)/flight;
   b.visible=f>=0&&f<1;if(!b.visible)continue;
   const w=.009+.009*Math.sin(Math.PI*i/27);
   const d=.423/(2*flight)*(stop-head)/27;
   const fall=high*(.195+1.61*f)/(2*flight)*(stop-head)/27;
   b.position.set(X+.423*(1-f)+.008*f*Math.cos(i*3),Y+high*(1-.195*f-.805*f*f),Z+.066*(1-f));
   b.scale.set(w,Math.hypot(d,fall)*1.11,w);
   b.rotation.z=-Math.atan2(d,fall)
  }
  for(let i=0;i<splash.length;i++){
   const q=splash[i],f=(t-head-flight-i*.033)/.126,u=i*2.4;
   q.visible=f>=0&&f<1;if(!q.visible)continue;
   q.position.set(X+.109*f*Math.cos(u),Y+.018+(.306+.104*Math.cos(i))*f*(1-f),Z+.123*f*Math.sin(u));
   q.scale.setScalar(.016*(1-.53*f))
  }
 }
}
