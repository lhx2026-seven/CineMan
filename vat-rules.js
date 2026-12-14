'use strict';
(function(root){
  const VERSION=1,yearOf=week=>2022+Math.floor((week-1)/50);
  const TAXABLE_EVENT_RENTS=new Set(['ee001','ee002','ee003','ee004','ec028']);
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  function calculate(outputBase,inputBase,openingCredit=0){
    if(![outputBase,inputBase,openingCredit].every(valid))throw Error('營業稅資料錯誤');
    const output=Math.round(outputBase/21),input=Math.round(inputBase/21),net=output-input;
    return{outputBase,inputBase,output,input,net,openingCredit,payable:Math.max(0,net-openingCredit),credit:Math.max(0,openingCredit-net)};
  }
  // Explicit game invoice policy: ordinary purchases only; event extras, payroll,
  // rent, fines, compensation and property taxes do not establish input invoices.
  function buckets(states={}){
    const years=new Map();
    function add(year,at,side,amount){
      if(!Number.isInteger(year)||year<2022||!Number.isInteger(at)||!valid(amount))throw Error('營業稅收據錯誤');
      const index=at-(year-2022)*50-1;if(index<0||index>50)throw Error('營業稅年度歸屬錯誤');
      if(!years.has(year))years.set(year,Array.from({length:51},()=>({outputBase:0,inputBase:0})));
      const bucket=years.get(year)[index];bucket[side]+=amount;if(!valid(bucket[side]))throw Error('營業稅金額超出範圍');
    }
    for(const r of states.distributor?.receipts||[]){
      const year=r.accountingYear??yearOf(r.at);
      if(r.type==='gross'&&valid(r.gross))add(year,r.at,'outputBase',r.gross);
      if(['gross','rental','guarantee'].includes(r.type)&&Number.isSafeInteger(r.deduction)&&r.deduction<0)add(year,r.at,'inputBase',-r.deduction);
    }
    for(const [key,amount]of[['foodRevenue','gross'],['merchandise','total'],['activation','gross']])for(const r of states[key]?.receipts||[])if(valid(r[amount]))add(r.accountingYear??yearOf(r.bookedAt),r.bookedAt,'outputBase',r[amount]);
    for(const r of states.eventState?.receipts||[])if(valid(r.gross)&&states.eventState.draws?.some(d=>d.week===r.earnedAt&&d.applied&&d.choice==='1'&&TAXABLE_EVENT_RENTS.has(d.id)))add(r.accountingYear??yearOf(r.bookedAt),r.bookedAt,'outputBase',r.gross);
    for(const r of states.operatingExpenses?.receipts||[]){
      if(!r.inputs||!r.amounts)continue;
      let amount=0;for(const field of['goods','maintenance','marketing']){const cost=r.amounts[field],extra=(r.inputs.eventAdjustments?.[field]??0)+(r.inputs.eventExpenses||[]).filter(e=>e.field===field).reduce((n,e)=>n+e.amount,0);if(!valid(cost)||!valid(extra)||extra>cost)throw Error('營業稅進項分類錯誤');amount+=cost-extra;}
      add(r.accountingYear??yearOf(r.bookedAt),r.bookedAt,'inputBase',amount);
    }
    for(const key of['utilityBills','managementFee'])for(const r of states[key]?.receipts||[])if(valid(r.amount))add(r.year??yearOf(r.week),r.week,'inputBase',r.amount);
    return years;
  }
  function timelineFrom(data,year){
    if(!Number.isInteger(year)||year<2022)throw Error('營業稅年度錯誤');
    let openingCredit=0;
    for(const prior of [...data.keys()].filter(y=>y<year).sort((a,b)=>a-b)){
      const totals=data.get(prior).reduce((sum,b)=>({outputBase:sum.outputBase+b.outputBase,inputBase:sum.inputBase+b.inputBase}),{outputBase:0,inputBase:0});openingCredit=calculate(totals.outputBase,totals.inputBase,openingCredit).credit;
    }
    let outputBase=0,inputBase=0;
    return(data.get(year)||Array.from({length:51},()=>({outputBase:0,inputBase:0}))).map((b,index)=>{outputBase+=b.outputBase;inputBase+=b.inputBase;return{week:index+1,...calculate(outputBase,inputBase,openingCredit)};});
  }
  function timeline(states,year){return timelineFrom(buckets(states),year);}
  function annual(states,year){return timeline(states,year).at(-1);}
  function snapshot(states,year,week,closed=false){
    if(!Number.isInteger(week)||week<1||week>50)throw Error('營業稅週次錯誤');
    const data=buckets(states),settlements=[];for(let y=2022;y<year;y++)settlements.push({year:y,...timelineFrom(data,y).at(-1)});
    const current=timelineFrom(data,year)[closed?50:week-1];
    if(closed)settlements.push({year,...current});
    return{version:VERSION,year,week,closed,settlements,current};
  }
  const api={VERSION,calculate,buckets,timeline,annual,snapshot};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaVAT=api;
})(globalThis);
