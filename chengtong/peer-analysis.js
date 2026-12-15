/* Comparison report. The historical analysis is only valid for an exact annual-report match. */
(() => {
    'use strict';
    const issuers = window.peerAnnual;
    const scope = '三年增长、业务结构、杜邦分解、盈利质量、季度交付、资金周转、研发投入、客户与供应商、海外经营、资本开支、偿债能力、压力测试、估值换算与投后跟踪';
    const tag = (name,text,cls) => {
        const n = document.createElement(name);
        if (text != null) n.textContent = text;
        if (cls) n.className = cls;
        return n;
    };
    function link(url,label) {
        const a = tag('a',label);
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.contentEditable = 'false';
        return a;
    }
    function basis(co,year) {
        const x = co.years[year], b = co.years[year-1];
        return [x.revenue,x.profit,b.assets,x.assets,b.equity,x.equity];
    }
    function preset(name) {
        const co = issuers.find(c => c.name === name);
        if (!co) return null;
        return {
            period:'2025年度', currency:'人民币', url:co.url,
            source:co.name + '2025年报第' + (co === issuers[0] ? '11' : '13') + '页',
            amounts:basis(co,2025).map(n => Number((n / 10000).toFixed(6)))
        };
    }
    function matches(rows) {
        return rows.length === 2 && new Set(rows.map(r=>r.name)).size===2 && rows.every(row => {
            const p = preset(row.name);
            return p && row.period === p.period && row.currency === p.currency && row.source === p.source
                && p.amounts.every((n,i) => n === row.amounts[i]);
        });
    }
    function dupont([revenue,profit,open,close,start,end]) {
        const ratio = (a,b) => a != null && b > 0 && Number.isFinite(a/b) ? a/b : null;
        const mean = (a,b) => a != null && b != null ? (a+b)/2 : null;
        const assets = mean(open,close), equity = mean(start,end);
        const m = ratio(profit,revenue), t = ratio(revenue,assets), e = ratio(assets,equity);
        return [m,t,e, [m,t,e].every(Number.isFinite) ? ratio(profit,equity) : null];
    }
    // Average marginal effects over all six possible replacement orders.
    function bridge(start,end) {
        const out = [0,0,0];
        for (const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
            const v = start.slice(0,3);
            let before = v[0]*v[1]*v[2];
            for (const i of order) {
                v[i] = end[i];
                const after = v[0]*v[1]*v[2];
                out[i] += (after-before)/6;
                before = after;
            }
        }
        return [...out,end[3]-start[3]];
    }
    const fmt = (n,d=2) => Number.isFinite(n) ? n.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d}) : '—';
    const amount = n => fmt(n/1e8);
    const pct = n => n == null ? '—' : fmt(n*100)+'%';
    const sign = n => (n>0 ? '+' : '')+fmt(n*100);
    const mult = n => fmt(n,3);
    function matrix(headers,rows) {
        const scroll = tag('div',null,'ra-scroll');
        const table = tag('table',null,'peer-matrix');
        const head = table.createTHead().insertRow();
        for (const name of headers) head.append(tag('th',name));
        const body = table.createTBody();
        for (const row of rows) {
            const tr = body.insertRow();
            for (const value of row) tr.append(tag('td',value));
        }
        scroll.append(table);
        return scroll;
    }
    function manual(editor,rows,sections) {
        const main = tag('section',null,'ra-du-report');
        const target = rows[0];
        const add = text => main.append(tag('p',text));
        const describe = row => {
            const [m,t,e,r] = row.ratios;
            if (r == null) return row.name+'缺少必要的金额，或收入、平均资产、平均归母权益中存在非正分母，无法完整分解。';
            return row.name+'每百元收入形成归母净利润 '+fmt(m*100)+' 元，每元平均总资产产生收入 '+mult(t)+' 元，平均资产为平均归母权益的 '+mult(e)+' 倍，测算 ROE 为 '+pct(r)+'。';
        };
        if (sections) sections.forEach(([heading,body],i) => {
            main.append(tag('h2',(i+1)+'. '+heading));
            if (body) add(body);
        });
        main.append(tag('h2','财报与杜邦分解'));
        add('以下按当前填写的金额测算，金额单位为万元。修改年报数据后，须自行核对期间、口径和原始凭证。');
        for (let offset=0;offset<rows.length;offset+=3) {
            const batch = rows.slice(offset,offset+3);
            const labels = ['营业收入','归母净利润','期初总资产','期末总资产','期初归母权益','期末归母权益'];
            main.append(matrix(['项目',...batch.map(x=>x.name)],[
                ['期间与币种',...batch.map(x=>(x.period||'未注明')+' · '+x.currency)],
                ...labels.map((label,i)=>[label,...batch.map(x=>fmt(x.amounts[i],2))]),
                ...['归母净利率','总资产周转率（次）','权益乘数','杜邦 ROE'].map((l,i)=>[l,...batch.map(x=>(i===0 || i===3 ? pct : mult)(x.ratios[i]))]),
                ['填报来源',...batch.map(x=>x.source||'未注明')]
            ]));
        }
        main.append(tag('h2','盈利、周转与资本结构的影响'));
        for (const row of rows) {
            add(describe(row));
            if (row===target) continue;
            if (![target,row].every(x=>x.source && x.period && x.ratios[3]!=null) || target.period!==row.period || target.currency!==row.currency) {
                add(row.name+'与'+target.name+'的期间、币种、来源或有效数据未满足可比条件，暂不计算回报差额。'); continue;
            }
            const diff = bridge(target.ratios,row.ratios);
            const names = ['归母净利率','资产周转率','权益乘数'];
            const driver = [0,1,2].sort((a,b)=>Math.abs(diff[b])-Math.abs(diff[a]))[0];
            add(row.name+'相对'+target.name+'的 ROE 差额为 '+sign(diff[3])+' 个百分点。按六种替换顺序取平均，'+names.map((n,i)=>n+'贡献 '+sign(diff[i])+' 个百分点').join('，')+'。');
            if (Math.abs(diff[driver])>0.00005) add('影响最大的是'+names[driver]+'。'+[
                '优先核对产品毛利、期间费用与一次性损益，再判断差距能否持续。',
                '将资产增量拆为应收、存货、在建工程和货币资金，区分回款放缓、扩产前置与闲置资金。',
                '需区分新增借款、供应商账期、少数股东权益及增资影响，不能仅凭权益乘数判断偿债风险。'
            ][driver]);
        }
        add('计算口径为归母净利润 ÷ 营业收入 × 营业收入 ÷ 平均总资产 × 平均总资产 ÷ 平均归母权益。平均值采用期初期末算术均值。');
        editor.append(main);
    }
    function render(editor,rows,notes,sections) {
        const verified = matches(rows);
        if (notes && notes !== scope) editor.append(tag('p','研究关注点　'+notes,'peer-scope'));
        if (!verified || sections) {
            manual(editor,rows,sections);
            if (verified) editor.append(tag('h2','年报原文'),...issuers.map(co=>link(co.url,co.name+' 2025 年报　')));
            return false;
        }
        const [cat,des] = issuers;
        const periods = issuers.flatMap(co => [2024,2025].map(year => {
            const x=co.years[year], b=co.years[year-1];
            const [m,t,e,r] = dupont(basis(co,year));
            const days = (k,den) => 365*(x[k]+b[k])/2/den;
            const rec = days('ar',x.revenue), stock = days('inventory',x.cost), pay = days('ap',x.cost);
            return {...x,b,m,t,e,r,rec,stock,pay,cycle:rec+stock-pay,
                gross:1-x.cost/x.revenue, revenueGain:x.revenue-b.revenue, profitGain:x.profit-b.profit,
                scale:(x.revenue-b.revenue)*b.profit/b.revenue};
        }));
        const [a0,a,b0,b] = periods;
        editor.append(tag('p','两家公司收入增速仅相差 '+fmt(Math.abs(a.revenueGain/a.b.revenue-b.revenueGain/b.b.revenue)*100)
            +' 个百分点，杜邦 ROE 却相差 '+fmt((a.r-b.r)*100)+' 个百分点。宁德时代的优势来自利润率，德赛西威靠更快的周转缩小差距。','peer-scope'));
        let chapter, count=0;
        function start(title) {
            chapter=tag('section',null,'peer-chapter');
            chapter.append(tag('h2',String(++count).padStart(2,'0')+'　'+title));
            editor.append(chapter);
        }
        function p(...args) { for (const text of args) chapter.append(tag('p',text)); }
        function sub(text) { chapter.append(tag('h3',text)); }
        function cite(text,links=issuers) {
            const line=tag('p',text+'　','peer-source');
            for (const co of links) line.append(link(co.url,co.name+'年报 ↗'),document.createTextNode('　'));
            chapter.append(line);
        }
        function grid(title,items) {
            chapter.append(matrix([title,'宁德 2024','宁德 2025','德赛 2024','德赛 2025'],
                items.map(([name,read,format=amount])=>[name,...periods.map(x=>format(read(x)))])));
        }
        start('投委会摘要：两种回报模式，三项跟踪重点');
        chapter.append(matrix(['2025 年度','宁德时代','德赛西威'],[
            ['营业收入（亿元）',amount(a.revenue),amount(b.revenue)],
            ['归母净利润（亿元）',amount(a.profit),amount(b.profit)],
            ['归母净利率',pct(a.m),pct(b.m)],
            ['总资产周转率（次）',mult(a.t),mult(b.t)],
            ['杜邦 ROE',pct(a.r),pct(b.r)],
            ['年报加权平均 ROE',fmt(a.weighted)+'%',fmt(b.weighted)+'%']
        ]));
        p('在汽车产业链上，同样 100 元营业收入，宁德时代留下约17.04 元归母净利润，德赛西威留下约7.54 元。如果改为观察100 元平均总资产，前者一年产生约48.11 元收入，后者产生约126.86 元。把分母从销售额换成投入的资产，两家公司的排序就反了。这解释了为何两家企业的净利率相差一倍以上，而股东回报的距离小得多。',
        '本次比较的交集是汽车客户、量产交付和配套资金需求。电池企业还面向储能客户，汽车电子企业同时面对座舱、驾驶及网联产品的代际切换。两者不能以相同的装车口径争夺同一份市场份额。对基金管理人而言，有意义的问题是把增量资金交给两类业务后，收益分别依赖什么经营条件，又会在哪个环节先出现偏差。',
        '首先要跟踪宁德时代的库存消化。产能利用率接近满产时，继续扩大产能有订单保障和形成额外占款两种可能。区分它们需要在同一时间轴上观察销量、产量、存货和客户预付。现有证据支持交付增长，却不足以把所有期末备货都认定为近期可兑现的订单。',
        '其次要跟踪德赛西威的项目毛利。座舱和智能驾驶的新增收入接近，贡献的新增毛利却有明显差异。单独观察智能驾驶收入占比提高容易遗漏硬件配置、采购价格以及量产初期成本的影响。对新增平台，优先索取量产后不同批次的单套成本和配置率，再评估项目定点的含金量。',
        '第三项是新增资本的使用进度。现金流较上年好转，可与股东回报下降同时发生。前者受收付节奏影响，后者还要考虑年内筹资和新资产进入生产的时间。建议在下一次投后例会上把回款凭证、资本支出进度和项目毛利分开列示，以免一项指标改善遮住另外两项的压力。');
        cite('依据为两家公司年报主要会计数据、经营情况讨论与合并财务报表。');
        start('三年增长路径：基数、规模与利润转化');
        const trends=[];
        for (const co of issuers) for (const [key,label] of [['revenue','营收'],['profit','归母净利'],['adjusted','扣非归母'],['cfo','经营净现金']]) {
            const y=co.years;
            trends.push([co.name+' · '+label,...[2023,2024,2025].map(i=>amount(y[i][key])),pct(Math.sqrt(y[2025][key]/y[2023][key])-1)]);
        }
        chapter.append(matrix(['单位为亿元','2023','2024','2025','两年复合增速'],trends));
        p('只看最近一年，宁德时代和德赛西威的收入同比增速相差不足一个百分点。把起点移到2023 年，两条曲线很容易区分。宁德时代先经历约389 亿元的收入回落，随后增加约617 亿元。两年累计新增收入约228 亿元，净利润却增加约281 亿元。只有利润率显著变化，才可能出现利润增量超过收入增量的结果。',
        '德赛西威则连续两年增加收入，第二年的绝对增量较第一年缩小。按照两年复合增速观察，收入和归母净利润的增速相距约四个百分点，利润增长对交付规模的依赖相对更强。比较这两条曲线时，基金若直接把最近一年的同比增速作为长期假设，会同时忽略电池业务的低基数和汽车电子新增收入放缓这两件事。');
        sub('每一元新增利润来自哪里');
        grid('金额为亿元',[
            ['收入同比',x=>x.revenueGain/x.b.revenue,pct],['归母净利同比',x=>x.profitGain/x.b.profit,pct],
            ['归母净利增量',x=>x.profitGain],['按上年净利率计算的收入贡献',x=>x.scale],
            ['净利率变动贡献',x=>x.profitGain-x.scale],['扣非归母净利率',x=>x.adjusted/x.revenue,pct]
        ]);
        p('保持上年归母净利率不变，用收入增量乘以上年净利率，再用本年收入乘以两年净利率之差。前后两项恰好等于归母净利润的增量。这里把交互影响放在第二项，目的是回答“如果新增收入只能取得去年的利润率，全年能多赚多少”这个可复算的问题。',
        '宁德时代当年新增归母净利润中，约86.47 亿元可以由收入增长解释，约128.09 亿元来自净利率变化。上一年收入下降的负向影响也被净利率改善抵消。连续两个年度利润对净利率变化敏感，意味着后续研究必须区分材料价格、制造成本、投资收益和费用变化，不能把利润增速直接折算成出货目标。',
        '德赛西威当年归母净利润增加约4.49 亿元，其中约3.59 亿元来自收入扩张。在新增订单尚未量产时，最值得跟踪的是整车厂排产和配置率。若一款车型出货不及预期，其他同平台车型能否分摊前期研发和验证成本，将直接影响新增收入向利润的转化效率。');
        cite('三年序列取自宁德时代年报第11页和德赛西威年报第13页，利润贡献按原始金额计算。');
        start('杜邦分析：利润率、周转与权益乘数如何抵消');
        grid('计算底稿（亿元）',[
            ['营业收入',x=>x.revenue],['归母净利润',x=>x.profit],
            ['期初总资产',x=>x.b.assets],['期末总资产',x=>x.assets],['平均总资产',x=>(x.assets+x.b.assets)/2],
            ['期初归母权益',x=>x.b.equity],['期末归母权益',x=>x.equity],['平均归母权益',x=>(x.equity+x.b.equity)/2],
            ['归母净利率',x=>x.m,pct],['总资产周转率（次）',x=>x.t,mult],['权益乘数',x=>x.e,mult],
            ['杜邦 ROE',x=>x.r,pct],['年报加权平均 ROE',x=>x.weighted/100,pct]
        ]);
        p('归母净利率用归属于上市公司股东的净利润除以合并营业收入。总资产周转率用同一收入除以平均总资产。权益乘数用平均总资产除以平均归母权益。三项连乘，中间的收入和资产约去，结果就是归母净利润除以平均归母权益。表内金额以亿元展示，录入区使用万元，所有乘除和差额都在显示舍入前完成。',
        '这里的权益乘数同时受负债和少数股东权益影响。如果子公司引入外部股东，合并资产仍全额纳入，归母权益仅反映归属于母公司股东的份额。此时权益乘数可能变化，即使银行借款没有同步变化。分析融资风险时，应另查负债构成、利息支出和担保责任。');
        sub('把回报差额拆成三个可复核的贡献值');
        const bridgeCases = [['宁德 2025 相对 2024',a0,a],['德赛 2025 相对 2024',b0,b],['宁德相对德赛（2025）',b,a]];
        const factors = x => [x.m,x.t,x.e,x.r];
        chapter.append(matrix(['变动（百分点）','净利率','周转率','权益乘数','ROE 变动'],
            bridgeCases.map(([name,from,to])=>[name,...bridge(factors(from),factors(to)).map(sign)])));
        p('三项指标相乘时，先替换净利率还是先替换周转率，会改变每一步算出的贡献。表中把三项替换的六种顺序全部走一遍，分别记录每次只改一项时的回报变化，再对同一指标的六次结果取平均。这样分配了交互项，三个贡献的未舍入合计与实际差额相同。跨公司一行始终以德赛西威为起点，以宁德时代为终点。',
        '横向看，宁德时代较高的归母净利率带来 20.45 个百分点的正向贡献，但资产周转较慢抵去了 25.11 个百分点。若只观察这两项，宁德时代的优势尚未形成。加入权益乘数的 9.80 个百分点，最终差距落到 5.14 个百分点。单项贡献比净差额大，说明三个变量在相互抵消。',
        '纵向看，宁德时代两年的总资产周转率保留三位小数都为 0.481 次。收入恢复增长的同时，平均资产也同步扩张。回报改善主要来自利润率，并受到权益乘数下降的抑制。若下一轮产能建设跑在销量增长之前，周转率就可能由近乎中性变成拖累，届时需重新测算维持现有回报所要求的利润率。',
        '德赛西威净利率上行，但资产周转率与权益乘数同时回落。前者说明平均资产增长比收入更快，后者说明归母权益增幅更大。增资完成后，一部分资金尚未转化为已交付产品，分母已经扩大。若后续转固、量产和回款按计划推进，周转可以改善。若项目持续延期，折旧和人员费用会在新收入形成之前进入损益。');
        sub('为什么披露的加权回报不能用表内数字直接相乘');
        p('2025 年按年报加权口径，两家公司的差距为 3.24 个百分点，比简单均值口径的差距小约 1.90 个百分点。期初期末均值隐含权益变化在年中发生，年报加权计算考虑新增资本、利润分配等事项实际影响的月份。尤其在下半年完成大额融资时，简单均值可能高估全年平均可用资本，从而压低测算回报。',
        '基金复盘历史披露时宜保留两条序列。公布口径便于核对年报及激励考核引用的数据，简单均值口径便于用少量公开字段快速复算和解释变化。两者若产生明显偏差，应逐项核对权益变动表和到账日期。直接以公布回报除以另外两个因子反推权益乘数，会把时间权重的差异误读为杠杆差异。');
        cite('年报的主要会计数据与财务指标、股东权益变动表及证券发行情况。');
        start('从毛利到扣非利润：经营改善能保留多少');
        grid('收益与费用结构',[
            ['毛利率',x=>x.gross,pct],['销售费用率',x=>x.salesExpense/x.revenue,pct],['管理费用率',x=>x.adminExpense/x.revenue,pct],
            ['研发费用率',x=>x.rdExpense/x.revenue,pct],['财务费用率',x=>x.finance/x.revenue,pct],
            ['投资收益（亿元）',x=>x.investmentIncome],['信用与资产减值损益（亿元）',x=>x.creditImpairment+x.assetImpairment],
            ['所得税费用 / 利润总额',x=>x.incomeTax/x.pretax,pct],['扣非归母 / 归母净利',x=>x.adjusted/x.profit,pct]
        ]);
        p('在扣除营业成本后，宁德时代每百元收入留下的毛利较上年多约 1.83 元，德赛西威却少约 0.81 元。到了归母净利层面，两家公司都取得改善。对经营团队而言，这两个方向之间的距离比单看利润率排名更值得追问，因为制造环节、费用控制与投资收益的持续条件并不相同。',
        '把归母净利润减去扣非归母净利润，可以得到按公司披露口径认定的非经常性损益净影响。宁德时代该差额由约 57.52 亿元增至 76.93 亿元。即使移除这部分，扣非归母净利率仍由约 12.43%升至 15.22%。以此为限，可以排除利润改善全部来自非经常项目的解释。',
        '德赛西威两年归母与扣非归母的差额分别约为 5,900 万元和 4,000 万元，后者占当年归母净利润不到 2%。但扣非只解决列报分类问题，并不能消除汇率波动、客户坏账估计和存货减值等经营变量。若把扣非利润等同于可直接外推的稳定利润，仍会高估预测精度。',
        '表中的财务费用含利息收支、汇兑等项目。负值表示这些项目合计给利润带来净收益。研究时应把存量资金的利息贡献与生产经营分开，尤其在融资到账后尚未投入项目的阶段。相同金额的资金既可能在当期产生收益，也可能在下一期转化为固定资产并开始计提折旧，利润表上的贡献会随之改变。',
        '所得税费用与利润总额之比只描述当年合并报表的税费负担。两家企业研发活动、主要盈利主体以及境内外利润分布各异。评估项目落地收益时，应先明确由哪个主体签约、生产并确认收入，再依据该主体能取得的条件测算。直接把集团当年比率套给一个新工厂，会忽略亏损抵扣和递延所得税的时间差。');
        cite('合并利润表、非经常性损益明细及财务费用附注，负数为费用抵减或损失。');
        start('季度节奏：年末交付、利润与收现能否同步');
        const quarters=[];
        for (const co of issuers) {
            const [rev,profit,cash]=co.quarters;
            for(let i=0;i<4;i++) quarters.push([co.name+' Q'+(i+1),amount(rev[i]),amount(profit[i]),pct(profit[i]/rev[i]),amount(cash[i])]);
        }
        chapter.append(matrix(['2025 年（亿元）','营业收入','归母净利','归母净利率','经营净现金'],quarters));
        p('两家公司收入最高的季度都在年末。宁德时代第四季度贡献约三分之一的全年收入，德赛西威贡献约三成一。如果将最后一个季度的收入简单乘四，得到的全年化水平会高于实际年收入。要判断这种抬升属于持续新增订单还是交付集中，应把下一年度首季发货、在手订单和客户验收放在一起看。',
        '宁德时代从第三季度到第四季度，营业收入显著增加，归母净利率却从约 17.8%降到约 16.5%。经营净现金流在最后一个季度达到全年近四成。这里可能同时存在发货节奏、前期应收到账和对供应商付款时点的影响，季度汇总表无法把三者拆开。追查时可先抽取十二月最后两周的大额交付，核对客户签收与期后回款。',
        '德赛西威第四季度营业收入超过百亿元，归母净利率约 6.5%，是全年四个季度的低点。经营净现金流与第三季度接近，未与收入同步跳升。若新车型集中在年末放量，其首批交付与量产稳定后的价格、良率及费用分摊可能不同。比较两个批次的毛利和到账时间，能比单独询问全年订单金额更快发现偏差。',
        '季度观察还需处理基准错位。一笔货物在十二月验收、次年二月收款，会提高当年收入，却不提高当年销售收现。反过来，预收一笔次年交货的货款，则可能先改善当年现金流。两类交易都可能是正常履约。实务上可按验收月份编组，跟踪同一组发票在三十、六十和九十日内的回款比例。');
        cite('分季度主要财务指标。分别见宁德时代年报第12页、德赛西威年报第14页。');
        start('营运资本：回款、备货与供应商账期');
        grid('周转天数与资金占用',[
            ['应收账款（亿元）',x=>x.ar],['应收票据及应收款项融资（亿元）',x=>x.bills+x.arFinance],
            ['存货（亿元）',x=>x.inventory],['应付账款（亿元）',x=>x.ap],
            ['应收账款天数',x=>x.rec,fmt],['存货天数',x=>x.stock,fmt],['应付账款天数',x=>x.pay,fmt],
            ['简化现金周转周期（天）',x=>x.cycle,fmt]
        ]);
        p('应收账款使用期初期末均值除以营业收入，存货和应付账款分别使用相应均值除以营业成本，均乘 365 天。简化现金周转周期等于应收天数加存货天数再减应付天数。这里没有用营业收入估算存货周转，也未把应收票据和应收款项融资并入应收账款，因此数字适合看同口径方向，不能当作合同约定的账期。',
        '宁德时代应收天数缩短约四天，库存占用却增加近二十天。应付天数延长约五天后，简化周期由 −30.64 天升至 −19.47 天。负值说明在这组简化科目下，应付账款覆盖了前两项的周转时间。它没有涵盖预付款、票据兑付和生产建设支出，也不能说明公司可以长期无成本地占用资金。',
        '德赛西威应收天数也在下降，但存货天数略增，应付天数略降，三项合计后简化周期仍在九十天以上。若只看到期末应收账款增幅远低于收入增幅，就可能忽略应收票据和应收款项融资的变化。客户以票据结算时，资金何时可用还取决于票据期限、贴现成本以及是否附追索条件。',
        '两家企业最适合采用不同的抽样顺序。宁德时代可先按仓库和电池用途分层，抽取已生产但尚未签收的批次，对照合同交付窗口。德赛西威可先按整车厂和车型平台分层，区分尚未验收、进入结算流程和已开票未到账的余额。把“库存偏高”或“回款偏慢”落到具体环节，才能判断改进应由生产、销售还是财务部门负责。',
        '现金周转周期发生变化时，还要检验分母的影响。营业成本上升，即便库存金额不动，计算出的库存天数也会下降。将库存拆成实物数量与单位账面成本、再把应收拆成开票额与账龄，可以避免把原材料价格变化误认作仓储效率改善。若期末集中发货，月均余额通常比两个时点的均值更有解释力。');
        cite('合并资产负债表与利润表。2023 年末周转余额还参照两家公司2024 年报期初列。');
        start('现金质量：经营回款能覆盖多少长期投入');
        grid('现金流与资本结构',[
            ['合并净利润（亿元）',x=>x.net],['经营活动现金净流量（亿元）',x=>x.cfo],
            ['经营净现金 / 合并净利润（倍）',x=>x.cfo/x.net,fmt],
            ['购建长期资产支付现金（亿元）',x=>x.capex],['长期资产购建现金 / 收入',x=>x.capex/x.revenue,pct],
            ['经营净现金扣购建支出（亿元）',x=>x.cfo-x.capex],['扣除后占收入比重',x=>(x.cfo-x.capex)/x.revenue,pct],
            ['资产负债率',x=>x.liabilities/x.assets,pct],['流动比率（倍）',x=>x.currentAssets/x.currentLiabilities,fmt],
            ['固定资产占总资产比重',x=>x.fixedAssets/x.assets,pct]
        ]);
        p('现金流量表涵盖合并范围内全部子公司，因而这里把经营现金净流量与包含少数股东损益的合并净利润配对。杜邦分析则采用归母净利润和归母权益。两处净利润分母的选择有意不同。若直接把集团全部现金流除以归母净利润，存在重要非全资子公司的企业更容易呈现偏高的现金转化倍数。',
        '宁德时代的经营净现金规模继续增加，换算成每元合并净利润对应的净现金，却由约一元八角回落至约一元七角。德赛西威则从不足一元升至超过一元。若从经营现金中扣去购建固定资产、无形资产和其他长期资产所支付的现金，前者的剩余金额与收入之比超过两成，后者约为 3.3%。后者对交付款项晚到一个月更敏感。',
        '这项扣除只回答一个有限问题，即当年的经营净现金能否覆盖当期付现的长期资产购建。它没有处理股权收购、租赁本金、到期还债和股利分配，也没有识别维持现有产能必须发生的资本开支。研究人员若要估计可用于分配的现金，还应核对受限资金、已签设备订单和未来十二个月的债务到期表。',
        '两家公司的资产负债率均有所下降，但当年末负债金额较上年末都增加了。负债率下降主要反映资产扩张速度更快。把分子拆开才能判定现金压力来自新增经营结算还是到期借款。对流动资产中占比较高的存货和应收账款，可分别施加延迟出售和延期回款的假设，再与最早到期的付款承诺逐月配对。');
        cite('合并资产负债表、合并利润表、合并现金流量表及现金流量表补充资料。');
        start('研发、客户与境外业务：扩张是否可复制');
        grid('资源配置与交易集中度',[
            ['研发投入（亿元）',x=>x.rd],['研发投入 / 营收',x=>x.rd/x.revenue,pct],
            ['境外收入（亿元）',x=>x.overseas],['境外收入占比',x=>x.overseas/x.revenue,pct],
            ['前五客户销售占比',x=>x.clients/100,pct],['前五供应商采购占比',x=>x.vendors/100,pct]
        ]);
        p('按投入金额排序，宁德时代的研发投入明显更大。若按每百元收入承担的研发资源排序，德赛西威更高。投入强度受产品单价、外购部件以及研发成本资本化处理影响。对两家公司都应先核对年报研发投入表和利润表费用的差异，再用量产项目检验产出，而不能拿两项统计口径直接互换。',
        '电池研发成果兑现的一条路径是新的材料或工艺带来更高良率，在同等质量要求下降低单位成本。汽车电子研发成果可以通过硬件平台和软件模块在多款车型上复用，减少第二次适配的工程工时。前者应跟踪同技术路线的单位投入和质量损失，后者应跟踪每个平台覆盖的车型数、复用率以及量产后的维护人力。两套证据共同指向研发支出何时开始产生可重复收益。',
        '客户与供应商集中度要结合起来读。德赛西威的前五大客户占比下降而前五大供应商占比上升。若销售分散后仍需集中采购几类关键器件，新客户拓展未必能降低交付中断风险。宁德时代两项指标的同比方向与之相反。对这类组合，更有价值的检查是主要客户议价变化能否通过采购条件和规模效率吸收。',
        '境外业务的可复制性还取决于履约方式。国内生产后出口与境外本地生产可能面向相同客户，却承担不同的物流、库存和资本开支。把地区收入增长直接等同于海外工厂产能释放，会将原有出口订单转移到当地生产的效果重复计算。按销售目的地、生产地点和结算币种逐笔区分，才能分离新增客户、交付迁移及汇率折算三类因素。');
        cite('年报管理层讨论与分析中的研发投入、分地区收入、主要客户和供应商。');
        for (const co of issuers) {
            start(co===cat ? '宁德时代专题：从电池出货追到质保与现金' : '德赛西威专题：从车型定点追到资本回报');
            for (const topic of co.topics) { sub(topic.title); p(...topic.paragraphs); }
            cite(co===cat ? '详见年报第21至30、172、192、196至203页及上年产销表。' :
                '详见年报第19至28、86、96至105、175至181页及上年成本表。',[co]);
        }
        start('压力测试：利润率、回款和库存分别变化时');
        const scenarios=[
            ['归母净利率下降 1 个百分点，归母净利润减少（亿元）',x=>amount(x.revenue*.01)],
            ['相应杜邦 ROE 减少（百分点）',x=>fmt(x.t*x.e)],
            ['应收周转拉长 10 天，平均占款增加（亿元）',x=>amount(x.revenue*10/365)],
            ['存货周转拉长 10 天，平均占款增加（亿元）',x=>amount(x.cost*10/365)],
            ['两项合计占经营净现金扣购建支出之比',x=>pct((x.revenue+x.cost)*10/365/(x.cfo-x.capex))]
        ];
        chapter.append(matrix(['独立情景，以 2025 年为基准','宁德时代','德赛西威'],scenarios.map(([key,get])=>[key,get(a),get(b)])));
        p('第一项假设归母净利率下降一个百分点，保持营业收入和平均权益不动。宁德时代对应的利润变动金额远大于德赛西威，但德赛西威的股东回报降幅更大。原因是同样一元平均归母权益，德赛西威支持了更多营业收入。利润率变化通过收入与权益的比值放大，业务周转快也意味着薄利环节对价格让步更敏感。',
        '第二项假设营业收入和营业成本保持不变，应收与存货周转各拉长十天，应付条件没有改变。按年度金额均匀分摊到每日估算，德赛西威新增平均占款合计约 16.14 亿元，已超过当年经营净现金扣除购建支出后的余额。宁德时代同一假设下新增平均占款约 201.67 亿元，相当于其相应余额的约 22.19%。',
        '平均余额增量与实际某日现金缺口不能画等号。最紧张的资金时点取决于备货和结算日期是否重合、预付款何时收到、票据何时到期。表中把平均占款与全年现金余额作数量级比较，目的是确定哪家公司更需要做逐月资金测算。该情景没有给出发生概率，也不代表对下一年度业绩的预测。',
        '两组测试应分别使用。若销售放缓同时造成库存增加和价格下调，收入、成本和减值准备需要一起重估。把两个静态结果直接相加，可能把同一批库存的跌价影响计算两次。更稳妥的复核方法是锁定受影响的产品和客户，先重算交付数量及单价，再重排采购付款和销售收款。');
        start('估值核对：相同市盈率意味着什么');
        p('为了把经营差异放在同一把尺子上，可以暂时移除股价，反过来问，同样给一元盈利多少定价，会隐含怎样的销售与净资产定价？以下将两家企业的假设市盈率都设为 15 倍，只使用 2025 年度归母净利润和年末归母权益。这个倍数用于演示指标换算，不代表市场价格、合理区间或目标价。');
        chapter.append(matrix(['同一盈利定价假设','宁德时代','德赛西威'],[
            ['假设归母市盈率（倍）','15.00','15.00'],
            ['隐含市销率（倍）',fmt(15*a.m),fmt(15*b.m)],
            ['隐含期末市净率（倍）',fmt(15*a.profit/a.equity),fmt(15*b.profit/b.equity)],
            ['同一假设市值下的扣非市盈率（倍）',fmt(15*a.profit/a.adjusted),fmt(15*b.profit/b.adjusted)]
        ]));
        p('假设市值等于归母净利润乘以固定倍数，再分别除以收入、期末归母权益和扣非归母净利润。即便两家公司每一元利润获得同样的价格，宁德时代每一元销售对应的隐含价格仍超过德赛西威的两倍。差额来自两家公司将收入转化为股东利润的能力。用同一市销率对两家公司定价，实际上对它们未来的利润率收敛作出了很强的假设。',
        '市净率的分母采用年末账面价值，不能直接拿前文的平均权益回报率与假设市盈率相乘。增资发生在年末附近时，期末账面价值已经完全反映新资金，但利润还没有覆盖一整年的资本使用。这也是为什么比较处在不同扩产阶段的公司时，账面估值要同时参考闲置现金、在建工程和已投产资产。',
        '改用扣非归母净利润后，两家公司的隐含倍数上升幅度不同。若基金希望把这套换算用于实际估值，应固定同一交易日，核对各类股份的数量、币种、市场价格与汇率，统一总市值和盈利期间，再单独评估分部业务的可比范围。尤其需要避免把不同市场的市值重复计入，或将年末股本与其他日期的未经调整股价混用。');
        start('投后跟踪：哪些新证据会改变判断');
        sub('第一份底稿　从出货量回到客户验收');
        p('对电池业务，把期末库存中金额最大的批次按客户需求、运输途中、尚待验收、通用备货分栏。每一栏都保留生产日期、预计交付时间和期后实际进度。若产销差收窄，客户验收同步加快，且没有伴随大额折价或质量索赔，备货具有订单支撑的判断会更可信。若实物库存下降主要由降价清库带动，则应同时下调对单位毛利的预期。',
        '对汽车电子业务，从新增定点中抽取不同量产月份的车型，列出目标销量、实际销量、选配比例和单车配套金额。先用整车实际销量乘以选配比例估算配套量，再与发货和客户签收核对。即使车型销量达到目标，若相关功能只进入高配版，供应商实际可获得的收入仍有可能明显低于定点时测算值。');
        sub('第二份底稿　拆开供应商信用与客户回款');
        p('在每个月末同时记录经营性应收、票据到期、应付和预收的变化，另列附有追索安排的贴现或转让。把销售端提前回款带来的现金改善与供应商延后收款提供的资金分开。若销售增长放缓后经营现金依然稳健，且主要来自客户按约支付，现金质量的判断就比单纯依赖延长账期更有支撑。',
        '对于回款偏慢的项目，可要求投资经理在月报中附上逾期原因及最近一次对账结果。客户仍在办理验收、结算价格尚有争议和客户支付能力转弱，三种情况可能产生相似的账龄，却对应完全不同的行动。前两种需要交付或商务团队解决，第三种需要复核信用额度和损失准备。');
        sub('第三份底稿　跟踪每一批新增资本的去向');
        p('将募集资金到账、设备预付、在建工程、转固、首批量产和首次稳定回款排在同一张表中。对仍处于建设期的项目，重点核对实际支出是否超预算。对已经转固的项目，重点核对折旧开始后每月良品产出和单套毛利。对已经量产的项目，再比较经营现金与原立项测算的差额。这样可以区分进度延迟、成本超支和订单不足。',
        '本次对比可以支持两项不同的复核优先级。宁德时代先核对产销差和供应商结算对现金的影响，再看单位利润能否维持。德赛西威先核对智能驾驶新增收入带来的毛利及回款，再看新增资产能否提高使用效率。在缺少同一估值日的股价、股本及可比预测口径时，不能由此推出哪家股票更便宜。');
        const refs = tag('section',null,'rs-citations');
        refs.append(tag('h2','资料来源与复算说明'));
        const list = tag('ol');
        for (const co of issuers) {
            for (const year of [2025,2024]) {
                const li=tag('li');
                li.append(link(year===2025?co.url:co.prior,co.name+'（'+co.code+'）'+year+' 年年度报告全文'));
                li.append(document.createTextNode(year===2025?'　主要会计数据、管理层讨论与分析、合并报表及附注。':'　核对上年业务构成及年初应收、存货和应付余额。'));
                list.append(li);
            }
        }
        refs.append(list,tag('p','宁德时代财务报表原表金额为人民币千元，德赛西威为人民币元。正文将两者换算为亿元。表中“宁德”“德赛”分别指宁德时代与德赛西威。分析截面为 2025 年末，不含后续期间业绩或实时行情。'));
        editor.append(refs);
        return true;
    }
    window.peerStudy = Object.freeze({scope,preset,matches,dupont,render,link});
})();
