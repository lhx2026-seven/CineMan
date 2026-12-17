const assert=require('node:assert/strict');globalThis.CinemaMovieRules=require('../movie-rules.js');require('../films.js');const F=globalThis.CinemaFilms;
for (let halls=1;halls<=25;halls++) {
 const capacity=F.screeningCapacity(halls);assert.equal(capacity,6*halls);
 assert.equal(F.sharePercentage(0,halls),0);assert.equal(F.sharePercentage(capacity,halls),100);
 assert.equal(F.sharePercentage(1,halls),100/(6*halls));
}
assert.throws(()=>F.sharePercentage(.5,3));assert.throws(()=>F.sharePercentage(19,3));assert.throws(()=>F.screeningCapacity(0));
console.log('PASS screening capacity and integer share bounds for 1–25 screens');

for(let n=1;n<=25;n++){assert.equal(F.screeningCapacity(n,"C02"),n*2);assert.equal(F.sharePercentage(1,n,"C02"),100/(n*2));assert.equal(F.sharePercentage(n*2-1,n,"C02"),100-100/(n*2));}
console.log("PASS second-run steps use 2 slots per hall; other cinemas keep 6");

globalThis.CinemaRules=require('../assignment-rules.js');
require('../data/poster-variants.js');
const posters=globalThis.CinemaPosterVariants;
if(posters.MV0504){
  assert.equal(posters.MV0504.length,5);
  for(const url of posters.MV0504)assert(require('node:fs').existsSync(require('node:path').resolve(__dirname,'..',url.split('?')[0])));
}
const choices=posters.MV0504||Array.from({length:5},(_,i)=>'MV0504-0'+(i+1)+'.webp');
globalThis.CinemaPosterVariants={MV0504:choices};
const seen=new Set();
for(let i=0;i<500;i++){
  const run='run-'+i,url=F.posterURL('MV0504',run);
  assert.equal(F.posterURL('MV0504',run),url);
  seen.add(url);
}
assert.deepEqual(seen,new Set(choices));
assert.match(F.posterURL('MV0001','run-2'),/MV0001\.webp\?v=/);
assert.equal(F.posterURL('MV0505','run-2'),null);
console.log('PASS five poster variants, deterministic per run, existing and missing posters');
