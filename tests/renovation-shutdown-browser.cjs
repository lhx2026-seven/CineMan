const{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8190';
globalThis.CinemaRules=require('../assignment-rules.js');const P=require('../property-rules.js'),DB=require('../data/cinemas.json');
function seed(id,predicate){for(let n=0;n<10000;n++){const run='event-browser/'+n,p=P.draw(DB,id,run),a=CinemaRules.generate(DB,id,run,null,p.locationID);if(predicate(p,a))return run;}throw Error('no test seed');}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
async function open(event,id='C03',predicate=()=>true,width=390,allWeeks=false){const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({event,allWeeks})=>{let db;Object.defineProperty(globalThis,'CinemaEventDatabase',{configurable:true,get:()=>db,set:v=>{db={...v,events:v.events.map(e=>({...e,condition:e.id===event?(e.id==='eb002'?{staffBelow:6000}:allWeeks?{}:{calendar:[[2022,2,2]]}):['ef001','ea011','eb008'].includes(e.id)?{calendar:[[2022,3,6]]}:{cinemas:['disabled-in-test']}}))};}});},{event,allWeeks});
 await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=${encodeURIComponent(seed(id,predicate))}`);await p.locator('#venue-data').waitFor();await p.waitForFunction(()=>document.body.classList.contains('page-entering')===false);await p.evaluate(()=>CinemaSave.setEnabled(true));
 assert(await p.locator('#event-notice-dialog').isHidden());
 await p.locator('#tab-films').click();await p.locator('.film-select').first().click();await p.locator('#next-week').click();await p.locator('#ticket-confirm').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');
 return{p,errors};}
async function save(p){await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');return p.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));}
async function notices(p,choice=0){const sequence=[];for(let i=0;i<5;i++){if(await p.locator('#payment-notice-dialog').isVisible()){sequence.push('payment');await p.locator('#payment-notice-ok').click();continue;}if(await p.locator('#event-notice-dialog').isVisible()){sequence.push('event');await p.locator('#event-notice-actions button').nth(choice).click();await p.locator('#event-notice-dialog').waitFor({state:'hidden'});continue;}break;}return sequence;}
async function next(p,w){w=Number((await p.locator('.week-badge').textContent()).match(/W(\d+)/)[1])+1;await notices(p);await p.locator('#tab-films').click();if(await p.locator('.film-select:enabled').count())await p.locator('.film-select:enabled').first().click();await p.locator('#next-week').click();if(await p.locator('#ticket-confirm-dialog').isVisible())await p.locator('#ticket-confirm').click();await p.waitForFunction(w=>document.querySelector('.week-badge').textContent===`2022 W${w}`,w);}
// Decisions block progress; ec003 immediately shifts staffing and adds 10000 payroll once.

for(const id of ['ec012','ec018'])for(const width of [390,1440]){
 const{p,errors}=await open(id,'C03',property=>property.rentalActive,width);await notices(p);const initial=await save(p),halls=Number(await p.locator('#venue-screen-count').textContent());await next(p,3);
 for(let week=3;week<=6;week++){
  await notices(p);assert.equal(await p.locator('.film-select:enabled').count(),0);assert(await p.locator('#next-week').isEnabled());if(week===4){await p.reload();await p.locator('#venue-data').waitFor();assert.equal(await p.locator('.film-select:enabled').count(),0);}
  await next(p,week+1);const s=await save(p);assert.equal(s.boxOffice.receipts.at(-1).total,0);assert.equal(s.foodRevenue.receipts.at(-1).gross,0);assert.equal(s.merchandise.receipts.at(-1).total,0);assert(s.eventState.frames.at(-1).plannedShutdown);assert.equal(s.annualMeeting,null);assert(!s.eventState.draws.some(d=>d.week>=3&&d.week<=6));
 }
 assert((await p.locator('.film-select:enabled').count())>0);assert(await p.locator('#next-week').isDisabled());const result=await save(p),effects=result.eventState.effects.filter(e=>e.source===`${id}/2`),boost=effects.find(e=>e.kind==='attendance');assert(result.rent.receipts.some(r=>r.week===4&&r.amount>0));assert.equal(boost.start,7);assert.equal(boost.end,30);assert.deepEqual(errors,[]);console.log('PASS',id,width,'four shutdown weeks without film selection, zero revenue, frozen reload, planned-work marker and 24-week boost after reopening');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
