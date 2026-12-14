(() => {
    'use strict';
    const forms = new WeakMap();
    const formats = /\.(pdf|docx|pptx|txt|md)$/i;
    const names = { city:'城市',company:'企业',product:'产品',technology:'技术',person:'人物',target: '补充监控标的', indicators: '行情与业务指标', threshold: '预警阈值', freq: '监控频率' };
    const fields = {city:'#taskObjectCity',company:'#taskObjectCompany',product:'#taskObjectProduct',technology:'#taskObjectTechnology',person:'#taskObjectPerson',target: '#newTaskTarget', threshold: '#newTaskThreshold', freq: '#newTaskFreq' };
    const aliases = {
        '股价': ['收盘价','涨跌幅'], '研报评级': ['评级下调','评级上调'], '政策舆情': ['政策发布','政策舆情'],
        'DR007 偏离度': ['DR007'], '在岸离岸汇率价差': ['在岸离岸价差','在岸与离岸汇差'],
        '卖方盈利预测与评级': ['EPS','目标价']
    };

    function node(tag, text) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        return el;
    }
    function button(text, action) {
        const el = node('button', text);
        el.type = 'button';
        el.addEventListener('click', action);
        return el;
    }
    function scoped(state, selector) {
        return state.form.querySelector(selector);
    }
    function isActive(state) {
        return state.field.isConnected && forms.get(state.field) === state
            && !state.field.closest('#modalOverlay.hidden');
    }

    function extract(text, indicators) {
        const sentences = (text.match(/[^。！？!?；;\r\n]+[。！？!?；;]?/g) || [])
            .map(s => s.trim()).filter(Boolean);
        const relevant = /监测|监控|关注|跟踪|风险|预警|阈值|执行|负责|达成|决议|决定|要求|频率|标的|目标|计划|高于|低于|波动|超过/;
        const ranked = sentences.map((str,index) => ({
            str, index, score: Number(relevant.test(str))*2 + Number(/[%％≥≤]|每日|每周|每小时|实时/.test(str))
        })).sort((a,b) => b.score-a.score || a.index-b.index);
        const points = [...new Set(ranked.map(row => row.str))].slice(0,5);
        points.sort((a,b) => sentences.indexOf(a)-sentences.indexOf(b));
        const lowerText = text.toLowerCase();
        const recognized = indicators.filter(value => [value,...(aliases[value] || [])]
            .some(token => lowerText.includes(token.toLowerCase())));
        const suggestions = {};
        if (recognized.length) suggestions.indicators = recognized;
        const target = text.match(/(?:监控标的|监测标的|监测对象|监控对象|跟踪对象|目标实体|标的(?:企业)?|对象)\s*[：:为]\s*([^\r\n。！？!?；;，,：:]{1,100})/);
        if (target) suggestions.target = target[1].trim();
        else {
            const named = text.match(/(?:监测|跟踪|监控|关注)\s*([A-Za-z0-9\u3400-\u9fff·]{2,24}?)的(?:股价|成交量|汇率|业绩|融资|回款|产能|订单|评级|风险)/);
            if (named) suggestions.target = named[1];
        }
        for (const [key,label] of [['city','城市'],['company','企业'],['product','产品'],['technology','技术'],['person','人物']]) {
            const pattern = new RegExp('(?:^|[。！？；;，,\\n\\r]|监控|监测|关注|目标)\\s*'+label+'\\s*[：:为]\\s*([^。！？；;\\r\\n]+)');
            const match = text.match(pattern);
            if (match) {
                const content = match[1].split(/[，,、]\s*(?:城市|企业|产品|技术|人物|预警阈值|阈值|频率)\s*[：:为]/)[0];
                suggestions[key] = content.trim();
            }
        }
        const threshold = text.split(/[。！？!?；;\r\n，,]/).find(clause =>
            /(?:[<>≥≤±]|超过|低于|高于|大于|小于|达到|超出|突破|跌破|至少|至多|上限|下限|阈值)[^。！？；\r\n]{0,20}[-+]?\d/.test(clause));
        if (threshold) suggestions.threshold = threshold.trim();
        const freq = text.match(/每小时|逐小时|每周|每星期|每个交易日|每个工作日|每日|每天|实时/);
        if (freq) {
            const normalized = {逐小时:'每小时',每星期:'每周',每天:'每日','每个交易日':'每日','每个工作日':'每日'};
            suggestions.freq = normalized[freq[0]] || freq[0];
        }
        const citations = {};
        if (suggestions.indicators) {
            const matches = recognized.map(value => sentences.find(sentence =>
                [value,...(aliases[value] || [])].some(token => sentence.toLowerCase().includes(token.toLowerCase()))));
            citations.indicators = [...new Set(matches.filter(Boolean))];
        }
        const excerpts = { target:suggestions.target, threshold:suggestions.threshold, freq:freq?.[0] };
        for (const key of ['city','company','product','technology','person']) excerpts[key]=suggestions[key];
        for (const [key,excerpt] of Object.entries(excerpts)) {
            if (excerpt && suggestions[key]) citations[key] = sentences.filter(sentence => sentence.includes(excerpt)).slice(0,1);
        }
        return { points, suggestions, citations };
    }
    function showStatus(state, message) { state.status.textContent = message; }
    function invalidate(state) {
        state.analysis = null;
        state.result.replaceChildren();
        state.result.hidden = true;
    }
    function syncControls(state) {
        const text = state.source.value.trim();
        state.append.disabled = state.analyze.disabled = !text;
        state.upload.disabled = state.fileInput.disabled = state.loading;
        state.cancel.hidden = !state.loading;
    }
    function sizeLabel(size) {
        if (!Number.isFinite(size)) return '';
        return size >= 1048576 ? (size / 1048576).toFixed(1) + ' MB' : Math.max(1,Math.ceil(size/1024)) + ' KB';
    }
    function appendText(state, text) {
        if (!text.trim()) return;
        const description = state.field.querySelector('#newTaskDesc');
        if (description.value.trimEnd().endsWith(text.trim())) {
            showStatus(state,'该内容已在任务描述中。');
            return;
        }
        description.value += (description.value.trim() ? '\n' : '') + text.trim();
        description.dispatchEvent(new Event('input', {bubbles:true}));
        showStatus(state, '已追加到任务描述，可在上方编辑。');
    }
    async function storedPayload(record) {
        if (record.file) return record;
        if (!window.taskAttachmentStore?.get) throw Error('附件存储暂不可用。');
        const item = await window.taskAttachmentStore.get(record.id);
        if (!item) throw Error('本浏览器未找到已保存的附件。');
        return item;
    }
    async function selectSource(state, id) {
        const serial = ++state.previewSerial;
        const record = state.files.get(id);
        invalidate(state);
        state.panel.hidden = false;
        state.selected = id;
        state.select.value = id;
        state.source.value = id ? '' : state.draft;
        state.source.readOnly = Boolean(id);
        state.source.setAttribute('aria-label', id ? '附件正文预览' : '会议纪要正文');
        syncControls(state);
        if (!record) return;
        showStatus(state, '正在打开 ' + record.name);
        try {
            const {text} = await storedPayload(record);
            if (!isActive(state) || serial !== state.previewSerial) return;
            if (typeof text !== 'string' || !text.trim()) throw Error('附件的已提取正文不可用。');
            state.source.value = text;
            showStatus(state, '已打开 ' + record.name);
            syncControls(state);
        } catch (error) {
            if (isActive(state) && serial === state.previewSerial) showStatus(state, error.message);
        }
    }
    async function download(state, record) {
        try {
            const {file} = await storedPayload(record);
            if (!isActive(state) || !state.files.has(record.id)) return;
            if (!(file instanceof Blob)) throw Error('附件原件不可用。');
            const url = URL.createObjectURL(file), link = node('a');
            link.href = url; link.download = record.name;
            state.field.append(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        } catch (error) { if (isActive(state)) showStatus(state, error.message); }
    }
    function renderFiles(state) {
        state.list.replaceChildren();
        state.select.replaceChildren(new Option('粘贴会议纪要',''));
        for (const record of state.files.values()) {
            state.select.add(new Option(record.name, record.id));
            const row = node('li'); row.dataset.attachmentId = record.id;
            const label = node('span', record.name), size = node('small', sizeLabel(record.size));
            const actions = node('span'); actions.className = 'td-file-actions';
            const preview = button('预览', () => selectSource(state, record.id));
            const save = button('下载', () => download(state, record));
            const remove = button('移除', () => {
                state.files.delete(record.id);
                if (!record.file) state.removed.add(record.id);
                const wasSelected = state.selected === record.id;
                if (wasSelected) selectSource(state, '');
                renderFiles(state);
                showStatus(state, '已从当前表单移除 ' + record.name + '。保存任务后生效。');
            });
            preview.dataset.fileAction = 'preview'; save.dataset.fileAction = 'download'; remove.dataset.fileAction = 'remove';
            for (const btn of [preview,save,remove]) btn.setAttribute('aria-label', btn.textContent + ' ' + record.name);
            actions.append(preview,save,remove); row.append(label,size,actions); state.list.append(row);
        }
        state.select.value = state.selected;
    }
    async function addFiles(state, files) {
        if (!files.length) return;
        if (state.loading) { showStatus(state,'当前批次仍在读取，请稍后添加。'); return; }
        const serial = ++state.batchSerial, initialSelection = state.previewSerial;
        const report = [];
        let first = '', added = 0;
        const active = () => serial === state.batchSerial && isActive(state);
        state.loading = true; syncControls(state);
        try {
            for (const file of files) {
                if (!active()) return;
                try {
                    if (!formats.test(file.name)) throw Error('仅支持 PDF、DOCX、PPTX、TXT 和 MD。');
                    if (!file.size) throw Error('空文件。');
                    showStatus(state, '正在读取 ' + file.name);
                    const blocks = await window.readInvestmentDocument(file, progress => {
                        if (active()) showStatus(state, file.name + ' · ' + progress);
                    });
                    if (!active()) return;
                    const text = blocks.map(block => block.text).join('\n');
                    if (!text.trim()) throw Error('未读到文字。扫描件需先做 OCR。');
                    const id = crypto.randomUUID();
                    state.files.set(id,{id,name:file.name,size:file.size,type:file.type,file,text});
                    if (!first) first = id;
                    added++;
                    renderFiles(state);
                } catch (error) {
                    if (!active()) return;
                    report.push(file.name + '：' + (error.message || '读取失败'));
                }
            }
            if (first && initialSelection === state.previewSerial && !state.selected && !state.draft.trim()) {
                await selectSource(state, first);
            }
            if (active()) showStatus(state, ['已添加 ' + added + ' 个附件',...report].join('。'));
        } finally {
            if (serial === state.batchSerial) { state.loading = false; syncControls(state); }
        }
    }
    function applySuggestions(state) {
        const suggestions = state.analysis?.suggestions;
        if (!suggestions) return;
        const applied = [];
        for (const key of Object.keys(suggestions)) {
            const choice = state.result.querySelector('[data-suggestion="' + key + '"]');
            if (!choice?.checked) continue;
            if (key === 'indicators') {
                const checks = scoped(state,'#taskIndicatorGroup')?.querySelectorAll('input') || [];
                const added = [];
                for (const input of checks) {
                    if (suggestions[key].includes(input.value) && !input.checked) {
                        input.checked = true;
                        input.dispatchEvent(new Event('change',{bubbles:true}));
                        added.push(input.value);
                    }
                }
                if (added.length) applied.push(names[key]);
            } else {
                const target = scoped(state,fields[key]);
                if (!target || target.value.trim()) continue;
                if (target.tagName === 'SELECT' && !Array.from(target.options).some(o=>o.value===suggestions[key])) continue;
                target.value = suggestions[key];
                target.dispatchEvent(new Event('input',{bubbles:true}));
                target.dispatchEvent(new Event('change',{bubbles:true}));
                applied.push(names[key]);
            }
        }
        showStatus(state, applied.length ? '已填入' + applied.join('、') + '，请核对后保存。' : '已有值已保留，本次没有新增字段。');
    }
    function analyze(state) {
        const text = state.source.value.trim();
        if (!text) return;
        const inputs = [...(scoped(state,'#taskIndicatorGroup')?.querySelectorAll('input') || [])];
        const analysis = extract(text, inputs.map(i=>i.value));
        state.analysis = analysis;
        const list = node('ul');
        for (const point of analysis.points) list.append(node('li',point));
        const append = button('追加要点到任务描述', () => appendText(state, analysis.points.join('\n')));
        append.id = 'td-append-notes';
        state.result.replaceChildren(node('h4','纪要要点'),list,append);
        const suggestionList = node('div'); suggestionList.className = 'td-suggestions';
        for (const [key,value] of Object.entries(analysis.suggestions)) {
            const field = fields[key] && scoped(state,fields[key]);
            const filled = key === 'indicators' ? !inputs.some(i=>value.includes(i.value)&&!i.checked) : Boolean(field?.value.trim());
            const label = node('label'), input = node('input');
            input.type='checkbox'; input.dataset.suggestion=key; input.checked=!filled; input.disabled=filled;
            const caption = (Array.isArray(value) ? value.join('、') : value);
            label.append(input,node('span',names[key]+' · '+caption+(filled?'（保留已有值）':'')));
            suggestionList.append(label);
        }
        if (suggestionList.childElementCount) {
            const apply = button('确认填入所选建议', () => applySuggestions(state)); apply.id = 'td-apply';
            const citations = node('details'); citations.className = 'td-citations';
            citations.append(node('summary','查看建议对应原文'));
            const sources = node('ul');
            for (const [key,quotes] of Object.entries(analysis.citations)) {
                for (const quote of quotes) sources.append(node('li',names[key]+' · '+quote));
            }
            citations.append(sources);
            state.result.append(node('h4','建议字段'),suggestionList,apply,citations);
        } else state.result.append(node('p','原文中未识别到明确的监控字段。'));
        state.result.hidden = false;
        showStatus(state,'已从正文整理 ' + analysis.points.length + ' 条原文要点。');
    }

    function mount(field) {
        if (!field || forms.has(field)) return;
        const slot = field.querySelector('#taskDescriptionTools');
        if (!slot || !field.querySelector('#newTaskDesc')) return;
        slot.innerHTML = '<div class="td-toolbar"><button type="button" id="td-upload">上传附件</button><button type="button" id="td-cancel" hidden>取消读取</button><input id="td-file" type="file" accept=".pdf,.docx,.pptx,.txt,.md" multiple hidden></div><p class="td-hint" id="td-file-hint">可拖入会议纪要  PDF、DOCX、PPTX、TXT 或 MD，单个文件最多 15 MB。</p><ul class="td-files" id="td-files" aria-label="任务附件"></ul><section id="td-panel" hidden><label for="td-origin">正文来源</label><select id="td-origin"></select><textarea id="td-source" aria-label="会议纪要正文" placeholder="粘贴会议纪要，或在上方选择附件正文。" maxlength="400000"></textarea><div class="td-toolbar"><button type="button" id="td-append-text">追加正文到任务描述</button><button type="button" id="td-analyze">解析会议纪要</button></div><p class="td-hint">使用浏览器本地规则提取原文要点和字段，大模型服务待接入。</p><div id="td-result" hidden></div></section><p id="td-status" role="status" aria-live="polite"></p>';
        const get = id => slot.querySelector('#td-'+id);
        const state = {
            field, form: field.closest('#modalContent,form') || field.parentElement,
            files: new Map(), removed:new Set(), selected:'', draft:'', analysis:null, loading:false,
            previewSerial:0, batchSerial:0, status:get('status'), select:get('origin'), result:get('result'),
            list:get('files'), panel:get('panel'), append:get('append-text'), analyze:get('analyze'),
            upload:get('upload'), fileInput:get('file'), cancel:get('cancel'), source:get('source')
        };
        forms.set(field,state);
        state.upload.onclick = () => state.fileInput.click();
        state.fileInput.onchange = () => { const files = Array.from(state.fileInput.files); state.fileInput.value=''; addFiles(state,files); };
        field.querySelector('#newTaskDesc').addEventListener('paste', event => {
            const text = event.clipboardData?.getData('text/plain');
            if (!text?.trim()) return;
            state.draft = text.slice(0,state.source.maxLength);
            selectSource(state,'');
        });
        state.select.onchange = () => selectSource(state,state.select.value);
        state.source.oninput = () => {
            if (!state.selected) state.draft = state.source.value;
            invalidate(state); syncControls(state);
        };
        state.append.onclick = () => appendText(state,state.source.value);
        state.analyze.onclick = () => analyze(state);
        state.cancel.onclick = () => {
            state.batchSerial++; state.loading=false; syncControls(state);
            showStatus(state,'读取已取消，已添加的附件仍在列表中。');
        };
        field.addEventListener('dragover', e => {
            if (!Array.from(e.dataTransfer.types).includes('Files')) return;
            e.preventDefault(); field.classList.add('td-drag');
        });
        field.addEventListener('dragleave', e => { if (!field.contains(e.relatedTarget)) field.classList.remove('td-drag'); });
        field.addEventListener('drop', e => {
            if (!Array.from(e.dataTransfer.types).includes('Files')) return;
            e.preventDefault(); field.classList.remove('td-drag'); addFiles(state,Array.from(e.dataTransfer.files));
        });
        renderFiles(state); syncControls(state);
    }
    window.taskDescriptionTools = {
        mount,
        restore(field, records) {
            mount(field); const state=forms.get(field); if (!state) return;
            for (const record of records || []) {
                if (record?.id && !state.files.has(record.id) && !state.removed.has(record.id)) state.files.set(record.id,{id:record.id,name:record.name,size:record.size,type:record.type});
            }
            renderFiles(state);
        },
        pending(field) { return [...(forms.get(field)?.files.values() || [])].filter(r => r.file); },
        retained(field) { return [...(forms.get(field)?.files.values() || [])].filter(r => !r.file).map(r => r.id); },
        busy(field) { return Boolean(forms.get(field)?.loading); }
    };
})();

