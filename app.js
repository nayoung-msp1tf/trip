(() => {
  const $list = document.getElementById("list");
  const $title = document.getElementById("title");
  const $nav = document.getElementById("tabs");
  const $pop = document.getElementById("pop");
  // iPhone/iPad에서만 지갑 열기 버튼 표시 (shoebox:// 는 지갑 앱을 여는 비공식 주소)
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const byId = Object.fromEntries(TRIP.tabs.map(t => [t.id, t]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ymd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const md = s => { const d = ymd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };

  // 탭 바는 한 번만 그림
  $nav.innerHTML = TRIP.tabs.map(t => `<a href="#${t.id}" data-id="${t.id}">${esc(t.label)}</a>`).join("");
  document.title = TRIP.title;

  // ── 목록 탭
  function item(i) {
    const body = `<div class="name">${esc(i.name)}</div>` +
      (i.sub ? `<div class="sub">${esc(i.sub)}</div>` : "") +
      (i.note ? `<div class="note">${esc(i.note)}</div>` : "");
    return i.url
      ? `<a class="item" href="${esc(i.url)}" target="_blank" rel="noopener">${body}<span class="go">↗</span></a>`
      : `<div class="item">${body}</div>`;
  }
  const renderList = tab => tab.items.length
    ? tab.items.map(item).join("")
    : `<p class="empty">아직 정리된 내용이 없어요</p>`;

  // ── 일정 탭: 달력 + 목록
  function renderSchedule(tab) {
    const ev = Object.fromEntries(tab.events.map((e, i) => [e.date, i]));
    let cal = `<div class="cal">` + "일월화수목금토".split("").map(w => `<b>${w}</b>`).join("");
    for (let d = ymd(tab.from), end = ymd(tab.to); d <= end; d.setDate(d.getDate() + 1)) {
      const k = key(d), i = ev[k];
      const red = d.getDay() === 0 || (i !== undefined && tab.events[i].holiday);
      const cls = [red && "sun", !red && d.getDay() === 6 && "sat", i !== undefined && "has"].filter(Boolean).join(" ");
      const label = d.getDate() === 1 ? `${d.getMonth() + 1}/1` : d.getDate();
      cal += i !== undefined
        ? `<button class="${cls}" data-ev="${i}">${label}</button>`
        : `<span class="${cls}">${label}</span>`;
    }
    cal += `</div>`;
    const rows = tab.events.map((e, i) =>
      `<button class="item ev" data-ev="${i}"><span class="date${e.holiday ? " red" : ""}">${md(e.date)}</span>` +
      `<span class="name">${esc(e.title)}</span>${e.info ? `<span class="go">›</span>` : ""}</button>`).join("");
    return cal + rows;
  }

  const renderers = { schedule: renderSchedule, list: renderList };

  function render() {
    const tab = byId[location.hash.slice(1)] || TRIP.tabs[0];
    $title.textContent = tab.label;
    $list.innerHTML = renderers[tab.type || "list"](tab);
    $list.dataset.tab = tab.id;
    for (const a of $nav.children) a.classList.toggle("on", a.dataset.id === tab.id);
  }

  // ── 팝업 (이벤트 위임 한 곳에서 처리)
  $list.addEventListener("click", e => {
    const b = e.target.closest("[data-ev]");
    if (!b) return;
    const ev = byId[$list.dataset.tab].events[b.dataset.ev];
    if (!ev.info) return;
    $pop.innerHTML =
      `<div class="pop-date">${md(ev.date)}</div><h2>${esc(ev.title)}</h2>` +
      `<dl>${ev.info.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` +
      (ev.wallet ? `<a class="wallet" href="${esc(ev.wallet)}">Apple 지갑에 추가</a>`
        : isIOS ? `<a class="wallet" href="shoebox://">Apple 지갑 열기</a>` : "") +
      `<button class="close" value="close">닫기</button>`;
    $pop.showModal();
  });
  $pop.addEventListener("click", e => {
    if (e.target === $pop || e.target.classList.contains("close")) $pop.close();
  });

  addEventListener("hashchange", render);
  render();
})();
