const assert=require('node:assert/strict');
globalThis.CinemaRules=require('../assignment-rules.js');globalThis.CinemaRent=require('../rent-rules.js');
const E=require('../event-rules.js'),db=require('../data/events.json'),movies=require('../data/movies.json');
assert.equal(db.events.length,111);assert.equal(new Set(db.events.map(e=>e.id)).size,111);
function context(event){const c=event?.condition||{},year=c.calendar?.[0][0]??c.years?.[0]??2026,w=c.calendar?.[0][1]??c.weeks?.[0]??30,week=(year-2022)*50+w;
 const screens=[{type:'A',name:'A',size:300},{type:'B',name:'B',size:150},...['VIP','IMAX','4DX'].map(name=>({type:'EXTRA',name,size:100}))].map((s,i)=>({...s,eventScreenID:i}));
 const property={cinemaID:c.cinemas?.[0]||'C03',runId:'events-test',locationID:'LOC01',tenure:c.owned===true?'owned':'rented',rentalActive:c.owned!==true,realEstateTaxActive:c.owned===true,activationType:c.activity||'mall'};
 return{merchandise:{receipts:c.annualMerchandiseSoldPerHall?[{bookedAt:week,items:{poster:{sold:500001},figure:{sold:0}}}]:[]},hallManagement:{actions:c.recentHallWorks?[{kind:'split',effectiveAt:week}]:c.renameAbuse?[{kind:'rename',screenID:0,week},{kind:'rename',screenID:0,week},{kind:'rename',screenID:0,week}]:[]},week,seed:'events-test',cinemaID:property.cinemaID,property,database:movies,allocation:{cinemaID:property.cinemaID,seed:'events-test',screens,screenCount:screens.length,totalSeats:750,counts:{A:1,B:1,C:0,EXTRA:3}},rent:{locationCoefficient:1,amount:100000},minimums:{staffing:2000,maintenance:0,foodCost:0,consumables:0},movies:{current:[],history:[]}};
}
function stateFor(event,ctx){const s=E.create(1),c=event.condition;s.facts={blockedExit:true,labor:true,extinguisher:true,recheck:true,shutdownOrder:true,foodDanger:true};
 for(let y=2022;y<2027;y++){s.annualProfits[y]=-1;s.annualFinancials[y]={income:100,expenses:1000};}
 if(c.priorEvent)s.draws.push({id:c.priorEvent,key:`${c.priorEvent}/${ctx.week-4}`,week:ctx.week-4,message:'前置事件',choice:null,applied:true,choices:[],effects:[]});
 if(c.afterEvent){const week=ctx.week-c.afterEvent.weeks;s.draws.push({id:c.afterEvent.id,key:`${c.afterEvent.id}/${week}`,week,message:'前置事件',choice:null,applied:true,choices:[],effects:[]});}
 if(c.afterChoice){const id=c.afterChoice.ids[0],week=ctx.week-c.afterChoice.weeks;s.draws.push({id,key:`${id}/${week}`,week,message:'影展',choice:'1',applied:true,choices:[{id:'1'}],effects:[]});}
 for(let w=ctx.week-12;w<ctx.week;w++)s.frames.push({week:w,halls:ctx.allocation.screenCount,values:{staffing:'0',maintenance:'0',marketing:'0',foodCost:String(c.foodRatioAbove?100000: c.foodAbove?10001:0),posterEnabled:true,posterQuantity:'1000',posterPrice:'100',figureQuantity:'1000',figurePrice:'100'},viewers:100,averagePrice:100,profit:-1,specialSessions:1,liveIDs:movies.movies.map(m=>m.id),shutdown:!!c.closedWeeks});return s;
}
for(const count of [0,1,2]){
 const notices=E.releaseNotices(db,{lastWeek:249,current:Array(count).fill('movie')},249);
 assert.deepEqual(notices,count<2?[{id:'ef009/249',title:'本週大事',message:'股東決議營業至年底',warning:false}]:[]);
}
assert.deepEqual(E.releaseNotices(db,{lastWeek:250,current:[]},250,{ef009:248}),[]);
assert.equal(E.releaseNotices(db,{lastWeek:250,current:[]},250,{}).length,1);
for(const entry of db.events){
 if(entry.noticeOnly){assert.equal(entry.id,'ef009');assert(!E.eligible(entry,E.create(1),context(entry)));continue;}
 const event={...entry,enabled:true,weight:entry.fixedChance?1:entry.weight};const ctx=context(event),state=stateFor(event,ctx),before=JSON.stringify(state);assert(E.eligible(event,state,ctx),event.id+' eligibility');const selected=E.begin(state,ctx,{events:[event]});assert.equal(JSON.stringify(state),before);assert.equal(selected.draws.at(-1).id,event.id);assert.deepEqual(E.begin(selected,ctx,db),selected);
 for(const choice of event.choices||[{id:null}]){const applied=choice.id?E.decide(selected,ctx,selected.draws.at(-1).key,choice.id):selected;assert(applied.draws.at(-1).applied);const ack=E.acknowledge(applied,applied.draws.at(-1).key);assert(!E.pending(ack,ctx.week));assert.deepEqual(E.resolve(ack,ctx.week,db),ack);assert(!E.eligible(event,ack,ctx));if(choice.id)assert.deepEqual(E.decide(applied,ctx,applied.draws.at(-1).key,choice.id),applied);}
}
console.log('PASS all 111 conditions, automatic effects and every decision branch; immutable/idempotent weekly selection, acknowledgment and reload');
const a={...db.events[0],condition:{},weight:1},b={...db.events[1],condition:{},weight:1};let ctx=context(),counts={};for(let i=0;i<20000;i++){const r=E.begin(E.create(ctx.week),{...ctx,seed:'weights/'+i},{events:[a,b]}).draws[0];counts[r.id]=(counts[r.id]||0)+1;}assert(Math.abs(counts[a.id]/20000-.5)<.02);
console.log('PASS equally weighted 100% conditions share selection approximately 50/50 in 20,000 seeded runs');
const event=id=>db.events.find(e=>e.id===id);
let c=context(event('ea011')),s=E.begin(E.create(c.week),c,{events:[event('ea011')]});assert(!E.eligible(event('ea011'),s,{...c,week:c.week+3}));assert(E.eligible(event('ea011'),s,{...c,week:c.week+4}));
assert.equal(E.attendance(s,c.week,{id:'MV0057',title:'一生',tier:'hit'},true,.5).rate,.6);assert.equal(E.attendance(s,c.week,{id:'MV0504',title:'豪情四兄弟',tier:'special'},true,1).rate,1);
for(const id of['ec004','ec006']){const e=event(id),cc=context(e);let q=E.begin(E.create(cc.week),cc,{events:[e]});if(e.choices)q=E.decide(q,cc,q.draws[0].key,'1');assert(!E.eligible(e,q,{...cc,week:cc.week+99}));assert(E.eligible(e,q,{...cc,week:cc.week+100}));}
const budget=event('eb001'),bc=context(budget),bs=stateFor(budget,bc);assert(E.eligible(budget,bs,bc));bs.frames.at(-1).values.staffing=String((bc.allocation.screenCount+1)*8000);assert(!E.eligible(budget,bs,bc));
console.log('PASS inclusive four-week effects, special-film immunity, 100-week rolling cooldown and strict preceding-week thresholds');
// Chain state persists only while the underlying unresolved condition remains.
const chain=event('ec003');c=context(chain);s=E.begin(E.create(c.week),c,{events:[chain]});s=E.decide(s,c,s.draws[0].key,'2');assert(E.eligible(event('ea005'),s,{...c,week:c.week+1}));s.facts.blockedExit=false;assert(!E.eligible(event('ea005'),s,{...c,week:c.week+1}));
// Construction uses a stable original hall identity; closure never redraws other halls.
c=context(event('ec010'));s=E.begin(E.create(c.week),c,{events:[event('ec010')]});const upgrade=s.effects.find(e=>e.kind==='upgrade'),building=E.project(c.allocation,s,c.week),ready=E.project(c.allocation,s,c.week+12);assert.equal(building.totalSeats,c.allocation.totalSeats);assert(building.screens.find(h=>h.eventScreenID===upgrade.screenID).underConstructionUntil);assert.equal(ready.screens.find(h=>h.eventScreenID===upgrade.screenID).name,'IMAX');assert(!E.eligible(event('ec010'),E.create(c.week),{...c,property:{...c.property,locationID:'LOC08'}}));
c=context(event('ec013'));s=E.begin(stateFor(event('ec013'),c),c,{events:[event('ec013')]});const gone=E.project(c.allocation,s,c.week+1);assert.equal(gone.screenCount,c.allocation.screenCount-1);assert.equal(gone.totalSeats,c.allocation.totalSeats-100);
console.log('PASS dependency flag clearing, 12-week construction, other halls unchanged, LOC08 prohibition and one-hall/seat removal');
// Land sale revenue and future-only lease/tax changes are immutable separate ledger adjustments.
c=context(event('ef003'));s=E.begin(stateFor(event('ef003'),c),c,{events:[event('ef003')]});const sale=s.effects.find(e=>e.kind==='sellLand');assert.equal(sale.value,750000000);assert(!E.owner(s,c.property,c.week));const due=c.week+(4-c.week%4||4);s=E.billing(s,due,{receipts:[]},{receipts:[]});assert.equal(s.feeReceipts.at(-1).rentDelta,sale.rentAmount);assert.deepEqual(E.billing(s,due,{receipts:[]},{receipts:[]}),s);
const re=event('ec016');c=context(re);s=E.begin(E.create(c.week),c,{events:[re]});s=E.decide(s,c,s.draws[0].key,'1');const target=s.effects.find(e=>e.kind==='reissue').movieID;const current={current:['MV0057','MV0058'],history:[{id:target,releasedAt:1,initial:false,retiredAt:3},{id:'MV0057',releasedAt:c.week+1,initial:false},{id:'MV0058',releasedAt:c.week+1,initial:false}],lastWeek:c.week+1};const reopened=E.reissue(current,s,c.week+1);assert.equal(reopened.current.length,2);assert.equal(reopened.current[0],target);assert.equal(reopened.history.find(h=>h.id===target).releasedAt,c.week+1);assert.deepEqual(E.reissue(reopened,s,c.week+1),reopened);
console.log('PASS land-sale cash formula, no retroactive rent/tax changes, billing idempotence and fresh two-film reissue cycle');

