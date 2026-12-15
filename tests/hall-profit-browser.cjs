const{chromium}=require('playwright'),assert=require('node:assert/strict');const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of[390,1440]){
 const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{get:()=>db,set:v=>db={...v,events:v.events.map(e=>({...e,condition:e.id==='ea005'?{calendar:[[2022,2,2]]}:{cinemas:['off']}}))}});});
 async function toggleAlter(){if(await p.locator('#venue-details-title').getAttribute('aria-expanded')!=='true')await p.locator('#venue-details-title').click();await p.locator('#hall-alter-toggle').click();}
 await p.goto(`${base}/game.html?cinema=C04&fresh=1&run=hall-management/3`);await p.locator('#venue-data').waitFor();await p.waitForFunction(()=>!document.body.classList.contains('page-entering'));await p.evaluate(()=>CinemaSave.setEnabled(true));
 const profit=async()=>Number((await p.locator('#annual-profit').textContent()).replaceAll(',',''));
 assert.equal(await profit(),0);assert(await p.locator('#hall-alter-toggle').isDisabled());await p.locator('#venue-details-title').click();
 assert(await p.locator('[data-hall-action=rename]').first().isDisabled());
 await p.locator('[data-hall-action=rename]').first().dispatchEvent('click');assert(await p.locator('#hall-alter-dialog').isHidden());
 await p.locator('#tab-films').click();await p.locator('.film-select:enabled').first().click();await p.locator('#next-week').click();await p.locator('#ticket-confirm').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');await p.locator('#event-notice-actions button').first().click();
 assert(await profit()>0,`expected positive, got ${await profit()}`);assert(await p.locator('#hall-alter-toggle').isEnabled());await toggleAlter();await p.locator('[data-hall-action=rename]').first().click();await p.locator('#hall-rename-input').fill('不應改名');
 // Force a week transition behind an already-open dialog to verify submit revalidation.
 await p.evaluate(()=>{document.querySelector('.film-select:not(:disabled)').click();document.querySelector('#next-week').click();});await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W3');assert(await profit()<0,`expected loss, got ${await profit()}`);
 await p.locator('#hall-alter-confirm').click();assert((await p.locator('#hall-alter-error').textContent()).includes('現金流不足支付異動'));await p.locator('#hall-alter-cancel').click();
 assert(await p.locator('#hall-alter-toggle').isDisabled());for(const button of await p.locator('[data-hall-action]').all())assert(await button.isDisabled());
 await p.locator('[data-hall-action=split]').first().dispatchEvent('click');assert(await p.locator('#hall-alter-dialog').isHidden());await p.waitForTimeout(250);
 const before=await p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.equal(before.hallManagement.actions.length,0);assert(before.operatingExpenses.receipts.every(r=>!r.inputs.eventExpenses.length));
 await p.reload();await p.locator('#venue-data').waitFor();assert(await profit()<0);assert(await p.locator('#hall-alter-toggle').isDisabled());const after=await p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.deepEqual(after.hallManagement,before.hallManagement);assert.deepEqual(after.operatingExpenses,before.operatingExpenses);assert.deepEqual(errors,[]);console.log('PASS',width,'zero blocked, real profit unlocks, real fire loss locks every action, stale dialog/bypass rejected, reload and no charges');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
