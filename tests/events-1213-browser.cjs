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
for(const [event,width,high]of(process.env.CINEMAN_TEST_END_ONLY?[]:[['eb015',390,false],['eb016',1440,true]])){
 const {p,errors}=await open(event,'C03',()=>true,width),input=p.locator('[name=staffing]');
 const originalMin=Number(await input.getAttribute('min')),halls=Number(await p.locator('#venue-screen-count').textContent()),minimum=(halls+1)*(event==='eb015'?12000:15000);
 if(high)await input.evaluate((e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));},minimum+50000);
 await notices(p,0);assert(await input.isEnabled());assert.equal(Number(await input.getAttribute('min')),minimum);assert.equal(Number(await input.inputValue()),high?minimum+50000:Math.max(originalMin,minimum));
 const chosen=Math.max(minimum+10000,high?minimum+50000:0);await p.locator('#tab-budget').click();await input.fill(String(chosen));await input.dispatchEvent('input');await save(p);
 await p.reload();await p.locator('#venue-data').waitFor();assert(await input.isEnabled());assert.equal(Number(await input.getAttribute('min')),minimum);assert.equal(Number(await input.inputValue()),chosen);
 await next(p);assert.equal(Number(await input.getAttribute('min')),originalMin);const after=await save(p);assert.equal(after.operatingExpenses.receipts.at(-1).inputs.staffing,chosen);assert.equal(Number(await input.inputValue()),chosen);assert.deepEqual(errors,[]);
 console.log('PASS',event,width,'editable threshold, preserve higher budget, reload, actual payroll and next-week minimum release');await p.close();
}
if(!process.env.CINEMAN_TEST_END_ONLY){
 const {p,errors}=await open('ef008','C03',()=>true,390);await notices(p,1);await p.locator('#tab-budget').click();
 const inputs={};for(const [name,value]of[['staffing',60000],['foodCost',100000],['maintenance',50000]]){const input=p.locator(`[name=${name}]`);await input.fill(String(value));await input.dispatchEvent('input');inputs[name]=value;}
 await save(p);await p.reload();await p.locator('#venue-data').waitFor();await next(p);const saved=await save(p),receipt=saved.operatingExpenses.receipts.at(-1);
 assert.equal(receipt.inputs.staffing,inputs.staffing);assert.equal(receipt.amounts.personnel,66000+receipt.inputs.specialSessions*500);assert.equal(receipt.amounts.maintenance,55000);assert.equal(receipt.inputs.costFactors.goods,1.1);
 assert.deepEqual(errors,[]);console.log('PASS ef008 choice, unchanged sliders, direct 1.1 payroll/maintenance and frozen receipt reload');await p.close();
}
{
 const {p,errors}=await open('ef007','C03',()=>true,1440);await notices(p);await p.waitForFunction(()=>!document.querySelector('#annual-meeting-section').hidden);assert((await p.locator('#next-week').textContent()).trim().startsWith('退出'));
 const before=await save(p);assert(before.annualMeeting.early);assert.equal(before.week,2);await p.reload();await p.locator('#venue-data').waitFor();assert((await p.locator('#next-week').textContent()).trim().startsWith('退出'));assert.deepEqual(errors,[]);console.log('PASS ef007 immediate annual meeting, exit button and restored termination');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
