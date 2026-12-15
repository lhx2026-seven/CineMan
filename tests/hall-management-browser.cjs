const {chromium}=require('playwright'),assert=require('node:assert/strict');
globalThis.CinemaRules=require('../assignment-rules.js');const P=require('../property-rules.js'),DB=require('../data/cinemas.json');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
let run;for(let n=0;n<1000;n++){const r='hall-management/'+n,p=P.draw(DB,'C04',r),a=CinemaRules.generate(DB,'C04',r,null,p.locationID);if(a.screenCount>=4&&a.screens.some(s=>s.type==='EXTRA'&&s.name.startsWith('IMAX'))){run=r;break;}}assert(run);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of[390,1440]){
 const p=await b.newPage({viewport:{width,height:1100},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let rules;Object.defineProperty(globalThis,'CinemaRules',{get:()=>rules,set:v=>rules={...v,seededRandom:seed=>(seed.startsWith('halls/board/v1/')||seed.startsWith('halls/building/v1/')||seed.startsWith('halls/contract/v1/'))?()=>.999999:v.seededRandom(seed)}});let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{get:()=>db,set:v=>db={...v,events:v.events.map(e=>({...e,condition:{cinemas:['off']}}))}});});
 await p.goto(`${base}/game.html?cinema=C04&fresh=1&run=${encodeURIComponent(run)}`);
 // Deterministic seed includes IMAX; production allocation stays unchanged.
 await p.locator('#venue-data').waitFor();await p.waitForFunction(()=>!document.body.classList.contains('page-entering'));await p.evaluate(async()=>{await CinemaSave.setEnabled(true);document.querySelector('[name=staffing]').dispatchEvent(new Event('input',{bubbles:true}));});
 async function saved(){await p.waitForTimeout(250);return p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));}
 async function next(){const before=await p.locator('.week-badge').textContent();await p.locator('#tab-films').click();if(await p.locator('.film-select:enabled').count())await p.locator('.film-select:enabled').first().click();await p.locator('#next-week').click();if(await p.locator('#ticket-confirm-dialog').isVisible())await p.locator('#ticket-confirm').click();await p.waitForFunction(before=>document.querySelector('.week-badge').textContent!==before,before);for(let i=0;i<4;i++){if(await p.locator('#payment-notice-dialog').isVisible())await p.locator('#payment-notice-ok').click();else if(await p.locator('#event-notice-dialog').isVisible())await p.locator('#event-notice-actions button').first().click();else break;}}
 assert(await p.locator('#hall-alter-toggle').isDisabled());await next();assert(Number((await p.locator('#annual-profit').textContent()).replaceAll(',',''))>0);assert(await p.locator('#hall-alter-toggle').isEnabled());
 const initial=await saved(),target=initial.allocation.screens.findIndex(s=>s.type==='EXTRA'&&s.name.startsWith('IMAX')),other=target===1?2:1;assert(target>=0);
 await p.locator('#venue-details-title').click();
 // Exercise classic scrollbars too; headless overlay scrollbars hide this class of shift.
 if(width===1440)await p.addStyleTag({content:'#venue-details-panel::-webkit-scrollbar{width:16px;height:16px}'});
 const geometry=()=>p.locator('#venue-profile,#hall-alter-toggle,#venue-details-panel,#venue-screens tr,#venue-screens td').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height,e.scrollWidth,e.clientWidth]}));
 const collapsed=await geometry();assert(await p.locator('.hall-action-buttons').first().isHidden());
 for(let i=0;i<4;i++){await p.locator('#hall-alter-toggle').click();assert.deepEqual(await geometry(),collapsed);}
 await p.locator('#hall-alter-toggle').click();assert.deepEqual(await geometry(),collapsed);assert.equal(await p.locator('#hall-alter-toggle').getAttribute('aria-expanded'),'true');
 const row=id=>p.locator(`#venue-screens tr[data-screen-id="${id}"]`);
 await row(target).locator('[data-hall-action=rename]').click();assert.equal(await p.locator('#hall-alter-message').textContent(),'改名每廳需支付$50,000。');await p.locator('#hall-rename-input').fill('星光廳');await p.locator('#hall-alter-cancel').click();assert.equal((await saved()).hallManagement.actions.length,0);
 await row(target).locator('[data-hall-action=rename]').click();await p.locator('#hall-rename-input').fill('星光廳');await p.locator('#hall-alter-confirm').click();assert((await row(target).textContent()).includes('星光廳'));assert.equal(await p.locator('[name=ticketExtra_IMAX]').inputValue(),initial.values.ticketExtra_IMAX);assert.equal((await saved()).hallManagement.actions.length,1);
 await p.reload();await p.locator('#venue-data').waitFor();assert((await row(target).textContent()).includes('星光廳'));await p.locator('#hall-alter-toggle').click();
 await row(target).locator('[data-hall-action=rename]').click();await p.locator('#hall-rename-input').fill('星光廳');await p.locator('#hall-alter-confirm').click();assert((await p.locator('#hall-alter-error').textContent()).includes('未變更'));await p.locator('#hall-alter-cancel').click();
 await row(target).locator('[data-hall-action=close]').click();assert.equal(await p.locator('#hall-alter-message').textContent(),'關閉每廳需支付$50,000。');await p.locator('#hall-alter-confirm').click();assert((await row(target).textContent()).includes('待關閉'));assert(await row(target).locator('[data-hall-action=close]').isDisabled());
 const physical=Number(await p.locator('#venue-screen-count').textContent());assert(physical>=2);

 await next();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W3');assert((await row(target).textContent()).includes('已關閉'));assert.equal(Number(await p.locator('#venue-screen-count').textContent()),physical);
 assert.equal(Number(await p.locator('#featured-share').getAttribute('max')),(physical-1)*6);
 let s=await saved(),receipt=s.operatingExpenses.receipts.at(-1);assert.equal(receipt.inputs.eventExpenses.reduce((n,e)=>n+e.amount,0),100000);assert.equal(receipt.amounts.other,Number(receipt.inputs.consumables));assert.equal(receipt.amounts.maintenance,Number(receipt.inputs.maintenance)+100000);assert.equal(receipt.inputs.staffing,Number(initial.values.staffing));assert.equal(s.rent.amount,initial.rent.amount);
 const ledger=structuredClone(s.operatingExpenses);await p.reload();await p.locator('#venue-data').waitFor();assert.deepEqual((await saved()).operatingExpenses,ledger);await p.locator('#hall-alter-toggle').click();
 await row(target).locator('[data-hall-action=reopen]').click();assert.equal(await p.locator('#hall-alter-title').textContent(),'重啟星光廳');assert.equal(await p.locator('#hall-alter-message').textContent(),'重啟每廳需支付$50,000。');await p.locator('#hall-alter-confirm').click();await row(other).locator('[data-hall-action=demolish]').click();await p.locator('#hall-alter-confirm').click();
 await next();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W4');assert.equal(await row(other).count(),0);assert(!(await row(target).textContent()).includes('已關閉'));assert.equal(Number(await p.locator('#venue-screen-count').textContent()),physical-1);
 s=await saved();const activeSeats=initial.allocation.totalSeats-initial.allocation.screens[target].size;for(const f of s.boxOffice.receipts.at(-1).films)assert.equal(f.dailyViewers,Math.round(f.rate*activeSeats*6*f.share*f.marketingFactor));assert.equal(s.operatingExpenses.receipts.at(-1).inputs.eventExpenses.reduce((n,e)=>n+e.amount,0),150000);assert.equal(s.rent.amount,initial.rent.amount);assert.deepEqual(s.allocation,initial.allocation);
 assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));assert.deepEqual(errors,[]);
 await p.locator('#venue-data').scrollIntoViewIfNeeded();await p.screenshot({path:`/tmp/hall-management-${width}.png`});console.log('PASS',width,'rename/cancel/unchanged validation, scheduled close/reopen/demolition, expenses once, physical operating costs/rent, reload and no overflow');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
