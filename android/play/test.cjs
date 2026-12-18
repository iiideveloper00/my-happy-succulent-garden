'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {launch}=require('../../qa/browser.cjs'),{checkListing,rows}=require('./verify.cjs'),listing=require('./listing.json');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'output/play'),upload=path.join(out,'upload');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
test('The Play listing, packaged manifest and two privacy notices agree',()=>{
 const aab=checkListing();assert(aab.length>0);
 const web=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert(!web.includes('gardenPolicy')&&!web.includes('/* STORE_'));
 assert(!web.includes(listing.email));
 assert(!fs.readFileSync(path.join(out,'assets/index.html'),'utf8').includes('/* STORE_'))
});
test('The release payload matches the upload public key and rejects a changed asset',()=>{
 const build=path.join(root,'output/android-gradle/build');
 const source=fs.readFileSync(path.join(build,'generated/source/buildConfig/release/tw/pioter/succulentgarden/BuildConfig.java'),'utf8');
 const config=Object.fromEntries([...source.matchAll(/public static final \w+ (\w+) = (.*);/g)].map(m=>[m[1],JSON.parse(m[2])]));
 assert.equal(config.DEBUG,false);assert.equal(config.PLAY_ENABLED,false);assert.equal(config.STORE_RELEASE,true);
 assert.equal(config.VERSION_CODE,listing.versionCode);assert.equal(config.APPLICATION_ID,listing.packageName);
 const x509=new crypto.X509Certificate(fs.readFileSync(path.join(out,'verification/upload.der')));
 const pk=x509.publicKey;
 assert.equal(pk.export({format:'der',type:'spki'}).toString('base64'),config.STORE_KEY);
 assert.notEqual(sha(x509.raw),config.APP_CERT);
 const assets=config.STORE_FILES.split(',');
 assert.deepEqual(assets,fs.readFileSync(path.join(root,'android/assets.txt'),'utf8').trim().split(/\s+/));
 function digest(file){return sha(fs.readFileSync(path.join(out,'assets',file)))}
 const payload=`garden-play-assets-v1\n${listing.packageName}\n${listing.versionCode}\n`+assets.map(file=>file+'\n'+digest(file)+'\n').join('');
 const verify=message=>crypto.verify('RSA-SHA256',Buffer.from(message),pk,Buffer.from(config.STORE_SIGNATURE,'base64'));
 assert(verify(payload));
 assert(!verify(payload.replace(digest('keeper.js'),sha('mock edit'))));
 assert(!verify(payload.replace(digest('index.html'),sha('mock edit'))));
 assert(!verify(payload.replace(listing.packageName,'another.application')));
 assert.equal(digest('keeper.js'),config.RULES_HASH);
 const mapping=fs.readFileSync(path.join(build,'outputs/mapping/release/mapping.txt'),'utf8');
 assert(!/com\.android\.billingclient\.|com\.android\.vending\.billing/.test(mapping));
});
test('Every archive item has a hash and each screenshot has identical RGB content',()=>{
 const fileList=fs.readFileSync(path.join(upload,'SHA256SUMS.txt'),'utf8').trim().split(/\r?\n/);
 for(const line of fileList){
  const [hash,name]=line.split('  ');
  assert.match(name,/^[A-Za-z0-9._/-]+$/);
  assert(!name.includes('..')&&!name.startsWith('/'));
  assert.equal(sha(fs.readFileSync(path.join(upload,name))),hash,name);
  assert(!/\.(?:apk|apks|jks|p12|dpapi|der|keystore|env|log)$/i.test(name))
 }
 const proof=JSON.parse(fs.readFileSync(path.join(out,'verification/screenshots.json'),'utf8'));
 assert.equal(proof.length,Object.values(listing.shots).flat().length);
 assert.equal(fileList.length,proof.length+6);
 for(const shot of proof){
  const key=path.basename(shot.name).slice(3);
  const original=fs.readFileSync(path.join(root,'output/android-test/pics',key)),encoded=fs.readFileSync(path.join(upload,shot.name));
  assert.equal(sha(original),shot.originalSHA256);assert.equal(sha(encoded),shot.storeSHA256);
  assert.equal(encoded[25],2);assert.equal(original[25],6);
  assert(rows(original).equals(rows(encoded)),shot.name)
 }
});
test('Privacy is accessible offline, and the upload kit fits phone widths and copies only the chosen text',{timeout:75000},async()=>{
 const browser=await launch();
 try{
  for(const [width,height] of [[320,568],[390,844],[1280,800]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,offline:true,locale:'zh-TW',userAgent:'Android GardenSolo/1.1',serviceWorkers:'block'});
   const page=await context.newPage(),issues=[],network=[];
   page.on('pageerror',e=>issues.push(e.message));
   // Like the Android WebView, resolve a secure origin entirely from packaged assets.
   const allow=new Set(fs.readFileSync(path.join(root,'android/assets.txt'),'utf8').trim().split(/\s+/));
   await page.route(/^https?:/,r=>{
    const u=new URL(r.request().url()),key=u.pathname.slice(1)||'index.html';
    if(u.origin==='https://garden.invalid'&&allow.has(key))return r.fulfill({path:path.join(out,'assets',key)});
    network.push(u.href);return r.abort()
   });
   page.on('console',m=>{if(/Content Security Policy/.test(m.text()))issues.push(m.text().slice(0,125))});
   await page.goto('https://garden.invalid/?welcome');
   await page.locator('[data-door=options]').tap({timeout:3500});
   await page.locator('[data-door=privacy]').tap({timeout:3500});
   assert(await page.getByText('存檔、換機與刪除',{exact:true}).isVisible());
   assert((await page.locator('article').innerText()).includes(listing.email));
   assert(await page.locator('article').evaluate(a=>a.scrollWidth<=a.clientWidth+1));
   await page.locator('dialog [data-door=options]').tap({timeout:3500});
   assert(await page.locator('[data-opt=quality]').isVisible());
   for(const file of ['privacy.html','index.html']){
    await page.goto(pathToFileURL(path.join(upload,file)).href);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' overflows at '+width)
   }
   await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.testValue=value}}));
   const buttons=page.locator('section button');assert.equal(await buttons.count(),7);
   for(const [i,expected] of [listing.name,listing.packageName,listing.email,listing.privacy,listing.brief,listing.full,'<zh-TW>\n'+listing.notes+'\n</zh-TW>'].entries()){
    await buttons.nth(i).tap({timeout:3500});assert.equal(await page.evaluate(()=>window.testValue),expected)
   }
   await page.evaluate(async()=>{for(const img of document.images)img.loading='eager';await Promise.all([...document.images].map(img=>img.decode()))});
   assert.deepEqual(issues,[]);assert.deepEqual(network,[]);
   await context.close()
  }
 }finally{await browser.close()}
});
