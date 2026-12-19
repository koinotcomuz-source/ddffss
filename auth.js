const crypto = require("crypto");
const sessions = new Map();

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return Object.fromEntries(
    header.split(";").map(v => v.trim()).filter(Boolean).map(v => {
      const idx = v.indexOf("=");
      return [v.slice(0, idx), decodeURIComponent(v.slice(idx + 1))];
    })
  );
}

function createUserSession(fcId) {
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, { role: "user", fcId, createdAt: Date.now() });
  return token;
}

function getUserSession(req) {
  const cookies = parseCookies(req);
  const sess = sessions.get(cookies.nexus_session);
  return sess && sess.role === "user" ? sess : null;
}

function clearUserSession(req) {
  const cookies = parseCookies(req);
  if (cookies.nexus_session) sessions.delete(cookies.nexus_session);
}

function createAdminSession() {
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set("admin_" + token, { role: "admin", createdAt: Date.now() });
  return token;
}

function requireAdmin(req, res, next) {
  const cookies = parseCookies(req);
  const sess = sessions.get("admin_" + cookies.nexus_admin);
  if (!sess || sess.role !== "admin") {
    return res.status(401).json({ error: "Admin ruxsati talab qilinadi (PIN: 2233)." });
  }
  next();
}

module.exports = { createUserSession, getUserSession, clearUserSession, createAdminSession, requireAdmin };
