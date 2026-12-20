const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const isolate=require('./helpers/isolate-random-events.cjs');
const base=process.env.CINEMAN_BASE_URL||'http://localhost:8201';
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    for(const id of ['C01','C02','C03','C04','C05']){
      const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      p.setDefaultTimeout(6000);
      await isolate(p);
      await p.goto(`${base}/game.html?cinema=${id}&fresh=1&run=budget-${id}`);
      await p.locator('#venue-data').waitFor();
      await p.click('#auto-save-toggle');
      await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
      await p.evaluate(async()=>{
        const s=await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'));
        for(const input of document.querySelectorAll('#panel-pricing input.amount-range:not([name=posterPrice],[name=figurePrice]):not(:disabled)')){
          s.values[input.name]=input.max;
        }
        s.week=50;
        let movies=CinemaMovieRules.create(s.runId,s.allocation.screenCount);
        for(let w=1;w<=50;w++)movies=CinemaMovieRules.releaseWeek(CinemaMovieDatabase,movies,2022,w);
        s.movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,movies);
        s.values.featuredFilm=movies.current[0];
        for(const key of ['activation','foodRevenue','merchandise','boxOffice','distributor','operatingExpenses','rent','propertyTax','managementFee','utilityBills'])delete s[key];
        await CinemaSave.save(s);
      });
      await p.reload();
      await p.locator('#venue-data').waitFor();
      const expected={staffing:85000,foodCost:33000,maintenance:21000,marketing:15000,consumables:4000};
      for(const [name,value] of Object.entries(expected))await p.fill('[name='+name+']',String(value));
      const prices=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#panel-pricing input.amount-range:not([name=posterPrice],[name=figurePrice])')].map(input=>[input.name,input.value])));
      assert(prices.popcornPrice && prices.drinkPrice && (prices.ticketFull || prices.secondRunPrice));
      for(let w=0;w<=5;w++){
        if(w===1)await p.click('#next-week');
        if(await p.isVisible('#payment-notice-dialog'))await p.click('#payment-notice-ok');
        if(w===1){
          await p.click('#tab-pricing');
          for(const name of [id==='C02'?'secondRunPrice':'ticketFull','popcornPrice','drinkPrice']){
            const slider=p.locator('[name='+name+']');
            assert.equal(await slider.inputValue(),prices[name]);
            await slider.press('ArrowLeft');
            assert.notEqual(await slider.inputValue(),prices[name]);
            prices[name]=await slider.inputValue();
            assert.equal(await slider.evaluate(input=>input.defaultValue),prices[name]);
          }
        }
        await p.click('#tab-budget');
        if(w===3){expected.marketing=50000;await p.fill('[name=marketing]','50000');}
        await p.click('#tab-films');
        await p.locator('.film-select').first().click();
        // Simulate a silent browser reset with no player input before settlement.
        await p.evaluate(names=>{
          for(const name of names)document.querySelector('#management-form').elements[name].value='';
        },Object.keys({...expected,...prices}));
        await p.click('#next-week');
        if(w===1)await p.click('#ticket-confirm');
        await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');
        const s=await p.evaluate(()=>CinemaSave.getByRun(new URL(location.href).searchParams.get('run')));
        const r=s.operatingExpenses.receipts.at(-1);
        assert.equal(r.earnedAt,50+w);
        assert.deepEqual(r.amounts,{personnel:102000,goods:33000,maintenance:21000,marketing:expected.marketing,other:4000});
        for(const [name,value] of Object.entries(expected)){
          assert.equal(r.inputs[name],value,'settled '+name+' week '+w);
          assert.equal(+s.values[name],value);
          assert.equal(+await p.inputValue('[name='+name+']'),value);
        }
        for(const [name,value] of Object.entries(prices)){
          assert.equal(s.values[name],value,id+' saved '+name+' week '+w);
          assert.equal(await p.inputValue('[name='+name+']'),value,id+' displayed '+name+' week '+w);
        }
        if(w===2){await p.reload();await p.locator('#venue-data').waitFor();}
      }
      console.log('PASS',id,'W50 through 2023 W5, repeated silent resets, receipts, saved budgets and manual midpoint');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
