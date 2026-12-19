const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
fs.mkdirSync(DATA_DIR, { recursive: true });

function buildTrackLessons(trackKey, trackName, total, freeCount, mode, packPriceUzs, lessonPriceUzs, topics) {
  const lessons = [];
  for (let i = 1; i <= total; i++) {
    const topic = topics[(i - 1) % topics.length];
    let isFree = false;
    let priceUzs = 0;
    let pack = null;

    if (mode === "pack10") {
      pack = Math.ceil(i / 10);
      isFree = i <= freeCount;
      priceUzs = isFree ? 0 : packPriceUzs;
    } else if (mode === "first5_paid") {
      isFree = i > 5;
      priceUzs = isFree ? 0 : lessonPriceUzs;
    }

    lessons.push({
      id: `${trackKey}-${i}`,
      number: i,
      track: trackKey,
      trackName,
      pack,
      title: `${trackName} — Dars #${i}: ${topic}`,
      durationMin: 15 + (i % 20),
      isFree,
      priceUzs,
      videoUrl: `https://cdn.andijannexus.uz/${trackKey}/lesson-${String(i).padStart(3, "0")}.mp4`,
      summary: `${topic} bo'yicha amaliy darslik, formula va nazorat ro'yxati.`
    });
  }
  return lessons;
}

const EXTRA_SECTIONS = [
  { key: "export_logistics", name: "5. Eksport va Logistika", topics: ["Incoterms 2020", "Bojxona rasmiylashtiruvi", "Temir yo'l yo'laklari", "Konteyner optimizatsiyasi", "Sug'urta"] },
  { key: "quality_iso", name: "6. Sifat, ISO va Standartlar", topics: ["ISO 9001", "IATF 16949", "CE sertifikatlash", "Nazorat laboratoriyasi", "Nuqson tahlili"] },
  { key: "ai_automation", name: "7. AI va Zavod Avtomatizatsiyasi", topics: ["Kompyuter ko'rishi", "Prognozli texnik xizmat", "ERP integratsiya", "Robotlashtirish", "AI tender tahlili"] },
  { key: "green_energy", name: "8. Yashil Energetika va ESG", topics: ["Quyosh stansiyalari", "Energiya auditi", "Uglerod izi", "Suvni tejash", "ESG hisobot"] },
  { key: "hr_management", name: "9. Kadrlar va Boshqaruv", topics: ["KPI tizimi", "Muhandislar tayyorlash", "Xavfsizlik madaniyati", "Ish haqi modeli", "Jamoa motivatsiyasi"] },
  { key: "legal_ip", name: "10. Huquq, Soliq va Intellektual Mulk", topics: ["Patent va brend", "Qo'shma korxona", "Soliq imtiyozlari", "Arbitraj", "Shartnoma auditi"] },
  { key: "b2b_sales", name: "11. Xalqaro B2B Savdo va RFP", topics: ["Xorijiy xaridor topish", "Katalog va namuna", "Muzokara", "Akkreditiv", "Uzoq muddatli kontrakt"] },
  { key: "supply_chain", name: "12. Ta'minot Zanjiri (SCM)", topics: ["Muqobil yetkazib beruvchi", "Ombor (WMS)", "Zaxira me'yori", "Yetkazish muddati", "Xavf xaritasi"] },
  { key: "fintech_loans", name: "13. Sanoat Moliyasi va Kreditlar", topics: ["Eksportoldi moliyalashtirish", "Lizing", "Venchur va grant", "Valyuta xavfi", "Unit iqtisodiyot"] },
  { key: "startup_clusters", name: "14. Sanoat Startap va Klasterlar", topics: ["MVP dan zavodgacha", "Asaka EV klasteri", "Texnopark rezidentligi", "Pitch deck", "Demo day"] }
];

function buildInitialDB() {
  const tracks = {
    academy: buildTrackLessons("academy", "4. Sanoat Akademiyasi", 100, 10, "pack10", 70000, 0, ["Sanoat asoslari", "Eksport", "AI kooperatsiya", "ROI", "ISO", "Logistika", "Pitch", "Avtomatlashtirish", "Energiya", "B2B"]),
    trading: buildTrackLessons("trading", "1. Trading (Treyding)", 100, 10, "pack10", 70000, 0, ["Shamdon grafiklari", "Likvidlik", "Risk 1%", "Makro", "Sessiyalar", "Backtest", "Psixologiya", "Jurnal", "Hedge", "Portfel"]),
    vcode: buildTrackLessons("vcode", "2. V-Code (Dasturlash)", 100, 10, "pack10", 70000, 0, ["HTML/CSS", "JavaScript", "Node.js API", "Ma'lumotlar bazasi", "Auth", "UI/UX", "WebSockets", "Deploy", "Testlar", "AI"]),
    cashflow: buildTrackLessons("cashflow", "3. Pul Oqimi va Sarflash", 25, 0, "first5_paid", 0, 70000, ["Kirim-chiqim", "Byudjet", "Zaxira", "Soliq", "Investitsiya", "Optimizatsiya", "Kassa"])
  };

  for (const sec of EXTRA_SECTIONS) {
    tracks[sec.key] = buildTrackLessons(sec.key, sec.name, 20, 4, "pack10", 70000, 0, sec.topics);
  }

  return {
    users: {},
    sectionsMeta: [
      { key: "trading", name: "1. Trading (100 dars)", lessonsCount: 100, rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
      { key: "vcode", name: "2. V-Code (100 dars)", lessonsCount: 100, rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
      { key: "cashflow", name: "3. Pul Oqimi va Sarflash", lessonsCount: 25, rule: "1–5 pullik (70,000 so'm), qolgani bepul" },
      { key: "academy", name: "4. Sanoat Akademiyasi", lessonsCount: 100, rule: "1–10 bepul, 11–100 har 10 talik 70,000 so'm" },
      ...EXTRA_SECTIONS.map(s => ({ key: s.key, name: s.name, lessonsCount: 20, rule: "1–4 bepul, qolgan paketlar 70,000 so'm" }))
    ],
    tracks,
    advice: [
      { id: 1, title: "Eksport shartnomalari", category: "Eksport", text: "Incoterms 2020 va to'lov kafolatlarini oldindan kelishing." },
      { id: 2, title: "Pul oqimi intizomi", category: "Moliya", text: "Kirimning kamida 20% ini soliq va kassa zaxirasiga ajrating." }
    ],
    tenders: [
      { id: "T-101", title: "EV kabel to'plami (10,000 dona)", budget: "$185,000", region: "Asaka", status: "Ochiq" }
    ],
    orders: [],
    tenderApplications: []
  };
}

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = buildInitialDB();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

module.exports = { loadDB, saveDB, DB_FILE };
