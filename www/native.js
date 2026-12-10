// پل بین برنامه و امکانات اندروید: یادآورهای زمان‌بندی‌شده و دکمه‌ی بازگشت
(function(){
  const Plugins = (window.Capacitor && window.Capacitor.Plugins) || {};
  const LN = Plugins.LocalNotifications;
  const App = Plugins.App;

  // شناسه‌ی عددی ثابت برای هر کار
  function idOf(s){
    let h = 0;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h) % 2000000000 + 1;
  }

  // همه‌ی یادآورهای قبلی را پاک و یادآورهای آینده را دوباره می‌سازد
  async function resched(){
    if (!LN) return;
    try {
      const pending = await LN.getPending();
      if (pending.notifications.length)
        await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
      const list = [];
      S.tasks.forEach(t => {
        if (t.done || !t.due || t.rem < 0) return;
        const at = new Date(t.due - Math.max(0, t.rem) * 60000);
        if (at > new Date())
          list.push({ id: idOf(t.id), title: '⏰ ' + t.title, body: fmt(t.due), schedule: { at, allowWhileIdle: true } });
      });
      if (list.length) await LN.schedule({ notifications: list });
    } catch (e) { console.error(e); }
  }

  // هر بار که برنامه ذخیره می‌شود، یادآورها هم به‌روز می‌شوند
  const origSave = window.save;
  window.save = function(){ origSave(); resched(); };

  document.addEventListener('DOMContentLoaded', () => {
    if (LN) LN.requestPermissions();
    if (App) App.addListener('backButton', () => {
      if ($('#modal').style.display === 'flex') closeM();
      else App.exitApp();
    });
    resched();
  });
})();
