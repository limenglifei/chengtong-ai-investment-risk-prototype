(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const page = byId('page-monitoring');
  if (!page || byId('monitorIndicatorDetail')) return;

  const fx = Object.freeze({
    asOf: '2026-12-14',
    source: '中国人民银行 · 中国外汇交易中心中间价公告',
    url: 'https://www.pbc.gov.cn/zhengcehuobisi/125207/125217/125925/2026121408591640800/index.html',
    rates: Object.freeze({ CNY: 1, USD: 6.7057, EUR: 7.2204, HKD: 0.85640 })
  });
  window.investMonitorFx = fx;
  const macro = [
    {
      id: 'gdp', title: 'GDP 同比', indicator: 'GDP 同比', value: '4.5%', reference: '2026 年第三季度',
      period: '2026 年第三季度（初步核算）', definition: '比较本季度与上年同季度的国内生产总值，增长速度按不变价格计算。',
      unit: '百分比（%）', reading: '第三季度实际经济产出比上年同季度增长 4.5%。',
      source: '国家统计局 · 三季度国内生产总值初步核算结果', url: 'https://www.stats.gov.cn/sj/zxfb/202610/t20261020_1965658.html'
    },
    {
      id: 'cpi', title: 'CPI 同比', indicator: 'CPI', value: '0.6%', reference: '2026 年 11 月',
      period: '2026 年 11 月', definition: '居民消费价格指数（CPI）反映居民购买的消费品和服务价格水平的变动。',
      unit: '同比涨跌幅（%）', reading: '11 月居民消费价格比上年同月上涨 0.6%，比上月下降 0.2%。',
      source: '国家统计局 · 11 月份居民消费价格', url: 'https://www.stats.gov.cn/sj/zxfb/202612/t20261209_1966050.html'
    },
    {
      id: 'pmi', title: '制造业 PMI', indicator: '制造业 PMI', value: '49.4%', reference: '2026 年 11 月 · 低于 50%',
      period: '2026 年 11 月', definition: '制造业采购经理指数（PMI）根据企业对生产、新订单等活动的月度调查编制。',
      unit: '扩散指数（%），50% 是临界点。', reading: '本月比上月回升 0.1 个百分点，仍在 50% 临界点以下。',
      rule: '制造业 PMI 低于 50% 时提醒。', alert: true,
      source: '国家统计局 · 中国采购经理指数运行情况', url: 'https://www.stats.gov.cn/sj/zxfbhjd/202611/t20261130_1965955.html'
    },
    {
      id: 'credit', title: '社会融资规模增量', indicator: '社会融资规模增量', value: '30.21 万亿元', reference: '2026 年 1—11 月累计',
      period: '2026 年 1—11 月累计（初步统计）', definition: '实体经济在统计期内从金融体系获得的资金增量，含贷款、债券等融资。',
      unit: '万亿元人民币', reading: '前 11 个月累计新增融资 30.21 万亿元，比上年同期少 3.18 万亿元。',
      source: '中国人民银行 · 11 月金融统计数据报告（澎湃新闻转载）', url: 'https://www.thepaper.cn/newsDetail_forward_34696253'
    }
  ];
  function currencyMetric(code, name) {
    const rate = fx.rates[code];
    const title = name + '兑人民币';
    const pair = code + '/CNY';
    const formatted = rate.toFixed(code === 'HKD' ? 5 : 4);
    return {
      id: code.toLowerCase(), title, indicator: title + '（' + pair + '）',
      value: formatted, reference: fx.asOf + ' · ' + pair,
      period: fx.asOf, definition: '银行间外汇市场公布的参考中间价，表示 1 单位' + name + '对应的人民币金额。',
      unit: '元人民币 / 1 ' + name, reading: '按当日中间价，100 ' + name + ' × ' + formatted + ' ≈ ' + (100 * rate).toFixed(2) + ' 元人民币。',
      source: fx.source, url: fx.url
    };
  }
  const funding = [
    currencyMetric('USD', '美元'), currencyMetric('EUR', '欧元'), currencyMetric('HKD', '港元'),
    {
      id: 'dr', title: '七天资金利率', indicator: 'DR007', value: '1.2731%', reference: '2026-12-11 · DR007',
      period: '2026-12-11', definition: 'DR007 是银行间存款类金融机构以利率债作质押的七天回购成交加权平均利率。',
      unit: '年化利率（%）', reading: '当日 DR007 为 1.2731%。利率上升时，成交资金的加权平均借入成本上升。',
      source: '国际金融要情 · 12 月 11 日货币市场利率', url: 'https://fund.eastmoney.com/a/202612123953961353.html'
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
    const rows = [['观察期', metric.period], ['发布值', metric.value], ...explanation(metric)];
    if (metric.rule) rows.push(['监测条件', metric.rule]);
    const source = node('a', metric.source + ' ↗', 'mw-link');
    source.href = metric.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    const actions = node('div', undefined, 'mw-actions');
    const addTask = control('配置监控任务', 'data-mw-task', metric.id, 'mw-primary');
    addTask.addEventListener('click', () => { dialog.close(); configure(metric, group); });
    actions.append(addTask);
    detailBox.replaceChildren(head, notes(rows, 'mw-terms'), source, actions);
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
    tools.append(node('span', group.key === 'macro' ? '按统计期列示' : '按公布日列示'));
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
