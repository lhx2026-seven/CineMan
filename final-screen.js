'use strict';
(function(root){
  const YEARS=[2022,2023,2024,2025,2026];
  function responseID(profits){
    if(!Number.isSafeInteger(profits[2026]))throw Error('2026年度尚未結算');
    if(profits[2026]>=0)return 'fin03';
    return YEARS.every(y=>Number.isSafeInteger(profits[y])&&profits[y]<0)?'fin01':'fin02';
  }
  function summary({cinema,states,boxOffice,database,secondRun=false}){
    const profits={},years=YEARS.map(year=>{
      const receipts=(boxOffice?.receipts||[]).filter(r=>(r.accountingYear??(2022+Math.floor((r.earnedAt-1)/50)))===year);
      const retained=states.eventState?.annualProfits?.[year];
      const profit=Number.isSafeInteger(retained)?retained:receipts.length===50?root.CinemaFinancialTotals.annualTrend(year,states).points.at(-1).profit:null;
      profits[year]=profit;
      return{year,profit,gross:receipts.length?receipts.reduce((n,r)=>n+r.total,0):null};
    });
    const receipts=(boxOffice?.receipts||[]).filter(r=>r.earnedAt>=1&&r.earnedAt<=250);
    const titles=new Map(database.movies.map(m=>[m.id,m.title])),totals=new Map();
    for(const r of receipts)for(const f of r.films)totals.set(f.id,(totals.get(f.id)||0)+f.gross);
    const ranking=secondRun?receipts.filter(r=>r.total>0).sort((a,b)=>b.total-a.total||a.earnedAt-b.earnedAt).slice(0,5).map(r=>({title:`${2022+Math.floor((r.earnedAt-1)/50)} W${(r.earnedAt-1)%50+1}`,gross:r.total})):Array.from(totals,([id,gross])=>({id,title:titles.get(id)||id,gross})).filter(f=>f.gross>0).sort((a,b)=>b.gross-a.gross||a.id.localeCompare(b.id)).slice(0,5);
    return{cinema,years,complete:receipts.length===250,responseID:responseID(profits),profit:years.every(y=>y.profit!==null)?years.reduce((n,y)=>n+y.profit,0):null,gross:receipts.length?receipts.reduce((n,r)=>n+r.total,0):null,ranking,secondRun};
  }
  const money=n=>n===null?'未留存':'NT$ '+n.toLocaleString('zh-TW');
  function wrap(ctx,text,x,y,width,lineHeight){let line='';for(const char of text){if(ctx.measureText(line+char).width>width&&line){ctx.fillText(line,x,y);y+=lineHeight;line=char;}else line+=char;}if(line)ctx.fillText(line,x,y);return y+lineHeight;}
  function slide(model,index){
    const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
    const c=canvas.getContext('2d'),accent=model.cinema.color||'#31536b',reply=root.CinemaFinalResponses[model.responseID].text;
    const g=c.createLinearGradient(0,0,1600,900);g.addColorStop(0,'#101116');g.addColorStop(1,accent);c.fillStyle=g;c.fillRect(0,0,1600,900);
    c.fillStyle='#0007';c.fillRect(0,0,1600,900);c.strokeStyle=accent;c.lineWidth=3;c.strokeRect(38,38,1524,824);
    c.fillStyle='#ffffffa0';c.font='22px sans-serif';c.fillText('C I N E M A N    /    2 0 2 2 — 2 0 2 6',85,103);c.fillText(`${index+1} / 4`,1430,103);
    c.fillStyle='#fff';c.font='bold 58px sans-serif';
    const heading=['五年，一座電影院。','走過的每一年','那些照亮銀幕的時刻','散場之後，電影仍在。'][index];c.fillText(heading,85,200);
    if(index===0){
      c.font='bold 110px sans-serif';c.fillText(model.cinema.name,85,365);c.font='30px sans-serif';c.fillStyle='#ffffffbf';c.fillText('五年經營紀念',90,428);
      [['五年累計稅後損益',money(model.profit)],[model.complete?'五年累計票房（拆帳前）':'已留存票房（拆帳前）',money(model.gross)]].forEach(([label,value],i)=>{c.font='26px sans-serif';c.fillStyle='#ffffffa0';c.fillText(label,90,560+i*130);c.font='bold 50px sans-serif';c.fillStyle='#fff';c.fillText(value,90,625+i*130);});
    }else if(index===1){
      const known=model.years.filter(y=>y.profit!==null),max=Math.max(1,...known.map(y=>Math.abs(y.profit))),zero=495,amplitude=165;
      c.strokeStyle='#ffffff45';c.lineWidth=1;c.beginPath();c.moveTo(110,zero);c.lineTo(1490,zero);c.stroke();
      c.font='21px sans-serif';c.fillStyle='#ffffffa0';c.fillText('年度稅後損益 / NT$',90,265);
      c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();let connected=false;
      model.years.forEach((v,i)=>{const x=180+i*310;if(v.profit===null){connected=false;return;}const y=zero-v.profit/max*amplitude;connected?c.lineTo(x,y):c.moveTo(x,y);connected=true;});c.stroke();
      model.years.forEach((v,i)=>{const x=180+i*310;c.fillStyle='#fff';c.font='bold 30px sans-serif';c.textAlign='center';c.fillText(String(v.year),x,750);c.font='22px sans-serif';c.fillText(money(v.profit),x,795);if(v.profit!==null){c.beginPath();c.arc(x,zero-v.profit/max*amplitude,7,0,Math.PI*2);c.fill();}});c.textAlign='left';
    }else if(index===2){
      c.font='24px sans-serif';c.fillStyle='#ffffffb0';c.fillText((model.complete?'五年':'已留存紀錄 · ')+(model.secondRun?'票房最高的五週（拆帳前）':'電影票房 TOP 5（拆帳前）'),90,265);
      if(!model.ranking.length){c.font='32px sans-serif';c.fillText('尚無票房紀錄',90,390);}
      model.ranking.forEach((film,i)=>{const y=355+i*88;c.fillStyle='#ffffff80';c.font='26px sans-serif';c.fillText(String(i+1).padStart(2,'0'),90,y);c.fillStyle='#fff';c.font='bold 32px sans-serif';c.fillText(film.title,165,y,990);c.font='24px sans-serif';c.textAlign='right';c.fillText(money(film.gross),1480,y);c.textAlign='left';c.strokeStyle='#ffffff25';c.beginPath();c.moveTo(90,y+25);c.lineTo(1480,y+25);c.stroke();});
    }else{c.font='38px sans-serif';c.fillStyle='#fff';wrap(c,reply,95,355,1370,70);c.font='28px sans-serif';c.fillStyle='#ffffffa0';c.fillText(`${model.cinema.name} · 謝謝每一位走進戲院的觀眾`,95,760);}
    c.fillStyle='#ffffff80';c.font='18px sans-serif';c.fillText('CineMan｜電影院營業中',85,842);
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',heading);return canvas;
  }
  let active=null;
  function setupFilm(dialog,cinema,playFilm){
    const video=dialog.querySelector('#final-film video'),still=dialog.querySelector('#final-film img');
    const replay=dialog.querySelector('#final-replay'),status=dialog.querySelector('#final-film-status');
    const source=cinema.slug && 'assets/endings/'+cinema.slug+'.mp4';
    video.pause();
    video.onerror=null;
    video.removeAttribute('src');
    video.load();
    video.hidden=false;
    still.hidden=true;
    if(cinema.exterior)still.src=video.poster='assets/cinemas/landscape/'+cinema.exterior;
    video.setAttribute('aria-label',cinema.name+'謝幕影片');
    replay.hidden=!source;
    status.textContent='';
    function failed(){
      video.hidden=true;
      still.hidden=false;
      status.textContent='影片無法播放。可按「再看一眼」重試，或按「點點滴滴」查看五年紀念。';
    }
    async function play(){
      status.textContent='';
      video.hidden=false;
      still.hidden=true;
      if(!video.hasAttribute('src')||video.error)video.src=source;
      video.currentTime=0;
      video.muted=false;
      try{await video.play();}
      catch(error){
        if(error.name==='AbortError'||dialog.querySelector('#final-ending').hidden)return;
        if(error.name!=='NotAllowedError')return failed();
        video.muted=true;
        try{await video.play();}
        catch(error){
          if(!['NotAllowedError','AbortError'].includes(error.name))failed();
        }
      }
    }
    video.onerror=()=>{if(video.hasAttribute('src'))failed();};
    replay.onclick=play;
    dialog.oncancel=e=>{e.preventDefault();video.pause();};
    dialog.querySelector('#final-open-report').focus({preventScroll:true});
    dialog.scrollTop=0;
    if(source&&playFilm&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
  }
  async function show(model,{playFilm=false}={}){
    const dialog=document.querySelector('#final-screen');if(active===model)return;active=model;
    const reply=root.CinemaFinalResponses[model.responseID].text;
    dialog.dataset.responseId=model.responseID;dialog.querySelector('#final-cinema').textContent=model.cinema.name;
    dialog.querySelector('#final-response').textContent=reply;
    const ending=dialog.querySelector('#final-ending'),report=dialog.querySelector('#final-report');ending.hidden=false;report.hidden=true;
    const label=dialog.querySelector('#final-slide-label'),holder=dialog.querySelector('#final-slide');let index=0;
    await document.fonts.ready;
    const slides=Array.from({length:4},(_,i)=>slide(model,i));
    const describe=dialog.querySelector('#final-report-data');describe.textContent=`${model.cinema.name}，五年累計稅後損益：${money(model.profit)}。五年票房：${money(model.gross)}。`+model.years.map(y=>`${y.year}年稅後損益：${money(y.profit)}`).join('。')+'。'+model.ranking.map((r,i)=>`第${i+1}名：《${r.title}》，${money(r.gross)}`).join('。');
    function render(){holder.replaceChildren(slides[index]);label.textContent=`${index+1} / 4`;dialog.querySelector('#final-prev').disabled=index===0;dialog.querySelector('#final-next').disabled=index===3;}
    dialog.querySelector('#final-open-report').onclick=()=>{dialog.querySelector('#final-film video').pause();ending.hidden=true;report.hidden=false;render();dialog.querySelector('#final-report-title').focus();dialog.scrollTop=0;};
    dialog.querySelector('#final-back').onclick=()=>{report.hidden=true;ending.hidden=false;dialog.querySelector('#final-open-report').focus();dialog.scrollTop=0;};
    dialog.querySelector('#final-prev').onclick=()=>{if(index>0)index--;render();};dialog.querySelector('#final-next').onclick=()=>{if(index<3)index++;render();};
    async function download(all){
      const status=dialog.querySelector('#final-export-status'),buttons=[...dialog.querySelectorAll('[data-final-export]')];buttons.forEach(b=>b.disabled=true);status.textContent='正在製作紀念圖…';
      try{const canvas=all?document.createElement('canvas'):slides[index];if(all){canvas.width=1600;canvas.height=3600;const c=canvas.getContext('2d');slides.forEach((s,i)=>c.drawImage(s,0,i*900));}
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('無法產生圖片');
        const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`CineMan-${model.cinema.name}-2022-2026-${all?'紀念簡報':`第${index+1}頁`}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='紀念圖已準備下載。';
      }catch{status.textContent='下載未完成，請重試。';}finally{buttons.forEach(b=>b.disabled=false);}
    }
    dialog.querySelector('#final-export-page').onclick=()=>download(false);dialog.querySelector('#final-export-all').onclick=()=>download(true);
    if(!dialog.open)dialog.showModal();
    setupFilm(dialog,model.cinema,playFilm);
    window.dispatchEvent(new Event('cineman-final'));
  }
  const api={responseID,summary,slide,show};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CinemaFinal=api;
})(globalThis);
