const assert=require('node:assert/strict'),H=require('../hall-management.js');
for(const[raw,result]of[[19,0],[20,20],[40,20],[70,50],[100,100],[170,150],[270,250],[320,300],[499,300],[500,500],[1000,1000]])assert.equal(H.floorSeats(raw),result);
const base={screens:[150,20,250,20,300].map((size,eventScreenID)=>({eventScreenID,type:'C',name:`${size}席`,size})),screenCount:5,totalSeats:740,counts:{C:5}};
const first=H.change(H.create(),base,1,0,'merge',null,{screenIDs:[1]});assert.equal(first.actions[0].outputs[0].size,150);assert.equal(first.actions[0].cost,2000000);assert.equal(H.project(base,first,14).totalSeats,720);
const second=H.change(first,H.project(base,first,1),1,2,'merge',null,{screenIDs:[3]});assert.equal(second.actions[1].outputs[0].size,250);assert.equal(second.actions[1].cost,2000000);assert.equal(H.quote(base,2,'merge',{screenIDs:[3]}),2000000);assert.equal(H.project(base,second,14).totalSeats,700);
assert.throws(()=>H.change(H.create(),base,1,4,'split',null,{seats:[50,50,50,50,100]}),/最多分割4廳/);
const split=H.change(H.create(),base,1,4,'split',null,{seats:[50,50,100,100]});assert.equal(split.actions[0].outputs.length,4);assert.equal(split.actions[0].cost,3000000);assert.equal(H.project(base,split,14).totalSeats,740);
const rounded=H.change(H.create(),base,1,4,'split',null,{seats:[80,80]});assert.deepEqual(rounded.actions[0].outputs.map(s=>s.size),[50,50]);assert.equal(H.project(base,rounded,14).totalSeats,540);
const big={screens:[300,250,20].map((size,eventScreenID)=>({eventScreenID,type:'C',name:`${size}席`,size})),screenCount:3,totalSeats:570,counts:{C:3}};assert.throws(()=>H.change(H.create(),big,1,0,'merge',null,{screenIDs:[1]}),/合併後過大/);
// Previously approved projects remain frozen, including old >4-way splits.
const legacy={version:1,actions:[{id:'hall/1',kind:'split',screenID:4,week:1,effectiveAt:2,cost:100000,targets:[4],outputs:[0,1,2,3,4].map((_,i)=>({eventScreenID:i===0?4:4+i,type:'D',name:'50席',size:50}))}]};assert.equal(H.resolve(legacy,2).actions[0].outputs.length,5);assert.equal(H.project(base,legacy,2).totalSeats,690);
console.log('PASS downward seat rounding, 170→150/270→250, normalized merge fees, per-hall four-way split cap, original seat and 500-seat limits, legacy approved projects unchanged');
