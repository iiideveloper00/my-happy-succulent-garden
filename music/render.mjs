// Run from garden via node music/render.mjs. All outputs stay in this project.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const here=import.meta.dirname,cwd=path.resolve(here,'../../../../GameMusic/Walzer'),out=path.join(here,'out');
if(process.argv[2]!=='--worker'){
 execFileSync(process.execPath,['--import','tsx',import.meta.filename,'--worker'],{cwd,windowsHide:true,stdio:'inherit'});
 process.exit(0)
}
const {evaluate,compileProgram,validateScore}=await import('../../../../GameMusic/Walzer/dist-lib/index.js');
const {compileSong,nodePrepared,missingText,unverifiedText}=await import('../../../../GameMusic/Walzer/scripts/program.ts');
const {renderWasmScore}=await import('../../../../GameMusic/Walzer/src/backends/wasm-runtime.ts');
const {wavBytes}=await import('../../../../GameMusic/Walzer/src/backends/assets.ts');
const module=await WebAssembly.compile(fs.readFileSync('public/engine/music-engine.wasm'));
const sha=data=>createHash('sha256').update(data).digest('hex');
fs.mkdirSync(out,{recursive:true});
for(const file of fs.readdirSync(here).filter(f=>f.endsWith('.music.js'))){
 const name=file.slice(0,-9),code=fs.readFileSync(path.join(here,file),'utf8');
 const program=evaluate(code),{score,warnings}=compileProgram(program);
 const compiled=await compileSong(code,{fetch:false}),prepared=await nodePrepared(compiled,{fetch:false});
 const errors=[...program.warnings,...warnings,...validateScore(score),...compiled.warnings,...missingText(prepared,compiled,false),unverifiedText(prepared)].filter(Boolean);
 if(errors.length)throw Error(JSON.stringify(errors));
 const tracks=score.tracks.map((t,i)=>({name:t.name,events:score.events.filter(e=>e.track===i).length}));
 const loop=score.loop!==false;
 const channels=await renderWasmScore(new TextEncoder().encode(JSON.stringify(prepared.score)),module,{samples:prepared.samples,intensity:.7,loops:loop?2:1,tail:loop?0:score.tail||.7});
 const wav=Buffer.from(wavBytes(channels,48000)),frames=(wav.length-44)/4,keep=loop?Math.round(frames/2):frames;
 if(loop&&Math.abs(keep-score.seconds*48000)>1)throw Error('duration');
 const data=Buffer.concat([wav.subarray(0,44),wav.subarray(wav.length-keep*4)]);
 data.writeUInt32LE(data.length-8,4);data.writeUInt32LE(data.length-44,40);
 const pcm=new Int16Array(data.buffer,data.byteOffset+44,keep*2);
 let peak=0,power=0,step=0;
 for(let i=0;i<pcm.length;i++){const a=pcm[i];peak=Math.max(peak,Math.abs(a));power+=a*a;if(i>=2)step=Math.max(step,Math.abs(a-pcm[i-2]))}
 if(peak>=32767||peak<20)throw Error('clipping or silence');
 const seam=loop?Math.max(Math.abs(pcm[0]-pcm.at(-2)),Math.abs(pcm[1]-pcm.at(-1))):null;
 if(loop&&seam>Math.max(90,step))throw Error('wrap');
 const db=x=>+(20*Math.log10(x/32768)).toFixed(2),dest=path.join(out,name);
 fs.writeFileSync(dest+'.wav',data);
 const info={name,title:score.title,bpm:score.bpm,bars:score.bars,loop,duration:keep/48000,peakDB:db(peak),rmsDB:db(Math.sqrt(power/pcm.length)),seam,step,tracks,source:sha(code),wav:sha(data)};
 fs.writeFileSync(dest+'.json',JSON.stringify(info,null,2)+'\n');
 console.log(info);
}
