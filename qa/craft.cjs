'use strict';
const assert=require('node:assert/strict'),{run,fail}=require('./garden-path.cjs'),{returningHarness}=require('./market-memory.cjs');
run('craft',()=>({backend:returningHarness({random:Array(50).fill(6)})}),async({p,w,h,g,tap,wait,shot,home,G})=>{
 const start=g.me.cash,owned=g.me.plants.map(p=>p.origin);
 const go=async k=>{await tap('quietMenu');await tap('walkList');await tap('walkGo',k)};
 const dish=()=>g.me.land.find(c=>c.dish)?.dish;
 const id=()=>g.me.land.findIndex(c=>c.dish);
 const mark=async selector=>{const r=await p.locator(selector).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
 const cdp=await p.context().newCDPSession(p);
 async function swipe(path){
  const touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:9,radiusX:4,radiusY:4}]:[]});
  await touch('touchStart',path[0]);for(const pt of path.slice(1)){await touch('touchMove',pt);await p.waitForTimeout(37)}
  await touch('touchEnd');await wait(230)
 }
 await go('dish');await p.locator('.dishPoint').first().waitFor();await shot('bowl');
 const visibleTip=async()=>{
  const tip=await p.locator('.artTip').boundingBox(),tools=await p.locator('.playTray').boundingBox();
  assert(tip&&tools&&(tip.y+tip.height<=tools.y+1||tip.x+tip.width<=tools.x+1),'keep gesture hints out of the toolbar')
 };
 await visibleTip();
 await p.setViewportSize({width:h,height:w});await wait(420);await shot('wide');await visibleTip();
 await p.setViewportSize({width:w,height:h});await wait(400);
 const first=await mark('.dishPoint[data-v="1"]'),second=await mark('.dishPoint[data-v="2"]');
 await swipe([first,{x:first.x-8,y:first.y-20},{x:first.x-9,y:first.y-32}]);await shot('move');
 const moved=await mark('.dishPoint[data-v="1"]');
 assert(moved.y<first.y-5&&Math.abs(moved.x-first.x)>2);
 await tap('dishPick');await shot('pick');await tap('dishChange',3);await tap('artBack');
 await tap('dishAuto');await tap('dishTurn');await tap('dishTint');await tap('artAngle');await shot('side');
 await tap('dishTab','moss');await shot('moss');
 const dot=i=>mark('.fibrePoint[data-v="'+i+'"]');
 await swipe(await Promise.all([0,1,2,3,4].map(dot)));await shot('dab');
 assert(await p.locator('.fibrePoint.covered').count()>=4);
 await tap('fibreKind',2);await tap('fibreMark',8);await tap('fibreKind',3);await tap('fibreMark',8);await tap('artUndo');await tap('fibreMark',8);
 await tap('fibreAll');await shot('mist');await tap('artShot');await p.locator('.picturePrint img').waitFor();await shot('picture');await tap('letterBegin');
 await p.locator('.letterPress[data-font=ready][data-ready]').waitFor({timeout:30000});
 await p.locator('.inkLeaf textarea').fill('三株，半日閒');
 await tap('inkTab',2);await p.locator('[aria-label="署名"]').fill('小禾');await p.locator('[aria-label="印文"]').fill('窗邊小記');
 await wait(200);await shot('inscribe');await tap('inkDone');await shot('card');
 const output=p.waitForEvent('download');await p.locator('.picturePrint a[download]').tap();
 await (await output).saveAs(require('node:path').join(__dirname,'craft-keepsake-'+w+'.png'));
 assert.equal(g.me.cash,start);assert(!dish());await tap('close');
 await tap('artApply');await shot('offer');await tap('artConfirm');
 assert(dish());assert.equal(dish().tone,1);assert.equal(dish().rows.length,3);assert.equal(dish().moss[8],'4');assert.equal(dish().moss[0],'3');
 assert.equal(g.me.cash,start);assert.deepEqual(g.me.plants.map(p=>p.origin),owned);
 assert.deepEqual(G.zone(g.me,id()).map(p=>p.id),dish().rows.map(r=>r[0]));assert(g.me.plants.every(p=>!p.wet));await shot('table');
 const before=structuredClone(dish());await home();assert.deepEqual(dish(),before);await tap('slot',id());await shot('rack');
 await tap('dishEdit','moss,'+id());await tap('fibreKind',0);await tap('fibreMark',0);await tap('artApply');await tap('artConfirm');
 assert.equal(dish().moss[0],'0');assert.equal(dish().moss[8],'4');
 await go('picket');await shot('fences');await tap('fencePick',4);
 await shot('build');await tap('railPeg',0);await tap('railPeg',4);await tap('railTint');await tap('railNext');await tap('railFill');await tap('artAngle');await shot('pickets');await visibleTip();
 await tap('artApply');await shot('price');await tap('railSave');assert.equal(g.me.cash,start-24);
 const q=()=>G.by(g.me,4);assert(q().fence);assert.equal(q().rail,4);await home();assert(q().fence);await shot('yard');
 await go('picket');await tap('fencePick',4);await tap('railTake');await tap('railSave');assert(!q().fence);assert.equal(g.me.cash,start-24);
 await go('picket');await tap('fencePick',4);await tap('railFill');await tap('artApply');await tap('railSave');
 assert(q().fence);assert.equal(g.me.cash,start-24);await tap('slot',id());await tap('dishUnpack');await tap('dishSeparate');
 assert(!dish());assert.deepEqual(g.me.plants.map(p=>p.origin),owned);await home();assert(!dish());
 return {rows:before.rows,moss:before.moss,paid:start-g.me.cash,identity:true}
}).catch(fail);
