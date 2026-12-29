const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');globalThis.CinemaMovieRules=require('../movie-rules.js');globalThis.CinemaParameters=require('../parameter-rules.js');globalThis.CinemaRent=require('../rent-rules.js');globalThis.CinemaEventRules=require('../event-rules.js');globalThis.CinemaProperty=require('../property-rules.js');
const E=CinemaEventRules,B=require('../box-office.js'),C=require('../concessions-rules.js'),A=require('../activation-rules.js'),M=require('../merchandise-rules.js'),O=require('../operating-expenses.js'),F=require('../financial-totals.js'),db=require('../data/events.json'),movies=require('../data/movies.json');
const context={database:movies,cinemaID:'C03',locationID:'LOC01',allocation:{screenCount:2,totalSeats:400,screens:[{type:'A',name:'A',size:300,eventScreenID:0},{type:'B',name:'B',size:100,eventScreenID:1}],counts:{A:1,B:1,C:0,EXTRA:0}},movies:{version:1,weeksPerYear:50,seed:'event-effects',lastWeek:2,current:['MV0057','MV0504'],history:[{id:'MV0057',releasedAt:2,retiredAt:null,initial:false},{id:'MV0504',releasedAt:2,retiredAt:null,initial:false}]},values:{ticketFull:300,marketing:10000,maintenance:10000,foodCost:100000,staffing:100000,featuredFilm:'MV0057',featuredSlots:6,specialMovie:'MV0057',specialPrice:400,popcornPrice:100,drinkPrice:100}};
const baseline=B.settle(context);
function state(id,choice){const event={...db.events.find(e=>e.id===id),condition:{}},ctx={...context,week:2,seed:'event-effects',property:{cinemaID:'C03',runId:'event-effects',tenure:'rented',rentalActive:true,locationID:'LOC01'},rent:{locationCoefficient:1},minimums:{staffing:0,maintenance:0}};let s=E.begin(E.create(2),ctx,{events:[event]});if(choice)s=E.decide(s,ctx,s.draws[0].key,choice);return s;}
const affected=B.settle({...context,events:state('ea001')});assert(affected.films[0].dailyViewers<baseline.films[0].dailyViewers);assert.equal(affected.films[1].dailyViewers,baseline.films[1].dailyViewers);assert.equal(affected.films[0].specialGross,baseline.films[0].specialGross);
const zero=B.settle({...context,events:state('ec001')});assert.equal(zero.films[0].rate,0);assert.equal(zero.films[0].regularGross,0);assert.equal(zero.films[0].specialGross,baseline.films[0].specialGross);assert.equal(zero.films[1].regularGross,baseline.films[1].regularGross);
const bigger=B.settle({...context,events:state('ee022')});assert.equal(bigger.films[0].specialViewers,200);assert.equal(bigger.films[0].dailyViewers,baseline.films[0].dailyViewers);
const shut=state('eb002','2'),shutdown=B.settle({...context,events:shut});assert.equal(shutdown.total,0);assert(shutdown.films.every(f=>f.dailyViewers===0&&f.specialViewers===0));
const built=B.settle({...context,allocation:{...context.allocation,screens:context.allocation.screens.map((s,i)=>({...s,...(i===0?{underConstructionUntil:13}:{})}))}});assert.equal(built.films[1].dailyViewers,Math.round(baseline.films[1].dailyViewers/4));
console.log('PASS real box-office events, explicit zero beats attendance floor, special-film/session immunity, baseline override, shutdown and closed construction seats');
const f=C.advance(C.create(),baseline,context.values,null,'event-effects',2,400,{zero:false,factor:3,add:300000});assert(f.receipts[0].gross>300000);assert.deepEqual(C.resolve(f,3),f);
const free=C.advance(C.create(),baseline,{...context.values,foodCost:0},null,'event-effects',2,400,{zero:false,factor:100,add:300000});assert.equal(free.receipts[0].gross,0);assert.deepEqual(C.resolve(free,3),free);
const halted=C.advance(C.create(),baseline,context.values,null,'event-effects',2,400,{zero:true,factor:3,add:300000});assert.equal(halted.receipts[0].gross,0);assert.deepEqual(C.resolve(halted,3),halted);
let space=A.create('parking',10,1);space=A.advance(space,1,100,'events',undefined,true);assert.equal(space.receipts[0].gross,0);assert.deepEqual(A.resolve(space,'parking',10,2),space);
const merch=M.advance(M.create(),shutdown,{posterEnabled:true,posterQuantity:100,posterPrice:100,figureEnabled:true,figureQuantity:10,figurePrice:500});assert.equal(merch.receipts[0].total,0);assert.equal(merch.stock.poster,100);assert.deepEqual(M.resolve(merch,3),merch);
const expense=O.advance(O.create(),baseline,{...context.values,consumables:1000},M.advance(M.create(),baseline,{posterQuantity:0,figureQuantity:0}).receipts.at(-1),[],{personnel:20000,goods:150000,maintenance:60000000,marketing:0,other:100000});assert.equal(expense.receipts[0].amounts.personnel,140500);assert.equal(expense.receipts[0].amounts.maintenance,60010000);assert.deepEqual(O.resolve(expense,3),expense);
console.log('PASS versioned food boosts, zero-cost priority, paused space income, unsold merchandise and additive expense buckets/reload');
const eventState={receipts:[{earnedAt:1,bookedAt:2,accountingYear:2022,gross:123456}],feeReceipts:[{week:4,year:2022,rentDelta:100000,taxDelta:0}]};const trend=F.annualTrend(2022,{eventState});assert.equal(trend.points[1].profit,121728);assert.equal(trend.points[3].profit,23456);
console.log('PASS event cash and future rent adjustments feed annual profit graph without gross double-counting');
const finished=E.finish(E.create(1),{week:1,halls:2,values:{...context.values,posterQuantity:1000,posterPrice:100,posterEnabled:false},foodReceipt:f.receipts[0],merchandiseReceipt:{items:{poster:{produced:0},figure:{produced:0}}},ticketReceipt:baseline,profit:-1});assert.equal(finished.frames[0].values.posterQuantity,'0');assert.deepEqual(E.resolve(finished,2,db),finished);
console.log('PASS production-cost triggers use actual orders, not an unchecked quantity field');

