const isolateRandomEvents=require('./helpers/isolate-random-events.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8162';
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  for(const width of[390,1440])for(const[id,slug]of Object.entries({C01:'baogong',C02:'century',C03:'broadway',C04:'ylc',C05:'arthouse'}).filter(([id])=>!process.env.CINEMAN_TEST_CINEMA||id===process.env.CINEMAN_TEST_CINEMA)){
    const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
    await page.addInitScript(()=>{const original=window.setInterval;window.sceneTicks=[];window.setInterval=(fn,ms,...args)=>{if(ms===10000){sceneTicks.push(fn);return 0;}return original(fn,ms,...args);};});await isolateRandomEvents(page);await page.goto(`${base}/game.html?cinema=${id}&fresh=1&run=year-visuals-${id}-${width}`);
    await page.locator('#venue-data').waitFor();await page.evaluate(()=>CinemaSave.setEnabled(true));
    await page.locator('#tab-films').click();await page.locator('.film-select').first().click();
    await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
    async function check(year){
      await page.locator('#cinema-counter').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>['cinema-exterior','cinema-counter'].every(id=>{const e=document.getElementById(id);return e.complete&&e.naturalWidth>0;}));
      assert.equal(await page.locator('#cinema-exterior').getAttribute('data-scene'),'exterior');
      assert.equal(await page.locator('#cinema-counter').getAttribute('data-scene'),'outward');
      assert.equal(await page.locator('body').getAttribute('data-visual-year'),String(year));
      assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
      assert.equal(await page.locator('.scene-dissolve').count(),2);
      const theme=await page.evaluate(()=>{const s=getComputedStyle(document.body);return{gold:s.getPropertyValue('--gold').trim(),accent:s.getPropertyValue('--accent').trim(),glow:getComputedStyle(document.querySelector('.logo')).textShadow};});
      assert.equal(theme.gold,year===2026?theme.accent:'#ffd47c');
      if(year===2026)assert(!theme.glow.includes('255, 157, 0'));

    }
    async function acknowledgeNotices(){
      if(await page.locator('#payment-notice-dialog').isVisible())await page.locator('#payment-notice-ok').click();
      while(await page.locator('#event-notice-dialog').isVisible())await page.locator('#event-notice-actions button').filter({hasText:'了解'}).click();
    }
    async function reload(year){
      requests.length=0;await page.reload();await page.locator('#venue-data').waitFor();await acknowledgeNotices();await check(year);
      await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');

    }
    async function jump(year,week){
      await page.evaluate(async({year,week})=>{
        const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));
        s.year=year;s.week=week;s.annualMeeting=null;
        let m=CinemaMovieRules.create(s.runId,s.allocation.screenCount);
        const now=CinemaMovieRules.absoluteWeek(year,week);
        for(let w=1;w<=now;w++)m=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,m,2022+Math.floor((w-1)/50),(w-1)%50+1);
        s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,m);s.values.featuredFilm=m.current[0];
        for(const key of['activation','boxOffice','distributor','foodRevenue','merchandise','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[key];
        await CinemaSave.save(s);
      },{year,week});
      await reload(year);
    }
    await check(2022);
    for(const year of[2022,2023,2024,2025]){
      await jump(year,50);await page.locator('#tab-films').click();
      const select=page.locator('.film-option:not([hidden]) .film-select');if(await select.count())await select.first().click();
      await page.locator('#next-week').click();await page.waitForFunction(y=>document.querySelector('.week-badge').textContent===`${y}年度會議`,year);await check(year);
      const previousFood=(await page.locator('#exclusive-food-name').textContent())||null;
      await page.locator('#next-week').click();await page.waitForFunction(y=>document.querySelector('.week-badge').textContent===`${y} W1`,year+1);await check(year+1);
      const annualFood=await page.evaluate(({id,year,previousFood})=>({actual:document.querySelector('#exclusive-food-name').textContent,expected:CinemaFood.nextYear(`${id}/${new URL(location.href).searchParams.get('run')}`,year,previousFood)||'',disabled:document.querySelector('[name="exclusiveFoodPrice"]').disabled}),{id,year:year+1,previousFood});
      assert.equal(annualFood.actual,annualFood.expected);assert.equal(annualFood.disabled,annualFood.expected==='');

      await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
      const unlocked=await page.evaluate(async year=>{const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));return s.eventState.annualProfits[year]>0;},year);
      await page.evaluate(async()=>{for(let n=0;n<3;n++)await Promise.all(sceneTicks.map(fn=>fn()));});
      for(const [selector,scene]of [['#cinema-exterior','interior'],['#cinema-counter','projection']]){
        assert.equal(await page.locator(selector).getAttribute('data-asset'),`${slug}-${scene}${unlocked?'-full-house':''}.webp`);
      }
      assert.equal(await page.evaluate(()=>sceneTicks.length),2);
      await reload(year+1);assert.equal(await page.locator('#exclusive-food-name').textContent(),annualFood.actual);
      if([2024,2025].includes(year+1))await page.locator('.counter-scene').screenshot({path:`/tmp/cineman-footer-ticket-${slug}-${year+1}-${width}.png`});
    }
    assert(fs.existsSync(path.join(__dirname,`../assets/cinemas/projection/${slug}-projection.webp`)),'Projection backup must be retained');
    assert.deepEqual(errors,[]);console.log('PASS',id,width,'shared slides across all five years, all four live year boundaries, meeting and reload');
    await page.close();
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
