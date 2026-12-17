'use strict';
const assert=require('node:assert/strict'),{returningHarness}=require('./market-memory.cjs'),{run,fail}=require('./garden-path.cjs');
run('drops',()=>({backend:returningHarness({random:Array(100).fill(6)})}),async({p,g,tap,wait,shot,home,G})=>{
 const cash=g.me.cash,mom=()=>G.by(g.me,2);
 await tap('shop');await tap('shop','supplies');await tap('sunShop');
 await tap('sunQty',Math.floor(cash/5));
 await shot('max');assert.match(await p.locator('.sunCount output').innerText(),new RegExp(Math.floor(cash/5)+' 顆'));
 await tap('close');assert.equal(g.me.cash,cash);
 await tap('shop');await tap('shop','supplies');await tap('sunShop');await tap('sunQty',2);await tap('sunBuy',2);
 assert.equal(G.sunStock(g.me),2);assert.equal(g.me.cash,cash-10);
 await tap('close');await home();assert.equal(G.sunStock(g.me),2);
 await tap('quick',2);
 for(let i=0;i<6;i++){await tap('cyclePart',1);await tap('togglePart')}
 await tap('commitPart');assert.equal(mom().phase,'dry');
 await shot('timer');await tap('sunAsk',2);await shot('choice');await tap('close');assert.equal(G.sunStock(g.me),2);
 await tap('sunAsk',2);await tap('sunUse',0);
 assert.equal(mom().phase,'tray');assert.equal(G.sunStock(g.me),1);assert.equal(await p.locator('.sunClock').count(),0);
 await tap('act','tray');await tap('sunAsk');await tap('sunUse');assert.equal(mom().phase,'rooted');assert.equal(G.sunStock(g.me),0);
 await tap('sunAsk');await shot('direct');g.drop('useSun');await tap('sunUse');
 await p.locator('#saveIssue').waitFor();await shot('lost');assert.equal(g.me.cash,cash-15);
 await tap('rejoin');await wait(600);
 assert.equal(mom().phase,'bud');assert.equal(g.me.cash,cash-15);assert.deepEqual(mom().trayIds,[2,5]);assert.deepEqual(mom().slip.rootOnly,[4]);
 assert.equal(g.calls.filter(o=>o.op==='useSun').length,3);
 await home();await tap('slot',6);await shot('ready');await tap('act','pot');assert.equal(g.me.plants.length,7);
 return {time:g.now,used:3,cashBefore:cash,cashAfter:g.me.cash,offspring:mom().offspring.length}
}).catch(fail);
