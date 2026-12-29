'use strict';
// Artwork is decorative; keep native image menus and dragging out of the game flow.
for(const type of ['contextmenu','dragstart'])document.addEventListener(type,event=>{
  if(event.target instanceof Element&&event.target.closest('img'))event.preventDefault();
});

const cinemas = {
  C01: { slug:'baogong', name:'寶宮戲院', type:'歷史悠久的大戲院', color:'#ff493d', exterior:'baogong-exterior.webp' },
  C02: { releaseType:'second_run', slug:'century', name:'世紀戲院', type:'碩果僅存的老牌二輪戲院', color:'#f57418', exterior:'century-exterior-v2.webp' },
  C03: { slug:'broadway', name:'布洛威影城', type:'小規模連鎖影城', color:'#cd47d6', exterior:'broadway-exterior-v2.webp' },
  C04: { slug:'ylc', name:'YLC影城', type:'結合商場的大型連鎖影城', color:'#338cff', exterior:'ylc-exterior-v2.webp' },
  C05: { slug:'arthouse', name:'公會堂電影中心', type:'公部門支持的藝術電影院', color:'#58c96b', exterior:'arthouse-exterior.webp' },
};
Object.defineProperty(cinemas,Symbol('catalog'),{value:'94eae618-32e4-40a6-8e08-5d41935d0614'});
const id = new URLSearchParams(location.search).get('cinema');
const cinema = Object.hasOwn(cinemas, id) ? cinemas[id] : null;
if (!cinema) {
  location.replace('index.html');
} else {
  initGame();
}

