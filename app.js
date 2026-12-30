(() => {
  const MONTHS = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
  const feed = document.getElementById("feed");
  const statusEl = document.getElementById("status");
  const btn = document.getElementById("refresh");
  const ptr = document.getElementById("ptr");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => /^https:\/\//i.test(u || "") ? u : "";
  const safeImg = u => /^img\/[\w.\-]+$/.test(u || "") ? u : "";

  const dayLabel = iso => {
    const [y, m, d] = String(iso).split("-").map(Number);
    if (!y || !m || !d) return esc(iso);
    return `${d}-${MONTHS[m - 1]}`;
  };
  const dayHeading = iso => {
    const [y] = String(iso).split("-");
    return `${y}-yil ${dayLabel(iso)}`;
  };
  const updatedLabel = iso => {
    const dt = new Date(iso);
    if (isNaN(dt)) return "";
    const hh = String(dt.getHours()).padStart(2, "0"), mm = String(dt.getMinutes()).padStart(2, "0");
    return `Yangilandi: ${dt.getDate()}-${MONTHS[dt.getMonth()]}, ${hh}:${mm}`;
  };

  const card = i => {
    const img = safeImg(i.img), url = safeUrl(i.u);
    const top = img
      ? `<figure><img src="${esc(img)}" alt="${esc(i.t)}"${i.w && i.h ? ` width="${+i.w}" height="${+i.h}"` : ""} loading="lazy" decoding="async"></figure>`
      : `<div class="ph" aria-hidden="true"><b>${esc(i.co)}</b><i>✦</i></div>`;
    return `<article>
${top}
<div class="body">
<div class="meta"><span class="pill">${esc(i.cat)}</span><span class="co">${esc(i.co)}</span><span class="date">${dayLabel(i.date)}</span></div>
<h2>${esc(i.t)}</h2>
<p>${esc(i.d)}</p>
${i.x ? `<div class="try"><b>Sinab ko'ring</b><span>${esc(i.x)}</span></div>` : ""}
${url ? `<a class="src" href="${esc(url)}" target="_blank" rel="noopener">Rasmiy manbani ochish</a>` : ""}
${i.cr ? `<p class="credit">${esc(i.cr)}</p>` : ""}
</div></article>`;
  };

  const render = data => {
    const items = (data.items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    document.getElementById("count").textContent = `${items.length} ta yangilik`;
    document.getElementById("updated").textContent = updatedLabel(data.updated) || "—";
    if (!items.length) { feed.innerHTML = `<p class="empty">Hozircha yangilik yo'q.</p>`; return; }
    let html = "", last = null;
    for (const i of items) {
      if (i.date !== last) { html += `<h3 class="day">${dayHeading(i.date)}</h3>`; last = i.date; }
      html += card(i);
    }
    feed.innerHTML = html;
  };

  let busy = false;
  const load = async (manual) => {
    if (busy) return; busy = true;
    btn.classList.add("spin");
    try {
      const res = await fetch(`news.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      const offline = res.headers.get("x-from-cache") === "1";
      const data = await res.json();
      render(data);
      statusEl.textContent = offline ? "Internet yo'q: oxirgi saqlangan yangiliklar ko'rsatilmoqda." : "";
      try { localStorage.setItem("news", JSON.stringify(data)); } catch (_) {}
    } catch (e) {
      const saved = (() => { try { return JSON.parse(localStorage.getItem("news")); } catch (_) { return null; } })();
      if (saved) render(saved);
      statusEl.textContent = saved ? "Internet yo'q: oxirgi saqlangan yangiliklar ko'rsatilmoqda." : "Yangiliklarni yuklab bo'lmadi. Internetni tekshirib, ↻ tugmasini bosing.";
      if (!saved) feed.innerHTML = "";
    } finally {
      busy = false;
      btn.classList.remove("spin");
      ptr.classList.remove("go");
      ptr.style.transform = "";
    }
  };

  btn.addEventListener("click", () => load(true));
  window.addEventListener("online", () => load(false));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(false); });

  // pull to refresh
  let startY = null, pulled = 0;
  window.addEventListener("touchstart", e => { startY = window.scrollY <= 0 ? e.touches[0].clientY : null; pulled = 0; }, { passive: true });
  window.addEventListener("touchmove", e => {
    if (startY === null) return;
    pulled = Math.max(0, Math.min(120, e.touches[0].clientY - startY));
    ptr.style.transform = `translateY(${pulled - 60}px)`;
  }, { passive: true });
  window.addEventListener("touchend", () => {
    if (startY !== null && pulled > 80) { ptr.classList.add("go"); ptr.style.transform = "translateY(24px)"; load(true); }
    else ptr.style.transform = "";
    startY = null; pulled = 0;
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  load(false);
})();
