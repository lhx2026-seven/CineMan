const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js'),O=require('../operating-expenses.js'),V=require('../vat-rules.js');
const base={screens:Array.from({length:4},(_,i)=>({eventScreenID:i,type:'C',name:'100席',size:100})),screenCount:4,totalSeats:400,counts:{C:4}};
let accepted=0,secondAccepted=0;for(let i=0;i<10000;i++){
 const first=H.submit(H.create(),base,1,0,'demolish',null,{},String(i));accepted+=first.request.boardApproved;
 const second=H.submit(first.state,H.project(base,first.state,1),1,1,'demolish',null,{},String(i));secondAccepted+=second.request.boardApproved;
 assert.equal(first.request.rate,.5);assert.equal(second.request.rate,.99);assert.equal(second.request.ordinal,2);assert.deepEqual(H.resolve(second.state,1),second.state);
 const repeat=H.submit(H.create(),base,1,0,'demolish',null,{},String(i));assert.equal(repeat.approved,first.approved);
 if(!first.approved){assert.equal(first.state.actions.length,0);assert.deepEqual(H.expenses(first.state,1),[]);}
 if(i<50){const annual=H.boardTerms(second.state,51);assert.equal(annual.ordinal,1);assert.equal(annual.rate,.5);}
}
assert(accepted>4800&&accepted<5200,accepted);assert(secondAccepted>60&&secondAccepted<150,secondAccepted);
let state=H.submit(H.create(),base,1,0,'rename','新廳',{},'s').state;state=H.submit(state,H.project(base,state,1),1,1,'close',null,{},'s').state;assert.equal(state.requests,undefined);assert.equal(H.boardTerms(state,1).ordinal,1);assert.equal(H.available(250000,state,1),150000);assert.equal(H.available(200000,state,1),100000);
const legacy=H.change(H.create(),base,1,0,'demolish');assert.equal(H.boardTerms(legacy,1).rate,.99);
const inputs={consumables:100,staffing:0,foodCost:0,maintenance:10000,marketing:0,specialSessions:0,posterQuantity:0,posterPrice:0,figureQuantity:0,figurePrice:0,eventExpenses:[{id:'old',amount:1000},{id:'new',amount:100000,field:'maintenance'}],costFactors:{maintenance:1.1}};
const amounts=O.calculate(inputs);assert.equal(amounts.maintenance,111000);assert.equal(amounts.other,1100);
const tax=V.annual({operatingExpenses:{receipts:[{earnedAt:1,bookedAt:2,inputs,amounts}]}},2022);assert.equal(tax.inputBase,11000);
console.log('PASS 10,000 seeds: first approval',accepted,'second approval',secondAccepted,'; repeat stability, rejection counts/no charge, annual reset, legacy counting, rename/close bypass, fund reservations, fixed hardware fee and unchanged VAT credit');
const originalRandom=CinemaRules.seededRandom;
CinemaRules.seededRandom=seed=>seed.startsWith('halls/board/v1/')?()=>.999999:originalRandom(seed);
for(const kind of['demolish','split','merge']){
 let rejected=0;for(let n=0;n<10000;n++){
  const r=H.submit(H.create(),base,1,0,kind,null,kind==='split'?{seats:[50,50]}:kind==='merge'?{screenIDs:[1]}:{},'review/'+n);
  assert.equal(r.request.boardApproved,true);assert.equal(r.request.reviewRate,H.REVIEW_RATES[kind]);rejected+=!r.approved;
  if(!r.approved){assert.equal(r.reason,'building');assert.equal(r.state.actions.length,0);assert.equal(H.boardTerms(r.state,1).rate,.99);}
  assert.deepEqual(H.resolve(r.state,1),r.state);
 }
 const expected=H.REVIEW_RATES[kind]*10000;assert(Math.abs(rejected-expected)<200,`${kind}: ${rejected}`);console.log('PASS building-review rejection',kind,rejected,'/ 10000, independent after board approval');
}
CinemaRules.seededRandom=seed=>seed.startsWith('halls/')?()=>.999999:originalRandom(seed);
let cross=H.submit(H.create(),base,1,0,'split',null,{seats:[50,50]},'mixed').state;
cross=H.submit(cross,H.project(base,cross,1),1,1,'merge',null,{screenIDs:[2]},'mixed').state;
cross=H.submit(cross,H.project(base,cross,1),1,3,'demolish',null,{},'mixed').state;
assert.deepEqual(cross.requests.map(r=>[r.kind,r.ordinal,r.rate]),[['split',1,.5],['merge',2,.99],['demolish',3,.99]]);
const legacyRequest=structuredClone(cross);for(const r of legacyRequest.requests){delete r.approvalVersion;delete r.contractRate;delete r.contractApproved;delete r.reviewRate;delete r.reviewApproved;delete r.boardApproved;}assert.deepEqual(H.resolve(legacyRequest,1),legacyRequest);assert.equal(H.boardTerms(cross,51).rate,.5);
CinemaRules.seededRandom=originalRandom;
console.log('PASS split/merge/demolition share one annual counter, reset next year, existing approval records remain valid');
