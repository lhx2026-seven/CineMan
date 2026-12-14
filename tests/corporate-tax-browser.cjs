const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of[390,1440]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')console.error('browser:',msg.text());});
 // Deterministic festival cash exposes income that the old ticket-only formula omitted.
 await page.addInitScript(()=>{let db;Object.defineProperty(window,'CinemaEventDatabase',{get:()=>db,set:value=>{db={...value,events:value.events.map(e=>({...e,condition:e.id==='ee001'?{calendar:[[2022,2,2]]}:{cinemas:['test-excluded']}}))};}});});
 await page.goto(`${base}/game.html?cinema=C03&fresh=1&run=corporate-tax-${width}`);await page.locator('#venue-data').waitFor();await page.evaluate(()=>CinemaSave.setEnabled(true));await page.locator('#tab-films').click();await page.locator('.film-select').first().click();await page.locator('#next-week').click();await page.locator('#ticket-confirm').click();await page.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');
 for(let i=0;i<4;i++){if(await page.locator('#payment-notice-dialog').isVisible())await page.locator('#payment-notice-ok').click();else if(await page.locator('#event-notice-dialog').isVisible())await page.locator('#event-notice-actions button').first().click();else break;}
 async function check(){await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');const saved=await page.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));return page.evaluate(vatData=>{
  const read=id=>Number(document.querySelector('#'+id).textContent.replaceAll(',',''))||0;
  const income=read('annual-net-box-office')+read('annual-concessions')+read('annual-other-income'),expenses=['personnel','goods','maintenance','marketing','other','utilities','rent'].reduce((sum,k)=>sum+read('annual-'+k),0),profit=income-expenses;
  const vat=vatData.net,netProfit=profit-vat;const company=netProfit<=120000?0:Math.round(Math.min(netProfit*.2,(netProfit-120000)*.5));const raw=company+read('annual-net-box-office')*.075,tax=Math.sign(raw)*Math.round(Math.abs(raw))||0;
  return{income,expenses,vat,company,incomeTax:tax,tax:tax+vatData.payable,displayTax:-read('annual-income-tax'),profit,displayProfit:read('annual-profit'),displayPreTax:read('annual-pretax-profit')};
 },saved.vat.current);}
 const result=await check();assert(result.income>=2000000);assert(result.company>100000);assert.equal(result.displayTax,result.tax);assert.equal(result.displayProfit,result.profit-result.vat-result.incomeTax);
 await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');const before=await page.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.equal(before.vat.version,1);assert.equal(before.vat.current.net,result.vat);assert.equal(before.vat.settlements.length,0);assert(before.vat.current.output>0);assert.equal(await page.locator('#annual-vat, #annual-vat-status').count(),0);assert.equal(await page.locator('#report-annual .ledger-tax').count(),1);assert.equal((await page.locator('#report-annual .ledger-tax span').textContent()).trim(),'預扣稅金');assert.equal(result.displayPreTax-result.displayTax,result.displayProfit);assert(!/暫估應繳|結轉留抵/.test(await page.locator('#report-annual').textContent()));
 await page.reload();await page.locator('#venue-data').waitFor();assert.deepEqual(await check(),result);await page.locator('#tab-annual').click();assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 const after=await page.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));for(const key of['boxOffice','distributor','operatingExpenses','foodRevenue','merchandise'])assert.deepEqual(after[key],before[key]);assert.deepEqual(after.vat,before.vat);assert.deepEqual(errors,[]);
 console.log('PASS',width,'other-income-inclusive company tax, untouched entertainment, annual profit and immutable reload');
 await page.locator('#tab-films').click();await page.locator('.film-select').first().click();await page.locator('#next-week').click();await page.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W3');const nextWeekTax=await check();assert.equal(nextWeekTax.displayTax,nextWeekTax.tax);assert.equal(nextWeekTax.displayPreTax-nextWeekTax.displayTax,nextWeekTax.displayProfit);
 const nextWeekSave=await page.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.equal(nextWeekSave.vat.closed,false);assert.equal(nextWeekSave.vat.settlements.length,0);assert.equal(nextWeekSave.boxOffice.receipts.length,before.boxOffice.receipts.length+1);
 console.log('PASS',width,'next week refreshes cumulative VAT provision before year-end without repeated settlements');

 if(width===390){
  const ledgerBefore=await page.evaluate(async()=>{
   const saved=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));saved.year=2023;saved.week=1;saved.annualMeeting=null;
   let movies=CinemaMovieRules.create(saved.runId,saved.allocation.screenCount);for(let n=1;n<=51;n++)movies=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,movies,2022+Math.floor((n-1)/50),(n-1)%50+1);saved.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,movies);saved.values.featuredFilm=movies.current[0];
   saved.boxOffice={version:1,lastSettledWeek:50,receipts:[],totalsByMovie:{MV0001:5000000},byYear:{2022:5000000}};saved.operatingExpenses=CinemaOperatingExpenses.create();
   for(let week=1;week<=50;week++){
    const ticket={earnedAt:week,bookedAt:week+1,total:100000,films:[{id:'MV0001',gross:100000}],...(week===50?{accountingYear:2022}:{})};saved.boxOffice.receipts.push(ticket);
    saved.operatingExpenses=CinemaOperatingExpenses.advance(saved.operatingExpenses,ticket,{staffing:30000,foodCost:10000,maintenance:10000,marketing:10000,consumables:0},{earnedAt:week,bookedAt:week+1,items:{poster:{produced:0,price:0},figure:{produced:0,price:0}}});
   }
   delete saved.distributor;delete saved.activation;saved.eventState.annualProfits[2022]=987654321;saved.eventState.annualFinancials={2022:{income:1,expenses:1}};await CinemaSave.save(saved);return{boxOffice:saved.boxOffice,operatingExpenses:saved.operatingExpenses};
  });
  await page.reload();await page.locator('#venue-data').waitFor();await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
  const migrated=await page.evaluate(async()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));
  assert.equal(migrated.eventState.annualFinancials[2022].taxVersion,3);assert.notEqual(migrated.eventState.annualProfits[2022],987654321);
  const expected=await page.evaluate(s=>CinemaFinancialTotals.annualTrend(2022,s).points.at(-1).profit,migrated);assert.equal(migrated.eventState.annualProfits[2022],expected);assert.deepEqual(migrated.operatingExpenses,ledgerBefore.operatingExpenses);assert.deepEqual(migrated.boxOffice.receipts.map(r=>[r.earnedAt,r.total]),ledgerBefore.boxOffice.receipts.map(r=>[r.earnedAt,r.total]));assert.deepEqual(errors,[]);
  console.log('PASS complete prior-year tax-summary migration/version without rewriting historical receipt amounts');
 }
 await page.close();
}
await browser.close();})().catch(error=>{console.error(error);process.exit(1)});