{const values={...context.values};delete values.featuredFilm;delete values.featuredSlots;const receipt=B.settle({...context,values,events:shut});assert.equal(receipt.total,0);assert.equal(receipt.featuredID,null);assert.equal(receipt.extendedFeatured,false);assert.equal(receipt.specialSessionCount,0);assert.throws(()=>B.settle({...context,values}),/請先選擇/);}
console.log('PASS shutdown settles without featured film/share, records no feature/extension, normal weeks still require selection');

for(const choice of ['1','2']){
 const event=state('eb003',choice),staffing=E.settings(event,2).locks.staffing,values={...context.values,staffing};
 assert.equal(staffing,choice==='1'?27000:36000);
 const ticket=B.settle({...context,values,events:event});
 if(choice==='1')assert(ticket.films[0].dailyViewers<baseline.films[0].dailyViewers);
 else assert.equal(ticket.films[0].dailyViewers,baseline.films[0].dailyViewers);
 assert.equal(ticket.films[1].dailyViewers,baseline.films[1].dailyViewers);
 const merchandise=M.advance(M.create(),ticket,{posterQuantity:0,figureQuantity:0});
 const expenses=O.advance(O.create(),ticket,values,merchandise.receipts.at(-1)),receipt=expenses.receipts.at(-1);
 assert.equal(receipt.inputs.staffing,staffing);assert.equal(receipt.earnedAt,2);assert.equal(receipt.bookedAt,3);
 assert.equal(receipt.amounts.personnel,Math.round(staffing*1.2+ticket.specialSessionCount*500));
 assert.deepEqual(O.resolve(expenses,3),expenses);
}
console.log('PASS eb003 recruitment/retention: regular attendance tradeoff, special exemption, locked payroll, next-week posting and ledger reload.');

