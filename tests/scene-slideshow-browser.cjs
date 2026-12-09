const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [390,1440])for(const id of ['C01','C02','C03','C04','C05']){
 const p=await browser.newPage({viewport:{width,height:1000},reducedMotion:id==='C01'?'no-preference':'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const set=window.setInterval,clear=window.clearInterval;window.slideTicks=new Map();let token=1000000;window.setInterval=(fn,ms,...args)=>{if(ms!==10000)return set(fn,ms,...args);const t=++token;slideTicks.set(t,fn);return t;};window.clearInterval=t=>{slideTicks.delete(t);clear(t);};});
 await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=slides-${id}-${width}`);await p.locator('#venue-data').waitFor();
 await p.locator('#cinema-exterior').scrollIntoViewIfNeeded();await p.waitForFunction(()=>slideTicks.size>0);
 await p.evaluate(async()=>{await Promise.all([...slideTicks.values()].map(fn=>fn()));});
 assert.equal(await p.locator('#cinema-exterior').getAttribute('data-scene'),'interior');
 await p.locator('#cinema-counter').scrollIntoViewIfNeeded();await p.waitForTimeout(100);
 const before=await p.locator('.counter-scene').boundingBox();
 for(const scene of ['counter','ticket','projection','outward']){
  await p.evaluate(async()=>{await Promise.all([...slideTicks.values()].map(fn=>fn()));});
  assert.equal(await p.locator('#cinema-counter').getAttribute('data-scene'),scene);
  const im=await p.locator('#cinema-counter').evaluate(e=>({ok:e.complete&&e.naturalWidth>0,src:e.currentSrc}));assert(im.ok);if(scene==='ticket')assert(im.src.includes('-ticket-2022-'));
  const after=await p.locator('.counter-scene').boundingBox();assert(Math.abs(after.height-before.height)<1);
  assert(await p.locator('#next-week').isVisible());
 }
 await p.locator('.counter-scene').screenshot({path:`/tmp/slideshow-${id}-${width}.png`});
 assert.deepEqual(errors,[]);assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new Event('visibilitychange'));});assert(await p.evaluate(()=>slideTicks.size<=2));
 console.log('PASS',id,width,'10-second timer, hero cycle, all four footer frames, decoded images, stable layout, no duplicate timers');await p.close();
}
await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
