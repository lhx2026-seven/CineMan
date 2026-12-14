const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');const H=require('../hall-management.js'),originalRandom=CinemaRules.seededRandom;
const base={screens:[{eventScreenID:0,type:'EXTRA',name:'IMAX',size:300},{eventScreenID:1,type:'C',name:'100席',size:100}],screenCount:2,totalSeats:400,counts:{EXTRA:1,C:1}};
for(const[board,building,contract,reason,expected]of[[.1,.9,.999,'board',['board']],[.9,.1,.999,'building',['board','building']],[.9,.9,.1,'contract',['board','building','contract']],[.9,.9,.999,null,['board','building','contract']]]){
 const calls=[];CinemaRules.seededRandom=seed=>{const stage=seed.split('/')[1];calls.push(stage);return()=>({board,building,contract}[stage]);};
 const result=H.submit(H.create(),base,1,0,'split',null,{seats:[150,150]},'order');assert.deepEqual(calls,expected);assert.equal(result.reason,reason);assert.equal(result.approved,reason===null);assert.deepEqual(H.resolve(result.state,1),result.state);if(reason)assert.equal(result.state.actions.length,0);
}
const legacy={version:1,actions:[],requests:[{id:'hall-board/1',week:1,year:2022,screenID:0,kind:'split',ordinal:1,rate:.5,contractRate:.99,contractApproved:false,boardApproved:false,reviewRate:.3,reviewApproved:null,approved:false}]};assert.deepEqual(H.resolve(legacy,1),legacy);
CinemaRules.seededRandom=originalRandom;console.log('PASS sequential board then building then contract, early stop, frozen versioned results and legacy review-order compatibility');
