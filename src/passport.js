 // One comparison per visible row, with identical light, camera, and reference pot.
 function registryChip(q){
  return `<button class="leafSeal" data-a="passport" data-v="${q.id}">${I('zoom')}<span>個體收藏卡<small>${G.hallmark(q)}</small></span><b>同種比較 ›</b></button>`
 }
 function passport(id,other=0,angle=0){
  const q=G.by(s,+id);if(!q)return;
  observeForPost('look',q.id);
  const siblings=s.plants.filter(p=>p.id!==q.id&&G.species(p)===G.species(q));
  const index=Math.max(0,siblings.findIndex(x=>x.id===other));
  const r=siblings[index],item=p=>{
   const ref=angle===0?p:{...p,paint:3,style:0};
   const traits=G.highlights(p);
   const group=G.special(p)?['寬幅','量感','色調','光澤']:['葉寬','厚度','色調','光澤'];
   return `<section class="sealPlant">
    <button data-a="enter" data-v="${p.id}" aria-label="看 ${tag(p)}"><img src="${view.portrait(ref,angle===2)}" alt=""><strong>#${p.id}　${p.heads} 頭</strong></button>
    ${nickname(p)?'<strong class="petName">'+nickname(p)+'</strong>':''}<code>${G.hallmark(p)}</code><p>第 ${p.size} 階 · ${strain(p)}</p>
    ${traits.map((v,i)=>`<div><small>${group[i]}</small><b>${v}</b></div>`).join('')}
   </section>`
  };
  const next=i=>[id,siblings.length?siblings[(i+siblings.length)%siblings.length].id:0,angle].join(',');
  open(G.profile(q).name+' · 個體收藏卡',`<div class="sealBoard">
   <div class="sealTools">${['原盆','同盆色','俯視'].map((name,i)=>`<button class="sealAngle" data-a="showSeals" data-v="${id},${r?.id||0},${i}" aria-pressed="${i===angle}">${name}</button>`).join('')}</div>
   <div class="sealPhoto">${item(q)}${r?item(r):''}</div>
   ${siblings.length>1?`<nav class="sealTools">${b('showSeals','left','上一株','',next(index-1))}<strong>${index+1} / ${siblings.length}</strong>${b('showSeals','right','下一株','',next(index+1))}</nav>`:''}
   <p>${r?'點照片可單獨看這株。':'收集同種第二盆，就能並排對照。'}切下來的頂芽保留原株葉紋。分到新盆才有自己的編號。外觀描述是遊戲設定。</p>
   ${namePlate(q,'passport')}${historyChip(q,'passport')}${current()?.id===q.id&&q.phase==='idle'?btn('exhibit','🔍 轉動賞株',q.id):btn('enter','🪴 看這一盆',q.id)}
   </div>`)
 }