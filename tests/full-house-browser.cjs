const isolateRandomEvents=require('./helpers/isolate-random-events.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 for(const width of [390,1440])for(const [id,slug]of Object.entries({C01:'baogong',C02:'century',C03:'broadway',C04:'ylc',C05:'arthouse'})){
  const p=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const set=window.setInterval;window.slideTicks=[];window.setInterval=(fn,ms,...args)=>{if(ms===10000){slideTicks.push(fn);return 1000000+slideTicks.length;}return set(fn,ms,...args);};});
  await isolateRandomEvents(p);
  await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=full-house-${id}-${width}`);
  await p.locator('#venue-data').waitFor();await p.evaluate(()=>CinemaSave.setEnabled(true));
  await p.locator('#tab-films').click();await p.locator('.film-select').first().click();
  await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
  async function check(unlocked){
   // Three ticks reach the front-facing interior and rear-facing projection together.
   await p.evaluate(async()=>{for(let n=0;n<3;n++)await Promise.all(slideTicks.map(fn=>fn()));});
   for(const [selector,scene]of [['#cinema-exterior','interior'],['#cinema-counter','projection']]){
    const e=p.locator(selector);await e.scrollIntoViewIfNeeded();await e.evaluate(e=>e.decode());
    assert.equal(await e.getAttribute('data-asset'),`${slug}-${scene}${unlocked?'-full-house':''}.webp`);
    assert.equal(await e.evaluate(e=>e.complete&&e.naturalWidth>0),true);
    assert.equal((await e.getAttribute('alt')).includes('滿場'),unlocked);
   }
   assert.equal(await p.locator('.scene-dissolve').count(),2);
   assert.equal(await p.evaluate(()=>slideTicks.length),2);
   assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  }
  await check(false); // No prior year in 2022.
  for(const [year,profit,unlocked]of [[2023,1,true],[2023,0,false],[2023,-1,false],[2024,-1,false]]){
   await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
   await p.evaluate(async({year,profit})=>{
    const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));
    s.year=year;s.week=1;s.annualMeeting=null;
    let m=CinemaMovieRules.create(s.runId,s.allocation.screenCount);
    for(let w=1;w<=CinemaMovieRules.absoluteWeek(year,1);w++)m=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,m,2022+Math.floor((w-1)/50),(w-1)%50+1);
    s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,m);s.values.featuredFilm=m.current[0];
    for(const key of ['activation','boxOffice','distributor','foodRevenue','merchandise','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[key];
    s.eventState.annualProfits={2022:1,[year-1]:profit};await CinemaSave.save(s);
   },{year,profit});
   await p.reload();await p.locator('#venue-data').waitFor();await check(unlocked);
   if(unlocked){await p.locator('#cinema-exterior').screenshot({path:`/tmp/full-house-${slug}-front-${width}.png`});await p.locator('.counter-scene').screenshot({path:`/tmp/full-house-${slug}-rear-${width}.png`});}
  }
  assert.deepEqual(errors,[]);console.log('PASS',id,width,'2022 locked; prior profit unlock; zero/loss lock; older profit does not persist; both images decoded');await p.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
