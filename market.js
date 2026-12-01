/* All market observations are illustrative fixtures as of 2026-09-14. */
(() => {
  'use strict';
  const sections = [
    ['macro','宏观预期差'], ['rates','资金与汇率'], ['commodities','事件与商品'],
    ['holdings','持仓与指数'], ['views','机构与政策']
  ];
  const basePeriod = ['03月','04月','05月','06月','07月','08月'];
  const quarterPeriod = ['25Q2','25Q3','25Q4','26Q1','26Q2'];
  // name, unit, latest survey mean, sample standard deviation, actual series, historical survey means
  const indicators = [
    ['社融增量','万亿元',1.50,.20,[1.70,1.54,1.38,1.86,1.52,1.20],[1.62,1.60,1.48,1.72,1.55,1.50]],
    ['制造业 PMI','点',50.0,.45,[49.5,49.6,49.9,50.1,49.8,50.2],[49.7,49.8,49.8,50,50.1,50]],
    ['CPI 同比','%',.6,.20,[.2,.4,.3,.4,.5,.9],[.3,.3,.4,.5,.5,.6]],
    ['PPI 同比','%',-1.8,.30,[-2.6,-2.4,-2.5,-2.2,-2.0,-1.7],[-2.5,-2.5,-2.4,-2.3,-2.1,-1.8]],
    ['固定资产投资累计同比','%',3.0,.30,[3.7,3.5,3.3,3.1,3.0,2.8],[3.6,3.6,3.4,3.3,3.1,3]],
    ['社会消费品零售总额同比','%',3.6,.40,[3.3,3.6,3.4,3.7,3.8,3.9],[3.4,3.5,3.5,3.6,3.7,3.6]],
    ['出口金额同比','%',4.1,.60,[3.8,3.5,3.9,4.3,4.2,4.4],[3.6,3.6,3.8,4,4.1,4.1]],
    ['进口金额同比','%',2.5,.50,[1.5,1.8,2.1,2.4,2.3,2.2],[1.6,1.9,2.0,2.3,2.4,2.5]],
    ['GDP 同比','%',4.8,.20,[5.2,5.0,4.9,4.8,4.7],[5.1,5.1,5.0,4.9,4.8]],
    ['GDP 环比','%',1.0,.20,[1.1,1.2,1.1,1.0,.9],[1.2,1.1,1.2,1.0,1.0]],
    ['GDP 平减指数同比','%',-.4,.20,[-.9,-.7,-.6,-.5,-.3],[-.8,-.8,-.7,-.5,-.4]]
  ];
  const commodities = [
    ['布伦特原油','美元/桶',75,77.85,3,'澜序能源','原油上涨可能抬升燃料采购与公路运输成本，需结合运价调整周期复核。'],
    ['动力煤','元/吨',720,726,3,'澜序能源','核对动力煤采购长协的浮动价条款。'],
    ['螺纹钢','元/吨',3270,3236,3,'启衡装备','钢价下降或缓解原材料采购压力，影响幅度取决于库存周转。'],
    ['铜','美元/吨',9400,9500,3,'岚川新材','用铜企业需结合套保比例核对实际敞口。'],
    ['黄金','美元/盎司',2490,2525,3,'','观察避险需求和实际利率的共同影响。']
  ];
  const holdings = [
    ['岚川新材','A 股','人民币',20,21,22,24.20],
    ['启衡装备','港股','港元',14.28,14.25,14.01,14.16],
    ['澜序能源','美股','美元',19.92,20.10,19.90,20.03]
  ];
  const indices = [
    ['上证指数',3216.45,3227.86],['深证成指',10468.30,10443.26],['创业板指',2157.60,2171.50],['沪深300',3807.55,3819.61]
  ];
  const papers = [
    ['甲机构宏观组','增长修复与补库存节奏','偏多','09.14','产成品库存回落，补库需求有望改善。','制造业调查中的新订单读数温和回升。','若补库延续，企业盈利修复将向中游传导。'],
    ['乙机构策略组','价格回升的持续性','审慎','09.14','价格企稳仍需终端需求配合。','样本中过去两期投入价格涨幅高于产出价格。','需求回落时，中游利润率可能承压。'],
    ['丙机构固收组','流动性平衡与短端定价','中性','09.11','短端资金价格受缴税与央行投放共同影响。','短期操作到期与续作规模接近。','短端利率方向仍取决于净投放节奏。'],
    ['丁机构研究组','设备更新与需求韧性','偏多','09.10','设备更新订单可能形成投资支撑。','样本企业询价和排产较上期改善。','观察订单转为收入的兑现速度。'],
    ['戊机构经济组','上游价格与通胀拐点','审慎','09.09','PPI 同比转正的时间仍有不确定性。','能源价格上涨可能先挤压盈利。','若终端传导偏慢，价格修复窗口或后移。']
  ];
  const notices = [
    ['09.14','国资监管动态','投资监督工作要点','演示国资委网站报道进入晨报后的阅读流程。','研究员可从监督要点提取重大投资事项的跟踪任务，并交由合规岗复核。'],
    ['09.11','国企改革动态','经营质效专题交流','演示专题报道的归档与关键词提取。','重点跟踪资本回报、经营质效和项目投后评价三个主题。']
  ];
  const operations = [
    ['7 天逆回购',4800,2200,1800], ['MLF',39000,1000,1200],
    ['买断式逆回购',9500,1300,1100], ['国债买卖',2800,500,300]
  ];
  const periods = (i) => i >= 8 ? quarterPeriod : basePeriod;
  const fmt=(n,d=2)=>Number(n).toFixed(d);
  const signed=(n,d=2)=>(n>0?'+':'')+fmt(n,d);
  const pct=(first,last)=>(last / first - 1) * 100;
  const last=arr=>arr[arr.length-1];
  const zscore=i=>(last(i[4])-i[2])/i[3];
  const macroSignal=i=>zscore(i)<-1-1e-8?'低于预期':zscore(i)>1+1e-8?'高于预期':'区间内';
  const pill=(label,tone='')=>`<span class="mk-pill mk-${tone}">${label}</span>`;
  const button=(action,label)=>`<button class="mk-link" data-mk-detail="${action}">${label}</button>`;
  const project=name=>`<button class="mk-link" data-mk-project="${name}">查看${name}项目档案</button>`;
  const table=(headers,rows)=>`<div class="mk-scroll"><table class="mk-table"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const panel=(title,note,body,action='')=>`<section class="mk-card"><div class="mk-card-head"><div><h2>${title}</h2>${note?`<p class="mk-sub">${note}</p>`:''}</div>${action}</div>${body}</section>`;
  const stat=(name,num,tag,sub,detail,tone='info')=>`<button class="mk-stat" data-mk-detail="${detail}"><span class="mk-stat-top">${name}${pill(tag,tone)}</span><strong>${num}</strong><small>${sub}</small></button>`;
  const detail=(title,body)=>({title,body});
  function trendChart(actual,consensus,labels) {
    const all=actual.concat(consensus),maximum=Math.max(...all),minimum=Math.min(...all);
    const margin=(maximum-minimum || 1)*.15,hi=maximum+margin,lo=minimum-margin;
    const x=i=>56 + 545*i/(labels.length-1), y=v=>15+131*(hi-v)/(hi-lo);
    const path=values=>values.map((v,i)=>`${x(i)},${y(v)}`).join(' ');
    let grid='', ticks='';
    for(let i=0;i<4;i++){
      const value=lo + (hi-lo)*i/3;
      grid+=`<path d="M55 ${y(value)}H605" stroke="#e5ebf1"/><text x="47" y="${y(value)+4}" text-anchor="end">${fmt(value,2)}</text>`;
    }
    labels.forEach((label,i)=>{ticks+=`<text x="${x(i)}" y="170" text-anchor="middle">${label}</text>`;});
    return `<svg viewBox="0 0 625 180" role="img" aria-label="公布值与机构预期均值的期度走势"><g font-size="12" font-family="system-ui,sans-serif" fill="#607387">${grid}${ticks}</g><polygon points="56,146 ${path(actual)} ${x(labels.length-1)},146" fill="#366fd0" opacity=".06"/><polyline points="${path(consensus)}" fill="none" stroke="#839bb9" stroke-width="2.5" stroke-dasharray="6 5"/><polyline points="${path(actual)}" fill="none" stroke="#386fd1" stroke-width="3"/>${actual.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="#386fd1" stroke-width="2"><title>${labels[i]}公布值 ${v}，预期 ${consensus[i]}</title></circle>`).join('')}</svg>`;
  }
  function macroPanel(state){
    const i=state.indicator,m=indicators[i],labels=periods(i),take=state.short?-3:0;
    const select=`<label class="mk-note">查看指标 <select class="field" data-mk-indicator aria-label="查看指标">${indicators.map((a,j)=>`<option value="${j}" ${i===j?'selected':''}>${a[0]}</option>`).join('')}</select></label>`;
    const switches=`<div class="mk-switch" aria-label="观察区间">${[['完整区间',false],['近三期',true]].map(([s,v])=>`<button aria-pressed="${state.short===v}" data-mk-short="${v}">${s}</button>`).join('')}</div>`;
    const chart=`<div class="mk-note-row"><div class="mk-chart-key"><span>公布值（${m[1]}）</span><span>预期均值</span></div>${switches}</div><div class="mk-chart-wrap">${trendChart(m[4].slice(take),m[5].slice(take),labels.slice(take))}<div class="mk-chart-note">${pill(macroSignal(m),macroSignal(m)==='区间内'?'good':'warn')}<p>${last(labels)}公布值 ${fmt(last(m[4]))} ${m[1]}，相对预期均值 ${fmt(m[2])} ${m[1]} 偏离 ${signed(zscore(m))} 个标准差。</p>${button('macro-'+i,'查看机构样本与历史复盘')}</div></div>`;
    return `<div class="mk-cards">${stat('社融预期差','−1.50 σ','低于预期','8 月社融增量 1.20 万亿元','macro-0','warn')}${stat('制造业 PMI','50.2','区间内','机构预期均值 50.0 点','macro-1','good')}${stat('CPI 同比','+0.90%','高于预期','较机构均值高 0.30 个百分点','macro-2','warn')}</div>`+
      panel('公布值与预期走势','按指标发布频次展示月度或季度数据。',chart,select)+
      panel('经济指标监测','绝对预期差超过 1 个样本标准差时触发提醒。各指标的采样周期独立。',table(['指标','观察期','公布值','预期均值','预期差','信号',''],indicators.map((a,j)=>[a[0],last(periods(j)),fmt(last(a[4]))+' '+a[1],fmt(a[2]),signed(zscore(a))+' σ',pill(macroSignal(a),macroSignal(a)==='区间内'?'good':'warn'),button('macro-'+j,'查看依据')])));
  }
  function macroDetail(j) {
    const a=indicators[j],v=last(a[4]),z=zscore(a),labels=periods(j);
    const sample=[a[2]-a[3],a[2],a[2]+a[3]];
    const history=a[4].slice(0,-1).map((actual,i)=>({period:labels[i],actual,expected:a[5][i],distance:Math.abs((actual-a[5][i])-(v-a[2]))})).sort((l,r)=>l.distance-r.distance).slice(0,2);
    return detail(a[0]+' · 预期差依据',`<p>${last(labels)}样本公布值 <b>${fmt(v)} ${a[1]}</b>，${macroSignal(a)}。</p><h3>发布前机构预测</h3>${table(['样本机构','预测值（'+a[1]+'）'],sample.map((s,i)=>[['甲','乙','丙'][i]+'机构',fmt(s)]))}<div class="mk-callout">（公布值 ${fmt(v)} − 均值 ${fmt(a[2])}）÷ 样本标准差 ${fmt(a[3])} = <b>${signed(z)} σ</b>。当 |z| ＞ 1 时触发预警。</div><h3>历史相似期</h3><p>按公布值与预期均值之差最接近本期排序。</p>${table(['期间','公布值','当期预期','当期差值'],history.map(h=>[h.period,fmt(h.actual),fmt(h.expected),signed(h.actual-h.expected)]))}<p class="mk-note">演示信源为模拟的指标发布与机构预测快照，标准差使用 n−1 分母。</p>`);
  }
  function ratesPanel(){
    return `<div class="mk-cards">${stat('DR007 偏离','+18 bp','偏紧','政策利率 1.50% · DR007 1.68%','liquidity','warn')}${stat('中美十年期利差','−240 bp','极值区间','中债 1.80% · 美债 4.20%','spread','warn')}${stat('离岸 / 在岸价差','+180 点','离岸偏弱','USD/CNH 7.0980 · USD/CNY 7.0800','fx','warn')}</div>`+
      panel('央行公开市场操作','按操作品种核对期初存量与当期净投放，金额单位为亿元。',table(['操作品种','期初余额','新增投放 / 买入','到期回笼 / 卖出','净投放','期末余额'],operations.map(([name,opening,add,drain])=>[name,fmt(opening,0),fmt(add,0),fmt(drain,0),signed(add-drain,0),fmt(opening+add-drain,0)])))+
      `<div class="mk-split">${panel('海外利率与货币政策','机构预期与利差监测联动阅读。',`<div class="mk-list"><button class="mk-pick" data-mk-detail="fed"><strong>联邦基金利率路径预期</strong><small>3 家演示机构 · 2 家预期降息，1 家预期维持</small></button><button class="mk-pick" data-mk-detail="spread"><strong>10 年期国债利差触发历史区间预警</strong><small>比较利差与样本历史第 5 百分位</small></button></div>`)}${panel('人民币汇率敞口','在岸日波动与离岸价差采用独立口径。',`<div class="mk-callout">在岸美元兑人民币由 7.0000 升至 7.0800，人民币对美元走弱，触及单日 1% 的演示阈值。</div>${button('fx','查看敞口标的与复核事项')}`)}</div>`;
  }
  function assetPanel(){
    return `<div class="mk-cards">${stat('布伦特原油','+3.80%','价格异动','收盘 77.85 美元 / 桶','asset-0','warn')}${stat('现货黄金','+1.41%','区间内','收盘 2,525 美元 / 盎司','asset-4','good')}${stat('地缘事件','2 条','历史复盘','观察一周及一月资产反应','event-0')}</div>`+
      panel('大宗商品价格与产业影响','单日绝对涨跌幅超过 3% 时提示。点击价格依据可查看计算与暴露方向。',table(['品种','前收','现价','单日涨跌','价格信号','项目关联',''],commodities.map((a,i)=>[a[0],fmt(a[2]),fmt(a[3])+' '+a[1],signed(pct(a[2],a[3]))+'%',Math.abs(pct(a[2],a[3]))>3?pill('触发','warn'):pill('区间内','good'),a[5]||'资产观察',button('asset-'+i,'价格依据')])))+
      panel('事件与资产联动','按传导路径回放同类事件样本。',`<div class="mk-list"><button class="mk-pick" data-mk-detail="event-0"><strong>能源运输通道受扰</strong><small>09.14　地缘冲突　·　原油供给预期、黄金避险需求</small></button><button class="mk-pick" data-mk-detail="event-1"><strong>航运限制缓解</strong><small>09.11　谈判进展　·　运费与能源风险溢价</small></button></div>`);
  }
  function holdingsPanel(){
    const stockRows=holdings.map(([name,exchange,ccy,ref,d1,d2,d3],i)=>[name,exchange,d3.toFixed(2)+' '+ccy,signed(pct(d2,d3))+'%',signed(pct(ref,d3))+'%',Math.abs(pct(ref,d3))>20?pill('触发','warn'):pill('区间内','good'),button('stock-'+i,'交易日明细')]);
    return `<div class="mk-cards">${stat('岚川新材','+21.00%','三日异动','9 月 9 日至 9 月 14 日收盘价变化','stock-0','warn')}${stat('启衡装备',signed(pct(14.01,14.16))+'%','港股持仓','9 月 14 日单日涨跌','stock-1')}${stat('澜序能源',signed(pct(19.90,20.03))+'%','美股持仓','最近已收盘交易日涨跌','stock-2')}</div>`+
      panel('基金持仓跟踪','用最近收盘价相对三个交易日前收盘价计算区间涨跌。当绝对幅度超过 20% 时触发。',table(['持仓标的','市场','最近收盘','当日涨跌','三日累计','预警',''],stockRows))+
      panel('A 股市场指数','记录最近两个收盘点位，用于与组合持仓走势对照。',table(['指数','前一日收盘','最新收盘','单日涨跌'],indices.map(([name,prev,now])=>[name,fmt(prev),fmt(now),signed(pct(prev,now))+'%'])));
  }
  function viewsPanel(){
    const parts=['偏多','中性','审慎'].map((label,i)=>({label,n:papers.filter(r=>r[2]===label).length,color:['#386cbe','#90abc7','#d29561'][i]}));
    return `<div class="mk-split">${panel('卖方观点分布','最近 5 篇演示研报按主要判断归类。',`<div class="mk-meter" aria-label="偏多40%，中性20%，审慎40%">${parts.map(p=>`<span style="width:${p.n/papers.length*100}%;background:${p.color}"></span>`).join('')}</div><div class="mk-legend">${parts.map(p=>`<span style="--legend:${p.color}">${p.label} ${p.n/papers.length*100}%</span>`).join('')}</div>`)}${panel('核心分歧','价格修复能否传导至企业盈利',`<p class="mk-note">偏多样本关注补库存和设备订单。审慎样本关注终端需求、能源成本及 PPI 拐点的兑现时间。</p>`)}</div>`+
      panel('机构研究速读','点击查看每篇报告的三句话逻辑摘要。',table(['机构','研究主题','观点','发布日期',''],papers.map((r,i)=>[r[0],r[1],pill(r[2],r[2]==='偏多'?'info':r[2]==='审慎'?'warn':''),r[3],button('paper-'+i,'三句摘要')])))+
      panel('国资委网站报道播报','模拟发布和归档流程，以下样本标题均为演示拟写。',`<div class="mk-list">${notices.map(([date,subject,headline],i)=>`<button class="mk-pick" data-mk-detail="notice-${i}"><strong>${headline}</strong><small>${date}　${subject}　·　模拟报道</small></button>`).join('')}</div>`);
  }
  const rateDetails = {
    liquidity:()=>detail('资金面松紧 · 计算依据',`<p>DR007 1.68%，7 天期政策利率 1.50%，偏离为 <b>+18 bp</b>。1 年期 AAA 同业存单发行利率为 1.85%，前一日为 1.83%。</p><div class="mk-callout">演示规则：DR007 高于政策利率超过 10 bp 且存单利率上行，判为偏紧。低于政策利率超过 10 bp 且存单利率下行，判为偏松。其余判为中性。</div><p>两项指标当前同向，资金面判断为偏紧。1 bp 为 0.01 个百分点。</p>`),
    spread:()=>detail('中美利差 · 历史极值复盘',`<p>中国 10 年期国债 1.80%，美国 10 年期国债 4.20%（前值 4.15%）。中债收益率减美债收益率为 <b>−240 bp</b>，低于演示历史分布第 5 百分位线 −220 bp。</p><h3>相似倒挂区间</h3>${table(['历史样本','利差','后一周北向净流量','后一周沪深300'],[['2023.10','−232 bp','−6.2 亿元','−0.8%'],['2024.04','−245 bp','+2.8 亿元','+0.3%']])}<p>当美元债券票息相对较高时，人民币资产的相对吸引力还取决于汇率预期和对冲成本。两段样本的资金方向不同，需交叉核对。</p>`),
    fed:()=>detail('美联储政策 · 预期跟踪',`<p>模拟会议表态认为通胀回落仍需观察。美国经济数据样本显示核心物价同比 2.7%，失业率 4.2%。</p>${table(['近期预测','时点','下次会议判断','依据'],[['甲机构','09.11','降息 25 bp','就业降温'],['乙机构','09.10','维持','核心物价粘性'],['丙机构','09.09','降息 25 bp','增长动能走弱']])}<p class="mk-note">按样本机构最新一条预测去重。降息 2 家、维持 1 家、加息 0 家。</p>`),
    fx:()=>detail('汇率异动 · 被投企业敞口',`<p>USD/CNH 7.0980 减 USD/CNY 7.0800 为 +0.0180，即 +180 点（1 点 = 0.0001）。离岸美元报价较高，表明离岸人民币相对偏弱。</p><div class="mk-callout">在岸单日涨幅（7.0800 ÷ 7.0000 − 1）= +1.14%，超过绝对波动 1% 的演示阈值。</div>${table(['项目','出口依赖线索','复核事项'],[['岚川新材','出口收入占比 38%，主要美元结算','外币收入折算与套保比例'],['启衡装备','35% 销售以美元结算','进口零部件自然对冲']])}<p>人民币走弱对美元收入折算有正向影响，净影响仍需核对进口成本、外币负债和远期合约。</p><div class="mk-note-row">${project('岚川新材')}${project('启衡装备')}</div>`)
  };
  function getDetail(id){
    if(Object.prototype.hasOwnProperty.call(rateDetails,id)) return rateDetails[id]();
    const [kind,raw]=id.split('-'), i=Number(raw);
    if(kind==='macro')return macroDetail(i);
    if(kind==='stock'){
      const [name,market,ccy,ref,d1,d2,d3]=holdings[i];
      const dates=market==='美股'?['09.08','09.09','09.10','09.11']:['09.09','09.10','09.11','09.14'];
      const prices=[ref,d1,d2,d3];
      return detail(name+' · 持仓异动',`<p>${market} · 以交易所当地已收盘交易日计算，计价币种为${ccy}。</p>${table(['交易日','收盘价','日涨跌'],prices.map((p,j)=>[dates[j],fmt(p),j?signed(pct(prices[j-1],p))+'%':'观察基期']))}<div class="mk-callout">三日累计涨跌 =（${fmt(d3)} ÷ ${fmt(ref)} − 1）× 100% = ${signed(pct(ref,d3))}%。${Math.abs(pct(ref,d3))>20?'超过 20% 绝对幅度阈值，请核对事件及持仓暴露。':'处于演示阈值区间内。'}</div>${project(name)}`);
    }
    if(kind==='asset'){
      const [name,unit,prev,now,limit,company,memo]=commodities[i];
      return detail(name+' · 价格与影响',`<p>上一交易日收盘 ${fmt(prev)} ${unit}，最新收盘 ${fmt(now)} ${unit}。</p><div class="mk-callout">单日涨跌 =（${fmt(now)} ÷ ${fmt(prev)} − 1）× 100% = ${signed(pct(prev,now))}%。绝对波动阈值为 ${limit}%。</div><h3>传导方向</h3><p>${i===0?'燃油价格上行可增加化工原料与交运燃油支出。':''}${memo}</p>${company?project(company):''}`);
    }
    if(kind==='event'){
      const up=i===0;
      return detail(up?'能源运输通道受扰':'航运限制缓解',`<p>${up?'运输延误 → 原油交付不确定性上升 → 风险溢价与避险需求变化。':'通航恢复 → 原油运输约束缓解 → 能源风险溢价与运价回落。'}</p><h3>历史相似事件窗口收益</h3>${table(['模拟事件','资产','后一周','后一月'],up?[['通道中断样本 A','布伦特原油','+4.2%','+2.8%'],['通道中断样本 A','黄金','+1.6%','+0.9%'],['运输延误样本 B','布伦特原油','+2.7%','−1.2%'],['运输延误样本 B','黄金','+0.7%','+1.1%']]:[['通航恢复样本 C','布伦特原油','−2.6%','−0.7%'],['通航恢复样本 C','黄金','−0.8%','+0.3%']])}<p class="mk-note">收益以事件前一交易日收盘为基期。演示区间回放用于梳理情景，不代表因果归因。</p>`);
    }
    if(kind==='paper'){
      const r=papers[i];return detail(r[1],`<p>${r[0]} · 2026.${r[3]} · ${pill(r[2],'info')}</p><h3>三句话论点摘要</h3><ol>${r.slice(4).map(s=>`<li>${s}</li>`).join('')}</ol><p class="mk-note">样本材料由演示数据生成，机构名和观点均为虚构。</p>`);
    }
    const n=notices[i];
    return detail(n[2],`<p>模拟国资委网站报道 · 2026.${n[0]} · ${n[1]}</p><h3>报道摘要</h3><p>${n[3]}</p><h3>投研跟踪事项</h3><p>${n[4]}</p><p class="mk-note">本条为模拟播报，无对应真实发文。</p>`);
  }
  const panels={macro:macroPanel,rates:ratesPanel,commodities:assetPanel,holdings:holdingsPanel,views:viewsPanel};
  window.modules.market=(root,sub)=>{
    const tab=Object.prototype.hasOwnProperty.call(panels,sub)?sub:'macro';
    const state={indicator:0,short:false};
    root.innerHTML=`<div class="mk-page"><div class="mk-head"><div><h1>市场监测</h1><p>跟踪宏观预期、资金价格与持仓异动，查看预警依据和关联项目。</p></div><span class="mk-date">演示快照　2026.09.14</span></div><nav class="mk-tabs" aria-label="市场监测分类">${sections.map(([key,label])=>`<button data-mk-tab="${key}" ${key===tab?'aria-current="page"':''}>${label}</button>`).join('')}</nav><div class="mk-content"></div></div>`;
    const page=root.querySelector('.mk-page'),content=page.querySelector('.mk-content');
    const render=()=>{content.innerHTML=panels[tab](state);};
    render();
    page.addEventListener('change',e=>{
      if(e.target.matches('[data-mk-indicator]')){state.indicator=Number(e.target.value);render();content.querySelector('[data-mk-indicator]').focus();}
    });
    page.addEventListener('click',e=>{
      const link=e.target.closest('button');
      if(!link) return;
      if(link.dataset.mkTab){window.App.go('market',link.dataset.mkTab);return;}
      if(link.hasAttribute('data-mk-short')){state.short=link.dataset.mkShort==='true';render();content.querySelector('[data-mk-short="'+state.short+'"]').focus();return;}
      if(!link.dataset.mkDetail)return;
      const d=getDetail(link.dataset.mkDetail);
      window.App.dialog(d.title,`<div class="mk-detail">${d.body}<p class="mk-note">数据性质　模拟样本　·　演示基准日 2026.09.14</p></div>`);
      document.querySelectorAll('.mk-detail [data-mk-project]').forEach(b=>b.addEventListener('click',()=>{window.App.close();window.App.go('projects',b.dataset.mkProject);}));
    });
  };
})();
