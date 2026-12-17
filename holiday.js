/* ============================================================
   육아한눈 · holiday.js — 2027년 공휴일·황금연휴 & 연차 최적화 계산기

   근거
   - 우주항공청 「2027년 월력요항」 발표 보도자료(2026. 6. 29.)
     → 관공서 공휴일 72일, 주 5일제 휴일 119일, 3일 이상 연휴 10번,
       설날 2.7.(일), 추석 9.15.(수), 부처님오신날 5.13.(목)
   - 「관공서의 공휴일에 관한 규정」(대통령령 제36290호, 2026. 4. 30. 공포,
     2026. 5. 1. 시행) 제2조(공휴일)·제3조(대체공휴일)
     → 2026년 개정으로 노동절(5.1.)·제헌절(7.17.)이 공휴일이 되었고
       두 날 모두 대체공휴일 적용 대상
   - 대체공휴일 7일: 2.9.(설날) · 5.3.(노동절) · 7.19.(제헌절) · 8.16.(광복절)
     · 10.4.(개천절) · 10.11.(한글날) · 12.27.(기독탄신일)

   ※ 계산은 브라우저 안에서만 이루어지며 입력값은 서버로 보내지 않습니다.
   ※ 임시공휴일·선거일은 확정된 것이 없어 넣지 않았습니다. 정부가 지정하면
      실제 휴일이 늘어날 수 있습니다.
   ============================================================ */
