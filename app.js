
let state = { user: null, sectionsMeta: [], tracks: {} };
async function api(url, opts = {}) {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts });
  return r.json();
}
async function init() {
  const [me, data] = await Promise.all([api("/api/me"), api("/api/platform-data")]);
  state.user = me.authenticated ? me.user : null;
  state.sectionsMeta = data.sectionsMeta || [];
  state.tracks = data.tracks || {};
  render();
}
function render() {
  const st = document.getElementById("userStatus");
  st.textContent = state.user ? `FC ID: ${state.user.fcId} — ${state.user.fullName}` : "FC ID holati: Kirilmagan";
  document.getElementById("sectionsNav").innerHTML = state.sectionsMeta.map(s => `<a class="chip" href="#sec-${s.key}">${s.name}</a>`).join("");
  document.getElementById("sectionsContainer").innerHTML = state.sectionsMeta.map(s => {
    const lessons = (state.tracks[s.key] || []).slice(0, 12);
    return `<section id="sec-${s.key}" class="sec"><h2>${s.name}</h2><p class="muted">${s.rule}</p><div class="grid">${
      lessons.map(l => `<div class="card"><strong>${l.title}</strong><p class="muted">${l.durationMin} daq • ${l.isFree ? "Bepul" : "70,000 so'm"}</p></div>`).join("")
    }</div></section>`;
  }).join("");
}
document.getElementById("fcBtn").addEventListener("click", async () => {
  const fcId = prompt("FC ID kiriting (masalan: FC-AND-9001):");
  if (!fcId) return;
  const r = await api("/api/auth/fc-id", { method: "POST", body: JSON.stringify({ fcId }) });
  if (r.error) return alert(r.error);
  state.user = r.user;
  render();
});
document.getElementById("adminBtn").addEventListener("click", async () => {
  const pin = prompt("Admin PIN:");
  if (!pin) return;
  const l = await api("/api/admin/login", { method: "POST", body: JSON.stringify({ pin }) });
  if (l.error) return alert(l.error);
  const ov = await api("/api/admin/overview");
  alert(`Admin: ${ov.usersCount} foydalanuvchi, ${ov.sectionsCount} bo'lim, ${ov.totalRevenueUzs} so'm`);
});
init();
