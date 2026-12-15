(() => {
    'use strict';
    const root = document.getElementById('monitorEvents');
    if (!root || root.querySelector('#mev-heading')) return;

    const taxonomy = window.monitorEventTaxonomy;
    const dimensions = Object.fromEntries(taxonomy.map(({id,title}) => [id,title]));
    const events = window.monitorEventData;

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
        summary.addEventListener('click', () => showEvent(event));
        const stamp = element('span', 'mev-stamp');
        const time = element('time', null, event.date);
        time.dateTime = event.date;
        stamp.append(time);
        const copy = element('span', 'mev-copy');
        const headline = element('span', 'mev-headline');
        const agency = event.source.split(/\s*·\s+/, 1)[0].trim();
        const publisher = element('span', 'mev-publisher', agency);
        publisher.title = '来源：' + event.source;
        headline.append(element('strong', null, event.title), publisher);
        copy.append(headline, element('span', 'mev-brief', event.brief));
        const object = element('span', 'mev-object', '关联 · ' + event.subject);
        const view = element('span', 'mev-view', '查看详情');
        const chevron = element('span', 'mev-chevron');
        chevron.setAttribute('aria-hidden', 'true');
        view.append(chevron);
        summary.append(stamp, copy, object, view);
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
    const buttons = element('div', 'mev-filter-buttons');
    const picker = element('label', 'mev-category-picker');
    picker.append(element('span', null, '事件分类'));
    const select = element('select');
    select.id = 'mev-category-select';
    picker.append(select);
    filters.append(buttons, picker);

    const feed = element('div', 'mev-feed');
    feed.id = 'mev-feed';
    feed.setAttribute('role', 'region');
    feed.setAttribute('aria-labelledby', heading.id);
    select.setAttribute('aria-controls', feed.id);

    const groups = taxonomy.map(({id,title}) => {
        const section = element('section', 'mev-group');
        section.dataset.eventGroup = id;
        const label = element('h4', 'mev-group-heading', title);
        label.id = 'mev-group-' + id;
        section.setAttribute('aria-labelledby', label.id);
        const rows = events.filter(event => event.category === id)
            .sort((a,b) => b.date.localeCompare(a.date)).map(eventRow);
        const bar = element('div', 'mev-group-bar');
        bar.append(label, element('span','mev-group-count', rows.length+' 条'));
        section.append(bar, ...rows);
        if (!rows.length) section.append(element('p', 'mev-empty', '该分类暂无事件。'));
        feed.append(section);
        return {id, section, bar, rows};
    });
    const rowLimit = 3;
    let visibleRows = [];

    // Publication dates follow Beijing time (UTC+8), even on overseas devices.
    let midnightTimer;
    function refreshToday() {
        clearTimeout(midnightTimer);
        const now = Date.now() + 8 * 3600000;
        const today = new Date(now).toISOString().slice(0, 10);
        for (const row of feed.querySelectorAll('.mev-row')) {
            const stamp = row.querySelector('.mev-stamp');
            const day = stamp.querySelector('time').dateTime;
            const badge = stamp.querySelector('.mev-new');
            if (day === today && !badge) stamp.append(element('span', 'mev-new', '新'));
            if (day !== today && badge) badge.remove();
            const title = row.querySelector('strong').textContent;
            const agency = row.querySelector('.mev-publisher').textContent;
            row.querySelector('.mev-summary').setAttribute('aria-label',
                (day === today ? '今日发布，' : '') + title + '，来源：' + agency + '，' + day + '，查看详情');
        }
        midnightTimer = setTimeout(refreshToday, 86400000 - now % 86400000);
    }

    function fitFeed() {
        if (visibleRows.length <= rowLimit) {
            feed.style.maxHeight = '';
            return;
        }
        // Measure in scroll-content coordinates so group headers and wrapped rows
        // are both included, even when the list is already scrolled.
        const last = visibleRows[rowLimit-1].getBoundingClientRect();
        if (!last.height) return;
        const height = Math.floor(last.bottom - feed.getBoundingClientRect().top + feed.scrollTop);
        if (height > 0) feed.style.maxHeight = height + 'px';
    }
    const sizes = new ResizeObserver(fitFeed);
    for (const {bar,rows} of groups) {
        sizes.observe(bar);
        for (const row of rows) sizes.observe(row);
    }

    function showCategory(category) {
        const active = groups.find(group => group.id === category);
        if (!active) return;
        visibleRows = active.rows;
        for (const group of groups) {
            group.section.hidden = group !== active;
            for (const row of group.rows) row.hidden = group.section.hidden;
        }
        if (visibleRows.length > rowLimit) feed.tabIndex = 0;
        else feed.removeAttribute('tabindex');
        feed.scrollTop = 0;
        fitFeed();
        for (const button of buttons.children) {
            button.setAttribute('aria-pressed', String(button.dataset.eventFilter === category));
        }
        select.value = category;
        count.textContent = '共 ' + visibleRows.length + ' 条事件';
    }
    for (const {id,title} of taxonomy) {
        const button = element('button', 'mev-filter', title);
        button.type = 'button';
        button.dataset.eventFilter = id;
        button.setAttribute('aria-controls', feed.id);
        button.addEventListener('click', () => showCategory(id));
        buttons.append(button);
        select.add(new Option(title, id));
    }
    select.addEventListener('change', () => showCategory(select.value));
    root.prepend(header);
    root.append(filters, feed, dialog);
    refreshToday();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshToday(); });
    window.addEventListener('pageshow', e => { if (e.persisted) refreshToday(); });
    showCategory(taxonomy[0].id);
})();
