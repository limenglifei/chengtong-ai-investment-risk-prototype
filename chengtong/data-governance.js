(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const node = (tag, content, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content !== undefined) el.textContent = content;
    return el;
  };
  function button(text, action) {
    const el = node('button', text, 'dg-button');
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  }
  function addSection(pageId, id, title, summary) {
    const page = byId(pageId);
    if (!page || byId(id)) return null;
    const box = node('details', undefined, 'dg-section');
    box.id = id;
    const head = node('summary');
    head.append(node('strong', title), node('span', summary), node('b', '展开', 'dg-expand'));
    box.addEventListener('toggle', () => head.lastChild.textContent = box.open ? '收起' : '展开');
    box.append(head);
    page.firstElementChild.after(box);
    return box;
  }
  function label(text, input) {
    const el = node('label', undefined, 'dg-label');
    el.append(node('span', text), input);
    return el;
  }
  function select(options) {
    const el = node('select');
    for (const [v, t] of options) {
      const opt = node('option', t);
      opt.value = v;
      el.append(opt);
    }
    return el;
  }
  const feeds = [
    {id:'oa', name:'泛微 OA · 流程文件', type:'业务', keys:['流程编号','项目编码','归档日期','文件标题'], field:'归档文件'},
    {id:'business', name:'投资管理系统 · 项目台账', type:'业务', keys:['记录编号','项目编号','业务日期','项目阶段'], field:'项目阶段'},
    {id:'finance', name:'投资管理系统 · 财务报表', type:'财务', keys:['报表编号','项目编号','报表日期','经营现金流(万元)'], field:'经营现金流（万元）', numeric:true},
    {id:'external', name:'外部 API · 企业风险事件', type:'业务', keys:['event_id','project_code','event_date','event_title'], field:'外部事件'}
  ];
  const stateKey = 'ct-invest.governance.v1';
  function readStore() {
    let store;
    try { store = JSON.parse(localStorage.getItem(stateKey) || '{}') || {}; } catch { return {}; }
    // Exclude exactly the four prefilled legacy records while retaining edited and user-imported records.
    const legacy = {
      oa: ['OA-018', '北辰项目投决流程纪要（样例）'],
      business: ['XM-007', '投后管理'], finance: ['CW-032', 1230.5],
      external: ['EV-015', '主要客户合同变更公告（样例）']
    };
    for (const f of feeds) {
      const state = store[f.id];
      if (!state || state.provenanceVersion === 2) continue;
      const [id, value] = legacy[f.id];
      const isLegacy = r => r.id === id && r.project === 'QX-001' && !r.excerpt &&
        r.date === (f.id === 'external' ? '2026-12-11' : '2026-12-12') && r.value === value;
      if (Array.isArray(state.rows)) {
        const rows = state.rows.filter(r => !isLegacy(r));
        if (rows.length !== state.rows.length) state.log = null;
        state.rows = rows;
      }
      if (typeof state.raw === 'string') {
        try {
          const rows = JSON.parse(state.raw);
          if (Array.isArray(rows)) {
            const retained = rows.filter(r => {
              const parsed = normalize(JSON.stringify([r]),f).records[0];
              return !parsed || !isLegacy(parsed);
            });
            if (retained.length !== rows.length) {
              state.raw = JSON.stringify(retained, null, 2);
              if (!retained.length && !state.rows?.length) { state.cfg = {...state.cfg, enabled:false}; state.log = null; }
            }
          }
        } catch { /* Leave unsaved edits available for correction. */ }
      }
    }
    return store;
  }
  function nextTime(config, now = new Date()) {
    const [h,m] = config.time.split(':').map(Number);
    const next = new Date(now);
    if (config.freq === 'monthly') next.setDate(config.day);
    next.setHours(h, m, 0, 0);
    if (next <= now) {
      if (config.freq === 'monthly') next.setMonth(next.getMonth()+1);
      else next.setDate(next.getDate()+1);
    }
    return next.toISOString();
  }
  function defaultConfig(feed) {
    const cfg = {freq:feed.type === '财务' ? 'daily' : 'monthly', day:1, time:'09:00', enabled:false};
    cfg.next = nextTime(cfg);
    return cfg;
  }

  function normalize(raw, feed) {
    const result = new Map(), errors = [], duplicates = new Set();
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) throw Error('请输入包含记录对象的 JSON 数组。');
    if (rows.length > 2000) throw Error('单次最多处理 2,000 条记录，请拆分批次。');
    rows.forEach((item, index) => {
      const issue = message => errors.push('第 ' + (index + 1) + ' 条：' + message);
      if (!item || Array.isArray(item) || typeof item !== 'object') return issue('应为记录对象');
      const fields = feed.keys.map(k => ['string','number'].includes(typeof item[k]) ? String(item[k]).trim() : '');
      const empty = fields.findIndex(v => !v);
      if (empty >= 0) return issue('缺少 ' + feed.keys[empty]);
      const [id, code, date, rawValue] = fields;
      const parts = date.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
      if (!parts) return issue('日期格式应为 YYYY-MM-DD 或 YYYY/M/D');
      const [y,m,d] = parts.slice(1).map(Number);
      const check = new Date(y,m-1,d);
      if (check.getFullYear() !== y || check.getMonth() !== m-1 || check.getDate() !== d) return issue('日期无效');
      const value = feed.numeric ? Number(rawValue.replace(/[,，]/g,'')) : rawValue;
      if (feed.numeric && (!/^[+-]?(?:\d+|\d{1,3}(?:[,，]\d{3})+)(?:\.\d+)?$/.test(rawValue) || !Number.isFinite(value))) return issue('财务金额应为有效数值，单位为万元');
      const record = {id,project:code.toUpperCase(),date:[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-'),value};
      if (feed.id==='oa' && typeof item['正文摘录']==='string') record.excerpt=item['正文摘录'].trim().slice(0,1200);
      if (result.has(id) || duplicates.has(id)) {
        result.delete(id); duplicates.add(id);
        return issue('来源编号 ' + id + ' 在本批重复，整组留待复核');
      }
      result.set(id,record);
    });
    return {records:[...result.values()],errors};
  }
  function buildData() {
    const section = addSection('page-knowledgeBase','dg-data','数据治理与更新','泛微 OA、投资管理系统与外部 API');
    if (!section) return;
    const content = node('div',undefined,'dg-body');
    section.append(content);
    const store = readStore(), data = {};
    for (const feed of feeds) {
      const saved = store[feed.id] || {};
      data[feed.id] = {provenanceVersion:2, cfg:Object.assign(defaultConfig(feed), saved.cfg || {}), rows:Array.isArray(saved.rows) ? saved.rows : [], raw:typeof saved.raw === 'string' ? saved.raw : '[]', log:saved.log || null};
    }
    const persistence = node('p', '', 'dg-note');
    const save = () => {
      try { localStorage.setItem(stateKey,JSON.stringify(data)); persistence.textContent = ''; }
      catch { persistence.textContent = '浏览器存储空间不足或不可用，本次结果仅在当前页面保留。'; }
    };
    const feedPicker = select(feeds.map(f => [f.id, f.name]));
    feedPicker.id = 'dg-feed';
    const freq = select([['monthly','每月'],['daily','每天']]);
    const day = select(Array.from({length:28},(_,i) => [String(i+1),String(i+1)+' 日']));
    const time = node('input'); time.type = 'time'; time.required = true;
    const enabled = select([['on','启用'],['off','暂停']]);
    const controls = node('div',undefined,'dg-fields');
    const dayLabel = label('每月执行日',day);
    const saveCfg = button('保存计划',() => {
      if (!time.value) { message.textContent = '请选择计划执行时间。'; return; }
      const state = data[feedPicker.value];
      state.cfg = {freq:freq.value,day:Number(day.value),time:time.value,enabled:enabled.value === 'on'};
      state.cfg.next = nextTime(state.cfg);
      save(); renderStatus();
      message.textContent = '本地同步计划已保存。';
    });
    freq.onchange = () => dayLabel.hidden = freq.value !== 'monthly';
    controls.append(label('数据来源',feedPicker),label('频率',freq),dayLabel,label('执行时间',time),label('页面调度',enabled),saveCfg);
    const map = node('p',undefined,'dg-note');
    const raw = node('textarea'); raw.id='dg-source-json'; raw.rows=6; raw.spellcheck=false;
    const actions = node('div',undefined,'dg-actions');
    const status = node('div',undefined,'dg-note');
    const message = node('p',undefined,'dg-note'); message.setAttribute('role','status');
    const errors = node('div',undefined,'dg-issues');
    const project = node('input'); project.placeholder='输入项目编码'; project.type='search';
    const ledger = node('div',undefined,'dg-scroll');
    function renderRows() {
      ledger.replaceChildren();
      const term=project.value.trim().toUpperCase(),table=node('table'),thead=node('thead'),tr=node('tr');
      for (const h of ['项目编码','来源 / 编号','日期','标准字段','字段值']) tr.append(node('th',h));
      thead.append(tr); table.append(thead);
      const body=node('tbody');
      for (const f of feeds) for (const row of data[f.id].rows) {
        if (term && !row.project.includes(term)) continue;
        const line=node('tr');
        for (const v of [row.project,f.name+' / '+row.id,row.date,f.field,row.value]) line.append(node('td',String(v)));
        if (row.excerpt) {
          const doc=node('details'), head=node('summary','查看来源摘录');
          doc.append(head,node('p',row.excerpt,'dg-excerpt'));line.lastElementChild.append(doc);
        }
        body.append(line);
      }
      table.append(body);ledger.append(table);
      if (!body.children.length) ledger.append(node('p',term ? '没有匹配的项目记录。' : '执行同步后，可按项目编码查看各来源记录。','dg-note'));
    }
    project.oninput=renderRows;
    function renderStatus() {
      const s=data[feedPicker.value],cfg=s.cfg;
      const stamp=t => t ? new Date(t).toLocaleString('zh-CN',{hour12:false}) : '尚未执行';
      status.textContent='上次执行 '+stamp(s.log?.at)+'　·　下次执行 '+(cfg.enabled ? stamp(cfg.next) : '已暂停')+'　·　'+(s.log?.summary || '等待首次同步');
      errors.replaceChildren();
      for (const e of (s.log?.errors || []).slice(0,10)) errors.append(node('p',e));
      if ((s.log?.errors || []).length>10) errors.append(node('p','其余 '+(s.log.errors.length-10)+' 项异常可拆分批次检查。'));
    }
    function sync(f, src, scheduled) {
      const state=data[f.id], at=new Date().toISOString();
      try {
        const parsed=normalize(src,f), current=new Map(state.rows.map(r => [r.id,r]));
        let added=0,updated=0,same=0;
        for (const r of parsed.records) {
          const before=current.get(r.id);
          if (!before) added++;
          else if (JSON.stringify(r)===JSON.stringify(before)) same++;
          else updated++;
          current.set(r.id,r);
        }
        state.rows=[...current.values()]; state.raw=src;
        state.log={at,summary:(scheduled?'计划同步':'手动同步')+' · 新增 '+added+'，更新 '+updated+'，无变化 '+same+'，异常 '+parsed.errors.length,errors:parsed.errors};
      } catch (e) {
        state.log={at,summary:'同步失败',errors:[e instanceof SyntaxError ? 'JSON 格式错误，原有标准记录保留。' : e.message]};
      }
      state.cfg.next=nextTime(state.cfg); save();
      renderStatus();renderRows();
    }
    const active = () => feeds.find(f => f.id===feedPicker.value);
    actions.append(button('执行本地同步',()=>{sync(active(),raw.value,false);message.textContent=data[feedPicker.value].log.summary;}),
      button('添加空白记录',()=>{
        try {
          const records=JSON.parse(raw.value || '[]');
          if (!Array.isArray(records)) throw new Error();
          records.push(Object.fromEntries(active().keys.map(k=>[k,''])));
          raw.value=JSON.stringify(records,null,2);srcPanel.open=true;raw.focus();
        } catch { message.textContent='请先将来源记录整理成 JSON 数组。'; }
      }));
    function loadFeed() {
      const f=active(),s=data[f.id],cfg=s.cfg;
      freq.value=cfg.freq;day.value=String(cfg.day);time.value=cfg.time;enabled.value=cfg.enabled?'on':'off';freq.onchange();
      raw.value=s.raw;map.textContent=f.type+'数据映射　'+f.keys.map((k,i) => k+' → '+['来源编号','统一项目编码','数据日期',f.field][i]).join('　·　');
      oaUpload.hidden=f.id!=='oa';message.textContent='';renderStatus();renderRows();
    }
    feedPicker.onchange=loadFeed;
    const srcPanel=node('details',undefined,'dg-inner');srcPanel.append(node('summary','查看或编辑来源记录（JSON）'),label('待同步的来源记录',raw));
    const oaFile=node('input');oaFile.type='file';oaFile.accept='.docx,.txt,.md,.pdf,.pptx';oaFile.id='dg-oa-file';
    const oaUpload=label('从 OA 导出文件提取正文摘录（可选）',oaFile);srcPanel.append(oaUpload);
    let importVersion=0;
    feedPicker.addEventListener('change',()=>{importVersion++;oaFile.value='';});
    oaFile.onchange=async()=>{
      const file=oaFile.files?.[0];if(!file)return;
      const seq=++importVersion, oldRaw=raw.value;
      try {
        const parsed=await window.readInvestmentDocument(file);
        if(seq!==importVersion || active().id!=='oa') return;
        const text=parsed.map(b=>String(b.text||'').trim()).filter(Boolean).join(' ');
        if(!text) throw Error('未定位到正文，请提供有文本层的文件。');
        if(oldRaw!==raw.value) throw Error('来源记录已编辑，请重新选择文件。');
        const rows=JSON.parse(raw.value);
        if(Array.isArray(rows) && !rows.length) rows.push(Object.fromEntries(active().keys.map(k=>[k,''])));
        if(!Array.isArray(rows)||rows.length!==1||!rows[0]||typeof rows[0]!=='object'||Array.isArray(rows[0])) throw Error('请保留一条 OA 来源记录，再附上对应文件。');
        rows[0]['文件标题']=file.name;rows[0]['正文摘录']=text.slice(0,1200);
        raw.value=JSON.stringify(rows,null,2);
        message.textContent='已提取 '+file.name+' 的正文摘录。请核实流程编号、项目编码、归档日期，再执行本地同步。';
      } catch(e) {if(seq===importVersion)message.textContent=e.message || '文件读取失败。';}
    };
    content.append(node('p','粘贴业务系统导出的实际记录，核对来源编号和日期后执行同步。启用计划时，本页按所设时间处理已保存的记录。','dg-note'),controls,status,map,srcPanel,actions,message,errors,persistence,node('h4','跨来源项目台账'),label('筛选项目编码',project),ledger);
    loadFeed();save();
    function due() {
      for (const f of feeds) {
        const s=data[f.id];
        if (s.cfg.enabled && new Date(s.cfg.next).getTime()<=Date.now()) sync(f,s.raw,true);
      }
    }
    due();window.setInterval(due,60000);
    document.addEventListener('visibilitychange',()=>{if (!document.hidden) due();});
  }

  const companyLaw = 'https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html';
  const fundRules = 'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/zcglcpba/xgzc/201912/t20191222_19878.html';
  const collections = [
    {
      id: 'law', name: '国家法律法规', mentions: /国家法律|国家法规|公司法/,
      topics: [
        { label: '关联董事表决', question: '关联董事能参与董事会表决吗？',
          matches: /董事.*(?:回避|表决)|(?:回避|参与)表决|无关联关系.*董事|第一百八十五条/,
          text: '董事会审议相关事项时，关联董事应回避表决，其表决权也不计入总数。出席会议的无关联董事少于三人时，应提交股东会审议。',
          scope: '董事会审议公司法第一百八十二至一百八十四条所涉事项。',
          title: '中华人民共和国公司法', ref: '第一百八十五条', publisher: '国家市场监督管理总局', url: companyLaw },
        { label: '关联交易报告', question: '董事与本公司订立合同应向谁报告？',
          matches: /(?:关联交易|董事.*(?:交易|订立合同)|与本公司.*合同).*(?:报告|审批|决议)|第一百八十二条/,
          text: '董事、监事或高级管理人员直接或间接与本公司订立合同、进行交易时，应向董事会或股东会报告相关事项，并按公司章程取得相应决议。',
          scope: '也适用于该条第二款所列近亲属、受控制企业及其他关联人的相关交易。',
          title: '中华人民共和国公司法', ref: '第一百八十二条', publisher: '国家市场监督管理总局', url: companyLaw }
      ]
    },
    {
      id: 'industry', name: '行业规范', mentions: /行业规范|协会规则|基金业协会/,
      topics: [
        { label: '募集收益承诺', question: '私募基金推介可以承诺保本或最低收益吗？',
          matches: /保本|保底|最低(?:收益|回报)|承诺.{0,6}收益|本金.{0,5}(?:安全|损失)|第二十四条/,
          text: '募集机构及其从业人员推介私募基金时，不得向投资者保证本金安全或最低收益。用预期收益、预计收益等表述作出这类承诺也在禁止范围内。',
          scope: '募集机构及其从业人员向投资者推介私募基金。',
          title: '私募投资基金募集行为管理办法', ref: '第二十四条第三项', publisher: '中国证券投资基金业协会', url: fundRules },
        { label: '公开渠道推介', question: '能在未设置特定对象确定程序的朋友圈推介私募基金吗？',
          matches: /朋友圈|公开(?:宣传|推介)|公开渠道|第二十五条/,
          text: '募集机构不得通过未设置特定对象确定程序的官方网站或微信朋友圈等互联网媒介推介私募基金。面向公众散发传单或通过电视、广播推介也属于禁止情形。',
          scope: '募集机构选择私募基金的推介渠道。',
          title: '私募投资基金募集行为管理办法', ref: '第二十五条', publisher: '中国证券投资基金业协会', url: fundRules }
      ]
    },
    {
      id: 'parent', name: '母公司内部制度', mentions: /母公司|集团制度|集团投资/, topics: []
    },
    {
      id: 'subsidiary', name: '子公司制度', mentions: /子公司/, topics: []
    }
  ];

  function buildComplianceChat() {
    const library = byId('complianceLibrary');
    const chat = byId('complianceChat');
    const input = byId('complianceQuestion');
    const shortcuts = byId('complianceQuickQuestions');
    const form = byId('complianceQuestionForm');
    if (!library || !chat || !input || !shortcuts || !form) return;
    const sessions = new Map();
    let activeLibrary;
    for (const collection of collections) library.add(new Option(collection.name, collection.id));
    function switchLibrary() {
      if (activeLibrary) sessions.set(activeLibrary, { messages: [...chat.children], draft: input.value });
      activeLibrary = library.value;
      const selected = collections.filter(c => activeLibrary === 'all' || c.id === activeLibrary);
      const previous = sessions.get(activeLibrary);
      const scope = library.selectedOptions[0].text;
      const hint = activeLibrary === 'all'
        ? '可以询问关联董事表决、私募基金推介或已归入制度库的文件。'
        : selected.some(c => c.topics.length) ? '可以直接输入问题，或选择下方提问。'
          : '提问时可输入条款中的关键词。在合规稽查上传文件时，可将正文归入本库。';
      chat.replaceChildren(...(previous?.messages || [node('p', '已选择' + scope + '。' + hint, 'dg-chat-intro')]));
      input.value = previous?.draft || '';
      shortcuts.replaceChildren();
      for (const c of selected) {
        for (const topic of activeLibrary === 'all' ? c.topics.slice(0, 1) : c.topics) {
          const shortcut = button(topic.label, () => { input.value = topic.question; input.focus(); });
          shortcut.title = topic.question;
          shortcuts.append(shortcut);
        }
      }
      chat.scrollTop = chat.scrollHeight;
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question) return;
      const scope = library.selectedOptions[0].text;
      const reply = node('div', undefined, 'dg-chat-a');
      const namedLibraries = collections.filter(c => c.mentions.test(question));
      const eligible = collections.filter(c => (activeLibrary === 'all' || activeLibrary === c.id) &&
        (!namedLibraries.length || namedLibraries.includes(c)));
      for (const collection of eligible) {
        for (const topic of collection.topics.filter(item => item.matches.test(question))) {
          const passage = node('div', undefined, 'dg-chat-passage');
          passage.append(node('strong', collection.name), node('p', topic.text),
            node('p', '适用范围：' + topic.scope, 'dg-chat-scope'));
          const citation = node(topic.url ? 'a' : 'span', '《' + topic.title + '》' + topic.ref + (' · ' + topic.publisher), 'dg-cite');
          if (topic.url) { citation.href = topic.url; citation.target = '_blank'; citation.rel = 'noopener noreferrer'; }
          passage.append(citation);
          reply.append(passage);
        }
      }
      if (typeof fileReports !== 'undefined') {
        const keys = [...new Set(question.match(/[\u3400-\u9fff]{2,}|[a-z0-9]{2,}/gi) || [])].flatMap(word => {
          const clean = word.replace(/母公司|子公司|本公司|集团制度|公司制度|管理制度|请问|多少|什么|哪些|有没有|可以|是否|怎么|如何/g,' ');
          return clean.split(/\s+/).flatMap(w => [w, ...Array.from({length:Math.max(0,w.length-2)},(_,i)=>w.slice(i,i+3))]).filter(w => w.length >= 2);
        });
        const matches = [];
        for (const [idx, file] of fileReports.entries()) {
          if (!eligible.some(c => c.id === file.library)) continue;
          for (const part of file.passages || []) {
            const score = keys.filter(w => part.text.includes(w)).length;
            if (score) matches.push({score, part, file, idx});
          }
        }
        for (const {part,file,idx} of matches.sort((a,b)=>b.score-a.score).slice(0,3)) {
          const passage=node('div',undefined,'dg-chat-passage');
          const link=node('a',file.name+' · '+part.loc,'dg-cite');
          link.href='#/compliance/'+idx;
          passage.append(node('strong','已归档制度原文'),node('p',part.text),link);
          reply.append(passage);
        }
      }
      if (!reply.childElementCount) reply.append(node('p', '在「' + scope + '」中未找到能回答该问题的条款依据。可以切换制度知识库，或参照下方问题调整提问。'));
      chat.append(node('p', question, 'dg-chat-q'), reply);
      input.value = '';
      chat.scrollTop = chat.scrollHeight;
      input.focus();
    });
    library.addEventListener('change', switchLibrary);
    switchLibrary();
  }

  function start() { buildData(); buildComplianceChat(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
