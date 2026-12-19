const http = require("http");
const crypto = require("crypto");
const url = require("url");

const PORT = process.env.PORT || 10000;
const ADMIN_PIN = process.env.ADMIN_PIN || "2233";

function buildLessons(key, name, total, freeCount, mode, topics) {
  const list = [];
  for (let i = 1; i <= total; i++) {
    const topic = topics[(i - 1) % topics.length];
    let isFree = false;
    let priceUzs = 0;
    if (mode === "pack10") {
      isFree = i <= freeCount;
      priceUzs = isFree ? 0 : 70000;
    } else if (mode === "first5_paid") {
      isFree = i > 5;
      priceUzs = isFree ? 0 : 70000;
    }
    list.push({
      id: `${key}-${i}`,
      number: i,
      title: `${name} — Dars #${i}: ${topic}`,
      durationMin: 15 + (i % 20),
      isFree,
      priceUzs
    });
  }
  return list;
}

const EXTRA = [
  { key: "export_logistics", name: "5. Eksport va Logistika", topics: ["Incoterms 2020", "Bojxona", "Temir yo'l", "Konteyner", "Sug'urta"] },
  { key: "quality_iso", name: "6. Sifat, ISO va Standartlar", topics: ["ISO 9001", "IATF 16949", "CE", "Laboratoriya", "Tahlil"] },
  { key: "ai_automation", name: "7. AI va Zavod Avtomatizatsiyasi", topics: ["Vision", "Prognoz", "ERP", "Robot", "Tender AI"] },
  { key: "green_energy", name: "8. Yashil Energetika va ESG", topics: ["Quyosh", "Audit", "Uglerod", "Suv", "ESG"] },
  { key: "hr_management", name: "9. Kadrlar va Boshqaruv", topics: ["KPI", "Muhandis", "Xavfsizlik", "Maosh", "Jamoa"] },
  { key: "legal_ip", name: "10. Huquq, Soliq va IP", topics: ["Patent", "JV", "Soliq", "Arbitraj", "Kontrakt"] },
  { key: "b2b_sales", name: "11. Xalqaro B2B va RFP", topics: ["Xaridor", "Katalog", "Muzokara", "Akkreditiv", "Shartnoma"] },
  { key: "supply_chain", name: "12. Ta'minot Zanjiri (SCM)", topics: ["Supplier", "WMS", "Safety stock", "Lead time", "Risk"] },
  { key: "fintech_loans", name: "13. Sanoat Moliyasi", topics: ["Eksport kredit", "Lizing", "Grant", "Valyuta", "Unit"] },
  { key: "startup_clusters", name: "14. Startap va Klasterlar", topics: ["MVP", "Asaka EV", "Texnopark", "Pitch", "Demo"] }
];

const sectionsMeta = [
  { key: "trading", name: "1. Trading (100 dars)", rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
  { key: "vcode", name: "2. V-Code (100 dars)", rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
  { key: "cashflow", name: "3. Pul Oqimi va Sarflash", rule: "1–5 pullik (70,000 so'm), qolgani bepul" },
  { key: "academy", name: "4. Sanoat Akademiyasi", rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
  ...EXTRA.map(s => ({ key: s.key, name: s.name, rule: "1–4 bepul, qolgan paketlar 70,000 so'm" }))
];

const tracks = {
  trading: buildLessons("trading", "1. Trading", 100, 10, "pack10", ["Shamdon", "Likvidlik", "Risk 1%", "Makro", "Backtest"]),
  vcode: buildLessons("vcode", "2. V-Code", 100, 10, "pack10", ["HTML/CSS", "JS", "Node API", "DB", "Deploy"]),
  cashflow: buildLessons("cashflow", "3. Pul Oqimi", 25, 0, "first5_paid", ["Kirim", "Byudjet", "Zaxira", "Soliq", "Kassa"]),
  academy: buildLessons("academy", "4. Akademiya", 100, 10, "pack10", ["Sanoat", "Eksport", "AI", "ISO", "Logistika"])
};
for (const s of EXTRA) tracks[s.key] = buildLessons(s.key, s.name, 20, 4, "pack10", s.topics);

const db = { users: {}, orders: [], adminTokens: new Set() };

function sendJSON(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", c => (raw += c));
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); }
    });
  });
}

function getCookies(req) {
  const h = req.headers.cookie || "";
  return Object.fromEntries(h.split(";").map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf("=");
    return [v.slice(0, i), decodeURIComponent(v.slice(i + 1))];
  }));
}

