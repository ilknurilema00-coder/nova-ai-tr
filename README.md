# NOVA AI Türkiye — Kurulum Rehberi

Bu klasördeki dosyalar NOVA AI Türkiye sitesinin tamamıdır. Aşağıdaki adımları sırayla yap; toplam süre yaklaşık **30–45 dakika**, maliyet **0 TL**.

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Sitenin kendisi (sohbet ekranı, hologram, ses) |
| `_worker.js` | Gizli köprü: Groq anahtarını saklar, günlük mesaj sınırını uygular |
| `gizlilik.html` | Gizlilik ve kullanım koşulları sayfası |
| `robots.txt`, `sitemap.xml` | Google'ın siteyi bulması için |
| `favicon.svg` | Sekmede görünen küçük NOVA simgesi |

> 🔒 **Altın kural:** Groq anahtarını hiçbir dosyaya, GitHub'a ya da sohbete yazma. Sadece **4. adımdaki** Cloudflare "Secret" kutusuna yapıştıracaksın.

---

## 1. adım — Site için yeni bir Groq anahtarı al (5 dk)

Masaüstü NOVA'nın anahtarından **ayrı** bir anahtar kullan; böylece site yoğunlaşsa bile kendi NOVA'n etkilenmez ve gerekirse sadece site anahtarını iptal edersin.

1. https://console.groq.com adresine gir (NOVA için açtığın hesapla).
2. Soldan **API Keys** → **Create API Key**.
3. Ad olarak `nova-site` yaz → **Submit**.
4. Çıkan anahtarı (gsk_ ile başlar) **kopyala** ve bir yere geçici not et. Bu ekran kapanınca bir daha gösterilmez.

## 2. adım — Dosyaları GitHub'a yükle (10 dk)

GitHub, sitenin dosyalarını tutar; bir dosyayı güncellediğinde site **kendiliğinden** yenilenir. (Ayrıca yazılımcı olarak GitHub profilinde güzel bir proje durur.)

1. https://github.com adresinde hesabın yoksa ücretsiz aç.
2. Sağ üstte **+** → **New repository**.
3. Repository name: `nova-ai-tr` → **Private** (gizli) ya da **Public** seç → **Create repository**.
4. Açılan sayfada **uploading an existing file** bağlantısına tıkla.
5. Bu klasördeki **tüm dosyaları** (index.html, _worker.js, gizlilik.html, robots.txt, sitemap.xml, favicon.svg, README.md) sürükleyip bırak.
   - ⚠️ Klasörün kendisini değil, **içindeki dosyaları** sürükle; dosyalar en üst seviyede durmalı.
6. Aşağıda **Commit changes** düğmesine bas.

## 3. adım — Cloudflare'da siteyi yayına al (10 dk)

1. https://dash.cloudflare.com adresinde ücretsiz hesap aç ve gir.
2. Soldan **Workers & Pages** → **Create** (Oluştur).
3. **Pages** sekmesine geç → **Connect to Git** (Git'e bağlan).
4. GitHub hesabını bağla, izin ver ve `nova-ai-tr` deposunu seç → **Begin setup**.
5. Ayarlar:
   - **Project name:** `nova-ai-tr` (adresin `nova-ai-tr.pages.dev` olur)
   - **Framework preset:** `None`
   - **Build command:** boş bırak
   - **Build output directory:** `/`
6. **Save and Deploy**. Bir dakika içinde site yayında olur.

> Adın alınmışsa Cloudflare farklı bir adres verir (ör. `nova-ai-tr-abc.pages.dev`). O zaman `index.html`, `robots.txt` ve `sitemap.xml` içindeki `nova-ai-tr.pages.dev` yazılarını yeni adresle değiştir ve GitHub'a tekrar yükle.

Şu an siteyi açarsan NOVA görünür ama "Beynim henüz bağlanmadı" der. Sıradaki adım beyni bağlamak.

## 4. adım — Beyni ve mesaj sayacını bağla (10 dk)

**a) Groq anahtarı (gizli):**
1. Cloudflare'da `nova-ai-tr` projesini aç → **Settings** → **Variables and Secrets**.
2. **Add** → Type: **Secret** → Variable name: `GROQ_API_KEY` → Value: 1. adımdaki anahtar → **Save**.

**b) Mesaj sayacı (KV):**
1. Soldan **Storage & Databases** → **KV** → **Create a namespace** → ad: `nova-sayac` → **Add**.
2. `nova-ai-tr` projesine dön → **Settings** → **Bindings** → **Add** → **KV namespace**.
3. Variable name: `NOVA_KV` → namespace: `nova-sayac` → **Save**.

**c) (İsteğe bağlı) Günlük mesaj sınırı:**
- **Variables and Secrets** → **Add** → Type: **Text** → `DAILY_LIMIT` → değer `20` (varsayılan zaten 20; istersen değiştir).

**d) Ayarların geçerli olması için yeniden yayınla:**
- Projede **Deployments** sekmesi → en üstteki yayının sağındaki **⋯** → **Retry deployment**.

✅ Şimdi siteyi aç ve "merhaba" yaz. NOVA cevap veriyorsa her şey tamam.

## 5. adım — Google'a tanıt (10 dk + bekleme)

1. https://search.google.com/search-console adresine Google hesabınla gir.
2. **Mülk ekle** → **URL ön eki** → `https://nova-ai-tr.pages.dev/` → **Devam**.
3. Doğrulama yöntemi olarak **HTML etiketi**'ni seç. Sana şuna benzer bir satır verir:
   `<meta name="google-site-verification" content="....">`
4. GitHub'da `index.html` dosyasını aç → kalem simgesi (düzenle) → `<meta name="robots" ...>` satırının hemen altına bu satırı yapıştır → **Commit changes**.
5. 1–2 dakika bekle (Cloudflare otomatik yeniden yayınlar), Search Console'a dönüp **Doğrula**'ya bas.
6. Soldan **Site haritaları** → `sitemap.xml` yaz → **Gönder**.
7. Üstteki arama kutusuna site adresini yaz → **Dizine eklenmesini iste**.

⏳ Google'ın siteyi göstermesi genelde **birkaç gün ile birkaç hafta** sürer. Önce "NOVA AI Türkiye" araması ile çıkar; sosyal medyada paylaştıkça ve kullanıcı geldikçe sıralaman yükselir.

---

## Güncelleme nasıl yapılır?

GitHub'da ilgili dosyayı aç → düzenle ya da **Add file → Upload files** ile yenisini yükle → **Commit changes**. Cloudflare 1–2 dakika içinde siteyi kendiliğinden günceller.

## Bilmen gerekenler

- **Kapasite:** Groq'un ücretsiz katmanı sınırlıdır. Site sırayla dört modeli dener (biri dolarsa diğerine geçer); yine de günde birkaç yüz mesajı aşınca NOVA "şu an çok yoğunum" demeye başlar. Kullanıcı arttığında Groq'ta kullandıkça öde (Developer) planına geçmek gerekir.
- **Kötüye kullanım:** Her ziyaretçi günde 20 mesajla sınırlı; başka siteler köprüyü kullanamaz.
- **Gizlilik sayfası:** `gizlilik.html` içindeki `[buraya e-posta adresini yaz]` kısmını kendi iletişim adresinle değiştir.
- **Pro sürüm:** Kenardaki "NOVA Pro yakında" kutusu şimdilik sadece duyuru. Satışa başlamadan önce vergi kaydı ve yasal sayfalar için bir mali müşavire danış.
