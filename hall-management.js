'use strict';
(function(root){
  // One place to tune player-initiated alteration fees.
  const COSTS=Object.freeze({rename:50000,close:50000,demolish:500000,reopen:50000,split:1000000,merge:1000000});
  const SEAT_SIZES=Object.freeze([20,50,100,150,200,250,300,500,800,1000]);
  function floorSeats(seats){return SEAT_SIZES.filter(n=>n<=seats).at(-1)||0;}
  function price(kind,seats){
    if(!BOARD_KINDS.includes(kind))return COSTS[kind];
    if(!Number.isSafeInteger(seats)||seats<1)throw Error('影廳座位資料錯誤');
    // Ceiling bands also keep older nonstandard-seat saves usable without changing their seats.
    return kind==='demolish'?(seats<=50?500000:seats<=200?1000000:seats<=300?1500000:2000000):(seats<=50?1000000:seats<=250?2000000:3000000);
  }
  function quote(allocation,screenID,kind,options={}){
    if(!BOARD_KINDS.includes(kind))return COSTS[kind];
    const ids=kind==='merge'?[...new Set([screenID,...(options.screenIDs||[])])]:[screenID];
    const selected=ids.map(id=>allocation.screens.find(s=>s.eventScreenID===id));if(selected.some(s=>!s))throw Error('影廳已不存在');
    const total=selected.reduce((n,s)=>n+s.size,0);return price(kind,kind==='merge'?(floorSeats(total)||total):total)*(kind==='merge'&&selected.some(isLicensed)?2:1);
  }
  function partitionSeats(total,count){
    if(!Number.isSafeInteger(count)||count<2||count>4||total<count*20)return[];
    let sums=new Map([[0,{score:0,seats:[]}]]);const options=SEAT_SIZES.filter(n=>n<=total),mean=total/count;
    for(let i=0;i<count;i++){
      const next=new Map();for(const[sum,entry]of sums)for(const size of options){const value=sum+size;if(value>total)continue;const score=entry.score+(size-mean)**2;if(!next.has(value)||score<next.get(value).score)next.set(value,{score,seats:[...entry.seats,size]});}sums=next;
    }
    return sums.get(Math.max(...sums.keys()))?.seats||[];
  }
  const BOARD_KINDS=['demolish','split','merge'],yearOf=week=>2022+Math.floor((week-1)/50);
  const REVIEW_RATES=Object.freeze({demolish:.2,split:.3,merge:.3});
  const nameOf=s=>s.displayName||`${s.eventScreenID+1}廳`;
  const isLicensed=s=>s?.type==='EXTRA'&&['IMAX','4DX'].includes(s.name.replace(/\s*\([^)]*\)$/, '').toUpperCase());
  function contractRate(allocation,screenID,kind,options={}){
    const ids=kind==='merge'?[screenID,...(options.screenIDs||[])]:[screenID];
    if(!allocation.screens.some(s=>ids.includes(s.eventScreenID)&&isLicensed(s)))return 0;
    return ['demolish','split'].includes(kind)?.99:['merge','close'].includes(kind)?.5:0;
  }
  function create(){return{version:1,actions:[]};}
  function resolve(saved,now){
    if(saved==null)return create();
    if(saved.version!==1||!Array.isArray(saved.actions))throw Error('影廳異動存檔錯誤');
    for(const [i,a]of saved.actions.entries()){
      if(a.id!==`hall/${i+1}`||!Object.hasOwn(COSTS,a.kind)||!Number.isSafeInteger(a.screenID)||a.screenID<0||!Number.isSafeInteger(a.week)||a.week<1||a.week>now||a.effectiveAt!==a.week+(a.kind==='rename'?0:1)||!Number.isSafeInteger(a.cost)||a.cost<0||i&&a.week<saved.actions[i-1].week)throw Error('影廳異動紀錄錯誤');
      if(['split','merge'].includes(a.kind)){
        if(!Array.isArray(a.targets)||new Set(a.targets).size!==a.targets.length||a.targets[0]!==a.screenID||a.targets.some(id=>!Number.isSafeInteger(id)||id<0)||!Array.isArray(a.outputs)||a.outputs.some(s=>!Number.isSafeInteger(s.eventScreenID)||s.eventScreenID<0||!Number.isSafeInteger(s.size)||s.size<1||!['A','B','C','D'].includes(s.type))||new Set(a.outputs.map(s=>s.eventScreenID)).size!==a.outputs.length||((a.kind==='merge'||a.readyAt===undefined)&&a.outputs[0]?.eventScreenID!==a.screenID))throw Error('影廳工程存檔錯誤');
        if(a.kind==='split'&&(a.targets.length!==1||a.outputs.length<2||a.outputs.length>30)||a.kind==='merge'&&(a.targets.length<2||a.targets.length>3||a.outputs.length!==1))throw Error('影廳工程數量錯誤');
      }
      if(a.readyAt!==undefined&&(!['split','merge'].includes(a.kind)||a.readyAt!==a.effectiveAt+12))throw Error('影廳完工週次錯誤');
      if(a.kind==='rename'&&(typeof a.name!=='string'||!a.name.trim()||[...a.name].length>12))throw Error('影廳名稱存檔錯誤');
    }
    if(saved.requests!==undefined){
      if(!Array.isArray(saved.requests))throw Error('股東表決存檔錯誤');
      for(const [i,r]of saved.requests.entries())if(r.id!==`hall-board/${i+1}`||!BOARD_KINDS.includes(r.kind)||!Number.isSafeInteger(r.week)||r.week<1||r.week>now||r.year!==yearOf(r.week)||!Number.isSafeInteger(r.ordinal)||r.ordinal<1||r.rate!==(r.ordinal===1?.5:.99)||typeof r.approved!=='boolean')throw Error('股東表決紀錄錯誤');
    }
    for(const r of saved.requests||[])if(r.reviewRate!==undefined&&(r.reviewRate!==REVIEW_RATES[r.kind]||typeof r.boardApproved!=='boolean'||(r.boardApproved?typeof r.reviewApproved!=='boolean':r.reviewApproved!==null)||r.approved!==(r.boardApproved&&r.reviewApproved===true&&(r.approvalVersion===2?r.contractApproved===true:true))))throw Error('建管處審查紀錄錯誤');
    for(const r of saved.requests||[]){
      if(r.targets!==undefined&&(!Array.isArray(r.targets)||!r.targets.length||r.targets[0]!==r.screenID||new Set(r.targets).size!==r.targets.length||r.targets.some(id=>!Number.isSafeInteger(id)||id<0)||(r.kind==='merge'?r.targets.length<2||r.targets.length>3:r.targets.length!==1)))throw Error('影廳申請對象錯誤');
      if(r.approvalVersion!==undefined&&r.approvalVersion!==2)throw Error('影廳審查版本錯誤');
      if(r.contractRate===undefined)continue;
      if(![0,.5,.99].includes(r.contractRate))throw Error('影廳合約審查紀錄錯誤');
      if(r.approvalVersion===2){
        const reached=r.boardApproved&&r.reviewApproved===true;
        if(reached?(typeof r.contractApproved!=='boolean'||r.contractRate===0&&!r.contractApproved):r.contractApproved!==null)throw Error('影廳合約審查順序錯誤');
      }else if(typeof r.contractApproved!=='boolean'||r.contractRate===0&&!r.contractApproved||!r.contractApproved&&(r.boardApproved!==false||r.reviewApproved!==null||r.approved!==false))throw Error('影廳合約審查紀錄錯誤');
    }
    if(saved.contractRequests!==undefined){
      if(!Array.isArray(saved.contractRequests)||saved.contractRequests.some((r,i)=>r.id!==`hall-contract/${i+1}`||r.kind!=='close'||!Number.isSafeInteger(r.screenID)||r.screenID<0||!Number.isSafeInteger(r.week)||r.week<1||r.week>now||r.rate!==.5||typeof r.approved!=='boolean'))throw Error('影廳合約申請紀錄錯誤');
    }
    return structuredClone(saved);
  }
  function project(allocation,state,week,events={effects:[]}){
    let screens=allocation.screens.map((s,i)=>({...s,eventScreenID:s.eventScreenID??i}));
    // Replay structural changes and event work in time order, including newly created halls.
    const timeline=state.actions.filter(a=>a.effectiveAt<=week).map(a=>({at:a.effectiveAt,order:1,a}));
    for(const a of state.actions)if(a.readyAt!==undefined&&a.readyAt<=week)timeline.push({at:a.readyAt,order:-1,a,complete:true});
    const building=new Map();
    for(const e of events.effects||[]){
      if(!['upgrade','closeHall'].includes(e.kind)||e.start>week)continue;
      timeline.push({at:e.start,order:0,e});
      if(e.kind==='upgrade'&&e.readyAt>e.start&&e.readyAt<=week)timeline.push({at:e.readyAt,order:0,e});
    }
    timeline.sort((a,b)=>a.at-b.at||a.order-b.order);
    for(const item of timeline){
      if(item.e){
        const e=item.e;if(e.kind==='closeHall')screens=screens.filter(s=>s.eventScreenID!==e.screenID);
        else{const s=screens.find(s=>s.eventScreenID===e.screenID);if(s){if(item.at<e.readyAt)s.underConstructionUntil=e.readyAt;else{delete s.underConstructionUntil;s.type='EXTRA';s.name=e.format;}}}
        continue;
      }
      const a=item.a;
      if(item.complete){
        const work=building.get(a.id);if(work){screens.splice(Math.min(work.index,screens.length),0,...a.outputs.map(s=>({...s,...(work.closed?{closed:true}:{})})));building.delete(a.id);}continue;
      }
      if(a.kind==='demolish'){screens=screens.filter(s=>s.eventScreenID!==a.screenID);continue;}
      const s=screens.find(s=>s.eventScreenID===a.screenID);if(!s)continue;
      if(['split','merge'].includes(a.kind)){
        if(!a.targets.every(id=>screens.some(s=>s.eventScreenID===id)))continue;
        const selected=screens.filter(s=>a.targets.includes(s.eventScreenID));
        if(a.outputs.reduce((n,s)=>n+s.size,0)>selected.reduce((n,s)=>n+s.size,0)||screens.length-selected.length+a.outputs.length>30)throw Error('分割後廳數過多');
        const index=screens.indexOf(s),closed=selected.every(s=>s.closed);
        screens=screens.filter(s=>!a.targets.includes(s.eventScreenID));
        if(a.readyAt!==undefined)building.set(a.id,{index,closed});
        else screens.splice(Math.min(index,screens.length),0,...a.outputs.map(s=>({...s,...(closed?{closed:true}:{})})));
      }else if(a.kind==='rename')s.displayName=a.name;
      else s.closed=a.kind==='close';
    }
    for(const s of screens){const pending=state.actions.find(a=>(a.targets||[a.screenID]).includes(s.eventScreenID)&&a.effectiveAt>week);if(pending)s.pendingAlteration=pending.kind;else if((events.effects||[]).some(e=>e.kind==='closeHall'&&e.screenID===s.eventScreenID&&e.start>week))s.pendingAlteration='close';}
    const counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+(s.closed?0:s.size),0),counts,pendingHallWorks:state.actions.filter(a=>a.readyAt>week&&a.effectiveAt<=week),nextScreenID:Math.max(...allocation.screens.map((s,i)=>s.eventScreenID??i),...state.actions.flatMap(a=>(a.outputs||[]).map(s=>s.eventScreenID)))+1};
  }
  function operating(allocation){
    const screens=allocation.screens.filter(s=>!s.closed),counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+s.size,0),counts};
  }
  function usedThisWeek(state,week,screenID,kind){
    return [...state.actions,...(state.requests||[]),...(state.contractRequests||[])].some(r=>r.week===week&&r.kind===kind&&(r.targets||[r.screenID]).includes(screenID));
  }
  function change(state,allocation,week,screenID,kind,name,options={}){
    if(!Object.hasOwn(COSTS,kind))throw Error('不支援的影廳異動');
    const ids=kind==='merge'?[screenID,...(options.screenIDs||[])]:[screenID];
    if(ids.some(id=>usedThisWeek(state,week,id,kind)))throw Error('本週已申請此項異動');
    const s=allocation.screens.find(s=>s.eventScreenID===screenID);if(!s)throw Error('影廳已不存在');
    if(s.pendingAlteration)throw Error('施工中暫無法異動');
    if(s.underConstructionUntil)throw Error('施工中暫無法異動');
    const reserved=[...allocation.screens,...state.actions.filter(a=>(a.readyAt??a.effectiveAt)>week).flatMap(a=>a.outputs||[])];
    if(kind==='rename'){
      name=String(name??'').trim();if(!name||[...name].length>10||/[\u0000-\u001f\u007f]/.test(name))throw Error('限10字');
      if(name===nameOf(s))throw Error('廳名未變更，不收費');
      if(reserved.some(other=>other.eventScreenID!==s.eventScreenID&&nameOf(other)===name))throw Error('廳名重複');
    }
    if(kind==='close'&&s.closed||kind==='reopen'&&!s.closed)throw Error('影廳狀態已變更');
    if(['close','demolish'].includes(kind)&&allocation.screens.length<=1)throw Error('僅剩一廳，不得拆除');
    if(['close','demolish'].includes(kind)&&!s.closed){
      const available=allocation.screens.filter(other=>other!==s&&!other.closed&&!other.underConstructionUntil&&!['close','demolish'].includes(other.pendingAlteration));
      if(!available.length)throw Error('僅剩一廳，不得拆除');
    }
    let structure={};
    if(['split','merge'].includes(kind)){
      const targets=kind==='split'?[screenID]:[screenID,...(options.screenIDs||[]).filter(id=>id!==screenID)];
      if(new Set(targets).size!==targets.length||kind==='merge'&&(targets.length<2||targets.length>3))throw Error('最多可選3個廳');
      const selected=targets.map(id=>allocation.screens.find(s=>s.eventScreenID===id));
      if(selected.some(s=>!s||s.pendingAlteration||s.underConstructionUntil))throw Error('施工中暫無法異動');
      const originalTotal=selected.reduce((n,s)=>n+s.size,0),requested=kind==='split'?options.seats:[originalTotal];
      const seats=Array.isArray(requested)?requested.map(floorSeats):requested;
      if(!Array.isArray(requested)||requested.length<1||kind==='split'&&requested.length<2||requested.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('每廳座位須為正整數，分割至少2廳');
      if(kind==='split'&&requested.length>4)throw Error('單廳最多分割4廳');
      if(kind==='split'&&requested.some(n=>n<20))throw Error('分割後每廳至少20席');
      if(kind==='merge'&&originalTotal>500)throw Error('合併後過大');
      if(kind==='merge'&&seats[0]<20)throw Error('合併後至少20席');
      if(seats.reduce((n,s)=>n+s,0)>selected.reduce((n,s)=>n+s.size,0))throw Error('分割後座位總數不可增加');
      let count=allocation.screenCount+(allocation.pendingHallWorks||[]).reduce((n,a)=>n+a.outputs.length,0);
      for(const a of state.actions.filter(a=>a.effectiveAt>week))count+=(a.outputs?.length||0)-(a.targets?.length||(a.kind==='demolish'?1:0));
      if(count-targets.length+seats.length>30)throw Error('分割後廳數過多');
      let nextID=Math.max(allocation.nextScreenID||0,Math.max(...allocation.screens.map(s=>s.eventScreenID),...state.actions.flatMap(a=>(a.outputs||[]).map(s=>s.eventScreenID)))+1);
      const usedNames=new Set(reserved.map(nameOf));
      const outputs=seats.map(size=>{
        let eventScreenID=screenID;
        if(kind==='split'){while(usedNames.has(`${nextID+1}廳`))nextID++;eventScreenID=nextID++;usedNames.add(`${eventScreenID+1}廳`);}
        return{eventScreenID,size,type:size>=500?'A':size>=200?'B':size>=100?'C':'D',name:`${size}席`,...(kind==='merge'&&s.displayName?{displayName:s.displayName}:{})};
      });
      structure={targets,outputs,readyAt:week+13};
    }
    const a={id:`hall/${state.actions.length+1}`,screenID,kind,week,effectiveAt:week+(kind==='rename'?0:1),cost:quote(allocation,screenID,kind,options),...(kind==='rename'?{name}:{}),...structure};
    return{...state,actions:[...state.actions,a]};
  }
  const expenses=(state,week)=>state.actions.filter(a=>a.week===week&&a.cost>0).map(a=>({id:a.id,amount:a.cost,field:'maintenance'}));
  function cumulativeProfit(currentProfit,annualProfits,year){
    if(!Number.isSafeInteger(currentProfit))return 0;
    return Object.entries(annualProfits||{}).reduce((total,[closedYear,profit])=>Number(closedYear)>=2022&&Number(closedYear)<year&&Number.isSafeInteger(profit)?total+profit:total,currentProfit);
  }
  function available(profit,state,week){return Number.isFinite(profit)?profit-expenses(state,week).reduce((n,e)=>n+e.amount,0):0;}
  function boardTerms(state,week){
    const year=yearOf(week),legacy=state.actions.filter(a=>BOARD_KINDS.includes(a.kind)&&!a.boardRequest&&yearOf(a.week)===year).length;
    const ordinal=legacy+(state.requests||[]).filter(r=>r.year===year).length+1;
    return{year,ordinal,rate:ordinal===1?.5:.99};
  }
  function submit(state,allocation,week,screenID,kind,name,options,seed){
    const candidate=change(state,allocation,week,screenID,kind,name,options);
    const rate=contractRate(allocation,screenID,kind,options);
    if(kind==='close'&&rate){
      const ordinal=(state.contractRequests||[]).length+1,approved=root.CinemaRules.seededRandom(`halls/contract/v1/${seed}/close/${week}/${screenID}/${ordinal}`)()>=rate;
      const request={id:`hall-contract/${ordinal}`,kind,week,screenID,rate,approved};
      return{state:{...(approved?candidate:state),contractRequests:[...(state.contractRequests||[]),request]},approved,request,reason:approved?null:'contract'};
    }
    if(!BOARD_KINDS.includes(kind))return{state:candidate,approved:true};
    const terms=boardTerms(state,week);
    const boardApproved=root.CinemaRules.seededRandom(`halls/board/v1/${seed}/${terms.year}/${terms.ordinal}`)()>=terms.rate;
    const reviewRate=REVIEW_RATES[kind],reviewApproved=boardApproved?root.CinemaRules.seededRandom(`halls/building/v1/${seed}/${terms.year}/${terms.ordinal}/${kind}`)()>=reviewRate:null;
    const contractApproved=boardApproved&&reviewApproved===true?(rate===0||root.CinemaRules.seededRandom(`halls/contract/v1/${seed}/${terms.year}/${terms.ordinal}/${screenID}`)()>=rate):null;
    const request={id:`hall-board/${(state.requests||[]).length+1}`,week,screenID,kind,targets:candidate.actions.at(-1).targets||[screenID],format:allocation.screens.find(s=>s.eventScreenID===screenID)?.type==='EXTRA'?allocation.screens.find(s=>s.eventScreenID===screenID).name.replace(/\s*\([^)]*\)$/, '').toUpperCase():null,...terms,approvalVersion:2,contractRate:rate,contractApproved,boardApproved,reviewRate,reviewApproved,approved:boardApproved&&reviewApproved===true&&contractApproved===true};
    const next={...(request.approved?candidate:state),requests:[...(state.requests||[]),request]};
    if(request.approved)next.actions=next.actions.map((a,i)=>i===next.actions.length-1?{...a,boardRequest:request.id}:a);
    return{state:next,approved:request.approved,request,reason:!boardApproved?'board':reviewApproved===false?'building':contractApproved===false?'contract':null};
  }
  const api={usedThisWeek,floorSeats,SEAT_SIZES,price,quote,partitionSeats,contractRate,REVIEW_RATES,cumulativeProfit,available,boardTerms,submit,COSTS,nameOf,create,resolve,project,operating,change,expenses};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaHalls=api;
})(globalThis);
