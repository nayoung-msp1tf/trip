(() => {
  // ── DOM
  const $list = document.getElementById("list");   // 탭 내용이 그려지는 영역
  const $title = document.getElementById("title");
  const $headNote = document.getElementById("headnote");   // 제목 오른쪽 안내
  const $nav = document.getElementById("tabs");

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

  // ── 동선 지도: 단순화한 구역 그림 위에 숙소 + 번호 점을 점선으로 연결 (그림을 직접 그려서 오프라인 OK)
  const distM = ([a1, o1], [a2, o2]) => {
    const R = 6371000, r = Math.PI / 180, dLa = (a2 - a1) * r, dLo = (o2 - o1) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  function routeMap(item) {
    const M = TRIP.map;
    if (!item.route || !M) return "";
    // 번호는 목록과 같게 (첫 단계부터 1): geo = 실제 좌표(거리·길찾기용), xy = 그림 위치
    const used = item.route.map((s, i) => Array.isArray(s) && { geo: [s[1], s[2]], xy: M.spots[s[3]], n: i + 1 })
      .filter(x => x && x.xy);
    if (used.length < 2) return "";
    const [w, h] = M.size, u = w / 260;   // 화면 1px 크기 (그림 폭 260px 기준)
    const pts = list => list.map(p => p.join(",")).join(" ");

    const sea = M.sea.map(s => `<polygon points="${pts(s)}" fill="#a9d4f5"/>`).join("");
    const areas = M.districts.map(([, color, , edge]) =>
      `<polygon points="${pts(edge)}" fill="${color}" stroke="#fff" stroke-width="${2 * u}" stroke-linejoin="round"/>`).join("");
    const labels = M.districts.map(([name, , [x, y]]) =>
      `<text x="${x}" y="${y}" font-size="${8.5 * u}" font-weight="800" fill="#333" fill-opacity=".7" text-anchor="middle">${esc(name)}</text>`).join("");
    const line = `<polyline points="${pts(used.map(x => x.xy))}" fill="none" stroke="#222" stroke-width="${1.6 * u}" stroke-dasharray="${4 * u} ${3 * u}" stroke-linecap="round"/>`;
    const dots = used.map(({ xy: [x, y], n }) =>
      `<circle cx="${x}" cy="${y}" r="${6.5 * u}" fill="#111" stroke="#fff" stroke-width="${1.3 * u}"/>` +
      `<text x="${x}" y="${y + 2.9 * u}" font-size="${8 * u}" font-weight="700" fill="#fff" text-anchor="middle">${n}</text>`).join("");
    const [hx, hy] = M.hotel;
    const hotelMark = `<rect x="${hx - 7.5 * u}" y="${hy - 7.5 * u}" width="${15 * u}" height="${15 * u}" rx="${4 * u}" fill="#e5484d" stroke="#fff" stroke-width="${1.3 * u}"/>` +
      `<text x="${hx}" y="${hy + 3.3 * u}" font-size="${9 * u}" font-weight="800" fill="#fff" text-anchor="middle">H</text>` +
      `<text x="${hx - 10 * u}" y="${hy + 3 * u}" font-size="${8 * u}" font-weight="800" fill="#e5484d" text-anchor="end" stroke="#fff" stroke-width="${2.5 * u}" paint-order="stroke">숙소</text>`;

    // 거리(직선 x1.3 ≈ 실제 길) · 도보 시간, 구글맵 길찾기
    const walk = item.mode !== "transit";
    const walked = used.slice(0, item.walkStops || (walk ? used.length : 0));   // 걷는 구간
    const meters = walked.slice(1).reduce((s, x, i) => s + distM(walked[i].geo, x.geo), 0) * 1.3;
    const walkText = `도보 ${(meters / 1000).toFixed(1)}km · ${Math.max(5, Math.round(meters / 75 / 5) * 5)}분`;
    const summary = !walk ? "대중교통 이동" : item.walkStops ? `${walkText} → 대중교통` : walkText;
    const ll = x => x.geo.join(",");
    const way = used.slice(1, -1).map(ll).join("|");
    const href = `https://www.google.com/maps/dir/?api=1&origin=${ll(used[0])}&destination=${ll(used.at(-1))}` +
      (way ? `&waypoints=${encodeURIComponent(way)}` : "") + `&travelmode=${walk ? "walking" : "transit"}`;

    return `<div class="route-map"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="동선 지도">` +
      `<rect width="${w}" height="${h}" fill="#f1ede4"/>${sea}${areas}${labels}${line}${hotelMark}${dots}</svg>` +
      `<div class="map-foot"><span>${summary}</span><a href="${href}" target="_blank" rel="noopener">지도에서 보기 ↗</a></div></div>`;
  }

  // 카드를 펼쳤을 때 보이는 내용: 항공 정보 · 동선 · 이미지 · 지갑 버튼
  function detailOf(item) {
    const info = when(item.info, `<dl>${(item.info || []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`);
    // 동선 목록: 모든 단계에 1부터 번호
    const route = when(item.route, `<ol class="route">${(item.route || []).map((step, i) => {
      const text = Array.isArray(step) ? step[0] : step;
      return `<li class="num" data-n="${i + 1}">${esc(text)}</li>`;
    }).join("")}</ol>` + routeMap(item));
    const image = when(item.image, `<img src="${esc(item.image)}" alt="">`);
    const wallet = when(item.wallet && isIOS, `<a class="btn dark" href="${WALLET_URL}">Apple 지갑 열기</a>`);
    return info + route + image + wallet;
  }

  function card(item, index, { plain = false, weekend = false } = {}) {
    const city = item.city && TRIP.cities[item.city];
    const expandable = item.info || item.image || item.route;
    const title = plain ? esc(titleOf(item)) : colorPlaces(titleOf(item));

    const date = when(item.date, `<span class="date${dateClass(item, weekend)}">${monthDay(item.date)}</span>`);
    const logo = when(item.logo, `<span class="logo">${esc(item.logo)}</span>`);
    const cityLabel = when(city, `<span class="city ${city?.cls}">${city?.label}</span>`);
    const at = when(item.at, `<span class="at">${esc(item.at)}</span>`);
    // 일정 카드의 메모(sub)는 펼쳤을 때 카드 안에 보여줌
    const subInDetail = plain && expandable;
    const subLines = [].concat(item.sub || []);   // 메모는 한 줄 또는 여러 줄(배열)
    const sub = when(item.sub && !subInDetail, `<span class="sub">${subLines.map(esc).join("<br>")}</span>`);
    const time = when(item.time, `<span class="time">${esc(item.time)}</span>`);
    const arrow = when(item.url || expandable, `<span class="go">${item.url ? "↗" : "›"}</span>`);

    const name = `<span class="name${item.tentative ? " tent" : ""}">${cityLabel}${at}${title}</span>`;
    const inner = `${date}${logo}<span class="main">${name}${sub}</span>${time}${arrow}`;

    if (item.url) return `<a class="item" href="${esc(item.url)}" target="_blank" rel="noopener">${inner}</a>`;
    if (expandable) return `<div class="exp" data-card="${index}"><button class="item" data-i="${index}">${inner}</button>` +
      `<div class="detail"><div class="detail-in">${when(subInDetail && item.sub, subLines.map(line => `<p class="memo">${esc(line)}</p>`).join(""))}${detailOf(item)}</div></div></div>`;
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
    return ev && (ev.info || ev.image || ev.route)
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
  // 오늘 날짜는 휴대폰 시간대와 상관없이 현지(스페인) 기준. 포르투는 1시간 느리지만 날짜는 자정 전후 1시간만 차이
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const now = Date.now();
  const todayCity = (TRIP.cityByTime || []).find(p => now >= Date.parse(p.from) && now < Date.parse(p.to))?.city;
  const MUST_LABEL = "⭐ 추천";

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

  // 영업 정보 2줄: 운영 시간 / 휴무 정보(정기 휴무 + 앞으로 남은 특별한 날). 키는 구글맵 장소 id
  function hoursInfo(placeId) {
    const info = TRIP.hours?.[placeId];
    if (!info) return { line: "", badge: "", closed: false };
    const [openHours, ...closedDays] = (info.base || "").split(" · ");
    const hasTime = /\d/.test(openHours);   // "임시 휴업 중"처럼 시간이 없으면 휴무 줄로
    const special = k => shortHours(info[k], info.base || "");
    const upcoming = Object.keys(info).filter(k => k !== "base" && k > today).sort()
      .map(k => `${monthDay(k)} ${special(k)}`);
    // 조각마다 줄바꿈 안 되게 묶어서 "12/26 / ~01:00"처럼 끊기지 않게
    const join = parts => parts.filter(Boolean).map(s => `<span class="nw">${esc(s)}</span>`).join(" · ");
    const timeLine = join(hasTime ? [openHours] : []);
    const offLine = join([...(hasTime ? [] : [openHours]), ...closedDays, ...upcoming]);
    const todayValue = info[today];
    return {
      line: when(timeLine, `<span class="hours">${timeLine}</span>`) + when(offLine, `<span class="hours">${offLine}</span>`),
      badge: when(todayValue, `<span class="today">오늘 ${esc(todayValue && special(today))}</span>`),
      closed: todayValue === "휴무"
    };
  }

  function guideRow(cityKey, [name, rawNote, linkValue, mustFlag]) {
    // 구글맵 메모에 "(추천)"이 있으면 추천 배지를 달고, 메모에서는 "(추천)" 글씨를 뺌
    const recommended = /\(추천\)/.test(rawNote || "");
    const note = (rawNote || "").replace(/\(추천\)\s*[,.]?\s*/g, "").trim();
    const must = mustFlag || recommended;
    const href = placeLink(linkValue, name, cityKey);
    const hours = hoursInfo(linkValue);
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
      `<h3 class="sec">${esc(heading)}</h3><div class="group">${places.length ? places.map(p => guideRow(cityKey, p)).join("") : `<div class="row empty">아직 없어요</div>`}</div>`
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

  const BAG_ICON = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path fill="currentColor" d="M5.5 8h13l1 13h-15l1-13Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

  // ── 화면 그리기
  const renderers = { schedule: renderSchedule, list: renderList, guide: renderGuide, fx: renderFx, link: renderLink };

  function render() {
    const tabId = location.hash.slice(1);
    if ($popup?.open) $popup.close();
    const tab = tabById[tabId] || TRIP.tabs[0];
    $title.textContent = tab.label;
    $list.innerHTML = renderers[tab.type || "list"](tab);
    // 쇼핑백 버튼 색 = 지금 고른 도시 색 (바르셀로나 주황, 포르투 초록)
    const cityCls = TRIP.cities[selectedCity[tab.id]]?.cls || "";
    $headNote.innerHTML = tab.headButton
      ? `<button class="head-btn ${cityCls}" data-head aria-label="${esc(tab.headButton.title)}">${BAG_ICON}</button>`
      : (tab.headNotice || []).map(line => `<p>${esc(line)}</p>`).join("");
    $list.dataset.tab = tab.id;
    if ($list.dataset.slide) {
      $list.classList.remove("slide-left", "slide-right");
      void $list.offsetWidth;   // 애니메이션 다시 시작
      $list.classList.add("slide-" + $list.dataset.slide);
      delete $list.dataset.slide;
    }
    for (const a of $nav.children) a.classList.toggle("on", a.dataset.id === tab.id);
    centerActiveTab();
  }

  // ── 하단 메뉴(Dock): 선택 탭을 가운데로, 본문을 터치하면 숨기고 다시 터치하면 보이기
  const $dock = document.getElementById("dock");
  const $dockHandle = document.getElementById("dock-handle");
  let firstCenter = true;
  // 선택 탭이 메뉴 양끝에 걸려 있을 때만 가운데로 옮김.
  // 매번 움직이면 아이폰에서 메뉴가 미끄러지는 동안 다음 터치가 "멈춤"으로 먹혀서 탭이 안 눌린 것처럼 보임
  function centerActiveTab() {
    const active = $nav.querySelector(".on");
    if (!active) return;
    const EDGE_GAP = 40;
    const from = active.offsetLeft - $nav.scrollLeft, to = from + active.offsetWidth;
    const visible = from >= EDGE_GAP && to <= $nav.clientWidth - EDGE_GAP;
    if (!firstCenter && visible) return;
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

  // ── 본문을 좌우로 밀면 이전/다음 탭으로 (메뉴도 같이 따라감)
  // 화면 가장자리에서 시작한 밀기는 아이폰 "뒤로 가기" 제스처라 제외
  const EDGE = 24, MIN_SWIPE = 60;
  let touchStart = null;
  document.addEventListener("touchstart", e => {
    const t = e.touches[0];
    const blocked = e.touches.length > 1 || e.target.closest("nav, .dock-scroll") ||
      t.clientX < EDGE || t.clientX > innerWidth - EDGE;
    touchStart = blocked ? null : { x: t.clientX, y: t.clientY };
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x, dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < MIN_SWIPE || Math.abs(dx) < Math.abs(dy) * 1.5) return;   // 세로 스크롤은 무시
    const ids = TRIP.tabs.map(tab => tab.id);
    const next = ids.indexOf($list.dataset.tab) + (dx < 0 ? 1 : -1);
    if (next < 0 || next >= ids.length) return;
    $list.dataset.slide = dx < 0 ? "left" : "right";   // 넘어가는 방향으로 살짝 미끄러지며 나타남
    location.hash = ids[next];
  }, { passive: true });

  // ── 카드 펼치기/접기 (다시 그리지 않고 클래스만 바꿔서 부드럽게)
  function toggleCard(index, forceOpen) {
    const card = $list.querySelector(`[data-card="${index}"]`);
    if (!card) return;
    const open = forceOpen ?? !card.classList.contains("open");
    card.classList.toggle("open", open);
    if (forceOpen) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ── 제목 오른쪽 버튼 팝업 (예: 마트 쇼핑 리스트)
  const $popup = document.getElementById("popup");
  $headNote.addEventListener("click", e => {
    if (!e.target.closest("[data-head]")) return;
    const tabId = $list.dataset.tab;
    const { title, cities } = tabById[tabId].headButton;
    const city = TRIP.cities[selectedCity[tabId]];
    const items = cities[selectedCity[tabId]] || [];
    const rows = items.map(([name, where, note]) =>
      `<li><b>${esc(name)}</b><span class="where">${esc(where)}</span>${when(note, `<span class="pop-note">${esc(note)}</span>`)}</li>`).join("");
    $popup.innerHTML = `<div class="pop-body"><h2>${esc(title)}${when(city, ` <span class="${city?.cls}">· ${esc(city?.label)}</span>`)}</h2><ul class="shop-list">${rows}</ul><button class="btn close">닫기</button></div>`;
    $popup.showModal();
  });
  $popup.addEventListener("click", e => {
    if (e.target === $popup || e.target.classList.contains("close")) $popup.close();
  });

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
    // 달력 날짜를 누르면 그 날짜 카드를 펼치고 그쪽으로 이동, 카드를 누르면 펼치기/접기
    if (target.closest(".cal")) toggleCard(target.dataset.i, true);
    else toggleCard(target.dataset.i);
  });

  addEventListener("hashchange", render);
  render();

  // ── 오프라인 지원: 서비스워커 등록 (https 사이트에서만)
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
})();
