// One view model for the built-in reviews, new local reviews and pre-upgrade records.
window.complianceReports = (() => {
    'use strict';
    const controls = 'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/smjjglrdjhcpba/xgzc/202001/t20200101_19787.html';
    const regulation = 'https://fg.amac.org.cn/governmentrules_3854/flfg/xzfg/202307/t20230713_24639.html';
    const company = 'https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html';
    const registration = 'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/smjjglrdjhcpba/fwzn/jjbayw/202408/P020240823599200158810.pdf#page=20';
    const sources = {
        limits: ['《风险控制制度》v1.8 第8条', null, '单一标的投资比例不得超过20%。'],
        controlLimit: ['《私募投资基金管理人内部控制指引》第20条', controls + '#:~:text=私募基金管理人应当建立健全投资业务控制'],
        mandate: ['《私募投资基金管理人内部控制指引》第15条', controls + '#:~:text=授权控制应当贯穿于'],
        reporting: ['《私募投资基金信息披露监督管理办法》第19–20、22–23、25–26条', 'https://www.csrc.gov.cn/csrc/c101953/c7616837/7616837/files/附件1：私募投资基金信息披露监督管理办法.pdf#page=6'],
        relations: ['《公司法》第265条第4项', company + '#:~:text=关联关系，是指公司控股股东'],
        resolution: ['《公司法》第182条', company + '#:~:text=第一百八十二条'],
        avoid: ['《公司法》第185条', company + '#:~:text=第一百八十五条'],
        transactions: ['《私募投资基金监督管理条例》第28条', regulation + '#:~:text=第二十八条'],
        association: ['《私募投资基金登记备案办法》第38条', registration],
        registration: ['《私募投资基金登记备案办法》第39条', registration],
        deadline: ['《私募投资基金监督管理条例》第22条', regulation + '#:~:text=第二十二条'],
        manager: ['《私募投资基金备案指引第3号——私募投资基金变更管理人》第4、6、7条', 'https://www.amac.org.cn/xwfb/tzgg/202510/P020251024606683240072.pdf#page=2'],
        commitment: ['《私募投资基金监督管理条例》第20条', regulation + '#:~:text=第二十条'],
        marketing: ['《私募投资基金募集行为管理办法》第24条第3项', 'https://fg.amac.org.cn/governmentrules_3854/zcgz_zlgz/zlgz_smjj/zlgz_smjj_cpl/201912/t20191222_24544.html#:~:text=以任何方式承诺投资者资金不受损失']
    };
    const guidance = {
        '条款编号重复': {
            level:'中', type:'编号重复', refs:[],
            suggestion:'对照目录与正文核实两处编号。若属不同条款，请连续重排条号并同步修改交叉引用。若为引文，补齐出处和引号。'
        },
        '同段含有许可和限制措辞': {
            level:'高', type:'条款互斥', refs:[],
            note:'同一段落同时出现许可与禁止性表述。若主体、事项和审批阶段相同，经办人将无法判断是否可以执行。应先排除引文及例外条件。',
            suggestion:'逐项核对主体、行为和生效条件。对同一事项保留唯一执行口径，分列批准前后的操作权限，并写清例外的审批人和留痕要求。'
        },
        '收益承诺用语': {
            level:'高', type:'外部合规', refs:['commitment','marketing'],
            note:'本段含有本金保障或收益下限措辞。若用于私募基金募集推介，可能被理解为对投资结果的承诺。请结合受众和上下文区分承诺、禁止性规定及反例。',
            suggestion:'核对推介材料、合同及对外话术。若实际承诺保本或最低收益，应删除相关表述并补充本金损失风险提示。若为禁止性表述，请保留完整语境并记录复核意见。'
        },
        '关联董事表决': {
            level:'中', type:'表决程序', refs:['resolution','avoid'],
            note:'本段涉及关联董事。应先核实议案是否属于《公司法》第182至184条规定的事项，再逐项核对回避、表决权计数和出席人数。',
            suggestion:'适用时，在议案和会议记录中列明关联关系及回避情况，剔除关联董事表决权。出席的无关联关系董事不足三人时，提交股东会审议。'
        }
    };
    function localAnnotation(a) {
        const rule = guidance[a.title] || {};
        const article = /^(第[一二三四五六七八九十百千零〇\d]+条)/.exec(a.quote || '')?.[1];
        const loc = [article, a.title || '待核对事项', a.loc].filter(Boolean).join(' · ');
        const caution = a.title === '收益承诺用语' && /(?:禁止|不得|不作|不予|不承诺|不保证|不提供|不保本)[^。；]{0,18}(?:保本|保底收益|最低收益|本金安全)|不保本/.test(a.quote);
        return { ...a, loc, sourceLoc:a.loc, level:caution ? '中' : rule.level || '中', type:rule.type || '条款复核',
            note:rule.note || a.note || '需结合原文复核适用范围。',
            suggestion:rule.suggestion || a.suggestion || '请比对原文与适用制度，记录核对结论后重新校验。',
            refs:rule.refs || [] };
    }
    function model(item) {
        const local = Array.isArray(item.checks);
        const annotations = local ? (item.annotations || []).map(localAnnotation) : item.annotations;
        const high = annotations.filter(a => a.level === '高').length;
        const count = annotations.length;
        const file = {...item, local, annotations, high, mid:count-high};
        if (!local) return file;
        const n = item.fragmentCount ?? Number(/读取\s*(\d+)\s*个正文/.exec(item.summary)?.[1] || 0);
        const parsed = n > 0 || count > 0;
        const ext = item.name.split('.').pop().toUpperCase();
        const size = item.bytes >= 1048576 ? (item.bytes/1048576).toFixed(2)+' MB' :
            item.bytes >= 1024 ? (item.bytes/1024).toFixed(1)+' KB' : (item.bytes || 0)+' B';
        const rules = parsed ? item.checks.reduce((sum,key) => sum + (key === '外部合规校验' ? 2 : 1),0) : 0;
        const total = item.findingCount ?? Number(/匹配到\s*(\d+)\s*条/.exec(item.summary)?.[1] || count);
        const first = annotations.find(a=>a.level==='高') || annotations[0];
        const summary = !parsed ? (item.summary || '未读取到可供检查的正文，需人工复核。') :
            (n ? '已读取 ' + n + ' 个正文片段，' : '') + '执行 ' + rules + ' 项校验规则。' +
            (total > count ? '共匹配 ' + total + ' 处线索，以下统计和明细仅覆盖前 ' + count + ' 处。' : '') +
            (first ? '发现 ' + count + ' 处批注，其中高风险 ' + high + ' 处、中风险 ' + file.mid +
                ' 处。建议优先核对「' + first.loc + '」，修订后重新校验。' :
                '所选规则未匹配到风险线索，请结合完整原件复核未覆盖事项。');
        return Object.assign(file,{rules,summary,parsed,version:'',format:ext+' · '+size,uploadedBy:item.uploadedBy || '本机用户',
            checkedAt:item.checkedAt || item.when, duration:item.elapsedMs == null ? '未记录' :
                item.elapsedMs < 1000 ? Math.max(1,item.elapsedMs)+' 毫秒' : (item.elapsedMs/1000).toFixed(2)+' 秒'});
    }
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const make = (tag,cls,label) => {
        const el = document.createElement(tag);
        el.className = cls;
        if (label != null) el.textContent = label;
        return el;
    };
    function showSource(label, text, kind) {
        const dialog = make('dialog','review-source-dialog');
        dialog.id = 'reviewSourceDialog';
        dialog.setAttribute('aria-labelledby','reviewSourceHeading');
        const title = make('h3','font-semibold',label);
        title.id = 'reviewSourceHeading';
        const close = make('button','px-4 py-2 bg-primary-600 text-white rounded-lg text-sm','关闭');
        close.type = 'button';
        close.onclick = () => dialog.close();
        dialog.append(make('p','text-xs text-secondary-500',kind), title, make('blockquote','',text), close);
        dialog.onclose = () => dialog.remove();
        document.body.append(dialog);
        dialog.showModal();
    }
    window.addEventListener('hashchange', () => document.getElementById('reviewSourceDialog')?.close());
    function bindSources(root,file) {
        root.querySelectorAll('.review-sources').forEach((row,i) => {
            const a = file.annotations[i];
            const origin = (label, text, kind) => {
                const btn = make('button','review-link',label);
                btn.type = 'button';
                btn.setAttribute('aria-haspopup','dialog');
                btn.dataset.excerpt = text;
                btn.onclick = () => showSource(label, text, kind);
                row.append(btn);
            };
            const position = file.local ? a.sourceLoc : a.loc;
            origin('《'+file.name+'》'+(file.version || '')+' '+(position || '原文'), a.quote,
                file.local ? '本机上传 · 原文摘录' : '内置制度 · 示例条款');
            if (file.local && a.previousQuote) origin('同编号首次出现 · '+a.previousLoc,a.previousQuote,'本机上传 · 原文摘录');
            for (const key of a.refs || []) {
                const [label,url,text] = sources[key];
                if (!url) { origin(label,text,'内置制度 · 示例条款'); continue; }
                const link = make('a','review-link',label);
                link.href = url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.title = '在新窗口查看原文 · '+new URL(url).hostname;
                row.append(link);
            }
        });
    }
    function listEntry(file, index, recheck, archive) {
        const count = file.annotations.length;
        const pending = file.local && !file.parsed;
        const badge = file.high ? 'bg-danger-100 text-danger-700' :
            (file.mid || pending ? 'bg-warning-100 text-warning-700' : 'bg-success-100 text-success-700');
        const status = pending ? '待复核' : count ? count+' 处批注' : (file.local ? '0 处批注' : '校验通过');
        const [iconBg, icon] = /^PDF/i.test(file.format) ? ['bg-danger-50','fa-file-pdf text-danger-500'] :
            /^(DOC|Word)/i.test(file.format) ? ['bg-warning-50','fa-file-word text-warning-500'] :
                ['bg-primary-50','fa-file-lines text-primary-600'];
        const template = document.createElement('template');
        template.innerHTML = `
            <div class="p-5 hover:bg-secondary-50 dark:hover:bg-secondary-700/30 transition">
                <div class="flex items-start gap-3">
                    <div class="w-10 h-10 ${iconBg} rounded-lg flex items-center justify-center flex-shrink-0"><i aria-hidden="true" class="fas ${icon}"></i></div>
                    <div class="compliance-doc-info flex-1">
                        <div class="flex justify-between items-start">
                            <div>
                                <h4 class="font-medium dark:text-white">${escape(file.name)} <span class="text-xs text-secondary-400 font-normal">${escape([file.version,file.format].filter(Boolean).join(' · '))}</span></h4>
                                <p class="text-sm text-secondary-500 mt-1">${file.local?'本机上传':'上传校验'} · ${escape(file.checkedAt)} · 执行校验规则 ${escape(file.rules)} 项 · 耗时 ${escape(file.duration)}</p>
                            </div>
                            <span class="px-2 py-1 ${badge} text-xs rounded-full">${status}</span>
                        </div>
                        <div class="flex flex-wrap gap-4 mt-3 text-xs text-secondary-500">
                            <span><i aria-hidden="true" class="fas fa-tag mr-1"></i>高风险 ${file.high} · 中风险 ${file.mid}</span>
                            <span><i aria-hidden="true" class="fas fa-user mr-1"></i>上传人：${escape(file.uploadedBy)}${file.local?escape([file.category,file.department].filter(Boolean).map(s=>" · "+s).join("")):""}</span>
                        </div>
                        <div class="flex flex-wrap gap-2 mt-3">
                            <button class="px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg text-xs font-medium hover:bg-primary-100"><i aria-hidden="true" class="fas fa-file-lines mr-1"></i>查看批注报告</button>
                            <button class="px-3 py-1.5 border border-secondary-200 dark:border-secondary-600 rounded-lg text-xs dark:text-white hover:bg-secondary-50">重新校验</button>
                        </div>
                    </div>
                </div>
            </div>`;
        const card = template.content.firstElementChild;
        const [open, retry] = card.querySelectorAll('button');
        open.onclick = () => window.showAnnotationReport(index);
        retry.onclick = () => recheck(retry);
        if (file.local) {
            card.classList.add('local-review-entry');
            const move = make('button', 'review-archive text-xs text-secondary-500','移出列表');
            move.title = '移出后不再参与制度问答，可在列表下方恢复。电脑上的原件不受影响。';
            move.onclick = archive;
            retry.after(move);
        }
        return card;
    }
    function render(file) {
        const levelStyle = { '高': 'bg-danger-100 text-danger-700', '中': 'bg-warning-100 text-warning-700' };
        const { high, mid } = file;
        const pending = file.local && !file.parsed;
    
        const annotationCards = file.annotations.length ? file.annotations.map((a, i) => `
            <article class="review-annotation bg-white dark:bg-secondary-800 rounded-xl border border-secondary-100 dark:border-secondary-700 overflow-hidden">
                <div class="px-5 py-4 border-b border-secondary-100 dark:border-secondary-700 flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <span class="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold ${levelStyle[a.level]}">${i + 1}</span>
                        <h4 class="font-medium dark:text-white">${escape(a.loc)}</h4>
                    </div>
                    <div class="flex gap-2">
                        <span class="px-2 py-0.5 ${levelStyle[a.level]} text-xs rounded-full">${escape(a.level)}风险</span>
                        <span class="px-2 py-0.5 bg-secondary-100 text-secondary-600 dark:bg-secondary-700 dark:text-secondary-300 text-xs rounded-full">${escape(a.type)}</span>
                    </div>
                </div>
                <div class="p-5 space-y-3">
                    <div class="p-3 bg-secondary-50 dark:bg-secondary-700/30 rounded-lg border-l-4 border-secondary-300 dark:border-secondary-500">
                        <p class="text-xs text-secondary-400 mb-1"><i aria-hidden="true" class="fas fa-quote-left mr-1"></i>原文条款</p>
                        <p class="text-sm text-secondary-700 dark:text-secondary-200">${escape(a.quote)}</p>
                    </div>
                    <div class="p-3 bg-warning-50 dark:bg-warning-900/10 rounded-lg border-l-4 border-warning-400">
                        <p class="text-xs text-warning-600 mb-1"><i aria-hidden="true" class="fas fa-highlighter mr-1"></i>AI 批注</p>
                        <p class="text-sm text-secondary-700 dark:text-secondary-200">${escape(a.note)}</p>
                    </div>
                    <div class="p-3 bg-primary-50 dark:bg-primary-900/10 rounded-lg border-l-4 border-primary-400">
                        <p class="text-xs text-primary-600 mb-1"><i aria-hidden="true" class="fas fa-lightbulb mr-1"></i>处理建议</p>
                        <p class="text-sm text-secondary-700 dark:text-secondary-200">${escape(a.suggestion)}</p>
                    </div>
                    <div class="review-sources"><span><i aria-hidden="true" class="fas fa-link mr-1"></i>来源依据</span></div>
                    <div class="flex justify-end">
                        <button class="px-3 py-1.5 border border-secondary-200 dark:border-secondary-600 rounded-lg text-xs dark:text-white hover:bg-secondary-50">标记已处理</button>
                    </div>
                </div>
            </article>
        `).join('') : `
            <div class="bg-white dark:bg-secondary-800 rounded-xl border border-secondary-100 dark:border-secondary-700 p-10 text-center">
                <div class="w-14 h-14 mx-auto mb-3 ${pending?'bg-warning-100':'bg-success-100'} rounded-full flex items-center justify-center"><i aria-hidden="true" class="fas ${pending?'fa-exclamation-triangle text-warning-600':'fa-check text-success-600'} text-xl"></i></div>
                <p class="font-medium dark:text-white">${pending?'正文待复核':file.local?'未匹配到风险线索':'全部校验项通过'}</p>
                <p class="text-sm text-secondary-500 mt-1">${pending?'请提供含可复制文字的文件，或由经办人核对原件。':file.local?'本次仅检查已解析的文字及勾选范围。':'本文件未发现风险批注。'}</p>
            </div>
        `;
    
        const root = document.getElementById('annotationReportBody');
        root.innerHTML = `
            <div class="review-heading flex items-center gap-3 mb-6">
                <button onclick="backToCompliance()" class="px-3 py-2 border border-secondary-200 dark:border-secondary-600 rounded-lg text-sm dark:text-white hover:bg-secondary-50 dark:hover:bg-secondary-700 transition"><i aria-hidden="true" class="fas fa-arrow-left mr-1"></i>返回合规核查</button>
                <div class="flex-1">
                    <h2 class="text-xl font-bold dark:text-white">合规批注报告：《${escape(file.name)}》${escape(file.version)}</h2>
                    <p class="text-sm text-secondary-500 mt-1">${file.local ? '本机上传 · '+escape([file.category,file.department].filter(Boolean).join(' · '))+' · ' : ''}${escape(file.format)} · 上传人 ${escape(file.uploadedBy)} · 校验于 ${escape(file.checkedAt)}</p>
                </div>
                <button class="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition"><i aria-hidden="true" class="fas fa-file-export mr-2"></i>导出报告</button>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div class="bg-white dark:bg-secondary-800 rounded-xl p-4 border border-secondary-100 dark:border-secondary-700"><p class="text-xs text-secondary-500 mb-1">执行校验规则</p><p class="text-xl font-bold dark:text-white">${escape(file.rules)} 项</p></div>
                <div class="bg-white dark:bg-secondary-800 rounded-xl p-4 border border-secondary-100 dark:border-secondary-700"><p class="text-xs text-secondary-500 mb-1">校验耗时</p><p class="text-xl font-bold dark:text-white">${escape(file.duration)}</p></div>
                <div class="bg-white dark:bg-secondary-800 rounded-xl p-4 border border-secondary-100 dark:border-secondary-700"><p class="text-xs text-secondary-500 mb-1">高风险批注</p><p class="text-xl font-bold ${high ? 'text-danger-600' : 'text-success-600'}">${high} 处</p></div>
                <div class="bg-white dark:bg-secondary-800 rounded-xl p-4 border border-secondary-100 dark:border-secondary-700"><p class="text-xs text-secondary-500 mb-1">中风险批注</p><p class="text-xl font-bold ${mid ? 'text-warning-600' : 'text-success-600'}">${mid} 处</p></div>
            </div>
            <div class="bg-white dark:bg-secondary-800 rounded-xl p-5 border border-secondary-100 dark:border-secondary-700 mb-6">
                <h3 class="font-semibold mb-2 dark:text-white"><i aria-hidden="true" class="fas fa-clipboard-list text-primary-500 mr-2"></i>校验结论</h3>
                <p class="text-sm text-secondary-600 dark:text-secondary-300">${escape(file.summary)}</p>
                ${file.local ? '<p class="text-xs text-secondary-500 mt-2">校验范围　'+escape(file.checks.join('、'))+'　·　本机规则匹配，需人工复核</p>' : ''}
            </div>
            <h3 class="font-semibold mb-4 dark:text-white">批注明细（${file.annotations.length} 处）</h3>
            <div class="space-y-4">${annotationCards}</div>
        `;
    
        bindSources(root, file);
        document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
        document.getElementById('page-annotationReport').classList.remove('hidden');
        document.getElementById('pageTitle').textContent = '合规批注报告';
        document.getElementById('contentArea').scrollTop = 0;
    }
    return {model, listEntry, render};
})();

