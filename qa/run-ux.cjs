'use strict';
// Run serially so the tests measure the product rather than competition
// between renderer processes. No browser may write to the public API.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const all=["first-minute","basket","shelf-flow","online-garden","failure-paths","recovery-browser","care-loop","walk-plants","friends-sale","leaf-line","lesson-cluster","lesson-clinic","resolution-matrix","sound-feedback","water-circuit","leaf-buds","sun-drops","idle-guide","craft","lettered","print-safety","first-photo","photo-journey","photo-layout","cover","reaction","coffee"];
const site=process.argv.includes('--site');
const sections=process.argv.slice(2).filter(k=>!k.startsWith('--'));
const results=[];
for(const k of sections.length?sections:all){
 if(!all.includes(k))throw Error('Unknown test '+k);
 const flags=site&&k!=='recovery-browser'?['--site']:[];
 const script=k==='leaf-buds'?'leaf-line':k;
 if(k==='leaf-buds')flags.push('--buds');
 const t=Date.now();
 const r=spawnSync(process.execPath,[path.join(__dirname,script+'.cjs'),...flags],{
  cwd:path.dirname(__dirname),stdio:'inherit',env:{...process.env,GARDEN_QA_JOBS:'1'}
 });
 const result={test:k,passed:r.status===0,seconds:Math.round((Date.now()-t)/100)/10};
 results.push(result);console.log('UX',JSON.stringify(result));
 if(!result.passed)process.exitCode=1
}
console.log(results.filter(r=>r.passed).length+'/'+results.length+' UX checks passed');
