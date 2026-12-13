// NOVA HOLO MOD — alkışla uyanır, sesle konuşur, holo masa panelleri, kamerayla el takibi.
// Tamamen tarayıcıda çalışır; kamera ve mikrofon görüntüsü hiçbir yere gönderilmez.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const btn = $("holoNav"); if (!btn) return;

  const css = `
#holoMode{position:fixed;inset:0;z-index:9000;background:radial-gradient(circle at 50% 42%,#0c2448 0,#050a16 55%,#02040a 100%);color:#e9f1ff;font:15px/1.45 Manrope,system-ui,sans-serif;overflow:hidden;user-select:none;touch-action:none}
#holoMode[hidden]{display:none}
#hTop{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:14px 18px;z-index:5}
#hTop b{font:700 20px Sora,sans-serif;letter-spacing:.5px}#hTop .st{color:#8ea3c4}#hTop .sp{flex:1}
#hTop button,.hp button{font:inherit;font-weight:700;border:1px solid #1f3d6b;background:#0a1830cc;color:#e9f1ff;border-radius:999px;padding:7px 13px;cursor:pointer}
#hTop button.on{border-color:#43d9ff;box-shadow:0 0 14px #43d9ff66}
#hClock{font:700 22px Sora,sans-serif;color:#c9f4ff}
#hCv{position:absolute;inset:0;width:100%;height:100%}
#hSay{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);width:min(760px,92vw);text-align:center;z-index:4}
#hSay .q{color:#8ea3c4;font-size:14px;min-height:1.4em}#hSay .a{margin-top:6px;font-size:17px;max-height:26vh;overflow:auto;background:#050c1ccc;border:1px solid #1b2c4a;border-radius:16px;padding:10px 14px;display:none;text-align:left;white-space:pre-wrap;user-select:text}
#hSay form{display:flex;gap:8px;margin-top:8px}#hSay input{flex:1;font:inherit;background:#0a1426;border:1px solid #1b2c4a;color:#e9f1ff;border-radius:999px;padding:9px 14px}
.hp[hidden]{display:none}.hp{position:absolute;width:300px;background:linear-gradient(180deg,#0d2346e6,#081428e6);border:1px solid #2a5d93;border-radius:18px;box-shadow:0 0 26px #43d9ff33,inset 0 0 30px #43d9ff10;z-index:3;transition:box-shadow .2s,border-color .2s,transform .2s}
.hp.focus{border-color:#43d9ff;box-shadow:0 0 40px #43d9ff88;transform:scale(1.03)}
.hp.grab{border-color:#ffd27a;box-shadow:0 0 40px #ffd27a77}
.hp h3{margin:0;padding:10px 14px;font:700 14px Sora,sans-serif;color:#9fe9ff;cursor:grab;border-bottom:1px solid #1b3a66;display:flex;justify-content:space-between}
.hp .bd{padding:10px 14px;font-size:13.5px;max-height:260px;overflow:auto}
.hp .row{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed #1b3a66}.hp .row:last-child{border:0}
.hp .up{color:#3ddc84}.hp .dn{color:#ff7a8a}.hp .mu{color:#8ea3c4}
.hp textarea{width:100%;box-sizing:border-box;background:#06101f;color:#c9f4ff;border:1px solid #1b2c4a;border-radius:10px;font:13px/1.4 ui-monospace,Consolas,monospace;padding:8px;resize:vertical;user-select:text}
.hp pre{margin:6px 0 0;background:#030912;border-radius:10px;padding:8px;font:12.5px ui-monospace,Consolas,monospace;white-space:pre-wrap;max-height:110px;overflow:auto;color:#8ff0c8}
#hCam{position:absolute;right:16px;bottom:16px;width:200px;height:150px;border-radius:14px;border:1px solid #2a5d93;object-fit:cover;transform:scaleX(-1);z-index:4;opacity:.85}
#hCam[hidden]{display:none}
#hCur{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid #43d9ff;box-shadow:0 0 18px #43d9ff;z-index:8;pointer-events:none;display:none}
#hCur.pinch{background:#ffd27a;border-color:#ffd27a;transform:scale(.7)}
#hHelp{position:absolute;left:16px;bottom:16px;max-width:250px;font-size:12.5px;color:#8ea3c4;z-index:4}
@media(max-width:760px){.hp{width:250px}#hCam{width:120px;height:90px}#hHelp{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement("div"); root.id = "holoMode"; root.hidden = true;
  root.innerHTML = `<canvas id="hCv"></canvas>
  <div id="hTop"><b>NOVA</b><span class="st" id="hState">Uykuda</span><span class="sp"></span><span id="hClock"></span>
    <button id="hPan" type="button">🪟 Paneller</button><button id="hHs" type="button" title="Kulaklık takılıyken aç">🎧 Kulaklık</button><button id="hClap" type="button" title="Mikrofonla alkışı dinle">👏 Alkış</button><button id="hCamB" type="button" title="Kamerayla el kontrolü">🖐️ Eller serbest</button><button id="hMic" type="button">🎤 Konuş</button><button id="hX" type="button">✕ Çık</button></div>
  <div id="hSay"><div class="q" id="hQ">💤 Uyku modu · alkışla ya da "NOVA" de, uyansın · uyanıkken parmak şıklat, uyusun</div><div class="a" id="hA"></div>
    <form id="hF"><input id="hIn" placeholder="NOVA'ya yaz ya da 🎤 ile söyle…" autocomplete="off"><button type="submit">➤</button></form></div>
  <video id="hCam" playsinline muted hidden></video><div id="hCur"></div>
  <div id="hHelp">🖐️ <b>El:</b> işaret parmağın imleç · <b>kısa sıkıştır-bırak</b> = tıkla · <b>sıkıştırıp tut</b> = paneli taşı · <b>iki elini göster, aç/yaklaştır</b> = yakınlaştır/uzaklaştır · eli hızlıca <b>sağa-sola çek</b> = panel değiştir.<br>🗣️ <b>Ses:</b> "not defterini aç / kapat", "hepsini kapat", "uyu", "çık".</div>`;
  document.body.appendChild(root);

  // ---------- paneller ----------
  const panels = [
    { id: "plan", t: "📚 Çalışma planı", x: .04, y: .12 },
    { id: "py", t: "💻 Online Python", x: .04, y: .52 },
    { id: "pz", t: "📈 Borsa · altın · döviz", x: .74, y: .12 },
    { id: "not", t: "📒 Not defteri", x: .74, y: .52 },
    { id: "md", t: "🎬 Medya", x: .33, y: .55 },
  ];
  for (const p of panels) {
    const el = document.createElement("section"); el.className = "hp"; el.dataset.id = p.id;
    el.hidden = true; el.innerHTML = `<h3>${p.t}<span><span class="mu">⠿</span> <span class="hcl" style="cursor:pointer;margin-left:6px">✕</span></span></h3><div class="bd"></div>`; root.appendChild(el); p.el = el; p.bd = el.querySelector(".bd");
  }
  const place = () => { const W = innerWidth, H = innerHeight; for (const p of panels) if (!p.moved && !p.el.hidden) { p.el.style.left = Math.min(W - p.el.offsetWidth - 8, p.x * W) + "px"; p.el.style.top = Math.min(H - 200, p.y * H + 40) + "px"; } };
  addEventListener("resize", () => { if (!root.hidden) place(); });

  // plan
  function renderPlan() {
    const P = panels[0].bd; let d = null;
    try { const { plans, planCur } = NOVA.plans(); const p = plans.find(x => x.id === planCur) || plans[0]; d = p; } catch { }
    if (!d) { P.innerHTML = `<div class="mu">Henüz planın yok.</div><button type="button" data-go="plan">Plan oluştur</button>`; return; }
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset()); const iso = today.toISOString().slice(0, 10);
    const days = d.plan.gunler; let i = days.findIndex(g => g.tarih === iso); if (i < 0) i = 0;
    const rows = days.slice(i, i + 5).map(g => `<div class="row"><b>${esc(new Date(g.tarih + "T12:00").toLocaleDateString("tr-TR", { weekday: "short" }))}</b><span>${g.gorevler.slice(0, 2).map(t => esc(t.ders + " · " + (t.konu || "")) + ` <span class="mu">${t.soru ? t.soru + " soru · " : ""}${t.dakika} dk</span>`).join("<br>")}</span></div>`).join("");
    P.innerHTML = `<div class="mu" style="margin-bottom:4px">${esc(d.plan.baslik)}</div>${rows}<button type="button" data-go="plan" style="margin-top:6px">Planı aç</button>`;
  }
  // python
  panels[1].bd.innerHTML = `<textarea id="hPy" rows="4" spellcheck="false">for ders in ["Mat", "Fizik"]:\n    print(ders)</textarea><button type="button" id="hRun">▶ Çalıştır</button> <button type="button" data-go="kod">Kod alanı</button><pre id="hOut">Çıktı burada görünecek</pre>`;
  let pyW = null;
  const PY = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
  function runPy() {
    const out = $("hOut"); out.textContent = pyW ? "Çalışıyor…" : "Python yükleniyor (ilk sefer ~10 sn)…";
    if (!pyW) {
      const src = `importScripts("${PY}pyodide.js");const r=loadPyodide({indexURL:"${PY}"});onmessage=async e=>{const py=await r;let o="";py.setStdout({batched:s=>o+=s+"\\n"});py.setStderr({batched:s=>o+=s+"\\n"});try{await py.runPythonAsync(e.data);postMessage(o||"(çıktı yok)")}catch(x){postMessage(o+String(x.message||x).split("\\n").slice(-3).join("\\n"))}}`;
      pyW = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    }
    pyW.onmessage = e => { out.textContent = e.data; };
    pyW.postMessage($("hPy").value);
  }
  panels[1].bd.addEventListener("click", e => { if (e.target.id === "hRun") runPy(); });
  // piyasa
  async function renderMarket() {
    const B = panels[2].bd; if (!B.innerHTML) B.innerHTML = `<div class="mu">Yükleniyor…</div>`;
    try {
      const d = await (await fetch("/api/piyasa", { cache: "no-store" })).json();
      const f = (v, u) => v.toLocaleString("tr-TR", { maximumFractionDigits: u === "puan" || u === "$" ? 0 : 2 }) + " " + u;
      B.innerHTML = d.liste.map(x => `<div class="row"><b>${esc(x.ad)}</b><span>${f(x.deger, x.birim)} ${x.degisim == null ? "" : `<span class="${x.degisim >= 0 ? "up" : "dn"}">${x.degisim >= 0 ? "▲" : "▼"}${Math.abs(x.degisim).toFixed(2)}%</span>`}</span></div>`).join("") + `<div class="mu" style="margin-top:6px">Kaynak: ${esc(d.kaynak)} · ${new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })} · BIST ~15 dk gecikmeli</div>`;
    } catch { B.innerHTML = `<div class="mu">Veri şu an alınamadı.</div>`; }
  }
  // medya (YouTube oynatıcı)
  panels[4].el.style.width = "min(560px,92vw)";
  panels[4].bd.innerHTML = `<div id="hMedia" style="aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden"></div><div class="mu" id="hMediaT" style="margin-top:6px"></div>`;
  function playYT(id, title) { $("hMedia").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen style="width:100%;height:100%;border:0"></iframe>`; $("hMediaT").innerHTML = esc(title || "") + ` · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" style="color:#43d9ff">YouTube'da aç</a>`; focusPanel(4); }
  function stopMedia() { $("hMedia").innerHTML = ""; $("hMediaT").textContent = ""; panels[4].el.hidden = true; }
  function openTab(url, label) {   // tarayıcı yeni sekmeyi engellerse tıklanabilir düğme göster
    let w = null; try { w = window.open(url, "_blank"); } catch { }
    const A = $("hA"); A.style.display = "block";
    A.innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener" style="display:inline-block;background:#1db954;color:#fff;font-weight:800;padding:10px 18px;border-radius:999px;text-decoration:none">▶ ${esc(label)}</a>` +
      (w ? "" : `<div class="mu" style="margin-top:8px;color:#ffd27a">⚠️ Tarayıcı yeni sekmeyi engelledi. Düğmeye bas (ya da elinle sıkıştır-bırak). Bir daha sormaması için adres çubuğunun sağındaki 🚫 simgesine tıklayıp <b>"Her zaman izin ver"</b> seç.</div>`);
    return !!w;
  }
  async function media(kind, q) {
    if (!q) { talkThen("Neyi açayım?"); return; }
    if (kind === "muzik") {
      const ok = openTab("https://open.spotify.com/search/" + encodeURIComponent(q), "Spotify'da aç: " + q);
      if (ok) { talkThen(q + ", Spotify'da açtım."); return; }
      try { const d = await (await fetch("/api/medya?tur=yt&q=" + encodeURIComponent(q + " şarkı"))).json(); if (d.youtube) { playYT(d.youtube, q); talkThen("Spotify açılamadı, şimdilik YouTube'dan çalıyorum."); return; } } catch { }
      talkThen("Spotify düğmesine basarsan açılır."); return;
    }
    setState("Arıyor…");
    try {
      const d = await (await fetch("/api/medya?tur=" + (kind === "dizi" ? "dizi" : "yt") + "&q=" + encodeURIComponent(q))).json();
      if (d.netflix) { const ok = openTab(d.netflix, "Netflix'te aç: " + d.baslik); talkThen(ok ? d.baslik + ", Netflix'te açtım." : d.baslik + " Netflix'te var. Ekrandaki düğmeye bas."); }
      else if (d.youtube) { playYT(d.youtube, d.baslik || q); talkThen(kind === "dizi" ? (d.baslik || q) + " Netflix'te yok, YouTube'dan açtım." + (d.diger && d.diger.length ? " " + d.diger.map(x => x.ad).join(", ") + " platformunda da var." : "") : "Açtım."); }
      else talkThen("Bulamadım.");
    } catch { talkThen("Şu an açamadım."); }
    setState("Uyanık");
  }
  // not
  panels[3].bd.innerHTML = `<textarea id="hNote" rows="6" placeholder="Hızlı not… (bu tarayıcıda saklanır)"></textarea><button type="button" data-go="not">Defteri aç</button>`;
  try { $("hNote").value = localStorage.getItem("nova.holo.not") || ""; } catch { }
  $("hNote").addEventListener("input", e => { try { localStorage.setItem("nova.holo.not", e.target.value); } catch { } });
  root.addEventListener("click", e => { const x = e.target.closest(".hcl"); if (x) { x.closest(".hp").hidden = true; return; } const g = e.target.closest("[data-go]"); if (g) { close(); NOVA.view(g.dataset.go); } });

  // ---------- sürükleme (fare / dokunma) ----------
  let drag = null;
  root.addEventListener("pointerdown", e => { const h = e.target.closest(".hp h3"); if (!h) return; const el = h.parentElement; drag = { el, dx: e.clientX - el.offsetLeft, dy: e.clientY - el.offsetTop }; el.classList.add("grab"); h.setPointerCapture(e.pointerId); });
  root.addEventListener("pointermove", e => { if (!drag) return; moveTo(drag.el, e.clientX - drag.dx, e.clientY - drag.dy); });
  root.addEventListener("pointerup", () => { if (drag) drag.el.classList.remove("grab"); drag = null; });
  function moveTo(el, x, y) { el.style.left = Math.max(0, Math.min(innerWidth - 60, x)) + "px"; el.style.top = Math.max(50, Math.min(innerHeight - 50, y)) + "px"; const p = panels.find(p => p.el === el); if (p) p.moved = true; }

  // ---------- küre ----------
  const cv = $("hCv"), cx = cv.getContext("2d"); let W = 0, H = 0, awake = false, talk = 0, raf = 0, t0 = performance.now();
  const PTS = []; { const N = 700, ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y); PTS.push([Math.cos(ga * i) * r, y, Math.sin(ga * i) * r]); } }
  function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function frame(now) {
    raf = requestAnimationFrame(frame); const t = (now - t0) / 1000;
    const speaking = speechSynthesis && speechSynthesis.speaking; talk += ((speaking ? .6 + .4 * Math.abs(Math.sin(t * 9)) : 0) - talk) * .2;
    cx.clearRect(0, 0, W, H);
    const X = W / 2, Y = H * .42, R = Math.min(W, H) * (awake ? .2 : .16) * (1 + talk * .06) * (typeof sphereZ === "number" ? sphereZ : 1), br = awake ? 1 : .35 + .1 * Math.sin(t * 1.2);
    const g = cx.createRadialGradient(X, Y, R * .1, X, Y, R * 2); g.addColorStop(0, `rgba(67,217,255,${.35 * br + talk * .25})`); g.addColorStop(1, "rgba(26,125,255,0)");
    cx.fillStyle = g; cx.beginPath(); cx.arc(X, Y, R * 2, 0, 7); cx.fill();
    const ry = t * (awake ? .5 : .15), rx = .35;
    for (const [a, b, c] of PTS) { let x = a * Math.cos(ry) + c * Math.sin(ry), z = -a * Math.sin(ry) + c * Math.cos(ry), y = b * Math.cos(rx) - z * Math.sin(rx); z = b * Math.sin(rx) + z * Math.cos(rx); const d = (z + 1) / 2; cx.globalAlpha = (.15 + d * .85) * br; cx.fillStyle = d > .6 ? "#d6f7ff" : "#43d9ff"; cx.beginPath(); cx.arc(X + x * R, Y + y * R, (1 + d * 2.4) * R / 220, 0, 7); cx.fill(); }
    cx.globalAlpha = .5 * br; cx.strokeStyle = "#43d9ff"; cx.lineWidth = 1.6;
    for (const k of [.3, -.25]) { cx.save(); cx.translate(X, Y); cx.rotate(k + Math.sin(t * .4) * .05); cx.beginPath(); cx.ellipse(0, 0, R * 1.6, R * .44, 0, 0, 7); cx.stroke(); cx.restore(); }
    cx.globalAlpha = 1;
  }
  cv.addEventListener("click", e => { if (Math.hypot(e.clientX - W / 2, e.clientY - H * .42) < Math.min(W, H) * .25) awake ? listen() : wake(); });

  // ---------- uyku / uyanma / konuşma ----------
  const setState = s => { $("hState").textContent = s; };
  let lastSpoken = "", wokeAt = 0, lastHeard = 0, lastSnap = 0;
  let headset = false; try { headset = localStorage.getItem("nova.holo.kulaklik") === "1"; } catch { }
  function talkThen(text) { say(text); }
  function afterSpeech() { }

  function say(text) { lastSpoken = text; try { if (!speechSynthesis) return; const u = new SpeechSynthesisUtterance(text); u.lang = "tr-TR"; const v = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch { } }
  function wake() { if (awake) return; awake = true; wokeAt = performance.now(); setState("Uyanık"); $("hQ").textContent = "Efendim? Sor, dinliyorum."; talkThen("Efendim?"); startRec(); }
  function sleep() { awake = false; try { speechSynthesis.cancel(); NOVA.stop(); } catch { } setState("Uykuda"); $("hQ").textContent = "💤 Uyku modu · alkışla ya da \"NOVA\" de, uyansın"; }
  async function ask(text) {
    text = String(text || "").trim(); if (!text) return;
    if (/^(uyu|uyku moduna geç|iyi geceler)\b/i.test(text)) { say("İyi geceler."); sleep(); return; }
    const low = text.toLocaleLowerCase("tr");
    if (/^(çık|holo ?moddan çık)\b/.test(low)) { close(); return; }
    if (/(serbest|kamera|el kontrol|el takib|eller)/.test(low) && /(aç|başlat|kapat|kapa|durdur|gizle|mod)/.test(low)) {
      $("hQ").textContent = "Sen: " + text;   // "eller serbest aç / kapat"
      if (/(kapat|kapa|durdur|gizle)/.test(low)) { if (camOn) camStop(); talkThen("Eller serbest modu kapandı."); }
      else { if (!camOn) camStart(); talkThen("Eller serbest modu açılıyor."); }
      return;
    }
    if (/(müziği|şarkıyı|videoyu|medyayı|filmi|diziyi)\s*(durdur|kapat|kapa)|^(durdur|sus)$/.test(low)) { stopMedia(); talkThen("Durdurdum."); return; }
    const play = /(aç|çal|oynat|izle|dinle|başlat|koy)/.test(low);
    const isMusic = /(şarkı|müzik|spotify|albüm|çalma listesi|dinle|çal\b)/.test(low), isShow = /(dizi|film|netflix|bölüm|sezon|izle)/.test(low), isYT = /(youtube|video|klip)/.test(low);
    if (play && (isMusic || isShow || isYT)) {
      const STOP = new Set("nova lütfen bana bir bi şimdi hemen şarkısını şarkısı şarkı şarkıyı müziğini müzik albümünü albüm dizisini dizisi dizi filmini filmi film videosunu videosu video klibini klip bölümünü aç açar mısın açabilir çal çalar oynat izle izlet izleyelim dinle dinlet dinleyelim başlat koy istiyorum ister misin ya da".split(" "));
      const q = text.split(/\s+/).filter(w => { const l = w.toLocaleLowerCase("tr").replace(/[.,!?]/g, ""); return l && !STOP.has(l) && !/(spotify|youtube|netflix)/.test(l); }).join(" ").trim();
      $("hQ").textContent = "Sen: " + text; media(isYT && !isShow ? "yt" : isShow ? "dizi" : "muzik", q); return;
    }
    const m = low.match(/(plan|not|defter|kod|python|borsa|piyasa|altın|döviz)/);
    const pid = m ? (/plan/.test(m[1]) ? "plan" : /not|defter/.test(m[1]) ? "not" : /kod|python/.test(m[1]) ? "py" : "pz") : null;
    if (/(kapat|gizle|kaldır)/.test(low) && (pid || /(hepsi|tümü|tüm|bütün|panel)/.test(low))) {
      panels.forEach(p => { if (!pid || p.id === pid || /(hepsi|tümü|tüm|bütün)/.test(low)) p.el.hidden = true; }); talkThen("Kapattım."); return; }
    if (pid && /(aç|göster|getir)/.test(low)) { focusPanel(panels.findIndex(p => p.id === pid)); talkThen("Açtım."); return; }
    wake(); $("hQ").textContent = "Sen: " + text; const A = $("hA"); A.style.display = "block"; A.textContent = "…"; setState("Düşünüyor…");
    try { await NOVA.send(text); } catch { }
    A.textContent = NOVA.last() || "Şu an cevap veremedim."; setState("Uyanık");
  }
  $("hF").addEventListener("submit", e => { e.preventDefault(); const v = $("hIn").value; $("hIn").value = ""; ask(v); });
  // ---------- SÜREKLİ DİNLEME: Holo Mod açıkken mikrofon hep açık; sen konuşunca NOVA susar ve seni dinler ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, recOn = false, noMic = false, buf = "", doneT = 0;
  const words = t => t.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(w => w.length > 2);
  // NOVA'nın söylediği her cümleyi kaydet: mikrofona geri gelen kendi sesini kullanıcı sanmasın (döngü olmasın)
  const spokenLog = []; let lastSpeakAt = 0;
  if (window.speechSynthesis && !speechSynthesis._novaWrap) {
    const orig = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = u => { spokenLog.push([performance.now(), String(u.text || "")]); if (spokenLog.length > 60) spokenLog.shift(); return orig(u); };
    speechSynthesis._novaWrap = true;
  }
  setInterval(() => { if (speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) lastSpeakAt = performance.now(); }, 100);
  function isEcho(heard, strict) {
    const h = words(heard); if (!h.length) return true;
    const now = performance.now();
    if (headset || now - lastSpeakAt > 4000) return false;   // yankı sadece NOVA konuşurken / hemen sonra gelir; sonrası hep senin sözün
    const sp = new Set(words(spokenLog.filter(x => now - x[0] < 30000).map(x => x[1]).join(" ") + " " + lastSpoken + " " + (NOVA.last() || "")));
    return h.filter(w => sp.has(w)).length / h.length >= (strict ? .34 : .5);
  }
  function stopTalking() { try { NOVA.stop(); } catch { } try { speechSynthesis.cancel(); } catch { } }
  function startRec() {
    if (!SR || recOn || noMic || root.hidden) return;
    rec = new SR(); rec.lang = "tr-TR"; rec.continuous = true; rec.interimResults = true;
    rec.onstart = () => { recOn = true; $("hMic").classList.add("on"); $("hMic").textContent = "🎤 Dinliyor"; };
    rec.onresult = ev => {
      let fin = "", it = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) fin += r[0].transcript; else it += r[0].transcript; }
      const heard = (fin + " " + it).trim(); if (!heard) return; lastHeard = performance.now();
      const talking = (speechSynthesis && speechSynthesis.speaking) || performance.now() - lastSpeakAt < 1500;
      if (talking) { if (isEcho(heard, true) || words(heard).length < (headset ? 1 : 3)) return; stopTalking(); }   // gerçekten sen konuşuyorsan → NOVA susar
      else if (isEcho(heard)) return;
      if (awake) { setState("Seni dinliyorum…"); $("hQ").textContent = "🎤 " + (buf + fin + " " + it).trim(); }
      clearTimeout(doneT);
      if (fin.trim()) buf += fin.trim() + " ";
      doneT = setTimeout(() => { const t = buf.trim(); buf = ""; if (t && !isEcho(t)) handle(t); }, fin.trim() ? 800 : 1600);   // kısa bir sessizlik = cümle bitti
    };
    rec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") { noMic = true; $("hQ").textContent = "Mikrofon izni yok — adres çubuğundaki 🔒 simgesinden mikrofona izin ver, sonra 🎤 düğmesine bas."; } };
    rec.onend = () => { recOn = false; $("hMic").classList.remove("on"); $("hMic").textContent = "🎤 Konuş"; if (!root.hidden && !noMic) setTimeout(startRec, 200); };   // Chrome arada kapatır; hemen yeniden aç
    try { rec.start(); } catch { }
  }
  function stopRec() { noMic = false; try { rec && (rec.onend = null, rec.abort()); } catch { } recOn = false; }
  function handle(t) {
    if (!awake) { wake(); const m = t.match(/^\s*(nova|uyan)\S*\s*/i); const rest = m ? t.slice(m[0].length) : t; if (words(rest).length >= 1 && !/^(nova|uyan)/i.test(rest.trim())) setTimeout(() => ask(rest), 900); return; }
    ask(t);
  }
  function listen() { noMic = false; startRec(); }
  $("hMic").onclick = () => { wake(); noMic = false; startRec(); };

  // ---------- alkış algılama (mikrofon) ----------
  let clapStream = null, clapRaf = 0;
  async function clapOn() {
    if (clapStream) { clapOff(); return; }
    try {
      clapStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ac = new AudioContext(); try { await ac.resume(); } catch { } const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(clapStream).connect(an);
      const buf = new Float32Array(an.fftSize); let floor = .01, prev = 0, last = 0, cand = null;
      const loop = () => {
        clapRaf = requestAnimationFrame(loop); an.getFloatTimeDomainData(buf);
        let pk = 0, sum = 0; for (const v of buf) { const a = Math.abs(v); if (a > pk) pk = a; sum += v * v; } const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        // alkış: ani ve kısa ses patlaması (önceki kareye ve ortam sesine göre birden yükselir)
        if (ac.state === "suspended") ac.resume().catch(() => { });
        // şıklatma/alkış = çok kısa ses patlaması: 150 ms içinde sönmeli (konuşma sesi uzun sürer, onu saymıyoruz)
        if (cand && now - cand.t > 150) { const short = cand.min < cand.rms * .3; const c = cand; cand = null;
          if (short && now - lastHeard > 700) { last = now;
            if (!awake) wake();
            else if (now - wokeAt > 2500) { if (now - lastSnap > 200 && now - lastSnap < 900) { lastSnap = 0; panels.forEach(p => p.el.hidden = true); stopMedia(); say("Görüşürüz."); sleep(); } else lastSnap = now; } } }
        if (cand) cand.min = Math.min(cand.min, rms);
        else if (pk > .12 && rms > floor * 5 && rms > prev * 2.5 && now - last > 600 && !(speechSynthesis && speechSynthesis.speaking)) cand = { t: now, rms, min: rms };
        prev = rms; floor = floor * .97 + Math.min(rms, .05) * .03;
      };
      loop(); clapStream._ac = ac; $("hClap").classList.add("on"); $("hClap").textContent = "👏 Dinliyor";
    } catch { $("hQ").textContent = "Mikrofon izni verilmedi — küreye dokunarak uyandırabilirsin."; }
  }
  function clapOff() { cancelAnimationFrame(clapRaf); if (clapStream) { clapStream.getTracks().forEach(t => t.stop()); try { clapStream._ac.close(); } catch { } } clapStream = null; $("hClap").classList.remove("on"); $("hClap").textContent = "👏 Alkış"; }
  $("hClap").onclick = clapOn;

  // ---------- el takibi (MediaPipe, tarayıcıda) ----------
  let hand = null, camOn = false, camRaf = 0, focusI = -1, grabbed = null, hist = [], lastSwipe = 0;
  const cur = $("hCur"), vid = $("hCam"); const cur2 = cur.cloneNode(); cur2.id = "hCur2"; cur2.style.borderColor = "#ff7ac6"; cur2.style.boxShadow = "0 0 18px #ff7ac6"; root.appendChild(cur2);
  function focusPanel(i) { focusI = (i + panels.length) % panels.length; panels[focusI].el.hidden = false; place(); panels.forEach((p, j) => p.el.classList.toggle("focus", j === focusI)); if (panels[focusI].id === "pz") renderMarket(); if (panels[focusI].id === "plan") renderPlan(); }
  async function camStart() {
    if (camOn) { camStop(); return; }
    $("hCamB").textContent = "📷 Açılıyor…";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
      vid.srcObject = stream; vid.hidden = false; await vid.play();
      if (!hand) {
        const V = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
        const fs = await V.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
        hand = await V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate: "GPU" }, runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: .3, minHandPresenceConfidence: .3, minTrackingConfidence: .3 }).catch(() =>
          V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate: "CPU" }, runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: .3, minHandPresenceConfidence: .3, minTrackingConfidence: .3 }));
      }
      camOn = true; $("hCamB").classList.add("on"); $("hCamB").textContent = "🖐️ Eller serbest: açık"; if (!awake) wake(); track();
    } catch (e) { camStop(); $("hQ").textContent = "Kamera ya da el takibi açılamadı: " + (e && e.name === "NotAllowedError" ? "kamera izni verilmedi" : "tarayıcı desteklemiyor"); }
  }
  function camStop() { camOn = false; cancelAnimationFrame(camRaf); if (vid.srcObject) vid.srcObject.getTracks().forEach(t => t.stop()); vid.srcObject = null; vid.hidden = true; cur.style.display = "none"; cur2.style.display = "none"; $("hCamB").classList.remove("on"); $("hCamB").textContent = "🖐️ Eller serbest"; if (grabbed) grabbed.classList.remove("grab"); grabbed = null; }
  let zoom = null, sphereZ = 1;
  let sx = 0, sy = 0, lastTs = -1, pinchOn = false, pinchAt = 0, pinchX = 0, pinchY = 0, seen = false;
  function track() {
    camRaf = requestAnimationFrame(track);
    if (!hand || vid.readyState < 2 || vid.currentTime === lastTs) return; lastTs = vid.currentTime;
    const r = hand.detectForVideo(vid, performance.now()); const all = r.landmarks || []; const lm = all[0];
    // İKİ EL GÖRÜNÜNCE: iki işaret parmağının arasını aç = yakınlaştır, yaklaştır = uzaklaştır
    if (all.length >= 2) {
      const ax = (1 - all[0][8].x) * innerWidth, ay = all[0][8].y * innerHeight, bx = (1 - all[1][8].x) * innerWidth, by = all[1][8].y * innerHeight;
      const d = Math.hypot(ax - bx, ay - by), mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (!zoom) { const el = document.elementsFromPoint(mx, my).find(e => e.classList && e.classList.contains("hp")) || (focusI >= 0 && !panels[focusI].el.hidden ? panels[focusI].el : null); zoom = { el, d0: Math.max(40, d), s0: el ? (+el.dataset.z || 1) : sphereZ, zs: (el ? (+el.dataset.z || 1) : sphereZ) }; setState("🙌 İki el · aç = yakınlaştır, yaklaştır = uzaklaştır"); }
      const target = Math.max(.5, Math.min(3, zoom.s0 * Math.max(40, d) / zoom.d0)); zoom.zs += (target - zoom.zs) * .35;
      if (zoom.el) { zoom.el.dataset.z = zoom.zs; zoom.el.style.scale = zoom.zs; zoom.el.style.zIndex = 6; } else sphereZ = zoom.zs;
      cur.style.display = "block"; cur.style.left = ax + "px"; cur.style.top = ay + "px"; cur.classList.remove("pinch");
      cur2.style.display = "block"; cur2.style.left = bx + "px"; cur2.style.top = by + "px";
      return;
    }
    cur2.style.display = "none";
    if (zoom) { if (zoom.el) zoom.el.style.zIndex = ""; zoom = null; setState(awake ? "Uyanık" : "Uykuda"); }
    if (lm && !seen) { seen = true; setState("✋ El görüldü"); } if (!lm && seen) { seen = false; setState(awake ? "Uyanık" : "Uykuda"); }
    if (!lm) { pinchOn = false; cur.style.display = "none"; if (grabbed) { grabbed.classList.remove("grab"); grabbed = null; } hist = []; return; }
    // kameranın orta %70'lik alanı tüm ekrana yayılır (kenarlara kolay ulaşılsın)
    const tip = lm[8], th = lm[4], mx = v => Math.max(0, Math.min(1, (v - .15) / .7)), x = (1 - mx(tip.x)) * innerWidth, y = mx(tip.y) * innerHeight;
    sx += (x - sx) * .5; sy += (y - sy) * .5;
    cur.style.display = "block"; cur.style.left = sx + "px"; cur.style.top = sy + "px";
    const span = Math.hypot(lm[5].x - lm[17].x, lm[5].y - lm[17].y) || .1, pd = Math.hypot(tip.x - th.x, tip.y - th.y) / span;
    const wasPinch = pinchOn; pinchOn = pinchOn ? pd < .55 : pd < .32; const pinch = pinchOn;
    if (pinch && !wasPinch) { pinchAt = performance.now(); pinchX = sx; pinchY = sy; }
    if (!pinch && wasPinch && performance.now() - pinchAt < 450 && Math.hypot(sx - pinchX, sy - pinchY) < 40) {   // kısa kıstır-bırak = tıkla
      const t = document.elementFromPoint(sx, sy); const b = t && t.closest("button, a, [data-go], .hcl, textarea, input");
      if (b) { b.click(); if (b.focus) b.focus(); } else if (Math.hypot(sx - innerWidth / 2, sy - innerHeight * .42) < Math.min(innerWidth, innerHeight) * .25) { awake ? listen() : wake(); }
    }
    cur.classList.toggle("pinch", pinch);
    if (pinch && !grabbed && performance.now() - pinchAt > 250) { const el = document.elementsFromPoint(sx, sy).find(e => e.classList && e.classList.contains("hp")); if (el) { grabbed = el; el.classList.add("grab"); el._dx = sx - el.offsetLeft; el._dy = sy - el.offsetTop; focusPanel(panels.findIndex(p => p.el === el)); } }
    else if (pinch && grabbed) moveTo(grabbed, sx - grabbed._dx, sy - grabbed._dy);
    else if (!pinch && grabbed) { grabbed.classList.remove("grab"); grabbed = null; }
    // hızlı yatay hareket = panel değiştir
    const now = performance.now(); const wx = (1 - lm[0].x) * innerWidth; hist.push([now, wx]); hist = hist.filter(h => now - h[0] < 350);
    if (!grabbed && !pinch && hist.length > 3 && now - lastSwipe > 800) { const dx = hist[hist.length - 1][1] - hist[0][1]; if (Math.abs(dx) > innerWidth * .2) { lastSwipe = now; hist = []; focusPanel(focusI + (dx > 0 ? 1 : -1)); } }
  }
  $("hCamB").onclick = camStart;
  const syncHs = () => { $("hHs").classList.toggle("on", headset); $("hHs").textContent = headset ? "🎧 Kulaklık: açık" : "🎧 Kulaklık"; };
  $("hHs").onclick = () => { headset = !headset; try { localStorage.setItem("nova.holo.kulaklik", headset ? "1" : "0"); } catch { } syncHs();
    if (headset) { clapOff(); talkThen("Kulaklık modu açık."); } else { clapOn(); talkThen("Hoparlör modu."); } };
  syncHs();
  $("hPan").onclick = () => { const anyOpen = panels.some(p => !p.el.hidden); panels.forEach(p => p.el.hidden = anyOpen); $("hPan").classList.toggle("on", !anyOpen); if (!anyOpen) { place(); renderPlan(); renderMarket(); } };

  // ---------- aç / kapat ----------
  let clockT = 0, mkT = 0;
  function open() {
    root.hidden = false; size(); place(); if (!raf) raf = requestAnimationFrame(frame); renderPlan();
    const tick = () => { $("hClock").textContent = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); }; tick(); clockT = setInterval(tick, 10000);
    mkT = setInterval(() => { if (awake) renderMarket(); }, 60000);
    if (location.hash !== "#holo") history.replaceState(null, "", "#holo");
    if (!clapStream && !headset) clapOn();
    startRec();
  }
  function close() { root.hidden = true; cancelAnimationFrame(raf); raf = 0; clearInterval(clockT); clearInterval(mkT); camStop(); clapOff(); stopRec(); sleep(); if (location.hash === "#holo") history.replaceState(null, "", location.pathname); }
  addEventListener("resize", () => { if (!root.hidden) size(); });
  btn.onclick = open; $("hX").onclick = close;
  addEventListener("keydown", e => { if (e.key === "Escape" && !root.hidden) close(); });
  if (location.hash === "#holo") open();
})();
