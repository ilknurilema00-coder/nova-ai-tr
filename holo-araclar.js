// NOVA HOLO ARAÇLAR — zamanlayıcı, kronometre, anımsatıcı, takvim, notlar, hafıza, sistem bilgisi, hava durumu;
// bunların panelleri ve kendiliğinden konuşma motoru (sessizlik, yaklaşan etkinlik, su, mola).
// Her şey bu tarayıcıda saklanır (HOLO.depo). Hava: Open-Meteo (ücretsiz, anahtarsız).
(() => {
  const H = window.HOLO; if (!H) return;
  const esc = H.esc || (s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const TZ = "Europe/Istanbul", OFS = 3 * 3600e3, SN = 1e3, DK = 60e3, SA = 3600e3, GUN = 864e5;
  const simdi = () => Date.now();
  const uid = () => Math.random().toString(36).slice(2, 9) + simdi().toString(36).slice(-4);
  const guvenli = (fn, ...a) => { try { return fn(...a); } catch (e) { console.warn("[holo-araclar]", e); } };
  const on = (ad, fn) => guvenli(() => H.olay.on(ad, (...a) => guvenli(fn, ...a)));
  const emit = (ad, v) => guvenli(() => H.olay.emit(ad, v));
  const acik = () => !!guvenli(() => H.acikMi());
  const uyanik = () => !!guvenli(() => H.uyanikMi());
  const ayarAl = (k, v) => { try { const x = H.ayar.al(k); return x === undefined || x === null || x === "" ? v : x; } catch { return v; } };
  const kisa = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

  // ---------- depo (bozuk veriye dayanıklı) ----------
  const dAl = (k, v) => { try { const x = H.depo.al("ar." + k, v); return x === undefined || x === null ? v : x; } catch { return v; } };
  const dYaz = (k, v) => { try { H.depo.yaz("ar." + k, v); } catch { } };
  const dizi = (k, dogru) => { const x = dAl(k, []); return Array.isArray(x) ? x.filter(o => o && typeof o === "object" && !!guvenli(dogru, o)) : []; };
  const sayi = x => typeof x === "number" && Number.isFinite(x);
  const yazi = x => typeof x === "string" && x.trim().length > 0;

  // ---------- Türkçe karşılaştırma ----------
  const kat = s => String(s ?? "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  function eslestir(liste, q, alan) {   // önce tam, sonra içeren, sonra tüm kelimeleri taşıyan kayıtlar
    const k = kat(q); if (!k) return [];
    const tam = liste.filter(o => kat(o[alan]) === k); if (tam.length) return tam;
    const ic = liste.filter(o => { const t = kat(o[alan]); return t && (t.includes(k) || k.includes(t)); }); if (ic.length) return ic;
    const kel = k.split(" ").filter(w => w.length > 2);
    return kel.length ? liste.filter(o => { const t = kat(o[alan]); return kel.every(w => t.includes(w)); }) : [];
  }

  // ---------- tarih / saat (tr-TR, Europe/Istanbul; Türkiye sabit UTC+3) ----------
  const _fm = {};
  const fmt = (t, o) => { const k = JSON.stringify(o); return (_fm[k] || (_fm[k] = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, ...o }))).format(t); };
  const saatYaz = t => fmt(t, { hour: "2-digit", minute: "2-digit" });
  const tarihYaz = t => fmt(t, { day: "numeric", month: "long", weekday: "long" });
  const tamTarih = t => fmt(t, { day: "numeric", month: "long", year: "numeric", weekday: "long" });
  const ymd = t => new Date(t + OFS).toISOString().slice(0, 10);
  const gunBas = y => Date.parse(y + "T00:00:00+03:00");
  const bugunBas = () => gunBas(ymd(simdi()));
  const isoYerel = t => new Date(t + OFS).toISOString().slice(0, 16);   // "2026-12-15T14:00" (İstanbul)
  const gunAdi = t => { const f = gunBas(ymd(t)) - bugunBas(); return f === 0 ? "Bugün" : f === GUN ? "Yarın" : f === -GUN ? "Dün" : tarihYaz(t); };
  function zamanCoz(s, varsayilanSaat) {   // ISO → {t, tumGun}; saat dilimi yoksa İstanbul saati sayılır
    if (s === undefined || s === null || s === "") return null;
    if (sayi(s)) return { t: s, tumGun: false };
    let x = String(s).trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2"), tumGun = false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(x)) { tumGun = true; x += "T" + (varsayilanSaat || "00:00"); }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(x)) x += "+03:00";
    const t = Date.parse(x);
    if (!sayi(t)) throw new Error(`Tarih anlaşılamadı: "${s}". ISO biçiminde ver (ör. 2026-12-15T14:00).`);
    return { t, tumGun };
  }
  const sureYaz = ms => {
    const s = Math.max(0, Math.round(ms / 1000)), g = Math.floor(s / 86400), sa = Math.floor(s % 86400 / 3600), d = Math.floor(s % 3600 / 60), n = s % 60;
    return [g && g + " gün", sa && sa + " sa", d && d + " dk", (!g && !sa && n) && n + " sn"].filter(Boolean).join(" ") || "0 sn";
  };
  const sayac = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), n = s % 60, p = v => String(v).padStart(2, "0"); return (h ? h + ":" + p(m) : p(m)) + ":" + p(n); };

  // ---------- bildirim (alarm sesi, sohbet satırı, masaüstü bildirimi, yapay zekâya sistem notu) ----------
  let bekleyen = [];   // Holo Mod kapalıyken biriken sistem notları; açılınca tek notta söylenir
  function izinIste() { try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => { }); } catch { } }
  function masaustu(baslik, govde) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      if (!document.hidden && acik()) return;   // ekranda görünüyorsa gerek yok
      const o = { body: govde, tag: "nova-" + kat(baslik).slice(0, 30), icon: "/icon-192.png" };
      try { new Notification(baslik, o); } catch { navigator.serviceWorker?.getRegistration?.().then(r => r && r.showNotification(baslik, o)).catch(() => { }); }
    } catch { }
  }
  function bildir({ ses = "bildirim", satir, baslik, govde, not }) {
    guvenli(() => H.ses(ses));
    if (satir) guvenli(() => H.yaz("sistem", satir));
    masaustu(baslik || "NOVA", govde || satir || "");
    if (!not) return;
    if (acik()) guvenli(() => H.sistemNotu(not)); else bekleyen.push({ t: simdi(), not });
  }
  on("ac", () => {
    const b = bekleyen.filter(x => simdi() - x.t < 30 * DK); bekleyen = [];
    if (b.length) setTimeout(() => guvenli(() => H.sistemNotu("Holo Mod kapalıyken şunlar oldu: " + b.map(x => x.not).join(" | ") + " Kullanıcıya kısaca söyle.")), 1500);
  });

  // ================= ZAMANLAYICI =================
  let Z = dizi("zaman", o => yazi(o.id) && sayi(o.bitis) && sayi(o.sure)).map(o => ({ id: o.id, label: typeof o.label === "string" ? o.label.slice(0, 60) : "", bitis: o.bitis, sure: o.sure }));
  const zKaydet = () => dYaz("zaman", Z);
  const zAd = z => z.label ? `«${z.label}»` : "Zamanlayıcı";
  function zKur(dk, sn, label) {
    const ms = ((Number(dk) || 0) * 60 + (Number(sn) || 0)) * 1000;
    if (!sayi(ms) || ms < 1000) throw new Error("Süre en az 1 saniye olmalı.");
    if (ms > 7 * GUN) throw new Error("Zamanlayıcı en fazla 7 gün olabilir; daha uzunu için add_reminder kullan.");
    if (Z.length >= 20) throw new Error("En fazla 20 zamanlayıcı kurulabilir.");
    const z = { id: uid(), label: String(label || "").trim().slice(0, 60), bitis: simdi() + ms, sure: ms };
    Z.push(z); Z.sort((a, b) => a.bitis - b.bitis); zKaydet(); izinIste(); yenile("zamanlayici");
    return `${zAd(z)} kuruldu: ${sureYaz(ms)}, bitiş saati ${saatYaz(z.bitis)}.` + (Z.length > 1 ? ` Çalışan zamanlayıcı sayısı: ${Z.length}.` : "");
  }
  function zIptal(label) {
    if (!Z.length) return "Çalışan zamanlayıcı yok.";
    const k = kat(label);
    if (/^(hepsi|tumu|hepsini|tumunu|all)$/.test(k)) { const n = Z.length; Z = []; zKaydet(); yenile("zamanlayici"); return `${n} zamanlayıcının hepsi iptal edildi.`; }
    let m = k ? eslestir(Z, label, "label") : Z;
    if (!m.length && Z.length === 1) m = Z;   // tek zamanlayıcı varsa adı tutmasa da odur
    if (!m.length) return `"${label}" adlı zamanlayıcı yok. Çalışanlar: ${Z.map(z => zAd(z) + " (" + sureYaz(z.bitis - simdi()) + " kaldı)").join(", ")}.`;
    if (m.length > 1) return `Birden çok zamanlayıcı var, hangisi iptal edilsin? ${m.map((z, i) => `${i + 1}) ${zAd(z)} ${sureYaz(z.bitis - simdi())} kaldı`).join("; ")}. (Hepsi için label="hepsi")`;
    Z = Z.filter(z => z !== m[0]); zKaydet(); yenile("zamanlayici");
    return `${zAd(m[0])} iptal edildi.`;
  }
  function zDurum() {
    const kr = K.bas || K.top ? ` Kronometre: ${sayac(kGecen())}${K.bas ? " (çalışıyor)" : " (durdu)"}.` : "";
    if (!Z.length) return "Çalışan zamanlayıcı yok." + kr;
    return Z.map(z => `${zAd(z)}: ${sureYaz(z.bitis - simdi())} kaldı (bitiş ${saatYaz(z.bitis)})`).join("; ") + "." + kr;
  }
  function zBitti(z) {
    const gec = simdi() - z.bitis, ad = z.label ? `"${z.label}" zamanlayıcısı` : "Zamanlayıcı";
    if (gec > 10 * DK) { guvenli(() => H.yaz("sistem", `⏰ ${ad} (${sureYaz(z.sure)}) sayfa kapalıyken bitti (bitiş saati ${saatYaz(z.bitis)}).`)); return; }
    bildir({ ses: "alarm", satir: `⏰ ${ad} bitti (${sureYaz(z.sure)}).`, baslik: "⏰ Süre doldu", govde: `${ad} bitti.`, not: `${ad} bitti; ${sureYaz(z.sure)} önce kurulmuştu, şu an saat ${saatYaz(simdi())}. Kullanıcıya kısaca haber ver.` });
    emit("zamanlayici-bitti", { label: z.label, sure: z.sure });
  }

  // ================= KRONOMETRE =================
  let K = dAl("krono", {}); K = K && typeof K === "object" ? { bas: sayi(K.bas) ? K.bas : null, top: sayi(K.top) && K.top >= 0 ? K.top : 0 } : { bas: null, top: 0 };
  const kKaydet = () => dYaz("krono", K);
  const kGecen = () => K.top + (K.bas ? Math.max(0, simdi() - K.bas) : 0);
  const kronoYaz = ms => { const s = Math.floor(ms / 1000), d = Math.floor(ms % 1000 / 100), p = v => String(v).padStart(2, "0"); return (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60) + "." + d; };
  function krono(eylem) {
    const e = kat(eylem);
    if (/^(start|basla|baslat|devam)$/.test(e)) { if (K.bas) return `Kronometre zaten çalışıyor: ${sureYaz(kGecen())}.`; K.bas = simdi(); kKaydet(); yenile("zamanlayici"); return K.top ? `Kronometre devam ediyor (${sureYaz(K.top)} birikmişti).` : "Kronometre başladı."; }
    if (/^(stop|dur|durdur)$/.test(e)) { if (!K.bas) return `Kronometre zaten durmuş: ${sureYaz(K.top)}.`; K.top = kGecen(); K.bas = null; kKaydet(); yenile("zamanlayici"); return `Kronometre durdu: ${sureYaz(K.top)} (${kronoYaz(K.top)}).`; }
    if (/^(reset|sifirla)$/.test(e)) { const o = kGecen(); K = { bas: null, top: 0 }; kKaydet(); yenile("zamanlayici"); return `Kronometre sıfırlandı${o ? ` (son değer ${sureYaz(o)})` : ""}.`; }
    return K.bas || K.top ? `Kronometre ${K.bas ? "çalışıyor" : "durmuş"}: ${sureYaz(kGecen())} (${kronoYaz(kGecen())}).` : "Kronometre çalışmıyor (0).";
  }

  // ================= ANIMSATICI =================
  let A = dizi("anim", o => yazi(o.id) && yazi(o.baslik)).map(o => ({ id: o.id, baslik: o.baslik.slice(0, 200), vade: sayi(o.vade) ? o.vade : null, bitti: !!o.bitti, uyarildi: !!o.uyarildi, olustu: sayi(o.olustu) ? o.olustu : simdi(), bittiT: sayi(o.bittiT) ? o.bittiT : null }));
  const aKaydet = () => { if (A.length > 300) { const b = A.filter(a => a.bitti).sort((x, y) => (x.bittiT || 0) - (y.bittiT || 0)); A = A.filter(a => !b.slice(0, A.length - 300).includes(a)); } dYaz("anim", A); };
  const aSirala = l => l.slice().sort((a, b) => (a.vade ?? Infinity) - (b.vade ?? Infinity) || a.olustu - b.olustu);
  const aSatir = a => `${a.baslik}${a.vade ? ` — ${gunAdi(a.vade)} ${saatYaz(a.vade)}${!a.bitti && a.vade < simdi() ? " (vakti geçti)" : ""}` : " — zamansız"}${a.bitti ? " ✓ tamamlandı" : ""}`;
  function aListe(q) {
    const k = kat(q); let l;
    if (!k || /^(bekleyen|hepsi bekleyen|pending)$/.test(k)) l = A.filter(a => !a.bitti);
    else if (/^(hepsi|tumu|all)$/.test(k)) l = A.slice();
    else if (/^(tamamlanan|tamamlananlar|biten|bitenler|done|completed)$/.test(k)) l = A.filter(a => a.bitti);
    else if (/^(bugun|today)$/.test(k)) { const b = bugunBas(); l = A.filter(a => !a.bitti && a.vade && a.vade < b + GUN); }
    else l = eslestir(A, q, "baslik");
    if (!l.length) return k ? `"${q}" ile ilgili anımsatıcı yok.` : "Bekleyen anımsatıcı yok.";
    return `${l.length} anımsatıcı: ` + aSirala(l).slice(0, 25).map(aSatir).join("; ") + ".";
  }
  function aEkle(baslik, due) {
    baslik = String(baslik || "").trim().slice(0, 200); if (!baslik) throw new Error("Anımsatıcının başlığı boş.");
    const z = zamanCoz(due, "09:00"), vade = z ? z.t : null;
    if (vade && vade < simdi() - DK) throw new Error(`Bu zaman geçmişte (${tamTarih(vade)} ${saatYaz(vade)}). Şu anki tarihe göre doğru zamanı hesaplayıp yeniden dene.`);
    const ayni = A.find(a => !a.bitti && kat(a.baslik) === kat(baslik) && a.vade === vade);
    if (ayni) return `Bu anımsatıcı zaten var: ${aSatir(ayni)}.`;
    const a = { id: uid(), baslik, vade, bitti: false, uyarildi: false, olustu: simdi(), bittiT: null };
    A.push(a); aKaydet(); izinIste(); yenile("ajanda");
    return vade ? `Anımsatıcı eklendi: "${baslik}", ${gunAdi(vade)} saat ${saatYaz(vade)}.` : `Anımsatıcı eklendi (zamansız): "${baslik}".`;
  }
  const secenekler = (l, f) => l.map((o, i) => `${i + 1}) ${f(o)}`).join("; ");
  function aBul(baslik, yalnizBekleyen) {
    const havuz = yalnizBekleyen ? A.filter(a => !a.bitti) : A;
    let m = eslestir(havuz.filter(a => !a.bitti), baslik, "baslik"); if (!m.length && !yalnizBekleyen) m = eslestir(havuz, baslik, "baslik");
    return m;
  }
  function aSil(baslik) {
    const m = aBul(baslik, false);
    if (!m.length) return `"${baslik}" adlı anımsatıcı bulunamadı.` + (A.some(a => !a.bitti) ? ` Bekleyenler: ${aSirala(A.filter(a => !a.bitti)).slice(0, 10).map(a => a.baslik).join(", ")}.` : "");
    if (m.length > 1) return `Birden çok eşleşme var, hiçbiri silinmedi. Hangisi? ${secenekler(aSirala(m), aSatir)}. Kullanıcıya sor, sonra tam başlıkla yeniden çağır.`;
    A = A.filter(a => a !== m[0]); aKaydet(); yenile("ajanda");
    return `Anımsatıcı silindi: "${m[0].baslik}".`;
  }
  function aTamamla(baslik) {
    const m = aBul(baslik, true);
    if (!m.length) return `Bekleyen anımsatıcılarda "${baslik}" yok.`;
    if (m.length > 1) return `Birden çok eşleşme var, hiçbiri tamamlanmadı. Hangisi? ${secenekler(aSirala(m), aSatir)}. Kullanıcıya sor.`;
    m[0].bitti = true; m[0].bittiT = simdi(); aKaydet(); yenile("ajanda");
    return `Tamamlandı: "${m[0].baslik}".`;
  }

  // ================= TAKVİM (yerel) =================
  let E = dizi("takvim", o => yazi(o.id) && yazi(o.baslik) && sayi(o.bas)).map(o => ({ id: o.id, baslik: o.baslik.slice(0, 200), bas: o.bas, bit: sayi(o.bit) && o.bit > o.bas ? o.bit : null, yer: typeof o.yer === "string" ? o.yer.slice(0, 200) : "", tumGun: !!o.tumGun, uyari: !!o.uyari }));
  const eKaydet = () => { E.sort((a, b) => a.bas - b.bas); if (E.length > 1000) E = E.slice(-1000); dYaz("takvim", E); };
  const eSon = e => e.bit || (e.tumGun ? e.bas + GUN : e.bas);
  const eSaat = e => e.tumGun ? "tüm gün" : saatYaz(e.bas) + (e.bit ? "–" + saatYaz(e.bit) : "");
  const eSatir = (e, gunlu) => `${gunlu ? gunAdi(e.bas) + " " : ""}${eSaat(e)} · ${e.baslik}${e.yer ? " · " + e.yer : ""}`;
  const eAralik = (b, s) => E.filter(e => e.bas < s && eSon(e) >= b && (eSon(e) > b || e.bas >= b));
  function eListe(q) {
    const k = kat(q || "today"), b = bugunBas();
    let bas, son, ad;
    if (/^(today|bugun)$/.test(k)) { bas = b; son = b + GUN; ad = "Bugün"; }
    else if (/^(tomorrow|yarin)$/.test(k)) { bas = b + GUN; son = b + 2 * GUN; ad = "Yarın"; }
    else if (/^(week|hafta|bu hafta|this week)$/.test(k)) { bas = b; son = b + 7 * GUN; ad = "Önümüzdeki 7 gün"; }
    else if (/^(next|siradaki|sonraki|upcoming)$/.test(k)) {
      const n = E.find(e => e.bas >= simdi()) || E.find(e => eSon(e) > simdi());
      if (!n) return "Takvimde yaklaşan etkinlik yok.";
      return `Sıradaki etkinlik: ${eSatir(n, true)}${n.bas > simdi() ? ` (${sureYaz(n.bas - simdi())} sonra)` : " (şu an sürüyor)"}.`;
    } else {
      const z = zamanCoz(q); bas = gunBas(ymd(z.t)); son = bas + GUN; ad = tarihYaz(bas);
    }
    const l = eAralik(bas, son);
    if (!l.length) return `${ad} takvimde etkinlik yok.`;
    return `${ad} ${l.length} etkinlik: ` + l.map(e => eSatir(e, son - bas > GUN || ad !== "Bugün" && ad !== "Yarın")).join("; ") + ".";
  }
  function eEkle(baslik, startIso, endIso, yer) {
    baslik = String(baslik || "").trim().slice(0, 200); if (!baslik) throw new Error("Etkinliğin başlığı boş.");
    const z = zamanCoz(startIso); if (!z) throw new Error("Başlangıç zamanı (start_iso) gerekli.");
    let bit = null; const zb = zamanCoz(endIso);
    if (zb) { bit = zb.tumGun && z.tumGun ? zb.t + GUN : zb.t; if (bit <= z.t) throw new Error("Bitiş, başlangıçtan sonra olmalı."); }
    const ayni = E.find(e => kat(e.baslik) === kat(baslik) && e.bas === z.t);
    if (ayni) return `Bu etkinlik zaten takvimde: ${eSatir(ayni, true)}.`;
    const e = { id: uid(), baslik, bas: z.t, bit, yer: String(yer || "").trim().slice(0, 200), tumGun: z.tumGun, uyari: z.t - simdi() <= 15 * DK };
    E.push(e); eKaydet(); izinIste(); yenile("ajanda");
    const cakisan = E.filter(x => x !== e && !x.tumGun && !e.tumGun && x.bas < eSon(e) + (e.bit ? 0 : 1) && eSon(x) + (x.bit ? 0 : 1) > e.bas);
    return `Takvime eklendi: ${eSatir(e, true)}.` + (e.bas < simdi() ? " (Not: bu zaman geçmişte.)" : "") + (cakisan.length ? ` Aynı saatte başka etkinlik de var: ${cakisan.map(x => x.baslik).join(", ")}.` : "");
  }
  function eSil(baslik, startIso) {
    let m = eslestir(E, baslik, "baslik");
    if (startIso) { const z = zamanCoz(startIso); m = m.filter(e => z.tumGun ? ymd(e.bas) === ymd(z.t) : Math.abs(e.bas - z.t) < DK); }
    if (!m.length) return `"${baslik}"${startIso ? " (o tarihte)" : ""} adlı etkinlik bulunamadı.`;
    if (m.length > 1) {
      const gel = m.filter(e => eSon(e) >= simdi());
      if (gel.length !== 1 || startIso) return `Birden çok etkinlik eşleşti, hiçbiri silinmedi. Hangisi? ${secenekler(m.slice(0, 10), e => eSatir(e, true))}. Kullanıcıya sor, sonra start_iso ile yeniden çağır.`;
      m = gel;
    }
    E = E.filter(e => e !== m[0]); eKaydet(); yenile("ajanda");
    return `Takvimden silindi: ${eSatir(m[0], true)}.`;
  }
  // .ics (Google/Apple takvime eklemek için)
  const icsZ = t => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const icsT = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  function icsMetin(liste) {
    const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NOVA AI Turkiye//Holo Mod//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    for (const e of liste) {
      s.push("BEGIN:VEVENT", "UID:" + e.id + "@nova-ai-tr", "DTSTAMP:" + icsZ(simdi()));
      if (e.tumGun) { const g = t => ymd(t).replace(/-/g, ""); s.push("DTSTART;VALUE=DATE:" + g(e.bas), "DTEND;VALUE=DATE:" + g(e.bit || e.bas + GUN)); }
      else s.push("DTSTART:" + icsZ(e.bas), "DTEND:" + icsZ(e.bit || e.bas + SA));
      s.push("SUMMARY:" + icsT(e.baslik)); if (e.yer) s.push("LOCATION:" + icsT(e.yer));
      s.push("BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:" + icsT(e.baslik), "END:VALARM", "END:VEVENT");
    }
    s.push("END:VCALENDAR");
    return s.join("\r\n") + "\r\n";
  }
  function icsIndir(liste, ad) {
    if (!liste.length) return;
    try {
      const u = URL.createObjectURL(new Blob([icsMetin(liste)], { type: "text/calendar;charset=utf-8" }));
      const a = document.createElement("a"); a.href = u; a.download = (kat(ad).replace(/ /g, "-").slice(0, 40) || "etkinlik") + ".ics"; a.style.display = "none";
      (H.root || document.body).appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 3000);
    } catch (e) { guvenli(() => H.yaz("sistem", "Takvim dosyası hazırlanamadı.")); }
  }

  // ================= NOTLAR =================
  let N = dizi("notlar", o => yazi(o.id) && yazi(o.metin)).map(o => ({ id: o.id, metin: o.metin.slice(0, 4000), ts: sayi(o.ts) ? o.ts : simdi() }));
  const nKaydet = () => { N.sort((a, b) => a.ts - b.ts); if (N.length > 500) N = N.slice(-500); dYaz("notlar", N); };
  const nSatir = n => `${kisa(n.metin, 160)} (${gunAdi(n.ts)} ${saatYaz(n.ts)})`;
  function nEkle(metin) {
    metin = String(metin || "").trim().slice(0, 4000); if (!metin) throw new Error("Not boş.");
    if (N.some(n => kat(n.metin) === kat(metin))) return "Bu not zaten var.";
    N.push({ id: uid(), metin, ts: simdi() }); nKaydet(); yenile("notlar");
    return `Not alındı: "${kisa(metin, 80)}". Toplam ${N.length} not.`;
  }
  function nListe() {
    if (!N.length) return "Hiç not yok.";
    return `${N.length} not (en yeniler önce): ` + N.slice().reverse().slice(0, 20).map(nSatir).join(" | ") + (N.length > 20 ? " | …" : "");
  }
  function nSil(metin) {
    const m = eslestir(N, metin, "metin");
    if (!m.length) return `"${kisa(metin, 60)}" içeren not bulunamadı.`;
    if (m.length > 1) return `Birden çok not eşleşti, hiçbiri silinmedi. Hangisi? ${secenekler(m.slice(0, 10), nSatir)}.`;
    N = N.filter(n => n !== m[0]); nKaydet(); yenile("notlar");
    return `Not silindi: "${kisa(m[0].metin, 80)}".`;
  }

  // ================= HAFIZA =================
  let M = dizi("hafiza", o => yazi(o.id) && yazi(o.metin)).map(o => ({ id: o.id, metin: o.metin.slice(0, 300), ts: sayi(o.ts) ? o.ts : simdi() }));
  const mKaydet = () => { M.sort((a, b) => a.ts - b.ts); if (M.length > 200) M = M.slice(-200); dYaz("hafiza", M); hafizaCiz(); };
  function mEkle(bilgi) {
    bilgi = String(bilgi || "").trim().slice(0, 300); if (!bilgi) throw new Error("Kaydedilecek bilgi boş.");
    const k = kat(bilgi), es = M.find(m => kat(m.metin) === k || (k.length > 12 && kat(m.metin).includes(k)));
    if (es) { es.ts = simdi(); mKaydet(); return "Bu bilgi zaten hafızada."; }
    const ust = M.find(m => m.metin.length > 12 && k.includes(kat(m.metin)));   // daha ayrıntılı hali gelirse eskisini güncelle
    if (ust) { ust.metin = bilgi; ust.ts = simdi(); mKaydet(); return "Hafızadaki kayıt güncellendi."; }
    M.push({ id: uid(), metin: bilgi, ts: simdi() }); mKaydet();
    return "Hafızaya kaydedildi.";
  }
  function mSil(bilgi) {
    const m = eslestir(M, bilgi, "metin");
    if (!m.length) return "Hafızada böyle bir kayıt yok.";
    if (m.length > 1) return `Birden çok kayıt eşleşti, hiçbiri silinmedi. Hangisi? ${secenekler(m.slice(0, 10), x => x.metin)}.`;
    M = M.filter(x => x !== m[0]); mKaydet();
    return `Hafızadan silindi: "${m[0].metin}".`;
  }

  // ================= SİSTEM BİLGİSİ =================
  let pilB = null;
  const pilHazir = (async () => { try { if (navigator.getBattery) { pilB = await navigator.getBattery(); ["levelchange", "chargingchange"].forEach(e => pilB.addEventListener(e, () => yenile("sistem"))); } } catch { pilB = null; } })();
  const bag = () => navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  function cihaz() {
    const n = navigator, ua = n.userAgent || "", d = n.userAgentData;
    const plat = d?.platform || (/Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac/.test(ua) ? "macOS" : /Win/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "bilinmeyen sistem");
    const tar = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "tarayıcı";
    let yigin = null; try { const pm = performance.memory; if (pm && pm.jsHeapSizeLimit) yigin = { kul: pm.usedJSHeapSize, sin: pm.jsHeapSizeLimit }; } catch { }
    return { cekirdek: n.hardwareConcurrency || null, bellek: n.deviceMemory || null, ekran: `${screen.width}×${screen.height}`, oran: Math.round((window.devicePixelRatio || 1) * 100) / 100, plat, tar, dil: n.language || "", dokunmatik: (n.maxTouchPoints || 0) > 0, mobil: d ? !!d.mobile : /Mobi|Android|iPhone/.test(ua), yigin };
  }
  function pilMetin() {
    if (!pilB) return "Pil bilgisi bu tarayıcıda alınamıyor (Safari ve Firefox Pil API'sini desteklemez).";
    const s = Math.round(pilB.level * 100);
    if (pilB.charging) return `Pil %${s}, şarj oluyor` + (sayi(pilB.chargingTime) && pilB.chargingTime > 0 && pilB.chargingTime < 864e3 ? `, dolmasına yaklaşık ${sureYaz(pilB.chargingTime * 1000)} var.` : ".");
    return `Pil %${s}, şarjda değil` + (sayi(pilB.dischargingTime) && pilB.dischargingTime > 0 && pilB.dischargingTime < 864e3 ? `, yaklaşık ${sureYaz(pilB.dischargingTime * 1000)} yeter.` : ".");
  }
  function agMetin() {
    if (!navigator.onLine) return "Cihaz şu an çevrimdışı görünüyor.";
    const c = bag(); if (!c) return "Çevrimiçi (bağlantı hızı bu tarayıcıda ölçülemiyor).";
    const tip = { wifi: "Wi-Fi", ethernet: "kablolu", cellular: "mobil veri", bluetooth: "Bluetooth" }[c.type] || "";
    return `Çevrimiçi${tip ? ", " + tip : ""}` + (c.effectiveType ? `, bağlantı sınıfı ${c.effectiveType}` : "") + (sayi(c.downlink) ? `, yaklaşık ${c.downlink} Mbps` : "") + (sayi(c.rtt) ? `, gecikme ~${c.rtt} ms` : "") + (c.saveData ? ", veri tasarrufu açık" : "") + ".";
  }
  function cihazMetin() {
    const c = cihaz();
    return `${c.plat}, ${c.tar}${c.mobil ? " (mobil)" : ""}; ` + (c.cekirdek ? `${c.cekirdek} çekirdekli işlemci; ` : "") + (c.bellek ? `en az ${c.bellek} GB bellek (tarayıcı en fazla 8 GB bildirir); ` : "") + `ekran ${c.ekran}, piksel oranı ${c.oran}; ${c.dokunmatik ? "dokunmatik" : "dokunmatik değil"}; dil ${c.dil}.` + (c.yigin ? ` Sayfa belleği ${Math.round(c.yigin.kul / 1048576)} MB kullanımda.` : "");
  }
  async function sysInfo(tur) {
    const k = kat(tur || "all"), t = simdi();
    const saat = `Saat ${saatYaz(t)} (Türkiye saati).`, tarih = `Bugün ${tamTarih(t)}.`;
    if (/^(time|saat)$/.test(k)) return saat;
    if (/^(date|tarih|gun)$/.test(k)) return tarih;
    await pilHazir;
    if (/^(battery|pil|sarj)$/.test(k)) return pilMetin();
    if (/^(network|ag|internet|baglanti|wifi)$/.test(k)) return agMetin();
    if (/^(device|cihaz|sistem|donanim)$/.test(k)) return cihazMetin();
    return [saat, tarih, pilMetin(), agMetin(), cihazMetin()].join(" ");
  }

  // ================= HAVA DURUMU (Open-Meteo) =================
  async function getJSON(url) {
    const ac = new AbortController(), zt = setTimeout(() => ac.abort(), 8000);
    try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
    catch (e) { throw new Error(e && e.name === "AbortError" ? "zaman aşımı (8 sn)" : (e && e.message) || "ağ hatası"); }
    finally { clearTimeout(zt); }
  }
  const WMO = { 0: ["Açık", "☀️", "🌙"], 1: ["Çoğunlukla açık", "🌤️", "🌙"], 2: ["Parçalı bulutlu", "⛅", "☁️"], 3: ["Kapalı", "☁️"], 45: ["Sisli", "🌫️"], 48: ["Kırağılı sis", "🌫️"], 51: ["Hafif çisenti", "🌦️"], 53: ["Çisenti", "🌦️"], 55: ["Yoğun çisenti", "🌧️"], 56: ["Hafif donan çisenti", "🌧️"], 57: ["Donan çisenti", "🌧️"], 61: ["Hafif yağmur", "🌦️"], 63: ["Yağmurlu", "🌧️"], 65: ["Şiddetli yağmur", "🌧️"], 66: ["Hafif donan yağmur", "🌧️"], 67: ["Donan yağmur", "🌧️"], 71: ["Hafif kar", "🌨️"], 73: ["Karlı", "🌨️"], 75: ["Yoğun kar", "❄️"], 77: ["Kar taneleri", "🌨️"], 80: ["Hafif sağanak", "🌦️"], 81: ["Sağanak yağış", "🌧️"], 82: ["Şiddetli sağanak", "⛈️"], 85: ["Hafif kar sağanağı", "🌨️"], 86: ["Yoğun kar sağanağı", "❄️"], 95: ["Gök gürültülü fırtına", "⛈️"], 96: ["Dolu ile fırtına", "⛈️"], 99: ["Şiddetli dolulu fırtına", "⛈️"] };
  const wAd = k => (WMO[k] || ["Bilinmiyor"])[0];
  const wIk = (k, gece) => { const w = WMO[k]; return w ? (gece && w[2]) || w[1] : "🌡️"; };
  const yonAd = d => sayi(d) ? ["kuzey", "kuzeydoğu", "doğu", "güneydoğu", "güney", "güneybatı", "batı", "kuzeybatı"][Math.round(d / 45) % 8] : "";
  const yonKisa = d => sayi(d) ? ["K", "KD", "D", "GD", "G", "GB", "B", "KB"][Math.round(d / 45) % 8] : "";
  const der = x => sayi(x) ? Math.round(x) + "°" : "–";
  function ayEvresi(t) {   // 2000-01-06 18:14 UTC yeni ay; 29.530588853 gün
    const f = ((((t - Date.UTC(2000, 0, 6, 18, 14)) / GUN) % 29.530588853) + 29.530588853) % 29.530588853 / 29.530588853;
    const adlar = [["Yeni ay", "🌑"], ["Büyüyen hilal", "🌒"], ["İlk dördün", "🌓"], ["Büyüyen şişkin ay", "🌔"], ["Dolunay", "🌕"], ["Küçülen şişkin ay", "🌖"], ["Son dördün", "🌗"], ["Küçülen hilal", "🌘"]];
    const [ad, ik] = adlar[Math.round(f * 8) % 8];
    return { ad, ik, aydinlik: Math.round((1 - Math.cos(2 * Math.PI * f)) / 2 * 100) };
  }
  const ISTANBUL = { ad: "İstanbul", alt: "Türkiye", lat: 41.0138, lon: 28.9497 };
  async function yerBul(q) {
    const parca = String(q).split(","), ana = parca[0].trim(), ipucu = kat(parca.slice(1).join(" "));
    if (!ana) throw new Error("Konum adı boş.");
    const u = (ad, tr) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ad)}&count=${tr ? 60 : 10}&language=tr&format=json${tr ? "&countryCode=TR" : ""}`;
    const ara = async ad => { const [a, b] = await Promise.allSettled([getJSON(u(ad, 1)), getJSON(u(ad, 0))]); if (a.status === "rejected" && b.status === "rejected") throw new Error("Konum servisine ulaşılamadı: " + a.reason.message); return [Array.isArray(a.value?.results) ? a.value.results : [], Array.isArray(b.value?.results) ? b.value.results : []]; };
    let [trL, genL] = await ara(ana);
    const sade = kat(ana);
    if (!trL.length && !genL.length && sade !== ana.toLocaleLowerCase("tr")) [trL, genL] = await ara(sade);   // "Kadıköy" bulunmazsa "kadikoy"
    const gor = new Set(), hepsi = [...trL, ...genL].filter(r => r && sayi(r.latitude) && sayi(r.longitude) && !gor.has(r.id) && gor.add(r.id));
    if (!hepsi.length) throw new Error(`"${q}" adlı yer bulunamadı.`);
    // puanlama: ad tam tutuyor mu, ilçe merkezi mi (admin2 = ad; ör. İstanbul › Kadıköy), il/başkent mi, nüfus, Türkiye önce
    const FK = { PPLC: 50, PPLA: 42, PPLA2: 32, PPLA3: 18, PPLA4: 10, PPL: 4, PPLX: -6, ADM1: 30, ADM2: 28 };
    const puan = r => (kat(r.name) === sade ? 100 : kat(r.name).startsWith(sade) ? 40 : 0) + (kat(r.admin2) === sade ? 60 : 0) + (FK[r.feature_code] ?? -20) + Math.log10((r.population || 0) + 1) * 5 + (r.country_code === "TR" ? 25 : 0);
    const alt = r => kat([r.admin1, r.admin2, r.admin3, r.country].filter(Boolean).join(" "));
    let aday = hepsi;
    if (ipucu) { const f = hepsi.filter(x => alt(x).includes(ipucu) || ipucu.split(" ").every(w => alt(x).includes(w))); if (f.length) aday = f; }
    const r = aday.slice().sort((x, y) => puan(y) - puan(x))[0];
    return { ad: r.name, alt: [r.admin2 && r.admin2 !== r.name ? r.admin2 : null, r.admin1 && r.admin1 !== r.name ? r.admin1 : null, r.country_code !== "TR" ? r.country : null].filter(Boolean).join(", "), lat: r.latitude, lon: r.longitude };
  }
  async function cihazKonumu(izinSor) {
    if (!navigator.geolocation) return null;
    let durum = "prompt"; try { durum = (await navigator.permissions.query({ name: "geolocation" })).state; } catch { }
    if (durum === "denied" || (durum !== "granted" && !izinSor)) return null;
    return await new Promise(res => {
      const zt = setTimeout(() => res(null), 8000);
      try { navigator.geolocation.getCurrentPosition(p => { clearTimeout(zt); res({ ad: "Bulunduğun konum", alt: "", lat: p.coords.latitude, lon: p.coords.longitude }); }, () => { clearTimeout(zt); res(null); }, { timeout: 8000, maximumAge: 30 * DK, enableHighAccuracy: false }); }
      catch { clearTimeout(zt); res(null); }
    });
  }
  let havaSon = (() => { const x = dAl("hava", null); return x && typeof x === "object" && sayi(x.ts) && x.yer && sayi(x.yer.lat) && x.v && x.v.current && x.v.daily ? x : null; })();
  let havaYukleniyor = null, havaHata = "";
  async function havaGetir(q, { izinSor = false, zorla = false } = {}) {
    q = String(q || "").trim();
    const anahtar = q ? "q:" + kat(q) : "varsayilan:" + kat(ayarAl("konum", ""));
    if (!zorla && havaSon && havaSon.anahtar === anahtar && simdi() - havaSon.ts < 10 * DK) return havaSon;
    let yer;
    if (q) yer = await yerBul(q);
    else {
      const ay = String(ayarAl("konum", "") || "").trim();
      if (ay) { try { yer = await yerBul(ay); } catch { yer = null; } }
      if (!yer) yer = await cihazKonumu(izinSor);
      if (!yer) yer = ISTANBUL;
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${yer.lat}&longitude=${yer.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max,wind_speed_10m_max&timezone=auto&forecast_days=7`;
    let v; try { v = await getJSON(url); } catch (e) { throw new Error("Hava durumu servisine ulaşılamadı: " + e.message); }
    if (!v || !v.current || !v.daily) throw new Error("Hava durumu verisi eksik geldi.");
    havaSon = { ts: simdi(), anahtar, yer, v }; havaHata = ""; dYaz("hava", havaSon); yenile("hava");
    return havaSon;
  }
  function havaHazirla(h) {   // ham Open-Meteo yanıtı → düz nesne (saatler yerin kendi yerel saatiyle)
    const v = h.v, off = (sayi(v.utc_offset_seconds) ? v.utc_offset_seconds : 0) * 1000, c = v.current || {}, hr = v.hourly || {}, dl = v.daily || {};
    const yt = s => Date.parse(String(s) + "Z") - off;
    const ht = Array.isArray(hr.time) ? hr.time : [], t = simdi();
    let i0 = ht.findIndex(s => yt(s) > t - SA); if (i0 < 0) i0 = 0;
    const saatlik = [];
    for (let i = i0; i < Math.min(ht.length, i0 + 24); i++) saatlik.push({ s: String(ht[i]).slice(11, 16), g: String(ht[i]).slice(0, 10), c: hr.temperature_2m?.[i], k: hr.weather_code?.[i], y: hr.precipitation_probability?.[i], gece: hr.is_day?.[i] === 0 });
    const gunler = (Array.isArray(dl.time) ? dl.time : []).map((g, i) => ({ g, k: dl.weather_code?.[i], mx: dl.temperature_2m_max?.[i], mn: dl.temperature_2m_min?.[i], y: dl.precipitation_probability_max?.[i], mm: dl.precipitation_sum?.[i], dog: String(dl.sunrise?.[i] || "").slice(11, 16), bat: String(dl.sunset?.[i] || "").slice(11, 16), uv: dl.uv_index_max?.[i], r: dl.wind_speed_10m_max?.[i] }));
    const bugun = String(c.time || ht[i0] || "").slice(0, 10);
    return { yer: h.yer, ts: h.ts, c: { s: c.temperature_2m, his: c.apparent_temperature, nem: c.relative_humidity_2m, k: c.weather_code, gece: c.is_day === 0, ruz: c.wind_speed_10m, ham: c.wind_gusts_10m, yon: c.wind_direction_10m, yag: c.precipitation, bas: c.pressure_msl }, saatlik, gunler, bugun, ay: ayEvresi(t) };
  }
  const gunKisa = g => { const t = Date.parse(g + "T12:00:00Z"); return sayi(t) ? new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", weekday: "short" }).format(t) : g; };
  const yerAd = y => y.ad + (y.alt ? ", " + y.alt : "");
  function havaMetin(h) {
    const d = havaHazirla(h), c = d.c, b = d.gunler[0] || {};
    const bugunS = d.saatlik.filter(x => x.g === d.bugun).filter((x, i) => i % 3 === 0).slice(0, 6);
    return `${yerAd(d.yer)}: şu an ${der(c.s)}C, ${wAd(c.k).toLocaleLowerCase("tr")}, hissedilen ${der(c.his)}, nem %${Math.round(c.nem ?? 0)}, rüzgâr ${Math.round(c.ruz ?? 0)} km/sa ${yonAd(c.yon)}${sayi(c.ham) ? ` (hamle ${Math.round(c.ham)})` : ""}. `
      + `Bugün en yüksek ${der(b.mx)}, en düşük ${der(b.mn)}, yağış olasılığı %${Math.round(b.y ?? 0)}; gün doğumu ${b.dog || "–"}, batımı ${b.bat || "–"}. `
      + (bugunS.length ? `Bugün saatlik: ${bugunS.map(x => `${x.s} ${der(x.c)} ${wAd(x.k).toLocaleLowerCase("tr")}${x.y ? ` %${x.y} yağış` : ""}`).join(", ")}. ` : "")
      + `7 gün: ${d.gunler.map(g => `${gunKisa(g.g)} ${der(g.mn)}/${der(g.mx)} ${wAd(g.k).toLocaleLowerCase("tr")}${g.y ? ` %${g.y}` : ""}`).join("; ")}. Ay: ${d.ay.ad}.`;
  }
  function havaPanelYukle() {   // panel için: izin sormadan, arka planda
    if (havaYukleniyor) return;
    const q = havaSon && !String(havaSon.anahtar).startsWith("varsayilan:") && simdi() - havaSon.ts < 2 * SA ? String(havaSon.anahtar).slice(2) : "";
    havaYukleniyor = havaGetir(q, { zorla: true }).catch(e => { havaHata = e.message; yenile("hava"); }).finally(() => { havaYukleniyor = null; });
  }

  // ================= GÜNDEM (yapay zekâya bağlam) =================
  function gundemMetni(azami = 900) {
    const t = simdi(), b = bugunBas(), p = [];
    const bug = eAralik(b, b + GUN), haf = eAralik(b + GUN, b + 7 * GUN);
    if (bug.length) p.push("Bugünkü etkinlikler: " + bug.slice(0, 8).map(e => eSatir(e) + (eSon(e) < t ? " (geçti)" : "")).join("; "));
    if (haf.length) p.push("Bu haftaki etkinlikler: " + haf.slice(0, 8).map(e => eSatir(e, true)).join("; "));
    const bek = aSirala(A.filter(a => !a.bitti));
    if (bek.length) p.push("Bekleyen anımsatıcılar: " + bek.slice(0, 8).map(a => a.baslik + (a.vade ? ` (${gunAdi(a.vade)} ${saatYaz(a.vade)}${a.vade < t ? ", vakti geçti" : ""})` : "")).join("; "));
    if (N.length) p.push("Son notlar: " + N.slice(-4).reverse().map(n => `"${kisa(n.metin, 70)}"`).join("; "));
    if (Z.length) p.push("Çalışan zamanlayıcılar: " + Z.map(z => `${zAd(z)} ${sureYaz(z.bitis - t)} kaldı`).join("; "));
    return kisa(p.join(". "), azami);
  }
  guvenli(() => H.baglam("gundem", () => { const g = gundemMetni(); return g ? "KULLANICININ GÜNDEMİ (bu tarayıcıdaki takvim, anımsatıcı, notlar): " + g + "." : ""; }));
  guvenli(() => H.baglam("hafiza", () => M.length ? "KULLANICI HAKKINDA HATIRLADIKLARIN (save_memory kayıtları; gerektiğinde doğal biçimde kullan, sayıp dökme):\n" + M.slice(-40).map(m => "- " + kisa(m.metin, 200)).join("\n") : ""));

  // ================= ARAÇLAR =================
  const arac = (panelId, spec, fn) => guvenli(() => H.arac(spec, async args => { const r = await fn(args && typeof args === "object" ? args : {}); if (panelId) parla(panelId); return r; }));
  const nesne = (props, req) => ({ type: "object", properties: props, required: req || [] });
  const S = d => ({ type: "string", description: d }), NUM = d => ({ type: "number", description: d });

  arac("zamanlayici", { name: "set_timer", description: "Süre sayan zamanlayıcı kurar (\"10 dakika sonra haber ver\", \"çay için 5 dakika kur\"). Süre bitince alarm çalar ve sana sistem notu gelir. Belirli bir saat/tarih için değil, süre için kullan; belirli zaman için add_reminder. Birden çok zamanlayıcı aynı anda çalışabilir.", parameters: nesne({ minutes: NUM("Dakika (ondalık olabilir)."), seconds: NUM("Ek saniye (isteğe bağlı)."), label: S("Kısa ad, ör. \"çay\" (isteğe bağlı).") }, ["minutes"]) }, a => zKur(a.minutes, a.seconds, a.label));
  arac("zamanlayici", { name: "timer_status", description: "Çalışan zamanlayıcıların ne kadar kaldığını ve kronometrenin durumunu söyler (\"ne kadar kaldı?\").", parameters: nesne({}) }, () => zDurum());
  arac("zamanlayici", { name: "cancel_timer", description: "Zamanlayıcıyı iptal eder. Kullanıcı az önce süreyle bir hatırlatma kurdurduysa \"hatırlatmayı iptal et\" de budur. Birden çok varsa label ver; hepsi için label=\"hepsi\". Birden çok eşleşirse liste döner, kullanıcıya sor.", parameters: nesne({ label: S("Zamanlayıcının adı (isteğe bağlı).") }) }, a => zIptal(a.label));
  arac("zamanlayici", { name: "stopwatch", description: "Kronometre: başlat, durdur, sıfırla ya da durumunu söyle.", parameters: nesne({ action: { type: "string", enum: ["start", "stop", "reset", "status"], description: "start | stop | reset | status" } }, ["action"]) }, a => krono(a.action));
  arac("ajanda", { name: "get_reminders", description: "Anımsatıcıları listeler. query boşsa bekleyenler; \"today\" bugünküler, \"all\" hepsi, \"done\" tamamlananlar ya da başlıkta aranacak bir kelime.", parameters: nesne({ query: S("İsteğe bağlı filtre.") }) }, a => aListe(a.query));
  arac("ajanda", { name: "add_reminder", description: "Belirli bir saat/tarihte hatırlatılacak anımsatıcı ekler (\"yarın 9'da dişçiyi hatırlat\"). Göreli ifadeleri şu anki tarih/saate göre gerçek ISO zamana çevir. Zamanı belli değilse due_iso verme. Vakti gelince alarm çalar.", parameters: nesne({ title: S("Kısa başlık."), due_iso: S("Zaman, ISO biçiminde, Türkiye saati (ör. 2026-12-15T09:00). İsteğe bağlı.") }, ["title"]) }, a => aEkle(a.title, a.due_iso));
  arac("ajanda", { name: "delete_reminder", description: "Anımsatıcıyı siler ya da iptal eder. Birden çok eşleşirse hiçbirini silmez, liste döner: kullanıcıya hangisi olduğunu sor.", parameters: nesne({ title: S("Başlık ya da başlıktan bir parça.") }, ["title"]) }, a => aSil(a.title));
  arac("ajanda", { name: "complete_reminder", description: "Kullanıcı bir işi yaptığını söyleyince (\"faturayı ödedim\", \"hallettim\") ilgili anımsatıcıyı tamamlandı yapar. Birden çok eşleşirse liste döner: kullanıcıya sor.", parameters: nesne({ title: S("Başlık ya da başlıktan bir parça.") }, ["title"]) }, a => aTamamla(a.title));
  arac("ajanda", { name: "get_calendar_events", description: "Takvimi okur (takvim bu tarayıcıda yerel tutulur). query: \"today\" bugün, \"tomorrow\" yarın, \"week\" önümüzdeki 7 gün, \"next\" sıradaki etkinlik ya da ISO tarih (2026-12-20).", parameters: nesne({ query: S("today | tomorrow | week | next | YYYY-MM-DD") }, ["query"]) }, a => eListe(a.query));
  arac("ajanda", { name: "add_calendar_event", description: "Takvime etkinlik ekler (\"yarın 14:00'e dişçi randevusu ekle\"). Göreli zamanı gerçek ISO zamana çevir. Yalnızca tarih verilirse tüm gün etkinliği olur. Etkinlikten 15 dakika önce haber verilir.", parameters: nesne({ title: S("Başlık."), start_iso: S("Başlangıç, ISO, Türkiye saati (ör. 2026-12-15T14:00) ya da tüm gün için 2026-12-15."), end_iso: S("Bitiş (isteğe bağlı)."), location: S("Yer (isteğe bağlı).") }, ["title", "start_iso"]) }, a => eEkle(a.title, a.start_iso, a.end_iso, a.location));
  arac("ajanda", { name: "delete_calendar_event", description: "Takvimden etkinlik siler. Aynı adlı birden çok etkinlik olabilecekse start_iso da ver. Birden çok eşleşirse hiçbirini silmez, liste döner: kullanıcıya sor.", parameters: nesne({ title: S("Başlık ya da parçası."), start_iso: S("Başlangıç zamanı ya da tarihi (isteğe bağlı).") }, ["title"]) }, a => eSil(a.title, a.start_iso));
  arac("notlar", { name: "add_note", description: "\"Not al\", \"not et\" isteklerinde not ekler. Notlar, kullanıcının kendisi hakkındaki kalıcı bilgilerden (save_memory) ayrıdır.", parameters: nesne({ text: S("Notun metni.") }, ["text"]) }, a => nEkle(a.text));
  arac("notlar", { name: "get_notes", description: "Kullanıcının notlarını okur (en yeniler önce).", parameters: nesne({}) }, () => nListe());
  arac("notlar", { name: "delete_note", description: "Bir notu siler; text notun içinden bir parça olabilir. Birden çok eşleşirse liste döner: kullanıcıya sor.", parameters: nesne({ text: S("Notun metni ya da parçası.") }, ["text"]) }, a => nSil(a.text));
  arac(null, { name: "save_memory", description: "Kullanıcı hakkında kalıcı ve önemli bir bilgi duyunca (adı, mesleği, sevdiği şeyler, ailesi, hedefleri) sessizce kaydeder. Kısa, üçüncü şahıs cümle yaz (ör. \"Kullanıcının adı Ayşe.\"). Geçici şeyleri kaydetme.", parameters: nesne({ fact: S("Kaydedilecek bilgi, tek kısa cümle.") }, ["fact"]) }, a => mEkle(a.fact));
  arac(null, { name: "delete_memory", description: "Kullanıcı bir kaydın artık doğru olmadığını ya da unutulmasını istediğini söyleyince hafızadan siler.", parameters: nesne({ fact: S("Silinecek kayıt ya da ondan bir parça.") }, ["fact"]) }, a => mSil(a.fact));
  arac("sistem", { name: "sys_info", description: "Cihaz bilgisi: saat (time), tarih (date), pil (battery), ağ bağlantısı (network), cihaz donanımı (device) ya da hepsi (all). \"Pil durumu?\" → battery, \"Saat kaç?\" → time.", parameters: nesne({ kind: { type: "string", enum: ["time", "date", "battery", "network", "device", "all"], description: "İstenen bilgi." } }, ["kind"]) }, a => { if (/^(time|saat|date|tarih)$/.test(kat(a.kind))) parla("saat"); return sysInfo(a.kind); });
  arac("hava", { name: "get_weather", description: "Hava durumu: şu an, bugün saatlik ve 7 günlük tahmin. location verilmezse kullanıcının ayarladığı konum ya da cihaz konumu kullanılır. Türkiye ilçelerini de bulur (ör. \"Kadıköy\", \"Bodrum, Muğla\"). Sonucu kısaca, sesli konuşur gibi aktar.", parameters: nesne({ location: S("Şehir/ilçe adı (isteğe bağlı), gerekirse \"ilçe, il\".") }) }, async a => havaMetin(await havaGetir(a.location, { izinSor: true })));

  // ================= STİL =================
  guvenli(() => H.css(`
.ha-mu{color:var(--hdim,#8ea3c4)}
.ha-b{font:inherit;font-size:12px;font-weight:700;letter-spacing:.4px;border:1px solid rgba(var(--hrgb,67,217,255),.4);background:rgba(var(--hrgb,67,217,255),.08);color:var(--hink,#e9f1ff);border-radius:999px;padding:5px 11px;cursor:pointer;min-height:30px;white-space:nowrap}
.ha-b:hover,.ha-b:focus-visible{border-color:var(--hc,#43d9ff);box-shadow:0 0 10px rgba(var(--hrgb,67,217,255),.35);outline:0}
.ha-b.ha-tehlike{border-color:#ff7a8a;color:#ffc2ca;background:#ff7a8a1f}
.ha-ib{width:28px;height:28px;padding:0;min-height:0;display:inline-grid;place-items:center;font-size:13px;flex:none}
.ha-sat{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed rgba(var(--hrgb,67,217,255),.18)}.ha-sat:last-child{border-bottom:0}
.ha-sat .ha-tx{flex:1;min-width:0;overflow-wrap:anywhere}.ha-sat .ha-zm{font-variant-numeric:tabular-nums;color:var(--hc,#43d9ff);font-weight:700;flex:none}
.ha-sat.gecti{opacity:.55}.ha-sat.gecikti .ha-zm{color:#ffb35c}
.ha-bas{font:700 11px Sora,sans-serif;letter-spacing:1.6px;color:var(--hc,#43d9ff);margin:10px 0 4px;opacity:.9;text-transform:uppercase}.ha-bas:first-child{margin-top:0}
.ha-bos{color:var(--hdim,#8ea3c4);font-size:13px;padding:4px 0}
.ha-msj{font-size:13px;color:var(--hdim,#8ea3c4);min-height:1.3em;margin:6px 0}
.ha-saat svg{display:block;width:150px;height:150px;margin:0 auto}
.ha-buyuk .ha-saat svg{width:min(70vw,340px);height:min(70vw,340px)}
.ha-hz{fill:none;stroke:rgba(var(--hrgb,67,217,255),.13);stroke-width:4}
.ha-hd{fill:none;stroke:var(--hc,#43d9ff);stroke-width:4;stroke-linecap:round;filter:drop-shadow(0 0 3px var(--hc,#43d9ff))}
.ha-ck{stroke:rgba(var(--hrgb,67,217,255),.4);stroke-width:.8}.ha-ck.u{stroke:var(--hink,#e9f1ff);stroke-width:1.6}
.ha-ak,.ha-yk{stroke:var(--hink,#e9f1ff);stroke-linecap:round}.ha-sn{stroke:var(--hc,#43d9ff);stroke-linecap:round}.ha-mz{fill:var(--hc,#43d9ff)}
.ha-dij{text-align:center;font:700 26px Sora,sans-serif;letter-spacing:1px;font-variant-numeric:tabular-nums;margin-top:4px;color:var(--hink,#e9f1ff);text-shadow:0 0 12px rgba(var(--hrgb,67,217,255),.5)}
.ha-dij small{font-size:.55em;color:var(--hdim,#8ea3c4);margin-left:2px}
.ha-tar{text-align:center;color:var(--hdim,#8ea3c4);font-size:13px}
.ha-gsler{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}
.ha-gs{position:relative}.ha-gs svg{width:100%;max-width:84px;display:block;margin:0 auto}
.ha-gs b{position:absolute;left:0;right:0;top:34%;font:700 14px Sora,sans-serif;font-variant-numeric:tabular-nums}
.ha-gs small{display:block;margin-top:-6px;font-size:10.5px;letter-spacing:1.4px;color:var(--hdim,#8ea3c4)}
.ha-gz{fill:none;stroke:rgba(var(--hrgb,67,217,255),.13);stroke-width:5;stroke-linecap:round}
.ha-gd{fill:none;stroke:var(--hc,#43d9ff);stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 3px var(--hc,#43d9ff));transition:stroke-dasharray .6s}
.ha-gd.dus{stroke:#ff7a8a;filter:none}
.ha-alt{font-size:12px;color:var(--hdim,#8ea3c4);text-align:center;margin-top:6px}
.ha-sahne{perspective:700px;padding:2px 0 8px}
.ha-lev{transform:rotateX(18deg);transform-origin:50% 100%;background:linear-gradient(160deg,rgba(var(--hrgb,67,217,255),.24),rgba(var(--hrgb,67,217,255),.04) 70%);border:1px solid rgba(var(--hrgb,67,217,255),.45);border-radius:14px;padding:12px 14px;box-shadow:0 16px 28px -14px rgba(var(--hrgb,67,217,255),.6),inset 0 0 22px rgba(var(--hrgb,67,217,255),.1);transition:transform .5s}
.ha-lev:hover{transform:rotateX(6deg)}
.ha-lev .ust{display:flex;align-items:center;gap:10px}.ha-lev .ik{font-size:40px;line-height:1;filter:drop-shadow(0 0 8px rgba(var(--hrgb,67,217,255),.6))}
.ha-lev .ds{font:700 38px/1 Sora,sans-serif;color:var(--hink,#e9f1ff);text-shadow:0 0 14px rgba(var(--hrgb,67,217,255),.6)}
.ha-lev .yer{font-size:12px;letter-spacing:1.2px;color:var(--hc,#43d9ff);text-transform:uppercase;overflow-wrap:anywhere}
.ha-mini{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:10px;text-align:center;font-size:12px}.ha-mini i{display:block;font-style:normal;font-size:17px}
.ha-shr{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 10px;scrollbar-width:thin}
.ha-shr>div{flex:none;width:58px;text-align:center;border:1px solid rgba(var(--hrgb,67,217,255),.2);border-radius:12px;padding:6px 2px;background:rgba(var(--hrgb,67,217,255),.05);font-size:12.5px}
.ha-shr i{display:block;font-style:normal;font-size:20px;margin:2px 0}.ha-shr .y{color:#7fc4ff;font-size:11px}
.ha-gun{display:grid;grid-template-columns:46px 28px 1fr 40px minmax(60px,2fr) 40px;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed rgba(var(--hrgb,67,217,255),.15);font-size:14px}
.ha-gun .bar{height:6px;border-radius:6px;background:rgba(var(--hrgb,67,217,255),.12);position:relative}.ha-gun .bar i{position:absolute;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#7fc4ff,var(--hc,#43d9ff),#ffd27a)}
.ha-det{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:12px}
.ha-det>div{border:1px solid rgba(var(--hrgb,67,217,255),.22);border-radius:12px;padding:8px 10px;background:rgba(var(--hrgb,67,217,255),.05)}
.ha-det small{display:block;font-size:10.5px;letter-spacing:1.4px;color:var(--hdim,#8ea3c4)}.ha-det b{font:700 18px Sora,sans-serif}
.ha-ok{display:inline-block;transition:transform .4s}
.ha-zh{display:flex;align-items:center;gap:12px}.ha-zh svg{width:96px;height:96px;flex:none}
.ha-zh .sy{font:700 24px Sora,sans-serif;font-variant-numeric:tabular-nums;color:var(--hink,#e9f1ff)}
.ha-buyuk .ha-zh svg{width:min(48vw,200px);height:min(48vw,200px)}.ha-buyuk .ha-zh .sy{font-size:40px}
.ha-kr{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ha-kr .sy{font:700 18px Sora,sans-serif;font-variant-numeric:tabular-nums;flex:1;min-width:90px}
.ha-form{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}
.ha-form input,.ha-form select,.ha-form textarea,.ha-ed{font:inherit;font-size:14px;background:rgba(0,0,0,.35);border:1px solid rgba(var(--hrgb,67,217,255),.3);color:var(--hink,#e9f1ff);border-radius:10px;padding:7px 10px;min-height:34px;box-sizing:border-box;user-select:text;color-scheme:dark}
.ha-form input:focus,.ha-form select:focus,.ha-form textarea:focus,.ha-ed:focus{outline:0;border-color:var(--hc,#43d9ff)}
.ha-form .gen{flex:1 1 180px;min-width:0}.ha-form textarea{width:100%;resize:vertical;min-height:70px}
.ha-not{cursor:text;white-space:pre-wrap}.ha-not:hover{color:var(--hc,#43d9ff)}
.ha-ed{width:100%;min-height:70px;resize:vertical}
.ha-hf{max-height:50vh;overflow:auto;margin:6px 0}
.ha-dg{display:flex;flex-wrap:wrap;gap:6px}
@media(max-width:600px){.ha-gun{grid-template-columns:38px 24px 1fr 34px 50px 34px;gap:5px;font-size:13px}.ha-lev .ds{font-size:32px}.ha-form input,.ha-form select{flex:1 1 40%}}
`));

  // ================= PANELLER =================
  const P = {};
  let buyukAcik = null;   // {id, govde, guncelle}
  function parla(id) { guvenli(() => P[id] && P[id].parla()); }
  function yenile(...idler) {
    for (const id of idler) guvenli(() => P[id] && P[id].yenile());
    if (buyukAcik && idler.includes(buyukAcik.id)) { if (buyukAcik.govde.isConnected) guvenli(buyukAcik.guncelle); else buyukAcik = null; }
    emit("araclar-degisti", { tur: idler.join(",") });
  }
  const gorunur = el => el && el.isConnected && el.offsetParent !== null;
  function canli(govde, fn, ms) {   // büyük görünümde canlı bölüm; görünüm kapanınca durur
    const tok = uid(); govde.dataset.haCanli = tok;
    const i = setInterval(() => { if (govde.dataset.haCanli !== tok || !gorunur(govde)) { clearInterval(i); return; } guvenli(fn); }, ms);
  }
  function onayli(btn, fn) {   // iki adımlı onay: ilk basışta "EMİN MİSİN?"
    if (btn.dataset.onay) { delete btn.dataset.onay; fn(); return; }
    const eski = btn.textContent; btn.dataset.onay = "1"; btn.textContent = "EMİN MİSİN? TEKRAR BAS"; btn.classList.add("ha-tehlike");
    setTimeout(() => { if (btn.isConnected && btn.dataset.onay) { delete btn.dataset.onay; btn.textContent = eski; btn.classList.remove("ha-tehlike"); } }, 4000);
  }
  const dg = (eylem, id, ic, baslik, sinif = "ha-b ha-ib") => `<button type="button" class="${sinif}" data-ha="${eylem}" data-id="${esc(id)}" title="${esc(baslik)}" aria-label="${esc(baslik)}">${ic}</button>`;
  function delege(el) {   // panel/büyük görünüm içindeki düğmeler; tıklama paneli açmasın diye yayılmayı durdurur
    el.onclick = e => {
      const b = e.target.closest("[data-ha]"); if (!b || !el.contains(b)) return;
      e.stopPropagation(); e.preventDefault(); guvenli(eylem, b.dataset.ha, b.dataset.id || "", b, el);
    };
  }
  let notDuz = null;   // düzenlenen notun id'si
  function eylem(ad, id, b, kap) {
    const msj = t => { const m = kap.querySelector(".ha-msj"); if (m) m.textContent = t; };
    switch (ad) {
      case "z-iptal": Z = Z.filter(z => z.id !== id); zKaydet(); yenile("zamanlayici"); break;
      case "z-hizli": msj(zKur(Number(id), 0, "")); break;
      case "k-bas": krono(K.bas ? "stop" : "start"); break;
      case "k-sifir": krono("reset"); break;
      case "a-tamam": { const a = A.find(x => x.id === id); if (a) { a.bitti = true; a.bittiT = simdi(); aKaydet(); guvenli(() => H.ses("onay")); yenile("ajanda"); } break; }
      case "a-geri": { const a = A.find(x => x.id === id); if (a) { a.bitti = false; a.bittiT = null; aKaydet(); yenile("ajanda"); } break; }
      case "a-sil": A = A.filter(x => x.id !== id); aKaydet(); yenile("ajanda"); break;
      case "e-sil": E = E.filter(x => x.id !== id); eKaydet(); yenile("ajanda"); break;
      case "e-ics": { const e = E.find(x => x.id === id); if (e) icsIndir([e], e.baslik); break; }
      case "e-ics-hepsi": icsIndir(E.filter(e => eSon(e) >= bugunBas()), "nova-takvim"); break;
      case "n-sil": N = N.filter(x => x.id !== id); nKaydet(); yenile("notlar"); break;
      case "n-duz": notDuz = id; yenile("notlar"); setTimeout(() => { const t = kap.querySelector(".ha-ed"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 0); break;
      case "n-kaydet": { const n = N.find(x => x.id === id), t = kap.querySelector(".ha-ed"); if (n && t) { const v = t.value.trim(); if (v) { n.metin = v.slice(0, 4000); } else N = N.filter(x => x !== n); nKaydet(); } notDuz = null; yenile("notlar"); break; }
      case "n-vazgec": notDuz = null; yenile("notlar"); break;
      case "n-hepsi": onayli(b, () => { N = []; nKaydet(); notDuz = null; yenile("notlar"); }); break;
      case "m-sil": M = M.filter(x => x.id !== id); mKaydet(); break;
      case "m-hepsi": onayli(b, () => { M = []; mKaydet(); }); break;
      case "h-yenile": havaSon = havaSon && { ...havaSon, ts: 0 }; havaPanelYukle(); msj("Yenileniyor…"); break;
    }
  }

  // --- SAAT ---
  const TIK = Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, u = i % 5 === 0, r1 = u ? 43 : 46.5, r2 = 49.5, f = v => v.toFixed(2); return `<line class="ha-ck${u ? " u" : ""}" x1="${f(60 + r1 * Math.sin(a))}" y1="${f(60 - r1 * Math.cos(a))}" x2="${f(60 + r2 * Math.sin(a))}" y2="${f(60 - r2 * Math.cos(a))}"/>`; }).join("");
  function saatSvg(t) {
    const d = new Date(t + OFS), h = d.getUTCHours(), m = d.getUTCMinutes(), s = d.getUTCSeconds(), gun = (h * 3600 + m * 60 + s) / 86400;
    const el = (der, r, c, w) => { const a = der * Math.PI / 180; return `<line class="${c}" x1="60" y1="60" x2="${(60 + r * Math.sin(a)).toFixed(2)}" y2="${(60 - r * Math.cos(a)).toFixed(2)}" stroke-width="${w}"/>`; };
    return `<svg viewBox="0 0 120 120" role="img" aria-label="Saat ${saatYaz(t)}, günün yüzde ${Math.round(gun * 100)}'i geçti"><circle class="ha-hz" cx="60" cy="60" r="56"/><circle class="ha-hd" cx="60" cy="60" r="56" pathLength="100" stroke-dasharray="${(gun * 100).toFixed(2)} 100" transform="rotate(-90 60 60)"/>${TIK}${el((h % 12 + m / 60) * 30, 26, "ha-ak", 3.4)}${el((m + s / 60) * 6, 38, "ha-yk", 2.2)}${el(s * 6, 45, "ha-sn", 1)}<circle class="ha-mz" cx="60" cy="60" r="2.6"/></svg>`;
  }
  const dijital = t => { const p = fmt(t, { hour: "2-digit", minute: "2-digit", second: "2-digit" }).split(":"); return `${p[0]}:${p[1]}<small>${p[2] || ""}</small>`; };
  function saatCiz(bd) { const t = simdi(); bd.innerHTML = `<div class="ha-saat">${saatSvg(t)}<div class="ha-dij">${dijital(t)}</div><div class="ha-tar">${esc(tamTarih(t))}</div></div>`; }
  function saatBuyuk(g) {
    const ciz = () => {
      const t = simdi(), d = new Date(t + OFS), yb = Date.UTC(d.getUTCFullYear(), 0, 1), yg = Math.floor((d - yb) / GUN) + 1, gunO = ((t + OFS) % GUN) / GUN;
      const pz = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); pz.setUTCDate(pz.getUTCDate() + 4 - (pz.getUTCDay() || 7)); const hf = Math.ceil(((pz - Date.UTC(pz.getUTCFullYear(), 0, 1)) / GUN + 1) / 7);
      g.innerHTML = `<div class="ha-buyuk"><div class="ha-saat">${saatSvg(t)}<div class="ha-dij" style="font-size:44px">${dijital(t)}</div><div class="ha-tar" style="font-size:16px">${esc(tamTarih(t))}</div></div>
        <div class="ha-det"><div><small>GÜNÜN</small><b>%${Math.round(gunO * 100)}</b> geçti</div><div><small>YILIN</small><b>${yg}.</b> günü</div><div><small>HAFTA</small><b>${hf}.</b> hafta</div><div><small>SAAT DİLİMİ</small><b>TSİ</b> UTC+3</div></div></div>`;
    };
    ciz(); canli(g, ciz, 1000);
  }

  // --- SİSTEM ---
  function gosterge(v, deger, etiket, dusuk) {
    const y = v == null || !sayi(v) ? 0 : Math.max(0, Math.min(1, v));
    return `<div class="ha-gs"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="ha-gz" cx="30" cy="30" r="24" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 30 30)"/><circle class="ha-gd${dusuk ? " dus" : ""}" cx="30" cy="30" r="24" pathLength="100" stroke-dasharray="${(y * 75).toFixed(1)} 100" transform="rotate(135 30 30)"/></svg><b>${esc(deger)}</b><small>${esc(etiket)}</small></div>`;
  }
  function sistemDegerleri() {
    const c = cihaz(), b = bag(), on = navigator.onLine;
    const pil = pilB ? { v: pilB.level, d: Math.round(pilB.level * 100) + "%" + (pilB.charging ? "⚡" : ""), dus: !pilB.charging && pilB.level < .2 } : { v: null, d: "—" };
    const agV = !on ? 0 : b && sayi(b.downlink) ? Math.min(1, b.downlink / 10) : b && b.effectiveType ? ({ "slow-2g": .1, "2g": .25, "3g": .55, "4g": .9 }[b.effectiveType] ?? .8) : 1;
    const ag = { v: agV, d: !on ? "YOK" : b && sayi(b.downlink) ? b.downlink + "M" : (b?.effectiveType || "AÇIK").toUpperCase(), dus: !on };
    const bel = c.yigin ? { v: c.yigin.kul / c.yigin.sin, d: Math.round(c.yigin.kul / 1048576) + "MB", e: "BELLEK" } : { v: c.bellek ? c.bellek / 8 : null, d: c.bellek ? c.bellek + "GB" : (c.cekirdek || "—") + "Ç", e: c.bellek ? "BELLEK" : "ÇEKİRDEK" };
    return { c, pil, ag, bel };
  }
  function sistemCiz(bd) {
    const { c, pil, ag, bel } = sistemDegerleri();
    bd.innerHTML = `<div class="ha-gsler">${gosterge(pil.v, pil.d, "PİL", pil.dus)}${gosterge(ag.v, ag.d, "AĞ", ag.dus)}${gosterge(bel.v, bel.d, bel.e)}</div><div class="ha-alt">${esc([c.cekirdek && c.cekirdek + " çekirdek", c.bellek && "≥" + c.bellek + " GB", c.ekran, c.plat].filter(Boolean).join(" · "))}</div>`;
  }
  function sistemBuyuk(g) {
    const ciz = () => { const { c } = sistemDegerleri(); g.innerHTML = `<div class="ha-buyuk"><div style="max-width:420px;margin:0 auto"></div><div class="ha-det"><div><small>SAAT</small><b>${esc(saatYaz(simdi()))}</b></div><div><small>PİL</small>${esc(pilMetin())}</div><div><small>AĞ</small>${esc(agMetin())}</div><div><small>İŞLEMCİ</small><b>${esc(c.cekirdek || "?")}</b> çekirdek</div><div><small>BELLEK</small><b>${c.bellek ? "≥" + c.bellek + " GB" : "?"}</b>${c.yigin ? `<br>sayfa ${Math.round(c.yigin.kul / 1048576)} / ${Math.round(c.yigin.sin / 1048576)} MB` : ""}</div><div><small>EKRAN</small><b>${esc(c.ekran)}</b> ×${c.oran}</div><div><small>SİSTEM</small><b>${esc(c.plat)}</b><br>${esc(c.tar)}${c.mobil ? " · mobil" : ""}</div><div><small>DİL</small><b>${esc(c.dil)}</b>${c.dokunmatik ? "<br>dokunmatik" : ""}</div></div></div>`; const ust = g.querySelector(".ha-buyuk>div"); if (ust) sistemCiz(ust); };
    ciz(); canli(g, ciz, 3000);
  }
  addEventListener("online", () => yenile("sistem")); addEventListener("offline", () => yenile("sistem"));

  // --- HAVA ---
  function havaCiz(bd) {
    if (!havaSon) { bd.innerHTML = `<div class="ha-bos">${havaHata ? "⚠️ " + esc(havaHata) : "Hava durumu yükleniyor…"}</div>`; havaPanelYukle(); return; }
    if (simdi() - havaSon.ts > 30 * DK) havaPanelYukle();
    const d = havaHazirla(havaSon), c = d.c, b = d.gunler[0] || {}, sl = d.saatlik.filter((x, i) => i > 0 && i % 3 === 0).slice(0, 4);
    bd.innerHTML = `<div class="ha-sahne"><div class="ha-lev"><div class="yer">${esc(yerAd(d.yer))}</div><div class="ust"><span class="ik">${wIk(c.k, c.gece)}</span><span class="ds">${der(c.s)}</span><span><b>${esc(wAd(c.k))}</b><br><span class="ha-mu">↑${der(b.mx)} ↓${der(b.mn)} · his ${der(c.his)}</span></span></div>
      <div class="ha-mini">${sl.map(x => `<div><span class="ha-mu">${esc(x.s)}</span><i>${wIk(x.k, x.gece)}</i>${der(x.c)}</div>`).join("")}</div></div></div>`;
  }
  function havaBuyuk(g) {
    const ciz = () => {
      if (!havaSon) { g.innerHTML = `<div class="ha-bos">${havaHata ? "⚠️ " + esc(havaHata) : "Hava durumu yükleniyor…"}</div><button type="button" class="ha-b" data-ha="h-yenile">YENİLE</button><div class="ha-msj"></div>`; return; }
      const d = havaHazirla(havaSon), c = d.c, b = d.gunler[0] || {};
      const mn = Math.min(...d.gunler.map(x => x.mn).filter(sayi)), mx = Math.max(...d.gunler.map(x => x.mx).filter(sayi)), ar = Math.max(1, mx - mn);
      g.innerHTML = `<div class="ha-buyuk"><div class="ha-sahne"><div class="ha-lev"><div class="yer">${esc(yerAd(d.yer))} · ${esc(saatYaz(d.ts))} itibarıyla</div><div class="ust"><span class="ik" style="font-size:56px">${wIk(c.k, c.gece)}</span><span class="ds" style="font-size:56px">${der(c.s)}</span><span><b style="font-size:18px">${esc(wAd(c.k))}</b><br><span class="ha-mu">En yüksek ${der(b.mx)} · en düşük ${der(b.mn)} · hissedilen ${der(c.his)}</span></span></div></div></div>
        <div class="ha-bas">24 SAAT</div><div class="ha-shr">${d.saatlik.map((x, i) => `<div><span class="ha-mu">${i ? esc(x.s) : "Şimdi"}</span><i>${wIk(x.k, x.gece)}</i><b>${der(x.c)}</b><div class="y">${x.y ? "💧" + x.y + "%" : "&nbsp;"}</div></div>`).join("")}</div>
        <div class="ha-bas">7 GÜN</div>${d.gunler.map((x, i) => `<div class="ha-gun"><b>${i ? esc(gunKisa(x.g)) : "Bugün"}</b><span>${wIk(x.k)}</span><span class="ha-mu" style="font-size:12px">${x.y ? "💧" + x.y + "%" : ""}</span><span class="ha-mu" style="text-align:right">${der(x.mn)}</span><span class="bar"><i style="left:${sayi(x.mn) ? ((x.mn - mn) / ar * 100).toFixed(1) : 0}%;right:${sayi(x.mx) ? ((mx - x.mx) / ar * 100).toFixed(1) : 0}%"></i></span><b>${der(x.mx)}</b></div>`).join("")}
        <div class="ha-det"><div><small>RÜZGÂR</small><b>${Math.round(c.ruz ?? 0)}</b> km/sa <span class="ha-ok" style="transform:rotate(${(c.yon || 0) + 180}deg)">↑</span> ${esc(yonKisa(c.yon))}${sayi(c.ham) ? `<br><span class="ha-mu">hamle ${Math.round(c.ham)}</span>` : ""}</div><div><small>NEM</small><b>%${Math.round(c.nem ?? 0)}</b></div><div><small>YAĞIŞ</small><b>${sayi(b.mm) ? b.mm.toFixed(1) : "0"}</b> mm bugün</div><div><small>BASINÇ</small><b>${sayi(c.bas) ? Math.round(c.bas) : "–"}</b> hPa</div><div><small>GÜN DOĞUMU</small><b>🌅 ${esc(b.dog || "–")}</b></div><div><small>GÜN BATIMI</small><b>🌇 ${esc(b.bat || "–")}</b></div><div><small>UV</small><b>${sayi(b.uv) ? b.uv.toFixed(1) : "–"}</b></div><div><small>AY</small><b>${d.ay.ik}</b> ${esc(d.ay.ad)}<br><span class="ha-mu">%${d.ay.aydinlik} aydınlık</span></div></div>
        <div class="ha-form" style="margin-top:12px"><button type="button" class="ha-b" data-ha="h-yenile">↻ YENİLE</button><span class="ha-msj"></span><span class="ha-mu" style="font-size:12px">Kaynak: Open-Meteo · konum Ayarlar › GENEL › KONUM</span></div></div>`;
    };
    ciz(); delege(g); return ciz;
  }

  // --- AJANDA ---
  function ajandaSatirlar(gunSayi, buyuk) {
    const b = bugunBas(), t = simdi(), ev = eAralik(b, b + gunSayi * GUN), bek = aSirala(A.filter(a => !a.bitti));
    const aGor = buyuk ? bek : bek.filter(a => !a.vade || a.vade < b + GUN);
    let h = `<div class="ha-bas">${gunSayi > 1 ? "BU HAFTA" : "BUGÜN"} · ${ev.length} ETKİNLİK</div>`;
    h += ev.length ? ev.map(e => `<div class="ha-sat${eSon(e) < t ? " gecti" : ""}"><span class="ha-zm">${esc(gunSayi > 1 ? (gunAdi(e.bas) === "Bugün" ? "" : fmt(e.bas, { weekday: "short", day: "numeric" }) + " ") + eSaat(e) : eSaat(e))}</span><span class="ha-tx">${esc(e.baslik)}${e.yer ? `<br><span class="ha-mu">📍 ${esc(e.yer)}</span>` : ""}</span>${dg("e-ics", e.id, "⤓", "Takvime eklemek için .ics indir")}${dg("e-sil", e.id, "×", "Etkinliği sil")}</div>`).join("") : `<div class="ha-bos">${gunSayi > 1 ? "Bu hafta etkinlik yok." : "Bugün etkinlik yok."}</div>`;
    h += `<div class="ha-bas">ANIMSATICILAR · ${bek.length}</div>`;
    h += aGor.length ? aGor.slice(0, buyuk ? 50 : 6).map(a => `<div class="ha-sat${a.vade && a.vade < t ? " gecikti" : ""}"><span class="ha-zm">${a.vade ? esc((gunAdi(a.vade) === "Bugün" ? "" : gunAdi(a.vade) + " ") + saatYaz(a.vade)) : "—"}</span><span class="ha-tx">${esc(a.baslik)}</span>${dg("a-tamam", a.id, "✓", "Tamamlandı")}${dg("a-sil", a.id, "×", "Anımsatıcıyı sil")}</div>`).join("") + (!buyuk && aGor.length > 6 ? `<div class="ha-bos">+${aGor.length - 6} daha</div>` : "") : `<div class="ha-bos">Bekleyen anımsatıcı yok.</div>`;
    if (buyuk) {
      const bit = A.filter(a => a.bitti).sort((x, y) => (y.bittiT || 0) - (x.bittiT || 0)).slice(0, 10);
      if (bit.length) h += `<div class="ha-bas">TAMAMLANANLAR</div>` + bit.map(a => `<div class="ha-sat gecti"><span class="ha-zm">✓</span><span class="ha-tx">${esc(a.baslik)}</span>${dg("a-geri", a.id, "↺", "Geri al")}${dg("a-sil", a.id, "×", "Sil")}</div>`).join("");
    }
    return h;
  }
  function ajandaCiz(bd) { bd.innerHTML = ajandaSatirlar(1, false); delege(bd); }
  function ajandaBuyuk(g) {
    const bugun = ymd(simdi());
    g.innerHTML = `<div class="ha-buyuk"><form class="ha-form" data-f="ekle"><select name="tur" aria-label="Tür"><option value="e">Etkinlik</option><option value="a">Anımsatıcı</option></select><input class="gen" name="baslik" placeholder="Başlık" maxlength="200" required aria-label="Başlık"><input name="tarih" type="date" value="${bugun}" aria-label="Tarih"><input name="saat" type="time" aria-label="Saat"><input name="bitis" type="time" aria-label="Bitiş saati" title="Bitiş (etkinlik)"><input class="gen" name="yer" placeholder="Yer (isteğe bağlı)" maxlength="200" aria-label="Yer"><button class="ha-b" type="submit">EKLE</button></form><div class="ha-msj"></div><div class="ha-liste"></div><div class="ha-form"><button type="button" class="ha-b" data-ha="e-ics-hepsi">⤓ TÜM YAKLAŞAN ETKİNLİKLER (.ics)</button><span class="ha-mu" style="font-size:12px">Takvim bu tarayıcıda saklanır; .ics dosyasını Google/Apple Takvim'e içe aktarabilirsin.</span></div></div>`;
    const f = g.querySelector("form"), liste = g.querySelector(".ha-liste"), msj = g.querySelector(".ha-msj");
    const guncelle = () => { liste.innerHTML = ajandaSatirlar(7, true); };
    f.querySelector("[name=tur]").onchange = e => { f.querySelector("[name=bitis]").hidden = f.querySelector("[name=yer]").hidden = e.target.value === "a"; };
    f.onsubmit = e => {
      e.preventDefault(); e.stopPropagation();
      const v = n => f.elements[n].value.trim(), tarih = v("tarih"), saat = v("saat");
      try {
        if (f.elements.tur.value === "a") msj.textContent = aEkle(v("baslik"), tarih ? tarih + (saat ? "T" + saat : "") : (saat ? ymd(simdi()) + "T" + saat : ""));
        else { if (!tarih) throw new Error("Tarih seç."); msj.textContent = eEkle(v("baslik"), saat ? tarih + "T" + saat : tarih, saat && v("bitis") ? tarih + "T" + v("bitis") : "", v("yer")); }
        f.elements.baslik.value = ""; guvenli(() => H.ses("onay"));
      } catch (er) { msj.textContent = "⚠️ " + er.message; guvenli(() => H.ses("hata")); }
    };
    guncelle(); delege(g); return guncelle;
  }

  // --- ZAMANLAYICI ---
  function zHalka(oran) { return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ha-hz" cx="50" cy="50" r="44"/><circle class="ha-hd" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${(Math.max(0, Math.min(1, oran)) * 100).toFixed(2)} 100" transform="rotate(-90 50 50)"/></svg>`; }
  function zIcerik(buyuk) {
    const t = simdi(); let h = "";
    if (Z.length) {
      const z = Z[0], kal = z.bitis - t;
      h += `<div class="ha-zh">${zHalka(kal / z.sure)}<div style="flex:1;min-width:0"><div class="sy">${sayac(kal)}</div><div class="ha-mu" style="overflow-wrap:anywhere">${esc(z.label || "Zamanlayıcı")} · ${esc(saatYaz(z.bitis))}</div></div>${dg("z-iptal", z.id, "×", "İptal et")}</div>`;
      h += Z.slice(1).map(x => `<div class="ha-sat"><span class="ha-zm">${sayac(x.bitis - t)}</span><span class="ha-tx">${esc(x.label || "Zamanlayıcı")}</span>${dg("z-iptal", x.id, "×", "İptal et")}</div>`).join("");
    } else h += `<div class="ha-bos">Çalışan zamanlayıcı yok.${buyuk ? "" : " “5 dakikalık zamanlayıcı kur” de."}</div>`;
    h += `<div class="ha-bas">KRONOMETRE</div><div class="ha-kr"><span class="sy">${kronoYaz(kGecen())}</span>${dg("k-bas", "", K.bas ? "❚❚ DUR" : "▶ BAŞLAT", K.bas ? "Durdur" : "Başlat", "ha-b")}${dg("k-sifir", "", "↺", "Sıfırla")}</div>`;
    return h;
  }
  function zamanCiz(bd) { bd.innerHTML = zIcerik(false); delege(bd); }
  function zamanBuyuk(g) {
    g.innerHTML = `<div class="ha-buyuk"><div class="ha-canli"></div><div class="ha-bas">HIZLI KUR</div><div class="ha-dg">${[1, 3, 5, 10, 15, 25, 45, 60].map(d => dg("z-hizli", d, d + " DK", d + " dakikalık zamanlayıcı", "ha-b")).join("")}</div>
      <form class="ha-form" data-f="z"><input name="dk" type="number" min="0" max="10080" step="any" placeholder="Dakika" aria-label="Dakika" style="width:100px"><input name="sn" type="number" min="0" max="59" placeholder="Saniye" aria-label="Saniye" style="width:90px"><input class="gen" name="ad" placeholder="Ad (ör. çay)" maxlength="60" aria-label="Ad"><button class="ha-b" type="submit">KUR</button></form><div class="ha-msj"></div></div>`;
    const c = g.querySelector(".ha-canli"), f = g.querySelector("form"), msj = g.querySelector(".ha-msj");
    const guncelle = () => { c.innerHTML = zIcerik(true); };
    f.onsubmit = e => { e.preventDefault(); e.stopPropagation(); try { msj.textContent = zKur(f.elements.dk.value, f.elements.sn.value, f.elements.ad.value); f.reset(); guvenli(() => H.ses("onay")); } catch (er) { msj.textContent = "⚠️ " + er.message; } };
    guncelle(); delege(g); canli(g, guncelle, 200); return guncelle;
  }

  // --- NOTLAR ---
  function notSatir(n, buyuk) {
    if (buyuk && notDuz === n.id) return `<div class="ha-sat" style="flex-wrap:wrap"><textarea class="ha-ed" aria-label="Notu düzenle">${esc(n.metin)}</textarea>${dg("n-kaydet", n.id, "KAYDET", "Kaydet", "ha-b")}${dg("n-vazgec", n.id, "VAZGEÇ", "Vazgeç", "ha-b")}</div>`;
    return `<div class="ha-sat"><span class="ha-tx${buyuk ? " ha-not" : ""}"${buyuk ? ` data-ha="n-duz" data-id="${esc(n.id)}" title="Düzenlemek için dokun"` : ""}>${esc(buyuk ? n.metin : kisa(n.metin, 90))}<br><span class="ha-mu" style="font-size:11.5px">${esc(gunAdi(n.ts) + " " + saatYaz(n.ts))}</span></span>${buyuk ? dg("n-sil", n.id, "×", "Notu sil") : ""}</div>`;
  }
  function notlarCiz(bd) { bd.innerHTML = N.length ? N.slice(-5).reverse().map(n => notSatir(n, false)).join("") + (N.length > 5 ? `<div class="ha-bos">Toplam ${N.length} not</div>` : "") : `<div class="ha-bos">Not yok. “Not al: …” de.</div>`; }
  function notlarBuyuk(g) {
    g.innerHTML = `<div class="ha-buyuk"><form class="ha-form" data-f="n"><textarea name="m" placeholder="Yeni not…" maxlength="4000" aria-label="Yeni not"></textarea><button class="ha-b" type="submit">EKLE</button><span class="ha-msj"></span></form><div class="ha-liste"></div><div class="ha-form"><button type="button" class="ha-b" data-ha="n-hepsi">TÜMÜNÜ SİL</button></div></div>`;
    const f = g.querySelector("form"), liste = g.querySelector(".ha-liste"), msj = g.querySelector(".ha-msj");
    const guncelle = () => { liste.innerHTML = N.length ? N.slice().reverse().map(n => notSatir(n, true)).join("") : `<div class="ha-bos">Not yok.</div>`; };
    f.onsubmit = e => { e.preventDefault(); e.stopPropagation(); try { msj.textContent = nEkle(f.elements.m.value); f.elements.m.value = ""; } catch (er) { msj.textContent = "⚠️ " + er.message; } };
    f.elements.m.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) f.requestSubmit(); };
    g.addEventListener("keydown", e => { if (e.target.classList?.contains("ha-ed") && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { const b = g.querySelector('[data-ha="n-kaydet"]'); if (b) b.click(); } });
    notDuz = null; guncelle(); delege(g); return guncelle;
  }

  // panelleri kaydet
  const panelTanim = [
    { id: "saat", baslik: "SAAT", sutun: "sol", sira: 1, render: saatCiz, yenileMs: 1000, buyuk: saatBuyuk },
    { id: "sistem", baslik: "SİSTEM", sutun: "sol", sira: 2, render: sistemCiz, yenileMs: 5000, buyuk: sistemBuyuk },
    { id: "hava", baslik: "HAVA", sutun: "sol", sira: 3, render: havaCiz, yenileMs: 60000, buyuk: havaBuyuk },
    { id: "ajanda", baslik: "AJANDA", sutun: "sag", sira: 1, render: ajandaCiz, yenileMs: 30000, buyuk: ajandaBuyuk },
    { id: "zamanlayici", baslik: "ZAMANLAYICI", sutun: "sag", sira: 2, render: zamanCiz, yenileMs: 1000, buyuk: zamanBuyuk },
    { id: "notlar", baslik: "NOTLAR", sutun: "sag", sira: 3, render: notlarCiz, yenileMs: 60000, buyuk: notlarBuyuk },
  ];
  if (typeof H.panel === "function") for (const t of panelTanim) {
    guvenli(() => {
      P[t.id] = H.panel({
        id: t.id, baslik: t.baslik, sutun: t.sutun, sira: t.sira, yenileMs: t.yenileMs,
        render: bd => guvenli(t.render, bd),
        buyuk: govde => { const g = guvenli(t.buyuk, govde); buyukAcik = typeof g === "function" ? { id: t.id, govde, guncelle: g } : null; },
      });
    });
  }

  // ================= ZAMAN DÖNGÜSÜ (Holo Mod kapalıyken de çalışır) =================
  function animKontrol() {
    const t = simdi(); let deg = false;
    for (const a of A) if (!a.bitti && !a.uyarildi && a.vade && a.vade <= t) {
      a.uyarildi = true; deg = true;
      const gec = t - a.vade > 5 * DK ? ` (vakti gelmişti: saat ${saatYaz(a.vade)})` : "";
      bildir({ ses: "alarm", satir: `🔔 Anımsatıcı: ${a.baslik}${gec}`, baslik: "🔔 Anımsatıcı", govde: a.baslik, not: `Anımsatıcının vakti geldi: "${a.baslik}"${gec}; şu an saat ${saatYaz(t)}. Kullanıcıya kısaca hatırlat; yaptıysa complete_reminder ile tamamlayabilirsin.` });
      emit("animsatici-vakti", { baslik: a.baslik, vade: a.vade });
    }
    if (deg) { aKaydet(); yenile("ajanda"); }
  }
  function etkinlikKontrol() {
    const t = simdi(); let deg = false;
    for (const e of E) if (!e.uyari && !e.tumGun && e.bas > t && e.bas - t <= 15 * DK) {
      e.uyari = true; deg = true;
      if (!ayarAl("konusEtkinlik", true)) continue;
      const dk = Math.max(1, Math.round((e.bas - t) / DK));
      bildir({ ses: "bildirim", satir: `📅 ${dk} dk sonra: ${e.baslik} (${saatYaz(e.bas)})`, baslik: "📅 Yaklaşan etkinlik", govde: `${e.baslik} — ${saatYaz(e.bas)}${e.yer ? ", " + e.yer : ""}`, not: `Takvimdeki "${e.baslik}" etkinliği ${dk} dakika sonra başlıyor (saat ${saatYaz(e.bas)})${e.yer ? `; yer: ${e.yer}` : ""}. Kullanıcıya kısaca haber ver; araç çağırma.` });
    }
    if (deg) eKaydet();
  }
  function zamanlayiciKontrol() {
    const t = simdi(), biten = Z.filter(z => z.bitis <= t);
    if (!biten.length) return;
    Z = Z.filter(z => z.bitis > t); zKaydet();
    biten.forEach(z => guvenli(zBitti, z)); yenile("zamanlayici");
  }

  // ================= KENDİLİĞİNDEN KONUŞMA =================
  let sonKonusma = simdi(), sonEtkinlik = simdi(), calismaBas = simdi(), sonSu = simdi(), sonKendi = 0, sessizlikKullanildi = false, durum = "";
  const VAR_YOK = 5 * DK;   // bu kadar etkinlik yoksa kullanıcı başında değil sayılır
  const basinda = () => simdi() - sonEtkinlik < VAR_YOK;
  const uygun = () => acik() && uyanik() && !document.hidden && !/^(konusuyor|dusunuyor)$/.test(durum) && simdi() - sonKendi > 2 * DK;
  on("etkinlik", () => { const t = simdi(); if (t - sonEtkinlik > VAR_YOK) { calismaBas = t; } sonEtkinlik = t; });
  on("kullanici-soz", () => { const t = simdi(); sonKonusma = t; sessizlikKullanildi = false; if (t - sonEtkinlik > VAR_YOK) calismaBas = t; sonEtkinlik = t; });
  on("asistan-soz", () => { sonKonusma = simdi(); });
  on("durum", d => { durum = String(d || ""); });
  on("ac", () => { const t = simdi(); sonKonusma = t; sonSu = t; sessizlikKullanildi = false; if (t - sonEtkinlik > VAR_YOK) calismaBas = t; sonEtkinlik = t; });
  on("uyan", () => { sonKonusma = simdi(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { const t = simdi(); if (t - sonEtkinlik > VAR_YOK) { calismaBas = t; sonSu = Math.max(sonSu, t - 30 * DK); } sonKonusma = Math.max(sonKonusma, t - 2 * DK); } });

  function gundemKisa() {   // kendiliğinden söz için kısa, gerçek gündem
    if (!ayarAl("konusGundem", true)) return "";
    const t = simdi(), b = bugunBas(), p = [];
    const sonraki = E.filter(e => e.bas > t && e.bas < b + 7 * GUN).slice(0, 2);
    if (sonraki.length) p.push("yaklaşan etkinlikler: " + sonraki.map(e => eSatir(e, true)).join("; "));
    const bek = aSirala(A.filter(a => !a.bitti)).slice(0, 3);
    if (bek.length) p.push("bekleyen anımsatıcılar: " + bek.map(a => a.baslik + (a.vade ? ` (${gunAdi(a.vade)} ${saatYaz(a.vade)}${a.vade < t ? ", vakti geçti" : ""})` : "")).join("; "));
    if (N.length) p.push("son not: \"" + kisa(N[N.length - 1].metin, 80) + "\"");
    return p.join(" | ");
  }
  const KURAL = " Kullanıcı bir şey istemedi: kendi üslubunla bir iki kısa cümle söyle, araç çağırma, soru sorup cevap bekleme, burada verilmeyen bilgi uydurma.";
  function kendiSoyle(not, satir) { sonKendi = simdi(); if (satir) guvenli(() => H.yaz("sistem", satir)); guvenli(() => H.sistemNotu(not)); }
  const notSessizlik = () => {
    const dk = Math.max(1, Math.round((simdi() - sonKonusma) / DK)), g = gundemKisa();
    return `Kullanıcı ${dk} dakikadır seninle konuşmadı; şu an saat ${saatYaz(simdi())}, ${tarihYaz(simdi())}. Kendiliğinden bir kez söz al.` + (g ? ` Kullanıcının gerçek gündemi: ${g}. Bundan uygun olan bir şeye değin.` : " Gündemde kayıt yok; rastgele bilgi verme, kısaca hal hatır sor ya da yardım teklif et.") + KURAL;
  };
  const notSu = () => `Kullanıcı ${Math.max(1, Math.round((simdi() - calismaBas) / DK))} dakikadır bilgisayar başında; son su hatırlatmasının üzerinden ${Math.max(1, Math.round((simdi() - sonSu) / DK))} dakika geçti (saat ${saatYaz(simdi())}). Kısaca su içmesini hatırlat.` + KURAL;
  const notMola = () => `Kullanıcı ${Math.max(1, Math.round((simdi() - calismaBas) / DK))} dakikadır ara vermeden bilgisayar başında (saat ${saatYaz(simdi())}). Kalkıp biraz gerinmesini, gözlerini dinlendirmesini kısaca öner.` + KURAL;
  function kendiligindenKontrol() {
    if (!uygun() || !basinda()) return;
    const t = simdi();
    if (ayarAl("konusSessizlik", true) && !sessizlikKullanildi) {
      const dk = Number(ayarAl("konusSure", 20)) || 20;
      if (t - sonKonusma >= dk * DK) { sessizlikKullanildi = true; kendiSoyle(notSessizlik()); return; }
    }
    if (ayarAl("konusMola", true) && t - calismaBas >= 50 * DK) { kendiSoyle(notMola()); calismaBas = t; sonSu = Math.max(sonSu, t - 40 * DK); return; }
    if (ayarAl("konusSu", true) && t - sonSu >= 60 * DK) { kendiSoyle(notSu()); sonSu = t; return; }
  }

  let tik = 0;
  function dongu() {
    tik++;
    guvenli(zamanlayiciKontrol);
    if (tik % 5 === 0) { guvenli(animKontrol); guvenli(etkinlikKontrol); }
    if (tik % 15 === 0) guvenli(kendiligindenKontrol);
  }
  setInterval(dongu, 1000);
  setTimeout(() => { guvenli(zamanlayiciKontrol); guvenli(animKontrol); guvenli(etkinlikKontrol); }, 1500);
  addEventListener("storage", e => {   // başka sekmede değişirse yeniden oku
    if (!e.key || !/^nova\.holo\.ar\./.test(e.key)) return;
    const k = e.key.slice("nova.holo.ar.".length);
    if (k === "notlar") N = dizi("notlar", o => yazi(o.id) && yazi(o.metin)).map(o => ({ id: o.id, metin: o.metin.slice(0, 4000), ts: sayi(o.ts) ? o.ts : simdi() }));
    if (k === "hafiza") { M = dizi("hafiza", o => yazi(o.id) && yazi(o.metin)).map(o => ({ id: o.id, metin: o.metin.slice(0, 300), ts: sayi(o.ts) ? o.ts : simdi() })); hafizaCiz(); }
    yenile("notlar");
  });

  // ================= AYARLAR =================
  const tanim = o => guvenli(() => H.ayar.tanim(o));
  tanim({ sekme: "GENEL", k: "konum", tur: "metin", etiket: "KONUM", aciklama: "Hava durumu için ilçe ya da şehir (ör. Kadıköy, İstanbul). Boş bırakırsan cihaz konumu (izin verdiysen) ya da İstanbul kullanılır.", varsayilan: "" });
  guvenli(() => H.ayar.dinle("konum", () => { havaSon = null; havaHata = ""; dYaz("hava", null); havaPanelYukle(); }));
  tanim({ sekme: "KONUŞMA", k: "konusSessizlik", tur: "anahtar", etiket: "SESSİZLİKTE KONUŞSUN", aciklama: "Uzun bir sessizlikte bir kez, kendi tarzında söz alır; cevap vermezsen ısrar etmez. Holo Mod kapalıyken, uykudayken, sekme arka plandayken ve başında değilken susar.", varsayilan: true });
  tanim({ sekme: "KONUŞMA", k: "konusSure", tur: "secim", etiket: "SESSİZLİK SÜRESİ", aciklama: "Bu kadar konuşmazsanız söz alır.", secenekler: [{ d: 10, e: "10 DK" }, { d: 20, e: "20 DK" }, { d: 40, e: "40 DK" }], varsayilan: 20 });
  tanim({ sekme: "KONUŞMA", k: "konusGundem", tur: "anahtar", etiket: "KİŞİSEL GÜNDEM", aciklama: "Kendiliğinden konuşurken rastgele bilgi vermez; bugünün ve bu haftanın takviminden, anımsatıcılarından ve notlarından söz eder.", varsayilan: true });
  tanim({ sekme: "KONUŞMA", k: "konusEtkinlik", tur: "anahtar", etiket: "YAKLAŞAN ETKİNLİK", aciklama: "Takvimdeki bir etkinlikten 15 dakika önce bir kez haber verir.", varsayilan: true });
  tanim({ sekme: "KONUŞMA", k: "konusSu", tur: "anahtar", etiket: "SU HATIRLATMASI", aciklama: "Bilgisayarın başındayken saatte bir.", varsayilan: true });
  tanim({ sekme: "KONUŞMA", k: "konusMola", tur: "anahtar", etiket: "MOLA HATIRLATMASI", aciklama: "50 dakika ara vermeden çalışınca kalkıp gerinmeni önerir.", varsayilan: true });
  const deneme = (k, etiket, fn) => tanim({ sekme: "KONUŞMA", k, tur: "dugme", etiket, aciklama: "ŞİMDİ DİNLE: süreyi beklemeden söyler (deneme).", fn: () => guvenli(fn) });
  deneme("konusDeneSessizlik", "ŞİMDİ DİNLE · SESSİZLİK", () => kendiSoyle(notSessizlik()));
  deneme("konusDeneEtkinlik", "ŞİMDİ DİNLE · ETKİNLİK", () => {
    const e = E.find(x => x.bas > simdi()); if (!e) { guvenli(() => H.yaz("sistem", "Takvimde yaklaşan etkinlik yok; önce bir etkinlik ekle.")); return; }
    const dk = Math.max(1, Math.round((e.bas - simdi()) / DK));
    kendiSoyle(`Takvimdeki "${e.baslik}" etkinliği ${dk >= 120 ? sureYaz(e.bas - simdi()) : dk + " dakika"} sonra başlıyor (${gunAdi(e.bas)} saat ${saatYaz(e.bas)})${e.yer ? `; yer: ${e.yer}` : ""}. Kullanıcıya kısaca haber ver; araç çağırma.`);
  });
  deneme("konusDeneSu", "ŞİMDİ DİNLE · SU", () => kendiSoyle(notSu()));
  deneme("konusDeneMola", "ŞİMDİ DİNLE · MOLA", () => kendiSoyle(notMola()));

  // HAFIZA sekmesi: kayıt listesi, tek tek sil, HEPSİNİ UNUT
  let hafizaEl = null;
  function hafizaCiz() {
    const el = hafizaEl; if (!el || !el.isConnected) return;
    el.innerHTML = `<div class="ha-mu" style="font-size:13px">NOVA'nın senin hakkında hatırladıkları (yalnızca bu tarayıcıda). Sohbette “bunu unut” diyerek de sildirebilirsin.</div>
      <div class="ha-hf">${M.length ? M.slice().reverse().map(m => `<div class="ha-sat"><span class="ha-tx">${esc(m.metin)}<br><span class="ha-mu" style="font-size:11.5px">${esc(fmt(m.ts, { day: "numeric", month: "short", year: "numeric" }))}</span></span>${dg("m-sil", m.id, "×", "Bu kaydı sil")}</div>`).join("") : `<div class="ha-bos">Hafıza boş.</div>`}</div>
      ${M.length ? `<div class="ha-form"><span class="ha-mu" style="flex:1">${M.length} kayıt</span><button type="button" class="ha-b" data-ha="m-hepsi">HEPSİNİ UNUT</button></div>` : ""}`;
  }
  tanim({ sekme: "HAFIZA", k: "hafizaListe", tur: "ozel", etiket: "HAFIZA", render: el => { hafizaEl = el; delege(el); hafizaCiz(); } });

  // ================= ORTAK =================
  try {
    H.ortak.araclar = {
      gundem: gundemMetni,
      zamanlayicilar: () => Z.map(z => ({ ...z, kalan: z.bitis - simdi() })),
      etkinlikler: (bas, son) => eAralik(sayi(bas) ? bas : bugunBas(), sayi(son) ? son : bugunBas() + 7 * GUN).map(e => ({ ...e })),
      animsaticilar: () => A.filter(a => !a.bitti).map(a => ({ ...a })),
      notlar: () => N.map(n => ({ ...n })),
      hafiza: () => M.map(m => m.metin),
      hava: (konum) => havaGetir(konum).then(havaHazirla),
      sistem: sysInfo,
      icsIndir: id => { const e = E.find(x => x.id === id); if (e) icsIndir([e], e.baslik); },
    };
  } catch { }
})();
