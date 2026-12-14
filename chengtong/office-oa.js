/* OA items are read through the configured enterprise gateway. Speech stays in this tab. */
(() => {
    'use strict';
    const instances = new WeakMap();
    const demoItems = [
        {id:'demo-review', title:'投资评审会材料复核', summary:'核对项目估值假设和投委会材料目录，补充最新版本后再提交。', source:'投资管理部', priority:'高', dueAt:'今日 16:00', status:'待复核'},
        {id:'demo-budget', title:'项目预算调整会签', summary:'请财务部复核调整说明，并将支出明细附在预算会签单中。', source:'财务部', priority:'普通', dueAt:'明日 10:00', status:'待会签'},
        {id:'demo-archive', title:'投后走访纪要归档', summary:'请确认纪要中的责任人和完成时间，关联本次走访的项目档案。', source:'投后管理部', priority:'普通', dueAt:'本周五', status:'待处理'}
    ];
    const demoIncoming = [
        ['补充项目交割材料','请复核交割清单中的签署版本和附件编号。'],
        ['核对季度经营快报','请确认季度经营数据的填报周期和经办人。'],
        ['更新投后风险跟踪记录','请核对本期风险事项、应对措施和责任人。']
    ];
    const stringValue = value => typeof value === 'string' ? value.trim() : '';
    function normalize(response) {
        if (!Array.isArray(response?.items)) throw new Error('Invalid OA response');
        const unique = new Map();
        for (const row of response.items) {
            const id = Number.isFinite(row?.id) ? String(row.id) : stringValue(row?.id);
            const title = stringValue(row?.title);
            if (!id || !title) throw new Error('Missing OA item identity');
            if (unique.has(id)) continue;
            unique.set(id, {id, title, summary:stringValue(row.summary), source:stringValue(row.source),
                priority:stringValue(row.priority), dueAt:stringValue(row.dueAt), status:stringValue(row.status)});
        }
        return [...unique.values()];
    }
    function transcript(item) {
        const parts = [item.title];
        for (const [label, key] of [['来源','source'],['优先级','priority'],['截止时间','dueAt'],['状态','status']]) {
            if (item[key]) parts.push(label + ' ' + item[key]);
        }
        if (item.summary) parts.push(item.summary);
        return parts.map(part => /[。！？.!?]$/.test(part) ? part : part + '。').join('');
    }
    function mount(root,shared) {
        instances.get(root)?.();
        root.innerHTML = [
            '<section class="of-card"><div class="of-row"><h3>OA 待办</h3><span data-oa="source" class="of-note"></span></div>',
            '<div class="of-actions"><button type="button" class="of-secondary" data-oa="refresh">刷新待办</button>',
            '<button type="button" class="of-secondary" data-oa="incoming">模拟收到待办</button></div>',
            '<label class="of-field"><span><input type="checkbox" data-oa="watch"> 自动播报新待办</span></label>',
            '<p class="of-note" data-oa="load" role="status"></p><div class="of-oa-list" data-oa="list" aria-label="OA 待办列表"></div></section>',
            '<section class="of-card"><h3>播报稿</h3><div data-oa="preview" aria-live="polite"></div>',
            '<div class="of-actions"><button type="button" class="of-primary" data-oa="play">播报选中项</button>',
            '<button type="button" class="of-secondary" data-oa="all">顺序播报全部</button>',
            '<button type="button" class="of-secondary" data-oa="pause">暂停</button>',
            '<button type="button" class="of-secondary" data-oa="stop">停止</button></div>',
            '<p class="of-note" data-oa="speech" role="status"></p><div data-oa="fallback"></div></section>'
        ].join('');
        const ui = Object.fromEntries(Array.from(root.querySelectorAll('[data-oa]'),node=>[node.dataset.oa,node]));
        const events = new AbortController();
        const listen = (target,type,fn) => target.addEventListener(type,fn,{signal:events.signal});
        const connected = () => Boolean(shared.isConnected('oa.items.list'));
        let live = connected(), active = true, loading = false, baseline = false, selected = '', generation = 0;
        let items = [], demos = [...demoItems], demoIndex = 0, clock = null, lastSuccess = '';
        let seen = new Set(), queue = [], current = null, utterance = null, speechVersion = 0, paused = false, startTimer = null;
        const node = (tag,text,cls) => {
            const result = document.createElement(tag);
            result.textContent = text;
            if (cls) result.className = cls;
            return result;
        };
        function controls() {
            ui.refresh.disabled = loading;
            ui.incoming.hidden = live;
            ui.all.disabled = !items.length;
            ui.play.disabled = !selected;
            ui.watch.disabled = !baseline;
            ui.pause.disabled = !current;
            ui.stop.disabled = !current && !queue.length;
            ui.pause.textContent = paused ? '继续' : '暂停';
        }
        function showSelection() {
            const item = items.find(i=>i.id===selected);
            ui.preview.replaceChildren();
            if (item) {
                ui.preview.append(node('h4',item.title),node('p',transcript(item)));
            } else ui.preview.append(node('p','暂无可播报的待办。','of-note'));
            for (const button of ui.list.querySelectorAll('button')) {
                const on = button.dataset.id === selected;
                button.setAttribute('aria-pressed',String(on));
                button.classList.toggle('is-active',on);
            }
            controls();
        }
        function renderList() {
            ui.source.textContent = live ? (shared.getProvider() || '企业 OA') + ' · 企业接口待办' : '演示待办 · 示例数据';
            ui.list.replaceChildren();
            if (!items.length) ui.list.append(node('p',baseline ? '当前没有待办。' : '尚未载入待办。','of-note'));
            for (const item of items) {
                const button = node('button','','of-secondary of-oa-item');
                button.type = 'button';
                button.dataset.id = item.id;
                button.append(node('strong',item.title));
                const meta = [item.source,item.priority && item.priority+'优先级',item.dueAt,item.status].filter(Boolean).join(' · ');
                if (meta) button.append(node('small',meta,'of-note'));
                ui.list.append(button);
            }
            if (!items.some(i=>i.id===selected)) selected=items[0]?.id || '';
            showSelection();
        }
        function cancelPlayback(message) {
            speechVersion++;
            clearTimeout(startTimer);
            const ours = Boolean(utterance);
            utterance = null; current = null; queue = []; paused = false;
            if (ours) {
                try { window.speechSynthesis.cancel(); } catch {}
            }
            if (message !== undefined) ui.speech.textContent=message;
            controls();
        }
        function textFallback(records,message) {
            cancelPlayback(message);
            const list = document.createElement('ol');
            records.forEach(record=>list.append(node('li',transcript(record))));
            ui.fallback.replaceChildren(node('h4','本次播报稿'),list);
        }
        function next() {
            if (!active || document.hidden) {cancelPlayback();return;}
            if (!queue.length) {cancelPlayback('本次播报已完成。');return;}
            current = queue.shift();
            if (items.some(i=>i.id===current.id)) {selected=current.id; showSelection();}
            if (typeof window.SpeechSynthesisUtterance!=='function' || !window.speechSynthesis) {
                textFallback([current,...queue],'当前环境没有可用语音，已展示本次播报稿。');
                return;
            }
            const version = ++speechVersion;
            const record = current;
            const onFailure = () => {
                if (version!==speechVersion || !active) return;
                textFallback([record,...queue],'语音服务暂不可用，已展示剩余播报稿。');
            };
            try {
                utterance = new SpeechSynthesisUtterance(transcript(record));
                utterance.lang='zh-CN';
                const voice = speechSynthesis.getVoices().find(v=>/^zh[-_]/i.test(v.lang) && v.localService);
                if (live && !voice) {
                    textFallback([record,...queue],'当前缺少本地中文语音，已展示企业待办播报稿。');
                    return;
                }
                if (voice) utterance.voice=voice;
                utterance.onstart=()=>{if(version===speechVersion)clearTimeout(startTimer);};
                utterance.onend=()=>{
                    if (version!==speechVersion)return;
                    clearTimeout(startTimer);utterance=null;current=null;paused=false;next();
                };
                utterance.onerror=onFailure;
                ui.speech.textContent='正在播报「'+record.title+'」'+(queue.length?'，其后还有 '+queue.length+' 条。':'。');
                controls();
                startTimer=setTimeout(()=>{if(!paused)onFailure();},9000);
                speechSynthesis.speak(utterance);
            } catch {onFailure();}
        }
        function play(records,append=false) {
            if (!records.length || !active || document.hidden) return;
            if (!append) cancelPlayback();
            const pending=new Set([current?.id,...queue.map(i=>i.id)]);
            for (const record of records) if (!pending.has(record.id)) {queue.push(record);pending.add(record.id);}
            if (!current && queue.length) {ui.fallback.replaceChildren();next();}
        }
        function disableWatch() {clearInterval(clock);clock=null;ui.watch.checked=false;}
        async function refresh() {
            if (loading || !active) return;
            const version=++generation;
            loading=true;
            ui.load.textContent=live?'正在读取企业 OA 待办…':'正在载入演示待办…';
            controls();
            try {
                const response=live ? await shared.connect('oa.items.list',{}) : {items:demos};
                const fetched=normalize(response);
                if(version!==generation||!active) return;
                const fresh=baseline&&ui.watch.checked ? fetched.filter(i=>!seen.has(i.id)) : [];
                if(!ui.watch.checked) seen=new Set();
                fetched.forEach(i=>seen.add(i.id));
                items=fetched; baseline=true;
                lastSuccess=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
                renderList();
                ui.load.textContent=(response.hasMore?'本次显示 ':'共 ')+items.length+' 条 · '+lastSuccess+' 更新'+
                    (response.scope?' · '+stringValue(response.scope):'')+(response.hasMore?' · 其余事项可在 OA 中查看':'')+
                    (ui.watch.checked?' · 正在监听新增待办':'');
                if (fresh.length) play(fresh,true);
            } catch {
                if(version!==generation||!active) return;
                ui.load.textContent='读取 OA 待办失败，请检查接口连接后刷新。'+(lastSuccess?' 当前显示 '+lastSuccess+' 的记录。':'');
                renderList();
            } finally {
                if(version===generation) {loading=false;controls();}
            }
        }
        function leave() {
            active=false;generation++;loading=false;
            disableWatch();cancelPlayback('已停止播报。');ui.fallback.replaceChildren();
        }
        function changeConnection() {
            generation++;loading=false;live=connected();items=[];baseline=false;selected='';lastSuccess='';seen.clear();
            disableWatch();cancelPlayback('');ui.fallback.replaceChildren();
            renderList();
            if(active) refresh();
        }
        listen(ui.list,'click',event=>{
            const button=event.target.closest('button[data-id]');
            if(button) {selected=button.dataset.id;showSelection();}
        });
        listen(ui.refresh,'click',refresh);
        listen(ui.incoming,'click',()=>{
            if (live) return;
            const [title,summary]=demoIncoming[demoIndex%demoIncoming.length];
            demoIndex++;
            demos.unshift({id:'demo-event-'+demoIndex,title,summary,source:'办公协同组',priority:'普通',dueAt:'今日',status:'待处理'});
            refresh();
        });
        listen(ui.watch,'change',()=>{
            if(ui.watch.checked) {
                seen=new Set(items.map(i=>i.id));
                ui.load.textContent='已开启新增待办播报，每 60 秒刷新一次。';
                clearInterval(clock);clock=setInterval(refresh,60000);
                refresh();
            } else {
                disableWatch();cancelPlayback('已关闭新增待办播报。');refresh();
            }
        });
        listen(ui.play,'click',()=>play(items.filter(i=>i.id===selected)));
        listen(ui.all,'click',()=>play(items));
        listen(ui.stop,'click',()=>cancelPlayback('已停止本次播报。'));
        listen(ui.pause,'click',()=>{
            if(!current||!utterance)return;
            try {
                if(paused) speechSynthesis.resume(); else speechSynthesis.pause();
                paused=!paused;ui.speech.textContent=(paused?'已暂停「':'正在播报「')+current.title+'」。';controls();
            } catch {textFallback([current,...queue],'语音服务暂不可用，已展示剩余播报稿。');}
        });
        listen(window,'office:inactive',leave);
        listen(window,'office:oa-active',()=>{
            if(!active){active=true;live===connected()?refresh():changeConnection();}
        });
        listen(window,'office:connectionchange',changeConnection);
        listen(window,'pagehide',leave);
        listen(document,'visibilitychange',()=>{
            if(document.hidden) {
                disableWatch();cancelPlayback('页面已切离，自动播报已停止。');
                ui.load.textContent=lastSuccess?'上次更新 '+lastSuccess+'。':'';
            }
        });
        instances.set(root,()=>{leave();events.abort();});
        renderList();refresh();
    }
    window.OfficeOA={mount};
})();
