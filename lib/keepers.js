'use strict';
// One room, one active garden per browser. Private credentials and all
// redemption state stay OUTSIDE the player object sent back to the game.
const {createHash,randomBytes,createHmac}=require('node:crypto');
const hash=x=>createHash('sha256').update(x).digest('hex');
const failure=msg=>{throw Object.assign(new Error(msg),{safe:true})};
const requireOK=(ok,msg='這次沒有接回花園，請確認房號和憑證。')=>{if(!ok)failure(msg)};
const period=365*86400000;
const challengeLife=120000;
const recoveryHash=(room,raw)=>hash('garden.recovery.v1:'+room+':'+raw);
const tools=()=>require('@simplewebauthn/server');
function status(db,no,now){
 const rec=db.protection?.[no];
 return {bound:!!rec?.key,rescueUntil:rec?.rescue?.until>now?rec.rescue.until:0}
}
function describe(db,no){
 return (db.room==='PUBLIC'?'我的花園':'好友房 '+db.room)+' · 園主 '+no
}
function credentialsFor(db,member){
 db.protection??={};return db.protection[member.no]??={}
}
function getRoomID(origin){
 const u=new URL(origin);
 requireOK(u.protocol==='https:'&&origin===u.origin);return u.hostname
}
function challenge(db,origin,key,kind,stamp,nonce){
 requireOK(db.keeperSalt&&['bind','return'].includes(kind));
 const bytes=createHmac('sha256',db.keeperSalt).update(JSON.stringify([db.room,origin,key,kind,stamp,nonce])).digest();
 return bytes.toString('base64url')
}
async function begin(db,key,x,origin,now){
 const member=db.members[key],bind=x.kind==='bind';
 if(bind){
  requireOK(member&&x.rev===member.rev,'請重新開啟存檔頁');
  requireOK(!db.protection?.[member.no]?.key,'已綁定通行密鑰');
  db.keeperSalt??=randomBytes(32).toString('hex')
 }else{
  requireOK(x.kind==='return'&&!member,'這個瀏覽器已有本園進度，請用其他瀏覽器接回。');
  requireOK(db.keeperSalt,'這個園區尚未綁定通行密鑰。')
 }
 // The MAC is scoped to the room and the HttpOnly session. Start responses
 // never reveal whether an individual credential belongs to another member.
 const rpID=getRoomID(origin),nonce=randomBytes(24).toString('base64url'),stamp=now;
 const input={rpID,timeout:90000,challenge:Buffer.from(challenge(db,origin,key,x.kind,stamp,nonce),'base64url')};
 let options;
 if(bind){
  const label=describe(db,member.no),handle=randomBytes(32);
  options=await tools().generateRegistrationOptions({...input,rpName:'我的開心多肉園',userName:label,userDisplayName:label,userID:handle,attestationType:'none',authenticatorSelection:{residentKey:'required',requireResidentKey:true,userVerification:'required'}});
  const rec=credentialsFor(db,member);
  rec.wait={nonce,stamp,rev:member.rev,user:handle.toString('base64url')}
 }else options=await tools().generateAuthenticationOptions({...input,userVerification:'required'});
 return {changed:bind,data:{stamp,nonce,options}}
}
function verification(db,key,x,origin,now){
 requireOK(Number.isSafeInteger(x.stamp)&&x.stamp<=now&&now-x.stamp<challengeLife&&typeof x.nonce==='string'&&/^[\w-]{32}$/.test(x.nonce),'通行密鑰確認已過期，請再試一次。');
 const response=JSON.parse(x.proof);
 requireOK(response?.type==='public-key'&&typeof response.id==='string'&&response.id===response.rawId);
 return {response,expectedOrigin:origin,expectedRPID:getRoomID(origin),requireUserVerification:true,
  expectedChallenge:challenge(db,origin,key,x.op==='bindKey'?'bind':'return',x.stamp,x.nonce)}
}
async function bindKey(db,key,x,origin,now){
 const member=db.members[key],rec=db.protection?.[member?.no];
 requireOK(member&&rec?.wait&&rec.wait.rev===member.rev&&member.rev===x.rev&&rec.wait.nonce===x.nonce&&rec.wait.stamp===x.stamp&&!rec.key,'這次綁定已失效，請重新開啟存檔頁。');
 try{
  const verified=await tools().verifyRegistrationResponse(verification(db,key,x,origin,now));
  requireOK(verified.verified);
  const {credential}=verified.registrationInfo;
  requireOK(!Object.values(db.protection).some(a=>a.key?.id===credential.id));
  rec.key={user:rec.wait.user,id:credential.id,publicKey:Buffer.from(credential.publicKey).toString('base64url'),counter:credential.counter,since:now,last:now};
  delete rec.wait
 }catch{failure('通行密鑰沒有通過驗證，花園未改動。')}
}
async function lookupKey(db,key,x,origin,now){
 try{
  const input=verification(db,key,x,origin,now);
  const entry=Object.entries(db.protection||{}).find(([,rec])=>rec.key?.id===input.response.id);
  requireOK(entry);
  const [no,rec]=entry,saved=rec.key;
  requireOK(saved.last<x.stamp&&input.response.response.userHandle===saved.user);
  const verified=await tools().verifyAuthenticationResponse({...input,credential:{id:saved.id,publicKey:new Uint8Array(Buffer.from(saved.publicKey,'base64url')),counter:saved.counter}});
  requireOK(verified.verified);
  saved.counter=verified.authenticationInfo.newCounter;saved.last=now;
  return +no
 }catch{failure('找不到這個園區的通行密鑰，或已逾時。')}
}
async function recover(db,key,x,origin,now){
 // Moving a garden must never merge two balances, silently displace a
 // current player, or mint a new starter pot on either side.
 requireOK(!db.members[key],'這個瀏覽器已有本園進度，請用其他瀏覽器接回。');
 const code=x.op==='recover';
 let no;
 if(code){
  requireOK(typeof x.code==='string'&&/^[A-F0-9]{40}$/.test(x.code));
  const digest=recoveryHash(db.room,x.code);
  no=Number(Object.entries(db.protection||{}).find(([,rec])=>rec.rescue?.digest===digest&&rec.rescue.until>now)?.[0]);
  requireOK(no,'救援碼有誤、已使用或已到期。')
 }else no=await lookupKey(db,key,x,origin,now);
 const entry=Object.entries(db.members).find(([,m])=>m.no===no);
 requireOK(entry);
 const [old,member]=entry,rec=credentialsFor(db,member);
 if(code){delete rec.rescue;delete rec.key}
 delete rec.wait;
 (db.retiredSessions??={})[old]=true;delete db.retiredSessions[key];
 db.members[key]=member;delete db.members[old];
 member.rev++;
 return member
}
async function manage(db,key,x,origin,now){
 const member=db.members[key];
 requireOK(member&&member.rev===x.rev,'請先更新進度');
 const rec=credentialsFor(db,member);
 if(x.op==='issueCode'){
  // Only the new code goes to the caller, once the versioned write succeeds.
  const raw=randomBytes(20).toString('hex').toUpperCase();
  rec.rescue={digest:recoveryHash(db.room,raw),until:now+period};
  return {rescueCode:'SG1-'+db.room+'-'+raw.match(/.{5}/g).join('-')}
 }
 if(x.op==='bindKey')await bindKey(db,key,x,origin,now);
 else if(x.op==='revokeCode')delete rec.rescue;
 else if(x.op==='unbindKey'){delete rec.wait;delete rec.key}
 else failure('無法辨識存檔操作');
 return {}
}
module.exports={status,begin,recover,manage};
