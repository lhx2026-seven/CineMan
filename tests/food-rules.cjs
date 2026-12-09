const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');require('../food-rules.js');
const {PRODUCTS,draw}=CinemaFood;
assert.equal(PRODUCTS.length,18);assert.equal(new Set(PRODUCTS).size,18);
for(const id of ['C01','C02','C03','C04','C05']){
 const counts=new Map(PRODUCTS.map(product=>[product,0]));let total=0;
 for(let n=0;n<20000;n++){const seed=`${id}/test-${n}`,product=draw(seed);assert.equal(draw(seed),product);if(product!==null){assert(counts.has(product));counts.set(product,counts.get(product)+1);total++;}}
 assert(Math.abs(total/20000-.5)<.02);for(const count of counts.values())assert(Math.abs(count/total-1/PRODUCTS.length)<.015);
 console.log('PASS',id,'50% presence, uniform product pool, deterministic results');
}

for(const year of [2023,2024,2025,2026]){
 let wins=0,changed=0;const counts=new Map(PRODUCTS.map(p=>[p,0]));
 for(let n=0;n<20000;n++){const seed='annual/'+n,value=draw(seed,year);assert.equal(draw(seed,year),value);if(value!==null){wins++;counts.set(value,counts.get(value)+1);}if(draw(seed,year-1)!==value)changed++;}
 assert(Math.abs(wins/20000-.5)<.02);assert(changed>10000);for(const count of counts.values())assert(Math.abs(count/wins-1/18)<.015);
 console.log('PASS',year,'annual independent seed, 50% chance, uniform products, repeatable same-year result');
}
assert.equal(draw('legacy'),draw('legacy',2022));assert.throws(()=>draw('invalid',2021));
