(()=>{
  const definitions = {
    home: ['投研工作台','dashboard'], market:['市场监测','activity'], projects:['项目研究','folder'], library:['投研知识库','book'], compliance:['合规核查','shield'], office:['协同办公','inbox'], data:['数据治理','database']
  };
  const paths = {
    dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',activity:'<path d="M2 13h5l3-8 4 14 3-8h5"/>',folder:'<path d="M3 7V5h7l2 3h9v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 10h18"/>',book:'<path d="M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2zM12 6v15"/>',shield:'<path d="m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z"/><path d="m8 12 3 3 5-6"/>',inbox:'<path d="M3 14 7 4h10l4 10v6H3z"/><path d="M3 14h5l2 3h4l2-3h5"/>',database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/>',building:'<path d="M3 21h18M5 21V4h10v17m0-12h4v12M8 8h4m-4 4h4m-4 4h4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6"/>',pie:'<path d="M10 3a9 9 0 1 0 11 11H10z"/><path d="M14 2v8h8a9 9 0 0 0-8-8z"/>',trend:'<path d="m2 17 6-6 4 3 9-10m-6 0h6v6"/>',bell:'<path d="M5 16c2-3 1-6 2-9 2-5 9-5 11 0 1 3 0 6 2 9l1 2H4zm5 5h5"/>',layers:'<path d="m12 3 10 6-10 5L2 9zM3 13l9 5 9-5M4 17l8 4 8-4"/>',oil:'<path d="M12 2c-2 4-7 9-7 13a7 7 0 0 0 14 0c0-4-5-9-7-13z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',flag:'<path d="M5 21V3m0 1c4-3 8 3 14 0v9c-5 3-9-3-14 0"/>',box:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 13c6 3 14 3 20 0"/>',spark:'<path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM20 2v4m-2-2h4"/>'
  };
  const icon = name => `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24">${paths[name] || paths.file}</svg>`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modal = document.getElementById('modal');
  function close(){if(modal.open)modal.close();}
  function dialog(title,html){document.getElementById('modal-title').textContent=title;document.getElementById('modal-body').innerHTML=html;if(!modal.open)modal.showModal();}
  let toastTimer;
  function toast(msg){const el=document.getElementById('toast');el.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',2600);}
  function download(file,text){const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  function go(route,sub=''){const hash='#'+route+(sub?'/'+encodeURIComponent(sub):'');close();if(location.hash===hash)render();else location.hash=hash;}
  function render(){
    const [key,raw]=location.hash.slice(1).split('/');
    const route=Object.hasOwn(definitions,key)?key:'home';let sub='';try{sub=decodeURIComponent(raw||'')}catch{}
    close();document.body.classList.remove('menu-open');document.querySelector('.mobile-nav').setAttribute('aria-expanded','false');
    const content=document.getElementById('content');
    // Replace the module container so listeners from a previous visit cannot survive navigation.
    const fresh=content.cloneNode(false);content.replaceWith(fresh);
    document.querySelectorAll('.navitem').forEach(el=>{if(el.dataset.key===route)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
    document.title=definitions[route][0]+' · 智研金融';document.getElementById('location').textContent=definitions[route][0];
    window.modules[route](fresh,sub);window.scrollTo(0,0);
  }
  const directory=[...Object.entries(definitions).map(([route,[name,ic]])=>[name,route,'',ic]),...['岚川新材','启衡装备','澜序能源'].map(name=>[name,'projects',name,'folder']),['议案与协议审查','compliance','review','shield'],['OA 附件复核','office','attachment','inbox'],['报告辅助撰写','library','draft','file'],['原油与地缘事件','market','commodities','oil'],['持仓与指数','market','holdings','trend'],['宏观预期差','market','macro','activity']];
  function finder(){
    dialog('搜索工作空间','<input id="findinput" type="search" aria-label="搜索功能与项目" placeholder="输入功能或项目名称" style="width:100%"><div class="findlist"></div>');
    const input=document.getElementById('findinput'),list=modal.querySelector('.findlist');
    function refresh(){const hits=directory.filter(row=>row[0].toLowerCase().includes(input.value.trim().toLowerCase()));list.innerHTML=hits.map((row,i)=>`<button data-i="${i}">${icon(row[3])}${row[0]}</button>`).join('')||'<p class="muted">没有匹配的功能或项目。</p>';list.onclick=e=>{const btn=e.target.closest('button');if(btn){const row=hits[+btn.dataset.i];go(row[1],row[2]);}};}
    refresh();input.oninput=refresh;input.focus();
  }
  function start(){
    document.getElementById('nav').innerHTML=[['日常工作',['home','market','projects','library']],['风控与运营',['compliance','office','data']]].map(([label,keys])=>`<div class="nav-label">${label}</div>${keys.map(k=>`<a class="navitem" data-key="${k}" href="#${k}">${icon(definitions[k][1])}<span>${definitions[k][0]}</span></a>`).join('')}`).join('');
    document.getElementById('crumbicon').innerHTML=icon('layers');
    const search=document.getElementById('finder');search.innerHTML=icon('search')+'<span>搜索工作空间</span><kbd>/</kbd>';search.onclick=finder;
    document.querySelector('.close').onclick=close;modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}};
    document.addEventListener('keydown',e=>{if(e.key==='/'&&!modal.open&&!e.target.closest('textarea,input,select,[contenteditable]')){e.preventDefault();finder();}if(e.key==='Escape')document.body.classList.remove('menu-open');});
    document.querySelector('.mobile-nav').onclick=e=>{document.body.classList.toggle('menu-open');e.currentTarget.setAttribute('aria-expanded',String(document.body.classList.contains('menu-open')))};
    document.querySelector('.shade').onclick=()=>{document.body.classList.remove('menu-open');document.querySelector('.mobile-nav').setAttribute('aria-expanded','false')};
    document.getElementById('nav').onclick=()=>document.body.classList.remove('menu-open');
    window.addEventListener('hashchange',render);render();
  }
  window.App={dialog,close,toast,go,esc,icon,download,start};
})();
