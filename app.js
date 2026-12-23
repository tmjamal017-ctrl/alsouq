const OWNER_WA = "249128894333";
const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const cats = document.getElementById("cats");
const UKEY = "souq_users_v1", SKEY = "souq_session_v1", LKEY = "souq_listings_v1";
let activeCat = "الكل";

/* ---------- تخزين ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
async function hash(txt){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function currentUser(){
  const id = load(SKEY, null);
  return id ? load(UKEY, []).find(u => u.id === id) || null : null;
}

/* ---------- عناصر ---------- */
function waLink(num, text){ return "https://wa.me/" + String(num).replace(/[^0-9]/g,"") + "?text=" + encodeURIComponent(text); }

function card(s){
  const media = s.media
    ? (/\.(mp4|webm)$/i.test(s.media)
        ? `<video src="${s.media}" muted autoplay loop playsinline></video>`
        : `<img src="${s.media}" alt="${s.title}" loading="lazy">`)
    : `<div class="prod" aria-hidden="true">${s.emoji || "🛍️"}</div>`;
  const order = waLink(s.wa, `السلام عليكم ${s.seller}، شفت نافذتك «${s.title}» في سوق وأبغي أشتري.`);
  const report = waLink(OWNER_WA, `بلاغ عن نافذة في سوق: ${s.title} — ${s.seller} (${s.city})`);
  const u = currentUser();
  const mine = u && u.role === "seller" && s.ownerId === u.id ? " mine" : "";
  return `<article class="window${mine}" data-cat="${s.cat}">
    <div class="glass ${s.theme === 'dark' ? 'dark' : ''}">
      ${media}<div class="shine"></div>
      <span class="badge">${s.cat}</span>
    </div>
    <h4>${s.title}</h4>
    <div class="seller"><span>${s.seller} — ${s.city}</span><span>${s.rating ? "★ " + s.rating : ""}</span></div>
    <div class="price">${s.price || "حسب الاتفاق"}</div>
    <div class="meta">${s.desc ? s.desc + "<br>" : ""}💳 ${s.pay || "—"}<br>🚚 ${s.deliver || "—"}</div>
    <div class="row">
      <a class="btn primary small" href="${order}" target="_blank" rel="noopener">اطلب عبر واتساب</a>
      <a class="btn ghost small" href="${report}" target="_blank" rel="noopener">بلّغ</a>
    </div>
  </article>`;
}

/* ---------- العرض ---------- */
function allShops(){ return [...SHOPS, ...load(LKEY, [])]; }
function renderCats(){
  const CATS = ["الكل", ...Array.from(new Set(allShops().map(s => s.cat)))];
  cats.innerHTML = CATS.map(c => `<button class="chip${c===activeCat?' on':''}" data-cat="${c}">${c}</button>`).join("");
}
function render(){
  const q = (document.getElementById("q").value || "").trim();
  const list = allShops().filter(s =>
    (activeCat === "الكل" || s.cat === activeCat) &&
    (!q || (s.title + " " + s.seller + " " + (s.desc||"") + " " + s.city).includes(q))
  );
  grid.innerHTML = list.map(card).join("");
  empty.hidden = list.length > 0;
}
cats.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  activeCat = b.dataset.cat;
  renderCats(); render();
});
document.getElementById("q").addEventListener("input", render);

/* ---------- الدخول والتسجيل ---------- */
const authModal = document.getElementById("authModal");
const addModal = document.getElementById("modal");
const authBtn = document.getElementById("authBtn");
const authMsg = document.getElementById("authMsg");
const regForm = document.getElementById("regForm");
const logForm = document.getElementById("logForm");

function refreshAuthUI(){
  const u = currentUser();
  authBtn.textContent = u ? `${u.role === "seller" ? "بائع" : "مشتري"}: ${u.name} (خروج)` : "دخول / تسجيل";
}
authBtn.onclick = () => {
  const u = currentUser();
  if (u && confirm("تسجيل الخروج؟")) { localStorage.removeItem(SKEY); refreshAuthUI(); render(); return; }
  if (!u) { authMsg.textContent = ""; authModal.hidden = false; }
};
document.getElementById("aClose").onclick = () => authModal.hidden = true;
authModal.addEventListener("click", e => { if (e.target === authModal) authModal.hidden = true; });
document.getElementById("tabReg").onclick = () => {
  regForm.hidden = false; logForm.hidden = true;
  document.getElementById("tabReg").classList.add("on"); document.getElementById("tabLog").classList.remove("on");
};
document.getElementById("tabLog").onclick = () => {
  regForm.hidden = true; logForm.hidden = false;
  document.getElementById("tabLog").classList.add("on"); document.getElementById("tabReg").classList.remove("on");
};

regForm.addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(regForm), g = k => (f.get(k) || "").trim();
  const users = load(UKEY, []);
  const phone = g("phone").replace(/[^0-9+]/g, "");
  if (users.some(u => u.phone === phone)) { authMsg.textContent = "الرقم مسجّل من قبل، سجّل الدخول."; return; }
  const user = { id: "u" + Date.now(), role: g("role"), name: g("name"), phone, hash: await hash(g("pass")) };
  users.push(user); save(UKEY, users); save(SKEY, user.id);
  authMsg.textContent = "تم إنشاء الحساب.";
  authModal.hidden = true; refreshAuthUI(); render();
});

logForm.addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(logForm), g = k => (f.get(k) || "").trim();
  const phone = g("phone").replace(/[^0-9+]/g, "");
  const h = await hash(g("pass"));
  const u = load(UKEY, []).find(x => x.phone === phone && x.hash === h);
  if (!u) { authMsg.textContent = "الرقم أو كلمة السر غلط."; return; }
  save(SKEY, u.id); authMsg.textContent = "أهلًا " + u.name;
  authModal.hidden = true; refreshAuthUI(); render();
});

/* ---------- فتح نافذة ---------- */
document.getElementById("addBtn").onclick = () => {
  const u = currentUser();
  if (!u) { authMsg.textContent = "سجّل الدخول أول."; authModal.hidden = false; return; }
  if (u.role !== "seller") { alert("افتح حسابًا بنوع «بائع» أول."); return; }
  addModal.hidden = false;
};
document.getElementById("closeBtn").onclick = () => addModal.hidden = true;
addModal.addEventListener("click", e => { if (e.target === addModal) addModal.hidden = true; });
document.getElementById("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const u = currentUser(); if (!u) return;
  const f = new FormData(e.target), g = k => (f.get(k) || "").trim();
  const list = load(LKEY, []);
  list.push({
    id: "l" + Date.now(), ownerId: u.id, seller: g("seller") || u.name, phone: g("phone") || u.phone,
    wa: (g("phone") || u.phone), title: g("title"), price: g("price"), cat: g("cat") || "أخرى",
    desc: g("desc"), media: g("media"), pay: g("pay"), deliver: g("deliver"), city: g("city") || "الدامر",
    emoji: "🛍️", theme: "amber", rating: "جديد"
  });
  save(LKEY, list);
  const msg =
`طلب فتح نافذة في سوق
البائع: ${g("seller") || u.name}
الواتساب: ${g("phone") || u.phone}
المنتج: ${g("title")}
السعر: ${g("price")}
القسم: ${g("cat")}
الوصف: ${g("desc")}
الصورة/الفيديو: ${g("media")}
الدفع: ${g("pay")}
التوصيل: ${g("deliver")}
المدينة: ${g("city")}`;
  window.open(waLink(OWNER_WA, msg), "_blank");
  addModal.hidden = true; renderCats(); render();
});

refreshAuthUI(); renderCats(); render();
