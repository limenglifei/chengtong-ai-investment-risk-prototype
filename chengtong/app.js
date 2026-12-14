/* Navigation and settings shared by the original platform and the document reader. */
function escapeMarkup(value) {
    const element = document.createElement('span');
    element.textContent = String(value);
    return element.innerHTML;
}
(() => {
    'use strict';
    const id = key => document.getElementById(key);
    const read = (key, fallback) => {
        try { return JSON.parse(localStorage.getItem('ct.platform.'+key)) ?? fallback; } catch { return fallback; }
    };
    const save = (key,value) => {try {localStorage.setItem('ct.platform.'+key,JSON.stringify(value));} catch {}};
    const links = [...document.querySelectorAll('.sidebar-item[data-page]')];
    const menuTitle = Object.fromEntries(links.map(a=>[a.dataset.page,a.querySelector('.sidebar-text').textContent]));
    const tabs = [...document.querySelectorAll('.setting-tab')].map(b=>b.id.slice(4));
    const drawAnnotation = window.showAnnotationReport;
    const drawDiligence = window.showDdReport;
    const drawTab = window.switchSettingTab;
    const dismiss = window.closeModal;
    const path = () => location.hash.replace(/^#\/?/,'').replace(/\/$/,'');
    function closeDrawer() {
        document.body.classList.remove('drawer-open');
        id('mobileMenuBtn').setAttribute('aria-expanded','false');
    }
    function go(next, replace=false) {
        if (next !== path()) {
            const url = '#/'+next;
            if (replace) history.replaceState(null,'',url);
            else history.pushState({from:path()},'',url);
        }
        render();
    }
    window.navigateApp = go;
    function parent(next) {
        if (history.state?.from === next) history.back(); else go(next,true);
    }
    const knowledgeToggle = id('researchKnowledgeToggle');
    const writingWorkspace = id('research-writing');
    knowledgeToggle.addEventListener('click', () => {
        const open = writingWorkspace.classList.toggle('writing-chat-open');
        knowledgeToggle.textContent = open ? '返回写作' : '知识库问答';
        knowledgeToggle.setAttribute('aria-expanded', String(open));
        if (open) id('researchKnowledgeChat').querySelector('textarea')?.focus({preventScroll:true});
    });
    const writingTab = document.querySelector('[data-research-view="writing"]');
    const readerTab = document.querySelector('[data-research-view="reader"]');
    function showResearch(detail, subpage) {
        const reading = detail === 'reader';
        if (reading && readerTab.hidden) return go('research', true);
        if (!reading && writingTab.hidden) return go('research/reader', true);
        const showingResult = reading && subpage === 'result';
        if (showingResult && !window.renderReaderResult()) return go('research/reader', true);
        id('research-writing').hidden = reading;
        id('page-reader').hidden = !reading || showingResult;
        id('page-readerResult').hidden = !showingResult;
        if (!reading) window.switchWriteMode(detail === 'free' ? 'smart' : 'template');
        const activeTab = reading ? readerTab : writingTab;
        for (const tab of [writingTab, readerTab]) {
            if (tab === activeTab) tab.setAttribute('aria-current', 'page');
            else tab.removeAttribute('aria-current');
        }
        return showingResult ? '伴读结果' : activeTab.textContent.trim();
    }
    function render() {
        const route = path();
        if (route === 'office' || route.startsWith('office/')) return go('research', true);
        if (route === 'reader' || route === 'reader/result') return go('research/' + route, true);
        const [page,detail,extra] = route.split('/');
        const active = links.find(link=>link.dataset.page===page && link.style.display!=='none');
        if (!active || (extra!==undefined && route!=='research/reader/result')) {
            const first = links.find(link=>link.style.display!=='none');
            if (!first) {
                dismiss();
                document.querySelectorAll('.page-content').forEach(panel=>panel.classList.toggle('hidden',panel.id!=='noMenuAccess'));
                id('pageTitle').textContent='菜单权限';
                document.title='菜单权限 · 诚通深改投研风控平台';
                return;
            }
            go(!active?first.dataset.page:page,true); return;
        }
        closeDrawer();dismiss();
        links.forEach(a=>{
            const selected=a===active;
            a.classList.toggle('active',selected);
            a.classList.toggle('text-secondary-600',!selected);
            a.classList.toggle('dark:text-secondary-300',!selected);
            if (selected) a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
            a.title=menuTitle[a.dataset.page];
        });
        const dimensionDialog = id('rdDimensionDialog');
        if (dimensionDialog?.open && route !== 'research/reader') dimensionDialog.close();
        currentPage=page;
        document.querySelectorAll('.page-content').forEach(p=>p.classList.toggle('hidden',p.id!=='page-'+page));
        id('pageTitle').textContent=menuTitle[page];
        id('contentArea').scrollTop=0;
        if(page==='research') {
            if(detail!==undefined && !['reader','free'].includes(detail)) return go('research',true);
            const title = showResearch(detail,extra);
            if(!title) return;
            document.title=title+' · 投研赋能 · 诚通深改投研风控平台';
            return;
        } else if(page==='settings') {
            if(detail && !tabs.includes(detail)) return go(page,true);
            drawTab(detail||'general');
        } else if(detail!==undefined) {
            if(page==='compliance' && /^\d+$/.test(detail) && fileReports[+detail]) drawAnnotation(+detail);
            else if(page==='dueDiligence' && /^\d+$/.test(detail) && ddReports[+detail]) drawDiligence(+detail);
            else if(page==='knowledgeBase' && window.openAssetDetail(detail)) {id('pageTitle').textContent='知识资产详情';}
            else return go(page,true);
        }
        document.title=id('pageTitle').textContent+' · 诚通深改投研风控平台';
    }
    links.forEach(a=>a.addEventListener('click',e=>{
        if (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
        e.preventDefault(); go(a.dataset.page);
    }));
    window.addEventListener('hashchange',render);
    window.showAnnotationReport = i=>go('compliance/'+i);
    window.backToCompliance = ()=>parent('compliance');
    window.showDdReport = i=>go('dueDiligence/'+i);
    window.backToDueDiligence = ()=>parent('dueDiligence');
    window.switchSettingTab = tab=>go('settings/'+tab);
    window.closeModal = () => {if(path().startsWith('knowledgeBase/')) parent('knowledgeBase'); else dismiss();};
    id('drawerBackdrop').onclick=closeDrawer;
    id('mobileMenuBtn').onclick=()=>id('mobileMenuBtn').setAttribute('aria-expanded',String(document.body.classList.toggle('drawer-open')));
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape')return;
        if(!id('modalOverlay').classList.contains('hidden')) window.closeModal();else closeDrawer();
    });
    function theme(dark) {
        isDark=Boolean(dark);
        document.documentElement.classList.toggle('dark',isDark);
        id('themeToggle').querySelector('i').className='fas '+(isDark?'fa-sun text-warning-400':'fa-moon text-secondary-600');
        id('darkModeToggle').setAttribute('aria-pressed',String(isDark));
    }
    theme(read('dark',matchMedia('(prefers-color-scheme: dark)').matches));
    id('themeToggle').onclick=id('darkModeToggle').onclick=()=>{theme(!isDark);save('dark',isDark);};
    const compactButton=id('setting-general').querySelector('button:not(#darkModeToggle)');
    function compact(on) {
        document.body.classList.toggle('compact',on);compactButton.setAttribute('aria-pressed',String(on));
        compactButton.classList.toggle('bg-primary-600',on);compactButton.firstElementChild.classList.toggle('translate-x-6',on);
    }
    compact(read('compact',false));compactButton.onclick=()=>{const on=!document.body.classList.contains('compact');compact(on);save('compact',on);};
    for(const section of ['notifications','security']) {
        id('setting-'+section).querySelectorAll('input').forEach((cb,i)=>{
            const key=section+'.'+i;cb.checked=read(key,cb.checked);cb.onchange=()=>save(key,cb.checked);
        });
    }
    id('notificationBell').onclick=()=>{
        const content=id('modalContent');
        content.innerHTML='<section class="p-6"><div class="flex justify-between items-center"><h3 class="text-lg font-semibold">通知中心</h3><button class="rd-link" data-dismiss>关闭</button></div><div class="demo-bell-list"></div></section>';
        content.querySelector('[data-dismiss]').onclick=()=>window.closeModal();
        const list=content.querySelector('.demo-bell-list');
        const alerts=document.querySelectorAll('[data-exit-state="up"],[data-exit-state="down"]');
        for(const alert of alerts) {
            const entry=document.createElement('button');
            entry.textContent=alert.innerText;
            entry.onclick=()=>{go('monitoring');alert.click();};
            list.append(entry);
        }
        for (const [caption,route] of [['投资管理办法 · 查看批注报告','compliance/0'],['持仓监测与退出提醒','monitoring']]) {
            const item=document.createElement('button');
            const source=document.createElement('small');source.textContent='示例通知';
            item.append(caption,source);item.onclick=()=>go(route);list.append(item);
        }
        id('modalOverlay').classList.remove('hidden');
    };
    usersData=restoreSampleRows('ct.platform.users',usersData,u=>u?.account)
        .filter(u=>u && ['name','account','dept','role'].every(key=>typeof u[key]==='string'));
    const originalRender=renderUserTable;
    window.renderUserTable=()=>{
        originalRender();
        document.querySelectorAll('.dept-node').forEach(b=>{
            const count=b.querySelector('span');if(!count)return;
            const dept=b.getAttribute('onclick').match(/filterUsersByDept\('([^']+)'/)?.[1];
            count.textContent=dept==='all'?usersData.length:usersData.filter(u=>u.dept===dept).length;
        });
    };
    const formModal=window.showModal;
    let editing=null;
    window.showModal=type=>{editing=null;formModal(type);};
    window.editUser=index=>{
        window.showModal('addUser');editing=index;const u=usersData[index];
        id('modalContent').querySelector('h3').textContent='编辑用户';
        id('modalContent').querySelector('[onclick="saveNewUser()"]').textContent='保存修改';
        for(const [field,key] of Object.entries({Name:'name',Account:'account',Dept:'dept',Role:'role',Email:'email'})) id('newUser'+field).value=u[key]||'';
    };
    window.saveNewUser=()=>{
        const name=id('newUserName').value.trim(),account=id('newUserAccount').value.trim(),email=id('newUserEmail');
        if(!name||!account){alert('请填写姓名和登录账号');return;}
        if(!email.reportValidity())return;
        if(usersData.some((u,i)=>i!==editing && u.account===account)){alert('该账号已存在');return;}
        const u={entered:true,name,account,dept:id('newUserDept').value,role:id('newUserRole').value,email:email.value.trim(),active:editing===null || usersData[editing].active};
        if(editing===null) usersData.push(u);else usersData[editing]=u;
        save('users',usersData);renderUserTable();window.closeModal();
    };
    window.toggleUserStatus=(i,cb)=>{usersData[i].active=cb.checked;save('users',usersData);renderUserTable();};
    window.deleteUser=i=>{if(confirm('删除本机用户「'+usersData[i].name+'」？')){usersData.splice(i,1);save('users',usersData);renderUserTable();}};
    const savedPermissions=read('roles',{}), roles=JSON.parse(JSON.stringify(menuPermissions));
    for(const [name,menus] of Object.entries(menuPermissions)) {
        for(const key of Object.keys(menus)){
            const value=savedPermissions[name]?.[key];
            if(Array.isArray(value)&&value.length===2&&value.every(x=>typeof x==='boolean')) roles[name][key]=value;
        }
    }
    menuPermissions=JSON.parse(JSON.stringify(roles));
    window.onPermChange=cb=>{
        const perm=menuPermissions[currentPermRole][cb.dataset.menu];
        if(cb.dataset.perm==='view'){perm[0]=cb.checked;if(!cb.checked)perm[1]=false;}else {perm[1]=cb.checked;if(cb.checked)perm[0]=true;}
        renderMenuPermTable();
    };
    window.resetRolePermissions=()=>{menuPermissions[currentPermRole]=JSON.parse(JSON.stringify(roles[currentPermRole]));renderMenuPermTable();};
    window.saveMenuPermissions=()=>{
        roles[currentPermRole]=JSON.parse(JSON.stringify(menuPermissions[currentPermRole]));save('roles',roles);
        if(currentPermRole==='投资经理'){save('sidebarConfigured',true);applySidebarPermissions();render();}
        alert('已保存「'+currentPermRole+'」的本机权限配置。');
    };
    if(read('sidebarConfigured',false)) applySidebarPermissions();
    id('loginForm').addEventListener('submit',e=>{
        e.preventDefault();
        try{sessionStorage.setItem('ct.platform.open','1');}catch{}
        id('loginScreen').classList.add('hidden');id('mainApp').classList.remove('hidden');render();
    });
    id('loginCaption').textContent='进入工作台';
    id('loginSubmit').disabled=false;
    try { if(sessionStorage.getItem('ct.platform.open')==='1'){id('loginScreen').classList.add('hidden');id('mainApp').classList.remove('hidden');} } catch {}
    render();
})();
