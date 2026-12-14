/* Local research material, financial comparison and due-diligence workflows. */
(() => {
    'use strict';
    const id = key => document.getElementById(key);
    if (!id('research-writing') || id('ra-evidence')) return;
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

    const [evidencePanel, evidenceBody] = fold('ra-evidence', '研报观点对照', '添加内外部研报原文，按主题对照观点、检查分歧并引用到写作稿。浏览器按关键词整理，语义模型与外部研报库待接入。');
    id('panel-template').parentNode.insertBefore(evidencePanel, id('panel-template'));
    const materials = el('div', null, 'ra-materials');
    const result = el('div', null, 'ra-analysis');
    const status = note('');
    status.setAttribute('role', 'status');
    let stagedEvidence = null;
    let comparison = null;

    function invalidate() {
        stagedEvidence = null;
        comparison = null;
        result.replaceChildren();
        status.textContent = '材料已更新，请重新整理。';
    }
    function addMaterial(title = '', type = '内部材料', text = '') {
        const card = el('section', null, 'ra-material');
        const titleField = input(title);
        titleField.placeholder = '研报名称或访谈纪要';
        titleField.className = 'ra-source-title';
        const sourceField = select(['内部材料','外部研报'], type);
        sourceField.className = 'ra-source-type';
        const content = el('textarea');
        content.rows = 3;
        content.value = text;
        content.className = 'ra-source-text';
        content.placeholder = '粘贴原文，每段单独一行。保留数字、期间和原始表述。';
        const remove = action('移除', () => { card.remove(); invalidate(); });
        card.append(group(field('材料名称', titleField), field('来源类型', sourceField), remove), field('材料原文', content));
        card.addEventListener('input', invalidate);
        card.addEventListener('change', invalidate);
        materials.append(card);
        return titleField;
    }
    const topics = [
        ['需求与订单', /需求|订单|销量|销售量|渗透率/],
        ['盈利与成本', /盈利|利润|成本|毛利|费用/],
        ['供给与产能', /供给|产能|供给端|扩产/],
        ['估值与定价', /估值|市盈率|市净率|股价|定价/],
        ['现金流与偿债', /现金流|负债|偿债|回款|流动性/],
        ['政策与竞争', /补贴|政策|竞争|监管|份额/]
    ];
    function direction(text, pattern) {
        // Attribute direction only to an explicit short topic phrase, not another metric in the paragraph.
        if (!pattern) return [];
        const votes = [];
        const hits = text.matchAll(new RegExp('(' + pattern.source + ')([^，。；、？！\\s]{0,8})', 'g'));
        for (const hit of hits) {
            if (/未见|尚未|不确定|可能不会|并未|难以|未能|没有|并非|不会|不再/.test(hit[2])) continue;
            const up = /回升|增长|上升|扩大|改善|增强|上调|走高|加速/.test(hit[2]);
            const down = /下降|下滑|放缓|下调|走弱|收缩|减少|承压|恶化/.test(hit[2]);
            if (up !== down) votes.push({metric:hit[1], direction:up ? '上行' : '下行'});
        }
        return votes;
    }
    function logic(text) {
        const link = text.match(/(?:由于|因为)(.+?)[，,]\s*(?:因此|所以|导致|使得)(.+)/) ||
            text.match(/^(.+?)(?:，因此|，所以|，导致|，使得)(.+)/);
        return link ? link[1] + ' → ' + link[2] : '原文未明确给出因果关系';
    }
    function analyze() {
        const rows = Array.from(materials.children, card => ({
            title: card.querySelector('.ra-source-title').value.trim(),
            type: card.querySelector('.ra-source-type').value,
            body: card.querySelector('textarea').value.trim()
        }));
        if (rows.length < 2 || rows.some(row => !row.title || !row.body)) {
            status.textContent = '请至少填写两份材料，每份均需名称与原文。';
            return;
        }
        const groups = new Map();
        rows.forEach((row, order) => {
            const paragraphs = row.body.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
            paragraphs.forEach((p, n) => {
                let tags = topics.filter(([, pattern]) => pattern.test(p));
                if (!tags.length) tags = [['其他观点', null]];
                for (const [topic, pattern] of tags) {
                    if (!groups.has(topic)) groups.set(topic, []);
                    groups.get(topic).push({
                        doc: order, citation: '[' + (order + 1) + '] ' + row.title + ' · ' + row.type + ' · 第' + (n + 1) + '段',
                        text: p, tendency: direction(p, pattern), chain: logic(p)
                    });
                }
            });
        });
        comparison = el('section');
        comparison.className = 'ra-cited';
        comparison.append(el('h3', '研报观点与证据对照'));
        for (const [name, records] of groups) {
            const byMetric = new Map();
            let conflict = false;
            for (const record of records) {
                for (const vote of record.tendency) {
                    if (!byMetric.has(vote.metric)) byMetric.set(vote.metric, []);
                    const previous = byMetric.get(vote.metric);
                    if (previous.some(p => p.doc !== record.doc && p.direction !== vote.direction)) conflict = true;
                    previous.push({doc:record.doc, direction:vote.direction});
                }
            }
            const conclusion = conflict ? '存在方向分歧，需核对期间与统计口径' :
                new Set(records.map(x => x.doc)).size < 2 ? '仅一份材料覆盖' : '多份材料覆盖，需复核观点是否一致';
            comparison.append(el('h4', name + ' · ' + conclusion));
            for (const r of records) {
                const article = el('div', null, 'ra-quote');
                article.append(el('strong', r.citation), el('p', r.text), note('原文逻辑：' + r.chain));
                comparison.append(article);
            }
        }
        const cite = action('引用到写作稿', () => {
            const editor = id('reportEditor');
            if (editor.getClientRects().length && editor.querySelector('h1')) {
                replaceCitations(editor, comparison);
                stagedEvidence = null;
                status.textContent = '已更新当前稿件的研报引用，可在编辑器修改并导出。';
            } else {
                stagedEvidence = comparison.cloneNode(true);
                status.textContent = '已选入下一篇稿件，完成场景写作或智能写作后可编辑引用。';
            }
        }, true);
        result.replaceChildren(comparison, group(cite));
        status.textContent = '已整理 ' + rows.length + ' 份材料、' + groups.size + ' 个主题。';
    }
    function replaceCitations(editor, source) {
        const copy = source.cloneNode(true);
        const old = editor.querySelector('.ra-cited');
        if (old) old.replaceWith(copy); else editor.append(copy);
    }
    function loadSamples() {
        if ([...materials.querySelectorAll('input,textarea')].some(node => node.value.trim())) {
            // Keep current work when the user adds the demonstration set.
            const loaded = materials.querySelector('[data-ra-sample]');
            if (loaded) { status.textContent = '示例材料已在列表中。'; return; }
        }
        for (const card of [...materials.children]) {
            if (!card.querySelector('input').value.trim() && !card.querySelector('textarea').value.trim()) card.remove();
        }
        addMaterial('渠道调研纪要（示例）', '内部材料', '由于渠道补库，因此下季度需求回升。\n访谈样本为三家示例经销商，仍需核对终端销售数据。');
        materials.lastChild.dataset.raSample = '1';
        addMaterial('行业跟踪简报（示例）', '外部研报', '由于终端库存累积，因此下季度需求走弱。\n成本下降，需要验证原材料价格能否持续。');
        materials.lastChild.dataset.raSample = '1';
        invalidate();
    }
    function useReaderText() {
        const raw = id('rdText')?.value.trim();
        if (!raw) {
            status.textContent = '请先在 AI 伴读导入或粘贴正文，再回到此处取用。';
            return;
        }
        const empty = [...materials.children].find(card => !card.querySelector('input').value.trim() && !card.querySelector('textarea').value.trim());
        const name = id('rdFile')?.files?.[0]?.name || '伴读材料（请核对标题）';
        if (empty) {
            empty.querySelector('input').value = name;
            empty.querySelector('textarea').value = raw;
        } else addMaterial(name, '内部材料', raw);
        invalidate();
        status.textContent = '已导入当前伴读正文，请核对材料标题和内外部来源。';
    }
    addMaterial();
    addMaterial('', '外部研报');
    evidenceBody.append(materials, group(action('添加材料', () => { const first = addMaterial(); invalidate(); first.focus(); }), action('取用伴读正文', useReaderText), action('载入示例材料', loadSamples), action('整理观点与分歧', analyze, true)), status, result);
    const [financePanel, financeBody] = fold('ra-dupont', '财报录入与杜邦分析', '按合并财报口径填写，金额单位为万元。总资产与股东权益取期初、期末均值。此处支持本地录入与财报摘录识别，外部财报接口待接入。');
    id('benchmark-form').querySelector('button[onclick*="generateBenchmarkReport"]').before(financePanel);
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
            return [name, row.period || '待填', row.currency, pct(m), times(t), times(e), pct(r), comparison, row.source || '待填'];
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
    function sampleFinance() {
        let samplePeer = id('ra-sample-peer');
        if (!samplePeer) {
            samplePeer = input('样例乙公司', 'checkbox');
            samplePeer.id = 'ra-sample-peer';
            const label = el('label', null, 'ra-sample-peer');
            label.append(samplePeer, document.createTextNode(' 样例乙公司（模拟同行）'));
            samplePeer.addEventListener('change', () => window.updateBenchPeerTags());
            id('benchPeerDropdown').append(label);
        }
        // Preserve previously keyed or pasted data, including in sample companies.
        if (!id('benchTarget').value.trim()) id('benchTarget').value = '样例甲公司';
        if (!document.querySelector('#benchPeerDropdown input:checked')) samplePeer.checked = true;
        if (!id('benchTitle').value.trim()) id('benchTitle').value = '财务表现与同行对标';
        if (!id('benchPoints').value.trim()) id('benchPoints').value = '比较同期间净利率、资产周转率、权益乘数及杜邦 ROE。';
        let filled = 0;
        uniqueCompanies().forEach((name, i) => {
            const row = account(name);
            if (row.period || row.source || columns.some(([key]) => number(row[key]) !== null)) return;
            Object.assign(row, {period:'2025 年度', currency:'人民币', source:'演示数字，非公司实际财报'});
            const sample = i % 2 ? [8000,480,9000,11000,4500,5500] : [12000,900,14000,16000,6800,8200];
            columns.forEach(([key], j) => { row[key] = String(sample[j]); });
            filled++;
        });
        window.updateBenchPeerTags();
        financeStatus.textContent = '已为 ' + filled + ' 家空白公司填入演示数据。';
    }
    financeBody.append(group(action('填入示例财报', sampleFinance)), financeStatus, financeInputs, financeResult);
    id('benchTarget').addEventListener('input', renderCompanies);
    const updatePeerTags = window.updateBenchPeerTags;
    window.updateBenchPeerTags = (...args) => { updatePeerTags(...args); renderCompanies(); };
    financePanel.addEventListener('toggle', () => { if (financePanel.open) renderCompanies(); });
    renderCompanies();

    for (const key of ['generateTemplateReport','generateSmartReport','generateBenchmarkReport']) {
        const generate = window[key];
        if (typeof generate !== 'function') continue;
        window[key] = (...args) => {
            const editor = id('reportEditor');
            const first = editor.firstElementChild;
            generate(...args);
            if (editor.firstElementChild === first) return;
            if (key === 'generateBenchmarkReport' && uniqueCompanies().some(name => {
                const row = account(name);
                return row.source || columns.some(([k]) => number(row[k]) !== null);
            })) {
                const section = el('section', null, 'ra-du-report');
                section.append(el('h2','财报与杜邦分解'), note('金额单位为万元，资产及权益使用期初期末均值。'), financialTable(),
                    table(['公司', ...columns.map(([,label]) => label + '（万元）')], uniqueCompanies().map(name => [name, ...columns.map(([k]) => number(account(name)[k]) ?? '待填')])));
                const old = editor.querySelector('table');
                if (old) old.replaceWith(section); else editor.append(section);
            }
            if (stagedEvidence) {
                replaceCitations(editor, stagedEvidence);
                stagedEvidence = null;
                status.textContent = '观点与引文已插入本次稿件。';
            }
        };
    }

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
                key:kind, category, role:detail.includes('实控人') ? '实控人' : '企业主体',
                subject:detail.includes('实控人') ? (controller || '待核身份') : report.name,
                detail:kind + ' ' + count + '。' + detail, source:'本地尽调报告示例', date:(detail.match(/\d{4}-\d{2}(?:-\d{2})?/) || ['原记录未列明'])[0]
            });
        }
        return result;
    }
    function readRiskState(key) {
        try {
            const raw = JSON.parse(localStorage.getItem(key)) || {};
            return {follow:Array.isArray(raw.follow) ? raw.follow : [], seen:Array.isArray(raw.seen) ? raw.seen : [], demo:raw.demo && typeof raw.demo === 'object' ? raw.demo : {}};
        } catch { return {follow:[], seen:[], demo:{}}; }
    }
    function addDiligence() {
        const host = id('ddReportBody');
        const title = host.querySelector('h2');
        if (!title || host.querySelector('#ra-ownership') || typeof ddReports === 'undefined') return;
        const report = ddReports.find(item => title.textContent.includes(item.name));
        if (!report) return;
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
                p.shares.length > 1 ? '尽调示例股权表 / 模拟平台名册' : '尽调示例股权表'
            ])));
        }
        only.addEventListener('change', renderPaths);
        inside.append(group(field('路径筛选', only)), pathGrid);
        renderPaths();

        const [tracking, trackingBody] = reportSection('ra-risk-tracking', '主体与实控人风险跟踪', '查询诉讼、执行、行政处罚和舆情线索。当前为本地示例档案，可演练新增事件和复核；天眼查等数据接口及后台自动采集待接入。');
        const storageKey = 'invest-dd-tracking-v1/' + report.code;
        const state = readRiskState(storageKey);
        const records = eventRegister(report, controller);
        const notices = note('');
        notices.setAttribute('role','status');
        const filters = [select(['全部对象','企业主体','实控人']), select(['全部类型','诉讼与执行','行政处罚','负面舆情','经营风险']), select(['全部状态','待复核','已复核'])];
        const watchControls = group();
        const events = el('div', null, 'ra-event-list');
        function save() {
            try { localStorage.setItem(storageKey, JSON.stringify(state)); }
            catch { notices.textContent = '浏览器存储不可用，本次修改仅在当前页面保留。'; }
        }
        function renderFollow() {
            watchControls.replaceChildren();
            for (const actor of ['企业主体','实控人']) {
                if (actor === '实控人' && !controller) continue;
                const watching = state.follow.includes(actor);
                const button = action(watching ? '已关注' + actor : '关注' + actor, () => {
                    state.follow = watching ? state.follow.filter(item => item !== actor) : [...state.follow, actor];
                    notices.textContent = watching ? '已取消本机关注。' : '已在本机关注' + actor + '。';
                    save(); renderFollow();
                });
                button.setAttribute('aria-pressed', String(watching));
                watchControls.append(button);
            }
        }
        function renderEvents() {
            const simulated = Object.entries(state.demo).map(([role,date]) => ({
                key:'simulated/' + role, role, category:'负面舆情', subject:role === '实控人' ? controller : report.name,
                detail:'模拟舆情线索，原文与当事方回应待核。', source:'本地演练事件', date
            }));
            const all = [...simulated, ...records];
            const shown = all.filter(e => (filters[0].value === '全部对象' || e.role === filters[0].value) &&
                (filters[1].value === '全部类型' || e.category === filters[1].value) &&
                (filters[2].value === '全部状态' || (state.seen.includes(e.key) ? '已复核' : '待复核') === filters[2].value));
            events.replaceChildren();
            if (!shown.length) { events.append(note('当前条件下没有风险记录。')); return; }
            const rows = shown.map(e => [e.role + ' · ' + e.subject, e.category, e.detail, e.date, e.source, '']);
            const grid = table(['跟踪对象','类型','事项','记录日期','信息来源','复核状态'], rows);
            const gridRows = grid.querySelectorAll('tbody tr');
            shown.forEach((e,i) => {
                const seen = state.seen.includes(e.key);
                const toggle = action(seen ? '已复核 · 撤销' : '标为已复核', () => {
                    state.seen = seen ? state.seen.filter(v => v !== e.key) : [...state.seen, e.key];
                    save(); renderEvents();
                });
                toggle.setAttribute('aria-pressed', String(seen));
                gridRows[i].lastElementChild.append(toggle);
            });
            events.append(grid);
        }
        const simulate = action('演练舆情更新', () => {
            if (!state.follow.length) { notices.textContent = '请先选择要跟踪的企业主体或实控人。'; return; }
            const incoming = state.follow.filter(role => !Object.hasOwn(state.demo, role));
            const now = new Date().toLocaleDateString('zh-CN');
            for (const role of incoming) state.demo[role] = now;
            notices.textContent = incoming.length ? '新增 ' + incoming.length + ' 条本地舆情演练记录。' : '已加载当前对象的全部演练事件。';
            if (incoming.length) filters.forEach(ctrl => { ctrl.selectedIndex = 0; });
            save(); renderEvents();
        });
        for (const filter of filters) filter.addEventListener('change', renderEvents);
        trackingBody.append(watchControls, group(field('跟踪对象',filters[0]), field('风险类型',filters[1]), field('复核状态',filters[2]), simulate), notices, events);
        renderFollow(); renderEvents();
        const oldGrid = host.querySelector('.grid.grid-cols-1.lg\\:grid-cols-2');
        if (oldGrid) oldGrid.after(ownership, tracking); else host.append(ownership, tracking);
    }
    const reportHost = id('ddReportBody');
    if (reportHost) {
        new MutationObserver(addDiligence).observe(reportHost, {childList:true});
        addDiligence();
    }
})();
