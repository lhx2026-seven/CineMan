const assert=require('node:assert/strict');global.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),rules=require('../data/event-rules.json').rules;
const screens=[{type:'A',name:'A',size:300}];const ctx={week:52,seed:'1213',cinemaID:'C03',property:{locationID:'LOC01'},allocation:{screens,screenCount:1},database:{movies:[]},minimums:{maintenance:0}};
function entry(id){return {id,message:id,weight:1,repeatable:!['ea017','ea018','ea019','ea020','ec018','ec026','ec030','ef007'].includes(id),...rules[id],choices:rules[id].choices?Object.entries(rules[id].choices).map(([id,effects])=>({id,effects})):[]};}
function run(id,choice,week=52){const c={...ctx,week};let s=E.create(1),e=entry(id);e.condition={};s=E.begin(s,c,{events:[e]});if(choice)s=E.decide(s,c,s.draws[0].key,choice);return s;}
let s=run('ea015');assert.equal(E.netFactor(s,52),.5);assert.equal(E.netFactor(s,53),1);
s=run('eb014');assert.equal(E.netFactor(s,75),.9);assert.equal(E.netFactor(s,76),1);
s=run('ec027',null,99);assert.equal(E.attendance(s,100,{tier:'hit'},false,.5).rate,.55);assert.equal(E.attendance(s,101,{tier:'hit'},false,.5).rate,.5);
s=run('ec018');assert.equal(E.settings(s,52).expenses.maintenance,500000);assert(!E.settings(s,52).shutdown);assert(E.settings(s,53).shutdown);assert(E.settings(s,56).shutdown);assert(!E.settings(s,57).shutdown);assert.equal(E.attendance(s,80,{tier:'hit'},false,.5).rate,.6);assert.equal(E.attendance(s,81,{tier:'hit'},false,.5).rate,.5);
s=run('ec028','1');assert.equal(s.effects.find(e=>e.kind==='income').value,100000);assert.equal(E.attendance(s,52,{tier:'hit'},false,.5).rate,.5);assert.equal(E.attendance(s,53,{tier:'hit'},false,.5).rate,.45);
s=run('ea017');assert(!E.eligible(entry('ea018'),s,{...ctx,week:101}));assert(E.eligible(entry('ea018'),s,{...ctx,week:102}));
s=E.create(1);s.annualProfits[2022]=-900;s.annualFinancials[2022]={income:100,expenses:1000};assert(E.eligible(entry('ef007'),s,ctx));s.annualFinancials[2022].expenses=999;assert(!E.eligible(entry('ef007'),s,ctx));
console.log('PASS new-event timing, 50-week mutual exclusion, year-end expiry, exact annual expense ratio');
for(const [id,value]of[['eb015',12000],['eb016',15000]]){
 const s=run(id,'1'),settings=E.settings(s,52);assert.equal(settings.locks.staffing,2*value);assert.equal(settings.minimums.staffing,undefined);assert.equal(E.settings(s,53).locks.staffing,undefined);
}
for(const locationID of['LOC07','LOC08'])assert(!E.eligible(entry('ea020'),E.create(1),{...ctx,property:{locationID}}));
s=E.create(1);assert(!E.eligible(entry('ec017'),s,ctx));s.draws=[{id:'ec008',week:50,applied:true}];assert(E.eligible(entry('ec017'),s,ctx));
s=E.create(1);s.draws=[{id:'ee001',week:50,applied:true,choice:'1'}];assert(E.eligible(entry('ec030'),s,ctx));assert(!E.eligible(entry('ec030'),s,{...ctx,week:53}));s.draws[0].choice='2';assert(!E.eligible(entry('ec030'),s,ctx));
s=E.create(1);s.frames=Array.from({length:12},(_,i)=>({week:40+i,profit:-1,values:{},specialSessions:i===11?1:0}));assert(E.eligible(entry('ef008'),s,ctx));s.frames[5].profit=0;assert(!E.eligible(entry('ef008'),s,ctx));s.frames[5].profit=-1;s.frames[5].week--;assert(!E.eligible(entry('ef008'),s,ctx));
s.frames=Array.from({length:2},(_,i)=>({week:200+i,values:{},specialSessions:1}));assert(E.eligible(entry('ec029'),s,{...ctx,week:202}));assert(!E.eligible(entry('ec029'),s,{...ctx,week:204}));assert(!E.eligible(entry('ec029'),s,{...ctx,week:102}));
const O=require('../operating-expenses.js'),factors=E.settings(run('ef008','2',99),99).costFactors;
const inputs={staffing:10000,foodCost:20000,maintenance:30000,marketing:4000,specialSessions:1,posterQuantity:10,posterPrice:100,figureQuantity:10,figurePrice:200,consumables:500,eventAdjustments:{personnel:20000}};
const ordinary=O.calculate(inputs),adjusted=O.calculate({...inputs,costFactors:factors});assert.equal(adjusted.personnel,11000+500+20000);assert.equal(adjusted.goods,22000+100+400);assert.equal(adjusted.maintenance,33000);assert.equal(adjusted.marketing,ordinary.marketing);assert.equal(adjusted.other,ordinary.other);assert.deepEqual(E.settings(run('ef008','2',99),101).costFactors,{});
console.log('PASS fixed staffing locks, location exclusion, prior-event/festival/recent-special conditions, 12 consecutive losses and direct-setting 1.1 cost expiry with untouched event/merchandise/session fees');

