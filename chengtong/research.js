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
    const tsmcReport = {
        title:'台积公司 2024 年报', url:'https://investor.tsmc.com/static/annualReports/2024/chinese/index.html',
        excerpt:'2024 年公司以 288 种制程为 522 个客户生产芯片，全年毛利率为 56.1%。'
    };
    const financialReports = [
        ['宁德时代','https://static.cninfo.com.cn/finalpage/2026-03-10/1225002214.PDF'],
        ['比亚迪','https://static.cninfo.com.cn/finalpage/2026-03-28/1225045351.PDF'],
        ['亿纬锂能','https://disc.static.szse.cn/disc/disk03/finalpage/2026-03-28/5c838bd3-422f-423d-a98c-d47ba58a06bf.PDF']
    ].map(([name,url])=>({title:name+' 2025 年年度报告',url,excerpt:'可查阅'+name+' 2025 年度合并财务报表及会计政策。'}));
    const materials = {
        'peer-benchmark': {title:'宁德时代、比亚迪与亿纬锂能财务对标（2025 年度）',subject:'宁德时代',
            peers:['比亚迪','亿纬锂能'],points:'按 2025 年合并年报比较营业收入、净利率、资产周转率和权益乘数，说明整车与电池业务结构对可比性的影响。',sources:financialReports},
        'industry-weekly': {title:'电动乘用车行业周报：全球产销与市场份额',subject:'全球电动乘用车',
            points:'以 IEA 披露的 2025 年销量和生产量作为年度基准，跟踪市场份额；本周新增数据需附统计期和出处。',
            sources:[{title:'IEA《Global EV Outlook 2026》执行摘要',url:'https://www.iea.org/reports/global-ev-outlook-2026/executive-summary',excerpt:'2025 年全球电动乘用车销量超过 2,000 万辆，同比增长约 20%，占新车销量的四分之一。'}]},
        'company-deep': {title:'台积公司经营模式与客户结构分析（2024 年度）',subject:'台积公司',points:'依据 2024 年报梳理晶圆制造业务、客户覆盖和制程技术，区分产品数量与客户数量。',sources:[tsmcReport]},
        'financial-review': {title:'台积公司 2024 年度财务点评',subject:'台积公司',points:'核对 2024 年合并营收同比增幅和毛利率变化，区分新台币与美元口径。',sources:[{...tsmcReport,excerpt:'以新台币计，2024 年合并营收同比增长 33.9%，毛利率由上年的 54.4% 升至 56.1%。'}]},
        'post-investment': {title:'台积公司亚利桑那晶圆厂建设进展跟踪',subject:'台积公司亚利桑那晶圆厂',
            points:'将 2024 年 4 月的扩建计划与 2024 年报披露的进度对照。仅跟踪公开里程碑，投资方持仓和实际退出条件由台账提供。',
            sources:[{title:'台积公司亚利桑那项目公告（2024-04-08）',url:'https://pr.tsmc.com/chinese/news/3122',excerpt:'当时公告中的三座晶圆厂合计计划投入超过 650 亿美元。'},{...tsmcReport,excerpt:'公司在 2024 年报披露，亚利桑那第一座晶圆厂在 2024 年第四季度开始生产 4 纳米制程芯片。'}]},
        'ipo-analysis': {title:'宁德时代香港上市复盘（2025 年）',subject:'宁德时代 H 股',points:'按香港交易所披露核对证券代码、上市月份和 IPO 融资额，区分公司上市融资与同期其他发行人的融资。',
            sources:[{title:'香港交易所上市安排',url:'https://www.hkex.com.hk/News/News-Release/2025/250516news?sc_lang=zh-cn',excerpt:'港交所于 2025 年 5 月 16 日公布宁德时代股票（3750）于 5 月 20 日挂牌的交易安排。'},{title:'香港交易所 2025 年中期业绩',url:'https://www.hkex.com.hk/-/media/HKEX-Market/News/News-Release/2025/250820news/250820news_e.pdf#page=12',excerpt:'港交所中期业绩披露宁德时代于 2025 年 5 月在港上市，IPO 融资 410 亿港元。'}]}
    };
    const scenarioTemplates = window.createWritingTemplates(plans,guidance);
    const writingDrafts = new Map();
    const materialUsed = new Set();
    function fieldsFor(key) {
        return key==='peer-benchmark' ? ['benchTitle','benchTarget','benchPoints'] : ['templateTitle','templateSubject','templatePoints'];
    }
    function currentMaterials(key) {
        const material=materials[key];
        return materialUsed.has(key) && value(fieldsFor(key)[1])===material.subject ? material.sources : [];
    }
    const fillBar=node('div',undefined,'flex flex-wrap items-center gap-3 mb-4');
    const fillButton=labelButton('一键填入',() => {
        const key=templateType, material=materials[key], fields=fieldsFor(key);
        const existing=fields.map(value), filled=[material.title,material.subject,material.points];
        if(existing.some((text,i)=>text && text!==filled[i]) && !confirm('用公开资料覆盖当前场景的标题、标的和要点？')) return;
        cancelGeneration();
        fields.forEach((id,i)=>{byId(id).value=filled[i];});
        if(material.peers) {
            all('#benchPeerDropdown input').forEach(input=>{input.checked=material.peers.includes(input.value);});
            window.updateBenchPeerTags();
            byId('benchTarget').dispatchEvent(new Event('input',{bubbles:true}));
            window.dispatchEvent(new Event('research:fill-finance'));
        }
        materialUsed.add(key);
        drawSources(key);
    });
    fillButton.id='fillScenario';
    const sourceLinks=node('span',undefined,'flex flex-wrap items-center gap-2 text-xs text-primary-600 dark:text-primary-400');
    sourceLinks.setAttribute('aria-live','polite');
    fillBar.append(fillButton,sourceLinks);
    function drawSources(key) {
        sourceLinks.replaceChildren();
        for(const source of currentMaterials(key)){
            const link=node('a',source.title,'hover:underline');
            link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';sourceLinks.append(link);
        }
    }
    for(const id of ['benchTarget','templateSubject']) byId(id).addEventListener('input',()=>drawSources(templateType));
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
        activeForm.prepend(fillBar);
        scenarioTemplates.mount(key,activeForm);
        drawSources(key);
        const actionRow = activeForm.querySelector('.scenario-actions');
        actionRow.prepend(sourceOptions);
        actionRow.after(sourceStatus);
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
    window.aiAnalyzeIntent = () => {
        if (!value('smartTopic')) { byId('smartTopic').focus(); return; }
        smartStep(2);
        byId('aiIntentSummary').textContent = '本次研究主题为「'+value('smartTopic')+'」。请确认目标读者、分析方法与目标篇幅后生成可编辑大纲。';
    };
    window.backToStep1 = () => smartStep(1);
    window.backToStep2 = () => smartStep(2);
    window.generateOutline = () => {
        smartStep(3);
        const outline = byId('outlineContainer');
        outline.replaceChildren();
        const sections = ['研究范围与核心问题', value('smartTopic')+'的事实与证据', option('confirmMethod')+'与情景假设','风险因素与后续跟踪'];
        sections.forEach((title, index) => {
            const label = node('label','第 '+(index+1)+' 节','block text-xs text-secondary-500');
            const input = node('input',undefined,'work-outline');
            input.value = title;
            label.append(input);
            outline.append(label);
        });
    };
    const originModeSwitch = window.switchWriteMode;
    window.switchWriteMode = mode => {
        cancelGeneration();
        originModeSwitch(mode);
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
    actions.prepend(labelButton('返回写作',closeReport));
    function safeURL(raw) {
        try {
            const url = new URL(raw);
            return ['http:','https:'].includes(url.protocol) ? url.href : '';
        } catch { return ''; }
    }
    function sourceEntry(source) {
        const row = node('li');
        const url = safeURL(source.url);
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
    function showReport(title, meta, sections, notes, peers, references) {
        if (editorSource === 'smart') smartStep(4);
        else {
            sourceOptions.hidden = true;
            panel.append(stage);
            templates[0].parentElement.classList.add('hidden');
            ['template-form','benchmark-form'].forEach(id => byId(id).classList.add('hidden'));
            stage.classList.remove('hidden');
        }
        editor.replaceChildren(node('h1',title),node('p',meta));
        if (notes) editor.append(node('h2','研究要点'),node('p',notes));
        const sources = references?.sources || [];
        const excerpts = evidenceSections(sections,sources);
        sections.forEach(([heading, text], i) => {
            editor.append(node('h2',(i+1)+'. '+heading),node('p',text),...excerpts.groups[i]);
            if (peers && i===Math.min(1,sections.length-1)) {
                const table = createTable([['对标企业','比较维度','数据及来源'],...peers.map(peer => [peer,notes,'待补充'])]);
                table.dataset.peerComparison = '';
                editor.append(table);
            }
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
        const name = templates.find(card=>card.dataset.template===key).querySelector('h4').textContent;
        cancelGeneration();
        const libraryName = library.selectedOptions[0].textContent;
        const query = [subject,title,points,name,...(peers || [])].filter(Boolean).join(' ');
        const supplied=currentMaterials(key);
        const local=window.investKnowledge.local(query,{libraryId:library.value,limit:4});
        const sources=[...supplied,...local.filter(item=>!supplied.some(src=>item.url===src.url))];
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
        const headings = all('#outlineContainer input').map(input=>input.value.trim()).filter(Boolean);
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
        const css = 'body{font:12pt/1.7 Arial,"Microsoft YaHei",sans-serif;color:#17324f}table{border-collapse:collapse;width:100%}th,td{border:1px solid #aaa;padding:6px}h1{font-size:22pt}h2{font-size:15pt}@page{margin:20mm}';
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
        const title=card.querySelector('h4').textContent.trim();
        const {category,publisher,date,sourceUrl}=card.dataset;
        const metadata=[['资产类别',category || '公开文档'],['发布机构',publisher || ''],['日期',date || ''],['资料摘要',card.querySelector('p')?.textContent.trim() || '']];
        registerAsset({id:'asset-'+(i+1),title,type:'doc',url:safeURL(sourceUrl),fields:metadata,card});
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
        body.append(details);
        if(asset.url) {
            const link=node('a','查看原文','rd-link mr-4'); link.href=asset.url; link.target='_blank'; link.rel='noopener noreferrer'; body.append(link);
        }
        body.append(back);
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
        const card = node('article',undefined,'bg-white dark:bg-secondary-800 rounded-xl border border-secondary-200 dark:border-secondary-700 p-4');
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

