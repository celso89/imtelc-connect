// IMTELC Connect: fundo das conversas (geral e por conversa) — guardado no dispositivo
(function () {
  const $$ = id => document.getElementById(id), K = 'wp';
  const PRESETS = [['Rosa', '#f4dfe3'], ['Menta', '#dcefe6'], ['Céu', '#dbe9f6'], ['Areia', '#efe6d6'], ['Vinho', '#2a0d16'], ['Noite', '#0f1420'],
    ['Degradê vinho', 'linear-gradient(160deg,#7b1230,#2a0d16)'], ['Pôr do sol', 'linear-gradient(160deg,#f6a35b,#c2385a)'], ['Oceano', 'linear-gradient(160deg,#2b6cb0,#1a2a55)']];
  const load = () => { try { const d = JSON.parse(localStorage.getItem(K)); if (d && typeof d === 'object') return { all: d.all || null, per: d.per || {} }; } catch (e) {} return { all: null, per: {} }; };
  const store = d => { try { localStorage.setItem(K, JSON.stringify(d)); return true; } catch (e) { return false; } };
  const key = () => (typeof rk === 'function' ? rk() : '');
  const wpFor = k => { const d = load(), p = d.per[k]; return p !== undefined ? p : d.all; };
  const css = w => !w || w.t === 'def' ? '' : w.t === 'img' ? `url("${w.v}") center/cover no-repeat` : w.v;

  function applyWp() { const c = document.querySelector('.cv'); if (c) c.style.background = css(wpFor(key())); }

  const st = document.createElement('style');
  st.textContent = '.wpg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 2px 12px}.wpt{position:relative;aspect-ratio:4/5;border-radius:16px;border:2px solid var(--l);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:6px;overflow:hidden;background:var(--bg);color:var(--v2);font:600 13px system-ui;text-align:center;transition:transform .1s}.wpt:active{transform:scale(.97)}.wpt.on{border-color:var(--v2);box-shadow:0 0 0 2px var(--v2)}.wpt.on:after{content:\"\\2713\";position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;background:var(--v2);color:#fff;font:700 13px/22px system-ui;text-align:center}.wpt.wpx{background:color-mix(in srgb,var(--v2) 6%,var(--card));border-style:dashed}.wpt svg{display:block}.wpt .wpl{color:var(--t);font-weight:600;line-height:1.2}';
  document.head.appendChild(st);

  const IMG = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/></svg>', RST = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5"/></svg>';
  let scope = 'all', ckey = '';
  window.IS_wpOpen = function (s) {
    scope = s || 'all'; ckey = key();
    const d = load(), cur = scope === 'chat' ? d.per[ckey] : d.all, same = v => cur && cur.v === v, isDef = scope === 'chat' ? cur && cur.t === 'def' : !cur;
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 4px">Fundo ${scope === 'chat' ? 'desta conversa' : 'das conversas'}</h3>
<div class="wpg"><button class="wpt wpx${isDef ? ' on' : ''}" onclick="IS_wpSet(-1)">${RST}<span class="wpl">Padrão</span></button>
${PRESETS.map(([n, v], i) => `<button class="wpt${same(v) ? ' on' : ''}" style="background:${v}" onclick="IS_wpSet(${i})" aria-label="${n}"></button>`).join('')}
<label class="wpt wpx${cur && cur.t === 'img' ? ' on' : ''}">${IMG}<span class="wpl">Escolher imagem</span><input type="file" accept="image/*" hidden onchange="IS_wpImg(this.files[0])"></label></div>
${scope === 'chat' ? `<button class="act" onclick="IS_wpSet('geral')"><span>Usar o fundo geral</span></button>` : ''}</div>`;
    modal.classList.add('on');
  };
  function save(w) {
    const d = load();
    if (scope === 'all') d.all = w && w.t !== 'def' ? w : null; else if (w === 'geral') delete d.per[ckey]; else d.per[ckey] = w;
    if (!store(d)) return toast('Sem espaço para guardar esta imagem.');
    applyWp(); modal.classList.remove('on'); toast('Fundo atualizado');
  }
  window.IS_wpSet = i => save(i === 'geral' ? 'geral' : i < 0 ? { t: 'def' } : { t: PRESETS[i][1].startsWith('linear') ? 'grad' : 'color', v: PRESETS[i][1] });
  window.IS_wpImg = async f => { if (!f) return; try { save({ t: 'img', v: await shrink(f, 900) }); } catch (e) { toast('Não consegui abrir a foto.'); } };

  // a opção "Fundo da conversa" está no menu ⋮ (chatMenu em app.js)

  // opção nas Definições (cartão criado pelo theme.js)
  function settings() {
    const c = $$('theme-card'); if (!c || $$('wp-set')) return;
    const d = document.createElement('div'); d.id = 'wp-set';
    d.innerHTML = '<label style="display:block;margin-top:12px">Fundo das conversas</label><div class="row" style="margin:6px 0 0"><button type="button" class="b s sm" onclick="IS_wpOpen(\'all\')">Escolher fundo</button></div>';
    c.appendChild(d);
  }
  const tick = () => { applyWp(); settings(); };
  new MutationObserver(tick).observe($$('app'), { childList: true }); tick();
})();
