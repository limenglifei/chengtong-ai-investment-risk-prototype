(() => {
    'use strict';
    const root = document.getElementById('monitorEvents');
    if (!root || root.querySelector('#mev-heading')) return;

    const dimensions = { all: '全部', policy: '政策舆情', geo: '地缘事件', enterprise: '重点企业' };
    const events = [
        {
            id: 'shipping-route', category: 'geo', date: '2026-12-11', dateType: '演练日期',
            title: '主要航线绕行，设备交付周期承压', brief: '比较替代航线的运费、航程与项目交付节点。',
            source: '地缘情景样本 · 航线受阻', subject: '国际航运、海岳装备（模拟项目）',
            evidence: '情景假设主要航线临时调整，两批设备需要改用更长的运输路线。',
            impact: '交期延长可能推迟到货验收与回款，运费变化还取决于贸易条款。',
            review: '核对在途批次、替代运价及合同中承担运费的一方。'
        },
        {
            id: 'storage-purchase', category: 'enterprise', date: '2026-12-10', dateType: '演练日期',
            title: '星港储能更新美元采购计划', brief: '新增采购计划改变了付款时点，需要与美元回款匹配。',
            source: '模拟企业月报 · 采购计划', subject: '星港储能（模拟项目）、美元采购',
            evidence: '样例月报将一笔进口部件采购的付款窗口提前到下一统计期。',
            impact: '当期净美元支出可能增加，资金准备时间缩短。',
            review: '将付款日与已签合同、美元回款及套保到期日逐一核对。'
        },
        {
            id: 'energy-supply', category: 'geo', date: '2026-12-09', dateType: '演练日期',
            title: '能源供应扰动推高原油情景报价', brief: '沿原油、化工原料和运输成本追踪可能的行业传导。',
            source: '地缘情景样本 · 能源供应', subject: '原油、化工原料、物流运输',
            evidence: '情景假设能源出口短期受限，进口商转向备选货源和运输路线。',
            impact: '原油报价变化可能通过运费和原料采购影响成本，长协定价会改变传导速度。',
            review: '分别核对长协与现货采购占比、结算周期以及成本能否向下游转移。'
        },
        {
            id: 'equipment-delivery', category: 'enterprise', date: '2026-12-08', dateType: '演练日期',
            title: '海岳装备进入项目验收窗口', brief: '结合验收里程碑，跟踪尾款回收及资金安排。',
            source: '模拟投后记录 · 项目进度', subject: '海岳装备（模拟项目）、应收款',
            evidence: '样例进度记录显示本批设备进入客户验收阶段，尾款取决于验收确认。',
            impact: '验收时间变化可能改变预计回款月份及短期资金需求。',
            review: '核查验收记录、开票条件和尾款支付期限。'
        },
        {
            id: 'ev-tax', category: 'policy', date: '2023-06-19', dateType: '公告落款',
            title: '新能源汽车购置税减免政策延续至2027年', brief: '财政部、税务总局、工业和信息化部公布分阶段减免安排。',
            source: '财政部、税务总局、工业和信息化部公告 2023 年第 10 号',
            url: 'https://m.mof.gov.cn/czxw/202306/t20230620_3891500.htm',
            subject: '新能源汽车、整车制造与零部件',
            evidence: '2024—2025 年购置符合条件的车辆可免征购置税，新能源乘用车每辆最多免税 3 万元。2026—2027 年改为减半征收，新能源乘用车每辆最多减税 1.5 万元。',
            impact: '比较不同时段的购车税负时，需要同时考虑购置日期、适用车型及减税限额。',
            review: '核对开票日期、适用车型目录与销售价格，观察订单是否跨期。'
        },
        {
            id: 'rrr-cut', category: 'policy', date: '2022-12-05', dateType: '政策生效',
            title: '央行降准0.25个百分点', brief: '人民银行测算本次下调释放长期资金约 5000 亿元。',
            source: '中国人民银行公告及答记者问 · 北京市地方金融管理局转载',
            url: 'https://jrj.beijing.gov.cn/jrgzdt/202211/t20221128_2866789.html',
            subject: '银行、实体企业融资',
            evidence: '此次调整覆盖适用的金融机构，已按 5% 执行存款准备金率的机构除外。',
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

    function eventRow(event) {
        const item = element('details', 'mev-row');
        item.dataset.eventId = event.id;
        item.dataset.eventCategory = event.category;
        const summary = element('summary', 'mev-summary');
        const stamp = element('span', 'mev-stamp');
        const time = element('time', null, event.date);
        time.dateTime = event.date;
        stamp.append(time, element('small', null, event.dateType));
        const copy = element('span', 'mev-copy');
        copy.append(element('strong', null, event.title), element('span', 'mev-brief', event.brief));
        const chevron = element('span', 'mev-chevron');
        chevron.setAttribute('aria-hidden', 'true');
        const object = element('span', 'mev-object', '关联 · ' + event.subject);
        summary.append(stamp, element('span', 'mev-category', dimensions[event.category]), copy, object, chevron);

        const body = element('dl', 'mev-detail');
        const source = event.url ? element('a', null, event.source) : event.source;
        if (event.url) {
            source.href = event.url;
            source.target = '_blank';
            source.rel = 'noopener noreferrer';
        }
        const facts = [
            ['信息来源', source], ['关联对象', event.subject], ['事件摘要', event.evidence],
            ['影响观察', event.impact], ['待核事项', event.review]
        ];
        for (const [label, value] of facts) {
            const field = element('div', 'mev-field');
            const description = element('dd');
            description.append(value);
            field.append(element('dt', null, label), description);
            body.append(field);
        }
        item.append(summary, body);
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
    const rows = events.map(eventRow);
    feed.append(...rows);

    function showCategory(category) {
        let visibleCount = 0;
        for (const row of rows) {
            row.hidden = category !== 'all' && row.dataset.eventCategory !== category;
            if (row.hidden) row.open = false;
            else visibleCount++;
        }
        for (const button of filters.children) {
            button.setAttribute('aria-pressed', String(button.dataset.eventFilter === category));
        }
        count.textContent = '共 ' + visibleCount + ' 条事件';
    }
    for (const [key, label] of Object.entries(dimensions)) {
        const button = element('button', 'mev-filter', label);
        button.type = 'button';
        button.dataset.eventFilter = key;
        button.setAttribute('aria-controls', feed.id);
        button.addEventListener('click', () => showCategory(key));
        filters.append(button);
    }
    root.append(header, filters, feed);
    showCategory('all');
})();

