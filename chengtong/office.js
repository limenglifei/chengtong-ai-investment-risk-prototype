/* Shared navigation and enterprise gateway for the collaborative office workspace. */
(() => {
    'use strict';
    const root=document.getElementById('page-office');
    const tabs={mail:'邮件编辑',oa:'OA 自动播报',fields:'附件回填',connection:'企业连接'};
    const labels={'mail.compose':'企业 AI 拟稿','mail.draft.create':'邮箱草稿','oa.items.list':'我的 OA 待办','oa.form.save':'OA 表单草稿'};
    const providers={wecom:'企业微信',dingtalk:'钉钉'};
    const mounted=new Set();
    let active='',fields={},connection=null,revision=0;
    const pending=new Set(),retryKeys=new Map();
    root.innerHTML='<div class="of-wrap"><header class="of-header"><div><h2>智能协同办公</h2><p>起草工作邮件、收听 OA 待办，或从附件提取申请信息。</p></div><a class="of-connection" href="#/office/connection" data-tab-link="connection"><i class="fas fa-plug" aria-hidden="true"></i><span id="ofConnectionBadge">企业系统待接入</span></a></header><nav class="of-tabs" aria-label="协同办公功能">'+Object.entries(tabs).map(([key,label])=>'<a href="#/office/'+key+'" data-tab-link="'+key+'">'+label+'</a>').join('')+'</nav>'+Object.keys(tabs).map(key=>'<section id="ofPanel-'+key+'" class="of-panel" hidden></section>').join('')+'</div>';
    const el=id=>document.getElementById(id);
    const panel=key=>el('ofPanel-'+key);
    const form=panel('connection');
    form.innerHTML='<div class="of-card of-connect-card"><h3>连接企业工作台</h3><p class="of-note">选择办公平台，输入管理员提供的企业网关地址。验证后显示当前账号可用的服务。</p><form id="ofConnectForm"><label class="of-field">办公平台<select id="ofProvider"><option value="wecom">企业微信</option><option value="dingtalk">钉钉</option></select></label><label class="of-field">企业网关地址<input id="ofEndpoint" type="url" required placeholder="https://oa.example.com/office-gateway" autocomplete="off"></label><p class="of-note">使用企业单点登录会话。未开通的服务可在本页通过示例体验。</p><div class="of-actions"><button type="submit" class="of-primary" id="ofVerify">验证并连接</button><button type="button" class="of-secondary" id="ofDisconnect" hidden>断开连接</button></div></form><p id="ofConnectStatus" role="status" class="of-note"></p><ul id="ofCapabilities"></ul><details class="of-setup"><summary>企业接入说明</summary><p>由管理员部署适配网关，配置企业身份、邮箱草稿箱与 OA 应用权限。网关仅返回当前账号已开通的能力。</p><a href="./office-gateway.html" target="_blank" rel="noopener">查看接口与部署说明 ↗</a></details></div>';
    const allowed=op=>Object.hasOwn(labels,op);
    function endpoint(value) {
        const url=new URL(value.trim());
        const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
        if((url.protocol!=='https:' && !(local && url.protocol==='http:')) || url.username || url.password || url.search || url.hash) throw Error('请使用企业 HTTPS 网关地址，地址中仅填写主机和服务路径。');
        return url.href.replace(/\/+$/,'');
    }
    function remember(config) {
        try {localStorage.setItem('ct-office.gateway',JSON.stringify(config));} catch {}
    }
    try {
        const saved=JSON.parse(localStorage.getItem('ct-office.gateway'));
        if(saved && Object.hasOwn(providers,saved.provider)) {
            el('ofProvider').value=saved.provider;el('ofEndpoint').value=endpoint(saved.url);
        }
    } catch {}
    function updateStatus(message='') {
        el('ofConnectionBadge').textContent=connection?providers[connection.provider]+'已连接':'企业系统待接入';
        el('ofConnectStatus').textContent=message;
        el('ofDisconnect').hidden=!connection;
        const list=el('ofCapabilities');
        list.replaceChildren();
        if(connection) for(const op of Object.keys(labels)) {
            const li=document.createElement('li');
            const supported=connection.ops.has(op);li.className=supported?'of-available':'';
            li.textContent=labels[op]+' · '+(supported?'已开通':'未开通');list.append(li);
        }
    }
    function clearConnection(message) {
        revision++;connection=null;
        for(const c of pending)c.abort();
        retryKeys.clear();updateStatus(message);
        window.dispatchEvent(new Event('office:connectionchange'));
    }
    async function request(url, options={}, timeout=30000) {
        const controller=new AbortController();pending.add(controller);
        const timer=setTimeout(()=>controller.abort(),timeout);
        try {
            const response=await fetch(url,{credentials:'include',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',...options,signal:controller.signal});
            if(!response.ok) {
                if(response.status===401||response.status===403)throw Error('企业登录会话或操作权限无效，请登录企业工作台并重新验证连接。');
                if(response.status===409)throw Error('该草稿请求正在处理或需要核对，请先核对企业草稿箱。');
                if(response.status===429)throw Error('企业服务请求较多，请稍后再试。');
                throw Error('企业网关返回 HTTP '+response.status+'，请检查服务配置。');
            }
            if(!response.headers.get('content-type')?.toLowerCase().includes('application/json')) throw Error('网关需要返回 JSON。请先登录企业工作台或核对网关地址。');
            return await response.json();
        } catch(err) {
            if(err.name==='AbortError')throw Error('本次请求已中止或超时。写入草稿时请核对企业端记录。');
            if(err instanceof TypeError)throw Error('无法访问企业网关。请核对地址、企业网络、登录状态和跨域配置。');
            throw err;
        } finally {clearTimeout(timer);pending.delete(controller);}
    }
    form.querySelector('form').onsubmit=async event=>{
        event.preventDefault();clearConnection('正在验证企业会话和服务权限…');
        const version=revision, provider=el('ofProvider').value;
        el('ofVerify').disabled=true;
        try {
            const base=endpoint(el('ofEndpoint').value);
            const data=await request(base+'/capabilities?provider='+provider);
            if(version!==revision)return;
            if(data.service!=='office-gateway/v1'||data.provider!==provider||!Array.isArray(data.capabilities))throw Error('此地址未返回匹配的办公网关协议或平台标识。');
            const ops=new Set(data.capabilities.filter(allowed));
            if(!ops.size)throw Error('当前企业账号尚未开通可用服务。');
            connection={base,provider,ops};remember({url:base,provider});
            updateStatus((typeof data.account==='string' && data.account?data.account+' · ':'')+'已验证 '+ops.size+' 项企业服务。');
            window.dispatchEvent(new Event('office:connectionchange'));
        }catch(err){if(version===revision)updateStatus(err.message);}
        finally{if(version===revision)el('ofVerify').disabled=false;}
    };
    function changed() {
        clearConnection('连接设置已更改，请重新验证。');el('ofVerify').disabled=false;
    }
    el('ofProvider').onchange=changed;el('ofEndpoint').oninput=changed;
    el('ofDisconnect').onclick=()=>{clearConnection('已断开企业服务。');el('ofVerify').disabled=false;};
    async function connect(action,payload) {
        if(!connection?.ops.has(action))throw Error('当前企业连接未开通此项服务。');
        const current=connection,version=revision;
        const body=JSON.stringify({provider:current.provider,payload}),headers={'Content-Type':'application/json','X-Office-Request':'1'};
        const writing=action==='oa.form.save'||action==='mail.draft.create';
        const retry=writing?action+'\n'+body:'';
        if(writing){
            if(!retryKeys.has(retry))retryKeys.set(retry,crypto.randomUUID());
            headers['Idempotency-Key']=retryKeys.get(retry);
        }
        const data=await request(current.base+'/actions/'+action,{method:'POST',headers,body},90000);
        if(version!==revision)throw Error('企业连接已变更，请重新核对当前工作台。');
        if(writing && !(data?.id||data?.draftId))throw Error('企业网关未返回草稿编号，请核对企业草稿箱。');
        if(writing)retryKeys.delete(retry);
        return data;
    }
    const shared={
        isConnected(action){return action?Boolean(connection?.ops.has(action)):Boolean(connection);},
        getProvider(){return providers[connection?.provider||el('ofProvider').value];},
        connect,
        readFile(file){return window.readOfficeDocument(file);},
        getFields(){return {...fields};},
        setFields(value){fields={...value};window.dispatchEvent(new Event('office:fieldschange'));}
    };
    root.addEventListener('click',e=>{
        const a=e.target.closest('a[data-tab-link]');
        if(a && !e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){e.preventDefault();window.navigateApp('office/'+a.dataset.tabLink);}
    });
    window.OfficeWorkspace={
        render(key) {
            if(!Object.hasOwn(tabs,key))return false;
            if(active==='oa' && key!=='oa')window.dispatchEvent(new Event('office:inactive'));
            const entered=active!==key;
            active=key;
            for(const name of Object.keys(tabs))panel(name).hidden=name!==key;
            root.querySelectorAll('.of-tabs a').forEach(a=>{
                if(a.dataset.tabLink===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
            });
            if(key!=='connection'&&!mounted.has(key)) {
                const mod={mail:window.OfficeMail,oa:window.OfficeOA,fields:window.OfficeFields}[key];
                mod.mount(panel(key),shared);mounted.add(key);
            }else if(key==='oa'&&entered)window.dispatchEvent(new Event('office:oa-active'));
            return true;
        },
        leave(){if(active==='oa')window.dispatchEvent(new Event('office:inactive'));active='';}
    };
})();
