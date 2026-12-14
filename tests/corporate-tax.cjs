const assert=require('node:assert/strict'),F=require('../financial-totals.js');
for(const [profit,tax]of[[-100000,0],[0,0],[120000,0],[120001,1],[150000,15000],[199999,40000],[200000,40000],[3000000,600000]])assert.equal(F.corporateIncomeTax(profit),tax);
for(const invalid of[NaN,Infinity,120000.5,'200000'])assert.throws(()=>F.corporateIncomeTax(invalid));
console.log('PASS company income-tax exemption, half-excess relief, 20% rate, whole-dollar rounding and invalid-input rejection');
