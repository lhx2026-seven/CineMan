const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js');
const base={screens:[0,1,2].map(eventScreenID=>({eventScreenID,type:'C',name:'100席',size:100})),screenCount:3,totalSeats:300,counts:{C:3}};
let state=H.submit(H.create(),base,6,0,'rename','星光',{},'limit').state;
assert(H.usedThisWeek(state,6,0,'rename'));assert(!H.usedThisWeek(state,6,1,'rename'));assert(!H.usedThisWeek(state,6,0,'close'));
assert.throws(()=>H.submit(state,H.project(base,state,6),6,0,'rename','別名',{},'limit'),/本週已申請/);
assert(!H.usedThisWeek(state,7,0,'rename'));assert(H.submit(state,H.project(base,state,7),7,0,'rename','別名',{},'limit').approved);
CinemaRules.seededRandom=()=>()=>0;
for(const kind of ['split','demolish','merge']){
 const options=kind==='split'?{seats:[50,50]}:kind==='merge'?{screenIDs:[1]}:{};
 const result=H.submit(H.create(),base,6,0,kind,null,options,'limit');assert(!result.approved);
 state=H.resolve(result.state,6);assert(H.usedThisWeek(state,6,0,kind));
 assert.throws(()=>H.submit(state,base,6,0,kind,null,options,'limit'),/本週已申請/);assert(!H.usedThisWeek(state,7,0,kind));
 if(kind==='merge'){assert(H.usedThisWeek(state,6,1,kind));assert.throws(()=>H.submit(state,base,6,2,kind,null,{screenIDs:[1]},'limit'),/本週已申請/);assert(!H.usedThisWeek(state,6,2,kind));}
}
const licensed={...base,screens:base.screens.map(s=>s.eventScreenID===0?{...s,type:'EXTRA',name:'IMAX'}:s)};
state=H.submit(H.create(),licensed,6,0,'close',null,{},'limit').state;assert(H.usedThisWeek(state,6,0,'close'));assert.throws(()=>H.submit(state,licensed,6,0,'close',null,{},'limit'),/本週已申請/);
console.log('PASS per hall per operation weekly limit: approved, denied, reload, next week, merge participants and licensed close');
