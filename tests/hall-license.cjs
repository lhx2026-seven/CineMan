const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js'),original=CinemaRules.seededRandom;
const base={screens:[{eventScreenID:0,type:'C',name:'150席',size:150},{eventScreenID:1,type:'EXTRA',name:'IMAX',size:150,displayName:'自訂廳'},{eventScreenID:2,type:'C',name:'100席',size:100}],screenCount:3,totalSeats:400,counts:{C:2,EXTRA:1}};
CinemaRules.seededRandom=seed=>seed.startsWith('halls/board/')||seed.startsWith('halls/building/')?()=>.999999:original(seed);
for(const format of['IMAX','4DX'])for(const kind of['close','merge']){
 const allocation=structuredClone(base);allocation.screens[1].name=format;let rejected=0;
 for(let i=0;i<10000;i++){
  const result=H.submit(H.create(),allocation,1,kind==='close'?1:0,kind,null,kind==='merge'?{screenIDs:[1]}:{},'license/'+i);
  rejected+=!result.approved;assert.deepEqual(H.resolve(result.state,1),result.state);assert.equal(result.request[kind==='close'?'rate':'contractRate'],.5);
  if(!result.approved){assert.equal(result.reason,'contract');assert.equal(result.state.actions.length,0);assert.deepEqual(H.expenses(result.state,1),[]);}
  else{assert.equal(result.state.actions[0].cost,kind==='close'?50000:6000000);assert.equal(H.expenses(result.state,1)[0].amount,kind==='close'?50000:6000000);assert.deepEqual(H.expenses(result.state,2),[]);}
  if(kind==='close'){assert.equal(H.boardTerms(result.state,1).ordinal,1);assert.equal(result.state.requests,undefined);}else assert.equal(H.boardTerms(result.state,1).ordinal,2);
 }
 assert(rejected>4800&&rejected<5200,rejected);console.log('PASS',format,kind,rejected,'/10000 contract rejection; no cost on denial, doubled merge fee, saved outcome and independent close count');
}
assert.equal(H.quote(base,0,'merge',{screenIDs:[1]}),6000000);assert.equal(H.quote(base,1,'merge',{screenIDs:[0]}),6000000);
const both=structuredClone(base);both.screens[0]={...both.screens[0],type:'EXTRA',name:'4DX'};assert.equal(H.quote(both,0,'merge',{screenIDs:[1]}),6000000);
const vip=structuredClone(base);vip.screens[1].name='VIP';assert.equal(H.quote(vip,0,'merge',{screenIDs:[1]}),3000000);assert.equal(H.contractRate(vip,1,'close'),0);assert.equal(H.contractRate(base,1,'reopen'),0);assert.equal(H.contractRate(base,1,'rename'),0);
const ordinary=structuredClone(base);ordinary.screens[1].type='C';assert.equal(H.quote(ordinary,0,'merge',{screenIDs:[1]}),3000000);
CinemaRules.seededRandom=()=>()=>0;let denied=H.submit(H.create(),base,1,1,'close',null,{},'retry');assert.equal(denied.state.contractRequests.length,1);assert.throws(()=>H.submit(denied.state,base,1,1,'close',null,{},'retry'),/本週已申請/);assert.equal(H.submit(denied.state,base,2,1,'close',null,{},'retry').state.contractRequests.length,2);
CinemaRules.seededRandom=()=>()=>.999999;const accepted=H.submit(H.create(),base,1,1,'close',null,{},'success');assert.equal(H.project(base,accepted.state,2).totalSeats,250);assert.equal(H.expenses(accepted.state,1)[0].amount,50000);
const legacy=H.change(H.create(),base,1,0,'merge',null,{screenIDs:[1]});legacy.actions[0].cost=3000000;assert.equal(H.resolve(legacy,2).actions[0].cost,3000000);
CinemaRules.seededRandom=original;console.log('PASS participant/anchor symmetry, both licensed formats only double once, VIP/ordinary/rename/reopen exemptions, retries, approved close and frozen old fee');
