 // This page keeps a receipt reference only. Game data lives in the protected store.
 const D=GardenDoor;
 let gaveNotice='';
 const proofRoom=()=> 'garden.check.v3.LOCAL';
 const serverReceipt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 function prepareRequest(x){
  const body={room:'LOCAL',rev:net?.me.rev,...x};
  if(x.op==='join'){
   const pending=D.read(proofRoom());
   if(/^[a-f0-9]{32}$/.test(pending))body.checkReceipt=pending;
   if(D.roomMemo().joined)body.returning=1
  }else if(!['registry','trail','lineage'].includes(x.op)){
   body.receipt=serverReceipt();D.store(proofRoom(),body.receipt)
  }
  return body
 }
 function synced(data,body){
  const last=D.roomMemo();
  if(body.checkReceipt)gaveNotice=data.confirmed?'上次已儲存，沒有重複操作。':'已打開上次存檔，請先核對。';
  if((body.receipt||body.checkReceipt)===D.read(proofRoom()))D.store(proofRoom(),'');
  D.store(D.resumeKey(),JSON.stringify({joined:true,at:data.now,saved:data.me.savedAt||data.now}));
  if(!net&&last.joined&&last.at&&data.now-last.at>60000)rememberAbsence(data,last);
  if(body.op==='join'&&data.me.lastLift?.at>last.at)gaveNotice='第 '+data.me.lastLift.id+' 盆已自動提起';
  A.dataset.sync='ok'
 }
 function connectionIssue(error,x){
  A.dataset.sync='paused';A.classList.remove('joining');
  if(error.safe&&net&&x.op!=='join'&&!/存檔|儲存|另一個|重新開啟|核對上次|系統|空間不足/.test(error.message)){
   D.store(proofRoom(),'');alertBox(error.message);return
  }
  open('先保留這座花園','<div id="saveIssue"><p></p>'+btn('rejoin','重新開啟')+'<a href="?welcome">回到首頁</a></div>');
  $('saveIssue').querySelector('p').textContent=error.safe?error.message:'本機暫時無法完成存檔。請先確認剩餘空間，保留原有進度。'
 }
 function keeperAction(a){
  if(a==='options'){D.options();return true}
  if(a!=='protection'||!net)return false;
  D.store(coachSlot()+'.save','1');dismiss();D.recovery();return true
 }
 document.addEventListener('garden-interrupted',()=>{cancelWaterInput();stopVoice()});
