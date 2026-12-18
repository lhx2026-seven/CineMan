const {chromium}=require('playwright'),assert=require('node:assert/strict');
const isolate=require('./helpers/isolate-random-events.cjs');
const base=process.env.CINEMAN_BASE_URL||'http://localhost:8220';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const id of ['C03','C01','C02','C04','C05'])for(const width of [390,1440]){
    const p=await browser.newPage({viewport:{width,height:960},reducedMotion:'reduce'});
    p.setDefaultTimeout(6000);
    await isolate(p);
    await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=theme-${id}`);
    await p.locator('#venue-data').waitFor();
    await p.click('#auto-save-toggle');
    await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
    await p.evaluate(async()=>{
      const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));
      s.year=2026;s.week=2;
      let m=CinemaMovieRules.create(s.runId,s.allocation.screenCount);
      for(let w=1;w<=202;w++)m=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,m,2022+Math.floor((w-1)/50),(w-1)%50+1);
      s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,m);
      s.values.featuredFilm=m.current[0];
      for(const key of ['activation','boxOffice','distributor','foodRevenue','merchandise','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[key];
      await CinemaSave.save(s);
    });
    await p.reload();
    await p.locator('#venue-data').waitFor();
    if(await p.isVisible('#payment-notice-dialog'))await p.click('#payment-notice-ok');
    await p.click('#tab-films');
    await p.locator('.film-select').first().click();
    await p.click('#next-week');
    if(await p.isVisible('#payment-notice-dialog'))await p.click('#payment-notice-ok');
    const carry=p.locator('#carry-feature-button');
    await carry.waitFor();
    const style=el=>el.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.color,s.borderColor]});
    const film=p.locator('.film-select').first();
    assert.deepEqual(await style(carry),await style(film));
    await film.click();
    const selected=await style(film);
    await carry.click();
    assert.deepEqual(await style(carry),selected);
    await p.mouse.move(0,0);
    await p.evaluate(()=>document.querySelector('#carry-feature').scrollIntoView({block:'center'}));
    const file='/tmp/theme-'+id+'-'+width;
    await p.screenshot({path:file+'.png'});
    await p.evaluate(()=>{
      const event=CinemaEventDatabase.events.find(e=>e.id==='ec028');
      CinemaEvents.render({events:[{id:event.id,title:'本週大事',message:event.message,choices:event.choices}],onDecision:()=>{}});
    });
    await p.locator('#event-notice-dialog').waitFor();
    assert.deepEqual(await p.locator('#event-notice-dialog,#event-notice-actions button').evaluateAll(els=>els.map(e=>getComputedStyle(e).backgroundImage)),['none','none','none']);
    const contrast=await p.evaluate(()=>{
      const ctx=document.createElement('canvas').getContext('2d');
      function luminance(color){
        ctx.fillStyle=color;
        ctx.fillRect(0,0,1,1);
        const [r,g,b]=Array.from(ctx.getImageData(0,0,1,1).data,v=>v/255)
          .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return .2126*r+.7152*g+.0722*b+.05;
      }
      const button=getComputedStyle(document.querySelector('#event-notice-actions button'));
      const background=button.backgroundColor;
      const dialog=luminance(getComputedStyle(document.querySelector('#event-notice-dialog')).backgroundColor);
      const fill=luminance(background);
      const label=luminance(button.color);
      const message=luminance(getComputedStyle(document.querySelector('#event-notice-message')).color);
      ctx.clearRect(0,0,1,1);
      luminance(background);
      return {alpha:ctx.getImageData(0,0,1,1).data[3]/255,label:label/fill,message:message/dialog};
    });
    assert(contrast.alpha>0&&contrast.alpha<=.15);
    assert(contrast.label>=4.5&&contrast.message>=4.5);
    await p.screenshot({path:file+'-event.png'});
    const palette=await style(p.locator('#event-notice-actions button').first());
    for(const button of await p.locator('.notice-dialog button:enabled,#week-dialog button:enabled').all()){
      assert.deepEqual(await style(button),palette,await button.getAttribute('id'));
    }
    await p.locator('#event-notice-actions button').last().click();
    await p.click('#next-week');
    await p.locator('#payment-notice-dialog').waitFor();
    assert.deepEqual(await style(p.locator('#payment-notice-ok')),palette);
    assert.equal(await p.locator('#payment-notice-ok').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
    await p.screenshot({path:file+'-payment.png'});
    console.log('PASS',id,width,await p.textContent('#payment-notice-list'));
    await p.click('#payment-notice-ok');
    await p.locator('#payment-notice-dialog').waitFor({state:'hidden'});
    await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
