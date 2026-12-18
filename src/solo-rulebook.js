// Inside the signed APK this file runs in the private rulebook WebView.
// No network interface, cookie, or persistent DOM storage is required.
const keeper=createKeeper(Garden,notebook);
const errorText=e=>e?.safe?e.message:'無法核對花園，這次沒有存入';
if(location.origin==='https://rules.succulent.invalid'){
 let state=null;
 const wallet=s=>s?JSON.stringify([s.me.cash,s.me.goods,s.me.stock,s.me.sunDrops,s.me.plants.length,s.me.sold.length,Object.keys(s.orders).length]):'';
 Object.defineProperty(window,'runGardenRule',{value:(op,input,t)=>{
  try{
   if(op==='load'||op==='transfer'){
    const db=input?JSON.parse(input):null;
    if(op==='transfer')keeper.validateTransfer(db);
    else if(db)keeper.validate(db);
    state=db;
    return JSON.stringify({ready:true,account:db?.account,step:db?.step||0})
   }
   const source=t,prior=state?.deviceTime;
   // Within a boot use Android's monotonic clock (including background time).
   // An edited wall clock cannot repeatedly open the next daily reward.
   const same=prior&&source.boot>=0&&source.boot===prior.boot&&source.elapsed>=prior.elapsed;
   t=Math.max(state?.me?.savedAt||0,same?prior.at+source.elapsed-prior.elapsed:source.wall);
   if(!Number.isSafeInteger(t)||t<=0)throw Error('clock');
   const before=wallet(state);
   const copy=state?structuredClone(state):null;
   let r;
   if(op==='play')r={db:copy,changed:keeper.credit(copy,input,t),data:{saved:true}};
   else if(op==='apply')r=keeper.apply(copy,input,t);
   else throw Error();
   state=r.db;
   if(r.changed)state.deviceTime={at:t,elapsed:source.elapsed,boot:source.boot};
   // A failed or interrupted write makes Java discard this copy and reload
   // the last authenticated checkpoint before accepting another action.
   return JSON.stringify({step:state.step,account:state.account,changed:r.changed,rotate:before!==wallet(state)})+'\n'+(r.changed?JSON.stringify(state):'')+'\n'+JSON.stringify(r.data)
  }catch(e){return JSON.stringify({error:errorText(e)})}
 }});
}else{
 /* WEB_STORAGE */
}