for(const event of db.events.filter(e=>e.enabled===false))assert(!E.eligible(event,E.create(context(event).week),context(event)));

assert(db.events.every(e=>e.enabled));
{const event=db.events.find(e=>e.id==='ec002'),ctx=context(event),s=E.begin(stateFor(event,ctx),ctx,{events:[event]}),settings=E.settings(s,ctx.week);assert.deepEqual(settings.locks,{});assert.equal(settings.expenses.maintenance,100000);assert.equal(settings.expenses.other,20000);}
console.log('PASS all 111 enabled; ec002 adds maintenance 100000 and other 20000 without slider locks');

{const ctx={...context(),week:1};const s=E.begin(E.create(1),ctx,db);assert.equal(s.draws.length,0);assert.equal(s.effects.length,0);assert(!E.pending(s,1));assert(db.events.every(e=>!E.eligible(e,s,ctx)));assert(E.begin(s,{...ctx,week:2},db).draws.length===1);assert(E.begin(E.create(51),{...ctx,week:51},db).draws.length===1);}
console.log('PASS 2022 W1 is event-free, W2 and later-year W1 still draw events');

{
 const staffing={...db.events.find(e=>e.id==='eb002'),condition:{}},normal={...db.events.find(e=>e.id==='eb004'),condition:{},weight:1},c={...context(staffing),week:2};
 let s=E.begin(E.create(2),c,{events:[staffing]});s=E.decide(s,c,s.draws[0].key,'2');assert(E.staffingFollowUp(s,3));
 const frame=week=>({week,halls:5,values:{staffing:'2000'},viewers:0,averagePrice:100,profit:-1,specialSessions:0,liveIDs:[],shutdown:true});s.frames=[frame(2)];
 const next=E.begin(s,{...c,week:3},{events:[normal,staffing]});assert.equal(next.draws.at(-1).id,'eb002');assert(E.pending(next,3));
 const resumed=E.decide(next,{...c,week:3},next.draws.at(-1).key,'1');assert(!E.staffingFollowUp(resumed,4));assert(!E.settings(resumed,3).shutdown);
 const again=E.decide(next,{...c,week:3},next.draws.at(-1).key,'2');assert(E.settings(again,3).shutdown);
 again.frames=[frame(2),frame(3)];const board=db.events.find(e=>e.id==='ef002');const ids=new Set();for(let i=0;i<100;i++)ids.add(E.begin(again,{...c,week:4,seed:'board-'+i},{events:[staffing,normal,board]}).draws.at(-1).id);assert.deepEqual([...ids].sort(),['eb002','ef002']);
 const stale=E.begin({...s,frames:s.frames.map(f=>({...f,shutdown:false}))},{...c,week:3},{events:[normal]});stale.frames=s.frames;assert.equal(stale.draws.at(-1).id,'eb004');const recovered=E.begin(stale,{...c,week:3},{events:[normal,staffing]});assert.equal(recovered.draws.at(-1).id,'eb002');assert(!recovered.effects.some(e=>e.source==='eb004/3'));
 console.log('PASS staffing closure requires a new decision, resume clears follow-up, board can still trigger and unread stale saves recover');
}

