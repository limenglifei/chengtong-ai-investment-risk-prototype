(() => {
  'use strict';
  const page = document.getElementById('page-monitoring');
  if (!page || document.getElementById('monitorIndicatorDetail')) return;
  const holdings = Array.from(page.querySelectorAll('#monitorHoldingsCard table:first-of-type tbody tr')).map(tr => {
    const cells = tr.cells;
    if (!cells[0] || !cells[1]) return null;
    const parts = cells[0].querySelectorAll('p');
    const price = Number(cells[1].textContent.replace(/[^\d.]/g, ''));
    const name = parts[0]?.textContent.trim();
    return name && price && /^\d{6}/.test(parts[1]?.textContent.trim() || '') ? { name, code: parts[1].textContent.trim(), price } : null;
  }).filter(Boolean);
  const scenarios = {base:'基准样本', up:'上行情景', down:'下行情景', edgeUp:'正向边界', edgeDown:'负向边界'};
  const dates = ['12-08','12-09','12-10','12-11'];
  let scenario = 'base', stockMode = 'total';
  const scenarioIndex = () => Object.keys(scenarios).indexOf(scenario);
  const choose = (...values) => values[scenarioIndex()];
  const fmt = (v, d=2) => Number(v).toFixed(d);
  const clean = n => Number(n.toFixed(8));
  const signed = (v,d=2) => (clean(v)>0?'+':'') + fmt(clean(v),d);
  const pct = (a,b) => clean(100*(a/b-1));
  const stdev = a => {
    const mean = a.reduce((x,y)=>x+y,0)/a.length;
    return Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/(a.length-1));
  };
  function metric(id,title,indicator,value,reference,alert,rule,fields,extra={}) {
    return {id,title,indicator,value,reference,alert,rule,fields,...extra};
  }
  function macros() {
    return [
      ['gdp','GDP 同比','2026 年第三季度','%', '个百分点',4.9,.2,.30,['2025Q2','2025Q3','2025Q4','2026Q1','2026Q2']],
      ['pmi','制造业 PMI','2026 年 11 月','点','点',50.4,.6,-.35,['6月','7月','8月','9月','10月']],
      ['credit','社会融资规模增量','2026 年 11 月','万亿元','万亿元',2.1,.24,-.18,['6月','7月','8月','9月','10月']]
    ].map(([id,title,period,unit,diffUnit,expected,a,initial,periods]) => {
      const history=[-a,a,0,-a,a], sd=stdev(history), actual=clean(expected+choose(initial,1.6*a,-1.6*a,a,-a));
      const diff=clean(actual-expected), z=clean(diff/sd);
      return metric(id,title,title+'预期差',fmt(actual)+unit,'预期差 '+signed(diff)+' '+diffUnit,Math.abs(z)>1,'|实际值 − 同期市场预期| > 1 个历史样本标准差；等于 1σ 时不触发。',
        [['统计期',period],['实际 / 同期预期',fmt(actual)+unit+' / '+fmt(expected)+unit],['历史预期差样本（近 5 期）',periods.map((p,i)=>p+' '+signed(history[i])).join('，')+'（'+diffUnit+'）'],['样本标准差',fmt(sd)+' '+diffUnit+'（按 n − 1 计算）'],['本期偏差',signed(diff)+' '+diffUnit+'，即 '+signed(z)+'σ']]);
    });
  }
  function liquid() {
    const rate=choose(1.62,1.85,1.24,1.70,1.30), anchor=1.50, d=clean((rate-anchor)*100), idx=Math.max(0,Math.min(100,50+d));
    const cny=choose(7.1800,7.2200,7.1000,7.1900,7.1700), cnh=clean(cny+choose(.0105,.033,-.034,.02,-.02)), gap=clean((cnh-cny)*10000);
    const priorCny=7.1600;
    const exposures=[['海岳装备（模拟项目）',80,30,10],['星港储能（模拟项目）',15,55,20]].map(([project,receipts,purchases,debt])=>{
      const net=receipts-purchases-debt;
      return [project,fmt(receipts,0),fmt(purchases,0),fmt(debt,0),signed(net,0),signed(net*(cny-priorCny),2)];
    });
    const fxPaths = [ [7.18,7.186,7.182], [7.13,7.22,7.15], [7.22,7.12,7.23], [7.175,7.182,7.190], [7.185,7.178,7.170] ];
    const path=fxPaths[scenarioIndex()].concat(cnh), rets=path.slice(1).map((x,i)=>100*Math.log(x/path[i])), vol=stdev(rets);
    return [
      metric('dr','DR007 偏离','DR007 偏离度',fmt(rate)+'%',signed(d,0)+' bp',Math.abs(d)>20,'|DR007 − 7 天逆回购参考利率| > 20 bp（示例阈值）。',[['样本日','2026-12-11'],['DR007 / 参考利率',fmt(rate)+'% / '+fmt(anchor)+'%'],['计算','两利率以百分数表示，差值乘 100 = '+signed(d,0)+' bp。']]),
      metric('sentiment','资金紧张程度指数','资金情绪指数',fmt(idx,0)+' / 100',idx>70?'资金偏紧':idx<30?'资金偏松':'中性区间',idx>70||idx<30,'示例指数 > 70 或 < 30 触发，30 和 70 属于中性区间。',[['指数口径','50 + DR007 偏离基点数，结果限制在 0 至 100，分值越高表示融资成本相对参考利率越高。'],['本日输入',signed(d,0)+' bp'],['本日指数',fmt(idx,0)+' 分。该衍生指标用于解释隔夜以外的短期资金价格，仅用一个价格因子。']]),
      metric('fx','在岸与离岸人民币','在岸离岸汇率价差',signed(gap,0)+' 点','USD/CNH − USD/CNY',Math.abs(gap)>200,'离岸与在岸美元兑人民币价差绝对值 > 200 点。1 点 = 0.0001 元。',[['观察日','2026-12-11'],['USD/CNH（离岸） / USD/CNY（在岸）',fmt(cnh,4)+' / '+fmt(cny,4)],['价差含义',gap>=0?'离岸每美元所需人民币更多，示例中离岸人民币相对偏弱。':'离岸每美元所需人民币更少，示例中离岸人民币相对偏强。'],['项目敏感性口径','先按回款 − 采购 − 债务计算假设的未套保美元净敞口，再乘在岸 USD/CNY 本期相对基准的变化。同期在岸 / 离岸价差单独用于市场监测。'],['在岸基准 / 本期',fmt(priorCny,4)+' → '+fmt(cny,4)+'，每美元变化 '+signed(cny-priorCny,4)+' 元。金额为静态折算敏感性，实际损益取决于合同、结算和套保。']],{exposures}),
      metric('vol','离岸汇率波动','离岸汇率波动率',fmt(vol,3)+'%','最近 3 段日收益',clean(vol)>.50,'连续 3 段对数日收益率的样本标准差 > 0.50%（未年化）。',[['4 个交易日的 USD/CNH',dates.map((dt,i)=>dt+' '+fmt(path[i],4)).join('，')],['对数日收益',rets.map(x=>signed(x,3)+'%').join('，')],['波动率',fmt(vol,3)+'%'],['敞口复核','核对被投项目未来美元收付款的时间、方向与规模，关注预算汇率偏差。']])
    ];
  }
  function world() {
    const us=choose(4.20,4.41,3.97,4.35,4.05), cn=choose(2.04,1.94,2.22,2.00,2.00), prior=4.20;
    const bp=clean((us-prior)*100), gap=clean((cn-us)*100);
    const oil=choose(73.5,80.50,60.90,73.50,66.50), gold=choose(2640,2777.5,2437.5,2678,2522);
    const oilPct=pct(oil,70), goldPct=pct(gold,2600), event=choose('无新增模拟事件','主要航线运输受阻','运输限制缓和','供应风险温和升温','风险溢价温和回落');
    return [
      metric('ust','美国 10 年期国债','美国国债收益率',fmt(us)+'%',signed(bp,0)+' bp',Math.abs(bp)>15,'美国 10 年期国债收益率较前一交易日变动绝对值 > 15 bp。',[['期限 / 估值日','10 年 / 2026-12-11'],['前值 / 本值',fmt(prior)+'% / '+fmt(us)+'%'],['可能影响','折现率与外币融资定价变化；核实项目融资结构后再判断。']]),
      metric('spread','中美 10 年期国债利差','中美同期限国债利差',signed(gap,0)+' bp','中国 10Y − 美国 10Y',Math.abs(gap)>235,'同期限中美国债收益率差绝对值 > 235 bp。',[['匹配口径','2026-12-11 同一估值日，均为 10 年期限；人民币与美元债券的本币报价。'],['中国 / 美国',fmt(cn)+'% / '+fmt(us)+'%'],['方向','利差 =（中国 − 美国）× 100；负值表示中国收益率较低。']]),
      metric('geo','地缘事件与大宗商品','地缘与商品传导','原油 '+signed(oilPct,1)+'%','黄金 '+signed(goldPct,1)+'%',Math.abs(oilPct)>5||Math.abs(goldPct)>3,'原油变动绝对值 > 5% 或黄金变动绝对值 > 3%，提示复核相关行业。',[['模拟事件',event],['原油 / 黄金','原油 70.00 → '+fmt(oil)+' 美元/桶；黄金 2600.00 → '+fmt(gold)+' 美元/盎司。'],['原油传导','航线或供给预期 → 原油 → 航空燃油、化工原料与物流成本 → 核实下游项目的运费、采购合同及转嫁能力。'],['黄金传导','避险需求变化 → 黄金 → 金矿收入或珠宝原料成本 → 核实库存、采购与套保情况。'],['关联被投项目（模拟）','海岳装备采购海运服务及石化材料：原油变动通过运费与原材料影响采购预算。星港储能使用镀金连接件：金价变动可能经供应商调价影响零件成本。'],['复核所需依据','逐项目核对采购量、合同调价条款及影响时滞；当前样本未提供采购数量，金额影响待核。']])
    ];
  }
  function markets() {
    const indices=[['sh','上证指数',3240,choose(.82,2.5,-2.6,2,-2)],['chinext','创业板指',2150,choose(-1.24,3.2,-3.4,2,-2)]].map(([id,name,prev,ret])=>{
      const price=prev*(1+ret/100);
      return metric(id,name,'A股指数波动',fmt(price)+' 点',signed(ret)+'%',Math.abs(ret)>2,'指数单日涨跌幅绝对值 > 2%。',[['样本日','2026-12-11'],['前收盘 / 收盘',fmt(prev)+' / '+fmt(price)+' 点'],['日涨跌幅',signed(pct(price,prev))+'%']],{target:name});
    });
    const stocks=holdings.map(({name,price,code},i)=>{
      const total=choose([21,-12,6,-3,9,-5][i%6],24+i,-24-i,20,-20);
      const daily=choose([21,-12,6,-3,9,-5][i%6],21+i,-21-i,20,-20);
      const dailyStress=i===1 || i===3;
      const closes=dates.map((_,j)=>dailyStress?price*(1+daily/100)**j:price*(1+total*j/300));
      const ret=pct(closes[3],closes[0]), returns=closes.slice(1).map((x,j)=>pct(x,closes[j]));
      const alert=stockMode==='total'?Math.abs(ret)>20:returns.every(x=>x>20)||returns.every(x=>x< -20);
      const rule=stockMode==='total'?'三个连续交易日累计涨跌幅绝对值严格 > 20%。以末日收盘价除以窗口前收盘价减 1，等于 ±20% 不触发。':'三个连续交易日的每日涨幅均严格 > 20%，或每日跌幅均严格 > 20%；等于 ±20% 不触发。';
      return metric('stock'+i,name,'持仓三日涨跌幅',stockMode==='total'?signed(ret)+'%':returns.map(x=>signed(x,1)+'%').join(' / '),stockMode==='total'?'连续三日累计':'逐日同向比较',alert,rule,[['标的 / 时间',code+'，2026-12-08 至 12-11'],['四个交易日收盘价',dates.map((dt,j)=>dt+' '+fmt(closes[j],4)).join('，')],['逐日涨跌幅',returns.map(x=>signed(x)+'%').join('，')],['三日累计',signed(ret)+'%'],['价格口径','同一复权口径的模拟连续交易日。切换口径使用同一组收盘价；极端数值用于压力测试，未模拟各板块涨跌停限制。']],{target:name});
    });
    return [...indices,...stocks];
  }
  function forecasts() {
    const stocks=holdings.slice(0,2);
    return stocks.flatMap(({name,price},i)=>['机构甲','机构乙'].map((inst,j)=>{
      const eps=4+i+j*.3, basePrice=price*1.1, change=choose(i===0&&j===0?-12:3,14+j,-14-j,10,-10), tChange=choose(-3,12,-14,10,-10);
      const rates=['中性','增持','买入'], rating=choose(j===0?0:1,2,0,1,1);
      const hist=[['2026-10-12',eps*.98,basePrice*.99,1],['2026-11-12',eps,basePrice,1],['2026-12-11',eps*(1+change/100),basePrice*(1+tChange/100),rating]];
      const epsDelta=pct(hist[2][1],hist[1][1]), ptDelta=pct(hist[2][2],hist[1][2]), downgrade=rating<hist[1][3];
      return metric('fc'+i+j,name+' · '+inst,'卖方盈利预测与评级','EPS '+fmt(hist[2][1],3),'修订 '+signed(epsDelta,1)+'%',epsDelta<=-10||ptDelta<=-10||downgrade,'同机构、同标的、同预测财年。EPS 或目标价较上次下调 ≥ 10%，或评级下调，即提示项目退出复核。',
        [['对照口径','预测财年 2027，不同机构分别比较；评级顺序为中性、增持、买入。'],['EPS 修订 / 目标价修订',signed(epsDelta)+'% / '+signed(ptDelta)+'%'],['评级变化',rates[1]+' → '+rates[rating]],['退出联动','复核估值假设及退出计划后，可沿用现有退出提醒登记复核日期。']],{target:name,forecast:hist.map(([dt,e,p,r])=>[dt,inst,'FY2027',fmt(e,3),fmt(p),rates[r]])});
    }));
  }
  const models={macro:macros,liquidity:liquid,global:world,market:markets,forecast:forecasts};

  const byId = id => document.getElementById(id);
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const control = (label, attr, val, cls) => {
    const el=node('button',label,cls); el.type='button'; el.setAttribute(attr,val); return el;
  };
  const modules = [
    {host: 'monitorMacroSignals', key: 'macro'},
    {host: 'monitorLiquiditySignals', key: 'liquidity'},
    {host: 'monitorMarketSignals', key: 'market', fold: '指数与持仓预警规则'},
    {host: 'monitorGlobalSignals', key: 'global', fold: '全球利率与商品传导'},
    {host: 'monitorForecastSignals', key: 'forecast', fold: '机构预测与退出复核'}
  ];
  const statusText = metric => metric.snapshot ? '快照' : metric.alert ? '预警' : '正常';
  const status = metric => node('span',statusText(metric),'mw-status '+(metric.snapshot ? 'mw-neutral' : metric.alert ? 'mw-risk' : 'mw-ok'));
  const cpi = {
    id: 'cpi', title: 'CPI 同比', indicator: 'CPI', value: '0.8%', reference: '原有示例快照',
    snapshot: true, fields: [['指标口径','居民消费价格指数同比变化。'],['数据说明','示例快照未标注统计期、市场预期及历史差值。']],
    rule: '本条快照未设置预警阈值。'
  };
  function measurements(key) {
    const metrics = models[key]();
    if (key === 'macro') metrics.splice(1,0,cpi);
    return metrics;
  }
  function grid(headers,rows) {
    const frame=node('div',undefined,'mw-scroll'), table=node('table',undefined,'mw-table');
    const head=table.createTHead().insertRow(), body=table.createTBody();
    for(const label of headers) {const th=node('th',label);th.scope='col';head.append(th);}
    for(const row of rows) {
      const tr=body.insertRow();
      for(const cell of row) {
        const td=tr.insertCell();
        if(cell instanceof Node)td.append(cell);else td.textContent=cell;
      }
    }
    frame.append(table);
    return frame;
  }
  // The same dialog works from each business card while keeping the underlying page compact.
  const dialog = node('dialog',undefined,'mw mw-dialog');
  dialog.id='monitorIndicatorDetail';
  dialog.setAttribute('aria-labelledby','monitorIndicatorTitle');
  const detailBox = node('div',undefined,'mw-dialog-body');
  dialog.append(detailBox);
  page.append(dialog);
  let activeModule=null, activeMetric=null;
  function openDetail(group, metric) {
    activeModule=group;activeMetric=metric;
    const head=node('header',undefined,'mw-detailhead'), title=node('h4',metric.title,'mw-title');
    title.id='monitorIndicatorTitle';
    const badge=node('div',undefined,'mw-detailname');
    badge.append(title,status(metric));
    const close=control('关闭','data-mw-close','','mw-link');
    head.append(badge,close);
    const terms=node('dl',undefined,'mw-terms');
    for(const [key,val] of [['判定规则',metric.rule],...metric.fields]) {
      const pair=node('div');pair.append(node('dt',key),node('dd',val));terms.append(pair);
    }
    detailBox.replaceChildren(head,node('p',(metric.snapshot?'指标快照':'示例数据 · 2026-12-11 · '+scenarios[scenario]),'mw-byline'),terms);
    if(metric.exposures) detailBox.append(node('h5','项目外币敞口与折算影响（示例）'),grid(['模拟项目','回款（万美元）','采购（万美元）','债务（万美元）','净敞口（万美元）','折算影响（万元人民币）'],metric.exposures));
    if(metric.forecast) detailBox.append(node('h5','同机构预测修订记录'),grid(['记录日期','机构','预测财年','EPS（元/股）','目标价（元）','评级'],metric.forecast));
    const actions=node('div',undefined,'mw-actions');
    actions.append(control('配置监控任务','data-mw-task',metric.id,'mw-primary'));
    if(metric.forecast)actions.append(control('登记退出复核提醒','data-mw-exit',metric.id,'mw-secondary'));
    detailBox.append(actions);
    dialog.showModal();
    detailBox.scrollTop=0;
    close.focus({preventScroll:true});
  }
  dialog.addEventListener('click',event=>{
    if(event.target===dialog){dialog.close();return;}
    const btn=event.target.closest('button');
    if(!btn)return;
    if(btn.hasAttribute('data-mw-close'))dialog.close();
    else if(activeMetric && btn.hasAttribute('data-mw-task')){
      dialog.close();
      configure(activeMetric,activeModule);
    } else if(activeMetric?.forecast && btn.hasAttribute('data-mw-exit')){
      dialog.close();
      exitReminder(activeMetric);
    }
  });
  function metricButtons(metrics) {
    const list=node('div',undefined,'mw-cards');
    for(const metric of metrics){
      const btn=control('','data-mw-open',metric.id,'mw-metric');
      btn.setAttribute('aria-haspopup','dialog');
      btn.setAttribute('aria-controls',dialog.id);
      btn.setAttribute('aria-label',metric.title+'，'+metric.value+'，'+statusText(metric)+'，查看依据');
      const label=node('span',metric.title,'mw-metric-name');
      const chevron=node('i',undefined,'fas fa-chevron-right mw-chevron');
      chevron.setAttribute('aria-hidden','true');label.append(chevron);
      const reading=node('span',undefined,'mw-reading');
      reading.append(node('strong',metric.value),status(metric));
      btn.append(label,reading,node('small',metric.reference,'mw-reference'));
      list.append(btn);
    }
    return list;
  }
  function metricTable(metrics) {
    const rows=metrics.map(m=>{
      const btn=control('查看依据','data-mw-open',m.id,'mw-link');
      btn.setAttribute('aria-haspopup','dialog');
      btn.setAttribute('aria-controls',dialog.id);
      btn.setAttribute('aria-label','查看'+m.title+'的依据');
      return [m.title,m.value,m.reference,status(m),btn];
    });
    return grid(['监测项','观测值','对照口径 / 变化','状态','操作'],rows);
  }
  function selectControl(label,options,attr){
    const wrap=node('label',undefined,'mw-control');
    const select=node('select');select.setAttribute(attr,'');
    for(const [key,text] of Object.entries(options))select.add(new Option(text,key));
    wrap.append(node('span',label),select);
    return wrap;
  }
  const panels = [];
  function mount(config) {
    const host=byId(config.host);
    if(!host)return;
    const key=config.key;
    host.classList.add('mw','mw-module');
    const body=node('div',undefined,'mw-body');
    if(config.fold) {
      const fold=node('details',undefined,'mw-fold'), summary=node('summary',config.fold);
      fold.append(summary,body);host.append(fold);
    } else host.append(body);
    const tools=node('div',undefined,'mw-tools');
    const scenarioControl=selectControl('示例情景',scenarios,'data-mw-scenario');
    const alertLabel=node('label',undefined,'mw-toggle'), alertInput=node('input');
    alertInput.type='checkbox';alertInput.setAttribute('data-mw-alerts','');
    alertLabel.append(alertInput,'仅预警');
    tools.append(scenarioControl,alertLabel);
    if(key==='market')tools.append(selectControl('持仓口径',{total:'三日累计',each:'连续三日每日同向超限'},'data-mw-stock-mode'));
    const ledger=node('div',undefined,'mw-ledger'); ledger.setAttribute('data-mw-ledger',key);
    body.append(tools,ledger);
    const scenarioPicker=scenarioControl.querySelector('select');
    function render() {
      const all=measurements(key), metrics=alertInput.checked?all.filter(m=>m.alert):all;
      scenarioPicker.value=scenario;
      ledger.replaceChildren(metrics.length ? (config.fold ? metricTable(metrics) : metricButtons(metrics)) : node('p','当前情景没有触发预警的指标。','mw-empty'));
    }
    host.addEventListener('change',event=>{
      if(event.target===scenarioPicker){
        scenario=scenarioPicker.value;
        for(const panel of panels)panel();
      } else {
        if(event.target.hasAttribute('data-mw-stock-mode'))stockMode=event.target.value;
        render();
      }
    });
    host.addEventListener('click',event=>{
      const btn=event.target.closest('[data-mw-open]');
      if(!btn)return;
      const m=measurements(key).find(metric=>metric.id===btn.dataset.mwOpen);
      if(m)openDetail(key,m);
    });
    panels.push(render);
    render();
  }


  const originalModal=window.showModal;
  function catalog() {
    const container=byId('taskIndicatorGroup');
    if(!container)return;
    const values=new Set(Array.from(container.querySelectorAll('input'),el=>el.value));
    const add = label=>{
      if(values.has(label))return;
      const input=node('input');input.type='checkbox';input.value=label;input.className='rounded text-primary-600';
      const caption=node('label',undefined,'flex items-center gap-2 p-2 border border-secondary-200 dark:border-secondary-600 rounded-lg cursor-pointer');
      caption.append(input,node('span',label,'text-sm dark:text-white'));container.append(caption);values.add(label);
    };
    for(const key of Object.keys(models))for(const m of measurements(key))add(m.indicator);
    // Preserve previously saved indicator names when an older task is reopened.
    for(const label of document.querySelectorAll('#setting-monitor-tasks tbody td:nth-child(2) span'))add(label.textContent.trim());
  }
  if(typeof originalModal==='function')window.showModal=function(kind,...args) {
    const result=originalModal.call(this,kind,...args);
    if(kind==='addMonitorTask')catalog();
    return result;
  };
  function configure(m,group) {
    window.showModal('addMonitorTask');
    const inputs=byId('taskIndicatorGroup')?.querySelectorAll('input');
    if(!inputs)return;
    for(const input of inputs)input.checked=input.value===m.indicator;
    byId('newTaskName').value=m.title+'监测';
    byId('newTaskTarget').value=m.target||m.title;
    byId('newTaskThreshold').value=m.snapshot?'':m.rule;
    byId('newTaskDesc').value='智能监测示例规则，情景为'+scenarios[scenario]+'。';
    byId('newTaskFreq').value=group==='macro'?'每周':'每日';
  }
  function exitReminder(m) {
    window.showModal('addExitTask');
    const modal=byId('modalContent'),target=modal?.querySelector('input[type="text"]'),type=modal?.querySelector('select'),note=modal?.querySelector('textarea');
    if(target)target.value=m.target;
    if(type && Array.from(type.options).some(o=>o.value==='自定义'))type.value='自定义';
    if(note)note.value='退出复核（示例情景）：'+m.title+'；'+m.fields[1][1]+'；评级 '+m.fields[2][1]+'。请核实持仓、估值和退出安排。';
  }
  modules.forEach(mount);
})();
