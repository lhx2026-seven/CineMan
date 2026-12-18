const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const isolate=require('./helpers/isolate-random-events.cjs');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8162';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const id of ['C04','C01','C02','C03','C05']){
   const width=id==='C04'?320:id==='C02'?1440:390;
   const p=await browser.newPage({reducedMotion:'reduce',hasTouch:width<=760,viewport:{width,height:760}});
   p.setDefaultTimeout(6000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text());});
   await isolate(p);
   await p.goto(base+'/game.html?cinema='+id+'&fresh=1&run=share-'+id);
   await p.locator('#venue-data').waitFor();
   await p.click('#tab-films');await p.locator('.film-select').first().click();
   const open=p.locator('#open-share'),next=p.locator('#next-week');
   const left=await open.boundingBox(),right=await next.boundingBox();
   assert(left.x+left.width<=right.x);
   if(width<=760){
     assert.equal(left.width,right.width);
     assert.equal(left.height,right.height);
     const label=await open.locator('span').boundingBox();
     assert(label.x+label.width<=left.x+left.width-12);
     assert(label.height===28 && label.y>=left.y+7 && label.y+label.height<=left.y+left.height-7);
   }
   await open.click();
   await p.waitForFunction(()=>document.querySelector('#week-share img').naturalWidth===1080);
   const preview=await p.locator('#week-share img').getAttribute('src');
   const download=p.waitForEvent('download');
   if(width<=760)await p.tap('#save-week');else await p.click('#save-week');
   const png=await download;
   assert(await p.locator('#week-share').isVisible());
   assert.equal(await p.locator('#week-share img').getAttribute('src'),preview);
   assert.match(png.suggestedFilename(),/2022W1.png$/);
   const bytes=fs.readFileSync(await png.path());
   assert.equal(bytes.readUInt32BE(16),1080);
   await p.evaluate(()=>{
     navigator.canShare=()=>true;
     navigator.share=async({files})=>window.sent=files[0].size;
   });
   await p.click('#send-week');assert.equal(await p.evaluate(()=>window.sent),bytes.length);
   await p.evaluate(()=>{navigator.canShare=()=>false;Object.defineProperty(navigator,'clipboard',{value:null});});
   await p.click('#send-week');assert.match(await p.locator('#week-share [role=status]').textContent(),/下載/);
   await p.click('#week-share button:last-child');assert(!await p.locator('#week-share').isVisible());
   await open.click();await p.keyboard.press('Escape');
   assert.deepEqual(errors,[]);console.log('PASS',id,width);await p.close();
  }
 }finally{await browser.close();}
})();
