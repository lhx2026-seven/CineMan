const {chromium}=require('playwright'),assert=require('node:assert/strict');const base=process.env.CINEMAN_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of[320,390,1440]){
 const p=await b.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let db;Object.defineProperty(window,'CinemaEventDatabase',{get:()=>db,set:value=>{db={...value,events:value.events.map(e=>({...e,condition:e.id==='ec003'?{calendar:[[2022,2,2]]}:{cinemas:['test-excluded']}}))};}});});
 await p.goto(`${base}/game.html?cinema=C03&fresh=1&run=warning-${width}`);await p.locator('#venue-data').waitFor();await p.evaluate(()=>CinemaSave.setEnabled(true));await p.locator('#tab-films').click();await p.locator('.film-select').first().click();await p.locator('#next-week').click();await p.locator('#ticket-confirm').click();await p.waitForFunction(()=>document.querySelector('.week-badge').textContent==='2022 W2');
 if(await p.locator('#payment-notice-dialog').isVisible())await p.locator('#payment-notice-ok').click();
 const warning=p.locator('#event-notice-message .event-warning');assert(await warning.isVisible());assert.equal(await warning.getAttribute('aria-label'),'警示');assert.equal(await p.locator('#event-notice-actions button').nth(1).textContent(),'無暇處理');
 await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');await p.reload();await p.locator('#venue-data').waitFor();assert(await warning.isVisible());
 if(width===390)await p.locator('#event-notice-dialog').screenshot({path:'/tmp/cineman-warning-390.png'});
 await p.locator('#event-notice-actions button').nth(1).click();await p.locator('#event-notice-dialog').waitFor({state:'hidden'});await p.waitForFunction(()=>document.querySelector('#draft-status').textContent==='已自動存檔');assert(await p.evaluate(async()=> (await CinemaSave.getByRun(new URL(location.href).searchParams.get('run'))).eventState.facts.blockedExit));
 for(const id of['ee007','ea001','ee001','ee002','ee003','ee004','ed007','eb011','ec016','ee029']){
  const expected=await p.evaluate(id=>{const event=CinemaEventDatabase.events.find(e=>e.id===id),warning=CinemaEventRules.warning(event);CinemaEvents.render({events:[{id,title:'本週大事',message:event.message,warning,choices:event.choices?.map(c=>({id:c.id,label:c.label}))}],onDecision:()=>{}});return{warning,message:event.message,labels:event.choices?.map(c=>c.label)||['了解']};},id);
  assert.equal(await warning.count(),expected.warning?1:0);assert.equal(await p.locator('#event-notice-message').textContent(),(expected.warning?'⚠':'')+expected.message);assert.deepEqual(await p.locator('#event-notice-actions button').allTextContents(),expected.labels);assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await p.locator('#event-notice-actions button').first().click();
 }
 assert.deepEqual(errors,[]);console.log('PASS',width,'real risk notice/reload, decision preserved, positive reset, costly opportunity and long-label wrapping');await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
