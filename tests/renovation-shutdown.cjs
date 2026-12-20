const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),db=require('../data/events.json');
const ctx={week:49,seed:'renovation-shutdown',cinemaID:'C03',property:{},allocation:{screenCount:1,totalSeats:100,screens:[{eventScreenID:0,type:'C',name:'100席',size:100}]},database:{movies:[]}};
function finish(state,week){return E.finish(state,{week,halls:1,values:{staffing:'1000000'},foodReceipt:{viewers:0,averagePrice:100},ticketReceipt:{specialSessionCount:0,films:[]},profit:0});}
for(const id of ['ec012','ec018']){
 const event=db.events.find(e=>e.id===id),initial=E.begin(E.create(1),ctx,{events:[event]});assert.equal(E.settings(initial,49).shutdown,false);assert.equal(E.settings(initial,49).expenses.maintenance,500000);
 let state=initial;for(let week=50;week<=53;week++){assert(E.settings(state,week).shutdown);assert.equal(E.settings(state,week).expenses.maintenance,0);state=finish(state,week);assert.equal(state.frames.at(-1).plannedShutdown,true);assert(!E.eligible(db.events.find(e=>e.id==='ef002'),state,{...ctx,week:week+1}));}
 assert.equal(E.settings(state,54).shutdown,false);assert.equal(E.effects(state,54).find(e=>e.kind==='attendance').factor,1.2);assert.equal(E.effects(state,77).find(e=>e.kind==='attendance').factor,1.2);assert(!E.effects(state,78).some(e=>e.kind==='attendance'));assert.deepEqual(E.resolve(state,54,db),state);
 let unplanned=structuredClone(initial);unplanned.effects.push({kind:'shutdown',source:`${id}/49`,start:50,end:53});unplanned=finish(finish(unplanned,50),51);assert.equal(unplanned.frames.at(-1).plannedShutdown,undefined);assert(!E.eligible(db.events.find(e=>e.id==='ef002'),unplanned,{...ctx,week:52}));
 const legacy=structuredClone(unplanned);legacy.effects=legacy.effects.filter(e=>!e.planned);assert(!E.eligible(db.events.find(e=>e.id==='ef002'),legacy,{...ctx,week:52}));legacy.effects.find(e=>e.kind==='shutdown').end=51;assert(E.eligible(db.events.find(e=>e.id==='ef002'),legacy,{...ctx,week:52}));console.log('PASS',id,'four-week year-crossing shutdown, single cost, 24-week boost, frozen reload, planned-work exclusion and unplanned dissolution only after closure ends');
}

const order={...db.events.find(e=>e.id==='ef001'),condition:{}};
for(const id of ['ec010','ec011','ec012','ec018']){
  const renovation=['ec012','ec018'].includes(id);
  const work=renovation?{kind:'shutdown',planned:true}:{kind:'upgrade',screenID:0,readyAt:54};
  const s=E.create(1);
  s.effects.push({...work,source:id+'/49',start:50,end:53});
  for(const week of [50,51,52,53]){
    const c={...ctx,week};
    for(const {id:eventID} of db.events){
      assert(!E.eligible({...db.events.find(e=>e.id===eventID),condition:{}},s,c),id+' '+eventID);
    }
    assert.equal(E.begin(s,c,{events:[order]}).draws.length,0);
  }
  assert(E.eligible(order,s,{...ctx,week:54}));
  if(!renovation)assert(E.eligible(order,s,{...ctx,week:50,allocation:{screens:[...ctx.allocation.screens,{eventScreenID:1}]}}));
}
