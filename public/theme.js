// IMTELC Connect: tema Claro / Escuro / Automático (guardado no dispositivo)
(function () {
  const K = 'theme', root = document.documentElement;
  const get = () => { try { return localStorage.getItem(K) || 'auto'; } catch (e) { return 'auto'; } };
  function apply(t) {
    if (t === 'light' || t === 'dark') { root.setAttribute('data-theme', t); root.style.colorScheme = t; }
    else { root.removeAttribute('data-theme'); root.style.colorScheme = ''; }
    const m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = t === 'auto' ? 'light dark' : t;
  }
  const st = document.createElement('style');
  st.textContent = ':root[data-theme="dark"]{--bg:#1a0b10;--card:#2a141b;--t:#f6e9ea;--m:#b79ea5;--l:#4a2832;--o:#e08aa0}:root[data-theme="dark"] .b.s{color:var(--o);border-color:var(--o)}';
  document.head.appendChild(st);
  apply(get()); // aplica já, antes de a página aparecer

  const opts = [['light', '☀️ Claro'], ['dark', '🌙 Escuro'], ['auto', '⚙️ Automático']];
  function card() {
    const host = document.getElementById('app');
    if (!host || document.getElementById('theme-card') || !document.getElementById('ef')) return; // só no teu perfil
    const c = document.createElement('div'); c.className = 'card'; c.id = 'theme-card';
    c.innerHTML = '<h3>Definições</h3><label>Aparência</label><div class="row" style="margin:6px 0 8px"></div><small style="color:var(--m)">Automático segue o tema do telemóvel.</small>';
    const row = c.querySelector('.row');
    const paint = () => row.querySelectorAll('button').forEach(b => { const on = b.dataset.t === get(); b.className = 'b sm' + (on ? '' : ' s'); b.setAttribute('aria-pressed', on); });
    opts.forEach(([v, l]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = v; b.textContent = l; b.onclick = () => { try { localStorage.setItem(K, v); } catch (e) {} apply(v); paint(); }; row.appendChild(b); });
    paint(); host.appendChild(c);
  }
  document.addEventListener('DOMContentLoaded', () => { const app = document.getElementById('app'); if (app) { new MutationObserver(card).observe(app, { childList: true }); card(); } });
})();
