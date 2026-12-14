(() => {
    'use strict';
    const root = document.getElementById('monitorFxConverter');
    const fx = window.investMonitorFx;
    if (!root || !fx) return;
    const currency = {CNY:'人民币',USD:'美元',EUR:'欧元',HKD:'港元'};
    const amount = root.querySelector('#fxAmount'), from = root.querySelector('#fxFrom'), to = root.querySelector('#fxTo');
    const custom = root.querySelector('#fxCustomRate'), formula = root.querySelector('#fxFormula'), output = root.querySelector('#fxResult');
    const number = (n,max=6) => n.toLocaleString('zh-CN',{maximumFractionDigits:max});
    const fmt = n => n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
    for (const [code,name] of Object.entries(currency)) {
        if (!(fx.rates[code] > 0)) continue;
        for (const select of [from,to]) select.add(new Option(code+' '+name,code));
    }
    from.value='USD';to.value='CNY';
    function render() {
        const a=from.value,b=to.value,same=a===b;
        const reference=fx.rates[a]/fx.rates[b];
        const useCustom=!same && custom.value!=='';
        const rate=useCustom ? custom.valueAsNumber : reference;
        custom.disabled=same;
        custom.placeholder=number(reference,8);
        root.querySelector('#fxCustomLabel').textContent='1 '+currency[a]+' 兑换多少'+currency[b];
        const note=root.querySelector('#fxRateNote');
        note.textContent=same?'同币种汇率为 1。':useCustom?'使用自填报价。':'示例参考汇率 · '+fx.asOf;
        if (!Number.isFinite(rate) || rate<=0 || (!same && custom.validity.badInput)) {
            output.textContent='—';formula.textContent='请填写大于 0 的汇率，或清空以使用参考汇率。';return;
        }
        const value=amount.valueAsNumber;
        if (!Number.isFinite(value) || value<0 || !Number.isSafeInteger(Math.round(value*100))) {
            output.textContent='—';formula.textContent=amount.value==='' && !amount.validity.badInput ? '输入金额即可换算。':'请输入有效的非负金额。';return;
        }
        const converted=value*rate;
        if (!Number.isSafeInteger(Math.round(converted*100))) {
            output.textContent='—';formula.textContent='换算结果超出可显示的金额范围。';return;
        }
        output.textContent=fmt(converted)+' '+currency[b];
        let calc=number(value)+' × '+number(rate,8);
        if (!same && !useCustom) {
            if (a==='CNY') calc=number(value)+' ÷ '+number(fx.rates[b]);
            else if (b!=='CNY') calc=number(value)+' × '+number(fx.rates[a])+' ÷ '+number(fx.rates[b]);
        }
        formula.textContent=calc+' ≈ '+fmt(converted)+' '+currency[b];
    }
    function currencyChanged() { custom.value='';render(); }
    from.addEventListener('change',currencyChanged);
    to.addEventListener('change',currencyChanged);
    amount.addEventListener('input',render);
    custom.addEventListener('input',render);
    root.querySelector('#fxSwap').onclick=()=>{
        [from.value,to.value]=[to.value,from.value];
        currencyChanged();
    };
    render();
})();
