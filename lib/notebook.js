'use strict';
// Dates are observation timestamps on the room clock. We don't infer dates
// for missing history, or treat a new pot number as a new genetic identity.
function checkpoint(p){
 return {size:p.size,heads:p.heads,leaves:p.flush||0,phase:p.phase,cycle:p.cycles,wet:p.wet,flower:p.bloom||'',rot:!!p.rot,exam:p.exam?.phase||'',kids:p.offspring?.length||0,placed:!p.inTray,form:p.morph||'',blush:p.blush||0,rooted:p.loose?.filter(r=>r.step==='roots').length||0}
}
function snapshot(G,me){return new Map(me.plants.map(p=>[G.accession(p),checkpoint(p)]))}
function record(G,me,before,x,at){
 for(const p of me.plants){
  const prev=before.get(G.accession(p)),now=checkpoint(p),action=x.op==='act'&&p.id===x.id?x.action:'';
  let line='';
  if(!prev)line=p.parent?'從母株分盆':x.op==='take'||p.reason==='玩家交易'?'來到新花園':'新盆入園';
  else if(!prev.placed&&now.placed)line='安置在花架上';
  else if(prev.kids<now.kids)line='分出 '+(now.kids-prev.kids)+' 盆小苗';
  else if(prev.rooted<now.rooted)line='葉基冒出新根';
  else if(prev.phase!==now.phase)line=({dry:'開始照顧傷口',root:'放上育苗盤',rooted:'看見新根',bud:'新芽準備上盆',stump:'母樁等待側芽',shoot:'冒出側芽',splitroot:'分株等發根',splitready:'側芽可以上盆',choice:'側芽展開'})[now.phase]||'育苗進度更新';
  else if(prev.flower!==now.flower&&now.flower)line=({bud:'長出花苞',open:'花朵開了',faded:'花謝了',trimmed:'摘下花梗'})[now.flower]||'花期變化';
  else if(!prev.rot&&now.rot)line='根部出現警訊';
  else if(prev.exam==='recheck'&&!now.exam)line='完成複查';
  else if(prev.exam!=='watch'&&now.exam==='watch')line='整理後隔離觀察';
  else if(prev.form!==now.form&&now.form)line='株形有新變化';
  else if(prev.heads<now.heads)line='新側芽加入';
  else if(prev.leaves<now.leaves)line='新葉展開';
  else if(prev.size<now.size)line='長大了一階';
  else if(prev.cycle<now.cycle)line='完成一次生長';
  else if(action==='repot')line='換了大一號的新盆';
  else if(action==='drain')line='排掉積水';
  else if(prev.wet!==2&&now.wet===2)line='發現托盤積水';
  else if(action==='water'||action.startsWith('irrigate:')&&p.dipAt==null)line='補水照護';
  else if(x.op==='rename'&&x.id===p.id&&p.given)line='有了自己的名字';
  else if(prev.blush!==now.blush)line='葉色改變';
  if(!line)continue;
  const log=(p.gardenDiary??=[]);
  if(log.at(-1)?.text===line&&log.at(-1)?.day===G.ageDays(p,at))continue;
  log.push({at,day:G.ageDays(p,at),text:line,heads:p.heads,size:p.size});
  if(log.length>18)log.splice(1,1)
 }
}
function family(G,db,me,seed){
 const held=e=>e&&(e.first===me.no||e.owner===me.no||e.moves.some(m=>m.to===me.no));
 if(!held(seed))return null;
 const detail=e=>({seal:e.u,sp:e.sp,birth:e.since,source:e.source,owner:e.owner,transfers:e.unknownTransfers?null:e.used,held:e.owner===me.no?e.pot:0});
 const seen=new Set([seed.u]),ancestors=[];
 let node=seed,missing=false;
 while(node.ancestor){
  const parent=db.registry[node.ancestor];
  if(!held(parent)||seen.has(parent.u)||ancestors.length>=32){missing=true;break}
  ancestors.push(detail(parent));seen.add(parent.u);node=parent
 }
 const children=Object.values(db.registry).filter(e=>e.ancestor===seed.u&&held(e));
 return {plant:detail(seed),ancestors,children:children.slice(-30).reverse().map(detail),count:children.length,generation:missing||node.legacy?null:ancestors.length+1}
}
module.exports={snapshot,record,family};
