const assert=require('node:assert/strict'),M=require('../merchandise-rules.js');
const ticket=week=>({earnedAt:week,bookedAt:week+1,films:[{dailyViewers:100000,specialViewers:0}]}),values={posterEnabled:true,posterQuantity:1000,posterPrice:1000,figureEnabled:true,figureQuantity:1000,figurePrice:10000};
const cases=[['poster',1000,0,100,100],['poster',1000,100,100,100],['poster',1000,101,90,95],['poster',1000,300,90,95],['poster',1000,301,70,80],['poster',1000,500,70,80],['poster',1000,501,50,60],['poster',1000,1000,50,60],['figure',9,10000,100,100],['figure',1000,0,100,100],['figure',1000,500,100,100],['figure',1000,501,90,95],['figure',1000,1000,90,95],['figure',1000,1001,50,70],['figure',1000,3000,50,70],['figure',10,3001,10,30],['figure',1000,10000,10,30]];
for(const [kind,quantity,price,min,max]of cases){
 const seen=new Set();
 for(let n=0;n<1500;n++){
  const result=M.advance(M.create(),ticket(1),{...values,[kind+'Quantity']:quantity,[kind+'Price']:price},'range/'+n),item=result.receipts[0].items[kind];
  assert(Number.isInteger(item.percent)&&item.percent>=min&&item.percent<=max);
  assert.equal(item.sold,Math.min(quantity,300000,Math.round(quantity*item.percent/100)));assert.equal(item.gross,item.sold*price);
  seen.add(item.percent);
 }
 assert.equal(seen.size,max-min+1,`${kind} ${quantity} @ ${price}: all integer percentages including endpoints`);
}
const empty=M.create(),first=M.advance(empty,ticket(1),values,'stable-run');
assert.deepEqual(empty,M.create());assert.deepEqual(first,M.advance(empty,ticket(1),values,'stable-run'));assert.deepEqual(M.resolve(JSON.parse(JSON.stringify(first)),2),first);
const bad=structuredClone(first);bad.receipts[0].items.poster.percent+=1;assert.throws(()=>M.resolve(bad,2));
let seq=M.create();const pairs=new Set();for(let week=1;week<=20;week++){seq=M.advance(seq,ticket(week),values,'weekly-draw');const i=seq.receipts.at(-1).items;pairs.add(`${i.poster.percent}/${i.figure.percent}`);assert.deepEqual(M.resolve(seq,week+1),seq);}assert(pairs.size>5);
const capped=M.advance(M.create(),{earnedAt:1,bookedAt:2,films:[{dailyViewers:0,specialViewers:2}]},values,'caps');for(const k of M.KINDS)assert.equal(capped.receipts[0].items[k].sold,2);
const legacy=require('./fixtures/merchandise-v2.json'),history=JSON.stringify(legacy.receipts);assert.deepEqual(M.resolve(legacy,3),legacy);
const migrated=M.advance(legacy,ticket(3),{...values,posterQuantity:0,figureQuantity:0},'legacy-run');assert.equal(JSON.stringify(migrated.receipts.slice(0,2)),history);assert.equal(migrated.receipts[2].items.poster.salesVersion,3);assert.deepEqual(M.resolve(migrated,4),migrated);
console.log('PASS all price/quantity boundaries, inclusive integer random ranges, weekly/per-item draws, replay/reload stability, audience caps, tamper checks and fixed-rate v2 migration');
