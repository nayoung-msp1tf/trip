// 여행 데이터 — 내용 수정은 이 파일만 고치면 됩니다.
// list 탭 item: { name, sub?, url?, note? }  (url이 있으면 누를 때 링크로 이동)
// schedule 탭 event: { date: "YYYY-MM-DD", title, info?: [[라벨, 값], ...], wallet?: ".pkpass 주소", holiday?: true(빨간색) }
const TRIP = {
  title: "바르셀로나 여행",
  tabs: [
    {
      id: "schedule", label: "일정", type: "schedule",
      from: "2026-12-20", to: "2027-01-02",   // 달력 표시 범위 (일요일 ~ 토요일)
      events: [
        {
          date: "2026-12-24", title: "인천 → 바르셀로나",
          info: [["출발", "12:00 인천 터미널 2"], ["도착", "18:55 바르셀로나 터미널 1"], ["소요시간", "14h 55m"]],
          wallet: ""
        },
        { date: "2026-12-25", title: "성탄절", holiday: true },
        { date: "2026-12-29", title: "바르셀로나 → 포르투" },
        { date: "2026-12-31", title: "포르투 → 바르셀로나" },
        {
          date: "2027-01-01", title: "바르셀로나 → 인천", holiday: true,
          info: [["출발", "20:40 바르셀로나 터미널 1"], ["도착", "17:00 (+1) 인천 터미널 2"], ["소요시간", "12h 20m"]],
          wallet: ""
        },
        { date: "2027-01-02", title: "인천 도착" }
      ]
    },
    {
      id: "hotel", label: "호텔",
      items: [
        { name: "H10 Metropolitan", sub: "바르셀로나 · 숙소", url: "https://maps.app.goo.gl/rfjYP8ruFYBMynx38" }
      ]
    },
    { id: "flight",    label: "항공",   items: [] },
    { id: "tour",      label: "투어",   items: [] },
    { id: "food",      label: "맛집",   items: [] },
    { id: "sitges",    label: "시체스", items: [] },
    { id: "transport", label: "교통편", items: [] },
    { id: "mart",      label: "마트",   items: [] }
  ]
};
