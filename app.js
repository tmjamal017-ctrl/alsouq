const OWNER_WA = "249128894333";
const API = "https://script.google.com/macros/s/AKfycbw_Nh8IX5fycOk1ZP3zlTdSTlNayYWelqhMgsaDyoGy23vBzoDGP5kRJlKuY8IjdMAj/exec";
const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const cats = document.getElementById("cats");
const SKEY = "souq_session_v1";
let activeCat = "الكل";
let serverListings = [];

/* ---------- خادم سوق ---------- */
async function apiPost(data){
  try {
    const r = await fetch(API, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify(data), redirect:"follow"});
    return await r.json();
  } catch (e) { return {ok:false, error:"network"}; }
}
async function apiListings(){
  try {
    const r = await fetch(API + "?action=listings", {redirect:"follow"});
    const j = await r.json();
    return j && j.ok ? (j.listings || []) : [];
  } catch (e) { return []; }
}
function saveSession(u){ try { localStorage.setItem(SKEY, JSON.stringify(u)); } catch(e){} }
function currentUser(){ try { return JSON.parse(localStorage.getItem(SKEY) || "null"); } catch(e){ return null; } }
function clearSession(){ localStorage.removeItem(SKEY); }

async function hash(txt){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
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
function allShops(){ return [...SHOPS, ...serverListings]; }
function renderCats(){
  const list = ["الكل", ...Array.from(new Set(allShops().map(s => s.cat)))];
  cats.innerHTML = list.map(c => `<button class="chip${c===activeCat?' on':''}" data-cat="${c}">${c}</button>`).join("");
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
  if (u && confirm("تسجيل الخروج؟")) { clearSession(); refreshAuthUI(); render(); return; }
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
  const phone = g("phone").replace(/[^0-9+]/g, "");
  authMsg.textContent = "جاري التسجيل…";
  const res = await apiPost({action:"register", name:g("name"), phone, role:g("role"), hash: await hash(g("pass"))});
  if (!res.ok) {
    authMsg.textContent = res.error === "duplicate" ? "الرقم مسجّل من قبل، سجّل الدخول." : "ما قدرنا نسجّل الحساب، جرّب تاني.";
    return;
  }
  saveSession(res.user);
  authMsg.textContent = "تم إنشاء الحساب.";
  authModal.hidden = true; refreshAuthUI(); render();
});

logForm.addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(logForm), g = k => (f.get(k) || "").trim();
  const phone = g("phone").replace(/[^0-9+]/g, "");
  authMsg.textContent = "جاري الدخول…";
  const res = await apiPost({action:"login", phone, hash: await hash(g("pass"))});
  if (!res.ok) { authMsg.textContent = "الرقم أو كلمة السر غلط."; return; }
  saveSession(res.user);
  authMsg.textContent = "أهلًا " + res.user.name;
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
document.getElementById("addForm").addEventListener("submit", async e => {
  e.preventDefault();
  const u = currentUser(); if (!u) return;
  const f = new FormData(e.target), g = k => (f.get(k) || "").trim();
  const listing = {
    ownerId: u.id, seller: g("seller") || u.name, phone: g("phone") || u.phone,
    title: g("title"), price: g("price"), cat: g("cat") || "أخرى",
    desc: g("desc"), media: g("media"), pay: g("pay"), deliver: g("deliver"), city: g("city") || "الدامر",
    emoji: "🛍️"
  };
  await apiPost({action:"addListing", listing});
  const msg =
`طلب فتح نافذة في سوق
البائع: ${listing.seller}
الواتساب: ${listing.phone}
المنتج: ${listing.title}
السعر: ${listing.price}
القسم: ${listing.cat}
الوصف: ${listing.desc}
الصورة/الفيديو: ${listing.media}
الدفع: ${listing.pay}
التوصيل: ${listing.deliver}
المدينة: ${listing.city}`;
  window.open(waLink(OWNER_WA, msg), "_blank");
  addModal.hidden = true;
  serverListings = await apiListings();
  renderCats(); render();
});

async function init(){
  refreshAuthUI(); renderCats(); render();
  serverListings = await apiListings();
  renderCats(); render();
}
init();
