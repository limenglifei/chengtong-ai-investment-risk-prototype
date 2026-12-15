/* Interactive writing workspace and knowledge assets, using the original page controls. */
(() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const value = id => byId(id).value.trim();
    const option = id => byId(id).selectedOptions[0].textContent;
    const node = (tag, text, className) => {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (className) el.className = className;
        return el;
    };
    const labelButton = (label, callback) => {
        const button = node('button', label, 'px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100');
        button.type = 'button';
        button.addEventListener('click', callback);
        return button;
    };
    function makeClickable(el, callback) {
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.addEventListener('click', callback);
        el.addEventListener('keydown', e => {
            if (e.target === el && ['Enter',' '].includes(e.key)) {
                e.preventDefault();
                el.click();
            }
        });
    }
    const style = node('style');
    style.textContent = `
    .work-outline {width:100%;padding:.55rem .75rem;border:1px solid #cbd5e1;border-radius:.5rem;background:transparent;color:inherit}
    .work-details {display:grid;grid-template-columns:auto minmax(0,1fr);gap:.8rem 1.5rem;padding:1rem 0;font-size:.9rem}
    .work-details dt {color:#64748b}.work-details dd {margin:0;overflow-wrap:anywhere}
    #reportEditor table {border-collapse:collapse;width:100%;margin:1em 0}
    #reportEditor td,#reportEditor th {border:1px solid #cbd5e1;padding:.4em}
    #page-knowledgeBase .tab-btn[aria-pressed=true] {border-bottom:2px solid currentColor;color:#2563eb}
    .work-asset[role=button]:focus-visible,.template-card[role=button]:focus-visible {outline:2px solid #2563eb;outline-offset:3px}
    @media(max-width:800px) {#smart-step4>div[style] {height:auto!important;display:block!important}
    #reportEditor {min-height:18rem;max-height:65vh}
    #page-knowledgeBase input[placeholder="搜索资产..."] {min-width:0;width:7.5rem}
    #page-knowledgeBase .tab-btn {white-space:nowrap;padding:.25rem}}
    `;
    document.head.append(style);

    const plans = {
        'industry-weekly': ['市场表现与本周事件','供需与价格跟踪','下周关注事项'],
        'company-deep': ['业务结构与竞争格局','财务表现与估值假设','投资逻辑与验证事项'],
        'financial-review': ['收入及利润变动','现金流与资产质量','关键指标与风险'],
        'peer-benchmark': ['样本与比较口径','经营表现与估值对比','差异原因与后续核验'],
        'post-investment': ['项目进展与里程碑','经营及财务监控','风险事项与退出安排'],
        'ipo-analysis': ['发行主体与上市路径','业绩质量及可比估值','审核关注点与发行窗口']
    };
    const guidance = {
        'industry-weekly': ['记录本周的重要事件及其影响范围，标明信息发布日期。','对照供给、需求和价格变化，注明统计期间与数据口径。','把待披露数据、行业会议及公司公告列入跟踪清单。'],
        'company-deep': ['梳理主营业务、客户结构和主要竞争者，逐项附上披露来源。','对齐历史财报的收入、利润和自由现金流口径，列明估值假设。','分别记录支撑判断的证据、反例与后续验证时间。'],
        'financial-review': ['以可比期间财报为依据，区分产品结构、价格及销量因素。','核对经营现金流与净利润差异，梳理应收账款和存货变化。','列示需核验的指标及同比、环比比较口径。'],
        'peer-benchmark': ['确认样本所属行业、会计期间、币种及数据来源。','按选定维度对齐各家披露口径，缺失数据留待补充。','区分业务结构与周期因素，记录验证差异所需的材料。'],
        'post-investment': ['回顾上一期计划，按企业披露和项目访谈核对里程碑。','结合预算与实际结果解释指标变动，注明期间和审计口径。','记录风险负责人、应对措施和下次检查日期。'],
        'ipo-analysis': ['整理发行主体、拟上市市场及披露进度，记录已取得文件。','核对报告期利润、现金流与同行业样本的估值口径。','以公开问询与公司披露为依据，逐项记录尚待确认的问题。']
    };
    const scenarioTemplates = window.createWritingTemplates(plans,guidance);
    const writingDrafts = new Map();
    function fieldsFor(key) {
        return key==='peer-benchmark' ? ['benchTitle','benchTarget','benchPoints'] : ['templateTitle','templateSubject','templatePoints'];
    }
    let templateType;
    let editorSource = 'smart';
    const editor = byId('reportEditor');
    const stage = byId('smart-step4');
    const templates = all('.template-card');
    for (const card of templates) {
        const key = card.getAttribute('onclick').match(/'([^']+)'/)[1];
        card.dataset.template = key;
        card.removeAttribute('onclick');
        makeClickable(card, () => window.selectTemplate(key));
    }
    const panel = byId('panel-template');
    const sourceOptions = byId('scenarioSourceOptions');
    for (const button of panel.querySelectorAll('button[onclick="generateTemplateReport()"],button[onclick="generateBenchmarkReport()"]')) {
        const actions = node('div', undefined, 'scenario-actions');
        button.before(actions);
        actions.append(button);
    }
    const library = node('select');
    library.id = 'scenarioLibrary';
    const online = node('input');
    online.type = 'checkbox';
    online.id = 'scenarioOnline';
    online.setAttribute('role','switch');
    const sourceStatus = node('span', '', 'rs-status');
    sourceStatus.id = 'scenarioSourceStatus';
    sourceStatus.setAttribute('role','status');
    const libraryLabel = node('label','参考知识库');
    libraryLabel.htmlFor = library.id;
    const onlineLabel = node('label',undefined,'rs-online');
    onlineLabel.htmlFor = online.id;
    const indicator = node('span',undefined,'rs-track');
    indicator.setAttribute('aria-hidden','true');
    onlineLabel.append(online, indicator, node('span','联网参考'));
    const datasets = window.investKnowledge.libraries();
    for (const dataset of datasets) library.add(new Option(dataset.name,dataset.id));
    const libraryField = node('div',undefined,'rs-library');
    libraryField.append(libraryLabel,library);
    sourceOptions.append(libraryField,onlineLabel);
    let generation = null;

    function cancelGeneration() {
        if (!generation) return;
        generation.abort();
        generation = null;
        sourceStatus.textContent = '';
        for (const btn of panel.querySelectorAll('[onclick*="generateTemplateReport"],[onclick*="generateBenchmarkReport"]')) btn.disabled = false;
    }
    library.addEventListener('change',() => {
        document.dispatchEvent(new CustomEvent('research:library-change',{detail:{libraryId:library.value}}));
    });
    panel.addEventListener('input',cancelGeneration);
    panel.addEventListener('change',cancelGeneration);
    window.addEventListener('popstate',cancelGeneration);
    window.addEventListener('hashchange',cancelGeneration);
    // The app also uses pushState to navigate between its mounted pages.
    const onVisibility = new MutationObserver(() => {
        if (generation && !sourceOptions.getClientRects().length) cancelGeneration();
    });
    for (const id of ['research-writing','page-research']) onVisibility.observe(byId(id),{attributes:true,attributeFilter:['class','hidden']});

    window.selectTemplate = key => {
        if (!plans[key]) return;
        cancelGeneration();
        if (templateType && templateType !== key && templateType !== 'peer-benchmark') {
            writingDrafts.set(templateType,fieldsFor(templateType).map(value));
        }
        if (templateType !== key && key !== 'peer-benchmark') {
            fieldsFor(key).forEach((id,i)=>{byId(id).value=writingDrafts.get(key)?.[i]||'';});
        }
        templateType = key;
        for (const card of templates) {
            const active = card.dataset.template === key;
            card.setAttribute('aria-pressed', String(active));
            for (const cls of ['border-primary-400','bg-primary-50','dark:bg-primary-900/20']) card.classList.toggle(cls, active);
        }
        byId('template-form').classList.toggle('hidden', key === 'peer-benchmark');
        byId('benchmark-form').classList.toggle('hidden', key !== 'peer-benchmark');
        const activeForm = byId(key === 'peer-benchmark' ? 'benchmark-form' : 'template-form');
        const actionRow = activeForm.querySelector('.scenario-actions');
        actionRow.prepend(sourceOptions);
        actionRow.after(sourceStatus);
        scenarioTemplates.mount(key,sourceOptions);
        byId('benchPeerDropdown').classList.add('hidden');
    };
    window.selectTemplate(templates[0].dataset.template);
    function smartStep(step) {
        byId('panel-smart').append(stage);
        for (let i = 1; i <= 4; i++) {
            byId('smart-step'+i).classList.toggle('hidden', i !== step);
            const indicator = byId('step'+i+'-indicator');
            indicator.classList.remove('step-active','step-pending','step-completed');
            indicator.classList.add(i === step ? 'step-active' : i < step ? 'step-completed' : 'step-pending');
            if (i < 4) {
                byId('line'+i).classList.toggle('bg-primary-500', i < step);
                byId('line'+i).classList.toggle('bg-secondary-200', i >= step);
                byId('line'+i).classList.toggle('dark:bg-secondary-600', i >= step);
            }
        }
        byId('step-label').textContent = ['输入主题','反向确认','确认大纲','编辑报告'][step-1];
    }
    const topicButtons = all('[data-free-topic]');
    const customLengths = Array.from(byId('confirmWords').options);
    let customLength = byId('confirmWords').value;
    byId('confirmWords').addEventListener('change', event => {
        if (event.target.value !== 'full') customLength = event.target.value;
    });
    for (const button of topicButtons) {
        button.addEventListener('click', () => {
            byId('smartTopic').value = button.dataset.prompt;
            byId('smartTopic').focus();
        });
    }
    function chosenReport() {
        const topic = value('smartTopic');
        const button = topicButtons.find(item => {
            const prompt = item.dataset.prompt;
            return topic === item.textContent.trim() || topic === prompt ||
                (topic.startsWith(prompt) && /^[\s，。；：、,;:]/.test(topic.slice(prompt.length)));
        });
        return button && window.freeWritingReports?.[button.dataset.freeTopic];
    }
    const countHan = text => (text.match(/\p{Script=Han}/gu) || []).length;
    function countReport(report) {
        return report.sections.reduce((sum, section) => sum + countHan(section.paragraphs.join('')), 0);
    }
    // Preserve the analyst's introduction and closing decision. A changed brief can
    // lead with a different analytical chapter without detaching its evidence.
    function orderedSections(report) {
        const sections = [...report.sections];
        const [method,audience,style] = ['confirmMethod','confirmAudience','confirmStyle'].map(value);
        const priorities = {
            financial:/现金|回款|定价|毛利|利润|财务|估值|价格/, chain:/产能|供应|组件|产品|渠道|制造|装机|供应链/,
            porter:/竞争|渠道|份额|客户|准入|采购|议价/, swot:/风险|机会|优势|反证|情景/,
            lp:/现金|资本|收益|估值|回报/, industry:/产品|产业|技术|产能|渠道/, internal:/核验|跟踪|指标|验证|口径/,
            academic:/数据|口径|证据|样本/, story:/工厂|客户|医院|项目|建设|市场/, concise:/条件|结论|关键|判断|决策/
        };
        const score = section => [method,audience,style].reduce((n,key,index) =>
            n + (priorities[key]?.test(section.title) ? 3-index : 0), 0);
        const middle = sections.slice(1,-1);
        const lead = middle.reduce((best,section) => score(section) > score(best) ? section : best, middle[0]);
        if (lead && score(lead)) return [sections[0],lead,...middle.filter(section => section !== lead),sections.at(-1)];
        return sections;
    }
    function updateReportCount() {
        if (editor.classList.contains('peer-report')) {
            const body = all('.peer-chapter > p:not(.peer-source)',editor).map(p => p.textContent).join('');
            byId('reportStatus').textContent = '正文 ' + countHan(body).toLocaleString('zh-CN') + ' 字 · 不含表格与资料来源';
            return;
        }
        if (!editor.classList.contains('free-report')) return;
        const body = all('.free-report-section',editor).map(section =>
            Array.from(section.childNodes).filter(child => !child.matches?.('h2,.free-section-sources')).map(child => child.textContent).join('')).join('');
        byId('reportStatus').textContent = '正文 '+countHan(body).toLocaleString('zh-CN')+' 字';
    }
    editor.addEventListener('input',updateReportCount);
    function renderFreeReport(report, inputs) {
        removePeerTools();
        setEditorActions();
        smartStep(4);
        editor.classList.add('free-report');
        editor.replaceChildren(node('h1',report.title));
        const metadata = node('p','资料核对至 '+report.asOf+' · '+option('confirmAudience')+' · '+option('confirmStyle')+' · '+option('confirmMethod'),'free-report-meta');
        editor.append(metadata);
        const selected = topicButtons.find(button => window.freeWritingReports[button.dataset.freeTopic] === report);
        const notes = value('smartTopic').slice(selected.dataset.prompt.length).replace(/^[\s，。；：、,;:]+/,'');
        if (notes) editor.append(node('p','追加的写作要求：'+notes,'free-report-meta'));
        for (const [i,input] of inputs.entries()) {
            const content = report.sections[Number(input.dataset.section)];
            const section = node('section',undefined,'free-report-section');
            section.append(node('h2',(i+1)+'. '+input.value.trim()),...content.paragraphs.map(text => node('p',text)));
            if (content.sources.length) {
                const citations = node('p','本节资料','free-section-sources');
                for (const number of content.sources) {
                    const source = report.sources[number-1];
                    const link = node('a','['+number+']');
                    link.href = source.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.title = source.title;
                    link.setAttribute('aria-label','资料 '+number+' '+source.title);
                    citations.append(document.createTextNode(' '),link);
                }
                section.append(citations);
            }
            editor.append(section);
        }
        const references = node('section',undefined,'rs-citations free-report-references');
        const list = node('ol');
        list.append(...report.sources.map(sourceEntry));
        references.append(node('h2','资料来源'),list);
        editor.append(references);
        editor.scrollTop = 0;
        updateReportCount();
        stage.scrollIntoView({block:'start'});
    }

    window.aiAnalyzeIntent = () => {
        if (!value('smartTopic')) { byId('smartTopic').focus(); return; }
        smartStep(2);
        const report = chosenReport();
        const words = byId('confirmWords');
        words.replaceChildren(...(report ? [new Option('专题全文 · 正文 '+countReport(report).toLocaleString('zh-CN')+' 字','full')] : customLengths.map(item => item.cloneNode(true))));
        if (!report) words.value = customLength;
        if (report) {
            byId('aiIntentSummary').textContent = report.title+'。共 '+report.sections.length+' 节，含 '+report.sources.length+' 项公开资料。可调整阅读顺序并编辑章节标题。';
            return;
        }
        byId('aiIntentSummary').textContent = '本次研究主题为「'+value('smartTopic')+'」。请确认目标读者、分析方法与目标篇幅后生成可编辑大纲。';
    };
    window.backToStep1 = () => smartStep(1);
    window.backToStep2 = () => smartStep(2);
    window.generateOutline = () => {
        smartStep(3);
        const outline = byId('outlineContainer');
        outline.replaceChildren();
        const report = chosenReport();
        const sections = report
            ? orderedSections(report).map(section => section.title)
            : ['研究范围与核心问题', value('smartTopic')+'的事实与证据', option('confirmMethod')+'与情景假设','风险因素与后续跟踪'];
        sections.forEach((title, index) => {
            const label = node('label','第 '+(index+1)+' 节','block text-xs text-secondary-500');
            const input = node('input',undefined,'work-outline');
            input.value = title;
            if (report) input.dataset.section = report.sections.findIndex(section => section.title === title);
            label.append(input);
            outline.append(label);
        });
    };
    const originModeSwitch = window.switchWriteMode;
    window.switchWriteMode = mode => {
        cancelGeneration();
        originModeSwitch(mode);
        byId('btn-smart').setAttribute('aria-pressed', String(mode === 'smart'));
        byId('btn-template').setAttribute('aria-pressed', String(mode === 'template'));
        if (mode === 'smart' && stage.parentNode !== byId('panel-smart')) {
            smartStep(1);
            sourceOptions.hidden = false;
            templates[0].parentElement.classList.remove('hidden');
            if (templateType) window.selectTemplate(templateType);
        }
    };
    function closeReport() {
        if (editorSource === 'template') {
            smartStep(1);
            originModeSwitch('template');
            sourceOptions.hidden = false;
            templates[0].parentElement.classList.remove('hidden');
            window.selectTemplate(templateType);
        } else {
            smartStep(3);
        }
    }
    const actions = stage.querySelector('button').parentElement;
    const backToOutline = labelButton('返回写作',closeReport);
    const changeTopic = labelButton('更换选题',() => { smartStep(1); byId('smartTopic').focus(); });
    actions.prepend(changeTopic,backToOutline);
    function setEditorActions() {
        changeTopic.hidden = editorSource !== 'smart';
        backToOutline.textContent = editorSource === 'smart' ? '返回大纲' : '返回写作';
    }
    function safeURL(raw) {
        try {
            const url = new URL(raw);
            return ['http:','https:'].includes(url.protocol) ? url.href : '';
        } catch { return ''; }
    }
    function sourceEntry(source) {
        const row = node('li');
        const url = source.route ? new URL('#/'+source.route,location.href).href : safeURL(source.url);
        if (url) {
            const link = node('a',source.title || url);
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            row.append(link);
        } else row.append(node('strong',source.title));
        const detail = [...new Set([source.libraryName,source.source].filter(text => text && text !== source.title))].join(' · ');
        if (detail) row.append(document.createTextNode('　'+detail));
        return row;
    }
    function evidenceSections(headings, sources) {
        const groups = headings.map(()=>[]);
        const other = [];
        for (const [index,source] of sources.entries()) {
            const text = source.title+' '+source.excerpt;
            let best = -1, score = 0;
            headings.forEach(([title],i) => {
                // Use heading terms to place the citation only where its context fits.
                const terms = title.split(/[与和、及]/).flatMap(term => Array.from({length:Math.max(0,term.length-1)},(_,j) => term.slice(j,j+2)));
                const hits = terms.filter(term => text.includes(term)).length;
                if (hits > score) { score = hits; best = i; }
            });
            (best >= 0 ? groups[best] : other).push(node('p','〔'+(index+1)+'〕'+source.excerpt));
        }
        return {groups,other};
    }
    function removePeerTools() {
        byId('peerJump')?.remove();
        editor.classList.remove('peer-report');
        editor.scrollTop = 0;
    }
    function showReport(title, meta, sections, notes, peers, references) {
        removePeerTools();
        setEditorActions();
        if (editorSource === 'smart') smartStep(4);
        else {
            sourceOptions.hidden = true;
            panel.append(stage);
            templates[0].parentElement.classList.add('hidden');
            ['template-form','benchmark-form'].forEach(id => byId(id).classList.add('hidden'));
            stage.classList.remove('hidden');
        }
        editor.classList.remove('free-report');
        byId('reportStatus').textContent = '报告已生成，请编辑完善后导出';
        editor.replaceChildren(node('h1',title),node('p',meta));
        if (peers) {
            const standard = JSON.stringify(sections) === JSON.stringify(plans['peer-benchmark'].map((heading,i) => [heading,guidance['peer-benchmark'][i]]));
            const rows = window.benchmarkInput();
            const full = window.peerStudy.render(editor,rows,notes,standard ? null : sections);
            const related = references.sources.filter(source => !full || rows.some(row =>
                [source.title,source.source,source.excerpt].join(' ').includes(row.name)));
            const refs = node('section',undefined,'rs-citations');
            refs.append(node('h2','补充资料'),node('p','参考知识库：'+references.libraryName));
            if (related.length) {
                const list = node('ol');
                list.append(...related.map(sourceEntry));
                refs.append(list);
            }
            for (const text of references.messages) refs.append(node('p',text));
            if (related.length || references.messages.length) {
                const destination = full ? editor.querySelector('.rs-citations') : editor;
                destination.append(refs);
            }
            if (full) {
                editor.classList.add('peer-report');
                const jump = node('select');
                jump.id = 'peerJump';
                jump.setAttribute('aria-label','跳转到报告章节');
                jump.add(new Option('报告目录',''));
                const chapters = all('h2',editor);
                chapters.forEach((heading,i)=>jump.add(new Option(heading.textContent,String(i))));
                jump.onchange = () => {
                    if (jump.value === '') editor.scrollTop = 0;
                    else editor.scrollTop += chapters[Number(jump.value)].getBoundingClientRect().top - editor.getBoundingClientRect().top - 12;
                };
                byId('reportStatus').parentElement.after(jump);
                updateReportCount();
            }
            stage.scrollIntoView({block:'start'});
            return;
        }
        if (notes) editor.append(node('h2','研究要点'),node('p',notes));
        const sources = references?.sources || [];
        const excerpts = evidenceSections(sections,sources);
        sections.forEach(([heading, text], i) => {
            editor.append(node('h2',(i+1)+'. '+heading),node('p',text),...excerpts.groups[i]);
        });
        if (excerpts.other.length) editor.append(node('h2','参考资料摘录'),...excerpts.other);
        if (references) {
            const section = node('section',undefined,'rs-citations');
            section.append(node('h2','资料来源'),node('p','参考知识库：'+references.libraryName));
            if (sources.length) {
                const list = node('ol');
                list.append(...sources.map(sourceEntry));
                section.append(list);
            }
            for (const text of references.messages) section.append(node('p',text));
            editor.append(section);
        }
        editor.append(node('p',sources.length ? '本地生成的研究草稿，引用资料及结论请对照原文核验。' : '本地生成的研究草稿，数值及结论需补充来源并经核验。'));
        stage.scrollIntoView({block:'start'});
    }
    async function generateTemplate(benchmark) {
        const key = benchmark ? 'peer-benchmark' : templateType;
        if (!plans[key]) return;
        const titleId = benchmark ? 'benchTitle' : 'templateTitle';
        const title = value(titleId);
        const subject = value(benchmark ? 'benchTarget' : 'templateSubject');
        const points = value(benchmark ? 'benchPoints' : 'templatePoints');
        const peers = benchmark && all('#benchPeerDropdown input:checked').map(cb => cb.value);
        if (!title) { alert('请填写报告标题'); byId(titleId).focus(); return; }
        if (benchmark && (!subject || !peers.length || !points)) { alert('请填写标的公司、选择对标公司并说明比较维度'); return; }
        if (benchmark && peers.includes(subject)) { alert('标的公司不能同时作为对标公司，请调整选择。'); return; }
        const name = templates.find(card=>card.dataset.template===key).querySelector('h4').textContent;
        cancelGeneration();
        const libraryName = library.selectedOptions[0].textContent;
        const query = [subject,title,points,name,...(peers || [])].filter(Boolean).join(' ');
        const sources = [...window.investKnowledge.local(query,{libraryId:library.value,limit:4})];
        const messages = [];
        if (!sources.length) messages.push('所选知识库中未找到与本稿相关的资料。');
        if (online.checked) {
            const request = new AbortController();
            generation = request;
            const startRoute = location.hash;
            const submit = byId(benchmark ? 'benchmark-form' : 'template-form').querySelector('[onclick*="generate"]');
            submit.disabled = true;
            sourceStatus.textContent = '正在查找公开资料…';
            try {
                const publicTopic = [subject,title,name].filter(Boolean).join(' ');
                const web = await window.investKnowledge.online(publicTopic,{signal:request.signal,limit:3});
                if (generation !== request || startRoute !== location.hash || !sourceOptions.getClientRects().length) return false;
                if (web.status === 'ok') sources.push(...web.sources);
                else messages.push(web.message || '未取得相关公开资料。');
            } catch {
                if (generation !== request || startRoute !== location.hash || !sourceOptions.getClientRects().length) return false;
                messages.push('联网资料暂时不可用，本次采用已取得的本地资料。');
            } finally {
                if (generation === request) cancelGeneration();
            }
        }
        editorSource = 'template';
        showReport(title,name+' · '+(subject || title)+(peers ? ' · 同行企业 '+peers.join('、') : ''),scenarioTemplates.getSections(key),points,peers,{libraryName,sources,messages});
        return true;
    }
    window.generateTemplateReport = () => generateTemplate(false);
    window.generateBenchmarkReport = () => generateTemplate(true);
    window.generateSmartReport = () => {
        const inputs = all('#outlineContainer input');
        const report = chosenReport();
        if (report) {
            const emptyTitle = inputs.find(input => !input.value.trim());
            if (emptyTitle) {
                emptyTitle.focus();
                emptyTitle.setCustomValidity('请填写章节标题');
                emptyTitle.reportValidity();
                emptyTitle.addEventListener('input', () => emptyTitle.setCustomValidity(''), {once:true});
                return;
            }
            editorSource = 'smart';
            renderFreeReport(report, inputs);
            return;
        }
        const headings = inputs.map(input => input.value.trim()).filter(Boolean);
        if (!headings.length) { alert('请至少保留一个章节标题'); return; }
        const paragraphs = ['界定研究对象、比较基准及时间范围，列出需要回答的关键问题。','从披露文件、会议纪要和知识库中选取证据，区分已知事实与待核验信息。','按所选方法列出分析假设、敏感变量及替代解释。','将关键风险与跟踪指标对应，明确补充材料和下次复核事项。'];
        editorSource = 'smart';
        showReport(value('smartTopic'),[option('confirmAudience'),option('confirmStyle'),option('confirmMethod'),'目标 '+value('confirmWords')+' 字'].join(' · '),headings.map((heading,i)=>[heading,paragraphs[i%paragraphs.length]]));
    };
    function createTable(rows) {
        const table = node('table');
        rows.forEach((cells,i) => {
            const tr = node('tr');
            cells.forEach(content=>tr.append(node(i ? 'td' : 'th',content)));
            table.append(tr);
        });
        return table;
    }
    let selectionRange = null;
    document.addEventListener('selectionchange',()=>{
        const sel = getSelection();
        if (sel.rangeCount && editor.contains(sel.anchorNode) && editor.contains(sel.focusNode)) selectionRange = sel.getRangeAt(0).cloneRange();
    });
    function restoreSelection() {
        editor.focus();
        let range = selectionRange?.cloneRange();
        if (!range || !editor.contains(range.commonAncestorContainer)) {
            range = document.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
        }
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        return range;
    }
    function insertNode(item) {
        const range = restoreSelection();
        range.deleteContents();
        range.insertNode(item);
        range.setStartAfter(item);
        range.collapse(true);
        selectionRange = range.cloneRange();
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }
    window.editorFormat = cmd => {
        restoreSelection();
        if (['h1','h2'].includes(cmd)) document.execCommand('formatBlock',false,cmd);
        else document.execCommand(cmd==='ul'?'insertUnorderedList':cmd,false,null);
    };
    editor.addEventListener('paste',event=>{
        event.preventDefault();
        document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));
    });
    editor.addEventListener('drop',event=>event.preventDefault());
    window.insertTable = () => insertNode(createTable([['指标','本期','对比期'],['指标名称','待填写','待填写'],['指标名称','待填写','待填写']]));
    window.insertChart = () => {
        const counts = ['doc','data'].map(type=>[...assets.values()].filter(asset=>asset.type===type).length);
        const figure = node('figure');
        figure.append(node('figcaption','知识底座资产分类（当前展示条目数）'));
        counts.forEach((count,i)=>figure.append(node('p',(i ? '数据源 ' : '文档 ' )+'▇'.repeat(Math.min(30,count))+' '+count+' 项')));
        insertNode(figure);
    };
    window.canInsertKnowledgeAnswer = () => Boolean(editor.querySelector('h1'))
        && !stage.classList.contains('hidden') && !stage.closest('.write-panel').classList.contains('hidden')
        && !byId('research-writing').hidden && !byId('page-research').classList.contains('hidden');
    window.insertKnowledgeAnswer = (text, sources = []) => {
        if (!text?.trim() || !window.canInsertKnowledgeAnswer()) return false;
        const excerpt = node('section',undefined,'rs-quoted-answer');
        for (const paragraph of text.trim().split(/\n+/)) excerpt.append(node('p',paragraph));
        if (sources.length) {
            const list = node('ol');
            list.append(...sources.map(sourceEntry));
            excerpt.append(node('strong','问答来源'),list);
        }
        let anchor = selectionRange?.endContainer;
        if (anchor && anchor !== editor && editor.contains(anchor)) {
            while (anchor.parentNode !== editor) anchor = anchor.parentNode;
            anchor.after(excerpt);
        } else editor.append(excerpt);
        selectionRange = document.createRange();
        selectionRange.setStartAfter(excerpt);
        selectionRange.collapse(true);
        return true;
    };
    function exportContent() {
        const clean = document.createElement('article');
        const tags = new Set('H1 H2 H3 P SECTION DIV B STRONG EM I UL OL LI SPAN TABLE TBODY THEAD TR TH TD FIGURE FIGCAPTION BR A'.split(' '));
        function copy(input, parent) {
            if (input.nodeType===Node.TEXT_NODE) { parent.append(document.createTextNode(input.data)); return; }
            if (input.nodeType!==Node.ELEMENT_NODE) return;
            const target = tags.has(input.tagName) ? node(input.tagName.toLowerCase()) : null;
            if (target) {
                if (input.tagName === 'A' && safeURL(input.getAttribute('href'))) target.href = safeURL(input.getAttribute('href'));
                parent.append(target);
            }
            for (const child of input.childNodes) copy(child,target||parent);
        }
        for (const child of editor.childNodes) copy(child,clean);
        return clean;
    }
    window.exportReport = format => {
        const clean = exportContent();
        const title = clean.querySelector('h1')?.textContent || '投研报告';
        const css = 'body{font:12pt/1.7 Arial,"Microsoft YaHei",sans-serif;color:#17324f;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border:1px solid #cbd5df;padding:5px}th{background:#edf3fb}tr,li{break-inside:avoid}h1{font-size:18pt;line-height:1.35}h2{font-size:15pt}h1,h2,h3{break-after:avoid}p{widows:2;orphans:2}@page{margin:20mm}'
            + (editor.classList.contains('peer-report') ? 'article>section:last-child{break-inside:avoid}td:not(:first-child){text-align:right;white-space:nowrap}' : '');
        if (format === 'pdf') {
            const view = window.open('','_blank');
            if (!view) { alert('请允许打开打印窗口后重试'); return; }
            view.opener = null;
            view.document.title=title;
            view.document.head.append(node('style',css));
            view.document.body.append(view.document.importNode(clean,true));
            view.focus();
            view.setTimeout(()=>view.print(),200);
            return;
        }
        const data = new Blob(['\ufeff<!doctype html><meta charset="utf-8"><style>',css,'</style>',clean.outerHTML],{type:'application/msword'});
        const link = node('a');
        link.download = title.replace(/[\\/:*?"<>|]/g,'_').slice(0,90)+'.doc';
        link.href = URL.createObjectURL(data);
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    };
    const assetGrid = byId('assetGrid');
    const assets = new Map();
    const assetSearch = document.querySelector('#page-knowledgeBase input[placeholder="搜索资产..."]');
    let assetType = 'all';
    const empty = node('p','没有匹配的知识资产','text-sm text-secondary-500 p-4');
    empty.hidden = true;
    assetGrid.after(empty);
    function updateAssets() {
        const needle = assetSearch.value.trim().toLocaleLowerCase();
        let visible = 0;
        for (const asset of assets.values()) {
            const match = (assetType==='all' || asset.type===assetType) && [asset.title,...asset.fields.map(pair=>pair[1])].join(' ').toLocaleLowerCase().includes(needle);
            asset.card.classList.toggle('hidden',!match);
            if (match) visible++;
        }
        empty.hidden = !!visible;
    }
    window.switchAssetTab = (btn,type) => {
        assetType = type;
        for (const tab of all('#page-knowledgeBase .tab-btn')) {
            tab.setAttribute('aria-pressed',String(tab===btn));
            tab.classList.toggle('active',btn===tab);
        }
        updateAssets();
    };
    assetSearch.addEventListener('input',updateAssets);
    const assetTabs = all('#page-knowledgeBase .tab-btn');
    assetTabs[0].setAttribute('aria-pressed','true');
    function registerAsset(asset) {
        assets.set(asset.id,asset);
        asset.card.classList.add('work-asset');
        asset.card.dataset.assetId=asset.id;
        makeClickable(asset.card,()=>{
            if (typeof window.navigateApp==='function') window.navigateApp('knowledgeBase/'+asset.id);
            else window.openAssetDetail(asset.id);
        });
    }
    for (const [i,card] of [...assetGrid.children].entries()) {
        const title = card.querySelector('h4').textContent.trim();
        const category = card.firstElementChild.querySelector('span').textContent.trim();
        const type = category==='数据源' ? 'data' : 'doc';
        const [a,b] = [...card.lastElementChild.children].map(el=>el.textContent.trim());
        const metadata = type==='data'
          ? [['资产类别',category],['数据范围',card.querySelector('p').textContent.trim()],['同步状态',a],['日均处理量',b]]
          : [['资产类别',category],['分类标签',all('div.flex.flex-wrap span',card).map(el=>el.textContent.trim()).join('、')],['文件大小',a],['更新日期',b]];
        registerAsset({id:'asset-'+(i+1),title,type,fields:metadata,card});
    }
    window.openAssetDetail = id => {
        const asset = assets.get(id);
        if (!asset) return false;
        const body = node('section',undefined,'p-6 dark:text-white');
        body.setAttribute('role','dialog');
        body.setAttribute('aria-modal','true');
        body.setAttribute('aria-label',asset.title);
        body.append(node('p','知识资产详情','text-xs text-primary-600 mb-2'),node('h3',asset.title,'text-lg font-semibold'));
        const details = node('dl',undefined,'work-details');
        for (const [label,content] of asset.fields) details.append(node('dt',label),node('dd',content));
        const back = labelButton('返回知识底座',()=>window.closeModal());
        body.append(details,back);
        byId('modalContent').replaceChildren(body);
        byId('modalOverlay').classList.remove('hidden');
        back.focus();
        return true;
    };
    const assetStore = 'ai-invest.knowledge-assets.v1';
    let customAssets = [];
    try {
        const saved = JSON.parse(localStorage.getItem(assetStore) || '[]');
        if (Array.isArray(saved)) customAssets = saved.filter(item=>item && typeof item.id==='string' && /^local-[a-z0-9-]+$/.test(item.id) && ['doc','data'].includes(item.type) && typeof item.title==='string' && Array.isArray(item.fields) && item.fields.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(x=>typeof x==='string')));
    } catch {}
    function renderCustom(asset) {
        const card = assetGrid.firstElementChild.cloneNode(false);
        card.append(node('span',asset.type==='doc'?'文档':'数据源','text-xs text-primary-600'),node('h4',asset.title,'text-sm font-medium mt-2 mb-2 dark:text-white'),node('p',asset.fields[1][1],'text-xs text-secondary-500'));
        assetGrid.append(card);
        registerAsset({...asset,card});
    }
    customAssets.forEach(renderCustom);
    const originalIngest = window.selectIngestMethod;
    let ingestFile;
    window.selectIngestMethod = method => {
        originalIngest(method);
        const form = byId('ingest-form');
        form.dataset.method = method;
        ingestFile = null;
        const hint = node('p','接入配置保存在当前浏览器。','text-xs text-secondary-500 mt-2');
        if (method === 'file') {
            const zone = form.firstElementChild;
            const file = node('input');
            file.type='file';
            file.accept='.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt';
            file.style.display='none';
            zone.after(file);
            function choose(next) {
                if (!next || !/\.(pdf|docx?|xlsx?|pptx?|txt)$/i.test(next.name)) { alert('请选择 PDF、Word、Excel、PPT 或 TXT 文件'); return; }
                ingestFile=next;
                zone.querySelector('p').textContent=next.name;
            }
            makeClickable(zone,()=>file.click());
            file.addEventListener('change',()=>choose(file.files[0]));
            zone.addEventListener('dragover',e=>e.preventDefault());
            zone.addEventListener('drop',e=>{ e.preventDefault(); choose(e.dataTransfer.files[0]); });
            hint.textContent='仅在当前浏览器登记文件名称、分类和大小。';
        } else if (method === 'api') {
            const secret=form.querySelector('input[type=password]');
            if (secret) {
                secret.disabled=true;
                secret.placeholder='仅登记连接信息';
            }
        }
        form.append(hint);
    };
    window.confirmIngest = () => {
        const form=byId('ingest-form');
        const method=form.dataset.method;
        const selects=all('select',form).map(input=>input.value);
        let title,type,fields;
        if (method==='file') {
            if (!ingestFile) { alert('请先选择文件'); return; }
            type='doc';
            title=ingestFile.name;
            fields=[['资产类别','本地文件'],['文档分类',selects[0]],['文件大小',Math.max(1,Math.ceil(ingestFile.size/1024))+' KB'],['登记状态','文件信息已登记']];
        } else if (method==='api'||method==='crawl') {
            const inputs=all('input[type=text]',form).map(input=>input.value.trim());
            let endpoint;
            try {
                endpoint=new URL(inputs[method==='api'?1:0]);
                if (!['http:','https:'].includes(endpoint.protocol)) throw Error();
            } catch { alert('请填写有效的 HTTP 或 HTTPS 地址'); return; }
            if (method==='api'&&!inputs[0]) { alert('请填写数据源名称'); return; }
            type='data';
            title = method==='api' ? inputs[0] : endpoint.hostname+' 网页采集';
            fields=[['资产类别',method==='api'?'API 数据源':'网页采集'],['接入站点',endpoint.origin],['登记状态','配置已登记，待连接服务']];
            if (method==='api') fields.push(['认证方式',selects[0]],['更新频率',selects[1]]);
            else fields.push(['采集规则',selects[0]],['采集频率',selects[1]],['数据类型',selects[2]]);
        } else return;
        const item={id:'local-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),title,type,fields};
        const next=[...customAssets,item];
        try { localStorage.setItem(assetStore,JSON.stringify(next)); }
        catch { alert('当前浏览器无法保存接入记录，请检查存储空间或权限'); return; }
        customAssets=next;
        renderCustom(item);
        assetSearch.value='';
        window.switchAssetTab(assetTabs[0],'all');
        window.closeModal();
        if (typeof window.navigateApp==='function') window.navigateApp('knowledgeBase/'+item.id);
        else window.openAssetDetail(item.id);
    };
})();

