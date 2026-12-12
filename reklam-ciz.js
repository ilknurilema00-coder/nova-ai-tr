// NOVA reklam görseli çizici (1080×1350). Hem yönetim panelinde hem otomatik paylaşım görevinde kullanılır.
(function () {
  let AX;
  function rr(x, y, w, h, r) { AX.beginPath(); AX.roundRect(x, y, w, h, r); }
  function fnt(w, s, f = "Inter") { AX.font = `${w} ${s}px "${f}", "Inter", system-ui, "Segoe UI", Roboto, Arial, sans-serif, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"`; }
  function wrapText(t, maxW) { const out = []; let cur = ""; for (const w of String(t).split(" ")) { const n = cur ? cur + " " + w : w; if (AX.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; }
  function drawAd(ad) {
    const W = 1080, H = 1350;
    const g = AX.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .3, 1100); g.addColorStop(0, "#0f2f5c"); g.addColorStop(.45, "#061128"); g.addColorStop(1, "#03060f");
    AX.fillStyle = g; AX.fillRect(0, 0, W, H);
    const o = AX.createRadialGradient(950, 120, 20, 950, 120, 330); o.addColorStop(0, "#c9f4ff44"); o.addColorStop(.5, "#43d9ff18"); o.addColorStop(1, "#43d9ff00");
    AX.fillStyle = o; AX.beginPath(); AX.arc(950, 120, 330, 0, 7); AX.fill(); AX.strokeStyle = "#43d9ff33"; AX.lineWidth = 2; AX.stroke();
    // marka
    const orb = AX.createRadialGradient(100, 112, 2, 107, 117, 27); orb.addColorStop(0, "#fff"); orb.addColorStop(.4, "#43d9ff"); orb.addColorStop(1, "#1a7dff");
    AX.save(); AX.shadowColor = "#43d9ff"; AX.shadowBlur = 30; AX.fillStyle = orb; AX.beginPath(); AX.arc(107, 117, 27, 0, 7); AX.fill(); AX.restore();
    AX.textBaseline = "middle"; AX.textAlign = "left"; fnt(700, 44, "Poppins"); AX.fillStyle = "#e9f1ff"; AX.fillText("NOVA", 150, 119);
    const nw = AX.measureText("NOVA").width; fnt(500, 32); AX.fillStyle = "#8ea3c4"; AX.fillText("AI Türkiye", 150 + nw + 16, 121);
    // başlık (vurgu kelimesi camgöbeği)
    fnt(700, 84, "Poppins"); let lines = wrapText(ad.baslik, 900); let size = 84;
    if (lines.length > 3) { size = 70; fnt(700, size, "Poppins"); lines = wrapText(ad.baslik, 900); }
    let y = 230 + size / 2; const vz = (ad.vurgu || "").toLocaleLowerCase("tr");
    for (const l of lines) { let x = 80; for (const w of l.split(" ")) { const hit = vz && w.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, "") === vz.replace(/[^\p{L}\p{N}]/gu, ""); AX.save(); if (hit) { AX.fillStyle = "#43d9ff"; AX.shadowColor = "#43d9ff"; AX.shadowBlur = 30; } else AX.fillStyle = "#e9f1ff"; AX.fillText(w, x, y); AX.restore(); x += AX.measureText(w + " ").width; } y += size * 1.08; }
    // alt cümle
    y += 6; fnt(500, 38); AX.fillStyle = "#b9c8e2"; for (const l of wrapText(ad.alt, 920)) { AX.fillText(l, 80, y + 19); y += 52; }
    // kartlar
    y += 26; const cw = 449, ch = 170;
    ad.kartlar.slice(0, 4).forEach((k, i) => {
      const x = 80 + (i % 2) * (cw + 22), yy = y + Math.floor(i / 2) * (ch + 22);
      rr(x, yy, cw, ch, 30); AX.fillStyle = "#0a1426d9"; AX.fill(); AX.strokeStyle = "#1b2c4a"; AX.lineWidth = 2; AX.stroke();
      fnt(400, 52); AX.fillText(k.emoji, x + 26, yy + 50);
      fnt(700, 34); AX.fillStyle = "#e9f1ff"; AX.fillText(k.baslik, x + 26, yy + 105);
      fnt(500, 26); AX.fillStyle = "#8ea3c4"; AX.fillText(k.alt, x + 26, yy + 143);
    });
    // adres
    const u = "nova-ai-tr.pages.dev"; fnt(700, 54, "Poppins"); const uw = AX.measureText(u).width + 108, uy = 1180;
    AX.save(); AX.shadowColor = "#43d9ff"; AX.shadowBlur = 50; rr(W / 2 - uw / 2, uy, uw, 106, 53); AX.fillStyle = "#0a2040"; AX.fill(); AX.restore();
    rr(W / 2 - uw / 2, uy, uw, 106, 53); AX.strokeStyle = "#43d9ff"; AX.lineWidth = 3; AX.stroke();
    AX.textAlign = "center"; AX.fillStyle = "#e9f1ff"; AX.fillText(u, W / 2, uy + 55); AX.textAlign = "left";
  }
  window.novaReklamCiz = function (canvas, ad) { AX = canvas.getContext("2d"); drawAd(ad); };
  window.novaReklamBos = function (canvas) { AX = canvas.getContext("2d"); AX.fillStyle = "#050a16"; AX.fillRect(0, 0, 1080, 1350); fnt(600, 40); AX.fillStyle = "#8ea3c4"; AX.textAlign = "center"; AX.textBaseline = "middle"; AX.fillText("NOVA'nın reklamı burada belirecek ✨", 540, 675); AX.textAlign = "left"; };
})();
