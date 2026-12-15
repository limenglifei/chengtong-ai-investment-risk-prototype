(() => {
    'use strict';
    const host = document.getElementById('researchKnowledgeChat');
    const knowledge = window.investKnowledge;
    if (!host || !knowledge || host.dataset.chatReady) return;
    host.dataset.chatReady = 'true';
    host.innerHTML = [
        '<div class="rc-panel"><header class="rc-header"><span class="rc-header-icon" aria-hidden="true"><i class="fas fa-book-open"></i></span><h3>投研知识库</h3></header>',
        '<div class="rc-stage" id="rcStage"><div class="rc-empty" id="rcEmpty">',
        '<div class="rc-illustration" aria-hidden="true"><span class="rc-paper"></span><span class="rc-envelope"></span><span class="rc-bubble"><i></i></span></div>',
        '<p>你可以这样问</p><div id="rcExamples" role="group" aria-label="示例问题"></div></div><div class="rc-log" id="rcLog" role="log" aria-label="知识库问答记录" aria-live="polite" hidden></div></div>',
        '<form class="rc-composer"><label class="rc-library"><i class="fas fa-filter" aria-hidden="true"></i>',
        '<select id="rcLibrary" aria-label="问答知识库"></select><i class="fas fa-chevron-down" aria-hidden="true"></i></label>',
        '<div class="rc-input-box"><textarea id="rcQuestion" rows="2" maxlength="2000" aria-label="向投研知识库提问" placeholder="向知识库提问…"></textarea>',
        '<div class="rc-input-actions"><button type="button" class="rc-web" id="rcOnline" role="switch" aria-label="问答联网" aria-checked="false"><i class="fas fa-globe" aria-hidden="true"></i><span>联网</span><span class="rc-switch" aria-hidden="true"></span></button>',
        '<button class="rc-send" id="rcSend" type="submit" aria-label="发送问题" title="发送问题"><i class="fas fa-paper-plane" aria-hidden="true"></i></button>',
        '</div></div></form></div>'
    ].join('');

    const get = id => document.getElementById(id);
    const librarySelect = get('rcLibrary');
    const question = get('rcQuestion');
    const webSwitch = get('rcOnline');
    const send = get('rcSend');
    const log = get('rcLog');
    const stage = get('rcStage');
    const marginQuestion = '2025 年宁德时代与德赛西威的归母净利率相差多少？';
    const dupontQuestion = '如何用杜邦分析拆解 ROE？';
    const complianceQuestion = '私募基金推介时能承诺最低收益吗？';
    const examples = {
        all: [marginQuestion, dupontQuestion, complianceQuestion],
        finance: [marginQuestion, dupontQuestion, '净利润增长但经营现金流回落，应核查什么？'],
        industry: ['动力电池行业要跟踪哪些指标？','宏观指标的预期差如何衡量？','离岸与在岸人民币汇率价差怎么计算？'],
        policy: [complianceQuestion,'关联董事回避表决有哪些要求？','IPO 分析需要核对哪些材料？'],
        risk: ['投后管理报告应复核哪些事项？','项目退出提醒需要核对哪些信息？','股权穿透时如何计算间接持股比例？'],
        internal: ['项目台账可以关联哪些资料来源？','如何核对 OA 归档文件的正文摘录？','当前知识库有哪些资料？']
    };
    const conversations = new Map();
    let following = true;
    let libraryId;
    let online = false;
    function node(tag, text, cls) {
        const element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        if (cls) element.className = cls;
        return element;
    }
    function currentThread() {
        if (!conversations.has(libraryId)) conversations.set(libraryId, { turns: [], draft: '', pending: null });
        return conversations.get(libraryId);
    }
    function renderExamples() {
        const prompts = examples[libraryId] || examples.all;
        get('rcExamples').replaceChildren(...prompts.map(text => {
            const button = node('button',text,'rc-example');
            button.type = 'button';
            button.title = '填入问题，可编辑后发送';
            button.setAttribute('aria-controls',question.id);
            button.addEventListener('click',() => {
                question.value = text;
                question.dispatchEvent(new Event('input',{bubbles:true}));
                question.focus();
                question.setSelectionRange(text.length,text.length);
            });
            return button;
        }));
    }
    // Use the same consolidated figures as the peer comparison, computing the spread before rounding.
    function marginSources(text,id) {
        if (!['all','finance'].includes(id) || text !== marginQuestion) return null;
        const companies = window.peerAnnual;
        if (!Array.isArray(companies) || companies.length !== 2) return null;
        const margins = companies.map(co => co.years[2025].profit/co.years[2025].revenue*100);
        const spread = Math.abs(margins[0]-margins[1]).toFixed(2);
        return companies.map((co,i) => ({
            id:'margin-2025-'+co.code, kind:'local', libraryName:'公司与财务', url:co.url,
            title:co.name+' 2025 年年度报告', source:'主要会计数据和财务指标 · 归母净利润 ÷ 营业收入',
            excerpt:'2025 年'+co.name+'的归母净利率为 '+margins[i].toFixed(2)+'%'+(i?'，两家公司相差 '+spread+' 个百分点':'')+'。'
        }));
    }
    function updateLibraryOptions() {
        const libraries = knowledge.libraries();
        const current = get('scenarioLibrary')?.value || 'all';
        const active = libraries.some(lib => lib.id === current) ? current : 'all';
        const activeName = libraries.find(lib => lib.id === active)?.name || '全部知识库';
        const selection = following ? '' : librarySelect.value;
        const initial = new Option('当前知识库', '');
        initial.title = '跟随写作所选知识库 · ' + activeName;
        librarySelect.replaceChildren(initial, ...libraries.map(lib => new Option(lib.name, lib.id)));
        librarySelect.value = libraries.some(lib => lib.id === selection) ? selection : '';
        following = !librarySelect.value;
        librarySelect.title = following ? initial.title : librarySelect.selectedOptions[0].text;
        const next = following ? active : librarySelect.value;
        if (next !== libraryId) {
            if (libraryId !== undefined) currentThread().draft = question.value;
            libraryId = next;
            question.value = currentThread().draft;
            renderExamples();
            renderThread();
        }
    }

    const intents = {
        compare: [/对比|比较|区别|不同|差异|相比|各自/],
        amount: [/多少|几家|几条|占比|数值|规模有多大|比例是|何时|哪一年/],
        risk: [/风险|隐患|局限|不确定性|注意哪些|有哪些限制/, /风险|依赖|变化|波动|敏感|约束|不足|延期|集中|压力|下降|上升|恶化|失去|合规|待核|关注/],
        action: [/如何|怎么|怎样|哪些方面|注意什么|有什么方法/, /核对|分析|区分|考察|确认|对照|计算|关注|依据|拆解|识别|跟踪|应当|需要|通过|可以|建议/],
        definition: [/什么意思|是什么|什么是|含义|定义|指什么/, /指|是|用于|反映|衡量|定义|用来|包括|由/]
    };
    function askIntent(query) {
        return Object.keys(intents).find(key => intents[key][0].test(query)) || 'general';
    }
    function queryTerms(query) {
        const plain = query.toLowerCase().replace(/请问|请帮我|可以|为什么|什么|哪些|怎么|如何|是否|有没有|是多少|简要|说明|介绍|一下|比较|对比|相关|分析|材料|这个|那个|请/g, ' ');
        const tokens = new Set();
        for (const chunk of plain.match(/[a-z0-9]{2,}|[\u3400-\u9fff]+/g) || []) {
            if (/^[a-z0-9]/.test(chunk)) tokens.add(chunk);
            else for (let i=1; i<chunk.length; i++) tokens.add(chunk.slice(i-1,i+1));
        }
        return [...tokens];
    }
    function answerFrom(questionText, sources) {
        const intent = askIntent(questionText);
        const terms = queryTerms(questionText);
        const selected = [], seen = new Set();
        const usedSources = new Set();
        const seenBodies = new Set();
        for (const source of sources) {
            if (!source?.excerpt?.trim() || usedSources.has(source.id) || seenBodies.has(source.excerpt)) continue;
            const lines = (source.excerpt.match(/[^。！？!?\n]+[。！？!?]?/g) || [])
                .map(text => text.trim()).filter(Boolean);
            const ranked = lines.map((text, order) => {
                let score = terms.reduce((sum, term) => sum + Number(text.toLowerCase().includes(term)), 0);
                if (intents[intent]?.[1]?.test(text)) score += 3;
                if (intent === 'amount' && /\d/.test(text)) score += 4;
                return {text, order, score};
            }).sort((a,b) => b.score - a.score || a.order - b.order);
            const statement = ranked.find(item => !seen.has(item.text));
            if (!statement) continue;
            const clauses = [statement];
            if (statement.order > 0 && /^(?:两者|三者|二者|上述|其中|其余|它们|该项|后者|前者)/.test(statement.text)) {
                const antecedent = lines[statement.order-1];
                if (antecedent.length+statement.text.length < 300) clauses.unshift({text:antecedent,order:statement.order-1});
            }
            if (clauses.length===1 && intent === 'compare' && selected.length === 0 && ranked[1]?.score && ranked[1].text !== statement.text && ranked[1].text.length + statement.text.length < 220) clauses.push(ranked[1]);
            const text = clauses.sort((a,b) => a.order-b.order).map(x => x.text).join(' ');
            const content = (source.title+' '+source.excerpt).toLowerCase();
            const overlap = terms.filter(term => content.includes(term)).length;
            selected.push({text,source,overlap});
            seen.add(statement.text);
            usedSources.add(source.id); seenBodies.add(source.excerpt);
        }
        const local = selected.filter(row => row.source.kind !== 'online');
        const web = selected.filter(row => row.source.kind === 'online');
        const yearly = web.filter(row => row.source.id.startsWith('wb-') && /\d{4}\s*年/.test(row.text));
        const bodyEvidence = local.filter(row => !row.source.catalogOnly);
        const wantsCatalog = /目录|收录|有哪些(?:报告|资料|文档)|库里有/.test(questionText);
        const candidates = !wantsCatalog && bodyEvidence.length ? bodyEvidence : local;
        const localEvidence = candidates.filter(row => row.overlap > 0);
        const grounded = localEvidence.length ? localEvidence : candidates.slice(0,1);
        let keep = grounded.length && web.length ? [...grounded.slice(0,2),web[0]] : [...grounded,...web].slice(0,3);
        if (yearly.length && (intent === 'amount' || intent === 'compare' || /\d{4}|增速|通胀率/.test(questionText))) keep = yearly.slice(0,3);
        let lead = '';
        if (intent === 'amount' && keep.length) {
            const years = questionText.match(/(?:19|20)\d{2}/g) || [];
            const canAnswer = keep.some(row => /\d/.test(row.text) && years.every(year=>row.text.includes(year)));
            if (!canAnswer) lead = '所选资料未给出问题所需的具体数值。';
        }
        if (keep.length && keep.every(row => row.source.catalogOnly)) lead = '当前只有目录登记信息，现有内容不足以核实报告正文中的结论。';
        if (keep.length && keep.every(row => /crossref/i.test([row.source.source,row.source.libraryName,row.source.id].join(' ')))) lead = '公开文献目录提供了以下出版记录。核实具体研究结论还需查阅原文。';
        if (intent === 'compare' && !lead) {
            if (keep.length === 2 && keep.every(row=>yearly.includes(row))) lead = compareAnnualRates(keep);
            if (keep.length < 2 && !keep.some(row => /相较|相比|而|差别|高于|低于/.test(row.text))) lead = '现有依据还不足以作完整对比。';
        }
        return {lead, statements:keep, text:[lead,...keep.map((row,i)=>row.text+' ['+(i+1)+']')].filter(Boolean).join('\n')};
    }
    function compareAnnualRates(rows) {
        const [left,right] = rows;
        if (left.source.id.slice(7) !== right.source.id.slice(7)) return '';
        const read = text => {
            const match = text.match(/(\d{4})\s*年\s*([+-]?[\d,.]+)\s*%/);
            return match && {year:match[1],rate:Number(match[2].replaceAll(',',''))};
        };
        const a = read(left.text), b = read(right.text);
        if (!a || !b || a.year !== b.year || !Number.isFinite(a.rate) || !Number.isFinite(b.rate)) return '';
        const [first,indicator] = left.source.title.split(' · ');
        const second = right.source.title.split(' · ')[0];
        if (!indicator || first === second) return '';
        const delta = Math.round((a.rate-b.rate)*100)/100;
        const comparison = delta ? '比'+second+(delta>0?'高':'低')+Math.abs(delta)+' 个百分点' : '与'+second+'相同';
        return a.year+' 年，'+first+'的'+indicator+comparison+'。';
    }
    function linkFor(source) {
        if (!source.url) return '';
        try {
            const url = new URL(source.url, document.baseURI);
            return ['https:','http:'].includes(url.protocol) ? url.href : '';
        } catch { return ''; }
    }
    function editorReady() {
        return Boolean(window.canInsertKnowledgeAnswer?.());
    }
    function updateInsertButtons() {
        const available = editorReady(), heading = get('reportEditor')?.querySelector('h1');
        log.querySelectorAll('.rc-insert').forEach(btn => {
            btn.hidden = !available;
            btn.disabled = Boolean(heading && btn.insertedInto === heading);
            btn.textContent = btn.disabled ? '已引用到稿件' : '引用到稿件';
        });
    }
    function sourceDetails(row, index) {
        const source = row.source;
        const details = node('details',undefined,'rc-source');
        const summary = node('summary','['+(index+1)+'] '+source.title);
        const citation = node('div',undefined,'rc-source-body');
        citation.append(node('div', [source.libraryName,source.source].filter(Boolean).join(' · '),'rc-source-meta'),node('p',source.excerpt));
        const href = linkFor(source);
        if (href) {
            const link = node('a','打开来源');
            link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
            citation.append(link);
        }
        details.append(summary,citation); return details;
    }
    function turnBody(turn) {
        const group = node('article',undefined,'rc-turn');
        group.append(node('p',turn.question,'rc-user'));
        const answer = node('div',undefined,'rc-answer');
        group.append(answer);
        if (turn.pending) {
            answer.append(node('p',turn.online?'正在查阅知识库与联网资料…':'正在查阅知识库…','rc-note'));
            return group;
        }
        if (!turn.response?.statements.length) {
            answer.append(node('p',turn.cancelled?'已停止本次回答。':'当前所选资料未提供足够依据。可改用具体的企业、行业或指标名称提问。'));
        } else {
            const response = turn.response;
            const references = node('div',undefined,'rc-references');
            if (response.lead) answer.append(node('p',response.lead));
            response.statements.forEach((row,i) => {
                const line = node('p',row.text,'rc-statement');
                const detail = sourceDetails(row,i);
                const ref = node('button','['+(i+1)+']','rc-cite');
                ref.type = 'button'; ref.setAttribute('aria-label','核对来源 '+(i+1));
                ref.onclick = () => {detail.open = true;detail.querySelector('summary').focus();};
                line.append(ref); answer.append(line); references.append(detail);
            });
            answer.append(references);
            const insert = node('button','引用到稿件','rc-insert');
            insert.type = 'button'; insert.hidden = !editorReady();
            insert.onclick = () => {
                if (!editorReady()) {insert.hidden = true;return;}
                const inserted = window.insertKnowledgeAnswer(response.text,response.statements.map(item=>item.source));
                if (inserted) {turn.insertedInto = get('reportEditor').querySelector('h1');insert.insertedInto = turn.insertedInto;updateInsertButtons();}
            };
            insert.insertedInto = turn.insertedInto;
            answer.append(insert);
        }
        if (turn.webMessage) answer.append(node('p',turn.webMessage,'rc-note'));
        return group;
    }
    function renderThread() {
        const thread = currentThread();
        const populated = thread.turns.length > 0;
        get('rcEmpty').hidden = populated; log.hidden = !populated;
        log.replaceChildren(...thread.turns.map(turnBody));
        updateInsertButtons();
        updateSend();
        stage.scrollTop = populated ? stage.scrollHeight : 0;
    }
    function updateSend() {
        const pending = currentThread().pending;
        send.disabled = !pending && !question.value.trim();
        send.setAttribute('aria-label',pending?'停止回答':'发送问题');
        send.title = pending?'停止回答':'发送问题';
        send.firstElementChild.className = pending?'fas fa-stop':'fas fa-paper-plane';
    }
    async function submit() {
        const thread = currentThread();
        if (thread.pending) {thread.pending.abort();return;}
        const text = question.value.trim();
        if (!text) return;
        const id = libraryId, useWeb = online;
        const controller = new AbortController();
        thread.pending = controller;
        const previous = thread.turns[thread.turns.length-1];
        const localQuery = previous && /^(它|其|那[么这]|这[些个]|上述|还有|具体呢|风险呢)/.test(text)
            ? previous.question.slice(0,180)+' '+text : text;
        const turn = {question:text, online:useWeb, pending:true};
        thread.turns.push(turn);
        question.value='';thread.draft='';
        renderThread();
        question.focus({preventScroll:true});
        let local = [], web = [];
        try {
            local = marginSources(localQuery,id) || knowledge.local(localQuery,{libraryId:id,limit:5}) || [];
            if (useWeb) {
                const lookup = await knowledge.online(text,{signal:controller.signal,limit:3});
                if (!controller.signal.aborted) {
                    web = lookup.sources || [];
                    if (lookup.status !== 'ok') turn.webMessage = lookup.message || (lookup.status === 'empty'?'联网未找到相关来源。':'暂时无法连接联网来源。');
                }
            }
        } catch {
            if (!controller.signal.aborted) turn.webMessage = useWeb?'暂时无法读取联网资料。':'暂时无法读取当前资料。';
        } finally {
            turn.cancelled = controller.signal.aborted;
            if (turn.cancelled) turn.webMessage = local.length?'联网查询已停止，以上依据来自所选知识库。':'';
            turn.response = answerFrom(text,[...local,...web]);
            turn.pending=false; thread.pending=null;
            if (id===libraryId) renderThread();
        }
    }
    librarySelect.onchange = () => {
        following = !librarySelect.value;
        updateLibraryOptions();
    };
    webSwitch.onclick = () => {
        online=!online;webSwitch.setAttribute('aria-checked',String(online));
        webSwitch.title=online?'已启用联网，提问时查询公开来源':'启用联网资料';
    };
    host.querySelector('form').onsubmit = event => {event.preventDefault();void submit();};
    question.oninput = () => {currentThread().draft=question.value;updateSend();};
    question.onkeydown = event => {
        if (event.key==='Enter' && !event.shiftKey && !event.isComposing && event.keyCode!==229) {
            event.preventDefault();if (!currentThread().pending) void submit();
        }
    };
    document.addEventListener('research:library-change',updateLibraryOptions);
    document.addEventListener('change',event=>{if(event.target.id==='scenarioLibrary')updateLibraryOptions();});
    const editor = get('reportEditor');
    if (editor) {
        const observer = new MutationObserver(updateInsertButtons);
        observer.observe(editor,{childList:true,characterData:true,subtree:true});
        for (const id of ['smart-step4','panel-smart']) if (get(id)) observer.observe(get(id),{attributes:true,attributeFilter:['class','hidden']});
    }
    updateLibraryOptions();
})();
