const advance=(...args)=>{args[5]??=1;args[6]??=1000;return C.advance(...args);};
const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const C=require('../concessions-rules.js');
assert.equal(C.calculate([100,50],320,.5),12000);assert.equal(C.calculate([20,20,30],101,.01),24);assert.equal(C.calculate([60,60],1,.01),1);assert.equal(C.calculate([100,50],0,.9),0);assert.throws(()=>C.calculate([20,30],10,.005));assert.throws(()=>C.calculate([20,NaN],10,.5));
const ticket={earnedAt:1,bookedAt:2,films:[{dailyViewers:100,specialViewers:20},{dailyViewers:10,specialViewers:5},{dailyViewers:0,specialViewers:0}]},values={staffing:'100000',foodCost:'100000',popcornPrice:'100',drinkPrice:'50',exclusiveFoodPrice:'80',posterEnabled:true,posterPrice:'1000',figureEnabled:true,figurePrice:'10000'};const empty=C.create(),source=JSON.stringify({empty,ticket,values});let state=advance(empty,ticket,values,null,'food');assert.equal(JSON.stringify({empty,ticket,values}),source);assert.equal(state.receipts[0].viewers,355);assert.equal(state.receipts[0].averagePrice,75);assert.equal(state.receipts[0].items.length,2);assert.equal(C.totals(state,1).weekly,0);assert.equal(C.totals(state,2).weekly,state.receipts[0].gross);assert.deepEqual(C.resolve(JSON.parse(JSON.stringify(state)),2),state);assert.throws(()=>advance(state,ticket,values,null,'food'));
const exclusive=advance(empty,ticket,values,'蝦餅','food');assert.equal(exclusive.receipts[0].items.length,3);assert.equal(exclusive.receipts[0].averagePrice,230/3);assert.equal(exclusive.receipts[0].purchaseRate,state.receipts[0].purchaseRate);
const rates=new Set(),counts=Array(76).fill(0);for(let i=0;i<18000;i++){const r=advance(empty,ticket,values,null,'purchase/'+i).receipts[0].purchaseRate;assert(r>=.55&&r<=.75);const p=Math.round(r*100);assert(Math.abs(r*100-p)<1e-10);rates.add(p);counts[p]++;}assert.equal(rates.size,21);assert(counts.slice(55).every(n=>n>700&&n<1000));
state=advance(state,{...ticket,earnedAt:2,bookedAt:3},values,null,'food');assert.equal(state.receipts.length,2);assert.deepEqual(C.resolve(JSON.parse(JSON.stringify(state)),3),state);const corrupt=structuredClone(state);corrupt.receipts[0].gross++;assert.throws(()=>C.resolve(corrupt,3));
const roll=advance(C.create(),{...ticket,earnedAt:50,bookedAt:51},values,null,'food');assert.equal(C.totals(roll,50).annual,0);assert.equal(C.totals(roll,51).annual,roll.receipts[0].gross);
console.log('PASS food-only 2/3 item mean, three-day plus special viewers, no premature buyer rounding, weekly 55–75% integer draw, immutable/idempotent receipts, corruption checks and W50 booking year');

for(const [budget,factor]of[[0,1],[9999,1],[10000,1.1],[15000,1.1],[20000,1.2],[100000,2]])assert.equal(C.calculate([100,100],100,.5,budget),Math.round(5000*factor));assert.equal(C.calculate([30,30],1,.01,100000),1);assert.equal(C.calculate([100,100],100,.9,100000),18000);assert.throws(()=>C.calculate([100,100],100,.5,-1));const promoted=advance(C.create(),ticket,{...values,marketing:'20000'},'蝦餅','food');assert.equal(promoted.receipts[0].marketing,20000);assert.equal(promoted.receipts[0].gross,C.calculate([100,50,80],355,promoted.receipts[0].purchaseRate,20000,100000,2));assert.deepEqual(C.resolve(promoted,2),promoted);const oldReceipt=structuredClone(state);for(const r of oldReceipt.receipts){delete r.marketing;delete r.foodCost;delete r.ruleVersion;r.gross=C.calculate(r.items.map(i=>i.price),r.viewers,r.purchaseRate);}assert.deepEqual(C.resolve(oldReceipt,3),oldReceipt);const changed=advance(promoted,{...ticket,earnedAt:2,bookedAt:3},{...values,marketing:'100000'},'蝦餅','food');assert.deepEqual(changed.receipts[0],promoted.receipts[0]);const broken=structuredClone(promoted);broken.receipts[0].marketing=-1;assert.throws(()=>C.resolve(broken,2));console.log('PASS each complete 10,000 adds 10% food sales, additive tiers/no premature rounding/no audience cap, exclusive food, frozen weekly budgets and legacy receipts');

