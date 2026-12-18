const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const notices=read('music/Walzer.THIRD_PARTY_NOTICES.txt').replace(/\r/g,'');
const cc0=notices.slice(notices.indexOf('Creative Commons Legal Code'),notices.indexOf('IMPORTED AUDIO — VCSL'));
const samples=notices.split(/\n{2,}/).filter(p=>/^(grand|harp|marimba)-[^\n]+\.flac/m.test(p)).join('\n\n');
if(!cc0.includes('CC0 1.0')||!['grand','harp','marimba'].every(k=>samples.includes(k+'-')))throw Error('Walzer sound notices not found');
const credits=[read('music/Walzer.LICENSE.txt'),'Rendered music · piano, harp and marimba · Versilian Community Sample Library',cc0,samples,'Mandarin cues generated with Kokoro-82M-v1.1-zh (Apache 2.0) via sherpa-onnx; model and runtime are not bundled. https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh'].join('\n\n').replaceAll('*/','* /').replaceAll('</','< /');
// Keep the entry usable before Three.js, room data or audio are requested.
const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('base64');
const version=s=>require('node:crypto').createHash('sha256').update(s).digest('hex').slice(0,16);
const gallery=Object.fromEntries(['veranda','bower','timber'].map(key=>[key,'artwork/'+key+'.webp']));
const audio=fs.readFileSync(path.join(__dirname,'music/out/sounds.json')),sound=JSON.parse(audio);
const manifest={names:Object.keys(sound.clips),prompts:sound.prompts,url:'music/out/sounds.json?v='+version(audio),integrity:'sha256-'+sha(audio)};
const typeface='artwork/NotoSerifTC-600-ui.woff2';
const code='/* '+credits+'\n'+read('artwork/NotoSerifTC-OFL.txt')+' */\nconst AtelierArt='+JSON.stringify(gallery)+';\nconst IslandClips='+JSON.stringify(manifest)+';\n' + ['model','vault','individual','geometry','ceramics','botany','blossom','world','terrace','island-weather','clinic-shapes','visitors','waterworks','earthenware','view','icons','wharf','voice','porch','entrance','journey','village','light','ui'].map(name=>read('src/'+name+'.js').replace('/* WEATHER_PLAY */',()=>read('src/weather-play.js')+'\n'+read('src/cluster.js')+'\n'+read('src/patrol.js')+'\n'+read('src/mutation.js')+'\n'+read('src/cuts.js')+'\n'+read('src/clinic.js')+'\n'+read('src/propagation.js')+'\n'+read('src/collection.js')+'\n'+read('src/surgery.js')+'\n'+read('src/visit-play.js')+'\n'+read('src/passport.js')+'\n'+read('src/register.js')+'\n'+read('src/post.js')+'\n'+read('src/market.js')+'\n'+read('src/quiet.js')+'\n'+read('src/watering.js')+'\n'+read('src/keeper-ui.js')+'\n'+read('src/stories.js')+'\n'+read('src/basket.js')+'\n'+read('src/buds.js')+'\n'+read('src/clockshop.js')+'\n'+read('src/leisure.js')+'\n'+read('src/prints.js')+'\n'+read('src/craft.js')+'\n'+read('src/lettering.js'))).join('\n');
const css=read('src/style.css')+'\n'+read('src/polish.css')+'\n'+read('src/weather.css')+'\n'+read('src/patrol.css')+'\n'+read('src/mutation.css')+'\n'+read('src/cuts.css')+'\n'+read('src/clinic.css')+'\n'+read('src/propagation.css')+'\n'+read('src/collection.css')+'\n'+read('src/surgery.css')+'\n'+read('src/visitors.css')+'\n'+read('src/entrance.css')+'\n'+read('src/village.css')+'\n'+read('src/passport.css')+'\n'+read('src/register.css')+'\n'+read('src/post.css')+'\n'+read('src/market.css')+'\n'+read('src/quiet.css')+'\n'+read('src/wharf.css').replace('font-subset.woff2',()=>typeface)+'\n'+read('src/watering.css')+'\n'+read('src/spring.css')+'\n'+read('src/basket.css')+'\n'+read('src/buds.css')+'\n'+read('src/clockshop.css')+'\n'+read('src/leisure.css')+'\n'+read('src/craft.css')+'\n'+read('src/lettering.css')+'\n'+read('src/solo.css');
const runtime=('/* '+read('vendor/three.LICENSE.txt')+' */\n'+read('vendor/three.min.js')+
 '\n;{ const s=document.createElement("style");s.textContent='+JSON.stringify(css)+';document.head.appendChild(s) }\n'+code).replace(/\r\n?/g,'\n');
