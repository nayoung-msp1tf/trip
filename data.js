// 여행 데이터 — 내용 수정은 이 파일만 고치면 됩니다.
// item: { name, sub?, url?, note? }  (url이 있으면 누를 때 링크로 이동)
const TRIP = {
  title: "바르셀로나 여행",
  tabs: [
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
