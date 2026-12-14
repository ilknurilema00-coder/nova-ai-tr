# NOVA AI Türkiye

> 🇬🇧 **English summary below** · 🇹🇷 [Türkçe açıklama aşağıda](#türkçe)

**A free, Turkish-speaking AI assistant with voice, live web data and built-in study and coding tools.**
Live: **[nova-ai-tr.pages.dev](https://nova-ai-tr.pages.dev)**

## Overview

NOVA is a full-stack web app I designed and built on my own: a single-page frontend plus a serverless backend on Cloudflare. It is installable as a PWA and used by Turkish students preparing for exams such as KPSS, DGS and YKS.

## Key features

- 💬 **AI chat with automatic model fallback**: requests go through a server-side proxy to Groq and Google Gemini; if a model is busy or out of quota, NOVA retries and falls back to the next model (including Gemma)
- 🔊 **Voice**: text-to-speech answers, speech-to-text input, an animated talking hologram
- 🌐 **Live web data with sources**: Google News, Wikipedia, Central Bank (TCMB) exchange rates, Open-Meteo weather and web search
- 💻 **In-browser code playground**: Python (Pyodide), JavaScript, HTML/CSS live preview and SQL (SQLite), with Turkish error hints and "ask NOVA about this error"
- 📒 **Notebook**: keyboard and stylus input (pressure-sensitive, palm rejection), highlighter, undo, paper styles, PNG export, AI summaries
- 📚 **Study planner**: day-by-day tasks, progress tracking, focus timer, print view
- 👤 **Accounts and sync**: login with recovery codes; chats, notes and code files synced across devices
- 🧠 **Persistent preferences**: the assistant remembers how the user wants to be addressed and answered

## Architecture

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML/CSS/JavaScript single-page app, PWA (service worker + manifest) |
| Backend | Cloudflare Pages Functions ("advanced mode" `_worker.js`) |
| AI | Groq API + Google Gemini API (multiple models with fallback and retry on rate limits; Gemini writes web-grounded answers from collected sources) |
| Database | Cloudflare D1 (accounts, chats, notebooks, code files, feedback) |
| Cache / counters | Cloudflare KV (daily usage limits) |
| Security | API keys kept server-side as secrets, never shipped to the browser; per-user daily limits |
| SEO | Dedicated landing pages, sitemap, IndexNow, Open Graph image |

## What I learned

Building NOVA taught me how to keep an AI product reliable on free-tier APIs (model fallback, retries, rate limits), how to protect secrets with a serverless proxy, and how to run Python and SQL entirely in the browser with WebAssembly.

---

<a id="türkçe"></a>

## 🇹🇷 Türkçe

Türkçe konuşan, sesli cevap veren ücretsiz yapay zekâ asistanı — **[nova-ai-tr.pages.dev](https://nova-ai-tr.pages.dev)**

[Türkçe yapay zekâ sohbet](https://nova-ai-tr.pages.dev/turkce-yapay-zeka) · [Online Python derleyici](https://nova-ai-tr.pages.dev/online-python-derleyici) · [Online SQL](https://nova-ai-tr.pages.dev/online-sql) · [Online HTML/CSS editör](https://nova-ai-tr.pages.dev/online-html-css-editor) · [Online not defteri](https://nova-ai-tr.pages.dev/online-not-defteri) · [KPSS çalışma programı](https://nova-ai-tr.pages.dev/kpss-calisma-programi) · [YKS çalışma programı](https://nova-ai-tr.pages.dev/yks-calisma-programi) · [DGS çalışma programı](https://nova-ai-tr.pages.dev/dgs-calisma-programi) · [Borsa, altın, döviz](https://nova-ai-tr.pages.dev/borsa-altin-doviz)

## Özellikler
- 💬 Sohbet (Groq; yoğunlukta sıradaki modele geçer), sesli okuma, mikrofonla yazma, konuşan hologram
- 🌐 İnternet erişimi: Google Haberler, Vikipedi, TCMB kurları, Open-Meteo hava durumu, gerekirse Groq web araması — kaynaklarıyla
- 📚 Çalışma planı (KPSS, DGS, YKS…): gün gün görevler, ilerleme takibi, odak sayacı, yazdırma
- 📒 Not defteri: defterler, sayfa sayfa notlar; klavye, tablet kalemi (basınç duyarlı, avuç reddi), fosforlu kalem, silgi, geri al, çizgili/kareli/noktalı kâğıt, PNG indirme, "NOVA'ya sor" ile özetletme
- 💻 Kod alanı: Python (Pyodide), JavaScript, HTML/CSS canlı önizleme, SQL (SQLite) — tarayıcıda çalışır; input() desteği, Türkçe hata ipuçları, "Hatayı NOVA'ya sor", örnek kodlar, dosya indirme, hesapla eşitleme
- 👤 Hesaplar: e-posta ya da kullanıcı adı + şifre, kurtarma kodu ile "Şifremi unuttum", sohbetler her cihazda
- 🧠 Kalıcı öğrenme ("artık bana … de"), yazım düzeltme, Atatürk modu (Türk Bayrağı Kanunu ölçüleri)
- 🖐️ **Holo Mod** (tam ekran sesli asistan): alkışla/"NOVA" deyince uyanır, sürekli dinler, araç kullanarak iş yapar — zamanlayıcı, kronometre, anımsatıcı, takvim, not, hafıza, hava durumu, harita ve yol tarifi, kamerayla ve ekranı görerek cevap, sohbete fotoğraf/PDF/Word/Excel/video ekleme, txt/csv/Word dosyası oluşturma, bağlı klasörde dosya bulma, YouTube/Spotify/Netflix, WhatsApp mesajı hazırlama, sessizlikte kendiliğinden konuşma, su ve mola hatırlatması, el hareketleriyle kontrol, telefonu QR ile bağlayıp uzaktan komut. Ayrıntı: `docs/HOLO-API.md`
- 📲 Uygulama olarak yüklenebilir (PWA), 💬 geri bildirim formu

## Dosyalar
| Dosya | Görev |
|---|---|
| `index.html` | Sitenin tamamı (arayüz + tarayıcı kodu) |
| `_worker.js` | Sunucu: Groq köprüsü, internet araması, hesaplar, sayaçlar, geri bildirim |
| `calisma-plani.html`, `gizlilik.html`, `404.html` | Diğer sayfalar |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Uygulama olarak yükleme |
| `sitemap.xml`, `robots.txt`, `og.png`, `*.txt` (IndexNow anahtarı) | Arama motorları ve paylaşım görseli |

## Cloudflare Pages ayarları
- **Gizli değişken:** `GROQ_API_KEY`
- **Bağlamalar:** `NOVA_DB` → D1 veritabanı `nova-db` (hesaplar, sohbetler, not defterleri, kod dosyaları, sayaçlar, geri bildirim — tablolar kendiliğinden kurulur), `NOVA_KV` → KV `nova-sayac` (yedek sayaç)
- **İsteğe bağlı:** `DAILY_LIMIT` (misafir, varsayılan 20), `USER_DAILY_LIMIT` (hesaplı, varsayılan 40)

## Geri bildirimleri okumak
Cloudflare → D1 → `nova-db` → Konsol:
```sql
SELECT datetime(created/1000,'unixepoch','+3 hours') AS zaman, kind, message, contact, user_login FROM feedback ORDER BY created DESC;
```

## Yönetim paneli (canlı kullanıcılar)
**nova-ai-tr.pages.dev/yonetim** — şu an aktif kişi sayısı (hesaplı / misafir), açık sayfalar, bugünkü ziyaretçi ve mesaj sayısı, saat saat grafik, toplam ve yeni hesaplar. 15 saniyede bir yenilenir.
- Kurulum: Cloudflare → nova-ai-tr → Ayarlar → Değişkenler → `ADMIN_LOGIN` = NOVA'daki giriş adın (e-posta ya da kullanıcı adı; birden fazlaysa virgülle). Sonra NOVA'ya o hesapla giriş yapıp /yonetim'i aç.
- **Hep aynı kişiler mi, yeni kişiler mi?** Panelde bugün ilk kez gelen / geri dönen sayısı, son 7 gün gün gün grafik, kaç farklı gün geldikleri (1, 2–3, 4+) ve en sadık hesaplar görünür (`visits` tablosu).
- Sayaç `nabiz.js` ile çalışır: açık sekme ~50 sn'de bir sinyal yollar, son 2 dakikada sinyal gelen herkes "aktif" sayılır.

## Kendini geliştirme
- Cevapların altında 👍/👎 var. 👎 alan cevaptan NOVA kendine genel bir **ders** çıkarır (günde en fazla 3, en fazla 25 aktif); dersler herkesin cevaplarına uygulanır. Panelde açıp kapatabilir, silebilir ya da kendin ekleyebilirsin.
- NOVA'nın cevaplayamadığı sorular (`eksikler`) ve hatalar (`hatalar`) kaydedilir, panelde görünür.
- **Günlük kod geliştirme:** `GELISIM_KEY` (Cloudflare gizli değişkeni) ile korunan `/api/gelisim/rapor` her gün Claude tarafından okunur; Claude en faydalı 1–2 iyileştirmeyi ayrı bir dalda yapıp Pull Request açar. Birleştirmek (yayına almak) senin onayına kalır.

## NOVA ile site yayınla
- Sohbette yazılan HTML sitelerin **canlı önizlemesi** görünür (kod altta katlanır). 🚀 **Yayınla** ile hesaplı kullanıcılar siteyi `nova-ai-tr.pages.dev/s/adres` linkinde yayınlar; "yayınla / link ver" denirse NOVA kendisi yayınlayıp linki verir. Kod alanında (HTML/CSS) da 🚀 Yayınla var; hesap menüsü → 🌐 Sitelerim.
- **Güvenlik:** siteler `sandbox` CSP ile izole sunulur (çerez, depolama, NOVA API'si, form gönderme ve dışarıya veri gönderme kapalı). Yayından önce kural + yapay zekâ kontrolü (şifre/kart/kimlik isteyen, kurum taklidi, yönlendirme, kumar vb. engellenir). Her sitede "NOVA ile yapıldı · Bildir" rozeti; 3 farklı şikâyet → otomatik askı. Kullanıcı başına 10 site, 200 KB, günde 20 yayın.
- Yönetim panelinde tüm siteler, şikâyetler, kapat/aç/sil.

## Güncelleme
Dosyayı bu depoda değiştir → Cloudflare 1–2 dakikada siteyi kendiliğinden yeniler.
