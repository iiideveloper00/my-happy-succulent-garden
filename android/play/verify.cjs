'use strict';
// Build a positive list of Play deliverables. Do not copy a workspace or a signing directory.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {png}=require('./sheet.cjs'),about=require('./listing.json'),policy=require('./policy.json');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'output/play'),listing=path.join(out,'listing'),qa=path.join(out,'verification'),folder=path.join(out,'upload');
const slug='MyHappySucculentGarden-'+about.versionName+'-play.aab';
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex');
function checkListing(){
 for(const [value,budget] of [[about.name,30],[about.brief,80],[about.full,4000],[about.notes,500]]){
  assert(value.trim()===value&&value.length<=budget);
  assert([...value].reduce((n,c)=>n+(c.codePointAt(0)>255?2:1),0)<=budget)
 }
 assert(!/[\n\r<>\p{Extended_Pictographic}]/u.test(about.brief));
 assert.equal(about.packageName,policy.appId);assert(policy.title.includes(about.name));assert.equal(policy.publisher,about.publisher);
 assert(policy.edition.endsWith(about.versionName)&&JSON.stringify(policy).includes(about.email));
 assert.equal(about.locale,'zh-TW');assert.deepEqual(about.territories,['TW']);assert.equal(about.price,'免費');
 assert.deepEqual(about.ages,['13–15','16–17','18+']);
 const web=fs.readFileSync(path.join(listing,'privacy.html'),'utf8');
 assert.equal(web,require('./store.cjs').website()+'\n');
 const page=fs.readFileSync(path.join(out,'assets/index.html'),'utf8');
 for(const entry of policy.sections.flat())assert(web.includes(entry)&&page.includes(entry));
 assert(!/<script\b|<iframe\b|<form\b|<img\b/i.test(web));
 const apk=fs.readFileSync(path.join(qa,'AndroidManifest.xml'),'utf8');
 for(const item of [`package="${about.packageName}"`,`android:versionName="${about.versionName}"`,`android:versionCode="${about.versionCode}"`,'android:targetSdkVersion="36"','android:minSdkVersion="26"','android:allowBackup="false"','android:usesCleartextTraffic="false"'])assert(apk.includes(item),item);
 const permissions=Array.from(apk.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g),m=>m[1]);
 assert.deepEqual(permissions,[about.packageName+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION']);
 assert(!/billingclient|android:debuggable="true"/i.test(apk));
 const bundle=fs.readFileSync(path.join(out,slug)),expected=fs.readFileSync(path.join(qa,'bundle.sha256'),'utf8').trim().toLowerCase();
 assert.equal(expected,hash(bundle)+'  '+slug.toLowerCase());return bundle
}
function chunk(tag,buf){
 const dst=Buffer.alloc(buf.length+12);
 dst.writeUInt32BE(buf.length,0);dst.write(tag,4,'ascii');buf.copy(dst,8);
 dst.writeUInt32BE(z.crc32(dst.subarray(4,-4)),dst.length-4);return dst
}
// Android screencap uses RGBA; Play requires opaque RGB. Keep all RGB samples byte-identical.
// Decoding each scanline also checks the PNG integrity and rejects any translucent screenshot.
function rows(b){
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),channels=b[25]===6?4:3;
 assert(b[24]===8&&[2,6].includes(b[25])&&b[28]===0&&w*h<=4096000);
 const parts=[];
 for(let i=8;i<b.length;){
  const end=i+8+b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8);
  assert.equal(z.crc32(b.subarray(i+4,end)),b.readUInt32BE(end));
  if(type==='IDAT')parts.push(b.subarray(i+8,end));
  i=end+4
 }
 const width=w*channels,raw=z.inflateSync(Buffer.concat(parts),{maxOutputLength:(width+1)*h});
 assert.equal(raw.length,(width+1)*h);
 let prev=Buffer.alloc(width),rgb=Buffer.alloc(3*w*h),o=0;
 for(let y=0;y<h;y++){
  let start=(width+1)*y,mode=raw[start];
  assert(mode<=4);
  const line=raw.subarray(start+1,start+1+width);
  for(let i=0;i<width;i++){
   const left=i<channels?0:line[i-channels],top=prev[i],diag=i<channels?0:prev[i-channels];
   if(mode===1)line[i]+=left;
   else if(mode===2)line[i]+=top;
   else if(mode===3)line[i]+=(left+top)>>1;
   else if(mode===4){
    const pa=Math.abs(top-diag),pb=Math.abs(left-diag),pc=Math.abs(left+top-2*diag);
    line[i]+=pa<=pb&&pa<=pc?left:pb<=pc?top:diag
   }
   if(channels===4&&i%4===3){if(line[i]!==255)throw Error('Nonopaque source PNG')}
   else rgb[o++]=line[i]
  }
  prev=line
 }
 return rgb
}
function phonePNG(orig,w,h){
 const rgb=rows(orig),size=w*3,scan=Buffer.alloc((size+1)*h);
 for(let j=0;j<h;j++){
  const a=j*size,k=j*(size+1);scan[k]=1;
  for(let i=0;i<size;i++)scan[k+1+i]=rgb[a+i]-(i<3?0:rgb[a+i-3])
 }
 const header=Buffer.from(orig.subarray(16,29));header[9]=2;
 const result=Buffer.concat([orig.subarray(0,8),chunk('IHDR',header),chunk('IDAT',z.deflateSync(scan,{level:5})),chunk('IEND',Buffer.alloc(0))]);
 assert(rows(result).equals(rgb));return result
}
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function checkAndCopyScreens(put){
 const shots=[];
 for(const [device,list] of Object.entries(about.shots)){
  const [w,h]=device==='tablet10'?[1440,2560]:[1080,1920];
  assert(w*16===h*9&&list.length>=3&&list.length<=8);
  for(const [n,[src,caption]] of list.entries()){
   assert(/^(play|tab7|tab10)-[a-z0-9-]+$/.test(src));
   const original=png(path.join(root,'output/android-test/pics',src+'.png'),w,h,6);
   const bytes=phonePNG(original,w,h),name=`${device}/${String(n+1).padStart(2,'0')}-${src}.png`;
   put(name,bytes);png(path.join(folder,name),w,h,2);
   shots.push({device,name,caption,w,h,originalSHA256:hash(original),storeSHA256:hash(bytes)});
   console.log(name,bytes.length,'verified RGB')
  }
 }
 assert.equal(new Set(shots.map(x=>x.storeSHA256)).size,shots.length);
 fs.writeFileSync(path.join(qa,'screenshots.json'),JSON.stringify(shots,null,2)+'\n');
 return shots
}
function guide(sha,shots){
 function field(label,value){
  return `<section><div><b>${esc(label)}</b><button type="button">複製</button></div><pre>${esc(value)}</pre></section>`
 }
 const shotName={phone:'手機',tablet7:'7 吋平板',tablet10:'10 吋平板'};
 return `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(about.name)}｜Google Play 送審資料</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf7ee;color:#213e36;font:16px/1.7 system-ui,sans-serif}main{width:min(92%,930px);margin:22px auto 100px}h1,h2{font-family:"Noto Serif TC","PMingLiU",serif;line-height:1.4;letter-spacing:.06em}h1{font-size:clamp(24px,4vw,36px);margin:.5em 0}h2{font-size:23px;margin-top:1.9em;border-bottom:1px solid #b7c5b5;padding-bottom:9px}h3{font-size:18px}header img{display:block;width:100%;border-radius:16px}a{color:#165445;text-underline-offset:4px}a:focus-visible,button:focus-visible{outline:3px solid #a35c13}button,.primary{display:inline-flex;justify-content:center;align-items:center;padding:0 1em;min-height:44px;background:#214e42;color:white;border-radius:10px;font-weight:600;text-decoration:none;font-size:15px;border:0;cursor:pointer}button{background:#e7eee2;color:#1d4638}button:active{background:#ccdec6}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0 0;user-select:all}.muted,small{font-size:14px;color:#556856;overflow-wrap:anywhere}section{padding:12px 18px 16px;border:1px solid #ddd8c9;background:#fffefb;border-radius:14px;margin:12px 0}section div,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}nav{justify-content:flex-start;margin-top:1.2em}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(138px,42%),1fr));gap:15px}.gallery img{display:block;width:100%;border-radius:7px}.gallery a{font-size:14px;text-decoration:none}.gallery span{display:block;padding-top:6px}li{margin-bottom:.5em}li::marker{color:#97572b}strong{color:#83411c}#notice{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:#163d35;color:#fff;border-radius:11px;padding:.7em 1.3em;width:max-content;max-width:92vw}#notice:empty{display:none}code{overflow-wrap:anywhere}li a{white-space:normal}@media print{button,nav,#notice{display:none}section{break-inside:avoid}}
</style></head><body><main><header><img src="feature-1024x500.png" alt="溫室窗邊的唐印、玉露與粉色多肉"></header>
<h1>${esc(about.name)}｜上架資料</h1>
<p>Android ${about.versionName}　·　版本代碼 ${about.versionCode}　·　繁體中文（台灣）</p>
<p><strong>本機備妥，尚未送審。</strong>這份資料可離線查閱。「複製」只複製單一欄位，不會連線、登入或送出表單。商店最終狀態以 Play Console 為準。</p>
<nav><a class="primary" href="${slug}" download>Android App Bundle</a><a href="https://play.google.com/console/" target="_blank" rel="noreferrer">Play Console</a><a href="#copy">商店文案</a><a href="#review">內容與測試</a><a href="#images">圖像素材</a></nav>
<h2>一　確認要發行的遊戲</h2>
<p>先在 Pioter 開發者帳戶確認是否已建立同名遊戲。有既有項目時核對套件名稱，避免建立重複項目。新建時以繁體中文（台灣）為預設語言，選擇<strong>遊戲、免費、模擬</strong>。僅在台灣發行，目標對象選 13 至 15 歲、16 至 17 歲及 18 歲以上。目標族群和 IARC 分級是兩個不同欄位。</p>
${field('應用程式名稱',about.name)}${field('套件名稱',about.packageName)}${field('公開客服信箱',about.email)}${field('隱私權政策網址',about.privacy)}
<a href="${esc(about.privacy)}" target="_blank" rel="noreferrer">查看公開政策</a>　<a href="privacy.html">開啟離線副本</a>
<h2 id="copy">二　商店文案</h2>
${field('簡短說明',about.brief)}${field('完整說明',about.full)}${field('版本資訊 · zh-TW','<zh-TW>\n'+about.notes+'\n</zh-TW>')}
<h2 id="review">三　內容與測試</h2>
<ul>
<li>免費單機遊戲。開啟後點「開始我的花園」，點桌上空位放下第一株幼苗。無須帳號、密碼或付費。首頁「送咖啡」顯示未開放，沒有購買入口。沒有廣告和廣告識別碼。</li>
<li>安裝包沒有網路權限。遊戲資料保留在裝置內，沒有分析或廣告 SDK。照片與備份由玩家主動另存，聯絡客服屬玩家另行寄信。依實際資料流核對平台上的資料安全性問卷。</li>
<li>遊戲含虛擬遊戲幣、固定價商店、模擬天氣、植物修剪及隨機繁殖。沒有現金兌換、玩家交易、聊天室或上傳社群。由開發者依真實內容完成 IARC 問卷與開發人員聲明，分級由平台判定。</li>
<li>App Bundle 以專用上傳金鑰簽署。使用 Play 應用程式簽署時，請保留平台的應用程式簽署憑證指紋供後續版本核對。切勿上傳私鑰。若手機曾安裝測試 APK，先匯出備份並保留換機碼，簽章可能不相容。</li>
<li>依 Console 顯示的實際權限選擇發行途徑。若帳戶適用新個人帳戶規則，須先確保至少 12 位測試者連續加入封閉測試 14 天，之後申請正式版權限。未啟動測試或邀請任何人。</li>
</ul>
<p class="muted">上傳檔名為 ${slug}<br>SHA-256　${sha}</p>
<p><a href="https://support.google.com/googleplay/android-developer/answer/9859152?hl=zh-Hant" target="_blank" rel="noreferrer">建立應用程式</a>　<a href="https://support.google.com/googleplay/android-developer/answer/14151465?hl=zh-Hant" target="_blank" rel="noreferrer">測試要求</a>　<a href="https://support.google.com/googleplay/android-developer/answer/10787469?hl=zh-Hant" target="_blank" rel="noreferrer">資料安全性</a>　<a href="https://support.google.com/googleplay/android-developer/answer/9866151?hl=zh-Hant" target="_blank" rel="noreferrer">素材規格</a></p>
<h2 id="images">四　圖像素材</h2>
<p><a href="icon-512.png">應用程式圖示 · 512 × 512</a>　<a href="feature-1024x500.png">主題圖片 · 1024 × 500</a></p>
<p>以下為 Android 15 模擬器執行本版遊戲擷取的畫面。平板以系統解析度及顯示密度模擬。選取圖片可查看原尺寸。上傳時分裝置類別依檔名前的編號排序。</p>
${Object.entries(shotName).map(([id,title])=>'<h3>'+title+'</h3><div class="gallery">'+shots.filter(x=>x.device===id).map(x=>'<a href="'+x.name+'"><img loading="lazy" alt="'+esc(x.caption)+'" src="'+x.name+'"><span>'+esc(x.caption)+'</span></a>').join('')+'</div>').join('')}
</main><p id="notice" role="status"></p><script>
const note=document.getElementById('notice');let timer;
for(const b of document.querySelectorAll('section button')) b.addEventListener('click',async()=>{
 const el=b.parentElement.nextElementSibling;let ok=false;
 try{await navigator.clipboard.writeText(el.textContent);ok=true}catch{
 const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);
 try{ok=document.execCommand('copy')}catch{}
 }
 note.textContent=ok?'已複製'+b.previousElementSibling.textContent:'已選取文字，請使用系統的複製功能';clearTimeout(timer);timer=setTimeout(()=>note.textContent='',2600)
})
</script></body></html>`
}
function pack(){
 const bytes=checkListing(),allow=new Set();
 function put(file,value){
  assert(/^[\w./-]+$/.test(file)&&!file.includes('..')&&!file.startsWith('/')&&!allow.has(file));
  allow.add(file);
  const name=path.join(folder,file);fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,value)
 }
 put(slug,bytes);put('icon-512.png',png(path.join(listing,'icon-512.png'),512,512,6));
 put('feature-1024x500.png',png(path.join(listing,'feature-1024x500.png'),1024,500,2));
 put('privacy.html',fs.readFileSync(path.join(listing,'privacy.html')));
 put('listing-zh-TW.txt','\uFEFF'+[about.name,about.brief,about.full,'<zh-TW>\n'+about.notes+'\n</zh-TW>',about.email,about.privacy].join('\n\n').replace(/\n/g,'\r\n')+'\r\n');
 const shots=checkAndCopyScreens(put);
 put('index.html',guide(hash(bytes),shots));
 const sums=[...allow].sort().map(name=>hash(fs.readFileSync(path.join(folder,name)))+'  '+name);
 put('SHA256SUMS.txt',sums.join('\n')+'\n');
 const actual=fs.readdirSync(folder,{recursive:true,withFileTypes:true}).filter(x=>!x.isDirectory());
 for(const f of actual)assert(f.isFile()&&!f.isSymbolicLink());
 assert.deepEqual(new Set(actual.map(x=>path.relative(folder,path.join(x.parentPath,x.name)).replaceAll('\\','/'))),allow);
 console.log('Validated',allow.size,'delivery files including',shots.length,'screenshots')
}
module.exports={checkListing,phonePNG,rows,pack};
if(require.main===module)pack();
