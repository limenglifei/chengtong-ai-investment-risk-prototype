(() => {
  'use strict';
  const projects = ['岚川新材', '启衡装备', '澜序能源'];
  const date = '2026-09-14';
  const key = 'zhiyan.operations.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { saved = {}; }
  const state = Object.assign({jobs:[], overrides:{}, fixed:false, reviews:[], forms:[], messages:[], broadcasts:[], draft:null}, saved);
  const persist = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch { App.toast('浏览器存储不可用，本次操作仅在当前页面保留'); } };
  const e = v => App.esc(String(v ?? ''));
  const badge = (text,kind='') => `<span class="op-badge ${kind}">${e(text)}</span>`;
  const btn = (text,action,primary=false) => `<button type="button" class="btn${primary?' primary':''}" data-action="${action}">${e(text)}</button>`;
  const link = (text,action) => `<button type="button" class="op-link" data-action="${action}">${e(text)}</button>`;
  const box = (title,body,action='') => `<section class="op-box"><div class="op-head"><h2>${e(title)}</h2>${action}</div>${body}</section>`;
  const stats = items => `<div class="op-stats">${items.map(([k,v])=>`<div class="op-stat"><span>${e(k)}</span><strong>${e(v)}</strong></div>`).join('')}</div>`;
  const table = (heads,rows) => `<div class="op-scroll"><table><thead><tr>${heads.map(h=>`<th scope="col">${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const indexOf = action => Number(action.split(':')[1]);
  const shell = (root,route,title,desc,tabs,selected,body,handle) => {
    root.innerHTML = `<div class="op-page"><header class="op-title"><h1>${title}</h1><p>${desc}</p></header><div class="op-tabs" aria-label="${title}功能">${tabs.map(([id,n])=>`<button type="button" class="${id===selected?'active':''}" aria-pressed="${id===selected}" data-action="tab:${id}">${n}</button>`).join('')}</div>${body}</div>`;
    root.firstElementChild.addEventListener('click',ev=>{
      const target=ev.target.closest('button[data-action]');
      if(!target) return;
      const action=target.dataset.action;
      if(action.startsWith('tab:')) App.go(route,action.slice(4));
      else handle(action,target);
    });
  };
  const targets = [
    ['泛微 OA','内部业务','流程、议案与投资文件','每月','2026-09-01','按流程号归集近六年档案。附件经文字识别、条目校对后关联项目。'],
    ['投资管理系统','内部业务','持仓、交易与财务报表','每日','2026-09-14','按项目编码、报告期合并持仓与财报。金额统一为万元。'],
    ['宏观与金融行情','外部信源','宏观指标、利率与行情','每日','2026-09-14','示例映射覆盖统计发布和授权行情，保留数据日期、指标口径与原始单位。'],
    ['企业与研报数据','外部信源','工商关系、舆情与研究报告','每周','2026-09-11','示例映射覆盖授权企业资料与研报，记录授权来源及披露日。'],
    ['公司邮箱','办公协同','投资事项与审议通知','收到邮件时','2026-09-14','提取邮件标题、项目名和待办日期，以邮件编号防止重复播报。']
  ];
  const corpus = [
    {type:'内部制度',title:'投资项目审议办法',clause:'第 8 条',text:'单笔投资金额超过 3000 万元的项目，应当在签署协议前取得投委会审议意见。',tags:['金额','投资','审批','投委会','审议','3000'],guide:'确认单笔金额，核对审议编号，将投委会意见与议案一起归档。'},
    {type:'集团制度',title:'集团关联交易管理指引',clause:'第 12 条',text:'涉及关联交易的议案，应披露关联关系，相关委员应回避表决。',tags:['关联','回避','表决','披露'],guide:'列出交易对手和关联关系，在议案中载明回避人及表决安排。'},
    {type:'国家法规',title:'投资授权管理示例条款',clause:'第 5 条',text:'对外投资应按章程约定履行授权程序，并保留相应的决议记录。',tags:['授权','章程','决议','权限'],guide:'核对章程授权范围及批准主体，归档对应决议。'},
    {type:'行业政策',title:'项目退出材料示例指引',clause:'第 6 条',text:'提交退出审议前，应附估值依据、风险说明及资金回收安排。',tags:['退出','估值','回收','风险说明'],guide:'汇总估值来源、退出风险及回款计划，提交审议材料。'},
    {type:'内部制度',title:'投资档案归集细则',clause:'第 3 条',text:'议案通过后，归档项目名称、拟投资金额、责任部门和审议日期。',tags:['档案','归档','责任部门','附件','字段'],guide:'在 OA 附件复核页检查四项必填字段，生成带复核记录的表单。'}
  ];
  const corpusCard = (c,i) => `<div class="op-entry"><div><div class="op-meta">${e(c.type)}　${e(c.clause)}</div><h3>${e(c.title)}</h3><p>${e(c.text)}</p></div>${link('查看条款','clause:'+i)}</div>`;
  const clauseDetail = i => { const c=corpus[i]; App.dialog(c.title,`<div class="op-dialog">${badge(c.type+' · 虚构示例')}<p class="op-note">${e(c.clause)}　${e(c.text)}</p><div><h3>操作指引</h3><p>${e(c.guide)}</p></div><small class="op-meta">样例版本 1.0　生效日 2026-09-01</small></div>`); };
  const schedules = ['每日','每周','每月','收到邮件时'];
  function showSource(i,rerender){
    const row=targets[i], freq=state.overrides[i]||row[3];
    App.dialog(row[0],`<div class="op-dialog"><div>${badge(row[1]+' · 演示连接')}</div><p>${e(row[5])}</p><p class="op-note">字段映射　来源编号 → 记录主键，业务日期 → 数据日期，来源系统 → 数据血缘。</p><label>更新频率<select id="op-freq">${schedules.map(s=>`<option ${s===freq?'selected':''}>${s}</option>`).join('')}</select></label><button class="btn primary" id="op-save-freq">保存更新配置</button></div>`);
    document.getElementById('op-save-freq').onclick=()=>{state.overrides[i]=document.getElementById('op-freq').value; persist();App.close();rerender();App.toast('更新频率已保存到此浏览器');};
  }
  const dataTabs=[['sources','数据源'],['quality','治理与更新'],['knowledge','知识索引']];
  window.modules.data=(root,sub)=>{
    const active=dataTabs.some(x=>x[0]===sub)?sub:'sources';
    const refresh=()=>window.modules.data(root,active);
    let body='';
    if(active==='sources'){
      body=stats([['接入目录',targets.length+' 个'],['内部业务系统','2 个'],['待核验记录',state.fixed?'0 条':'1 条']])+box('数据源目录',table(['数据源','数据内容','更新策略','最近样例批次','配置'],targets.map((r,i)=>[`<b>${r[0]}</b><small class="op-meta">${r[1]}</small>`,r[2],e(state.overrides[i]||r[3]),r[4],link('查看配置','source:'+i)])),badge('本地演示'));
    } else if(active==='quality'){
      body=box('质量校验',`<div class="op-entry"><div><h3>启衡装备 · 项目月报</h3><p>${state.fixed?'项目编码已补录为 QH-002，可按统一主键归集。':'OA 流程 OA-2609-17 缺少项目编码，无法关联投资台账。'}</p></div>${state.fixed?badge('已修复','ok'):btn('核验记录','repair')}</div>`)+box('更新流水',table(['批次','任务','结果'],[...state.jobs.map((j,i)=>[e(j.id),e(j.name),badge(j.status,j.status.includes('异常')?'warn':'ok')]),['B-0914-01','持仓行情日批',badge('完成','ok')],['B-0901-01','OA 月度归集',badge('1 条异常','warn')]]),btn('运行演示校验','sync',true));
    } else {
      const docs=[['结构化提取','投资管理系统','年度财报字段','项目研究 / 财务对标'],['分段索引','制度文档','5 个示例条款','合规核查 / 制度问答'],['文本归集','授权研报','行业研报与观点摘要','投研知识库'],['附件复核','OA 附件',state.forms.length+' 份已复核','协同办公 / 已归档表单']];
      body=box('知识资产与调用路径',table(['处理环节','数据来源','知识单元','复用场景'],docs.map((r,i)=>[...r.slice(0,3),link(r[3],'asset:'+i)])))+box('字段血缘',`<div class="op-note">拟投资金额　·　来源文件或台账 → 金额单位换算 → 项目编码关联 → 人工复核 → OA 表单及审查底稿。</div>`);
    }
    shell(root,'data','数据治理','查看来源、更新批次及质量异常，追溯研究字段的处理过程。',dataTabs,active,body,(action)=>{
      if(action.startsWith('source:'))showSource(indexOf(action),refresh);
      if(action.startsWith('asset:')) {const dest=[['projects',''],['compliance','rules'],['library',''],['office','archive']][indexOf(action)]; App.go(...dest);}
      if(action==='repair'){
        App.dialog('核验归属项目',`<div class="op-dialog"><p class="op-note">原始记录　启衡装备月报 / OA-2609-17</p><label>选择台账记录<select id="op-match"><option value="">请选择</option><option value="lc">LC-001　岚川新材</option><option value="qh">QH-002　启衡装备</option><option value="lx">LX-003　澜序能源</option></select></label><button class="btn primary" id="op-fix">确认关联</button></div>`);
        document.getElementById('op-fix').onclick=()=>{if(document.getElementById('op-match').value!=='qh')return App.toast('请选择与来源主体一致的启衡装备');state.fixed=true;persist();App.close();refresh();App.toast('项目编码已补录');};
      }
      if(action==='sync'){state.jobs.unshift({id:'DEMO-'+String(Date.now()).slice(-8),name:'字段完整性与主键关联校验',status:state.fixed?'通过':'1 条异常'});state.jobs=state.jobs.slice(0,20);persist();refresh();App.toast('演示数据已完成本地校验');}
    });
  };
const compTabs=[['review','文件审查'],['rules','制度问答'],['history','审查记录']];
  const proposal='项目名称：岚川新材\n文件类型：投资议案\n拟投资金额：3600 万元\n本项目拟先行签约，投委会审议后补。\n交易对手与公司存在关联关系，关联委员可参与表决。';
  const agreement='项目名称：启衡装备\n文件类型：退出协议\n本项目采用协议转让方式退出，附估值依据。\n由项目部签署协议，尚未取得章程授权。';
  const ruleDraft='项目名称：澜序能源\n文件类型：新制度\n第 3 条　涉及关联交易时，关联委员应当回避表决。\n第 6 条　涉及关联交易时，关联委员可参与表决。';
  let reviewInput=proposal, reviewName='投资议案', currentReport=null, lastQuestion='', matches=null;
  function amountIn(text){
    const found=text.match(/(?:拟投资金额|投资金额|单笔投资额|金额)\s*[:：为]?\s*([0-9][\d,.，]*)\s*(亿元|万元|元)/);
    if(!found)return null;
    return Number(found[1].replace(/[,，]/g,'')) * ({亿元:10000,万元:1,元:.0001}[found[2]]);
  }
  function audit(text,kind){
    const hits=[];
    const add=(i,reason,proof)=>hits.push({i,reason,proof});
    const lines=text.split(/[\n。；;]/).map(s=>s.trim()).filter(Boolean);
    const quote=(re)=>lines.find(l=>re.test(l))||'提交文本未检出相关字段';
    const amount=amountIn(text);
    if(amount>3000 && (!/投委会.{0,6}(?:已审议通过|审议通过)|已取得投委会/.test(text) || /审议后补|先行签约/.test(text))){
      add(0,`单笔金额 ${Number(amount.toFixed(2))} 万元，需核对签约前投委会审议凭证。`,quote(/金额/));
    }
    if(/关联(?:方|交易|关系|委员)/.test(text)){
      const allow=/关联委员.{0,5}(?:可参与|可参加|无需回避|不必回避)/;
      const abstain=/关联委员.{0,5}(?:应当回避|应回避|须回避|必须回避)/;
      if(allow.test(text) && abstain.test(text)) add(1,'条款互斥：同一文件同时要求回避表决和允许关联委员参与。',quote(abstain)+'；'+quote(allow));
      else if(allow.test(text)||!/回避表决|回避安排/.test(text)) add(1,'关联交易安排需补充回避程序，或修订允许参与表决的表述。',quote(/关联委员|关联关系|关联交易/));
    }
    if(/协议|议案/.test(text) && (!/已取得.{0,8}授权|章程授权范围内|授权决议编号/.test(text)||/未取得.{0,8}授权/.test(text))){
      add(2,'需复核章程授权范围与决议记录。',quote(/授权|签署|签约/));
    }
    if(/退出/.test(text)){
      const missing=['估值依据','风险说明','资金回收安排'].filter(f=>!text.includes(f));
      if(missing.length)add(3,'退出材料待核对：'+missing.join('、')+'。',quote(/退出/));
    }
    return {id:'RC-'+Date.now().toString(36).toUpperCase(),kind,text,hits};
  }
  function reportText(r){
    const findings=r.hits.map((h,i)=>`${i+1}. ${h.reason}\n原文：${h.proof}\n依据：《${corpus[h.i].title}》${corpus[h.i].clause}（虚构示例）\n操作：${corpus[h.i].guide}`).join('\n\n');
    return `合规审查底稿（演示）\n编号 ${r.id}\n文件类型 ${r.kind}\n\n提交文本\n${r.text}\n\n规则核查\n${findings||'当前示例规则未命中，仍需人工审查。'}\n\n本地样例规则筛查，正式审查需核对有效制度与法律文本。`;
  }
  function results(r){
    if(!r) return '<p class="op-empty">提交左侧文本后，查看命中条款、原文和复核建议。</p>';
    return `<div class="op-stack"><div>${badge(r.hits.length+' 项待复核',r.hits.length?'warn':'ok')}</div>${r.hits.map(h=>`<div class="op-find"><strong>${e(h.reason)}</strong><p>原文摘录　${e(h.proof)}</p>${link(corpus[h.i].title+' · '+corpus[h.i].clause,'clause:'+h.i)}<p>${e(corpus[h.i].guide)}</p></div>`).join('')||'<p class="op-note">当前示例规则未命中，仍需人工审查。</p>'}<div class="op-actions">${btn('导出审查底稿','export')}${btn('保存审查记录','save-review',true)}</div></div>`;
  }
  function rulesAnswer(){
    if(matches===null)return '<p class="op-note">可询问投资金额审批、关联交易回避、退出材料或归档字段。</p>';
    if(!matches.length)return '<p class="op-note">当前条款库未检索到对应依据。请调整关键词或转人工核查。</p>';
    return `<div class="op-stack">${matches.map(i=>`<div class="op-result"><strong>${e(corpus[i].guide)}</strong><p>条款原文　${e(corpus[i].text)}</p>${link('依据 · '+corpus[i].title+' '+corpus[i].clause,'clause:'+i)}</div>`).join('')}</div>`;
  }
  window.modules.compliance=(root,sub)=>{
    const active=compTabs.some(x=>x[0]===sub)?sub:'review';
    const refresh=()=>window.modules.compliance(root,active);
    let body='';
    if(active==='review'){
      const entry=`<div class="op-stack"><label>示例文件<select id="op-kind">${['投资议案','退出协议','新制度'].map(v=>`<option ${reviewName===v?'selected':''}>${v}</option>`).join('')}</select></label><label>待审文本<textarea id="op-review" rows="9" maxlength="20000">${e(reviewInput)}</textarea></label><div class="op-actions">${btn('运行规则核查','run-review',true)}${badge('虚构制度 · 4 类规则')}</div><p class="op-meta">检测审批顺序、关联回避、授权记录及退出材料完整性。支持更改文本后重新核查。</p></div>`;
      body=`<div class="op-cols">${box('提交文件',entry)}${box('审查结果',results(currentReport))}</div>`;
    } else if(active==='rules'){
      body=box('检索制度依据',`<div class="op-stack"><label>输入制度问题<input id="op-question" value="${e(lastQuestion)}" maxlength="250" placeholder="关联交易议案如何安排回避表决？"></label><div class="op-actions">${btn('查询操作指引','ask',true)}${link('使用示例问题','example-question')}</div><div aria-live="polite">${rulesAnswer()}</div></div>`)+box('制度条款库',`<div class="op-list">${corpus.map(corpusCard).join('')}</div>`,badge('虚构条款示例'));
    } else {
      body=box('已保存的审查底稿',state.reviews.length?table(['审查编号','文件类型','待复核','操作'],state.reviews.map((r,i)=>[e(r.id),e(r.kind),r.hits.length+' 项',link('打开底稿','history:'+i)])):'<div class="op-empty">暂无记录。运行文件审查后，可保存带原文及规则依据的底稿。</div>');
    }
    shell(root,'compliance','合规核查','对照内部、集团和外部示例条款，定位议案、协议及新制度中的待复核事项。',compTabs,active,body,(a)=>{
      if(a.startsWith('clause:'))return clauseDetail(indexOf(a));
      if(a==='run-review'){
        reviewInput=root.querySelector('#op-review').value.trim();
        if(!reviewInput)return App.toast('请先输入待审文本');
        currentReport=audit(reviewInput,reviewName);refresh();
      }
      if(a==='export'&&currentReport)App.download('合规审查底稿-'+currentReport.id+'.txt',reportText(currentReport));
      if(a==='save-review'&&currentReport){
        if(!state.reviews.some(r=>r.id===currentReport.id)){state.reviews.unshift(currentReport);state.reviews=state.reviews.slice(0,20);persist();}
        App.toast('已保存至审查记录');
      }
      if(a.startsWith('history:')){
        const r=state.reviews[indexOf(a)];App.dialog('审查底稿',`<div class="op-dialog"><div class="op-doc">${e(reportText(r))}</div><button class="btn" id="op-export-history">导出底稿</button></div>`);
        document.getElementById('op-export-history').onclick=()=>App.download(r.id+'.txt',reportText(r));
      }
      if(a==='ask'||a==='example-question'){
        lastQuestion=(a==='ask'?root.querySelector('#op-question').value:'关联交易议案如何安排回避表决？').trim();
        if(!lastQuestion)return App.toast('请输入问题或关键词');
        matches=corpus.map((c,i)=>({i,n:c.tags.filter(t=>lastQuestion.includes(t)).length+(lastQuestion.includes(c.title)?3:0)})).filter(x=>x.n).sort((x,y)=>y.n-x.n).slice(0,3).map(x=>x.i);
        refresh();
      }
    });
    if(active==='review'){
      root.querySelector('#op-review').oninput=ev=>{reviewInput=ev.target.value;if(currentReport){currentReport=null;root.querySelectorAll('.op-box')[1].innerHTML='<div class="op-head"><h2>审查结果</h2></div>'+results(null);}};
      root.querySelector('#op-kind').onchange=ev=>{reviewName=ev.target.value;reviewInput=({'投资议案':proposal,'退出协议':agreement,'新制度':ruleDraft})[reviewName];currentReport=null;refresh();};
    }
    if(active==='rules')root.querySelector('#op-question').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing)root.querySelector('[data-action="ask"]').click();};
  };
