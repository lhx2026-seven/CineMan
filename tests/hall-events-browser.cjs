const{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8190';
globalThis.CinemaRules=require('../assignment-rules.js');const P=require('../property-rules.js'),DB=require('../data/cinemas.json');
function seed(id,predicate){for(let n=0;n<10000;n++){const run='event-browser/'+n,p=P.draw(DB,id,run),a=CinemaRules.generate(DB,id,run,null,p.locationID);if(predicate(p,a))return run;}throw Error('no test seed');}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
async function open(event,id='C03',predicate=()=>true,width=390,allWeeks=false){const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({event,allWeeks})=>{let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{configurable:true,get:()=>db,set:v=>{db={...v,events:v.events.map(e=>({...e,condition:e.id===event?(e.id==='eb002'?{staffBelow:6000}:allWeeks?{}:{calendar:[[2022,2,2]]}):{cinemas:['disabled-in-test']}}))};}});},{event,allWeeks});
 await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=${encodeURIComponent(seed(id,predicate))}`);await p.locator('#venue-data').waitFor();await p.waitForFunction(()=>document.body.classList.contains('page-entering')===false);await p.evaluate(()=>CinemaSave.setEnabled(true));
 assert(await p.locator('#event-notice-dialog').isHidden());
 await p.locator('#tab-films').click();await p.locator('.film-select').first().click();await p.locator('#next-week').click();await p.locator('#ticket-confirm').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');
 return{p,errors};}
async function save(p){await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');return p.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));}
async function notices(p,choice=0){const sequence=[];for(let i=0;i<5;i++){if(await p.locator('#payment-notice-dialog').isVisible()){sequence.push('payment');await p.locator('#payment-notice-ok').click();continue;}if(await p.locator('#event-notice-dialog').isVisible()){sequence.push('event');await p.locator('#event-notice-actions button').nth(choice).click();await p.locator('#event-notice-dialog').waitFor({state:'hidden'});continue;}break;}return sequence;}
async function next(p,w){w=Number((await p.locator('.week-badge').textContent()).match(/W(\d+)/)[1])+1;await notices(p);await p.locator('#tab-films').click();if(await p.locator('.film-select:enabled').count())await p.locator('.film-select:enabled').first().click();await p.locator('#next-week').click();if(await p.locator('#ticket-confirm-dialog').isVisible())await p.locator('#ticket-confirm').click();await p.waitForFunction(w=>document.querySelector('.week-badge').textContent===`2022 W${w}`,w);}
// Decisions block progress; ec003 immediately shifts staffing and adds 10000 payroll once.

for(const width of[390,1440])for(const choice of[0,1]){
 const{p,errors}=await open('ec019','C03',()=>true,width);
 const before={};for(const name of ['staffing','maintenance','consumables'])before[name]=await p.locator(`[name=${name}]`).inputValue();
 const mins=await p.evaluate(()=>Object.fromEntries(['staffing','maintenance'].map(n=>[n,document.querySelector(`[name=${n}]`).min])));
 await notices(p,choice);for(const name of ['staffing','maintenance']){assert.equal(await p.locator(`[name=${name}]`).inputValue(),mins[name]);assert(await p.locator(`[name=${name}]`).isDisabled());}
 assert.equal(await p.locator('[name=consumables]').inputValue(),choice===0?'100000':before.consumables);assert.equal(await p.locator('[name=consumables]').isDisabled(),choice===0);
 await p.reload();await p.locator('#venue-data').waitFor();assert(await p.locator('[name=staffing]').isDisabled());await next(p,3);
 const s=await save(p);assert.equal(s.boxOffice.receipts.at(-1).total,0);assert.equal(s.foodRevenue.receipts.at(-1).gross,0);assert.equal(s.merchandise.receipts.at(-1).total,0);if(s.activation)assert.equal(s.activation.receipts.at(-1).gross,0);
 const expense=s.operatingExpenses.receipts.at(-1);assert.equal(expense.inputs.staffing,Number(mins.staffing));assert.equal(expense.inputs.maintenance,Number(mins.maintenance));assert.equal(expense.inputs.consumables,choice===0?100000:Number(before.consumables));assert(await p.locator('[name=staffing]').isEnabled());assert.deepEqual(errors,[]);console.log('PASS',width,'ec019 choice',choice+1,'all revenue zero, minimum budgets, consumables, next-week booking, expiry and reload');await p.close();
}
for(const width of[390,1440]){
 const{p,errors}=await open('ec020','C03',()=>true,width);await notices(p);await p.waitForFunction(()=>!document.querySelector('#annual-meeting-section').hidden);const s=await save(p);assert(s.annualMeeting.early);assert.equal(s.annualMeeting.virtualAt,2);assert.equal(s.boxOffice.receipts.length,1);assert((await p.locator('#next-week').textContent()).includes('退出'));await p.reload();await p.locator('#venue-data').waitFor();assert(await p.locator('#annual-meeting-section').isVisible());assert.deepEqual(errors,[]);await p.locator('#next-week').click();await p.waitForURL('**/index.html');console.log('PASS',width,'ec020 immediate annual settlement, no extra week, reload and exit');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