assert.equal(C.calculate([90,90],100,.6,0,3000),5400);assert.equal(C.calculate([90,90],100,.6,0,2999),2700);assert.equal(C.calculate([100,100],100,.8,0,1000),4000);assert.equal(C.calculate([100,100],100,.8,0,999),1000);assert.equal(C.calculate([100,100],100,.1,0,0),500);assert.equal(C.calculate([100,100],100,.8,100000,0),1000);assert.equal(C.calculate([100,100],0,.9,100000,0),0);assert.equal(C.calculate([30,30],1,.01,100000,0),0);assert.throws(()=>C.calculate([100,100],100,.5,0,-1));const constrained=advance(C.create(),ticket,{...values,foodCost:'0',marketing:'100000'},'蝦餅','food');assert.equal(constrained.receipts[0].foodCost,0);assert.equal(constrained.receipts[0].gross,0);assert.deepEqual(C.resolve(constrained,2),constrained);const altered=structuredClone(constrained);altered.receipts[0].foodCost=-1;assert.throws(()=>C.resolve(altered,2));console.log('PASS strict cost thresholds including equality, stackable half sales and 10% audience cap, marketing before cap, no lower-branch increase, zero viewers and frozen cost receipts');

for(const [cost,staff,halls,range] of [[3300,4000,1,[55,75]],[3299,4000,1,[30,45]],[1000,4000,1,[30,45]],[999,4000,1,[1,10]],[10000,3999,1,[10,10]],[0,7999,2,[10,10]],[0,8000,2,[1,10]]])assert.deepEqual(C.purchaseRange([100,100],100,cost,staff,halls),range);
for(const [cost,min,max] of [[100000,.55,.75],[5000,.3,.45],[0,.01,.1]]){const seen=new Set();for(let i=0;i<1000;i++){const r=advance(C.create(),ticket,{...values,foodCost:cost},null,'bands'+i,2).receipts[0];assert(r.purchaseRate>=min&&r.purchaseRate<=max);seen.add(Math.round(r.purchaseRate*100));assert.deepEqual(C.resolve({version:1,lastSettledWeek:1,receipts:[r]},2).receipts[0],r);}assert.equal(seen.size,Math.round((max-min)*100)+1);}
const understaffed=advance(C.create(),ticket,{...values,staffing:7999},null,'staff',2).receipts[0];assert.equal(understaffed.purchaseRate,.1);
console.log('PASS new purchase bands, exact 33%/10% boundaries, staffing priority and actual hall count, legacy history preserved');

for(const [viewers,bonus] of [[299,0],[300,5],[301,5],[419,5],[420,10],[421,10],[539,10],[540,15],[541,15],[600,15],[900,15],[0,0]])assert.equal(C.attendanceBonus(viewers,100),bonus);
const busyTicket={earnedAt:1,bookedAt:2,films:[{dailyViewers:541,specialViewers:0}]};
const high=C.advance(C.create(),busyTicket,{...values,staffing:0,marketing:10000},null,'busy',1,100).receipts[0];
assert.equal(high.basePurchasePercent,10);assert.equal(high.attendanceBonus,15);assert.equal(high.purchaseRate,.25);assert.equal(high.gross,C.calculate([100,50],1623,.25,10000,100000,3));
assert.deepEqual(C.resolve({version:1,lastSettledWeek:1,receipts:[high]},2).receipts[0],high);
const fake=structuredClone(high);fake.attendanceBonus=20;assert.throws(()=>C.resolve({version:1,lastSettledWeek:1,receipts:[fake]},2));
const extras=C.advance(C.create(),{...busyTicket,films:[{dailyViewers:0,specialViewers:10000}]},values,null,'special',1,100).receipts[0];assert.equal(extras.attendanceBonus,0);
const version2=structuredClone(high);version2.ruleVersion=2;version2.purchaseRate=.1;version2.gross=C.calculate([100,50],1623,.1,10000,100000,2);assert.deepEqual(C.resolve({version:1,lastSettledWeek:1,receipts:[version2]},2).receipts[0],version2);
console.log('PASS whole-venue ordinary attendance thresholds, nonstacking percentage-point bonus, staffing/marketing interaction, special viewers excluded, frozen legacy v2 and reload validation');
const split=C.advance(C.create(),{...busyTicket,films:[{dailyViewers:200,specialViewers:100},{dailyViewers:220,specialViewers:0}]},values,null,'split',2,100).receipts[0];assert.equal(split.regularDailyViewers,420);assert.equal(split.attendanceBonus,10);assert.equal(split.viewers,1360);
const peaks=new Set();for(let i=0;i<500;i++){const r=C.advance(C.create(),busyTicket,values,null,'peak'+i,1,100).receipts[0];assert(r.purchaseRate>=.7&&r.purchaseRate<=.9);peaks.add(Math.round(r.purchaseRate*100));}assert(peaks.has(90));assert(peaks.has(70));
console.log('PASS multiple-film aggregate attendance and 70–90% boosted normal purchase range');

