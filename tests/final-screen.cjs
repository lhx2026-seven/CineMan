const assert=require('node:assert/strict'),Final=require('../final-screen.js');
const profits=values=>Object.fromEntries(values.map((v,i)=>[2022+i,v]));
for(const [values,id]of [[[-1,-1,-1,-1,-1],'fin01'],[[1,1,1,1,-1],'fin02'],[[0,-1,1,-1,-1],'fin02'],[[-1,-1,-1,-1,0],'fin03'],[[-1,-1,-1,-1,1],'fin03']])assert.equal(Final.responseID(profits(values)),id);
assert.equal(Final.responseID({2026:-1}),'fin02');assert.throws(()=>Final.responseID({2025:100}));
const states={eventState:{annualProfits:profits([10,-20,30,-40,50])}},boxOffice={receipts:[{accountingYear:2022,earnedAt:1,total:300,films:[{id:'MV1',gross:200},{id:'MV2',gross:100}]},{accountingYear:2026,earnedAt:250,total:400,films:[{id:'MV2',gross:400}]}]},database={movies:[{id:'MV1',title:'甲'},{id:'MV2',title:'乙'}]};
const before=JSON.stringify({states,boxOffice});let model=Final.summary({cinema:{name:'測試'},states,boxOffice,database});assert.equal(model.profit,30);assert.equal(model.gross,700);assert.deepEqual(model.ranking.map(r=>[r.title,r.gross]),[['乙',500],['甲',200]]);assert.equal(model.responseID,'fin03');
model=Final.summary({cinema:{name:'測試'},states,boxOffice,database,secondRun:true});assert.equal(model.ranking[0].title,'2026 W50');assert.equal(JSON.stringify({states,boxOffice}),before);
const partial=Final.summary({cinema:{name:'測試'},states:{eventState:{annualProfits:{2026:-5}}},boxOffice:{receipts:[]},database});assert.equal(partial.profit,null);assert.equal(partial.years[0].profit,null);assert.equal(partial.gross,null);
console.log('PASS final responses: all losses / mixed / prior four profits / zero / positive; totals, film and second-run rankings; incomplete history; immutable ledgers.');
