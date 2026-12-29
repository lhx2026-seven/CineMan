const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:3011';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 for(const width of [390,1440])for(const choice of ['1','2']){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{configurable:true,get:()=>db,set:value=>{db={...value,events:value.events.map(e=>({...e,enabled:e.id==='eb017',weight:1}))};}});});
  await page.goto(`${base}/game.html?cinema=C03&fresh=1&run=eb017-${width}-${choice}`);await page.locator('#venue-data').waitFor();await page.evaluate(()=>CinemaSave.setEnabled(true));
  async function next(week){await page.locator('#tab-films').click();if(await page.locator('.film-select:enabled').count())await page.locator('.film-select:enabled').first().click();await page.locator('#next-week').click();if(await page.locator('#ticket-confirm-dialog').isVisible())await page.locator('#ticket-confirm').click();await page.waitForFunction(w=>document.querySelector('.week-badge').textContent===`2022 W${w}`,week);if(await page.locator('#payment-notice-dialog').isVisible())await page.locator('#payment-notice-ok').click();}
  async function save(){await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');return page.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));}
  await next(2);assert(await page.locator('#event-notice-dialog').isHidden());await save();
  await page.evaluate(async()=>{
   const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run')),quantity=s.allocation.screenCount*100000+1;
   s.merchandise=CinemaMerchandise.advance(CinemaMerchandise.create(),{earnedAt:1,bookedAt:2,films:[{dailyViewers:quantity,specialViewers:0}]},{posterEnabled:true,posterQuantity:quantity,posterPrice:0,figureEnabled:false,figureQuantity:0,figurePrice:0},s.runId);
   s.eventState.throughWeek=1;await CinemaSave.save(s);
  });
  await page.reload();await page.locator('#venue-data').waitFor();await page.locator('#event-notice-dialog').waitFor();
  assert((await page.locator('#event-notice-dialog').textContent()).includes('員工認為外務過多，排班意願低落'));
  const staffing=page.locator('[name=staffing]'),prior=await staffing.inputValue();await page.locator('#event-notice-actions button').nth(Number(choice)-1).click();const selected=await save();
  assert.equal(selected.eventState.draws.at(-1).id,'eb017');assert.equal(selected.eventState.draws.at(-1).choice,choice);
  assert.equal(await staffing.isDisabled(),choice==='1');if(choice==='1')assert(await staffing.evaluate(e=>e.amountButtons.every(b=>b.disabled)));if(choice==='1')assert.equal(Number(await staffing.inputValue()),(selected.allocation.screenCount+1)*15000);
  await page.reload();await page.locator('#venue-data').waitFor();assert(await page.locator('#event-notice-dialog').isHidden());assert.equal(await staffing.isDisabled(),choice==='1');
  await page.evaluate(()=>CinemaEventDatabase.events.find(e=>e.id==='eb017').enabled=false);await next(3);const after=await save();assert(await staffing.isEnabled());assert.equal(await staffing.inputValue(),prior);
  assert.equal(after.foodRevenue.receipts.at(-1).eventAdjustment.factor,choice==='1'?2:.1);
  if(choice==='1')assert.equal(after.operatingExpenses.receipts.at(-1).inputs.staffing,(selected.allocation.screenCount+1)*15000);
  assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));assert.deepEqual(errors,[]);
  console.log('PASS EB017',width,'choice',choice,'real merchandise trigger, lock/reload, food multiplier and expiry');await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
