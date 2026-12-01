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
  st.textContent = '.wpg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 2px 12px}.wpt{aspect-ratio:3/4;border-radius:14px;border:2px solid var(--l);cursor:pointer;display:grid;place-items:center;color:var(--t);font:600 13px system-ui;padding:0;overflow:hidden;text-align:center;background:var(--bg)}.wpt.on{border-color:var(--v2);box-shadow:0 0 0 2px var(--v2)}.wpt span{background:#0006;color:#fff;border-radius:99px;padding:2px 8px}';
  document.head.appendChild(st);

  let scope = 'all', ckey = '';
  window.IS_wpOpen = function (s) {
    scope = s || 'all'; ckey = key();
    const d = load(), cur = scope === 'chat' ? d.per[ckey] : d.all, same = v => cur && cur.v === v, isDef = scope === 'chat' ? cur && cur.t === 'def' : !cur;
    mbox.innerHTML = `<div class="shx"><div class="grip"></div><h3 style="margin:2px 4px 4px">Fundo ${scope === 'chat' ? 'desta conversa' : 'das conversas'}</h3>
<div class="wpg"><button class="wpt${isDef ? ' on' : ''}" onclick="IS_wpSet(-1)"><span>Padrão</span></button>
${PRESETS.map(([n, v], i) => `<button class="wpt${same(v) ? ' on' : ''}" style="background:${v}" onclick="IS_wpSet(${i})" aria-label="${n}"></button>`).join('')}
<label class="wpt${cur && cur.t === 'img' ? ' on' : ''}"><span>📷 Foto</span><input type="file" accept="image/*" hidden onchange="IS_wpImg(this.files[0])"></label></div>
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

  // opção no menu ⋮ da conversa
  try {
    const _cm = chatMenu;
    chatMenu = async function () { await _cm.apply(this, arguments); const sh = document.querySelector('#mbox .sheet'); if (sh && !$$('wp-chat')) { const b = document.createElement('button'); b.id = 'wp-chat'; b.className = 'b s'; b.textContent = '🖼️ Fundo da conversa'; b.onclick = () => IS_wpOpen('chat'); sh.insertBefore(b, sh.firstChild); } };
  } catch (e) {}

  // opção nas Definições (cartão criado pelo theme.js)
  function settings() {
    const c = $$('theme-card'); if (!c || $$('wp-set')) return;
    const d = document.createElement('div'); d.id = 'wp-set';
    d.innerHTML = '<label style="display:block;margin-top:12px">Fundo das conversas</label><div class="row" style="margin:6px 0 0"><button type="button" class="b s sm" onclick="IS_wpOpen(\'all\')">🖼️ Escolher fundo</button></div>';
    c.appendChild(d);
  }
  const tick = () => { applyWp(); settings(); };
  new MutationObserver(tick).observe($$('app'), { childList: true }); tick();
})();
