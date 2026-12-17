 // Pages render at most twelve real plant thumbnails. Filters belong to their own open panel.
 let browserSerial=0;
 function collection(items,kind,draw){
  const key='plants'+(++browserSerial),per=12,sale=kind==='sale';
  const search=items.length>per||sale&&items.length>5;
  const pageData=rows=>`<div class="collectionItems ${sale?'amounts':'grid'}">${rows.map(draw).join('')}</div>`;
  const result=(page,rows)=>{
   const pages=Math.max(1,Math.ceil(rows.length/per));
   const step=(id,arrow,label,off)=>`<button type="button" data-scan="${id}" aria-label="${label}" ${off?'disabled':''}>${arrow}</button>`;
   const nav=search?`<div class="scanPages">${step('prev','‹','前一頁',!page)}<span>${page+1} / ${pages}　·　${rows.length} 盆</span>${step('next','›','下一頁',page>=pages-1)}</div>`:'';
   return nav+(rows.length?pageData(rows.slice(page*per,(page+1)*per)):'<p class="scanEmpty">沒有符合的盆栽</p>')+(pages>1?nav:'')
  };
  const tabs=sale&&search?`<div class="scanTabs">${['全部','可出售','待照護'].map((label,i)=>`<button type="button" data-group="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}</div>`:'';
  const head=search?`<div class="scanInput"><input type="search" enterkeyhint="search" maxlength="36" aria-label="搜尋盆栽" placeholder="盆號、暱稱或學名"><button type="button" data-scan="find" aria-label="搜尋">🔎</button><button type="button" data-scan="clear" aria-label="清空搜尋">×</button></div>${tabs}`:'';
  queueMicrotask(()=>{
   const root=$(key);if(!root)return;
   let page=0,group=0,list=items;
   const input=root.querySelector('input');
   function update(cmd){
    if(cmd==='clear')input.value='';
    if(cmd==='find'||cmd==='clear'){
     const text=input.value.trim();
     list=items.filter(q=>(!group||!!G.quote(q,now())===(group===1))&&matchesQuery(q,text));
     page=0
    }else page=Math.max(0,Math.min(Math.max(0,Math.ceil(list.length/per)-1),page+(cmd==='next'?1:-1)));
    root.querySelector('.scanResults').innerHTML=result(page,list);
    input.blur();
    const inside=root.closest('.inside');
    if(inside)inside.scrollTop=Math.max(0,inside.scrollTop+root.getBoundingClientRect().top-inside.getBoundingClientRect().top-8);
    portraitList(root)
   }
   if(input){
    input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();update('find')}});
    root.addEventListener('click',e=>{
     const b=e.target.closest('button');if(!b||b.disabled)return;
     if(b.dataset.scan)update(b.dataset.scan);
     if(b.dataset.group){
      group=Number(b.dataset.group);
      for(const t of root.querySelectorAll('[data-group]'))t.setAttribute('aria-pressed',String(t===b));
      update('find')
     }
    })
   }
   portraitList(root)
  });
  return `<div class="plantBrowse" id="${key}" data-collection="${kind}">${head}<div class="scanResults" aria-live="polite">${result(0,items)}</div></div>`
 }
 const plantThumb=p=>`<span class="miniPlant" data-portrait="${p.id}">${p.keepSafe?'🔒':''}</span>`;
 function plantTile(p,a='enter',v=p.id,strainCard=false){
  const name=nickname(p)||G.profile(p).name;
  return `<button type="button" class="choice ${p.slot===-1&&!p.park?'waiting':''}" data-a="${a}" data-v="${v}" aria-label="${tag(p)} ${name}">${plantThumb(p)}<b>#${p.id}</b><span class="txt">${name}</span>${strainCard?`<small>${stars(p)}<br>${strain(p)}</small>`:''}</button>`
 }
 function saleRow(q){
  const hold=saleReservation(q),price=hold?0:G.quote(q,now()),reason=hold||G.saleBlock(q),details=G.grades[G.grade(q)]+' · '+q.size+' 階 · '+ageText(q);
  const title=nickname(q)||G.profile(q).name;
  return `<button class="merch saleRow" data-a="${price?'ask':'enter'}" data-v="${q.id}" aria-label="${tag(q)} ${price?'出售 '+price:reason}">${plantThumb(q)}<span>${title} #${q.id}<small>${details}</small><small>${quotaText(q)}</small>${price?'':`<small class="saleWhy">${reason}</small>`}</span><strong>${price?'🪙 +'+price:'↗'}</strong></button>`
 }