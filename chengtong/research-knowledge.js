/* Evidence available to the investment writing workspace. */
(() => {
    'use strict';
    const names = {
        all:'全部知识库', industry:'行业与宏观', finance:'公司与财务',
        policy:'政策与合规', risk:'投后与风控', internal:'内部项目资料'
    };
    function entry(id, libraryId, title, excerpt, source, tags, extra = {}) {
        return {id, libraryId, libraryName:names[libraryId], title, excerpt, source, tags, url:'', kind:'local', ...extra};
    }
    const methodology = '平台写作指引 · 分析方法';
    const records = [
        entry('industry-week','industry','行业周报如何跟踪供需与价格','记录本周事件、发布日期和影响对象；比较可比期间的供给、需求、库存与价格。把即将披露的数据以及验证判断的时间列入跟踪清单。',methodology,'行业周报 市场 产业链 周度 价格 周报 库存 供需'),
        entry('macro-surprise','industry','GDP、PMI 与社融的预期差','示例监控按各指标的统计期比较公布值与同期预期，以近五期预测误差的样本标准差衡量偏离。偏离绝对值严格超过一个标准差时触发。','智能监测 · 宏观指标计算口径','宏观 GDP PMI 社融 国内生产总值 预期差 标准差 货币供应'),
        entry('liquidity','industry','资金价格与人民币汇率如何区分','DR007 与七天逆回购参考利率之差反映短期资金价格偏离。离岸与在岸价差采用 USD/CNH 减 USD/CNY，每 0.0001 元记为 1 点。评估项目折算影响还要单独核对净外币敞口。','智能监测 · 资金汇率口径','宏观 DR007 汇率 人民币 资金 流动性 外汇 价差 美元'),
        entry('industry-ev','industry','新能源汽车与动力电池的行业跟踪','整车端可跟踪销量与车型结构，电池端可核对装车需求、材料成本及产能利用率。比较不同技术路线时，应分别记录样本、测试条件和商业化阶段。','平台投研方法卡 · 行业周报','行业研究 行业周报 新能源汽车 新能源 锂电池 固态电池 智能化 宁德时代 比亚迪 产业链'),
        entry('finance-statements','finance','财务点评与现金流核对','先对齐报告期、币种和合并范围，再分别比较收入及利润增速、毛利率与经营现金流。如果净利润增长而经营现金流回落，可进一步核查应收账款、库存及付款节奏。',methodology,'财务点评 财报 中报 财务数据 营收 利润 现金流 毛利率 ROE 财务分析'),
        entry('finance-dupont','finance','同行对标与杜邦 ROE 拆解','净利率为净利润除以营业收入，总资产周转率为营业收入除以平均总资产，权益乘数为平均总资产除以平均权益。三者相乘得到杜邦 ROE；期间和币种一致且双方注明来源时才能比较差额。','财报录入与杜邦分析 · 平台计算口径','同行对标 杜邦 ROE 净资产收益率 资产周转率 权益乘数 净利率 财务指标'),
        entry('company-deep','finance','公司深度研究的证据结构','从主营业务、客户结构和主要竞争者入手，逐项对应公司披露；财务分析列明收入、利润、现金流和估值假设。对核心投资判断同时保留支持证据、反例及复核日期。',methodology,'公司深度 财务研究 竞争格局 财务表现 估值 个股 盈利能力'),
        entry('ipo-method','policy','IPO 分析的材料范围','整理发行主体、拟上市市场和披露进度；核对报告期利润、现金流与可比企业估值，以公开问询和企业披露记录审核关注点。资料缺少时应列明待核内容。',methodology,'IPO分析 IPO 发行 上市路径 合规 信息披露 问询'),
        entry('fund-limit','policy','单一项目投资集中度的两个示例上限','在演示组合 A 的相同口径下，《项目投资实施细则》第五条设定上限 25%，《集团投资风险管理指引》第八条设定上限 20%。两者均按累计投资成本除以上期末基金净资产计算。','合规核查 · 内部与集团演示条款','合规 制度 风控 内部制度 集团 单一项目 集中度 上限 比例'),
        entry('post-review','risk','投后管理报告的复核顺序','先核对上一期计划与实际里程碑，再结合预算和经营数据解释偏差；为关键风险记录责任人、应对措施、复核日期及退出安排。',methodology,'投后管理报告 投后管理 项目进展 退出 风险 跟踪 里程碑 现金流'),
        entry('exit-register','risk','退出安排的核对事项','对账项目退出条件、提醒类型和日期，记录当前状态以及待完成的复核。对估值假设的调整需要说明数据来源和日期，便于交接。',methodology,'投后管理 评级 估值 退出提醒 风险'),
        entry('policy-recusal','policy','关联董事回避与股东会审议','涉及《公司法》第一百八十二至一百八十四条规定事项时，第一百八十五条要求排除关联董事的表决权；出席会议的无关联董事不足三人，事项须提交股东会。','国家市场监督管理总局 · 《中华人民共和国公司法》第一百八十五条','公司法 董事会 关联董事 回避表决 股东会 关联交易',{url:'https://www.samr.gov.cn/xyjgs/flfg/art/2024/art_d4e84936a8a744f8928ac7aec7594345.html'}),
        entry('policy-private','policy','私募基金推介中的本金和收益承诺','《私募投资基金募集行为管理办法》第二十四条第三项将募集机构及其从业人员在推介中承诺本金安全或最低收益列为禁止行为。','中国证券投资基金业协会 · 募集行为管理办法第二十四条第三项','私募基金 募集 推介 保本 风险揭示 保底 最低收益',{url:'https://www.amac.org.cn/fwdt/wyb/jgdjhcpbeian/zcglcpba/xgzc/201912/t20191222_19878.html'}),
        entry('ownership','risk','股权穿透与权益核对','按持股路径逐层相乘，汇总同一自然人通过不同路径持有的权益，同时单列未披露份额。核对实际控制时还需查证控制协议、代持及有效披露。','企业尽调 · 股权穿透计算口径','股权 实控人 受益人 企业尽调 穿透 股东 比例 风险'),
        entry('ingest-guide','internal','项目台账中的资料来源','按统一项目编码联查泛微 OA 归档文件、投资系统业务与财务记录及外部风险事件。同步后的 OA 文件若有正文摘录，可以按该摘录核对事项；文件登记信息仅说明资料名称和分类。','知识底座 · 数据治理与更新','项目 内部项目 OA 纪要 数据治理 项目台账 来源 文件')
    ];
    // These titles were referenced in the original workspace. Only their catalog descriptions are available.
    const catalog = [
        ['industry','新能源汽车行业深度报告：智能化下半场','中信证券 · 45页','新能源汽车 智能化'],
        ['finance','宁德时代2026年中报点评','内部研究部 · 12页','宁德时代 中报 财务 CATL'],
        ['internal','比亚迪管理层调研纪要','内部研究部 · 录音+文字','比亚迪 纪要 BYD'],
        ['industry','固态电池技术路线对比分析','行业研报 · 28页','固态电池 技术路线'],
        ['industry','锂电池产业链图谱2026','产业研究 · 15页','锂电池 产业链']
    ];
    catalog.forEach(([lib,title,meta,tags],i) => records.push(entry('catalog-'+i,lib,title,'目录登记为“'+title+'”（'+meta+'）。当前只提供目录信息，报告正文尚未入库。','原投研知识库 · 示例目录',tags,{catalogOnly:true})));

    const clean = value => String(value ?? '').trim();
    function readStorage(key, fallback) {
        try {return JSON.parse(localStorage.getItem(key)) || fallback;} catch {return fallback;}
    }
    function currentRecords() {
        const list = [];
        for (const card of document.querySelectorAll('#assetGrid [data-source-url]')) {
            const title=card.querySelector('h4')?.textContent, summary=card.querySelector('p')?.textContent;
            if (!title || !summary || !card.dataset.library) continue;
            list.push(entry('public-'+card.dataset.sourceUrl,card.dataset.library,title,summary,
                card.dataset.publisher+' · '+card.dataset.date, title+' '+card.dataset.category, {url:card.dataset.sourceUrl}));
        }
        list.push(...records);
        const reports = typeof ddReports === 'undefined' ? [] : ddReports;
        for (const [index, report] of reports.entries()) {
            const short = report.name.slice(0,4);
            for (const [key, category, title, tags] of [
                ['finance','finance','财务摘要','财务 营收 收入 净利润 经营现金流 财务点评 公司深度 同行对标'],
                ['equity','risk','股权结构','股东 股权 受益人 控制权 控股'],
                ['judicial','risk','司法事项','诉讼 司法 被执行 风险'],
                ['operation','risk','经营风险','处罚 经营 风险 股权出质']
            ]) {
                if (!Array.isArray(report[key]) || !report[key].length) continue;
                const items = report[key].map(row=>row.filter(Boolean).join(' · ')).join('；');
                list.push(entry('dd-'+index+'-'+key,category,report.name+' · '+title,items+'。','企业尽调 · 内置示例报告',short+' '+report.industry+' '+tags,{subject:short}));
            }
        }
        const eventLibraries = {policy:'policy',geo:'industry',market:'finance',tech:'industry',safety:'risk',supply:'risk',strategy:'industry',governance:'risk',compliance:'risk',social:'industry'};
        for (const row of document.querySelectorAll('#monitorEvents [data-event-id][data-source-url]')) {
            const title = row.querySelector('strong')?.textContent;
            const brief = row.querySelector('.mev-brief')?.textContent;
            const library = eventLibraries[row.dataset.eventCategory];
            if (!title || !brief || !library) continue;
            const group = window.monitorEventTaxonomy.find(item => item.id === row.dataset.eventCategory);
            list.push(entry('event-'+row.dataset.eventId,library,title,brief,
                (row.dataset.publisher || '智能监测')+' · '+(row.querySelector('time')?.textContent || ''),[title,group?.title].filter(Boolean).join(' '),{url:row.dataset.sourceUrl}));
        }
        const ledger = readStorage('ct-invest.governance.v1',{});
        for (const [key,field] of [['oa','归档文件'],['business','项目阶段'],['finance','经营现金流（万元）'],['external','外部事件']]) {
            const rows=ledger[key]?.rows;
            if (!Array.isArray(rows)) continue;
            for (const row of rows) {
                if (!row || !row.id || !row.project) continue;
                list.push(entry('ledger-'+key+'-'+row.id,'internal',row.project+' · '+field,clean(row.date)+'，'+field+'：'+clean(row.value)+'。'+(row.excerpt?' 正文摘录：'+clean(row.excerpt):''),(row.sampleData ? '知识底座 · 内置样例台账 / ' : '知识底座 · 已同步项目台账 / ')+row.id,[row.project,row.id,field].join(' ')));
            }
        }
        const imported=readStorage('ai-invest.knowledge-assets.v1',[]);
        if (Array.isArray(imported)) for (const item of imported) {
            if (!item?.title || !item.id || !Array.isArray(item.fields)) continue;
            const description = item.fields.filter(row=>Array.isArray(row)&&['资产类别','文档分类','登记状态','数据类型'].includes(row[0])).map(row=>row.join('：')).join('；');
            list.push(entry('asset-'+item.id,'internal',item.title,description+'。仅登记资料信息，尚无可引用的报告正文。','知识底座 · 本机登记',item.title,{catalogOnly:true}));
        }
        return list;
    }

    const normalize = value => clean(value).normalize('NFKC').toLowerCase();
    const ignore = new Set('什么 如何 哪些 是否 怎么 可以 相关 问题 当前 资料 帮我 一下 一个 这份 请问 告诉 分析 报告 研究 总结 关于 提供'.split(' '));
    function tokens(text) {
        const result = new Set();
        for (const match of text.match(/[a-z0-9][a-z0-9.-]*|[\u3400-\u9fff]+/g) || []) {
            if (/[a-z0-9]/.test(match)) {if (match.length>1) result.add(match);continue;}
            for (let i=0;i<match.length-1;i++) {
                const pair=match.slice(i,i+2);
                if (!ignore.has(pair)) result.add(pair);
                if (i+2<match.length) result.add(match.slice(i,i+3));
            }
        }
        return [...result];
    }
    function local(query,{libraryId='all',limit=4}={}) {
        if (!Object.hasOwn(names,libraryId)) return [];
        const q=normalize(query).slice(0,5000);
        const options=currentRecords().filter(r=>libraryId==='all'||r.libraryId===libraryId);
        const overview=/^(?:请|帮我|请帮我)?(?:介绍|概述|总结|列出|看看|查看|有哪些|都有什么|有什么)(?:一下)?(?:当前|本|这个|该)?(?:知识库|资料库|库)(?:里|中|内)?(?:的)?(?:内容|资料|文档|条目|有什么|有哪些资料)?[？?。]?$/u.test(q);
        if (overview || /(?:知识库|资料库|这个库|此库|本库)(?:里|中|内)?(?:包含|有|收录|提供)(?:哪些|什么|几类|几种)(?:资料|内容|文档|条目)?[？?。]?$/.test(q)) return options.slice(0,limit);
        const terms=tokens(q);
        if (!terms.length) return [];
        const entities=options.filter(r=>r.subject && q.includes(r.subject)).map(r=>r.subject);
        const example=/案例|样例|示例/.test(q);
        return options.map((r, index)=>{
            if (r.subject && !q.includes(r.subject) && !example) return {score:0};
            if (entities.length && r.subject && !entities.includes(r.subject)) return {score:0};
            const title=normalize(r.title), tags=normalize(r.tags).split(/\s+/).filter(x=>x.length>=2), body=normalize(r.excerpt);
            const exact=tags.filter(tag=>q.includes(tag)).length;
            let score=exact*5;
            if (q.includes(title) || title.includes(q) && q.length>=3) score+=12;
            let hits=0;
            for (const term of terms) {
                const weight=term.length>=3 ? 2 : 1;
                if (title.includes(term)) {score+=weight*2;hits++;}
                else if (tags.some(x=>x.includes(term))) {score+=weight;hits++;}
                else if (body.includes(term)) {score+=weight*.5;hits++;}
            }
            if (!exact && hits<2 && score<4) score=0;
            if (r.subject && q.includes(r.subject)) score*=1.7;
            if (r.catalogOnly) score*=.45;
            return {r,index,score};
        }).filter(row=>row.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,limit).map(row=>row.r);
    }

    // Only canonical public identifiers and topics from these catalogs can leave the browser.
    const metrics=[
        [/人均.{0,8}(?:gdp|国内生产总值)|(?:gdp|国内生产总值).{0,8}人均/i,'NY.GDP.PCAP.CD','人均 GDP','美元/人'],
        [/(?:gdp|国内生产总值).{0,10}(?:增速|增长|同比|growth)|(?:经济增长|经济增速)/i,'NY.GDP.MKTP.KD.ZG','实际 GDP 增速','%'],
        [/实际.{0,4}(?:gdp|国内生产总值)|(?:不变价|可比价)/i,'NY.GDP.MKTP.KD','实际 GDP（2015 年不变美元）','美元'],
        [/\bgdp\b|国内生产总值/i,'NY.GDP.MKTP.CD','名义 GDP（现价美元）','美元'],
        [/通胀|通货膨胀|消费者价格|居民消费价格|\bcpi\b/i,'FP.CPI.TOTL.ZG','居民消费价格年度涨幅','%'],
        [/失业率|unemployment/i,'SL.UEM.TOTL.ZS','失业率（ILO 模型估算）','%'],
        [/研发投入|研发支出|研发强度/i,'GB.XPD.RSDV.GD.ZS','研发支出占 GDP 比重','%'],
        [/工业增加值/i,'NV.IND.TOTL.ZS','工业增加值占 GDP 比重','%'],
        [/汇率|人民币.{0,4}美元|美元.{0,4}人民币/i,'PA.NUS.FCRF','官方汇率（年度平均，每美元本币单位）',''],
        [/出口增速|出口增长/i,'NE.EXP.GNFS.KD.ZG','货物与服务出口年度实际增速','%'],
        [/人口总数|总人口/i,'SP.POP.TOTL','总人口','人']
    ];
    const economies = [['CHN','中国','中国|国内|我国|china'],['USA','美国','美国|美國|美国经济|united states'],['DEU','德国','德国|germany'],['JPN','日本','日本|japan'],['KOR','韩国','韩国|korea'],['GBR','英国','英国|britain|united kingdom'],['FRA','法国','法国|france'],['IND','印度','印度|india'],['BRA','巴西','巴西|brazil'],['RUS','俄罗斯','俄罗斯|russia'],['IDN','印度尼西亚','印尼|印度尼西亚|indonesia'],['VNM','越南','越南|vietnam'],['SGP','新加坡','新加坡|singapore'],['MEX','墨西哥','墨西哥|mexico'],['CAN','加拿大','加拿大|canada'],['AUS','澳大利亚','澳大利亚|澳洲|australia'],['EUU','欧盟','欧盟|欧盟地区|european union'],['WLD','世界','世界平均|全球经济|全球.{0,3}(?:gdp|通胀)|全球总人口|worldwide']];
    const topics=[
        [/固态电池/,'solid-state battery','固态电池'],[/宁德时代|\bcatl\b/i,'Contemporary Amperex Technology battery','宁德时代'],
        [/比亚迪|\bbyd\b/i,'BYD electric vehicles','比亚迪'],[/新能源车|新能源汽车|电动车|电动汽车/,'electric vehicles','新能源汽车'],
        [/锂电|动力电池|电池材料|电池产业/,'lithium ion battery industry','锂电池'],[/半导体|芯片/,'semiconductor industry','半导体产业'],
        [/储能/,'energy storage systems','储能'],[/光伏|太阳能/,'photovoltaic industry','光伏'],[/风电/,'wind power industry','风电'],
        [/云计算/,'cloud computing','云计算'],[/人工智能|大模型|\bai\b/i,'artificial intelligence','人工智能'],
        [/机器人/,'industrial robotics','机器人'],[/智能制造|工业自动化/,'industrial automation','智能制造'],[/航空|航天/,'aerospace industry','航空航天'],
        [/航运|物流/,'shipping and logistics','航运物流'],[/供应链/,'supply chain management','供应链管理'],
        [/绿色金融|碳排放|碳中和/,'green finance carbon emissions','绿色金融'],[/数字经济/,'digital economy','数字经济'],
        [/新能源汽车购置税|购置税/,'electric vehicle tax incentives','购置税政策研究'],[/人工智能监管/,'artificial intelligence regulation','人工智能监管'],
        [/杜邦|净资产收益率|\broe\b/i,'DuPont return on equity analysis','杜邦分析'],[/现金流|营运资本/,'cash flow working capital','现金流与营运资本'],
        [/利润率|毛利率|净利率/,'corporate profitability analysis','盈利能力'],[/融资|私募|创投|风险投资/,'venture capital financing','股权融资'],
        [/上市审核|首次公开发行|\bipo\b/i,'initial public offerings','首次公开发行'],[/估值|折现|DCF/i,'corporate valuation discounted cash flow','企业估值'],
        [/尽职调查|企业尽调/,'corporate due diligence','企业尽调'],[/实控人|受益人|股权穿透/,'beneficial ownership corporate governance','受益所有权'],
        [/利率|国债|DR007|收益率曲线/i,'interest rates bond yield curve','利率与国债'],[/黄金|大宗商品|原油/,'commodity markets oil gold','大宗商品'],
        [/评级|投后管理|退出/,'investment monitoring exit strategies','投后管理'],[/医疗器械/,'medical devices industry','医疗器械'],
        [/房地产/,'real estate market','房地产'],[/消费品|零售/,'retail industry','消费零售'],[/行业周报|行业研究/,'industry analysis investment research','行业研究'],
        [/同行对标|公司深度|财务点评/,'financial statement analysis','财务分析']
    ];
    async function getJson(url,signal) {
        const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if (!response.ok) throw Error('HTTP '+response.status);
        return response.json();
    }
    function onlineEntry(id,title,excerpt,source,url) {
        return {id,libraryId:'online',libraryName:'联网公开资料',title,excerpt,source,url,kind:'online'};
    }
    async function bank(q,metric,signal) {
        const [,indicator,label,unit]=metric;
        const geography=q.replaceAll('国内生产总值','GDP');
        let countries=economies.filter(([, ,pattern]) => new RegExp(pattern,'i').test(geography));
        if (q.includes('印度尼西亚') && !q.replaceAll('印度尼西亚','').includes('印度')) countries=countries.filter(([code])=>code!=='IND');
        if (!countries.length) countries=[economies[0]];
        countries=countries.slice(0,2);
        const years=[...new Set(q.match(/(?:19|20)\d{2}/g) || [])].sort();
        const url=new URL('https://api.worldbank.org/v2/country/'+countries.map(c=>c[0]).join(';')+'/indicator/'+indicator);
        url.search=new URLSearchParams({format:'json',per_page:'150'});
        if (years.length) url.searchParams.set('date',years.length===1?years[0]:years[0]+':'+years.at(-1));
        const data=await getJson(url,signal);
        const values=Array.isArray(data?.[1])?data[1]:[];
        return countries.flatMap(([code,name])=>{
            const rows=values.filter(row=>row.countryiso3code===code && typeof row.value==='number' && Number.isFinite(row.value)).sort((a,b)=>Number(b.date)-Number(a.date)).slice(0,3);
            if (!rows.length) return [];
            const figures=rows.map(row=>row.date+' 年 '+row.value.toLocaleString('zh-CN',{maximumFractionDigits:unit==='人'?0:2})+unit);
            const page='https://data.worldbank.org/indicator/'+indicator+'?locations='+encodeURIComponent(rows[0].country.id);
            return [onlineEntry('wb-'+code+'-'+indicator,name+' · '+label,name+'的'+label+'为'+figures.join('，')+'。数据口径为年度，来源为世界银行 WDI。','世界银行 · World Development Indicators',page)];
        });
    }
    async function literature(q,topic,limit,signal) {
        const url=new URL('https://api.crossref.org/works');
        const years=[...new Set(q.match(/(?:19|20)\d{2}/g) || [])].sort();
        const latest=new Date().getFullYear();
        const filters=['type:journal-article'];
        if (years.length || !/历史|历年|早期|经典/.test(q)) {
            filters.push('from-pub-date:'+(years[0] || latest-5)+'-01-01','until-pub-date:'+(years.at(-1) || latest)+'-12-31');
        }
        url.search=new URLSearchParams({'query.bibliographic':topic[1],rows:String(Math.min(limit,3)),select:'title,DOI,published,container-title,publisher',filter:filters.join(',')});
        const data=await getJson(url,signal);
        return (data?.message?.items || []).flatMap(item=>{
            const title=clean(item.title?.[0]).replace(/<[^>]*>/g,'');
            if (!title || !/^10\.\d{4,9}\//i.test(item.DOI || '')) return [];
            const published=item.published?.['date-parts']?.[0]?.join('-');
            const journal=clean(item['container-title']?.[0] || item.publisher).replace(/<[^>]*>/g,'');
            const excerpt='公开主题“'+topic[2]+'”的期刊文献《'+title+'》'+(journal?'收录于 '+journal:'')+(published?'，登记出版日期为 '+published:'')+'。Crossref 提供书目信息；请查阅原文核对研究结论。';
            return [onlineEntry('doi-'+item.DOI,title,excerpt,'Crossref · 期刊文献目录','https://doi.org/'+item.DOI.split('/').map(encodeURIComponent).join('/'))];
        });
    }
    async function online(query,{signal,limit=3}={}) {
        const q=normalize(query).slice(0,5000);
        const matchedMetrics=metrics.filter(([test])=>test.test(q));
        const selected=matchedMetrics.filter((m,index)=>!m[1].startsWith('NY.GDP.') || !matchedMetrics.slice(0,index).some(v=>v[1].startsWith('NY.GDP.'))).slice(0,2);
        const topic=topics.find(([test])=>test.test(q));
        if (!selected.length && !topic) return {status:'empty',sources:[],message:'未识别可查询的公开指标或文献主题。可尝试“中国 GDP 增速”“固态电池”或“杜邦分析”。'};
        const controller=new AbortController();
        const abort=()=>controller.abort();
        if (signal?.aborted) throw new DOMException('已取消','AbortError');
        signal?.addEventListener('abort',abort,{once:true});
        const timeout=setTimeout(abort,12000);
        try {
            const jobs=selected.map(metric=>bank(q,metric,controller.signal));
            if (!jobs.length && topic) jobs.push(literature(q,topic,limit,controller.signal));
            const results=await Promise.allSettled(jobs);
            if (signal?.aborted) throw new DOMException('已取消','AbortError');
            const sources=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).slice(0,limit);
            const failed=results.some(r=>r.status==='rejected');
            const status=sources.length?'ok':failed?'unavailable':'empty';
            const message=status==='ok'?(failed?'部分公开数据源暂时不可用。':'已取得公开资料。'):failed?'暂时无法连接公开数据源，请稍后重试。':'公开数据源没有返回所选期间或主题的资料。';
            return {status,sources,message};
        } finally {
            clearTimeout(timeout);
            signal?.removeEventListener('abort',abort);
        }
    }
    window.investKnowledge=Object.freeze({libraries:()=>Object.entries(names).map(([id,name])=>({id,name})),local,online});
})();

