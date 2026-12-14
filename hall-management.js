'use strict';
(function(root){
  // One place to tune player-initiated alteration fees.
  const COSTS=Object.freeze({rename:100000,close:100000,demolish:100000,reopen:100000,split:100000,merge:100000});
  const nameOf=s=>s.displayName||`${s.eventScreenID+1}廳`;
  function create(){return{version:1,actions:[]};}
  function resolve(saved,now){
    if(saved==null)return create();
    if(saved.version!==1||!Array.isArray(saved.actions))throw Error('影廳異動存檔錯誤');
    for(const [i,a]of saved.actions.entries()){
      if(a.id!==`hall/${i+1}`||!Object.hasOwn(COSTS,a.kind)||!Number.isSafeInteger(a.screenID)||a.screenID<0||!Number.isSafeInteger(a.week)||a.week<1||a.week>now||a.effectiveAt!==a.week+(a.kind==='rename'?0:1)||!Number.isSafeInteger(a.cost)||a.cost<0||i&&a.week<saved.actions[i-1].week)throw Error('影廳異動紀錄錯誤');
      if(['split','merge'].includes(a.kind)){
        if(!Array.isArray(a.targets)||new Set(a.targets).size!==a.targets.length||a.targets[0]!==a.screenID||a.targets.some(id=>!Number.isSafeInteger(id)||id<0)||!Array.isArray(a.outputs)||a.outputs.some(s=>!Number.isSafeInteger(s.eventScreenID)||s.eventScreenID<0||!Number.isSafeInteger(s.size)||s.size<1||!['A','B','C','D'].includes(s.type))||new Set(a.outputs.map(s=>s.eventScreenID)).size!==a.outputs.length||a.outputs[0]?.eventScreenID!==a.screenID)throw Error('影廳工程存檔錯誤');
        if(a.kind==='split'&&(a.targets.length!==1||a.outputs.length<2||a.outputs.length>30)||a.kind==='merge'&&(a.targets.length<2||a.targets.length>3||a.outputs.length!==1))throw Error('影廳工程數量錯誤');
      }
      if(a.kind==='rename'&&(typeof a.name!=='string'||!a.name.trim()||[...a.name].length>12))throw Error('影廳名稱存檔錯誤');
    }
    return structuredClone(saved);
  }
  function project(allocation,state,week,events={effects:[]}){
    let screens=allocation.screens.map((s,i)=>({...s,eventScreenID:s.eventScreenID??i}));
    // Replay structural changes and event work in time order, including newly created halls.
    const timeline=state.actions.filter(a=>a.effectiveAt<=week).map(a=>({at:a.effectiveAt,order:1,a}));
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
      if(a.kind==='demolish'){screens=screens.filter(s=>s.eventScreenID!==a.screenID);continue;}
      const s=screens.find(s=>s.eventScreenID===a.screenID);if(!s)continue;
      if(['split','merge'].includes(a.kind)){
        if(!a.targets.every(id=>screens.some(s=>s.eventScreenID===id)))continue;
        const selected=screens.filter(s=>a.targets.includes(s.eventScreenID));
        if(a.outputs.reduce((n,s)=>n+s.size,0)>selected.reduce((n,s)=>n+s.size,0)||screens.length-selected.length+a.outputs.length>30)throw Error('影廳工程超出廳數或座位上限');
        const index=screens.indexOf(s),closed=selected.every(s=>s.closed);
        screens=screens.filter(s=>!a.targets.includes(s.eventScreenID));screens.splice(Math.min(index,screens.length),0,...a.outputs.map(s=>({...s,...(closed?{closed:true}:{})})));
      }else if(a.kind==='rename')s.displayName=a.name;
      else s.closed=a.kind==='close';
    }
    for(const s of screens){const pending=state.actions.find(a=>(a.targets||[a.screenID]).includes(s.eventScreenID)&&a.effectiveAt>week);if(pending)s.pendingAlteration=pending.kind;}
    const counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+s.size,0),counts,nextScreenID:Math.max(...allocation.screens.map((s,i)=>s.eventScreenID??i),...state.actions.flatMap(a=>(a.outputs||[]).map(s=>s.eventScreenID)))+1};
  }
  function operating(allocation){
    const screens=allocation.screens.filter(s=>!s.closed),counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+s.size,0),counts};
  }
  function change(state,allocation,week,screenID,kind,name,options={}){
    if(!Object.hasOwn(COSTS,kind))throw Error('不支援的影廳異動');
    const s=allocation.screens.find(s=>s.eventScreenID===screenID);if(!s)throw Error('影廳已不存在');
    if(s.pendingAlteration)throw Error('此廳已有待執行異動');
    if(s.underConstructionUntil)throw Error('改裝中的影廳暫不能異動');
    if(kind==='rename'){
      name=String(name??'').trim();if(!name||[...name].length>12||/[\u0000-\u001f\u007f]/.test(name))throw Error('請輸入1至12字的廳名');
      if(name===nameOf(s))throw Error('廳名未變更，不收費');
      if(allocation.screens.some(other=>other!==s&&nameOf(other)===name))throw Error('廳名不可重複');
    }
    if(kind==='close'&&s.closed||kind==='reopen'&&!s.closed)throw Error('影廳狀態已變更');
    if(['close','demolish'].includes(kind)&&!s.closed){
      const available=allocation.screens.filter(other=>other!==s&&!other.closed&&!other.underConstructionUntil&&!['close','demolish'].includes(other.pendingAlteration));
      if(!available.length)throw Error('至少保留一廳營運');
    }
    let structure={};
    if(['split','merge'].includes(kind)){
      const targets=kind==='split'?[screenID]:[screenID,...(options.screenIDs||[]).filter(id=>id!==screenID)];
      if(new Set(targets).size!==targets.length||kind==='merge'&&(targets.length<2||targets.length>3))throw Error('請選2至3個廳合併');
      const selected=targets.map(id=>allocation.screens.find(s=>s.eventScreenID===id));
      if(selected.some(s=>!s||s.pendingAlteration||s.underConstructionUntil))throw Error('所選影廳無法異動');
      const seats=kind==='split'?options.seats:[selected.reduce((n,s)=>n+s.size,0)];
      if(!Array.isArray(seats)||seats.length<1||kind==='split'&&seats.length<2||seats.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('每廳座位須為正整數，分割至少2廳');
      if(seats.reduce((n,s)=>n+s,0)>selected.reduce((n,s)=>n+s.size,0))throw Error('分割後座位總數不可增加');
      let count=allocation.screenCount;
      for(const a of state.actions.filter(a=>a.effectiveAt>week))count+=(a.outputs?.length||0)-(a.targets?.length||(a.kind==='demolish'?1:0));
      if(count-targets.length+seats.length>30)throw Error('分割後最多30廳');
      let nextID=Math.max(allocation.nextScreenID||0,Math.max(...allocation.screens.map(s=>s.eventScreenID),...state.actions.flatMap(a=>(a.outputs||[]).map(s=>s.eventScreenID)))+1);
      const outputs=seats.map((size,i)=>({eventScreenID:i===0?screenID:nextID++,size,type:size>=500?'A':size>=200?'B':size>=100?'C':'D',name:`${size}席`,...(i===0&&s.displayName?{displayName:s.displayName}:{})}));
      structure={targets,outputs};
    }
    const a={id:`hall/${state.actions.length+1}`,screenID,kind,week,effectiveAt:week+(kind==='rename'?0:1),cost:COSTS[kind],...(kind==='rename'?{name}:{}),...structure};
    return{...state,actions:[...state.actions,a]};
  }
  const expenses=(state,week)=>state.actions.filter(a=>a.week===week&&a.cost>0).map(a=>({id:a.id,amount:a.cost}));
  const api={COSTS,nameOf,create,resolve,project,operating,change,expenses};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaHalls=api;
})(globalThis);
