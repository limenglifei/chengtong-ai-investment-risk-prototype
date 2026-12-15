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
            for (const value of row) tr.append(el('td', value));
        }
        const wrap = el('div', null, 'ra-scroll');
        wrap.append(out);
        return wrap;
    }

    const [financePanel, financeBody] = fold('ra-dupont', '财报录入与杜邦分析', '合并财报，金额单位为万元。请将归母净利润与归母权益配套使用。资产和权益取期初期末均值，测算结果与年报加权 ROE 的口径不同。');
    const benchmarkButton = id('benchmark-form').querySelector('button[onclick*="generateBenchmarkReport"]');
    (benchmarkButton.closest('.scenario-actions') || benchmarkButton).before(financePanel);
    const financeInputs = el('div', null, 'ra-company-list');
    const financeResult = el('div', null, 'ra-results');
    const accounts = new Map();
    const columns = [
        ['revenue', '营业收入'], ['profit', '归母净利润'], ['openAssets', '期初总资产'], ['closeAssets', '期末总资产'],
        ['openEquity', '期初归母权益'], ['closeEquity', '期末归母权益']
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
    const study = window.peerStudy;
    function ratios(row) { return study.dupont(columns.map(([key]) => number(row[key]))); }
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
            return [name, row.period || '待填', row.currency, pct(m), times(t), times(e), pct(r), comparison, row.source || '待填'];
        });
    }
    function financialTable() {
        return table(['公司','期间','币种','归母净利率','资产周转率','权益乘数','杜邦 ROE','ROE 相对标的','数据来源'], financialRows());
    }
    function refreshNumbers() {
        financeResult.replaceChildren();
        if (uniqueCompanies().length) {
            financeResult.append(financialTable(), note('杜邦 ROE = 归母净利率 × 总资产周转率 × 权益乘数。期间和币种一致且注明来源时计算差额。'));
        }
        const rows = snapshot();
        const verified = study.matches(rows);
        const isPair = rows.length === 2 && rows.every(row => study.preset(row.name));
        fillStatus.textContent = verified ? '两家公司年报数据已匹配 · 使用默认模板可生成万字报告' :
            isPair ? '当前数据与年报预设不同，将按录入值分析。可重新填入恢复年报。' : '';
        const pick = id('benchTarget').value.trim();
        for (const box of document.querySelectorAll('#benchPeerDropdown input')) box.disabled = box.value === pick && !box.checked;
    }
    function importExtracts(row, raw) {
        let count = 0;
        for (const line of raw.split(/[\n；;]/)) {
            const m = line.trim().match(/^(营业收入|(?:归母)?净利润|期初总资产|期末总资产|期[初末](?:归母|股东)权益)\s*[：:=\t]\s*([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(万元)?$/);
            if (!m) continue;
            const normalized = m[1] === '净利润' ? '归母净利润' : m[1].replace('股东权益','归母权益');
            const key = columns.find(([, label]) => label === normalized)[0];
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
            const companyTitle = el('h4',name);
            const preset = study.preset(name);
            if (preset) companyTitle.append(study.link(preset.url,'年报原文 ↗'));
            card.append(companyTitle);
            const fields = el('div', null, 'ra-grid');
            function bind(key, title, ctrl) {
                ctrl.dataset.field = key;
                ctrl.addEventListener('input', () => { row[key] = ctrl.value; refreshNumbers(); });
                fields.append(field(title, ctrl));
            }
            const period = input(row.period);
            period.placeholder = '例如 2025 年度';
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
            extract.placeholder = '营业收入：12000\n净利润：900\n期初总资产：15000';
            const feedback = note('');
            feedback.setAttribute('role','status');
            paste.append(el('summary','从财报摘录识别字段'), note('每行输入“字段名：金额”，如“营业收入：12000”。金额单位为万元。'), field('财报摘录', extract), action('填入匹配字段', () => {
                const count = importExtracts(row, extract.value);
                for (const [key] of columns) fields.querySelector('[data-field="' + key + '"]').value = row[key] ?? '';
                feedback.textContent = count ? '已填入 ' + count + ' 个金额，请核对来源、期间与币种。' : '没有匹配到字段，请检查字段名和金额单位。';
                refreshNumbers();
            }), feedback);
            card.append(fields, paste);
            financeInputs.append(card);
        }
        refreshNumbers();
    }
    function snapshot() {
        return uniqueCompanies().map(name => {
            const row = account(name);
            return { name, period:row.period.trim(), currency:row.currency, source:row.source.trim(),
                amounts:columns.map(([key]) => number(row[key])), ratios:ratios(row) };
        });
    }
    window.benchmarkInput = snapshot;
    const fillStatus = el('span', '', 'peer-fill-status');
    fillStatus.setAttribute('role','status');
    financePanel.querySelector('summary').append(fillStatus);
    financeBody.append(financeResult, financeInputs);
    id('benchmarkFill').addEventListener('click', () => {
        id('benchTarget').value = '宁德时代';
        id('benchTitle').value = '宁德时代与德赛西威对比分析报告（2025）';
        id('benchPoints').value = study.scope;
        for (const box of document.querySelectorAll('#benchPeerDropdown input')) box.checked = box.value === '德赛西威';
        for (const name of uniqueCompanies()) {
            const {period,currency,source,amounts} = study.preset(name);
            const row = {period,currency,source};
            columns.forEach(([key],i) => row[key] = String(amounts[i]));
            accounts.set(name,row);
        }
        id('benchPeerDropdown').classList.add('hidden');
        id('benchTitle').dispatchEvent(new Event('input',{bubbles:true}));
        window.updateBenchPeerTags();
        financePanel.open = true;
    });
    id('benchTarget').addEventListener('input', renderCompanies);
    const updatePeerTags = window.updateBenchPeerTags;
    window.updateBenchPeerTags = (...args) => { updatePeerTags(...args); renderCompanies(); };
    financePanel.addEventListener('toggle', () => { if (financePanel.open) renderCompanies(); });
    renderCompanies();

    // Only the first level comes from the existing demo reports. Deeper demo records
    // deliberately include undisclosed owners; their shares remain unresolved.
    function traceOwnership(report) {
        const marked = report.equity.find(([label]) => label.includes('（实控人）'));
        const controller = marked ? marked[0].replace('（实控人）', '') : '';
        const nodes = new Map();
        const allOwners = report.equity.map(([name, share]) => ({
            name: name.replace('（实控人）',''), share: parseFloat(share), individual: name.includes('（实控人）')
        }));
        nodes.set(report.name, allOwners);
        const platform = allOwners.find(owner => /持股平台|管理层$/.test(owner.name));
        if (platform && controller) {
            nodes.set(platform.name, [{name:controller,share:30,individual:true},{name:'其他持有人（明细待补）',share:70,individual:false}]);
        }
        const paths = [];
        function traverse(current, names, shares, fraction) {
            for (const owner of nodes.get(current) || []) {
                const nextNames = [...names, owner.name];
                const nextShares = [...shares, owner.share];
                const combined = fraction * owner.share / 100;
                if (nodes.has(owner.name) && !names.includes(owner.name)) traverse(owner.name, nextNames, nextShares, combined);
                else paths.push({names:nextNames, shares:nextShares, total:combined, individual:owner.individual});
            }
        }
        traverse(report.name, [report.name], [], 100);
        return {controller, paths};
    }
    function eventRegister(report, controller) {
        const result = [];
        for (const [kind, count, detail] of [...report.judicial, ...report.operation]) {
            if (!parseFloat(count) || /均为原告/.test(detail)) continue;
            const category = /司法|执行|开庭|限高|失信/.test(kind) ? '诉讼与执行' : /行政处罚/.test(kind) ? '行政处罚' : '经营风险';
            result.push({
                category, role:detail.includes('实控人') ? '实控人' : '企业主体',
                subject:detail.includes('实控人') ? (controller || '待核身份') : report.name,
                detail:kind + ' ' + count + '。' + detail
            });
        }
        return result;
    }
    function readRiskState(key) {
        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
                const demo = saved.demo;
                return {...saved, demo:demo && typeof demo === 'object' && !Array.isArray(demo) ? demo : {}};
            }
        } catch {}
        return {demo:{}};
    }
    function addDiligence() {
        const host = id('ddReportBody');
        const title = host.querySelector('h2');
        if (!title || host.querySelector('#ra-ownership') || typeof ddReports === 'undefined') return;
        const report = ddReports.find(item => title.textContent.includes(item.name));
        if (!report) return;
        title.nextElementSibling?.append(' · 示例档案');
        const {controller, paths} = traceOwnership(report);
        const [ownership, inside] = reportSection('ra-ownership', '关联方穿透与最终受益人线索', '示例资料按持股路径逐层相乘，同一自然人经不同路径持有的比例相加。控制协议、代持及未披露股东需另行核验。');
        const sums = new Map();
        let unknown = 0;
        for (const p of paths) {
            if (p.individual) {
                const who = p.names[p.names.length-1];
                sums.set(who, (sums.get(who) || 0) + p.total);
            } else unknown += p.total;
        }
        const fmt = value => Number(value.toFixed(4)) + '%';
        const summary = [...sums].map(([name,total]) => name + ' · 可识别权益 ' + fmt(total)).join('；');
        inside.append(el('h4', summary || '自然人身份待核'), note('报告标注实控人：' + (controller || '待核') + '。暂未穿透权益 ' + fmt(unknown) + '。最终受益人身份须结合登记资料与实际控制证据复核。'));
        const only = select(['全部持股路径','已识别自然人','未穿透路径']);
        const pathGrid = el('div');
        function renderPaths() {
            const subset = paths.filter(p => only.value === '全部持股路径' || (only.value === '已识别自然人' ? p.individual : !p.individual));
            pathGrid.replaceChildren(table(['穿透路径','逐层股比','折算权益','终点状态','依据'], subset.map(p => [
                p.names.join(' → '), p.shares.map(fmt).join(' × '), fmt(p.total), p.individual ? '已识别自然人（示例）' : '持有人身份待补',
                '企业数据库'
            ])));
        }
        only.addEventListener('change', renderPaths);
        inside.append(group(field('路径筛选', only)), pathGrid);
        renderPaths();

        const [tracking, trackingBody] = reportSection('ra-risk-tracking', '主体与实控人风险跟踪', '可按跟踪对象和风险类型查看诉讼、执行、行政处罚及舆情线索。');
        const storageKey = 'invest-dd-tracking-v1/' + report.code;
        const state = readRiskState(storageKey);
        const records = eventRegister(report, controller);
        const roles = controller ? ['企业主体','实控人'] : ['企业主体'];
        const roleFilter = select(['全部对象', ...roles]);
        const typeFilter = select(['全部类型','诉讼与执行','行政处罚','负面舆情','经营风险']);
        const notices = note('');
        notices.setAttribute('role','status');
        const events = el('div', null, 'ra-event-list');
        function renderEvents() {
            const simulated = roles.filter(role => Object.hasOwn(state.demo, role)).map(role => ({
                role, category:'负面舆情', subject:role === '实控人' ? controller : report.name,
                detail:'模拟舆情线索，原文与当事方回应待核。'
            }));
            const shown = [...simulated, ...records].filter(item =>
                (roleFilter.value === '全部对象' || item.role === roleFilter.value) &&
                (typeFilter.value === '全部类型' || item.category === typeFilter.value));
            if (!shown.length) {
                events.replaceChildren(note('当前条件下没有风险记录。'));
                return;
            }
            const rows = shown.map(item => [
                item.role + ' · ' + item.subject, item.category, item.detail, '企业数据库'
            ]);
            events.replaceChildren(table(['跟踪对象','类型','事项','信息来源'], rows));
        }
        const simulate = action('演练舆情更新', () => {
            const selected = roleFilter.value === '全部对象' ? roles : [roleFilter.value];
            const incoming = selected.filter(role => !Object.hasOwn(state.demo, role));
            for (const role of incoming) state.demo[role] = true;
            notices.textContent = incoming.length ? '新增 ' + incoming.length + ' 条本地舆情演练记录。' : '已加载当前对象的全部演练事件。';
            if (incoming.length) {
                typeFilter.value = '负面舆情';
                try { localStorage.setItem(storageKey, JSON.stringify(state)); }
                catch { notices.textContent = '浏览器存储不可用，本次修改仅在当前页面保留。'; }
            }
            renderEvents();
        });
        roleFilter.addEventListener('change', renderEvents);
        typeFilter.addEventListener('change', renderEvents);
        trackingBody.append(group(field('跟踪对象',roleFilter), field('风险类型',typeFilter), simulate), notices, events);
        renderEvents();
        const oldGrid = host.querySelector('.grid.grid-cols-1.lg\\:grid-cols-2');
        if (oldGrid) oldGrid.after(ownership, tracking); else host.append(ownership, tracking);
    }
    const reportHost = id('ddReportBody');
    if (reportHost) {
        new MutationObserver(addDiligence).observe(reportHost, {childList:true});
        addDiligence();
    }
})();
