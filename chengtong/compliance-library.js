// Only the formal register supplies evidence. The upload list is independent.
window.complianceLibraryRecords = (() => {
    'use strict';
    const law = '法律法规', industry = '行业规范', company = '公司内部制度';
    const amac = '中国证券投资基金业协会';
    const publications = {
        controls: [industry,'私募投资基金管理人内部控制指引',amac,'2016-02-01','https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/smjjglrdjhcpba/xgzc/202001/t20200101_19787.html'],
        regulation: [law,'私募投资基金监督管理条例','国务院','2023-09-01','https://fg.amac.org.cn/governmentrules_3854/flfg/xzfg/202307/t20230713_24639.html'],
        company: [law,'中华人民共和国公司法','全国人大常委会','2024-07-01','https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html'],
        registration: [industry,'私募投资基金登记备案办法',amac,'2023-05-01','https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/smjjglrdjhcpba/fwzn/jjbayw/202408/P020240823599200158810.pdf'],
        reporting: [law,'私募投资基金信息披露监督管理办法','中国证监会','2026-09-01','https://www.csrc.gov.cn/csrc/c101953/c7616837/7616837/files/附件1：私募投资基金信息披露监督管理办法.pdf'],
        manager: [industry,'私募投资基金备案指引第3号——私募投资基金变更管理人',amac,'2025-10-24','https://www.amac.org.cn/xwfb/tzgg/202510/P020251024606683240072.pdf'],
        marketing: [industry,'私募投资基金募集行为管理办法',amac,'2016-07-15','https://fg.amac.org.cn/governmentrules_3854/zcgz_zlgz/zlgz_smjj/zlgz_smjj_cpl/201912/t20191222_24544.html']
    };
    const clauses = {
        controlLimit:['controls','第20条','#:~:text=私募基金管理人应当建立健全投资业务控制'],
        mandate:['controls','第15条','#:~:text=授权控制应当贯穿于'],
        reporting:['reporting','第19–20、22–23、25–26条','#page=6'],
        relations:['company','第265条第4项','#:~:text=关联关系，是指公司控股股东'],
        resolution:['company','第182条','#:~:text=第一百八十二条'],
        avoid:['company','第185条','#:~:text=第一百八十五条'],
        transactions:['regulation','第28条','#:~:text=第二十八条'],
        association:['registration','第38条','#page=20'],
        registration:['registration','第39条','#page=20'],
        deadline:['regulation','第22条','#:~:text=第二十二条'],
        manager:['manager','第4、6、7条','#page=2'],
        commitment:['regulation','第20条','#:~:text=第二十条'],
        marketing:['marketing','第24条第3项','#:~:text=以任何方式承诺投资者资金不受损失']
    };
    const topics = {
        controlLimit:'投资集中度限制', mandate:'投资决策与授权', reporting:'定期信息披露',
        relations:'关联方认定', transactions:'关联交易审批', registration:'基金备案材料',
        deadline:'基金备案时限', manager:'基金管理人变更', commitment:'收益承诺',
        avoid:'关联董事表决', conflict:'条款互斥', numbering:'条款编号'
    };
    const official = Object.fromEntries(Object.entries(publications).map(([key,[kind,name,issuer,start,url]]) =>
        [key,{kind,name,issuer,start,url,confirmed:true}]));
    const registerKey = 'ct-research-workflow-v1:effective-policies';
    const draft = /草案|初稿|起草稿|初拟稿|过程稿|征求意见|讨论稿|修订稿|送审|报批稿|待审|审批中|未生效|未发布|拟稿|预览版|示例|样例|演示|废止|失效|征询稿|draft/i;
    const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
    const dateOK = value => /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString().slice(0,10)===value;
    function validLink(value) {
        try {
            const url = new URL(value);
            return url.protocol==='https:' && !url.username && !url.password &&
                !draft.test(decodeURIComponent(url.pathname + url.search + url.hash));
        } catch { return false; }
    }
    function effective(doc, day) {
        return doc.confirmed === true && !doc.stopped && dateOK(doc.start) && doc.start <= day &&
            (!doc.end || (dateOK(doc.end) && doc.end >= day));
    }
    function validCompany(doc) {
        return doc && doc.kind === company && Object.hasOwn(topics,doc.topic) && doc.confirmed === true &&
            [doc.name,doc.number,doc.article].every(v=>typeof v==='string' && v.trim() && !draft.test(v)) &&
            dateOK(doc.start) && (!doc.end || dateOK(doc.end) && doc.start<=doc.end) && validLink(doc.url);
    }
    function policies() {
        try {
            const data = JSON.parse(localStorage.getItem(registerKey));
            return Array.isArray(data) ? data.filter(validCompany) : [];
        } catch { return []; }
    }
    // Treat version numbers, review suffixes and file extensions as the same title.
    function identity(raw) {
        return String(raw || '').normalize('NFKC').toLowerCase()
            .replace(/\.(pdf|docx?|pptx?|xlsx?|txt|md)$/i,'')
            .replace(/中华人民共和国|v\d+(\.\d+)*|第?\d+版|初稿|过程稿|草案|送审稿?|报批稿|征求意见稿|讨论稿|修订稿|审议稿|定稿|正式版|发布版|draft/g,'')
            .replace(/[^\p{L}\p{N}]/gu,'');
    }
    function sourcesFor(file,annotation) {
        const day = today(), subject=identity(file.name);
        const matches = [];
        const add = doc => {
            const title = identity(doc.name);
            if (!effective(doc,day) || !title || subject===title || subject.includes(title)) return;
            if (matches.some(other=>other.url===doc.url && other.article===doc.article)) return;
            matches.push(doc);
        };
        const refs = [...(annotation.refs || [])];
        const topic = annotation.topic || (file.local && refs[0]==='resolution' ? 'avoid' : refs[0]);
        if (file.local && topic === 'conflict' && /投决|审批|授权|投资协议/.test(annotation.quote) &&
            file.checks.includes('外部合规校验')) refs.push('mandate');
        for (const key of refs) {
            if (!Object.hasOwn(clauses,key)) continue;
            const [id,article,fragment]=clauses[key], doc=official[id];
            add({...doc,article,url:doc.url+fragment});
        }
        for (const doc of policies()) if (doc.topic===topic) add(doc);
        return matches;
    }
    function link(doc,withArticle) {
        const a = document.createElement('a');
        a.className='review-link';
        a.href=doc.url;
        a.rel='noopener noreferrer';
        a.target='_blank';
        a.textContent='《'+doc.name+'》'+(withArticle ? ' '+doc.article : '');
        a.title=[doc.issuer || doc.number,doc.start+' 生效',doc.end && '有效至 '+doc.end,'打开正式原文'].filter(Boolean).join(' · ');
        return a;
    }
    function paint(row,docs) {
        for (const kind of [law,industry,company]) {
            const entries=docs.filter(doc=>doc.kind===kind);
            if (!entries.length) continue;
            const group=document.createElement('div');
            group.className='basis-group';
            const tag=document.createElement('span');
            tag.textContent=kind;
            group.append(tag,...entries.map(doc=>link(doc,true)));
            row.append(group);
        }
        if (!docs.length) {
            const note=document.createElement('p');
            note.textContent='未匹配到适用的生效文件，请人工复核。';
            row.append(note);
        }
    }

    const dialog=document.createElement('dialog');
    dialog.className='basis-register';
    dialog.id='basisRegister';
    dialog.setAttribute('aria-labelledby','basisHeading');
    dialog.innerHTML=`
        <header><h3 id="basisHeading">合规制度库 · 稽查依据</h3><button type="button" id="basisClose" aria-label="关闭">×</button></header>
        <div class="basis-body">
            <p>稽查只引用已生效且与批注事项对应的正式文件。送审文件和问答归档不进入依据清单。</p>
            <section>
                <div class="basis-heading"><h4>公司内部制度</h4><button id="addPolicy" type="button">＋ 登记正式制度</button></div>
                <form id="policyForm" hidden>
                    <label>制度全称<input name="name" maxlength="100" required placeholder="填写正式发布的文件名"></label>
                    <label>发文字号<input name="number" maxlength="60" required placeholder="填写正式发文编号"></label>
                    <label>适用事项<select name="topic" required><option value="">请选择批注事项</option></select></label>
                    <label>依据条款<input name="article" maxlength="60" required placeholder="填写具体条号"></label>
                    <label>生效日期<input type="date" name="start" required></label>
                    <label>有效期至（选填）<input type="date" name="end"></label>
                    <label class="basis-wide">正式原文链接<input type="url" name="url" maxlength="1200" required placeholder="https://"></label>
                    <label class="basis-wide basis-check"><input type="checkbox" name="confirmed" required>已核对发文记录、适用范围及条款，确认是正式发布的有效版本</label>
                    <p class="basis-wide">登记信息仅保存在此浏览器。请使用稳定的制度原文链接，勿填写含访问令牌的临时地址。</p>
                    <p class="basis-wide" role="alert"></p>
                    <footer class="basis-wide"><button type="button" id="cancelPolicy">取消</button><button type="submit">保存依据</button></footer>
                </form>
                <div id="companySources"></div>
            </section>
            <section><h4>法律法规</h4><div id="lawSources"></div></section>
            <section><h4>行业规范</h4><div id="industrySources"></div></section>
        </div>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const field = key=>form.elements.namedItem(key);
    for (const [key,name] of Object.entries(topics)) field('topic').add(new Option(name,key));
    const el = id=>document.getElementById(id);
    const error = form.querySelector('[role=alert]');
    const reset = () => { form.reset(); form.hidden=true; error.textContent=''; el('addPolicy').hidden=false; };
    function save(rows) {
        try { localStorage.setItem(registerKey, JSON.stringify(rows)); }
        catch { alert('无法保存制度登记信息，请检查浏览器的存储权限。'); return false; }
        refresh();
        return true;
    }
    function showDoc(doc,target) {
        const row=document.createElement('div');
        row.className='basis-entry';
        const info=document.createElement('div');
        const meta=document.createElement('p');
        const state=doc.stopped?'已停用':doc.start>today()?'未生效':doc.end && doc.end<today()?'已过期':'有效';
        meta.textContent=[doc.issuer || doc.number,topics[doc.topic],doc.start+' 生效',doc.end && '有效至 '+doc.end,state].filter(Boolean).join(' · ');
        info.append(link(doc,doc.kind===company),meta);
        row.append(info);
        if (doc.kind===company && !doc.stopped) {
            const stop=document.createElement('button');
            stop.textContent='停用';
            stop.type='button';
            stop.onclick=()=>{
                if (confirm('确认停用《'+doc.name+'》'+doc.article+'？后续报告将不再引用该条款。'))
                    save(policies().map(item=>item.id===doc.id ? {...item,stopped:true} : item));
            };
            row.append(stop);
        }
        target.append(row);
    }
    function refresh() {
        const container=el('companySources');
        container.replaceChildren();
        const items=policies();
        for (const item of items) showDoc(item,container);
        if (!items.length) {
            const empty=document.createElement('p');
            empty.textContent='尚未登记正式公司制度。';
            container.append(empty);
        }
        for (const [kind,target] of [[law,el('lawSources')],[industry,el('industrySources')]]) {
            target.replaceChildren();
            for (const doc of Object.values(official)) if(doc.kind===kind) showDoc(doc,target);
        }
    }
    el('openBasisRegister').onclick=()=>{ reset(); refresh(); dialog.showModal(); };
    el('basisClose').onclick=()=>dialog.close();
    el('addPolicy').onclick=()=>{
        form.hidden=false;
        el('addPolicy').hidden=true;
        field('name').focus();
    };
    el('cancelPolicy').onclick=reset;
    form.onsubmit=e=>{
        e.preventDefault();
        const data=Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,v.trim()]));
        const doc={...data,kind:company,confirmed:field('confirmed').checked,id:crypto.randomUUID?.() || Date.now().toString(36)};
        if (!validCompany(doc)) { error.textContent='请核对文件名、发文字号、条款、日期及 HTTPS 原文链接。草案、送审稿和失效版本不能登记。';return; }
        if (!effective(doc,today())) { error.textContent='请选择当前已经生效且尚未到期的制度。';return; }
        if (/[?&](?:token|access_token|auth|key|sig|signature|x-amz-signature)=/i.test(doc.url)) {
            error.textContent='请使用不带临时授权信息的正式链接。';return;
        }
        const items=policies();
        if (items.some(old=>effective(old,today()) && old.number===doc.number && old.topic===doc.topic && old.article===doc.article)) {
            error.textContent='相同文号、条款和事项已登记，请勿重复添加。';return;
        }
        if (save([doc,...items])) reset();
    };
    window.addEventListener('hashchange',()=>{ if(dialog.open) dialog.close(); });
    window.addEventListener('storage',e=>{ if (e.key===registerKey && dialog.open) refresh(); });
    return {sourcesFor,paint,registerKey};
})();
