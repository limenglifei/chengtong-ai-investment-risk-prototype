(() => {
    'use strict';
    const id = key => document.getElementById(key);
    const names = {
        'industry-weekly':'行业周报', 'company-deep':'公司深度', 'financial-review':'财务点评',
        'peer-benchmark':'同行对标', 'post-investment':'投后管理报告', 'ipo-analysis':'IPO 分析报告'
    };
    const prefix = 'ct.writing-templates.v1:' + new URL('./', document.baseURI).pathname + ':';
    const maxSections = 40;
    const helpText = 'TXT、MD、DOCX，单个文件最多 2 MB。每行填写“章节标题｜写作指引”，也可使用 Markdown 或 Word 标题分节。';
    const el = (tag, className, text) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    };
    function action(text, className, callback) {
        const control = el('button', className, text);
        control.type = 'button';
        control.onclick = callback;
        return control;
    }
    function validate(sections) {
        if (!Array.isArray(sections) || !sections.length || sections.length > maxSections) throw Error('请保留 1—40 个章节。');
        for (const entry of sections) {
            if (!Array.isArray(entry) || entry.length !== 2 || entry.some(text => typeof text !== 'string')) throw Error('章节格式无效。');
            if (!entry[0].trim() || entry[0].length > 100) throw Error('章节标题须为 1—100 个字符。');
            if (entry[1].length > 3000) throw Error('单个章节的指引最多 3000 个字符。');
        }
        return sections.map(([title, guide]) => [title.trim(), guide.trim()]);
    }
    function parseOutline(lines) {
        const sections = [];
        let current = null;
        for (const input of lines) {
            const line = input.trim();
            if (!line) continue;
            const heading = line.match(/^#{1,6}\s+(.+)$/);
            const delimiter = line.search(/[|｜\t]/);
            const numbered = line.match(/^(?:第[零一二三四五六七八九十百\d]+[章节]|[一二三四五六七八九十百]+[、.．]|\d{1,2}[.、．][ \t]*)\s*(.+)$/);
            if (delimiter > 0 && !heading) {
                current = [line.slice(0, delimiter).trim(), line.slice(delimiter + 1).trim()];
            } else if (heading || numbered) {
                current = [(heading || numbered)[1].trim(), ''];
            } else {
                if (!current) throw Error('未识别首个章节。请用“章节标题｜写作指引”、编号标题或标题样式开始。');
                current[1] += (current[1] ? '\n' : '') + line;
                continue;
            }
            sections.push(current);
        }
        return validate(sections);
    }
    async function readTemplate(file) {
        if (!file.size || file.size > 2 * 1024 * 1024) throw Error('请上传大小在 2 MB 以内的非空文件。');
        if (!/\.(txt|md|docx)$/i.test(file.name)) throw Error('支持 TXT、MD 或 DOCX 格式。');
        if (!/\.docx$/i.test(file.name)) {
            const text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
            return parseOutline(text.split(/\r\n?|\n/));
        }
        // Preserve Word paragraph headings, which become section boundaries in the report.
        const parts = window.fflate.unzipSync(new Uint8Array(await file.arrayBuffer()), {filter:entry => {
            if (!['word/document.xml','word/styles.xml'].includes(entry.name)) return false;
            if (entry.originalSize > 4 * 1024 * 1024) throw Error('Word 正文过大，请精简模板。');
            return true;
        }});
        if (!parts['word/document.xml']) throw Error('没有找到 Word 正文，请另存为 DOCX。');
        const xml = new DOMParser().parseFromString(new TextDecoder().decode(parts['word/document.xml']), 'application/xml');
        if (xml.querySelector('parsererror')) throw Error('Word 正文格式错误。');
        const ns = xml.documentElement.namespaceURI;
        const styles = new Map();
        if (parts['word/styles.xml']) {
            const stylesheet = new DOMParser().parseFromString(new TextDecoder().decode(parts['word/styles.xml']), 'application/xml');
            for (const style of stylesheet.getElementsByTagNameNS(ns,'style')) {
                const styleId = style.getAttributeNS(ns,'styleId');
                const name = style.getElementsByTagNameNS(ns,'name')[0]?.getAttributeNS(ns,'val') || '';
                const level = style.getElementsByTagNameNS(ns,'outlineLvl')[0]?.getAttributeNS(ns,'val');
                styles.set(styleId, /^(?:heading|标题)\s*[1-9]$/i.test(name) || /^[0-8]$/.test(level || ''));
            }
        }
        const lines = Array.from(xml.getElementsByTagNameNS(ns,'p'), paragraph => {
            const texts = Array.from(paragraph.getElementsByTagNameNS(ns, 't'), item => item.textContent);
            const style = paragraph.getElementsByTagNameNS(ns,'pStyle')[0]?.getAttributeNS(ns,'val') || '';
            const level = paragraph.getElementsByTagNameNS(ns,'outlineLvl')[0]?.getAttributeNS(ns,'val');
            const heading = styles.get(style) || /^(?:Heading|标题)\s*[1-9]$/i.test(style) || (level != null && /^[0-8]$/.test(level));
            return (heading && texts.length ? '# ' : '') + texts.join('');
        });
        return parseOutline(lines);
    }

    window.createWritingTemplates = function(plans, guidance) {
        const keys = Object.keys(plans);
        const defaults = key => plans[key].map((title, index) => [title, guidance[key][index] || '']);
        const fallback = () => ({builtin:null, custom:[], selected:'builtin'});
        function read(key) {
            const state = fallback();
            try {
                const saved = JSON.parse(localStorage.getItem(prefix + key));
                if (!saved || typeof saved !== 'object') return state;
                if (saved.builtin) {try {state.builtin = validate(saved.builtin);} catch {}}
                for (const item of Array.isArray(saved.custom) ? saved.custom : []) {
                    if (!item || typeof item.id !== 'string' || item.id === 'builtin' || typeof item.name !== 'string') continue;
                    try {state.custom.push({id:item.id, name:item.name, sections:validate(item.sections)});} catch {}
                }
                if (state.custom.some(item => item.id === saved.selected)) state.selected = saved.selected;
            } catch {}
            return state;
        }
        function write(key, change) {
            const state = read(key);
            change(state);
            try {localStorage.setItem(prefix + key, JSON.stringify(state));}
            catch {throw Error('本浏览器未能保存模板，请检查存储权限和可用空间。');}
            return state;
        }
        const picker = el('div','wt-picker');
        picker.id = 'writingTemplatePicker';
        const field = el('div','wt-picker-field'), label = el('label','','报告模板');
        const select = el('select'); select.id = 'wtTemplateSelect'; label.htmlFor = select.id;
        const file = el('input'); file.type = 'file'; file.hidden = true; file.accept = '.txt,.md,.docx'; file.id = 'wtUploadFile';
        const upload = action('上传自定义模板','wt-secondary',()=>file.click());
        const notes = el('div','wt-picker-notes');
        const hint = el('p','wt-hint', helpText); hint.id = 'wtUploadHint'; upload.setAttribute('aria-describedby',hint.id);
        const configure = el('a','wt-link','配置内置模板'); configure.href = '#/settings/writing-templates';
        const message = el('p','wt-hint'); message.setAttribute('role','status'); message.id = 'wtUploadStatus';
        field.append(label, select);
        picker.append(field, upload, file);
        notes.append(hint, configure, message);
        let scene = null, reading = 0;
        function refreshPicker() {
            if (!scene) return;
            const state = read(scene);
            select.replaceChildren(new Option('内置模板 · ' + (names[scene] || scene), 'builtin'),
                ...state.custom.map(item => new Option(item.name, item.id)));
            select.value = state.selected;
            select.title = select.selectedOptions[0].textContent;
        }
        select.onchange = () => {
            reading++;
            try {
                write(scene, state => {state.selected = select.value;});
                select.title = select.selectedOptions[0].textContent;
                message.textContent = '已切换报告模板。';
            }
            catch (err) {message.textContent = err.message; refreshPicker();}
        };
        file.onchange = async () => {
            const document = file.files[0]; file.value = '';
            if (!document || !scene) return;
            const target = scene, job = ++reading;
            message.textContent = '正在读取模板…';
            try {
                const sections = await readTemplate(document);
                if (job !== reading || scene !== target) return;
                const key = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
                write(target, state => {
                    state.custom.push({id:key, name:document.name, sections});
                    state.selected = key;
                });
                refreshPicker();
                picker.dispatchEvent(new Event('change', {bubbles:true}));
                message.textContent = '已采用「' + document.name + '」，共 ' + sections.length + ' 个章节。';
            } catch (err) {
                if (job === reading) message.textContent = err.message && /[\u4e00-\u9fff]/.test(err.message)
                    ? err.message : '无法读取文件，请确认文本为 UTF-8 编码，或另存为标准 DOCX。';
            }
        };
        const sceneSelect = id('wtSettingsScene'), rows = id('wtSettingsRows');
        const status = id('wtSettingsStatus'), drafts = new Map();
        for (const key of keys) sceneSelect.add(new Option(names[key] || key, key));
        let editing = sceneSelect.value;
        function readRows() {
            return Array.from(rows.children, line => [line.querySelector('input').value, line.querySelector('textarea').value]);
        }
        function addRow([heading, guidance]) {
            const line = el('div','wt-segment');
            const titleLabel = el('label','wt-field','章节标题'), title = el('input');
            title.maxLength = 100; title.value = heading; titleLabel.append(title);
            const guideLabel = el('label','wt-field','写作指引'), guide = el('textarea');
            guide.rows = 2; guide.maxLength = 3000; guide.value = guidance; guideLabel.append(guide);
            const remove = action('移除','wt-link', () => {line.remove(); drafts.set(editing,readRows());});
            remove.setAttribute('aria-label','移除章节' + heading);
            line.append(titleLabel,guideLabel,remove); rows.append(line);
            return title;
        }
        function drawEditor() {
            rows.replaceChildren();
            const records = drafts.get(editing) || read(editing).builtin || defaults(editing);
            records.forEach(addRow);
        }
        rows.oninput = () => {drafts.set(editing, readRows());status.textContent = '';};
        sceneSelect.onchange = () => {editing=sceneSelect.value; status.textContent=''; drawEditor();};
        configure.addEventListener('click', () => {
            sceneSelect.value = scene;
            sceneSelect.dispatchEvent(new Event('change'));
        });
        id('wtAdd').onclick = () => {
            if (rows.children.length >= maxSections) {status.textContent = '最多可添加 40 个章节。';return;}
            addRow(['','']).focus(); drafts.set(editing,readRows());
        };
        id('wtSave').onclick = () => {
            try {
                const sections = validate(readRows());
                write(editing, state => {state.builtin=sections;});
                drafts.delete(editing); drawEditor(); refreshPicker(); status.textContent = '已保存本场景的内置模板。';
            } catch (err) { status.textContent = err.message; }
        };
        id('wtRestore').onclick = () => {
            try {
                write(editing, state => {state.builtin=null;});
                drafts.delete(editing); drawEditor(); refreshPicker(); status.textContent = '已恢复本场景的默认章节。';
            } catch (err) { status.textContent = err.message; }
        };
        window.addEventListener('storage', event => {
            if (!event.key || event.key.startsWith(prefix)) {refreshPicker();drawEditor();}
        });
        drawEditor();
        return {
            mount(key, sourceOptions) {
                if (!keys.includes(key) || !sourceOptions.parentElement) return;
                if (scene !== key) {reading++; message.textContent='';}
                scene = key;
                sourceOptions.prepend(picker);
                sourceOptions.parentElement.after(notes);
                refreshPicker();
            },
            getSections(key) {
                if (!keys.includes(key)) return [];
                const state = read(key);
                return state.custom.find(item => item.id === state.selected)?.sections || state.builtin || defaults(key);
            }
        };
    };
})();

