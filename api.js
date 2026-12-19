const express = require("express");
const { loadDB, saveDB } = require("../db/store");
const { createUserSession, getUserSession, clearUserSession, createAdminSession, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const ADMIN_PIN = process.env.ADMIN_PIN || "2233";

router.get("/health", (req, res) => res.json({ status: "ok", version: "7.0.0", time: new Date().toISOString() }));

router.post("/auth/fc-id", (req, res) => {
  const { fcId, fullName, company, phone } = req.body || {};
  const cleanId = String(fcId || "").trim().toUpperCase();
  if (!cleanId || cleanId.length < 4) return res.status(400).json({ error: "FC ID kamida 4 belgi bo'lsin." });

  const db = loadDB();
  const existing = db.users[cleanId];
  const userRecord = {
    fcId: cleanId,
    fullName: (fullName && fullName.trim()) || existing?.fullName || "Sanoat Hamkori",
    company: (company && company.trim()) || existing?.company || "Andijon Klasteri",
    phone: (phone && phone.trim()) || existing?.phone || "",
    verifiedAt: existing?.verifiedAt || new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    entitlements: existing?.entitlements || []
  };
  db.users[cleanId] = userRecord;
  saveDB(db);

  const token = createUserSession(cleanId);
  res.setHeader("Set-Cookie", `nexus_session=${token}; HttpOnly; Path=/; SameSite=Lax`);
  res.json({ ok: true, user: userRecord });
});

router.get("/me", (req, res) => {
  const sess = getUserSession(req);
  if (!sess) return res.json({ authenticated: false, user: null });
  const db = loadDB();
  const user = db.users[sess.fcId];
  res.json({ authenticated: Boolean(user), user: user || null });
});

router.post("/auth/logout", (req, res) => {
  clearUserSession(req);
  res.setHeader("Set-Cookie", "nexus_session=; HttpOnly; Path=/; Max-Age=0");
  res.json({ ok: true });
});

router.get("/platform-data", (req, res) => {
  const db = loadDB();
  res.json({
    sectionsMeta: db.sectionsMeta,
    tracks: db.tracks,
    advice: db.advice,
    tenders: db.tenders
  });
});

router.post("/courses/buy", (req, res) => {
  const sess = getUserSession(req);
  if (!sess) return res.status(401).json({ error: "Avval FC ID orqali kiring." });
  const { key, amountUzs } = req.body || {};
  if (!key) return res.status(400).json({ error: "Kalit ko'rsatilmagan." });

  const db = loadDB();
  const user = db.users[sess.fcId];
  if (!user.entitlements.includes(key)) user.entitlements.push(key);
  const order = { id: "ORD-" + Date.now(), fcId: user.fcId, key, amountUzs: Number(amountUzs || 70000), createdAt: new Date().toISOString() };
  db.orders.push(order);
  saveDB(db);
  res.json({ ok: true, user, order });
});

router.post("/admin/login", (req, res) => {
  const { pin } = req.body || {};
  if (String(pin) !== String(ADMIN_PIN)) return res.status(403).json({ error: "Admin PIN noto'g'ri." });
  const token = createAdminSession();
  res.setHeader("Set-Cookie", `nexus_admin=${token}; HttpOnly; Path=/; SameSite=Lax`);
  res.json({ ok: true });
});

router.get("/admin/overview", requireAdmin, (req, res) => {
  const db = loadDB();
  const usersList = Object.values(db.users);
  const totalRevenueUzs = db.orders.reduce((s, o) => s + (o.amountUzs || 0), 0);
  res.json({ usersCount: usersList.length, ordersCount: db.orders.length, totalRevenueUzs, sectionsCount: db.sectionsMeta.length });
});

router.post("/admin/advice", requireAdmin, (req, res) => {
  const { title, category, text } = req.body || {};
  if (!title || !text) return res.status(400).json({ error: "Sarlavha va matn majburiy." });
  const db = loadDB();
  const item = { id: Date.now(), title, category: category || "Admin", text };
  db.advice.unshift(item);
  saveDB(db);
  res.json({ ok: true, item });
});

module.exports = router;