const HTML = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ANDIJAN NEXUS v9 — 14 Bo'lim</title>
  <style>
    body{font-family:system-ui,sans-serif;background:#070b14;color:#f4f7fb;margin:0;padding:24px}
    .top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid #223;padding-bottom:14px}
    button{padding:8px 14px;border-radius:8px;border:1px solid #38bdf8;background:#0ea5e9;color:#041018;font-weight:700;cursor:pointer}
    .ghost{background:transparent;color:#f4f7fb;border-color:#334155}
    .status{margin:14px 0;padding:10px 14px;background:#111827;border-radius:8px;color:#34d399}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px}
    .chip{padding:6px 10px;background:#111827;border:1px solid #263244;border-radius:999px;color:#e2e8f0;text-decoration:none;font-size:13px}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;max-height:260px;overflow:auto}
    .card{background:#111827;border:1px solid #1f2937;border-radius:10px;padding:12px}
    section{margin-bottom:28px}
    .muted{color:#94a3b8;font-size:13px}
  </style>
</head>
<body>
  <div class="top">
    <h2>ANDIJAN NEXUS v9 — 14 Bo'lim va Darsliklar</h2>
    <div>
      <button class="ghost" onclick="loginFC()">FC ID Kirish</button>
      <button onclick="loginAdmin()">Admin (2233)</button>
    </div>
  </div>
  <div id="status" class="status">FC ID holati: Kirilmagan</div>
  <div id="chips" class="chips"></div>
  <div id="sections"></div>
  <script>
    let DATA = { sectionsMeta: [], tracks: {} };
    async function load() {
      const r = await fetch("/api/platform-data");
      DATA = await r.json();
      document.getElementById("chips").innerHTML = DATA.sectionsMeta.map(s => `<a class="chip" href="#s-${s.key}">${s.name}</a>`).join("");
      document.getElementById("sections").innerHTML = DATA.sectionsMeta.map(s => {
        const ls = (DATA.tracks[s.key] || []).slice(0, 12);
        return `<section id="s-${s.key}"><h3>${s.name}</h3><p class="muted">${s.rule}</p><div class="grid">${
          ls.map(l => `<div class="card"><strong>${l.title}</strong><div class="muted">${l.durationMin} daq • ${l.isFree ? "Bepul" : "70,000 so'm"}</div></div>`).join("")
        }</div></section>`;
      }).join("");
    }
    async function loginFC() {
      const fcId = prompt("FC ID kiriting (masalan: FC-AND-9001):");
      if (!fcId) return;
      const r = await fetch("/api/auth/fc-id", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({fcId}) });
      const j = await r.json();
      if (j.error) return alert(j.error);
      document.getElementById("status").textContent = "FC ID: " + j.user.fcId;
    }
    async function loginAdmin() {
      const pin = prompt("Admin PIN:");
      if (!pin) return;
      const r = await fetch("/api/admin/login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({pin}) });
      const j = await r.json();
      if (j.error) return alert(j.error);
      const ov = await (await fetch("/api/admin/overview")).json();
      alert("Foydalanuvchilar: " + ov.usersCount + " | Bo'limlar: " + ov.sectionsCount);
    }
    load();
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const p = parsed.pathname;

  if (p === "/api/health") return sendJSON(res, 200, { status: "ok", version: "9.0.0" });
  if (p === "/api/platform-data") return sendJSON(res, 200, { sectionsMeta, tracks });

  if (p === "/api/auth/fc-id" && req.method === "POST") {
    const body = await readBody(req);
    const fcId = String(body.fcId || "").trim().toUpperCase();
    if (fcId.length < 4) return sendJSON(res, 400, { error: "FC ID kamida 4 belgi bo'lsin." });
    db.users[fcId] = { fcId, updatedAt: new Date().toISOString() };
    return sendJSON(res, 200, { ok: true, user: db.users[fcId] });
  }

  if (p === "/api/admin/login" && req.method === "POST") {
    const body = await readBody(req);
    if (String(body.pin) !== String(ADMIN_PIN)) return sendJSON(res, 403, { error: "PIN noto'g'ri." });
    const tok = crypto.randomBytes(16).toString("hex");
    db.adminTokens.add(tok);
    res.setHeader("Set-Cookie", `nexus_admin=${tok}; HttpOnly; Path=/; SameSite=Lax`);
    return sendJSON(res, 200, { ok: true });
  }

  if (p === "/api/admin/overview") {
    const c = getCookies(req);
    if (!db.adminTokens.has(c.nexus_admin)) return sendJSON(res, 401, { error: "Admin ruxsati yo'q." });
    return sendJSON(res, 200, { usersCount: Object.keys(db.users).length, sectionsCount: sectionsMeta.length });
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(HTML);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("ANDIJAN NEXUS v9 running on port", PORT);
});
