const isolate=require('./helpers/isolate-random-events.cjs'),{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [390,1440].filter(w=>!process.env.CINEMAN_TEST_WIDTH||w===Number(process.env.CINEMAN_TEST_WIDTH)))for(const id of ['C01','C02','C03','C04','C05'].filter(id=>!process.env.CINEMAN_TEST_CINEMA||id===process.env.CINEMAN_TEST_CINEMA)){
 const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce',acceptDownloads:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await isolate(p);
 await p.addInitScript(()=>{const original=window.setInterval;window.setInterval=(fn,ms,...args)=>ms===10000?0:original(fn,ms,...args);});
 await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=final-${id}-${width}`);await p.locator('#venue-data').waitFor();await p.evaluate(()=>CinemaSave.setEnabled(true));await p.locator('#tab-films').click();await p.locator('.film-select').first().click();await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
 await p.evaluate(async id=>{const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));s.year=2026;s.week=50;s.annualMeeting=null;let m=CinemaMovieRules.create(s.runId,s.allocation.screenCount);for(let w=1;w<=250;w++)m=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,m,2022+Math.floor((w-1)/50),(w-1)%50+1);s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,m);s.values.featuredFilm=m.current[0];for(const key of ['activation','boxOffice','distributor','foodRevenue','merchandise','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[key];s.eventState.annualProfits=Object.fromEntries([2022,2023,2024,2025].map(y=>[y,id==='C01'?-100:100]));await CinemaSave.save(s);},id);
 await p.reload();await p.locator('#venue-data').waitFor();
 if(await p.locator('#payment-notice-dialog').isVisible())await p.locator('#payment-notice-ok').click();
 while(await p.locator('#event-notice-dialog').isVisible())await p.locator('#event-notice-actions button').filter({hasText:'了解'}).click();
 await p.locator('#tab-films').click();const select=p.locator('.film-option:not([hidden]) .film-select');if(await select.count())await select.first().click();
 await p.locator('#next-week').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2026年度會議');assert((await p.locator('#next-week').textContent()).includes('結束營運'));
 await p.evaluate(()=>{const show=CinemaFinal.show;CinemaFinal.show=model=>{window.finalModel=model;return show(model);};});
 await p.locator('#next-week').click();await p.locator('#final-screen').waitFor({state:'visible'});
 const expected=await p.evaluate(()=>CinemaFinal.responseID(Object.fromEntries(finalModel.years.map(y=>[y.year,y.profit]))));assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),expected);
 assert.equal(await p.locator('#final-response').textContent(),await p.evaluate(id=>CinemaFinalResponses[id].text,expected));
 assert.equal(await p.locator('body').getAttribute('data-visual-year'),'2026');assert.equal(await p.locator('#final-screen video[src]').count(),0);
 assert(!await p.locator('#final-screen').evaluate(e=>e.scrollWidth>e.clientWidth));await p.screenshot({path:`/tmp/final-${id}-${width}.png`});
 await p.locator('#final-open-report').click();assert.equal(await p.locator('#final-slide-label').textContent(),'1 / 4');
 for(let n=1;n<4;n++)await p.locator('#final-next').click();assert.equal(await p.locator('#final-slide-label').textContent(),'4 / 4');assert(await p.locator('#final-next').isDisabled());await p.locator('#final-prev').click();
 const downloadPromise=p.waitForEvent('download');await p.locator('#final-export-page').click();const download=await downloadPromise;const file=await download.path();const bytes=fs.readFileSync(file);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
 const allPromise=p.waitForEvent('download');await p.locator('#final-export-all').click();const allDownload=await allPromise,all=fs.readFileSync(await allDownload.path());assert.equal(all.readUInt32BE(20),3600);if(id==='C04'&&width===1440){fs.mkdirSync('/workspace/previews/final',{recursive:true});await allDownload.saveAs('/workspace/previews/final/YLC-five-year-sample.png');}
 await p.screenshot({path:`/tmp/final-report-${id}-${width}.png`});await p.locator('#final-back').click();await p.keyboard.press('Escape');assert(await p.locator('#final-screen').isVisible());
 await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');const state=await p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.equal(state.year,2026);assert.equal(state.week,50);assert.equal(state.annualMeeting.completed,true);assert.equal(state.movies.lastWeek,250);
 await p.reload();await p.locator('#final-screen').waitFor({state:'visible'});assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),expected);
 if(id==='C04'&&width===1440){
  for(const [values,response]of [[[-1,-1,-1,-1,-1],'fin01'],[[1,1,1,1,-1],'fin02'],[[-1,-1,-1,-1,0],'fin03']]){
   await p.evaluate(async values=>{const profits=Object.fromEntries(values.map((value,i)=>[2022+i,value]));await CinemaFinal.show({cinema:{name:'YLC影城',color:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()},years:values.map((profit,i)=>({year:2022+i,profit,gross:1000})),profit:values.reduce((a,b)=>a+b,0),gross:5000,complete:true,ranking:[],responseID:CinemaFinal.responseID(profits),secondRun:false});},values);
   assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),response);assert.equal(await p.locator('#final-response').textContent(),await p.evaluate(id=>CinemaFinalResponses[id].text,response));
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS',id,width,'2026 final flow, exact response, themed full screen, four slides, PNG downloads, reload, no 2027');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
