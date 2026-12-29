const {chromium}=require('playwright'),assert=require('node:assert/strict'),isolate=require('./helpers/isolate-random-events.cjs');
global.CinemaRules=require('../assignment-rules.js');const P=require('../property-rules.js'),DB=require('../data/cinemas.json');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:3011';
function seed(){for(let i=0;i<1000;i++){const run='steps/'+i,p=P.draw(DB,'C04',run),a=CinemaRules.generate(DB,'C04',run,null,p.locationID);if(a.screens.some(s=>s.type==='EXTRA'))return run;}throw Error('no extra hall seed');}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [320,390,1440]){
 const page=await b.newPage({viewport:{width,height:1100},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await isolate(page);
 await page.goto(`${base}/game.html?cinema=C04&fresh=1&run=${encodeURIComponent(seed())}`);await page.locator('#venue-data').waitFor();await page.waitForFunction(()=>!document.body.classList.contains('page-entering'));await page.evaluate(()=>CinemaSave.setEnabled(true));
 async function adjust(name){const input=page.locator(`[name="${name}"]`);const before=Number(await input.inputValue()),step=Number(await input.getAttribute('step'));const plus=page.locator(`button[aria-controls="amount-${name}"][data-direction="1"]`),minus=page.locator(`button[aria-controls="amount-${name}"][data-direction="-1"]`);await plus.click();assert.equal(Number(await input.inputValue()),before+step);await minus.click();assert.equal(Number(await input.inputValue()),before);return{input,plus,minus};}
 const staffing=await adjust('staffing');assert(await staffing.minus.isDisabled());await staffing.plus.click();assert.equal(await page.locator('#budget-total').textContent(),'NT$31,000');
 const layout=await staffing.input.evaluate(e=>{const range=e.getBoundingClientRect(),buttons=e.amountButtons.map(b=>b.getBoundingClientRect()),output=e.amountOutput.getBoundingClientRect();return{aligned:Math.abs(buttons[0].left-range.left)<2&&Math.abs(buttons[1].right-range.right)<2,separate:buttons[0].right<=output.left&&output.right<=buttons[1].left};});assert(layout.aligned);assert(layout.separate);
 await page.locator('#tab-pricing').click();const full=await adjust('ticketFull');assert.equal(Number(await page.locator('[name=ticketAccessible]').inputValue()),Number(await full.input.inputValue())/2);
 assert(await full.input.evaluate(e=>{const r=e.getBoundingClientRect(),[m,p]=e.amountButtons.map(b=>b.getBoundingClientRect());return m.right<=r.left&&r.right<=p.left;}));
 for(const name of ['popcornPrice','drinkPrice'])await adjust(name);
 for(const kind of ['poster','figure']){await page.locator(`[name=${kind}Enabled]`).check();const item=await adjust(kind+'Price');assert(await item.minus.isDisabled());}
 const extras=await page.locator('[name^=ticketExtra_]').evaluateAll(es=>es.filter(e=>!e.matches(':disabled')).map(e=>e.name));assert(extras.length);
 for(const name of extras){const x=await adjust(name);assert(await x.input.evaluate(e=>{const output=e.amountOutput.getBoundingClientRect(),minus=e.amountButtons[0].getBoundingClientRect(),plus=e.amountButtons[1].getBoundingClientRect();return output.right<=minus.left&&minus.right<=plus.left;}));}
 assert.equal(await page.locator('#panel-films .amount-step').count(),0);assert(await page.locator('#special-ticket-fields .amount-value').evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth)));
 await full.input.fill(await full.input.getAttribute('max'));assert(await full.plus.isDisabled());
 for(let n=0;n<100;n++){const saved=await page.evaluate(async()=>{const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));return s?.values.ticketFull===document.querySelector('[name=ticketFull]').max;});if(saved)break;assert(n<99,'latest price must finish saving');await page.waitForTimeout(50);}await page.reload();await page.locator('#venue-data').waitFor();await page.waitForFunction(()=>!document.body.classList.contains('page-entering')&&!document.querySelector('#management-form').inert);await page.locator('#tab-pricing').click();assert.equal(await page.locator('[name=ticketFull]').inputValue(),await full.input.getAttribute('max'));assert(await page.locator('button[aria-controls=amount-ticketFull][data-direction="1"]').isDisabled());
 assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));assert.deepEqual(errors,[]);
 if(width===390){await page.locator('#panel-pricing').screenshot({path:'/workspace/scratch/final-steps-pricing.png'});await page.locator('#tab-budget').click();await page.locator('#panel-budget').screenshot({path:'/workspace/scratch/final-steps-budget.png'});}
 console.log('PASS',width,'buttons, one-tick values, totals, derived prices, limits, dynamic special halls, alignment, scope, save/reload');await page.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
