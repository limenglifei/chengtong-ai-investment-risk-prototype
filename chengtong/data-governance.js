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
    {id:'oa', name:'泛微 OA · 流程文件', type:'业务', keys:['流程编号','项目编码','归档日期','文件标题'], field:'归档文件', sample:['OA-018',' qx-001 ','2026/12/12','北辰项目投决流程纪要（样例）']},
    {id:'business', name:'投资管理系统 · 项目台账', type:'业务', keys:['记录编号','项目编号','业务日期','项目阶段'], field:'项目阶段', sample:['XM-007','QX-001','2026-12-12','投后管理']},
    {id:'finance', name:'投资管理系统 · 财务报表', type:'财务', keys:['报表编号','项目编号','报表日期','经营现金流(万元)'], field:'经营现金流（万元）', sample:['CW-032','QX-001','2026-12-12','1,230.50'], numeric:true},
    {id:'external', name:'外部 API · 企业风险事件', type:'业务', keys:['event_id','project_code','event_date','event_title'], field:'外部事件', sample:['EV-015','QX-001','2026/12/11','主要客户合同变更公告（样例）']}
  ];
  const stateKey = 'ct-invest.governance.v1';
  function readStore() {
    try { return JSON.parse(localStorage.getItem(stateKey) || '{}') || {}; } catch { return {}; }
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
    const cfg = {freq:feed.type === '财务' ? 'daily' : 'monthly', day:1, time:'09:00', enabled:true};
    cfg.next = nextTime(cfg);
    return cfg;
  }
  function toRaw(feed) { return JSON.stringify([Object.fromEntries(feed.keys.map((k,i) => [k,feed.sample[i]]))], null, 2); }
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
      data[feed.id] = {cfg:Object.assign(defaultConfig(feed), saved.cfg || {}), rows:Array.isArray(saved.rows) ? saved.rows : [], raw:typeof saved.raw === 'string' ? saved.raw : toRaw(feed), log:saved.log || null};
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
    const project = node('input'); project.placeholder='如 QX-001'; project.type='search';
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
    actions.append(button('执行本地同步',()=>{sync(active(),raw.value,false);message.textContent=data[feedPicker.value].log.summary;}), button('载入示例',()=>{raw.value=toRaw(active());message.textContent='已载入当前来源样例。执行同步后写入标准记录。';}));
    function loadFeed() {
      const f=active(),s=data[f.id],cfg=s.cfg;
      freq.value=cfg.freq;day.value=String(cfg.day);time.value=cfg.time;enabled.value=cfg.enabled?'on':'off';freq.onchange();
      raw.value=s.raw;map.textContent=f.type+'数据映射　'+f.keys.map((k,i) => k+' → '+['来源编号','统一项目编码','数据日期',f.field][i]).join('　·　');
      oaUpload.hidden=f.id!=='oa';message.textContent='';renderStatus();renderRows();
    }
    feedPicker.onchange=loadFeed;
    const srcPanel=node('details',undefined,'dg-inner');srcPanel.append(node('summary','查看或编辑来源样例（JSON）'),label('待同步的来源记录',raw));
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
        if(!Array.isArray(rows)||rows.length!==1||!rows[0]||typeof rows[0]!=='object'||Array.isArray(rows[0])) throw Error('请保留一条 OA 来源记录，再附上对应文件。');
        rows[0]['文件标题']=file.name;rows[0]['正文摘录']=text.slice(0,1200);
        raw.value=JSON.stringify(rows,null,2);
        message.textContent='已提取 '+file.name+' 的正文摘录。请核实流程编号、项目编码、归档日期，再执行本地同步。';
      } catch(e) {if(seq===importVersion)message.textContent=e.message || '文件读取失败。';}
    };
    content.append(node('p','本地连接器使用可编辑样例。计划在页面打开时运行，再次打开时补执行最近一次到期任务。生产数据接入和离线调度需要企业接口与后台服务。','dg-note'),controls,status,map,srcPanel,actions,message,errors,persistence,node('h4','跨来源项目台账'),label('筛选项目编码',project),ledger);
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

  const clauses = [
    {id:'internal',type:'内部制度', title:'项目投资实施细则', ref:'第五条', demo:true, terms:['集中度','暴露','上限','净资产','单一项目','限额','内部制度'],scope:'演示组合 A，投资成本 / 上期末基金净资产',limit:25,
      text:'同一项目累计投资成本占上期末基金净资产的比例上限为 25%。'},
    {id:'group',type:'集团制度',title:'集团投资风险管理指引', ref:'第八条', demo:true,terms:['集中度','暴露','上限','净资产','单一项目','限额','集团制度'], scope:'演示组合 A，投资成本 / 上期末基金净资产',limit:20,
      text:'同一项目累计投资成本占上期末基金净资产的比例上限为 20%。'},
    {id:'recusal',type:'国家法规',title:'中华人民共和国公司法',ref:'第一百八十五条',terms:['公司法','董事会','关联董事','回避','表决','关联交易'],scope:'董事会就公司法第一百八十二至一百八十四条所涉事项作出决议',
      text:'关联董事应回避表决。无关联关系的出席董事少于三人时，须交股东会审议。',url:'https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html'},
    {id:'fund',type:'行业政策',title:'私募投资基金募集行为管理办法',ref:'第二十四条第三项',terms:['保本','保底','最低收益','私募','募集','推介','保收益'],scope:'募集机构及从业人员向投资者推介私募基金',
      text:'在私募基金推介环节，募集方不得承诺本金安全或最低回报。',url:'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/zcglcpba/xgzc/201912/t20191222_19878.html'}
  ];
  const citation = c => '《'+c.title+'》'+c.ref+(c.demo?'（演示制度）':'');
  function citeNode(c) {
    const link = node(c.url?'a':'span',citation(c),'dg-cite');
    if(c.url) {link.href=c.url;link.target='_blank';link.rel='noopener noreferrer';}
    return link;
  }
  function clauseMatches(q,category='全部') {
    const query=q.trim().replace(/\s/g,'').toLowerCase();
    return clauses.filter(c=>category==='全部'||c.type===category).map(c=>{
      const combined=[c.title,c.type,c.ref,c.scope,c.text,...c.terms].join(' ').replace(/\s/g,'').toLowerCase();
      const exact=query && combined.includes(query)?10:0;
      return {c,score:exact+c.terms.filter(t=>query.includes(t)).length};
    }).filter(item=>!query || item.score>0).sort((a,b)=>b.score-a.score).map(item=>item.c);
  }
  function clauseCard(c) {
    const entry=node('article',undefined,'dg-card');
    entry.append(node('small',c.type+(c.demo?' · 演示制度':' · 公开条款摘要'),'dg-tag'),node('p',c.text),node('p','适用范围　'+c.scope,'dg-note'),citeNode(c));
    return entry;
  }
  const examples={
    '议案':'演示组合 A 项目投资议案\n本次议案由董事会审议与关联方的交易，关联董事参与表决。\n经测算，同一项目累计投资成本占上期末基金净资产的比例为 23%。',
    '合同':'私募基金募集推介材料所附合同样例\n募集机构在向投资者推介本基金时，承诺最低收益为 6%。',
    '新制度':'演示组合 A 投资管理办法（草案）\n同一项目累计投资成本占上期末基金净资产的比例上限为 28%。\n董事会审议关联交易时，关联董事应当回避表决。'
  };
  const negative=/(?:不得|不予|不作出|不作|不应|不再|不参与|不会|不能|禁止|严禁|杜绝|未作|绝不|不承诺|不保证|无需)/;
  function evidenceRow(c, status, reason, evidence) {
    const entry=node('article',undefined,'dg-card');
    const heading=node('div',undefined,'dg-results-head');
    heading.append(node('strong',c.type+'核对'),node('span',status,'dg-tag '+(status==='需优先复核'?'dg-alert':'')));
    entry.append(heading,node('p',reason),citeNode(c));
    if(evidence) entry.append(node('blockquote',evidence.loc+'　'+evidence.text));
    return entry;
  }
  function verdict(c, segments, allText) {
    const pick=(pattern)=>segments.find(s=>pattern.test(s.text));
    const flag=(reason,seg)=>evidenceRow(c,'需优先复核',reason,seg);
    const match=(reason,seg)=>evidenceRow(c,'已定位表述',reason,seg);
    const defer=(reason,seg)=>evidenceRow(c,'待人工确认',reason,seg);
    if(c.limit) {
      const metric=/同一项目累计投资成本.{0,12}上期末基金净资产.{0,18}?(\d+(?:\.\d+)?)\s*[%％]/;
      const seg=pick(metric) || pick(/集中度|单一项目|同一项目|净资产/);
      if(!seg) return defer('未定位相同口径的单一项目比例，请确认材料是否需要披露该指标。');
      const exact=seg.text.match(metric);
      if(!exact || !/演示组合\s*A/i.test(allText)) return defer('需核对组合、分母和统计口径后再比较阈值。',seg);
      const candidates=segments.filter(item=>metric.test(item.text));
      const over=candidates.find(item=>Number(item.text.match(metric)[1])>c.limit);
      if(over) return flag('材料比例 '+over.text.match(metric)[1]+'%，高于示例条款 '+c.limit+'% 的上限。请复核测算底稿。',over);
      return match('在同口径材料中定位到 '+exact[1]+'%，本示例制度的上限为 '+c.limit+'%。',seg);
    }
    if(c.id==='recusal') {
      const seg=pick(/关联董事|利害关系董事/) || pick(/关联交易|关联方/);
      if(!seg) return defer('未定位关联事项及关联董事表决记录，请核对本条适用性。');
      if(!/董事会/.test(allText)) return defer('定位到关联事项，需核对董事会是否审议以及关联董事身份。',seg);
      const relevant=segments.filter(s=>/关联董事|利害关系董事/.test(s.text));
      const adverse=relevant.find(s=>/(关联董事|利害关系董事).{0,8}(参与|参加|无需回避|不回避|投赞成票)/.test(s.text) && !/(不参与|未参与|不参加|未参加|不得参与|不得参加|不应参与|应回避|不得不回避)/.test(s.text));
      if(adverse) return flag('发现关联董事参与表决或豁免回避的表述，请结合议题和表决记录复核。',adverse);
      const recorded=relevant.find(s=>/(回避|不参与|未参与|不参加|未参加)/.test(s.text));
      if(recorded) return match('已定位关联董事回避表述，仍需核实实际表决票数和会议记录。',recorded);
      return defer('未定位关联董事是否回避，以及无关联董事出席人数。',seg);
    }
    const marketing=/私募|基金募集/.test(allText) && /推介|募集/.test(allText);
    const promise=/(?:承诺|保证|保障|兜底).{0,10}(?:最低收益|最低回报|本金不受损失|本金安全|保本|固定收益)|(?:保本保收益|保本承诺|保底收益)/;
    const hits=segments.filter(s=>promise.test(s.text));
    if(!marketing) return defer('请确认材料是否用于私募基金募集推介，避免扩大规则适用范围。',hits[0]);
    const positive=hits.find(s=>{
      const part=s.text.split(/[，,；;。]/).find(t=>promise.test(t) && !negative.test(t));
      return Boolean(part);
    });
    if(positive) return flag('定位到本金或收益承诺措辞，请核实募集推介场景、承诺主体及上下文。',positive);
    if(hits.length) return match('定位到含限制或否定措辞的段落，请复核完整推介文案。',hits[0]);
    return defer('已识别募集推介场景，当前规则未定位本金或最低回报承诺，需核对完整材料。');
  }
  const documentFields={
    '议案':[['审议事项',/提请|拟审议|议题|投资方案|本次议案/],['决策机构',/董事会|股东会|投资决策委员会|投委会/],['表决及授权',/表决|授权|回避/]],
    '合同':[['签约主体',/甲方|乙方|合同主体|签约方|缔约方/],['给付与履行',/支付|交付|履行|到期日|生效条件/],['违约与争议处理',/违约责任|争议解决|仲裁|管辖/]],
    '新制度':[['适用范围',/适用于|适用范围|适用对象/],['上位依据',/上位制度|制定依据|依据.{1,18}规定|根据《/],['有效期与衔接',/施行|生效|废止|过渡期/]]
  };
  function fieldChecklist(type,segments) {
    const panel=node('details',undefined,'dg-inner dg-checklist');panel.open=true;
    panel.append(node('summary',type+'材料要素定位'));
    const group=node('div',undefined,'dg-checks');
    for(const [name,pattern] of documentFields[type]) {
      const segment=segments.find(item=>pattern.test(item.text));
      const row=node('div');
      row.append(node('strong',name),node('p',segment ? segment.loc+'　'+segment.text : '正文未定位，请补充材料或人工核实。','dg-note'));
      group.append(row);
    }
    panel.append(group);return panel;
  }
  function buildCompliance() {
    const section=addSection('page-compliance','dg-compliance','条款检索与正文审查','按制度层级检索，逐条核对材料原文');
    if(!section) return;
    const content=node('div',undefined,'dg-body'), library=node('div'), review=node('div');
    section.append(content);
    const bar=node('div',undefined,'dg-actions');
    function tab(which) {
      library.hidden=which!=='library'; review.hidden=which!=='review';
      libBtn.setAttribute('aria-pressed',String(!library.hidden));revBtn.setAttribute('aria-pressed',String(!review.hidden));
    }
    const libBtn=button('合规知识库',()=>tab('library')),revBtn=button('材料正文审查',()=>tab('review'));
    libBtn.id='dg-lib-tab';revBtn.id='dg-review-tab';bar.append(libBtn,revBtn);content.append(bar,library,review);tab('library');
    const filter=select(['全部','内部制度','集团制度','国家法规','行业政策'].map(s=>[s,s]));
    const query=node('input');query.type='search';query.placeholder='如 关联董事如何表决';query.id='dg-clause-query';
    const searchBar=node('div',undefined,'dg-fields'), list=node('div',undefined,'dg-list'), trace=node('div',undefined,'dg-issues');
    function search() {
      trace.replaceChildren();list.replaceChildren();
      const hits=clauseMatches(query.value,filter.value);
      if(!hits.length) list.append(node('p','没有定位到匹配条款。可调整关键词或制度层级。','dg-note'));
      hits.forEach(c=>list.append(clauseCard(c)));
    }
    function conflict() {
      trace.replaceChildren();
      const rules=clauses.filter(c=>c.limit!==undefined),pairs=[];
      for(let i=0;i<rules.length;i++) for(let j=i+1;j<rules.length;j++) {
        const a=rules[i],b=rules[j];
        if(a.scope===b.scope && a.limit!==b.limit) pairs.push([a,b]);
      }
      trace.append(node('strong','已排查 '+rules.length+' 条可比数值规则，发现 '+pairs.length+' 组口径差异'));
      for(const [a,b] of pairs) {
        trace.append(node('p',a.scope+'。内部上限 '+a.limit+'%，集团上限 '+b.limit+'%。材料可能满足内部口径但超出集团限额，请确认适用版本、优先层级及例外授权。'));
        const refs=node('p');refs.append(citeNode(a),document.createTextNode('　'),citeNode(b));trace.append(refs);
      }
    }
    searchBar.append(label('制度层级',filter),label('检索关键词或问题',query),button('检索条款',search),button('排查库内口径冲突',conflict));
    query.oninput=search;filter.onchange=search;library.append(searchBar,trace,list);search();
    const oldAsk=window.askCompliance;
    if(typeof oldAsk==='function') window.askCompliance=function() {
      const input=byId('complianceQuestion'), chat=byId('complianceChat'), q=input?.value.trim() || '';
      const hits=q?clauseMatches(q):[];
      if(!chat || !hits.length || (typeof complianceQA!=='undefined' && Object.hasOwn(complianceQA,q))) return oldAsk.apply(this,arguments);
      const asked=node('p',q,'dg-chat-q'), answer=node('article',undefined,'dg-chat-a');
      answer.append(node('strong','检索到 '+hits.length+' 条相关依据'));
      hits.slice(0,3).forEach(c=>{answer.append(node('p',c.text),citeNode(c),node('small','适用范围　'+c.scope,'dg-note'));});
      chat.append(asked,answer);input.value='';chat.scrollTop=chat.scrollHeight;
    };
    const type=select(Object.keys(examples).map(s=>[s,s]));type.id='dg-document-type';
    const file=node('input');file.type='file';file.accept='.txt,.md,.pdf,.docx,.pptx';file.id='dg-doc-file';
    const area=node('textarea');area.rows=6;area.id='dg-doc-text';area.placeholder='粘贴议案、合同或新制度正文，也可上传文件保留页码或段落定位。';
    const progress=node('p',undefined,'dg-note');progress.setAttribute('role','status');
    const results=node('div',undefined,'dg-list');results.id='dg-review-results';
    let blocks=null,version=0,busy=false,fileName='';
    type.onchange=()=>{results.replaceChildren();progress.textContent='已切换材料类型。';};
    area.oninput=()=>{version++;busy=false;blocks=null;file.value='';fileName='';results.replaceChildren();progress.textContent='将按当前正文的段落位置核对。';};
    file.onchange=async()=>{
      const f=file.files?.[0];if(!f) return;
      const task=++version;busy=true;blocks=null;fileName='';area.value='';results.replaceChildren();progress.textContent='正在读取 '+f.name+'…';
      try {
        let parsed;
        if(typeof window.readInvestmentDocument==='function') parsed=await window.readInvestmentDocument(f);
        else if(/\.(txt|md)$/i.test(f.name)) parsed=(await f.text()).split(/\r?\n/).map((text,i)=>({text,loc:'第 '+(i+1)+' 行'}));
        else throw Error('文档解析器尚未加载，可粘贴正文继续。');
        if(task!==version) return;
        if(!Array.isArray(parsed)) throw Error('文档解析器未返回正文段落。');
        const clean=parsed.filter(v=>typeof v?.text==='string' && v.text.trim());
        if(!clean.length) throw Error('未提取到可读正文，可粘贴文字或提供有文本层的文件。');
        blocks=clean;fileName=f.name;area.value=clean.map(v=>v.text).join('\n');
        progress.textContent='已读取 '+f.name+'，共 '+clean.length+' 个文本区段。';
      } catch(e) { if(task===version) progress.textContent=e.message || '读取失败，可粘贴正文继续。'; }
      finally { if(task===version) busy=false; }
    };
    const sample=button('载入材料样例',()=>{
      version++;busy=false;blocks=null;file.value='';fileName='';area.value=examples[type.value];results.replaceChildren();progress.textContent='已载入'+type.value+'样例，可编辑后核对。';
    });
    const run=button('按条款审查',()=>{
      if(busy) {progress.textContent='正在读取文件，请稍候。';return;}
      results.replaceChildren();
      if(!area.value.trim()) {progress.textContent='请先粘贴正文、上传文件或载入样例。';return;}
      const source=blocks || area.value.split(/\r?\n/).map((text,i)=>({text,loc:'第 '+(i+1)+' 行'}));
      const segments=[];
      source.forEach((b,i)=>String(b.text).split(/[。\n；;]+/).forEach(part=>{if(part.trim()) segments.push({text:part.trim(),loc:String(b.loc || '第 '+(i+1)+' 段')});}));
      if(!segments.length) {progress.textContent='未定位到可核对的文字。';return;}
      const all=segments.map(s=>s.text).join('\n');
      results.append(fieldChecklist(type.value,segments));
      for(const c of clauses) results.append(verdict(c,segments,all));
      progress.textContent=(fileName || '当前正文')+' · '+type.value+' · 已核对 '+clauses.length+' 条规则。依据与原文如下。';
    });run.id='dg-run-review';
    const line=node('div',undefined,'dg-fields');line.append(label('材料类型',type),label('上传正文文件',file),sample);
    const modal=byId('modalContent');
    if(modal) new MutationObserver(()=>{
      const submit=modal.querySelector('button[onclick="runComplianceCheck()"]');
      if(!submit || byId('dg-review-shortcut')) return;
      submit.textContent='登记并校验格式';
      const openReview=button('进入正文审查',()=>{
        const selected=byId('workflowComplianceFile')?.files?.[0];
        if(typeof window.closeModal==='function') window.closeModal();
        section.open=true;tab('review');section.scrollIntoView({block:'start'});type.focus();
        if(selected){
          if(/\.(?:txt|md|pdf|docx|pptx)$/i.test(selected.name)){
            const transfer=new DataTransfer();transfer.items.add(selected);file.files=transfer.files;file.onchange();
          }else progress.textContent='所选文件当前仅支持格式登记。请粘贴正文，或选用可解析的文档。';
        }
      });
      openReview.id='dg-review-shortcut';submit.before(openReview);
    }).observe(modal,{childList:true});
    review.append(node('p','对照示例制度和公开条款识别风险线索。请结合完整材料、现行制度版本及适用范围人工复核。','dg-note'),line,label('材料正文',area),run,progress,results);
  }
  function start() {buildData();buildCompliance();}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);else start();
})();
