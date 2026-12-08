# NOVA AI Türkiye

Türkçe konuşan, sesli cevap veren ücretsiz yapay zekâ asistanı — **https://nova-ai-tr.pages.dev**

## Özellikler
- 💬 Sohbet (Groq; yoğunlukta sıradaki modele geçer), sesli okuma, mikrofonla yazma, konuşan hologram
- 🌐 İnternet erişimi: Google Haberler, Vikipedi, TCMB kurları, Open-Meteo hava durumu, gerekirse Groq web araması — kaynaklarıyla
- 📚 Çalışma planı (KPSS, DGS, YKS…): gün gün görevler, ilerleme takibi, odak sayacı, yazdırma
- 📒 Not defteri: defterler, sayfa sayfa notlar; klavye, tablet kalemi (basınç duyarlı, avuç reddi), fosforlu kalem, silgi, geri al, çizgili/kareli/noktalı kâğıt, PNG indirme, "NOVA'ya sor" ile özetletme
- 💻 Kod alanı: Python (Pyodide), JavaScript, HTML/CSS canlı önizleme, SQL (SQLite) — tarayıcıda çalışır; input() desteği, Türkçe hata ipuçları, "Hatayı NOVA'ya sor", örnek kodlar, dosya indirme, hesapla eşitleme
- 👤 Hesaplar: e-posta ya da kullanıcı adı + şifre, kurtarma kodu ile "Şifremi unuttum", sohbetler her cihazda
- 🧠 Kalıcı öğrenme ("artık bana … de"), yazım düzeltme, Atatürk modu (Türk Bayrağı Kanunu ölçüleri)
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

## Güncelleme
Dosyayı bu depoda değiştir → Cloudflare 1–2 dakikada siteyi kendiliğinden yeniler.
