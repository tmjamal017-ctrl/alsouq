const OWNER_WA = "249128894333";
const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const cats = document.getElementById("cats");
let activeCat = "الكل";

const CATS = ["الكل", ...Array.from(new Set(SHOPS.map(s => s.cat)))];
cats.innerHTML = CATS.map(c => `<button class="chip${c===activeCat?' on':''}" data-cat="${c}">${c}</button>`).join("");
cats.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  activeCat = b.dataset.cat;
  document.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
  render();
});

function waLink(num, text){ return "https://wa.me/" + String(num).replace(/[^0-9]/g,"") + "?text=" + encodeURIComponent(text); }

function card(s){
  const media = s.media
    ? (/\.(mp4|webm)$/i.test(s.media)
        ? `<video src="${s.media}" muted autoplay loop playsinline></video>`
        : `<img src="${s.media}" alt="${s.title}" loading="lazy">`)
    : `<div class="prod" aria-hidden="true">${s.emoji || "🛍️"}</div>`;
  const order = waLink(s.wa, `السلام عليكم ${s.seller}، شفت نافذتك «${s.title}» في السوق وأبغي أشتري.`);
  const report = waLink(OWNER_WA, `بلاغ عن نافذة في السوق: ${s.title} — ${s.seller} (${s.city})`);
  return `<article class="window" data-cat="${s.cat}">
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

function render(){
  const q = (document.getElementById("q").value || "").trim();
  const list = SHOPS.filter(s =>
    (activeCat === "الكل" || s.cat === activeCat) &&
    (!q || (s.title + " " + s.seller + " " + s.desc + " " + s.city).includes(q))
  );
  grid.innerHTML = list.map(card).join("");
  empty.hidden = list.length > 0;
}
document.getElementById("q").addEventListener("input", render);
render();

// نموذج فتح نافذة
const modal = document.getElementById("modal");
document.getElementById("addBtn").onclick = () => modal.hidden = false;
document.getElementById("closeBtn").onclick = () => modal.hidden = true;
modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
document.getElementById("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const g = k => (f.get(k) || "").trim();
  const msg =
`طلب فتح نافذة في السوق
البائع: ${g("seller")}
الواتساب: ${g("phone")}
المنتج: ${g("title")}
السعر: ${g("price")}
القسم: ${g("cat")}
الوصف: ${g("desc")}
الصورة/الفيديو: ${g("media")}
الدفع: ${g("pay")}
التوصيل: ${g("deliver")}
المدينة: ${g("city")}`;
  window.open(waLink(OWNER_WA, msg), "_blank");
  modal.hidden = true;
});
