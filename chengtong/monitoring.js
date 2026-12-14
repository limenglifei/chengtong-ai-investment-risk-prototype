(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const page = byId('page-monitoring');
  if (!page || byId('monitorIndicatorDetail')) return;

  // Quoted as CNY per unit of currency. The converter reads the same snapshot.
  const fx = Object.freeze({
    asOf: '2026-12-11',
    rates: Object.freeze({ CNY: 1, USD: 7.18, EUR: 7.56, HKD: 0.92 })
  });
  window.investMonitorFx = fx;
  const snapshotLabel = '示例快照 · ' + fx.asOf;
  const quarter = '2026 年第三季度';
  const month = '2026 年 11 月';
  const macro = [
    {
      id: 'gdp', title: 'GDP 同比', indicator: 'GDP 同比预期差', value: '5.2%', reference: '第三季度 · 经济增长',
      period: quarter, definition: '国内生产总值（GDP）同比增速，按不变价格比较本季度与上年同一季度的经济产出。',
      unit: '百分比（%）', reading: '5.2% 表示剔除价格变化后，经济产出比上年同季增加 5.2%。',
      rule: '实际增速与同期预期的差距绝对值大于近五期预期差的样本标准差时提醒。',
      alert: true, fields: [['同期预期（示例）','4.9%，本期高出 0.3 个百分点。'],['预警依据','近五季预期差分别为 −0.2、+0.2、0、−0.2、+0.2 个百分点，样本标准差为 0.2 个百分点。']]
    },
    {
      id: 'cpi', title: 'CPI 同比', indicator: 'CPI', value: '0.8%', reference: '11 月 · 消费价格',
      period: month, definition: '居民消费价格指数（CPI）同比涨幅，衡量一篮子消费品和服务的价格相对上年同月的变化。',
      unit: '百分比（%）', reading: '0.8% 表示这篮子商品和服务的平均价格比上年同月高 0.8%。'
    },
    {
      id: 'pmi', title: '制造业 PMI', indicator: '制造业 PMI预期差', value: '50.05%', reference: '11 月 · 略高于 50% 分界线',
      period: month, definition: '制造业采购经理指数（PMI）汇总企业对生产、新订单、就业等经营活动的月度调查结果。',
      unit: '指数以百分数表示，50% 为扩张与收缩的分界线。', reading: '本月为 50.05%，略高于 50%，说明制造业总体活动较上月轻微扩张。',
      rule: '实际指数与同期预期的差距绝对值大于近五期预期差的样本标准差时提醒。',
      fields: [['同期预期（示例）','50.40%，本期低 0.35 个百分点。'],['规则比较','近五期预期差为 −0.6、+0.6、0、−0.6、+0.6 个百分点。0.35 个百分点低于样本标准差 0.60 个百分点。']]
    },
    {
      id: 'credit', title: '社会融资规模增量', indicator: '社会融资规模增量预期差', value: '1.92 万亿元', reference: '11 月 · 实体经济新增融资',
      period: month, definition: '一定时期内实体经济从金融体系获得的新增资金，包含贷款、债券融资等。',
      unit: '万亿元人民币，按月统计。', reading: '1.92 万亿元表示实体经济本月新增融资约 19,200 亿元。可与上年同月的新增融资额比较。',
      rule: '当月增量与同期预期的差距绝对值大于近五期预期差的样本标准差时提醒。',
      fields: [['同期预期（示例）','2.10 万亿元，本期少 0.18 万亿元。'],['规则比较','近五期预期差为 −0.24、+0.24、0、−0.24、+0.24 万亿元。0.18 万亿元低于样本标准差 0.24 万亿元。']]
    }
  ];
  function currencyMetric(code, name) {
    const rate = fx.rates[code];
    const title = name + '兑人民币';
    const pair = code + '/CNY';
    return {
      id: code.toLowerCase(), title, indicator: title + '（' + pair + '）',
      value: rate.toFixed(4), reference: pair + ' · 元人民币/' + name,
      period: fx.asOf, definition: '每 1 ' + name + '可兑换的人民币金额。' + pair + ' 的数值越高，兑换同额' + name + '所需的人民币越多。',
      unit: '元人民币 / 1 ' + name, reading: '按示例价，100 ' + name + ' × ' + rate.toFixed(4) + ' = ' + (100 * rate).toFixed(2) + ' 元人民币。',
      fields: [['换算方法','外币金额 × 汇率 = 人民币金额；人民币金额 ÷ 汇率 = 外币金额。']]
    };
  }
  const funding = [
    currencyMetric('USD', '美元'), currencyMetric('EUR', '欧元'), currencyMetric('HKD', '港元'),
    {
      id: 'dr', title: '七天资金利率', indicator: 'DR007 偏离度', value: '1.62%', reference: 'DR007 · 银行间资金成本',
      period: fx.asOf, definition: 'DR007 是银行间市场存款类金融机构之间以利率债作质押、借入七天资金的成交加权平均利率。',
      unit: '年化百分比（%）。利差以基点（bp）表示，1 个基点等于 0.01 个百分点。',
      reading: '1.62% 为七天借款折算的年利率。利率上升通常表示短期资金变贵。外币换算使用旁边的币种汇率。',
      rule: 'DR007 与七天逆回购参考利率的差距绝对值大于 20 个基点时提醒。',
      fields: [['参考利率（示例）','七天逆回购参考利率为 1.50%。'],['规则比较','本期利差为 12 个基点，低于 20 个基点的示例阈值。']]
    }
  ];
  const modules = [
    { host: 'monitorMacroSignals', key: 'macro', metrics: macro },
    { host: 'monitorLiquiditySignals', key: 'liquidity', metrics: funding }
  ];

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function control(label, attr, val, cls) {
    const el = node('button', label, cls);
    el.type = 'button';
    el.setAttribute(attr, val);
    return el;
  }
  function notes(rows, cls) {
    const dl = node('dl', undefined, cls);
    for (const [key, val] of rows) {
      const pair = node('div');
      pair.append(node('dt', key), node('dd', val));
      dl.append(pair);
    }
    return dl;
  }
  function explanation(metric) {
    return [['含义', metric.definition], ['单位', metric.unit], ['怎么看', metric.reading]];
  }

  // Keep help out of the card button and outside scrolling/layout containers.
  const tip = node('div', undefined, 'mw mw-tooltip');
  tip.id = 'monitorMetricHelp';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let activeHelp = null;
  let pinned = false;
  let hideTimer = 0;
  function hideHelp() {
    clearTimeout(hideTimer);
    if (activeHelp) {
      activeHelp.setAttribute('aria-expanded', 'false');
      activeHelp.removeAttribute('aria-describedby');
    }
    activeHelp = null;
    pinned = false;
    tip.hidden = true;
  }
  function positionHelp() {
    if (!activeHelp) return;
    const anchor = activeHelp.getBoundingClientRect();
    const space = 8;
    const bottom = document.documentElement.clientHeight;
    const width = document.documentElement.clientWidth;
    if (anchor.bottom < 0 || anchor.top > bottom || !activeHelp.getClientRects().length) {
      hideHelp();
      return;
    }
    const top = anchor.bottom + space + tip.offsetHeight <= bottom ? anchor.bottom + space : anchor.top - space - tip.offsetHeight;
    tip.style.top = Math.max(space, Math.min(top, bottom - tip.offsetHeight - space)) + 'px';
    tip.style.left = Math.max(space, Math.min(anchor.right - tip.offsetWidth, width - tip.offsetWidth - space)) + 'px';
  }
  function showHelp(button, metric) {
    clearTimeout(hideTimer);
    if (activeHelp === button) return;
    hideHelp();
    activeHelp = button;
    tip.replaceChildren(node('strong', metric.title), notes(explanation(metric), 'mw-help-terms'));
    tip.hidden = false;
    button.setAttribute('aria-describedby', tip.id);
    button.setAttribute('aria-expanded', 'true');
    positionHelp();
  }
  function scheduleHide() {
    if (pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pinned && !tip.matches(':hover') && activeHelp !== document.activeElement) hideHelp();
    }, 150);
  }
  function helpButton(metric) {
    const btn = control('?', 'data-mw-help', metric.id, 'mw-help');
    btn.setAttribute('aria-label', metric.title + '指标说明');
    btn.setAttribute('aria-controls', tip.id);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHelp(btn, metric); });
    btn.addEventListener('pointerleave', scheduleHide);
    btn.addEventListener('focus', () => showHelp(btn, metric));
    btn.addEventListener('blur', () => { if (activeHelp === btn) hideHelp(); });
    btn.addEventListener('click', () => {
      if (activeHelp === btn && pinned) { hideHelp(); return; }
      showHelp(btn, metric);
      pinned = true;
    });
    return btn;
  }
  tip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  tip.addEventListener('pointerleave', scheduleHide);
  document.addEventListener('pointerdown', e => {
    if (activeHelp && !activeHelp.contains(e.target) && !tip.contains(e.target)) hideHelp();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && activeHelp) hideHelp(); });
  window.addEventListener('scroll', positionHelp, true);
  window.addEventListener('resize', positionHelp);
  window.addEventListener('hashchange', hideHelp);

  const dialog = node('dialog', undefined, 'mw mw-dialog');
  dialog.id = 'monitorIndicatorDetail';
  dialog.setAttribute('aria-labelledby', 'monitorIndicatorTitle');
  const detailBox = node('div', undefined, 'mw-dialog-body');
  dialog.append(detailBox);
  page.append(dialog);
  function openDetail(group, metric) {
    hideHelp();
    const head = node('header', undefined, 'mw-detailhead');
    const title = node('h4', metric.title, 'mw-title');
    title.id = 'monitorIndicatorTitle';
    const name = node('div', undefined, 'mw-detailname');
    name.append(title);
    if (metric.alert) name.append(node('span', '预警', 'mw-status mw-risk'));
    const close = control('关闭', 'data-mw-close', '', 'mw-link');
    close.addEventListener('click', () => dialog.close());
    head.append(name, close);
    const rows = [['观察期', metric.period], ['示例读数', metric.value], ...explanation(metric), ...(metric.fields || [])];
    if (metric.id === 'usd') {
      const priorRate = 7.16;
      rows.push(['项目折算示例', '假设美元兑人民币从 ' + priorRate.toFixed(4) + ' 升至 ' + fx.rates.USD.toFixed(4) + '。净美元敞口等于预计回款减采购支出和还债金额。']);
      for (const [project, receipts, costs, debt] of [['海岳装备', 80, 30, 10], ['星港储能', 15, 55, 20]]) {
        const net = receipts - costs - debt;
        const change = net * (fx.rates.USD - priorRate);
        rows.push([project + '（模拟项目）', '回款 ' + receipts + '、采购 ' + costs + '、还债 ' + debt + ' 万美元，净敞口为 ' + net + ' 万美元。按此汇率变化折算，人民币金额' + (change < 0 ? '减少 ' : '增加 ') + Math.abs(change).toFixed(2) + ' 万元。']);
      }
    }
    if (metric.rule) rows.push(['示例提醒条件', metric.rule]);
    const actions = node('div', undefined, 'mw-actions');
    const addTask = control('配置监控任务', 'data-mw-task', metric.id, 'mw-primary');
    addTask.addEventListener('click', () => { dialog.close(); configure(metric, group); });
    actions.append(addTask);
    detailBox.replaceChildren(head, node('p', snapshotLabel, 'mw-byline'), notes(rows, 'mw-terms'), actions);
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({preventScroll:true});
  }
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  function metricCards(metrics, group) {
    const list = node('div', undefined, 'mw-cards');
    for (const metric of metrics) {
      const card = node('div', undefined, 'mw-metric-frame');
      const btn = control('', 'data-mw-open', metric.id, 'mw-metric');
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-controls', dialog.id);
      btn.setAttribute('aria-label', metric.title + '，' + metric.value + '，查看明细');
      btn.addEventListener('click', () => openDetail(group, metric));
      const reading = node('span', undefined, 'mw-reading');
      reading.append(node('strong', metric.value));
      if (metric.alert) reading.append(node('span', '预警', 'mw-status mw-risk'));
      btn.append(node('span', metric.title, 'mw-metric-name'), reading, node('small', metric.reference, 'mw-reference'));
      card.append(btn, helpButton(metric));
      list.append(card);
    }
    return list;
  }
  function mount(group) {
    const host = byId(group.host);
    if (!host) return;
    host.classList.add('mw', 'mw-module');
    const tools = node('div', undefined, 'mw-tools');
    tools.append(node('span', snapshotLabel));
    const ledger = node('div', undefined, 'mw-ledger');
    ledger.setAttribute('data-mw-ledger', group.key);
    ledger.append(metricCards(group.metrics, group.key));
    if (group.metrics.some(m => m.alert)) {
      const label = node('label', undefined, 'mw-toggle');
      const input = node('input');
      input.type = 'checkbox';
      input.setAttribute('data-mw-alerts', '');
      input.addEventListener('change', () => {
        hideHelp();
        ledger.replaceChildren(metricCards(input.checked ? group.metrics.filter(m => m.alert) : group.metrics, group.key));
      });
      label.append(input, '仅预警');
      tools.append(label);
    }
    host.append(tools, ledger);
  }

  const originalModal = window.showModal;
  function catalog() {
    const container = byId('taskIndicatorGroup');
    if (!container) return;
    const existing = new Set(Array.from(container.querySelectorAll('input'), el => el.value));
    for (const group of modules) for (const metric of group.metrics) {
      if (existing.has(metric.indicator)) continue;
      const input = node('input');
      input.type = 'checkbox';
      input.value = metric.indicator;
      input.className = 'rounded text-primary-600';
      const label = node('label', undefined, 'flex items-center gap-2 p-2 border border-secondary-200 dark:border-secondary-600 rounded-lg cursor-pointer');
      label.append(input, node('span', metric.indicator, 'text-sm dark:text-white'));
      container.append(label);
      existing.add(metric.indicator);
    }
  }
  if (typeof originalModal === 'function') window.showModal = function(kind, ...args) {
    const result = originalModal.call(this, kind, ...args);
    if (kind === 'addMonitorTask') catalog();
    return result;
  };
  function configure(metric, group) {
    window.showModal('addMonitorTask');
    const inputs = byId('taskIndicatorGroup')?.querySelectorAll('input');
    if (!inputs) return;
    for (const input of inputs) input.checked = input.value === metric.indicator;
    byId('newTaskName').value = metric.title + '监测';
    byId('newTaskTarget').value = metric.title;
    byId('newTaskThreshold').value = metric.rule || '';
    byId('newTaskDesc').value = '跟踪' + metric.title + '。' + metric.definition;
    byId('newTaskFreq').value = group === 'macro' ? '每周' : '每日';
  }
  modules.forEach(mount);
})();
