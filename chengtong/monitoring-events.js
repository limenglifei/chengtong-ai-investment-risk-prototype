(() => {
    'use strict';
    const root = document.getElementById('monitorEvents');
    if (!root || root.querySelector('#mev-heading')) return;

    const dimensions = { all: '全部', policy: '政策舆情', geo: '地缘事件', enterprise: '重点企业' };
    const events = [
        {
            id: 'asean-fta-announcement', category: 'geo', date: '2026-11-16',
            title: '中国与东盟公布自贸区升级议定书生效日期', brief: '双方在马尼拉宣布，3.0 版升级议定书自 2026 年 12 月 1 日起实施。',
            source: '商务部新闻办公室 · 国际司负责人答记者问',
            url: 'https://www.mofcom.gov.cn/xwfb/sjfzrfb/art/2026/art_6f60762e184145c4beda3aa4c692c260.html',
            subject: '中国与东盟、跨境贸易及区域供应链',
            evidence: '商务部介绍了数字经济、绿色经济与供应链合作等新安排。其中，贸易便利化合作涵盖电子发票、电子支付和电子提单。',
            impact: '对东盟有进出口业务的企业，可逐国评估电子单据互认对报关和结算流程的影响。',
            review: '核对目的市场的实施通知、适用业务及单据要求。'
        },
        {
            id: 'tsmc-2026q3', category: 'enterprise', date: '2026-10-15',
            title: '台积电公布 2026 年第三季度财务报告', brief: '第三季度合并营收约 1.49 万亿元新台币，每股收益 29.43 元新台币。',
            source: '台积电 · 季度业绩新闻稿',
            url: 'https://pr.tsmc.com/chinese/news/3346',
            subject: '台积电、半导体晶圆代工',
            evidence: '公司在 10 月 15 日披露截至 9 月末的单季业绩，税后净利润约 7631 亿元新台币。',
            impact: '跟踪晶圆代工行业时，可把季度营收和毛利率与公司此前指引分别对照。',
            review: '核对报表币种、季度口径和各制程营收占比。'
        },
        {
            id: 'iea-emergency-reserves', category: 'geo', date: '2026-03-11',
            title: '国际能源署成员国同意释放 4 亿桶应急石油储备', brief: '32 个成员国决定采取集体行动，应对中东冲突造成的石油供应中断。',
            source: '国际能源署（IEA）· 新闻稿',
            url: 'https://www.iea.org/news/iea-member-countries-to-carry-out-largest-ever-oil-stock-release-amid-market-disruptions-from-middle-east-conflict',
            subject: '国际原油、霍尔木兹海峡、石油进口企业',
            evidence: '国际能源署表示，成员国一致同意向市场提供应急库存。具体投放时间由各国根据本国情况安排。',
            impact: '原油进口企业评估采购成本时，需要区分公布的释放规模和已经进入市场的实际供应量。',
            review: '跟踪各国投放批次，并与现货交付地、油种和交货时间核对。'
        },
        {
            id: 'byd-sic-chip', category: 'enterprise', date: '2025-03-26',
            title: '比亚迪披露超级 e 平台碳化硅芯片参数', brief: '公司介绍了 1500 伏耐压功率芯片在乘用车高压系统中的应用。',
            source: '比亚迪 · 企业新闻',
            url: 'https://www.byd.com/cn/news/2025/detail569',
            subject: '比亚迪、车规级功率半导体',
            evidence: '比亚迪在 3 月 26 日发布技术说明。3 月 17 日亮相的超级 e 平台采用千伏级高压架构，所用功率芯片的耐压等级为 1500 伏。',
            impact: '对比车型平台时，系统工作电压和芯片耐压等级是两项不同的技术参数。',
            review: '核对具体车型的标配器件、适配充电设施及测试条件。'
        },
        {
            id: 'catl-tener', category: 'enterprise', date: '2024-04-09',
            title: '宁德时代发布天恒储能系统', brief: '公司披露新产品单箱容量和集装箱规格。',
            source: '宁德时代 · 企业新闻', url: 'https://www.catl.com/news/7944.html',
            subject: '宁德时代、储能设备',
            evidence: '据宁德时代发布的产品资料，一个标准 20 英尺集装箱可容纳 6.25 兆瓦时的储能系统。',
            impact: '评估电站布置时，单箱容量会影响箱体数量和场地需求。',
            review: '结合实际项目的可用容量、占地和质保条款复核设备参数。'
        },
        {
            id: 'red-sea-trade', category: 'geo', date: '2024-03-07',
            title: '红海航运受扰，苏伊士运河贸易量下降', brief: '国际货币基金组织公布 2024 年前两个月的航运观察。',
            source: '国际货币基金组织（IMF） · 研究文章（英文）',
            url: 'https://www.imf.org/en/Blogs/Articles/2024/03/07/Red-Sea-Attacks-Disrupt-Global-Trade',
            subject: '红海、苏伊士运河、国际航运',
            evidence: '根据 IMF 对 PortWatch 数据的分析，2024 年 1—2 月通过苏伊士运河的贸易量较上年同期减少约一半，部分船舶转而绕行好望角。',
            impact: '绕行会拉长海运交付周期，进出口货物的到港月份也可能随之变化。',
            review: '核对受影响订单的实际航线、计划到港日期和库存覆盖天数。'
        },
        {
            id: 'ev-tax', category: 'policy', date: '2023-06-21',
            title: '新能源汽车购置税减免政策延续至2027年', brief: '财政部、税务总局、工业和信息化部公布分阶段减免安排。',
            source: '财政部、税务总局、工业和信息化部公告 2023 年第 10 号',
            url: 'https://www.miit.gov.cn/jgsj/zbys/wjfb/art/2023/art_eda11413329c4071ac3257da3615ed3b.html',
            subject: '新能源汽车、整车制造与零部件',
            evidence: '2024—2025 年购置符合条件的车辆可免征购置税，新能源乘用车每辆最多免税 3 万元。2026—2027 年改为减半征收，新能源乘用车每辆最多减税 1.5 万元。',
            impact: '比较不同时段的购车税负时，需要同时考虑购置日期、适用车型及减税限额。',
            review: '核对开票日期、适用车型目录与销售价格，观察订单是否跨期。'
        },
        {
            id: 'rrr-cut', category: 'policy', date: '2022-11-26',
            title: '央行降准0.25个百分点', brief: '人民银行测算本次下调释放长期资金约 5000 亿元。',
            source: '新华社 · 中国政府网刊载',
            url: 'https://app.www.gov.cn/govdata/gov/202211/26/494644/article.html',
            subject: '银行、实体企业融资',
            evidence: '新华社报道，人民银行于 2022 年 11 月 25 日宣布降准，12 月 5 日生效。已按 5% 执行存款准备金率的金融机构除外。',
            impact: '长期资金供给增加，可结合当期资金利率和信贷投放观察传导。',
            review: '将政策生效日与同期资金价格、企业新增授信和实际融资成本对照。'
        }
    ];

    function element(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    const dialog = element('dialog', 'mev-dialog');
    dialog.id = 'mev-event-detail';
    dialog.setAttribute('aria-labelledby', 'mev-event-title');
    const panel = element('div', 'mev-dialog-panel');
    dialog.append(panel);

    function showEvent(event) {
        const head = element('div', 'mev-dialog-head');
        const meta = element('div', 'mev-meta');
        const date = element('time', null, event.date);
        date.dateTime = event.date;
        meta.dataset.eventCategory = event.category;
        meta.append(element('span', 'mev-category', dimensions[event.category]), date);
        const close = element('button', 'mev-close', '返回列表');
        close.type = 'button';
        close.addEventListener('click', () => dialog.close());
        head.append(meta, close);

        const title = element('h2', 'mev-dialog-title', event.title);
        title.id = 'mev-event-title';
        title.tabIndex = -1;
        const facts = element('dl', 'mev-detail');
        for (const [label, value] of [
            ['关联对象', event.subject], ['事件摘要', event.evidence],
            ['影响观察', event.impact], ['待核事项', event.review]
        ]) {
            const field = element('div', 'mev-field');
            field.append(element('dt', null, label), element('dd', null, value));
            facts.append(field);
        }
        const source = element('div', 'mev-source');
        const attribution = element('div');
        attribution.append(element('p', 'mev-source-label', '信息来源'), element('p', 'mev-source-name', event.source));
        const label = '查看原文';
        const link = element('a', 'mev-source-link', label);
        link.href = event.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', label + '（在新标签页打开）');
        const arrow = element('span', null, '↗');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(arrow);
        source.append(attribution, link);
        panel.replaceChildren(head, title, facts, source);
        dialog.showModal();
        dialog.scrollTop = 0;
        title.focus({preventScroll: true});
    }

    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });

    function eventRow(event) {
        const item = element('div', 'mev-row');
        item.dataset.eventId = event.id;
        item.dataset.eventCategory = event.category;
        item.dataset.sourceUrl = event.url;
        item.dataset.publisher = event.source;
        const summary = element('button', 'mev-summary');
        summary.type = 'button';
        summary.setAttribute('aria-haspopup', 'dialog');
        summary.setAttribute('aria-controls', dialog.id);
        summary.setAttribute('aria-label', '查看详情，' + event.title);
        summary.addEventListener('click', () => showEvent(event));
        const stamp = element('span', 'mev-stamp');
        const time = element('time', null, event.date);
        time.dateTime = event.date;
        stamp.append(time);
        const copy = element('span', 'mev-copy');
        copy.append(element('strong', null, event.title), element('span', 'mev-brief', event.brief));
        const object = element('span', 'mev-object', '关联 · ' + event.subject);
        const view = element('span', 'mev-view', '查看详情');
        const chevron = element('span', 'mev-chevron');
        chevron.setAttribute('aria-hidden', 'true');
        view.append(chevron);
        summary.append(stamp, element('span', 'mev-category', dimensions[event.category]), copy, object, view);
        item.append(summary);
        return item;
    }

    const header = element('header', 'mev-header');
    const heading = element('h3', null, '事件信息流');
    heading.id = 'mev-heading';
    const count = element('span', 'mev-count');
    count.setAttribute('role', 'status');
    header.append(heading, count);
    const filters = element('div', 'mev-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', '监测事件维度');
    const feed = element('div', 'mev-feed');
    feed.id = 'mev-feed';
    feed.setAttribute('role', 'region');
    feed.setAttribute('aria-labelledby', heading.id);
    const rows = events.map(eventRow);
    feed.append(...rows);
    const rowLimit = 5;
    let visibleRows = [];

    function fitFeed() {
        if (visibleRows.length <= rowLimit) {
            feed.style.maxHeight = '';
            return;
        }
        // Titles and summaries wrap differently as the available width changes.
        const first = visibleRows[0].getBoundingClientRect();
        const last = visibleRows[rowLimit - 1].getBoundingClientRect();
        const height = last.bottom - first.top;
        if (height > 0) feed.style.maxHeight = height + 'px';
    }
    const rowSizes = new ResizeObserver(fitFeed);
    for (const row of rows) rowSizes.observe(row);

    function showCategory(category) {
        for (const row of rows) {
            row.hidden = category !== 'all' && row.dataset.eventCategory !== category;
        }
        visibleRows = rows.filter(row => !row.hidden);
        if (visibleRows.length > rowLimit) feed.tabIndex = 0;
        else feed.removeAttribute('tabindex');
        fitFeed();
        feed.scrollTop = 0;
        for (const button of filters.children) {
            button.setAttribute('aria-pressed', String(button.dataset.eventFilter === category));
        }
        count.textContent = '共 ' + visibleRows.length + ' 条事件';
    }
    for (const [key, label] of Object.entries(dimensions)) {
        const button = element('button', 'mev-filter', label);
        button.type = 'button';
        button.dataset.eventFilter = key;
        button.setAttribute('aria-controls', feed.id);
        button.addEventListener('click', () => showCategory(key));
        filters.append(button);
    }
    root.prepend(header);
    root.append(filters, feed, dialog);
    showCategory('all');
})();
