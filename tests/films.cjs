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
require('../data/movies.js');
const fs=require('node:fs'),path=require('node:path');
const catalog=globalThis.CinemaMovieDatabase.movies;
const assets=new Set();
for(const {id} of catalog){
  const choices=posters[id]||[F.posterURL(id,'run-1')];
  const multiple=['MV0504','MV0505'].includes(id);
  assert.equal(choices.length,multiple?5:1,id);
  for(const url of choices){
    assert(url&&url.startsWith('assets/films/'+id),id);
    const file=url.split('?')[0];
    assert(fs.existsSync(path.resolve(__dirname,'..',file)),file);
    assert(!assets.has(file),file);
    assets.add(file);
  }
  if(!multiple)continue;
  const seen=new Set();
  for(let i=0;i<500;i++){
    const run='run-'+i,url=F.posterURL(id,run);
    assert.equal(F.posterURL(id,run),url);
    seen.add(url);
  }
  assert.deepEqual(seen,new Set(choices));
}
assert.equal(F.posterURL('MV9999','run-2'),null);
console.log('PASS',catalog.length,'films,',assets.size,'posters, stable selection per run');
