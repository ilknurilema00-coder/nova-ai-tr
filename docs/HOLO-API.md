# Holo Mod modül arayüzü (window.HOLO)

Holo Mod çekirdeği `holo.js`'tedir. Ek modüller ayrı dosyalardır ve `index.html`'de
çekirdekten SONRA `defer` ile yüklenir (sıra korunur):

```
holo.js  →  holo-sistem.js  →  holo-araclar.js  →  holo-medya.js
```

Her modül kendini `(() => { const H = window.HOLO; if (!H) return; ... })();` içine sarar,
yalnızca `HOLO` üzerinden çekirdekle konuşur ve başka modülün iç değişkenine dokunmaz.
Modüller arası iletişim: `HOLO.olay` (olaylar) ve `HOLO.ortak` (ortak nesne, ör.
`HOLO.ortak.medya = {...}`).

Kurallar: Türkçe yorum, ücretsiz servisler (anahtar gerektirmeyen), localStorage her
zaman `HOLO.depo` ile (try/catch içerir), DOM'a eklenen her şey `HOLO.root` içinde,
CSS `HOLO.css(text)` ile, sınıf/ID önekleri modüle özgü (ör. `ha-`, `hm-`, `hk-`, `hh-`).
Renkler CSS değişkenlerinden: `--hc` (NOVA rengi #43d9ff), `--hrgb` ("67,217,255"),
`--hink` (#e9f1ff), `--hdim` (#8ea3c4), `--hbg` (panel zemini).

## Temel

| Ad | Açıklama |
|---|---|
| `HOLO.root` | `#holoMode` kök öğesi |
| `HOLO.esc(s)` | HTML kaçışı |
| `HOLO.css(text)` | `<style>` ekler |
| `HOLO.depo.al(k, varsayilan)` / `HOLO.depo.yaz(k, v)` | JSON localStorage, anahtar `nova.holo.` + k |
| `HOLO.olay.on(ad, fn)` / `HOLO.olay.emit(ad, veri)` | olay yolu |
| `HOLO.ortak` | modüllerin birbirine açtığı nesneler |
| `HOLO.acikMi()` | Holo Mod ekranda mı |
| `HOLO.uyanikMi()` | uyanık mı |

Olaylar: `ac`, `kapat`, `uyan`, `uyu`, `durum` (veri: "dinliyor" \| "dusunuyor" \| "konusuyor" \| "bekliyor" \| "uyku" \| "hata"),
`kullanici-soz` (metin), `asistan-soz` (metin), `konusma-basla`, `konusma-bitti`, `kisilik` (NOVA nesnesi; renk uygulamak için),
`arac` ({ad, args}), `etkinlik` (kullanıcı fareyi/klavyeyi kullandı, konuştu), `ayar` ({k, v}).

## Konuşma

| Ad | Açıklama |
|---|---|
| `HOLO.soyle(metin, {kes})` | sesli okur (kişiliğin sesiyle, ses düzeyi ayarıyla). Çekirdek sağlar. |
| `HOLO.sor(metin, {ekler})` | kullanıcı söylemiş gibi yapay zekâya gönderir (araç döngüsü dahil) |
| `HOLO.sistemNotu(metin)` | "(Sistem notu: …)" olarak yapay zekâya gider; kullanıcı yazmadı. Kendiliğinden söz, su/mola için |
| `HOLO.yaz(kim, metin)` | sohbet günlüğüne satır ("sen" \| "asistan" \| "sistem") |
| `HOLO.kart({baslik, tur, boyut, onizleme, eylemler:[{etiket, fn}]})` | sohbet günlüğüne dosya kartı |
| `HOLO.ekle(ek)` | bir sonraki mesaja ek koyar: `{ad, tur, metin?, gorselDataUrl?}` |

## Yapay zekâ araçları

```js
HOLO.arac({
  name: "set_timer",                       // snake_case, İngilizce
  description: "Türkçe açıklama: ne zaman kullanılır",
  parameters: { type: "object", properties: { minutes: { type: "number" } }, required: ["minutes"] }
}, async (args) => "Sonuç metni (Türkçe, kısa)" /* ya da nesne; JSON'a çevrilir */);
```

- Fonksiyon hata fırlatırsa yapay zekâya `HATA: …` gider.
- `web_search` sunucudadır; istemcide tanımlama.
- `HOLO.aracCalistir(ad, args)` ile başka bir modül de bir aracı çağırabilir.

## Paneller

```js
const p = HOLO.panel({
  id: "saat", baslik: "SAAT", sutun: "sol", sira: 1,
  render(bd) { /* bd: içerik öğesi; her çağrıda yeniden çiz */ },
  yenileMs: 1000,                          // isteğe bağlı: açıkken bu aralıkla render
  buyuk(katman) { /* isteğe bağlı: panele dokununca büyük görünüm; katman = HOLO.katman öğesi gövdesi */ },
});
p.el, p.bd, p.goster(), p.gizle(), p.parla(), p.yenile()
```

Paneller sol/sağ sütunlarda sıralanır, sürüklenip taşınabilir, görünürlükleri Ayarlar › PANELLER'den seçilir.

## Katmanlar (tam ekran pencere)

`HOLO.katman({id, baslik, genis})` → `{el, govde, ac(), kapat()}`. ✕ ve Esc kapatır.

## Ayarlar

```js
HOLO.ayar.tanim({ sekme: "SES", k: "sfx", tur: "anahtar", etiket: "SES EFEKTLERİ", aciklama: "…", varsayilan: true });
// tur: "anahtar" (açık/kapalı) | "secim" (secenekler:[{d, e}]) | "aralik" (min,max,adim) | "metin" | "dugme" (fn) | "ozel" (render(el))
HOLO.ayar.al(k); HOLO.ayar.yaz(k, v); HOLO.ayar.dinle(k, fn);
HOLO.ayar.ac(sekme)
```

Sekmeler: GENEL, PANELLER, SES, KONUŞMA, HAFIZA, TELEFON, İZİNLER, HAKKINDA.

## NOVA üslubu

`HOLO.kisilik.aktif()` → `{id:"nova", ad:"NOVA", renk, rgb, stil, ses:{pitch, rate}, selam}` (holo-sistem.js doldurur).
Tek asistan vardır: NOVA. `stil` yapay zekâya giden üslup metnidir.

## Ses efektleri

`HOLO.ses(ad)`: "onay", "hata", "dusun-basla", "dusun-bitti", "bip", "alarm", "gecis", "ac", "kapat", "bildirim", "tik".
Çekirdekte boş işlevdir; holo-sistem.js WebAudio ile doldurur.

## Gündem ve hafıza (yapay zekâya bağlam)

- `HOLO.baglam(ad, fn)`: her istekte `fn()` çağrılır, dönen kısa metin sistem talimatına eklenir
  (ör. "hafiza" → kullanıcı hakkında kayıtlar, "gundem" → bugünkü takvim/anımsatıcı/notlar).
- `HOLO.gundem()`: kayıtlı "gundem" bağlamının metni (kendiliğinden söz için).

## Modüller

| Dosya | İçerik |
|---|---|
| `holo.js` | çekirdek: araç döngüsü (`/api/holo`), sürekli dinleme, alkış/şıklatma, el takibi, paneller, sohbet günlüğü, ayarlar penceresi, kısayollar; plan, Python ve piyasa panelleri |
| `holo-sistem.js` | ses efektleri ve uğultu, SES/GENEL/HAKKINDA ayarları, ilk açılış tanıtımı, telefonu QR ile bağlama (bilgisayar ve telefon tarafı) |
| `holo-araclar.js` | zamanlayıcı, kronometre, anımsatıcı, takvim (.ics), notlar, hafıza, sistem bilgisi, hava durumu; saat/sistem/hava/ajanda/zamanlayıcı/notlar panelleri; kendiliğinden konuşma (sessizlik, etkinlik, su, mola) |
| `holo-medya.js` | harita ve yol tarifi, kamera ve ekranı görme, sohbete dosya ekleme (fotoğraf, PDF, Word, Excel, video), dosya oluşturma (txt/csv/docx…), bağlı klasörde dosya bulma/okuma, YouTube/Spotify/web, medya kontrolü, web uygulamalarını açma, WhatsApp mesajı hazırlama |

Sunucu (`_worker.js`): `POST /api/holo` (araçlı sohbet; `web_search` sunucuda), `POST /api/holo/gorsel` (görme),
`/api/holo/telefon/ac|gonder|al` (telefon köprüsü, D1 tabloları `holo_tel`, `holo_tel_msg`, 12 saat).
