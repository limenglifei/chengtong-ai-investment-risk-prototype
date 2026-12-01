(() => {
  "use strict";
  window.modules ||= {};
  const asOf = "2026-09-14";
  const projects = [
    {name:"岚川新材", code:"LC", sector:"电子材料", start:"2012-05-16", exit:"2026-09-18", tag:"营收偏离", person:"许某", parent:"岚川产业控股", middle:"栖原实业", related:"栖原贸易", exposure:"出口收入占比 38%", review:"海外订单递延与产品结构变化", amounts:[[10,8.6],[1,0.96],[0.7,0.68]], history:[[7.2,0.85,1.65],[7.8,0.9,1.68],[7.4,0.87,1.72]], eps:[1.24,1.28,1.2,1.14], target:[21,22,20,18.5], agency:"禾原研究", risk:"关联采购合同纠纷", riskType:"法律诉讼", riskNote:"一宗合同争议处于立案阶段，需核对涉案采购范围及履约安排。", overlap:"客户", peerNames:["青弦材料","层峰电子","春屿新材"]},
    {name:"启衡装备", code:"QH", sector:"智能装备", start:"2010-08-23", exit:"2026-09-25", tag:"现金流偏离", person:"孟某", parent:"启衡发展", middle:"禾山制造", related:"禾山机电", exposure:"在手设备订单交付周期 6 个月", review:"设备验收与应收账款回款进度", amounts:[[6.4,6.3],[0.8,0.78],[0.8,0.62]], history:[[8.2,0.86,1.61],[8.6,0.88,1.63],[8.0,0.82,1.7]], eps:[0.95,0.98,0.98,0.93], target:[14.6,15.2,15.2,14.1], agency:"棠序研究", risk:"验收资料留存整改", riskType:"行政处罚", riskNote:"示例信息涉及生产管理记录整改，需复核整改回执及对交付节奏的影响。", overlap:"供应商", peerNames:["东简工业","衍恒机械","北樾装备"]},
    {name:"澜序能源", code:"LX", sector:"新能源", start:"2014-03-11", exit:"2026-10-12", tag:"常规跟踪", person:"余某", parent:"澜序投资", middle:"镜野能源", related:"镜野技术", exposure:"三座示例并网电站", review:"新增装机投产与利用小时兑现", amounts:[[7.2,7.4],[1.1,1.12],[0.9,0.91]], history:[[11.2,0.64,1.84],[11.8,0.65,1.82],[12.5,0.66,1.8]], eps:[1.03,1.05,1.07,1.07], target:[16.2,16.6,17,17], agency:"青堤研究", risk:"暂无重大负面样本", riskType:"常规核查", riskNote:"本样本窗口未收录负面事件，需在正式研判时补充完整信源。", overlap:"", peerNames:["宁岫电力","风桥清能","青洲电投"]}
  ];
  const reportRows = [
    ["R-101","电子","电子材料订单兑现与盈利弹性","2026-09-12","禾原研究","谨慎","海外客户延期提货，短期确认收入承压。","新产品认证仍有望支撑下一阶段毛利率。","分歧取决于四季度追加订单的时间。"],
    ["R-102","电子","封装材料国产化进度跟踪","2026-09-08","青堤研究","看多","新增验证客户带动样品需求。","批量订单仍依赖验证周期。","应追踪样品转入量产的项目数。"],
    ["R-103","计算机","企业软件支出结构跟踪","2026-09-10","棠序研究","中性","企业软件预算向数据治理迁移。","订阅订单增长快于一次性项目。","回款与合同负债需交叉验证。"],
    ["R-104","医药生物","创新药研发与授权里程碑","2026-09-09","青堤研究","中性","授权首付款影响当期收入。","临床读出决定后续里程碑兑现。","研发费用率宜结合权益结构比较。"],
    ["R-105","新能源","风光项目投产与利用小时","2026-09-11","青堤研究","看多","新项目并网改善发电规模。","利用小时存在地区分化。","应结合结算电价验证收益弹性。"],
    ["R-106","电力设备","装备交付与现金回收周期","2026-09-13","棠序研究","谨慎","验收时间延长制约现金转换。","已发货设备仍待完成客户验收。","回款改善需要验收与付款双重验证。"],
    ["R-107","宏观经济","信用扩张与生产端修复","2026-09-10","禾原研究","中性","融资需求仍存在结构差异。","生产端景气高于终端需求。","应持续验证私人部门信用扩张。"],
    ["R-108","大宗商品","原油价格变动与成本传导","2026-09-08","棠序研究","谨慎","供给扰动影响原油短期报价。","下游企业成本传导存在时滞。","库存期限与议价能力决定利润敏感性。"],
    ["R-109","外汇研究","出口企业收汇敞口跟踪","2026-09-07","青堤研究","中性","收汇与购汇节奏影响净敞口。","自然对冲比例随订单结构而变。","汇率敏感性应结合套保到期结构。"],
    ["R-110","电力设备","在手订单与设备更新节奏","2026-08-28","禾原研究","看多","新增设备订单改善需求能见度。","交付节奏受客户资本开支约束。","验收速度将影响收入确认。"],
    ["R-111","新能源","电价与项目收益敏感性","2026-08-26","禾原研究","谨慎","新增供给可能稀释局部利用小时。","市场化电价增加收入波动。","情景分析应考虑电价与小时数共同变化。"]
  ];
  const reports = reportRows.map(([id,sector,title,date,agency,view,...summary])=>({id,sector,title,date,agency,view,summary})).sort((a,b)=>b.date.localeCompare(a.date));
  const tabs = ["主体背调","财务对标","研报与预测","退出审议"];
  const currency = p => ({LC:"元",QH:"港元",LX:"美元"}[p.code]);
  const kpis = ["营业收入","净利润","经营性现金流"];
  const pct = n => (n>0?"+":"")+n.toFixed(1)+"%";
  const num = n => Number(n.toFixed(2)).toString();
  const days = p => Math.round((Date.parse(p.exit)-Date.parse(asOf))/86400000);
  const gap = pair => 100*(pair[1]/pair[0]-1);
  const roe = r => r[0]*r[1]*r[2];
  const lookup = (key, fallback) => {try{return JSON.parse(localStorage.getItem("zhiyan.research."+key))??fallback}catch{return fallback}};
  const persist = (key,value) => {try{localStorage.setItem("zhiyan.research."+key,JSON.stringify(value));return true}catch{App.toast("浏览器存储不可用，可下载保留文本");return false}};
  const h = s => App.esc(String(s));
  const tag = (s,color="")=>`<span class="rx-tag ${color}">${h(s)}</span>`;
  const btn = (s,action,value="",primary=false)=>`<button type="button" class="btn ${primary?"primary":""}" data-rx="${action}" data-value="${h(value)}">${h(s)}</button>`;
  const table = (headers,rows) => `<div class="table-wrap"><table class="rx-table"><thead><tr>${headers.map(s=>`<th>${h(s)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const panel = (title,sub,body,action="")=>`<section class="panel rx-panel"><div class="panel-head rx-head"><div><h2>${h(title)}</h2>${sub?`<p class="muted">${h(sub)}</p>`:""}</div>${action}</div>${body}</section>`;
  const head = (title,desc,action="")=>`<header class="rx-page-head"><div><h1>${h(title)}</h1><p class="muted">${h(desc)}</p></div>${action}</header>`;
  const tabbar = (list,current,action)=>`<div class="tabs rx-tabs" role="group" aria-label="选择视图">${list.map(s=>`<button type="button" class="${s===current?"active":""}" aria-pressed="${s===current}" data-rx="${action}" data-value="${h(s)}">${h(s)}</button>`).join("")}</div>`;
  const sel = (name, list, active, label) => `<label class="rx-select">${h(label)}<select class="field" data-change="${name}">${list.map(s=>`<option${s===active?" selected":""}>${h(s)}</option>`).join("")}</select></label>`;
  const relatedReports = p => reports.filter(r=>r.sector===({"LC":"电子","QH":"电力设备","LX":"新能源"}[p.code]));
  const alertCount = p => p.amounts.filter(x=>Math.abs(gap(x))>10).length;
  function ledger(root) {
    const rows=projects.map((p,i)=>[ `<button class="rx-name" data-rx="project" data-value="${p.name}"><span class="rx-symbol rx-s${i}">${p.code}</span>${p.name}</button>`, p.sector,tag(p.tag,i<2?"warn":"teal"),p.exit,`<strong>${days(p)}</strong> 天`,btn("查看研究","project",p.name)]);
    root.innerHTML=`<div class="rx">${head("项目研究","查看持仓主体、预算执行和卖方预期，准备退出审议材料。")}${panel("在研项目","截至 2026-09-14 · 虚构项目样本",table(["项目名称","所属行业","重点关注","审议日期","距审议","操作"],rows))}${panel("近期审议安排","按审议日排序",`<div class="rx-schedule">${projects.map(p=>`<button class="rx-slot" data-rx="review" data-value="${p.name}"><time>${p.exit.slice(5).replace("-",".")}</time><strong>${p.name}</strong><span>${p.review}</span></button>`).join("")}</div>`)}</div>`;
    root.querySelector(".rx").insertAdjacentHTML("beforeend",panel("投后重大事项播报","最近三个月的主体风险线索 · 示例播报",table(["入库时间","关联项目","事件","类别","操作"],projects.slice(0,2).map((p,i)=>[["09-11 15:20","09-08 10:35"][i],p.name,p.risk,tag(p.riskType,"warn"),btn("查看风险依据","project",p.name)]))));
    root.onclick=e=>{const b=e.target.closest("[data-rx]");if(b)App.go("projects",b.dataset.value+(b.dataset.rx==="review"?"|退出审议":""))};
    root.onchange=null;
  }
  function background(p) {
    const path=[p.name,p.parent,p.middle,p.person+"（最终受益人）"];
    const weights=["62%","70%","80%"];
    const graph=`<div class="rx-graph">${path.map((n,i)=>`${i?`<span class="rx-link"><small>${weights[i-1]}</small><i></i></span>`:""}<div class="rx-node"><small>${["研究主体","直接股东","间接控股","自然人"][i]}</small><strong>${n}</strong></div>`).join("")}</div><p class="rx-note">沿示例控制链反向穿透三层。此路径对应间接持股 34.72%。</p>`;
    const keys=["成立日期","控股股东","历史股权变动","经营特征"];
    const vals=[p.start,p.parent,"2024-06 · 控股股东由 58% 增持至 62%",p.exposure];
    const trans=["澄浦","珩峰","临津","枫临","序辰"];
    const evidence=table(["排名","前五大客户","前五大供应商","与关联方重合"],trans.map((x,i)=>[String(i+1),p.overlap==="客户"&&i===1?p.related:x+"实业",p.overlap==="供应商"&&i===1?p.related:trans[4-i]+"工业",p.overlap&&i===1?tag(p.overlap+"重合","warn"):"—"]));
    const side=p.overlap?`<p class="rx-note">关联依据：${p.middle}持有${p.related} 51% 股权，已与交易对手按主体标识比对。</p>`:"";
    return panel("主体档案","工商样本快照 · 2026-09-14",`<div class="rx-facts">${keys.map((s,i)=>`<div><small>${s}</small><strong>${vals[i]}</strong></div>`).join("")}</div>`)+panel("股权与最终受益人","持股比例为上一节点被下一节点持有的比例",graph)+panel("交易对手关联核查","前五大客户及供应商 · 2025 年报样本",evidence+side)+panel("近三个月风险扫描","2026-06-15 至 2026-09-14 · 主体与实际控制人",table(["监测对象","类别","样本记录","跟踪状态"],[[p.name,tag(p.riskType,p.overlap?"warn":"teal"),p.risk,p.overlap?"跟踪中":"样本无记录"],[p.person,"行政处罚 / 涉诉 / 失信执行","本窗口无收录记录","待持续核验"]])+`<p class="rx-note">${p.riskNote}</p>`);
  }
  const peers = (p,year) => p.peerNames.map((name,i)=>({name,row:p.history[year].map((x,j)=>x*[[0.84,1.05,0.96],[1.12,0.98,1.06],[0.92,1.03,1.01]][i][j])}));
  function statement(p){
    const rev={LC:[10.2,11.5,13.1],QH:[8.1,8.6,9.4],LX:[8.7,9.1,9.9]}[p.code];
    const rows=p.history.map(([margin,turn,leverage],i)=>[String(2023+i),rev[i].toFixed(2),(rev[i]*margin/100).toFixed(3),(rev[i]/turn).toFixed(3),(rev[i]/turn/leverage).toFixed(3)]);
    App.dialog(p.name+" · 历史财报取数",`<div class="rx rx-reader"><p>投资管理系统财报样本 · 截至 2026-09-14。已按主体、会计年度和人民币口径对齐，下表单位均为亿元。</p>${table(["会计年度","营业收入","归母净利润","平均资产","平均归母权益"],rows)}<p>取数映射使用损益表中的收入与归母净利润、资产负债表期初期末均值。商业财报接口在公开演示中使用固定快照。</p></div>`);
  }
  function finance(p,year=2) {
    const hist=p.history,selected=hist[year],pr=peers(p,year),percentile=Math.round(100*pr.filter(x=>roe(x.row)<=roe(selected)).length/pr.length);
    const formatRow=({name,row})=>[name,row[0].toFixed(2)+"%",row[1].toFixed(2),row[2].toFixed(2),"<strong>"+roe(row).toFixed(2)+"%</strong>"];
    const comp=table(["公司","销售净利率","总资产周转率（次）","权益乘数（倍）","ROE"],[{name:p.name,row:selected},...pr].map(formatRow));
    // Sequential substitution in margin, turnover, leverage order reconciles to the ROE change.
    const prev=hist[1],cur=hist[2],effects=[(cur[0]-prev[0])*prev[1]*prev[2],cur[0]*(cur[1]-prev[1])*prev[2],cur[0]*cur[1]*(cur[2]-prev[2])];
    return panel("预算执行","2026 年 1–8 月累计实绩与同期投前预算 · 单位：亿元人民币",table(["核心 KPI","同期预算","实际完成","偏离度","监测结果"],p.amounts.map((pair,i)=>[kpis[i],num(pair[0]),num(pair[1]),`<b class="${Math.abs(gap(pair))>10?"rx-danger":""}">${pct(gap(pair))}</b>`,Math.abs(gap(pair))>10?tag("超过 10%","warn"):tag("区间内","teal")]))+`<p class="rx-note">偏离度 =（实际 − 预算）÷ 预算；绝对值超过 10% 触发提醒。</p>`)+
      panel("杜邦分析","2023–2025 年度财报示例 · ROE = 净利率 × 周转率 × 权益乘数",table(["年度","归母净利率","总资产周转率（次）","权益乘数（倍）","ROE"],hist.map((row,i)=>formatRow({name:String(2023+i),row})))+`<p class="rx-note">2025 年较 2024 年 ROE 变动 ${num(roe(cur)-roe(prev))} 个百分点。按顺序替代法，净利率、周转率和杠杆分别贡献 ${effects.map(n=>num(n)).join("、")} 个百分点。</p>`,btn("查看财报取数","statement"))+
      panel("同业分位","同一年度、同一行业的三家虚构可比公司",comp+`<p class="rx-note">${p.name} 的 ROE 高于或等于 ${pr.filter(x=>roe(x.row)<=roe(selected)).length} 家可比企业，样本百分位 P${percentile}。展示值四舍五入。</p>`,sel("year",["2023","2024","2025"],String(2023+year),"财报年度"));
  }
  function trend(p,values,unit,label) {
    const lo=Math.min(...values)*.98,hi=Math.max(...values)*1.02;
    const x=i=>38+i*80,y=v=>86-54*(v-lo)/(hi-lo);
    const dates=["06.16","07.16","08.17","09.11"];
    return `<svg class="rx-chart" viewBox="0 0 320 120" role="img" aria-label="${h(label+"："+values.join("、")+unit)}"><path d="M26 40 H298 M26 64 H298 M26 88 H298" fill="none" stroke="#e7ecf2"/><polyline points="${values.map((v,i)=>x(i)+","+y(v)).join(" ")}" fill="none" stroke="#3869b9" stroke-width="3"/>${values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="white" stroke="#3869b9" stroke-width="2"/><text x="${x(i)}" y="${y(v)-9}" text-anchor="middle">${num(v)}</text><text x="${x(i)}" y="111" text-anchor="middle">${dates[i]}</text>`).join("")}</svg>`;
  }
  function forecasts(p) {
    const change=(arr,i)=>i?pct(100*(arr[i]/arr[i-1]-1)):"基期";
    const down=p.eps.filter((x,i)=>i&&x<p.eps[i-1]).length,up=p.eps.filter((x,i)=>i&&x>p.eps[i-1]).length;
    const rs=relatedReports(p), reasons=p.code==="LX"?["并网进度","发电量增加","利用小时改善","盈利预期持平"]:["解禁后首次覆盖","订单能见度改善",p.code==="QH"?"维持前值":"确认收入递延",p.review];
    const ratings=p.code==="LX"?["中性","增持","增持","增持"]:["中性","增持","增持","中性"];
    return `<div class="grid2">${panel("EPS 调整轨迹",`${p.agency} · 2026E（${currency(p)}/股）· 上调 ${up} 次，下调 ${down} 次`,trend(p,p.eps,currency(p),"EPS"))}${panel("目标价调整轨迹",`${p.agency} · ${currency(p)}/股 · 最近评级「${ratings[3]}」`,trend(p,p.target,currency(p),"目标价"))}</div>`+
      panel("解禁后卖方调整记录","解禁日 2026-06-15 · 最近三个月样本",table(["记录日期","研究机构","EPS 调整幅度","目标价及变动幅度","评级","调整理由"],["06-16","07-16","08-17","09-11"].map((d,i)=>["2026-"+d,p.agency,change(p.eps,i),num(p.target[i])+" "+currency(p)+" / "+change(p.target,i),tag(ratings[i],i&&p.target[i]<p.target[i-1]?"warn":""),reasons[i]])))+
      panel("多空观点对读","当前行业研究样本 · 点击研报查看三句话逻辑",`<div class="rx-stance">${rs.map(r=>`<article>${tag(r.view,r.view==="谨慎"?"warn":"teal")}<h3>${r.title}</h3><p>${r.summary[0]}${r.summary[1]}</p>${btn("查看 "+r.id,"read",r.id)}</article>`).join("")}</div>`);
  }
  function memo(p) {
    const rs=relatedReports(p);
    return `# ${p.name}退出审议工作底稿\n\n审议日：${p.exit}\n样本基准日：${asOf}\n\n## 需讨论事项\n${p.review}。请比较分批退出、继续持有与延期复议的依据及约束，提交投委会独立审议。\n\n## 经营与财务\n${p.amounts.map((x,i)=>kpis[i]+"：同期预算 "+num(x[0])+" 亿元，实际 "+num(x[1])+" 亿元，偏离 "+pct(gap(x))+"。").join("\n")}\n2025 年样本 ROE 为 ${roe(p.history[2]).toFixed(2)}%。\n\n## 市场与卖方预期\n${p.agency}最近覆盖的 EPS 为 ${num(p.eps.at(-1))} ${currency(p)}/股，目标价为 ${num(p.target.at(-1))} ${currency(p)}/股。\n${rs.map(r=>"["+r.id+"] "+r.title+"："+r.summary[0]).join("\n")}\n\n## 风险与复核\n${p.risk}。${p.riskNote}\n复核流动性、限售条款、当期真实成交与目标价假设后再提交。\n\n来源：虚构持仓样本、同期人民币预算台账、示例年报与研报。\n`;
  }
  function exitPanel(p) {
    const stored=lookup("reminder."+p.code,{lead:7,ack:false}),pending=days(p)<=stored.lead&&!stored.ack;
    return panel("退出审议节点",p.name+" · "+p.review,`<div class="rx-decision"><div><small>计划审议日</small><strong>${p.exit}</strong><p>距审议 ${days(p)} 天　${tag(stored.ack?"已确认":pending?"待确认":"未到提醒日",pending?"warn":"teal")}</p></div><div>${sel("lead",["3","7","14","30"],String(stored.lead),"提前提醒天数")}<p class="muted">本机提醒日 ${new Date(Date.parse(p.exit)-stored.lead*86400000).toISOString().slice(0,10)}</p></div></div>`,btn(stored.ack?"重开提醒":"确认节点","ack"))+
      panel("审议证据摘要","综合经营情况、卖方分歧与风险记录",table(["证据维度","当前样本","复核入口"],[["预算与财务",alertCount(p)+" 项 KPI 偏离阈值",btn("核对财务","tab","财务对标")],["卖方预期","最近目标价 "+num(p.target.at(-1))+" "+currency(p)+"/股",btn("查看预测","tab","研报与预测")],["主体风险",p.risk,btn("查看主体","tab","主体背调")]]))+
      panel("审议材料","生成带研究依据的底稿，可在报告工作区补写并导出。",`<div class="rx-actions">${btn("起草退出审议材料","memo",p.name,true)}</div>`);
  }
  function read(id) {
    const r=reports.find(s=>s.id===id); if(!r)return;
    App.dialog(r.title,`<div class="rx rx-reader"><p class="muted">${r.id} · ${r.date} · ${r.agency} · 虚构研究样本</p>${tag(r.sector)} ${tag(r.view,r.view==="谨慎"?"warn":"teal")}<h3>三句话论点摘要</h3><ol>${r.summary.map(s=>`<li>${s}</li>`).join("")}</ol><h3>证据摘录</h3><blockquote>${r.summary.join("")}</blockquote><small>电脑端阅读样本。商业研报全文需取得相应授权。</small></div>`);
  }
  window.modules.projects=(root,sub="")=>{
    const [name,requested]=String(sub||"").split("|"),p=projects.find(x=>x.name===name);
    if(!p){ledger(root);return;}
    let tab=tabs.includes(requested)?requested:tabs[0],year=2;
    const render=()=>{
      const content=tab===tabs[0]?background(p):tab===tabs[1]?finance(p,year):tab===tabs[2]?forecasts(p):exitPanel(p);
      root.innerHTML=`<div class="rx">${head(p.name,p.sector+"　/　投后跟踪　/　样本基准日 "+asOf,btn("项目列表","ledger"))}${tabbar(tabs,tab,"tab")}${content}</div>`;
    };
    root.onchange=e=>{const key=e.target.dataset.change;if(key==="year")year=Number(e.target.value)-2023;else if(key==="lead")persist("reminder."+p.code,{lead:Number(e.target.value),ack:false});else return;render()};
    root.onclick=e=>{const b=e.target.closest("[data-rx]");if(!b)return;const {rx,value}=b.dataset;if(rx==="ledger")App.go("projects");if(rx==="tab"){tab=value;render()}if(rx==="read")read(value);if(rx==="statement")statement(p);if(rx==="ack"){const old=lookup("reminder."+p.code,{lead:7,ack:false});persist("reminder."+p.code,{...old,ack:!old.ack});render()}if(rx==="memo")App.go("library","draft|"+p.name)};
    render();
  };
  const libraryTabs=["行业研报","知识问答","报告撰写"];
  function catalog(sector,query) {
    const q=query.trim().toLowerCase();
    const items=reports.filter(r=>(sector==="全部领域"||r.sector===sector)&&[r.title,r.agency,r.sector,r.id,...r.summary].join(" ").toLowerCase().includes(q));
    const stats=["看多","中性","谨慎"].map((s,i)=>{const n=items.filter(x=>x.view===s).length;return `<div class="rx-ratio"><label>${s}</label><div><i class="rx-r${i}" style="width:${items.length?n/items.length*100:0}%"></i></div><b>${n} 篇</b></div>`}).join("");
    const sectors=[...new Set(reports.map(r=>r.sector))];
    const filters=`<form class="rx-filters" data-form="search"><label class="rx-search">研报检索<input class="field" name="query" placeholder="标题、机构、观点或编号" value="${h(query)}" maxlength="100"></label>${sel("sector",["全部领域",...sectors],sector,"研究领域")}<button class="btn primary">检索</button></form>`;
    const views=items.length?table(["报告名称","所属领域","机构","日期","立场","操作"],items.map(r=>[`<button class="rx-title" data-rx="read" data-value="${r.id}">${r.title}</button><small class="rx-source">${r.id}</small>`,r.sector,r.agency,r.date,tag(r.view,r.view==="谨慎"?"warn":r.view==="看多"?"teal":""),btn("阅读","read",r.id)])):`<div class="rx-empty">无匹配研报。可更换关键词或研究领域。</div>`;
    return panel("研报追踪","已收录 "+reports.length+" 篇示例研报，覆盖 "+sectors.length+" 个领域。",filters+views)+panel("观点分布","按当前筛选结果汇总 · "+items.length+" 篇",`<div class="rx-ratios">${stats}</div>`);
  }
  function questionAnswer(query) {
    const p=projects.find(x=>query.includes(x.name));
    if(p){
      let ans,tab;
      if(/预算|偏离|营收|营业收入|利润|现金流|ROE|杜邦|财务/i.test(query)){tab="财务对标";ans=p.amounts.map((x,i)=>`${kpis[i]}实绩 ${num(x[1])} 亿元，较同期预算偏离 ${pct(gap(x))}。`).join("")+` 2025 年 ROE 为 ${roe(p.history[2]).toFixed(2)}%。`}
      else if(/股东|股权|实控|风险|舆情|处罚|诉讼|控制|关联/.test(query)){tab="主体背调";ans=`示例控制路径为${p.name}、${p.parent}、${p.middle}、${p.person}。近三个月收录情况：${p.risk}。${p.riskNote}`}
      else if(/审议|退出|提醒|会议/.test(query)){tab="退出审议";ans=`审议节点为 ${p.exit}，距样本基准日 ${days(p)} 天。需重点复核${p.review}。相关风险记录为「${p.risk}」。`}
      else if(/预测|目标价|评级|EPS|观点/i.test(query)){tab="研报与预测";ans=`${p.agency}最近一次 FY2026 EPS 预测为 ${num(p.eps.at(-1))} ${currency(p)}/股，目标价为 ${num(p.target.at(-1))} ${currency(p)}/股。近三个月 EPS 从 ${num(p.eps[0])} ${currency(p)}/股变为 ${num(p.eps.at(-1))} ${currency(p)}/股。`}
      if(ans)return `<h3>${p.name} · ${tab}</h3><p>${ans}</p><div class="rx-actions">${btn("查阅"+tab,"project",p.name+"|"+tab)}</div>`;
    }
    const keyWords=["电子","计算机","医药","新能源","电力设备","外汇","大宗","宏观","通胀","原油","风光","预算","盈利","材料","装备","汇率","订单","回款","利用小时","融资","收汇","电价","支出","信用","封装","临床","授权","地缘","成本","净敞口","报告"];
    const tokens=keyWords.filter(w=>query.includes(w)).concat((query.match(/R-\d{3}/gi)||[]).map(x=>x.toUpperCase()));
    const hits=reports.map(r=>{const body=[r.sector,r.title,r.id,...r.summary].join(" ");return {r,score:(body.includes(query)?4:0)+tokens.filter(w=>body.includes(w)).length}}).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3);
    if(!hits.length)return '<h3>现有样本未找到直接依据</h3><p>可以输入项目全称并注明预算、退出或预测，也可查询行业名称、研报编号或具体议题。</p>';
    return `<h3>命中 ${hits.length} 篇相关研报</h3>${hits.map(({r})=>`<article class="rx-answer-ref"><strong>${r.title}</strong><p>${r.summary.join("")}</p>${btn("查阅依据 "+r.id,"read",r.id)}</article>`).join("")}`;
  }
  const suggested=["岚川新材的预算偏离如何？","装备交付对回款有什么影响？","澜序能源何时退出审议？"];
  function qa(query){
    return panel("投研知识问答","在本地研报与项目样本中检索，可从回答打开对应依据。",`<form data-form="ask" class="rx-ask"><label for="rx-query">研究问题</label><textarea id="rx-query" class="field" name="question" rows="3" required maxlength="400" placeholder="输入项目名称、行业或需要核验的事项">${h(query)}</textarea><div class="rx-actions"><button class="btn primary">检索依据并回答</button></div></form><div class="rx-suggestions">${suggested.map(s=>btn(s,"ask",s)).join("")}</div>`)+(query?panel("回答与依据",query,`<div class="rx-answer">${questionAnswer(query)}</div>`):"");
  }
  const templates=["投后跟踪简报","退出审议材料","行业观点对照"];
  function generate(p,template,ids) {
    const list=reports.filter(r=>ids.includes(r.id));
    const refs=list.map(r=>`[${r.id}] ${r.title}（${r.date}，${r.agency}）\n${r.summary.join("")}`).join("\n\n");
    if(template==="退出审议材料")return memo(p)+(list.length?"\n## 本次选取的研究附件\n"+refs+"\n":"");
    if(template==="行业观点对照")return `# ${p.name} · 行业观点对照\n\n截至 ${asOf}｜虚构研报样本\n\n## 立场分布\n${["看多","中性","谨慎"].map(v=>v+"："+list.filter(r=>r.view===v).length+" 篇").join("，")}。\n\n## 研究观点\n${refs||"尚未选取研报。"}\n\n## 待研判问题\n核对机构假设的样本期、业务口径与${p.review}的关联。\n`;
    return `# ${p.name}投后跟踪简报\n\n样本基准日：${asOf}\n\n## 经营摘要\n${p.sector}，${p.exposure}。持续跟踪${p.review}。\n\n## 同期预算与实绩\n${p.amounts.map((v,i)=>kpis[i]+"预算 "+num(v[0])+" 亿元，实绩 "+num(v[1])+" 亿元，偏离 "+pct(gap(v))+"。").join("\n")}\n\n## 风险事项\n${p.riskNote}\n\n## 研报依据\n${refs||"尚未选取研报。"}\n\n## 下一次审议\n${p.exit}，请准备经营数据、流动性与风险复核意见。\n来源：本地虚构研究样本。\n`;
  }
  window.modules.library=(root,sub="")=>{
    const [mode,name]=String(sub||"").split("|");
    let current=mode==="draft"?libraryTabs[2]:mode==="qa"?libraryTabs[1]:libraryTabs[0], sector="全部领域",search="",question="";
    let project=projects.find(x=>x.name===name)||projects[0], template=name?templates[1]:templates[0],ids=[];
    const draftKey=()=>"draft."+project.code+"."+templates.indexOf(template);
    const getDraft=()=>lookup(draftKey(),null);
    const restoreRefs=()=>{ids=(getDraft()?.ids||relatedReports(project).map(x=>x.id)).filter(id=>reports.some(r=>r.id===id))};
    restoreRefs();
    function saveDraft(value){
      return persist(draftKey(),{text:value,ids,stamp:new Date().toISOString()});
    }
    function editor(){
      const draft=getDraft();
      return panel("草拟报告","选择项目、模板及参考资料；可修改草稿并导出 Markdown。",`<div class="rx-filters">${sel("project",projects.map(p=>p.name),project.name,"研究项目")}${sel("template",templates,template,"报告模板")}</div><fieldset class="rx-checks"><legend>引用研报</legend>${reports.map(r=>`<label><input type="checkbox" data-change="ref" value="${r.id}" ${ids.includes(r.id)?"checked":""}>${r.id} · ${r.title}</label>`).join("")}</fieldset><div class="rx-actions">${btn(draft?"按所选依据生成新稿":"生成报告初稿","generate","",true)}</div>`)+
        panel("报告编辑区",draft?"已打开当前项目和模板的本机草稿。":"生成初稿后可直接编辑，也可以从空白起草。",`<textarea class="field rx-draft" aria-label="报告正文" name="draft" rows="14" maxlength="100000" placeholder="在此撰写研究判断与证据来源…">${h(draft?.text||"")}</textarea><div class="rx-actions">${btn("保存草稿","save")}${btn("导出 Markdown","download")}${draft?.previous!==undefined?btn("恢复生成前内容","undo"):""}</div>`);
    }
    function render(){
      root.innerHTML=`<div class="rx">${head("投研知识库","阅读机构观点、检索研究依据，形成可复核的研究底稿。")}${tabbar(libraryTabs,current,"view")}${current===libraryTabs[0]?catalog(sector,search):current===libraryTabs[1]?qa(question):editor()}</div>`;
    }
    function retain(){const field=root.querySelector('[name="draft"]');if(!field)return;const old=getDraft();if(field.value!== (old?.text||"")||JSON.stringify(old?.ids||ids)!==JSON.stringify(ids))persist(draftKey(),{...old,text:field.value,ids});}
    root.onchange=e=>{
      const key=e.target.dataset.change;
      if(key==="sector"){sector=e.target.value;search=root.querySelector('[name="query"]').value;render()}
      if(key==="project"){retain();project=projects.find(p=>p.name===e.target.value);restoreRefs();render()}
      if(key==="template"){retain();template=e.target.value;restoreRefs();render()}
      if(key==="ref"){ids=Array.from(root.querySelectorAll('input[data-change="ref"]:checked'),c=>c.value);retain()}
    };
    root.onsubmit=e=>{
      const f=e.target;if(!f.dataset.form)return;e.preventDefault();
      if(f.dataset.form==="search")search=f.elements.query.value;
      else {question=f.elements.question.value.trim();if(!question){App.toast("请输入研究问题");return;}}
      render();
    };
    root.onclick=e=>{
      const b=e.target.closest("[data-rx]");if(!b)return;const {rx,value}=b.dataset;
      if(rx==="view"){retain();current=value;render()}
      if(rx==="project")App.go("projects",value);
      if(rx==="read")read(value);
      if(rx==="ask"){question=value;render()}
      if(rx==="generate"){
        const before=root.querySelector('[name="draft"]').value;
        persist(draftKey(),{text:generate(project,template,ids),ids,previous:before});render();
        root.querySelector('[name="draft"]')?.focus();App.toast("已生成可编辑的示例初稿");
      }
      if(rx==="undo"){const old=getDraft();if(old&&old.previous!==undefined){saveDraft(old.previous);render()}}
      if(rx==="save"||rx==="download"){
        const t=root.querySelector('[name="draft"]').value;if(!t.trim()){App.toast("请先生成或填写报告正文");return;}
        if(rx==="save"){if(saveDraft(t))App.toast("草稿已保存到本机");}
        else App.download(project.name+"-"+template+".md",t);
      }
    };
    render();
  };
})();
