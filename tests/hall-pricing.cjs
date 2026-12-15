const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js'),O=require('../operating-expenses.js'),db=require('../data/cinemas.json');
assert.deepEqual(H.SEAT_SIZES,[...new Set(db.screens.filter(s=>s.type!=='EXTRA').map(s=>s.size))].sort((a,b)=>a-b));
for(const[seats,cost]of[[20,500000],[50,500000],[100,1000000],[150,1000000],[200,1000000],[250,1500000],[300,1500000],[500,2000000],[800,2000000],[1000,2000000]])assert.equal(H.price('demolish',seats),cost);
for(const kind of['split','merge'])for(const[seats,cost]of[[50,1000000],[100,2000000],[150,2000000],[200,2000000],[250,2000000],[300,3000000],[500,3000000],[800,3000000],[1000,3000000]])assert.equal(H.price(kind,seats),cost);
for(const kind of['rename','close','reopen'])assert.equal(H.price(kind,1000),50000);
const base={screens:[50,100,150,250,300,500].map((size,eventScreenID)=>({eventScreenID,type:'C',name:`${size}席`,size})),screenCount:6,totalSeats:1350,counts:{C:6}};
assert.equal(H.quote(base,0,'merge',{screenIDs:[1]}),2000000);assert.equal(H.quote(base,0,'merge',{screenIDs:[3]}),3000000);assert.equal(H.quote(base,5,'split',{seats:[250,250]}),3000000);
const state=H.change(H.create(),base,1,0,'merge',null,{screenIDs:[1]});assert.equal(state.actions[0].cost,2000000);assert.equal(H.available(2200000,state,1),200000);assert.deepEqual(H.resolve(state,2),state);
const values={staffing:'0',foodCost:'0',maintenance:'10000',marketing:'0',consumables:'0'},merch={earnedAt:1,bookedAt:2,items:{poster:{produced:0,price:0},figure:{produced:0,price:0}}};
const ledger=O.advance(O.create(),{earnedAt:1,bookedAt:2},values,merch,H.expenses(state,1),{}, {maintenance:1.1});assert.equal(ledger.receipts[0].amounts.maintenance,2011000);assert.deepEqual(O.resolve(ledger,2),ledger);
const legacy=structuredClone(state);legacy.actions[0].cost=100000;assert.equal(H.expenses(H.resolve(legacy,2),1)[0].amount,100000);
const roundedSplit=H.change(H.create(),base,1,1,'split',null,{seats:[20,80]});assert.deepEqual(roundedSplit.actions[0].outputs.map(s=>s.size),[20,50]);
const tiny={screens:[0,1].map(eventScreenID=>({eventScreenID,type:'D',name:'20席',size:20})),screenCount:2,totalSeats:40,counts:{D:2}};assert.equal(H.change(H.create(),tiny,1,0,'merge',null,{screenIDs:[1]}).actions[0].outputs[0].size,20);
for(const total of H.SEAT_SIZES)for(let count=2;count<=Math.min(4,Math.floor(total/20));count++){const seats=H.partitionSeats(total,count);assert.equal(seats.length,count);assert(seats.every(s=>H.SEAT_SIZES.includes(s)));assert(seats.reduce((n,s)=>n+s,0)<=total);}
assert.deepEqual(H.partitionSeats(50,2),[20,20]);assert.equal(H.partitionSeats(1000,3).reduce((n,s)=>n+s,0),1000);assert.deepEqual(H.partitionSeats(1000,5),[]);assert.deepEqual(H.partitionSeats(1000,30),[]);
console.log('PASS every listed price tier, merge by combined seats, split by original seats, admin fees, canonical partitions/limits, immutable old prices and fixed next-week hardware charge');
