/* Local research material, financial comparison and due-diligence workflows. */
(() => {
    'use strict';
    const id = key => document.getElementById(key);
    if (!id('research-writing') || id('ra-dupont')) return;
    function el(tag, value, cls) {
        const item = document.createElement(tag);
        if (value != null) item.textContent = value;
        if (cls) item.className = cls;
        return item;
    }
    function action(label, run, primary = false) {
        const item = el('button', label, primary ? 'ra-btn ra-primary' : 'ra-btn');
        item.type = 'button';
        item.addEventListener('click', run);
        return item;
    }
    function field(title, control) {
        const label = el('label', null, 'ra-field');
        label.append(el('span', title), control);
        return label;
    }
    function input(value = '', type = 'text') {
        const control = el('input');
        control.type = type;
        control.value = value;
        return control;
    }
    function select(values, current = values[0]) {
        const control = el('select');
        for (const v of values) control.add(new Option(v, v));
        control.value = current;
        return control;
    }
    function group(...children) {
        const wrap = el('div', null, 'ra-actions');
        wrap.append(...children);
        return wrap;
    }
    function note(value) { return el('p', value, 'ra-note'); }
    function fold(key, title, explanation) {
        const panel = el('details', null, 'ra-panel');
        panel.id = key;
        const summary = el('summary', title);
        const body = el('div', null, 'ra-body');
        if (explanation) body.append(note(explanation));
        panel.append(summary, body);
        return [panel, body];
    }
    function reportSection(key, title, explanation) {
        const section = el('section', null, 'ra-panel ra-report-section');
        section.id = key;
        const heading = el('h3', title);
        heading.id = key + '-title';
        section.setAttribute('aria-labelledby', heading.id);
        const body = el('div', null, 'ra-body');
        body.append(note(explanation));
        section.append(heading, body);
        return [section, body];
    }
    function table(headers, rows) {
        const out = el('table', null, 'ra-table');
        const head = out.createTHead().insertRow();
        for (const title of headers) head.append(el('th', title));
        const body = out.createTBody();
        for (const row of rows) {
            const tr = body.insertRow();
            for (const value of row) {
                const cell = el('td');
                if (value instanceof Node) cell.append(value);
                else cell.textContent = value;
                tr.append(cell);
            }
        }
        const wrap = el('div', null, 'ra-scroll');
        wrap.append(out);
        return wrap;
    }

    const [financePanel, financeBody] = fold('ra-dupont', '财报录入与杜邦分析', '按合并财报口径填写，金额单位为万元。总资产与股东权益取期初、期末均值。此处支持本地录入与财报摘录识别，外部财报接口待接入。');
    const benchmarkButton = id('benchmark-form').querySelector('button[onclick*="generateBenchmarkReport"]');
    (benchmarkButton.closest('.scenario-actions') || benchmarkButton).before(financePanel);
    const financeInputs = el('div', null, 'ra-company-list');
    const financeResult = el('div', null, 'ra-results');
    const financeStatus = note('');
    financeStatus.setAttribute('role', 'status');
    const accounts = new Map();
    const columns = [
        ['revenue', '营业收入'], ['profit', '净利润'], ['openAssets', '期初总资产'], ['closeAssets', '期末总资产'],
        ['openEquity', '期初股东权益'], ['closeEquity', '期末股东权益']
    ];
    function companyNames() {
        return [id('benchTarget').value.trim(), ...[...document.querySelectorAll('#benchPeerDropdown input:checked')].map(box => box.value)];
    }
    function uniqueCompanies() { return [...new Set(companyNames().filter(Boolean))]; }
    function account(name) {
        if (!accounts.has(name)) accounts.set(name, {period:'', currency:'人民币', source:''});
        return accounts.get(name);
    }
    function number(value) {
        if (value == null || String(value).trim() === '') return null;
        const n = Number(value);
        return Number.isFinite(n) ? n : null;
    }
    function ratios(row) {
        const mean = (a, b) => a !== null && b !== null ? (a + b) / 2 : null;
        const ratio = (a, b) => a !== null && b !== null && b > 0 ? a / b : null;
        const [revenue, profit, ab, ae, eb, ee] = columns.map(([key]) => number(row[key]));
        const assets = mean(ab, ae);
        const equity = mean(eb, ee);
        const margin = ratio(profit, revenue);
        const turn = ratio(revenue, assets);
        const mult = ratio(assets, equity);
        const roe = [margin, turn, mult].every(v => v !== null) ? margin * turn * mult : null;
        return [margin, turn, mult, roe];
    }
    const pct = x => x == null ? '—' : (x * 100).toFixed(2) + '%';
    const times = x => x == null ? '—' : x.toFixed(2);
    function hasBasis(row) { return row.period.trim() && row.source.trim(); }
    function financialRows() {
        const targetName = id('benchTarget').value.trim();
        const target = account(targetName);
        const targetRoe = ratios(target)[3];
        return uniqueCompanies().map(name => {
            const row = account(name);
            const [m,t,e,r] = ratios(row);
            let comparison;
            if (!hasBasis(row) || !targetName || !hasBasis(target)) comparison = '待补期间或来源';
            else if (row.period.trim() !== target.period.trim() || row.currency !== target.currency) comparison = '期间或币种不一致';
            else if (r == null || targetRoe == null) comparison = '待补数据或分母无效';
            else if (name === targetName) comparison = '标的基准';
            else comparison = ((r - targetRoe) * 100).toFixed(2) + ' 个百分点';
            return [name, row.period || '待填', row.currency, pct(m), times(t), times(e), pct(r), comparison, row.sourceUrl ? sourceLink(row.source, row.sourceUrl) : row.source || '待填'];
        });
    }
    function financialTable() {
        return table(['公司','期间','币种','净利率','资产周转率（次）','权益乘数','杜邦 ROE','ROE 相对标的','数据来源'], financialRows());
    }
    function refreshNumbers() {
        financeResult.replaceChildren();
        if (uniqueCompanies().length) {
            financeResult.append(financialTable(), note('杜邦 ROE = 净利率 × 总资产周转率 × 权益乘数。缺少必需数值或分母非正时，该项显示“—”。期间和币种一致且双方注明来源时计算差额。'));
        }
    }
    function importExtracts(row, raw) {
        let count = 0;
        for (const line of raw.split(/[\n；;]/)) {
            const m = line.trim().match(/^(营业收入|净利润|期初总资产|期末总资产|期初股东权益|期末股东权益)\s*[：:=\t]\s*([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(万元)?$/);
            if (!m) continue;
            const key = columns.find(([, label]) => label === m[1])[0];
            row[key] = m[2].replace(/,/g, '');
            count++;
        }
        return count;
    }
    function renderCompanies() {
        const names = uniqueCompanies();
        financeInputs.replaceChildren();
        if (!names.length) financeInputs.append(note('先填写上方标的公司，并选择同行样本。'));
        for (const name of names) {
            const row = account(name);
            const card = el('section', null, 'ra-company');
            card.dataset.company = name;
            card.append(el('h4', name));
            const fields = el('div', null, 'ra-grid');
            function bind(key, title, ctrl) {
                ctrl.dataset.field = key;
                ctrl.addEventListener('input', () => {
                    row[key] = ctrl.value;
                    if (row.sourceUrl) {
                        delete row.sourceUrl;
                        if (key !== 'source') {
                            row.source = '手工调整 · ' + row.source;
                            fields.querySelector('[data-field="source"]').value = row.source;
                        }
                    }
                    refreshNumbers();
                });
                fields.append(field(title, ctrl));
            }
            const period = input(row.period);
            period.placeholder = '请输入会计期间';
            bind('period', '会计期间', period);
            bind('currency', '币种', select(['人民币','美元','港元','欧元'], row.currency));
            const source = input(row.source);
            source.placeholder = '财报名称及页码';
            bind('source', '数据来源', source);
            for (const [key, title] of columns) {
                const amount = input(row[key] ?? '', 'number');
                amount.step = 'any';
                bind(key, title + '（万元）', amount);
            }
            const paste = el('details', null, 'ra-extract');
            const extract = el('textarea');
            extract.rows = 3;
            extract.placeholder = '请逐行粘贴营业收入、净利润等字段及金额';
            const feedback = note('');
            feedback.setAttribute('role','status');
            paste.append(el('summary','从财报摘录识别字段'), note('每行输入字段名和金额，以冒号分隔。金额单位为万元。'), field('财报摘录', extract), action('填入匹配字段', () => {
                const count = importExtracts(row, extract.value);
                if (count && row.sourceUrl) {
                    delete row.sourceUrl;
                    row.source = '手工摘录 · ' + row.source;
                    fields.querySelector('[data-field="source"]').value = row.source;
                }
                for (const [key] of columns) fields.querySelector('[data-field="' + key + '"]').value = row[key] ?? '';
                feedback.textContent = count ? '已填入 ' + count + ' 个金额，请核对来源、期间与币种。' : '没有匹配到字段，请检查字段名和金额单位。';
                refreshNumbers();
            }), feedback);
            card.append(fields, paste);
            financeInputs.append(card);
        }
        refreshNumbers();
    }
    function sourceLink(label, url) {
        const link = el('a', label, 'text-primary-600 hover:underline');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return link;
    }
    function loadPublicFinancials() {
        const target = id('benchTarget');
        if (!target.value.trim()) target.value = ddReports[0].short;
        if (!document.querySelector('#benchPeerDropdown input:checked')) {
            const companion = ddReports.find(record => ![record.name,record.short].includes(target.value.trim()));
            const toggle = [...document.querySelectorAll('#benchPeerDropdown input')].find(box => box.value === companion.short);
            if (toggle) toggle.checked = true;
        }
        if (!id('benchTitle').value.trim()) id('benchTitle').value = '2025年度财务表现与同行对标';
        if (!id('benchPoints').value.trim()) id('benchPoints').value = '比较净利率、资产周转率、权益乘数和杜邦 ROE。';
        const filled = [], unavailable = [];
        for (const name of uniqueCompanies()) {
            const report = ddReports.find(item => [item.short,item.name,item.ticker,item.ticker.split('.')[0]].includes(name));
            if (!report) { unavailable.push(name); continue; }
            const row = account(name);
            if (row.period || row.source || columns.some(([key]) => number(row[key]) !== null)) continue;
            Object.assign(row, {period:'2025年度',currency:'人民币', source:report.short + '2025年年度报告，第' + report.pages.accounts + '页', sourceUrl:report.annualUrl + '#page=' + parseInt(report.pages.accounts)});
            columns.forEach(([key], j) => { row[key] = String(report.accounts[j] / report.unitsPerWan); });
            filled.push(name);
        }
        window.updateBenchPeerTags();
        financeStatus.textContent = (filled.length ? '已载入' + filled.join('、') + '的合并财务报表。' : '已录入的数据予以保留。') +
            (unavailable.length ? unavailable.join('、') + '尚无入库年报，请录入财务数字及来源。' : '');
    }
    window.addEventListener('research:fill-finance', loadPublicFinancials);
    financeBody.append(group(action('载入公开年报', loadPublicFinancials)), note('已收录宁德时代、比亚迪、亿纬锂能2025年合并报表。净利润和权益均含少数股东部分。'), financeStatus, financeInputs, financeResult);
    id('benchTarget').addEventListener('input', renderCompanies);
    const updatePeerTags = window.updateBenchPeerTags;
    window.updateBenchPeerTags = (...args) => { updatePeerTags(...args); renderCompanies(); };
    financePanel.addEventListener('toggle', () => { if (financePanel.open) renderCompanies(); });
    renderCompanies();

    const generateBenchmark = window.generateBenchmarkReport;
    window.generateBenchmarkReport = async () => {
        if (!await generateBenchmark()) return;
        const companies = uniqueCompanies();
        if (!companies.some(name => {
            const row = account(name);
            return row.source || columns.some(([key]) => number(row[key]) !== null);
        })) return;
        const section = el('section', null, 'ra-du-report');
        section.append(el('h2','财报与杜邦分解'), note('金额单位为万元，资产及权益使用期初期末均值。'), financialTable(),
            table(['公司', ...columns.map(([,label]) => label + '（万元）')], companies.map(name => [name, ...columns.map(([key]) => number(account(name)[key]) ?? '待填')])));
        const editor = id('reportEditor');
        const placeholder = editor.querySelector('[data-peer-comparison]');
        if (placeholder) placeholder.replaceWith(section);
        else editor.append(section);
    };

    function addDiligence() {
        const host = id('ddReportBody');
        const title = host.querySelector('h2');
        if (!title || host.querySelector('#ra-ownership')) return;
        const report = ddReports.find(item => title.textContent.includes(item.name));
        if (!report) return;
        const fromPage = page => sourceLink('企业数据库 · 年报第' + page + '页', report.annualUrl + '#page=' + page);
        const [ownership, inside] = reportSection('ra-ownership', '关联方穿透与最终受益人线索', '下表只列入年报可以确认的持股路径。表内比例按披露数相乘，股东名册与实际控制关系分别列示。');
        inside.append(el('h4','年报披露的实际控制人：' + report.controller), fromPage(report.pages.controller));
        const only = select(['全部持股路径','已识别自然人','未穿透路径']);
        const pathGrid = el('div');
        function renderPaths() {
            const subset = report.paths.filter(p => only.value === '全部持股路径' || (only.value === '已识别自然人' ? p.person : !p.person));
            if (!subset.length) { pathGrid.replaceChildren(note('目前收录的年报资料中无符合筛选条件的持股路径。')); return; }
            const rows = subset.map(p => {
                const total = p.shares.reduce((v,share) => v*share/100,100);
                return [[report.short,...p.owners].join(' → '), p.shares.map(value => value + '%').join(' × '), Number(total.toFixed(4)) + '%', p.person ? '已识别自然人' : '机构持股', fromPage(report.pages.ownership)];
            });
            pathGrid.replaceChildren(table(['持股路径','逐层股比','折算权益','终点状态','依据'],rows));
        }
        only.addEventListener('change', renderPaths);
        inside.append(group(field('路径筛选',only)),pathGrid);
        renderPaths();
        const [tracking, trackingBody] = reportSection('ra-risk-tracking','主体与实控人风险跟踪','范围为公司2025年度公开披露。子公司事项按所属集团归集，实际涉事主体见事项说明。');
        const role = select(['全部对象','企业主体','实控人']);
        const kind = select(['全部类型','诉讼与执行','行政处罚','股权质押','负面舆情','经营风险']);
        const events = el('div', null, 'ra-event-list');
        function renderEvents() {
            const shown = report.risks.filter(([who,category]) => (role.value === '全部对象' || who === role.value) && (kind.value === '全部类型' || category === kind.value));
            events.replaceChildren(shown.length ? table(['跟踪对象','类型','事项','信息来源'], shown.map(([who,category,detail,page]) => [who,category,detail,fromPage(page)])) : note('收录的年报资料中暂无符合条件的事项。'));
        }
        role.addEventListener('change',renderEvents);
        kind.addEventListener('change',renderEvents);
        trackingBody.append(group(field('跟踪对象',role),field('风险类型',kind)),events);
        renderEvents();
        const grid = host.querySelector('.grid.grid-cols-1');
        if (grid) grid.after(ownership,tracking); else host.append(ownership,tracking);
    }
    const reportHost = id('ddReportBody');
    if (reportHost) {
        new MutationObserver(addDiligence).observe(reportHost, {childList:true});
        addDiligence();
    }
})();