for(const choice of['1','2']){
 const state=run('ec017',choice,90);state.draws.unshift({id:'ec008',key:'ec008/80',week:80,message:'前置訂票事件',choice:null,applied:true,choices:[],effects:[]});
 const restored=E.resolve(state,91,require('../data/events.json'));
 for(const week of[91,100,101,114])assert(!E.eligible(entry('ec017'),restored,{...ctx,week}));
 assert(E.eligible(entry('ec017'),restored,{...ctx,week:115}));
}
console.log('PASS ec017 both choices and restored saves: 24-week exclusion, exact 25-week re-entry, no year-boundary reset');

for(const id of['ec026','ec027'])for(const cinemaID of['C01','C02','C03','C04','C05'])assert.equal(E.eligible(entry(id),E.create(1),{...ctx,cinemaID}),cinemaID!=='C02');
console.log('PASS ec026/ec027 exclude Century C02 while all four other cinemas remain eligible');

{
 const event=entry('ec008'),state=E.create(1);assert(!E.eligible(event,state,ctx));
 state.frames=[{week:51,values:{marketing:'19999'}}];assert(E.eligible(event,state,ctx));
 for(const value of['0','19999','20000','20001',undefined,null,'','invalid','-1']){state.frames[0].values.marketing=value;assert.equal(E.eligible(event,state,ctx),value==='0'||value==='19999');}
 state.frames[0].values.marketing='10000';for(const cinemaID of['C01','C02','C03','C04','C05'])assert.equal(E.eligible(event,state,{...ctx,cinemaID}),['C01','C03','C04'].includes(cinemaID));
 state.frames[0].week=52;state.draws=[{id:'ec008',week:51},{id:'ec008',week:52}];assert(!E.eligible(event,state,{...ctx,week:53}));state.draws.pop();assert(E.eligible(event,state,{...ctx,week:53}));
}
console.log('PASS ec008 strict preceding-week marketing <20000, equality excluded, no guessed legacy budget, original cinema and annual limits');
for(const marketing of['19999','20000']){
 const event=entry('ec008'),state=E.finish(E.create(1),{week:52,halls:1,values:{marketing},foodReceipt:{viewers:0,averagePrice:100},ticketReceipt:{specialSessionCount:0,films:[]},profit:0});
 const restored=E.resolve(state,53,require('../data/events.json'));assert.equal(restored.frames.at(-1).values.marketing,marketing);assert.equal(E.eligible(event,restored,{...ctx,week:53}),marketing==='19999');
}
console.log('PASS settled marketing snapshot survives reload and drives next-week ec008 eligibility');
