(()=>{
  const {icon,go,dialog}=App;
  const projects=[
    {name:'岚川新材',industry:'电子材料',value:5.36,date:'09.18',risk:'营收低于预算 14.0%',style:'coral',icon:'layers'},
    {name:'启衡装备',industry:'智能装备',value:4.18,date:'09.25',risk:'经营现金流低于预算 22.5%',style:'amber',icon:'box'},
    {name:'澜序能源',industry:'新能源',value:3.32,date:'10.12',risk:'原油上涨，关注运输成本',style:'purple',icon:'bolt'}];
  const signals=[
    {name:'岚川新材三日累计上涨 21.00%',line:'持仓异动 · 三日累计涨跌幅超过 20%',icon:'trend',style:'coral',stamp:'09.14',route:'market',sub:'holdings'},
    {name:'布伦特原油单日上涨 3.80%',line:'商品联动 · 澜序能源运输成本承压',icon:'oil',style:'amber',stamp:'09.14',route:'market',sub:'commodities'},
    {name:'岚川新材即将进入退出审议',line:'节点提醒 · 距 9 月 18 日审议还有 4 天',icon:'calendar',style:'purple',stamp:'09.14',route:'projects',sub:'岚川新材|退出审议'}];
  const dates=[];
  for(let day=new Date('2026-06-12T00:00:00Z');day<=new Date('2026-09-14T00:00:00Z');day.setUTCDate(day.getUTCDate()+1)){
    if(![0,6].includes(day.getUTCDay()))dates.push(day.toISOString().slice(5,10).replace('-','.'));
  }
  const series=(anchors,jitter)=>dates.map((_,i)=>{
    const t=i/(dates.length-1)*(anchors.length-1),a=Math.min(Math.floor(t),anchors.length-2),f=t-a;
    return +(anchors[a]*(1-f)+anchors[a+1]*f+jitter*Math.sin(i*2.47)*Math.sin(Math.PI*i/(dates.length-1))).toFixed(3);
  });
  const portfolio=series([0,.18,-.30,1.2,.8,1.62,1.21,2.52,2.14,2.90,2.52,3.65,3.1,4.1,3.75,4.82],.28);
  const benchmark=series([0,.12,-.42,.55,.37,.81,.30,1.31,.93,1.44,1.25,1.86,1.40,1.94,1.68,2.14],.15);
  function chart(root,period){
    const count={'1周':6,'1月':23,'3月':dates.length}[period],start=dates.length-count;
    const rebase=arr=>arr.slice(start).map(v=>100*((1+v/100)/(1+arr[start]/100)-1));
    const one=rebase(portfolio),two=rebase(benchmark),labels=dates.slice(start);
    const canvas=root.querySelector('.graph'),width=640,h=213,pad={left:44,right:14,top:13,bottom:28},gw=width-pad.left-pad.right,gh=h-pad.top-pad.bottom;
    const min=Math.min(0,...one,...two),max=Math.max(0,...one,...two),step=Math.max(.25,Math.ceil((max-min)/4*4)/4);
    const floor=Math.floor(min/step)*step,ceil=Math.ceil(max/step)*step;
    const x=i=>pad.left+i/(count-1)*gw,y=v=>pad.top+(ceil-v)/(ceil-floor)*gh;
    const pos=(arr)=>arr.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const grid=[];for(let n=floor;n<=ceil+.001;n+=step)grid.push(`<line x1="${pad.left}" x2="${width-pad.right}" y1="${y(n)}" y2="${y(n)}" stroke="#e4eaf2" stroke-dasharray="4 5"/><text x="${pad.left-8}" y="${y(n)+4}" text-anchor="end">${+n.toFixed(2)}%</text>`);
    const tick=Array.from({length:5},(_,k)=>Math.round(k*(count-1)/4));
    canvas.setAttribute('viewBox',`0 0 ${width} ${h}`);canvas.setAttribute('preserveAspectRatio','none');
    canvas.innerHTML=`<title>${period}组合收益与模拟基准</title><defs><linearGradient id="under" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#5593ff" stop-opacity=".26"/><stop offset="1" stop-color="#5593ff" stop-opacity=".015"/></linearGradient></defs><g fill="#65768f" font-family="Segoe UI,sans-serif" font-size="12">${grid.join('')}${tick.map(i=>`<text x="${x(i)}" y="${h-5}" text-anchor="${i===0?'start':i===count-1?'end':'middle'}">${labels[i]}</text>`).join('')}</g><polygon points="${pad.left},${h-pad.bottom} ${pos(one)} ${width-pad.right},${h-pad.bottom}" fill="url(#under)"/><polyline points="${pos(two)}" fill="none" stroke="#90a2bc" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/><polyline points="${pos(one)}" fill="none" stroke="#396feb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x(count-1)}" cy="${y(one.at(-1))}" r="4" fill="#396feb" stroke="white" stroke-width="2"/>`;
    root.querySelectorAll('[data-period]').forEach(b=>{b.classList.toggle('on',b.dataset.period===period);b.setAttribute('aria-pressed',String(b.dataset.period===period));});
    const tip=root.querySelector('.graphtip');tip.hidden=true;
    canvas.onpointermove=e=>{const rect=canvas.getBoundingClientRect(),i=Math.max(0,Math.min(count-1,Math.round(((e.clientX-rect.left)/rect.width*width-pad.left)/gw*(count-1))));tip.textContent=`${labels[i]}　组合 ${one[i].toFixed(2)}%　基准 ${two[i].toFixed(2)}%`;tip.hidden=false;};canvas.onpointerleave=()=>tip.hidden=true;
    root.querySelector('.chartnote').textContent=`${labels[0]} 至 ${labels.at(-1)}　组合 ${one.at(-1).toFixed(2)}%　/　参考基准 ${two.at(-1).toFixed(2)}%`;
  }
  function mini(values,color){
    const data=values.slice(-20),a=Math.min(...data),b=Math.max(...data);
    const points=data.map((v,i)=>`${i*78/(data.length-1)},${24-(v-a)/(b-a||1)*20}`).join(' ');
    return `<svg aria-hidden="true" class="mini" viewBox="0 0 80 28"><polygon points="0,28 ${points} 78,28" fill="${color}" opacity=".08"/><polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  }
  window.modules.home=root=>{
    const total=projects.reduce((sum,p)=>sum+p.value,0).toFixed(2),widgets=[
      ['组合市值',total,'亿元','3 个重点项目合计','briefcase','#3767ce','#edf2ff',mini(portfolio,'#6596ed'),'valuation'],
      ['组合累计收益','+4.82','%','近 3 月表现','trend','#208673','#e6f6f0',mini(portfolio,'#3b9f8d'),'performance'],
      ['重点监测信号',String(signals.length),'条','市场异动及项目节点','activity','#bf7830','#fff2e2','','signals'],
      ['本月退出审议','2','项','最近节点　09.18','calendar','#7f60b7','#f1edfb','','schedule']
    ];
    root.innerHTML=`<div class="dash"><div class="herohead"><div><h1>投研工作台</h1><p class="time">${icon('calendar')}2026 年 9 月 14 日，星期一</p></div><button class="btn primary" data-act="draft">${icon('file')} 生成投研简报</button></div>
    <div class="kpis">${widgets.map(([title,num,unit,note,ic,ink,tint,spark,act])=>`<button class="panel kpi" style="--ink:${ink};--tint:${tint}" data-act="${act}"><div class="kpi-label"><span class="kpi-symbol">${icon(ic)}</span>${title}</div><div class="kpi-value">${num}<small>${unit}</small></div><div class="kpi-foot">${note}</div>${spark}</button>`).join('')}</div>
    <div class="dash-row"><section class="panel"><div class="panel-head"><div><h2>组合收益走势</h2></div><div class="period" aria-label="图表区间">${['1周','1月','3月'].map(p=>`<button data-period="${p}">${p}</button>`).join('')}</div></div><div class="legend"><span><i></i>投资组合</span><span><i class="bench"></i>参考基准</span></div><div class="graphwrap"><svg class="graph" role="img" aria-label="投资组合和参考基准区间累计收益率"></svg><div class="graphtip" hidden></div></div><p class="chartnote"></p></section>
    <section class="panel"><div class="panel-head"><h2>重点监测信号</h2><button class="linkbtn" data-act="signals">查看详情</button></div><div class="risklist">${signals.map((s,i)=>`<button class="riskrow" data-signal="${i}"><span class="riskglyph ${s.style}">${icon(s.icon)}</span><span class="risktext"><b>${s.name}</b><small>${s.line}</small></span><span class="riskstamp">${s.stamp}</span></button>`).join('')}</div></section></div>
    <section class="panel projectpanel"><div class="panel-head"><h2>重点项目</h2><button class="linkbtn" data-act="projects">进入项目研究</button></div><div class="table-wrap"><table><thead><tr><th>项目名称</th><th>所属行业</th><th>持仓市值（亿元）</th><th>跟踪事项</th><th>退出审议日</th></tr></thead><tbody>${projects.map((p,i)=>`<tr><td><button class="projectlink" data-project="${i}"><span class="projecticon">${icon(p.icon)}</span>${p.name}</button></td><td>${p.industry}</td><td class="num">${p.value.toFixed(2)}</td><td><span class="pill ${p.style}">${p.risk}</span></td><td class="num">2026.${p.date}</td></tr>`).join('')}</tbody></table></div></section></div>`;
    chart(root,'3月');
    root.onclick=e=>{
      const el=e.target.closest('button');if(!el)return;
      if(el.dataset.period)return chart(root,el.dataset.period);
      if(el.dataset.project!==undefined)return go('projects',projects[el.dataset.project].name);
      if(el.dataset.signal!==undefined){const s=signals[el.dataset.signal];return go(s.route,s.sub);}
      switch(el.dataset.act){
        case 'draft':return go('library','draft');case 'projects':return go('projects');
        case 'valuation':return dialog('组合市值构成',`<p>截至 2026 年 9 月 14 日，三笔示例持仓的市值合计 ${total} 亿元。</p><table><thead><tr><th>项目</th><th>市值（亿元）</th><th>组合权重</th></tr></thead><tbody>${projects.map(p=>`<tr><td>${p.name}</td><td>${p.value.toFixed(2)}</td><td>${(p.value/total*100).toFixed(1)}%</td></tr>`).join('')}</tbody></table>`);
        case 'performance':return dialog('组合收益口径','<p>演示组合以 6 月 12 日为基期，截至 9 月 14 日累计收益为 +4.82%，模拟参考基准为 +2.14%，相差 2.68 个百分点。</p><p class="muted">区间收益 = 期末净值 ÷ 区间起始净值 − 1。切换图表区间可查看相应期间的收益。</p>');
        case 'schedule':case 'signals':{
          const schedule=el.dataset.act==='schedule';
          const items=schedule?projects.filter(p=>p.date.startsWith('09')).map(p=>[p.name+'退出审议','2026.'+p.date+' · '+p.risk,'projects',p.name+'|退出审议']):signals.map(s=>[s.name,s.line,s.route,s.sub]);
          dialog(schedule?'本月退出审议':'监测信号明细',items.map(([title,note],i)=>`<div class="taskdetail"><strong>${title}</strong><p>${note}</p><button class="btn" data-inspect="${i}">查看${schedule?'审议材料':'触发依据'}</button></div>`).join(''));document.querySelectorAll('[data-inspect]').forEach(button=>button.onclick=()=>{const row=items[button.dataset.inspect];go(row[2],row[3]);});break;
        }
      }
    };
  };
})();
