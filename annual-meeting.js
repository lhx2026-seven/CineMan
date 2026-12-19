'use strict';
(function(root){
  function create(year,seed,settled=false){return{version:2,year,settled,role:root.CinemaRules.seededRandom(`annual-meeting/v1/${seed}/${year}`)()<.5?'shareholders':'chairperson'};}
  function resolve(saved,year,week,seed){if(saved==null)return null;if((week!==50&&!saved.early)||![1,2].includes(saved.version)||saved.year!==year||!['shareholders','chairperson'].includes(saved.role)||saved.role!==create(year,seed).role)throw Error('年度會議存檔錯誤');return{...saved,version:2,settled:saved.settled===true};}
  function responseCondition({knownIncome,expenses,profit}){
    if(![knownIncome,expenses,profit].every(Number.isFinite))return null;
    if(profit>=0)return 'profit';
    // An expense with no positive income is the most severe loss band.
    if(knownIncome<=0)return expenses>0?'loss10':null;
    if(expenses>=knownIncome*10)return 'loss10';
    if(expenses>=knownIncome*5)return 'loss5';
    if(expenses>=knownIncome*3)return 'loss3';
    if(expenses>=knownIncome*2)return 'loss2';
    if(expenses<=knownIncome*1.05)return 'loss105';
    if(expenses<=knownIncome*1.5)return 'loss150';
    return 'loss200';
  }
  function selectResponse(database,state,figures,seed,closingNoticeWeek){
    if(2022+Math.floor((closingNoticeWeek-1)/50)===state.year)
      return {id:"ef009",text:"這幾年大家都做得很好，辛苦了"};
    const condition=responseCondition(figures);
    const candidates=(database?.responses||[]).filter(r=>r.role===state.role&&r.condition===condition);
    if(!candidates.length)return null;
    const draw=root.CinemaRules.seededRandom(`annual-response/v1/${seed}/${state.year}/${state.role}/${condition}`)();
    return candidates[Math.floor(draw*candidates.length)];
  }
  function summary(year,boxOffice,activation,foodRevenue,merchandise,distributor){
    const ticket=distributor?distributor.receipts.filter(r=>r.accountingYear===year).reduce((sum,r)=>sum+r.net,0):(boxOffice?.byYear[year]||0),space=(activation?.receipts||[]).filter(r=>(r.accountingYear??(2022+Math.floor((r.bookedAt-1)/50)))===year).reduce((s,r)=>s+r.gross,0);
    const food=(foodRevenue?.receipts||[]).filter(r=>(r.accountingYear??(2022+Math.floor((r.bookedAt-1)/50)))===year).reduce((s,r)=>s+r.gross,0);
    const merch=(merchandise?.receipts||[]).filter(r=>(r.accountingYear??(2022+Math.floor((r.bookedAt-1)/50)))===year).reduce((s,r)=>s+r.total,0);
    return{ticket,space,knownIncome:ticket+space+food+merch,expenses:null,profit:null};
  }
  function topFilms(year,boxOffice,database){
    const totals=new Map(),titles=new Map((database?.movies||[]).map(m=>[m.id,m.title]));
    for(const r of boxOffice?.receipts||[])if((r.accountingYear??(2022+Math.floor((r.bookedAt-1)/50)))===year)for(const film of r.films)totals.set(film.id,(totals.get(film.id)||0)+film.gross);
    return [...totals].filter(([,gross])=>gross>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5).map(([id,gross])=>({id,title:titles.get(id)||id,gross}));
  }
  function topWeeks(year,boxOffice){
    const first=(year-2022)*50+1,last=first+49;
    return (boxOffice?.receipts||[]).filter(r=>r.earnedAt>=first&&r.earnedAt<=last&&r.total>0)
      .sort((a,b)=>b.total-a.total||a.earnedAt-b.earnedAt).slice(0,5)
      .map(r=>({week:r.earnedAt-first+1,title:`${year} W${r.earnedAt-first+1}`,gross:r.total}));
  }
  function profitAxis(min,max){
    if(!Number.isFinite(min)||!Number.isFinite(max)||min>max)throw Error('年度走勢範圍錯誤');
    const extent=Math.max(Math.abs(min),Math.abs(max));
    const step=extent===0?1:Math.max(1,10**(Math.floor(Math.log10(extent))-1));
    const upper=Math.max(0,Math.ceil(max/step)*step),lower=Math.min(0,Math.floor(min/step)*step);
    return upper===lower?{upper:1,lower:-1,step:1}:{upper,lower,step};
  }
  function renderTrend(trend,height=360){
    const ns='http://www.w3.org/2000/svg';
    const el=(tag,attrs={},text)=>{const node=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))node.setAttribute(k,v);if(text!==undefined)node.textContent=text;return node;};
    const {points,min,max,year}=trend,last=points.at(-1),right=622,top=18,bottom=height-18;
    const axis=profitAxis(min,max);
    const labels=[...new Set([axis.upper,0,axis.lower])];
    const left=24+Math.max(...labels.map(value=>value.toLocaleString('en-US').length))*12;
    const x=week=>left+(week-1)/(points.length-1)*(right-left);
    const y=value=>bottom-(value-axis.lower)/(axis.upper-axis.lower)*(bottom-top);
    const svg=el('svg',{viewBox:`0 0 640 ${height}`,width:640,height,role:'img','aria-label':`${year}年累計年度損益走勢，最低NT$${min.toLocaleString('zh-TW')}，最高NT$${max.toLocaleString('zh-TW')}，年度結算NT$${last.profit.toLocaleString('zh-TW')}`,class:'meeting-profit-chart','data-min':min,'data-max':max,'data-final-profit':last.profit,'data-axis-min':axis.lower,'data-axis-max':axis.upper});
    svg.append(el('rect',{width:640,height,rx:14,fill:'#17130e'}));
    for(const value of labels){
      const pos=y(value);
      svg.append(el('line',{x1:left,y1:pos,x2:right,y2:pos,stroke:value===0?'#c4ac7b80':'#b699624d',...(value===0?{}:{'stroke-dasharray':'5 7'})}));
      svg.append(el('text',{x:left-12,y:pos,dy:'.35em',fill:'#d8c39c','font-size':20,'text-anchor':'end'},value.toLocaleString('en-US')));
    }
    const coordinates=points.map(point=>`${x(point.week).toFixed(2)},${y(point.profit).toFixed(2)}`).join(' ');
    svg.append(el('polyline',{points:coordinates,fill:'none',stroke:'#d8b778','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'}));
    for(const point of points){const dot=el('circle',{cx:x(point.week),cy:y(point.profit),r:point===last?5:3,fill:point===last?'#ffe0a2':'#d8b778'});dot.append(el('title',{},`${point.week===51?'年度結算':'W'+point.week}：NT$${point.profit.toLocaleString('zh-TW')}`));svg.append(dot);}
    return svg;
  }
  let chartResizeObserver;
  function render({state,closingNoticeWeek,cinemaName,figures,trend,seed,topFive=[],showRanking=true,rankingByWeek=false}){
    chartResizeObserver?.disconnect();
    const section=document.querySelector('#annual-meeting-section'),list=document.querySelector('#annual-meeting-content');section.hidden=false;
    const article=document.createElement('article');article.className='meeting-layout';
    const visual=document.createElement('div');visual.className='meeting-slide';visual.append(renderTrend(trend));
    const content=document.createElement('div');content.className='meeting-content';const h=document.createElement('h3');h.textContent=`${cinemaName}${state.year}年度損益摘要`;
    const money=n=>'NT$'+n.toLocaleString('zh-TW');
    const text=document.createElement('p');text.className='meeting-summary';text.textContent=`年度已入帳收入合計${money(figures.knownIncome)}。年度支出：${figures.expenses===null?'待結算':money(figures.expenses)}。${figures.preTaxProfit==null?'':`稅前淨利：${money(figures.preTaxProfit)}。`}年度損益：${figures.profit===null?(figures.preTaxProfit==null?'待結算':'待所得稅'):money(figures.profit)}。`;
    const ranking=document.createElement('div');ranking.className='meeting-ranking';
    const rankingTitle=rankingByWeek?'年度票房TOP 5週次':'年度票房TOP 5';
    if(showRanking&&topFive.length){const heading=document.createElement('h4');heading.textContent=rankingTitle;const ol=document.createElement('ol');for(const film of topFive){const li=document.createElement('li');li.textContent=film.title;if(rankingByWeek)li.dataset.week=String(film.week);else li.dataset.movieId=film.id;ol.append(li);}ranking.append(heading,ol);}
    if(!ranking.children.length){const heading=document.createElement('h4');heading.textContent=rankingTitle;const p=document.createElement('p');p.textContent=showRanking?'本年度尚無票房紀錄':'本院僅顯示合計票房';ranking.append(heading,p);}
    const response=document.createElement('div');response.className='meeting-response';response.dataset.role=state.role;const speaker=document.createElement('h4');speaker.textContent=state.role==='shareholders'?'股東回應':'董事長回應';const reply=document.createElement('p');
    const selected=selectResponse(root.CinemaAnnualResponses,state,figures,seed,closingNoticeWeek);
    reply.textContent=selected?.text??'⋯';
    if(selected)response.dataset.responseId=selected.id;else reply.setAttribute('aria-label','本年度損益尚無對應回應');
    response.append(speaker,reply);
    content.append(h,text);article.append(content,visual,ranking,response);list.replaceChildren(article);
    let chartHeight=360;
    chartResizeObserver=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(!width||!height)return;
      const nextHeight=640*height/width;
      if(Math.abs(nextHeight-chartHeight)<.1)return;
      chartHeight=nextHeight;visual.replaceChildren(renderTrend(trend,nextHeight));
    });
    chartResizeObserver.observe(visual);
  }
  const api={create,resolve,responseCondition,selectResponse,summary,topFilms,topWeeks,profitAxis,renderTrend,render};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaMeeting=api;
})(globalThis);
