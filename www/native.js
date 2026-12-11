
// پل بین برنامه و اندروید: یادآورهای زمان‌بندی‌شده و دکمه‌ی بازگشت
(function(){
  const Cap = window.Capacitor || {};
  function plugin(n){
    if (Cap.Plugins && Cap.Plugins[n]) return Cap.Plugins[n];
    try { return Cap.registerPlugin ? Cap.registerPlugin(n) : null; } catch(e){ return null; }
  }
  const LN = plugin('LocalNotifications');
  const App = plugin('App');
  const CH = 'yadavar_alarm';
  const say = m => { try { if (typeof toast === 'function') toast(m); } catch(e){} };

  function idOf(s){
    let h = 0;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h) % 2000000000 + 1;
  }

  async function setup(){
    if (!LN) { say('⚠️ پلاگین اعلان بارگذاری نشد'); return; }
    try {
      let p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      if (p.display !== 'granted') say('⚠️ اجازه‌ی اعلان در تنظیمات گوشی خاموش است');
      await LN.createChannel({ id: CH, name: 'یادآورها', description: 'یادآور کارها',
        importance: 5, visibility: 1, vibration: true, lights: true });
      try {
        const e = await LN.checkExactNotificationSetting();
        if (e.exact_alarm !== 'granted') { say('⚠️ «هشدارها و یادآوری‌ها» را برای برنامه روشن کن'); await LN.changeExactNotificationSetting(); }
      } catch(e){}
    } catch (e) { console.error(e); }
  }

  async function resched(){
    if (!LN) return;
    try {
      const pending = await LN.getPending();
      if (pending.notifications.length)
        await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
      const list = [];
      S.tasks.forEach(t => {
        if (t.done || !t.due) return;
        const at = new Date(t.due - Math.max(0, t.rem) * 60000);
        if (at > new Date())
          list.push({ id: idOf(t.id), title: '⏰ ' + t.title, body: fmt(t.due), channelId: CH,
            schedule: { at, allowWhileIdle: true } });
      });
      if (list.length) await LN.schedule({ notifications: list });
    } catch (e) { console.error(e); say('خطا در زمان‌بندی: ' + (e && e.message || e)); }
  }

  const origSave = window.save;
  window.save = function(){ origSave(); resched(); };

  function testBtn(){
    const b = document.createElement('button');
    b.textContent = '🔔 تست';
    b.style.cssText = 'position:fixed;left:8px;bottom:76px;z-index:99;opacity:.7;border:0;border-radius:14px;padding:6px 10px;background:#333;color:#fff;font-size:12px';
    b.onclick = async () => {
      if (!LN) return say('⚠️ پلاگین اعلان بارگذاری نشد');
      try {
        await LN.schedule({ notifications: [{ id: 999999, title: '⏰ تست یادآور', body: 'اعلان کار می‌کند', channelId: CH,
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
        say('۵ ثانیه دیگر اعلان می‌آید؛ صفحه را قفل کن');
      } catch (e) { say('خطا: ' + (e && e.message || e)); }
    };
    document.body.appendChild(b);
  }

  async function init(){
    testBtn();
    await setup();
    if (App) App.addListener('backButton', () => {
      if ($('#modal').style.display === 'flex') closeM(); else App.exitApp();
    });
    resched();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
