const G=require('../src/model.js'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),test=require('node:test');
function apply(s,a,id=1){assert.equal(G.act(s,G.by(s,id),a),true,a);assert.ok(G.valid(s));return s}
function choice(roomOnly=false){
 const s=G.initial();s.roomOnly=roomOnly;for(const a of ['cut','clock','tray','clock','pot','clock','clock'])apply(s,a);return s;
}
test('top cutting + choice, split only once; snapshot survives reload',()=>{
 for(const name of ['keep','one','several']){
  const s=choice(),p=G.by(s,1);assert.equal(p.heads,6);assert.equal(G.by(s,6).reason,'頂芽插穗');
  if(name==='keep')apply(s,'keep');
  else for(const a of ['split',name,'clock','tray','clock','pot'])apply(s,a);
  assert.equal(p.heads,({keep:6,one:5,several:1})[name]);assert.equal(p.heads+p.offspring.length,7);
  assert.equal(G.act(s,p,'pot'),false);
  apply(s,'kit:bird:buy');for(let i=0;i<23&&!G.giant(p);i++){
   const q=G.recommend(s,p);apply(s,q);
  }
  assert.ok(G.giant(p));assert.equal(p.size,8);assert.equal(p.cycles,7);
  assert.ok(G.valid(JSON.parse(JSON.stringify(s))));
 }
});
test('two species follow different propagation and light paths, errors recover',()=>{
 const s=G.initial(),g=G.by(s,2),h=G.by(s,3);
 assert.equal(G.act(s,h,'cut'),false);assert.equal(G.act(s,g,'cut'),false);
 apply(s,'leaf',2);assert.equal(G.act(s,g,'broken'),false);
 for(const a of ['whole','clock','tray','clock','sprout','pot'])apply(s,a,2);
 apply(s,'offset',3);apply(s,'pot',3);assert.equal(g.offspring.length,1);assert.equal(h.offspring.length,1);
 G.move(s,3,6);assert.equal(G.recommend(s,h),'shade');assert.equal(G.recommend(s,g),'lamp');
 apply(s,'shade',3);apply(s,'lamp',2);assert.ok(G.suitable(s,g)&&G.suitable(s,h));
 apply(s,'water');apply(s,'water');assert.equal(G.recommend(s,G.by(s,1)),'drain');
 assert.equal(G.act(s,G.by(s,1),'clock'),false);apply(s,'drain');apply(s,'clock');
});
test('decor never overwrites a plant, swapping and nursery overflow are reversible',()=>{
 const s=choice(true);
 assert.equal(G.build(s,7,'swing'),false);
 assert.ok(G.move(s,1,6));assert.equal(G.by(s,2).slot,7);
 for(let i=0;i<18;i++)if(G.empty(s,i))G.build(s,i,'tree');
 for(const a of ['split','several','clock','tray','clock','pot'])apply(s,a);
 assert.equal(s.plants.filter(p=>p.slot===-1).length,5);
 assert.ok(G.build(s,17,0));assert.ok(G.move(s,7,17));assert.ok(G.valid(s));
});
test('reserve space for pending cuttings, reject invalid transfers and guard in-flight batches',()=>{
 const s=choice(true);assert.equal(G.capacity(s),50);while(s.plants.length<G.capacity(s)-1)G.birth(s,0,-1);
 assert.equal(G.space(s),1);apply(s,'split');apply(s,'several');assert.equal(G.space(s),0);
 assert.equal(G.act(s,G.by(s,2),'leaf'),false);
 for(const a of ['clock','tray','clock','pot'])apply(s,a);
 assert.equal(s.plants.length,50);
 assert.equal(G.valid({...s,album:[{...s.plants[0],image:'bad'}]}),false);
 s.plants[1].slot=s.plants[0].slot;assert.equal(G.valid(s),false);
});
test('ship independent offline garden and tutorial clients with verified modules and no online gameplay API',()=>{
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const name of ['phone.cjs','手機啟動.cmd','我的開心多肉園-手機版.zip','芽芽島-手機版.zip','qa/package.py'])
  assert(!fs.existsSync(path.join(root,name)),name);
 const runtime=fs.readFileSync(path.join(root,'garden.js'),'utf8');
 const lite=fs.readFileSync(path.join(root,'care.js'),'utf8');
 assert(lite.includes('openLightGarden')&&!lite.includes('WebGLRenderer'));
 const rules=fs.readFileSync(path.join(root,'keeper.js'),'utf8');
 for(const term of ['/api/market','好友房','建立房間','data-a="market"','好友市場','/api/coffee'])for(const file of [html,runtime,lite])assert(!file.includes(term),term);
 assert(html.includes('window.GardenKeeper')&&html.includes('keeper.js?v='));
 assert(rules.includes('createKeeper')&&rules.includes('AES-GCM'));
 assert(!html.includes('new T.WebGLRenderer')&&!html.includes('Garden.openGarden('));
 const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('base64');
 assert(html.includes("bundle.integrity='sha256-"+hash(runtime)+"'"));
 assert.equal([...html.matchAll(/<script>([\s\S]+?)<\/script>/g)].length,1);
 const boot=html.match(/<script>([\s\S]+?)<\/script>/)[1];
 assert(html.includes("bundle.integrity='sha256-"+hash(lite)+"'"));
 assert(html.includes("tag.integrity='sha256-"+hash(rules)+"'"));
 assert(html.includes("script-src 'sha256-"+hash(boot)+"' 'sha256-"+hash(rules)+"' 'sha256-"+hash(runtime)+"' 'sha256-"+hash(lite)+"'"));
 assert(html.includes('單機遊玩'));assert(html.includes('新手村'))
});