(function (root) {
  'use strict';

  var YEAR = 2027;

  /* ── 2027년 법정공휴일 (일요일 제외, 이름이 붙은 24일) ───────── */
  var HOLIDAYS = [
    { date: '2027-01-01', name: '신정',        kind: 'day',      note: '1월 1일' },
    { date: '2027-02-06', name: '설날 연휴',   kind: 'lunar',    note: '음력 12월 말일 · 토요일' },
    { date: '2027-02-07', name: '설날',        kind: 'lunar',    note: '음력 1월 1일 · 일요일' },
    { date: '2027-02-08', name: '설날 연휴',   kind: 'lunar',    note: '음력 1월 2일' },
    { date: '2027-02-09', name: '대체공휴일',  kind: 'sub',      note: '설날이 일요일과 겹침', from: '설날' },
    { date: '2027-03-01', name: '삼일절',      kind: 'national', note: '국경일' },
    { date: '2027-05-01', name: '노동절',      kind: 'day',      note: '토요일 · 2026년부터 공휴일' },
    { date: '2027-05-03', name: '대체공휴일',  kind: 'sub',      note: '노동절이 토요일과 겹침', from: '노동절' },
    { date: '2027-05-05', name: '어린이날',    kind: 'day',      note: '수요일' },
    { date: '2027-05-13', name: '부처님오신날', kind: 'lunar',   note: '음력 4월 8일' },
    { date: '2027-06-06', name: '현충일',      kind: 'day',      note: '일요일 · 대체공휴일 없음' },
    { date: '2027-07-17', name: '제헌절',      kind: 'national', note: '토요일 · 2026년부터 공휴일' },
    { date: '2027-07-19', name: '대체공휴일',  kind: 'sub',      note: '제헌절이 토요일과 겹침', from: '제헌절' },
    { date: '2027-08-15', name: '광복절',      kind: 'national', note: '일요일' },
    { date: '2027-08-16', name: '대체공휴일',  kind: 'sub',      note: '광복절이 일요일과 겹침', from: '광복절' },
    { date: '2027-09-14', name: '추석 연휴',   kind: 'lunar',    note: '음력 8월 14일' },
    { date: '2027-09-15', name: '추석',        kind: 'lunar',    note: '음력 8월 15일' },
    { date: '2027-09-16', name: '추석 연휴',   kind: 'lunar',    note: '음력 8월 16일' },
    { date: '2027-10-03', name: '개천절',      kind: 'national', note: '일요일' },
    { date: '2027-10-04', name: '대체공휴일',  kind: 'sub',      note: '개천절이 일요일과 겹침', from: '개천절' },
    { date: '2027-10-09', name: '한글날',      kind: 'national', note: '토요일' },
    { date: '2027-10-11', name: '대체공휴일',  kind: 'sub',      note: '한글날이 토요일과 겹침', from: '한글날' },
    { date: '2027-12-25', name: '기독탄신일',  kind: 'day',      note: '토요일' },
    { date: '2027-12-27', name: '대체공휴일',  kind: 'sub',      note: '기독탄신일이 토요일과 겹침', from: '기독탄신일' }
  ];

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var MONTH_KO = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

  /* ── 시즌별 가볼 만한 곳 ──────────────────────────────────────
     months: 추천 시기(월), tags: 추천 대상
     why: 그 시즌에 좋은 이유 / tip: 이동·준비 팁
     ※ 운영시간·요금·행사 일정은 해마다 달라지므로 방문 전 공식 안내 확인  */
  var SEASONS = [
    {
      id: 'newyear', label: '새해 · 한겨울', when: '1월 1일~3일 (연차 0일, 3일)',
      months: [1], runs: ['2027-01-01'],
      places: [
        { name: '대관령 양떼목장', region: '강원 평창', tags: ['아이 동반', '커플'],
          why: '해발 약 920m 고원이 눈에 덮이면 1.2km 순환 산책로를 따라 설원 능선이 이어집니다. 겨울에는 방목을 마친 양들이 축사에 있어 먹이 주기 체험으로 만납니다.',
          tip: '겨울철 09:00~17:00, 매표 마감 16:00. 36개월 미만 영유아는 무료라 아기 동반 부담이 적습니다. 눈길이 얼면 미끄럽습니다(입장료 대인 9,000원·소인 7,000원, 2026년 12월 기준).' },
        { name: '알펜시아 스키장', region: '강원 평창', tags: ['아이 동반', '커플'],
          why: '숙소와 슬로프가 한자리에 있어 첫 스키·눈썰매 나들이에 동선이 짧습니다.',
          tip: '리조트 셔틀과 장비 렌털 운영 여부를 예약 전에 확인하세요. 대관령 양떼목장과 차로 20분 안쪽이라 1박 2일 코스로 묶기 좋습니다.' },
        { name: '코엑스 아쿠아리움', region: '서울 강남', tags: ['아이 동반'],
          why: '한겨울 실내에서 유모차로 돌 수 있는 대형 수족관입니다. 바깥이 추운 1월에 반나절 일정으로 안전합니다.',
          tip: '지하철 2호선 삼성역·9호선 봉은사역과 실내로 이어집니다. 주말은 개장 직후 입장이 가장 여유롭습니다.' }
      ]
    },
    {
      id: 'seollal', label: '설날 연휴', when: '2월 6일~9일 (연차 0일, 4일)',
      months: [2], runs: ['2027-02-06'],
      places: [
        { name: '강릉 안목해변 커피거리 · 경포호', region: '강원 강릉', tags: ['아이 동반', '커플'],
          why: '겨울 동해 바다와 호수를 한 번에 보는 코스입니다. 설 연휴에 가족이 모여 하루 정도 움직이기 좋은 거리입니다.',
          tip: 'KTX 강릉선으로 강릉역까지 온 뒤 시내버스나 렌터카로 이동합니다. 설날 당일은 문을 닫는 가게가 많아 전날·다음 날에 배치하세요.' },
        { name: '경주 황리단길 · 불국사', region: '경북 경주', tags: ['아이 동반', '힐링'],
          why: '한겨울에도 사람이 덜 몰려 유적을 천천히 볼 수 있습니다. 황리단길은 카페와 식당이 모여 있어 아이와 중간 휴식이 쉽습니다.',
          tip: 'KTX 신경주역에서 버스나 택시로 시내까지 이동합니다. 설 연휴에는 식당 영업 여부를 미리 확인하세요.' }
      ]
    },
    {
      id: 'earlyspring', label: '삼일절 · 늦겨울', when: '2월 27일~3월 1일 (연차 0일, 3일)',
      months: [2, 3, 4], runs: ['2027-02-27'],
      places: [
        { name: '광양 매화마을', region: '전남 광양', tags: ['커플', '힐링'],
          why: '평년 기준 3월 초순이 매화 절정입니다. 삼일절 연휴가 매화 철과 겹치는 해에 맞춰 가기 좋습니다.',
          tip: '주차장에서 마을까지 오르막이 이어져 유모차보다 아기띠가 편합니다. 개화 시기는 해마다 달라 출발 전 개화 상황을 확인하세요.' },
        { name: '구례 산수유마을', region: '전남 구례', tags: ['커플', '힐링'],
          why: '평년 기준 3월 중순, 마을 전체가 노란 산수유로 물듭니다. 지리산 자락이라 봄바람이 늦게까지 서늘합니다.',
          tip: '마을 안 길이 좁아 주차 후 걸어 다니는 편이 빠릅니다. 겹쳐 입을 옷을 챙기세요.' },
        { name: '수원 화성', region: '경기 수원', tags: ['아이 동반', '커플'],
          why: '성곽을 따라 걷는 길이 완만해 유모차로도 돌 수 있습니다. 3월 초 수도권에서 반나절 나들이로 부담이 없습니다.',
          tip: '수원역에서 버스로 화성행궁 쪽으로 이동합니다. 행궁동 골목에 식당·카페가 모여 있습니다.' }
      ]
    },
    {
      id: 'may', label: '5월 가정의 달', when: '5월 1~3일 · 5월 5일 · 5월 13일',
      months: [5], runs: ['2027-05-01', '2027-05-05', '2027-05-13'],
      places: [
        { name: '에버랜드', region: '경기 용인', tags: ['아이 동반'],
          why: '어린이날 전후로 가족 단위 방문이 가장 많은 시기입니다. 수도권에서 당일로 다녀오기 좋습니다.',
          tip: '주차와 입장권을 미리 예약하고 개장 직후에 들어가면 인기 시설 대기가 짧습니다. 유아용 놀이터와 수유실 위치를 먼저 확인하세요.' },
        { name: '서울 어린이대공원', region: '서울 광진', tags: ['아이 동반'],
          why: '공원 입장이 무료이고 동물원·놀이시설이 한곳에 있어 어린이날에 반나절로 충분합니다.',
          tip: '지하철 5호선·7호선 어린이대공원역에서 바로 이어집니다. 5월 5일은 오전이 상대적으로 덜 붐빕니다.' },
        { name: '조계사 연등 · 종로 연등행렬', region: '서울 종로', tags: ['힐링', '커플'],
          why: '부처님오신날 무렵 조계사와 청계천 일대에 전통등이 걸리고, 연등회 연등행렬이 종로를 지납니다. 연등회는 유네스코 인류무형문화유산입니다.',
          tip: '행사 날짜는 해마다 부처님오신날 전후 주말로 정해지니, 그해 일정을 확인하고 가세요. 지하철 1호선 종각역·3호선 안국역에서 도보권입니다.' }
      ]
    },
    {
      id: 'earlysummer', label: '초여름 · 현충일', when: '6월 5일~6일 (연차 0일, 2일)',
      months: [6], runs: ['2027-06-05'],
      places: [
        { name: '국립서울현충원', region: '서울 동작', tags: ['아이 동반', '힐링'],
          why: '현충일 당일 추모 분위기 속에 아이와 함께 걷기 좋은 곳입니다. 6월 초 숲길이 짙은 초록입니다.',
          tip: '현충일 오전에는 참배객이 많습니다. 지하철 4호선·9호선 동작역에서 도보로 이어집니다.' },
        { name: '서울숲 · 뚝섬한강공원', region: '서울 성동', tags: ['아이 동반', '커플'],
          why: '초여름 한강 바람과 숲 그늘이 함께 있어 유모차 산책에 좋습니다. 사슴 방사장과 놀이터가 있습니다.',
          tip: '수인분당선 서울숲역에서 바로 이어집니다. 주말 오후는 주차 대기가 길어 대중교통이 빠릅니다.' },
        { name: '아침고요수목원', region: '경기 가평', tags: ['커플', '힐링'],
          why: '6월 초 정원이 가장 짙어지는 시기입니다. 계곡 옆 산책로라 초여름에도 덥지 않습니다.',
          tip: '대중교통보다 차가 편합니다. 주차장에서 정원까지 완만한 오르막이 있어 유모차는 큰 바퀴가 유리합니다.' }
      ]
    },
    {
      id: 'summer', label: '여름휴가 · 제헌절·광복절', when: '7월 17~19일 · 8월 14~16일',
      months: [7, 8], runs: ['2027-07-17', '2027-08-14'],
      places: [
        { name: '양양 낙산사 · 낙산해변', region: '강원 양양', tags: ['아이 동반', '커플'],
          why: '동해 바다를 바로 앞에 둔 사찰과 해변이 이어집니다. 7월 중순부터 피서객이 늘고, 8월에는 해수욕과 일출을 함께 볼 수 있습니다.',
          tip: '동서울터미널·강남에서 양양행 시외버스가 있습니다. 절에서 해변까지 내려가는 길이 가팔라 유모차보다 아기띠가 편합니다.' },
        { name: '무주 덕유산 리조트', region: '전북 무주', tags: ['아이 동반', '힐링'],
          why: '여름에는 곤돌라를 타고 해발 1,500m 안팎의 서늘한 능선을 오를 수 있습니다. 7월 말~8월 초 무더위를 피하기 좋습니다.',
          tip: '곤돌라 운행 시간과 날씨에 따른 운휴 여부를 확인하세요. 리조트 숙소와 워터파크를 함께 쓰는 일정이 일반적입니다.' },
        { name: '해운대 · 광안리 해수욕장', region: '부산', tags: ['커플', '아이 동반'],
          why: '8월 중순이 해수욕과 야경이 함께 좋은 시기입니다. 광안대교 야경은 밤 일정으로 따로 잡기 좋습니다.',
          tip: 'KTX 부산역에서 지하철로 이동하고, 해운대·광안리 모두 역에서 도보권입니다. 8월 초·중순 주차는 사실상 어렵습니다.' },
        { name: '경포해변 · 경포호', region: '강원 강릉', tags: ['아이 동반', '커플'],
          why: '바다와 호수를 오가며 하루를 보낼 수 있습니다. 수도권에서 KTX로 2시간 안팎이라 2박 3일 휴가에 맞습니다.',
          tip: 'KTX 강릉역에서 버스로 해변까지 이동합니다. 해수욕장 개장·운영 기간은 해마다 공지가 다릅니다.' },
        { name: '대천해수욕장', region: '충남 보령', tags: ['아이 동반'],
          why: '수도권에서 가장 가까운 대형 해수욕장 중 하나라 광복절 짧은 연휴에 차로 다녀오기 좋습니다.',
          tip: '장항선 대천역에서 버스로 이동합니다. 연휴에는 오전 9시 이전 도착이 주차에 유리합니다.' }
      ]
    },
    {
      id: 'chuseok', label: '추석 · 초가을', when: '9월 14일~16일 (연차 0일, 3일)',
      months: [9], runs: ['2027-09-14'],
      places: [
        { name: '전주 한옥마을', region: '전북 전주', tags: ['아이 동반', '커플'],
          why: '추석 연휴에 한복 입고 걷기 좋은 골목입니다. 늦여름 더위가 꺾이는 시기라 낮 이동이 편합니다.',
          tip: 'KTX 전주역에서 버스로 이동합니다. 연휴에는 주차장이 일찍 차니 대중교통이 낫습니다.' },
        { name: '안동 하회마을', region: '경북 안동', tags: ['아이 동반', '힐링'],
          why: '낙동강이 감싸는 전통 마을로, 초가을 강바람과 함께 걸을 수 있습니다. 추석에 전통 분위기를 느끼기 좋습니다.',
          tip: '마을 입장은 유료이고 관람 시간이 정해져 있어 도착 전에 확인하세요. 안동 시외버스터미널에서 버스로 이동합니다.' },
        { name: '한국민속촌', region: '경기 용인', tags: ['아이 동반'],
          why: '추석 연휴에 전통 민속 체험 프로그램을 운영해 온 곳입니다. 수도권에서 당일로 다녀오기 좋습니다.',
          tip: '연휴 프로그램과 운영 시간은 해마다 달라 공지로 확인하세요. 유모차 대여가 가능합니다.' }
      ]
    },
    {
      id: 'autumn', label: '가을 · 개천절·한글날', when: '10월 2~4일 · 10월 9~11일',
      months: [10, 11], runs: ['2027-10-02', '2027-10-09'],
      places: [
        { name: '설악산 권금성 케이블카', region: '강원 속초', tags: ['커플', '힐링'],
          why: '산림청 단풍 예측 기준으로 10월 초 강원 북부 산지부터 물들기 시작합니다. 설악산 절정은 보통 10월 중·하순이라 10월 초 연휴에는 초입 단풍을 봅니다.',
          tip: '케이블카는 대기가 길어 개장 직후나 평일 오전이 낫습니다. 산행 없이 권금성 전망대만 다녀오는 코스도 있습니다.' },
        { name: '하늘공원 억새밭', region: '서울 마포', tags: ['커플', '힐링'],
          why: '10월 중·하순이 억새 절정입니다. 해 질 무렵 은빛 억새와 노을이 겹칩니다.',
          tip: '6호선 월드컵경기장역에서 도보 30~40분, 언덕이라 유모차보다 아기띠가 편합니다. 난지천공원 주차장에서 맹꽁이 전기차를 타고 오를 수도 있습니다.' },
        { name: '경복궁 야간관람', region: '서울 종로', tags: ['커플', '힐링'],
          why: '해마다 봄·가을 두 차례 야간관람을 운영합니다. 조명 아래 경회루와 근정전을 보는 코스입니다.',
          tip: '사전 인터넷 예매가 필수에 가깝습니다(1일 3,000매, 1인 4매, 관람료 3,000원, 2026년 하반기 기준). 월·화요일은 운영하지 않고, 만 6세 이하와 한복 착용자는 무료입니다.' },
        { name: '남이섬', region: '강원 춘천', tags: ['커플', '아이 동반'],
          why: '10월 중순부터 은행나무길이 노랗게 물듭니다. 섬 전체가 평지라 유모차로 돌기 좋습니다.',
          tip: '선착장에서 배로 입장하며, 주차 후 도보 이동입니다. 단풍철 주말에는 입장 대기가 길어 오전이 낫습니다.' }
      ]
    },
    {
      id: 'yearend', label: '연말 · 성탄', when: '12월 25일~27일 (연차 0일, 3일)',
      months: [12], runs: ['2027-12-25'],
      places: [
        { name: '롯데월드 어드벤처', region: '서울 송파', tags: ['아이 동반', '커플'],
          why: '연말 시즌 장식과 퍼레이드가 실내에서 이어져 한겨울에도 아이와 하루를 보내기 좋습니다.',
          tip: '지하철 2호선·8호선 잠실역과 바로 이어집니다. 연말 주말은 오전 입장이 대기에서 유리합니다.' },
        { name: '제주 감귤 체험', region: '제주', tags: ['아이 동반', '커플'],
          why: '12월은 노지 감귤 수확이 끝물로 이어지는 시기라 체험 농가가 아이와 함께하기 좋습니다.',
          tip: '항공으로 들어가 렌터카를 쓰는 일정이 일반적입니다. 체험 농가는 예약제가 많아 미리 확인하세요.' },
        { name: '청계천 · 광화문 연말 조명', region: '서울 종로', tags: ['커플', '힐링'],
          why: '12월 도심 하천과 광장에 연말 조명이 들어옵니다. 실내외를 오가며 짧게 걷기 좋습니다.',
          tip: '5호선 광화문역·1호선 종각역에서 도보권입니다. 조명 점등 기간은 해마다 달라 공지를 확인하세요.' }
      ]
    }
  ];

  /* ── 일본 2027년 공휴일 (겹치는 연휴 확인용) ────────────────── */
  var JP_HOLIDAYS = [
    { date: '2027-01-01', name: '元日' }, { date: '2027-01-11', name: '성인의 날' },
    { date: '2027-02-11', name: '건국기념일' }, { date: '2027-02-23', name: '천황탄생일' },
    { date: '2027-03-21', name: '춘분의 날' }, { date: '2027-03-22', name: '대체휴일' },
    { date: '2027-04-29', name: '쇼와의 날' },
    { date: '2027-05-03', name: '헌법기념일' }, { date: '2027-05-04', name: '미도리의 날' },
    { date: '2027-05-05', name: '어린이날' },
    { date: '2027-07-19', name: '바다의 날' }, { date: '2027-08-11', name: '산의 날' },
    { date: '2027-09-20', name: '경로의 날' }, { date: '2027-09-23', name: '추분의 날' },
    { date: '2027-10-11', name: '스포츠의 날' },
    { date: '2027-11-03', name: '문화의 날' }, { date: '2027-11-23', name: '근로감사의 날' }
  ];

  /* 한·일 공휴일이 겹치는 3일 이상 연휴 (일본은 4/29~5/5 골든위크, 8/13~16 오봉 관행) */
  var CROSS_OVERLAPS = [
    { start: '2027-05-01', end: '2027-05-05', kr: '노동절 연휴', jp: '골든위크', note: '일본도 5월 1~5일이 최장 5연휴라 항공·숙소가 가장 비쌉니다.' },
    { start: '2027-07-17', end: '2027-07-19', kr: '제헌절 연휴', jp: '바다의 날 3연휴', note: '일본 바다의 날(7월 19일)과 겹칩니다.' },
    { start: '2027-10-09', end: '2027-10-11', kr: '한글날 연휴', jp: '스포츠의 날 3연휴', note: '일본 스포츠의 날(10월 11일)과 겹칩니다.' }
  ];

  /* ── 연휴로 다녀오는 일본 ────────────────────────────────────
     fit: '딱 맞음' | '연차 필요' | '성수기 주의' */
  var JP_TRIPS = [
    {
      id: 'sapporo', title: '삿포로 · 니세코', region: '홋카이도',
      align: '설날 2월 6~9일', fit: '딱 맞음', tags: ['아이 동반', '커플'],
      why: '삿포로 눈축제는 보통 2월 초순에 열립니다. 오도리공원 눈 조형과 스스키노 거리를 하루에 볼 수 있고, 니세코와 노보리베쓰 온천을 2박 3일로 묶기 좋습니다.',
      tip: '김포~신치토세 직항은 2시간 30분 안팎입니다. 눈축제 기간에는 숙소가 1년 전부터 차니 3~4개월 전에는 예약하세요. 방한 장갑·방수 부츠가 필수입니다.'
    },
    {
      id: 'tokyo-ume', title: '도쿄 · 하코네', region: '간토',
      align: '삼일절 2월 27일~3월 1일', fit: '연차 필요', tags: ['아이 동반', '커플'],
      why: '3월 초는 벚꽃보다 매화(우메) 철입니다. 도쿄 근교 온천과 하코네를 묶으면 짧은 연휴에도 일정이 찹니다.',
      tip: '도쿄 벚꽃은 보통 3월 말~4월 초라 삼일절 연휴에는 이릅니다. 벚꽃을 보려면 연차 4~5일을 붙여 3월 말로 잡으세요. 일본도 3월 20~22일이 연휴입니다.'
    },
    {
      id: 'kyoto-sakura', title: '도쿄 · 교토 벚꽃', region: '간토·간사이',
      align: '4월 초 (한국 공휴일 없음)', fit: '연차 필요', tags: ['커플', '힐링'],
      why: '교토 철학의 길·마루야마공원, 도쿄 우에노공원·치도리가후치가 4월 초순 절정입니다. 2027년 4월에는 한국 공휴일이 없어 연차로만 만들 수 있습니다.',
      tip: '벚꽃 시즌은 일본에서도 최고 성수기라 항공·숙소가 2배 가까이 오릅니다. 개화 예상은 1월 말 발표되니 그 뒤에 날짜를 확정하세요.'
    },
    {
      id: 'osaka-gw', title: '오사카 · 후쿠오카', region: '간사이·규슈',
      align: '5월 1~9일 (연차 붙이기)', fit: '성수기 주의', tags: ['아이 동반', '커플'],
      why: '유니버설 스튜디오 재팬과 후쿠오카 하카타·텐진은 아이와 2박 3일로 다니기 좋습니다. 부산에서 배로도 갈 수 있습니다.',
      tip: '5월 1~5일은 일본 골든위크 5연휴라 항공·숙소가 가장 비쌉니다. 같은 연차라면 5월 13~16일(부처님오신날 연휴)로 미루는 편이 쌈니다.'
    },
    {
      id: 'okinawa', title: '오키나와', region: '오키나와',
      align: '광복절 8월 14~16일', fit: '성수기 주의', tags: ['아이 동반', '커플'],
      why: '8월 중순은 해수욕과 스노클링이 가장 좋은 시기입니다. 리조트 풀과 바다를 오가며 아이와 머무는 일정이 많습니다.',
      tip: '8월 13~16일은 일본 오봉 연휴라 일본 국내선까지 만원입니다. 항공·숙소는 4~5개월 전에 잡고, 태풍철이라 일정에 여유를 두세요.'
    },
    {
      id: 'kyoto-autumn', title: '교토 · 오사카 (추석)', region: '간사이',
      align: '추석 9월 14~16일', fit: '딱 맞음', tags: ['커플', '힐링'],
      why: '9월 중순은 늦더위가 꺾이고 사람이 덜 몰리는 시기입니다. 교토 기온·청수사, 오사카 도톤보리를 3박 4일로 둘러보기 좋습니다.',
      tip: '일본 9월 연휴는 9월 18~20일(경로의 날)이라 추석 연휴(14~16일)는 그보다 앞이라 상대적으로 한산합니다. 연차를 붙여 9월 20일까지 늘리면 일본 연휴와 겹칩니다.'
    },
    {
      id: 'nikko', title: '닛코 · 도쿄 단풍', region: '간토',
      align: '개천절 10월 2~4일 · 한글날 10월 9~11일', fit: '연차 필요', tags: ['커플', '힐링'],
      why: '닛코 이로하자카와 주젠지호는 10월 중순부터 단풍이 듭니다. 도쿄에서 2시간 안팎이라 2박 3일로 다녀오기 좋습니다.',
      tip: '10월 초 연휴에는 닛코도 단풍 초입입니다. 절정을 보려면 10월 중·하순으로 미루고, 10월 9~11일은 일본 스포츠의 날 연휴라 겹칩니다.'
    },
    {
      id: 'tokyo-xmas', title: '도쿄 · 삿포로 (연말)', region: '간토·홋카이도',
      align: '성탄 12월 25~27일', fit: '딱 맞음', tags: ['아이 동반', '커플'],
      why: '12월 도쿄는 일루미네이션과 디즈니 크리스마스 시즌이고, 삿포로는 스키 시즌 초입입니다.',
      tip: '일본 연말연시 성수기는 12월 29일~1월 3일이라 12월 27일까지 돌아오면 상대적으로 덜 붐빕니다. 귀국편은 27일 오전으로 잡으세요.'
    }
  ];

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function keyOf(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  /* 날짜 → 요일 (0=일 ... 6=토). UTC 기준으로 계산해 시간대 영향을 받지 않게. */
  function dowOf(dateStr) {
    var p = dateStr.split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay();
  }

  function holidayMap() {
    var m = {};
    for (var i = 0; i < HOLIDAYS.length; i++) m[HOLIDAYS[i].date] = HOLIDAYS[i];
    return m;
  }

  /* 2027년 365일 → [{key, m, d, dow, weekday, holiday, off, name, sub}] */
  function yearDays() {
    var hm = holidayMap();
    var list = [];
    var d = new Date(Date.UTC(YEAR, 0, 1));
    while (d.getUTCFullYear() === YEAR) {
      var k = keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      var dw = d.getUTCDay();
      var h = hm[k] || null;
      list.push({
        key: k,
        m: d.getUTCMonth() + 1,
        d: d.getUTCDate(),
        dow: dw,
        dowName: DOW[dw],
        holiday: !!h,
        name: h ? h.name : '',
        sub: !!(h && h.kind === 'sub'),
        weekend: dw === 0 || dw === 6,
        off: dw === 0 || dw === 6 || !!h
      });
      d = new Date(d.getTime() + 86400000);
    }
    return list;
  }

  function days() { return yearDays(); }

  /* 연속으로 쉬는 구간(주말+공휴일) 목록 */
  function runs() {
    var list = yearDays();
    var out = [];
    var cur = null;
    for (var i = 0; i < list.length; i++) {
      var day = list[i];
      if (day.off) {
        if (!cur) cur = { startIdx: i, endIdx: i };
        else cur.endIdx = i;
      } else if (cur) {
        out.push(finishRun(cur, list));
        cur = null;
      }
    }
    if (cur) out.push(finishRun(cur, list));
    return out;
  }

  function finishRun(cur, list) {
    var s = list[cur.startIdx], e = list[cur.endIdx];
    var labels = [];
    for (var i = cur.startIdx; i <= cur.endIdx; i++) {
      if (list[i].holiday && labels.indexOf(list[i].name) === -1) labels.push(list[i].name);
    }
    return {
      startIdx: cur.startIdx, endIdx: cur.endIdx,
      start: s.key, end: e.key,
      days: cur.endIdx - cur.startIdx + 1,
      labels: labels
    };
  }

  /* 월별 요약 */
  function monthly() {
    var list = yearDays();
    var out = [];
    for (var m = 1; m <= 12; m++) out.push({ month: m, holidays: 0, subs: 0, off: 0, names: [] });
    for (var i = 0; i < list.length; i++) {
      var day = list[i];
      var row = out[day.m - 1];
      if (day.off) row.off++;
      if (day.holiday) {
        row.holidays++;
        if (day.sub) row.subs++;
        if (row.names.indexOf(day.name) === -1) row.names.push(day.name);
      }
    }
    return out;
  }

  /* 연간 요약 — 우주항공청 월력요항 수치와 대조되는 값 */
  function summary() {
    var list = yearDays();
    var named = 0, subs = 0, weekdayHol = 0, off = 0, sat = 0, sun = 0;
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (d.holiday) named++;
      if (d.sub) subs++;
      if (d.holiday && !d.weekend) weekdayHol++;
      if (d.dow === 6) sat++;
      if (d.dow === 0) sun++;
      if (d.off) off++;
    }
    var longs = runs().filter(function (r) { return r.days >= 3; });
    return {
      namedHolidays: named,
      substitutes: subs,
      weekdayHolidays: weekdayHol,
      saturdays: sat,
      sundays: sun,
      offDays: off,
      longBreaks: longs.length,
      longest: longs.reduce(function (a, b) { return b.days > a.days ? b : a; }, longs[0])
    };
  }

  /* ── 연차 조합 계산 ────────────────────────────────────────
     연속 휴무 구간에 앞뒤로 연차를 붙여 만들 수 있는 모든 '휴가 창'을 만들고,
     연차 사용일(cost) 대비 총 휴가일(total)이 좋은 조합을 고릅니다. */
  var MAX_BRIDGE = 7;

  function windows() {
    var list = yearDays();
    var rs = runs();
    var seen = {};
    var out = [];
    for (var r = 0; r < rs.length; r++) {
      var run = rs[r];
      for (var a = 0; a <= MAX_BRIDGE; a++) {
        for (var b = 0; b <= MAX_BRIDGE; b++) {
          var s = run.startIdx - a, e = run.endIdx + b;
          if (s < 0 || e > list.length - 1) continue;
          var cost = 0;
          for (var i = s; i <= e; i++) if (!list[i].off) cost++;
          if (cost > 0 && (a + b) === 0) continue;
          if (cost === 0) continue;             // 연차 0일 구간은 '연휴'로 따로 보여 줌
          var id = s + ':' + e;
          if (seen[id]) continue;
          seen[id] = 1;
          out.push({
            startIdx: s, endIdx: e,
            start: list[s].key, end: list[e].key,
            total: e - s + 1,
            cost: cost,
            eff: cost === 0 ? Infinity : (e - s + 1) / cost,
            labels: run.labels.slice()
          });
        }
      }
    }
    return out;
  }

  function overlaps(a, b) { return a.startIdx <= b.endIdx && b.startIdx <= a.endIdx; }

  /* 휴가 창이 감싸는 3일 이상 연휴를 찾아 '같은 연휴' 식별자로 씁니다 */
  function anchorKey(o) {
    var rs = runs();
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.days >= 3 && overlaps(r, o)) return r.start;
    }
    return o.start;
  }

  function sortByEff(a, b) {
    if (b.eff !== a.eff) return b.eff - a.eff;
    return b.total - a.total;
  }
  function sortByTotal(a, b) {
    if (b.total !== a.total) return b.total - a.total;
    return a.cost - b.cost;
  }

  function greedy(cands, budget, capTrips, sorter) {
    var sorted = cands.slice().sort(sorter);
    var chosen = [], used = 0;
    for (var i = 0; i < sorted.length; i++) {
      var o = sorted[i];
      if (used + o.cost > budget) continue;
      var clash = false;
      for (var j = 0; j < chosen.length; j++) if (overlaps(o, chosen[j])) { clash = true; break; }
      if (clash) continue;
      chosen.push(o);
      used += o.cost;
      if (chosen.length >= capTrips) break;
    }
    chosen.sort(function (x, y) { return x.startIdx - y.startIdx; });
    return { trips: chosen, used: used, total: chosen.reduce(function (n, o) { return n + o.total; }, 0) };
  }

  /**
   * @param {number} budget 보유 연차 일수
   * @param {string} style 'short' | 'balance' | 'long'
   */
  function recommend(budget, style) {
    budget = Math.max(0, Math.min(30, Math.floor(isFinite(budget) ? budget : 0)));
    style = style || 'balance';
    var PER_TRIP_CAP = 5;      // 한 번의 휴가에 쓰는 연차 상한(그 이상은 한 번에 쓰기 어려움)
    var TRIP_MAX = 12;         // 한 번의 휴가 최대 일수
    var all = windows().filter(function (o) {
      return o.cost > 0 && o.cost <= Math.min(budget, PER_TRIP_CAP) && o.total <= TRIP_MAX;
    });

    var plan;
    var bestSingle = all.filter(function (o) { return o.total / o.cost >= 3; })
      .sort(function (a, b) {
        if (b.total !== a.total) return b.total - a.total;
        return (b.total / b.cost) - (a.total / a.cost);
      })[0] || all.slice().sort(sortByTotal)[0] || null;

    if (style === 'short') {
      // 짧게 여러 번 — 연차 1~2일짜리 짧은 휴가를 여러 번
      plan = greedy(all.filter(function (o) { return o.cost <= 2; }), budget, 8, sortByEff);
    } else if (style === 'long') {
      // 길게 한 번 — 가장 긴 휴가를 먼저 잡고, 남는 연차로 짧은 휴가 2번까지
      if (bestSingle) {
        var rest = budget - bestSingle.cost;
        var others = all.filter(function (o) {
          return !overlaps(o, bestSingle) && o.cost <= rest;
        });
        var extra = greedy(others, rest, 3, sortByEff);
        plan = {
          trips: [bestSingle].concat(extra.trips).sort(function (x, y) { return x.startIdx - y.startIdx; }),
          used: bestSingle.cost + extra.used,
          total: bestSingle.total + extra.total
        };
      } else {
        plan = { trips: [], used: 0, total: 0 };
      }
    } else {
      // 균형 — 가장 긴 휴가 하나 + 연차 1~2일짜리 짧은 휴가 여러 번
      if (bestSingle) {
        var restB = budget - bestSingle.cost;
        var shortsB = all.filter(function (o) {
          return !overlaps(o, bestSingle) && o.cost <= Math.min(2, restB);
        });
        var extraB = greedy(shortsB, restB, 5, sortByEff);
        plan = {
          trips: [bestSingle].concat(extraB.trips).sort(function (x, y) { return x.startIdx - y.startIdx; }),
          used: bestSingle.cost + extraB.used,
          total: bestSingle.total + extraB.total
        };
      } else {
        plan = { trips: [], used: 0, total: 0 };
      }
    }

    var free = runs().filter(function (r) { return r.days >= 3; });

    /* 가성비 순위 — 같은 연휴에서 만든 비슷한 창은 하나만 남깁니다 */
    var byAnchor = {};
    all.slice().sort(sortByEff).forEach(function (o) {
      var k = anchorKey(o);
      if (!byAnchor[k]) byAnchor[k] = o;
    });
    var deals = Object.keys(byAnchor).map(function (k) { return byAnchor[k]; })
      .sort(sortByEff).slice(0, 5);

    function pack(o) {
      return {
        start: o.start, end: o.end, total: o.total, cost: o.cost,
        eff: o.cost === 0 ? null : Math.round((o.total / o.cost) * 100) / 100,
        season: seasonForRun(o.start, o.end),
        place: topPlace(o.start, o.end), labels: o.labels || []
      };
    }

    return {
      budget: budget,
      style: style,
      styleLabel: styleLabel(style),
      trips: plan.trips.map(pack),
      used: plan.used,
      totalDays: plan.total,
      remaining: budget - plan.used,
      bestSingle: bestSingle ? pack(bestSingle) : null,
      deals: deals.map(pack),
      freeBreaks: free.map(function (r) {
        return { start: r.start, end: r.end, days: r.days, labels: r.labels };
      }),
      freeDays: free.reduce(function (n, r) { return n + r.days; }, 0)
    };
  }

  /* 휴가 창이 걸친 3일 이상 연휴의 시즌을 찾아 반환 */
  function seasonForRun(start, end) {
    var si = indexOfKey(start), ei = indexOfKey(end);
    var rs = runs();
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.days >= 3 && r.endIdx >= si && r.startIdx <= ei) {
        var sid = seasonOf(r.start);
        if (sid) return sid;
      }
    }
    var m = parseInt(start.split('-')[1], 10);
    for (var j = 0; j < SEASONS.length; j++) {
      if (SEASONS[j].months.indexOf(m) !== -1) return SEASONS[j].id;
    }
    return SEASONS[0].id;
  }

  function seasonOf(runStart) {
    for (var i = 0; i < SEASONS.length; i++) {
      if (SEASONS[i].runs.indexOf(runStart) !== -1) return SEASONS[i].id;
    }
    return null;
  }

  function topPlace(start, end) {
    var id = seasonForRun(start, end);
    var s = season(id);
    return s && s.places.length ? s.places[0].name : '';
  }

  var JP_BY_SEASON = {
    seollal: 'sapporo', earlyspring: 'tokyo-ume', may: 'osaka-gw', summer: 'okinawa',
    chuseok: 'kyoto-autumn', autumn: 'nikko', yearend: 'tokyo-xmas'
  };

  function jpFor(seasonId) {
    var id = JP_BY_SEASON[seasonId];
    for (var i = 0; i < JP_TRIPS.length; i++) if (JP_TRIPS[i].id === id) return JP_TRIPS[i];
    return null;
  }

  function season(id) {
    for (var i = 0; i < SEASONS.length; i++) if (SEASONS[i].id === id) return SEASONS[i];
    return null;
  }

  function indexOfKey(k) {
    var p = k.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var first = new Date(Date.UTC(YEAR, 0, 1));
    return Math.round((d - first) / 86400000);
  }

  /* 표시용 날짜: 2월 6일(토) */
  function label(k) {
    var p = k.split('-');
    return (+p[1]) + '월 ' + (+p[2]) + '일(' + DOW[dowOf(k)] + ')';
  }
  function rangeLabel(start, end) {
    if (start === end) return label(start);
    return label(start) + ' ~ ' + label(end);
  }

  function styleLabel(s) {
    return s === 'short' ? '짧게 여러 번' : s === 'long' ? '길게 한 번' : '적당히 균형';
  }

  var API = {
    YEAR: YEAR,
    DOW: DOW,
    MONTH_KO: MONTH_KO,
    HOLIDAYS: HOLIDAYS,
    SEASONS: SEASONS,
    JP_HOLIDAYS: JP_HOLIDAYS,
    JP_TRIPS: JP_TRIPS,
    CROSS_OVERLAPS: CROSS_OVERLAPS,
    dowOf: dowOf,
    days: days,
    runs: runs,
    monthly: monthly,
    summary: summary,
    windows: windows,
    recommend: recommend,
    season: season,
    jpFor: jpFor,
    seasonForRun: seasonForRun,
    label: label,
    rangeLabel: rangeLabel,
    styleLabel: styleLabel
  };

  root.Holiday2027 = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /* ── 화면(UI) ─────────────────────────────────────────────
     holiday.html 에서만 동작합니다. 테스트 환경(quickjs/node)에는
     document 가 없으므로 건너뜁니다. */
  if (typeof document === 'undefined' || !document.getElementById) return;
  var calEl = document.getElementById('calGrid');
  if (!calEl) return;

  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'yukahannun.holiday.v1';
  var state = { days: 15, style: 'balance' };

  function shortDay(k) {
    var p = k.split('-');
    return (+p[1]) + '월 ' + (+p[2]) + '일';
  }
  function shortRange(a, b) {
    if (a === b) return shortDay(a);
    var pa = a.split('-'), pb = b.split('-');
    if (pa[1] === pb[1]) return shortDay(a) + '~' + (+pb[2]) + '일';
    return shortDay(a) + '~' + shortDay(b);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* 달력 12개월 */
  function renderCalendar() {
    var all = yearDays();
    var mon = monthly();
    var rs = runs();
    var html = '';
    for (var m = 1; m <= 12; m++) {
      var cells = '';
      var first = all.filter(function (d) { return d.m === m; })[0];
      for (var pad = 0; pad < first.dow; pad++) cells += '<span class="hd-day is-empty" aria-hidden="true"></span>';
      for (var i = 0; i < all.length; i++) {
        var d = all[i];
        if (d.m !== m) continue;
        var cls = 'hd-day';
        if (d.dow === 6) cls += ' is-sat';
        if (d.dow === 0) cls += ' is-sun';
        if (d.holiday) cls += d.sub ? ' is-sub' : ' is-hol';
        var label = m + '월 ' + d.d + '일(' + d.dowName + ')' + (d.holiday ? ' ' + d.name : '');
        cells += '<span class="' + cls + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + d.d + '</span>';
      }
      var monthRuns = rs.filter(function (r) {
        var sm = +r.start.split('-')[1], em = +r.end.split('-')[1];
        return sm === m || em === m;
      });
      var best = monthRuns.reduce(function (a, b) { return b.days > a.days ? b : a; }, { days: 0, start: '', end: '' });
      var note = '공휴일 ' + mon[m - 1].holidays + '일';
      if (best.days >= 3) note += ' · 연휴 ' + best.days + '일(' + (+best.start.split('-')[1]) + '/' + (+best.start.split('-')[2]) + '~' + (+best.end.split('-')[2]) + ') ';
      if (mon[m - 1].names.length) note += '<br>' + esc(mon[m - 1].names.join(' · '));
      html += '<div class="hd-month">' +
        '<div class="hd-month-h"><b>' + m + '월</b><span>' + note + '</span></div>' +
        '<div class="hd-grid" role="table" aria-label="2027년 ' + m + '월 달력">' +
        DOW.map(function (w) { return '<span class="hd-dow" aria-hidden="true">' + w + '</span>'; }).join('') +
        cells + '</div></div>';
    }
    calEl.innerHTML = html;
  }

  /* 입력값 읽기 */
  function readForm() {
    var v = parseInt(String($('leaveDays').value).replace(/[^0-9]/g, ''), 10);
    state.days = isFinite(v) ? Math.max(0, Math.min(30, v)) : 0;
    var picked = document.querySelector('input[name="style"]:checked');
    state.style = picked ? picked.value : 'balance';
  }

  /* 같은 시즌 휴가가 여러 번이면 명소를 돌아가며 보여 줍니다 */
  var PLACE_HINT = { '부처님오신날': '조계사', '현충일': '현충원' };

  function placeFor(t, seen) {
    var s = season(t.season);
    if (!s) return '';
    var labels = (t.labels || []).join(' ');
    for (var hint in PLACE_HINT) {
      if (labels.indexOf(hint) === -1) continue;
      for (var i = 0; i < s.places.length; i++) {
        if (s.places[i].name.indexOf(PLACE_HINT[hint]) !== -1) return s.places[i].name;
      }
    }
    var n = seen[t.season] || 0;
    seen[t.season] = n + 1;
    return s.places[n % s.places.length].name;
  }

  function tripHTML(t, i, seen) {
    var s = season(t.season);
    var effTxt = t.cost ? '연차 1일당 ' + (Math.round((t.total / t.cost) * 10) / 10) + '일' : '';
    var place = '';
    if (s) {
      place = '<p class="hd-trip-season">이 시즌엔 <b>' + esc(placeFor(t, seen)) + '</b> — <a href="#season-' + s.id + '">' + esc(s.label) + ' 명소 보기</a></p>';
      var jp = jpFor(t.season);
      if (jp) place += '<p class="hd-trip-season">해외로 본다면 <b>' + esc(jp.title) + '</b> (' + esc(jp.fit) + ') — <a href="#japan">일본 카드 보기</a></p>';
    }
    return '<article class="hd-trip">' +
      '<div><div class="hd-trip-top"><span class="hd-trip-rank">' + (i + 1) + '번째</span>' +
      '<span class="hd-trip-range">' + esc(rangeLabel(t.start, t.end)) + '</span>' +
      '<span class="hd-trip-total">' + t.total + '일 휴가</span></div>' +
      '<p class="hd-trip-meta">연차 <b>' + t.cost + '일</b> 사용' + (effTxt ? ' · ' + effTxt : '') + '</p>' +
      place + '</div></article>';
  }

  function render() {
    var p = recommend(state.days, state.style);

    /* 히어로 요약 */
    if (state.days === 0 || !p.trips.length) {
      $('heroTotal').textContent = '연차 0일 → ' + p.freeDays + '일';
      $('heroSub').textContent = '연차를 넣으면 3일 이상 연휴에 하루씩 붙여 휴가를 늘리는 조합을 계산해 드립니다.';
    } else {
      $('heroTotal').textContent = '연차 ' + p.used + '일 → ' + p.totalDays + '일';
      $('heroSub').textContent = '3일 이상 연휴 ' + p.freeBreaks.length + '번(' + p.freeDays + '일)은 연차 없이 쉬는 날입니다. 그 위에 연차를 붙인 조합입니다.';
    }
    var mini = '';
    if (p.bestSingle) {
      mini += '<li><span>가장 긴 휴가</span><b>' + esc(shortRange(p.bestSingle.start, p.bestSingle.end)) + ' · ' + p.bestSingle.total + '일</b></li>';
    }
    mini += '<li><span>남는 연차</span><b>' + p.remaining + '일</b></li>';
    mini += '<li><span>연차 0일 연휴</span><b>' + p.freeBreaks.length + '번 · ' + p.freeDays + '일</b></li>';
    $('heroMini').innerHTML = mini;

    /* 추천 조합 */
    if (!p.trips.length) {
      $('planHeadline').textContent = '연차를 1일 이상 넣으면 추천 조합이 나옵니다. 지금은 연차 없이 쉬는 3일 이상 연휴 ' + p.freeBreaks.length + '번(' + p.freeDays + '일)을 보여 드립니다.';
      $('planTrips').innerHTML = '<p class="hd-empty">보유 연차를 1일 이상 넣으면 연차를 붙인 휴가 조합을 계산합니다.</p>';
    } else {
      $('planHeadline').textContent = '연차 ' + p.used + '일을 쓰고 ' + p.totalDays + '일을 쉬는 조합입니다(' + p.styleLabel + ').' +
        (p.remaining > 0 ? ' 남은 연차 ' + p.remaining + '일은 개인 일정용으로 남겨 두었습니다.' : '');
      var seen = {};
      $('planTrips').innerHTML = p.trips.map(function (t, i) { return tripHTML(t, i, seen); }).join('');
    }

    /* 가성비 표 */
    var tb = $('dealTable').querySelector('tbody');
    tb.innerHTML = p.deals.map(function (t) {
      var s = season(t.season);
      return '<tr><td>' + esc(rangeLabel(t.start, t.end)) + '</td><td><b>' + t.total + '일</b></td><td>' + t.cost + '일</td><td>' +
        (t.cost ? (Math.round((t.total / t.cost) * 10) / 10) + '일' : '-') + '</td><td class="dim">' + (s ? esc(s.label) : '') + '</td></tr>';
    }).join('');

    /* 연차 0일 연휴 */
    $('freeTotal').textContent = p.freeDays + '일';
    $('freeChips').innerHTML = p.freeBreaks.map(function (f) {
      return '<li><b>' + esc(rangeLabel(f.start, f.end)) + '</b> · ' + f.days + '일</li>';
    }).join('');

    renderPlanner(p);
    renderNext(p);
  }

  /* 다음 단계 카드 — 가장 긴 휴가의 시즌으로 연결 */
  function renderNext(p) {
    if (!window.YHNextStep) return;
    var t = p.bestSingle;
    if (!t) {
      window.YH_SHARE_TEXT = '2027년 연차 없이 쉬는 3일 이상 연휴 ' + p.freeBreaks.length + '번(' + p.freeDays + '일)';
      return;
    }
    var s = season(t.season);
    var id = t.season || 'newyear';
    YHNextStep.set('season', {
      kicker: '가장 긴 휴가',
      title: rangeLabel(t.start, t.end) + ' · ' + t.total + '일',
      sub: (s ? s.label : '') + ' — 그 계절에 맞는 곳만 골라 두었습니다.',
      href: '#season-' + id
    });
    window.YH_SHARE_TEXT = '2027년 연차 ' + p.used + '일로 ' + p.totalDays + '일 쉽니다 — ' +
      rangeLabel(t.start, t.end) + ' (' + t.total + '일)';
  }

  /* 목표 한 줄 플래너 */
  function renderPlanner(p) {
    p = p || recommend(state.days, state.style);
    var goal = ($('goalInput').value || '').trim();
    var out = '<span class="hd-plan-big">' + (goal ? '2027년 목표 — ' + esc(goal) : '2027년 목표 — 한 줄 목표를 적어 보세요') + '</span>';
    if (p.trips.length) {
      var seenP = {};
      out += p.trips.map(function (t, i) {
        var nm = placeFor(t, seenP);
        return (i + 1) + '. ' + esc(rangeLabel(t.start, t.end)) + ' · ' + t.total + '일 (연차 ' + t.cost + '일)' +
          (nm ? ' — ' + esc(nm) : '');
      }).join('\n');
      out += '\n연차 ' + p.used + '일로 ' + p.totalDays + '일을 쉽니다. 연차 없이 쉬는 3일 이상 연휴는 ' + p.freeBreaks.length + '번(' + p.freeDays + '일)입니다.';
    } else {
      out += '\n보유 연차를 1일 이상 넣으면 휴가 계획이 함께 정리됩니다.';
    }
    $('planOut').innerHTML = out;
  }

  function plannerText() {
    return $('planOut').textContent.replace(/\s+\n/g, '\n').trim();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ days: state.days, style: state.style, goal: $('goalInput').value }));
    } catch (e) { }
  }
  function restore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return false;
      var o = JSON.parse(raw);
      if (typeof o.days === 'number') $('leaveDays').value = o.days;
      if (o.style) {
        var r = document.querySelector('input[name="style"][value="' + o.style + '"]');
        if (r) r.checked = true;
      }
      if (o.goal) $('goalInput').value = o.goal;
      return true;
    } catch (e) { return false; }
  }

  /* 초기화 */
  renderCalendar();
  var sums = summary();
  $('sumNamed').textContent = sums.namedHolidays + '일';
  $('sumOff').textContent = sums.offDays + '일';
  $('sumLong').textContent = sums.longBreaks + '번';
  $('sumLongest').textContent = '설날 ' + sums.longest.days + '일';
  restore();
  readForm();
  render();

  var timer = null;
  function onChange() {
    clearTimeout(timer);
    timer = setTimeout(function () { readForm(); render(); save(); }, 120);
  }
  $('leaveDays').addEventListener('input', onChange);
  Array.prototype.forEach.call(document.querySelectorAll('input[name="style"]'), function (el) {
    el.addEventListener('change', onChange);
  });
  $('goalInput').addEventListener('input', function () { renderPlanner(); save(); });

  $('printBtn').addEventListener('click', function () { window.print(); });
  $('resetBtn').addEventListener('click', function () {
    $('leaveDays').value = '15';
    $('goalInput').value = '';
    var r = document.querySelector('input[name="style"][value="balance"]');
    if (r) r.checked = true;
    readForm(); render(); save();
    $('leaveDays').focus();
  });
  $('copyPlan').addEventListener('click', function () {
    var text = plannerText();
    if (!text) return;
    var done = function () {
      $('copyDone').textContent = '복사했습니다';
      setTimeout(function () { $('copyDone').textContent = ''; }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  });
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { }
    document.body.removeChild(ta);
  }

  /* 추천 대상 필터 */
  Array.prototype.forEach.call(document.querySelectorAll('.hd-filter .btn'), function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.hd-filter .btn'), function (b) { b.classList.remove('is-on'); });
      btn.classList.add('is-on');
      var f = btn.getAttribute('data-filter');
      Array.prototype.forEach.call(document.querySelectorAll('.hd-place'), function (card) {
        var tags = (card.getAttribute('data-tags') || '').split(' ');
        card.classList.toggle('is-hidden', !(f === 'all' || tags.indexOf(f) !== -1));
      });
      Array.prototype.forEach.call(document.querySelectorAll('.hd-season'), function (sec) {
        var visible = sec.querySelectorAll('.hd-place:not(.is-hidden)').length;
        sec.style.display = visible ? '' : 'none';
      });
    });
  });

  /* 일본 카드 · 겹침 표도 데이터와 동기화 확인용으로 표시 */
  (function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cross]'), function (row) {
      var found = null;
      for (var i = 0; i < CROSS_OVERLAPS.length; i++) if (CROSS_OVERLAPS[i].start === row.getAttribute('data-cross')) found = CROSS_OVERLAPS[i];
      if (found) row.setAttribute('title', found.note);
    });
  })();
})(typeof window !== 'undefined' ? window : this);
