const assert=require('node:assert/strict'),V=require('../vat-rules.js'),F=require('../financial-totals.js');
assert.deepEqual(V.calculate(105000,42000),{outputBase:105000,inputBase:42000,output:5000,input:2000,net:3000,openingCredit:0,payable:3000,credit:0});
assert.equal(V.calculate(105000,0,2000).payable,3000);assert.equal(V.calculate(0,42000).credit,2000);assert.equal(V.calculate(0,0,2000).net,0);assert.equal(V.calculate(0,0,2000).credit,2000);
for(const invalid of[-1,1.5,NaN,'100'])assert.throws(()=>V.calculate(invalid,0));
const s={
 distributor:{receipts:[{type:'gross',at:2,accountingYear:2022,gross:105000,deduction:-42000,net:63000},{type:'eventLoss',at:2,accountingYear:2022,gross:0,deduction:-31500,net:-31500}]},
 operatingExpenses:{receipts:[{bookedAt:2,inputs:{eventAdjustments:{goods:100000,maintenance:200000}},amounts:{personnel:999999,goods:121000,maintenance:221000,marketing:21000,other:500000}}]},
 rent:{receipts:[{week:4,year:2022,amount:105000}]},propertyTax:{receipts:[{week:46,year:2022,amount:105000}]},
 utilityBills:{receipts:[{week:4,year:2022,amount:21000}]},managementFee:{receipts:[{week:4,year:2022,amount:21000}]}
};
const before=JSON.stringify(s),tax=V.annual(s,2022);assert.equal(tax.output,5000);assert.equal(tax.input,7000);assert.equal(tax.credit,2000);assert.equal(JSON.stringify(s),before);assert.deepEqual(V.annual(s,2022),tax);
assert.equal(tax.outputBase,105000); // Theft does not reverse sales; gross output and distributor input stay separate.
const mixed={eventState:{draws:[{id:'ee029',week:2,applied:true,choice:'1'},{id:'ef003',week:3,applied:true,choice:null}],receipts:[{earnedAt:2,bookedAt:3,accountingYear:2022,gross:105000},{earnedAt:3,bookedAt:4,accountingYear:2022,gross:10000000}]}};
assert.equal(V.annual(mixed,2022).output,5000);
const carry={operatingExpenses:{receipts:[{bookedAt:51,accountingYear:2022,inputs:{},amounts:{goods:42000,maintenance:0,marketing:0}}]},foodRevenue:{receipts:[{bookedAt:52,gross:105000}]}};
assert.equal(V.timeline(carry,2022)[49].credit,0);assert.equal(V.timeline(carry,2022)[50].credit,2000);assert.equal(V.timeline(carry,2023)[0].credit,2000);
const next=V.annual(carry,2023);assert.equal(next.openingCredit,2000);assert.equal(next.net,5000);assert.equal(next.payable,3000);assert.equal(next.credit,0);
const snapshot=V.snapshot(carry,2023,2,false);assert.equal(snapshot.settlements.length,1);assert.equal(snapshot.current.payable,3000);assert.equal(V.snapshot(carry,2023,50,true).settlements.length,2);assert.deepEqual(V.snapshot(carry,2023,50,true),V.snapshot(carry,2023,50,true));
assert.throws(()=>V.snapshot({},2022,0));assert.throws(()=>V.snapshot({},2022,51));
assert.equal(F.incomeTax(2026,0,42000,105000,3000),0);assert.equal(105000-42000-3000,60000);
assert.equal(F.incomeTax(2026,0,0,315000,15000),60000); // 300000 net profit, not tax on the collected VAT.
assert.equal(F.incomeTax(2025,100000,0,50000,1000),22000); // Entertainment stays 7500.
const trend=F.annualTrend(2023,carry);assert.equal(trend.points[1].profit,100000); // Opening credit affects cash due, not current profit.
console.log('PASS inclusive 5/105, invoice exclusions, full-gross ticket output, distributor credit, theft, land exemption, W50/year carry, no double deduction/refund and VAT-exclusive income tax');

const during=F.taxPresentation(105000,1000,{net:5000,payable:3000}),closed=F.taxPresentation(105000,1000,{net:5000,payable:3000});
assert.deepEqual(during,{tax:4000,preTaxProfit:103000,afterTaxProfit:99000});
assert.deepEqual(closed,{tax:4000,preTaxProfit:103000,afterTaxProfit:99000});
for(const result of[during,closed])assert.equal(result.preTaxProfit-result.tax,result.afterTaxProfit);
assert.equal(F.taxPresentation(-42000,0,{net:-2000,payable:0}).afterTaxProfit,-40000);
console.log('PASS one-line tax presentation: cumulative VAT provision every week, unchanged profit and no credit-as-cash refund');

const nextWeek=F.taxPresentation(126000,1000,{net:6000,payable:4000});assert.equal(nextWeek.tax,5000);assert.equal(nextWeek.preTaxProfit-nextWeek.tax,nextWeek.afterTaxProfit);
console.log('PASS next-week VAT liability updates the cumulative tax line rather than repeatedly charging prior provisions');
