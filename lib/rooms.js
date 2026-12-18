'use strict';

// Immutable, sequential room versions. A warm snapshot is only a proposed
// parent for a write. The conditional create below is the commit point. Reads,
// receipt replay and identity changes still consult the backing store.
function createRooms(blobs){
 const latest=new Map(),budget=5*1024*1024,maxAge=90000;
 let size=0;
 const path=room=>'garden-v2/'+room+'/';
 const forget=room=>{
  const entry=latest.get(room);
  if(entry){size-=entry.text.length;latest.delete(room)}
 };
 function remember(room,version,text,now){
  if(latest.get(room)?.version>version)return;
  forget(room);
  if(text.length>budget)return;
  while(latest.size>=6||size+text.length>budget)forget(latest.keys().next().value);
  latest.set(room,{version,text,at:now});size+=text.length
 }
 function hot(room,now){
  const row=latest.get(room);
  if(row&&now>=row.at&&now-row.at<=maxAge)return row;
  forget(room)
 }
 function propose(room,key,x,now){
  if(!['move','adjust','shelve','act','visitGarden'].includes(x.op))return;
  const row=hot(room,now);if(!row)return;
  const db=JSON.parse(row.text),owner=db.members[key];
  if(!owner||owner.rev!==x.rev||db.retiredSessions?.[key]||
     (x.receipt&&db.receipts?.[owner.no]?.some(r=>r.id===x.receipt)))return;
  return {db,version:row.version}
 }
 async function read(room,now){
  const prefix=path(room),hint=hot(room,now);
  let version=hint?.version||0,cursor;
  do{
   const batch=await blobs.list({prefix,cursor,limit:1000});
   for(const f of batch.blobs){
    const file=f.pathname.slice(prefix.length);
    if(/^[1-9][0-9]*\.json$/.test(file))version=Math.max(version,parseInt(file,10))
   }
   cursor=batch.cursor
  }while(cursor);
  if(!version)return {version:0,db:null};
  if(hint?.version===version)return {version,db:JSON.parse(hint.text)};
  const saved=await blobs.get(prefix+version+'.json',{access:'private',useCache:false});
  if(!saved)throw Error('Missing committed room');
  const text=await new Response(saved.stream).text(),db=JSON.parse(text);
  if(db.room!==room)throw Error('Room mismatch');
  remember(room,version,text,now);
  return {version,db}
 }
 async function commit(room,version,db,now){
  const text=JSON.stringify(db);
  try{
   await blobs.put(path(room)+(version+1)+'.json',text,{
    access:'private',addRandomSuffix:false,contentType:'application/json',allowOverwrite:false
   });
  }catch(e){forget(room);throw e}
  remember(room,version+1,text,now)
 }
 return {read,propose,commit}
}
module.exports={createRooms};