{
 assert.deepEqual([...E.RECOVERY_EVENTS].sort(),['eb002','eb008','ec005','ec007','ef001','ef002']);
 const board=db.events.find(e=>e.id==='ef002'),c=context(board),s=stateFor(board,c);assert(E.postShutdown(s,c.week));
 const possible=db.events.filter(e=>E.eligible(e,s,c)).map(e=>e.id).sort();assert.deepEqual(possible,[...E.RECOVERY_EVENTS].sort());
 const seen=new Set();for(let i=0;i<1200;i++){const result=E.begin(s,{...c,seed:'recovery/'+i},db).draws.at(-1);assert(E.RECOVERY_EVENTS.includes(result.id));seen.add(result.id);}assert.equal(seen.size,6);
 const none={...s,facts:{},frames:[{...s.frames.at(-1),values:{staffing:1000000},shutdown:true}]};const empty=E.begin(none,c,db);assert.equal(empty.draws.length,0);assert(!E.pending(empty,c.week));
 const normal={...none,frames:[{...none.frames[0],shutdown:false}]};assert(E.eligible(db.events.find(e=>e.id==='ea011'),normal,c));
 const cross={...none,frames:[{...none.frames[0],week:50}]};assert(E.postShutdown(cross,51));assert(!E.eligible(db.events.find(e=>e.id==='ea011'),cross,{...c,week:51}));
 console.log('PASS exactly six post-shutdown events, all original conditions/weights, no-event fallback, normal-pool recovery and year boundary');
}
// Reviewed additive costs replace only the requested locks; no delayed or repeated charge.
for(const[id,choice,expected]of[
 ['ea002',null,{other:100000}],['ea003',null,{maintenance:200000}],['ea004',null,{maintenance:200000}],['ea005',null,{other:1000000}],['ea006',null,{other:100000}],['ea007',null,{other:100000}],['ea008',null,{maintenance:50000}],['eb005',null,{maintenance:50000}],['ec002',null,{maintenance:100000,other:20000}],['ec003','1',{personnel:10000}],['eb007','1',{personnel:20000}],['ec004','1',{other:10000}],['ec005',null,{other:20000}],['ec006',null,{other:20000}],['ed010','1',{goods:100000}],['ef001','1',{other:100000}]
]){
 const e=event(id),ctx=context(e);let s=E.begin(stateFor(e,ctx),ctx,{events:[e]});if(choice)s=E.decide(s,ctx,s.draws.at(-1).key,choice);
 const settings=E.settings(s,ctx.week);assert.deepEqual(settings.expenses,{personnel:0,goods:0,maintenance:0,marketing:0,other:0,...expected},id);
 assert.deepEqual(settings.locks,id==='ef001'?{staffing:ctx.minimums.staffing,maintenance:ctx.minimums.maintenance}:{},id);
 assert(Object.values(E.settings(s,ctx.week+1).expenses).every(v=>v===0),id+' costs expire');assert.deepEqual(E.resolve(s,ctx.week,db),s);
}
for(const[id,choice]of[['eb002','1'],['eb002','2'],['eb003','1'],['eb003','2'],['eb004',null],['eb009',null],['eb011','1'],['eb012','1'],['ed004',null],['ed005',null],['ef001','2']]){
 const e=event(id),ctx=context(e);let s=E.begin(stateFor(e,ctx),ctx,{events:[e]});if(choice)s=E.decide(s,ctx,s.draws.at(-1).key,choice);assert(Object.keys(E.settings(s,ctx.week).locks).length,id+' still locks');
}
console.log('PASS requested event costs are additive for exactly one week; personnel/complaint/quantity/shutdown locks preserved');
// Festival cash is immediate; next-week operating effects and settlement stay separate.
for(const id of ['ee001','ee002','ee003','ee004']){
 const e=event(id),c=context(e),selected=E.begin(E.create(c.week),c,{events:[e]});
 const applied=E.decide(selected,c,selected.draws[0].key,'1'),cash=e.choices[0].effects.find(x=>x.kind==='income').value;
 assert.equal(E.totals(applied,c.week,2026).weekly,cash);
 assert.equal(E.totals(applied,c.week,2026).annual,cash);
 assert.deepEqual(E.resolve(applied,c.week,db),applied);
 assert.equal(E.attendance(applied,c.week,{tier:'hit',id:'MV0100'},true,.6).rate,.6);
 assert.equal(E.ticketZero(applied,c.week),false);
 if(id==='ee001'||id==='ee003')assert.equal(E.attendance(applied,c.week+1,{tier:'hit',id:'MV0100'},true,.6).rate,.6*.33);
 else assert.equal(E.ticketZero(applied,c.week+1),true);
 const finished=E.finish(applied,{week:c.week,halls:3,values:{},foodReceipt:{viewers:0,averagePrice:0},profit:0,ticketReceipt:{specialSessionCount:0,films:[]}});
 assert.equal(finished.receipts.length,1);
 assert.equal(E.totals(finished,c.week+1,2026).weekly,0);
 assert.equal(E.totals(finished,c.week+1,2026).annual,cash);
 assert.deepEqual(E.resolve(finished,c.week+1,db),finished);
}
console.log('PASS four festival choices book immediately exactly once and defer attendance/ticket effects until next week');
// Supplier cash-flow failure stops this week's purchases and next week's food receipt.
{
 const e=event('ed003'),c=context(e),s=E.begin(stateFor(e,c),c,{events:[e]});
 assert.equal(E.settings(s,c.week).locks.foodCost,0);
 assert.equal(E.settings(s,c.week).foodZero,true);
 assert.equal(E.settings(s,c.week+1).locks.foodCost,undefined);
 assert.equal(E.settings(s,c.week+1).foodZero,false);
 assert.deepEqual(E.resolve(s,c.week,db),s);
}
console.log('PASS ed003 locks current-week food budget at zero for one week while preserving food-zero settlement');