{
 const handled=state('eb007','1'),settings=E.settings(handled,2);assert.deepEqual(settings.locks,{});assert.equal(settings.expenses.personnel,20000);
 const merchandise=M.advance(M.create(),baseline,{posterQuantity:0,figureQuantity:0});
 const paid=O.advance(O.create(),baseline,context.values,merchandise.receipts.at(-1),[],settings.expenses).receipts.at(-1);
 assert.equal(paid.amounts.personnel,Math.round(context.values.staffing*1.2+baseline.specialSessionCount*500)+20000);assert.equal(paid.earnedAt,2);assert.equal(paid.bookedAt,3);
 const ignored=state('eb007','2');assert.equal(E.settings(ignored,2).expenses.personnel,0);
 const follow=state('eb008'),ticket=B.settle({...context,events:follow});assert(ticket.films[0].dailyViewers<baseline.films[0].dailyViewers);assert.equal(ticket.films[1].dailyViewers,baseline.films[1].dailyViewers);assert.equal(E.settings(follow,2).expenses.personnel,0);
}
console.log('PASS eb007 fixed compensation posts next week once; eb008 reduces regular attendance and adds no payroll expense.');
// Theft/management losses apply after film share, leave audience and gross receipts intact.
{
 const D=require('../distributor-rules.js');
 for(const [id,factor]of[['ea015',.5],['eb014',.9]]){
  const events=state(id),ticket=B.settle({...context,events});assert.equal(ticket.total,baseline.total);assert.equal(ticket.netFactor,factor);
  const sync=r=>D.sync(null,{database:movies,movies:context.movies,boxOffice:{receipts:[r]},cinemaID:'C03',now:3,year:2022});
  const plain=sync(baseline),changed=sync(ticket);
  const expected=plain.receipts.filter(r=>r.type==='gross').reduce((sum,r)=>sum+Math.round(r.net*(1-factor)),0);
  assert.equal(D.totals(plain,3).weekly-D.totals(changed,3).weekly,expected);
  assert.deepEqual(D.resolve(changed,'C03',context.movies.seed,3),changed);
  assert.deepEqual(D.sync(changed,{database:movies,movies:context.movies,boxOffice:{receipts:[ticket]},cinemaID:'C03',now:3,year:2022}),changed);
  assert.deepEqual(changed.contracts,plain.contracts);assert.equal(ticket.films[0].dailyViewers,baseline.films[0].dailyViewers);
  const normal=C.advance(C.create(),baseline,context.values,null,'event-effects',2,400).receipts.at(-1);
  const reduced=C.advance(C.create(),ticket,context.values,null,'event-effects',2,400,{zero:false,factor,add:0}).receipts.at(-1);
  assert(Math.abs(reduced.gross-normal.gross*factor)<=1);assert.deepEqual(C.resolve({version:1,lastSettledWeek:2,receipts:[reduced]},3).receipts[0],reduced);
 }
}
console.log('PASS ea015/eb014 loss after share, no attendance/gross/guarantee mutation, frozen/idempotent distributor and food postings');
{
 const settings=E.settings(state('ef008','2'),2),merchandise=M.advance(M.create(),baseline,{posterQuantity:0,figureQuantity:0});
 const result=O.advance(O.create(),baseline,context.values,merchandise.receipts.at(-1),[],settings.expenses,settings.costFactors);
 assert.deepEqual(O.resolve(result,3),result);assert.equal(result.receipts.at(-1).amounts.personnel,110000+baseline.specialSessionCount*500);
 assert.equal(result.receipts.at(-1).amounts.goods,110000);assert.equal(result.receipts.at(-1).amounts.maintenance,11000);
}
console.log('PASS ef008 direct-setting actual cost receipts and immutable reload');

const unselected={...context.values};delete unselected.featuredFilm;delete unselected.featuredSlots;
const allBuilding={...context.allocation,screens:context.allocation.screens.map(s=>({...s,underConstructionUntil:13}))};
const buildingReceipt=B.settle({...context,allocation:allBuilding,values:unselected});assert.equal(buildingReceipt.total,0);assert.equal(buildingReceipt.featuredID,null);assert.equal(buildingReceipt.extendedFeatured,false);assert.equal(buildingReceipt.specialSessionCount,0);assert(buildingReceipt.films.every(f=>f.dailyViewers===0&&f.specialViewers===0));
assert.throws(()=>B.settle({...context,allocation:allBuilding,movies:{...context.movies,lastWeek:13},values:unselected}),/請先選擇/);
assert.throws(()=>B.settle({...context,values:unselected}),/請先選擇/);
console.log('PASS no operating halls skip feature/slots, no phantom carry or special income, and selection is required again at completion');

