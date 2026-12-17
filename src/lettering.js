 // Garden letterpress. Only the original render and a small editable layout
 // are used when composing a new copy. The text never enters the room state.
 function letterKey(action,caption='題字排版'){
  return `<button class="letterEntry" data-a="${action}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 25q-1-7 5-8l5 4q-1 6-10 4Zm6-10L23 3q6-1 5 4L17 20ZM13 13l6 5M3 29h26"/></svg>${caption}</button>`
 }
 function printPng(src){return typeof src==='string'&&src.startsWith('data:image/png;base64,')}
 function offerPrintShare(fig){
  if(!navigator.share||!navigator.canShare||!window.File)return;
  try{
   const a=fig.querySelector('a[download]'),png=fig._print.shot;
   if(!printPng(png))return;
   const bytes=Uint8Array.from(atob(png.slice(png.indexOf(',')+1)),ch=>ch.charCodeAt(0)),
    payload={files:[new File([bytes],a.download,{type:'image/png'})]};
   if(!navigator.canShare(payload))return;
   const send=document.createElement('button');
   send.type='button';send.className='printShare';send.textContent='分享';
   send.onclick=async()=>{
    try{await navigator.share(payload)}catch(e){
     if(e.name!=='AbortError'&&fig.isConnected)send.textContent='請先下載'
    }
   };
   fig.querySelector('.printLinks').appendChild(send)
  }catch{/* Browser download remains available. */}
 }
 const Letterpress=(()=>{
  let loading;
  const face='GardenLetter';
  function loadSerif(){
   if(!loading)loading=(async()=>{
    const font=new FontFace(face,'url("artwork/NotoSerifTC-600-v37.woff2") format("woff2")',{weight:'600'});
    await font.load();document.fonts.add(font);return true
   })().catch(()=>{loading=null;return false});
   return loading
  }
  const ink=['#1d4038','#fff8e5','#8d3727'],
   serif=face+', "Songti TC", "Noto Serif CJK TC", "PMingLiU", serif',
   sans='"PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
  const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'grapheme'}):null;
  const glyphs=s=>seg?Array.from(seg.segment(s),part=>part.segment):Array.from(s);
  const secure=(s,n)=>typeof s==='string'?glyphs(s.slice(0,4*n).replace(/\r/g,'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'')).slice(0,n).join(''):'';
  const cap=(x,l,r)=>Math.min(r,Math.max(l,x));
  const opt=(v,high,fallback=0)=>Number.isInteger(v)&&v>=0&&v<=high?v:fallback;
  const point=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1)?[...v]:null;
  function recipe(l){
   const r=l&&typeof l==='object'?l:{};
   return {title:secure(r.title,60),name:secure(r.name,12).replace(/\n/g,''),seal:secure(r.seal,4).replace(/\s/g,''),
    paper:opt(r.paper,2),ink:opt(r.ink,2),size:opt(r.size,4,2),face:opt(r.face,1),
    vertical:r.vertical===true,align:opt(r.align,2,1),date:r.date===true,
    time:Number.isSafeInteger(r.time)&&r.time>0&&r.time<1e14?r.time:Date.now(),
    crop:r.crop!==false,frame:point(r.frame)||[.5,.5],place:point(r.place),sign:point(r.sign)}
  }
  const family=r=>r.face?sans:serif;
  const font=(ctx,px,font)=>{ctx.font=`600 ${px}px ${font}`;ctx.textAlign='center';ctx.textBaseline='middle'};
  const punctuation={'，':'︐','。':'︒','、':'︑','！':'︕','？':'︖','：':'︓','；':'︔','「':'﹁','」':'﹂','『':'﹃','』':'﹄','（':'︵','）':'︶','—':'︱','…':'︙'};
  // Wrap grapheme clusters, then fit the complete block. Newlines remain
  // deliberate breaks. In a vertical layout columns start on the right.
  function paragraph(ctx,title,vertical,face,px,maxW,maxH){
   let run;
   for(let i=0;i<44;i++){
    font(ctx,px,face);
    const rows=[];let line=[],length=0,limit=vertical?maxH:maxW;
    const flush=()=>{rows.push({line,length});line=[];length=0};
    for(const g of glyphs(title)){
     if(g==='\n'){flush();continue}
     const ch=vertical?punctuation[g]||g:g;
     const advance=(vertical?Math.max(px,ctx.measureText(ch).width):ctx.measureText(ch).width)+px*.098;
     if(line.length&&length+advance>limit)flush();
     line.push({ch,at:length+advance/2});length+=advance
    }
    flush();
    const span=Math.max(px,...rows.map(item=>item.length)),step=px*1.34,depth=step*rows.length;
    run={rows,px,step,w:vertical?depth:span,h:vertical?span:depth};
    if(run.w<=maxW&&run.h<=maxH)break;
    px*=.902
   }
   return run
  }
  function letterLines(ctx,run,r,box){
   font(ctx,run.px,family(r));
   run.rows.forEach(({line,length},i)=>{
    const shift=((r.vertical?run.h:run.w)-length)*r.align/2;
    for(const {ch,at} of line){
     const x=r.vertical?run.w-(i+.5)*run.step:shift+at;
     const y=r.vertical?shift+at:(i+.5)*run.step;
     ctx.fillText(ch,box.x+x,box.y+y+run.px*.032)
    }
   })
  }
  function stamp(ctx,seal,x,y,b){
   const marks=glyphs(seal),n=marks.length;
   if(!n)return;
   ctx.save();ctx.translate(x,y);ctx.rotate(-.047);
   ctx.shadowColor='transparent';
   const red='#ac3828',rice='#fff3dc';
   ctx.fillStyle=red;ctx.fillRect(-b/2,-b/2,b,b);
   ctx.lineWidth=b*.026;ctx.strokeStyle=rice;ctx.strokeRect(-b*.44,-b*.44,b*.88,b*.88);
   ctx.fillStyle=rice;
   marks.forEach((ch,i)=>{
    const size=n===1?.71:n===2?.4:n===3&&i===2?.46:.368;
    font(ctx,size*b,serif);
    const x=n<=2?0:i<2?.204:-.204;
    const y=n===1||n===3&&i===2?0:i%2?.203:-.203;
    ctx.fillText(ch,x*b,(y+.015)*b,size*b)
   });
   ctx.restore()
  }
  // A single vertical column of Arabic numerals and tiny dots is hard to
  // distinguish on a phone. Use full-width characters and normal spacing.
  let calendar;
  function signedDate(r,vertical){
   if(!r.date)return '';
   calendar??=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'});
   const {year,month,day}=Object.fromEntries(calendar.formatToParts(r.time).map(p=>[p.type,p.value]));
   if(!vertical)return [year,month,day].join('.');
   const digit='〇一二三四五六七八九',han=n=>n<10?digit[n]:(n<20?'':digit[Math.floor(n/10)])+'十'+(n%10?digit[n%10]:'');
   return year.replace(/[0-9]/g,n=>digit[n])+'年'+han(+month)+'月'+han(+day)+'日'
  }
  function signature(ctx,r,b,vertical){
   const label=r.name.trim(),date=signedDate(r,vertical);
   const size=b*.043,small=b*(vertical?.034:.027),seal=r.seal?b*.096:0;
   font(ctx,size,family(r));
   const parts=glyphs(label).map(ch=>({ch,step:Math.max(ctx.measureText(ch).width,size*.36)+size*.13}));
   const textLength=parts.reduce((a,p)=>a+(vertical?size*1.12:p.step),0);
   const dateFace=vertical?family(r):sans,dayStep=small*1.12;
   font(ctx,small,dateFace);
   const dayLength=date?(vertical?date.length*dayStep:ctx.measureText(date).width):0;
   const gap=b*.024,letterArea=Math.max(textLength,dayLength);
   const width=(seal&&letterArea?gap:0)+seal+letterArea,
    depth=Math.max(seal,(label?size*1.28:0)+(date?small*1.37:0));
   return {w:vertical?depth:width,h:vertical?width:depth,draw(box){
    const x=box.x,y=box.y,mid=depth/2;
    const baseline=label&&date?mid-small*.67:mid;
    let off=letterArea-textLength;
    font(ctx,size,family(r));
    for(const p of parts){
     const len=vertical?size*1.12:p.step;
     ctx.fillText(p.ch,x+(vertical?depth-baseline:off+len/2),y+(vertical?off+len/2:baseline));off+=len
    }
    if(date){
     font(ctx,small,dateFace);
     const pt=label?mid+size*.64:mid;
     if(vertical)glyphs(date).forEach((g,i)=>ctx.fillText(g,x+depth-pt,y+letterArea-dayLength+(i+.5)*dayStep));
     else ctx.fillText(date,x+letterArea-dayLength/2,y+pt)
    }
    if(seal)stamp(ctx,r.seal,x+(vertical?mid:width-seal/2),y+(vertical?width-seal/2:mid),seal)
   }}
  }
  function paperBase(ctx,W,H,b,dark){
   const tint=ctx.createLinearGradient(0,0,W,H);
   tint.addColorStop(0,dark?'#294d42':'#fffdf4');tint.addColorStop(1,dark?'#16342f':'#f5ebd7');
   ctx.fillStyle=tint;ctx.fillRect(0,0,W,H);
   ctx.strokeStyle=dark?'#ebd8a992':'#98704989';ctx.lineWidth=b*.0013;
   const inset=.017*b;
   ctx.strokeRect(inset,inset,W-2*inset,H-2*inset)
  }
  function area(ctx,box,key,pos,W,H,b){
   const [cx,cy]=pos,m=b*.04;
   const x=cap(cx*W-box.w/2,m,W-box.w-m),y=cap(cy*H-box.h/2,m,H-box.h-m);
   return {key,x,y,w:box.w,h:box.h}
  }
  // Every paper template keeps the full source attached. Changing the crop
  // or re-editing a card never resamples a previously lettered image.
  function compose(canvas,img,r){
   const w=img.naturalWidth,h=img.naturalHeight,full=r.paper===2,side=r.paper===1;
   const crop=!full&&r.crop,ratio=side?.69:1;
   const iw=crop?Math.min(w,h*ratio):w,ih=crop?Math.min(h,w/ratio):h;
   const b=Math.min(iw,ih),dx=(w-iw)*r.frame[0],dy=(h-ih)*r.frame[1],pad=full?0:b*.047;
   const W=Math.round(iw+2*pad+(side?b*.428:0)),H=Math.round(ih+2*pad+(r.paper===0?b*.428:0));
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.save();
   if(!full)paperBase(ctx,W,H,b,r.ink===1);
   ctx.drawImage(img,dx,dy,iw,ih,pad,pad,iw,ih);
   const paperQuiet=side?r.vertical:!r.vertical;
   if(!full){
    ctx.strokeStyle=r.ink===1?'#fff1c68c':'#86644088';ctx.lineWidth=b*.0018;
    ctx.strokeRect(pad,pad,iw,ih)
   }
   const onPaper=!full&&paperQuiet;
   const hasStamp=r.name.trim()||r.seal||r.date;
   const maxW=onPaper&&side?b*(hasStamp?.282:.386):W-2*b*.09;
   const maxH=onPaper&&!side?b*(hasStamp?.282:.386):H-2*b*.09;
   const position=(len,W)=>.5+(r.align-1)*Math.max(0,(W-len-b*.18)/(2*W));
   const text=r.title.trim(),lines=text?paragraph(ctx,text,r.vertical,family(r),b*[.052,.067,.085,.101,.122][r.size],maxW,maxH):null;
   const band=pad+ih+b*(hasStamp?.16:.213);
   const start=onPaper?(side?[1-b*(hasStamp?.20:.255)/W,position(lines?.h||0,H)]:[position(lines?.w||0,W),band/H]):
    r.vertical?[.795,position(lines?.h||0,H)]:[position(lines?.w||0,W),.203];
   const inscription=lines&&area(ctx,lines,'place',r.place||start,W,H,b);
   const sig=hasStamp?signature(ctx,r,b,side):null;
   const signCorner=side?[(iw+pad+b*.091)/W,1-(b*.095+(sig?.h||0)/2)/H]:
    [1-(b*.095+(sig?.w||0)/2)/W,1-(full?b*.115:b*.121)/H];
   const owner=sig&&area(ctx,sig,'sign',r.sign||signCorner,W,H,b);
   const zones=[];
   function contrast(box,draw){
    zones.push(box);
    ctx.save();ctx.fillStyle=ink[r.ink];
    const overPhoto=box.x<pad+iw&&box.x+box.w>pad&&box.y<pad+ih&&box.y+box.h>pad;
    if(overPhoto){
     const glow=r.ink===1?'15,31,25':'255,252,228';
     ctx.save();ctx.translate(box.x+box.w/2,box.y+box.h/2);
     ctx.scale(box.w*.8+b*.125,box.h*.8+b*.125);
     const shadow=ctx.createRadialGradient(0,0,.22,0,0,1);
     shadow.addColorStop(0,`rgba(${glow},.63)`);shadow.addColorStop(.49,`rgba(${glow},.46)`);shadow.addColorStop(1,`rgba(${glow},0)`);
     ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
     ctx.shadowBlur=b*.006;ctx.shadowColor=`rgba(${glow},.89)`
    }
    draw();ctx.restore()
   }
   if(inscription)contrast(inscription,()=>letterLines(ctx,lines,r,inscription));
   if(owner)contrast(owner,()=>sig.draw(owner));
   ctx.restore();
   return {zones,W,H,b,frame:{pad,iw,ih,rx:w-iw,ry:h-ih}}
  }


  const pen=(k,text,v='',klass='',label='')=>`<button type="button" data-a="ink${k}" data-v="${v}" class="${klass}"${label?' aria-label="'+label+'"':''}>${text}</button>`;
  const paperMini=[
   '<rect x="2" y="2" width="23" height="18" rx="1"/><path d="M5 24h17M10 28h7"/>',
   '<rect x="2" y="2" width="15" height="28" rx="1"/><path d="M24 5v17M20 8v18"/>',
   '<rect x="2" y="2" width="23" height="28" rx="1"/><path d="M6 8h16m-14 4h12" stroke="#fffbee"/>'
  ];
  function pane(){
   const tabs=['題字','版式','落款'].map((name,i)=>pen('Tab',name,i)).join('');
   const papers=['留白','直箋','滿版'].map((name,i)=>pen('Paper',`<svg viewBox="0 0 27 32" aria-hidden="true">${paperMini[i]}</svg>${name}`,i)).join('');
   const tones=['松墨','米白','朱砂'].map((name,i)=>pen('Tone','<i></i>',i,'tone'+i,name)).join('');
   const align=['左對齊','置中','右對齊'].map((a,i)=>pen('Align',`<svg viewBox="0 0 26 23" aria-hidden="true"><path d="M3 3h20M${3+4*i} 9h12M3 15h20M${3+5*i} 21h10"/></svg>`,i,'',a)).join('');
   return `<section class="letterPress">
    <div class="inkStudio">
     <canvas aria-label="題字預覽，可拖曳文字與落款"></canvas><i class="inkHandle" hidden></i>
     <small role="status">正在裝裱…</small>
    </div>
    <div class="inkInstruments">
     <nav class="inkTabs" aria-label="編輯照片">${tabs}</nav>
     <div class="inkLeaf">
      <textarea aria-label="題字" maxlength="60" rows="2" placeholder="寫下今天的花園…" spellcheck="false" autocomplete="off" autocorrect="off"></textarea>
      <div class="inkRow">
       <div class="inkCluster">${pen('Face','明體',0)}${pen('Face','黑體',1)}</div>
       <div class="inkCluster">${pen('Size','−',-1,'','縮小字級')}<span class="inkSize"></span>${pen('Size','＋',1,'','放大字級')}</div>
      </div>
      <div class="inkIdea">${pen('Line','一窗日光',0)}${pen('Line','葉間小日子',1)}${pen('Line','慢慢長大',2)}</div>
      <div class="inkSteps">${pen('Position','上方',0)}${pen('Position','中央',1)}${pen('Position','歸位',2)}</div>
     </div>
     <div class="inkLeaf" hidden>
      <div class="inkCluster inkPapers">${papers}</div>
      <div class="inkRow">
       <div class="inkCluster">${pen('Direction','橫排',0)}${pen('Direction','直排',1)}</div>
       <div class="inkCluster inkAlign">${align}</div>
      </div>
      <div class="inkRow">
       <div class="inkColors">${tones}</div>${pen('Crop','完整取景')}
      </div>
     </div>
     <div class="inkLeaf" hidden>
      <label>署名<input type="text" aria-label="署名" placeholder="寫下名字" maxlength="12" autocomplete="off" spellcheck="false"></label>
      <label>印文<input type="text" aria-label="印文" maxlength="4" placeholder="一至四字" autocomplete="off" spellcheck="false"></label>
      <div class="inkRow">${pen('Date','加上日期')}${pen('Corner','移至角落')}</div>
     </div>
     <div class="inkTip" aria-live="polite"></div>
    </div>
   </section>`
  }
  function edit(data){
   const r=recipe(data.draft||data.layout);
   open('留影題字',pane());
   const head=modal.querySelector('.head');
   head.innerHTML=pen('Back',Wharf.icon('back'),'','','回到相片')+'<strong>留影題字</strong>'+pen('Zoom',Wharf.icon('zoom'),'','inkZoom','放大預覽')+pen('Done','完成','','inkDone');
   const root=modal.querySelector('.letterPress'),box=root.querySelector('.inkStudio'),canvas=box.querySelector('canvas'),plate=document.createElement('canvas'),zoom=head.querySelector('[data-a=inkZoom]'),hint=box.querySelector('small'),tip=root.querySelector('.inkTip'),handle=box.querySelector('.inkHandle'),[title,name,seal]=root.querySelectorAll('textarea,input'),img=new Image();
   title.value=r.title;name.value=r.name;seal.value=r.seal;
   let tab=0,view=null,active='place',faceState='loading',drag=null,raf=0,timer;
   const alive=()=>root.isConnected&&modal.open;
   const one=selector=>root.querySelector(selector);
   function mark(group,value){
    for(const el of root.querySelectorAll(`[data-a=ink${group}]`))el.setAttribute('aria-pressed',String(+el.dataset.v===value))
   }
   function fitCanvas(){
    if(!alive()||!view)return;
    // Paint the phone preview from the same completed plate used for PNG.
    // Let Canvas downsample text instead of relying on GPU minification.
    const {W,H}=view,margin=root.classList.contains('inkInspect')?12:24;
    const scale=Math.min(1,(box.clientWidth-margin)/W,(box.clientHeight-margin)/H);
    if(scale<=0)return;
    const ratio=Math.min(1,scale*Math.min(devicePixelRatio||1,3));
    const width=Math.max(1,Math.round(W*ratio)),height=Math.max(1,Math.round(H*ratio));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    canvas.style.width=(W*scale)+'px';canvas.style.height=(H*scale)+'px';
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=drag?'medium':'high';ctx.drawImage(plate,0,0,width,height)
   }
   root._fit=fitCanvas;
   const draw=()=>{
    if(!alive()||!img.naturalWidth)return;
    try{
     view=compose(plate,img,r);fitCanvas();
     root.dataset.visible=String(view.zones.length);
     hint.hidden=true;root.dataset.ready='1';
     head.querySelector('.inkDone').disabled=!view.zones.length||faceState==='loading'&&!r.face;
     feedback()
    }catch{
     hint.textContent='這張相片暫時無法排版，請回到原圖。';hint.hidden=false;
     head.querySelector('.inkDone').disabled=true
    }
   };
   function paint(){
    if(raf)return;
    raf=requestAnimationFrame(()=>{raf=0;draw()})
   }
   function flash(key){
    const z=view?.zones.find(z=>z.key===key);
    if(!z)return;
    const stage=box.getBoundingClientRect(),frame=canvas.getBoundingClientRect();
    const sx=frame.width/view.W,sy=frame.height/view.H;
    Object.assign(handle.style,{left:frame.left-stage.left+z.x*sx-3+'px',top:frame.top-stage.top+z.y*sy-3+'px',
     width:z.w*sx+6+'px',height:z.h*sy+6+'px'});
    clearTimeout(timer);handle.hidden=false;
    timer=setTimeout(()=>handle.hidden=true,720)
   }
   function feedback(){
    const text=r.title.trim(),signed=r.name.trim()||r.seal||r.date;
    let msg=tab===2?(signed?'拖動落款，放到喜歡的位置':'名字、印章都可以單獨使用'):
     tab===1?(r.paper!==2&&r.crop?'拖動照片調整取景':'輕點照片，移動題字'):
     text?'拖動題字或輕點照片定位':'想不到寫什麼？試試上面的小句子';
    if(faceState==='loading'&&!r.face)msg='正在載入繁中明體…';
    if(faceState==='offline'&&!r.face)msg='明體暫時無法載入，改用裝置字型';
    if(view?.zones.length===2){
     const [a,b]=view.zones;
     if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)msg='題字與落款重疊了，拖動文字可分開'
    }
    if(tip.textContent!==msg)tip.textContent=msg
   }
   function update(){
    mark('Tab',tab);mark('Paper',r.paper);mark('Tone',r.ink);mark('Direction',+r.vertical);mark('Face',r.face);mark('Align',r.align);
    root.classList.toggle('verticalInk',r.vertical);
    root.querySelectorAll('.inkLeaf').forEach((page,i)=>page.hidden=i!==tab);
    one('.inkSize').textContent=['細','小','中','大','特大'][r.size];
    one('[data-a=inkSize][data-v="-1"]').disabled=r.size===0;
    one('[data-a=inkSize][data-v="1"]').disabled=r.size===4;
    canvas.setAttribute('aria-label',['題字預覽，可拖曳文字與落款',r.title.trim(),r.name.trim()&&'署名 '+r.name.trim(),r.seal&&'印文 '+r.seal,signedDate(r,r.paper===1)].filter(Boolean).join('，'));
    one('[data-a=inkDate]').setAttribute('aria-pressed',String(r.date));
    one('[data-a=inkDate]').textContent=r.date?'日期 ✓':'加上日期';
    one('[data-a=inkCrop]').disabled=r.paper===2;
    one('[data-a=inkCrop]').textContent=r.paper===2?'完整取景':r.crop?'顯示全圖':'裁切取景';
    one('[data-a=inkCorner]').disabled=!r.name.trim()&&!r.seal&&!r.date;
    one('.inkAlign').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-label',r.vertical?['靠上','置中','靠下'][i]:['靠左','置中','靠右'][i]));
    root.classList.toggle('hasInk',!!r.title.trim());root.dataset.font=faceState;
    handle.hidden=true;feedback();paint()
   }
   function read(){
    r.title=secure(title.value,60);r.name=secure(name.value,12);r.seal=secure(seal.value,4).replace(/\s/g,'');
    active=tab===2?'sign':'place';update()
   }
   for(const el of [title,name,seal]){
    el.addEventListener('input',read);
    el.addEventListener('compositionend',read);
    el.addEventListener('focus',()=>{if(window.visualViewport&&visualViewport.height<window.innerHeight*.83)el.scrollIntoView({block:'nearest'})})
   }
   function expanded(){
    const wide=root.classList.toggle('inkInspect');handle.hidden=true;
    zoom.innerHTML=wide?Wharf.icon('close'):Wharf.icon('zoom');
    zoom.setAttribute('aria-label',wide?'回到編輯':'放大預覽');
    root.closest('.inside').scrollTop=0;fitCanvas()
   }
   function back(){
    if(root.classList.contains('inkInspect'))return expanded();
    printFrame(data.shot,data.title,data.filename,{...data,draft:recipe(r)})
   }
   function finish(){
    if(head.querySelector('.inkDone').disabled||!alive())return;
    read();draw();
    if(!view?.zones.length)return;
    try{
     const png=plate.toDataURL('image/png');
     if(!printPng(png))throw Error('no image');
     printFrame(png,'題字留影',data.filename,{source:data.source,layout:recipe(r)});D.vibrate(8)
    }catch{tip.textContent='這台裝置暫時無法合成照片，請再試一次。'}
   }
   const corner=()=>{
    const presets=[[.085,.895],[.085,.108],[.915,.108],null];
    const i=presets.findIndex(a=>!r.sign?!a:a&&a.every((n,j)=>Math.abs(n-r.sign[j])<.001));
    r.sign=presets[(i+1)%presets.length]
   };
   root._letter=(a,v)=>{
    const k=Number(v);
    if(a==='inkBack')return back();
    if(a==='inkDone')return finish();
    if(a==='inkZoom')return expanded();
    if(a==='inkTab'){tab=opt(k,2);active=tab===2?'sign':'place'}
    if(a==='inkSize')r.size=cap(r.size+k,0,4);
    if(a==='inkFace')r.face=opt(k,1);
    if(a==='inkLine'){title.value=['一窗日光','葉間小日子','慢慢長大'][k];return read()}
    if(a==='inkPosition')r.place=k===2?null:[.5,k?.5:.16];
    if(a==='inkPaper'){
     r.paper=opt(k,2);r.vertical=k===1;r.align=k===1?0:1;r.ink=k===2?1:0;
     r.place=r.sign=null
    }
    if(a==='inkTone')r.ink=opt(k,2);
    if(a==='inkDirection'){r.vertical=!!k;r.place=null}
    if(a==='inkAlign'){r.align=opt(k,2);r.place=null}
    if(a==='inkCrop'){r.crop=!r.crop;r.place=r.sign=null}
    if(a==='inkDate')r.date=!r.date;
    if(a==='inkCorner')corner();
    update()
   };


   const local=e=>{
    const bounds=canvas.getBoundingClientRect();
    return [(e.clientX-bounds.left)/bounds.width,(e.clientY-bounds.top)/bounds.height]
   };
   canvas.addEventListener('pointerdown',e=>{
    if(!view||drag||e.button!==0)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const [x,y]=local(e),rect=canvas.getBoundingClientRect(),{W,H,zones,frame}=view;
    const parts=zones.filter(z=>Math.abs(x-(z.x+z.w/2)/W)<z.w/(2*W)+12/rect.width&&Math.abs(y-(z.y+z.h/2)/H)<z.h/(2*H)+12/rect.height);
    const hit=parts.find(z=>z.key===active)||parts[0];
    const canCrop=!hit&&(frame.rx>1||frame.ry>1)&&x*W>=frame.pad&&y*H>=frame.pad&&x*W<frame.pad+frame.iw&&y*H<frame.pad+frame.ih;
    if(hit)active=hit.key;
    drag={id:e.pointerId,x,y,canCrop,start:[...r.frame],moved:false,hit};
    if(hit)flash(hit.key)
   });
   canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||!view)return;
    const [x,y]=local(e),dx=x-drag.x,dy=y-drag.y,rect=canvas.getBoundingClientRect();
    if(!drag.moved&&Math.hypot(dx*rect.width,dy*rect.height)<4)return;
    drag.moved=true;
    const {W,H,frame:f}=view,z=drag.hit;
    if(drag.canCrop){
     r.frame=[f.rx>1?cap(drag.start[0]-dx*W/f.rx,0,1):r.frame[0],f.ry>1?cap(drag.start[1]-dy*H/f.ry,0,1):r.frame[1]]
    }else{
     r[active]=z?[cap(dx+(z.x+z.w/2)/W,0,1),cap(dy+(z.y+z.h/2)/H,0,1)]:[cap(x,0,1),cap(y,0,1)];
     handle.hidden=true
    }
    paint()
   });
   canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const [x,y]=local(e),moved=drag.moved&&drag.canCrop;
    if(!drag.moved&&!drag.hit&&view.zones.some(z=>z.key===active))r[active]=[cap(x,0,1),cap(y,0,1)];
    drag=null;draw();
    if(!moved)flash(active)
   });
   canvas.addEventListener('lostpointercapture',()=>{drag=null});
   canvas.addEventListener('pointercancel',()=>{drag=null});
   head.querySelector('.inkDone').disabled=true;
   const grace=setTimeout(()=>{if(alive()&&faceState==='loading'){faceState='offline';update()}},7500);
   loadSerif().then(ok=>{clearTimeout(grace);if(!alive())return;faceState=ok?'ready':'offline';update()});
   img.onload=draw;img.onerror=()=>{hint.hidden=false;hint.textContent='讀不到原圖，請換一張相片。'};
   img.src=data.source;
   update()
  }
  return {edit}
 })();
 window.addEventListener('resize',()=>modal.querySelector('.letterPress')?._fit?.());
 modal.addEventListener('cancel',e=>{
  const editor=modal.querySelector('.letterPress');
  if(editor){e.preventDefault();editor._letter('inkBack')}
 });
 function letterAction(a,v){
  if(!modal.open||typeof a!=='string')return false;
  const editor=modal.querySelector('.letterPress');
  if(editor&&a.startsWith('ink')){editor._letter(a,v);return true}
  if(a==='letterOld'){
   const photo=modal.querySelector('img.shot');
   if(!photo||!photo.naturalWidth)return true;
   try{
    const image=document.createElement('canvas');
    image.width=photo.naturalWidth;image.height=photo.naturalHeight;image.getContext('2d').drawImage(photo,0,0);
    const source=image.toDataURL('image/png');
    // Existing share cards can contain a species name, trading number or
    // a note at the very bottom. Keep every pixel unless cropped by hand.
    Letterpress.edit({source,shot:source,filename:'多肉園-紀念.png',id:'',title:'紀念留影',full:true,draft:{crop:false}})
   }catch{alertBox('讀不到這張相片，請再試一次。')}
   return true
  }
  const frame=modal.querySelector('.picturePrint')?._print;
  if(!frame)return false;
  if(a==='letterBegin'){Letterpress.edit(frame);return true}
  if(a==='letterRaw'){
   const fig=modal.querySelector('.picturePrint'),a=fig.querySelector('a[download]');
   const raw=fig.classList.toggle('rawOriginal');
   fig.querySelector('img').src=a.href=raw?frame.source:frame.shot;
   fig.querySelector('[data-a=letterRaw]').textContent=raw?'看成品':'看原圖';
   a.lastChild.textContent=raw?'下載原圖':'下載成品';
   a.download=raw?frame.filename:frame.filename.replace(/\.png$/,'')+'-題字.png';
   return true
  }
  return false
 }
