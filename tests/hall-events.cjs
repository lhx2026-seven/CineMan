const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),db=require('../data/events.json');
const ctx={week:60,seed:'hall-events',cinemaID:'C03',property:{},allocation:{screens:[0,1,2,3].map(eventScreenID=>({eventScreenID,type:'C',name:'100席',size:100})),screenCount:4,totalSeats:400},database:{movies:[]},minimums:{staffing:9000,maintenance:12000},hallManagement:{actions:[]}};
const fire=db.events.find(e=>e.id==='ec019'),rename=db.events.find(e=>e.id==='ec020'),state=E.create(1),renameActions=(id,count,week=59)=>Array.from({length:count},()=>({kind:'rename',screenID:id,week}));
assert.equal(fire.weight,.05);assert(fire.repeatable);assert.equal(rename.weight,.05);assert.equal(rename.repeatable,false);
for(const kind of ['split','merge'])for(const[at,expected]of[[58,false],[59,true],[60,true],[61,false]])assert.equal(E.eligible(fire,state,{...ctx,hallManagement:{actions:[{kind,effectiveAt:at-12,readyAt:at}]}}),expected);
assert(!E.eligible(fire,state,ctx));assert(!E.eligible(fire,state,{...ctx,hallManagement:{requests:[{kind:'split',approved:false,week:59}],actions:[]}}));
for(const choice of ['1','2']){
 const context={...ctx,hallManagement:{actions:[{kind:'split',effectiveAt:47,readyAt:59}]}},drawn=E.begin(state,context,{events:[fire]}),applied=E.decide(drawn,context,'ec019/60',choice),s=E.settings(applied,60);
 assert(s.shutdown&&s.foodZero&&s.spaceZero);assert.equal(s.locks.staffing,9000);assert.equal(s.locks.maintenance,12000);assert.equal(s.locks.consumables,choice==='1'?100000:undefined);assert.equal(E.settings(applied,61).shutdown,false);assert.deepEqual(E.settings(applied,61).locks,{});assert.deepEqual(E.resolve(applied,60,db),applied);
}
function eligible(actions,screens=ctx.allocation.screens){return E.eligible(rename,state,{...ctx,allocation:{...ctx.allocation,screens},hallManagement:{actions}});}
assert(!eligible([...renameActions(0,2),...renameActions(1,2)]));assert(eligible([...renameActions(0,2),...renameActions(1,2),...renameActions(2,2)]));assert(eligible(renameActions(3,3)));
assert(!eligible(renameActions(3,3,10)));assert(eligible(renameActions(3,3,11)));assert(!eligible(renameActions(3,3,61)));assert(!eligible(renameActions(9,3)));assert(!eligible(renameActions(0,2)));
const context={...ctx,hallManagement:{actions:renameActions(0,3)}},ended=E.begin(state,context,{events:[rename]});assert(E.ending(ended,60));assert.deepEqual(E.resolve(ended,60,db),ended);assert(!E.eligible(rename,ended,{...context,week:61}));
console.log('PASS ec019 completed split/merge two-week window, both choices, exact minimum locks/consumables, one-week expiry; ec020 strict majority/single thresholds, rolling 50-week boundaries, current halls, nonrepeatable immediate end and reload');
