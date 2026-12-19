const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.CINEMAN_BASE_URL||'http://localhost:8231';
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  await p.goto(base+'/game.html?cinema=C03&fresh=1&run=ef009-3');
  await p.locator('#venue-data').waitFor();
  await p.click('#auto-save-toggle');
  await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
  await p.evaluate(async()=>{
    const s=await CinemaSave.getByRun('ef009-3');
    s.year=2026;s.week=47;
    const m=CinemaMovieRules.resolve(CinemaMovieDatabase,s.runId,s.allocation.screenCount,2026,47);
    s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,m);
    s.values.featuredFilm=m.current[0];
    for(const k of ['activation','boxOffice','distributor','foodRevenue','merchandise','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[k];
    await CinemaSave.save(s);
  });
  await p.reload();
  await p.locator('#venue-data').waitFor();
  const message='股東決議營業至年底';
  const event=p.locator('#event-notice-dialog'),buttons=p.locator('#event-notice-actions button');
  let lastLineup;
  for(const [week,count] of [[47,2],[48,1],[49,0],[50,0]]){
    assert.equal(await p.textContent('.week-badge'),'2026 W'+week);
    if(await p.isVisible('#payment-notice-dialog'))await p.click('#payment-notice-ok');
    if(week===48){
      await event.waitFor();
      assert.equal(await p.textContent('#event-notice-message'),message);
      assert.deepEqual(await buttons.allTextContents(),['了解']);
      await buttons.first().click();
      await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
      await p.reload();
      await p.locator('#venue-data').waitFor();
    }
    if(week===49){
      await p.reload();
      await p.locator('#venue-data').waitFor();
      assert.equal(await p.evaluate(async()=>(await CinemaSave.getByRun('ef009-3')).eventState.releaseNoticeWeeks.ef009),248);
    }
    if(await event.isVisible()){
      assert.notEqual(await p.textContent('#event-notice-message'),message);
      await buttons.first().click();
      await event.waitFor({state:'hidden'});
    }
    await p.click('#tab-films');
    assert.equal(await p.locator('.film-option:visible').count(),count);
    assert.equal(await p.isVisible("#new-films-heading"),count>0);
    const lineup=await p.locator(".film-option:visible,.old-film").evaluateAll(nodes=>nodes.map(n=>n.dataset.filmValue||n.dataset.movieId).sort());
    if(!count)assert.deepEqual(lineup,lastLineup);
    lastLineup=lineup;
    if(count)await p.locator('.film-select').first().click();
    else if(await p.isVisible('#carry-feature-button'))await p.click('#carry-feature-button');
    await p.click('#next-week');
    console.log('PASS 2026 W'+week,count,'new releases');
  }
  await p.locator('#annual-meeting-section').waitFor();
  const reply=p.locator(".meeting-response p");
  assert.equal(await reply.textContent(),"這幾年大家都做得很好，辛苦了");
  await p.waitForFunction(()=>document.querySelector("#draft-status").textContent==="已自動存檔");
  await p.reload();
  await reply.waitFor();
  assert.equal(await reply.textContent(),"這幾年大家都做得很好，辛苦了");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
