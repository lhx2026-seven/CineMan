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
 await p.evaluate(()=>{const show=CinemaFinal.show;CinemaFinal.show=(model,options)=>{window.finalModel=model;return show(model,options);};});
 assert.equal(await p.locator('#final-screen video[src]').count(),0);
 if(width===1440||id!=='C01')await p.emulateMedia({reducedMotion:'no-preference'});
 await p.locator('#next-week').click();await p.locator('#final-screen').waitFor({state:'visible'});
 const expected=await p.evaluate(()=>CinemaFinal.responseID(Object.fromEntries(finalModel.years.map(y=>[y.year,y.profit]))));assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),expected);
 assert.equal(await p.locator('#final-response').textContent(),await p.evaluate(id=>CinemaFinalResponses[id].text,expected));
 assert.equal(await p.locator('body').getAttribute('data-visual-year'),'2026');
 const video=p.locator('#final-film video');
 assert(await video.evaluate(v=>!v.controls&&!v.loop&&v.playsInline&&getComputedStyle(v).pointerEvents==='none'));
 if(id==='C02'&&width===390){
   await video.evaluate(v=>{v.play=()=>Promise.reject(new DOMException('blocked','NotAllowedError'));});
   await p.click('#final-replay');
   await p.locator('#final-film-status').filter({hasText:'請按「再看一眼」'}).waitFor({timeout:3000});
   await video.evaluate(v=>{delete v.play;});
   await p.click('#final-replay');
 }
 if(width===390&&id==='C01'){
   assert.equal(await video.getAttribute('src'),null);
   await p.click('#final-replay');
 }
 await p.waitForFunction(()=>document.querySelector('#final-film video').currentTime>0,null,{timeout:6000});
 const slug={C01:'baogong',C02:'century',C03:'broadway',C04:'ylc',C05:'arthouse'}[id];
 assert.equal((await video.getAttribute('src')).split('?')[0],'assets/endings/'+slug+'.mp4');if(id==='C04')assert((await video.getAttribute('src')).includes('?v=1f33dca7f0a2'));
 assert.equal(await video.evaluate(v=>v.videoWidth),1280);
 assert(await p.locator('#final-response').isVisible());
 assert.equal(await p.locator('#final-open-report').textContent(),'點點滴滴');
 assert.equal(await p.locator('#final-replay').textContent(),'再看一眼');
 const actions=await p.locator('#final-ending .final-actions button').evaluateAll(buttons=>buttons.map(button=>{
   const {top,width,height}=button.getBoundingClientRect(),style=getComputedStyle(button);
   return {top,width:Math.round(width),height,color:style.color,background:style.background,border:style.border};
 }));
 assert.equal(actions.length,2);
 assert.deepEqual(actions[0],actions[1]);
 const filmRect=await video.boundingBox(),copyRect=await p.locator('#final-response').boundingBox();
 assert(width===390?filmRect.y+filmRect.height<=copyRect.y:filmRect.x+filmRect.width<=copyRect.x);
 if(id==='C02'){
   await p.mouse.move(1,1);
   await p.waitForFunction(()=>document.querySelector('#final-film video').currentTime>4.6);
   await p.screenshot({path:'/tmp/combined-'+width+'.png'});
 }
   await video.evaluate(v=>v.playbackRate=4);
   await p.waitForFunction(()=>document.querySelector('#final-film video').ended,null,{timeout:15000});
 assert(await video.isVisible());
 assert(await video.evaluate(v=>v.paused));
 await p.click('#final-replay');
 await p.waitForFunction(()=>{const v=document.querySelector('#final-film video');return v.currentTime>0&&v.currentTime<3});
 await p.keyboard.press('Escape');
 assert(await p.locator('#final-ending').isVisible());
 assert(!await p.locator('#final-screen').evaluate(e=>e.scrollWidth>e.clientWidth));await p.screenshot({path:`/tmp/final-${id}-${width}.png`});
 await p.locator('#final-open-report').click();assert.equal(await p.locator('#final-slide-label').textContent(),'1 / 4');
 for(let n=1;n<4;n++)await p.locator('#final-next').click();assert.equal(await p.locator('#final-slide-label').textContent(),'4 / 4');assert(await p.locator('#final-next').isDisabled());await p.locator('#final-prev').click();
 assert.equal(await p.locator('#final-export-page').count(),0);
 assert(await video.evaluate(v=>v.paused));
 assert.equal(await p.locator('#final-report-title').textContent(),'CineMan開戲院的點點滴滴');
 assert.equal(await p.locator('#final-back').count(),0);
 assert(!(await p.locator('#final-report').innerText()).includes('THE CINEMA YEARS'));
 const tools=p.locator('#final-report .report-tools');
 assert.equal(await tools.locator('svg').count(),2);
 assert.equal(await tools.getByRole('link',{name:'返回首頁'}).getAttribute('href'),'index.html');
 assert(await tools.getByRole('button',{name:'下載整份紀念圖'}).isVisible());
 const allPromise=p.waitForEvent('download');await p.locator('#final-export-all').click();const allDownload=await allPromise,all=fs.readFileSync(await allDownload.path());assert.equal(all.readUInt32BE(16),1600);assert.equal(all.readUInt32BE(20),3600);if(id==='C04'&&width===1440){fs.mkdirSync('/workspace/previews/final',{recursive:true});await allDownload.saveAs('/workspace/previews/final/YLC-five-year-sample.png');}
 await p.screenshot({path:`/tmp/final-report-${id}-${width}.png`});await p.keyboard.press('Escape');assert(await p.locator('#final-screen').isVisible());
 await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');const state=await p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));assert.equal(state.year,2026);assert.equal(state.week,50);assert.equal(state.annualMeeting.completed,true);assert.equal(state.movies.lastWeek,250);
 await p.reload();await p.locator('#final-screen').waitFor({state:'visible'});assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),expected);
 assert.equal(await video.getAttribute('src'),null);
 assert(await video.evaluate(v=>!!v.poster));
 if(id==='C01'&&width===390){
  await p.route('**/assets/endings/*.mp4*',route=>route.abort());
  await p.click('#final-replay');
  await p.locator('#final-film-status').filter({hasText:'無法播放'}).waitFor({timeout:5000});
  await p.click('#final-open-report');
  assert(await p.locator('#final-report').isVisible());
 }
 if(id==='C04'&&width===1440){
  for(const [values,response]of [[[-1,-1,-1,-1,-1],'fin01'],[[1,1,1,1,-1],'fin02'],[[-1,-1,-1,-1,0],'fin03']]){
   await p.evaluate(async values=>{const profits=Object.fromEntries(values.map((value,i)=>[2022+i,value]));await CinemaFinal.show({cinema:{name:'YLC影城',color:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()},years:values.map((profit,i)=>({year:2022+i,profit,gross:1000})),profit:values.reduce((a,b)=>a+b,0),gross:5000,complete:true,ranking:[],responseID:CinemaFinal.responseID(profits),secondRun:false});},values);
   assert.equal(await p.locator('#final-screen').getAttribute('data-response-id'),response);assert.equal(await p.locator('#final-response').textContent(),await p.evaluate(id=>CinemaFinalResponses[id].text,response));
  }
 }
 if(id==='C02'){
   await p.click('#final-open-report');
   await tools.getByRole('link',{name:'返回首頁'}).click();
   await p.waitForURL('**/index.html');
 }
 assert.deepEqual(errors,[]);console.log('PASS',id,width,'2026 final flow, exact response, themed full screen, four slides, PNG downloads, reload, no 2027');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
