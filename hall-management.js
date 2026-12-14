'use strict';
(function(root){
  // One place to tune player-initiated alteration fees.
  const COSTS=Object.freeze({rename:100000,close:100000,demolish:100000,reopen:100000});
  const nameOf=s=>s.displayName||`${s.eventScreenID+1}廳`;
  function create(){return{version:1,actions:[]};}
  function resolve(saved,now){
    if(saved==null)return create();
    if(saved.version!==1||!Array.isArray(saved.actions))throw Error('影廳異動存檔錯誤');
    for(const [i,a]of saved.actions.entries()){
      if(a.id!==`hall/${i+1}`||!Object.hasOwn(COSTS,a.kind)||!Number.isSafeInteger(a.screenID)||a.screenID<0||!Number.isSafeInteger(a.week)||a.week<1||a.week>now||a.effectiveAt!==a.week+(a.kind==='rename'?0:1)||!Number.isSafeInteger(a.cost)||a.cost<0||i&&a.week<saved.actions[i-1].week)throw Error('影廳異動紀錄錯誤');
      if(a.kind==='rename'&&(typeof a.name!=='string'||!a.name.trim()||[...a.name].length>12))throw Error('影廳名稱存檔錯誤');
    }
    return structuredClone(saved);
  }
  function project(allocation,state,week){
    let screens=allocation.screens.map(s=>({...s}));
    for(const a of state.actions){
      if(a.effectiveAt>week)continue;
      if(a.kind==='demolish'){screens=screens.filter(s=>s.eventScreenID!==a.screenID);continue;}
      const s=screens.find(s=>s.eventScreenID===a.screenID);if(!s)continue;
      if(a.kind==='rename')s.displayName=a.name;
      else s.closed=a.kind==='close';
    }
    for(const s of screens){const pending=state.actions.find(a=>a.screenID===s.eventScreenID&&a.effectiveAt>week);if(pending)s.pendingAlteration=pending.kind;}
    const counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+s.size,0),counts};
  }
  function operating(allocation){
    const screens=allocation.screens.filter(s=>!s.closed),counts=Object.fromEntries(Object.keys(allocation.counts).map(k=>[k,0]));for(const s of screens)counts[s.type]=(counts[s.type]||0)+1;
    return{...allocation,screens,screenCount:screens.length,totalSeats:screens.reduce((n,s)=>n+s.size,0),counts};
  }
  function change(state,allocation,week,screenID,kind,name){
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
    const a={id:`hall/${state.actions.length+1}`,screenID,kind,week,effectiveAt:week+(kind==='rename'?0:1),cost:COSTS[kind],...(kind==='rename'?{name}:{})};
    return{...state,actions:[...state.actions,a]};
  }
  const expenses=(state,week)=>state.actions.filter(a=>a.week===week&&a.cost>0).map(a=>({id:a.id,amount:a.cost}));
  const api={COSTS,nameOf,create,resolve,project,operating,change,expenses};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaHalls=api;
})(globalThis);