// eb003: four consecutive under-budget weeks; recruitment trades immediate service for lower payroll.
for(const halls of [1,4]){
 const ev=event('eb003'),ctx=context(ev);ctx.allocation.screenCount=halls;
 const initial=stateFor(ev,ctx),threshold=(halls+1)*9000;
 for(const frame of initial.frames)frame.values.staffing=String(threshold-1);
 assert(E.eligible(ev,initial,ctx));
 const equal=structuredClone(initial);equal.frames.at(-2).values.staffing=String(threshold);assert(!E.eligible(ev,equal,ctx));
 const short=structuredClone(initial);short.frames=short.frames.slice(-3);assert(!E.eligible(ev,short,ctx));
 const gap=structuredClone(initial);gap.frames.at(-2).week--;assert(!E.eligible(ev,gap,ctx));
 const draw=E.begin(initial,ctx,{events:[ev]});
 for(const choice of ['1','2']){
  const chosen=E.decide(draw,ctx,draw.draws.at(-1).key,choice);
  assert.equal(E.settings(chosen,ctx.week).locks.staffing,(halls+1)*(choice==='1'?9000:12000));
  for(const tier of ['hit','average','bomb'])for(const featured of [false,true])assert.equal(E.attendance(chosen,ctx.week,{id:'MV-test',title:'測試',tier},featured,.8).rate,choice==='1'?.4:.8);
  assert.equal(E.attendance(chosen,ctx.week,{id:'MV-test',title:'測試',tier:'special'},true,.8).rate,.8);
  assert.equal(E.attendance(chosen,ctx.week+1,{id:'MV-test',title:'測試',tier:'average'},true,.8).rate,.8);
  assert.equal(E.settings(chosen,ctx.week+1).locks.staffing,undefined);
  assert.deepEqual(E.resolve(chosen,ctx.week,db),chosen);
 }
}
console.log('PASS eb003: strict four-week threshold, gaps, 1/4 halls, both payroll choices, same-week 50% attendance, expiry and reload; existing special-film exemption retained.');

