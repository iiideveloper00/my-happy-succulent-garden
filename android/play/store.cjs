'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const policy=require('./policy.json');
const root=path.resolve(__dirname,'../..');
const out=path.join(root,'output','play');
const esc=str=>str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const sections=policy.sections.map(([title,...lines])=>'<section><h3>'+esc(title)+'</h3>'+lines.map(text=>'<p>'+esc(text)+'</p>').join('')+'</section>').join('');
const text=`<article style="text-align:left;overflow-wrap:anywhere;line-height:1.72"><small>${esc(policy.publisher)}　·　${esc(policy.edition)}<br>生效日期　${esc(policy.date)}</small><p>${esc(policy.summary)}</p>${sections}<small>${esc(policy.appId)}</small></article>`;
const privacyJs="function gardenPolicy(){panel('隱私權政策',"+JSON.stringify(text)+"+action('options','回花園偏好'))}";
function website(){
 const title=esc(policy.title),header=esc(policy.publisher);
 return `<!DOCTYPE html><html lang="zh-Hant-TW"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${title}｜${header}</title>
<style>
*{box-sizing:border-box}body{background:#faf7ee;color:#253d36;font:17px/1.85 system-ui,sans-serif;margin:0}main{max-width:42em;padding:2.5em clamp(1em,4vw,2.2em) 4em;margin:auto}header{border-bottom:1px solid #b7c8b7;margin-bottom:1.5em;display:flex;align-items:center;gap:.65em;padding-bottom:.8em;letter-spacing:.08em}h1,h3{font-family:"Noto Serif TC",serif;color:#19473c;line-height:1.5}h1{font-size:clamp(24px,5vw,32px);margin:.8em 0 .3em}h3{margin:1.65em 0 .25em;font-size:1.2em}p{margin:.4em 0 .85em}article>p{border-left:3px solid #aa7643;padding:.3em 1em;margin:1.6em 0;font-size:1.1em}article>small{color:#506a61;font-size:.9em}section:last-of-type{padding-bottom:1em;border-bottom:1px solid #b7c8b7;margin-bottom:1.3em}
</style></head><body><main><header><svg width="38" height="32" viewBox="0 0 58 40" aria-hidden="true"><path d="M28 34Q5 34 1 16Q24 12 28 34M30 34Q53 34 57 16Q34 12 30 34" fill="#638563"/><path d="M29 31Q11 15 29 2Q47 15 29 31" fill="#a56943"/></svg>${header}</header><h1>${title}</h1>${text}</main></body></html>`
}
function release(html,runtime,lite,rules){
 const dest=path.join(out,'assets');
 const generated={'index.html':html,'garden.js':runtime,'care.js':lite,'keeper.js':rules};
 assert(html.includes('隱私權政策')&&html.includes('gardenPolicy')&&!html.includes('/* STORE_'));
 const names=fs.readFileSync(path.join(root,'android/assets.txt'),'utf8').trim().split(/\s+/);
 assert.equal(new Set(names).size,19);
 for(const f of names){
  assert.match(f,/^(?:index\.html|(?:garden|care|keeper)\.js|artwork\/[A-Za-z0-9_-]+\.(?:webp|woff2)|music\/out\/sounds\.json)$/);
  const target=path.join(dest,f);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,generated[f]??fs.readFileSync(path.join(root,f)));
 }
 fs.mkdirSync(path.join(out,'listing'),{recursive:true});
 fs.writeFileSync(path.join(out,'listing','privacy.html'),website()+'\n');
 console.log('Play offline assets ready, including the on-device privacy notice')
}
module.exports={privacyJs,release,website};
