/* Browser-local interactions for the static investment research demo. */
(() => {
    'use strict';
    const id = name => document.getElementById(name);
    const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const node = (tag, value, classes) => {
        const element = document.createElement(tag);
        if (value != null) element.textContent = value;
        if (classes) element.className = classes;
        return element;
    };
    const modal = id('modalContent');
    const value = name => id(name).value.trim();
    const storagePrefix = 'ct-research-workflow-v1:';
    function load(key, fallback) {
        try {
            const saved = JSON.parse(localStorage.getItem(storagePrefix + key));
            return Array.isArray(saved) ? saved : fallback;
        } catch { return fallback; }
    }
    function save(key, rows) {
        try { localStorage.setItem(storagePrefix + key, JSON.stringify(rows)); return true; }
        catch { alert('浏览器存储不可用，本次修改仅在当前页面有效。'); }
    }
    function button(label, action) {
        const element = node('button', label, 'px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100');
        element.type = 'button';
        element.onclick = action;
        return element;
    }
    function details(title, fields, footer) {
        const panel = node('div', null, 'p-6 space-y-4');
        panel.append(node('h3', title, 'text-lg font-bold dark:text-white'));
        for (const [label, text] of fields) {
            const group = node('div');
            group.append(node('p', label, 'text-xs text-secondary-500'), node('p', text || '—', 'text-sm font-medium dark:text-white'));
            panel.append(group);
        }
        if (footer) panel.append(node('p', footer, 'text-xs text-secondary-500'));
        panel.append(button('关闭', closeModal));
        modal.replaceChildren(panel);
        id('modalOverlay').classList.remove('hidden');
    }
    function checks(group) {
        return all('input:checked', id(group)).map(input => input.value);
    }
    function setChecks(group, values) {
        const box = id(group);
        for (const val of values) {
            if (all('input', box).some(input => input.value === val)) continue;
            const label = box.querySelector('label').cloneNode(true);
            label.querySelector('input').value = val;
            label.querySelector('span').textContent = val;
            box.append(label);
        }
        all('input', box).forEach(input => { input.checked = values.includes(input.value); });
    }
    function labelsOfChecked() {
        return all('input[type=checkbox]:checked', modal).map(input => input.closest('label').querySelector('p,span').textContent.trim());
    }
    function must(element, message) {
        if (element.value.trim() && element.checkValidity()) return true;
        element.setCustomValidity(message);
        element.reportValidity();
        element.setCustomValidity('');
        return false;
    }
    function asClickable(element, action) {
        element.tabIndex = 0;
        element.setAttribute('role', 'button');
        element.style.cursor = 'pointer';
        element.onclick = action;
        element.onkeydown = e => {
            if (e.target === element && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                action();
            }
        };
    }

    const ruleTable = id('settingsRulesTable');
    const monitorTable = document.querySelector('#setting-monitor-tasks tbody');
    const ruleSeed = Array.from(ruleTable.rows).map(row => {
        const [name, type, target, condition, level] = Array.from(row.cells, cell => cell.textContent.trim());
        return { name, type, target, condition, level, icon: row.querySelector('i').className, enabled: row.querySelector('input').checked };
    });
    const monitorSeed = Array.from(monitorTable.rows).map(row => ({
        name: row.cells[0].textContent.trim(), indicators: all('span', row.cells[1]).map(el => el.textContent),
        freq: row.cells[2].textContent.trim(), sources: row.cells[3].textContent.trim().split('、'),
        enabled: row.querySelector('input').checked, tags: []
    }));
    const rules = load('rules', ruleSeed), monitors = load('monitors', monitorSeed);
    const ruleRow = ruleTable.rows[0].cloneNode(true), monitorRow = monitorTable.rows[0].cloneNode(true);
    function renderSettings(kind) {
        const isRule = kind === 'rules';
        const table = isRule ? ruleTable : monitorTable;
        const items = isRule ? rules : monitors;
        const rows = items.map((record, index) => {
            const row = (isRule ? ruleRow : monitorRow).cloneNode(true);
            const cells = row.cells;
            if (isRule) {
                cells[0].querySelector('span').textContent = record.name;
                cells[0].querySelector('i').className = record.icon || 'fas fa-list-check text-primary-500';
                cells[1].textContent = record.type;
                cells[2].textContent = record.target;
                cells[3].querySelector('span').textContent = record.condition;
                const badge = cells[4].querySelector('span');
                badge.textContent = record.level;
                const colors = { '高': 'bg-danger-100 text-danger-700', '中': 'bg-warning-100 text-warning-700', '低': 'bg-success-100 text-success-700' };
                badge.className = 'px-2 py-0.5 rounded-full text-xs font-medium ' + colors[record.level];
            } else {
                cells[0].textContent = record.name;
                cells[1].replaceChildren(...record.indicators.map(item => node('span', item, 'mr-1 px-2 py-0.5 bg-primary-50 text-primary-600 rounded text-xs')));
                cells[2].textContent = record.freq;
                cells[3].textContent = [...record.sources, record.customSource].filter(Boolean).join('、') || '—';
            }
            const checkbox = row.querySelector('input');
            checkbox.checked = record.enabled;
            checkbox.setAttribute('aria-label', record.name + '启用状态');
            row.style.opacity = checkbox.checked ? '1' : '0.6';
            checkbox.onchange = () => {
                record.enabled = checkbox.checked;
                row.style.opacity = record.enabled ? '1' : '0.6';
                save(kind, items);
            };
            const [edit, remove] = all('button', row);
            edit.title = '编辑' + record.name;
            remove.title = '删除' + record.name;
            edit.onclick = () => isRule ? editRuleRecord(index) : editMonitorRecord(index);
            remove.onclick = () => {
                if (!confirm('确定删除「' + record.name + '」？')) return;
                items.splice(index, 1);
                const persisted = save(kind, items);
                if (!isRule && record.attachments?.length) {
                    if (persisted) cleanAttachments(record.attachments.map(file => file.id));
                    else items.splice(index, 0, record);
                }
                renderSettings(kind);
            };
            return row;
        });
        if (!rows.length) {
            const row = node('tr'), cell = node('td', '暂无记录，请使用上方按钮添加。', 'px-4 py-3 text-secondary-500');
            cell.colSpan = isRule ? 7 : 6;
            row.append(cell);
            rows.push(row);
        }
        table.replaceChildren(...rows);
    }
    function editRuleRecord(index) {
        const rule = rules[index];
        showModal('addRule');
        const field = id('newRuleName');
        field.dataset.index = index;
        modal.querySelector('h3').textContent = '编辑合规规则';
        field.value = rule.name;
        id('newRuleType').value = rule.type;
        id('newRuleTarget').value = rule.target;
        const op = id('newRuleOperator');
        const match = rule.condition.match(/^(不包含|包含|[≤≥=≠])\s*/);
        if (!match) op.add(new Option('条件描述', ''));
        op.value = match ? match[1] : '';
        id('newRuleValue').value = rule.condition.slice(match ? match[0].length : 0);
        id('newRuleLevel').value = rule.level;
    }
    window.saveNewRule = function () {
        for (const key of ['newRuleName', 'newRuleTarget', 'newRuleValue']) {
            if (!must(id(key), '请填写此项')) return;
        }
        const idx = id('newRuleName').dataset.index;
        const record = {
            ...rules[idx], name: value('newRuleName'), type: value('newRuleType'), target: value('newRuleTarget'),
            condition: [value('newRuleOperator'), value('newRuleValue')].filter(Boolean).join(' '),
            level: value('newRuleLevel'), enabled: rules[idx]?.enabled ?? true
        };
        if (idx === undefined) rules.push(record); else rules[idx] = record;
        save('rules', rules);
        renderSettings('rules');
        closeModal();
    };
    // Files are kept separately from the small JSON task records.
    function openAttachmentDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('ct-investment-task-attachments', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('files', {keyPath: 'id'});
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
                request.onsuccess = () => request.result.close();
                reject(new Error('附件存储被其他标签页占用，请关闭旧页面后重试。'));
            };
            request.onsuccess = () => resolve(request.result);
        });
    }
    async function attachmentTransaction(mode, operation) {
        const db = await openAttachmentDatabase();
        try {
            return await new Promise((resolve, reject) => {
                const tx = db.transaction('files', mode);
                let request;
                tx.oncomplete = () => resolve(request?.result);
                tx.onabort = () => reject(tx.error || new Error('附件存储操作中断。'));
                try { request = operation(tx.objectStore('files')); }
                catch (error) { tx.abort(); reject(error); }
            });
        } finally { db.close(); }
    }
    window.taskAttachmentStore = {
        async get(key) {
            const entry = await attachmentTransaction('readonly', store => store.get(key));
            if (!entry) throw new Error('当前浏览器中没有找到该附件原件。');
            return entry;
        }
    };
    async function storeFiles(files) {
        if (!files.length) return;
        await attachmentTransaction('readwrite', store => {
            for (const {id, file, text} of files) store.put({id, file, text});
        });
    }
    async function removeUnusedFiles(keys) {
        if (!keys.length) return;
        const used = new Set(load('monitors', monitors).flatMap(item => (item.attachments || []).map(file => file.id)));
        const unused = keys.filter(key => !used.has(key));
        if (!unused.length) return;
        await attachmentTransaction('readwrite', store => {
            for (const key of unused) store.delete(key);
        });
    }
    function cleanAttachments(keys) {
        removeUnusedFiles(keys).catch(() => console.warn('无法清理设备上已移除的任务附件。'));
    }

    const monitorFields = {
        name: 'newTaskName', desc: 'newTaskDesc', target: 'newTaskTarget', freq: 'newTaskFreq',
        threshold: 'newTaskThreshold', keywords: 'newTaskKeywords', customSource: 'newTaskCustomSource'
    };
    function editMonitorRecord(index) {
        const record = monitors[index];
        showModal('addMonitorTask');
        modal.querySelector('h3').textContent = '编辑监控任务';
        id('newTaskName').dataset.index = index;
        for (const [key, field] of Object.entries(monitorFields)) id(field).value = record[key] || '';
        setChecks('taskIndicatorGroup', record.indicators || []);
        setChecks('taskSourceGroup', record.sources || []);
        setChecks('taskTagGroup', record.tags || []);
        const field = id('taskDescriptionField');
        window.taskDescriptionTools.mount(field);
        window.taskDescriptionTools.restore(field, record.attachments || []);
    }
    window.saveMonitorTask = async function () {
        const field = id('taskDescriptionField');
        const editor = window.taskDescriptionTools;
        if (!field || field.dataset.saving) return;
        const status = id('taskSaveStatus');
        if (editor.busy(field)) { status.textContent = '附件正在读取，请稍候再保存。'; return; }
        if (!must(id('newTaskName'), '请输入任务名称')) return;
        const idx = id('newTaskName').dataset.index;
        const original = idx === undefined ? null : monitors[idx];
        const record = Object.fromEntries(Object.entries(monitorFields).map(([key, name]) => [key, value(name)]));
        record.freq ||= '实时';
        record.indicators = checks('taskIndicatorGroup');
        if (!record.indicators.length) { alert('请选择至少一项监控指标'); return; }
        record.sources = checks('taskSourceGroup');
        record.tags = checks('taskTagGroup');
        record.enabled = original?.enabled ?? true;
        const pending = editor.pending(field);
        const retained = new Set(editor.retained(field));
        const previous = original?.attachments || [];
        record.attachments = previous.filter(item => retained.has(item.id)).concat(
            pending.map(({id, name, type, size}) => ({id, name, type, size}))
        );
        field.dataset.saving = 'true';
        const form = field.closest('.p-6');
        form.inert = true;
        try {
            if (pending.length) {
                status.textContent = '正在保存附件和任务…';
                await storeFiles(pending);
            }
            if (!field.isConnected || id('modalOverlay').classList.contains('hidden')) {
                cleanAttachments(pending.map(file => file.id)); return;
            }
            const next = load('monitors', monitors).slice();
            if (original) {
                const equal = item => JSON.stringify(item) === JSON.stringify(original);
                const pos = next[idx] && equal(next[idx]) ? Number(idx) : next.findIndex(equal);
                if (pos < 0) throw new Error('任务已在其他窗口变更，请重新打开后再保存。');
                next[pos] = record;
            } else next.push(record);
            localStorage.setItem(storagePrefix + 'monitors', JSON.stringify(next));
            monitors.splice(0, monitors.length, ...next);
            cleanAttachments(previous.filter(file => !retained.has(file.id)).map(file => file.id));
        } catch (error) {
            cleanAttachments(pending.map(file => file.id));
            status.textContent = error.name === 'QuotaExceededError'
                ? '浏览器存储空间不足，请移除部分附件或缩短描述后重试。'
                : '任务未保存。' + (error.message || '请检查浏览器存储后重试。');
            return;
        } finally {
            form.inert = false;
            delete field.dataset.saving;
        }
        renderSettings('monitors');
        const facts = [['任务名称', record.name], ['监控指标', record.indicators.join('、')], ['推送频率', record.freq],
            ['监控标的', record.target], ['预警阈值', record.threshold]];
        if (record.attachments.length) facts.push(['描述附件', record.attachments.map(file => file.name).join('、')]);
        details('监控方案已保存', facts, '可在「系统设置 → 监控任务」中修改。当前任务及附件保存在本浏览器。');
    };
    renderSettings('rules');
    renderSettings('monitors');

    const exits = load('exits', []);
    const exitGrid = document.querySelector('#page-monitoring button[onclick*="addExitTask"]').parentElement.nextElementSibling;
    const stockTable = document.querySelector('#monitorHoldingsCard table');
    for (const row of stockTable.tBodies[0].rows) {
        const [name, code] = all('p', row.cells[0]).map(el => el.textContent);
        row.querySelector('button').onclick = () => details(name + ' · 持仓异动详情', [
            ['证券代码', code], ...[1, 2, 3, 4].map(i => [stockTable.tHead.rows[0].cells[i].textContent, row.cells[i].textContent])
        ], '行情与预警来自原型内置样例。');
    }
    for (const card of exitGrid.children) {
        const [name, condition] = all('p', card).map(el => el.textContent);
        asClickable(card, () => details(name + ' · 退出提醒', [['提醒条件', condition], ['当前状态', card.querySelector('span').textContent]], '内置项目示例'));
    }
    const exitTemplate = exitGrid.firstElementChild.cloneNode(true);
    function appendExit(item) {
        const card = exitTemplate.cloneNode(true);
        const [name, type] = all('p', card);
        name.textContent = item.name;
        type.textContent = item.type;
        card.querySelector('span').textContent = item.date;
        asClickable(card, () => details(item.name + ' · 退出提醒', [
            ['提醒类型', item.type], ['提醒日期', item.date], ['提前提醒', item.days + ' 天'], ['备注', item.note]
        ], '本地演示提醒'));
        exitGrid.append(card);
    }
    exits.forEach(appendExit);
    function saveExit() {
        const name = modal.querySelector('input[type=text]'), date = modal.querySelector('input[type=date]'), days = modal.querySelector('input[type=number]');
        days.min = '0';
        days.step = '1';
        for (const field of [name, date, days]) if (!must(field, '请填写有效的' + field.parentElement.querySelector('label').textContent)) return;
        const item = {name: name.value.trim(), type: modal.querySelector('select').value, date: date.value, days: days.value, note: modal.querySelector('textarea').value.trim()};
        exits.push(item);
        save('exits', exits);
        appendExit(item);
        closeModal();
    }

    const ddTable = document.querySelector('#page-dueDiligence table tbody');
    const ddTasks = load('diligence', []);
    const ddCards = all('span', id('page-dueDiligence')).find(el => el.textContent.trim() === '尽调任务总数').parentElement.parentElement.parentElement;
    function refreshDdTotals() {
        const cards = ddCards.children;
        if (cards.length !== 4) return;
        cards[0].children[1].textContent = 24 + ddTasks.length;
        cards[0].children[2].textContent = '+6 本月新增' + (ddTasks.length ? ' · 本地登记 ' + ddTasks.length : '');
        cards[1].children[1].textContent = 5 + ddTasks.length;
        cards[3].children[2].textContent = '报告完成率 ' + Math.round(19 / (24 + ddTasks.length) * 100) + '%';
    }
    function viewDdTask(row, task) {
        const fields = [
            ['企业名称', row.cells[0].textContent], ['尽调类型', row.cells[2].textContent],
            ['进度', row.cells[3].textContent], ['报告状态', row.cells[5].textContent]
        ];
        if (task) fields.push(['关联业务', task.business], ['尽调维度', task.dimensions.join('、')], ['备注', task.note]);
        details('尽调任务详情', fields, task ? '本浏览器已登记任务，待补充企业资料。' : '内置任务示例');
    }
    for (const row of Array.from(ddTable.rows).slice(3)) {
        const open = row.querySelector('button');
        open.disabled = false;
        open.textContent = '查看进度';
        open.className = 'text-primary-600 hover:underline text-xs';
        open.onclick = () => viewDdTask(row);
    }
    function appendDdTask(task) {
        const row = node('tr', null, 'table-row-hover');
        const report = ddReports.find(r => r.name === task.name || r.code.toLowerCase() === task.name.toLowerCase());
        for (const val of [task.name, report?.industry || '待补充', task.type, '0%', '待评估', '已登记']) {
            row.append(node('td', val, 'px-4 py-3 text-sm dark:text-white'));
        }
        const action = node('td', null, 'px-4 py-3');
        action.append(button('查看进度', () => viewDdTask(row, task)));
        row.append(action);
        ddTable.prepend(row);
    }
    ddTasks.forEach(appendDdTask);
    refreshDdTotals();
    window.saveDdTask = function () {
        if (!must(id('ddTaskName'), '请输入企业名称或统一社会信用代码')) return;
        const dimensions = labelsOfChecked();
        if (!dimensions.length) { alert('请选择至少一个尽调维度'); return; }
        const task = {name: value('ddTaskName'), type: value('ddTaskType'), business: value('ddTaskBiz'), dimensions, note: modal.querySelector('textarea').value.trim()};
        ddTasks.push(task);
        save('diligence', ddTasks);
        appendDdTask(task);
        refreshDdTotals();
        closeModal();
    };
    const ddResult = id('ddSearchResult');
    const firstCompanyCard = Array.from(ddResult.children).map(el => el.cloneNode(true));
    window.searchEnterprise = function () {
        const input = id('ddSearchInput');
        ddResult.replaceChildren();
        if (!must(input, '请输入企业名称或统一社会信用代码')) { ddResult.classList.add('hidden'); return; }
        const term = value('ddSearchInput').toLowerCase();
        const matches = ddReports.map((record, index) => ({record, index})).filter(({record}) =>
            record.name.toLowerCase().includes(term) || record.code.toLowerCase().includes(term));
        ddResult.classList.remove('hidden');
        if (!matches.length) {
            ddResult.append(node('p', '样例企业库中没有匹配的报告。', 'text-sm dark:text-white'));
            ddResult.append(button('新建尽调任务', () => { showModal('addDdTask'); id('ddTaskName').value = input.value.trim(); }));
        }
        for (const {record, index} of matches) {
            if (index === 0) {
                ddResult.append(...firstCompanyCard.map(el => el.cloneNode(true)));
                continue;
            }
            const group = node('div', null, 'py-3 space-y-2');
            group.append(node('h4', record.name + ' · ' + record.overview.status, 'font-semibold dark:text-white'),
                node('p', [record.code, record.industry, record.risk].join(' · '), 'text-sm text-secondary-500'),
                node('p', '注册资本 ' + record.overview.capital + ' · 参保人数 ' + record.overview.staff, 'text-sm dark:text-white'),
                button('查看尽调报告', () => showDdReport(index)));
            ddResult.append(group);
        }
    };

    function printableReport(body) {
        const frame = document.createElement('iframe');
        frame.title = '报告打印';
        frame.style.cssText = 'position:fixed;width:1px;height:1px;bottom:0;right:0;border:0;opacity:0';
        document.body.append(frame);
        const output = frame.contentDocument;
        output.title = body.querySelector('h2').textContent;
        output.documentElement.lang = 'zh-CN';
        const css = output.createElement('style');
        css.textContent = '@page { margin:16mm } body{font:12px/1.6 system-ui,sans-serif;color:#172338} h2{font-size:22px} h3,h4{margin:1em 0 .2em} p{margin:.25em 0} table{width:100%;border-collapse:collapse} td{padding:5px;border-bottom:1px solid #ccc} button,i{display:none} tr{break-inside:avoid}';
        output.head.append(css);
        output.body.append(node('p', '投研风控平台 · 演示报告'), body.cloneNode(true));
        for (const action of all('button', output)) {
            if (action.dataset.handled !== undefined) action.replaceWith(node('p', '处理状态：' + (action.dataset.handled === 'yes' ? '已处理' : '待处理')));
            else action.remove();
        }
        frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 1000), {once:true});
        frame.contentWindow.focus();
        frame.contentWindow.print();
    }
    const handled = new Set(load('annotations', []));
    function wireReport(root) {
        const title = root.querySelector('h2');
        if (!title) return;
        const report = fileReports.find(r => title.textContent.includes('《' + r.name + '》'));
        const exportBtn = all('button', root).find(el => el.textContent.trim() === '导出报告');
        if (exportBtn) {
            exportBtn.onclick = () => printableReport(root);
            exportBtn.title = '打印报告或保存为 PDF';
            const caption = title.nextElementSibling;
            if (caption && !caption.dataset.demo) {
                caption.prepend('演示样例 · ');
                caption.dataset.demo = 'true';
            }
        }
        if (!report) return;
        const actionButtons = all('button', root).filter(el => el.textContent.trim() === '标记已处理');
        actionButtons.forEach((el, index) => {
            const key = report.name + ':' + index;
            function update() {
                const isDone = handled.has(key);
                el.dataset.handled = isDone ? 'yes' : 'no';
                el.textContent = isDone ? '已处理 · 撤销' : '标记已处理';
                el.setAttribute('aria-pressed', String(isDone));
            }
            el.onclick = () => {
                if (handled.has(key)) handled.delete(key); else handled.add(key);
                save('annotations', [...handled]);
                update();
            };
            update();
        });
    }
    for (const key of ['annotationReportBody', 'ddReportBody']) {
        const root = id(key);
        new MutationObserver(() => wireReport(root)).observe(root, {childList:true});
        wireReport(root);
    }

    const fileList = document.querySelector('#page-compliance .divide-y');
    const checkCards = Array.from(fileList.children);
    const submissions = load('compliance-files', []);
    const latestChecks = load('sample-checks', []);
    const now = () => new Date().toLocaleString('zh-CN', {hour12:false});
    const fileCount = fileList.previousElementSibling.querySelector('span');
    function updateFileCount() {
        fileCount.textContent = '共 ' + (fileReports.length + submissions.length) + ' 个文件 · 8 处示例批注';
    }
    for (const [index, card] of checkCards.entries()) {
        const descriptor = card.querySelector('h4 + p');
        const refresh = () => {
            if (latestChecks[index]) descriptor.textContent = '示例复核 · ' + latestChecks[index] + ' · 原有批注 ' + fileReports[index].annotations.length + ' 处';
        };
        refresh();
        card.querySelectorAll('button')[1].onclick = () => {
            latestChecks[index] = now();
            save('sample-checks', latestChecks);
            refresh();
            showAnnotationReport(index);
        };
    }
    function appendSubmission(item) {
        const card = node('div', null, 'p-5 space-y-2');
        card.append(node('h4', item.name, 'font-medium dark:text-white'),
            node('p', item.category + ' · ' + item.department + ' · ' + item.when, 'text-sm text-secondary-500'),
            button('查看校验记录', () => details('文件校验记录', [
                ['文件名称', item.name], ['文件大小', item.bytes + ' 字节'], ['文件分类', item.category],
                ['所属部门', item.department], ['所选检查项', item.checks.join('、')], ['登记时间', item.when],
                ['校验结果', '文件非空，扩展名符合所选分类。正文条款待审核。']
            ], '本地演示仅保存文件信息。')));
        fileList.prepend(card);
    }
    submissions.forEach(appendSubmission);
    updateFileCount();
    function allowedFiles() {
        return value('complianceDocCategory') === '会议纪要' ? '.pdf,.doc,.docx,.txt' : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx';
    }
    function enableDrop(box, select) {
        box.ondragover = e => e.preventDefault();
        box.ondrop = e => {
            e.preventDefault();
            if (e.dataTransfer.files.length) select(e.dataTransfer.files);
        };
    }
    function wireComplianceUpload() {
        const hint = id('complianceFormatHint'), box = hint.parentElement, instruction = box.querySelector('p');
        const picker = node('input');
        picker.type = 'file';
        picker.accept = allowedFiles();
        picker.id = 'workflowComplianceFile';
        picker.hidden = true;
        box.after(picker);
        asClickable(box, () => picker.click());
        picker.onchange = () => {
            instruction.textContent = picker.files[0]?.name || '点击或拖拽文件至此处上传';
        };
        enableDrop(box, files => { picker.files = files; picker.onchange(); });
        id('complianceDocCategory').addEventListener('change', () => { picker.accept = allowedFiles(); });
    }
    window.runComplianceCheck = function () {
        const file = id('workflowComplianceFile')?.files?.[0];
        if (!file) { alert('请先选择制度文件'); return; }
        if (!file.size || !allowedFiles().split(',').some(ext => file.name.toLowerCase().endsWith(ext))) {
            alert('文件为空或格式与文档分类不符，请重新选择。'); return;
        }
        const checks = labelsOfChecked();
        if (!checks.length) { alert('请至少选择一个检查项'); return; }
        const item = {name:file.name, bytes:file.size, category:value('complianceDocCategory'),
            department:modal.querySelectorAll('select')[1].value, when:now(), checks};
        submissions.push(item);
        save('compliance-files', submissions);
        appendSubmission(item);
        updateFileCount();
        closeModal();
    };
    window.askCompliance = function () {
        const input = id('complianceQuestion'), query = input.value.trim();
        if (!query) return;
        const chat = id('complianceChat');
        const question = node('div', query, 'ml-auto px-4 py-2 bg-primary-600 text-white rounded-lg text-sm');
        const response = node('div', null, 'p-3 bg-secondary-50 dark:bg-secondary-700 rounded-lg text-sm dark:text-white');
        const answer = Object.hasOwn(complianceQA, query) ? complianceQA[query] : '';
        response.textContent = answer ? '示例制度答复\n' + answer : '在内置制度问答中未找到匹配条款。可选择下方常见问题，或查看已上传制度的批注报告。';
        response.style.whiteSpace = 'pre-line';
        chat.append(question, response);
        input.value = '';
        chat.scrollTop = chat.scrollHeight;
    };
    const fixModal = () => {
        if (id('complianceFormatHint') && !id('workflowComplianceFile')) wireComplianceUpload();
        const descriptionField = id('taskDescriptionField');
        if (descriptionField) window.taskDescriptionTools.mount(descriptionField);
        if (modal.querySelector('h3')?.textContent === '新建退出提醒任务') {
            const submit = all('button', modal).find(el => el.textContent.trim() === '保存任务');
            if (submit) submit.onclick = saveExit;
        }
    };
    new MutationObserver(fixModal).observe(modal, {childList:true});
    fixModal();
})();