for(const halls of [1,4]){
 const incident=event('eb007'),follow=event('eb008'),ctx=context(incident);ctx.allocation.screenCount=halls;
 const initial=stateFor(incident,ctx);initial.facts.labor=false;
 assert(!E.eligible(follow,initial,ctx));
 const drawn=E.begin(initial,ctx,{events:[incident]});
 const handled=E.decide(drawn,ctx,drawn.draws.at(-1).key,'1');
 assert.equal(E.settings(handled,ctx.week).expenses.personnel,20000);assert.deepEqual(E.settings(handled,ctx.week).locks,{});assert.equal(handled.facts.labor,false);assert(!E.eligible(follow,handled,{...ctx,week:ctx.week+1}));
 assert.equal(E.settings(handled,ctx.week+1).expenses.personnel,0);assert.deepEqual(E.resolve(handled,ctx.week,db),handled);
 const ignored=E.decide(drawn,ctx,drawn.draws.at(-1).key,'2');assert.equal(ignored.facts.labor,true);assert.equal(E.settings(ignored,ctx.week).expenses.personnel,0);
 const next={...ctx,week:ctx.week+1};assert(E.eligible(follow,ignored,next));const escalated=E.begin(ignored,next,{events:[follow]});assert.equal(escalated.facts.labor,false);assert.equal(E.settings(escalated,next.week).expenses.personnel,0);assert.deepEqual(E.settings(escalated,next.week).locks,{});
 for(const tier of ['hit','average','bomb'])for(const featured of [false,true])assert.equal(E.attendance(escalated,next.week,{id:'MV-test',title:'測試',tier},featured,.8).rate,.2);
 assert.equal(E.attendance(escalated,next.week,{id:'MV-test',title:'測試',tier:'special'},true,.8).rate,.8);
 assert.equal(E.attendance(escalated,next.week+1,{id:'MV-test',title:'測試',tier:'average'},true,.8).rate,.8);
 assert(!E.eligible(follow,escalated,{...next,week:next.week+1}));assert.deepEqual(E.resolve(escalated,next.week,db),escalated);
}
console.log('PASS eb007/eb008: fixed 20000 compensation without lock, ignored complaint eligibility, quarter attendance, consumed follow-up, one-week expiry and reload.');

