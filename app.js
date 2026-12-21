(() => {
  const $list = document.getElementById("list");
  const $title = document.getElementById("title");
  const $nav = document.getElementById("tabs");
  const $pop = document.getElementById("pop");
  const WALLET = "shoebox://";  // Apple 지갑 앱을 여는 비공식 주소
  const isIOS = window.PREVIEW || /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const byId = Object.fromEntries(TRIP.tabs.map(t => [t.id, t]));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ymd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // 지명 글자색: 바르셀로나(주황) · 인천(하늘) · 포르투(초록)
  const PLACE = { "바르셀로나": "bcn", "인천": "icn", "포르투": "opo" };
  const PLACE_RE = new RegExp(Object.keys(PLACE).join("|"), "g");
  const tint = s => esc(s).replace(PLACE_RE, m => `<span class="${PLACE[m]}">${m}</span>`);
  const md = s => { const d = ymd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };

  $nav.innerHTML = TRIP.tabs.map(t => `<a href="#${t.id}" data-id="${t.id}">${esc(t.label)}</a>`).join("");
  document.title = TRIP.title;

  // ── 공통 카드: 날짜 · 로고 · 제목/설명 · 시간 · 화살표
  function card(it, i, opt = {}) {
    const pop = it.info || it.image;
    const inner =
      (it.date ? `<span class="date${it.holiday ? " red" : ""}">${md(it.date)}</span>` : "") +
      (it.logo ? `<span class="logo">${esc(it.logo)}</span>` : "") +
      `<span class="main"><span class="name${it.tentative ? " tent" : ""}">` +
      (it.city ? `<span class="city ${TRIP.cities[it.city].cls}">${TRIP.cities[it.city].label}</span>` : "") +
      (it.at ? `<span class="at">${esc(it.at)}</span>` : "") + `${opt.plain ? esc(it.name ?? it.title) : tint(it.name ?? it.title)}</span>` +
      (it.sub ? `<span class="sub">${esc(it.sub)}</span>` : "") + `</span>` +
      (it.time ? `<span class="time">${esc(it.time)}</span>` : "") +
      (it.url || pop ? `<span class="go">${it.url ? "↗" : "›"}</span>` : "");
    const cls = "item" + (opt.cls ? " " + opt.cls : "");
    if (it.url) return `<a class="${cls}" href="${esc(it.url)}" target="_blank" rel="noopener">${inner}</a>`;
    if (pop) return `<button class="${cls}" data-i="${i}">${inner}</button>`;
    return `<div class="${cls}">${inner}</div>`;
  }

  const renderList = tab => tab.items.length
    ? tab.items.map(card).join("")
    : `<p class="empty">아직 정리된 내용이 없어요</p>`;

  // ── 일정: 달력 + 카드
  function renderSchedule(tab) {
    const ev = Object.fromEntries(tab.events.map((e, i) => [e.date, i]));
    const period = k => (tab.periods || []).find(p => k >= p.from && k <= p.to)?.cls;
    let cal = `<div class="cal">` + "일월화수목금토".split("").map(w => `<b>${w}</b>`).join("");
    for (let d = ymd(tab.from), end = ymd(tab.to); d <= end; d.setDate(d.getDate() + 1)) {
      const k = key(d), i = ev[k], e = tab.events[i];
      const red = d.getDay() === 0 || e?.holiday;
      const cls = [red ? "sun" : d.getDay() === 6 && "sat", e?.title && "has", period(k)].filter(Boolean).join(" ");
      const label = d.getDate() === 1 ? `${d.getMonth() + 1}/1` : d.getDate();
      cal += e && (e.info || e.image)
        ? `<button class="${cls}" data-i="${i}">${label}</button>`
        : `<span class="${cls}">${label}</span>`;
    }
    return cal + `</div>` + tab.events.map((e, i) => card(e, i, { plain: true, cls: period(e.date) })).join("");
  }

  // ── 가이드(맛집/투어/마트/시체스): 도시 전환 + 섹션별 목록
  const curCity = {};
  const link = (v, name, c) =>
    v && v.startsWith("0x") ? "https://www.google.com/maps?ftid=" + v :          // 내 구글맵 저장 장소
    v && v.startsWith("http") ? v :
    v || c ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${v || name}${c ? " " + TRIP.cities[c].en : ""}`) :
    "";
  const row = c => ([n, note, v]) => {
    const href = link(v, n, c);
    const body = `<span class="main"><span class="name">${esc(n)}</span>${note ? `<span class="sub">${esc(note)}</span>` : ""}</span>`;
    return href
      ? `<a class="row" href="${esc(href)}" target="_blank" rel="noopener">${body}<span class="go">↗</span></a>`
      : `<div class="row">${body}</div>`;
  };
  function renderGuide(tab) {
    let seg = "", c, sections = tab.sections;
    if (tab.cities) {
      const keys = Object.keys(tab.cities);
      c = curCity[tab.id] = curCity[tab.id] || keys[0];
      sections = tab.cities[c];
      if (keys.length > 1) seg = `<div class="seg">${keys.map(k => `<button data-city="${k}" class="${TRIP.cities[k].cls}${k === c ? " on" : ""}">${TRIP.cities[k].label}</button>`).join("")}</div>`;
    }
    return seg + sections.map(([title, rows]) =>
      `<h3 class="sec">${esc(title)}</h3><div class="group">${rows.map(row(c)).join("")}</div>`).join("");
  }

  // ── 환율: 탭을 처음 열 때와 새로고침 누를 때만 불러옴 (유럽중앙은행 기준, 실패 시 예비 API)
  const fx = { rate: 0, date: "", at: null, loading: false, err: false };
  async function loadFx() {
    fx.loading = true; fx.err = false; render();
    try {
      const j = await (await fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=KRW", { cache: "no-store" })).json();
      fx.rate = j.rates.KRW; fx.date = j.date;
    } catch {
      try {
        const j = await (await fetch("https://open.er-api.com/v6/latest/EUR", { cache: "no-store" })).json();
        fx.rate = j.rates.KRW; fx.date = new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10);
      } catch { fx.err = true; }
    }
    fx.at = new Date(); fx.loading = false; render();
  }
  const won = n => Math.round(n).toLocaleString("ko-KR") + "원";
  function renderFx(tab) {
    if (!fx.rate && !fx.loading && !fx.err) queueMicrotask(loadFx);
    const head = fx.rate
      ? `<div class="fx-rate">1 € = ${fx.rate.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}원</div>` +
        `<div class="fx-meta">기준일 ${fx.date} · ${fx.at ? fx.at.toTimeString().slice(0, 5) + " 조회" : ""}</div>`
      : `<div class="fx-meta">${fx.err ? "환율을 불러오지 못했어요" : "불러오는 중…"}</div>`;
    return `<div class="fx-card">${head}<button class="btn fx-btn" data-fx ${fx.loading ? "disabled" : ""}>${fx.loading ? "불러오는 중…" : "새로고침"}</button></div>` +
      (fx.rate ? `<div class="group">${tab.amounts.map(n =>
        `<div class="row fx-row"><span class="eur">${n} €</span><span class="krw">${won(n * fx.rate)}</span></div>`).join("")}</div>` : "");
  }

  const renderers = { schedule: renderSchedule, list: renderList, guide: renderGuide, fx: renderFx };
  const rows = tab => tab.events || tab.items;

  function render() {
    const tab = byId[location.hash.slice(1)] || TRIP.tabs[0];
    $title.textContent = tab.label;
    $list.innerHTML = renderers[tab.type || "list"](tab);
    $list.dataset.tab = tab.id;
    for (const a of $nav.children) a.classList.toggle("on", a.dataset.id === tab.id);
  }

  // ── 팝업 (이벤트 위임 한 곳)
  function open(it) {
    $pop.innerHTML =
      (it.date ? `<div class="pop-date">${md(it.date)}</div>` : "") + `<h2>${$list.dataset.tab === "schedule" ? esc(it.name ?? it.title) : tint(it.name ?? it.title)}</h2>` +
      (it.info ? `<dl>${it.info.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "") +
      (it.image ? `<img src="${esc(it.image)}" alt="">` : "") +
      (it.wallet && isIOS ? `<a class="btn dark" href="${WALLET}">Apple 지갑 열기</a>` : "") +
      `<button class="btn close">닫기</button>`;
    $pop.showModal();
  }
  $list.addEventListener("click", e => {
    if (e.target.closest("[data-fx]")) { loadFx(); return; }
    const s = e.target.closest("[data-city]");
    if (s) { curCity[$list.dataset.tab] = s.dataset.city; render(); return; }
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const it = rows(byId[$list.dataset.tab])[b.dataset.i];
    // 항공 탭의 대한항공 항목: iPhone이면 바로 지갑으로
    if (it.wallet && isIOS && !window.PREVIEW && $list.dataset.tab === "flight") { location.href = WALLET; return; }
    open(it);
  });
  $pop.addEventListener("click", e => {
    if (e.target === $pop || e.target.classList.contains("close")) $pop.close();
  });

  addEventListener("hashchange", render);
  render();
})();
