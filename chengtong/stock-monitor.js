// The quote catalogue also supplies the exit reminder form. Watchlist edits
// change membership only and never replace prices in existing reminder rules.
window.mountStockMonitor = function (holdings, prefix) {
    'use strict';
    const $ = id => document.getElementById(id);
    const root = $('monitorHoldingsCard');
    const scroller = root.querySelector('.monitor-stock-scroll');
    const body = scroller.querySelector('tbody');
    const scopes = root.querySelectorAll('[data-stock-scope]');
    const dialog = $('stockMonitorDialog');
    const info = $('stockInfoDialog');
    const form = $('watchForm');
    const lookup = $('stockLookup');
    const choices = $('watchChoices');
    const owned = $('watchOwned');
    const watchKey = prefix + 'watch-stocks';
    const ownedKey = prefix + 'positions';
    const catalogue = new Map(holdings.map(stock => [stock.symbol, stock]));
    const defaultList = holdings.filter(stock => stock.defaultWatch).map(({symbol}) => ({symbol}));
    const stockColors = ['bg-blue-100 text-blue-700','bg-green-100 text-green-700','bg-purple-100 text-purple-700',
        'bg-orange-100 text-orange-700','bg-red-100 text-red-700','bg-cyan-100 text-cyan-700'];
    const labels = ['最新价', '开盘价', '收盘价', '今日涨跌幅', '今日成交量', '预警状态'];
    const money = new Intl.NumberFormat('zh-CN', {minimumFractionDigits:2, maximumFractionDigits:2});
    const volume = new Intl.NumberFormat('zh-CN', {minimumFractionDigits:1, maximumFractionDigits:4});
    const missing = '—';
    let scope = 'all', selected = null, editing = null;
    function el(tag, text, cls) {
        const element = document.createElement(tag);
        if (text != null) element.textContent = text;
        if (cls) element.className = cls;
        return element;
    }
    function action(text, onClick, cls) {
        const button = el('button',text,cls);
        button.type = 'button';
        button.onclick = onClick;
        return button;
    }
    function read(key, fallback) {
        try {
            const list = JSON.parse(localStorage.getItem(key));
            return Array.isArray(list) ? list : fallback;
        } catch { return fallback; }
    }
    const getList = () => read(watchKey, defaultList).filter(entry => entry && typeof entry.symbol === 'string');
    const positions = () => new Set(read(ownedKey, []));
    const resolve = entry => catalogue.get(entry.symbol) || entry;
    const active = list => list.filter(item => !item.removed);
    function error(container, message, field) {
        container.querySelector('.watch-error').textContent = message;
        if (field) field.focus();
    }
    function save(container, rows, positionChange) {
        try {
            const original = localStorage.getItem(watchKey);
            if (rows) localStorage.setItem(watchKey, JSON.stringify(rows));
            if (positionChange) {
                try { localStorage.setItem(ownedKey, JSON.stringify([...positionChange])); }
                catch (e) {
                    if (rows) {
                        if (original === null) localStorage.removeItem(watchKey);
                        else localStorage.setItem(watchKey, original);
                    }
                    throw e;
                }
            }
        } catch {
            error(container, '未能保存更改，请检查当前浏览器的存储权限和可用空间。');
            return;
        }
        container.close();
        render();
    }
    function prices(stock) {
        const amount = n => n == null ? missing : money.format(n / 100);
        const change = stock.change == null ? missing :
            (stock.change > 0 ? '+' : '') + stock.change.toFixed(2) + '%';
        return [amount(stock.cents), amount(stock.open), amount(stock.close), change,
            stock.volume == null ? missing : volume.format(stock.volume) + '万股', stock.status];
    }
    function openInfo(stock, remove) {
        const name = stock.name, symbol = stock.symbol;
        const content = $('stockInfo'), actions = $('stockInfoActions');
        content.replaceChildren();
        actions.replaceChildren();
        error(info, '');
        if (remove) {
            $('stockInfoHeading').textContent = '移除监控';
            content.append(el('p', '确认将' + name + '（' + symbol + '）移出监控列表？'),
                el('p','会保留持仓登记和退出提醒，之后可重新添加。','watch-note'));
            const confirm = action('确认移除', () => {
                const rows = getList().map(row => row.symbol === symbol ? {...row, removed:true} : row);
                save(info, rows);
            }, 'watch-danger');
            confirm.id = 'confirmRemoveWatch';
            actions.append(action('取消', () => info.close()), confirm);
        } else {
            $('stockInfoHeading').textContent = name + ' · 持仓异动详情';
            const fields = el('dl',null,'watch-fields');
            const values = prices(stock);
            const sample = catalogue.has(symbol);
            const facts = [['证券代码',symbol], ['行情来源',sample?'示例行情 · 收盘快照':'手动录入']];
            labels.forEach((label,i) => facts.push([label,values[i] + (i<3 && values[i]!==missing ? ' 元/股':'')]));
            if (!sample && stock.previous != null) facts.push(['昨收价',money.format(stock.previous / 100) + ' 元/股']);
            for (const [label,value] of facts) {
                const field = el('div');
                field.append(el('dt', label), el('dd', value));
                fields.append(field);
            }
            content.append(fields);
            const registered = positions().has(symbol);
            if (!sample) actions.append(action('编辑行情', () => { info.close(); openForm(stock); }));
            actions.append(action(registered ? '从我的持仓移除' : '登记为我的持仓', () => {
                const set = positions();
                if (registered) set.delete(symbol); else set.add(symbol);
                save(info, null, set);
            }), action('关闭', () => info.close(), 'watch-primary'));
        }
        info.showModal();
    }
    function makeRow(stock,index) {
        const row = el('tr',null,'table-row-hover');
        row.dataset.symbol = stock.symbol;
        const first = el('td');
        const identity = el('div',null,'stock-identity');
        const avatar = el('span',Array.from(stock.name)[0],'stock-avatar ' + stockColors[index % stockColors.length]);
        avatar.setAttribute('aria-hidden','true');
        const name = el('span',stock.name,'stock-name');
        name.title = stock.name;
        const subject = el('span');
        subject.append(name, el('small',stock.symbol));
        identity.append(avatar,subject);
        first.append(identity);
        row.append(first);
        const readings = prices(stock);
        for (let n=0;n<5;n++) {
            const field = el('td',readings[n]);
            if (n===3) field.className = stock.change > 0 ? 'quote-up' : stock.change < 0 ? 'quote-down' : 'quote-steady';
            row.append(field);
        }
        const status = el('td');
        const tone = stock.status==='正常' ? 'normal' : stock.status==='异常放量下跌' ? 'danger' :
            catalogue.has(stock.symbol) ? 'notice' : 'neutral';
        status.append(el('span',stock.status,'stock-status ' + tone));
        const controls = el('td');
        const detail = action('查看', () => openInfo(stock,false));
        const remove = action('移除', () => openInfo(stock,true));
        detail.setAttribute('aria-label','查看' + stock.name + '行情详情');
        remove.setAttribute('aria-label','移除' + stock.name + '监控');
        controls.append(detail,remove);
        row.append(status,controls);
        return row;
    }
    const pan = root.querySelector('.stock-pan');
    function updateArrows() {
        const max = scroller.scrollWidth - scroller.clientWidth;
        pan.hidden = max <= 1;
        $('stockLeft').disabled = scroller.scrollLeft <= 1;
        $('stockRight').disabled = scroller.scrollLeft >= max-1;
    }
    for (const [id,dir] of [['stockLeft',-1],['stockRight',1]]) {
        $(id).onclick = () => scroller.scrollBy({left:dir*Math.max(128,scroller.clientWidth-272),
            behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    scroller.addEventListener('scroll',updateArrows,{passive:true});
    new ResizeObserver(updateArrows).observe(scroller);
    function render(reset=false) {
        const set = positions();
        const stocks = active(getList()).filter(row => scope==='all' || set.has(row.symbol)).map(resolve);
        body.replaceChildren(...stocks.map(makeRow));
        const sample = stocks.filter(s => catalogue.has(s.symbol)).length;
        const source = !sample ? '手动录入' : sample===stocks.length ? '示例行情' : '示例及手动行情';
        $('monitorStockCount').textContent = stocks.length + ' 只' + (stocks.length ? ' · ' + source : '');
        scroller.hidden = !stocks.length;
        root.querySelector('.stock-empty').hidden = !!stocks.length;
        scopes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.stockScope===scope)));
        if (reset) { scroller.scrollLeft=0; scroller.scrollTop=0; }
        updateArrows();
    }
    scopes.forEach(b => b.onclick = () => { scope=b.dataset.stockScope; render(true); });
    function selectStock(stock, button) {
        selected = stock;
        for (const choice of choices.querySelectorAll('button')) choice.setAttribute('aria-pressed', String(choice===button));
        const registered = positions().has(stock.symbol);
        owned.checked = registered || scope==='positions';
        owned.disabled = owned.checked;
        $('confirmWatch').disabled = false;
        error(dialog,'');
    }
    function showChoices() {
        const rows = getList(), set = positions();
        const watching = new Set(active(rows).map(item => item.symbol));
        const canAdd = s => !watching.has(s.symbol) || (scope==='positions' && !set.has(s.symbol));
        const q = lookup.value.trim().toUpperCase();
        const all = new Map([...rows.filter(r=>r.removed), ...holdings, ...rows].map(r => [r.symbol,resolve(r)]));
        const matches = [...all.values()].filter(s => !q || s.name.toUpperCase().includes(q) || s.symbol.includes(q));
        selected = null;
        owned.checked = owned.disabled = scope==='positions';
        $('confirmWatch').disabled = true;
        choices.replaceChildren();
        for (const stock of matches.sort((a,b)=>Number(canAdd(b))-Number(canAdd(a)))) {
            const available = canAdd(stock);
            const option = action(null, () => selectStock(stock,option), 'stock-choice');
            option.append(el('span',stock.name), el('small',stock.symbol),
                el('span', !available ? '已监控' : watching.has(stock.symbol) ? '可登记' : catalogue.has(stock.symbol) ? '示例行情':'手动录入','choice-note'));
            option.dataset.symbol = stock.symbol;
            option.disabled = !available;
            option.setAttribute('aria-pressed','false');
            choices.append(option);
        }
        if (!matches.length) {
            choices.append(el('p','未找到匹配股票。'),action('自定义录入', () => setMode(true), 'watch-custom-link'));
        }
        if (q && matches.length===1 && canAdd(matches[0])) selectStock(matches[0],choices.firstElementChild);
        choices.scrollTop=0;
    }
    function inferMarket(code) {
        const suffix = code.match(/\.(SH|SZ|BJ)$/);
        return suffix ? suffix[1] : /^[03]/.test(code) ? 'SZ' : /^[489]/.test(code) ? 'BJ' : 'SH';
    }
    function setMode(manual) {
        $('watchLookupPanel').hidden = manual;
        $('watchCustomPanel').hidden = !manual;
        $('lookupWatch').setAttribute('aria-pressed', String(!manual));
        $('manualWatch').setAttribute('aria-pressed', String(manual));
        error(dialog,'');
        if (!manual) { showChoices(); lookup.focus(); return; }
        selected = null;
        owned.checked = owned.disabled = scope==='positions';
        $('confirmWatch').disabled=false;
        const q=lookup.value.trim().toUpperCase();
        if (!editing && q && !$('watchCode').value && !$('watchName').value) {
            if (/^\d{6}(?:\.(SH|SZ|BJ))?$/.test(q)) {
                $('watchCode').value=q.slice(0,6);
                $('watchMarket').value=inferMarket(q);
            } else $('watchName').value=lookup.value.trim().slice(0,24);
        }
        if (dialog.open) $('watchCode').focus();
    }
    const quoteFields = {watchLast:'cents',watchOpen:'open',watchClose:'close',watchPrevious:'previous',watchVolume:'volume'};
    function openForm(existing=null) {
        editing=existing;
        form.reset();
        $('watchTitle').textContent=editing?'编辑股票行情':'新增股票监控';
        $('confirmWatch').textContent=editing?'保存':'确认添加';
        $('watchModes').hidden = owned.parentNode.hidden = !!editing;
        $('watchCode').disabled = $('watchMarket').disabled = !!editing;
        if (editing) {
            const [code,market]=existing.symbol.split('.');
            $('watchCode').value=code; $('watchMarket').value=market;
            $('watchName').value=existing.name;
            for (const [field,key] of Object.entries(quoteFields)) {
                $(field).value = existing[key]==null ? '' : existing[key]/(key==='volume'?1:100);
            }
        }
        setMode(!!editing);
        dialog.showModal();
        (editing?$('watchLast'):lookup).focus();
    }
    function customEntry() {
        const codeInput=$('watchCode'), nameInput=$('watchName');
        const raw=codeInput.value.trim().toUpperCase(), name=nameInput.value.trim();
        if (!/^\d{6}(?:\.(SH|SZ|BJ))?$/.test(raw))
            return error(dialog,'请输入六位股票代码，例如 600000。',codeInput);
        const symbol=raw.slice(0,6)+'.'+$('watchMarket').value;
        if (raw.length>6 && symbol!==raw) return error(dialog,'股票代码后缀应与交易市场一致。',$('watchMarket'));
        if (!name) return error(dialog,'请输入股票名称。',nameInput);
        if (catalogue.has(symbol)) return error(dialog,'该股票已收录，请在「选择股票」中按代码添加或查看监控状态。',codeInput);
        const row={symbol,name};
        for (const [field,key] of Object.entries(quoteFields)) {
            const input=$(field), isVolume=key==='volume';
            const n=input.valueAsNumber;
            if (input.validity.badInput || (input.value && (!input.validity.valid ||
                !Number.isSafeInteger(Math.round(n*(isVolume?10000:100)))))) {
                return error(dialog,isVolume?'成交量须为非负数，最多四位小数。':'价格须大于零，最多两位小数。',input);
            }
            row[key]=input.value==='' ? null : isVolume ? n : Math.round(n*100);
        }
        if (row.cents==null) row.cents=row.close;
        row.change = row.cents && row.previous ? Math.round((row.cents-row.previous)*10000/row.previous)/100 : null;
        row.status = row.cents==null?'待补充行情':'手动录入';
        return row;
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        const manual = !$('watchCustomPanel').hidden;
        const stock = manual ? customEntry() : selected;
        if (!stock) return;
        const rows=getList(), set=positions();
        const found=rows.find(item => item.symbol===stock.symbol);
        if (editing) {
            if (!found || found.removed) return error(dialog,'这只股票已移出监控，请重新添加。');
            save(dialog,rows.map(r=>r===found?stock:r));
            return;
        }
        if (found && !found.removed && !(scope==='positions' && !manual && !set.has(stock.symbol)))
            return error(dialog,'这只股票已在监控列表中。');
        const entry=catalogue.has(stock.symbol) ? {symbol:stock.symbol} : {...stock,removed:false};
        if (owned.checked) set.add(stock.symbol);
        save(dialog, [entry, ...rows.filter(item=>item.symbol!==stock.symbol)], owned.checked?set:null);
        if (!dialog.open) { scroller.scrollLeft=0; scroller.scrollTop=0; }
    });
    $('addWatchStock').onclick=()=>openForm();
    $('lookupWatch').onclick=()=>setMode(false);
    $('manualWatch').onclick=()=>setMode(true);
    $('watchCode').oninput=e=>{ $('watchMarket').value=inferMarket(e.target.value.trim().toUpperCase()); };
    lookup.oninput=()=>{ error(dialog,''); showChoices(); };
    for (const popup of [dialog,info]) {
        popup.querySelectorAll('[data-dismiss-watch]').forEach(button=>button.onclick=()=>popup.close());
        popup.addEventListener('click',event=>{ if(event.target===popup) popup.close(); });
    }
    window.addEventListener('storage', event => {
        if (!event.key || event.key===watchKey || event.key===ownedKey) {
            render();
            if (dialog.open && !$('watchLookupPanel').hidden) showChoices();
        }
    });
    render();
};