for(const[id,field,value]of[['ea013','maintenance',500000],['ea014','maintenance',30000],['eb010','staffing',72000]]){
 const e=event(id),ctx=context(e);const s=E.begin(stateFor(e,ctx),ctx,{events:[e]}),settings=E.settings(s,ctx.week);assert.equal(settings.minimums[field],value);assert.equal(settings.locks[field],undefined);assert.equal(E.settings(s,ctx.week+1).minimums[field],undefined);assert.deepEqual(E.resolve(s,ctx.week,db),s);
 if(id==="ea013")assert.match(s.draws.at(-1).message,/^[1-5]廳銀幕遭觀眾破壞$/);
}
console.log('PASS ea013/ea014/eb010 editable minimums and one-week expiry; original attendance effects retained');
for(const id of['ec012','ec018'])for(const halls of[1,3,30]){
 const event=db.events.find(e=>e.id===id),ctx=context(event);ctx.allocation={...ctx.allocation,screenCount:halls,totalSeats:halls*100,screens:Array.from({length:halls},(_,eventScreenID)=>({eventScreenID,type:'C',name:'100席',size:100})),counts:{C:halls}};
 const state=E.begin(stateFor(event,ctx),ctx,{events:[event]});assert.equal(E.settings(state,ctx.week).expenses.maintenance,halls*500000);for(let n=1;n<=4;n++){assert(E.settings(state,ctx.week+n).shutdown);assert(!E.effects(state,ctx.week+n).some(e=>e.kind==='attendance'));}assert(!E.settings(state,ctx.week+5).shutdown);assert.equal(E.effects(state,ctx.week+5).find(e=>e.kind==='attendance').factor,1.2);assert.equal(E.effects(state,ctx.week+28).find(e=>e.kind==='attendance').factor,1.2);assert(!E.effects(state,ctx.week+29).some(e=>e.kind==='attendance'));
}
console.log('PASS ec012/ec018 charge 500000 per hall, following four-week shutdown, then full 24-week attendance boost');

for(const [first,other] of [['ee001','ee003'],['ee003','ee001'],['ee002','ee004'],['ee004','ee002']]){
  for(const week of [20,45])for(const choice of ['1','2']){
    const e=event(first),ctx={...context(e),week};
    const draw=E.begin(E.create(week),ctx,{events:[e]});
    const state=E.decide(draw,ctx,draw.draws[0].key,choice);
    const eligible=(id,gap)=>E.eligible(event(id),state,{...ctx,week:week+gap});
    assert.equal(eligible(other,19),false);
    assert.equal(eligible(other,20),true);
    assert.equal(eligible(first,19),false);
    assert.equal(eligible(first,20),week===45);
    assert.equal(eligible('ee031',2),choice==='1');
  }
}