// EA021 is a single fixed loss after distributor shares, including zero gross.
{
 const D=require('../distributor-rules.js'),events=state('ea021');
 const ticket=B.settle({...context,events});
 assert.equal(ticket.total,baseline.total);assert.equal(ticket.netLoss,10000);
 const sync=r=>D.sync(null,{database:movies,movies:context.movies,boxOffice:{receipts:[r]},cinemaID:'C03',now:3,year:2022});
 const plain=sync(baseline),changed=sync(ticket);
 assert.equal(D.totals(plain,3).weekly-D.totals(changed,3).weekly,10000);
 assert.deepEqual(changed.contracts,plain.contracts);
 assert.equal(changed.receipts.filter(r=>r.type==='cashLoss').length,1);
 assert.deepEqual(D.resolve(changed,'C03',context.movies.seed,3),changed);
 assert.deepEqual(D.sync(changed,{database:movies,movies:context.movies,boxOffice:{receipts:[ticket]},cinemaID:'C03',now:3,year:2022}),changed);
 const empty=sync({...ticket,total:0,films:ticket.films.map(f=>({...f,gross:0}))});
 assert.equal(D.totals(empty,3).weekly,-10000);
 assert.deepEqual(E.resolve(events,2,db),events);
}
{
 const movie={id:'MV0057',title:'測試片',tier:'average'};
 for(const id of ['ea022','ea023']){
  const one=state(id,'1'),two=state(id,'2');
  assert.equal(E.settings(one,2).expenses.other,0);
  assert.equal(E.settings(two,2).expenses.other,100000);
  assert.equal(E.settings(two,3).expenses.other,0);
  assert.equal(E.attendance(one,2,movie,false,.5).rate,id==='ea023'?.6:.5);
  assert.equal(E.attendance(two,2,movie,false,.5).rate,id==='ea022'?.525:.5);
  assert.equal(E.attendance(two,3,movie,false,.5).rate,.5);
  assert.deepEqual(E.resolve(two,2,db),two);
 }
 const events=state('ea023','2');
 const next=E.finish(events,{week:2,halls:2,values:context.values,foodReceipt:{viewers:0,averagePrice:0},ticketReceipt:baseline,profit:0});
 assert.equal(E.totals(next,2,2022).weekly,0);
 assert.equal(E.totals(next,3,2022).weekly,200000);
 assert.equal(E.totals(next,4,2022).weekly,0);
 assert.deepEqual(E.resolve(next,3,db),next);
}
console.log('PASS EA021 fixed post-share loss, zero gross, reload/idempotence; EA022/EA023 choices, one-week expenses/attendance and next-week compensation');

{
 const reward=state('eb017','1'),force=state('eb017','2');
 assert.equal(E.settings(reward,2).locks.staffing,45000);assert.equal(E.settings(reward,2).foodFactor,2);
 assert.equal(E.settings(force,2).foodFactor,.1);assert.deepEqual(E.settings(force,2).locks,{});
 const baseFood=C.advance(C.create(),baseline,context.values,null,'event-effects',2,400).receipts.at(-1);
 for(const [events,factor]of [[reward,2],[force,.1]]){
  const ticket=B.settle({...context,events}),settings=E.settings(events,2);
  const plainFood=C.advance(C.create(),ticket,context.values,null,'event-effects',2,400).receipts.at(-1);
  const changed=C.advance(C.create(),ticket,context.values,null,'event-effects',2,400,{zero:false,factor:settings.foodFactor,add:0}).receipts.at(-1);
  assert(Math.abs(changed.gross-plainFood.gross*factor)<=1);
  assert.deepEqual(E.resolve(events,2,db),events);
  assert.equal(E.settings(events,3).foodFactor,1);assert.deepEqual(E.settings(events,3).locks,{});
 }
 assert.equal(E.attendance(force,2,{id:'x',title:'片',tier:'average'},false,.6).rate,.3);
 assert.equal(E.attendance(force,3,{id:'x',title:'片',tier:'average'},false,.6).rate,.6);
 assert.equal(B.settle({...context,events:reward}).total,baseline.total);
}
console.log('PASS EB017 reward payroll lock and food x2, forced attendance x0.5 and food x0.1, expiry, unchanged movie gross for reward and reload');

{const force=state('eb017','2');assert.equal(E.attendance(force,2,{id:'MV0504',title:'豪情四兄弟',tier:'special'},false,.6).rate,.3);assert.equal(E.attendance(force,3,{id:'MV0504',title:'豪情四兄弟',tier:'special'},false,.6).rate,.6);}
