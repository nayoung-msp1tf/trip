(() => {
  // ── DOM
  const $list = document.getElementById("list");   // 탭 내용이 그려지는 영역
  const $title = document.getElementById("title");
  const $headNote = document.getElementById("headnote");   // 제목 오른쪽 안내
  const $nav = document.getElementById("tabs");
  const $popup = document.getElementById("popup");

  const WALLET_URL = "shoebox://";  // Apple 지갑 앱을 여는 비공식 주소
  const isIOS = window.PREVIEW || /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // ── 작은 도우미
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (cond, html) => (cond ? html : "");                    // 조건이 참일 때만 HTML 조각
  const parseDate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const toDateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const monthDay = s => { const d = parseDate(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const titleOf = item => item.name ?? item.title;

  // 지명 글자색: 바르셀로나(주황) · 인천(하늘) · 포르투(초록) — 호텔·항공에서만 사용
  const PLACE_CLASS = { "바르셀로나": "bcn", "인천": "icn", "포르투": "opo" };
  const PLACE_RE = new RegExp(Object.keys(PLACE_CLASS).join("|"), "g");
  const colorPlaces = s => esc(s).replace(PLACE_RE, m => `<span class="${PLACE_CLASS[m]}">${m}</span>`);

  // ── 항공편 연결: [항공]은 flights 목록 그대로, [일정]은 flight id로 같은 항공편의 날짜·제목·팝업 내용을 씀
  const flightById = Object.fromEntries((TRIP.flights || []).map(f => [f.id, f]));
  for (const tab of TRIP.tabs) {
    if (tab.items === "flights") tab.items = TRIP.flights;
    for (const g of tab.groups || []) if (g.items === "flights") g.items = TRIP.flights;
    if (tab.groups) tab.items = tab.groups.flatMap(g => g.items);   // 클릭 번호는 그룹을 이어 붙인 순서
    if (tab.events) tab.events = tab.events.map(ev => {
      const f = flightById[ev.flight];
      return f ? { date: f.date, title: f.name, info: f.info, image: f.image, wallet: f.wallet, ...ev } : ev;
    });
  }
  const tabById = Object.fromEntries(TRIP.tabs.map(t => [t.id, t]));
  const itemsOf = tab => tab.events || tab.items;

  $nav.innerHTML = TRIP.tabs.map(t => `<a href="#${t.id}" data-id="${t.id}">${esc(t.label)}</a>`).join("");
  document.title = TRIP.title;

  // ── 공통 카드: 날짜 · 로고 · 제목/설명 · 시간 · 화살표
  // 날짜 글자색: 공휴일·일요일 빨강, (weekend 옵션이면) 토요일 파랑
  function dateClass(item, weekend) {
    const day = parseDate(item.date).getDay();
    if (item.holiday || (weekend && day === 0)) return " red";
    if (weekend && day === 6) return " blue";
    return "";
  }

  function card(item, index, { plain = false, weekend = false } = {}) {
    const city = item.city && TRIP.cities[item.city];
    const hasPopup = item.info || item.image;
    const title = plain ? esc(titleOf(item)) : colorPlaces(titleOf(item));

    const date = when(item.date, `<span class="date${dateClass(item, weekend)}">${monthDay(item.date)}</span>`);
    const logo = when(item.logo, `<span class="logo">${esc(item.logo)}</span>`);
    const cityLabel = when(city, `<span class="city ${city?.cls}">${city?.label}</span>`);
    const at = when(item.at, `<span class="at">${esc(item.at)}</span>`);
    const sub = when(item.sub, `<span class="sub">${esc(item.sub)}</span>`);
    const time = when(item.time, `<span class="time">${esc(item.time)}</span>`);
    const arrow = when(item.url || hasPopup, `<span class="go">${item.url ? "↗" : "›"}</span>`);

    const name = `<span class="name${item.tentative ? " tent" : ""}">${cityLabel}${at}${title}</span>`;
    const inner = `${date}${logo}<span class="main">${name}${sub}</span>${time}${arrow}`;

    if (item.url) return `<a class="item" href="${esc(item.url)}" target="_blank" rel="noopener">${inner}</a>`;
    if (hasPopup) return `<button class="item" data-i="${index}">${inner}</button>`;
    return `<div class="item">${inner}</div>`;
  }

  // ── 목록 탭
  const notice = tab => when(tab.notice?.length,
    `<div class="notice">${(tab.notice || []).map(line => `<p>${esc(line)}</p>`).join("")}</div>`);
  function renderGroups(tab) {
    let start = 0;
    return tab.groups.map(g => {
      const cards = g.items.map((item, i) => card(item, start + i)).join("");
      start += g.items.length;
      return `<h3 class="sec">${esc(g.title)}</h3>${cards}${notice(g)}`;
    }).join("");
  }
  const renderList = tab => tab.groups ? renderGroups(tab) : (tab.items.length
    ? tab.items.map((item, i) => card(item, i)).join("")
    : `<p class="empty">아직 정리된 내용이 없어요</p>`) + notice(tab);

  // ── 일정 탭: 달력 + 카드
  function calendarDay(day, ev, index, periodClass) {
    const isRed = day.getDay() === 0 || ev?.holiday;
    const classes = [
      isRed ? "sun" : day.getDay() === 6 && "sat",
      ev?.title && "has",
      periodClass
    ].filter(Boolean).join(" ");
    const label = day.getDate() === 1 ? `${day.getMonth() + 1}/1` : day.getDate();
    return ev && (ev.info || ev.image)
      ? `<button class="${classes}" data-i="${index}">${label}</button>`
      : `<span class="${classes}">${label}</span>`;
  }

  function renderSchedule(tab) {
    const indexByDate = Object.fromEntries(tab.events.map((ev, i) => [ev.date, i]));
    const periodOf = dateKey => (tab.periods || []).find(p => dateKey >= p.from && dateKey <= p.to)?.cls;

    const weekdays = "일월화수목금토".split("").map(w => `<b>${w}</b>`).join("");
    let days = "";
    for (let day = parseDate(tab.from), end = parseDate(tab.to); day <= end; day.setDate(day.getDate() + 1)) {
      const dateKey = toDateKey(day);
      const index = indexByDate[dateKey];
      days += calendarDay(day, tab.events[index], index, periodOf(dateKey));
    }
    const cards = tab.events.map((ev, i) => card(ev, i, { plain: true, weekend: true })).join("");
    return `<div class="cal">${weekdays}${days}</div>${cards}`;
  }

  // ── 가이드 탭(맛집/투어/마트/시체스): 도시 전환 + 섹션별 목록
  const selectedCity = {};   // 탭별로 고른 도시
  const today = toDateKey(new Date());
  const todayCity = (TRIP.cityByDate || []).find(p => today >= p.from && today <= p.to)?.city;
  const MUST_LABEL = "⭐ 필수";

  // 링크 값: "0x..:0x.." = 내 구글맵 저장 장소 / "http..." = 그대로 / 그 밖의 글자 = 구글맵 검색
  function placeLink(linkValue, name, cityKey) {
    if (linkValue?.startsWith("0x")) return "https://www.google.com/maps?ftid=" + linkValue;
    if (linkValue?.startsWith("http")) return linkValue;
    if (!linkValue && !cityKey) return "";
    const query = (linkValue || name) + (cityKey ? " " + (TRIP.cities[cityKey]?.en || "") : "");
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
  }

  // 영업시간: 평소 시간 + 앞으로 남은 특별한 날 / 오늘 특별한 날이면 빨간 배지(휴무면 줄을 흐리게)
  // 특별한 날 시간이 평소와 시작이 같으면 "~마감", 마감이 같으면 "시작~"으로 짧게
  function shortHours(value, base) {
    if (value === "휴무" || /,/.test(value) || /,/.test(base)) return value;
    const [bOpen, bClose] = base.split(" · ")[0].split("–");
    const [open, close] = value.split("–");
    if (open === bOpen && close !== bClose) return `~${close}`;
    if (close === bClose && open !== bOpen) return `${open}~`;
    return value;
  }

  function hoursInfo(name) {
    const info = TRIP.hours?.[name];
    if (!info) return { line: "", badge: "", closed: false };
    const base = info.base || "";
    const special = k => shortHours(info[k], base);
    const upcoming = Object.keys(info).filter(k => k !== "base" && k > today).sort()
      .map(k => `${monthDay(k)} ${special(k)}`);
    // 평소 시간 한 줄 + 특별한 날 한 줄. 조각마다 줄바꿈 안 되게 묶어서 "12/26 / ~01:00"처럼 끊기지 않게
    const join = parts => parts.filter(Boolean).map(s => `<span class="nw">${esc(s)}</span>`).join(" · ");
    const baseLine = join(base.split(" · "));
    const specialLine = join(upcoming);
    const todayValue = info[today];
    return {
      line: when(baseLine, `<span class="hours">${baseLine}</span>`) + when(specialLine, `<span class="hours">${specialLine}</span>`),
      badge: when(todayValue, `<span class="today">오늘 ${esc(todayValue && special(today))}</span>`),
      closed: todayValue === "휴무"
    };
  }

  function guideRow(cityKey, [name, note, linkValue, must]) {
    const href = placeLink(linkValue, name, cityKey);
    const hours = hoursInfo(name);
    const noteLine = when(note, `<span class="sub">${esc(note)}</span>`);
    const text = `<span class="main"><span class="name">${esc(name)}</span>${noteLine}${hours.line}</span>`;
    const badges = hours.badge + when(must, `<span class="must">${MUST_LABEL}</span>`);
    const cls = "row" + (hours.closed ? " closed" : "");
    return href
      ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${text}${badges}<span class="go">↗</span></a>`
      : `<div class="${cls}">${text}${badges}</div>`;
  }

  function citySwitch(cityKeys, current) {
    const buttons = cityKeys.map(k => {
      const city = TRIP.cities[k] || { cls: "", label: k };   // 도시 키 오타여도 페이지가 깨지지 않게
      return `<button data-city="${k}" class="${city.cls}${k === current ? " on" : ""}">${city.label}</button>`;
    }).join("");
    return `<div class="seg">${buttons}</div>`;
  }

  function renderGuide(tab) {
    let header = "", cityKey, sections = tab.sections;
    if (tab.cities) {
      const cityKeys = Object.keys(tab.cities);
      const fallback = cityKeys.includes(todayCity) ? todayCity : cityKeys[0];
      cityKey = selectedCity[tab.id] = selectedCity[tab.id] || fallback;
      sections = tab.cities[cityKey];
      if (cityKeys.length > 1) header = citySwitch(cityKeys, cityKey);
    }
    const intro = when(tab.intro?.[cityKey], `<div class="intro">${(tab.intro?.[cityKey] || []).map(line => `<p>${esc(line)}</p>`).join("")}</div>`);
    const body = sections.map(([heading, places]) =>
      `<h3 class="sec">${esc(heading)}</h3><div class="group">${places.map(p => guideRow(cityKey, p)).join("")}</div>`
    ).join("");
    return header + intro + body;
  }

  // ── 환율 탭: 처음 열 때와 새로고침 누를 때만 불러옴 (유럽중앙은행 기준, 실패 시 예비 API)
  const fx = { rate: 0, date: "", fetchedAt: null, loading: false, failed: false, saved: false };
  const FX_KEY = "trip-fx";

  // 마지막으로 받은 환율을 휴대폰에 저장 → 오프라인이면 "저장된 환율"로 표시
  try {
    const saved = JSON.parse(localStorage.getItem(FX_KEY));
    if (saved?.rate) Object.assign(fx, { rate: saved.rate, date: saved.date, fetchedAt: new Date(saved.at), saved: true });
  } catch { /* 저장 공간을 못 쓰는 환경 */ }

  async function getJson(url) {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout?.(5000) });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }

  async function fetchRate() {
    try {
      const data = await getJson("https://api.frankfurter.dev/v1/latest?from=EUR&to=KRW");
      return { rate: data.rates.KRW, date: data.date };
    } catch {
      const data = await getJson("https://open.er-api.com/v6/latest/EUR");
      return { rate: data.rates.KRW, date: new Date(data.time_last_update_unix * 1000).toISOString().slice(0, 10) };
    }
  }

  async function loadFx() {
    fx.loading = true; fx.failed = false; render();
    try {
      Object.assign(fx, await fetchRate(), { fetchedAt: new Date(), saved: false });
      try { localStorage.setItem(FX_KEY, JSON.stringify({ rate: fx.rate, date: fx.date, at: fx.fetchedAt.getTime() })); } catch {}
    } catch {
      fx.failed = true;           // 저장된 환율이 있으면 그대로 보여줌
      fx.saved = !!fx.rate;
    }
    fx.loading = false; render();
  }

  const won = n => Math.round(n).toLocaleString("ko-KR") + "원";

  function fxHeader() {
    if (!fx.rate) return `<div class="fx-meta">${fx.failed ? "환율을 불러오지 못했어요" : "불러오는 중…"}</div>`;
    const rate = fx.rate.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const at = fx.fetchedAt;
    const fetched = when(at, ` · ${at && `${at.getMonth() + 1}/${at.getDate()} ${at.toTimeString().slice(0, 5)}`} 조회`);
    const savedNote = when(fx.saved, `<div class="fx-meta">저장된 환율이에요 (인터넷 연결 시 새로고침)</div>`);
    return `<div class="fx-rate">1 € = ${rate}원</div><div class="fx-meta">기준일 ${fx.date}${fetched}</div>${savedNote}`;
  }

  function renderFx(tab) {
    if (!fx.fetchedOnce && !fx.loading) { fx.fetchedOnce = true; queueMicrotask(loadFx); }
    const button = `<button class="btn fx-btn" data-fx ${when(fx.loading, "disabled")}>${fx.loading ? "불러오는 중…" : "새로고침"}</button>`;
    const rows = tab.amounts.map(n =>
      `<div class="row fx-row"><span class="eur">${n} €</span><span class="krw">${won(n * fx.rate)}</span></div>`).join("");
    return `<div class="fx-card">${fxHeader()}${button}</div>${when(fx.rate, `<div class="group">${rows}</div>`)}`;
  }

  // ── 링크 탭(메모): 큰 버튼 하나. 새 탭 없이 이동해야 아이폰에서 메모 앱으로 바로 열림
  const renderLink = tab =>
    `<div class="link-card"><a class="btn dark" href="${esc(tab.url)}">${esc(tab.button)}</a>` +
    `${(tab.desc || []).map(line => `<p>${esc(line)}</p>`).join("")}</div>`;

  // ── 화면 그리기
  const renderers = { schedule: renderSchedule, list: renderList, guide: renderGuide, fx: renderFx, link: renderLink };

  function render() {
    const tabId = location.hash.slice(1);
    if ($popup.open && tabId !== $list.dataset.tab) $popup.close();
    const tab = tabById[tabId] || TRIP.tabs[0];
    $title.textContent = tab.label;
    $headNote.innerHTML = (tab.headNotice || []).map(line => `<p>${esc(line)}</p>`).join("");
    $list.innerHTML = renderers[tab.type || "list"](tab);
    $list.dataset.tab = tab.id;
    for (const a of $nav.children) a.classList.toggle("on", a.dataset.id === tab.id);
    centerActiveTab();
  }

  // ── 하단 메뉴(Dock): 선택 탭을 가운데로, 본문을 터치하면 숨기고 다시 터치하면 보이기
  const $dock = document.getElementById("dock");
  const $dockHandle = document.getElementById("dock-handle");
  let firstCenter = true;
  function centerActiveTab() {
    const active = $nav.querySelector(".on");
    if (!active) return;
    const left = active.offsetLeft - ($nav.clientWidth - active.offsetWidth) / 2;
    $nav.scrollTo({ left, behavior: firstCenter ? "auto" : "smooth" });
    firstCenter = false;
  }
  const setDockHidden = hidden => {
    $dock.classList.toggle("hidden", hidden);
    $dockHandle.classList.toggle("show", hidden);
  };
  document.addEventListener("click", e => {
    if (e.target.closest("a, button, input, textarea, select, dialog, nav")) return;   // 눌러서 동작하는 곳은 제외
    setDockHidden(!$dock.classList.contains("hidden"));
  });
  $dockHandle.addEventListener("click", () => setDockHidden(false));

  // ── 팝업
  function openPopup(item) {
    const title = $list.dataset.tab === "schedule" ? esc(titleOf(item)) : colorPlaces(titleOf(item));
    const date = when(item.date, `<div class="pop-date">${monthDay(item.date)}</div>`);
    const info = when(item.info, `<dl>${(item.info || []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`);
    const image = when(item.image, `<img src="${esc(item.image)}" alt="">`);
    const wallet = when(item.wallet && isIOS, `<a class="btn dark" href="${WALLET_URL}">Apple 지갑 열기</a>`);
    $popup.innerHTML = `<div class="pop-body">${date}<h2>${title}</h2>${info}${image}${wallet}<button class="btn close">닫기</button></div>`;
    $popup.showModal();
  }

  // ── 클릭은 한 곳에서 처리 (이벤트 위임)
  $list.addEventListener("click", e => {
    if (e.target.closest("[data-fx]")) { loadFx(); return; }

    const cityButton = e.target.closest("[data-city]");
    if (cityButton) { selectedCity[$list.dataset.tab] = cityButton.dataset.city; render(); return; }

    const target = e.target.closest("[data-i]");
    if (!target) return;
    const item = itemsOf(tabById[$list.dataset.tab])[target.dataset.i];
    // 항공 탭의 대한항공 항목: iPhone이면 바로 지갑으로
    if (item.wallet && isIOS && !window.PREVIEW && $list.dataset.tab === "flight") { location.href = WALLET_URL; return; }
    openPopup(item);
  });

  $popup.addEventListener("click", e => {
    if (e.target === $popup || e.target.classList.contains("close")) $popup.close();
  });

  addEventListener("hashchange", render);
  render();

  // ── 오프라인 지원: 서비스워커 등록 (https 사이트에서만)
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
})();
