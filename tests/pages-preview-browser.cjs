// Run against the combined output from build-pages-site.cjs on one origin.
const{chromium}=require('playwright'),assert=require('node:assert/strict');
const {previewPath,storageNamespace}=require('../scripts/pages-preview.json');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:3014';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']}),context=await browser.newContext({viewport:{width:390,height:1000},reducedMotion:'reduce'});
 const run='same-run-production-and-preview';
 async function open(prefix){const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`${base}/${prefix}game.html?cinema=C03&fresh=1&run=${run}`);await page.locator('#venue-data').waitFor();await page.waitForFunction(()=>!document.querySelector('#management-form').inert&&!document.body.classList.contains('page-entering'));return{page,errors};}
 async function save(page,amount){await page.evaluate(()=>CinemaSave.setEnabled(true));await page.locator('[name=staffing]').fill(String(amount));for(let i=0;i<100;i++){const saved=await page.evaluate(async run=>{const s=await CinemaSave.getByRun(run);return s?.values.staffing;},run);if(saved===String(amount))return;assert(i<99,'save completed');await page.waitForTimeout(50);}}
 const production=await open(''),p=production.page;await save(p,21000);assert.equal(await p.evaluate(()=>CinemaSave.DB_NAME),'CineMan');
 await p.evaluate(()=>{localStorage.setItem('cineman.selectedCinema','C01');localStorage.setItem('cineman.confirmedCinema','C01');});
 const preview=await open(previewPath+'/'),q=preview.page;
 assert.equal(await q.evaluate(()=>CinemaSave.DB_NAME),storageNamespace);assert.notEqual(await q.evaluate(async()=>(await CinemaSave.getSettings()).enabled),true);assert.equal(await q.evaluate(run=>CinemaSave.getByRun(run),run),null);
 assert.equal(await q.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow, noarchive');
 await save(q,22000);assert.equal(await p.evaluate(async run=>(await CinemaSave.getByRun(run)).values.staffing,run),'21000');
 await q.reload();await q.locator('#venue-data').waitFor();await q.waitForFunction(()=>!document.querySelector('#management-form').inert);assert.equal(await q.locator('[name=staffing]').inputValue(),'22000');
 await q.evaluate(()=>sessionStorage.setItem('cineman.navigationCheckpoint','production-handoff'));
 await q.evaluate(()=>CinemaSave.clear());assert.equal(await q.evaluate(()=>sessionStorage.getItem('cineman.navigationCheckpoint')),'production-handoff');assert.equal(await p.evaluate(async run=>(await CinemaSave.getByRun(run)).values.staffing,run),'21000');
 await q.evaluate(()=>CinemaSave.setEnabled(false));assert.equal(await p.evaluate(async()=>(await CinemaSave.getSettings()).enabled),true);
 const home=await context.newPage();await home.goto(`${base}/${previewPath}/index.html`);await home.locator('.cinema-card').first().waitFor();assert.equal(await home.evaluate(()=>localStorage.getItem('cineman.selectedCinema')),'C01');assert.equal(await home.evaluate(()=>localStorage.getItem('cineman.confirmedCinema')),'C01');
 assert.equal(await p.locator('meta[name=robots]').count(),0);assert.deepEqual(production.errors,[]);assert.deepEqual(preview.errors,[]);
 console.log('PASS unchanged production storage; same-origin preview independently saves, reloads, toggles autosave and clears; legacy/local/session keys isolated; real homepage/game assets load');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
