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
    const rules = restoreSampleRows(storagePrefix+'rules',ruleSeed,r=>r?.name);
    const monitors = restoreSampleRows(storagePrefix+'monitors',monitorSeed,r=>r?.name);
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
                const link = button(record.name,() => details('订阅详情',monitorFacts(record),'本订阅及附件保存在当前浏览器。'));
                link.className='sub-task-link'; link.title='查看订阅详情';
                cells[0].replaceChildren(link);
                const dimensions=monitorObjects(record).map(([label,text])=>label+' · '+text);
                const criteria=[...dimensions,...(record.impact || []),...(record.sentiment || []),...(record.eventTypes || []),...(record.indicators || [])];
                cells[1].replaceChildren(...criteria.slice(0,3).map(item=>node('span',item,'mr-1 px-2 py-0.5 bg-primary-50 text-primary-600 rounded text-xs')));
                if (criteria.length>3) cells[1].append(node('small','另 '+(criteria.length-3)+' 项'));
                if (!criteria.length) cells[1].textContent=record.target || '不限对象';
                cells[1].title=criteria.join('、');
                cells[2].textContent = record.freq || '实时';
                cells[3].textContent = [...(record.sources || []), ...splitTerms(record.customSource)].join('、') || '—';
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
            const [edit, remove] = all('button', row.lastElementChild);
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

    const objectFields = [
        ['city','城市','taskObjectCity'], ['company','企业','taskObjectCompany'],
        ['industry','行业','taskObjectIndustry'],
        ['product','产品','taskObjectProduct'], ['technology','技术','taskObjectTechnology'],
        ['person','人物','taskObjectPerson']
    ];
    const dateNames = {all:'不限日期', today:'当天', week:'近 7 天', month:'近 30 天', quarter:'近 90 天', custom:'自定义日期范围'};
    const splitTerms = text => [...new Set(String(text || '').split(/[，,、；;\r\n]+/u).map(s => s.trim()).filter(Boolean))];
    function monitorObjects(record) {
        return objectFields.flatMap(([key,label]) => record.objects?.[key]?.length ? [[label,record.objects[key].join('、')]] : []);
    }
    function dateLabel(record) {
        return record.dateRange === 'custom'
            ? [record.dateFrom,record.dateTo].filter(Boolean).join(' 至 ')
            : dateNames[record.dateRange] || dateNames.all;
    }
    function monitorFacts(record) {
        const allSources = [...new Set([...(record.sources || []),...splitTerms(record.customSource)])];
        const facts = [['订阅名称',record.name],['发布日期范围',dateLabel(record)],['信源站点',allSources.join('、') || '未设置']];
        const dimensions = monitorObjects(record);
        facts.push(...(dimensions.length ? dimensions : [['监控对象','不限']]),
            ['影响层级',record.impact?.join('、') || '不限'],['舆情性质',record.sentiment?.join('、') || '不限'],
            ['事件标签',record.eventTypes?.join('、') || '不限事件标签'],['推送频率',record.freq || '实时']);
        const extras = [['行情与业务指标',record.indicators?.join('、')],['补充监控标的',record.target],['预警阈值',record.threshold],
            ['分类标签',record.tags?.join('、')],['补充关键词',record.keywords],['任务描述',record.desc],['描述附件',record.attachments?.map(f=>f.name).join('、')]];
        return [...facts,...extras.filter(([,text]) => text)];
    }
    function buildEventSelector(selected = []) {
        const menu = id('taskEventTypeGroup'), toggle = id('subEventToggle');
        const summary = id('subEventSummary'), chips = id('subEventSelected'), clear = id('subEventClear');
        const checked = new Set(selected);
        const choices = new Map(), families = [];
        const known = new Set(window.monitorEventTaxonomy.flatMap(group => group.types));
        const taxonomy = [...window.monitorEventTaxonomy];
        const extra = [...checked].filter(name => !known.has(name));
        if (extra.length) taxonomy.push({id:'legacy',title:'历史标签',types:extra});

        const familyList = node('div',null,'sub-event-families');
        familyList.setAttribute('role','group');
        familyList.setAttribute('aria-label','一级分类');
        const panels = node('div',null,'sub-event-panels');
        menu.replaceChildren(familyList,panels);
        function selectFamily(family) {
            for (const item of families) {
                const active = item===family;
                item.show.setAttribute('aria-pressed',String(active));
                item.show.tabIndex = item.parent.tabIndex = active ? 0 : -1;
                item.panel.hidden = !active;
            }
        }
        function updateSelection() {
            for (const item of families) {
                const n = item.children.filter(input=>input.checked).length;
                item.parent.checked = n===item.children.length;
                item.parent.indeterminate = n>0 && n<item.children.length;
            }
            const picked = [...choices.values()].filter(input=>input.checked);
            summary.textContent = picked.length ? '已选 ' + picked.length + ' 个标签' : '不限事件标签';
            clear.hidden = chips.hidden = !picked.length;
            chips.replaceChildren();
            for (const input of picked) {
                const remove = node('button',null,'sub-event-tag');
                remove.type = 'button'; remove.dataset.removeTag = input.value;
                remove.setAttribute('aria-label','移除标签「'+input.value+'」');
                const x = node('span','×'); x.setAttribute('aria-hidden','true');
                remove.append(node('span',input.value),x);
                remove.onclick = () => {
                    const index = Array.from(chips.children).indexOf(remove);
                    input.checked=false; updateSelection();
                    (chips.children[index] || chips.lastElementChild || toggle).focus({preventScroll:true});
                };
                chips.append(remove);
            }
        }
        for (const {id:familyId,title,types} of taxonomy) {
            const row = node('div',null,'sub-event-family');
            row.dataset.familyId = familyId;
            const parent = node('input');
            parent.type='checkbox'; parent.dataset.eventFamily=title;
            parent.setAttribute('aria-label','全选「'+title+'」');
            const show = node('button',title,'sub-event-family-button');
            show.type='button'; show.dataset.switchFamily=familyId;
            const panel = node('div',null,'sub-event-panel');
            panel.id='sub-event-panel-'+familyId; panel.dataset.familyPanel=familyId;
            panel.setAttribute('role','group'); panel.setAttribute('aria-label',title+'的标签');
            show.setAttribute('aria-controls',panel.id);
            const children = [];
            panel.append(node('strong',title,'sub-event-panel-title'));
            for (const name of types) {
                const label = node('label',null,'sub-event-option'), input=node('input');
                input.type='checkbox'; input.value=name; input.dataset.eventType=name; input.checked=checked.has(name);
                choices.set(name,input); children.push(input);
                label.append(input,node('span',name)); panel.append(label);
            }
            const item = {show,parent,panel,children};
            families.push(item);
            show.onclick = () => selectFamily(item);
            parent.onchange = () => {
                selectFamily(item); children.forEach(input => {input.checked=parent.checked;}); updateSelection();
            };
            panel.onchange = updateSelection;
            const bulk = node('label',null,'sub-event-family-select');
            bulk.append(parent); row.append(bulk,show); familyList.append(row); panels.append(panel);
        }
        function setOpen(open) {
            menu.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            if (open) {
                const body=menu.closest('.sub-body');
                if (body) {
                    const extra=menu.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom+6;
                    const available=toggle.getBoundingClientRect().top-body.getBoundingClientRect().top-5;
                    if (extra>0 && available>0) body.scrollTop+=Math.min(extra,available);
                }
            }
        }
        familyList.onkeydown = e => {
            const index=families.findIndex(item=>item.show===e.target || item.parent===e.target);
            if (index<0) return;
            const current=families[index];
            if (e.key==='ArrowRight') { e.preventDefault(); current.children[0]?.focus(); return; }
            const moves = {ArrowDown:Math.min(index+1,families.length-1), ArrowUp:Math.max(0,index-1), Home:0, End:families.length-1};
            if (!Object.hasOwn(moves,e.key)) return;
            e.preventDefault(); const item=families[moves[e.key]];
            selectFamily(item); item.show.focus();
        };
        panels.onkeydown = e => {
            if (e.key!=='ArrowLeft') return;
            const current=families.find(item=>!item.panel.hidden);
            if (current) { e.preventDefault(); current.show.focus(); }
        };
        toggle.onclick = () => setOpen(menu.hidden);
        toggle.onkeydown = e => {
            if (e.key!=='ArrowDown') return;
            e.preventDefault(); setOpen(true);
            families.find(item=>!item.panel.hidden)?.show.focus();
        };
        clear.onclick = () => {
            choices.forEach(input=>{input.checked=false;}); updateSelection(); toggle.focus({preventScroll:true});
        };
        selectFamily(families.find(item=>item.children.some(input=>input.checked)) || families[0]);
        setOpen(false); updateSelection();
    }
    // Delegate to the current modal. Editing rebuilds the picker and must not accumulate document handlers.
    function dismissOutsideEventPicker(e) {
        const picker = id('subEventPicker'), toggle=id('subEventToggle');
        if (toggle?.getAttribute('aria-expanded')==='true' && !picker.contains(e.target)) toggle.click();
    }
    document.addEventListener('pointerdown',dismissOutsideEventPicker,true);
    document.addEventListener('focusin',dismissOutsideEventPicker,true);
    document.addEventListener('keydown',e=>{
        if (e.key!=='Escape' || id('modalOverlay').classList.contains('hidden')) return;
        const toggle=id('subEventToggle');
        if (toggle?.getAttribute('aria-expanded')!=='true') return;
        e.preventDefault(); e.stopImmediatePropagation();
        toggle.click(); toggle.focus({preventScroll:true});
    },true);
    function mountMonitorForm() {
        const range = id('newTaskDateRange');
        if (!range || range.dataset.mounted) return;
        range.dataset.mounted = 'true';
        const refreshDates = () => {
            const custom = range.value==='custom';
            id('taskCustomDates').hidden=!custom;
            for (const input of [id('newTaskDateFrom'),id('newTaskDateTo')]) {input.required=custom; input.disabled=!custom;}
        };
        range.onchange=refreshDates;
        refreshDates(); buildEventSelector();
        for (const groupId of ['taskSourceGroup','taskImpactGroup','taskSentimentGroup','taskEventTypeGroup']) {
            id(groupId).setAttribute('aria-label',id(groupId).closest('fieldset').querySelector('legend').textContent.replace('必填','').trim());
        }
        id('newTaskName').focus({preventScroll:true});
    }
    function monitorError(input,message) {
        id('taskSaveStatus').textContent=message;
        input.setCustomValidity(message);input.reportValidity();input.setCustomValidity('');
        return false;
    }
    function validMonitorCriteria() {
        const name=id('newTaskName'), range=id('newTaskDateRange');
        if (!name.value.trim()) return monitorError(name,'请填写订阅名称。');
        if (!range.value) return monitorError(range,'请选择发布日期范围。');
        if (range.value==='custom') {
            const start=id('newTaskDateFrom'), end=id('newTaskDateTo');
            if (!start.value || !start.validity.valid) return monitorError(start,'请选择有效的开始日期。');
            if (!end.value || !end.validity.valid) return monitorError(end,'请选择有效的结束日期。');
            if (start.value>end.value) return monitorError(end,'结束日期须不早于开始日期。');
        }
        if (!checks('taskSourceGroup').length && !splitTerms(value('newTaskCustomSource')).length)
            return monitorError(id('taskSourceGroup').querySelector('input'),'请至少选择或添加一个信源站点。');
        return true;
    }


    const monitorFields = {
        name: 'newTaskName', desc: 'newTaskDesc', freq: 'newTaskFreq', customSource: 'newTaskCustomSource'
    };
    function editMonitorRecord(index) {
        const record = monitors[index];
        showModal('addMonitorTask');
        mountMonitorForm();
        modal.querySelector('h3').textContent = '编辑订阅';
        id('newTaskName').dataset.index = index;
        const frequency = id('newTaskFreq');
        if (record.freq && !Array.from(frequency.options).some(option => option.value === record.freq))
            frequency.add(new Option(record.freq, record.freq));
        for (const [key, field] of Object.entries(monitorFields)) id(field).value = record[key] || '';
        id('newTaskDateRange').value = record.dateRange || 'all';
        id('newTaskDateRange').dispatchEvent(new Event('change'));
        id('newTaskDateFrom').value = record.dateFrom || '';
        id('newTaskDateTo').value = record.dateTo || '';
        for (const [key,,fieldId] of objectFields) id(fieldId).value = (record.objects?.[key] || []).join('、');
        setChecks('taskImpactGroup',record.impact || []);
        setChecks('taskSentimentGroup',record.sentiment || []);
        buildEventSelector(record.eventTypes || []);
        id('subCustomSource').open = Boolean(record.customSource);
        setChecks('taskSourceGroup', record.sources || []);
        const field = id('taskDescriptionField');
        window.taskDescriptionTools.mount(field);
        window.taskDescriptionTools.restore(field, record.attachments || []);
    }
    window.editMonitorTask = editMonitorRecord;
    window.saveMonitorTask = async function () {
        const field = id('taskDescriptionField');
        const editor = window.taskDescriptionTools;
        if (!field || field.dataset.saving) return;
        const status = id('taskSaveStatus');
        if (editor.busy(field)) { status.textContent = '附件正在读取，请稍候再保存。'; return; }
        if (!validMonitorCriteria()) return;
        const idx = id('newTaskName').dataset.index;
        const original = idx === undefined ? null : monitors[idx];
        const record = {...original,...Object.fromEntries(Object.entries(monitorFields).map(([key, name]) => [key, value(name)]))};
        record.dateRange = value('newTaskDateRange');
        record.dateFrom = record.dateRange === 'custom' ? value('newTaskDateFrom') : '';
        record.dateTo = record.dateRange === 'custom' ? value('newTaskDateTo') : '';
        record.objects = Object.fromEntries(objectFields.map(([key,,input]) => [key,splitTerms(value(input))]));
        record.impact = checks('taskImpactGroup');
        record.sentiment = checks('taskSentimentGroup');
        const selectedTypes = new Set(all('#taskEventTypeGroup [data-event-type]:checked').map(input => input.value));
        const retainedTypes = (original?.eventTypes || []).filter(type => selectedTypes.delete(type));
        record.eventTypes = [...retainedTypes,...selectedTypes];
        record.freq ||= '实时';
        record.sources = checks('taskSourceGroup');
        record.enabled = original?.enabled ?? true;
        const pending = editor.pending(field);
        const retained = new Set(editor.retained(field));
        const previous = original?.attachments || [];
        record.attachments = previous.filter(item => retained.has(item.id)).concat(
            pending.map(({id, name, type, size}) => ({id, name, type, size}))
        );
        field.dataset.saving = 'true';
        const form = field.closest('.sub-form');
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
        details('订阅已保存',monitorFacts(record),'可在「系统设置 → 监控任务」中查看或编辑。本订阅及附件保存在当前浏览器。');
    };
    renderSettings('rules');
    renderSettings('monitors');

    const exits = load('exits', []);
    const exitGrid = document.querySelector('#page-monitoring button[onclick*="addExitTask"]').parentElement.nextElementSibling;
    const holdings = [
        // 标的名称、证券代码、示例价（元/股）、涨跌幅（%）、成交量（万股）、预警状态。
        ['宁德时代', '300750.SZ', 185.60, -5.23, 128.5, '异常放量下跌'],
        ['比亚迪', '002594.SZ', 245.80, 2.15, 85.3],
        ['迈瑞医疗', '300760.SZ', 298.50, -3.12, 42.1, '跌破均线'],
        ['贵州茅台', '600519.SH', 1680.00, 0.85, 15.8],
        ['中芯国际', '688981.SH', 52.35, 1.82, 68.4],
        ['汇川技术', '300124.SZ', 62.45, 0.35, 28.6],
        ['招商银行', '600036.SH', 36.82, 1.04, 2580.6],
        ['中国平安', '601318.SH', 48.76, -1.33, 3145.2],
        ['长江电力', '600900.SH', 26.48, 0.68, 4392.8],
        ['美的集团', '000333.SZ', 66.18, 2.81, 1864.3, '放量上涨'],
        ['立讯精密', '002475.SZ', 33.27, -1.54, 3752.1],
        ['紫金矿业', '601899.SH', 17.62, 3.28, 9473.5, '放量上涨'],
        ['中国移动', '600941.SH', 104.36, -0.46, 986.7],
        ['恒瑞医药', '600276.SH', 42.58, 1.72, 2287.4],
        ['隆基绿能', '601012.SH', 17.36, -3.45, 6835.9, '跌破均线'],
        ['三一重工', '600031.SH', 16.84, 0.96, 4263.8],
        ['万华化学', '600309.SH', 76.90, -1.18, 845.3],
        ['中信证券', '600030.SH', 22.46, 2.37, 5190.6],
        ['海尔智家', '600690.SH', 28.68, 0.00, 1551.2],
        ['中国中车', '601766.SH', 6.82, 1.19, 7588.9],
        ['京东方A', '000725.SZ', 4.18, -0.95, 12640.7],
        ['中兴通讯', '000063.SZ', 29.34, 2.02, 1041.8],
        ['海康威视', '002415.SZ', 31.26, -0.67, 2332.6],
        ['宝钢股份', '600019.SH', 6.54, 1.08, 3846.9]
    ].map(([name, symbol, price, change, volume, status = '正常']) => ({
        name, symbol, cents: Math.round(price * 100), change, volume, status
    }));
    const positionsKey='positions';
    const scopeButtons=all('[data-stock-scope]');
    let stockScope='all';
    const stockTable = document.querySelector('#monitorHoldingsCard table');
    const priceFormat = new Intl.NumberFormat('zh-CN', {minimumFractionDigits:2, maximumFractionDigits:2});
    const stockColors = ['bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-purple-100 text-purple-700',
        'bg-orange-100 text-orange-700', 'bg-red-100 text-red-700', 'bg-cyan-100 text-cyan-700'];
    const stockStatusColors = {
        '正常': 'bg-success-100 text-success-700',
        '异常放量下跌': 'bg-danger-100 text-danger-700',
        '跌破均线': 'bg-warning-100 text-warning-700',
        '放量上涨': 'bg-warning-100 text-warning-700'
    };
    function holdingRow(stock, index) {
        const row = node('tr', null, 'table-row-hover');
        const label = node('div', null, 'flex items-center gap-2');
        const avatar = node('span', stock.name[0], 'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ' + stockColors[index % stockColors.length]);
        avatar.setAttribute('aria-hidden', 'true');
        const identity = node('div');
        identity.append(node('p', stock.name, 'font-medium dark:text-white'), node('p', stock.symbol, 'text-xs text-secondary-500'));
        label.append(avatar, identity);
        const first = node('td', null, 'px-4 py-3');
        first.append(label);
        const price = priceFormat.format(stock.cents / 100);
        const change = (stock.change > 0 ? '+' : '') + stock.change.toFixed(2) + '%';
        const changeColor = stock.change < 0 ? 'text-danger-600' : stock.change > 0 ? 'text-success-600' : 'text-secondary-500';
        const volume = stock.volume.toFixed(1) + '万股';
        const status = node('td', null, 'px-4 py-3 text-center');
        status.append(node('span', stock.status, 'px-2 py-0.5 rounded-full text-xs ' + stockStatusColors[stock.status]));
        const action = node('td', null, 'px-4 py-3 text-center');
        const detail = node('button', null, 'text-primary-600 hover:text-primary-700 text-xs');
        detail.type = 'button';
        detail.setAttribute('aria-label', '查看' + stock.name + '行情详情');
        const eye = node('i', null, 'fas fa-eye mr-1');
        eye.setAttribute('aria-hidden', 'true');
        detail.append(eye, '查看');
        detail.onclick = () => {
            details(stock.name + ' · 持仓异动详情', [
            ['证券代码', stock.symbol], ['最新价', price + ' 元/股'], ['涨跌幅', change],
            ['成交量', volume], ['预警状态', stock.status]
            ], '示例持仓行情快照');
            const selected=load(positionsKey,[]).includes(stock.symbol);
            const toggle=button(selected?'从我的持仓移除':'登记为我的持仓',()=>{
                const current=new Set(load(positionsKey,[]));
                if(selected) current.delete(stock.symbol); else current.add(stock.symbol);
                if(save(positionsKey,[...current])) {renderStocks();closeModal();}
            });
            const panel=modal.firstElementChild;
            panel.insertBefore(toggle,panel.lastElementChild);
        };
        action.append(detail);
        row.append(first, node('td', price, 'px-4 py-3 text-right dark:text-white'),
            node('td', change, 'px-4 py-3 text-right font-medium ' + changeColor),
            node('td', volume, 'px-4 py-3 text-right text-secondary-600 dark:text-secondary-300'), status, action);
        return row;
    }
    function renderStocks() {
        const owned = new Set(load(positionsKey, []));
        const shown = stockScope === 'positions' ? holdings.filter(stock => owned.has(stock.symbol)) : holdings;
        stockTable.tBodies[0].replaceChildren(...shown.map(holdingRow));
        if (!shown.length) {
            const row = stockTable.tBodies[0].insertRow();
            const message = row.insertCell();
            message.colSpan = 6;
            message.className = 'px-4 py-3 text-sm text-secondary-500';
            message.textContent = '尚未登记持仓。可在股票详情中登记。';
        }
        id('monitorStockCount').textContent = shown.length + ' 只 · ' + (stockScope==='positions' ? '已登记 · 示例行情' : '示例持仓');
        scopeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.stockScope === stockScope)));
    }
    scopeButtons.forEach(button => button.onclick = () => { stockScope = button.dataset.stockScope; renderStocks(); });
    renderStocks();
    for (const card of exitGrid.children) {
        const [name, condition] = all('p', card).map(el => el.textContent);
        asClickable(card, () => details(name + ' · 退出提醒', [['提醒条件', condition], ['当前状态', card.querySelector('span').textContent]], '内置项目示例'));
    }
    const exitTemplate = exitGrid.firstElementChild.cloneNode(true);
    const priceCardUpdates = new Map();
    const quoteKey = symbol => storagePrefix + 'exit-quote:' + symbol;
    const money = cents => (cents / 100).toFixed(2);
    function asCents(input) {
        const raw = input.value.trim();
        if (!raw || !/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
        const cents = Math.round(Number(raw) * 100);
        return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
    }
    function observation(rule) {
        try {
            const saved = JSON.parse(localStorage.getItem(quoteKey(rule.symbol)));
            if (saved && Number.isSafeInteger(saved.cents) && saved.cents > 0)
                return {cents:saved.cents, source:'手动更新 · ' + new Date(saved.time).toLocaleString('zh-CN')};
        } catch {}
        const holding = holdings.find(item => item.symbol === rule.symbol);
        if (holding && rule.initialCents !== holding.cents)
            return {cents:rule.initialCents,source:'创建任务时的观察价'};
        return holding ? {cents:holding.cents,source:'内置持仓行情快照（示例）'} :
            {cents:rule.initialCents,source:'创建任务时填写的观察价'};
    }
    function triggerAt(rule, direction) {
        const threshold = direction === 'up' ? rule.up : rule.down;
        if (threshold == null || rule.unit === 'price') return threshold;
        const units = direction === 'up' ? 10000 + threshold : 10000 - threshold;
        const target = rule.base * units / 10000;
        return direction === 'up' ? Math.ceil(target) : Math.floor(target);
    }
    function ruleConditions(rule) {
        return ['up','down'].filter(dir => (dir === 'up' ? rule.up : rule.down) != null).map(dir => {
            const upper = dir === 'up';
            const label = upper ? '上涨' : '下跌';
            const threshold = upper ? rule.up : rule.down;
            return label + (rule.unit === 'percent' ? ' ' + money(threshold) + '%' : '') +
                '（观察价' + (upper?' ≥ ':' ≤ ') + money(triggerAt(rule,dir)) + ' 元）';
        });
    }
    function priceState(rule, cents) {
        const up = triggerAt(rule,'up'), down = triggerAt(rule,'down');
        if (up != null && cents >= up) return ['up','已触发上涨提醒'];
        if (down != null && cents <= down) return ['down','已触发下跌提醒'];
        return ['watch','监测中'];
    }
    function readPriceRule(reportError) {
        const stock = id('exitStock'), custom = stock.value === 'custom';
        const code = custom ? id('exitCustomCode') : stock;
        const symbol = code.value.trim().toUpperCase();
        const holding = holdings.find(item => item.symbol === symbol);
        const base = asCents(id('exitPriceBase'));
        const upBox = id('exitUpValue'), downBox = id('exitDownValue');
        const up = asCents(upBox), down = asCents(downBox);
        const unit = id('exitPriceUnit').value;
        const reject = (field, message) => {
            if (reportError) {
                field.focus();field.setCustomValidity(message);field.reportValidity();field.setCustomValidity('');
            }
            return null;
        };
        if (!symbol || (custom && !/^[A-Z0-9][A-Z0-9.-]{0,31}$/.test(symbol)))
            return reject(code,'请选择持仓，或填写有效的证券代码。');
        if (!base) return reject(id('exitPriceBase'),'基准价须大于 0，最多保留两位小数。');
        const initialCents = holding ? holding.cents : asCents(id('exitInitialQuote'));
        if (!initialCents) return reject(id('exitInitialQuote'),'请填写大于 0 的当前观察价。');
        if ((!up && upBox.value) || upBox.validity.badInput) return reject(upBox,'上涨阈值须大于 0，最多保留两位小数。');
        if ((!down && downBox.value) || downBox.validity.badInput) return reject(downBox,'下跌阈值须大于 0，最多保留两位小数。');
        if (!up && !down) return reject(upBox,'请至少填写上涨或下跌其中一个阈值。');
        if (unit === 'percent' && down !== null && down >= 10000) return reject(downBox,'下跌幅度须小于 100%。');
        if (unit === 'price' && up !== null && up <= base) return reject(upBox,'上涨目标价须高于基准价。');
        if (unit === 'price' && down !== null && down >= base) return reject(downBox,'下跌目标价须低于基准价。');
        if (unit === 'percent' && !Number.isSafeInteger(base * (10000 + (up || 0))))
            return reject(id('exitPriceBase'),'价格或阈值超出可计算范围。');
        const rule = {symbol,base,unit,up,down,initialCents};
        if (down !== null && triggerAt(rule,'down') < 1) return reject(downBox,'下跌触发价须至少为 0.01 元。');
        return rule;
    }
    function mountExitForm() {
        const type = id('exitReminderType');
        if (!type || type.dataset.ready) return;
        type.dataset.ready = 'true';
        const stock = id('exitStock'), unit = id('exitPriceUnit'), priceBox = id('exitPriceControls');
        stock.add(new Option('请选择持仓股票',''));
        holdings.forEach(item => stock.add(new Option(item.name+' · '+item.symbol,item.symbol)));
        stock.add(new Option('自定义股票','custom'));
        const drafts = {};
        let previousUnit = unit.value;
        function update() {
            const price = type.value === '股价涨跌阈值';
            priceBox.hidden = !price;
            id('exitDateControls').hidden = price;
            id('exitProjectName').placeholder = price ? '可选，默认使用股票名称或代码' : '如：XX科技';
            if (!price) return;
            const custom = stock.value === 'custom';
            id('exitSymbolCustom').hidden = id('exitInitialQuoteField').hidden = !custom;
            id('exitUpLabel').textContent = unit.value === 'percent' ? '上涨幅度（%）' : '上涨目标价（元/股）';
            id('exitDownLabel').textContent = unit.value === 'percent' ? '下跌幅度（%）' : '下跌目标价（元/股）';
            const rule = readPriceRule(false);
            id('exitRulePreview').textContent = rule ? ruleConditions(rule).join(' 或 ') : '';
        }
        type.onchange = update;
        stock.onchange = () => {
            const holding = holdings.find(item => item.symbol===stock.value);
            id('exitPriceBase').value = holding ? money(observation(holding).cents) : '';
            update();
        };
        unit.onchange = () => {
            drafts[previousUnit] = [id('exitUpValue').value,id('exitDownValue').value];
            [id('exitUpValue').value,id('exitDownValue').value] = drafts[unit.value] || ['',''];
            previousUnit = unit.value;
            update();
        };
        priceBox.addEventListener('input',update);
        id('saveExitReminder').onclick = saveExit;
        update();
    }
    function refreshPriceCards(symbol) {
        for (const update of priceCardUpdates.get(symbol) || []) update();
    }
    window.addEventListener('storage',event => {
        if (!event.key || event.key === storagePrefix+positionsKey) renderStocks();
        if (!event.key) {for(const symbol of priceCardUpdates.keys()) refreshPriceCards(symbol);}
        else if (event.key.startsWith(quoteKey(''))) refreshPriceCards(event.key.slice(quoteKey('').length));
    });
    function showPriceExit(item) {
        const rule = item.priceRule, latest = observation(rule), state = priceState(rule,latest.cents);
        const change = (latest.cents / rule.base - 1) * 100;
        details(item.name + ' · 股价退出提醒', [
            ['监测股票',rule.symbol],['提醒条件',ruleConditions(rule).join(' 或 ')],['基准价',money(rule.base)+' 元/股'],
            ['当前观察价',money(latest.cents)+' 元/股（较基准 '+(change>0?'+':'')+change.toFixed(2)+'%）'],
            ['价格来源',latest.source],['当前状态',state[1]],['备注',item.note]
        ],'根据持仓快照或手动更新的观察价判断，当前浏览器保存提醒。');
        const panel = modal.firstElementChild, form = node('form',null,'exit-price-observation');
        const label = node('label','新的观察价（元/股）');
        const input = node('input');
        input.id='exitObservationPrice'; input.type='number';input.min='0.01';input.step='0.01';input.required=true;
        input.value=money(latest.cents);
        label.htmlFor=input.id;
        const submit = node('button','更新观察价'); submit.type='submit';submit.id='updateExitObservation';
        form.append(label,input,submit);
        form.onsubmit = event => {
            event.preventDefault();
            const cents = asCents(input);
            if (!cents) {input.setCustomValidity('请填写正数，最多两位小数。');input.reportValidity();input.setCustomValidity('');return;}
            try {localStorage.setItem(quoteKey(rule.symbol),JSON.stringify({cents,time:new Date().toISOString()}));}
            catch {alert('观察价未保存，请检查浏览器存储。');return;}
            refreshPriceCards(rule.symbol);
            showPriceExit(item);
        };
        panel.insertBefore(form,panel.lastElementChild);
    }
    function appendPriceExit(item) {
        const rule = item.priceRule, card = node('button',null,'exit-price-card');
        card.type='button';
        const body=node('span'), title=item.name === rule.symbol ? rule.symbol : item.name+' · '+rule.symbol;
        const name=node('strong',title), condition=node('span',ruleConditions(rule).join(' 或 '));
        const badge=node('span',null,'exit-price-status'), detail=node('small');
        body.append(name,condition,detail);
        card.append(body,badge);
        function update() {
            const latest=observation(rule), [state,label]=priceState(rule,latest.cents);
            card.dataset.exitState=state;
            badge.textContent=label;
            detail.textContent='观察价 '+money(latest.cents)+' 元/股 · '+latest.source;
        }
        const entries=priceCardUpdates.get(rule.symbol)||[];
        entries.push(update);priceCardUpdates.set(rule.symbol,entries);
        card.onclick=()=>showPriceExit(item);
        update();exitGrid.prepend(card);
    }
    function appendExit(item) {
        if (item.priceRule) { appendPriceExit(item); return; }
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
        const name=id('exitProjectName'), type=id('exitReminderType').value, note=id('exitReminderNote').value.trim();
        let item;
        if (type === '股价涨跌阈值') {
            const rule=readPriceRule(true);
            if (!rule) return;
            const symbolName=holdings.find(holding=>holding.symbol===rule.symbol)?.name || rule.symbol;
            item={name:name.value.trim()||symbolName,type,note,priceRule:rule};
        } else {
            const date=id('exitReminderDate'), days=id('exitReminderDays');
            days.min='0';days.step='1';
            for(const field of [name,date,days]) {
                if (!must(field,'请填写有效的'+field.parentElement.querySelector('label').textContent)) return;
            }
            item={name:name.value.trim(),type,date:date.value,days:days.value,note};
        }
        const next=[...load('exits',exits),item];
        if (!save('exits',next)) return;
        exits.splice(0,exits.length,...next);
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
    const activeDdLookups = new Map();
    const validLei = /^[A-Z0-9]{18}\d{2}$/;
    const companyName = text => String(text || '').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
    function gleifSourceUrl(lei) {
        return 'https://search.gleif.org/#/record/'+lei;
    }
    async function queryDdRegistry(name, signal) {
        const term=name.trim();
        const isCode=/^[0-9A-HJ-NP-RT-UWXY]{18}$/i.test(term);
        const url=new URL('https://api.gleif.org/api/v1/lei-records');
        url.searchParams.set(isCode?'filter[entity.registeredAs]':'filter[entity.legalName]',isCode?term.toUpperCase():term);
        url.searchParams.set('page[size]','10');
        const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/vnd.api+json'}});
        if (!response.ok) throw Error('公开登记接口不可用');
        const data=await response.json();
        if (!Array.isArray(data.data)) throw Error('无法读取公开登记资料');
        const matches=new Map();
        for (const item of data.data) {
            const entity=item?.attributes?.entity, lei=item?.id;
            if (!entity || !validLei.test(lei) || typeof entity.legalName?.name!=='string') continue;
            const exact=isCode ? String(entity.registeredAs || '').toUpperCase()===term.toUpperCase()
                && (entity.jurisdiction==='CN' || entity.legalAddress?.country==='CN')
                : companyName(entity.legalName.name)===companyName(term);
            if (!exact) continue;
            matches.set(lei,{lei,title:entity.legalName.name,url:gleifSourceUrl(lei),
                registeredAs:entity.registeredAs || '',jurisdiction:entity.jurisdiction || '',
                updatedAt:item.attributes.registration?.lastUpdateDate || '',matchedBy:isCode?'code':'name'});
        }
        if (matches.size>1) return {status:'ambiguous'};
        if (!matches.size) return {status:'empty'};
        return {status:'found',source:[...matches.values()][0]};
    }
    function renderDdLookup(host,task) {
        const result=task.publicLookup || {}, busy=activeDdLookups.has(task.id);
        const state=busy?'pending':result.status;
        const messages={
            pending:busy?'正在查询 GLEIF 公开登记…':'尚未取得本次查询结果，可重新查询。',
            found:'已找到与输入主体一致的公开登记。',
            empty:'本次未找到名称或登记代码完全匹配的公开记录。',
            ambiguous:'匹配到多个登记主体，暂不采纳。可使用统一社会信用代码进一步区分。',
            unavailable:'公开登记接口暂不可用，尽调任务已保留。'
        };
        const summary=node('p',messages[state] || '尚未查询公开登记。');
        summary.dataset.ddLookupStatus=state || 'idle';
        host.replaceChildren(node('h4','GLEIF 公开登记','font-semibold'),summary);
        const source=result.source;
        if (state==='found' && source && validLei.test(source.lei)) {
            const link=node('a',source.title+' · GLEIF 登记原文');
            link.href=gleifSourceUrl(source.lei);link.target='_blank';link.rel='noopener noreferrer';
            host.append(link,node('p','LEI：'+source.lei+' · 按'+(source.matchedBy==='code'?'登记代码':'企业全称')+'匹配'));
            if (source.registeredAs) host.append(node('p','登记编号：'+source.registeredAs));
            if (source.jurisdiction) host.append(node('p','登记辖区：'+source.jurisdiction));
            if (source.updatedAt) host.append(node('p','来源更新日期：'+source.updatedAt.slice(0,10)));
        }
        if (result.checkedAt && !busy) host.append(node('p','查询时间：'+new Date(result.checkedAt).toLocaleString('zh-CN'),'text-xs text-secondary-500'));
        if (!busy && state!=='found' && task.id) host.append(button('重新查询公开登记',()=>startDdLookup(task)));
    }
    function refreshDdLookup(task) {
        for (const host of all('.dd-lookup',modal)) if(host.dataset.ddTask===task.id) renderDdLookup(host,task);
    }
    function writeDdLookup(task,lookup,expectRequest) {
        const rows=load('diligence',ddTasks);
        const index=rows.findIndex(row=>row.id===task.id && row.onlineSupplement===true);
        if (index<0 || (expectRequest && rows[index].publicLookup?.request!==expectRequest)) {
            if(index>=0) task.publicLookup=rows[index].publicLookup;
            return false;
        }
        rows[index]={...rows[index],publicLookup:lookup};
        task.publicLookup=lookup;
        return save('diligence',rows);
    }
    async function startDdLookup(task) {
        if (task.onlineSupplement!==true || activeDdLookups.has(task.id)) return;
        const request=crypto.randomUUID();
        if (!writeDdLookup(task,{status:'pending',request})) return;
        const controller=new AbortController();
        activeDdLookups.set(task.id,request);refreshDdLookup(task);
        const timer=setTimeout(()=>controller.abort(),10000);
        let result;
        try { result=await queryDdRegistry(task.name,controller.signal); }
        catch { result={status:'unavailable'}; }
        finally {clearTimeout(timer);activeDdLookups.delete(task.id);}
        writeDdLookup(task,{...result,checkedAt:new Date().toISOString()},request);
        refreshDdLookup(task);
    }
    function showDdSupplement(task) {
        const host=node('section',null,'dd-lookup');
        host.dataset.ddTask=task.id;host.setAttribute('aria-live','polite');
        const panel=modal.firstElementChild;
        panel.insertBefore(host,panel.lastElementChild);
        renderDdLookup(host,task);
    }


    function viewDdTask(row, task) {
        const fields = [
            ['企业名称', row.cells[0].textContent], ['尽调类型', row.cells[2].textContent],
            ['进度', row.cells[3].textContent], ['报告状态', row.cells[5].textContent]
        ];
        if (task) fields.push(['关联业务', task.business], ['尽调维度', (task.dimensions || []).join('、')], ['备注', task.note], ['是否联网补充', task.onlineSupplement===true?'开启':'关闭']);
        details('尽调任务详情', fields, task ? '本浏览器已登记任务，待补充企业资料。' : '内置任务示例');
        if (task?.onlineSupplement===true) showDdSupplement(task);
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
        if (task.onlineSupplement===true) action.append(button('查看联网补充报告',()=>{
            details('尽调任务 · 联网补充报告',[['企业名称或信用代码',task.name],['是否联网补充','开启']],'公开法人登记资料仅用于核对企业主体。');
            showDdSupplement(task);
        }));
        row.append(action);
        ddTable.prepend(row);
    }
    ddTasks.forEach(appendDdTask);
    refreshDdTotals();
    window.saveDdTask = function () {
        if (!must(id('ddTaskName'), '请输入企业名称或统一社会信用代码')) return;
        const dimensions = all('#ddTaskDimensions input:checked').map(input=>input.nextElementSibling.textContent.trim());
        if (!dimensions.length) { alert('请选择至少一个尽调维度'); return; }
        const task = {id:crypto.randomUUID(),name:value('ddTaskName'),type:value('ddTaskType'),business:value('ddTaskBiz'),
            dimensions,note:modal.querySelector('textarea').value.trim(),onlineSupplement:id('ddTaskOnline').checked};
        const rows=[...load('diligence',ddTasks),task];
        if (!save('diligence',rows)) return;
        ddTasks.push(task);
        appendDdTask(task);
        refreshDdTotals();
        closeModal();
        if (task.onlineSupplement) startDdLookup(task);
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
        output.body.append(node('p', '投研风控平台 · 报告'), body.cloneNode(true));
        for (const action of all('button', output)) {
            if (action.dataset.handled !== undefined) action.replaceWith(node('p', '处理状态：' + (action.dataset.handled === 'yes' ? '已处理' : '待处理')));
            else action.remove();
        }
        frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 1000), {once:true});
        frame.contentWindow.focus();
        frame.contentWindow.print();
    }
    const handled = new Set(load('annotations', []));
    const originalSampleReport = window.showAnnotationReport;
    let activeFile = null;
    window.showAnnotationReport = index => {
        activeFile = fileReports[index];
        if (activeFile && Array.isArray(activeFile.checks)) return showUploadedReport(index);
        return originalSampleReport(index);
    };
    function showUploadedReport(index) {
        const file = fileReports[index];
        if (!file) return backToCompliance();
        const root = document.getElementById('annotationReportBody');
        const make = (tag, text, cls) => {
            const el = document.createElement(tag);
            el.textContent = text;
            if (cls) el.className = cls;
            return el;
        };
        const back = make('button', '返回合规核查', 'px-3 py-2 border rounded-lg text-sm');
        back.onclick = () => window.backToCompliance();
        const title = make('h2', '文件校验报告：《' + file.name + '》', 'text-xl font-bold my-3 dark:text-white');
        const print = make('button', '导出报告', 'px-4 py-2 bg-primary-600 text-white rounded-lg mt-3');
        root.replaceChildren(back, title, make('p', [file.category, file.department, file.when].filter(Boolean).join(' · '), 'text-sm text-secondary-500'), print);
        const body = make('section', '', 'bg-white dark:bg-secondary-800 rounded-xl border p-5 mt-4 space-y-3');
        body.append(make('h3','校验记录','font-semibold'), make('p','检查范围：' + file.checks.join('、')),
            make('p', file.summary || '已登记文件名称与大小，正文待复核。'));
        (file.annotations || []).forEach((a,i) => {
            const card = make('article','','border rounded-lg p-3 space-y-2');
            card.append(make('h4', (i+1) + '. ' + a.title, 'font-semibold'),
                make('p', a.loc, 'text-xs text-secondary-500'), make('blockquote', a.quote),
                make('p',a.note,'text-sm text-secondary-500'));
            if (a.url && /^https:\/\//.test(a.url)) {
                const link = make('a','查看制度原文','text-sm text-primary-600');
                link.href = a.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; card.append(link);
            }
            card.append(make('button','标记已处理','px-3 py-1 border rounded text-sm')); body.append(card);
        });
        root.append(body);
        document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
        document.getElementById('page-annotationReport').classList.remove('hidden');
        document.getElementById('pageTitle').textContent = '文件校验报告';
    }
    function wireReport(root) {
        const title = root.querySelector('h2');
        if (!title) return;
        const report = root.id === 'annotationReportBody' ? activeFile : null;
        const exportBtn = all('button', root).find(el => el.textContent.trim() === '导出报告');
        if (exportBtn) {
            exportBtn.onclick = () => printableReport(root);
            exportBtn.title = '打印报告或保存为 PDF';
            const caption = title.nextElementSibling;
            if (caption && !report?.checks && !caption.dataset.demo) {
                caption.prepend('演示样例 · ');
                caption.dataset.demo = 'true';
            }

        }
        if (!report) return;
        const actionButtons = all('button', root).filter(el => el.textContent.trim() === '标记已处理');
        actionButtons.forEach((el, index) => {
            const key = (Array.isArray(report.checks) ? report.id || report.name + ':' + report.when : report.name) + ':' + index;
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
                updateFileCount();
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
    const samples = fileReports.slice();
    const submissions = load('compliance-files', []).filter(item => item?.name && Array.isArray(item.checks));
    const latestChecks = load('sample-checks', []);
    const now = () => new Date().toLocaleString('zh-CN', {hour12:false});
    const fileCount = fileList.previousElementSibling.querySelector('span');
    const archive = node('details',null,'border-t p-4 text-sm dark:text-white');
    archive.id = 'localReviewArchive';
    const archiveLabel = node('summary',null,'cursor-pointer text-secondary-500');
    const archiveList = node('div',null,'space-y-3 mt-3');
    archiveList.id = 'localReviewArchiveList';
    archive.append(archiveLabel,archiveList);
    fileList.after(archive);
    function updateFileCount() {
        const sampleCount = samples.reduce((n,r) => n + r.annotations.length,0);
        const active = submissions.filter(item=>!item.archived).length;
        fileCount.textContent = '共 ' + (samples.length + active) + ' 个文件 · ' + sampleCount + ' 处示例批注' +
            (active ? ' · 本机上传 ' + active + ' 份' : '');
    }
    for (const [index, card] of checkCards.entries()) {
        const descriptor = card.querySelector('h4 + p');
        if (!samples[index] || !descriptor) continue;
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
    function changeArchive(item, archived) {
        const next = load('compliance-files', []);
        const record = next.find(row=>item.id ? row?.id === item.id :
            row?.name === item.name && row.when === item.when && row.bytes === item.bytes);
        if (!record) { alert('该记录已更新，请刷新页面后重试。'); return; }
        record.archived = archived;
        if (save('compliance-files',next)) renderSubmissions(next);
    }
    function appendSubmission(item,index) {
        const card = node('div', null, 'local-review-entry p-5 space-y-2');
        const move = button('移出列表', () => changeArchive(item,true));
        move.title = '移出后不再参与制度问答，可在列表下方恢复。电脑上的原件不受影响。';
        const controls = node('div',null,'flex flex-wrap gap-2');
        controls.append(button('查看校验报告', () => window.showAnnotationReport(index)),move);
        card.append(node('h4', item.name, 'font-medium dark:text-white'),
            node('p', '本机上传 · ' + item.category + ' · ' + item.department + ' · ' + item.when, 'text-sm text-secondary-500'),
            controls);
        fileList.prepend(card);
    }
    function drawArchive() {
        archiveList.replaceChildren();
        if (!archive.open) return;
        archiveList.append(node('p','已移出的记录仅保存在此浏览器，恢复后可重新查看报告、用于制度问答。','text-xs text-secondary-500'));
        for (const item of submissions.filter(x=>x.archived)) {
            const entry = node('div',null,'flex flex-wrap gap-2 items-center justify-between');
            const label = node('span',item.name+' · '+item.when);
            label.style.overflowWrap = 'anywhere';
            entry.append(label,button('恢复',()=>changeArchive(item,false)));
            archiveList.append(entry);
        }
    }
    archive.addEventListener('toggle',drawArchive);
    function renderSubmissions(records) {
        const valid = records.filter(item=>item?.name && Array.isArray(item.checks));
        submissions.splice(0,submissions.length,...valid);
        all('.local-review-entry',fileList).forEach(card=>card.remove());
        // Keep report indices stable so existing links cannot point to a different file.
        fileReports.length = samples.length;
        for (const item of submissions) {
            const index = fileReports.push(item.archived ? null : item) - 1;
            if (!item.archived) appendSubmission(item,index);
        }
        const removed = submissions.filter(item=>item.archived).length;
        archive.hidden = !removed;
        if (!removed) archive.open = false;
        archiveLabel.textContent = '已移出（'+removed+'）';
        drawArchive();
        updateFileCount();
        for (const link of all('#complianceChat a[href^="#/compliance/"]')) {
            const i = Number(link.hash.split('/').pop());
            const passage = link.closest('.dg-chat-passage');
            if (passage) passage.hidden = !fileReports[i];
        }
        if (activeFile?.checks && !submissions.some(item=>!item.archived && item.id===activeFile.id)) {
            activeFile = null;
            id('annotationReportBody').replaceChildren();
            if (!id('page-annotationReport').classList.contains('hidden')) window.backToCompliance();
        }
    }
    renderSubmissions(submissions);
    window.addEventListener('storage',event=>{
        if (event.key===storagePrefix+'compliance-files') renderSubmissions(load('compliance-files',[]));
    });
    function allowedFiles() {
        return value('complianceDocCategory') === '会议纪要' ? '.pdf,.doc,.docx,.txt' : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md';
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
        if (!id('complianceFileLibrary')) {
            const label=node('label','归入制度知识库','block mt-3 text-xs text-secondary-500');
            const library=node('select',null,'block mt-1 w-full px-3 py-2 border rounded-lg dark:bg-secondary-700 dark:text-white text-sm');
            library.id='complianceFileLibrary';
            for (const [title,key] of [['仅校验此文件',''],['母公司内部制度','parent'],['子公司制度','subsidiary']]) library.add(new Option(title,key));
            label.append(library);
            id('complianceDocCategory').closest('.grid').after(label);
        }
        function updateTypes() {
            picker.accept = allowedFiles();
            hint.textContent = '支持 ' + picker.accept.split(',').map(ext=>ext.slice(1).toUpperCase()).join('、') + ' · 单个文件最多 15 MB';
        }
        updateTypes();
        asClickable(box, () => picker.click());
        picker.onchange = () => {
            instruction.textContent = picker.files[0]?.name || '点击或拖拽文件至此处上传';
        };
        enableDrop(box, files => { picker.files = files; picker.onchange(); });
        id('complianceDocCategory').addEventListener('change', updateTypes);
    }
    function reviewText(blocks, checks) {
        const annotations = [], numbered = new Map();
        const sameNumber = checks.includes('制度逻辑自证'), conflicts = checks.includes('条款互斥排查');
        const external = checks.includes('外部合规校验');
        const fund = 'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/zcglcpba/xgzc/201912/t20191222_19878.html';
        const law = 'https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html';
        for (const [i, block] of blocks.entries()) {
            const text = String(block.text || '').trim();
            if (!text) continue;
            const loc = block.loc || '第 ' + (i + 1) + ' 段';
            const flag = (title, note, match, url) => {
                const start = Math.max(0, match - 44);
                annotations.push({title, note, loc, quote:text.slice(start, start + 180), url});
            };
            const article = /^(第[一二三四五六七八九十百千零〇\d]+条)(?!之)/.exec(text);
            if (sameNumber && article) {
                if (numbered.has(article[1])) flag('条款编号重复', '同一编号此前出现于' + numbered.get(article[1]) + '。请核对是否为引用、目录或重复编号。', 0);
                else numbered.set(article[1],loc);
            }
            if (conflicts && /(?:可以|允许)/.test(text) && /(?:不得|禁止)/.test(text))
                flag('同段含有许可和限制措辞','请结合适用对象和例外条件确认两处措辞是否指向同一事项。',text.search(/可以|允许/));
            const commitment = /保本|保底收益|最低收益|本金安全/.exec(text);
            if (external && commitment) flag('收益承诺用语','核对是否涉及私募基金推介，并区分承诺、风险提示和禁止性表述。参照募集行为管理办法第二十四条。',commitment.index,fund);
            const director = /关联董事/.exec(text);
            if (external && director) flag('关联董事表决','核对事项是否属于公司法第一百八十二至一百八十四条的范围，并查阅第一百八十五条的回避要求。',director.index,law);
        }
        return annotations;
    }
    window.runComplianceCheck = async function () {
        const picker = id('workflowComplianceFile'), file = picker?.files?.[0];
        if (!file) { alert('请先选择文件'); return; }
        if (!file.size || !allowedFiles().split(',').some(ext => file.name.toLowerCase().endsWith(ext))) {
            alert('文件为空或格式与文档分类不符，请重新选择。'); return;
        }
        if (file.size > 15 * 1024 * 1024) { alert('请选择 15 MB 以内的文件。'); return; }
        const checks = labelsOfChecked();
        if (!checks.length) { alert('请至少选择一个检查项'); return; }
        const submit = modal.querySelector('button[onclick="runComplianceCheck()"]');
        if (!submit || submit.disabled) return;
        submit.disabled = true;
        const item = {id: crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2),
            name:file.name, bytes:file.size, category:value('complianceDocCategory'), library:value('complianceFileLibrary'),
            department:modal.querySelectorAll('select')[1].value, when:now(), checks, annotations:[], passages:[]};
        try {
            if (/\.(pdf|docx|pptx|txt|md)$/i.test(file.name)) {
                const blocks = (await window.readInvestmentDocument(file)).filter(b => b.text?.trim());
                if (blocks.length) {
                    const flags = reviewText(blocks, checks);
                    item.annotations = flags.slice(0,50);
                    item.summary = '读取 ' + blocks.length + ' 个正文片段，按勾选项匹配到 ' + flags.length + ' 条核对线索。' +
                        (flags.length > 50 ? '展示前 50 条。' : '') + '条款适用性须结合上下文复核。';
                    if (item.library) item.passages = blocks.slice(0,100).map(b=>({loc:b.loc || '正文',text:b.text.trim().slice(0,1200)}));
                } else item.summary = '已核对文件格式及大小；未读取到可检索正文，待人工核对。';
            } else item.summary = '已核对文件格式及大小；此格式暂需人工审阅正文。';
        } catch { item.summary = '已核对文件格式及大小；正文读取未完成，请复核原文件或改用有文本层的版本。'; }
        if (!picker.isConnected) return;
        if (picker.files?.[0] !== file) { submit.disabled = false; return; }
        const next = load('compliance-files', submissions).concat(item);
        if (!save('compliance-files', next)) { submit.disabled=false; return; }
        renderSubmissions(next);
        closeModal();
    };

    const fixModal = () => {
        if (id('complianceFormatHint') && !id('workflowComplianceFile')) wireComplianceUpload();
        const descriptionField = id('taskDescriptionField');
        if (descriptionField) {
            mountMonitorForm();
            window.taskDescriptionTools.mount(descriptionField);
        }
        if (id('exitReminderType')) mountExitForm();
    };
    new MutationObserver(fixModal).observe(modal, {childList:true});
    fixModal();
})();
