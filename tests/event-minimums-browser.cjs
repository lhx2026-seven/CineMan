const{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8190';
globalThis.CinemaRules=require('../assignment-rules.js');const P=require('../property-rules.js'),DB=require('../data/cinemas.json');
function seed(id,predicate){for(let n=0;n<10000;n++){const run='event-browser/'+n,p=P.draw(DB,id,run),a=CinemaRules.generate(DB,id,run,null,p.locationID);if(predicate(p,a))return run;}throw Error('no test seed');}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
async function open(event,id='C03',predicate=()=>true,width=390,allWeeks=false,setup=null){const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({event,allWeeks})=>{let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{configurable:true,get:()=>db,set:v=>{db={...v,events:v.events.map(e=>({...e,condition:e.id===event?(e.id==='eb002'?{staffBelow:6000}:allWeeks?{}:{calendar:[[2022,2,2]]}):{cinemas:['disabled-in-test']}}))};}});},{event,allWeeks});
 await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=${encodeURIComponent(seed(id,predicate))}`);await p.locator('#venue-data').waitFor();await p.waitForFunction(()=>document.body.classList.contains('page-entering')===false);await p.evaluate(()=>CinemaSave.setEnabled(true));
 assert(await p.locator('#event-notice-dialog').isHidden());
 if(setup?.high){await p.locator('#tab-budget').click();const halls=Number(await p.locator('#venue-screen-count').textContent()),minimum=setup.field==='staffing'?(halls+1)*setup.amount:setup.amount;await p.locator(`[name=${setup.field}]`).fill(String(minimum+50000));}
 await p.locator('#tab-films').click();await p.locator('.film-select').first().click();await p.locator('#next-week').click();await p.locator('#ticket-confirm').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');
 return{p,errors};}
async function save(p){await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');return p.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));}
async function notices(p,choice=0){const sequence=[];for(let i=0;i<5;i++){if(await p.locator('#payment-notice-dialog').isVisible()){sequence.push('payment');await p.locator('#payment-notice-ok').click();continue;}if(await p.locator('#event-notice-dialog').isVisible()){sequence.push('event');await p.locator('#event-notice-actions button').nth(choice).click();await p.locator('#event-notice-dialog').waitFor({state:'hidden'});continue;}break;}return sequence;}
async function next(p,w){w=Number((await p.locator('.week-badge').textContent()).match(/W(\d+)/)[1])+1;await notices(p);await p.locator('#tab-films').click();if(await p.locator('.film-select:enabled').count())await p.locator('.film-select:enabled').first().click();await p.locator('#next-week').click();if(await p.locator('#ticket-confirm-dialog').isVisible())await p.locator('#ticket-confirm').click();await p.waitForFunction(w=>document.querySelector('.week-badge').textContent===`2022 W${w}`,w);}
for(const [event,field,amount,high,width]of[['ea013','maintenance',500000,false,390],['ea014','maintenance',100000,true,1440],['eb010','staffing',12000,true,390]]){
 const {p,errors}=await open(event,'C03',()=>true,width,false,{field,amount,high}),input=p.locator(`[name=${field}]`),halls=Number(await p.locator('#venue-screen-count').textContent());
 const minimum=event==='eb010'?(halls+1)*amount:amount,old=(await save(p)).eventBudgetState.restore[field],originalMin=Number(old.min),originalMax=Number(old.max);

 const initial=Number(old.value);await notices(p);assert(await input.isEnabled());assert.equal(Number(await input.getAttribute('min')),minimum);assert.equal(Number(await input.inputValue()),Math.max(initial,minimum));assert(Number(await input.getAttribute('max'))>minimum);
 await p.locator('#tab-budget').click();const chosen=Math.max(initial,minimum)+10000;await input.fill(String(chosen));await input.dispatchEvent('input');await p.waitForTimeout(250);assert.equal(Number((await save(p)).values[field]),chosen);
 await p.reload();await p.locator('#venue-data').waitFor();assert(await input.isEnabled());assert.equal(Number(await input.getAttribute('min')),minimum);assert.equal(Number(await input.inputValue()),chosen);assert(Number(await input.getAttribute('max'))>=chosen);
 await next(p);assert.equal(Number(await input.getAttribute('min')),originalMin);assert.equal(Number(await input.getAttribute('max')),originalMax);assert.equal(Number(await input.inputValue()),Math.min(originalMax,Math.max(originalMin,chosen)));
 const after=await save(p);assert.equal(after.operatingExpenses.receipts.at(-1).inputs[field],chosen);assert.deepEqual(errors,[]);console.log('PASS',event,width,'editable minimum, higher amount retained, expanded maximum/reload, chosen cost and next-week range restoration');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