const preview=process.argv.includes('--preview'),asset=preview?'qa/candidate.js':'garden.js',lightAsset=preview?'qa/candidate-lite.js':'care.js';
const lite=('/* '+credits+' */\nconst IslandClips='+JSON.stringify(manifest)+';\n'+
 '{ const style=document.createElement("style"); style.textContent='+JSON.stringify(read('src/light.css'))+';document.head.appendChild(style) }\n'+
 ['model','vault','voice','journey','light'].map(k=>read('src/'+k+'.js')).join('\n')).replace(/\r\n?/g,'\n');
const book=preview?'qa/candidate-keeper.js':'keeper.js';
const wrap=f=>'(()=>{const module={exports:{}};\n'+read(f)+'\nreturn module.exports})()';
const rules=('(()=>{"use strict";\n'+read('src/model.js')+'\nconst notebook='+wrap('lib/notebook.js')+';\nconst {createKeeper}='+wrap('lib/solo.js')+';\n'+
 read('src/solo-rulebook.js').replace('/* WEB_STORAGE */',()=>read('src/solo-storage.js'))+'\n})();').replace(/\r\n?/g,'\n');
const storeBuild=process.argv.includes('--play')?require('./android/play/store.cjs'):null;
if(preview&&storeBuild)throw Error('Use only one build target');
const boot=read('src/foyer.js')
 .replace('/* STORE_POLICY */',()=>storeBuild?storeBuild.privacyJs:'')
 .replace('/* STORE_LINK */',()=>storeBuild?"action('privacy','隱私權政策')+":'')
 .replace('/* STORE_ACTION */',()=>storeBuild?"else if(a==='privacy')gardenPolicy();":'')
 .replace('/* SOLO_ENTRY */',()=>read('src/solo-entry.js')).replace('/* KEEPER_URL */',book+'?v='+version(rules)).replace('/* KEEPER_SRI */','sha256-'+sha(rules)).replace('/* COFFEE */',()=>read('src/coffee.js')).replace('/* BUNDLE_URL */',asset+'?v='+version(runtime)).replace('/* BUNDLE_SRI */','sha256-'+sha(runtime)).replace('/* LITE_URL */',lightAsset+'?v='+version(lite)).replace('/* LITE_SRI */','sha256-'+sha(lite)).replace(/\r\n?/g,'\n');
const source=read('src/page.html').replace('/* FOYER */',()=>read('src/foyer.css')).replace('/* BOOT */',()=>boot).replace(/\r\n?/g,'\n');
const hashes=[...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,script])=>"'sha256-"+sha(script)+"'");
if(hashes.length!==1||!source.includes("sha256-"+sha(runtime)))throw Error('Invalid entry script');
if(!source.includes("sha256-"+sha(lite))||lite.includes('WebGLRenderer'))throw Error('Invalid lightweight client');
hashes.push("'sha256-"+sha(rules)+"'","'sha256-"+sha(runtime)+"'","'sha256-"+sha(lite)+"'");
const policy="default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'self'; script-src "+hashes.join(' ')+"; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:";
const html=source.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="referrer" content="same-origin">');
if(storeBuild){storeBuild.release(html,runtime,lite,rules);return}
const output=process.argv.includes('--preview')?'qa/candidate.html':'index.html';
fs.writeFileSync(path.join(__dirname,book),rules);
fs.writeFileSync(path.join(__dirname,asset),runtime);
fs.writeFileSync(path.join(__dirname,lightAsset),lite);
fs.writeFileSync(path.join(__dirname,output),html);
console.log(output,Buffer.byteLength(html),asset,Buffer.byteLength(runtime),lightAsset,Buffer.byteLength(lite));

if(!preview){
 const files=read('android/assets.txt').trim().split(/\s+/);
 const digests=Object.fromEntries(files.map(file=>{
  if(!/^[\w.-]+(?:\/[\w.-]+)*$/.test(file)||file.includes('..'))throw Error('Unexpected static path');
  return [file,sha(fs.readFileSync(path.join(__dirname,file)))]
 }));
 const template=read('src/solo-worker.js').replace(/\r/g,'');
 const release={digests,build:version(template+JSON.stringify(digests))};
 fs.writeFileSync(path.join(__dirname,'sw.js'),template.replace('/* RELEASE */null',()=>JSON.stringify(release)))
}
