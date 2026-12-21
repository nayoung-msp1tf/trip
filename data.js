// 여행 데이터 — 내용 수정은 이 파일만 고치면 됩니다.
// 공통 항목 필드 (필요한 것만 쓰면 됨)
//   date: "YYYY-MM-DD"   name/title: 제목      sub: 작은 설명     time: 오른쪽 정렬 시간
//   url: 누르면 이동할 링크      info: [[라벨, 값], ...] 팝업 내용      image: 팝업 이미지
//   wallet: true → iPhone에서 Apple 지갑 열기      logo: 항공사 표시 (글자 1~2자)
//   at: 제목 앞에 붙는 시간
//   탭/그룹의 notice: ["문장", ...] → 목록 아래 빨간 글씨 안내
//   holiday: true → 빨간 날      tentative: true → 미정(연한 회색)      city: "bcn" | "opo"
// guide 탭: cities(도시별) 또는 sections → [섹션 이름, [[이름, 메모?, 링크?, 필수?], ...]]  (필수: true → 오른쪽 ⭐ 필수)
//   링크: "0x..:0x.." = 내 구글맵 저장 장소 / "http..." = 그 주소 / 그 밖의 글자 = 구글맵 검색
//   도시 탭에서 링크가 없으면 이름으로 검색, sections 탭에서는 링크 없음
const TRIP = {
  title: "바르셀로나 여행",
  // 도시: 라벨, 지도 검색용 영문명, 색 클래스
  cities: {
    bcn: { label: "바르셀로나", en: "Barcelona", cls: "bcn" },
    opo: { label: "포르투", en: "Porto", cls: "opo" }
  },
  // 오늘 날짜가 이 기간이면 맛집/투어 첫 화면을 그 도시로 (그 외엔 맨 앞 도시)
  cityByDate: [{ from: "2026-12-29", to: "2026-12-31", city: "opo" }],
  // 항공편: 한 곳에만 적고 [일정]·[항공] 둘 다 여기서 가져다 씀
  flights: [
    {
      id: "ke-out", date: "2026-12-24", logo: "KE", name: "인천 → 바르셀로나", wallet: true,
      info: [["출발", "12:00 인천 터미널 2"], ["도착", "18:55 바르셀로나 터미널 1"], ["소요시간", "14h 55m"]]
    },
    { id: "bcn-opo", date: "2026-12-29", logo: "✈", name: "바르셀로나 → 포르투", image: "img/sample.svg" },
    { id: "opo-bcn", date: "2026-12-31", logo: "✈", name: "포르투 → 바르셀로나", image: "img/sample.svg" },
    {
      id: "ke-in", date: "2027-01-01", logo: "KE", name: "바르셀로나 → 인천", wallet: true,
      info: [["출발", "20:40 바르셀로나 터미널 1"], ["도착", "17:00 (+1) 인천 터미널 2"], ["소요시간", "12h 20m"]]
    }
  ],
  tabs: [
    {
      id: "schedule", label: "일정", type: "schedule",
      from: "2026-12-20", to: "2027-01-02",              // 달력 표시 범위 (일요일 ~ 토요일)
      // 기간별 달력 배경색: bcn 주황 · opo 초록 · icn 하늘
      periods: [
        { from: "2026-12-24", to: "2026-12-28", cls: "bg-bcn" },
        { from: "2026-12-29", to: "2026-12-31", cls: "bg-opo" },
        { from: "2027-01-01", to: "2027-01-01", cls: "bg-bcn" },
        { from: "2027-01-02", to: "2027-01-02", cls: "bg-icn" }
      ],
      // flight: 항공편 id → 제목·날짜·팝업 내용은 flights에서 가져옴
      events: [
        { flight: "ke-out", time: "18:55 도착" },
        { date: "2026-12-25", title: "오전 가우디 투어? 밤 야간 투어?", tentative: true, holiday: true },
        { date: "2026-12-26", title: "저녁 몬주익 언덕 노을 + 분수?", tentative: true },
        { date: "2026-12-27", at: "15:15", title: "사그라다 파밀리아" },
        { date: "2026-12-28", title: "시체스?", tentative: true },
        { flight: "bcn-opo", time: "00:00 도착" },
        { date: "2026-12-30", title: "" },
        { flight: "opo-bcn", time: "00:00 도착" },
        { flight: "ke-in", time: "17:00 (+1) 도착", holiday: true },
        { date: "2027-01-02", title: "인천 도착", time: "17:00 도착" }
      ]
    },
    {
      // 항공 + 호텔 한 탭: groups 순서대로 소제목과 함께 표시 (items: "flights" → 위 flights 목록)
      id: "flight", label: "항공·호텔",
      headNotice: ["바르셀로나 공항 파업 중", "최소 4시간 전 도착하기"],   // 제목 오른쪽 빨간 안내
      groups: [
        { title: "✈️ 항공", items: "flights" },
        {
          title: "🏨 호텔",
          items: [
            { date: "2026-12-24", city: "bcn", name: "H10 Metropolitan", url: "https://maps.app.goo.gl/9oy4hwxUbzLubhc37" },
            { date: "2026-12-29", city: "opo", name: "Porto River Soul Hotel", url: "https://maps.app.goo.gl/7UUo4PkNNANLKCza8" },
            { date: "2026-12-31", city: "bcn", name: "Hotel Midmost", url: "https://maps.app.goo.gl/i3iq1FP7wcW6FXqw7" }
          ]
        }
      ]
    },
    {
      id: "tour", label: "투어", type: "guide",
      intro: { bcn: ["✅ 사그라다 파밀리아 22시 점등", "✅ 몬주익 언덕 + 분수 해질녘"] },   // 도시별 맨 위 안내 문장
      cities: {
        bcn: [
          ["📍 관광", [
            ["사그라다 파밀리아", "가우디 성당 · 박물관도 꼭", "0x12a4a2dcd83dfb93:0x9bd8aac21bc3c950"],
            ["람블라 거리", "메인 거리 · 보케리아 시장도 · 항구 쪽 내리막", "0x12a4a3006c470e19:0xb1f52bbf7a392a8a"],
            ["시우타데야 공원", "큰 공원 · 피크닉 · 온실", "0x12a4a2fd439609e1:0x42386118e65a3d70"],
            ["고딕 지구", "메멘토 투어 18:50", "Barri Gotic"],
            ["몬주익 성", "", "0x12a4a2410a62b137:0xc8f5e88ea67f2d4"],
            ["개선문", "", "0x12a4a2e3366a76a1:0xa9fe2baff53795b1"],
            ["에스파냐 광장", "", "0x12a4a279425a8f21:0x23e0874a0e6110c2"],
            ["캄 노우", "", "0x12a498f576297baf:0x44f65330fe1b04b9"]
          ]]
        ],
        opo: [
          ["📍 관광", [
            ["마제스틱 카페", "100년 넘은 카페", "0xd2464e5a52a2493:0x1dc3afde71cae5f4"],
            ["모루 정원", "해질녘", "0xd2464ddb5fa061f:0x2939ca79bfea34e7"],
            ["가이아 케이블카", "모루 정원 갈 때 타기", "0xd24652075c7073d:0x7891a5e266ae335e"],
            ["렐루 서점", "", "0xd2464e28c5e9a77:0x7f08405ee8a1e44f"],
            ["동 루이스 다리", "", "0xd2464e75cfd46d3:0xc25b40cf99456aab"],
            ["상벤투 역", "", "0xd2464e4756ff947:0x124f921e49a8773e"]
          ]]
        ]
      }
    },
    {
      id: "food", label: "맛집", type: "guide",
      cities: {
        bcn: [
          ["🍳 브런치", [
            ["빌리 브런치", "지점 많음 · 에그 베네딕트", "0x12a4a2ebd9d8b4eb:0x24c3f17375b0a384"],
            ["에그 랩", "The Egg Lab Brunch · 아침으로 추천", "0x12a4a3302bacb5c3:0x5079fd6118575603"],
            ["빌라 베이커리", "바게트 · 하몽", "0x12a4a34363ee4d1b:0x98d34f9465a24ae0"]
          ]],
          ["🍽️ 저녁 식사", [
            ["비니투스", "꿀대구 1 · 로스티드 비프(감자)", "0x12a4a2ed3c08eabf:0x2a82d6b7e7071064", true],
            ["시우다드 콘달", "꿀대구 2", "0x12a4a2f2fb952999:0x9e8658bf28dbb5d6"],
            ["라 플라우타", "꿀대구 3", "0x12a4a28c6c83476d:0x28a617e2f4a7fd85"],
            ["안소이타 보데가", "콘달 대체 · 안심 푸아그라", "0x12a4a3f798996ca9:0xee33e8710ad59143"],
            ["Bar Cañete", "오징어 버거", "0x12a4a258412bcb19:0x1c77b2f8f4cdfb63"],
            ["카사 롤레아", "푸아그라 양파 · 샹그리아 · 미리 예약", "0x12a4a2fb032b8c79:0x45d2629ce4b2b4"],
            ["호텔 로셀론 루프탑 바", "", "0x12a4a2c36df83257:0x66d3f9fdb7618f07"],
            ["끼멧 이 끼멧", "서서 먹는 작은 타파스 바", "0x12a4a25d90a62a6d:0xed40b3f6e292ab38"],
            ["비아나", "퓨전 타파스", "0x12a4a257c5ca6da1:0xc0e1b3be23d02b5b"],
            ["La Candela", "타파스 레스토랑", "0x12a4a2e90c7729e9:0x3697bf182a4f0545"],
            ["7 Portes", "1836년 노포 · 빠에야", "0x12a4a2ffc72fb151:0x9d0d56b040ab06b6"],
            ["Colom", "지중해식 · 빠에야", "0x12a4a257ced5616f:0x6146064f21d2deb1"],
            ["3 Focs", "카탈루냐 요리", "0x12a4a28de24cbba9:0xe50f468c29fccac"],
            ["La Paella de Su", "빠에야 전문", "0x12a4a37100b22071:0xbd5ca7d2d92a9ff8"],
            ["Puertecillo Born", "해산물 골라서 조리", "0x12a4a2fdf058c593:0x2ee6fee9e98b57db"],
            ["La Medusa 73", "해산물 요리", "0x12a4a2858faa9431:0x47adaf7447696ba5"],
            ["L'Antic Forn", "지중해 가정식", "0x12a4a2f5dac409a7:0xefa0da9b4984e457"],
            ["El Xampanyet", "", "0x12a4a2fe8bb2db47:0x7c0703c76612adb8"],
            ["El Glop", "카탈루냐 광장점", "0x12a4a2f1c5dbc5e3:0x610d6bd958f525e6"]
          ]],
          ["🍝 간단 식사", [
            ["로레타의 파스타", "가성비 · 직접 선택 구성 · 바 테이블", "0x12a4a3952317f01d:0xd921bd540c4a543b"]
          ]],
          ["🥖 츄러스", [
            ["츄레리아 마누엘 산 로만", "권혁수 다녀간 곳", "0x12a4a289209e6353:0xf48c3c81bc473e76"],
            ["츄레리아 라이에타나", "누군가의 원픽", "0x12a4a2fa17bfe9c3:0xe713f1f7ce962a33"],
            ["라 파야레사", "신혼부부가 두 번 먹은 곳", "0x12a4a2f7a43519c5:0x6326fa80ffc16cf0"],
            ["그란하 M. 비아데르", "현지인 맛집", "0x12a4a2f65e77a881:0xdc05c4cad93f85d8"]
          ]],
          ["🥐 베이커리", [
            ["호프만 베이커리", "마스카포네 · 달 모양", "0x12a4a2fe71a34223:0xcf83a8c131c62152", true],
            ["빌라 베이커리", "바게트 · 하몽", "0x12a4a34363ee4d1b:0x98d34f9465a24ae0"],
            ["Alfar", "크루아상 · 포블레노우점", "0x12a4a32084205bf7:0xd7d66464fac33203"],
            ["Alfar", "크루아상 · 베르다게르점", "0x12a4a3007a739a85:0x7b75dae981f27ce1"],
            ["Jon Cake", "치즈케이크 전문", "0x12a4a3e8abf54011:0xb008861f4248552", true]
          ]],
          ["🏖️ 바르셀로네타 해변", [
            ["보데비", "보카디요 맛집 · 옆집도 맛있음 · 12시 오픈 맞추기", "0x12a4a2ff6f8ca2a5:0x8ece07e24af682a2"]
          ]]
        ],
        opo: [
          ["🥧 나타", [
            ["나타 스윗 나타", "", "0xd246546eacaa54d:0x997c42c13852df06"],
            ["Castro", "신혼부부가 제일 맛있었다고", "0xd24655531a7a22f:0x45097e2802894768"]
          ]],
          ["🍽️ 저녁 식사", [
            ["Bota & Bira", "티본 · 고추튀김 꼭", "0xd2464e1de8cd947:0x27589735036fd820"],
            ["Postigo do Carvão", "현지인 추천 · 뽈뽀 · 해물밥", "0xd2464e058a94359:0xfdd20e242e54e24d"],
            ["Porto Antigo", "예약하기", "0xd2464dbf79508d9:0x8a64519aeda154e1"],
            ["Novo Paris", "문어튀김 · 해물밥", "0xd2464e482e5488d:0x9ac05695b020a0d1"]
          ]],
          ["🧺 시장", [
            ["볼량 시장", "", "0xd2464e525d70c15:0xf17622db196e7ce9"]
          ]]
        ]
      }
    },
    {
      id: "sitges", label: "시체스", type: "guide",
      sections: [
        ["🚆 기차 R2 Sud (추천)", [
          ["타는 곳", "Passeig de Gràcia 역 · 카탈루냐 광장 역엔 R2 Sud가 안 서요 · 광장에서 걸어서 5~10분", "Passeig de Gracia station Barcelona"],
          ["방향", "Sant Vicenç de Calders 또는 Vilanova i la Geltrú"],
          ["시간", "약 40분 · 15~30분 간격"],
          ["요금", "편도 약 €4.60 (3존) · 빨간 Renfe 발권기에서 Sitges 선택"]
        ]],
        ["🚌 버스 e16 (Mon Bus)", [
          ["타는 곳", "Ronda Universitat 33 · 카탈루냐 광장 바로 옆", "Ronda Universitat 33 Barcelona"],
          ["시간", "약 55분 · 30분 간격"],
          ["내리는 곳", "Av. de Vilanova 14 (Parc Can Robert 앞)", "Avinguda de Vilanova 14 Sitges"]
        ]],
        ["💡 참고", [
          ["시체스 역", "해변 · 구시가지까지 걸어서 5~10분"],
          ["요금 확인", "바뀔 수 있으니 Renfe Rodalies 앱이나 발권기에서 확인"],
          ["지연 시", "R2 Sud가 공사나 파업으로 늦어지면 버스 타기"]
        ]]
      ]
    },
    { id: "transport", label: "교통편", items: [] },
    {
      id: "mart", label: "마트", type: "guide",
      cities: {
        bcn: [
          ["🛒 마트 · 백화점", [
            ["Mercadona", "슈퍼마켓 · 저장 4곳 중 1곳", "0x12a4a2fab7c6246d:0x9fd7eca39aab34c4"],
            ["El Corte Inglés", "지하 2층 · 리워드카드 10% · 비싼 것 먼저 · 프리오랏 와인", "0x12a4a2f16d92b825:0xc8e62e2f8f1fa5b6"],
            ["라 치나타", "올리브오일 · 발사믹 · 핸드크림", "0x12a4a38ac154a6fd:0xa4e40a886bfd44b"],
            ["Club del Gourmet", "고급 식료품", "0x12a4a3001cc39c83:0x906a3747a94b26f9"],
            ["사바테르", "천연비누 · 고딕 지구", "0x12a4a2f9d4b0a2f9:0x5f9c4adb49d0308a"],
            ["Zara", "의류", "0x12a4a2f244df7ae9:0x33a72c7d36453177"],
            ["La Roca Village", "교외 아울렛", "0x12a4c80b3504a2a7:0x933fe40d2603813d"],
            ["라 보케리아", "람블라 시장", "0x12a4a2f7b51e5a01:0x860ac654dc73add5"]
          ]]
        ]
      }
    },
    { id: "fx", label: "환율", type: "fx", amounts: [1, 5, 10, 15, 30, 50, 100] }
  ]
};
