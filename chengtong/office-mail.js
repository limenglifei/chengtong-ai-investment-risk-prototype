/* Mail drafting for the investment research workspace. */
(() => {
    'use strict';

    const storageKey = 'ct.office.mail.session.v1';
    const mounts = new WeakMap();
    const purposes = {
        '工作同步': {heading:'进展同步', opening:'现将相关工作进展同步如下。', action:'如有补充或需要协调的事项，请回复告知。'},
        '会议邀请': {heading:'会议邀请', opening:'诚邀您参加会议，安排如下。', action:'请回复确认能否参会，便于安排。'},
        '材料征集': {heading:'材料征集', opening:'为推进本项工作，烦请协助准备以下材料。', action:'请将材料回复至本邮件；如需确认提交口径，请随时联系。'},
        '事项催办': {heading:'事项跟进', opening:'现就以下待办事项跟进进度。', action:'请回复办理进展、预计完成时间及需要协调的问题。'}
    };
    const tones = ['正式','简洁','协作'];
    const newline = /\r?\n/;
    const text = value => typeof value === 'string' ? value : '';
    const lines = value => value.split(newline).map(line=>line.trim()).filter(Boolean);
    const heading = (who,tone) => (who || '各位同事') + (tone === '协作' ? '，大家好！' : '，您好！');
    function verifiedFields(shared, include) {
        if (!include || typeof shared.getFields !== 'function') return {};
        const entries = Object.entries(shared.getFields() || {}).filter(([,v]) =>
            (typeof v==='string' || typeof v==='number') && String(v).trim()!=='');
        return Object.fromEntries(entries.map(([k,v])=>[k,String(v).trim()]));
    }
    function buildDraft({purpose,audience,points,tone,fields}) {
        const template = purposes[purpose];
        const notes = lines(points);
        const fieldLines = Object.entries(fields).map(([key,value])=>key+'：'+value);
        const topic = fields['项目名称'] || fields['事项名称'] || fields['会议主题'] || notes[0] || fieldLines[0];
        const segments = [heading(audience,tone)];
        if (tone !== '简洁') segments.push(template.opening);
        if (notes.length) segments.push(notes.map((line,i)=>notes.length>1 ? (i+1)+'、'+line : line).join('\n'));
        if (fieldLines.length) segments.push('附件核对信息\n'+fieldLines.join('\n'));
        segments.push(tone === '简洁' ? template.action : template.action+'\n'+(tone==='协作' ? '感谢配合！' : '谢谢！'));
        return { subject:'【'+template.heading+'】'+String(topic).replace(/\s+/g,' ').slice(0,68), body:segments.join('\n\n') };
    }
    function revise(body,action,audience,tone) {
        if (action === '调整称呼') {
            const paragraphs = body.trim().split('\n');
            if (/[,，](?:您?好|您好|大家好)[！!，,:：]?\s*$/.test(paragraphs[0])) paragraphs.shift();
            return heading(audience,tone)+'\n\n'+paragraphs.join('\n').trim();
        }
        if (action === '精简表述') {
            const changes = [['烦请协助','请协助'],['现将相关工作进展同步如下。','工作进展如下。'],['现就以下待办事项跟进进度。','请跟进以下事项。'],['诚邀您参加会议，安排如下。','会议安排如下。'],['如有补充或需要协调的事项，请回复告知。','请回复补充或协调事项。'],['在此向您表示感谢','谢谢'],['请您','请']];
            let concise=body.trim().replace(/\n{3,}/g,'\n\n');
            for (const [from,to] of changes) concise=concise.split(from).join(to);
            return concise;
        }
        let counter=0;
        const boundary=/^(?:.*[,，](?:您好|你好|大家好)[！!]?|附件核对信息|谢谢[！!]?|感谢配合[！!]?|.*如下[。:：]|.*安排如下[。:：])$/;
        return body.split(newline).map(line=>{
            if(!line.trim() || boundary.test(line.trim())) return line;
            const main=line.trim().replace(/^(?:[•●]|\d+[、.)．])\s*/,'');
            return (++counter)+'、'+main;
        }).join('\n');
    }
    function addresses(value) {
        const list=value.split(/[;；,，\s]+/).map(a=>a.trim()).filter(Boolean);
        if (list.some(a=>!(/^[^\s<>,;:"\\@?&#=]+@[^\s<>,;:"\\@?&#=]+\.[^\s<>,;:"\\@?&#=]+$/.test(a)))) {
            throw Error('请检查收件人邮箱，多个地址用分号分隔。');
        }
        return [...new Set(list)];
    }
    function encodeBase64(bytes) {
        let chars='';
        for (let i=0;i<bytes.length;i+=4096) chars+=String.fromCharCode(...bytes.subarray(i,i+4096));
        return btoa(chars);
    }
    function headerWords(value) {
        const words=[];
        let bytes=[];
        for (const c of value.replace(/[\r\n]+/g,' ')) {
            const encoded=new TextEncoder().encode(c);
            if(bytes.length+encoded.length>42){words.push(encodeBase64(Uint8Array.from(bytes)));bytes=[];}
            bytes.push(...encoded);
        }
        if(bytes.length) words.push(encodeBase64(Uint8Array.from(bytes)));
        return words.map(v=>'=?UTF-8?B?'+v+'?=').join('\r\n ');
    }
    function downloadMail({to,subject,body}) {
        const payload=encodeBase64(new TextEncoder().encode(body.replace(/\r\n|\r|\n/g,'\r\n')));
        const message=['X-Unsent: 1','Date: '+new Date().toUTCString(),'To: '+to.join(',\r\n '),'Subject: '+headerWords(subject),'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',...(payload.match(/.{1,76}/g)||[]),''].join('\r\n');
        const url=URL.createObjectURL(new Blob([message],{type:'message/rfc822'}));
        const link=document.createElement('a');
        link.href=url; link.download=(subject.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,65)||'邮件草稿')+'.eml';
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    }

    function mount(root,shared) {
        mounts.get(root)?.abort();
        const events=new AbortController();
        mounts.set(root,events);
        root.innerHTML = `
            <section class="of-card">
                <h3>拟稿要求</h3>
                <div class="of-row">
                    <label class="of-field">邮件用途<select id="ofMailPurpose"></select></label>
                    <label class="of-field">语气<select id="ofMailTone"></select></label>
                    <label class="of-field">收件对象<input id="ofMailAudience" placeholder="如：项目评审组"></label>
                </div>
                <label class="of-field">邮件要点<textarea id="ofMailPoints" rows="3" placeholder="每行填写一个要点，例如会议时间、需确认的事项或提交期限。"></textarea></label>
                <label><input type="checkbox" id="ofMailFields"> 引用已核对的附件字段</label>
                <div class="of-actions">
                    <button type="button" class="of-primary" id="ofMailGenerate">生成草稿</button>
                    <button type="button" class="of-secondary" id="ofMailAI">企业 AI 拟稿</button>
                </div>
            </section>
            <section class="of-card">
                <h3>邮件草稿</h3>
                <label class="of-field">收件人邮箱<input id="ofMailTo" type="text" inputmode="email" placeholder="可稍后填写，多个地址用分号分隔"></label>
                <label class="of-field">主题<input id="ofMailSubject" placeholder="填写主题或从拟稿要求生成"></label>
                <label class="of-field">正文<textarea id="ofMailBody" rows="8" placeholder="可直接编辑正文，继续润色后再生成邮件文件。"></textarea></label>
                <div class="of-actions">
                    <select aria-label="本地润色方式" id="ofMailRevision"><option>精简表述</option><option>整理为分点</option><option>调整称呼</option></select>
                    <button type="button" class="of-secondary" id="ofMailRevise">应用润色</button>
                    <button type="button" class="of-secondary" id="ofMailAIRevise">企业 AI 润色</button>
                </div>
                <div class="of-actions">
                    <button type="button" class="of-primary" id="ofMailSave">保存到企业邮箱草稿箱</button>
                    <button type="button" class="of-secondary" id="ofMailClient">在邮箱客户端打开</button>
                    <button type="button" class="of-secondary" id="ofMailExport">下载 EML 草稿</button>
                </div>
                <p class="of-note" id="ofMailConnection"></p>
            </section>
            <p class="of-note" role="status" aria-live="polite" id="ofMailStatus"></p>`;
        const el=id=>root.querySelector('#ofMail'+id);
        const message=value=>{el('Status').textContent=value;};
        Object.keys(purposes).forEach(p=>el('Purpose').add(new Option(p,p)));
        tones.forEach(t=>el('Tone').add(new Option(t,t)));
        const persistent=['Purpose','Tone','Audience','Points','To','Subject','Body','Revision'];
        try {
            const saved=JSON.parse(sessionStorage.getItem(storageKey));
            if(saved) {
                for (const k of persistent) {
                    if(typeof saved[k]==='string' && (el(k).tagName!=='SELECT'||[...el(k).options].some(o=>o.value===saved[k]))) el(k).value=saved[k];
                }
                el('Fields').checked=saved.Fields===true;
            }
        }catch{}
        function remember() {
            try {sessionStorage.setItem(storageKey,JSON.stringify({...Object.fromEntries(persistent.map(k=>[k,el(k).value])),Fields:el('Fields').checked}));}catch{}
        }
        root.addEventListener('input',remember,{signal:events.signal});
        const draft = () => ({to:addresses(el('To').value),subject:el('Subject').value.trim(),body:el('Body').value.trim()});
        const requirements = () => ({purpose:el('Purpose').value,tone:el('Tone').value,audience:el('Audience').value.trim(),points:el('Points').value.trim(),fields:verifiedFields(shared,el('Fields').checked)});
        function readyDraft() {
            const d=draft();
            if(!d.subject || !d.body) throw Error('请先填写邮件主题和正文，或生成草稿。');
            return d;
        }
        function assignDraft(next) {
            el('Subject').value=next.subject;el('Body').value=next.body;remember();
        }
        let busy=false;
        function updateConnections() {
            const ai=Boolean(shared.isConnected?.('mail.compose'));
            const save=Boolean(shared.isConnected?.('mail.draft.create'));
            el('AI').disabled=busy||!ai;
            el('AIRevise').disabled=busy||!ai;
            el('Save').disabled=busy||!save;
            el('Connection').textContent=save&&ai ? '企业 AI 与邮箱草稿箱已连接。'
                : save ? '企业邮箱草稿箱已连接。企业 AI 拟稿需在连接设置中启用。'
                : ai ? '企业 AI 已连接。保存到企业草稿箱需连接邮箱。'
                : '本地拟稿可直接使用。连接企业服务后可使用企业 AI 和邮箱草稿箱。';
        }
        window.addEventListener('office:connectionchange',updateConnections,{signal:events.signal});
        updateConnections();
        function handle(id,fn) {
            el(id).onclick=async()=>{
                try{await fn();}catch(error){message(error.message||'操作未完成，请重试。');}
            };
        }
        handle('Generate',()=>{
            const req=requirements();
            if(!req.points && !Object.keys(req.fields).length) throw Error('请填写邮件要点，或引用已核对的附件字段。');
            assignDraft(buildDraft(req));
            message('本地草稿已生成，可在主题与正文中修改。');
        });
        handle('Revise',()=>{
            const current=el('Body').value;
            if(!current.trim()) throw Error('请先填写草稿正文。');
            const changed=revise(current,el('Revision').value,el('Audience').value.trim(),el('Tone').value);
            el('Body').value=changed;remember();message(changed===current?'当前正文已符合所选润色方式。':'已按所选方式润色正文。');
        });
        async function remote(action,payload) {
            if(busy) throw Error('上一项请求正在处理中。');
            if(!shared.isConnected?.(action)) throw Error('请先在连接设置中启用对应企业服务。');
            busy=true;updateConnections();message('正在请求企业服务…');
            try{return await shared.connect(action,payload);}
            finally{busy=false;updateConnections();}
        }
        async function composeAI(revision) {
            const req=requirements(),beforeSubject=el('Subject').value,beforeBody=el('Body').value;
            if(revision && !beforeBody.trim())throw Error('请先填写草稿正文。');
            if(!revision && !req.points && !Object.keys(req.fields).length)throw Error('请填写邮件要点，或引用已核对的附件字段。');
            const data=await remote('mail.compose',{...req,subject:revision?beforeSubject:'',body:revision?beforeBody:'',instruction:revision?el('Revision').value:'按用途、要点和语气拟写邮件'});
            if(!text(data?.subject).trim() || !text(data?.body).trim()) throw Error('企业服务未返回有效的邮件主题和正文。');
            if(beforeSubject!==el('Subject').value || beforeBody!==el('Body').value)throw Error('请求期间草稿已修改，已保留当前版本。需要时可再次拟稿。');
            assignDraft(data);message(revision?'企业 AI 已返回润色稿。':'企业 AI 已返回邮件草稿。');
        }
        handle('AI',()=>composeAI(false));handle('AIRevise',()=>composeAI(true));
        handle('Save',async()=>{
            const data=await remote('mail.draft.create',readyDraft());
            const identifier=data?.draftId??data?.id;
            if(!['string','number'].includes(typeof identifier)||!String(identifier).trim()) throw Error('企业服务未返回草稿编号，请在企业草稿箱核对。');
            message('已保存到企业邮箱草稿箱，编号 '+identifier+'。');
        });
        handle('Export',()=>{downloadMail(readyDraft());message('已生成 EML 草稿文件。');});
        handle('Client',()=>{
            const d=readyDraft();
            const url='mailto:'+d.to.map(encodeURIComponent).join(',')+'?subject='+encodeURIComponent(d.subject)+'&body='+encodeURIComponent(d.body.replace(/\r\n|\r|\n/g,'\r\n'));
            if(url.length>7500) throw Error('正文较长，请下载 EML 草稿以完整保留内容。');
            const link=document.createElement('a');link.href=url;document.body.append(link);link.click();link.remove();
            message('已请求打开系统邮箱客户端，请在客户端核对草稿。');
        });
    }
    window.OfficeMail={mount};
})();