const officeTabs=[['attachment','附件填报'],['compose','邮件起草'],['inbox','收件与播报'],['archive','已归档表单']];
  const sampleAttachment='投资审议材料（示例）\n项目名称：岚川新材\n拟投资金额：0.36 亿元\n责任部门：股权投资部\n审议日期：2026年9月21日\n本次申请拟用于扩建新型材料产线。';
  const emptyFields=()=>({project:'',amount:'',department:'',due:''});
  let attachment={name:'岚川新材投资议案（示例）',text:sampleAttachment,fields:emptyFields(),stage:'ready',note:'样例文稿已载入，可提取字段并复核。'};
  let selectedMail='MAIL-0914';
  const baseMail={id:'MAIL-0914',title:'岚川新材退出材料补充通知',from:'投研事务组（示例）',body:'请于 2026-09-18 前补充岚川新材项目的估值依据、风险说明和资金回收安排。'};
  const fields=[['project','项目名称'],['amount','拟投资金额（万元）'],['department','责任部门'],['due','审议日期']];
  const draftDefaults={project:projects[0],purpose:'退出审议材料准备',to:'投资管理部',due:'2026-09-18',note:'请补充估值依据、风险说明及资金回收安排。',title:'',body:''};
  let letter=Object.assign({},draftDefaults,state.draft||{});
  const mailText=l=>`收件部门　${l.to}\n主题　${l.title}\n\n${l.body}`;
  function extractFields(text){
    const m=amountIn(text);
    const dateParts=text.match(/(?:审议日期|审议时间|会议日期)\s*[:：]?\s*(\d{4})[-年./](\d{1,2})[-月./](\d{1,2})/);
    const project=text.match(/(?:项目名称|项目简称)\s*[:：]\s*([^\n，,；;。]+?)(?=\s+(?:拟投资金额|投资金额|责任部门|审议日期)\s*[:：]|[\n，,；;。]|$)/);
    const dept=text.match(/(?:责任部门|主办部门|牵头部门)\s*[:：]\s*([^\n，,；;。]+?)(?=\s+(?:项目名称|投资金额|拟投资金额|审议日期)\s*[:：]|[\n，,；;。]|$)/);
    return {project:project?.[1].trim()||projects.find(p=>text.includes(p))||'',amount:m===null?'':String(Number(m.toFixed(4))),department:dept?.[1].trim()||'',due:dateParts?`${dateParts[1]}-${dateParts[2].padStart(2,'0')}-${dateParts[3].padStart(2,'0')}`:''};
  }
  async function readAttachment(file){
    if(file.size>12*1024*1024)throw Error('请使用不超过 12 MB 的附件。');
    if(/\.txt$/i.test(file.name)||file.type==='text/plain')return (await file.text()).slice(0,50000);
    if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
      const pdf=await import('./vendor/pdfjs/pdf.min.mjs');
      pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
      const doc=await pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
      try {
        const pages=[];
        for(let i=1;i<=Math.min(doc.numPages,20);i++){
          const page=await doc.getPage(i), content=await page.getTextContent();
          pages.push(content.items.map(t=>t.str+(t.hasEOL?'\n':' ')).join(''));
        }
        return pages.join('\n').slice(0,50000);
      } finally { await doc.destroy(); }
    }
    if(/^image\//.test(file.type)||/\.(png|jpe?g|webp)$/i.test(file.name)){
      if(!('TextDetector' in window))throw Error('此浏览器缺少本地图片文字识别能力，请粘贴校对后的原文。');
      const bitmap=await createImageBitmap(file);
      try{return (await new window.TextDetector().detect(bitmap)).map(x=>x.rawValue).join('\n').slice(0,50000);}finally{bitmap.close();}
    }
    throw Error('请选择 TXT、PDF、PNG 或 JPG 文件。');
  }
  function fieldEditor(){
    const f=attachment.fields;
    return `<div class="op-stack"><div>${badge(attachment.stage==='done'?'已归档':attachment.stage==='review'?'待人工复核':'待提取',attachment.stage==='done'?'ok':'warn')}</div><div class="op-row">${fields.map(([k,title])=>`<label>${e(title)}<input id="op-f-${k}" required type="${k==='due'?'date':k==='amount'?'number':'text'}" ${k==='amount'?'min="0" step="any"':''} maxlength="100" value="${e(f[k])}" placeholder="待提取或补录" ${attachment.stage==='review'?'':'disabled'}></label>`).join('')}</div><p class="op-meta">核对来源原文后确认归档。金额统一换算为万元，未识别字段留空。</p>${attachment.stage==='review'?btn('确认复核并归档','approve',true):attachment.stage==='done'?btn('查看归档表单','tab:archive'):''}</div>`;
  }
  function attachmentBody(){
    const source=`<div class="op-stack"><label>选择附件<input type="file" id="op-file" accept=".txt,.pdf,.png,.jpg,.jpeg,.webp"></label><div class="op-actions">${link('载入示例附件','sample-file')}<span class="op-meta">本地读取 · PDF 最多前 20 页</span></div><label>来源文本 · ${e(attachment.name)}<textarea id="op-raw" rows="7" maxlength="50000">${e(attachment.text)}</textarea></label><p class="op-meta" aria-live="polite">${e(attachment.note)}</p><div>${btn('提取表单字段','extract',true)}</div></div>`;
    return `<div class="op-cols">${box('附件与来源原文',source)}${box('OA 表单复核',fieldEditor())}</div>`;
  }
  function composeBody(){
    const inputs=`<div class="op-stack"><div class="op-row"><label>项目<select id="op-letter-project">${projects.map(p=>`<option ${letter.project===p?'selected':''}>${p}</option>`).join('')}</select></label><label>到期日期<input id="op-letter-due" type="date" value="${e(letter.due)}"></label></div><label>收件部门<input id="op-letter-to" value="${e(letter.to)}" maxlength="100"></label><label>工作事项<input id="op-letter-purpose" value="${e(letter.purpose)}" maxlength="100"></label><label>材料要求<textarea id="op-letter-note" rows="3" maxlength="3000">${e(letter.note)}</textarea></label><div>${btn('生成邮件草稿','generate',true)}</div></div>`;
    const editor=letter.body?`<div class="op-stack"><label>邮件主题<input id="op-letter-title" maxlength="200" value="${e(letter.title)}"></label><label>正文<textarea id="op-letter-body" maxlength="5000" rows="8">${e(letter.body)}</textarea></label><div class="op-actions">${btn('保存草稿','save-draft',true)}${btn('导出邮件文本','export-mail')}</div></div>`:'<p class="op-empty">填写事项后生成草稿，可继续编辑主题和正文。</p>';
    return `<div class="op-cols">${box('起草事项',inputs)}${box('邮件草稿',editor,badge('本地编辑'))}</div>`;
  }
  function broadcast(m){
    if(!state.broadcasts.some(b=>b.id===m.id))state.broadcasts.unshift({id:m.id,title:m.title,body:m.body,from:m.from});
  }
  function inboxBody(){
    const messages=[...state.messages,baseMail];
    const current=messages.find(m=>m.id===selectedMail)||messages[0];
    const sent=state.broadcasts.some(b=>b.id===current.id);
    return `<div class="op-cols">${box('来件',`<div class="op-stack">${messages.map((m,i)=>`<button class="op-mail" data-action="mail:${i}" aria-pressed="${m.id===current.id}"><b>${e(m.title)}</b><span>${e(m.from)}　${e(m.id)}</span></button>`).join('')}</div>`,btn('模拟新来件','simulate'))}${box('来件内容',`<div class="op-stack"><h3>${e(current.title)}</h3><small class="op-meta">发件人　${e(current.from)}</small><p class="op-note">${e(current.body)}</p><div>${sent?badge('已生成 OA 播报','ok'):btn('生成 OA 播报','broadcast',true)}</div></div>`)}</div>${box('OA 播报记录',state.broadcasts.length?`<div class="op-list">${state.broadcasts.map(b=>`<div class="op-entry"><div><div class="op-meta">${e(b.id)} · 本地播报</div><h3>${e(b.title)}</h3><p>${e(b.body)}</p></div></div>`).join('')}</div>`:'<p class="op-empty">收到模拟来件后，自动生成对应的 OA 播报记录。</p>')}`;
  }
  const formText=f=>`OA 附件复核表\n编号 ${f.id}\n来源 ${f.name}\n\n${fields.map(([k,n])=>`${n}　${f[k]}`).join('\n')}\n\n状态　人工复核通过（本地演示）`;
  function archiveBody(){
    return box('已复核的 OA 表单',state.forms.length?table(['表单编号','项目','金额（万元）','审议日期','操作'],state.forms.map((f,i)=>[e(f.id),e(f.project),e(f.amount),e(f.due),link('查看表单','form:'+i)])):'<p class="op-empty">暂无表单。完成附件字段复核后，记录会显示在这里。</p>');
  }
  window.modules.office=(root,sub)=>{
    const tab=officeTabs.some(r=>r[0]===sub)?sub:'attachment';
    const refresh=()=>window.modules.office(root,tab);
    const body=({'attachment':attachmentBody,'compose':composeBody,'inbox':inboxBody,'archive':archiveBody})[tab]();
    shell(root,'office','协同办公','从附件提取项目字段，复核后归档；根据事项起草邮件，查看来件生成的 OA 播报。',officeTabs,tab,body,(a)=>{
      if(a==='sample-file'){
        attachment={name:'岚川新材投资议案（示例）',text:sampleAttachment,fields:emptyFields(),stage:'ready',note:'已载入示例原文，可提取字段。'};refresh();
      }
      if(a==='extract'){
        if(!attachment.text.trim())return App.toast('请先载入附件或粘贴来源原文');
        attachment.fields=extractFields(attachment.text);attachment.stage='review';refresh();
      }
      if(a==='approve'){
        const f=attachment.fields;
        if(!f.project.trim()||!f.department.trim()||!f.due||!f.amount.trim()||!Number.isFinite(Number(f.amount))||Number(f.amount)<=0)return App.toast('请补全四项字段，拟投资金额须大于零');
        state.forms.unshift({...f,id:'OA-'+Date.now().toString(36).toUpperCase(),name:attachment.name});state.forms=state.forms.slice(0,40);attachment.stage='done';persist();refresh();App.toast('表单已复核归档');
      }
      if(a.startsWith('form:')){
        const f=state.forms[indexOf(a)];App.dialog('OA 表单详情',`<div class="op-dialog"><div class="op-doc">${e(formText(f))}</div><button class="btn primary" id="op-export-form">导出表单</button></div>`);
        document.getElementById('op-export-form').onclick=()=>App.download(f.id+'.txt',formText(f));
      }
      if(a==='generate'){
        if(!letter.to.trim()||!letter.purpose.trim()||!letter.due)return App.toast('请补全收件部门、工作事项及到期日期');
        letter.title=`关于${letter.project}${letter.purpose}的工作提醒`;letter.body=`${letter.to}同事：\n\n请于 ${letter.due} 前完成${letter.project}的${letter.purpose}。${letter.note.trim()}\n\n请将办理情况和材料回复至项目组，以便汇总审议。\n\n项目研究组`;refresh();
      }
      if(a==='save-draft'||a==='export-mail'){
        if(!letter.title.trim()||!letter.body.trim())return App.toast('邮件主题及正文不能为空');
        if(a==='save-draft'){state.draft={...letter};persist();App.toast('草稿已保存至此浏览器');}else App.download('邮件草稿.txt',mailText(letter));
      }
      if(a==='simulate'){
        App.dialog('模拟收到新邮件',`<div class="op-dialog"><label>发件部门<input id="op-sender" maxlength="100" value="项目管理部"></label><label>主题<input id="op-subject" maxlength="180" value="启衡装备审议材料更新"></label><label>正文<textarea id="op-mailtext" rows="3" maxlength="2000">请于 2026-09-18 前复核启衡装备项目预算偏差说明。</textarea></label><button class="btn primary" id="op-receive">接收并生成 OA 播报</button></div>`);
        document.getElementById('op-receive').onclick=()=>{
          const m={id:'MAIL-'+Date.now().toString(36).toUpperCase(),from:document.getElementById('op-sender').value.trim(),title:document.getElementById('op-subject').value.trim(),body:document.getElementById('op-mailtext').value.trim()};
          if(!m.from||!m.title||!m.body)return App.toast('请填写部门、主题与正文');state.messages.unshift(m);state.messages=state.messages.slice(0,30);broadcast(m);state.broadcasts=state.broadcasts.slice(0,40);selectedMail=m.id;persist();App.close();refresh();App.toast('已收到演示邮件并生成 OA 播报');
        };
      }
      if(a.startsWith('mail:')){selectedMail=[...state.messages,baseMail][indexOf(a)].id;refresh();}
      if(a==='broadcast'){broadcast([...state.messages,baseMail].find(m=>m.id===selectedMail)||baseMail);persist();refresh();App.toast('已生成 OA 播报');}
    });
    if(tab==='compose')for(const k of Object.keys(letter)){const el=root.querySelector('#op-letter-'+k);if(el)el.oninput=()=>{letter[k]=el.value;};}
    if(tab==='attachment'){
      root.querySelector('#op-file').onchange=async ev=>{
        const file=ev.target.files[0];if(!file)return;
        const pending={name:file.name,text:'',fields:emptyFields(),stage:'ready',note:'正在本地读取附件…'};
        attachment=pending;refresh();
        try { const text=await readAttachment(file);if(attachment!==pending)return;attachment.text=text.trim();attachment.note=attachment.text?'请校对提取文本后生成字段。':'没有可读取的文本层，请粘贴校对后的原文。'; }
        catch(err){if(attachment!==pending)return;attachment.note=err.message.includes('请')?err.message:'本地读取失败，请粘贴校对后的原文。';}
        if(root.isConnected)refresh();
      };
      root.querySelector('#op-raw').oninput=ev=>{
        attachment.text=ev.target.value;
        if(attachment.stage!=='ready'){
          attachment.stage='ready';attachment.fields=emptyFields();
          root.querySelectorAll('.op-box')[1].innerHTML='<div class="op-head"><h2>OA 表单复核</h2></div>'+fieldEditor();
        }
      };
      for(const [k] of fields){const el=root.querySelector('#op-f-'+k);el.oninput=()=>{attachment.fields[k]=el.value;};}
    }
  };
})();
