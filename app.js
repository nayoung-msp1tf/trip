(() => {
  const $list = document.getElementById("list");
  const $title = document.getElementById("title");
  const $nav = document.getElementById("tabs");
  const byId = Object.fromEntries(TRIP.tabs.map(t => [t.id, t]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // 탭 바는 한 번만 그림
  $nav.innerHTML = TRIP.tabs.map(t => `<a href="#${t.id}" data-id="${t.id}">${esc(t.label)}</a>`).join("");
  document.title = TRIP.title;

  function item(i) {
    const body = `<div class="name">${esc(i.name)}</div>` +
      (i.sub ? `<div class="sub">${esc(i.sub)}</div>` : "") +
      (i.note ? `<div class="note">${esc(i.note)}</div>` : "");
    return i.url
      ? `<a class="item" href="${esc(i.url)}" target="_blank" rel="noopener">${body}<span class="go">↗</span></a>`
      : `<div class="item">${body}</div>`;
  }

  function render() {
    const tab = byId[location.hash.slice(1)] || TRIP.tabs[0];
    $title.textContent = tab.label;
    $list.innerHTML = tab.items.length
      ? tab.items.map(item).join("")
      : `<p class="empty">아직 정리된 내용이 없어요</p>`;
    for (const a of $nav.children) a.classList.toggle("on", a.dataset.id === tab.id);
  }

  addEventListener("hashchange", render);
  render();
})();
