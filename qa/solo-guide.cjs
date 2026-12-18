'use strict';
// Produce both layouts from the same verified, real screenshots. No network requests.
const {launch}=require('./browser.cjs');
const qr=require('../vendor/qrcode.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),target=path.join(root,'output/pdf','我的開心多肉園入園指南');
const data=(type,f)=>'data:'+type+';base64,'+fs.readFileSync(path.join(root,f)).toString('base64');
const live='https://yaya-succulent-island-test-1214.vercel.app/?welcome';
const q=qr(0,'M');q.addData(live);q.make();
const leaf='<svg viewBox="0 0 58 40" width="38" height="26" aria-hidden="true"><path d="M28 34Q5 34 1 16Q24 12 28 34M30 34Q53 34 57 16Q34 12 30 34" fill="#638563"/><path d="M29 31Q11 15 29 2Q47 15 29 31" fill="#a56943"/></svg>';
const pages=[
 ['初次入園','先替小苗找個位置','點首頁的盆栽，拖小苗到木桌上，或點一下空位。','home','after','點盆栽進園','點植株，進工作室',
  '我的花園用 10 倍時鐘。開園只送一株隨機幼苗，點名字可以替它取名。想先學繁殖，回首頁選「新手村」，用 100 倍時鐘體驗，進度分開保存。',
  '遊戲免費。Android 版安裝後就能離線玩。'],
 ['買多肉','一次買好，整排上架','從右上角進「商店」，選「買多肉」和品種。','max','bought','同一架 → MAX','買 5 盆・放上架',
  '這裡有 150 枚金幣。普通七福神每盆 25 枚，開新架要 20 枚。按 MAX 會預留開架費，這次可買 5 盆，擺好後還剩 5 枚。',
  '已經買了？點「花房 → 一起擺上架」就能一次搬好。'],
 ['一輪照護','看盆土，決定澆多少','點一盆，再按「澆水」。按住細嘴壺出水，放開就停。','topped','sun','水量適中，等它回乾','只加速這一段',
  '先看水量和提示。表土微濕還能補水，顯示適量就讓它慢慢回乾。想早點看結果，可用 5 枚金幣買一顆加速器，這次用完正好剩 0 枚。',
  '加速不保證成功。這裡的水量和時間都是遊戲設定。'],
 ['批發回收','手上沒金幣，還能做什麼？','從「商店 → 賣回」點「做任務」，或挑一盆出售。','bill','sold','核對盆號和售後餘額','回收完成，餘額 20',
  '照顧完一輪後，點「可出售」。普通每盆收 20 枚、稀有 40 枚、罕見 160 枚。這次賣出七福神 #3，從 0 回到 20 枚。可在「回收紀錄」查明細。',
  '至少留一盆。售出的植株拿不回來，造型盆會退回。'],
 ['取葉與砍頭','先看看這一刀會留下什麼','盆牌有剪刀時，點它選切線。兩指張開可放大。','@320-cut-before','@320-cut-after','預覽兩段的葉數','分開看母樁和頂芽',
  '預覽還能改。這盆七福神切在莖高中段，母樁留 6 葉，上段有 42 葉。按「照線剪」才會切開。兩邊的切口都要留意，長出側芽後可分盆或留群生。',
  '看見葉片圖示，可多選取葉。乾葉或葉基不全就別送苗盤。'],
 ['我的存檔','換手機，先把花園帶上','在首頁左上角點「我的存檔 → 匯出加密備份」。','vault','@390-offline-ok','Android 版存檔','網頁版離線狀態',
  '把檔案和只顯示一次的換機碼分開保管。在同一平台的新裝置，先點「我的存檔」再接回花園。若已開園，就不能覆蓋或合併。相片請另外下載。',
  '網頁版等「已備妥離線遊戲」再斷網。清除資料前先備份。']
];
function photo(key,caption){
 const f=key.startsWith('@')?'site-'+key.slice(1):'pilot-'+key+'320';
 return `<figure><img alt="${caption}" src="${data('image/png','evidence/solo-'+f+'.png')}"><figcaption>${caption}</figcaption></figure>`
}
const page=([label,title,intro,left,right,a,b,body,note],i)=>`
<section>
 <header>${leaf}<span>我的開心多肉園</span><small>${label}　／　0${i+1}</small></header>
 <h1>${title}</h1>
 <p class="intro">${intro}</p>
 <div class="pair">${photo(left,a)}${photo(right,b)}</div>
 <p class="copy">${body}</p>
 <p class="note">${note}</p>
 <footer><div><a href="${live}">打開網頁版花園　↗</a><div>單機版　·　2026.12　·　${i===4?'網頁':i===5?'Android 與網頁':'Android'}操作畫面</div></div>
  <a class="qr" href="${live}" aria-label="花園入口">${q.createSvgTag(4,16)}</a></footer>
</section>`;
const html=`<!DOCTYPE html><html lang="zh-Hant-TW"><meta charset="UTF-8"><meta name="viewport" content="width=500">
<title>我的開心多肉園｜單機入園指南</title>
<style>
@font-face{font-family:Petal;src:url(${data('font/woff2','artwork/NotoSerifTC-600-v37.woff2')}) format('woff2');font-weight:600}
@page{size:500px 850px;margin:0}
*{box-sizing:border-box}
body{margin:0;color:#1b4238;font:18px/1.57 "Microsoft JhengHei",sans-serif;background:#d3d9cf;-webkit-print-color-adjust:exact}
section{background:#fcf8ed;width:500px;height:850px;margin:auto;padding:22px 28px 12px;break-after:page;position:relative}
section:last-child{break-after:auto}
header,footer{display:flex;align-items:center;gap:10px}
header{padding-bottom:10px;border-bottom:1px solid #b7c7ae;font:600 18px Petal,serif;letter-spacing:1.5px}
small{font:15px "Microsoft JhengHei",sans-serif;letter-spacing:1px;color:#775032;margin-left:auto}
h1{font:600 30px/1.35 Petal,serif;margin:13px 0 4px;letter-spacing:1.2px}
p{margin:0}
.intro{font-size:16.5px;color:#4d6356;line-height:28px}
.pair{display:flex;align-items:center;justify-content:space-evenly;gap:16px;margin:14px 0 11px}
figure{display:grid;justify-items:center;margin:0}
figure img{display:block;height:368px;width:auto;border-radius:12px;box-shadow:0 3px 6px #172f2629}
figcaption{font-size:16px;font-weight:bold;padding-top:8px}
.copy{line-height:1.6;color:#213e35;text-align:justify}
.note{padding-left:12px;border-left:3px solid #ad7240;color:#704123;font-size:16px;line-height:1.5;margin-top:12px}
footer{position:absolute;bottom:11px;left:28px;right:28px;border-top:1px solid #b7c7ae;padding-top:7px;justify-content:space-between;font-size:13px;color:#49645b}
a{font:600 18px/1.7 Petal,serif;color:#174f41;text-decoration:none}
.qr svg{width:72px;height:72px;display:block}
@media screen{section{margin:16px auto;box-shadow:0 4px 14px #122b2244}}
</style><body>${pages.map(page).join('')}</body></html>`;
(async()=>{
 const browser=await launch();
 try{
  const viewer=await browser.newPage({viewport:{width:500,height:850}});
  await viewer.emulateMedia({media:'print'});
  await viewer.setContent(html,{waitUntil:'load'});
  const checks=await viewer.evaluate(async()=>{
   await document.fonts.ready;
   await Promise.all([...document.images].map(i=>i.decode()));
   return [...document.querySelectorAll('section')].map(el=>{
    const box=s=>el.querySelector(s).getBoundingClientRect();
    return {intro:box('.intro').height,room:box('footer').top-box('.note').bottom,width:el.scrollWidth}
   })
  });
  console.log(checks);assert(checks.length===pages.length&&checks.every(it=>it.intro<30&&it.room>=7&&it.width===500));
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target+'.html',html);
  await viewer.pdf({path:target+'.pdf',printBackground:true,preferCSSPageSize:true,tagged:true})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
