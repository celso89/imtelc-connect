// Botão "Ativar notificações" do IMTELC Connect
(function () {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
  const token = () => { try { return localStorage.getItem('tk'); } catch (e) { return null; } };
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function subscribe(t) {
    const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
    const { key } = await (await fetch('/api/push/key')).json(); if (!key) throw new Error('Push não está ativo no servidor.');
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    const r = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(sub) });
    if (!r.ok) throw new Error('Não foi possível guardar a subscrição.');
  }
  function button() {
    if (document.getElementById('push-btn')) return;
    const w = document.createElement('div'); w.id = 'push-btn';
    w.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(70px + env(safe-area-inset-top,0px));z-index:30;display:flex;gap:6px;align-items:center;background:#7b1230;color:#fff;border-radius:999px;padding:4px 6px 4px 16px;box-shadow:0 6px 20px -6px rgba(60,10,25,.6);font:600 14px system-ui';
    w.innerHTML = '<span id="push-go" style="cursor:pointer;padding:8px 0">🔔 Ativar notificações</span><button id="push-x" aria-label="Fechar" style="background:none;border:0;color:#fff;font-size:20px;padding:4px 10px;cursor:pointer">×</button>';
    w.querySelector('#push-x').onclick = () => w.remove();
    w.querySelector('#push-go').onclick = async () => {
      try { const t = token(); if (!t) return alert('Entra na tua conta primeiro.'); if (await Notification.requestPermission() !== 'granted') return alert('Notificações bloqueadas. Ativa-as nas definições do navegador.'); await subscribe(t); w.remove(); alert('Notificações ativadas! ✅'); }
      catch (e) { alert(e.message || 'Erro ao ativar.'); }
    };
    document.body.appendChild(w);
  }
  const timer = setInterval(check, 3000); check();
  function check() {
    const t = token(); if (!t) return;
    if (Notification.permission === 'granted') { subscribe(t).catch(() => {}); return clearInterval(timer); } // renova a subscrição em silêncio
    if (Notification.permission === 'default') { button(); clearInterval(timer); }
  }
})();
