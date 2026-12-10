// NOVA canlı kullanıcı sayacı: sayfa açık ve ekrandayken ~50 saniyede bir "buradayım" der.
// IP ya da kişisel bilgi göndermez; yalnızca bu tarayıcıya ait rastgele bir numara ve açık sayfa.
(() => {
  const OK = /^[A-Za-z0-9_-]{16,40}$/;
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  let vid;
  try { vid = localStorage.getItem("nova_vid"); if (!OK.test(vid || "")) { vid = newId(); localStorage.setItem("nova_vid", vid); } }
  catch { vid = newId(); }

  let last = 0;
  function beat() {
    if (document.visibilityState !== "visible") return;
    const now = Date.now();
    if (now - last < 15000) return;
    last = now;
    fetch("/api/nabiz", {
      method: "POST", keepalive: true, credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ v: vid, p: location.pathname }),
    }).catch(() => {});
  }
  beat();
  setInterval(beat, 50000);
  document.addEventListener("visibilitychange", beat);
})();
