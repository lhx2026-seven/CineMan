const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),H=require('../hall-management.js'),db=require('../data/events.json');
const event={...db.events.find(e=>e.id==='ea014'),condition:{}},base={screens:[{eventScreenID:0,type:'EXTRA',name:'IMAX',size:300},{eventScreenID:1,type:'C',name:'100席',size:100},{eventScreenID:2,type:'C',name:'100席',size:100}],screenCount:3,totalSeats:500,counts:{EXTRA:1,C:2}};
let changes=H.change(H.create(),base,1,0,'rename','星光廳');changes=H.change(changes,H.project(base,changes,1),1,1,'demolish');changes=H.change(changes,H.project(base,changes,1),1,2,'split',null,{seats:[50,50]});
const allocation=H.project(base,changes,14),valid=new Set(allocation.screens.map(s=>s.eventScreenID)),counts={};assert(!valid.has(1));assert(valid.has(3));assert(valid.has(4));
for(let n=0;n<300;n++){
 const ctx={week:2,seed:'chair-hall/'+n,cinemaID:'C03',property:{locationID:'LOC01'},allocation,database:{movies:[]},movies:{current:[],history:[]}},state=E.begin(E.create(1),ctx,{events:[event]}),draw=state.draws[0];assert(valid.has(draw.screenID));counts[draw.screenID]=(counts[draw.screenID]||0)+1;
 const screen=allocation.screens.find(s=>s.eventScreenID===draw.screenID),name=screen.displayName||`${draw.screenID+1}廳`;assert.equal(draw.screenName,name);assert.equal(draw.message,`${name}座椅遭觀眾破壞`);assert.equal(E.settings(state,2).minimums.maintenance,30000);assert.equal(E.effects(state,2).find(e=>e.kind==='attendance').factor,.9);
 const restored=E.resolve(state,2,db);assert.equal(E.notice(restored,2)[0].message,draw.message);assert.deepEqual(E.begin(restored,{...ctx,allocation:{...allocation,screens:allocation.screens.map(s=>({...s,displayName:'改名後'}))}},{events:[event]}),state);
}
assert.deepEqual(new Set(Object.keys(counts).map(Number)),valid);const empty={week:2,seed:'empty',cinemaID:'C03',property:{},allocation:{screens:[],screenCount:0},database:{movies:[]}};assert.equal(E.eligible(event,E.create(1),empty),false);
console.log('PASS ea014 chooses only existing original/new halls, excludes demolished halls, uses custom names, stores stable incident identity/message, keeps effects and skips empty venues',counts);
for(const id of ['ea003','ea004','ec001']){
 const event={...db.events.find(e=>e.id===id),condition:{}},screens=[{eventScreenID:2,size:50},{eventScreenID:5,size:300,displayName:'星光廳'},{eventScreenID:8,size:300}],seen=new Set();
 for(let n=0;n<300;n++){
  const ctx={week:2,seed:'target-hall/'+n,cinemaID:'C03',property:{},allocation:{screens,screenCount:3,totalSeats:650},database:{movies:[]},movies:{current:[],history:[]}},state=E.begin(E.create(1),ctx,{events:[event]}),draw=state.draws[0];
  const chosen=screens.find(s=>s.eventScreenID===draw.screenID);assert(chosen);if(id==='ec001')assert.equal(chosen.size,300);seen.add(draw.screenID);
  assert.equal(draw.message,event.message.replace('某廳',chosen.displayName||`${chosen.eventScreenID+1}廳`));assert.deepEqual(draw.effects,event.effects);
  const restored=E.resolve(state,2,db);assert.equal(E.notice(restored,2)[0].message,draw.message);assert.deepEqual(E.begin(restored,ctx,{events:[event]}),state);
  assert.equal(E.eligible(event,E.create(1),{...ctx,allocation:{screens:[]}}),false);
 }
 assert.deepEqual(seen,new Set(id==='ec001'?[5,8]:[2,5,8]));
 if(id==='ec001'){
  const ctx={week:2,seed:'unique-largest',cinemaID:'C03',property:{},allocation:{screens:screens.map(s=>({...s,size:s.eventScreenID===8?500:s.size}))},database:{movies:[]},movies:{current:[],history:[]}};
  assert.equal(E.begin(E.create(1),ctx,{events:[event]}).draws[0].screenID,8);
 }
 console.log('PASS',id,'existing hall targeting, largest-seat ties, custom name, frozen message/effects and reload');
}
