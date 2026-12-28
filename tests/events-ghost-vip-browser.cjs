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

for(const id of ['ea021','ea022','ea023'])for(const choice of id==='ea021'?[0]:[0,1]){
 const {p,errors}=await open(id);assert(await p.locator('#event-notice-dialog').isVisible());
 assert((await p.locator('#event-notice-dialog').textContent()).includes(({ea021:'櫃檯清點現金點到冥紙',ea022:'股東引介知名風水老師',ea023:'VIP廳上演活春宮畫面流出'})[id]));
 await notices(p,choice);const before=await save(p);
 assert.equal(before.eventState.draws.at(-1).id,id);
 await next(p,2);await notices(p);const after=await save(p);
 const expense=after.operatingExpenses.receipts.find(r=>r.earnedAt===2);
 if(id==='ea021'){
  assert.equal(after.boxOffice.receipts.find(r=>r.earnedAt===2).netLoss,10000);
  assert.equal(after.distributor.receipts.filter(r=>r.type==='cashLoss').length,1);
  assert.equal(after.distributor.receipts.find(r=>r.type==='cashLoss').net,-10000);
 }else{
  assert.equal(expense.inputs.eventAdjustments.other,choice===1?100000:0);
  if(id==='ea023')assert.equal(after.eventState.receipts.find(r=>r.earnedAt===2).gross,choice===1?200000:0);
 }
 await p.reload();await p.locator('#venue-data').waitFor();await notices(p);
 const restored=await save(p);assert.deepEqual(restored.distributor,after.distributor);assert.deepEqual(restored.operatingExpenses,after.operatingExpenses);assert.deepEqual(restored.eventState,after.eventState);
 assert.deepEqual(errors,[]);console.log('PASS',id,'choice',choice,'dialog, expense/income, post-share cash loss and reload');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
