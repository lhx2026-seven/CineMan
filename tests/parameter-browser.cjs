const isolateRandomEvents=require('./helpers/isolate-random-events.cjs');
const{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8050';
const common={posterPrice:[0,1000,50],figurePrice:[0,10000,50],staffing:[20000,400000,1000],foodCost:[0,400000,1000],marketing:[0,100000,5000],maintenance:[10000,200000,1000],consumables:[0,200000,1000],secondRunPrice:[60,200,10],popcornPrice:[20,200,10],drinkPrice:[20,100,10],exclusiveFoodPrice:[20,200,10],specialPrice:[400,600,10],specialPrice2:[400,600,10],specialPrice3:[400,600,10],specialPrice4:[400,600,10],specialPrice5:[400,600,10]};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const p=await b.newPage({reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
for(const id of ['C01','C02','C03','C04','C05']){await isolateRandomEvents(p);await p.goto(`${base}/game.html?cinema=${id}&run=sliders-${id}`);await p.locator('#venue-data').waitFor();const expected={...common,ticketFull:id==='C05'?[20,250,10]:[250,400,10]};
for(const[name,bounds]of Object.entries(expected)){const control=p.locator(`[name="${name}"]`);assert.equal(await control.getAttribute('type'),'range');assert.deepEqual(await control.evaluate(e=>[e.min,e.max,e.step].map(Number)),bounds);assert.equal(await control.inputValue(),String((/^(ticketFull|secondRunPrice|popcornPrice|drinkPrice|exclusiveFoodPrice)/.test(name)||name.startsWith('specialPrice')&&!['C02','C05'].includes(id))?bounds[0]+Math.round(Math.floor((bounds[1]-bounds[0])/bounds[2])/2)*bounds[2]:bounds[0]),`${id}/${name} starts at its intended tick`);}
for(const[name,bounds]of Object.entries({ticketExtra_IMAX:[400,600,10],ticketExtra_4DX:[500,600,10],ticketExtra_VIP:[300,1000,10]})){const control=p.locator(`[name="${name}"]`);if(await control.count()){assert.equal(await control.getAttribute('type'),'range');assert.deepEqual(await control.evaluate(e=>[e.min,e.max,e.step].map(Number)),bounds);assert.equal(await control.inputValue(),String(bounds[0]+Math.round(Math.floor((bounds[1]-bounds[0])/bounds[2])/2)*bounds[2]));}}
assert.equal(await p.locator('#budget-total').textContent(),'NT$30,000');await p.locator('[name="staffing"]').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('[name="staffing"]').inputValue(),'21000');assert.equal(await p.locator('#budget-total').textContent(),'NT$31,000');assert.equal(await p.locator('[name="staffing"]').getAttribute('aria-valuetext'),'NT$ 21,000');await p.evaluate(()=>CinemaManagement.setBudgetLocks({maintenance:true}));assert(await p.locator('[name="maintenance"]').isDisabled());await p.evaluate(()=>CinemaManagement.setBudgetLocks());
await p.locator('#tab-pricing').click();const price=p.locator(`[name="${id==='C02'?'secondRunPrice':'ticketFull'}"]`);await price.focus();await p.keyboard.press('ArrowRight');const value=id==='C02'?140:id==='C05'?150:340;assert.equal(await price.inputValue(),String(value));if(id!=='C02')assert.equal(await p.locator('[name="ticketAccessible"]').inputValue(),String(value/2));for(const name of ['ticketDiscount','ticketMorning','ticketAccessible'])assert(await p.locator(`[name="${name}"]`).evaluate(e=>e.readOnly));
for(const width of [320,390,1440]){await p.setViewportSize({width,height:1000});assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));}await p.locator('#panel-pricing').screenshot({path:`/tmp/slider-prices-${id}.png`});
if(id==='C04'){await p.evaluate(()=>CinemaSave.setEnabled(true));await price.fill('300');await p.locator('[name="popcornPrice"]').fill('80');await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');for(let attempt=0;attempt<100;attempt++){const saved=await p.evaluate(async()=>{const s=await CinemaSave.getByRun('sliders-C04');return s?.values.ticketFull==='300'&&s.values.popcornPrice==='80';});if(saved)break;assert(attempt<99,'latest ticket/food values must finish saving before reload');await p.waitForTimeout(50);}await p.reload();await p.locator('#venue-data').waitFor();assert.equal(await p.locator('[name="ticketFull"]').inputValue(),'300');assert.equal(await p.locator('[name="ticketAccessible"]').inputValue(),'150');assert.equal(await p.locator('[name="popcornPrice"]').inputValue(),'80');assert.equal(await p.locator('[name="popcornPrice"]').getAttribute('aria-valuetext'),'NT$ 80');await p.locator('#tab-films').click();await p.locator('[name="specialMovie"]').selectOption(await p.locator('.film-option input').first().inputValue());assert.equal(await p.locator('[name="specialPrice"]').inputValue(),'500');await p.locator('#add-special-screening').click();await p.locator('[name="specialMovie2"]').selectOption(await p.locator('.film-option input').nth(1).inputValue());assert.equal(await p.locator('[name="specialPrice2"]').inputValue(),'500');}
if(id==='C01'){
  await p.evaluate(()=>CinemaSave.setEnabled(true));
  const budgets=async()=>p.evaluate(()=>['staffing','foodCost','maintenance','marketing','consumables'].map(name=>{
    const input=document.querySelector('#management-form').elements[name];
    return [input.value,input.defaultValue,input.amountOutput.textContent];
  }));
  await p.click('#tab-budget');
  for(const [name,value] of Object.entries({staffing:85000,foodCost:33000,maintenance:21000,marketing:15000,consumables:4000})){
    await p.locator('[name='+name+']').fill(String(value));
  }
  const expected=await budgets();
  for(const [actual,fallback] of expected)assert.equal(actual,fallback);
  await p.evaluate(()=>document.querySelector('#management-form').reset());
  assert.deepEqual(await budgets(),expected);
  assert.equal(await p.textContent('#budget-total'),'NT$158,000');
  for(let attempt=0;attempt<100;attempt++){
    const saved=await p.evaluate(async()=>(await CinemaSave.getByRun('sliders-C01'))?.values.consumables);
    if(saved==='4000')break;
    assert(attempt<99,'budget save must finish before reload');
    await p.waitForTimeout(50);
  }
  await p.reload();await p.locator('#venue-data').waitFor();
  assert.deepEqual(await budgets(),expected);
}
console.log('PASS',id,'price sliders start at midpoint and budgets at min, keyboard step, displayed amount, derived prices, locks, dynamic fields, responsive layout');}
assert.deepEqual(errors,[]);console.log('PASS save/restore keeps legal slider values and recalculates derived prices');await b.close();})().catch(e=>{console.error(e);process.exit(1)});