{
  const auction=event('ee025'),ctx={...context(auction),week:10},amounts=new Set();
  for(const cinemaID of ['C01','C02','C03','C04','C05']){
    assert.equal(E.eligible(auction,E.create(1),{...ctx,cinemaID}),cinemaID==='C02');
  }
  for(let i=0;i<50;i++){
    const c={...ctx,seed:'auction/'+i},s=E.begin(E.create(1),c,{events:[auction]});
    const restored=E.resolve(JSON.parse(JSON.stringify(s)),10,db);
    assert.deepEqual(E.begin(restored,c,{events:[auction]}),s);
    assert(!E.eligible(auction,restored,{...c,week:50}));
    assert(E.eligible(auction,restored,{...c,week:51}));
    const settled=E.finish(restored,{week:10,halls:3,values:{},foodReceipt:{viewers:0,averagePrice:0},profit:0,ticketReceipt:{specialSessionCount:0,films:[]}});
    const income=E.totals(settled,11,2022).weekly;
    assert.equal(income,s.effects[0].value);
    amounts.add(income);
  }
  assert.deepEqual(amounts,new Set([100000,200000,300000,400000,500000]));
  const legacy={...event('ee026'),id:'ee025'};
  const old=E.acknowledge(E.begin(E.create(1),ctx,{events:[legacy]}),'ee025/10');
  const migrated=E.resolve(old,11,db);
  assert.deepEqual(migrated.acknowledged,['ee026/10']);
  assert.equal(migrated.effects[0].factor,1.5);
  assert(E.eligible(auction,migrated,{...ctx,week:11}));
  assert.deepEqual(E.resolve(migrated,11,db),migrated);
  console.log('PASS EE025 cinema, yearly cap, payouts, reload and legacy EE026 migration');
}

for(let n=26;n<=30;n++){
  const before="ec0"+n,after="ee0"+(n+1),s=E.create(1);
  s.draws.push({id:before,key:before+"/5",week:5,message:event(after).message,choice:null,choices:[],applied:true});
  s.effects.push({source:before+"/5",kind:"attendance",factor:1.1,start:5,end:6});
  s.acknowledged.push(before+"/5");
  const migrated=E.resolve(s,6,db);
  assert.equal(migrated.draws[0].id,after);
  assert.equal(migrated.effects[0].source,after+"/5");
  assert.deepEqual(migrated.acknowledged,[after+"/5"]);
  assert.deepEqual(E.resolve(migrated,6,db),migrated);
}

{
  const poster=event('ee032');
  assert.equal(poster.weight,.05);
  assert.equal(poster.fixedChance,true);
  for(const [cinemaID,min,max,step] of [['C01',100000,500000,50000],['C02',100000,500000,50000],['C03',10000,50000,10000],['C04',10000,50000,10000],['C05',50000,200000,10000]]){
    const amounts=new Set(),base={...context(poster),cinemaID,week:10,database:{movies:[]}};
    for(let i=0;i<250;i++){
      const ctx={...base,seed:'posters/'+i};
      const pending=E.begin(E.create(1),ctx,{events:[{...poster,weight:1}]});
      assert.deepEqual(pending.effects,[]);
      const key=pending.draws[0].key;
      const destroyed=E.decide(pending,ctx,key,"2");
      assert.deepEqual(destroyed.effects,[]);
      assert(!E.eligible(poster,destroyed,{...ctx,week:51}));
      const s=E.decide(pending,ctx,key,"1");
      const restored=E.resolve(JSON.parse(JSON.stringify(s)),10,db);
      assert.deepEqual(restored,s);
      assert(!E.eligible(poster,restored,{...ctx,week:51}));
      const booked=E.finish(restored,{week:10,halls:3,values:{},foodReceipt:{viewers:0,averagePrice:0},profit:0,ticketReceipt:{specialSessionCount:0,films:[]}});
      const income=E.totals(booked,11,2022).weekly;
      assert.equal(income,s.effects[0].value);
      amounts.add(income);
    }
    assert.deepEqual(amounts,new Set(Array.from({length:(max-min)/step+1},(_,i)=>min+step*i)));
  }
  console.log('PASS EE032 all five payout ranges, reload, income and once per run');
}

for(const id of ['eb005','eb010','eb011','ed006','ed007','ed008','eb012','ed004','ee025','ee032']){
  const e=event(id),ctx=context(e),state=stateFor(e,ctx);
  for(const cinemaID of ['C01','C02','C03','C04','C05']){
    const allowed=cinemaID==='C02'?['eb012','ed004','ee025','ee032'].includes(id):id!=='ee025';
    assert.equal(E.eligible(e,state,{...ctx,cinemaID,property:{...ctx.property,cinemaID}}),allowed,cinemaID+' '+id);
  }
}
console.log('PASS poster event eligibility across five cinemas');

