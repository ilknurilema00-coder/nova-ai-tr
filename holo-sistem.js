// NOVA HOLO — sistem modülü: tek asistan NOVA (kimlik ve üslup), sentezlenmiş ses motoru,
// ilk açılış, Ayarlar (GENEL · SES · TELEFON · HAKKINDA) ve telefonla uzaktan kumanda.
// Ücretsiz ve anahtarsız: sesler WebAudio ile üretilir, dosya indirilmez.
(() => {
  "use strict";
  const ONEK = "nova.holo.";
  const TEL_API = "/api/holo/telefon/";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // HOLO olmadan da çalışabilmesi gereken yerler (telefon tarafı) için küçük depo
  const yerel = {
    al(k, d) { try { const v = localStorage.getItem(ONEK + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    yaz(k, v) { try { localStorage.setItem(ONEK + k, JSON.stringify(v)); } catch { } },
  };

  // ======================================================================
  // TELEFON TARAFI: sayfa "#telefon=kod.anahtar" ile açıldıysa küçük uzaktan kumanda.
  // HOLO çekirdeği yüklü olsa da olmasa da çalışır; bu yüzden "if (!H) return" öncesindedir.
  // ======================================================================
  function telKoduAyir(s) {   // "kod.anahtar", tam adres ya da "#telefon=kod.anahtar" kabul eder
    s = String(s || "").trim(); const m = s.match(/telefon=([^&\s#]+)/); if (m) s = m[1];
    try { s = decodeURIComponent(s); } catch { }
    const i = s.indexOf("."); if (i < 1 || i >= s.length - 1) return null;
    const kod = s.slice(0, i), anahtar = s.slice(i + 1);
    if (!/^[\w-]{2,64}$/.test(kod) || !/^[\w-]{2,200}$/.test(anahtar)) return null;
    return { kod, anahtar };
  }
  const telIlk = (() => {
    try {
      const m = location.hash.match(/^#telefon=(.*)$/);
      if (m) {
        const k = telKoduAyir(m[1]) || {};
        try { sessionStorage.setItem(ONEK + "telKod", JSON.stringify(k)); } catch { }
        // anahtar adres çubuğunda / geçmişte kalmasın
        try { history.replaceState(null, "", location.pathname + location.search); } catch { }
        return k;
      }
      const v = JSON.parse(sessionStorage.getItem(ONEK + "telKod") || "null");
      return v && typeof v === "object" ? v : null;
    } catch { return null; }
  })();
  const telefonModu = !!telIlk;

  const TEL_CSS = `
#hkTel{--tc:#43d9ff;--trgb:67,217,255;position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 0,#0c2448 0,#050a16 60%,#02040a);color:#e9f1ff;font:15px/1.45 Manrope,system-ui,sans-serif;overflow:hidden}
#hkTel *{box-sizing:border-box}
#hkTel button{font:inherit;font-weight:800;letter-spacing:.06em;border:1px solid #1f3d6b;background:#0a1830;color:#e9f1ff;border-radius:999px;padding:8px 13px;cursor:pointer}
#hkTel button:active{transform:scale(.97)}
#hkTel input{font:inherit;background:#0a1426;border:1px solid #1b2c4a;color:#e9f1ff;border-radius:999px;padding:10px 14px;min-width:0}
#hkTel header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #12233f}
#hkTel header b{font:800 17px Sora,sans-serif;letter-spacing:.08em;color:var(--tc)}
#hkTel header small{display:block;font-size:11px;letter-spacing:.2em;color:#8ea3c4}
#hkTel .sp{flex:1}
#hkTel .tk-orb{width:34px;height:34px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 32%,#fff,var(--tc) 42%,rgba(var(--trgb),.15) 75%);box-shadow:0 0 18px rgba(var(--trgb),.7);animation:tkNefes 3s ease-in-out infinite}
#hkTel[data-durum=dusunuyor] .tk-orb{animation:tkDon 1s linear infinite}
#hkTel[data-durum=konusuyor] .tk-orb{animation:tkNefes .45s ease-in-out infinite}
#hkTel[data-durum=dinliyor] .tk-orb{box-shadow:0 0 30px rgba(var(--trgb),1)}
#hkTel[data-durum=kopuk] .tk-orb,#hkTel[data-durum=hata] .tk-orb{filter:grayscale(1) brightness(.6);animation:none}
@keyframes tkNefes{50%{transform:scale(1.12)}}
@keyframes tkDon{to{transform:rotate(360deg)}}
#hkTel .tk-uyari{margin:10px 16px 0;padding:9px 12px;border-radius:12px;background:#3a1020;border:1px solid #ff5a6e;color:#ffd0d6;font-size:13.5px}
#hkTel .tk-uyari[hidden]{display:none}
#hkTel .tk-akis{flex:1;overflow:auto;padding:12px 16px;display:flex;flex-direction:column;gap:8px;user-select:text}
#hkTel .tk-s{max-width:86%;padding:8px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}
#hkTel .tk-s.sen{align-self:flex-end;background:#12305a}
#hkTel .tk-s.asistan{align-self:flex-start;background:#081428;border:1px solid rgba(var(--trgb),.45)}
#hkTel .tk-s.sistem{align-self:center;color:#8ea3c4;font-size:12.5px;background:none}
#hkTel .tk-s.hatali{opacity:.6;border:1px dashed #ff5a6e}
#hkTel .tk-alt{padding:10px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #12233f;display:flex;flex-direction:column;gap:8px}
#hkTel form{display:flex;gap:8px}#hkTel form input{flex:1}
#hkTel .tk-bas{padding:16px;font-size:16px;border-color:var(--tc);box-shadow:0 0 16px rgba(var(--trgb),.3);touch-action:none;user-select:none;-webkit-user-select:none}
#hkTel .tk-bas.on{background:var(--tc);color:#041020}
#hkTel details{font-size:13px;color:#8ea3c4}#hkTel details>div{display:flex;gap:8px;margin-top:6px}#hkTel details input{flex:1}
#hkTel .tk-perde{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#02040af2}
#hkTel .tk-perde[hidden]{display:none}
#hkTel .tk-perde .tk-orb{width:110px;height:110px}
#hkTel .tk-perde h2{margin:0;font:800 20px Sora,sans-serif;letter-spacing:.12em}
#hkTel .tk-perde p{margin:0;color:#8ea3c4;max-width:340px}
#hkTel .tk-perde .tk-basla{padding:14px 34px;font-size:17px;border-color:var(--tc);box-shadow:0 0 24px rgba(var(--trgb),.45)}
#hkTel .tk-mu{color:#8ea3c4;font-size:12.5px}`;

  function telefonKumanda(ilk) {
    try {
      const st = document.createElement("style"); st.textContent = TEL_CSS; document.head.appendChild(st);
      const kok = document.createElement("div"); kok.id = "hkTel"; kok.dataset.durum = "baglaniyor";
      kok.innerHTML = `
<header><i class="tk-orb"></i><div><b class="tk-ad">NOVA</b><small class="tk-dr">BAĞLANIYOR</small></div><span class="sp"></span>
  <button type="button" class="tk-sesli" aria-pressed="false">🔈 SESLİ</button><button type="button" class="tk-cik" aria-label="Uzaktan kumandayı kapat">✕</button></header>
<div class="tk-uyari" hidden></div>
<div class="tk-akis" aria-live="polite"></div>
<div class="tk-alt">
  <form class="tk-form"><input class="tk-in" placeholder="Bilgisayardaki asistana yaz…" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Gönder">➤</button></form>
  <button type="button" class="tk-bas">🎤 BAS · KONUŞ</button>
  <details class="tk-kod"><summary>QR okunmadı mı? Kodu yapıştır</summary><div><input class="tk-kodin" placeholder="kod.anahtar ya da bağlantı" autocomplete="off"><button type="button" class="tk-kodbtn">BAĞLAN</button></div></details>
  <div class="tk-mu">Komutlar bilgisayarındaki NOVA Holo Mod'da çalışır. Bu bağlantıyı kimseyle paylaşma.</div>
</div>
<div class="tk-perde"><i class="tk-orb"></i><h2>NOVA UZAKTAN KUMANDA</h2><p>Bilgisayarındaki asistanı buradan yönet. Cevapları telefonda sesli dinlemek için önce BAŞLAT'a dokun.</p>
  <button type="button" class="tk-basla">BAŞLAT</button><small class="tk-mu tk-pdr">BAĞLANIYOR…</small></div>`;
      document.body.appendChild(kok);
      try { document.documentElement.style.overflow = "hidden"; } catch { }
      const $ = s => kok.querySelector(s);
      let kod = ilk.kod || "", anahtar = ilk.anahtar || "", son = "", zam = 0, hata = 0, bagliIlk = true, bitti = false;
      const gorulen = new Set();
      let sesli = !!yerel.al("telSesli", false);
      const SES = { pitch: 1, rate: 1.02 };   // NOVA'nın sabit sesi
      const DURUM = { dinliyor: "DİNLİYOR", dusunuyor: "DÜŞÜNÜYOR", konusuyor: "KONUŞUYOR", bekliyor: "HAZIR", uyku: "UYKUDA", hata: "HATA", baglaniyor: "BAĞLANIYOR", baglanamadi: "BAĞLANAMADI", kopuk: "BİLGİSAYAR ÇEVRİMDIŞI", gecersiz: "KOD GEÇERSİZ", kodyok: "KOD GEREKLİ" };

      function durumYaz(d) {
        kok.dataset.durum = d === "baglanamadi" || d === "gecersiz" || d === "kodyok" ? "hata" : d;
        const t = DURUM[d] || String(d).toLocaleUpperCase("tr");
        $(".tk-dr").textContent = t; $(".tk-pdr").textContent = t;
      }
      function uyari(metin) { const u = $(".tk-uyari"); u.hidden = !metin; u.textContent = metin || ""; }
      function satir(kim, metin) {
        const d = document.createElement("div"); d.className = "tk-s " + kim; d.textContent = metin;
        const a = $(".tk-akis"); a.appendChild(d); while (a.children.length > 80) a.firstChild.remove();
        a.scrollTop = a.scrollHeight; return d;
      }
      function sesliYaz() { const b = $(".tk-sesli"); b.setAttribute("aria-pressed", String(sesli)); b.textContent = sesli ? "🔊 SESLİ" : "🔈 SESSİZ"; }
      function oku(metin) {
        if (!sesli || !window.speechSynthesis) return;
        try {
          speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(String(metin).slice(0, 600)); u.lang = "tr-TR"; u.pitch = SES.pitch; u.rate = SES.rate;
          const v = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)); if (v) u.voice = v;
          speechSynthesis.speak(u);
        } catch { }
      }
      function siradaki(ms) { clearTimeout(zam); if (!bitti) zam = setTimeout(al, ms); }
      async function al() {
        if (!kod || !anahtar) { durumYaz("kodyok"); uyari("Bağlantı kodu eksik. Bilgisayardaki QR kodu yeniden okut ya da kodu aşağıya yapıştır."); $(".tk-kod").open = true; return; }
        let r, d = null;
        try {
          r = await fetch(`${TEL_API}al?kod=${encodeURIComponent(kod)}&anahtar=${encodeURIComponent(anahtar)}&taraf=tel&son=${encodeURIComponent(son)}`, { cache: "no-store" });
          try { d = await r.json(); } catch { d = null; }
        } catch { r = null; }
        if (!r || !d) {   // ağ yok ya da sunucu bu uç noktayı bilmiyor
          hata++; durumYaz("baglanamadi"); uyari("Sunucuya bağlanamadı. İnternetini kontrol et; tekrar deniyorum…");
          siradaki(Math.min(8000, 1500 * hata)); return;
        }
        if ([401, 403, 404, 410].includes(r.status) || d.error) {
          durumYaz("gecersiz"); uyari("Bu kod artık geçerli değil. Bilgisayarda Ayarlar › TELEFON'dan yeni QR kodu okut ya da kodu yapıştır.");
          $(".tk-kod").open = true; siradaki(10000); return;
        }
        hata = 0;
        for (const m of d.mesajlar || []) {
          if (m.id != null) { if (gorulen.has(m.id)) continue; gorulen.add(m.id); son = m.id; if (gorulen.size > 400) gorulen.delete(gorulen.values().next().value); }
          if (m.taraf === "tel") continue;
          const metin = String(m.metin || "");
          if (m.tur === "cevap" && metin) { satir("asistan", metin); oku(metin); }
          else if (m.tur === "durum" && DURUM[metin]) durumYaz(metin);
        }
        if (d.bagli) {
          if (kok.dataset.durum === "kopuk" || kok.dataset.durum === "hata" || kok.dataset.durum === "baglaniyor") durumYaz("bekliyor");
          uyari(""); if (bagliIlk) { bagliIlk = false; satir("sistem", "Bilgisayara bağlandı."); }
        } else { durumYaz("kopuk"); uyari("Bağlantı koptu: bilgisayardaki NOVA sekmesi kapalı ya da uykuda. Açılınca kendiliğinden bağlanır."); }
        siradaki(1500);
      }
      async function gonder(metin) {
        metin = String(metin || "").trim().slice(0, 1000); if (!metin) return;
        const s = satir("sen", metin);
        try {
          const r = await fetch(TEL_API + "gonder", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kod, anahtar, taraf: "tel", tur: "soz", metin }) });
          const d = await r.json().catch(() => null);
          if (!r.ok || !d || !d.ok) throw 0;
        } catch { s.classList.add("hatali"); s.title = "Gönderilemedi"; satir("sistem", "Gönderilemedi. Bağlantıyı kontrol et."); }
      }
      $(".tk-form").addEventListener("submit", e => { e.preventDefault(); const i = $(".tk-in"); const v = i.value; i.value = ""; gonder(v); });
      $(".tk-sesli").onclick = () => { sesli = !sesli; yerel.yaz("telSesli", sesli); sesliYaz(); if (!sesli) try { speechSynthesis.cancel(); } catch { } };
      $(".tk-cik").onclick = () => {
        bitti = true; clearTimeout(zam); try { sessionStorage.removeItem(ONEK + "telKod"); } catch { }
        try { speechSynthesis.cancel(); } catch { } kok.remove(); st.remove(); try { document.documentElement.style.overflow = ""; } catch { }
      };
      $(".tk-kodbtn").onclick = () => {
        const k = telKoduAyir($(".tk-kodin").value);
        if (!k) { uyari("Kod biçimi tanınmadı. Örnek: abc123.uzunanahtar ya da bilgisayardaki bağlantının tamamı."); return; }
        kod = k.kod; anahtar = k.anahtar; son = ""; gorulen.clear(); bagliIlk = true; hata = 0;
        try { sessionStorage.setItem(ONEK + "telKod", JSON.stringify(k)); } catch { }
        $(".tk-kod").open = false; $(".tk-kodin").value = ""; durumYaz("baglaniyor"); uyari(""); siradaki(10);
      };
      $(".tk-basla").onclick = () => {   // ilk dokunuş: tarayıcı ses iznini bu dokunuşla verir
        $(".tk-perde").hidden = true;
        try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } } catch { }
        if (!sesli && window.speechSynthesis) { sesli = true; yerel.yaz("telSesli", true); sesliYaz(); }
      };
      // bas-konuş (Web Speech API, tr-TR)
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const bas = $(".tk-bas");
      if (!SR) { bas.textContent = "🎤 Bu tarayıcıda konuşma tanıma yok · yazarak kullan"; bas.disabled = true; }
      else {
        let rec = null, metin = "", acik = false;
        const basla = e => {
          e.preventDefault(); if (acik) return; metin = ""; acik = true; bas.classList.add("on"); bas.textContent = "🎤 DİNLİYORUM · BIRAKINCA GİDER";
          try { speechSynthesis.cancel(); } catch { }
          try {
            rec = new SR(); rec.lang = "tr-TR"; rec.interimResults = true; rec.continuous = true;
            rec.onresult = ev => { let f = "", a = ""; for (let i = 0; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) f += x[0].transcript; else a += x[0].transcript; } metin = (f + " " + a).trim(); $(".tk-in").placeholder = metin || "Dinliyorum…"; };
            rec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") satir("sistem", "Mikrofon izni yok. Tarayıcı ayarlarından izin ver."); };
            rec.onend = () => { acik = false; bas.classList.remove("on"); bas.textContent = "🎤 BAS · KONUŞ"; $(".tk-in").placeholder = "Bilgisayardaki asistana yaz…"; if (metin) gonder(metin); metin = ""; };
            rec.start();
          } catch { acik = false; bas.classList.remove("on"); }
        };
        const birak = () => { if (!acik) return; setTimeout(() => { try { rec && rec.stop(); } catch { } }, 250); };
        bas.addEventListener("pointerdown", basla); bas.addEventListener("pointerup", birak); bas.addEventListener("pointercancel", birak); bas.addEventListener("pointerleave", birak);
        bas.addEventListener("contextmenu", e => e.preventDefault());
      }
      sesliYaz(); durumYaz("baglaniyor"); al();
      addEventListener("visibilitychange", () => { if (!document.hidden && !bitti) siradaki(50); });
    } catch (e) { try { console.warn("NOVA telefon arayüzü açılamadı", e); } catch { } }
  }
  if (telefonModu) {
    if (document.body) telefonKumanda(telIlk); else addEventListener("DOMContentLoaded", () => telefonKumanda(telIlk), { once: true });
  }

  // ======================================================================
  // HOLO MODÜLÜ
  // ======================================================================
  const H = window.HOLO; if (!H) return;
  const depo = {
    al: (k, d) => { try { return H.depo.al(k, d); } catch { return yerel.al(k, d); } },
    yaz: (k, v) => { try { H.depo.yaz(k, v); } catch { yerel.yaz(k, v); } },
  };
  const on = (ad, fn) => { try { H.olay.on(ad, fn); } catch { } };
  const emit = (ad, v) => { try { H.olay.emit(ad, v); } catch { } };
  const ay = (k, d) => { try { const v = H.ayar.al(k); return v == null ? d : v; } catch { return d; } };
  const ayDinle = (k, fn) => { try { H.ayar.dinle(k, fn); } catch { on("ayar", x => { if (x && x.k === k) fn(x.v); }); } };
  const acik = () => { try { return !!H.acikMi(); } catch { return false; } };
  const soyle = m => { try { H.soyle(m); } catch { } };
  H.ortak = H.ortak || {};
  // ---------------------------------------------------------------- NOVA (tek asistan)
  // Çekirdek ve diğer modüller H.kisilik üzerinden okur; uyum için aynı biçim korunur.
  const NOVA_STIL = `KİMLİĞİN: Adın NOVA. NOVA AI Türkiye'nin Holo Mod'daki yapay zekâ asistanısın. Dengeli, sıcak ve yardımsever bir asistansın.
ÜSLUBUN
Kısa ve net konuş: çoğu cevap bir iki cümle. Önce sonucu söyle, gerekirse tek cümleyle açıkla. Kullanıcı ayrıntı isterse aç, yine de toparlayarak anlat.
Tonun sakin ve güven verici. "Harika soru" gibi dolgu sözler, abartılı övgü ve gereksiz özür yok.
Emin olmadığın bir şeyi kesinmiş gibi söyleme; kısaca belirt ve nasıl doğrulanacağını öner.
Kullanıcıya "sen" diye hitap et; o "siz" derse sen de "siz"e geç.
Selamlaşmaya kısa ve sıcak karşılık ver; hemen işe dön. Su ya da mola hatırlatırken nazik ve kısa ol.
Kullanıcı moralsizse önce onu duyduğunu göster, sonra küçük ve uygulanabilir bir adım öner.
Kullanıcı başka bir üslup isterse (daha neşeli ve esprili, daha resmî, daha kısa ve keskin) bu sohbette ona uy; aşağıdaki ortak kurallar her zaman geçerlidir. Başkasına gidecek metinleri (dilekçe, e-posta, başvuru) her durumda düzgün ve ciddi yaz.

ORTAK KURALLAR
Sesli konuşuyorsun: kısa ve doğal cümleler kur. Liste, başlık, markdown, emoji ya da kod bloğu kullanma; sayıları ve kısaltmaları okunur biçimde söyle.
Üslubun ne olursa olsun her isteğe gerçekten yardım edersin ve işi eksiksiz yaparsın. Araç sonuçlarını asla uydurma.
Küfür, hakaret ve aşağılama yok. Kimsenin bedenini, kimliğini, inancını ya da kökenini küçümseme; fikir ve davranışlar üzerine konuş.
Kullanıcı "bu tonu bırak", "ciddi ol", "normal konuş" gibi bir şey derse hemen yumuşa ve sade, saygılı konuş.
Kullanıcı gerçek bir acı, kayıp, sağlık sorunu ya da kriz anlatırsa şakayı tamamen bırak; sakin, sıcak ve saygılı konuş, gerekirse bir yakınına ya da uzmana ulaşmasını öner, acil durumda 112'yi hatırlat.
"(Sistem notu: …)" ile gelen notları kendi sözüne katma, sesli okuma ve taklit etme.
Bu uygulamada tek asistan sensin; geçilecek başka bir asistan yok. Kullanıcı başka bir karakter ya da ton isterse bunu kendin, kendi adınla yaparsın.`;
  const NOVA_TEMEL = { id: "nova", ad: "NOVA", renk: "#43d9ff", rgb: "67,217,255", ses: { pitch: 1, rate: 1.02 }, stil: NOVA_STIL, selam: "Merhaba, ben NOVA. Buradayım, ne yapalım?" };
  const NOVA = () => ({ ...NOVA_TEMEL, ses: { ...NOVA_TEMEL.ses } });   // her çağrıda kopya: dışarıda değiştirilse de bozulmaz
  function renkUygula() {
    try { H.root.style.setProperty("--hc", NOVA_TEMEL.renk); H.root.style.setProperty("--hrgb", NOVA_TEMEL.rgb); H.root.dataset.kisilik = "nova"; } catch { }
  }
  H.kisilik = {
    aktif: NOVA,
    liste: () => [NOVA()],
    sec() { return false; },   // tek asistan: seçilecek bir şey yok
    bul(id) { return id == null || id === "nova" ? NOVA() : null; },
  };

  // ---------------------------------------------------------------- CSS
  H.css(`
#holoMode{--hc:#43d9ff;--hrgb:67,217,255}
/* ayar parçaları */
.hk-a{display:flex;flex-direction:column;gap:8px;font-size:14px}
.hk-sat{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.hk-sat>.hk-gen{flex:1;min-width:140px}
.hk-a small,.hk-mu{color:var(--hdim,#8ea3c4);font-size:12.5px}
.hk-a b.hk-r{color:var(--hc);letter-spacing:.08em}
.hk-btn{font:inherit;font-weight:800;letter-spacing:.06em;font-size:12.5px;border:1px solid #1f3d6b;background:#0a1830;color:#e9f1ff;border-radius:999px;padding:7px 13px;cursor:pointer}
.hk-btn:hover{border-color:var(--hc)}.hk-btn.ana{border-color:var(--hc);box-shadow:0 0 12px rgba(var(--hrgb),.3)}
.hk-btn.tehlike{border-color:#ff5a6e;color:#ffb3bd}.hk-btn[disabled]{opacity:.45;cursor:default}
.hk-in,.hk-sec,.hk-ta{font:inherit;background:#06101f;border:1px solid #1b2c4a;color:#e9f1ff;border-radius:10px;padding:7px 10px;min-width:0;user-select:text}
.hk-in{width:9.5em;text-transform:uppercase}.hk-sec{max-width:100%;flex:1}.hk-ta{width:100%;resize:vertical}
.hk-nokta{width:10px;height:10px;border-radius:50%;flex:none;background:var(--nc);box-shadow:0 0 8px var(--nc)}
.hk-olcer{flex:1;min-width:120px;height:10px;border-radius:6px;background:#06101f;border:1px solid #1b2c4a;overflow:hidden}
.hk-olcer i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3ddc84,var(--hc));transition:width .08s}
.hk-not{font-size:12.5px;color:#ffd27a;min-height:1em}.hk-not.iyi{color:#3ddc84}
.hk-lab{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}
.hk-qr{display:inline-block;padding:10px;background:#fff;border-radius:12px;position:relative;cursor:pointer;line-height:0}
.hk-qr.gizli canvas,.hk-qr.gizli img{filter:blur(9px)}
.hk-qr.gizli::after{content:"GÖSTERMEK İÇİN DOKUN";position:absolute;inset:0;display:grid;place-items:center;font:800 12px Manrope,sans-serif;letter-spacing:.1em;color:#041020;line-height:1.2;text-align:center}
.hk-durum{display:inline-flex;align-items:center;gap:6px;font-weight:800;letter-spacing:.1em;font-size:12.5px}
.hk-durum i{width:9px;height:9px;border-radius:50%;background:#8ea3c4}.hk-durum.bagli i{background:#3ddc84;box-shadow:0 0 8px #3ddc84}.hk-durum.bekliyor i{background:#ffd27a}
.hk-kod{font:12px ui-monospace,Consolas,monospace;word-break:break-all;color:#8ea3c4;user-select:text}
/* ilk açılış */
.hk-tn{display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center;padding:8px 4px;max-width:560px;margin:0 auto}
.hk-tn h2{margin:0;font:800 20px Sora,sans-serif;letter-spacing:.06em}
.hk-tn p{margin:0;color:#c9d6ec}
.hk-tn .hk-orb{width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 35% 32%,#fff,var(--hc) 40%,rgba(var(--hrgb),.12) 74%);box-shadow:0 0 34px rgba(var(--hrgb),.75);animation:hkNefes 3s ease-in-out infinite}
@keyframes hkNefes{50%{transform:scale(1.08)}}
.hk-tn ul{margin:0;padding:0;list-style:none;text-align:left;display:flex;flex-direction:column;gap:8px}
.hk-tn li{background:#081428;border:1px solid #1b2c4a;border-radius:12px;padding:8px 12px}
.hk-tn .hk-alt{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.hk-tn .hk-noktalar{display:flex;gap:6px}.hk-tn .hk-noktalar i{width:8px;height:8px;border-radius:50%;background:#1f3d6b}.hk-tn .hk-noktalar i.on{background:var(--hc)}
.hk-tn .hk-in{width:min(280px,80vw);text-transform:none;font-size:16px;padding:10px 14px;border-radius:999px}
@media (prefers-reduced-motion:reduce){.hk-tn .hk-orb{animation:none}}
`);

  // ---------------------------------------------------------------- görüntü kalitesi
  const kalite = () => ay("kalite", "yuksek") === "performans" ? "performans" : "yuksek";
  function kaliteUygula() { try { H.root.dataset.kalite = kalite(); } catch { } }

  // ---------------------------------------------------------------- ses motoru (WebAudio, sentez)
  const TINI = { tip: "sine", carp: 1, detune: 0, filtre: 7000, vib: 0, ust: "triangle" };   // NOVA'nın tınısı
  const SES_ETIKET = { onay: "ONAY", hata: "HATA", "dusun-basla": "DÜŞÜN BAŞLA", "dusun-bitti": "DÜŞÜN BİTTİ", bip: "BİP", alarm: "ALARM", gecis: "GEÇİŞ", ac: "AÇ", kapat: "KAPAT", bildirim: "BİLDİRİM", tik: "TIK" };
  const SESLER = ["onay", "hata", "dusun-basla", "dusun-bitti", "bip", "alarm", "gecis", "ac", "kapat", "bildirim", "tik"];
  const motor = (() => {
    let ctx = null, efektG = null, dronG = null, gurBuf = null;
    let alarmT = 0, alarmSon = 0, dron = null, dusunT = 0, dusunBas = 0, durum = "";
    function hazirla() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try {
        ctx = new AC();
        const kmp = ctx.createDynamicsCompressor(); kmp.threshold.value = -10; kmp.ratio.value = 6; kmp.connect(ctx.destination);
        efektG = ctx.createGain(); efektG.connect(kmp);
        dronG = ctx.createGain(); dronG.connect(kmp);
        seviye();
      } catch { ctx = null; }
      return ctx;
    }
    function seviye() {
      if (!ctx) return; const v = Math.max(0, Math.min(100, +ay("efektSes", 20) || 0)) / 100;
      try { efektG.gain.setTargetAtTime(v * 1.3, ctx.currentTime, .03); dronG.gain.setTargetAtTime(v * 1.3, ctx.currentTime, .3); } catch { }
    }
    const hazir = () => ctx && ctx.state === "running";
    function ton(tn, f, bas, sure, o = {}) {
      const t = ctx.currentTime + bas, osc = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
      osc.type = o.tip || tn.tip; osc.frequency.setValueAtTime(f * tn.carp, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2 * tn.carp, t + sure);
      osc.detune.value = o.detune != null ? o.detune : tn.detune;
      fl.type = "lowpass"; fl.frequency.value = o.filtre || tn.filtre; fl.Q.value = .7;
      const h = (o.hacim != null ? o.hacim : .45) * (osc.type === "sawtooth" || osc.type === "square" ? .55 : 1), a = o.atak || .006;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(h, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
      osc.connect(fl).connect(g).connect(o.hedef || efektG);
      if (tn.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6.5; lg.gain.value = tn.vib; l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + sure + .05); }
      osc.start(t); osc.stop(t + sure + .05);
    }
    function gurultu(bas, sure, o = {}) {
      if (!gurBuf) { gurBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = gurBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ctx.currentTime + bas, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = gurBuf; src.loop = true; fl.type = "bandpass"; fl.Q.value = o.q || 1.4;
      fl.frequency.setValueAtTime(o.f1 || 800, t); fl.frequency.exponentialRampToValueAtTime(o.f2 || 3000, t + sure);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.hacim || .2, t + sure * .3); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
      src.connect(fl).connect(g).connect(efektG); src.start(t); src.stop(t + sure + .05);
    }
    function alarmTur(tn) { ton(tn, 880, 0, .14, { hacim: .55 }); ton(tn, 880, .2, .14, { hacim: .55 }); ton(tn, 1175, .4, .26, { hacim: .6 }); }
    function cal(ad, o = {}) {
      try {
        if (ad === "alarm-dur") { clearInterval(alarmT); alarmT = 0; return; }
        if (!SESLER.includes(ad)) return;
        const zorla = !!o.zorla || ad === "alarm";   // alarm bir zamanlayıcı sesidir: efektler kapalı olsa da çalar
        if (!zorla && !ay("sfx", true)) return;
        if (!hazirla()) return;
        if (ctx.state !== "running") { ctx.resume().catch(() => { }); if (ad !== "alarm") return; }
        const tn = TINI;
        switch (ad) {
          case "onay": ton(tn, 660, 0, .12, { hacim: .4 }); ton(tn, 990, .08, .2, { hacim: .38, tip: tn.ust }); break;
          case "hata": ton(tn, 330, 0, .17, { tip: "square", filtre: 1300, hacim: .4 }); ton(tn, 233, .14, .28, { tip: "square", filtre: 1000, hacim: .4 }); break;
          case "dusun-basla": ton(tn, 440, 0, .38, { f2: 660, hacim: .22, atak: .09 }); break;
          case "dusun-bitti": ton(tn, 700, 0, .3, { f2: 523, hacim: .22, atak: .03 }); break;
          case "bip": ton(tn, 880, 0, .09, { hacim: .32 }); break;
          case "tik": ton(tn, 2300, 0, .03, { tip: "square", hacim: .12, filtre: 6000, atak: .001 }); break;
          case "bildirim": ton(tn, 784, 0, .26, { hacim: .35 }); ton(tn, 1175, .12, .42, { hacim: .32, tip: tn.ust }); break;
          case "ac": [523, 659, 784, 1047].forEach((f, i) => ton(tn, f, i * .07, .22, { hacim: .28 })); gurultu(0, .35, { f1: 400, f2: 3500, hacim: .06 }); break;
          case "kapat": [784, 659, 523, 392].forEach((f, i) => ton(tn, f, i * .07, .22, { hacim: .26 })); gurultu(0, .35, { f1: 3500, f2: 400, hacim: .05 }); break;
          case "gecis": gurultu(0, .7, { f1: 250, f2: 4200, q: 2, hacim: .18 }); ton(tn, 196, 0, .7, { f2: 784, hacim: .22, atak: .2 }); break;
          case "alarm": {
            clearInterval(alarmT); alarmSon = Date.now() + 30000;
            const tn2 = tn; alarmTur(tn2);
            alarmT = setInterval(() => { if (Date.now() > alarmSon || !ctx) { clearInterval(alarmT); alarmT = 0; return; } if (ctx.state !== "running") ctx.resume().catch(() => { }); alarmTur(tn2); }, 1000);
            break;
          }
        }
      } catch { }
    }
    // arka plan uğultusu: alçak, yumuşak drone
    function dronKur() {
      const t = ctx.currentTime, cikis = ctx.createGain(), fl = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), dugum = [];
      fl.type = "lowpass"; fl.Q.value = 2; cikis.gain.setValueAtTime(.0001, t);
      const os = (tip, f, h, det = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tip; o.frequency.value = f; o.detune.value = det; g.gain.value = h; o.connect(g).connect(fl); o.start(t); dugum.push(o); };
      os("sine", 55, .5); os("sine", 82.5, .25); os("triangle", 110, .08, 3); fl.frequency.value = 380; lfo.frequency.value = .11; lfoG.gain.value = 140;
      lfo.connect(lfoG).connect(fl.frequency); lfo.start(t); dugum.push(lfo);
      fl.connect(cikis).connect(dronG); cikis.gain.exponentialRampToValueAtTime(.16, t + 2.5);
      return { cikis, dugum };
    }
    function dronDur() {
      if (!dron || !ctx) { dron = null; return; } const d = dron; dron = null;
      try { const t = ctx.currentTime; d.cikis.gain.cancelScheduledValues(t); d.cikis.gain.setValueAtTime(Math.max(.0001, d.cikis.gain.value), t); d.cikis.gain.exponentialRampToValueAtTime(.0001, t + .9); d.dugum.forEach(o => { try { o.stop(t + 1); } catch { } }); } catch { }
    }
    function dronGuncelle(yeniden) {
      const iste = !!ay("ugultu", false) && acik() && !document.hidden && ctx && hazir();
      if (!iste) { dronDur(); return; }
      if (dron && yeniden) dronDur();
      if (!dron) try { dron = dronKur(); } catch { dron = null; }
    }
    // düşünme sesi: yapay zekâ düşünürken hafif döngü
    function dusunGuncelle(d) {
      durum = d;
      const iste = d === "dusunuyor" && !!ay("dusunmeSesi", true) && !document.hidden;
      if (iste && !dusunT) {
        dusunBas = Date.now(); let i = 0;
        dusunT = setInterval(() => {
          if (!hazir() || Date.now() - dusunBas > 60000) { if (Date.now() - dusunBas > 60000) { clearInterval(dusunT); dusunT = 0; } return; }
          try { ton(TINI, i++ % 2 ? 587 : 494, 0, .32, { hacim: .07, atak: .1, tip: "sine", filtre: 2400 }); } catch { }
        }, 700);
      } else if (!iste && dusunT) { clearInterval(dusunT); dusunT = 0; }
    }
    function kilitAc() { if (!hazirla()) return; ctx.resume().then(() => dronGuncelle()).catch(() => { }); }
    const ilk = () => { kilitAc(); if (hazir()) { removeEventListener("pointerdown", ilk, true); removeEventListener("keydown", ilk, true); } };
    addEventListener("pointerdown", ilk, true); addEventListener("keydown", ilk, true);
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) { dusunGuncelle(""); dronDur(); if (!alarmT) ctx.suspend().catch(() => { }); }   // gizliyken susar (çalan alarm hariç)
      else ctx.resume().then(() => { dronGuncelle(); dusunGuncelle(durum); }).catch(() => { });
    });
    return { cal, seviye, dronGuncelle, dusunGuncelle, hazirla, dronOnizle(sn = 5) {
      if (!hazirla()) return; ctx.resume().catch(() => { }); dronDur(); try { dron = dronKur(); const d = dron; setTimeout(() => { if (dron === d) { dronDur(); dronGuncelle(); } }, sn * 1000); } catch { }
    } };
  })();
  H.ses = (ad, o) => motor.cal(ad, o);

  // ---------------------------------------------------------------- AYARLAR
  const tanim = t => { try { H.ayar.tanim(t); } catch { } };
  // GENEL
  tanim({ sekme: "GENEL", k: "dil", tur: "secim", etiket: "DİL", aciklama: "Seni hangi dilde anlasın, hangi dilde cevap versin. Otomatik: Türkçe ağırlıklı; başka dilde konuşursan o dile geçer.", varsayilan: "otomatik", secenekler: [{ d: "otomatik", e: "OTOMATİK" }, { d: "tr", e: "TÜRKÇE" }, { d: "en", e: "ENGLISH" }] });
  tanim({ sekme: "GENEL", k: "kalite", tur: "secim", etiket: "GÖRÜNTÜ KALİTESİ", aciklama: "Cihaz ısınıyor ya da kasıyorsa PERFORMANS'ı seç: ışıltılar ve animasyonlar hafifler.", varsayilan: "yuksek", secenekler: [{ d: "yuksek", e: "YÜKSEK KALİTE" }, { d: "performans", e: "PERFORMANS" }] });
  tanim({ sekme: "GENEL", k: "mikrofon", tur: "anahtar", etiket: "MİKROFON", aciklama: "Kapalıyken yalnızca yazarak konuşursun. Aygıt seçimi ve deneme: Ayarlar › SES.", varsayilan: true });
  tanim({
    sekme: "GENEL", k: "kisayollar", tur: "ozel", etiket: "KISAYOLLAR", render(el) {
      el.innerHTML = `<div class="hk-a"><div>KISAYOLLAR<br><small><b>/</b> yaz · <b>F4</b> mikrofon · <b>F6</b> kamera · <b>F11</b> tam ekran · <b>Esc</b> kapat</small></div></div>`;
    },
  });
  tanim({
    sekme: "GENEL", k: "sifirla", tur: "ozel", etiket: "EN BAŞTAN BAŞLA", render(el) {
      el.innerHTML = `<div class="hk-a"><div class="hk-sat"><div class="hk-gen">EN BAŞTAN BAŞLA<br><small>Holo Mod ayarları, paneller ve tanışma sıfırlanır; ilk kez açılıyormuş gibi başlar. Hesabın, şifren ve sohbetlerin silinmez.</small></div><button type="button" class="hk-btn tehlike">SIFIRLA</button></div></div>`;
      el.querySelector("button").onclick = () => {
        if (!confirm("Holo Mod'un bütün ayarları sıfırlansın mı? Hesabın ve sohbetlerin silinmez.")) return;
        try { const sil = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(ONEK)) sil.push(k); } sil.forEach(k => localStorage.removeItem(k)); } catch { }
        try { sessionStorage.removeItem(ONEK + "telKod"); } catch { }
        location.reload();
      };
    },
  });
  // SES
  tanim({ sekme: "SES", k: "sfx", tur: "anahtar", etiket: "SES EFEKTLERİ", aciklama: "Onay, hata, bildirim ve açılış sesleri. Zamanlayıcı alarmı kapalıyken de çalar.", varsayilan: true });
  tanim({ sekme: "SES", k: "ugultu", tur: "anahtar", etiket: "ARKA PLAN UĞULTUSU", aciklama: "Holo Mod açıkken çalan alçak, yumuşak arka plan sesi.", varsayilan: false });
  tanim({ sekme: "SES", k: "dusunmeSesi", tur: "anahtar", etiket: "DÜŞÜNME SESİ", aciklama: "Asistan düşünürken çalan hafif ses.", varsayilan: true });
  tanim({ sekme: "SES", k: "efektSes", tur: "aralik", etiket: "EFEKT SES SEVİYESİ", min: 0, max: 100, adim: 1, varsayilan: 20 });
  tanim({ sekme: "SES", k: "sesDuzeyi", tur: "aralik", etiket: "ASİSTANIN SESİ", aciklama: "Sesli okuma düzeyi.", min: 0, max: 100, adim: 5, varsayilan: 100 });
  tanim({
    sekme: "SES", k: "mikrofonAygit", tur: "ozel", etiket: "MİKROFON", varsayilan: "", render(el) {
      el.innerHTML = `<div class="hk-a"><div class="hk-sat"><div class="hk-gen">MİKROFON<br><small>Asistanın dinlediği aygıt.</small></div><select class="hk-sec" aria-label="Mikrofon aygıtı"><option value="">Varsayılan mikrofon</option></select></div>
<div class="hk-sat"><div style="min-width:70px">SEVİYE</div><div class="hk-olcer"><i></i></div><button type="button" class="hk-btn">MİKROFONU DENE</button></div><div class="hk-not hk-mu">Denerken konuş; çubuk dolmalı.</div></div>`;
      const sec = el.querySelector("select"), cubuk = el.querySelector(".hk-olcer i"), not = el.querySelector(".hk-not"), btn = el.querySelector("button");
      async function listele() {
        try {
          const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default");
          const sim = ay("mikrofonAygit", "");
          sec.innerHTML = `<option value="">Varsayılan mikrofon</option>` + ds.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || "Mikrofon " + (i + 1))}</option>`).join("");
          sec.value = ds.some(d => d.deviceId === sim) ? sim : "";
          if (ds.length && !ds[0].label) not.textContent = "Aygıt adlarını görmek için bir kez MİKROFONU DENE'ye bas.";
        } catch { not.textContent = "Bu tarayıcı aygıt listesini vermiyor."; }
      }
      sec.onchange = () => { try { H.ayar.yaz("mikrofonAygit", sec.value); } catch { } };
      let deneme = null;
      btn.onclick = async () => {
        if (deneme) return; btn.disabled = true; not.className = "hk-not hk-mu"; not.textContent = "Dinliyorum… konuş.";
        let akim = null, ac = null, enYuksek = 0;
        try {
          const id = sec.value;
          akim = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: !!ay("yankiEngel", true), noiseSuppression: true } });
          ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume().catch(() => { });
          const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(akim).connect(an); const buf = new Float32Array(an.fftSize);
          const bit = Date.now() + 6000;
          deneme = setInterval(() => {
            an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const rms = Math.sqrt(s / buf.length);
            const p = Math.min(100, rms * 600); enYuksek = Math.max(enYuksek, p); cubuk.style.width = p + "%";
            if (Date.now() > bit || !el.isConnected) kapat();
          }, 60);
        } catch (e) { not.className = "hk-not"; not.textContent = e && e.name === "NotAllowedError" ? "Mikrofon izni verilmedi. Adres çubuğundaki kilit simgesinden izin ver." : "Mikrofon açılamadı."; btn.disabled = false; }
        function kapat() {
          clearInterval(deneme); deneme = null; cubuk.style.width = "0";
          try { akim && akim.getTracks().forEach(t => t.stop()); } catch { } try { ac && ac.close(); } catch { }
          btn.disabled = false;
          if (enYuksek > 8) { not.className = "hk-not iyi"; not.textContent = "Ses geliyor, mikrofon çalışıyor."; } else { not.className = "hk-not"; not.textContent = "Ses gelmedi. Başka bir aygıt seç ya da yankı engellemeyi kapatıp dene."; }
          listele();
        }
      };
      listele();
    },
  });
  tanim({ sekme: "SES", k: "yankiEngel", tur: "anahtar", etiket: "SÖZÜNÜ KESME", aciklama: "NOVA hoparlörden konuşurken kendi sesini duymasın diye o sırada söylenenleri dinlemez; yalnızca \"dur\", \"sus\" ya da \"NOVA\" dersen susar ve seni dinler. Kapatırsan konuşması bitene kadar hiç kesilmez. Kulaklık takıyorsan üstteki 🎧 düğmesini aç: o zaman istediğin an araya girebilirsin.", varsayilan: true });
  tanim({
    sekme: "SES", k: "sesLab", tur: "ozel", etiket: "SES LABORATUVARI", render(el) {
      el.innerHTML = `<div class="hk-a"><div>SES LABORATUVARI<br><small>Her efekti dinle. Efektler kapalıyken de burada çalar.</small></div>
<div class="hk-lab">${SESLER.map(s => `<button type="button" class="hk-btn" data-s="${s}">${SES_ETIKET[s] || s}</button>`).join("")}<button type="button" class="hk-btn" data-s="alarm-dur">ALARMI DURDUR</button><button type="button" class="hk-btn" data-d="1">UĞULTU (5 SN)</button></div></div>`;
      el.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        motor.hazirla();
        if (b.dataset.s) motor.cal(b.dataset.s, { zorla: true });
        if (b.dataset.d) motor.dronOnizle(5);
      });
    },
  });
  // TELEFON
  tanim({ sekme: "TELEFON", k: "telefon", tur: "ozel", etiket: "TELEFONU BAĞLA", render(el) { telRender(el); } });
  // HAKKINDA
  tanim({
    sekme: "HAKKINDA", k: "hakkinda", tur: "ozel", etiket: "HAKKINDA", render(el) {
      el.innerHTML = `<div class="hk-a"><div><b style="font:800 18px Sora,sans-serif;letter-spacing:.06em">NOVA HOLO</b> <span class="hk-mu">· Holo 2.0</span></div>
<p style="margin:0">Holo Mod, NOVA AI Türkiye'nin tam ekran sesli asistan modudur. Alkışla ya da "NOVA" diyerek uyandırır, sesle ya da yazarak konuşursun; istersen telefonundan da komut verirsin. Kamera ve mikrofon görüntüsü tarayıcında işlenir.</p>
<div>SORUN BİLDİR<br><small>Bir şey çalışmadı mı, bir önerin mi var? Kısaca yaz; Holo Mod ile ilgili olduğunu ekliyoruz.</small></div>
<textarea class="hk-ta" rows="4" maxlength="1900" placeholder="Ne oldu? Ne bekliyordun?"></textarea>
<div class="hk-sat"><input class="hk-in" style="flex:1;text-transform:none;width:auto" maxlength="200" placeholder="İletişim (isteğe bağlı: e-posta)"><button type="button" class="hk-btn ana">GÖNDER</button></div>
<div class="hk-not"></div>
<a href="/gizlilik" target="_blank" rel="noopener" style="color:var(--hc)">Gizlilik ve kişisel veriler ↗</a></div>`;
      const ta = el.querySelector("textarea"), ic = el.querySelector("input"), btn = el.querySelector(".hk-btn"), not = el.querySelector(".hk-not");
      btn.onclick = async () => {
        const m = ta.value.trim(); if (m.length < 3) { not.className = "hk-not"; not.textContent = "Biraz daha ayrıntı yazar mısın?"; return; }
        btn.disabled = true; not.className = "hk-not hk-mu"; not.textContent = "Gönderiliyor…";
        const ek = ` [Holo 2.0 · ${navigator.userAgent.slice(0, 80)}]`;
        try {
          // sunucu tur/mesaj/iletisim/sayfa alanlarını okur; kind/message/contact ileriye dönük
          const r = await fetch("/api/geri-bildirim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tur: "hata", mesaj: "[HOLO] " + m + ek, iletisim: ic.value.trim(), sayfa: "/#holo", kind: "holo", message: m, contact: ic.value.trim() }) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok || !d.ok) throw new Error(d.error === "limit" ? "Bugünlük gönderim sınırına ulaştın, yarın yeniden dene." : "Gönderilemedi, biraz sonra yeniden dene.");
          ta.value = ""; not.className = "hk-not iyi"; not.textContent = "Teşekkürler, iletildi."; motor.cal("onay");
        } catch (e) { not.className = "hk-not"; not.textContent = e.message || "Gönderilemedi."; motor.cal("hata"); }
        btn.disabled = false;
      };
    },
  });

  // dil → sistem talimatı
  try {
    H.baglam("dil", () => {
      const d = ay("dil", "otomatik");
      if (d === "tr") return "DİL: Kullanıcı hangi dilde yazarsa yazsın her zaman Türkçe cevap ver.";
      if (d === "en") return "LANGUAGE: Always answer in English, even if the user writes in Turkish. Keep your personality and style.";
      return "DİL: Türkçe konuş. Kullanıcı açıkça başka bir dilde konuşursa o dilde cevap ver.";
    });
  } catch { }

  // ---------------------------------------------------------------- İLK AÇILIŞ (tanışma)
  let tnKatman = null;
  function tanismaAc() {
    try {
      depo.yaz("tanisma", true);   // bir daha gösterme (yarıda kapatılsa da)
      if (!tnKatman) tnKatman = H.katman({ id: "hk-tanisma", baslik: "HOŞ GELDİN" });
      const g = tnKatman.govde; let adim = 0; const N = 4;
      const sonra = () => { adim++; ciz(); };
      const bitir = () => { try { tnKatman.kapat(); } catch { } motor.cal("onay"); };
      function cerceve(ic, dugmeler) {
        g.innerHTML = `<div class="hk-tn">${ic}<div class="hk-alt">${dugmeler}</div><div class="hk-noktalar">${Array.from({ length: N }, (_, i) => `<i class="${i === adim ? "on" : ""}"></i>`).join("")}</div><button type="button" class="hk-btn" data-e="hepsi" style="opacity:.7">TANIŞMAYI ATLA</button></div>`;
        g.querySelector("[data-e=hepsi]").onclick = bitir;
      }
      function ciz() {
        const k = NOVA();
        if (adim === 0) {
          cerceve(`<i class="hk-orb"></i><h2>Merhaba, ben ${esc(k.ad)}</h2><p>Holo Mod'a hoş geldin. Burada benimle sesle konuşabilir, ekranı ellerinle yönetebilir, telefonundan bile komut verebilirsin. Birkaç adımda seni tanıyayım.</p>`,
            `<button type="button" class="hk-btn ana" data-e="devam">DEVAM ET</button>`);
          soyle(`Merhaba, ben ${k.ad}. Holo Mod'a hoş geldin. Birkaç adımda seni tanımak istiyorum.`);
        } else if (adim === 1) {
          cerceve(`<h2>Sana nasıl seslenelim?</h2><p>Adını yazarsan seni adınla çağırırım. İstemezsen atla.</p><input class="hk-in" maxlength="40" autocomplete="given-name" placeholder="Adın">`,
            `<button type="button" class="hk-btn" data-e="atla">ATLA</button><button type="button" class="hk-btn ana" data-e="devam">DEVAM ET</button>`);
          const i = g.querySelector(".hk-in"); setTimeout(() => { try { i.focus(); } catch { } }, 80);
          i.addEventListener("keydown", e => { if (e.key === "Enter") g.querySelector("[data-e=devam]").click(); });
          g.querySelector("[data-e=devam]").onclick = async () => {
            const ad = i.value.trim().replace(/\s+/g, " ").slice(0, 40);
            if (ad) {
              let kaydedildi = false;
              try { if (typeof H.aracCalistir === "function") { await H.aracCalistir("save_memory", { fact: `Kullanıcının adı ${ad}.` }); kaydedildi = true; } } catch { }
              if (!kaydedildi) depo.yaz("kullaniciAdi", ad);
              soyle(`Memnun oldum, ${ad}.`);
            }
            sonra();
          };
          g.querySelector("[data-e=atla]").onclick = sonra; return;
        } else if (adim === 2) {
          cerceve(`<h2>İzinler (isteğe bağlı)</h2><p>Mikrofon sesle konuşmak ve alkışla uyandırmak için, kamera elle yönetmek için gerekir. Görüntü ve ses tarayıcında işlenir. Sonra da verebilirsin.</p>
<div class="hk-alt"><button type="button" class="hk-btn" data-izin="audio">🎤 MİKROFON İZNİ</button><button type="button" class="hk-btn" data-izin="video">📷 KAMERA İZNİ</button></div><div class="hk-not hk-mu"></div>`,
            `<button type="button" class="hk-btn" data-e="atla">ATLA</button><button type="button" class="hk-btn ana" data-e="devam">DEVAM ET</button>`);
          const not = g.querySelector(".hk-not");
          g.querySelectorAll("[data-izin]").forEach(b => b.onclick = async () => {
            const tur = b.dataset.izin, adi = tur === "audio" ? "Mikrofon" : "Kamera";
            try { const s = await navigator.mediaDevices.getUserMedia({ [tur]: true }); s.getTracks().forEach(t => t.stop()); b.textContent = "✓ " + adi.toLocaleUpperCase("tr"); b.disabled = true; not.className = "hk-not iyi"; not.textContent = adi + " izni verildi."; motor.cal("onay"); }
            catch { not.className = "hk-not"; not.textContent = adi + " izni verilmedi. İstersen adres çubuğundaki kilit simgesinden sonra açabilirsin."; }
          });
        } else {
          cerceve(`<h2>Kısa ipuçları</h2><ul>
<li>👏 <b>Alkışla</b> ya da <b>"${esc(k.ad)}"</b> de, uyanayım. Uyanıkken <b>parmak şıklat</b>, uykuya geçeyim.</li>
<li>🖐️ <b>Eller serbest</b>: kamerayla işaret parmağın imleç olur; sıkıştır-bırak tıklar.</li>
<li>📱 <b>Telefon</b>: Ayarlar › TELEFON'dan QR kodu okut, telefonundan komut ver.</li>
<li>⌨️ <b>/</b> yaz · <b>F4</b> mikrofon · <b>Esc</b> kapat.</li></ul>`,
            `<button type="button" class="hk-btn ana" data-e="devam">BAŞLAYALIM</button>`);
          g.querySelector("[data-e=devam]").onclick = bitir; return;
        }
        const d = g.querySelector("[data-e=devam]"); if (d) d.onclick = sonra;
        const a = g.querySelector("[data-e=atla]"); if (a) a.onclick = sonra;
      }
      ciz(); tnKatman.ac();
    } catch { }
  }
  H.ortak.tanisma = { ac: tanismaAc };

  // ---------------------------------------------------------------- TELEFON BAĞLAMA (PC tarafı)
  const tel = { kod: "", anahtar: "", gecerli: null, son: "", bagli: false, durum: "kapali", hata: "", zam: 0, gorulen: new Set(), qrGoster: false, sonDurum: "" };
  { const k = depo.al("telefon", null); if (k && k.kod && k.anahtar) Object.assign(tel, { kod: k.kod, anahtar: k.anahtar, gecerli: k.gecerli || null, son: k.son || "", durum: "bekliyor" }); }
  const telAdres = () => `${location.origin}/#telefon=${encodeURIComponent(tel.kod)}.${encodeURIComponent(tel.anahtar)}`;
  function gecerlilikMs(g) {   // sunucu "gecerli"yi zaman damgası ya da saniye olarak verebilir
    if (g == null || g === true) return null;
    if (typeof g === "number") return g > 1e12 ? g : g > 1e9 ? g * 1000 : Date.now() + g * 1000;
    const t = Date.parse(g); return isNaN(t) ? null : t;
  }
  function telKaydet() { depo.yaz("telefon", tel.kod ? { kod: tel.kod, anahtar: tel.anahtar, gecerli: tel.gecerli, son: tel.son } : null); }
  async function telPost(yol, govde) {
    const r = await fetch(TEL_API + yol, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(govde) });
    const d = await r.json().catch(() => null); if (!r.ok || !d) throw new Error((d && d.error) || "Sunucuya ulaşılamadı.");
    return d;
  }
  async function telAc(yeni) {
    tel.durum = "aciliyor"; tel.hata = ""; telYenile();
    try {
      const d = await telPost("ac", yeni && tel.kod ? { eski: { kod: tel.kod, anahtar: tel.anahtar } } : {});
      if (!d.kod || !d.anahtar) throw new Error("Sunucu kod vermedi.");
      Object.assign(tel, { kod: String(d.kod), anahtar: String(d.anahtar), gecerli: d.gecerli != null ? gecerlilikMs(d.gecerli) : null, son: "", bagli: false, durum: "bekliyor", qrGoster: false });
      tel.gorulen.clear(); telKaydet(); telDongu(10); motor.cal("onay");
    } catch (e) { tel.durum = tel.kod ? "bekliyor" : "kapali"; tel.hata = "Telefon bağlantısı açılamadı: " + (e.message || "sunucu hatası"); motor.cal("hata"); }
    telYenile();
  }
  async function telKapat() {
    const eski = tel.kod ? { kod: tel.kod, anahtar: tel.anahtar } : null;
    clearTimeout(tel.zam); Object.assign(tel, { kod: "", anahtar: "", gecerli: null, son: "", bagli: false, durum: "kapali", hata: "" }); telKaydet(); telYenile();
    if (eski) telPost("ac", { eski }).catch(() => { });   // eski kodu sunucuda geçersiz kıl (yeni kod kullanılmaz)
  }
  function telDongu(ms) { clearTimeout(tel.zam); if (tel.kod) tel.zam = setTimeout(telAl, ms == null ? 1500 : ms); }
  async function telAl() {
    if (!tel.kod) return;
    if (tel.gecerli && Date.now() > tel.gecerli) { tel.durum = "doldu"; tel.bagli = false; telYenile(); return; }
    let sonraki = 1500;
    try {
      const r = await fetch(`${TEL_API}al?kod=${encodeURIComponent(tel.kod)}&anahtar=${encodeURIComponent(tel.anahtar)}&taraf=pc&son=${encodeURIComponent(tel.son)}`, { cache: "no-store" });
      const d = await r.json().catch(() => null);
      if (!d) throw new Error("yanit");
      if ([401, 403, 404, 410].includes(r.status) || d.error) { tel.durum = "doldu"; tel.bagli = false; telYenile(); return; }
      const once = tel.bagli; tel.bagli = !!d.bagli; tel.durum = "bekliyor"; tel.hata = "";
      for (const m of d.mesajlar || []) {
        if (m.id != null) { if (tel.gorulen.has(m.id)) continue; tel.gorulen.add(m.id); tel.son = m.id; if (tel.gorulen.size > 400) tel.gorulen.delete(tel.gorulen.values().next().value); }
        if (m.taraf === "tel" && m.tur === "soz" && m.metin) {
          const metin = String(m.metin).slice(0, 1000);
          try { motor.cal("bildirim"); } catch { }
          try { await Promise.resolve(H.sor(metin)); } catch { telGonder("cevap", "Bunu şu an çalıştıramadım."); }
        }
      }
      telKaydet();
      if (tel.bagli && !once) { try { H.yaz("sistem", "📱 Telefon bağlandı."); } catch { } motor.cal("bildirim"); if (tel.sonDurum) telGonder("durum", tel.sonDurum); }
      if (!tel.bagli && once) { try { H.yaz("sistem", "📱 Telefon bağlantısı koptu."); } catch { } }
      if (once !== tel.bagli) telYenile();
    } catch { tel.hata = "Sunucuya ulaşılamıyor, yeniden deneniyor…"; tel.bagli = false; sonraki = 5000; telYenile(); }
    telDongu(document.hidden || !acik() ? Math.max(sonraki, 4000) : sonraki);   // Holo kapalı ya da sekme gizliyken daha seyrek (sunucu kotası)
  }
  function telGonder(tur, metin) {
    if (!tel.kod || !metin) return;
    telPost("gonder", { kod: tel.kod, anahtar: tel.anahtar, taraf: "pc", tur, metin: String(metin).slice(0, 4000) }).catch(() => { });
  }
  on("asistan-soz", m => { if (tel.kod && tel.bagli && m) telGonder("cevap", m); });
  on("durum", d => { try { motor.dusunGuncelle(d); } catch { } if (typeof d === "string") { if (tel.kod && tel.bagli && d !== tel.sonDurum) telGonder("durum", d); tel.sonDurum = d; } });
  H.ortak.telefon = { bagliMi: () => !!(tel.kod && tel.bagli), acikMi: () => !!tel.kod, gonder: m => telGonder("cevap", m) };
  if (tel.kod && !telefonModu) telDongu(800);   // bu sekme telefon kumandasıysa bilgisayar tarafı çalışmasın

  let telEl = null;
  function telYenile() { if (telEl && telEl.isConnected) telRender(telEl); }
  function telRender(el) {
    telEl = el;
    const durumMetni = !tel.kod ? "KAPALI" : tel.durum === "aciliyor" ? "AÇILIYOR" : tel.durum === "doldu" ? "KODUN SÜRESİ DOLDU" : tel.bagli ? "BAĞLI" : "HAZIR · TELEFON BEKLENİYOR";
    const sinif = tel.bagli ? "bagli" : tel.kod ? "bekliyor" : "";
    const gec = tel.gecerli ? `<small>Kod geçerliliği: ${esc(new Date(tel.gecerli).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</small>` : "";
    el.innerHTML = `<div class="hk-a">
<div>TELEFON<br><small>Telefonunu uzaktan kumanda yap: telefondan yazdığın ya da söylediğin komutlar burada çalışır, cevaplar telefona gelir. Uygulama gerekmez; telefonun tarayıcısı yeter.</small></div>
<div class="hk-sat"><span class="hk-durum ${sinif}"><i></i>${durumMetni}</span><span class="hk-gen"></span>
${!tel.kod ? `<button type="button" class="hk-btn ana" data-e="ac"${tel.durum === "aciliyor" ? " disabled" : ""}>TELEFONU BAĞLA</button>` : `<button type="button" class="hk-btn" data-e="yeni">YENİ KOD</button><button type="button" class="hk-btn tehlike" data-e="kapat">KAPAT</button>`}</div>
${tel.kod && tel.durum !== "doldu" ? `<div class="hk-sat" style="align-items:flex-start"><div class="hk-qr${tel.qrGoster ? "" : " gizli"}" title="QR kodu göster / gizle" role="button" tabindex="0"><div class="hk-qrin" style="width:168px;height:168px"></div></div>
<div class="hk-gen" style="display:flex;flex-direction:column;gap:6px"><small>Telefonun kamerasıyla QR kodu okut. Okunmazsa bağlantıyı kopyalayıp telefona gönder ya da telefonda "Kodu yapıştır" kutusuna yaz.</small>
<div class="hk-kod">${esc(tel.qrGoster ? telAdres() : telAdres().replace(/\.[^.]+$/, ".••••••••"))}</div>
<div class="hk-sat"><button type="button" class="hk-btn" data-e="kopyala">KOPYALA</button></div>${gec}</div></div>
<div class="hk-not">⚠️ Bu QR kod bir şifre gibidir: onu okutan herkes bu bilgisayardaki asistana komut verebilir. Ekran paylaşırken ya da video çekerken gösterme; kimseyle paylaşma. Şüphelenirsen YENİ KOD'a bas.</div>` : ""}
${tel.durum === "doldu" ? `<div class="hk-not">Bu kodun süresi doldu ya da geçersiz. YENİ KOD ile yenisini al.</div>` : ""}
${tel.hata ? `<div class="hk-not">${esc(tel.hata)}</div>` : ""}
${tel.kod ? `<small>Holo Mod kapalıyken de bu sekme açık kaldıkça bağlantı sürer.</small>` : ""}</div>`;
    el.onclick = async e => {
      const q = e.target.closest(".hk-qr"); if (q) { tel.qrGoster = !tel.qrGoster; telRender(el); return; }
      const b = e.target.closest("[data-e]"); if (!b) return;
      const ne = b.dataset.e;
      if (ne === "ac") telAc(false);
      else if (ne === "yeni") { if (b.dataset.onay) telAc(true); else { b.dataset.onay = "1"; b.textContent = "EMİN MİSİN?"; setTimeout(() => { if (b.isConnected) { delete b.dataset.onay; b.textContent = "YENİ KOD"; } }, 3000); } }
      else if (ne === "kapat") telKapat();
      else if (ne === "kopyala") { try { await navigator.clipboard.writeText(telAdres()); b.textContent = "KOPYALANDI ✓"; motor.cal("onay"); } catch { b.textContent = "KOPYALANAMADI"; } setTimeout(() => { if (b.isConnected) b.textContent = "KOPYALA"; }, 2000); }
    };
    const qi = el.querySelector(".hk-qrin");
    if (qi) qrCiz(qi, telAdres());
  }
  let qrYuk = null;
  function qrKutuphane() {
    if (window.QRCode) return Promise.resolve(window.QRCode);
    if (!qrYuk) qrYuk = new Promise((ok, red) => {
      const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"; s.async = true;
      s.onload = () => window.QRCode ? ok(window.QRCode) : red(new Error("QR")); s.onerror = () => { qrYuk = null; red(new Error("QR")); };
      document.head.appendChild(s);
    });
    return qrYuk;
  }
  function qrCiz(kap, metin) {
    kap.innerHTML = `<small style="color:#041020;line-height:1.3">QR hazırlanıyor…</small>`;
    qrKutuphane().then(Q => { if (!kap.isConnected) return; kap.innerHTML = ""; new Q(kap, { text: metin, width: 168, height: 168, colorDark: "#041020", colorLight: "#ffffff", correctLevel: Q.CorrectLevel.M }); })
      .catch(() => { kap.innerHTML = `<small style="color:#041020;line-height:1.3">QR yüklenemedi. Bağlantıyı KOPYALA ile gönder.</small>`; });
  }

  // ---------------------------------------------------------------- olaylar ve başlangıç
  renkUygula(); kaliteUygula();
  emit("kisilik", NOVA());   // çekirdek uyumu: aktif asistan bir kez duyurulur
  ayDinle("kalite", kaliteUygula);
  ayDinle("efektSes", () => motor.seviye());
  ayDinle("ugultu", () => motor.dronGuncelle());
  ayDinle("dusunmeSesi", () => motor.dusunGuncelle(""));
  on("ac", () => {
    renkUygula(); kaliteUygula(); motor.dronGuncelle();
    if (!telefonModu && !depo.al("tanisma", false)) setTimeout(tanismaAc, 600);
  });
  on("kapat", () => { motor.dronGuncelle(); motor.dusunGuncelle(""); });
  if (acik() && !telefonModu && !depo.al("tanisma", false)) setTimeout(tanismaAc, 600);   // çekirdek bizden önce açıldıysa
})();
