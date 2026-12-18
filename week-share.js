'use strict';
globalThis.CinemaWeekShare=(()=>{
  const gold='#efc283',cream='#f6ebda';
  async function render(data){
    const photo=new Image();
    photo.src=data.src;
    await photo.decode().catch(()=>{});
    const chart=new Image();
    if(data.chart){
      chart.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data.chart);
      await chart.decode().catch(()=>{});
    }
    const chartHeight=chart.naturalWidth?Math.round(644*chart.naturalHeight/chart.naturalWidth):0;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const font=(size,bold=false)=>(bold?'700 ':'')+size+'px sans-serif';
    ctx.font=font(21);
    function wrap(value,width){
      const lines=[];
      let line='';
      for(const char of value){
        if(char==='\n'||ctx.measureText(line+char).width>width){
          lines.push(line);line='';
        }
        if(char!=='\n')line+=char;
      }
      return [...lines,line];
    }
    const films=(data.films.length?data.films:['本週無放映']).map(title=>wrap(title,data.meeting?640:292));
    const noteX=data.meeting?174:156;
    const notes=(data.events.length?data.events:['本週無事件']).flatMap(event=>wrap(event,672-noteX));
    const pairs=[];
    const columns=data.meeting?1:2;
    for(let i=0;i<films.length;i+=columns)pairs.push(films.slice(i,i+columns));
    const height=546+(chartHeight?chartHeight+68:0)+(data.meeting?39:0)+pairs.reduce((h,p)=>h+38*Math.max(...p.map(lines=>lines.length)),0)+notes.length*34+data.rows.length*37;
    canvas.width=1080;canvas.height=Math.ceil(height*1.5);
    ctx.scale(1.5,1.5);
    function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
    function text(label,x,y,size=21,color=cream,bold=false,right=false,width=644){
      ctx.font=font(size,bold);ctx.fillStyle=color;ctx.textAlign=right?'right':'left';
      ctx.fillText(label,x,y,width);
    }
    rect(0,0,720,height+1,'#141317');
    if(photo.naturalWidth)ctx.drawImage(photo,0,photo.naturalHeight*.2,photo.naturalWidth,photo.naturalHeight*.6,0,0,720,216);
    const shade=ctx.createLinearGradient(0,0,720,0);
    shade.addColorStop(0,'#090910f5');shade.addColorStop(1,'#09091033');
    rect(0,0,720,216,shade);
    text('CineMan',38,48,27,gold,true);
    const badge=data.meeting?218:159;
    rect(682-badge,20,badge,42,'#101015de');text(data.period,668,49,23,cream,true,true,badge-28);
    text(data.name,38,130,53,cream,true);
    text('影廳數　'+data.halls+'廳　│　總座位數　'+data.seats+'席',38,182,22);
    let y=263;
    function heading(label){
      text(label,38,y,24,gold,true);rect(56+label.length*24,y-9,626-label.length*24,1,'#68523f');y+=44;
    }
    if(chartHeight){
      heading('年度損益走勢');
      ctx.drawImage(chart,38,y-17,644,chartHeight);
      y+=chartHeight+24;
    }
    heading(data.heading||'本週放映');
    for(const pair of pairs){
      pair.forEach((lines,i)=>{
        const x=38+i*322;
        if(!data.meeting)text('◆',x,y-3,11,gold);
        lines.forEach((line,j)=>text(line,x+(data.meeting?0:23),y+j*38));
      });
      y+=38*Math.max(...pair.map(lines=>lines.length));
    }
    y+=21;heading(data.meeting?'年報':'週報');
    text(data.speaker||'本週事件',38,y,21,gold,true);
    for(const line of notes){text(line,noteX,y);y+=34;}
    y+=15;
    for(const [i,row] of [['項目','收入','支出'],...data.rows].entries()){
      const color=i?cream:gold;
      rect(38,y-30,644,1,i?'#343035':'#68523f');
      text(row[0],38,y,21,color,false,false,290);
      text(row[1],527,y,21,color,false,true,177);
      text(row[2],682,y,21,color,false,true,150);
      y+=37;
    }
    rect(38,y-30,644,1,'#68523f');
    text(data.meeting?'稅前淨利':'營業利益',38,y);text(data.profit,682,y,21,cream,false,true);
    if(data.meeting){y+=39;text("預扣稅金",38,y);text(data.tax,682,y,21,cream,false,true);}
    rect(38,y+20,644,1,gold);
    text('年度損益',38,y+66,25,gold);text(data.annual,682,y+66,34,gold,true,true,470);
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  }

  function init(snapshot){
    const dialog=document.querySelector('#week-share'),preview=dialog.querySelector('img');
    const status=dialog.querySelector('[role=status]'),save=dialog.querySelector('#save-week'),send=dialog.querySelector('#send-week');
    let version=0,url,file;
    dialog.addEventListener('close',()=>{
      version++;
      if(url)URL.revokeObjectURL(url);
      url=file=null;preview.removeAttribute('src');preview.hidden=true;
    });
    document.querySelector('#open-share').addEventListener('click',async()=>{
      const token=++version;
      save.removeAttribute('href');
      save.setAttribute('aria-disabled','true');
      send.disabled=true;
      status.textContent='正在製作分享圖片…';dialog.showModal();
      try{
        const data=snapshot();
        preview.alt=data.meeting?'年度會議、票房排行、年報及年度損益':'本週放映、事件、週報及年度損益';
        const blob=await render(data);
        if(token!==version)return;
        if(!blob)throw Error('PNG');
        file=new File([blob],'CineMan-'+data.name+'-'+data.period+'.png',{type:'image/png'});
        url=URL.createObjectURL(file);preview.src=url;preview.hidden=false;
        preview.parentElement.scrollTop=0;
        save.download=file.name;
        save.href=url;
        save.removeAttribute('aria-disabled');
        send.disabled=false;status.textContent='';
      }catch(error){
        if(token===version)status.textContent='圖片製作失敗，請返回遊戲後重試。';
        console.error(error);
      }
    });
    send.onclick=async()=>{
      const token=version;
      try{
        const payload={files:[file]};
        if(navigator.share&&navigator.canShare?.(payload))await navigator.share(payload);
        else if(navigator.clipboard?.write&&window.ClipboardItem){
          await navigator.clipboard.write([new ClipboardItem({'image/png':file})]);
          if(token===version)status.textContent='已複製圖片，可貼上分享。';
        }else if(token===version)status.textContent='此瀏覽器不支援直接分享，請下載圖片後分享。';
      }catch(error){
        if(token===version&&error.name!=='AbortError')status.textContent='無法分享，請下載圖片後分享。';
      }
    };
  }
  return {init};
})();
