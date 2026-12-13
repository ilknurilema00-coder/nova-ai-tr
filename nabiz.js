// NOVA canlı kullanıcı sayacı: sayfa açık ve ekrandayken ~50 saniyede bir "buradayım" der.
// IP ya da kişisel bilgi göndermez; yalnızca bu tarayıcıya ait rastgele bir numara ve açık sayfa.
(() => {
  const OK = /^[A-Za-z0-9_-]{16,40}$/;
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  let vid;
  try { vid = localStorage.getItem("nova_vid"); if (!OK.test(vid || "")) { vid = newId(); localStorage.setItem("nova_vid", vid); } }
  catch { vid = newId(); }

  // Sayaç kurulmadan önce de NOVA'yı kullanmış mı? Tarayıcıdaki sohbet/plan/not/kod kayıtlarının
  // en eskisinin tarihine bakılır (kimliklerin başı oluşturulma zamanıdır). İçerik gönderilmez, sadece tarih.
  function firstUse() {
    let min = Infinity;
    const MIN_OK = Date.UTC(2024, 0, 1), now = Date.now();
    const take = t => { if (Number.isFinite(t) && t >= MIN_OK && t <= now && t < min) min = t; };
    const fromId = id => { const m = /^[0-9a-z]{8}/.exec(String(id || "")); if (m) take(parseInt(m[0], 36)); };
    for (const k of ["nova.chats", "nova.plans", "nova.notes", "nova.codes"]) {
      let arr; try { arr = JSON.parse(localStorage.getItem(k) || "[]"); } catch { continue; }
      if (!Array.isArray(arr)) continue;
      for (const x of arr) { if (!x || typeof x !== "object") continue; fromId(x.id); take(+x.created); take(+x.updated); }
    }
    return min === Infinity ? 0 : min;
  }
  let ilk = 0; try { ilk = firstUse(); } catch {}

  let last = 0, sentIlk = false;
  function beat() {
    if (document.visibilityState !== "visible") return;
    const now = Date.now();
    if (now - last < 15000) return;
    last = now;
    fetch("/api/nabiz", {
      method: "POST", keepalive: true, credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sentIlk ? { v: vid, p: location.pathname } : { v: vid, p: location.pathname, ilk, f: 1 }),
    }).catch(() => {});
    sentIlk = true;
  }
  beat();
  setInterval(beat, 50000);
  document.addEventListener("visibilitychange", beat);
})();