{
  const B=require('../box-office.js');
  for(const promotion of db.events.filter(e=>/^ee01[2-8]$/.test(e.id))){
    const ctx=context(promotion),week=ctx.week,prior=stateFor(promotion,ctx),effect=promotion.effects[0];
    const ids=effect.movies||movies.movies.filter(m=>m.seriesID===effect.series).map(m=>m.id);
    prior.frames.at(-1).liveIDs=ids;
    const current=['MV0090','MV0091'];
    ctx.movies={lastWeek:week,current,history:[
      ...ids.map(id=>({id,releasedAt:week-3,retiredAt:week,retirementReason:'low-gross'})),
      ...current.map(id=>({id,releasedAt:week,retiredAt:null}))
    ]};
    const drawn=E.begin(prior,ctx,{events:[promotion]});
    assert.equal(drawn.draws.at(-1)?.id,promotion.id);
    const ledger={receipts:[{earnedAt:week-1,films:ids.map(id=>({id,gross:0}))}]};
    const active=E.effects(drawn,week);
    const kept=B.protectEventFilms(movies,ctx.movies,ledger,'C01',2,active);
    const reload=B.retireLowGross(JSON.parse(JSON.stringify(kept)),ledger,week,'C01',movies);
    assert.deepEqual(reload,kept);
    const plan=B.screeningPlan(reload,'C01',current[0],.9,ledger,2,movies);
    for(const id of ids)assert(plan.shares[id]>0,promotion.id+' '+id);
    ledger.receipts[0].earnedAt=week;
    const next=B.retireLowGross({...kept,lastWeek:week+1},ledger,week+1,'C01',movies);
    assert.deepEqual(B.showing(next).map(h=>h.id),current);
    if(ids.length>2){
      ctx.allocation.screens=ctx.allocation.screens.slice(0,1);
      assert.equal(E.eligible(promotion,prior,ctx),false);
    }
  }
  console.log('PASS EE012–EE018 protect matching films through reload and Baogong focus for one week');
}

{
 assert.equal(event('ec002').weight,.02);
 for(const [id,weight]of [['ea021',.005],['ea022',.33],['ea023',.01]]){assert.equal(event(id).weight,weight);assert.equal(event(id).repeatable,false);}
 const e=event('ea022'),ctx={...context(e),week:51},s=E.create(1);
 assert(!E.eligible(e,s,ctx));
 s.draws.push({id:'ea021',key:'ea021/50',week:50,message:'前置',choice:null,applied:true,choices:[],effects:[]});
 assert(!E.eligible(e,s,{...ctx,week:50}));assert(E.eligible(e,s,ctx));assert(!E.eligible(e,s,{...ctx,week:52}));
 const vip=event('ea023'),vc=context(vip);
 assert(E.eligible(vip,E.create(1),vc));
 assert(!E.eligible(vip,E.create(1),{...vc,allocation:{...vc.allocation,screens:vc.allocation.screens.filter(h=>h.name!=='VIP')}}));
 for(const id of ['ea021','ea022','ea023']){
  const e=event(id),ctx=context(e),s=stateFor(e,ctx);s.draws.push({id,key:`${id}/${ctx.week-2}`,week:ctx.week-2,applied:true});
  assert(!E.eligible(e,s,ctx));
 }
}
console.log('PASS EA021–EA023 weights, once-per-run, exact next-week/year-boundary chain, VIP requirement; EC002 2%');

{
 const e=event('eb017'),base={...context(e),week:52},empty=E.create(1),record=(week,poster,figure,accountingYear)=>({bookedAt:week,...(accountingYear!==undefined?{accountingYear}:{}),items:{poster:{sold:poster},figure:{sold:figure}}});
 assert.equal(e.weight,.1);assert.equal(e.repeatable,true);
 const c=receipts=>({...base,merchandise:{receipts}});
 assert(!E.eligible(e,empty,c([])));
 assert(!E.eligible(e,empty,c([record(52,300000,200000)])));
 assert(E.eligible(e,empty,c([record(52,300000,200001)])));
 assert(!E.eligible(e,empty,c([record(53,300000,200001)])));
 assert(!E.eligible(e,empty,c([record(51,600000,0,2022)])));
 assert(!E.eligible(e,empty,c([record(50,600000,0)])));
 const ctx=c([record(52,300000,200001)]),selected=E.begin(empty,ctx,{events:[e]});
 const applied=E.decide(selected,ctx,selected.draws.at(-1).key,'1');assert(!E.eligible(e,applied,ctx));assert(E.eligible(e,applied,{...ctx,week:53}));
 assert.equal(E.settings(applied,52).locks.staffing,90000);assert.equal(E.settings(applied,52).foodFactor,2);assert.deepEqual(E.settings(applied,53).locks,{});assert.equal(E.settings(applied,53).foodFactor,1);
 assert(!E.eligible(e,empty,{...ctx,allocation:{...ctx.allocation,screenCount:6}}));
 assert.deepEqual(E.resolve(applied,52,db),applied);
}
console.log('PASS EB017 current-year combined sold units, strict threshold, posted-only records, annual attribution, current hall count, repeatability and one-week locks');
