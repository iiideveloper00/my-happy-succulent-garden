const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const url=require('node:url');
let chromium;
try{({chromium}=require('playwright'))}catch{
  ({chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')));
}
const file=url.pathToFileURL(path.resolve(__dirname,'..','index.html')).href;
const launch=async()=>{
 const browser=await chromium.launch({
   executablePath:process.env.CHROME_PATH||(process.platform==='win32'&&fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
   headless:true,args:['--disable-background-networking','--no-first-run']
 });
 // Optional allowance for loading a document on a shared workstation. Leave
 // taps, gestures, assertions, and the game's clocks untouched.
 if(process.env.GARDEN_QA_NAV_WAIT==='1'){
  browser.on('context',ctx=>ctx.on('page',p=>{
   p.setDefaultNavigationTimeout(35000);
   let start;
   p.on('request',r=>{
    if(r.isNavigationRequest()&&r.frame()===p.mainFrame())start=performance.now();
   });
   p.on('load',()=>{
    if(start!==undefined)console.log('QA navigation ms',Math.round(performance.now()-start));
    start=undefined
   })
  }))
 }
 return browser
};
async function snap(page,name,fullPage=true){
 await page.screenshot({path:path.resolve(__dirname,name+'.png'), fullPage});
}
module.exports={launch,file,snap};
if(require.main===module)(async()=>{
 const browser=await launch();
 try{
 for(const [width,height] of [[390,844],[320,640],[1280,800]]){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:width<768,hasTouch:width<768});
   p.on('pageerror',e=>console.error(e));await p.goto(file);
   console.log(width,await p.locator('body').innerText());
   await snap(p,'start-'+width);await p.close();
 }
 }finally{await browser.close()}
})();
