(() => {
    'use strict';

    const definitions = [
        { name: '项目名称', labels: ['申请项目名称', '项目名称', '项目名称全称', '项目全称'] },
        { name: '申请部门', labels: ['申请部门', '申报部门', '提报部门', '发起部门'] },
        { name: '申请人', labels: ['申请人姓名', '申请人员姓名', '申请人', '申报人', '提报人'] },
        { name: '申请金额', labels: ['本次申请金额', '本次申报金额', '申请金额', '申报金额', '申请经费', '申请资金'] },
        { name: '截止日期', labels: ['申请截止日期', '申请截止时间', '申报截止日期', '办理截止日期', '截止日期', '截止时间', '截止至'] }
    ];

    const sample = [
        '示例材料 · 项目事项申请单',
        '项目名称：园区设备更新试点',
        '申请部门：运营管理部；申请人：沈宁',
        '预算金额：80 万元；本次申请金额：18.60 万元',
        '签署日期：2026 年 12 月 10 日；申请截止日期：2026 年 12 月 28 日'
    ].join('\n');
    const sectionKeys = new Map(definitions.flatMap(({name, labels}) => labels.map(label => [label, name])));
    const tokens = [...sectionKeys.keys()].sort((a, b) => b.length - a.length).join('|');
    // A label starts at a field boundary. Substrings in phrases such as "上年度申请金额" are ignored.
    const labelPattern = new RegExp(
        '(?:^|[\\t\\s|｜；;，,。•·、（(])(?:[-*#]\\s*)?(' + tokens + ')' +
        '(?:[（(]\\s*(元|万元|亿元|人民币元|人民币万元)\\s*[）)])?' +
        '(?:(?:\\s*[*_]{0,2}\\s*(?:[:：=|｜]|为)\\s*[*_]{0,2}\\s*)|(?:\\s+)|(?=$))',
        'gu'
    );
    const moneyPattern = /^(?:人民币\s*|RMB\s*|CNY\s*|[¥￥]\s*)?(?:\d{1,3}(?:[,，]\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:亿元|万元|元|万|亿)?$/iu;
    const datePattern = /^(?:(?:\d{4}\s*[年./-]\s*)?\d{1,2}\s*[月./-]\s*\d{1,2}\s*[日号]?|本月底|本周[一二三四五六日天]|下周[一二三四五六日天])(?:\s*(?:[上下]午\s*)?\d{1,2}\s*[:：时点]\s*(?:\d{1,2}\s*分?)?)?(?:\s*(?:之前|前))?$/u;
    const placeholder = /^(?:无|暂无|待填(?:写)?|待定|未填写|未提供|N\/A|[-—_/]+)$/iu;
    const textLimit = 400000;

    function plainBlocks(value) {
        return value.split(/\r?\n/).map((line, i) => ({text:line.trim(), loc:'第 ' + (i + 1) + ' 行'})).filter(line => line.text);
    }
    function cleanValue(name, raw, unit) {
        let value = raw.trim().replace(/^[*_：:\s]+/u, '').replace(/[*_\s]+$/u, '');
        // Leave digit group separators in monetary amounts intact.
        value = value.split(/[;；|｜。！？!?]|[，,](?!\d{3}(?:[,，.]\d|\s*(?:元|万|亿|$)))/u, 1)[0].trim();
        value = value.split(/\s+(?=[\p{Script=Han}A-Za-z]{2,12}\s*[:：])/u, 1)[0].trim();
        if (!value || placeholder.test(value) || value.length > 90 || /[:：]/u.test(value) && name !== '截止日期') return '';
        if (name === '申请金额') {
            if (!moneyPattern.test(value)) return '';
            if (unit && !/[元万亿]$/u.test(value)) value += ' ' + unit;
        }
        if (name === '截止日期' && !datePattern.test(value)) return '';
        return value;
    }
    function extractFields(blocks) {
        const result = Object.fromEntries(definitions.map(({name}) => [name, []]));
        const lines = blocks.flatMap(block => String(block.text || '').split(/\r?\n/).map(text => ({
            text: text.trim(), loc: String(block.loc || '')
        }))).filter(block => block.text);
        // Markdown tables expose explicit column boundaries. Keep the heading with its unit.
        const bareLabel = new RegExp('^(' + tokens + ')(?:[（(]\\s*(元|万元|亿元|人民币元|人民币万元)\\s*[）)])?\\s*[:：]?$','u');
        const parseLabel = text => bareLabel.exec(text.replace(/[*_]/gu,'').trim());
        function add(key, raw, unit, quote, loc) {
            const value = cleanValue(key, raw, unit);
            if (value && !result[key].some(hit => hit.value === value)) result[key].push({value, quote, loc});
        }
        const tableLines = new Set();
        const cells = text => text.trim().replace(/^[|｜]|[|｜]$/gu,'').split(/[|｜]/u).map(cell => cell.trim());
        for (let i = 0; i + 1 < lines.length; i++) {
            if (!/[|｜]/u.test(lines[i].text)) continue;
            const header = cells(lines[i].text).map(parseLabel);
            if (!header.some(Boolean) || header.length < 2) continue;
            const rule = cells(lines[i+1].text);
            if (rule.length !== header.length || !rule.every(cell => /^:?-{2,}:?$/u.test(cell))) continue;
            tableLines.add(i); tableLines.add(i+1);
            for (let j = i + 2; j < lines.length; j++) {
                if (!/[|｜]/u.test(lines[j].text)) break;
                const data = cells(lines[j].text);
                if (data.length !== header.length) break;
                tableLines.add(j);
                header.forEach((mark,k) => {
                    if (mark) add(sectionKeys.get(mark[1]),data[k],mark[2],lines[i].text+'\n'+lines[j].text,lines[j].loc);
                });
            }
        }
        for (const [index, line] of lines.entries()) {
            if (tableLines.has(index)) continue;
            const formatted = line.text.replace(/\*{1,2}|_{2}/gu, '');
            const marks = [...formatted.matchAll(labelPattern)];
            for (const [i, mark] of marks.entries()) {
                const key = sectionKeys.get(mark[1]);
                let raw = formatted.slice(mark.index + mark[0].length, marks[i + 1]?.index ?? formatted.length);
                let quote = line.text, loc = line.loc;
                if (!raw.trim() && i === marks.length - 1) {
                    const next = lines[index + 1];
                    // Word tables can place a label and value in consecutive cells.
                    const samePage = next && (!/页|幻灯片/u.test(line.loc) || next.loc === line.loc);
                    const precedingLabel = lines[index-1] && parseLabel(lines[index-1].text);
                    if (samePage && !precedingLabel && !/[:：|｜]/u.test(next.text) && !parseLabel(next.text)) {
                        raw = next.text;
                        quote += '\n' + next.text;
                        if (loc !== next.loc) loc += ' 至 ' + next.loc;
                    }
                }
                add(key, raw, mark[2], quote, loc);
            }
        }
        return result;
    }

    function mount(root, shared) {
        const make = (tag, text, className) => {
            const e = document.createElement(tag);
            if (text !== undefined) e.textContent = text;
            if (className) e.className = className;
            return e;
        };
        function button(text, className) {
            const el = make('button', text, className);
            el.type = 'button';
            return el;
        }
        function field(caption, control) {
            const label = make('label', undefined, 'of-field');
            label.append(make('span', caption), control);
            return label;
        }

        const sourceCard = make('section', undefined, 'of-card');
        const toolbar = make('div', undefined, 'of-actions');
        const file = make('input');
        file.id = 'of-field-file';
        file.type = 'file';
        file.accept = '.pdf,.docx,.pptx,.txt,.md';
        const upload = field('选择附件（PDF、DOCX、PPTX、TXT、MD，最大 15 MB）', file);
        const source = make('textarea');
        source.id = 'of-field-source';
        source.rows = 5;
        source.maxLength = textLimit;
        source.placeholder = '例如：项目名称：园区设备更新试点';
        const useSample = button('使用示例附件', 'of-secondary');
        const analyze = button('提取字段', 'of-primary');
        const message = make('p', '', 'of-note');
        message.setAttribute('role', 'status');
        toolbar.append(analyze, useSample);
        sourceCard.append(make('h3', '附件与正文'), upload, field('附件正文（可粘贴或修改）', source), toolbar, message);

        const reviewCard = make('section', undefined, 'of-card');
        reviewCard.hidden = true;
        const reviewList = make('div', undefined, 'of-fields-list');
        const confirm = button('确认字段并回填 OA 表单', 'of-primary');
        const reviewHint = make('p', '', 'of-note');
        reviewHint.setAttribute('role', 'status');
        reviewCard.append(make('h3', '核对提取字段'), make('p', '可检查字段来源、修改识别值或手动补录。空字段会保留在草稿中供后续填写。', 'of-note'), reviewList, confirm, reviewHint);

        const formCard = make('section', undefined, 'of-card');
        formCard.hidden = true;
        const preview = make('dl', undefined, 'of-fields-preview');
        const save = button('保存到企业 OA 草稿', 'of-secondary');
        const saveHint = make('p', '', 'of-note');
        saveHint.setAttribute('role', 'status');
        formCard.append(make('h3', '项目事项申请 · OA 草稿'), preview, save, saveHint);
        root.replaceChildren(sourceCard, reviewCard, formCard);

        const inputs = new Map();
        let imported = null, revision = 0, approved = null, saved = null, saving = false;
        function clearReview() {
            approved = null;
            inputs.clear();
            reviewCard.hidden = true;
            formCard.hidden = true;
            reviewHint.textContent = '';
            saveHint.textContent = '';
        }
        function markEdit() {
            approved = null;
            formCard.hidden = true;
            reviewHint.textContent = '请核对修改后的字段，再回填 OA 表单。';
        }
        function renderReview(blocks) {
            const hits = extractFields(blocks);
            reviewList.replaceChildren();
            clearReview();
            let identified = 0;
            for (const {name} of definitions) {
                const suggestions = hits[name];
                const row = make('div', undefined, 'of-field-review');
                const input = make('input');
                input.type = 'text';
                input.dataset.field = name;
                input.maxLength = 180;
                input.placeholder = suggestions.length > 1 ? '有多个候选值，请选择或填写' : '待补录';
                if (suggestions.length === 1) input.value = suggestions[0].value;
                input.addEventListener('input', markEdit);
                inputs.set(name, input);
                row.append(field(name, input));
                if (suggestions.length) {
                    identified++;
                    const details = make('details');
                    if (suggestions.length > 1) details.open = true;
                    details.append(make('summary', suggestions.length > 1 ? '发现多个候选值，请核对来源' : '查看来源 · ' + suggestions[0].loc, 'of-note'));
                    for (const hit of suggestions) {
                        const excerpt = make('blockquote', hit.quote, 'of-note');
                        if (suggestions.length > 1) {
                            const pick = button('采用「' + hit.value + '」', 'of-secondary');
                            pick.addEventListener('click', () => { input.value = hit.value; markEdit(); });
                            details.append(make('p', hit.loc, 'of-note'), excerpt, pick);
                        } else details.append(excerpt);
                    }
                    row.append(details);
                } else row.append(make('small', '原文未找到明确字段', 'of-note'));
                reviewList.append(row);
            }
            message.textContent = '已提取 ' + identified + ' 个字段的候选值，共 ' + definitions.length + ' 个字段可核对。';
            reviewCard.hidden = false;
        }
        source.addEventListener('input', () => {
            revision++;
            imported = null;
            clearReview();
            message.textContent = '正文已更新，可重新提取字段。';
        });
        useSample.addEventListener('click', () => {
            revision++;
            imported = null;
            source.value = sample;
            renderReview(plainBlocks(sample));
        });
        analyze.addEventListener('click', () => {
            if (!source.value.trim()) {
                message.textContent = '请先选择附件、粘贴正文或使用示例。';
                source.focus(); return;
            }
            renderReview(imported || plainBlocks(source.value));
        });
        file.addEventListener('change', async () => {
            const selected = file.files[0];
            if (!selected) return;
            const request = ++revision;
            clearReview();
            imported = null;
            source.value = '';
            const description = selected.name;
            message.textContent = '正在读取「' + description + '」…';
            try {
                if (selected.size > 15 * 1024 * 1024) throw Error('文件超过 15 MB。');
                const blocks = await shared.readFile(selected);
                if (revision !== request) return;
                const text = blocks.map(block => block.text).join('\n');
                if (!text.trim()) throw Error('未读到文字，可先进行 OCR 或粘贴正文。');
                if (text.length > textLimit) throw Error('正文超过 40 万字，请按章节导入。');
                imported = blocks;
                source.value = text;
                renderReview(blocks);
                message.textContent = '已读取「' + description + '」。' + message.textContent;
            } catch (err) {
                if (revision === request) message.textContent = '无法读取附件。' + (err.name === 'PasswordException' ? '请使用已解锁的 PDF。' : err.message || '可改为粘贴正文。');
            } finally {
                if (revision === request) file.value = '';
            }
        });

        confirm.addEventListener('click', () => {
            const fields = Object.fromEntries([...inputs].map(([name, input]) => [name, input.value.trim()]).filter(([,v]) => v));
            if (!Object.keys(fields).length) {
                reviewHint.textContent = '请至少核对并填写一个字段。';
                return;
            }
            if (JSON.stringify(approved) !== JSON.stringify(fields)) approved = fields;
            shared.setFields({...fields});
            preview.replaceChildren();
            for (const {name} of definitions) {
                const row = make('div', undefined, 'of-row');
                row.append(make('dt', name), make('dd', fields[name] || '待填写'));
                preview.append(row);
            }
            formCard.hidden = false;
            syncSave();
            reviewHint.textContent = '已回填至下方草稿。邮件编辑也可引用本次核对的字段。';
            formCard.scrollIntoView({block:'nearest'});
        });
        function syncSave() {
            const available = shared.isConnected('oa.form.save');
            save.disabled = saving || !available || approved === saved;
            if (approved && approved === saved) return;
            if (!saving && approved) saveHint.textContent = available ? '可将已核对的字段保存到已连接的企业 OA。' : '当前为本地草稿。连接支持草稿保存的企业 OA 后可同步。';
        }
        window.addEventListener('office:connectionchange', syncSave);
        save.addEventListener('click', async () => {
            if (!approved || saving || approved === saved) return;
            if (!shared.isConnected('oa.form.save')) {
                saveHint.textContent = '请先在连接设置中配置企业 OA 接口。';
                return;
            }
            const fields = approved;
            saving = true;
            save.disabled = true;
            saveHint.textContent = '正在保存企业 OA 草稿…';
            try {
                const response = await shared.connect('oa.form.save', {formType:'项目事项申请', fields:{...fields}});
                if (fields !== approved) return;
                const ref = response?.draftId || response?.id;
                if (ref === undefined || ref === null || String(ref).trim() === '') throw Error('企业 OA 未返回草稿编号，请在 OA 端核对保存状态。');
                saved = fields;
                saveHint.textContent = '企业 OA 已保存草稿（' + String(ref) + '）。';
            } catch (err) {
                if (fields === approved) saveHint.textContent = '保存失败。' + (err.message || '请检查企业连接后重试。');
            } finally {
                saving = false;
                save.disabled = !shared.isConnected('oa.form.save') || approved === saved;
            }
        });
    }
    window.OfficeFields = {mount};
})();

