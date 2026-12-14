(() => {
    'use strict';
    const profiles = {
        bp: { name: '项目BP', icon: 'lightbulb', dims: [
            ['产品与痛点', '产品 方案 痛点 客户需求 平台 技术 服务 替代'], ['市场与客户', '市场 客户 用户 订单 复购 客群 渠道 付费'], ['商业模式', '商业模式 收入 收费 订阅 单价 定价 毛利 盈利 营收'],
            ['团队与壁垒', '团队 创始 专利 壁垒 核心成员 研发 优势'], ['融资与用途', '融资 募资 投资额 资金用途 估值 轮次 本轮 募集'], ['风险与验证', '风险 依赖 尚未 不确定 认证 待验证 竞争 流失']
        ], sample: '示例材料｜岸禾设备巡检项目 BP\n产品：为中小工厂提供设备巡检软件，解决纸质记录难追踪的问题。\n客户：当前有 8 家试点工厂，其中 3 家签订年度服务合同。\n收入模式：按产线收取年度订阅费，硬件接入另行报价。\n团队：两位创始成员分别负责工业软件研发与交付。\n本轮拟融资 600 万元，主要用于产品迭代和区域交付团队建设。\n风险：试点客户集中在同一地区，续费情况仍待验证。', publicDocument: {
            title: "台积公司 2024 年报 · 经营披露摘要", publisher: "台积公司 2024 年报",
            url: "https://investor.tsmc.com/static/annualReports/2024/chinese/index.html",
            paragraphs: ["商业模式：台积公司为客户设计的芯片提供制造服务。", "市场与客户：2024 年公司服务了 522 个客户，以 288 种制程生产 11,878 种产品。", "经营表现：2024 年合并营收同比增长 33.9%，毛利率为 56.1%。"]
        } },
        plan: { name: '项目计划书', icon: 'list-check', dims: [
            ['目标与范围', '目标 范围 建设 交付内容 覆盖 立项'], ['实施路径', '实施 阶段 部署 试点 联调 上线 方案'],
            ['进度与里程碑', '进度 里程碑 月 季度 周 截止 工期 交付日期'], ['预算与资源', '预算 万元 资源 人员 人月 配置 成本'],
            ['责任与验收', '负责 责任 验收 指标 通过率 达标 牵头'], ['依赖与风险', '依赖 风险 延期 前置 预案 应对 约束']
        ], sample: '示例材料｜园区能耗监测试点计划书\n目标：首期覆盖园区 3 栋办公楼，交付分项能耗看板。\n实施分为设备盘点、采集联调和试运行三个阶段。\n里程碑：3 月完成设备清单，5 月完成试运行。\n项目预算为 80 万元，配置实施工程师 2 人。\n验收由运营部牵头，连续 14 天数据完整率达到 98% 后签收。\n风险：旧表计协议不一致，需提前确认转换设备。', publicDocument: {
            title: "台积公司亚利桑那建厂计划 · 2024 年 4 月公告摘要", publisher: "台积公司建厂公告（2024-04-08）",
            url: "https://pr.tsmc.com/chinese/news/3122",
            paragraphs: ["项目范围：公司在 2024 年 4 月公告中提出在美国凤凰城增设第三座先进晶圆厂。", "计划投资：当时披露的三厂合计资本支出规划超过 650 亿美元。", "计划进度：按当时公告，第二座厂预计在 2028 年开始生产，第三座厂预计在 2020 年代末生产 2 纳米或更先进工艺的芯片。"]
        } },
        industryReport: { name: '行业研报', icon: 'chart-line', dims: [
            ['行业范围与产业链', '行业定义 行业范围 统计口径 产业链 上游 中游 下游 核心环节 应用领域'],
            ['市场规模与增长', '市场规模 市场容量 销售规模 市场空间 同比增长 复合增速 增长率 渗透率 CAGR'],
            ['供需与景气度', '供需 供给 需求 产能利用率 库存周转 新增订单 出货量 价格走势 供需缺口 景气指数'],
            ['竞争格局与标的', '竞争格局 市场份额 市占率 集中度 代表企业 龙头企业 比较标的 行业壁垒 CR3 CR5'],
            ['驱动因素与投资逻辑', '驱动因素 增长驱动 投资逻辑 催化因素 设备更新 技术迭代 政策支持 投资主线 估值修复'],
            ['风险与关键假设', '风险提示 下行风险 关键假设 敏感性 不及预期 预测前提 需求放缓 价格下跌 压力情景']
        ], sample: '示例材料｜工业机器视觉行业研报（模拟测算）\n行业范围限定为国内工业质检用机器视觉系统，产业链上游为光源、镜头和传感器，中游为系统集成，下游为工厂质检。\n按同一统计口径测算，2025 年市场规模为 100 亿元，2026 年预计为 112 亿元，对应同比增长 12%。\n供需跟踪显示，样本企业三季度新增订单环比增长 8%，产能利用率由 70% 升至 74%。\n竞争格局方面，样本市场前三家企业合计市场份额为 42%；比较标的按视觉部件商与系统集成商分组。\n投资逻辑建立在存量产线设备更新和人工质检替代之上；设备补贴落地是观察订单转化的催化因素。\n风险提示：预测的关键假设为样本客户按期改造；若改造延后，压力情景下的 2026 年市场规模仅为 103 亿元。', publicDocument: {
            title: "全球电动汽车展望 2026 · 执行摘要摘编", publisher: "IEA《Global EV Outlook 2026》执行摘要",
            url: "https://www.iea.org/reports/global-ev-outlook-2026/executive-summary",
            paragraphs: ["市场规模与增长：2025 年全球电动乘用车销量超过 2,000 万辆，同比增长约 20%，占新车销量四分之一。", "供需：2025 年全球生产近 2,200 万辆电动乘用车，其中近四分之三在中国生产。", "竞争格局：中国车企在 2025 年供应了全球电动乘用车销量的 60%。"]
        } }
    };
    const el = id => document.getElementById(id);
    const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const maxChars = 400000;
    const key = 'ct-invest.reader.v1';
    const typePrefix = 'ct-invest.reader.type.v1.';
    const comparable = text => text.trim().normalize('NFKC').toLowerCase();
    const customId = name => 'custom-' + encodeURIComponent(comparable(name));
    function readCustomType(id) {
        try {
            const data = JSON.parse(localStorage.getItem(typePrefix + id));
            if (typeof data?.name !== 'string' || !data.name.trim() || customId(data.name) !== id) return null;
            if (!Array.isArray(data.dims) || !data.dims.length || !data.dims.every(row =>
                Array.isArray(row) && row.length === 2 && row.every(v => typeof v === 'string' && v.trim()))) return null;
            return {name:data.name, dims:data.dims, icon:'file-lines', custom:true};
        } catch { return null; }
    }
    try {
        for (let i=0; i<localStorage.length; i++) {
            const storageKey = localStorage.key(i);
            if (!storageKey?.startsWith(typePrefix)) continue;
            const id = storageKey.slice(typePrefix.length), profile = readCustomType(id);
            if (profile) profiles[id] = profile;
        }
    } catch {}
    // Archived results retain the type and dimensions used when they were generated.
    const archivedTypes = {industry: '行业分析（历史结果）', rdReport: '研发研报（历史结果）'};
    function resultTypeName(type, snapshot) {
        if (Object.hasOwn(profiles, type)) return profiles[type].name;
        if (Object.hasOwn(archivedTypes, type)) return archivedTypes[type];
        return typeof snapshot === 'string' && customId(snapshot) === type ? snapshot : '';
    }
    const reader = el('page-reader');
    let mode = 'bp', imported = null, result = null;
    try { const saved = JSON.parse(sessionStorage.getItem(key)); if (saved && resultTypeName(saved.mode,saved.typeName) && Array.isArray(saved.blocks) && Array.isArray(saved.groups)) result = saved; } catch {}
    const chip = (k,p) => '<button type="button" data-mode="'+esc(k)+'" aria-pressed="false"><i aria-hidden="true" class="fas fa-'+p.icon+'"></i>'+esc(p.name)+'</button>';
    reader.innerHTML = '<section class="rd-wrap research-workbench bg-white dark:bg-secondary-800 rounded-xl border border-secondary-100 dark:border-secondary-700 overflow-hidden mb-6"><header class="research-workbench-head px-5 py-4 border-b border-secondary-100 dark:border-secondary-700"><h2 class="research-workbench-title font-semibold dark:text-white">AI 伴读</h2><p class="research-workbench-description text-xs text-secondary-500 mt-1">按材料类型提取关键事实，逐条回到原文核对。</p></header><div class="p-5"><div class="rd-types" aria-label="材料类型">'+Object.entries(profiles).map(([k,p])=>chip(k,p)).join('')+'</div><div class="rd-layout"><section class="rd-card"><div class="rd-between"><h3>导入材料</h3><span class="flex items-center gap-3"><button type="button" class="rd-link" id="rdExample">使用示例</button><button type="button" class="rd-link" id="rdPublic">公开材料</button></span></div><label class="rd-upload"><i class="fas fa-file-arrow-up"></i><span><b>选择本地文件</b><small>PDF、Word、PowerPoint、TXT 或 Markdown · 最大 15 MB</small></span><input type="file" id="rdFile" accept=".pdf,.docx,.pptx,.txt,.md"></label><label class="rd-caption" for="rdText">材料正文</label><textarea id="rdText" maxlength="400000" placeholder="也可将材料正文粘贴到这里…"></textarea><div class="rd-between rd-foot"><span id="rdCount">0 字</span><button id="rdRun" class="rd-primary"><i class="fas fa-list-check"></i> 提取要点</button></div><p id="rdStatus" role="status"></p></section><aside class="rd-card rd-guide"><div class="rd-between"><h3>提取维度</h3><button type="button" class="rd-link" id="rdEditDims" aria-haspopup="dialog"><i class="fas fa-sliders" aria-hidden="true"></i> 编辑维度</button></div><ul id="rdDims"></ul><p><i class="fas fa-laptop"></i> 在本浏览器按中文维度词、标题上下文和句间相似度排序，每个维度最多保留 3 条原文。可读取 PDF 文字层、Office 正文和纯文本；扫描页需先做 OCR。</p></aside></div></div></section>';
    const setStatus = msg => { el('rdStatus').textContent = msg; };
    function setMode(k) {
        mode = k;
        reader.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode === k)));
        el('rdExample').hidden = !profiles[k].sample;
        el('rdPublic').hidden = !profiles[k].publicDocument;
        displayDimensions();
        if ((imported?.publicMode || imported?.sampleMode) && (imported.publicMode || imported.sampleMode) !== k) { el('rdText').value = ''; imported = null; }
        count(); setStatus('');
    }
    function count() { el('rdCount').textContent = el('rdText').value.length.toLocaleString('zh-CN')+' 字'; }
    const typeBar = reader.querySelector('.rd-types');
    typeBar.addEventListener('click', e=>{const b=e.target.closest('button[data-mode]'); if (b) setMode(b.dataset.mode);});
    function createCustomProfile(name, dims) {
        name = name.trim();
        if (!name) throw Error('请填写文件类型名称。');
        const id = customId(name);
        if (Object.values(profiles).some(p=>comparable(p.name) === comparable(name)) || readCustomType(id)) {
            throw Error('文件类型名称已存在，请换一个名称。');
        }
        try { localStorage.setItem(typePrefix+id,JSON.stringify({name,dims})); }
        catch { throw Error('当前浏览器无法保存文件类型，请检查浏览器存储后重试。'); }
        profiles[id] = {name, dims, icon:'file-lines', custom:true};
        typeBar.insertAdjacentHTML('beforeend',chip(id,profiles[id]));
        setMode(id);
        setStatus('已保存并选用「'+name+'」。');
    }
    function sourceLink(doc) {
        const a=document.createElement('a');
        a.href=doc.url; a.textContent=doc.publisher+' · 查看原文'; a.className='rd-link';
        a.target='_blank'; a.rel='noopener noreferrer'; return a;
    }
    el('rdExample').onclick = () => {
        const text=profiles[mode].sample;
        imported={sampleMode:mode,title:text.split('\n')[0]};
        el('rdText').value=text;count();setStatus('已载入示例材料，可编辑后提取。');
    };
    el('rdPublic').onclick = () => {
        const doc=profiles[mode].publicDocument;
        imported={publicMode:mode,title:doc.title};
        el('rdText').value=[doc.title,...doc.paragraphs].join('\n');
        count(); setStatus('材料为公开披露的中文摘要。');
        el('rdStatus').append(' ',sourceLink(doc));
    };
    el('rdText').addEventListener('input',()=>{imported=null; count(); setStatus('');});
    function chunks(text, where='') {
        return text.replace(/\r\n?/g,'\n').split(/\n+/).map(s=>s.trim()).filter(Boolean).map((s,i)=>({text:s,loc:where || '第 '+(i+1)+' 段'}));
    }
    function xmlParagraphs(bytes) {
        const doc = new DOMParser().parseFromString(new TextDecoder().decode(bytes),'application/xml');
        if (doc.querySelector('parsererror')) throw Error('文档结构无法解析，请重新另存为标准 Office 文件。');
        return [...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).filter(s=>s.trim());
    }
    // PDF.js requests only the Adobe CMaps actually used by the document.
    let cmapArchive;
    class PackedCMapReader {
        async fetch({name}) {
            if (!cmapArchive) {
                cmapArchive = fetch(new URL('assets/pdf-cmaps.zip', document.baseURI))
                    .then(response => {
                        if (!response.ok) throw Error('中文字体映射资源加载失败。');
                        return response.arrayBuffer();
                    })
                    .then(buffer => new Uint8Array(buffer))
                    .catch(error => { cmapArchive = null; throw error; });
            }
            const member = name + '.bcmap';
            const maps = fflate.unzipSync(await cmapArchive, {filter: entry => entry.name === member});
            if (!maps[member]) throw Error('缺少 PDF 字体映射。');
            return {cMapData: maps[member], isCompressed: true};
        }
    }
    function officeParts(zip, wanted, maxSize) {
        let size = 0;
        return fflate.unzipSync(zip, {filter: entry => {
            if (!wanted.has(entry.name)) return false;
            size += entry.originalSize;
            if (size > maxSize) throw Error('文档正文过大，请分段导入。');
            return true;
        }});
    }
    function presentationSlides(zip) {
        const main = 'ppt/presentation.xml';
        const rels = 'ppt/_rels/presentation.xml.rels';
        const parts = officeParts(zip, new Set([main, rels]), 4 * 1024 * 1024);
        function parsePart(name) {
            if (!parts[name]) throw Error('缺少PPTX的页面索引。');
            const xml = new DOMParser().parseFromString(new TextDecoder().decode(parts[name]), 'application/xml');
            if (xml.querySelector('parsererror')) throw Error('PPTX的页面索引无法解析。');
            return xml;
        }
        const byId = new Map();
        const packageBase = new URL('https://package.invalid/' + main);
        for (const relation of parsePart(rels).getElementsByTagNameNS('*','Relationship')) {
            if (relation.getAttribute('TargetMode') === 'External' || !relation.getAttribute('Type')?.endsWith('/slide')) continue;
            const target = new URL(relation.getAttribute('Target'), packageBase);
            if (target.origin === packageBase.origin) byId.set(relation.getAttribute('Id'), decodeURIComponent(target.pathname.slice(1)));
        }
        const list = parsePart(main).getElementsByTagNameNS('*','sldIdLst')[0];
        if (!list) throw Error('未找到PPTX的幻灯片。');
        return [...list.children].filter(slide => slide.localName === 'sldId').map(slide => {
            // The namespaced r:id points to the slide part. Its numeric id is independent.
            const id = [...slide.attributes].find(attr => attr.localName === 'id' && attr.namespaceURI)?.value;
            const path = byId.get(id);
            if (!path) throw Error('幻灯片关联文件缺失。');
            return path;
        });
    }
    async function readDocumentBlocks(file, onProgress = () => {}) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (file.size > 15*1024*1024) throw Error('文件超过 15 MB，请分段导入。');
        if (['txt','md'].includes(ext)) return chunks(await file.text());
        if (['docx','pptx'].includes(ext)) {
            const zip = new Uint8Array(await file.arrayBuffer());
            const keys = ext === 'docx' ? ['word/document.xml'] : presentationSlides(zip);
            const files = officeParts(zip, new Set(keys), 24 * 1024 * 1024);
            if (keys.some(k => !files[k])) throw Error('未找到文档正文。');
            return keys.flatMap((k,i)=>xmlParagraphs(files[k]).map((text,j)=>({text,loc:ext==='docx'?'第 '+(j+1)+' 段':'幻灯片 '+(i+1)})));
        }
        if (ext === 'pdf') {
            const pdfjs = await import('./assets/pdf.min.mjs');
            pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdf.worker.min.mjs',document.baseURI).href;
            const pdf = await pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,useWorkerFetch:false,CMapReaderFactory:PackedCMapReader,cMapPacked:true}).promise;
            const blocks=[];
            let size=0;
            try {
                for (let i=1;i<=pdf.numPages;i++) {
                    onProgress('正在读取 PDF · 第 '+i+' / '+pdf.numPages+' 页');
                    const page=await pdf.getPage(i); const content=await page.getTextContent();
                    const lines=content.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1');
                    size+=lines.length; if (size>maxChars) throw Error('正文超过 40 万字，请按章节拆分导入。');
                    blocks.push(...chunks(lines,'第 '+i+' 页')); page.cleanup();
                }
                return blocks;
            } finally { await pdf.destroy(); }
        }
        throw Error('请选择 PDF、DOCX、PPTX、TXT 或 MD 格式。');
    }
    window.readInvestmentDocument = async function (file, onProgress) {
        const blocks = await readDocumentBlocks(file, onProgress);
        if (!blocks.some(block => block.text.trim())) throw Error('未读到文字。扫描件请先做 OCR。');
        const length = blocks.reduce((sum, block) => sum + block.text.length, blocks.length - 1);
        if (length > maxChars) throw Error('正文超过 40 万字，请按章节拆分导入。');
        return blocks;
    };
    el('rdFile').onchange = async e => {
        const file=e.target.files[0]; if (!file) return;
        const locks=[el('rdRun'),el('rdExample'),el('rdPublic'),el('rdText'),el('rdFile'),...typeBar.querySelectorAll('button')];locks.forEach(n=>n.disabled=true);
        setStatus('正在读取 '+file.name);
        try {
            const blocks=await window.readInvestmentDocument(file,setStatus), text=blocks.map(b=>b.text).join('\n');
            imported={title:file.name,blocks};el('rdText').value=text;count();setStatus('已读取 '+file.name+'，可核对正文后提取。');
        } catch(err) {
            setStatus(err.name==='PasswordException'?'PDF 受密码保护，请导入解锁副本。': '导入失败。'+(err.message||'请检查文件或粘贴正文。'));
        } finally {locks.forEach(n=>n.disabled=false); e.target.value='';}
    };
    const phraseHints = {
        '产品与痛点': '解决 替代人工 效率低 重复录入 软件 设备巡检 SaaS',
        '市场与客户': '签约 客单价 续约 试点工厂 采购方 留存率 付费率',
        '商业模式': '授权费 订阅费 年费 分成 按年 按次 佣金 回款 服务费 收入构成',
        '团队与壁垒': '联合创办 发明人 自研 技术负责人 核心人员 知识产权 技术积累',
        '融资与用途': '天使轮 投前估值 投后估值 资金将用于 资金主要用于 拟募 股权融资',
        '风险与验证': '过于集中 续费情况 仍待 尚待 单一来源 不及预期 尚无',
        '目标与范围': '一期 首期 涵盖 建成 项目边界 建设内容',
        '实施路径': '分批 分步 迁移 改造 试运行 试点推广 部署顺序',
        '进度与里程碑': '排期 交付时间 完工 开工 竣工 试运行时间 完成时间',
        '预算与资源': '经费 报价 拨款 工程师 编制 费用 人力 投入',
        '责任与验收': '签收 移交 评审 签字 检测标准 完整率 达到标准',
        '依赖与风险': '前提 兼容性 未到位 待审批 可能影响 阻塞 如期',
        '行业范围与产业链': '价值链 原材料 零部件 供应商 下游应用 行业分类 研究范围 业务边界',
        '市场规模与增长': '年均复合增长 同比增速 市场总额 销售额 潜在市场 总规模 量价拆分',
        '供需与景气度': '开工率 排产 去库存 补库存 在手订单 订单能见度 库存天数 供不应求 产销率',
        '竞争格局与标的': '主要厂商 行业龙头 头部厂商 头部企业 进入壁垒 可比公司 竞争优势 份额排名',
        '驱动因素与投资逻辑': '催化剂 需求驱动 增长动能 国产替代 技术升级 商业化拐点 投资机会 估值中枢',
        '风险与关键假设': '风险因素 假设条件 情景分析 预测假设 原材料涨价 测算假定 风险敞口 下行情景'
    };
    const configKey = 'ct-invest.reader.dimensions.v1.';
    const activeDimensions = new Map();
    function keywordList(text) {
        const seen = new Set();
        return text.trim().split(/[\s,，、;；]+/u).filter(term=>{
            const key = comparable(term);
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }
    function defaultsFor(profile) {
        if (profiles[profile].custom) return profiles[profile].dims;
        return profiles[profile].dims.map(([label,terms])=>{
            const vocabulary = keywordList(terms+' '+phraseHints[label]).filter(term=>term.length>=2);
            return [label,vocabulary.join(' ')];
        });
    }
    function currentDimensions() {
        if (!activeDimensions.has(mode)) {
            let dims = defaultsFor(mode);
            try {
                const saved = JSON.parse(localStorage.getItem(configKey+mode));
                if (Array.isArray(saved) && saved.length && saved.every(row=>Array.isArray(row) && row.length===2 &&
                    row.every(v=>typeof v==='string' && v.trim()) && keywordList(row[1]).length) &&
                    new Set(saved.map(([label])=>comparable(label))).size===saved.length) dims=saved;
            } catch {}
            activeDimensions.set(mode,dims);
        }
        return activeDimensions.get(mode);
    }
    function displayDimensions() {
        el('rdDims').replaceChildren(...currentDimensions().map(([name])=>{
            const li=document.createElement('li');
            li.textContent=name;
            return li;
        }));
    }
    const createTypeButton=document.createElement('button');
    createTypeButton.id='rdCustomType';
    createTypeButton.type='button';
    createTypeButton.setAttribute('aria-haspopup','dialog');
    createTypeButton.setAttribute('aria-controls','rdDimensionDialog');
    createTypeButton.innerHTML='<span aria-hidden="true">＋</span> 自定义';
    reader.querySelector('[data-mode="industryReport"]').after(createTypeButton);

    const dialog=document.createElement('dialog');
    dialog.id='rdDimensionDialog';
    dialog.setAttribute('aria-labelledby','rdDimTitle');
    dialog.setAttribute('aria-describedby','rdDimHelp');
    dialog.innerHTML=[
        '<form novalidate><header class="rd-dim-header"><h2 id="rdDimTitle"></h2><p id="rdDimHelp"></p></header>',
        '<div class="rd-dim-scroll"><label class="rd-type-field" id="rdTypeField" hidden>文件类型名称',
        '<input id="rdTypeName" type="text" autocomplete="off" placeholder="如：投后访谈纪要"></label>',
        '<h3 class="rd-dim-section" id="rdTypeDimensions" hidden>提取维度</h3><div id="rdDimRows"></div>',
        '<button class="rd-link rd-dim-add" type="button" id="rdDimAdd">＋ 新增维度</button></div>',
        '<footer class="rd-dim-footer"><p id="rdDimError" role="alert"></p><div class="rd-dim-actions">',
        '<button class="rd-link" type="button" id="rdDimReset">恢复默认</button>',
        '<div><button class="rd-secondary" type="button" id="rdDimCancel">取消</button>',
        '<button class="rd-primary" type="submit" id="rdDimSave">保存设置</button></div></div></footer></form>'
    ].join('');
    reader.append(dialog);
    const rows=el('rdDimRows'), typeName=el('rdTypeName');
    let creatingType=false;
    function optionalKeywords() { return creatingType || profiles[mode].custom===true; }
    function createRow([name,terms]) {
        const row=document.createElement('div');
        row.className='rd-dim-row';
        row.innerHTML='<label>维度名称<input class="rd-dim-name" placeholder="如：客户留存"></label>'+
            '<label>提取关键词'+(optionalKeywords()?'（选填）':'')+'<textarea class="rd-dim-terms" rows="2" placeholder="如：续约率 复购率 客户流失"></textarea></label>'+
            '<button type="button" class="rd-dim-remove">删除</button>';
        row.querySelector('input').value=name;
        row.querySelector('textarea').value=terms;
        return row;
    }
    function populateEditor(dims) {
        rows.replaceChildren(...dims.map(createRow));
        el('rdDimError').textContent='';
    }
    function openDimensionEditor(create) {
        creatingType=create;
        typeName.value='';
        typeName.removeAttribute('aria-invalid');
        el('rdTypeField').hidden=el('rdTypeDimensions').hidden=!create;
        el('rdDimReset').hidden=create;
        el('rdDimTitle').textContent=create?'自定义文件类型':profiles[mode].name+' · 提取维度';
        el('rdDimHelp').textContent=optionalKeywords()?'设置要从材料中提取的维度，关键词留空时按维度名称匹配。':'维度名称和关键词用于匹配原文。多个关键词可用空格或逗号分隔。';
        el('rdDimSave').textContent=create?'保存类型':'保存设置';
        populateEditor(create?[['','']]:currentDimensions());
        dialog.showModal();
        dialog.querySelector('.rd-dim-scroll').scrollTop=0;
        (create?typeName:rows.querySelector('input'))?.focus({preventScroll:true});
    }
    createTypeButton.onclick=()=>openDimensionEditor(true);
    el('rdEditDims').onclick=()=>openDimensionEditor(false);
    el('rdDimAdd').onclick=()=>{
        const row=createRow(['','']);
        rows.append(row);
        row.querySelector('input').focus();
        el('rdDimError').textContent='';
    };
    el('rdDimReset').onclick=()=>populateEditor(defaultsFor(mode));
    el('rdDimCancel').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',event=>{
        if(event.key==='Escape')event.stopPropagation();
    });
    rows.onclick=event=>{
        const button=event.target.closest('.rd-dim-remove');
        if(!button) return;
        const row=button.closest('.rd-dim-row');
        const adjacent=row.nextElementSibling||row.previousElementSibling;
        row.remove();
        (adjacent?.querySelector('input')||el('rdDimAdd')).focus();
        el('rdDimError').textContent='';
    };
    dialog.addEventListener('input',event=>{
        event.target.removeAttribute('aria-invalid');
        el('rdDimError').textContent='';
    });
    function invalid(field,message) {
        el('rdDimError').textContent=message;
        field.setAttribute('aria-invalid','true');
        field.setAttribute('aria-describedby','rdDimError');
        field.focus();
    }
    dialog.querySelector('form').onsubmit=event=>{
        event.preventDefault();
        const type=typeName.value.trim();
        if(creatingType && !type) return invalid(typeName,'请填写文件类型名称。');
        if(!rows.children.length) {
            el('rdDimError').textContent='请至少保留一个提取维度。';
            el('rdDimAdd').focus();
            return;
        }
        const dims=[], names=new Set();
        for(const row of rows.children) {
            const nameField=row.querySelector('input'), termsField=row.querySelector('textarea');
            const name=nameField.value.trim();
            if(!name) return invalid(nameField,'请填写维度名称。');
            if(names.has(comparable(name))) return invalid(nameField,'维度名称重复，请修改后保存。');
            const words=keywordList(termsField.value.trim() || (optionalKeywords()?name:''));
            if(!words.length) return invalid(termsField,'请至少填写一个提取关键词。');
            names.add(comparable(name));
            dims.push([name,words.join(' ')]);
        }
        if(creatingType) {
            try { createCustomProfile(type,dims); }
            catch(error) {
                const message=error.message||'文件类型保存失败，请重试。';
                if (/名称|重名|重复|已存在/.test(message)) return invalid(typeName,message);
                el('rdDimError').textContent=message;
                return;
            }
            dialog.close();
            reader.querySelector('[data-mode][aria-pressed="true"]')?.focus({preventScroll:true});
            return;
        }
        let message=profiles[mode].name+'的提取维度已保存。';
        try { localStorage.setItem(configKey+mode,JSON.stringify(dims)); }
        catch { message='当前浏览器无法保存设置，维度已在本次页面中生效。'; }
        activeDimensions.set(mode,dims);
        displayDimensions();
        dialog.close();
        setStatus(message);
    };
    window.addEventListener('storage',event=>{
        if (event.key === null || event.key.startsWith(typePrefix)) {
            const ids = event.key ? [event.key.slice(typePrefix.length)] : Object.keys(profiles).filter(id=>profiles[id].custom);
            for (const id of ids) {
                const profile = readCustomType(id);
                const tab = [...typeBar.querySelectorAll('[data-mode]')].find(b=>b.dataset.mode===id);
                activeDimensions.delete(id);
                if (profile) {
                    profiles[id] = profile;
                    if (!tab) typeBar.insertAdjacentHTML('beforeend',chip(id,profile));
                } else if (profiles[id]?.custom) {
                    delete profiles[id];
                    tab?.remove();
                    if (mode === id) {
                        if (dialog.open) dialog.close();
                        setMode('bp');
                    }
                }
            }
            if (event.key !== null) return;
        }
        if(event.key!==null && !event.key.startsWith(configKey)) return;
        if(event.key===null) activeDimensions.clear();
        else activeDimensions.delete(event.key.slice(configKey.length));
        displayDimensions();
    });
    const factual = /(?:提供|解决|实现|采用|开发|覆盖|完成|签订|签约|获得|上升|下降|提高|增长|下滑|减少|预计|计划|将于|用于|通过|负责|试点|分为|包括|带动|主要|依赖|可能|影响|具有|集中在|需[要先]|尚[无待存]|不足|受限|未|仍|占|为|约|按|已|由|达|较)/;
    const quantity = /(?:\d[\d,.]*(?:\.\d+)?\s*(?:[%％]|亿元|万元|元|家|人|套|吨|天|周|个月|月|年|个|倍|条|栋|份)|百分之[零〇一二两三四五六七八九十百千万]+)/;
    const calendar = /(?:(?:\d{2,4}\s*年\s*)?(?:\d{1,2}|[一二三四五六七八九十]+)\s*(?:月|周)|[上下一二三四]季度|[上下]半年|第[一二三四\d]+季度)/;
    const timing = /完成|通过|开工|完工|竣工|验收|上线|交付|启动|投产|收尾|试运行|截止/;
    const carry = /^(?:[“「（(]?)(?:其中|该项|该项目|该指标|对此|上述|这项|因此|由此|分别为|较上期|同比|环比)/;
    function sectionHeading(text) {
        if (text.length > 52 || /[。！？!?；;]/.test(text)) return false;
        if (/[:：]$/.test(text) || /^#{1,6}\s/.test(text)) return true;
        if (/[,，：:]/.test(text) || factual.test(text) || quantity.test(text)) return false;
        return text.length <= 28;
    }
    function sentenceEvidence(text) {
        return factual.test(text) || quantity.test(text) || /[:：].{6,}/.test(text);
    }
    // Return exact slices of the source, bounding oversized OCR lines before scoring.
    function sourceSentences(text) {
        const units = [];
        const pattern = /[^。！？!?；;\n]+[。！？!?；;]*[”’」』]?/g;
        for (const match of text.matchAll(pattern)) {
            let start = match.index, end = start + match[0].length;
            while (end - start > 460) {
                const area = text.slice(start + 250, start + 460);
                const delimiter = area.search(/[，、：,:\s](?!\d)/);
                let cut = start + (delimiter < 0 ? 360 : 251 + delimiter);
                // Keep complete financial amounts, dates and identifiers together.
                while (cut < end && /[A-Za-z0-9.,%％]/.test(text[cut - 1]) && /[A-Za-z0-9.,%％]/.test(text[cut])) cut++;
                units.push({start, end:cut});
                start = cut;
            }
            if (start < end) units.push({start, end});
        }
        return units;
    }
    function matchFeatures(text, dimension) {
        const found = new Set(text.toLowerCase().match(dimension.pattern) || []);
        if (dimension.matchMilestones && calendar.test(text) && timing.test(text)) found.add('时间与节点');
        return [...found];
    }
    function bigrams(text) {
        const result = new Set();
        for (const [word] of text.toLowerCase().matchAll(/[\u3400-\u9fff]+|[a-z][a-z0-9]+|\d+(?:[.,]\d+)*%?/g)) {
            if (/^[\u3400-\u9fff]/.test(word)) {
                for (let i=0; i+1<word.length && result.size<100; i++) result.add(word.slice(i,i+2));
            } else result.add(word);
            if (result.size>=100) break;
        }
        return result;
    }
    // Weighted overlap for a sparse, bounded sentence graph. IDF dampens shared boilerplate.
    function rankGraph(pool) {
        if (pool.length < 2) return;
        const counts = new Map();
        for (const c of pool) {
            c.tokens = bigrams(c.item.text);
            for (const token of c.tokens) counts.set(token, (counts.get(token)||0)+1);
        }
        const weights = new Map([...counts].map(([t,n])=>[t, Math.pow(1+Math.log((pool.length+1)/(n+1)),2)]));
        const norms = pool.map(c=>Math.sqrt([...c.tokens].reduce((sum,t)=>sum+weights.get(t),0))||1);
        const edges = pool.map(()=>[]), totals = pool.map(()=>0);
        for (let i=0; i<pool.length; i++) {
            for (let j=0; j<i; j++) {
                let dot = 0;
                const [small,large] = pool[i].tokens.size < pool[j].tokens.size ? [pool[i].tokens,pool[j].tokens] : [pool[j].tokens,pool[i].tokens];
                for (const token of small) if (large.has(token)) dot+=weights.get(token);
                const weight = dot / (norms[i]*norms[j]);
                if (weight < 0.10) continue;
                edges[i].push([j,weight]); edges[j].push([i,weight]);
                totals[i]+=weight; totals[j]+=weight;
            }
        }
        let rank = pool.map(()=>1);
        for (let turn=0; turn<8; turn++) {
            const spill = rank.reduce((sum,val,i)=>sum+(totals[i]?0:val),0)/rank.length;
            rank = edges.map(links=>0.15+0.85*(spill+links.reduce((sum,[j,w])=>sum+rank[j]*w/totals[j],0)));
        }
        pool.forEach((c,i)=>{ c.score *= 1+0.16*Math.min(1.8,rank[i]); });
    }
    function duplicate(candidate, prior) {
        const a = candidate.item, b = prior.item;
        if (a.text === b.text || (a.pos === b.pos && (a.text.includes(b.text) || b.text.includes(a.text)))) return true;
        const nums = s => (s.match(/\d+(?:[.,]\d+)*%?/g)||[]).join('/');
        if (nums(a.text)!==nums(b.text)) return false;
        const ta = candidate.tokens ||= bigrams(a.text), tb = prior.tokens ||= bigrams(b.text);
        if (!ta.size || !tb.size) return false;
        let shared = 0;
        for (const t of ta) if (tb.has(t)) shared++;
        return shared/(ta.size + tb.size - shared) >= 0.72;
    }
    function extract(blocks,dims) {
        const dimensions = dims.map(([label,terms])=>{
            const vocabulary = [...new Set([label.toLowerCase(), ...terms.toLowerCase().split(/\s+/)])]
                .filter(Boolean).sort((a,b)=>b.length-a.length);
            const literals = vocabulary.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
            return {label, pattern:new RegExp(literals.join('|'),'g'), matchMilestones:vocabulary.includes('里程碑'),
                freq:new Map(), candidates:[]};
        });
        let section = null, ordinal = 0, count = 0;
        blocks.forEach((block,pos)=>{
            let previous = null;
            for (const unit of sourceSentences(block.text)) {
                const text = block.text.slice(unit.start,unit.end).trim();
                if (text.length <= 70 && !/[。！？!?；;：:，,]/.test(text) && (/(?:项目\s*BP|计划书|商业计划书|行业观察|年度报告|行业简报|研究报告|分析报告|目录)$/i.test(text))) {
                    section = null; previous = null; continue;
                }
                if (sectionHeading(text)) {
                    section = {label:text.replace(/^#+\s*/,''), hits:dimensions.map(d=>matchFeatures(text,d)), until:ordinal+4};
                    previous = null;
                    continue;
                }
                ordinal++;
                // A complete sentence can describe a custom topic without using finance-specific verbs.
                const completeStatement = /[。！？!?；;][”’」』]?$|[:：]\s*\S/.test(text);
                if (text.length < 5 || (!sentenceEvidence(text) && !completeStatement)) { previous=null; continue; }
                const current = {pos, start:unit.start, end:unit.end, text};
                let item = current;
                if (previous && carry.test(text) && current.end-previous.start <= 260) {
                    item = {...current, start:previous.start, paired:true, text:block.text.slice(previous.start,current.end).trim()};
                }
                previous = current;
                const matches = dimensions.map(d=>matchFeatures(item.text,d));
                const hasOwn = matches.some(terms=>terms.length);
                count++;
                dimensions.forEach((dimension,i)=>{
                    const direct = matches[i];
                    const contextual = section && ordinal<=section.until && section.hits[i].length && (!hasOwn||direct.length) ? section : null;
                    if (!direct.length && !contextual) return;
                    for (const t of direct) dimension.freq.set(t,(dimension.freq.get(t)||0)+1);
                    dimension.candidates.push({item, direct, context:contextual?.label||'', order:ordinal});
                });
            }
        });
        const pools = dimensions.map(d=>{
            for (const c of d.candidates) {
                const hits = c.direct.map(term=>(1+Math.log((count+1)/((d.freq.get(term)||0)+1))*0.45) * (term.length>=3 ? 1.25 : 1));
                c.score = hits.reduce((a,b)=>a+b,0) + (c.context ? 1.6 : 0);
                if (c.context && c.direct.length) c.score *= 1.35;
                if (c.item.paired) c.score *= 1.20;
                c.score *= 1+(quantity.test(c.item.text)?0.20:0)+(factual.test(c.item.text)?0.12:0);
                if(c.item.text.length>240) c.score *= 0.82;
            }
            const candidates = d.candidates.sort((a,b)=>b.score-a.score || a.order-b.order);
            // Keep repeated boilerplate from consuming the bounded graph pool.
            const pool=[], seen=new Set();
            for(const c of candidates) {
                const fingerprint=c.item.text.toLowerCase().replace(/[\s。！？!?；;，,、]/g,'');
                if(seen.has(fingerprint)) continue;
                seen.add(fingerprint); pool.push(c);
                if(pool.length===40) break;
            }
            rankGraph(pool);
            return pool.sort((a,b)=>b.score-a.score || a.order-b.order);
        });
        const chosen=dimensions.map(()=>[]), used=[];
        // Assign high-confidence matches first. Seek evidence for every dimension before adding second or third quotes.
        for(let turn=0;turn<3;turn++) {
            const eligible=pools.map((pool,i)=>({i,pool})).filter(({i})=>chosen[i].length===turn);
            while(eligible.length) {
                const options=eligible.map(({i,pool},slot)=>({i,slot,c:pool.find(c=>!used.some(prior=>duplicate(c,prior)))})).filter(o=>o.c);
                if(!options.length) break;
                options.sort((a,b)=>b.c.score-a.c.score || a.c.order-b.c.order || a.i-b.i);
                const {i,slot,c}=options[0];
                eligible.splice(slot,1);
                chosen[i].push(c); used.push(c);
            }
        }
        return dimensions.map((d,i)=>({label:d.label,items:chosen[i].sort((a,b)=>a.order-b.order).map(c=>({
            text:c.item.text,pos:c.item.pos,
            basis:[c.direct.length?'原文线索「'+c.direct.slice(0,3).join('、')+'」':'',c.context?'小节「'+c.context+'」':''].filter(Boolean).join(' · ')
        }))}));
    }
    el('rdRun').onclick = () => {
        const text=el('rdText').value.trim();
        if (!text) { setStatus('请先导入文件、粘贴正文或载入公开材料。'); el('rdText').focus();return; }
        const blocks=imported?.blocks||chunks(text);
        result={mode,typeName:profiles[mode].name,sampleMode:imported?.sampleMode,publicMode:imported?.publicMode,title:imported?.title||text.split('\n')[0].slice(0,60),blocks,groups:extract(blocks,currentDimensions())};
        try {sessionStorage.setItem(key,JSON.stringify(result));} catch {try{sessionStorage.removeItem(key);}catch{}}
        window.navigateApp('research/reader/result');
    };
    const detail=el('page-readerResult');
    window.renderReaderResult = function() {
        if(!result) return false;
        const matches=result.groups.filter(g=>g.items.length);
        detail.innerHTML='<section class="rd-wrap"><button class="rd-link" data-return><i class="fas fa-arrow-left"></i> 返回伴读</button><header class="rd-head rd-result-head"><div><p>'+esc(resultTypeName(result.mode,result.typeName))+' · 伴读结果</p><h2>'+esc(result.title)+'</h2><p>共 '+result.blocks.length+' 段原文，'+matches.length+' / '+result.groups.length+' 个维度找到相关内容。引文保留原文措辞与数字，点击来源可核对上下文。</p></div><button class="rd-secondary" data-export><i class="fas fa-download"></i> 导出要点</button></header><div class="rd-result-layout"><div class="rd-groups">'+result.groups.map(g=>'<article class="rd-card"><h3>'+esc(g.label)+'</h3>'+(g.items.length?g.items.map(s=>'<div class="rd-extract"><p>'+esc(s.text)+'</p>'+(s.basis?'<small>'+esc(s.basis)+'</small> ':'')+'<button class="rd-link" data-source="'+s.pos+'"><i class="fas fa-quote-left"></i> '+esc(result.blocks[s.pos].loc)+'</button></div>').join(''):'<p class="rd-missing">原文未检出相关表述</p>')+'</article>').join('')+'</div><aside class="rd-card rd-source"><h3>原文对照</h3><div id="rdSourceBody" tabindex="-1">'+result.blocks.map((b,i)=>'<p id="rd-source-'+i+'"><small>'+esc(b.loc)+'</small>'+esc(b.text)+'</p>').join('')+'</div></aside></div></section>';
        const doc=profiles[result.publicMode]?.publicDocument;
        if(doc) detail.querySelector('.rd-source h3').after(sourceLink(doc));
        return true;
    };
    detail.onclick = e => {
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-return')) window.navigateApp('research/reader');
        if(b.hasAttribute('data-source')) {
            detail.querySelector('.rd-highlight')?.classList.remove('rd-highlight');
            const target=el('rd-source-'+b.dataset.source);target.classList.add('rd-highlight');target.scrollIntoView({block:'nearest'});el('rdSourceBody').focus({preventScroll:true});
        }
        if(b.hasAttribute('data-export')) {
            const doc=profiles[result.publicMode]?.publicDocument;
            const text=[result.title,resultTypeName(result.mode,result.typeName),...(doc ? [doc.publisher,doc.url] : []),...result.groups.map(g=>'\n'+g.label+'\n'+(g.items.map(s=>'• '+s.text+' ['+result.blocks[s.pos].loc+']'+(s.basis?'（'+s.basis+'）':'')).join('\n')||'原文未检出相关表述'))].join('\n');
            const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');
            a.href=url;a.download='伴读要点-'+result.title.replace(/[\\/:*?"<>|]/g,'').slice(0,40)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
        }
    };
    if (result && Object.hasOwn(archivedTypes, result.mode)) {
        mode = 'industryReport';
    } else if (result && Object.hasOwn(profiles,result.mode)) {
        mode = result.mode;
        imported = {title:result.title,blocks:result.blocks,publicMode:result.publicMode,sampleMode:result.sampleMode};
        el('rdText').value = result.blocks.map(block => block.text).join('\n');
    }
    setMode(mode);
    if (imported?.publicMode) el('rdStatus').append(sourceLink(profiles[mode].publicDocument));
})();