// Annual zero-cost gate includes this week's cost and resets every 50 operating weeks.
let gated=C.create();
for(let week=1;week<=3;week++){
 gated=advance(gated,{...ticket,earnedAt:week,bookedAt:week+1},{...values,foodCost:week===2?1000:0,marketing:100000},'蝦餅','annual-zero');
 const r=gated.receipts.at(-1);assert.equal(r.annualFoodCost,week===1?0:1000);assert.equal(r.ruleVersion,6);
 assert.equal(r.gross===0,week===1);assert.deepEqual(C.resolve(gated,week+1),gated);
}
const corruptedAnnual=structuredClone(gated);corruptedAnnual.receipts[0].annualFoodCost=1000;assert.throws(()=>C.resolve(corruptedAnnual,4));
let boundary=advance(C.create(),{...ticket,earnedAt:50,bookedAt:51,accountingYear:2022},values,null,'boundary');
boundary=advance(boundary,{...ticket,earnedAt:51,bookedAt:52},{...values,foodCost:0},null,'boundary');
assert.equal(boundary.receipts[0].annualFoodCost,100000);assert.equal(boundary.receipts[1].annualFoodCost,0);assert.equal(boundary.receipts[1].gross,0);assert.deepEqual(C.resolve(boundary,52),boundary);
const legacy=structuredClone(gated);legacy.receipts=legacy.receipts.slice(0,1);legacy.lastSettledWeek=1;legacy.receipts[0].ruleVersion=3;delete legacy.receipts[0].annualFoodCost;
legacy.receipts[0].gross=C.calculate(legacy.receipts[0].items.map(i=>i.price),legacy.receipts[0].viewers,legacy.receipts[0].purchaseRate,100000,0,3);
assert(legacy.receipts[0].gross>0);assert.deepEqual(C.resolve(legacy,2),legacy);
console.log('PASS annual zero-cost gate, current-week spending, subsequent zero-budget weeks, new-year reset, W50 ownership and immutable legacy receipts');

// Previously booked high-attendance receipts must still validate with their old bands.
for(const version of [2,3,4,5]){
 const r={ruleVersion:version,earnedAt:1,bookedAt:2,items:[{name:'爆米花',price:100},{name:'飲料',price:100}],averagePrice:100,viewers:1623,regularDailyViewers:541,totalSeats:100,screenCount:1,staffing:100000,foodCost:60000,marketing:0,annualFoodCost:60000,basePurchasePercent:30,attendanceBonus:30,purchaseRate:version===2?.3:.6,gross:version===2?48690:97380};
 if(version===5){r.eventAdjustment={zero:false,factor:3,add:300000};r.gross=592140;}
 const saved={version:1,lastSettledWeek:1,receipts:[r]},copy=JSON.stringify(saved);assert.deepEqual(C.resolve(saved,2),saved);assert.equal(JSON.stringify(saved),copy);
 const mixed=C.advance(saved,{earnedAt:2,bookedAt:3,films:[{dailyViewers:300,specialViewers:0}]},{...values,foodCost:30000},null,'migration',1,100,{zero:false,factor:1,add:0});assert.equal(mixed.receipts[1].ruleVersion,6);assert.equal(mixed.receipts[1].attendanceBonus,5);assert.deepEqual(mixed.receipts[0],r);assert.deepEqual(C.resolve(mixed,3),mixed);
}
for(const [min,max,bonus,revenue] of [[30,45,0,15000],[30,45,5,17000],[55,75,0,26000],[55,75,5,28000]]){const amounts=Array.from({length:max-min+1},(_,i)=>C.calculate([100,100],400,(min+i+bonus)/100));assert.equal(amounts.reduce((a,b)=>a+b,0)/amounts.length,revenue);}
for(const e of [{zero:false,factor:3,add:0},{zero:false,factor:.1,add:0},{zero:false,factor:1,add:300000},{zero:true,factor:3,add:300000}]){
 const state=C.advance(C.create(),ticket,values,null,'events-v6',1,1000,e),r=state.receipts[0],base=C.calculate(r.items.map(i=>i.price),r.viewers,r.purchaseRate,0,r.foodCost,6,r.annualFoodCost);
 assert.equal(r.gross,Math.round(e.zero?0:base*e.factor+e.add));assert.deepEqual(C.resolve(state,2),state);
}
console.log('PASS immutable v2-v5 history, mixed v6 saves, approved per-100000 examples, event factors/additions/zero priority');