function initGame() {
  const specialScreenings=document.querySelector('.special-screenings');
  specialScreenings.hidden=['C02','C05'].includes(id);
  specialScreenings.disabled=specialScreenings.hidden;
  const secondRun=cinema.releaseType==='second_run';
  const standardPricing=document.querySelector('#standard-ticket-pricing');
  const secondRunPricing=document.querySelector('#second-run-pricing');
  standardPricing.hidden=secondRun;standardPricing.disabled=secondRun;
  secondRunPricing.hidden=!secondRun;secondRunPricing.disabled=!secondRun;
  if(id==='C05') {
    for(const name of ['ticketDiscount','ticketMorning']) {
      const input=standardPricing.querySelector(`[name="${name}"]`);
      input.disabled=true;input.closest('label').hidden=true;
    }
    standardPricing.querySelector('.standard-ticket-grid').style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
  }
  const runUrl = new URL(location.href);
  const freshEntry=runUrl.searchParams.get('fresh')==='1' && runUrl.searchParams.get('resume')!=='1';
  if(freshEntry){runUrl.searchParams.delete('fresh');history.replaceState(null,'',runUrl);}
  let runId = runUrl.searchParams.get('run');
  if (!runId || runId.length > 256) {
    runId = CinemaRules.freshSeed();
    runUrl.searchParams.set('run', runId);
    history.replaceState(null, '', runUrl);
  }
  // Start empty; loading the saved operating week supplies its movie events.
  CinemaEvents.render({events:[]});
  let restoredDraft = null;
  let exclusiveFood = null;
  let property = null, activation = null;
  let movies = null;
  let boxOffice=null,distributor=null,rent=null,propertyTax=null,managementFee=null,operatingExpenses=null,utilityBills=null,foodRevenue=null,merchandise=null,advancing=false,annualMeeting=null;
  let eventState=null,eventBudgetState=null,baseAllocation=null,vatState=null,hallManagement=CinemaHalls.create();
  let checkpoint = null, currentAllocation = null, restoring = true, bootFailed = false, storeAvailable = true;
  let saveQueue = Promise.resolve(false), saveRevision = 0,financialSummary=null,paymentNoticeAcknowledgedWeek=0,eventNoticeAcknowledged={week:0,ids:[]};
  const gameDate = {year:2022,week:1};
  const currentWeek=()=>annualMeeting?.virtualAt??(CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week)+(annualMeeting?.settled?1:0));
  const displayPeriod=()=>annualMeeting?.settled?`${gameDate.year}年度會議`:`${gameDate.year} W${gameDate.week}`;
  const moviesByID=new Map(CinemaMovieDatabase.movies.map(movie=>[movie.id,movie]));
  let venueReady = false;
  let venueScreenCount = 0;
  const venueRetry = document.querySelector('#venue-retry');
  async function loadVenue() {
    venueReady=false;form.inert=true;tabList.inert=true;
    venueRetry.hidden = true;
    const message = document.querySelector('#venue-loading');
    message.hidden = true;
    try {
      baseAllocation = await CinemaVenue.assign(id, runId, checkpoint?.allocation, property.locationID);
      const allocation = projectedVenue();
      movies=CinemaMovieRules.resolve(CinemaMovieDatabase,runId,Math.max(1,CinemaHalls.operating(allocation).screenCount),gameDate.year,gameDate.week,checkpoint?.movies);
      movies=CinemaBoxOffice.hydrate(CinemaMovieDatabase,CinemaEventRules.reissue(movies,eventState,currentWeek()));
      boxOffice=CinemaBoxOffice.resolveLedger(checkpoint?.boxOffice,currentWeek());
      foodRevenue=CinemaConcessions.resolve(checkpoint?.foodRevenue,currentWeek());
      merchandise=CinemaMerchandise.resolve(checkpoint?.merchandise,currentWeek());
      movies=protectEventFilms(allocation);
      if(!annualMeeting?.settled)movies=CinemaBoxOffice.retireLowGross(movies,boxOffice,movies.lastWeek,id,CinemaMovieDatabase);
      if(!annualMeeting?.settled)movies=CinemaBoxOffice.capLineup(movies,boxOffice,id,CinemaHalls.operating(allocation).screenCount);
      distributor=CinemaDistributor.sync(CinemaDistributor.resolve(checkpoint?.distributor,id,movies.seed,currentWeek()),{database:CinemaMovieDatabase,movies,boxOffice,cinemaID:id,now:currentWeek(),year:gameDate.year});
      rent=CinemaRent.sync(checkpoint?.rent,property,allocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      propertyTax=CinemaPropertyTax.sync(checkpoint?.propertyTax,property,allocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      managementFee=CinemaManagementFee.sync(checkpoint?.managementFee,property,allocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      operatingExpenses=CinemaOperatingExpenses.resolve(checkpoint?.operatingExpenses,currentWeek());
      utilityBills=CinemaUtilityBills.sync(checkpoint?.utilityBills,property,allocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      for(let year=2022;year<gameDate.year;year++)if(eventState.annualProfits[year]===undefined||eventState.annualFinancials?.[year]?.taxVersion!==CinemaFinancialTotals.TAX_VERSION){
        const first=(year-2022)*50+1,last=first+49;
        const complete=state=>state.receipts.filter(r=>r.earnedAt>=first&&r.earnedAt<=last).length===50;
        if(complete(boxOffice)&&complete(operatingExpenses)){const trend=CinemaFinancialTotals.annualTrend(year,{distributor,activation,foodRevenue,merchandise,operatingExpenses,rent,propertyTax,managementFee,utilityBills,eventState});eventState=CinemaEventRules.closeYear(eventState,year,trend.points.at(-1).profit,trend);}
      }
      renderMovieWeek(restoredDraft||{});
      CinemaVenue.render(allocation);
      renderSpecialPricing(allocation);
      venueScreenCount = Math.max(1,CinemaHalls.operating(allocation).screenCount);
      const share = document.querySelector('#featured-share');
      const capacity = CinemaFilms.screeningCapacity(venueScreenCount,id);
      let slots = capacity - 1;
      if (typeof restoredDraft?.featuredSlots === 'string' && Number.isFinite(Number(restoredDraft.featuredSlots))) {
        const stored=Number(restoredDraft.featuredSlots),oldCapacity=checkpoint?.featuredCapacity||6*venueScreenCount;
        slots=oldCapacity!==capacity&&stored===oldCapacity-1?capacity-1:Math.round(stored*capacity/oldCapacity);
      } else if (typeof restoredDraft?.featuredShare === 'string' && Number.isFinite(Number(restoredDraft.featuredShare))) {
        slots = Math.round(capacity * Number(restoredDraft.featuredShare) / 100);
      }
      share.max = String(capacity);
      share.value = String(Math.max(1,Math.min(CinemaMovieRules.maximumFeaturedSlots(venueScreenCount,id),slots)));
      currentAllocation = allocation;
      venueReady = true;
      prepareEvents();
      updateControls();
      renderFinance();
      renderBulletin();
      saveDraft();
    } catch (error) {
      venueReady=false;form.inert=true;tabList.inert=true;
      document.querySelector('#next-week').disabled=true;
      message.hidden = false;
      message.textContent = '營運資料暫時無法載入，請重試。';
      venueRetry.hidden = false;
      console.error('Venue allocation failed:', error);
    }
  }
  venueRetry.addEventListener('click', () => bootFailed ? startGame() : loadVenue());

  document.title = `CineMan 開戲院｜${cinema.name}營業中`;
  document.documentElement.style.setProperty('--accent', cinema.color);
  document.querySelector('#cinema-name').textContent = cinema.name;
  document.querySelector('#cinema-type').textContent = cinema.type;
  const exterior = document.querySelector('#cinema-exterior');
  exterior.sizes = '(max-width: 760px) calc(100vw - 20px), (max-width: 992px) 52vw, 510px';
  exterior.fetchPriority = 'high';
  exterior.decoding = 'async';
  const counter = document.querySelector('#cinema-counter');
  counter.sizes = '(max-width: 760px) calc(100vw - 32px), 960px';
  counter.decoding = 'async';
  counter.fetchPriority = 'low';
  document.body.dataset.cinema = cinema.slug;
  const fullHouseUnlocked=()=>Number.isSafeInteger(eventState?.annualProfits?.[gameDate.year-1])&&eventState.annualProfits[gameDate.year-1]>0;
  const sceneRefreshers=[];
  function sceneAsset(scene,image) {
    const entry=CinemaScenes.cinemas[id].scenes[scene];
    const asset=fullHouseUnlocked()&&entry.fullHouse?entry.fullHouse:entry;
    const {file,folder,widths,alt}=asset;
    return {file,scene,src:`assets/cinemas/${folder}/${file}`,srcset:[...widths.map(width=>`assets/cinemas/${folder}/optimized/${file.replace('.webp',`-${width}.webp`)} ${width}w`),`assets/cinemas/${folder}/${file} 1774w`].join(', '),alt};
  }
  function setScene(image,asset) {
    image.dataset.asset=asset.file;image.dataset.scene=asset.scene;
    image.sizes=image===counter?counter.sizes:exterior.sizes;
    image.srcset=asset.srcset;image.src=asset.src;image.alt=asset.alt;
    if(image===counter)image.closest('.counter-scene').setAttribute('aria-label',asset.alt);
  }
  function startSceneSlideshow(image,scenes) {
    let index=0,timer=null,prefetchTimer=null,prepared=null,busy=false,revision=0,finalStopped=false;
    const layer=document.createElement('img');layer.className='scene-dissolve';layer.alt='';layer.setAttribute('aria-hidden','true');layer.decoding='async';layer.fetchPriority='low';
    image.after(layer);
    const resize=()=>{layer.style.left=image.offsetLeft+'px';layer.style.top=image.offsetTop+'px';layer.style.width=image.offsetWidth+'px';layer.style.height=image.offsetHeight+'px';};
    new ResizeObserver(resize).observe(image);
    function prepare() {
      if(prepared?.asset.file===sceneAsset(scenes[(index+1)%scenes.length],image).file)return prepared;
      const asset=sceneAsset(scenes[(index+1)%scenes.length],image),preload=new Image();
      preload.sizes=image.sizes;preload.decoding='async';preload.fetchPriority='low';preload.srcset=asset.srcset;preload.src=asset.src;
      prepared={asset,ready:preload.decode().then(()=>true,()=>false)};return prepared;
    }
    function prefetch(){if(finalStopped)return;clearTimeout(prefetchTimer);prefetchTimer=setTimeout(()=>{prepare();},1000);}
    async function rotate() {
      if(busy||finalStopped)return;
      busy=true;
      const currentRevision=revision;
      try {
        const next=prepare();if(!await next.ready){prepared=null;return;}
        if(currentRevision!==revision)return;
        layer.dataset.scene=next.asset.scene;layer.sizes=image.sizes;layer.srcset=next.asset.srcset;layer.src=next.asset.src;
        await layer.decode();if(currentRevision!==revision)return;resize();
        layer.style.transition='none';layer.style.opacity='0';void layer.offsetWidth;
        const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:CinemaScenes.transitionMs;
        layer.style.transition=`opacity ${duration}ms ease-in-out`;layer.style.opacity='1';
        await new Promise(resolve=>setTimeout(resolve,duration));
        if(currentRevision!==revision)return;
        image.loading='eager';setScene(image,next.asset);index=(index+1)%scenes.length;prepared=null;
        // Keep the new layer covering the base until its responsive image is decoded.
        try{await image.decode();}catch{}
        layer.style.transition='none';layer.style.opacity='0';prefetch();
      }catch{prepared=null;}finally{busy=false;}
    }
    sceneRefreshers.push(()=>{
      revision++;prepared=null;layer.style.transition='none';layer.style.opacity='0';
      const asset=sceneAsset(scenes[index],image);
      if(image.dataset.asset!==asset.file)setScene(image,asset);
      prefetch();
    });
    function start(){if(finalStopped)return;clearInterval(timer);timer=setInterval(rotate,CinemaScenes.intervalMs);prefetch();}
    start();
    window.addEventListener('pagehide',()=>{clearInterval(timer);clearTimeout(prefetchTimer);});
    window.addEventListener('cineman-final',()=>{finalStopped=true;revision++;clearInterval(timer);clearTimeout(prefetchTimer);layer.style.transition='none';layer.style.opacity='0';});
    window.addEventListener('pageshow',event=>{if(event.persisted)start();});
  }
  let sceneSlidesStarted=false,sceneFullHouse=null;
  function renderYearVisuals() {
    document.body.dataset.visualYear=String(gameDate.year);
    const unlocked=fullHouseUnlocked();
    if(sceneSlidesStarted){
      if(sceneFullHouse!==unlocked){sceneFullHouse=unlocked;sceneRefreshers.forEach(refresh=>refresh());}
      return;
    }
    sceneFullHouse=unlocked;sceneSlidesStarted=true;
    setScene(exterior,sceneAsset('exterior',exterior));setScene(counter,sceneAsset('outward',counter));
    startSceneSlideshow(exterior,CinemaScenes.header);
    startSceneSlideshow(counter,CinemaScenes.footer);
  }
  document.querySelector('#game-content').hidden = false;
  const reportTabList = document.querySelector('.report-tabs');
  const reportTabs = [...reportTabList.querySelectorAll('[role="tab"]')];
  function activateReport(tab, focus = false) {
    reportTabs.forEach(button => {
      const active = button === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tab.focus({ preventScroll:true });
  }
  reportTabs.forEach(tab => tab.addEventListener('click', () => activateReport(tab)));
  reportTabList.addEventListener('keydown', event => {
    const index = reportTabs.indexOf(document.activeElement);
    if (index < 0) return;
    let target;
    if (event.key === 'ArrowRight') target = (index + 1) % reportTabs.length;
    else if (event.key === 'ArrowLeft') target = (index + reportTabs.length - 1) % reportTabs.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = reportTabs.length - 1;
    else return;
    event.preventDefault();
    activateReport(reportTabs[target], true);
  });
  const form = document.querySelector('#management-form');
  CinemaParameters.apply(form,id);
  // Native range values may change without an input event. Only accept edits,
  // restored saves and explicit event adjustments as budget or price changes.
  const savedRanges=new Map();
  function loadSavedRanges(){
    for(const name of [...CinemaParameters.budgetNames,'ticketFull','secondRunPrice','popcornPrice','drinkPrice','exclusiveFoodPrice']){
      const field=form.elements[name];
      savedRanges.set(field,field.value);
    }
  }
  function syncSavedRanges(){
    for(const [field,value] of savedRanges)if(field.value!==value)field.value=value;
  }
  const films = CinemaFilms.init(form,{showBoxOffice:!secondRun,runId});
  function renderMovieWeek(values={}) {
    const byID=moviesByID;
    const previous=boxOffice?.receipts.find(receipt=>receipt.earnedAt===movies.lastWeek-1);
    const previousGross=new Map((previous?.films||[]).map(film=>[film.id,film.gross]));
    const retained=CinemaBoxOffice.showing(movies).filter(h=>!movies.current.includes(h.id))
      .sort((a,b)=>(previousGross.get(b.id)||0)-(previousGross.get(a.id)||0)).map(h=>byID.get(h.id));
    films.setMovies(movies.current.map(id=>byID.get(id)),values,retained,boxOffice?.totalsByMovie||{},byID.get(CinemaBoxOffice.carryCandidate(movies,boxOffice))||null);
  }
  function eventContext(){return{noOperatingHalls:!hasOperatingHall(),week:currentWeek(),seed:runId,cinemaID:id,property,rent,merchandise,hallManagement,baseAllocation,allocation:currentAllocation,database:CinemaMovieDatabase,movies,minimums:Object.fromEntries(['staffing','maintenance','foodCost','consumables'].map(k=>[k,Number(eventBudgetState?.restore[k]?.min??form.elements[k].min)]))};}
  function restoreEventBudgets(values){
    if(!eventBudgetState)return;
    for(const [name,old]of Object.entries(eventBudgetState.restore)){
      const control=form.elements[name];if(!control)continue;
      const value=old.minimum ? old.min : old.surcharge ? String(Number(control.value)-old.surcharge) : old.value;
      for(const k of ['min','max','step'])control[k]=old[k];control.value=value;control.disabled=old.disabled;delete control.dataset.eventLocked;
      control.closest('.budget-field')?.classList.toggle('is-locked',old.disabled);
      if(savedRanges.has(control))savedRanges.set(control,control.value);
      if(values)values[name]=control.value;
    }eventBudgetState=null;
  }
  function applyEventBudgets(){
    form.dataset.eventExpenses='0';
    if(!eventState||!venueReady||annualMeeting)return;
    const now=currentWeek(),settings=CinemaEventRules.settings(eventState,now),locks=settings.locks,minimums=settings.minimums;
    if(eventBudgetState&&eventBudgetState.week!==now)restoreEventBudgets();
    eventBudgetState??={week:now,restore:{}};
    const fields={personnel:'staffing',goods:'foodCost',maintenance:'maintenance',marketing:'marketing',other:'consumables'};
    const extras=Object.fromEntries(Object.entries(settings.expenses).map(([key,value])=>[fields[key],value]));
    for(const name of new Set([...Object.keys(locks),...Object.keys(minimums),...Object.keys(extras).filter(k=>extras[k]>0)])){
      const control=form.elements[name];if(!control)continue;
      const old=eventBudgetState.restore[name]??={value:control.value,min:control.min,max:control.max,step:control.step,disabled:control.disabled};
      const extra=extras[name]||0,locked=Object.hasOwn(locks,name),baseValue=locked?locks[name]:Math.max(Number(control.value)-(old.surcharge||0),minimums[name]??0);
      const minimum=minimums[name]??0,minimumMax=minimum>=Number(old.max)?minimum+Math.max(Number(old.max)-Number(old.min),Number(old.step)||1):Number(old.max);
      control.min=String((locked?Math.min(Number(old.min)||0,locks[name]):Math.max(Number(old.min),minimums[name]??0))+extra);
      control.max=String((locked?Math.max(Number(old.max)||locks[name],locks[name]):minimumMax)+extra);
      control.step=locked?'1':old.step;control.value=String(baseValue+extra);control.disabled=locked||old.disabled;
      if(savedRanges.has(control))savedRanges.set(control,control.value);
      old.surcharge=extra;old.minimum=minimums[name]??0;old.minimumMax=old.minimum?minimumMax:0;
      if(locked)control.dataset.eventLocked='true';else delete control.dataset.eventLocked;
      control.closest('.budget-field')?.classList.toggle('is-locked',control.disabled);
    }
  }
  function projectedVenue(week=currentWeek()){return CinemaHalls.project(baseAllocation,hallManagement,week,eventState);}
  function projectEventVenue(){
    const before=currentAllocation,projected=projectedVenue();
    if(JSON.stringify(projected)!==JSON.stringify(before)){
      const values=formValues();currentAllocation=projected;venueScreenCount=Math.max(1,CinemaHalls.operating(projected).screenCount);CinemaVenue.render(projected);
      const capped=CinemaBoxOffice.capLineup(movies,boxOffice,id,CinemaHalls.operating(projected).screenCount);
      if(capped!==movies){movies=capped;renderMovieWeek(values);}
      const draft=restoredDraft;restoredDraft=values;renderSpecialPricing(projected);restoredDraft=draft;
      form.elements.featuredSlots.max=String(CinemaFilms.screeningCapacity(venueScreenCount,id));
    }
    return projected;
  }
  function protectEventFilms(allocation){
    return CinemaBoxOffice.protectEventFilms(CinemaMovieDatabase,movies,boxOffice,id,CinemaHalls.operating(allocation).screenCount,CinemaEventRules.effects(eventState,currentWeek()));
  }
  function prepareEvents(){
    eventState=CinemaEventRules.billing(eventState,annualMeeting?.settled?CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week):currentWeek(),rent,propertyTax);
    if(!annualMeeting){
      if(currentWeek()===1&&eventBudgetState)restoreEventBudgets();
      const story=isShutdownWeek()?[]:CinemaMovieRules.eventsFor(movies,currentWeek());
      if(story.length&&!CinemaEventRules.postShutdown(eventState,currentWeek())&&!CinemaEventRules.staffingFollowUp(eventState,currentWeek())&&!eventState.draws.some(d=>d.week===currentWeek()))eventState={...eventState,throughWeek:currentWeek()};
      else{
        const previous=eventState.draws.find(d=>d.week===currentWeek());
        eventState=CinemaEventRules.begin(eventState,eventContext(),CinemaEventDatabase);
        if(previous&&eventState.draws.find(d=>d.week===currentWeek())?.key!==previous.key&&eventBudgetState?.week===currentWeek())restoreEventBudgets();
      }
      projectEventVenue();
      const protectedMovies=protectEventFilms(currentAllocation);
      if(protectedMovies!==movies){movies=protectedMovies;renderMovieWeek(restoredDraft||{});}
    }
    document.querySelector('#financial-report').dataset.rentalActive=String(!CinemaEventRules.owner(eventState,property,currentWeek()));
    document.querySelector('#financial-report').dataset.realEstateTaxActive=String(CinemaEventRules.owner(eventState,property,currentWeek()));
  }
  function openImmediateMeeting(){
    if(annualMeeting)return;const at=currentWeek();annualMeeting={...CinemaMeeting.create(gameDate.year,runId,true),early:true,virtualAt:at};
    renderFinance();renderBulletin();updateControls();saveDraft();
  }
  function meetingTrend(){
    return CinemaFinancialTotals.annualTrend(gameDate.year,{distributor,activation,foodRevenue,merchandise,operatingExpenses,rent,propertyTax,managementFee,utilityBills,eventState});
  }
  function rememberReleaseNotice(key,week){
    const notice=CinemaEventDatabase.events.find(e=>e.noticeOnly&&!e.repeatable&&key===e.id+'/'+week);
    if(!notice)return;
    eventState.releaseNoticeWeeks??={};
    eventState.releaseNoticeWeeks[notice.id]??=week;
  }
  function weeklyNotices(week,includeRead=false){
    const draws=eventState.draws.filter(d=>d.week===week);
    // Keep the decision that caused the closure, but skip all additional notices.
    if(isShutdownWeek())return includeRead?draws:CinemaEventRules.notice(eventState,week);
    const normal=draws.length?(includeRead?draws:CinemaEventRules.notice(eventState,week))
      :CinemaEventRules.postShutdown(eventState,week)?[]:CinemaMovieRules.eventsFor(movies,week);
    return [...CinemaEventRules.releaseNotices(CinemaEventDatabase,movies,week,eventState.releaseNoticeWeeks),...normal];
  }
  function renderBulletin(){
    if(annualMeeting){
      CinemaEvents.render({events:[]});
      CinemaMeeting.render({state:annualMeeting,closingNoticeWeek:eventState?.releaseNoticeWeeks?.ef009,seed:runId,cinemaName:cinema.name,trend:meetingTrend(),figures:{...CinemaMeeting.summary(gameDate.year,boxOffice,activation,foodRevenue,merchandise,distributor),knownIncome:financialSummary?.annual.income??0,expenses:financialSummary?.annual.expenses??null,preTaxProfit:financialSummary?.annual.reportedPreTaxProfit??null,profit:financialSummary?.annual.afterTaxProfit??null},topFive:secondRun?CinemaMeeting.topWeeks(gameDate.year,boxOffice):CinemaMeeting.topFilms(gameDate.year,boxOffice,CinemaMovieDatabase),rankingByWeek:secondRun});
    }else{
      document.querySelector('#annual-meeting-section').hidden=true;
      const week=currentWeek();
      CinemaEvents.render({events:weeklyNotices(week),defer:showPaymentNotice(),
        onDecision:({eventId,choiceId})=>{
          eventState=CinemaEventRules.decide(eventState,eventContext(),eventId,choiceId);
          projectEventVenue();renderFinance();updateControls();
          // onAcknowledge immediately persists the decision and read flag
          // together, without an intermediate snapshot or a storage wait.
        },
        acknowledged:eventNoticeAcknowledged.week===week?eventNoticeAcknowledged.ids:[],
        onAcknowledge:eventID=>{
          if(eventState.draws.some(d=>d.key===eventID))eventState=CinemaEventRules.acknowledge(eventState,eventID);
          rememberReleaseNotice(eventID,week);
          if(eventNoticeAcknowledged.week!==week)eventNoticeAcknowledged={week,ids:[]};
          if(!eventNoticeAcknowledged.ids.includes(eventID))eventNoticeAcknowledged.ids.push(eventID);
          updateControls();saveDraft();
          if(!pendingWeeklyEvent()&&eventState.effects.some(e=>e.kind==='end'&&e.start===week&&e.source.endsWith('/'+week)))queueMicrotask(openImmediateMeeting);
        }});
    }
  }
  function pendingWeeklyEvent(){
    if(!eventState)return false;
    const week=currentWeek();
    return weeklyNotices(week).some(e=>eventNoticeAcknowledged.week!==week||!eventNoticeAcknowledged.ids.includes(e.id));
  }
  function showPaymentNotice(){
    const week=currentWeek();
    if(!venueReady||annualMeeting||paymentNoticeAcknowledgedWeek===week)return false;
    const fee=eventState?.feeReceipts.find(r=>r.week===week);
    const adjusted=(state,delta)=>({...state,receipts:[...(state?.receipts||[]).filter(r=>r.week!==week),{week,amount:(state?.receipts||[]).filter(r=>r.week===week).reduce((sum,r)=>sum+r.amount,0)+(delta||0)}]});
    const notices=CinemaEvents.paymentReminders({week,rent:adjusted(rent,fee?.rentDelta),propertyTax:adjusted(propertyTax,fee?.taxDelta),managementFee,utilityBills});
    if(!notices.length)return false;
    if(paymentNoticeDialog.open)return true;
    const rows=notices.map(notice=>{
      const row=document.createElement('p'),label=document.createElement('span'),amount=document.createElement('strong');
      label.textContent=notice.title;amount.textContent=`NT$${notice.amount.toLocaleString('zh-TW')}`;
      row.append(label,' ',amount);return row;
    });
    document.querySelector('#payment-notice-list').replaceChildren(...rows);
    paymentNoticeDialog.dataset.week=String(week);
    paymentNoticeDialog.showModal();
    return true;
  }
  function renderFinance(){
    renderYearVisuals();
    const now=currentWeek(),receipt=boxOffice?.receipts.find(r=>r.bookedAt===now&&(r.accountingYear??(2022+Math.floor((r.bookedAt-1)/50)))===gameDate.year);
    document.querySelector('.week-badge').textContent=`${displayPeriod()}`;
    document.querySelector('#report-weekly .report-period').textContent=`${displayPeriod()}`;
    document.querySelector('#report-annual .report-period').textContent=String(gameDate.year);
    const net=CinemaDistributor.totals(distributor,now,gameDate.year);
    document.querySelector('#weekly-net-box-office').textContent=net.weekly.toLocaleString('zh-TW');
    document.querySelector('#annual-net-box-office').textContent=net.annual.toLocaleString('zh-TW');
    const eventTotals=CinemaEventRules.totals(eventState,now,gameDate.year);
    const expenses=CinemaOperatingExpenses.totals(operatingExpenses,now,gameDate.year);
    for(const period of['weekly','annual'])for(const key of CinemaOperatingExpenses.KEYS)document.querySelector(`#${period}-${key}`).textContent=expenses[period][key].toLocaleString('zh-TW');
    const utilities=CinemaUtilityBills.totals(utilityBills,now,gameDate.year);
    document.querySelector('#weekly-utilities').textContent=utilities.weekly.toLocaleString('zh-TW');
    document.querySelector('#annual-utilities').textContent=utilities.annual.toLocaleString('zh-TW');
    const rental=CinemaRent.totals(rent,now,gameDate.year);
    const realEstateTax=CinemaPropertyTax.totals(propertyTax,now,gameDate.year);
    const management=CinemaManagementFee.totals(managementFee,now,gameDate.year);
    document.querySelector('#weekly-rent').textContent=(rental.weekly+realEstateTax.weekly+management.weekly+eventTotals.premisesWeekly).toLocaleString('zh-TW');
    document.querySelector('#annual-rent').textContent=(rental.annual+realEstateTax.annual+management.annual+eventTotals.premisesAnnual).toLocaleString('zh-TW');
    document.querySelector('#weekly-box-office').textContent=(receipt?.total||0).toLocaleString('zh-TW');
    const concessions=CinemaConcessions.totals(foodRevenue,now,gameDate.year);
    const merchIncome=CinemaMerchandise.totals(merchandise,now,gameDate.year);
    document.querySelector('#weekly-concessions').textContent=(concessions.weekly+merchIncome.weekly).toLocaleString('zh-TW');
    document.querySelector('#annual-concessions').textContent=(concessions.annual+merchIncome.annual).toLocaleString('zh-TW');
    const spaceIncome=activation?CinemaActivation.totals(activation,now,gameDate.year):null;
    const income=spaceIncome||eventState.receipts.some(r=>r.gross>0)?{weekly:(spaceIncome?.weekly||0)+eventTotals.weekly,annual:(spaceIncome?.annual||0)+eventTotals.annual}:null;
    const row=document.querySelector('#weekly-activation-row');row.hidden=!income;
    if(income){row.querySelector('th').textContent='其它收入';document.querySelector('#weekly-activation').textContent=income.weekly.toLocaleString('zh-TW');}
    document.querySelector('#annual-other-income').textContent=income?income.annual.toLocaleString('zh-TW'):'—';
    document.querySelector('#annual-box-office').textContent=(boxOffice?.byYear[gameDate.year]||0).toLocaleString('zh-TW');
    financialSummary=Object.fromEntries(['weekly','annual'].map(period=>[period,CinemaFinancialTotals.calculate({ticket:net[period],food:concessions[period],merchandise:merchIncome[period],other:income?.[period]||0},{...expenses[period],utilities:utilities[period],premises:rental[period]+realEstateTax[period]+management[period]+eventTotals[period==='weekly'?'premisesWeekly':'premisesAnnual']})]));
    vatState=CinemaVAT.snapshot({distributor,activation,foodRevenue,merchandise,operatingExpenses,rent,propertyTax,managementFee,utilityBills,eventState},gameDate.year,gameDate.week,annualMeeting?.settled===true);
    const vat=vatState.current;
    financialSummary.annual.tax=CinemaFinancialTotals.incomeTax(gameDate.year,net.annual,financialSummary.annual.expenses,financialSummary.annual.income-net.annual,vat.net);
    financialSummary.annual.taxVersion=CinemaFinancialTotals.TAX_VERSION;
    const taxPresentation=CinemaFinancialTotals.taxPresentation(financialSummary.annual.profit,financialSummary.annual.tax,vat);
    financialSummary.annual.afterTaxProfit=taxPresentation.afterTaxProfit;
    financialSummary.annual.reportedPreTaxProfit=taxPresentation.preTaxProfit;
    document.querySelector('#annual-income-tax').textContent=(-taxPresentation.tax||0).toLocaleString('zh-TW');
    if(annualMeeting?.settled&&!annualMeeting.early)eventState=CinemaEventRules.closeYear(eventState,gameDate.year,financialSummary.annual.afterTaxProfit,financialSummary.annual);
    document.querySelector('#annual-profit').textContent=financialSummary.annual.afterTaxProfit.toLocaleString('zh-TW');
    document.querySelector('#weekly-profit').textContent=financialSummary.weekly.profit.toLocaleString('zh-TW');
    document.querySelector('#annual-pretax-profit').textContent=taxPresentation.preTaxProfit.toLocaleString('zh-TW');
    document.querySelector('#report-weekly caption').textContent=`${displayPeriod()} 週報，依本週實際入帳收入與已出帳支出列計`;
    document.querySelector('#report-annual caption').textContent=`${gameDate.year} 年報，依本年度累計入帳收支及預扣稅金列計`;
    updateHallControls();
  }
  function renderProperty() {
    const location=CinemaDatabase.locations.find(location=>location.locationID===property.locationID);
    const summary=document.querySelector('#property-summary');
    summary.querySelector('#property-summary-text').textContent=location.name;summary.hidden=false;
    const report=document.querySelector('#financial-report');
    report.dataset.rentalActive=String(property.rentalActive);report.dataset.realEstateTaxActive=String(property.realEstateTaxActive);
    const field=document.querySelector('#activation-field'),input=form.elements.activationRate;
    field.hidden=!property.hasSpace;input.disabled=!property.hasSpace;
    if(property.hasSpace){
      const activity=CinemaProperty.ACTIVITIES[property.activationType];
      document.querySelector('#activation-name').textContent=activity.name;
      input.dataset.amountUnit=activity.unit;
      for(const key of ['min','max','step'])input[key]=String(activity[key]);
      input.value=input.min;
      if(!input.classList.contains('amount-range'))CinemaParameters.makeSlider(input);
      input.setAttribute('aria-label',`${activity.name}，${activity.unit}`);
    }
  }
  function setBudgetLocks(locks = {}) {
    for (const name of ['maintenance','consumables']) {
      const control = form.elements[name], reason = locks[name];
      const locked = !!reason;
      control.disabled = locked;
      control.closest('.budget-field').classList.toggle('is-locked', locked);
      const badge = document.querySelector(`#${name}-lock`);
      badge.hidden = !locked;
      if (locked) { control.setAttribute('aria-describedby', badge.id); badge.title = typeof reason === 'string' ? reason : '鎖定'; }
      else control.removeAttribute('aria-describedby');
    }
  }
  window.CinemaManagement = {setBudgetLocks(locks){setBudgetLocks(locks);CinemaParameters.syncSliders(form);saveDraft();}};
  setBudgetLocks();
  function renderExclusiveFood() {
    document.querySelector('#exclusive-food').hidden=exclusiveFood===null;
    document.querySelector('#exclusive-food-name').textContent=exclusiveFood||'';
    form.elements.exclusiveFoodPrice.disabled=exclusiveFood===null;
  }
  function renderSpecialPricing(allocation) {
    const formats = [...new Set(allocation.screens.filter(screen => screen.type === 'EXTRA')
      .map(screen => screen.name.replace(/\s*\([^)]*\)$/, '')))];
    const fields = formats.map(format => {
      const label = document.createElement('label'); label.className = 'field';
      const title = document.createElement('span'); title.textContent = `${format}廳`;
      const wrap = document.createElement('span'); wrap.className = 'input-wrap';
      const currency = document.createElement('span'); currency.textContent = 'NT$';
      const input = document.createElement('input'); input.type = 'number';
      input.name = `ticketExtra_${format.replace(/[^a-zA-Z0-9]/g, '')}`;
      input.min = '0'; input.step = '1'; input.placeholder = '—'; input.inputMode = 'numeric';
      CinemaParameters.applyTo(input,id);
      if (typeof restoredDraft?.[input.name] === 'string') input.value = restoredDraft[input.name];
      wrap.append(currency, input);CinemaParameters.makeSlider(input); label.append(title, wrap);label.htmlFor=input.id; return label;
    });
    const container=document.querySelector('#special-ticket-fields');
    for(const input of container.querySelectorAll('input'))savedRanges.delete(input);
    container.replaceChildren(...fields);
    for(const input of container.querySelectorAll('input'))savedRanges.set(input,input.value);
    document.querySelector('#special-ticket-group').hidden = !formats.length;
  }

  const tabList = document.querySelector('.management-tabs');
  const tabs = [...tabList.querySelectorAll('[role="tab"]')];
  function activateTab(tab, moveFocus = false) {
    if(tab.id==='tab-budget'||tab.id==='tab-pricing')syncSavedRanges();
    const listTop = tabList.getBoundingClientRect().top;
    tabs.forEach(button => {
      const active = button === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    });
    if (moveFocus) tab.focus({ preventScroll:true });
    if (listTop <= 1) tabList.scrollIntoView({ block:'start' });
  }
  tabs.forEach(tab => tab.addEventListener('click', () => activateTab(tab)));
  tabList.addEventListener('keydown', event => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let target;
    if (event.key === 'ArrowRight') target = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') target = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;
    else return;
    event.preventDefault();
    activateTab(tabs[target], true);
  });
  const draftKey = `cineman.gameDraft.${id}`;
  const draftStatus = document.querySelector('#draft-status');
  const saveToggle=document.querySelector('#auto-save-toggle');
  let changingPreference=false;
  function showPreference(enabled){
    saveToggle.setAttribute('aria-checked',String(enabled));
    document.querySelector('#auto-save-value').textContent=enabled?'ON':'OFF';
    saveToggle.disabled=changingPreference||!storeAvailable||!venueReady;
  }
  async function syncPreference(){
    if(changingPreference||!storeAvailable||!venueReady)return;
    try{
      const {enabled}=await CinemaSave.getSettings();
      if(!changingPreference)showPreference(enabled);
    }catch{saveToggle.disabled=true;}
  }
  saveToggle.addEventListener('click',async()=>{
    const enabled=saveToggle.getAttribute('aria-checked')!=='true';
    changingPreference=true;saveToggle.disabled=true;
    try{
      await CinemaSave.setEnabled(enabled);
      showPreference(enabled);
      if(enabled)await saveDraft();
      else draftStatus.textContent='自動存檔 OFF';
    }catch{draftStatus.textContent='無法更新自動存檔設定，請重試。';}
    finally{changingPreference=false;syncPreference();}
  });
  window.addEventListener('focus',syncPreference);
  window.addEventListener('pageshow',syncPreference);
  CinemaSave.subscribe(syncPreference);
  form.inert = true;
  async function bootstrap() {
    restoring=true;form.inert=true;tabList.inert=true;
    document.querySelector('#next-week').disabled=true;
    bootFailed = false;venueRetry.hidden = true;
    try {
      const [settings,record] = freshEntry ? [{enabled:null},null] : await Promise.all([
        CinemaSave.getSettings(),
        CinemaSave.getByRun(runId)
      ]);
      checkpoint = record?.cinemaID === id && record.runId === runId ? record : null;
      if (runUrl.searchParams.get('resume') === '1' && !checkpoint) throw Error('找不到這一局的存檔');
      property=CinemaProperty.resolve(CinemaDatabase,id,runId,checkpoint?.property);
      renderProperty();
      exclusiveFood=checkpoint && Object.hasOwn(checkpoint,'exclusiveFood') ? checkpoint.exclusiveFood : CinemaFood.draw(`${id}/${runId}`,checkpoint?.year??2022);
      if(exclusiveFood!==null && !CinemaFood.PRODUCTS.includes(exclusiveFood))throw Error('獨家餐飲存檔無法讀取');
      renderExclusiveFood();
      restoredDraft = checkpoint?.values || null;
      if (!restoredDraft && settings.enabled) {
        // One-time compatibility read; all new writes go exclusively to IndexedDB.
        try { const legacy=JSON.parse(localStorage.getItem(draftKey)||'null');if(legacy?.runId===runId)restoredDraft=legacy.values; } catch {}
      }
      if (checkpoint) {
        gameDate.year=checkpoint.year;gameDate.week=checkpoint.week;
        document.querySelector('.week-badge').textContent=`${displayPeriod()}`;
        document.querySelector('#report-weekly .report-period').textContent=`${displayPeriod()}`;
        document.querySelector('#report-annual .report-period').textContent=String(gameDate.year);
      }
      paymentNoticeAcknowledgedWeek=Number.isSafeInteger(checkpoint?.paymentNoticeAcknowledgedWeek)?checkpoint.paymentNoticeAcknowledgedWeek:0;
      if(Number.isSafeInteger(checkpoint?.eventNoticeAcknowledged?.week)&&Array.isArray(checkpoint.eventNoticeAcknowledged.ids)&&checkpoint.eventNoticeAcknowledged.ids.every(id=>typeof id==='string'))eventNoticeAcknowledged=structuredClone(checkpoint.eventNoticeAcknowledged);
      renderYearVisuals();
      if(checkpoint?.eventBudgetState?.week===currentWeek())for(const [name,old]of Object.entries(checkpoint.eventBudgetState.restore)){
        const control=form.elements[name];if(!control||!old.surcharge&&!old.minimum)continue;
        control.min=String(Math.max(Number(old.min),old.minimum||0)+(old.surcharge||0));control.max=String(Math.max(Number(old.max),old.minimumMax||old.minimum||0)+(old.surcharge||0));control.step=old.step;
      }
      if (restoredDraft) {
        for (const control of form.elements) {
          if (!control.name || CinemaParameters.isDerived(control.name) || !Object.hasOwn(restoredDraft,control.name)) continue;
          if (control.type==='checkbox') control.checked=restoredDraft[control.name]===true;
          else if(control.type==='radio')control.checked=control.value===restoredDraft[control.name];
          else if(typeof restoredDraft[control.name]==='string')control.value=control.classList.contains('amount-range') && restoredDraft[control.name]==='' ? control.min : restoredDraft[control.name];
        }
      }
      for(const name of ['posterQuantity','figureQuantity']) {
        const quantity=form.elements[name];
        if(!Number.isSafeInteger(quantity.valueAsNumber)||quantity.valueAsNumber<0)quantity.value='0';
      }
      annualMeeting=CinemaMeeting.resolve(checkpoint?.annualMeeting,gameDate.year,gameDate.week,runId);
      eventState=CinemaEventRules.resolve(checkpoint?.eventState,currentWeek(),CinemaEventDatabase);
      // Older saves only kept the most recent week's acknowledged IDs.
      for(const key of eventNoticeAcknowledged.ids)rememberReleaseNotice(key,eventNoticeAcknowledged.week);
      hallManagement=CinemaHalls.resolve(checkpoint?.hallManagement,currentWeek());
      eventBudgetState=checkpoint?.eventBudgetState?structuredClone(checkpoint.eventBudgetState):null;
      if(property.hasSpace){const now=currentWeek();activation=CinemaActivation.resolve(checkpoint?.activation,property.activationType,Number(form.elements.activationRate.value),now);form.elements.activationRate.value=String(activation.rate);}
      setBudgetLocks(checkpoint?.budgetLocks || {});
      if (checkpoint?.tabID) { const tab=tabs.find(t=>t.id===checkpoint.tabID);if(tab)activateTab(tab); }
      if (checkpoint?.reportTabID) { const tab=reportTabs.find(t=>t.id===checkpoint.reportTabID);if(tab)activateReport(tab); }
      if (checkpoint?.detailsOpen) {
        document.querySelector('#venue-details-title').setAttribute('aria-expanded','true');
        document.querySelector('#venue-details-panel').hidden=false;
      }
      storeAvailable=true;
      draftStatus.textContent=settings.enabled===false?'自動存檔 OFF':'';
    } catch(error) {
      storeAvailable=false;
      if(!freshEntry || checkpoint) {
        bootFailed=true;venueRetry.hidden=false;
        document.querySelector('#venue-loading').hidden=false;
        document.querySelector('#venue-loading').textContent='無法讀取存檔，請重試或返回首頁。';
        draftStatus.textContent='存檔尚未讀取，沒有重新分派場地。';
        form.inert=true;return;
      }
      if(!property){property=CinemaProperty.draw(CinemaDatabase,id,runId);renderProperty();}
      draftStatus.textContent='自動存檔暫時無法使用，本次設定尚未保存。';
    }
    eventState??=CinemaEventRules.create(currentWeek());
    loadSavedRanges();
    restoring=false;
    await loadVenue();
  }

  function newFormatPrices(){
    const upgrades=eventState?.effects.filter(e=>e.kind==='upgrade'&&e.readyAt===currentWeek())||[];
    if(!upgrades.length||!baseAllocation)return new Set();
    const before=projectedVenue(currentWeek()-1);
    return new Set(upgrades.filter(e=>!before.screens.some(s=>s.type==='EXTRA'&&s.name.replace(/\s*\([^)]*\)$/, '')===e.format)).map(e=>'ticketExtra_'+e.format.replace(/[^a-zA-Z0-9]/g,'')));
  }
  function updateTicketLocks(){
    const locked=gameDate.week!==1;
    const opening=newFormatPrices();
    for(const control of form.querySelectorAll('[name="ticketFull"],[name="secondRunPrice"],[name="secondRunMode"],[name^="ticketExtra_"]')){
      control.disabled=locked&&!opening.has(control.name);control.dataset.yearLocked=String(control.disabled);
      control.title=locked?'每年W1可調整電影票價':'';
    }
    for(const group of [standardPricing,secondRunPricing,document.querySelector('#special-ticket-group')])group.classList.toggle('year-price-locked',locked);
  }
  function updateActivationLock(){
    const input=form.elements.activationRate,now=currentWeek();
    const locked=!!activation&&!CinemaActivation.editable(activation,now);
    input.disabled=!property?.hasSpace||locked;
    input.closest('.budget-field').classList.toggle('is-locked',locked);
    input.title=locked?'設定四週後可調整':'';
  }
  function captureActivation(){
    if(!activation)return;
    const input=form.elements.activationRate,now=currentWeek();
    try{activation=CinemaActivation.change(activation,Number(input.value),now);}catch(error){input.value=String(activation.rate);throw error;}
  }
  function hasOperatingHall(){return currentAllocation?.screens.some(s=>!s.closed&&(!s.underConstructionUntil||s.underConstructionUntil<=currentWeek()))??false;}
  function isShutdownWeek(){return !!eventState&&CinemaEventRules.settings(eventState,currentWeek()).shutdown||venueReady&&!hasOperatingHall();}
  function updateFilmSelectionLock(shutdown){
    form.dataset.shutdown=String(shutdown);
    for(const card of form.querySelectorAll('.film-option')){
      const input=card.querySelector('input[name="featuredFilm"]');input.disabled=shutdown||card.hidden;
      if(shutdown)input.checked=false;card.querySelector('.film-select').disabled=input.disabled;
    }
    const carry=form.querySelector('#carry-film');carry.disabled=shutdown||document.querySelector('#carry-feature').hidden;
    if(shutdown)carry.checked=false;document.querySelector('#carry-feature-button').disabled=carry.disabled;
  }
  function hallFunds(){return CinemaHalls.available(CinemaHalls.cumulativeProfit(financialSummary?.annual.afterTaxProfit,eventState?.annualProfits,gameDate.year),hallManagement,currentWeek());}
  function hasHallProfit(kind,screenID,options={}){return hallFunds()>0&&hallFunds()>=(kind?CinemaHalls.quote(currentAllocation,screenID,kind,options):Math.min(...Object.values(CinemaHalls.COSTS)));}
  function updateHallControls(){
    const disabled=!venueReady||advancing||!!annualMeeting||pendingWeeklyEvent()||!hasHallProfit();
    const toggle=document.querySelector('#hall-alter-toggle');toggle.disabled=disabled;toggle.title='歷年累計稅後獲利須足以支付異動費用';
    for(const button of document.querySelectorAll('[data-hall-action]')){const screen=currentAllocation?.screens.find(s=>s.eventScreenID===Number(button.closest('tr').dataset.screenId));button.disabled=disabled||!screen||CinemaHalls.usedThisWeek(hallManagement,currentWeek(),screen.eventScreenID,button.dataset.hallAction)||(['close','demolish','merge'].includes(button.dataset.hallAction)&&currentAllocation.screens.length<=1)||!hasHallProfit(button.dataset.hallAction,screen?.eventScreenID)||!!screen?.pendingAlteration||!!screen?.underConstructionUntil||(button.dataset.hallAction==='split'&&screen?.size<40);}
  }
  function updateControls() {
    document.querySelector('#open-share').disabled=!venueReady||restoring||advancing;
    syncSavedRanges();
    applyEventBudgets();
    updateTicketLocks();updateActivationLock();
    form.inert=restoring||!venueReady||!!annualMeeting;tabList.inert=!venueReady||!!annualMeeting;form.hidden=!!annualMeeting;tabList.hidden=!!annualMeeting;
    document.querySelector('.operations-section').hidden=!!annualMeeting;
    document.querySelector('#next-week').hidden=false;
    const nextLabel=annualMeeting?.early?'退出':annualMeeting?(gameDate.year===2026?'結束營運':'下一年度'):gameDate.week===50?'年度會議':'下一週';
    const nextButton=document.querySelector('#next-week');if(nextButton.dataset.label!==nextLabel){nextButton.dataset.label=nextLabel;nextButton.replaceChildren(nextLabel+' ');const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='→';nextButton.append(arrow);}
    CinemaParameters.updateDerived(form);
    CinemaParameters.syncSliders(form);
    for (const item of ['poster', 'figure']) {
      const enabled = form.elements[`${item}Enabled`].checked;
      const settings = document.querySelector(`#${item}-settings`);
      const stock=merchandise?.stock[item]||0;
      document.querySelector(`#${item}-stock`).textContent=stock.toLocaleString('zh-TW');
      document.querySelector(`#${item}-inventory`).hidden=!enabled&&!stock;
      form.elements[`${item}Scrap`].disabled=!stock;
      form.elements[`${item}Scrap`].closest('.merch-scrap').hidden=!stock;
      settings.hidden = !enabled;
      settings.disabled = !enabled;
      form.elements[`${item}Enabled`].setAttribute('aria-expanded', String(enabled));
    }
    CinemaParameters.syncSliders(form);
    const shutdown=isShutdownWeek();updateFilmSelectionLock(shutdown);
    updateHallControls();
    const featured = form.querySelector('input[name="featuredFilm"]:checked');
    document.querySelector('#next-week').disabled = advancing || !venueReady || (!annualMeeting&&pendingWeeklyEvent()) || (!annualMeeting&&!shutdown&&(movies?.current.length>0||CinemaBoxOffice.carryCandidate(movies,boxOffice))&&!featured);
    updateFeaturedShare(featured,shutdown);
    films.update();
  }
  function updateFeaturedShare(featured=form.querySelector('input[name="featuredFilm"]:checked'),shutdown=isShutdownWeek()) {
    const share = document.querySelector('#featured-share');
    share.disabled = shutdown || !featured || !venueReady;
    if(venueReady)share.value=String(Math.max(1,Math.min(Number(share.value),CinemaMovieRules.maximumFeaturedSlots(venueScreenCount,id))));
    const percentage = venueReady ? CinemaFilms.sharePercentage(Number(share.value),venueScreenCount,id) : 0;
    const formattedShare = percentage.toLocaleString('zh-TW',{maximumFractionDigits:2}) + '%';
    document.querySelector('#share-output').textContent = featured && venueReady ? formattedShare : '—';
    if (venueReady) share.setAttribute('aria-valuetext',`${formattedShare}（${share.value}／${share.max}${id==='C02'?'刻度':'場'}）`);
    document.querySelector('#featured-settings').hidden = shutdown || !featured;
    if (featured) document.querySelector('#featured-heading').textContent = `選擇《${films.titleFor(featured.value)}》為本週主打，場次占比`;
  }
  function formValues() {
    const values = {};
    for (const control of form.elements) {
      if (!control.name || CinemaParameters.isDerived(control.name) || control.closest('.special-screenings')?.disabled || (control.name==='activationRate'&&!property?.hasSpace)) continue;
      if (control.type==='checkbox')values[control.name]=control.checked;
      else if(control.type==='radio'){if(control.checked)values[control.name]=control.value;}
      else values[control.name]=savedRanges.get(control)??control.value;
    }
    return values;
  }
  let draftTimer;
  function saveDraft(stageForNavigation=false) {
    clearTimeout(draftTimer);
    if(restoring || !venueReady || !storeAvailable)return saveQueue;
    const values=formValues();
    const budgetLocks=Object.fromEntries(['maintenance','consumables'].map(name=>[name,form.elements[name].dataset.eventLocked ? (checkpoint?.budgetLocks?.[name]||false) : form.elements[name].disabled ? document.querySelector(`#${name}-lock`).title || true : false]));
    const snapshot={cinemaID:id,cinemaName:cinema.name,runId,year:gameDate.year,week:gameDate.week,
      values,featuredCapacity:CinemaFilms.screeningCapacity(venueScreenCount,id),allocation:baseAllocation,hallManagement,exclusiveFood,property,eventState,eventBudgetState,vat:vatState,activation,annualMeeting,movies,boxOffice,distributor,rent,propertyTax,managementFee,operatingExpenses,utilityBills,foodRevenue,merchandise,budgetLocks,paymentNoticeAcknowledgedWeek,eventNoticeAcknowledged,
      tabID:tabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.id,
      reportTabID:reportTabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.id,
      detailsOpen:document.querySelector('#venue-details-title').getAttribute('aria-expanded')==='true'};
    if(stageForNavigation===true)CinemaSave.stageNavigation(snapshot);
    const revision=++saveRevision;
    // Start the transaction immediately, including before navigation/refresh.
    // IndexedDB orders overlapping readwrite transactions on these stores.
    saveQueue=CinemaSave.save(snapshot,{onPreference:enabled=>{if(revision===saveRevision&&!changingPreference)showPreference(enabled);if(revision===saveRevision)draftStatus.textContent=enabled?'自動存檔中…':'自動存檔 OFF';}}).then(written=>{
      if(revision===saveRevision){draftStatus.textContent=written?'已自動存檔':'自動存檔 OFF';}return written;
    }).catch(()=>{if(revision===saveRevision){draftStatus.textContent='自動存檔失敗，本次設定尚未保存。';}return false;});
    return saveQueue;
  }
  // A browser reset would also clear amount outputs and the weekly total.
  form.addEventListener('reset', event => event.preventDefault());
  form.addEventListener('submit', event => event.preventDefault());
  function queueDraftSave(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>saveDraft(),150);}
  function updateRangeControl(input){
    if(savedRanges.has(input)&&!input.disabled)savedRanges.set(input,input.value);
    syncSavedRanges();
    if(input.name==='activationRate'){captureActivation();updateActivationLock();}
    if(input.name==='ticketFull')CinemaParameters.updateDerived(form);
    if(input.classList.contains('amount-range'))CinemaParameters.syncSliders(form,input);
    if(input.name==='featuredSlots')updateFeaturedShare();
  }
  form.addEventListener('input', event => {
    const input=event.target;
    if(input.type==='range')updateRangeControl(input);
    else if(!['checkbox','radio','select-one'].includes(input.type))updateControls();
    queueDraftSave();
  });
  form.addEventListener('change', event => {
    const input=event.target;
    // Keyboard range steps emit both input and change. Coalesce the whole
    // burst instead of cloning the full save and repainting on every step.
    if(input.type==='range'){updateRangeControl(input);queueDraftSave();return;}
    if(input.name==='activationRate')captureActivation();updateControls();saveDraft();
  });
  startGame();
  const homePrefetch=document.createElement('link');homePrefetch.rel='prefetch';homePrefetch.as='document';homePrefetch.href=document.querySelector('.logo a').href;document.head.append(homePrefetch);
  for (const list of [tabList,reportTabList]) {
    list.addEventListener('click',()=>saveDraft());
    list.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key))saveDraft();});
  }
  document.querySelector('#venue-details-title').addEventListener('click',()=>saveDraft());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDraft();});
  window.addEventListener('pagehide',()=>saveDraft());
  document.querySelector('.logo a').addEventListener('click',event=>{
    if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    // Let the native link navigate immediately. The homepage can finish the
    // checkpoint if this page's in-flight IndexedDB transaction is interrupted.
    saveDraft(true);
  });
  const hallDialog=document.querySelector('#hall-alter-dialog'),hallForm=document.querySelector('#hall-alter-form'),hallInput=document.querySelector('#hall-rename-input');
  let hallRequest=null;
  const splitFields=document.querySelector('#hall-split-fields'),splitCount=document.querySelector('#hall-split-count'),splitSeats=document.querySelector('#hall-split-seats'),mergeFields=document.querySelector('#hall-merge-fields'),mergeOptions=document.querySelector('#hall-merge-options');
  function hallOptions(){return{seats:[...splitSeats.querySelectorAll('select')].map(input=>Number(input.value)),screenIDs:[...mergeOptions.querySelectorAll('input:checked')].map(input=>Number(input.value))};}
  const hiddenHallMessages=new Set(['廳名未變更，不收費','每廳座位須為正整數，分割至少2廳','分割後每廳至少20席','分割後座位總數不可增加','不支援的影廳異動','影廳狀態已變更']);
  const hallErrorText=message=>hiddenHallMessages.has(message)?'':message;
  function refreshHallQuote(){
    if(!hallRequest||hallForm.dataset.result==='rejected')return;
    const {kind,screenID}=hallRequest,options=hallOptions(),screen=currentAllocation.screens.find(s=>s.eventScreenID===screenID),name=CinemaHalls.nameOf(screen);
    const cost=CinemaHalls.quote(currentAllocation,screenID,kind,options).toLocaleString('zh-TW'),selected=currentAllocation.screens.filter(s=>options.screenIDs.includes(s.eventScreenID));
    let text={rename:`改名每廳需支付$${cost}`,close:`關閉每廳需支付$${cost}`,reopen:`重啟每廳需支付$${cost}`,demolish:`拆除${name}需支付$${cost}`,split:`分割${name}需支付$${cost}`,merge:selected.length>=2&&selected.reduce((n,s)=>n+s.size,0)<=500&&CinemaHalls.floorSeats(selected.reduce((n,s)=>n+s.size,0))>=20?`合併${selected.map(CinemaHalls.nameOf).join('、')}需支付$${cost}`:'請選擇要合併的影廳'}[kind];
    document.querySelector('#hall-alter-message').textContent=text;
    let error='';
    if(kind==='split'){
      const total=options.seats.reduce((n,s)=>n+s,0);document.querySelector('#hall-split-summary').textContent=`原${screen.size.toLocaleString('zh-TW')}席，分割為${options.seats.length}廳合計${total.toLocaleString('zh-TW')}席`;
      if(Number(splitCount.value)>4)error='超過可分割廳數';else if(options.seats.length<2)error='分割至少2廳';else if(total>screen.size)error='分割後座位總數不可增加';
    }
    if(kind==='merge'){
      const total=selected.reduce((n,s)=>n+s.size,0),result=CinemaHalls.floorSeats(total);
      document.querySelector('#hall-merge-summary').textContent=selected.length<2||total>500?'':`合併後共${result.toLocaleString('zh-TW')}席`;
      if(selected.length>=2){if(total>500)error='合併後過大';else if(result<20)error='合併後至少20席';}
    }
    if(!error&&!hasHallProfit(kind,screenID,options))error='現金流不足支付異動';
    if(!error&&(kind!=='merge'||selected.length>=2)&&(kind!=='rename'||hallInput.value.trim())){try{CinemaHalls.change(hallManagement,currentAllocation,currentWeek(),screenID,kind,hallInput.value,options);}catch(invalid){error=invalid.message;}}
    document.querySelector('#hall-alter-error').textContent=hallErrorText(error);document.querySelector('#hall-alter-confirm').disabled=!!error||(kind==='merge'&&selected.length<2)||(kind==='rename'&&!hallInput.value.trim());
  }
  function renderSplitSeats(){
    if(hallRequest?.kind!=='split')return;
    const screen=currentAllocation.screens.find(s=>s.eventScreenID===hallRequest.screenID),count=Number(splitCount.value);splitSeats.replaceChildren();
    const initial=CinemaHalls.partitionSeats(screen.size,count);
    const rows=initial.map((size,i)=>{const label=document.createElement('label');label.textContent=`第${i+1}廳座位`;const select=document.createElement('select');select.required=true;
      for(const value of CinemaHalls.SEAT_SIZES.filter(n=>n<=screen.size)){const option=document.createElement('option');option.value=String(value);option.textContent=`${value}席`;select.append(option);}select.value=String(size);label.append(select);return label;});splitSeats.append(...rows);refreshHallQuote();
  }
  hallInput.addEventListener('input',refreshHallQuote);
  splitCount.addEventListener('input',renderSplitSeats);splitSeats.addEventListener('change',refreshHallQuote);
  mergeOptions.addEventListener('change',event=>{if(mergeOptions.querySelectorAll('input:checked').length>3){event.target.checked=false;refreshHallQuote();document.querySelector('#hall-alter-error').textContent='超過合併廳數上限';document.querySelector('#hall-alter-confirm').disabled=true;}else refreshHallQuote();});
  document.querySelector('#venue-screens').addEventListener('click',event=>{
    const button=event.target.closest('[data-hall-action]');if(!button||button.disabled||!venueReady||advancing||annualMeeting||pendingWeeklyEvent()||!hasHallProfit())return;
    const screenID=Number(button.closest('tr').dataset.screenId),screen=currentAllocation.screens.find(s=>s.eventScreenID===screenID);if(!screen)return;
    const kind=button.dataset.hallAction,name=CinemaHalls.nameOf(screen);
    hallRequest={screenID,kind};delete hallForm.dataset.result;document.querySelector('#hall-alter-title').hidden=false;document.querySelector('#hall-alter-title').classList.remove('sr-only');document.querySelector('#hall-alter-cancel').classList.remove('gold-button');document.querySelector('#hall-alter-confirm').disabled=false;document.querySelector('#hall-alter-confirm').hidden=false;document.querySelector('#hall-alter-cancel').textContent='取消';document.querySelector('#hall-alter-title').textContent=kind==='rename'?name:`${{close:'關閉',demolish:'拆除',reopen:'重啟',split:'分割',merge:'合併'}[kind]}${name}`;
    document.querySelector('#hall-rename-label').hidden=kind!=='rename';hallInput.required=kind==='rename';hallInput.value='';
    splitFields.hidden=kind!=='split';splitCount.disabled=kind!=='split';mergeFields.hidden=kind!=='merge';mergeFields.disabled=kind!=='merge';splitSeats.replaceChildren();mergeOptions.replaceChildren();
    if(kind==='split'){splitCount.max=String(Math.min(4,Math.floor(screen.size/20)));splitCount.value='2';renderSplitSeats();}
    if(kind==='merge')for(const candidate of currentAllocation.screens){
      const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=String(candidate.eventScreenID);input.checked=candidate.eventScreenID===screenID;input.disabled=input.checked||CinemaHalls.usedThisWeek(hallManagement,currentWeek(),candidate.eventScreenID,'merge')||!!candidate.pendingAlteration||!!candidate.underConstructionUntil;label.append(input,document.createTextNode(`${CinemaHalls.nameOf(candidate)}（${candidate.size}席）`));mergeOptions.append(label);
    }
    refreshHallQuote();hallDialog.showModal();
    const hallConfirm=document.querySelector('#hall-alter-confirm');
    (kind==='rename'?hallInput:hallConfirm.disabled?document.querySelector('#hall-alter-cancel'):hallConfirm).focus({preventScroll:true});
  });
  hallDialog.addEventListener('cancel',event=>{if(hallForm.dataset.result==='rejected')event.preventDefault();});
  document.querySelector('#hall-alter-cancel').addEventListener('click',()=>hallDialog.close());
  hallForm.addEventListener('submit',event=>{
    event.preventDefault();if(!hallRequest||advancing||annualMeeting||pendingWeeklyEvent())return;
    try{
      const options=hallOptions();if(!hasHallProfit(hallRequest.kind,hallRequest.screenID,options))throw Error('現金流不足支付異動');
      const result=CinemaHalls.submit(hallManagement,currentAllocation,currentWeek(),hallRequest.screenID,hallRequest.kind,hallInput.value,options,runId);
      hallManagement=result.state;
      if(!result.approved){
        document.querySelector('#hall-alter-title').hidden=true;document.querySelector('#hall-alter-title').textContent='影廳異動結果';document.querySelector('#hall-alter-title').classList.add('sr-only');document.querySelector('#hall-alter-cancel').classList.add('gold-button');
        document.querySelector('#hall-alter-message').textContent=result.reason==='contract'?'尚在合約期間，授權方駁回異動':result.reason==='building'?'建管處審查未予核准':'股東會否決本次異動';
        document.querySelector('#hall-alter-error').textContent='';splitFields.hidden=true;mergeFields.hidden=true;splitSeats.replaceChildren();hallRequest=null;hallForm.dataset.result='rejected';
        document.querySelector('#hall-alter-confirm').disabled=true;document.querySelector('#hall-alter-confirm').hidden=true;document.querySelector('#hall-alter-cancel').textContent='了解';document.querySelector('#hall-alter-cancel').focus();
        updateHallControls();saveDraft();return;
      }
      projectEventVenue();updateControls();hallRequest=null;hallDialog.close();saveDraft();
    }catch(error){document.querySelector('#hall-alter-error').textContent=hallErrorText(error.message);document.querySelector('#hall-alter-confirm').disabled=true;}
  });
  document.querySelector('#next-week').addEventListener('click',()=>advanceWeek(!!annualMeeting));
  const ticketConfirmDialog=document.querySelector('#ticket-confirm-dialog');
  const paymentNoticeDialog=document.querySelector('#payment-notice-dialog');
  paymentNoticeDialog.addEventListener('cancel',event=>event.preventDefault());
  document.querySelector('#payment-notice-ok').addEventListener('click',()=>{
    paymentNoticeAcknowledgedWeek=Number(paymentNoticeDialog.dataset.week);
    paymentNoticeDialog.close();
    saveDraft();
    CinemaEvents.present();
  });
  function returnToTicketPricing(){
    ticketConfirmDialog.close();
    activateTab(tabs.find(tab=>tab.id==='tab-pricing'),true);
    tabList.scrollIntoView({block:'start'});
    saveDraft();
  }
  document.querySelector('#ticket-return').addEventListener('click',returnToTicketPricing);
  ticketConfirmDialog.addEventListener('cancel',event=>{event.preventDefault();returnToTicketPricing();});
  document.querySelector('#ticket-confirm').addEventListener('click',()=>{
    ticketConfirmDialog.close();
    advanceWeek(false,true);
  });
  document.querySelectorAll('#final-screen a[href="index.html"]').forEach(link=>link.addEventListener('click',()=>saveDraft(true)));
  CinemaWeekShare.init(()=>{
    const read=selector=>document.querySelector(selector).textContent.trim();
    const report=annualMeeting?'annual':'weekly';
    const common={
      name:cinema.name,period:displayPeriod().replace(/ W/,'W'),src:sceneAsset('exterior',exterior).src,
      halls:read('#venue-screen-count'),seats:read('#venue-seat-count'),
      rows:[...document.querySelectorAll('#report-'+report+' tbody tr:not([hidden])')]
        .map(row=>Array.from(row.cells,c=>c.textContent.trim())),
      annual:read('#annual-profit')
    };
    if(annualMeeting){
      const ranking=[...document.querySelectorAll('.meeting-ranking li')];
      return {...common,meeting:true,profit:read('#annual-pretax-profit'),tax:read('#annual-income-tax'),
        chart:new XMLSerializer().serializeToString(CinemaMeeting.renderTrend(meetingTrend())),
        heading:read('.meeting-ranking h4'),speaker:read('.meeting-response h4'),
        films:ranking.length?ranking.map((li,i)=>(i+1)+'. '+li.textContent):[read('.meeting-ranking p')],
        events:[read('.meeting-response p')]};
    }
    const week=currentWeek(),values=formValues();
    const fraction=Number(values.featuredSlots)/CinemaFilms.screeningCapacity(venueScreenCount,id);
    const plan=CinemaBoxOffice.screeningPlan(movies,id,values.featuredFilm,fraction,boxOffice,venueScreenCount,CinemaMovieDatabase);
    const special=new Set();
    if(!secondRun&&!CinemaEventRules.ticketZero(eventState,week)){
      for(const suffix of ['',2,3,4,5])special.add(values['specialMovie'+suffix]);
    }
    const titles=new Map(CinemaMovieDatabase.movies.map(m=>[m.id,m.title]));
    const paused=!hasOperatingHall()||CinemaEventRules.settings(eventState,week).shutdown;
    const films=paused?[]:Object.keys(plan.shares)
      .filter(key=>plan.shares[key]>0||special.has(key)&&!plan.removed.includes(key))
      .map(key=>titles.get(key));
    const events=weeklyNotices(week,true);
    return {...common,films,events:events.map(e=>e.message).filter(Boolean),profit:read('#weekly-profit')};
  });

  function showFinalScreen(playFilm=false){
    const model=CinemaFinal.summary({cinema,states:{distributor,activation,foodRevenue,merchandise,operatingExpenses,rent,propertyTax,managementFee,utilityBills,eventState},boxOffice,database:CinemaMovieDatabase,secondRun});
    CinemaFinal.show(model,{playFilm});
  }
  async function advanceWeek(fromMeeting=false,ticketConfirmed=false) {
    if(advancing||!venueReady)return;
    if(annualMeeting?.early){location.href='index.html';return;}
    if(!annualMeeting&&pendingWeeklyEvent())return;
    const instantEnd=eventState.effects.some(e=>e.kind==='end'&&e.start===currentWeek()&&e.source.endsWith('/'+currentWeek()));
    if(!annualMeeting&&instantEnd){openImmediateMeeting();return;}
    if(annualMeeting&&!fromMeeting)return;
    if(annualMeeting?.settled&&!annualMeeting.early&&gameDate.year===2026){
      annualMeeting={...annualMeeting,completed:true};saveDraft();showFinalScreen(true);return;
    }
    if(!annualMeeting?.settled&&!isShutdownWeek()&&((movies.current.length||CinemaBoxOffice.carryCandidate(movies,boxOffice))&&!form.querySelector('[name="featuredFilm"]:checked')))return;
    if((gameDate.week===1||newFormatPrices().size>0)&&!annualMeeting&&!ticketConfirmed){
      if(!ticketConfirmDialog.open){document.querySelector('#ticket-confirm-title').textContent=gameDate.week===1?'請確認今年度電影票價':'請確認新特殊廳票價';ticketConfirmDialog.showModal();document.querySelector('#ticket-return').focus();}
      return;
    }
    advancing=true;updateControls();
    try {
      const values=formValues(),finishing=annualMeeting?.settled===true,earlyClosing=!finishing&&CinemaEventRules.ending(eventState,currentWeek()),closing=(gameDate.week===50||earlyClosing)&&!finishing;
      if(finishing){
        const next=CinemaBoxOffice.completeYear({nextScreenCount:CinemaHalls.operating(projectedVenue(movies.lastWeek+1)).screenCount,database:CinemaMovieDatabase,movies,cinemaID:id,allocation:CinemaHalls.operating(currentAllocation)},boxOffice);
        movies=next.movies;gameDate.year=next.year;gameDate.week=next.week;annualMeeting=null;
        exclusiveFood=CinemaFood.nextYear(`${id}/${runId}`,gameDate.year,exclusiveFood);renderExclusiveFood();
      }else{
        captureActivation();
        for(const [name,old]of Object.entries(eventBudgetState?.restore||{}))if(old.surcharge)values[name]=String(Number(values[name])-old.surcharge);
        const sourceWeek=currentWeek(),eventSettings=CinemaEventRules.settings(eventState,sourceWeek),sourceProfit=financialSummary.weekly.profit,noOperatingHalls=!hasOperatingHall(),plannedConstruction=noOperatingHalls&&(!!currentAllocation.pendingHallWorks?.length||currentAllocation.screens.some(s=>s.underConstructionUntil>sourceWeek));
        const activeAllocation=CinemaHalls.operating(currentAllocation);
        const settlementAllocation=activeAllocation.screenCount?activeAllocation:{...baseAllocation,screenCount:1,totalSeats:1,screens:[{type:'A',name:'停止營業',size:1,underConstructionUntil:999999}],counts:{A:1,B:0,C:0,EXTRA:0}};
        const next=CinemaBoxOffice.advance({nextScreenCount:CinemaHalls.operating(projectedVenue(sourceWeek+1)).screenCount,database:CinemaMovieDatabase,movies,cinemaID:id,locationID:property.locationID,allocation:settlementAllocation,values,events:eventState},boxOffice,{deferRelease:closing,earlyClose:earlyClosing});
        const nextActivation=activation?CinemaActivation.advance(activation,movies.lastWeek,next.receipt.films.reduce((sum,f)=>sum+f.dailyViewers,0),runId,next.receipt.accountingYear,eventSettings.spaceZero||noOperatingHalls):null;
        const nextFood=CinemaConcessions.advance(foodRevenue,next.receipt,values,exclusiveFood,runId,venueScreenCount,Math.max(1,activeAllocation.totalSeats),{zero:eventSettings.foodZero||noOperatingHalls,factor:eventSettings.foodFactor,add:eventSettings.foodAdd});
        const nextMerchandise=CinemaMerchandise.advance(merchandise,next.receipt,values,runId);
        const nextExpenses=CinemaOperatingExpenses.advance(operatingExpenses,next.receipt,values,nextMerchandise.receipts.at(-1),CinemaHalls.expenses(hallManagement,sourceWeek),eventSettings.expenses,eventSettings.costFactors);
        eventState=CinemaEventRules.finish(eventState,{week:sourceWeek,halls:currentAllocation.screenCount,noOperatingHalls,plannedConstruction,values,foodReceipt:nextFood.receipts.at(-1),merchandiseReceipt:nextMerchandise.receipts.at(-1),ticketReceipt:next.receipt,profit:sourceProfit});
        restoreEventBudgets(values);
        operatingExpenses=nextExpenses;merchandise=nextMerchandise;foodRevenue=nextFood;activation=nextActivation;movies=next.movies;boxOffice=next.ledger;gameDate.year=next.year;gameDate.week=next.week;
        annualMeeting=closing?{...CinemaMeeting.create(gameDate.year,runId,true),...(earlyClosing?{early:true}:{} )}:null;
      }
      movies=CinemaEventRules.reissue(movies,eventState,currentWeek());
      projectEventVenue();
      if(!annualMeeting?.settled)movies=CinemaBoxOffice.capLineup(movies,boxOffice,id,CinemaHalls.operating(currentAllocation).screenCount);
      rent=CinemaRent.sync(rent,property,currentAllocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      propertyTax=CinemaPropertyTax.sync(propertyTax,property,currentAllocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      managementFee=CinemaManagementFee.sync(managementFee,property,currentAllocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      utilityBills=CinemaUtilityBills.sync(utilityBills,property,currentAllocation.totalSeats,CinemaMovieRules.absoluteWeek(gameDate.year,gameDate.week));
      for(const kind of CinemaMerchandise.KINDS){values[kind+'Quantity']='0';values[kind+'Scrap']=false;form.elements[kind+'Quantity'].value='0';form.elements[kind+'Scrap'].checked=false;}
      delete values.featuredFilm;values.featuredSlots=String(CinemaFilms.screeningCapacity(venueScreenCount,id)-1);values.specialCount='1';
      for(let i=1;i<=5;i++)values['specialMovie'+(i===1?'':i)]='';
      restoredDraft=values;if(!annualMeeting?.settled)renderMovieWeek(values);form.elements.specialCount.value='1';form.elements.featuredSlots.value=values.featuredSlots;
      prepareEvents();
      distributor=CinemaDistributor.sync(distributor,{database:CinemaMovieDatabase,movies,boxOffice,cinemaID:id,now:currentWeek(),year:gameDate.year});
      updateControls();renderFinance();
      renderBulletin();
      CinemaVenue.collapseDetails();
      if(annualMeeting?.settled){activateReport(reportTabs.find(tab=>tab.id==='tab-annual'));document.querySelector('#annual-meeting-section').scrollIntoView({block:'start',behavior:'smooth'});}
      checkpoint={...checkpoint,movies,boxOffice,distributor,rent,propertyTax,managementFee,operatingExpenses,utilityBills,foodRevenue,merchandise,activation,annualMeeting,featuredCapacity:CinemaFilms.screeningCapacity(venueScreenCount,id),allocation:baseAllocation,hallManagement,eventState,eventBudgetState,values,year:gameDate.year,week:gameDate.week};
      saveDraft();
    }catch(error){document.querySelector('#dialog-save-status').textContent=error.message;document.querySelector('#week-dialog').showModal();console.error('Weekly settlement failed:',error);}
    finally{advancing=false;updateControls();}
  }
  async function startGame() {
    try {
      await bootstrap();
    } catch(error) {
      bootFailed=true;restoring=true;venueReady=false;form.inert=true;
      venueRetry.hidden=false;
      const message=document.querySelector('#venue-loading');
      message.hidden=false;message.textContent='遊戲資料暫時無法載入，請重試或點選 CineMan 返回首頁。';
      draftStatus.textContent='本次載入失敗，既有存檔未變更。';
      console.error('Game initialization failed:',error);
    } finally {
      renderYearVisuals();
      // Give the selected hero a brief chance to decode, never an unbounded
      // image/network wait. Footer images and recovery controls never block entry.
      if(venueReady&&typeof exterior.decode==='function'){
        let imageTimer;
        try{await Promise.race([exterior.decode(),new Promise(resolve=>{imageTimer=setTimeout(resolve,180);})]);}
        catch{ /* A failed image must never trap the game behind its curtains. */ }
        finally{clearTimeout(imageTimer);}
      }
      // Errors must never leave the retry control trapped behind the curtains.
      if(venueReady&&annualMeeting?.completed&&annualMeeting.settled&&!annualMeeting.early&&gameDate.year===2026)showFinalScreen();
      document.body.classList.add('reveal');
      setTimeout(() => document.body.classList.remove('page-entering', 'reveal'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500);
    }
  }
}
