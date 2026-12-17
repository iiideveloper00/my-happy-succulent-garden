// Garden audio, pre-rendered Walzer music, original foley and short optional Mandarin cues.
// Local origin, fetched only on audio opt-in. No microphone or remote speech provider.
const GardenSound=(()=>{
 const {names,prompts,url,integrity}=IslandClips;
 let sounds;
 function loadClips(){
  if(!sounds)sounds=fetch(url,{integrity,credentials:'omit',cache:'force-cache'})
   .then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.json()})
   .then(bank=>bank.clips).catch(e=>{sounds=null;throw e});
  return sounds
 }
 const key='plan30.succulent.sound.v2';
 const prefs={on:false,music:50,sky:44,fx:55,speech:78,auto:false};
 try{
  const prev=JSON.parse(localStorage.getItem(key)||'null');
  if(prev)for(const k in prefs){
   if(typeof prefs[k]==='boolean'){if(typeof prev[k]==='boolean')prefs[k]=prev[k]}
   else if(Number.isInteger(prev[k])&&prev[k]>=0&&prev[k]<=100)prefs[k]=prev[k];
  }
 }catch{}
 let ctx,buses,ready=false,mode=0,paused=true,voice=null,voiceId=0,fxId=0,spoken='',warn=()=>{};
 const bank=new Map(),loops=new Map(),effects=new Set();
 const previous={};
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
 function volume(node,target,sec=.08){
  const t=ctx.currentTime;node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(target,t,sec)
 }
 function mix(){
  if(!ctx)return;
  const speech=voice!==null,wet=mode>=2,available=!paused&&ready&&prefs.on;
  const main=available?.01:0;
  volume(buses.music,prefs.music*main*(speech?.16:wet?.36:.88));
  volume(buses.sky,prefs.sky*main*(speech?.21:.88));
  volume(buses.fx,prefs.fx*main*(speech?.3:.92));
  volume(buses.speech,prefs.speech*main*.93,.015);
 }
 async function unlock(){
  if(document.hidden)return false;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    buses={};
    for(const k of ['speech','music','sky','fx']){
     const g=ctx.createGain();g.gain.value=0;g.connect(ctx.destination);buses[k]=g;
    }
   }
   if(ctx.state!=='running')await ctx.resume();
   if(document.hidden||ctx.state!=='running')return false;
   ready=true;paused=false;mix();sync();
   return true
  }catch{warn('聲音未啟用，仍能用圖示玩');return false}
 }
 async function buffer(name){
  const clips=await loadClips();
  if(!bank.has(name)){
   const [length,encoded]=clips[name];
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const pending=ctx.decodeAudioData(bytes.buffer).then(buf=>{
    if(['porch','wind','rain'].includes(name)){
     // WebKit and Chromium can disagree on the MP3 encoder padding.
     const frames=Math.round(length*ctx.sampleRate),extra=buf.length-frames;
     if(extra>32){
      const fixed=ctx.createBuffer(buf.numberOfChannels,frames,ctx.sampleRate);
      const skip=Math.min(extra,Math.round(1105*ctx.sampleRate/32000));
      for(let i=0;i<buf.numberOfChannels;i++)fixed.copyToChannel(buf.getChannelData(i).subarray(skip,skip+frames),i);
      return fixed
     }
    }
    return buf
   }).catch(e=>{bank.delete(name);throw e});
   bank.set(name,pending)
  }
  return bank.get(name)
 }
 function fade(source,seconds=.04){
  if(!source)return;
  if(source.fader)volume(source.fader,0,Math.min(seconds*.24,.06));
  try{source.stop(ctx.currentTime+seconds)}catch{}
 }
 function play(data,bus,loop,gain,offset=0,rate=1){
  const player=ctx.createBufferSource(),amp=ctx.createGain();
  player.buffer=data;player.loop=loop;player.playbackRate.value=rate;
  player.fader=amp;amp.gain.value=loop?0:gain;
  player.connect(amp);amp.connect(buses[bus]);
  player.start(0,Math.max(0,offset%data.duration));
  player.addEventListener('ended',()=>{player.disconnect();amp.disconnect()},{once:true});
  if(loop)volume(amp,gain,.21);
  return player
 }
 function bed(name,on,bus,level=1){
  const row=loops.get(name);
  if(on&&!row){
   const ref={};loops.set(name,ref);
   buffer(name).then(buf=>{
    if(loops.get(name)!==ref)return;
    const pos=previous[name]||0;
    ref.player=play(buf,bus,true,level,pos);ref.start=ctx.currentTime-pos;
   }).catch(()=>{loops.delete(name);warn('這段音樂暫時無法播放')})
  }else if(!on&&row){
   loops.delete(name);
   if(row.player){
    previous[name]=(ctx.currentTime-row.start)%row.player.buffer.duration;
    fade(row.player,prefs.on&&!paused?.38:.045)
   }
  }
 }
 function sync(){
  if(!ctx)return;
  const run=ready&&!paused&&prefs.on;
  bed('porch',run&&prefs.music>0,'music');
  bed('rain',run&&prefs.sky>0&&mode>=2,'sky');
  bed('wind',run&&prefs.sky>0&&mode===3,'sky',.72);
  mix()
 }
 function stopSpeech(){
  voiceId++;fade(voice);voice=null;mix()
 }
 // Reuse the original short watering foley. Blend the body of the
 // recording into a loop, with a soft onset/release at the user's finger.
 let liveStream=null,flowGain=0,flowPending=0,waterBody=null;
 function smoothWater(sample){
  if(waterBody)return waterBody;
  const n=sample.length,from=Math.floor(n*.12),length=Math.floor(n*.49),overlap=Math.floor(n*.12);
  const out=ctx.createBuffer(sample.numberOfChannels,length,sample.sampleRate);
  for(let c=0;c<sample.numberOfChannels;c++){
   const src=sample.getChannelData(c),dest=out.getChannelData(c);
   for(let j=0;j<length;j++){
    const a=Math.min(1,j/overlap),f=a*a*(3-2*a);
    dest[j]=src[from+j]*f+(1-f)*src[from+j+length]
   }
  }
  return waterBody=out
 }
 function flow(amount=0){
  const next=prefs.on&&prefs.fx&&!document.hidden?Math.min(.74,Math.max(0,amount)):0;
  if(!next){
   flowGain=0;flowPending++;
   if(liveStream){fade(liveStream,paused||!prefs.on?.035:.165);liveStream=null}
   return
  }
  if(liveStream){if(Math.abs(next-flowGain)>.01)volume(liveStream.fader,next,.07);flowGain=next;return}
  if(flowGain){flowGain=next;return}
  flowGain=next;
  const mark=++flowPending;
  (async()=>{
   if(!await unlock()){if(mark===flowPending)flowGain=0;return}
   const clip=await buffer('water');
   if(mark!==flowPending||!flowGain||!prefs.on||paused||document.hidden)return;
   liveStream=play(smoothWater(clip),'fx',true,flowGain,0,.96)
  })().catch(()=>{if(mark===flowPending)flowGain=0})
 }
 function quiet(){
  flow(0);stopSpeech();fxId++;
  for(const node of effects)fade(node);
  effects.clear();sync()
 }
 async function speak(name,manual=false){
  if(!prefs.on||!prefs.speech||!prompts[name]||(!manual&&!prefs.auto)||document.hidden)return;
  stopSpeech();const local=voiceId;
  try{
   if(!await unlock()||local!==voiceId||!prefs.on)return;
   const data=await buffer('voice-'+name);
   if(voiceId!==local||document.hidden||!prefs.on||paused)return;
   spoken=name;
   voice=play(data,'speech',false,.91);
   voice.onended=()=>{if(voiceId===local){voice=null;mix()}};
   mix()
  }catch{warn('語音無法播放，可以點小手看提示')}
 }
 async function fx(name,level=1){
  if(!names.includes(name)||!prefs.on||!prefs.fx||document.hidden)return;
  const local=++fxId;
  try{
   if(!await unlock())return;
   const data=await buffer(name);
   if(local!==fxId||document.hidden||paused||!prefs.on)return;
   if(effects.size>=2)fade(effects.values().next().value);
   const player=play(data,'fx',false,(name==='unfurl'?1.13:.77)*Math.min(1,Math.max(0,level)),0,name==='unfurl'?1:.975+Math.random()*.05);
   effects.add(player);player.onended=()=>effects.delete(player)
  }catch{}
 }
 function set(name,value){
  if(!(name in prefs))return;
  prefs[name]=typeof prefs[name]==='boolean'?!!value:Math.max(0,Math.min(100,Math.round(value)||0));
  save();
  if(!prefs.on)quiet();
  else{
   if(!prefs.speech)stopSpeech();
   if(!prefs.fx)flow(0);
   sync();if(!ready||ctx?.state!=='running')unlock()
  }
 }
 function scene(kind){if(mode!==kind){mode=kind;sync()}}
 function wake(){if(prefs.on&&(!ready||paused||ctx?.state!=='running'))unlock()}
 function sleep(){
  paused=true;quiet();
  if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})
 }
 document.addEventListener('pointerdown',wake,{capture:true,passive:true});
 document.addEventListener('keydown',wake,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep();else if(ready)wake()});
 window.addEventListener('pagehide',sleep);window.addEventListener('pageshow',()=>{if(ready)wake()});
 const status=()=>({enabled:prefs.on,ready,paused,mode,beds:Array.from(loops.keys()),speaking:voice?spoken:null,fx:effects.size,flow:liveStream?flowGain:0});
 return {prefs,set,scene,fx,flow,speak,prompts,stopSpeech,status,warning(fn){warn=fn}}
})();
const stopVoice=()=>GardenSound.stopSpeech();
