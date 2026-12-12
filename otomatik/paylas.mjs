// NOVA'nın günlük Instagram paylaşımı (GitHub Actions bunu her gün çalıştırır).
// 1) NOVA yeni reklam yazar  2) görsel sitedeki çiziciyle çizilir  3) görsel siteye yüklenir  4) Instagram'a paylaşılır
import { chromium } from "playwright";

const SITE = process.env.NOVA_SITE || "https://nova-ai-tr.pages.dev";
const KEY = process.env.OTO_KEY;
if (!KEY) { console.error("OTO_KEY yok: GitHub → Settings → Secrets and variables → Actions → OTO_KEY ekle"); process.exit(1); }

async function api(path, body) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(SITE + path, { method: "POST", headers: { "content-type": "application/json", "x-nova-oto": KEY }, body: JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    console.error(`${path} -> ${r.status}`, d);
    if (r.status !== 503 || i === 2) throw new Error(d.detay || d.error || String(r.status));
    await new Promise(r => setTimeout(r, 20000)); // NOVA yoğunsa biraz bekle
  }
}

const { id, ad } = await api("/api/reklam/oto-uret", { konu: process.env.KONU || "" });
console.log("📝 NOVA yazdı:", ad.baslik);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
await page.goto(SITE + "/reklam-ciz.html", { waitUntil: "networkidle" });
const jpeg = await page.evaluate(a => window.ciz(a), ad);
await browser.close();
console.log("🎨 Görsel çizildi:", Math.round(jpeg.length * 0.75 / 1024), "KB");

const g = await api("/api/reklam/gorsel", { id, jpeg });
console.log("🖼️ Görsel adresi:", g.url);

if (process.env.SADECE_TASLAK === "1") { console.log("Taslak modu: paylaşılmadı."); process.exit(0); }
const p = await api("/api/reklam/paylas", { id });
console.log("✅ Instagram'da paylaşıldı:", p.link || "(bağlantı alınamadı)");
