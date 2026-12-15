const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js'),random=CinemaRules.seededRandom;
const base={screens:[{eventScreenID:0,type:'EXTRA',name:'IMAX (300席)',displayName:'星光廳',size:300},{eventScreenID:1,type:'C',name:'150席',size:150},{eventScreenID:2,type:'C',name:'100席',size:100}],screenCount:3,totalSeats:550,counts:{EXTRA:1,C:2}};
CinemaRules.seededRandom=seed=>seed.startsWith('halls/board/')||seed.startsWith('halls/building/')?()=>.999999:random(seed);
for(const format of['IMAX','4DX'])for(const kind of['demolish','split']){
 const allocation=structuredClone(base);allocation.screens[0].name=`${format} (300席)`;let rejected=0;
 for(let n=0;n<10000;n++){
  const result=H.submit(H.create(),allocation,1,0,kind,null,kind==='split'?{seats:[150,150]}:{},String(n));rejected+=!result.request.contractApproved;
  assert.equal(result.request.contractRate,.99);assert.deepEqual(H.resolve(result.state,1),result.state);
  if(!result.request.contractApproved){assert.equal(result.reason,'contract');assert.equal(result.request.boardApproved,true);assert.equal(result.request.reviewApproved,true);assert.equal(result.state.actions.length,0);assert.equal(H.expenses(result.state,1).length,0);assert.equal(H.boardTerms(result.state,1).ordinal,2);}
  assert.equal(H.submit(H.create(),allocation,1,0,kind,null,kind==='split'?{seats:[150,150]}:{},String(n)).approved,result.approved);
 }
 assert(rejected>9800&&rejected<9980,rejected);console.log('PASS',format,kind,'contract rejection',rejected,'/ 10000, frozen replay and no fees/work');
}
assert.equal(H.contractRate(base,0,'rename'),0);for(const kind of['close','merge'])assert.equal(H.contractRate(base,0,kind),.5);
for(const screen of[{type:'EXTRA',name:'VIP'},{type:'C',name:'IMAX'}])assert.equal(H.contractRate({...base,screens:[{...base.screens[0],...screen}]},0,'split'),0);
const changed=H.change(H.create(),base,1,0,'rename','新名字');assert.equal(H.contractRate(H.project(base,changed,1),0,'split'),.99);
CinemaRules.seededRandom=()=>()=>.999999;const mergeBase=structuredClone(base);mergeBase.screens[1].size=200;mergeBase.totalSeats=600;const merged=H.submit(H.create(),mergeBase,1,0,'merge',null,{screenIDs:[1]},'s');assert(merged.approved);assert.equal(merged.request.contractRate,.5);
for(const kind of['rename','close']){const result=H.submit(H.create(),base,1,0,kind,'新名字',{},'s');assert(result.approved);assert.equal(result.state.requests,undefined);}
CinemaRules.seededRandom=random;console.log('PASS VIP/general exemptions, actual format survives rename, rename bypass, licensed close/merge contract review');
