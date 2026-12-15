const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),H=require('../hall-management.js'),db=require('../data/events.json');
for(const[id,format,other]of[['ec014','IMAX','4DX'],['ec015','4DX','IMAX']]){
 const event=db.events.find(e=>e.id===id),allocation={screens:[{eventScreenID:4,type:'EXTRA',name:format,size:300,displayName:'自訂名稱'},{eventScreenID:7,type:'C',name:'100席',size:100}],screenCount:2,totalSeats:400};
 const ctx={week:76,seed:'contract-gap',cinemaID:'C03',property:{},allocation,baseAllocation:allocation,database:{movies:[]},hallManagement:H.create()},state=E.closeYear(E.create(1),2022,-1);
 assert(E.eligible(event,state,ctx));assert(!E.eligible(event,E.closeYear(state,2022,0),ctx));assert(!E.eligible(event,state,{...ctx,allocation:{screens:[]}}));
 for(const approved of[true,false]){
  for(const[age,expected]of[[0,false],[24,false],[25,false],[26,true]]){
   const request={kind:'demolish',screenID:4,week:76-age,format,approved};assert.equal(E.eligible(event,state,{...ctx,hallManagement:{actions:[],requests:[request]}}),expected);
  }
 }
 assert(E.eligible(event,state,{...ctx,hallManagement:{actions:[],requests:[{kind:'demolish',screenID:4,week:75,format:other,approved:false}]}}));
 assert(E.eligible(event,state,{...ctx,hallManagement:{actions:[],requests:[{kind:'split',screenID:4,week:75,format,approved:false}]}}));
 assert(!E.eligible(event,state,{...ctx,hallManagement:{actions:[],requests:[{kind:'demolish',screenID:4,week:75,approved:false}]}}));
 assert(!E.eligible(event,state,{...ctx,hallManagement:{actions:[{kind:'demolish',screenID:4,week:75}]}}));
 const submitted=H.submit(H.create(),allocation,75,4,'demolish',null,{},'proposal-record');assert.equal(submitted.state.requests[0].format,format);assert.equal(H.resolve(submitted.state,76).requests[0].format,format);
 console.log('PASS',id,'negative prior year, format present, independent proposal gap, rejected/approved proposals, strict 25/26-week boundary, legacy and saved format');
}
