'use strict';
const assert=require('node:assert/strict'),{run,fail}=require('./garden-path.cjs'),{returningHarness}=require('./market-memory.cjs');
run('ideas',()=>({backend:returningHarness({random:Array(50).fill(6)})}),async({p,g,G,tap,wait,home,shot})=>{
 const me=g.me,cash=me.cash;
 const panel=async()=>{await tap('quietMenu');await tap('walkList');await p.locator('.walkCards').waitFor()};
 const step=()=>p.locator('.grassBar [data-a=tug]');
 await shot('begin');
 if(await p.locator('[data-a=skipGuide]').count()){await tap('skipGuide');await home()}
 await p.locator('.dayPrompt').waitFor();await shot('card');await tap('walkHide');await home();
 assert.equal(await p.locator('.dayPrompt').count(),0);
 await panel();await shot('list');await tap('walkToggle');
 await p.locator('.dayPrompt').waitFor();await tap('walkList');await tap('walkGo','grass');await step().waitFor();
 await shot('grass');assert.equal(g.me.handBed.pot.grass.length,5);
 const first=g.me.handBed.pot.grass.find(i=>G.grassHard(g.me.handBed.pot,i));
 await tap('tug',first);assert.equal(g.me.handBed.pot.grass.length,5);assert.deepEqual(g.me.handBed.pot.loosened,[first]);
 await tap('tug',first);assert.equal(g.me.handBed.pot.grass.length,4);
 await tap('abortPart');await home();await panel();await shot('resume');await tap('walkGo','grass');assert.equal(g.me.handBed.pot.pulled,1);
 for(let i=0;i<6&&g.me.handBed.pot;i++){await step().tap();await wait(280)}
 assert(!g.me.handBed.pot);assert.equal(g.me.cash,cash+G.shiftPay);await wait(870);await shot('earned');
 await tap('abortPart');await home();await panel();assert(await p.locator('#modal [data-v=grass]').isDisabled());
 assert.equal(g.me.cash,cash+G.shiftPay);
 await tap('close');await tap('slot',6);assert.equal(await p.locator('.dayPrompt:visible').count(),0);
 await tap('quietMenu');await tap('act','water');await tap('home');await panel();await shot('pending');
 assert.match(await p.locator('.walkTime').innerText(),/生長|回乾/);
 await tap('walkNext');await p.locator('#remain').waitFor();await tap('home');
 await panel();await tap('walkGo','photo');await tap('pictureArea',6);await tap('pictureStill');await p.locator('.picturePrint img').waitFor();await shot('photo');await tap('printSave');await p.locator('button[data-a=printSave]:disabled').waitFor();await tap('walkAlbum');
 await p.locator('.printIndex img[src]').waitFor();await shot('print');await home();await panel();await tap('walkAlbum');await p.locator('.printIndex img[src]').waitFor();
 await tap('printOpen');await tap('printDiscard');await tap('printOpen');await tap('printDiscard');await tap('printRemove');await p.locator('.noPhoto').waitFor();
 return {weeds:5,pay:g.me.cash-cash,day:g.me.handBed.day}
}).catch(fail);
