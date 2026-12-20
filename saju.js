/*!
 * 육아한눈 — 아기 시주·오행 간단 보기 (재미용) 엔진 + 화면
 * - 100% 브라우저 JS, 외부 API 0
 * - 연주: 입춘(태양 겉보기 황경 315°) 기준
 * - 월주: 12절기(입춘·경칩·…·소한) + 오호둔법(年上起月)
 * - 일주: 율리우스일(JDN) 기준일(2000-01-01 = 戊午) + 60갑자 순환
 * - 시주: 지역 경도 보정 시각 → 12시진 + 오서둔법(日上起時)
 * - 절기 시각: VSOP87D(지구 황경) + 장동·광행차·ΔT/윤초 보정, 한국천문연구원
 *   24기 입기 시각(1920~2100)과 1950~2030년 972개 전수 대조(최대 1분 차이)
 * - 전통문화·재미로 보는 참고용 도구입니다. 입력값은 브라우저 안에서만 씁니다.
 */
(function (root) {
  'use strict';

  /* ============================================================
     1. 상수
     ============================================================ */
  var STEM_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BR_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BR_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BR_TIME_KO = ['자시', '축시', '인시', '묘시', '진시', '사시', '오시', '미시', '신시', '유시', '술시', '해시'];

  var STEM_ELEM = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
  var BRANCH_ELEM = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
  var ELEMS = ['wood', 'fire', 'earth', 'metal', 'water'];
  var ELEM_KO = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
  var ELEM_HAN = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

  /* 12절기 — k(월건 순서): 0 인월(입춘) … 10 자월(대설), 11 축월(소한) */
  var JIE = [
    { k: 0, name: '입춘', han: '立春', lon: 315, m: 2, d: 4, branch: 2 },
    { k: 1, name: '경칩', han: '驚蟄', lon: 345, m: 3, d: 5, branch: 3 },
    { k: 2, name: '청명', han: '淸明', lon: 15, m: 4, d: 5, branch: 4 },
    { k: 3, name: '입하', han: '立夏', lon: 45, m: 5, d: 5, branch: 5 },
    { k: 4, name: '망종', han: '芒種', lon: 75, m: 6, d: 6, branch: 6 },
    { k: 5, name: '소서', han: '小暑', lon: 105, m: 7, d: 7, branch: 7 },
    { k: 6, name: '입추', han: '立秋', lon: 135, m: 8, d: 7, branch: 8 },
    { k: 7, name: '백로', han: '白露', lon: 165, m: 9, d: 7, branch: 9 },
    { k: 8, name: '한로', han: '寒露', lon: 195, m: 10, d: 8, branch: 10 },
    { k: 9, name: '입동', han: '立冬', lon: 225, m: 11, d: 7, branch: 11 },
    { k: 10, name: '대설', han: '大雪', lon: 255, m: 12, d: 7, branch: 0 },
    { k: 11, name: '소한', han: '小寒', lon: 285, m: 1, d: 5, branch: 1 }
  ];

  var MIN_YEAR = 1950, MAX_YEAR = 2030;
  var MIN_MS = Date.UTC(MIN_YEAR, 0, 1), MAX_MS = Date.UTC(MAX_YEAR, 11, 31);

  /* 일간 10종 — 재미로 보는 따뜻한 기질 표현 */
  var DAY_MASTER = [
    { name: '갑목(甲木)', title: '곧게 자라는 나무', keywords: ['곧은 성장', '주도성', '책임감'],
      desc: '한 방향으로 곧게 자라는 나무처럼 자기 기준과 고집이 또렷한 기질로 비춰져요. 앞장서서 이끌기 좋아하고, 한번 마음먹은 일은 끝까지 해내려는 힘이 있어요. 어른의 말에 “왜?”를 묻는 순간이 많은 아이예요.' },
    { name: '을목(乙木)', title: '부드럽게 뻗는 풀과 덩굴', keywords: ['유연함', '공감', '적응력'],
      desc: '바람에 흔들려도 부러지지 않는 풀처럼 부드럽게 적응하고 사람들 사이를 잘 잇는 기질이에요. 눈치가 빠르고 분위기를 읽는 힘이 좋아, 모임에 온기를 만들어 주는 아이로 자주 비춰져요.' },
    { name: '병화(丙火)', title: '환하게 비추는 햇살', keywords: ['밝음', '표현', '열정'],
      desc: '온 세상을 환하게 비추는 해처럼 감정이 풍부하고 표현이 솔직한 기질이에요. 기분 좋을 때의 웃음이 주변까지 밝혀 주고, 새로운 것에 먼저 달려가는 호기심이 많아요.' },
    { name: '정화(丁火)', title: '따뜻하게 타오르는 촛불', keywords: ['다정함', '집중', '섬세함'],
      desc: '어둠 속에서도 주변을 따뜻하게 데우는 불꽃처럼 마음이 여리고 섬세한 기질이에요. 한 사람에게 깊게 마음을 주고, 좋아하는 일에는 놀랄 만큼 오래 집중해요.' },
    { name: '무토(戊土)', title: '든든한 산과 큰 땅', keywords: ['안정', '믿음', '포용'],
      desc: '높고 든든한 산처럼 중심이 단단하고 쉽게 흔들리지 않는 기질이에요. 주변 사람을 편안하게 품어 주고, 맡은 일을 묵묵히 해내는 신뢰가 있어요.' },
    { name: '기토(己土)', title: '씨앗을 키우는 기름진 흙', keywords: ['배려', '실속', '성실'],
      desc: '씨앗을 키우는 기름진 흙처럼 잘 살피고 챙겨 주는 마음이 깊은 기질이에요. 작은 것도 놓치지 않고 꼼꼼하며, 좋아하는 사람 곁을 묵묵히 지켜요.' },
    { name: '경금(庚金)', title: '단단하게 벼려진 쇠', keywords: ['결단', '정의감', '추진력'],
      desc: '불에 달궈 단단해지는 쇠처럼 옳고 그름이 분명하고 행동이 시원시원한 기질이에요. 지고는 못 사는 승부욕이 있고, 도전을 앞두고 오히려 눈이 반짝여요.' },
    { name: '신금(辛金)', title: '반짝이는 보석', keywords: ['세련됨', '자존감', '감각'],
      desc: '갈고 닦을수록 빛나는 보석처럼 감각이 예민하고 미적인 것에 눈이 밝은 기질이에요. 자존감이 높고, 마음에 드는 것을 향한 고집이 단단해요.' },
    { name: '임수(壬水)', title: '넓은 바다와 큰 강', keywords: ['자유로운 생각', '포용', '모험'],
      desc: '넓은 바다처럼 생각이 자유롭고 스케일이 큰 기질이에요. 새로운 곳과 새로운 친구를 두려워하지 않으며, 감정의 파도가 큰 만큼 즐거움도 크게 표현해요.' },
    { name: '계수(癸水)', title: '촉촉한 이슬비와 샘물', keywords: ['상상력', '섬세함', '관찰'],
      desc: '조용히 내려앉아 세상을 촉촉이 적시는 이슬비처럼 마음이 섬세하고 상상력이 풍부한 기질이에요. 혼자 생각하는 시간을 좋아하고, 분위기를 잘 읽는 관찰력이 있어요.' }
  ];

  /* 시주(12지지) 한 줄 메시지 */
  var HOUR_MSG = [
    '고요한 밤의 기운 — 혼자 생각을 가다듬는 시간이 많은 차분한 아이',
    '깊은 밤을 지나며 단단해진 기운 — 느려도 끝까지 해내는 끈기의 아이',
    '동이 트는 기운 — 호기심이 먼저 발을 움직이는 용감한 아이',
    '아침이 열리는 기운 — 웃음이 먼저 번지는 사교적인 아이',
    '하루가 시작되는 기운 — 하고 싶은 일이 많은 씩씩한 아이',
    '해가 높아지는 기운 — 표현이 풍부하고 에너지가 넘치는 아이',
    '한낮의 기운 — 밝고 활기차게 주변을 끌어당기는 아이',
    '오후의 여유 — 살갑고 잘 챙겨 주는 다정한 아이',
    '활기 도는 기운 — 질문과 궁리가 많은 재치있는 아이',
    '해 질 녘의 기운 — 감각이 예쁘고 정리 정돈을 좋아하는 아이',
    '저녁의 기운 — 책임감과 의리가 있는 든든한 아이',
    '깊어 가는 밤의 기운 — 상상력이 커서 늘 자기만의 세계를 가진 아이'
  ];

  /* ============================================================
     2. 태양 황경(절기) 계산 — VSOP87D(지구) + 장동·광행차
     ============================================================ */
  var VSOP = {
  L0:[[1.7534704567,0.0000000000,0.00000000],[0.03341656456,4.6692568042,6283.07584999],[0.00034894275,4.6261024176,12566.15169998],[3.417571e-05,2.8288657961,3.52311835],[3.497056e-05,2.7441180097,5753.38488490],[3.135896e-05,3.6276704176,77713.77146812],[2.676218e-05,4.4180835140,7860.41939244],[2.342687e-05,6.1351623763,3930.20969622],[1.273166e-05,2.0370965577,529.69096509],[1.324292e-05,0.7424635635,11506.76976979],[9.01855e-06,2.0450544351,26.29831980],[1.199167e-05,1.1096294432,1577.34354245],[8.57223e-06,3.5084915696,398.14900341],[7.79786e-06,1.1788265211,5223.69391980],[9.9025e-06,5.2326812959,5884.92684658],[7.53141e-06,2.5333905382,5507.55323867],[5.05264e-06,4.5829256305,18849.22754997],[4.92379e-06,4.2050663986,775.52261132],[3.56655e-06,2.9195411687,0.06731030],[2.84125e-06,1.8986903419,796.29800682],[2.4281e-06,0.3448114091,5486.77784318],[3.17087e-06,5.8490195222,11790.62908866],[2.71039e-06,0.3148860765,10977.07880470],[2.0616e-06,4.8064660606,2544.31441988],[2.05385e-06,1.8694781369,5573.14280143],[2.02261e-06,2.4576779546,6069.77675455],[1.26184e-06,1.0830263021,20.77539549],[1.55516e-06,0.8330607381,213.29909544],[1.15132e-06,0.6454491168,0.98032107],[1.02851e-06,0.6359984673,4694.00295471],[1.01724e-06,4.2667982136,7.11354700],[9.9206e-07,6.2099294026,2146.16541648],[1.32212e-06,3.4111827556,2942.46342329],[9.7607e-07,0.6810127227,155.42039943],[8.5128e-07,1.2987074302,6275.96230299],[7.4651e-07,1.7550891616,5088.62883977],[1.01895e-06,0.9756922182,15720.83878488],[8.4711e-07,3.6708009302,71430.69561813],[7.3547e-07,4.6792656548,801.82093112],[7.3874e-07,3.5031944317,3154.68708490],[7.8756e-07,3.0369831314,12036.46073489],[7.9637e-07,1.8079133070,17260.15465469],[8.5803e-07,5.9832263126,161000.68573767],[5.6963e-07,2.7843039804,6286.59896834],[6.1148e-07,1.8183981102,7084.89678112],[6.9627e-07,0.8329759697,9437.76293489],[5.6116e-07,4.3869488078,14143.49524243],[6.2449e-07,3.9776388059,8827.39026987],[5.1145e-07,0.2830686450,5856.47765912],[5.5577e-07,3.4700600906,6279.55273164],[4.1036e-07,5.3681735140,8429.24126647],[5.1605e-07,1.3328274698,1748.01641307],[5.1992e-07,0.1891494583,12139.55350911],[4.9e-07,0.4873506503,1194.44701022],[3.92e-07,6.1683299502,10447.38783960],[3.5566e-07,1.7759731469,6812.76681509],[3.677e-07,6.0413385935,10213.28554621],[3.6596e-07,2.5695523863,1059.38193019],[3.3291e-07,0.5930949946,17789.84561978],[3.5954e-07,1.7087611190,2352.86615377],[4.0938e-07,2.3985088171,19651.04848110],[3.0047e-07,2.7397512393,1349.86740966],[3.0412e-07,0.4429446414,83996.84731811],[2.3663e-07,0.4847356776,8031.09226306],[2.3574e-07,2.0652772005,3340.61242670],[2.1089e-07,4.1482546410,951.71840625],[2.4738e-07,0.2148476214,3.59042865],[2.5352e-07,3.1647095340,4690.47983636],[2.282e-07,5.2219788803,4705.73230754],[2.1419e-07,1.4256373552,16730.46368960],[2.1891e-07,5.5559430256,553.56940284],[1.7481e-07,4.5605290036,135.06508004],[1.9925e-07,5.2220847127,12168.00269657],[1.986e-07,5.7747016765,6309.37416979],[2.03e-07,0.3713379295,283.85931887],[1.4421e-07,4.1931533255,242.72860397],[1.6225e-07,5.9883772256,11769.85369317],[1.5077e-07,4.1956718107,6256.77753019],[1.9124e-07,3.8221999695,23581.25817732],[1.8888e-07,5.3862688097,149854.40013481],[1.4346e-07,3.7235508442,38.02767264],[1.7898e-07,2.2149073565,13367.97263111],[1.2054e-07,2.6222958835,955.59974161],[1.1287e-07,0.1773932809,4164.31198961],[1.3971e-07,4.4013814000,6681.22485340],[1.3621e-07,1.8893447141,7632.94325965],[1.2503e-07,1.1305241221,5.52292431],[1.0498e-07,5.3590951867,1592.59601363],[9.803e-08,0.9994747900,11371.70468976],[9.22e-08,4.5713860978,4292.33083295],[1.0327e-07,6.1998256613,6438.49624943],[1.2003e-07,1.0035145670,632.78373931],[1.0827e-07,0.3273452022,103.09277422],[8.356e-08,4.5390268595,25132.30339997],[1.0005e-07,6.0291496328,5746.27133790],[8.409e-08,3.2994674419,7234.79425624],[8.006e-08,5.8214527191,28.44918747],[1.0523e-07,0.9387180551,11926.25441367],[7.686e-08,3.1214236317,7238.67559160],[9.378e-08,2.6241424103,5760.49843190],[8.127e-08,6.1122800178,4732.03062734],[9.232e-08,0.4834396874,522.57741809],[9.802e-08,5.2441399115,27511.46787354],[7.871e-08,0.9959017793,5643.17856368],[8.123e-08,6.2705301365,426.59819088],[9.048e-08,5.3368633590,6386.16862421],[8.62e-08,4.1653821089,7058.59846132],[6.297e-08,4.7172481932,6836.64525283],[7.575e-08,3.9738285891,11499.65622279],[7.756e-08,2.9572905676,23013.53953959],[7.314e-08,0.6065250581,11513.88331679],[5.955e-08,2.8764104797,6283.14316029],[6.534e-08,5.7907292603,18073.70493865],[7.188e-08,3.9983150870,74.78159857],[7.346e-08,4.3858236544,316.39186966],[5.413e-08,5.3919902464,419.48464388],[5.127e-08,2.3606284879,10973.55568635],[7.056e-08,0.3225844190,263.08392337],[6.625e-08,3.6647515867,17298.18232733],[6.762e-08,5.9113253590,90955.55169450],[4.938e-08,5.7367216567,9917.69687451],[5.547e-08,2.4515259766,12352.85260454],[5.958e-08,3.3205134468,6283.00853969],[4.471e-08,2.0638599954,7079.37385681],[6.153e-08,1.4582333114,233141.31440436],[4.348e-08,4.4234217548,5216.58037280],[6.123e-08,1.0749490526,19804.82729158],[4.488e-08,3.6528503715,206.18554844],[4.02e-08,0.8399582317,20.35531940],[5.188e-08,4.0650386402,6208.29425142],[5.307e-08,0.3821763610,31441.67756976],[3.785e-08,2.3436921373,3.88133536],[4.497e-08,3.2723079684,11015.10647733],[4.132e-08,0.9212891575,3738.76143011],[3.521e-08,5.9784480711,3894.18182954],[4.215e-08,1.9060112062,245.83164623],[3.701e-08,5.0306939793,536.80451210],[3.865e-08,1.8263436061,11856.21865142],[3.652e-08,1.0183858493,16200.77272450],[3.39e-08,0.9778512392,8635.94200376],[3.737e-08,2.9538010783,3128.38876510],[3.507e-08,3.7129194632,6290.18939699],[3.086e-08,3.6464692151,10.63666535],[3.397e-08,1.1059068402,14712.31711646],[3.334e-08,0.8368492491,6496.37494543],[3.65e-08,1.0834414257,88860.05707099],[3.388e-08,3.2018509605,5120.60114558],[3.252e-08,3.4785975206,6133.51265286],[3.52e-08,2.0555969288,244287.60000723],[3.161e-08,1.3279871845,10873.98603048],[3.163e-08,5.0894646463,21228.39202355],[3.03e-08,1.8020993135,35371.88726598]],
  L1:[[6283.3196675,0.0000000000,0.00000000],[0.00206058863,2.6782345558,6283.07584999],[4.30343e-05,2.6351265041,12566.15169998],[4.25264e-06,1.5904698073,3.52311835],[1.08977e-06,2.9661800199,1577.34354245],[9.3478e-07,2.5921283537,18849.22754997],[1.19261e-06,5.7955748780,26.29831980],[7.2122e-07,1.1384615820,529.69096509],[6.7768e-07,1.8747230479,398.14900341],[6.7327e-07,4.4091823517,5507.55323867],[5.9027e-07,2.8879703846,5223.69391980],[5.5976e-07,2.1747168026,155.42039943],[4.5407e-07,0.3980307981,796.29800682],[3.6369e-07,0.4662473984,775.52261132],[2.8958e-07,2.6470738388,7.11354700],[1.9097e-07,1.8462833258,5486.77784318],[2.0844e-07,5.3413827515,0.98032107],[1.8508e-07,4.9685512458,213.29909544],[1.6233e-07,0.0321648305,2544.31441988],[1.7293e-07,2.9911686495,6275.96230299],[1.5832e-07,1.4304928533,2146.16541648],[1.4615e-07,1.2053236632,10977.07880470],[1.1877e-07,3.2580481561,5088.62883977],[1.1514e-07,2.0750241815,4694.00295471],[9.721e-08,4.2392547224,1349.86740966],[9.969e-08,1.3026299110,6286.59896834],[9.452e-08,2.6995706286,242.72860397],[1.2461e-07,2.8343228551,1748.01641307],[1.1808e-07,5.2737979048,1194.44701022],[8.577e-08,5.6447586807,951.71840625],[1.0641e-07,0.7661419920,553.56940284],[7.576e-08,5.3006266489,2352.86615377],[5.834e-08,1.7664991790,1059.38193019],[6.385e-08,2.6503398497,9437.76293489],[5.223e-08,5.6613576762,71430.69561813],[5.305e-08,0.9085752157,3154.68708490],[6.101e-08,4.6663258419,4690.47983636],[4.33e-08,0.2410255540,6812.76681509],[5.041e-08,1.4249010371,6438.49624943],[4.259e-08,0.7735590060,10447.38783960],[5.198e-08,1.8535319734,801.82093112],[3.744e-08,2.0011951649,8031.09226306],[3.558e-08,2.4290155268,14143.49524243],[3.372e-08,3.8621070013,1592.59601363],[3.374e-08,0.8877621973,12036.46073489],[3.175e-08,3.1878571059,4705.73230754],[3.221e-08,0.6159983547,8429.24126647],[4.132e-08,5.2399285970,7084.89678112],[3.504e-08,4.7997569436,6279.55273164],[3.25e-08,3.3995464004,7632.94325965]],
  L2:[[0.0005291887,0.0000000000,0.00000000],[8.719837e-05,1.0720966524,6283.07584999],[3.09125e-06,0.8672881883,12566.15169998],[2.7339e-07,0.0529787169,3.52311835],[1.6334e-07,5.1882669104,26.29831980],[1.5752e-07,3.6845788943,155.42039943],[9.541e-08,0.7574229768,18849.22754997],[8.937e-08,2.0570541912,77713.77146812],[6.952e-08,0.8267330541,775.52261132],[5.064e-08,4.6628452527,1577.34354245],[4.061e-08,1.0305716296,7.11354700],[3.463e-08,5.1407463281,796.29800682],[3.169e-08,6.0529185117,5507.55323867],[3.02e-08,1.1924650644,242.72860397],[3.81e-08,3.4405080349,5573.14280143]],
  L3:[[2.89226e-06,5.8438419872,6283.07584999],[3.4955e-07,0.0000000000,0.00000000],[1.6819e-07,5.4876691235,12566.15169998]],
  L4:[[1.14084e-06,3.1415926536,0.00000000],[7.717e-08,4.1344658936,6283.07584999]],
  R0:[[1.000139888,0.0000000000,0.00000000],[0.01670699626,3.0984635077,6283.07584999],[0.00013956023,3.0552460962,12566.15169998],[3.08372e-05,5.1984667438,77713.77146812],[1.628461e-05,1.1738774901,5753.38488490],[1.575568e-05,2.8468524582,7860.41939244],[9.24799e-06,5.4529223408,11506.76976979],[5.42444e-06,4.5640914978,3930.20969622],[4.7211e-06,3.6610002215,5884.92684658],[3.2878e-06,5.8998364648,5223.69391980],[3.45983e-06,0.9636861769,5507.55323867],[3.06784e-06,0.2986713951,5573.14280143],[1.74844e-06,3.0119363653,18849.22754997],[2.43189e-06,4.2734953615,11790.62908866],[2.11829e-06,5.8471454031,1577.34354245],[1.85752e-06,5.0219444718,10977.07880470],[1.09835e-06,5.0551063629,5486.77784318],[9.8316e-07,0.8868131128,6069.77675455],[8.6499e-07,5.6895977825,15720.83878488],[8.5825e-07,1.2708373335,161000.68573767],[6.2916e-07,0.9217710883,529.69096509],[5.7056e-07,2.0137429201,83996.84731811],[6.4903e-07,0.2725061379,17260.15465469],[4.9384e-07,3.2450124036,2544.31441988],[5.5736e-07,5.2415979893,71430.69561813],[4.2515e-07,6.0111024200,6275.96230299],[4.6963e-07,2.5780507039,775.52261132],[3.8968e-07,5.3607173817,4694.00295471],[4.4661e-07,5.5371580730,9437.76293489],[3.566e-07,1.6746805899,12036.46073489],[3.1921e-07,0.1836822978,5088.62883977],[3.1846e-07,1.7777564209,398.14900341],[3.3193e-07,0.2437030010,7084.89678112],[3.8245e-07,2.3925534397,8827.39026987],[2.8464e-07,1.2134486818,6286.59896834],[3.749e-07,0.8295292233,19651.04848110],[3.6957e-07,4.9010759191,12139.55350911],[3.4537e-07,1.8427069328,2942.46342329],[2.6275e-07,4.5889685040,10447.38783960],[2.4596e-07,3.7866087548,8429.24126647],[2.3587e-07,0.2686611707,796.29800682],[2.7793e-07,1.8993433090,6279.55273164],[2.3927e-07,4.9959854814,5856.47765912],[2.0349e-07,4.6526799543,2146.16541648],[2.3287e-07,2.8078365093,14143.49524243],[2.2103e-07,1.9500470299,3154.68708490],[1.9506e-07,5.3822737139,2352.86615377],[1.7958e-07,0.1987137938,6812.76681509],[1.7174e-07,4.4331556073,10213.28554621],[1.619e-07,5.2316050786,17789.84561978],[1.7314e-07,6.1520078792,16730.46368960],[1.3814e-07,5.1896207403,8031.09226306],[1.8833e-07,0.6730667403,149854.40013481],[1.8331e-07,2.2534873373,23581.25817732],[1.3641e-07,3.6851611880,4705.73230754],[1.3139e-07,0.6528958132,13367.97263111],[1.0414e-07,4.3328568854,11769.85369317],[9.978e-08,4.2012633635,6309.37416979],[1.0169e-07,1.5939068137,4690.47983636],[7.564e-08,2.6256059739,6256.77753019],[9.661e-08,3.6758679122,27511.46787354],[6.743e-08,0.5627033274,3340.61242670],[8.743e-08,6.0635912346,1748.01641307],[7.786e-08,3.6737123564,12168.00269657],[6.633e-08,5.6614927779,11371.70468976],[7.712e-08,0.3124257779,7632.94325965],[6.592e-08,3.1357626619,801.82093112],[7.46e-08,5.6475718814,11926.25441367],[6.933e-08,2.9238458640,6681.22485340],[6.802e-08,1.4232980642,23013.53953959],[6.115e-08,5.1339361545,1194.44701022],[6.477e-08,2.6498664849,19804.82729158],[5.233e-08,4.6243405337,6438.49624943],[6.147e-08,3.0286393666,233141.31440436],[4.608e-08,1.7219470272,7234.79425624],[4.221e-08,1.5569753373,7238.67559160],[5.314e-08,2.4071658085,11499.65622279],[5.128e-08,5.3239896569,11513.88331679],[4.77e-08,0.2555431201,11856.21865142],[5.519e-08,2.0908915450,17298.18232733],[5.625e-08,4.3405290305,90955.55169450],[4.578e-08,4.4656964157,5746.27133790],[3.788e-08,4.9072938351,4164.31198961],[5.337e-08,5.0995790510,31441.67756976],[3.967e-08,1.2005455517,1349.86740966],[4.008e-08,3.0300720439,1059.38193019],[3.476e-08,0.7608027703,10973.55568635],[4.232e-08,1.0548571312,5760.49843190],[4.582e-08,3.7657002676,6386.16862421],[3.335e-08,3.1382994335,6836.64525283],[3.418e-08,3.0007239033,4292.33083295],[3.598e-08,5.7071808432,5643.17856368],[3.237e-08,4.1644877399,9917.69687451],[4.154e-08,2.5994129216,7058.59846132],[3.362e-08,4.5457769796,4732.03062734],[3.164e-08,1.6914026266,11015.10647733],[3.519e-08,3.6263932575,244287.60000723],[3.071e-08,0.2379321700,35371.88726598]],
  R1:[[0.00103018608,1.1074896959,6283.07584999],[1.721238e-05,1.0644230142,12566.15169998],[7.02215e-06,3.1415926536,0.00000000],[3.2346e-07,1.0216905915,18849.22754997],[3.0799e-07,2.8435380483,5507.55323867],[2.4971e-07,1.3190670948,5223.69391980],[1.8485e-07,1.4242974861,1577.34354245],[1.0078e-07,5.9137819465,10977.07880470],[8.634e-08,0.2714615060,5486.77784318],[8.654e-08,1.4204685443,6275.96230299],[5.069e-08,1.6861342673,5088.62883977],[4.985e-08,6.0140177070,6286.59896834],[4.669e-08,5.9872449407,529.69096509],[4.395e-08,0.5180023802,4694.00295471],[3.872e-08,4.7496983344,2544.31441988],[3.75e-08,5.0709768557,796.29800682],[4.1e-08,1.0842478609,9437.76293489],[3.518e-08,0.0229021627,83996.84731811],[3.436e-08,0.9493701962,71430.69561813],[3.221e-08,6.1562877531,2146.16541648],[3.414e-08,5.4121832254,775.52261132]],
  R2:[[4.359385e-05,5.7845513374,6283.07584999],[1.23633e-06,5.5793472216,12566.15169998],[1.2341e-07,3.1415926536,0.00000000],[8.792e-08,3.6277773340,77713.77146812],[5.689e-08,1.8695890508,5573.14280143],[3.301e-08,5.4702791330,18849.22754997]]
  };

  var RAD = Math.PI / 180;
  function mod(n, m) { return ((n % m) + m) % m; }
  function rad(deg) { return deg * RAD; }
  function deg(rad) { return rad / RAD; }

  function vsopSum(layers, tau) {
    var res = 0, tp = 1, i, j, terms, t, s;
    for (i = 0; i < layers.length; i++) {
      terms = layers[i];
      s = 0;
      for (j = 0; j < terms.length; j++) {
        t = terms[j];
        s += t[0] * Math.cos(t[1] + t[2] * tau);
      }
      res += s * tp;
      tp *= tau;
    }
    return res;
  }

  /* 태양 겉보기 황경(도, 0~360) — jde는 TT 기준 율리우스일 */
  function sunApparentLon(jde) {
    var tau = (jde - 2451545.0) / 365250.0;
    var L = vsopSum([VSOP.L0, VSOP.L1, VSOP.L2, VSOP.L3, VSOP.L4], tau);
    var R = vsopSum([VSOP.R0, VSOP.R1, VSOP.R2], tau);
    var T = tau * 10.0;
    /* 장동 Δψ (Meeus 간이식, 호초) — 약 0.5″ 이내 */
    var Om = rad(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000.0);
    var Ls = rad(280.4665 + 36000.7698 * T);
    var Lm = rad(218.3165 + 481267.8813 * T);
    var dpsi = -17.20 * Math.sin(Om) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * Om);
    var lon = deg(L) + 180.0 - 0.09033 / 3600.0 + dpsi / 3600.0 - (20.4898 / R) / 3600.0;
    return mod(lon, 360);
  }

  /* TT−UTC(초)
     - 1960년 이후: 협정세계시(UTC) 기준. 1961~2016년은 실제 TAI−UTC(윤초·고무초) 이력,
       2017년부터는 TAI−UTC = 37초(TT−UTC = 69.184초)를 그대로 적용(한국천문연구원
       「24기 입기 시각(1920~2100)」 계산 방식과 같음).
     - 1950~1959년: 세계시(UT1) 기준 ΔT 근사(Espenak & Meeus 1941~1961). */
  var TAI_UTC = [
    [1961, 1, 1, 1.4228180, 37300, 0.001296],
    [1961, 8, 1, 1.3728180, 37300, 0.001296],
    [1962, 1, 1, 1.8458580, 37665, 0.0011232],
    [1963, 11, 1, 1.9458580, 37665, 0.0011232],
    [1964, 1, 1, 3.2401300, 38761, 0.001296],
    [1964, 4, 1, 3.3401300, 38761, 0.001296],
    [1964, 9, 1, 3.4401300, 38761, 0.001296],
    [1965, 1, 1, 3.5401300, 38761, 0.001296],
    [1965, 3, 1, 3.6401300, 38761, 0.001296],
    [1965, 7, 1, 3.7401300, 38761, 0.001296],
    [1965, 9, 1, 3.8401300, 38761, 0.001296],
    [1966, 1, 1, 4.3131700, 39126, 0.002592],
    [1968, 2, 1, 4.2131700, 39126, 0.002592],
    [1972, 1, 1, 10.0, 0, 0], [1972, 7, 1, 11.0, 0, 0], [1973, 1, 1, 12.0, 0, 0], [1974, 1, 1, 13.0, 0, 0],
    [1975, 1, 1, 14.0, 0, 0], [1976, 1, 1, 15.0, 0, 0], [1977, 1, 1, 16.0, 0, 0], [1978, 1, 1, 17.0, 0, 0],
    [1979, 1, 1, 18.0, 0, 0], [1980, 1, 1, 19.0, 0, 0], [1981, 7, 1, 20.0, 0, 0], [1982, 7, 1, 21.0, 0, 0],
    [1983, 7, 1, 22.0, 0, 0], [1985, 7, 1, 23.0, 0, 0], [1988, 1, 1, 24.0, 0, 0], [1990, 1, 1, 25.0, 0, 0],
    [1991, 1, 1, 26.0, 0, 0], [1992, 7, 1, 27.0, 0, 0], [1993, 7, 1, 28.0, 0, 0], [1994, 7, 1, 29.0, 0, 0],
    [1996, 1, 1, 30.0, 0, 0], [1997, 7, 1, 31.0, 0, 0], [1999, 1, 1, 32.0, 0, 0], [2006, 1, 1, 33.0, 0, 0],
    [2009, 1, 1, 34.0, 0, 0], [2012, 7, 1, 35.0, 0, 0], [2015, 7, 1, 36.0, 0, 0], [2017, 1, 1, 37.0, 0, 0]
  ];
  function taiMinusUtc(jde) {
    var best = null, i, r;
    for (i = 0; i < TAI_UTC.length; i++) {
      r = TAI_UTC[i];
      if (jde >= jdnFromYMD(r[0], r[1], r[2]) - 0.5) best = r; else break;
    }
    if (!best) return 0;
    if (best[4]) return best[3] + (jde - 2400000.5 - best[4]) * best[5];
    return best[3];
  }
  function dtSec(year, jde) {
    if (year >= 1960) return 32.184 + taiMinusUtc(jde);
    var t = year - 1950;
    return 29.07 + 0.407 * t - t * t / 233.0 + t * t * t / 2547.0;
  }

  function jdnFromYMD(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  /* 절기 시각(ms) — 'KST 벽시계를 UTC처럼' 쓴 값(Date.UTC(KST 연월일시)과 같은 축) */
  function solveTermMs(year, jq) {
    var jde = jdnFromYMD(year, jq.m, jq.d) - 0.875 + 69.184 / 86400.0;
    var i, lon, diff, step;
    for (i = 0; i < 20; i++) {
      lon = sunApparentLon(jde);
      diff = mod(lon - jq.lon + 180, 360) - 180;
      step = diff / 0.9856473;
      jde -= step;
      if (Math.abs(step) < 1e-9) break;
    }
    var jdUt = jde - dtSec(year, jde) / 86400.0;
    var ms = (jdUt - 2440587.5) * 86400000.0 + 9 * 3600000.0;
    /* 한국천문연구원 「24기 입기 시각」처럼 분 단위로 반올림한 시각을 씁니다(경계 비교도 같음) */
    return Math.round(ms / 60000) * 60000;
  }

  var termCache = {};
  function getTerms(year) {
    if (termCache[year]) return termCache[year];
    var byK = {}, k;
    for (k = 0; k < JIE.length; k++) {
      var jq = JIE[k];
      byK[k] = { k: k, name: jq.name, han: jq.han, branch: jq.branch, lon: jq.lon, ms: solveTermMs(year, jq) };
    }
    termCache[year] = { year: year, byK: byK };
    return termCache[year];
  }

  /* 달력 연도 y의 12절기 시간순 목록: [대설(y−1), 소한, 입춘, …, 대설(y)] + 각 항목의 해 */
  function termChrono(year) {
    var prev = getTerms(year - 1).byK[10];
    var cur = getTerms(year).byK;
    var list = [{ k: prev.k, name: prev.name, han: prev.han, ms: prev.ms, year: year - 1 }];
    var order = [11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], i;
    for (i = 0; i < order.length; i++) {
      var t = cur[order[i]];
      list.push({ k: t.k, name: t.name, han: t.han, ms: t.ms, year: year });
    }
    return list;
  }

  /* ============================================================
     3. 사주 계산
     ============================================================ */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ms(KST 벽시계) → 'YYYY-MM-DD HH:MM' (분 단위 반올림) */
  function fmtKst(ms, roundMinute) {
    if (roundMinute) ms = Math.round(ms / 60000) * 60000;
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function fmtKstHM(ms, roundMinute) {
    if (roundMinute) ms = Math.round(ms / 60000) * 60000;
    var d = new Date(ms);
    return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function fmtKstDate(ms) {
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function fmtKstMDHM(ms, roundMinute) {
    if (roundMinute) ms = Math.round(ms / 60000) * 60000;
    var d = new Date(ms);
    return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }

  function makePillar(stem, branch) {
    return {
      stem: stem, branch: branch,
      stemHan: STEM_HAN[stem], branchHan: BR_HAN[branch],
      han: STEM_HAN[stem] + BR_HAN[branch], ko: STEM_KO[stem] + BR_KO[branch],
      elemStem: STEM_ELEM[stem], elemBranch: BRANCH_ELEM[branch]
    };
  }

  /* 시진(지지)의 시계 기준 범위(분) — 보정 corrMin(예 -32) 적용 */
  function hourRangeClock(branch, corrMin) {
    var start = mod(branch * 120 - 60 - corrMin, 1440);
    var end = mod(start + 119, 1440);
    function hm(v) { return pad2(Math.floor(v / 60)) + ':' + pad2(v % 60); }
    return { start: start, end: end, text: hm(start) + '~' + hm(end) };
  }

  function computeSaju(opt) {
    opt = opt || {};
    var y = +opt.year, m = +opt.month, d = +opt.day;
    if (!(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return { ok: false, error: 'date' };
    var dateChk = new Date(Date.UTC(y, m - 1, d));
    if (dateChk.getUTCFullYear() !== y || dateChk.getUTCMonth() !== m - 1 || dateChk.getUTCDate() !== d) return { ok: false, error: 'date' };
    var birthDayMs = Date.UTC(y, m - 1, d);
    if (birthDayMs < MIN_MS || birthDayMs > MAX_MS) return { ok: false, error: 'range' };

    var timeKnown = !!opt.timeKnown;
    var h = timeKnown ? +opt.hour : 12;
    var mi = timeKnown ? +opt.minute : 0;
    if (timeKnown && !(h >= 0 && h <= 23 && mi >= 0 && mi <= 59)) return { ok: false, error: 'time' };

    var corr = (typeof opt.correctionMin === 'number' && isFinite(opt.correctionMin)) ? opt.correctionMin : -32;
    var boundary = opt.boundary === 'ya' ? 'ya' : 'jo';

    var birthMs = Date.UTC(y, m - 1, d, h, mi);   /* 입력한 KST 시각 */
    var solarMs = birthMs + corr * 60000;          /* 경도 보정한 태양시 */

    /* ── 연주·월주: 절입 시각과 비교(절대 시각이므로 경도 보정과 무관) ── */
    var chrono = termChrono(y);
    var gi = 0, i;
    for (i = 0; i < chrono.length; i++) {
      if (birthMs >= chrono[i].ms) gi = i; else break;
    }
    var gov = chrono[gi];
    var nextTerm = chrono[gi + 1] || null;
    var mk = gov.k;
    var sajuYear = (mk === 11) ? (gov.year - 1) : gov.year;  /* 소한(1월)은 아직 전 해 */
    var yStem = mod(sajuYear - 4, 10), yBranch = mod(sajuYear - 4, 12);
    var mStem = mod(2 * (yStem % 5) + 2 + mk, 10);
    var mBranch = (2 + mk) % 12;

    /* ── 일주: 보정 시각의 날짜(+조자시면 23시 이후 다음날) ── */
    var sd = new Date(solarMs);
    var sy = sd.getUTCFullYear(), sm = sd.getUTCMonth() + 1, sday = sd.getUTCDate();
    var sh = sd.getUTCHours(), smin = sd.getUTCMinutes();
    var dayShift = 0;
    if (!timeKnown) {
      var baseJdn = jdnFromYMD(y, m, d);
      dayShift = 0;
      var dayIdx0 = mod(baseJdn + 49, 60);
    }
    if (timeKnown) {
      var solarJdn = jdnFromYMD(sy, sm, sday);
      if (boundary === 'jo' && sh === 23) dayShift = 1;
      var dayIdx = mod(solarJdn + 49 + dayShift, 60);
    } else {
      dayIdx = dayIdx0;
    }
    var dStem = dayIdx % 10, dBranch = dayIdx % 12;

    /* ── 시주 ── */
    var hourBranch = null, hourStem = null, hourIdx = null;
    if (timeKnown) {
      var mins = sh * 60 + smin;
      hourBranch = Math.floor(mod(mins + 60, 1440) / 120);
      hourStem = mod(2 * (dStem % 5) + hourBranch, 10);
      hourIdx = hourBranch;
    }

    var pYear = makePillar(yStem, yBranch);
    var pMonth = makePillar(mStem, mBranch);
    var pDay = makePillar(dStem, dBranch);
    var pHour = timeKnown ? makePillar(hourStem, hourBranch) : null;

    /* ── 오행 개수 (천간·지지 각 1개) ── */
    var counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    var all = timeKnown ? [pYear, pMonth, pDay, pHour] : [pYear, pMonth, pDay];
    for (i = 0; i < all.length; i++) {
      counts[all[i].elemStem]++;
      counts[all[i].elemBranch]++;
    }
    var totalChars = timeKnown ? 8 : 6;

    /* ── 안내용 메모 ── */
    var notes = [];
    var corrKey = opt.correctionKey || (corr === -32 ? 'seoul' : (corr === 0 ? 'none' : 'general'));
    var CORR_LONG = { seoul: '서울 기준 −32분', general: '전국 평균 −30분', none: '보정 안 함(표준시 그대로)', unknown: '지역 모름(전국 평균 −30분)' };
    var CORR_SHORT = { seoul: '서울 −32분', general: '전국 평균 −30분', none: '보정 안 함', unknown: '지역 모름(−30분)' };
    var corrLabel = CORR_LONG[corrKey] || ('지역 보정 ' + corr + '분');
    var corrLabelShort = CORR_SHORT[corrKey] || ('보정 ' + corr + '분');
    if (timeKnown) {
      notes.push('보정 시각: ' + fmtKst(solarMs) + ' (' + corrLabel + ')');
    } else {
      notes.push('태어난 시각을 몰라 정오 12:00 기준으로 연·월주를 계산했어요.');
    }
    notes.push('연주: ' + gov.year + '년 ' + gov.name + '(' + gov.han + ', ' + fmtKstMDHM(gov.ms, true) + ') ' + (birthMs >= gov.ms ? '이후' : '') +
      ' → ' + sajuYear + '년 ' + STEM_HAN[yStem] + BR_HAN[yBranch] + '년(' + STEM_KO[yStem] + BR_KO[yBranch] + '년)');
    notes.push('월주: ' + gov.name + '(' + gov.han + ') ~ ' + (nextTerm ? nextTerm.name + '(' + nextTerm.han + ')' : '다음 절기') +
      ' 사이 → ' + STEM_HAN[mStem] + BR_HAN[mBranch] + '월(' + STEM_KO[mStem] + BR_KO[mBranch] + '월)');
    if (timeKnown) {
      notes.push('일주: ' + fmtKstDate(solarMs) + (dayShift ? ' → 조자시(23시 이후)라 다음날 일진로' : '') + ' ' + pDay.han + '일(' + pDay.ko + '일)');
      var hr = hourRangeClock(hourBranch, corr);
      notes.push('시주: 보정 시각 ' + fmtKstHM(solarMs) + ' → ' + BR_TIME_KO[hourBranch] + '(' + BR_HAN[hourBranch] + '時, 시계 기준 ' + hr.text + ', ' + corrLabel + ') → ' + pHour.han + '(' + pHour.ko + ')');
      notes.push('자정 경계: ' + (boundary === 'jo' ? '조자시 — 보정 후 23시부터 다음날 자시(기본)' : '야자시 — 23~24시는 당일 일주 유지'));
    }

    /* 절입일(시각 모름) 또는 절입 시각 ±5분 이내 안내 */
    var termNear = false, termNearName = '';
    for (i = 0; i < chrono.length; i++) {
      if (chrono[i].ms >= birthDayMs && chrono[i].ms < birthDayMs + 86400000) { termNear = true; termNearName = chrono[i].name; break; }
    }
    if (!timeKnown && termNear) {
      notes.push('안내: 태어난 날에 ' + termNearName + ' 절입이 있어 시각에 따라 해·달 기둥이 달라질 수 있어요(정오 기준 계산).');
    }
    if (timeKnown) {
      for (i = 0; i < chrono.length; i++) {
        if (Math.abs(birthMs - chrono[i].ms) < 5 * 60000) {
          notes.push('안내: ' + chrono[i].name + ' 절입 시각(' + fmtKst(chrono[i].ms, true) + ')과 5분 이내예요. 1분 안팎 오차로 기둥이 달라질 수 있어요.');
        }
      }
    }

    return {
      ok: true,
      input: { year: y, month: m, day: d, hour: h, minute: mi, timeKnown: timeKnown, correctionMin: corr, correctionKey: corrKey, correctionLabel: corrLabelShort, correctionLabelLong: corrLabel, boundary: boundary },
      birthMs: birthMs, solarMs: solarMs,
      solar: { year: sy, month: sm, day: sday, hour: sh, minute: smin },
      sajuYear: sajuYear, monthOrder: mk,
      governingTerm: gov, nextTerm: nextTerm,
      pillars: { year: pYear, month: pMonth, day: pDay, hour: pHour },
      dayIdx: dayIdx, hourBranch: hourBranch,
      dayMaster: DAY_MASTER[dStem], hourMessage: timeKnown ? HOUR_MSG[hourBranch] : null,
      ohaeng: counts, totalChars: totalChars,
      dayShift: dayShift, notes: notes, termNear: termNear
    };
  }

  function buildShareText(r) {
    var d = r.input, lines = [];
    lines.push('[육아한눈 · 아기 시주·오행 간단 보기]');
    lines.push(d.year + '년 ' + d.month + '월 ' + d.day + '일' + (d.timeKnown ? ' ' + pad2(d.hour) + ':' + pad2(d.minute) : ' (시각 모름)'));
    var p = r.pillars;
    var cols = [['년주', p.year], ['월주', p.month], ['일주', p.day]];
    if (p.hour) cols.push(['시주', p.hour]);
    lines.push(cols.map(function (c) { return c[0] + ' ' + c[1].han + '(' + c[1].ko + ')'; }).join(' · '));
    lines.push('오행: 목 ' + r.ohaeng.wood + ' · 화 ' + r.ohaeng.fire + ' · 토 ' + r.ohaeng.earth + ' · 금 ' + r.ohaeng.metal + ' · 수 ' + r.ohaeng.water + ' (총 ' + r.totalChars + '자)');
    lines.push('일간: ' + r.dayMaster.name + ' — ' + r.dayMaster.title);
    if (r.hourMessage) lines.push('시주 한 줄: ' + r.hourMessage);
    lines.push('전통문화·재미로 보는 참고용 · https://yukahannun.com/saju.html');
    return lines.join('\n');
  }

  var Saju = {
    compute: computeSaju,
    solarTerms: getTerms,
    buildShareText: buildShareText,
    sunApparentLon: sunApparentLon,
    hourRangeClock: hourRangeClock,
    fmtKst: fmtKst,
    DAY_MASTER: DAY_MASTER,
    HOUR_MSG: HOUR_MSG,
    BR_TIME_KO: BR_TIME_KO,
    STEM_HAN: STEM_HAN, STEM_KO: STEM_KO, BR_HAN: BR_HAN, BR_KO: BR_KO,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, ELEM_KO: ELEM_KO, ELEM_HAN: ELEM_HAN, ELEMS: ELEMS,
    MIN_YEAR: MIN_YEAR, MAX_YEAR: MAX_YEAR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Saju;
  if (root) root.Saju = Saju;

  /* ============================================================
     4. 화면 (브라우저 전용)
     ============================================================ */
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  var lastResult = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function elClass(elem) { return 'el-' + elem; }

  function fillTimeSelects() {
    var hSel = $('birth-hour'), mSel = $('birth-minute'), i, o;
    if (!hSel || !mSel) return;
    hSel.innerHTML = '<option value="">시</option>';
    mSel.innerHTML = '<option value="">분</option>';
    for (i = 0; i < 24; i++) {
      o = document.createElement('option');
      o.value = String(i); o.textContent = pad2(i) + '시';
      hSel.appendChild(o);
    }
    for (i = 0; i < 60; i++) {
      o = document.createElement('option');
      o.value = String(i); o.textContent = pad2(i) + '분';
      mSel.appendChild(o);
    }
  }

  function corrValue() {
    var v = $('saju-corr') ? $('saju-corr').value : 'seoul';
    if (v === 'seoul') return -32;
    if (v === 'general' || v === 'unknown') return -30;
    return 0;
  }
  function corrLabelShort() {
    var v = $('saju-corr') ? $('saju-corr').value : 'seoul';
    if (v === 'seoul') return '서울 −32분';
    if (v === 'general') return '전국 평균 −30분';
    if (v === 'unknown') return '지역 모름(−30분)';
    return '보정 안 함';
  }
  function boundaryLabelShort() {
    var v = $('saju-boundary') ? $('saju-boundary').value : 'jo';
    return v === 'ya' ? '야자시' : '조자시';
  }
  function updateSummary() {
    var s = $('saju-opt-summary');
    if (s) s.textContent = corrLabelShort() + ' · ' + boundaryLabelShort();
  }

  function showError(msg) {
    var e = $('saju-error');
    if (!e) return;
    if (msg) { e.textContent = msg; e.hidden = false; } else { e.textContent = ''; e.hidden = true; }
  }

  function renderPillars(r) {
    var items = [
      { key: '년주', han: '年柱', p: r.pillars.year, cls: '' },
      { key: '월주', han: '月柱', p: r.pillars.month, cls: '' },
      { key: '일주', han: '日柱', p: r.pillars.day, cls: ' is-day' },
      { key: '시주', han: '時柱', p: r.pillars.hour, cls: r.pillars.hour ? '' : ' is-unknown' }
    ];
    return items.map(function (it) {
      if (!it.p) {
        return '<div class="pillar' + it.cls + '">' +
          '<span class="pillar-label">' + it.key + ' · ' + it.han + '</span>' +
          '<span class="pillar-han"><span class="st">?</span><span class="br">?</span></span>' +
          '<span class="pillar-ko">시각 모름</span>' +
          '<span class="pillar-el"><span class="el-dot">3기둥 6자</span></span>' +
          '</div>';
      }
      var p = it.p;
      return '<div class="pillar' + it.cls + '">' +
        '<span class="pillar-label">' + it.key + ' · ' + it.han + '</span>' +
        '<span class="pillar-han"><span class="st" title="천간">' + p.stemHan + '</span><span class="br" title="지지">' + p.branchHan + '</span></span>' +
        '<span class="pillar-ko">' + p.ko + '</span>' +
        '<span class="pillar-el"><span class="el-dot ' + elClass(p.elemStem) + '">' + STEM_KO[p.stem] + ' · ' + ELEM_KO[p.elemStem] + '</span>' +
        '<span class="el-dot ' + elClass(p.elemBranch) + '">' + BR_KO[p.branch] + ' · ' + ELEM_KO[p.elemBranch] + '</span></span>' +
        '</div>';
    }).join('');
  }

  function renderOhaeng(r) {
    var total = r.totalChars, max = 0;
    ELEMS.forEach(function (e) { if (r.ohaeng[e] > max) max = r.ohaeng[e]; });
    var rows = ELEMS.map(function (e) {
      var n = r.ohaeng[e], pct = Math.round(n / total * 100);
      return '<div class="ohaeng-row">' +
        '<span class="ohaeng-name">' + ELEM_KO[e] + '<small>' + ELEM_HAN[e] + '</small></span>' +
        '<div class="ohaeng-track" role="img" aria-label="' + ELEM_KO[e] + ' ' + n + '개, ' + pct + '%"><div class="ohaeng-fill el-bg-' + e + '" style="width:' + pct + '%"></div></div>' +
        '<span class="ohaeng-num">' + n + '개 · ' + pct + '%</span>' +
        '</div>';
    }).join('');
    var top = ELEMS.filter(function (e) { return r.ohaeng[e] === max; }).map(function (e) { return ELEM_KO[e]; });
    var summary;
    if (max === 0) summary = '';
    else if (top.length === ELEMS.length) summary = '오행이 모두 고르게 들어 있어요.';
    else if (top.length >= 3) summary = '여러 오행이 고르게 퍼져 있어요(가장 많은 오행 ' + max + '개).';
    else summary = '가장 많은 오행은 ' + top.join('·') + '(' + max + '개)이에요.';
    return { rows: rows, summary: summary };
  }

  function renderResult(r) {
    lastResult = r;
    var res = $('saju-result');
    if (!res) return;
    var d = r.input;
    var title = d.year + '년 ' + d.month + '월 ' + d.day + '일';
    title += d.timeKnown ? ' ' + pad2(d.hour) + ':' + pad2(d.minute) : ' (시각 모름)';
    $('saju-result-title').textContent = title;
    var sub = d.timeKnown
      ? '보정 시각 ' + fmtKst(r.solarMs) + ' · ' + (d.correctionLabel || corrLabelFromMin(d.correctionMin)) + ' · ' + (d.boundary === 'ya' ? '야자시 기준' : '조자시 기준')
      : '시각을 몰라 정오 기준 · ' + (d.correctionLabel || corrLabelFromMin(d.correctionMin)) + ' · 시주 없이 3기둥 6자';
    $('saju-result-sub').textContent = sub;

    $('saju-pillars').innerHTML = renderPillars(r);

    var oh = renderOhaeng(r);
    $('saju-ohaeng').innerHTML = oh.rows;
    $('saju-ohaeng-summary').textContent = oh.summary + ' (총 ' + r.totalChars + '자 기준)';

    /* 일간 카드 */
    var dm = r.dayMaster;
    $('saju-day-card').innerHTML =
      '<span class="saju-card-tag">일간 日干 · ' + dm.name + '</span>' +
      '<h3 class="saju-card-title">' + esc(dm.title) + '</h3>' +
      '<ul class="saju-kw">' + dm.keywords.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' +
      '<p class="saju-card-desc">' + esc(dm.desc) + '</p>';

    /* 시주 카드 */
    var hc = $('saju-hour-card');
    if (r.hourMessage) {
      hc.innerHTML =
        '<span class="saju-card-tag">시주 時柱 · ' + BR_TIME_KO[r.hourBranch] + ' (' + BR_HAN[r.hourBranch] + '時)</span>' +
        '<h3 class="saju-card-title">' + BR_TIME_KO[r.hourBranch] + ' 한 줄</h3>' +
        '<p class="saju-card-desc">' + esc(r.hourMessage) + '</p>' +
        '<p class="saju-card-fine">시주: ' + r.pillars.hour.han + '(' + r.pillars.hour.ko + ') · 시계 기준 ' + hourRangeClock(r.hourBranch, d.correctionMin).text + ' (' + (d.correctionLabel || corrLabelFromMin(d.correctionMin)) + ')</p>';
    } else {
      hc.innerHTML =
        '<span class="saju-card-tag">시주 時柱 · 시각 모름</span>' +
        '<h3 class="saju-card-title">시각을 알면 시주 한 줄이 보여요</h3>' +
        '<p class="saju-card-desc">태어난 시각을 몰라 시주를 빼고 3기둥 6자로 계산했어요. 시각을 알면 시간 띠 한 줄 메시지와 시주 두 글자도 함께 볼 수 있어요.</p>';
    }

    $('saju-notes').innerHTML = r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');

    res.hidden = false;
    if ($('saju-action-note')) $('saju-action-note').textContent = '';
    try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { res.scrollIntoView(); }
  }

  function onSubmit(ev) {
    if (ev) ev.preventDefault();
    showError('');
    var dateVal = ($('birth-date') || {}).value || '';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateVal);
    if (!m) { showError('양력 생년월일을 골라 주세요.'); if ($('birth-date')) $('birth-date').focus(); return; }
    var y = +m[1], mo = +m[2], dd = +m[3];
    var timeUnknown = $('time-unknown') && $('time-unknown').checked;
    var hVal = $('birth-hour') ? $('birth-hour').value : '';
    var mVal = $('birth-minute') ? $('birth-minute').value : '';
    if (!timeUnknown) {
      if (hVal === '' || mVal === '') {
        showError('태어난 시와 분을 고르거나, 모르면 ‘태어난 시각을 몰라요’를 체크해 주세요.');
        if (hVal === '' && $('birth-hour')) $('birth-hour').focus(); else if ($('birth-minute')) $('birth-minute').focus();
        return;
      }
    }
    var r = computeSaju({
      year: y, month: mo, day: dd,
      hour: hVal === '' ? 0 : +hVal, minute: mVal === '' ? 0 : +mVal,
      timeKnown: !timeUnknown,
      correctionMin: corrValue(),
      correctionKey: ($('saju-corr') ? $('saju-corr').value : 'seoul'),
      boundary: $('saju-boundary') ? $('saju-boundary').value : 'jo'
    });
    if (!r.ok) {
      if (r.error === 'range') showError('1950년 1월 1일부터 2030년 12월 31일 사이의 날짜만 볼 수 있어요.');
      else if (r.error === 'time') showError('태어난 시각을 다시 확인해 주세요.');
      else showError('양력 생년월일을 다시 확인해 주세요.');
      return;
    }
    renderResult(r);
  }

  function onReset() {
    var f = $('saju-form');
    if (f) f.reset();
    if ($('time-unknown')) $('time-unknown').checked = false;
    if ($('birth-hour')) $('birth-hour').disabled = false;
    if ($('birth-minute')) $('birth-minute').disabled = false;
    if ($('saju-corr')) $('saju-corr').value = 'seoul';
    if ($('saju-boundary')) $('saju-boundary').value = 'jo';
    updateSummary();
    showError('');
    if ($('saju-result')) $('saju-result').hidden = true;
    lastResult = null;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return copyFallback(text); });
    }
    return Promise.resolve(copyFallback(text));
  }
  function copyFallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function setNote(msg) { var n = $('saju-action-note'); if (n) { n.textContent = msg; } }

  function onShareText() {
    if (!lastResult) return;
    copyText(buildShareText(lastResult)).then(function (ok) {
      setNote(ok ? '결과 텍스트를 복사했어요.' : '복사가 되지 않으면 결과 문구를 길게 눌러 복사해 주세요.');
    });
  }

  /* ---------- 카드 이미지 (1080×1350) ---------- */
  function wrapLines(ctx, text, maxW) {
    var tokens = String(text).split(/\s+/), lines = [], line = '';
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      var test = line ? line + ' ' + tk : tk;
      if (ctx.measureText(test).width <= maxW) { line = test; continue; }
      if (line) { lines.push(line); line = ''; }
      if (ctx.measureText(tk).width <= maxW) { line = tk; continue; }
      var cur = '';
      for (var j = 0; j < tk.length; j++) {
        if (ctx.measureText(cur + tk[j]).width > maxW) { lines.push(cur); cur = ''; }
        cur += tk[j];
      }
      line = cur;
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var ELEM_COLOR = { wood: '#4F8F5F', fire: '#D06A45', earth: '#C29A45', metal: '#8B8F98', water: '#4C7FA6' };
  var FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

  function buildCardCanvas(r) {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    if (!x) return c;
    /* 배경 */
    x.fillStyle = '#FAF7F0'; x.fillRect(0, 0, W, H);
    /* 카드 */
    x.save();
    x.shadowColor = 'rgba(38,36,31,0.10)'; x.shadowBlur = 40; x.shadowOffsetY = 14;
    x.fillStyle = '#FFFFFF'; roundRect(x, 48, 48, W - 96, H - 96, 40); x.fill();
    x.restore();
    /* 헤더 */
    x.fillStyle = '#2F7D5E';
    x.beginPath(); x.arc(112, 114, 30, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FFFFFF'; x.font = '800 30px ' + FONT; x.textBaseline = 'middle';
    x.fillText('육', 97, 116);
    x.fillStyle = '#26241F'; x.font = '800 34px ' + FONT; x.textBaseline = 'alphabetic';
    x.fillText('육아한눈', 156, 126);
    x.fillStyle = '#9C968A'; x.font = '600 22px ' + FONT; x.textAlign = 'right';
    x.fillText('yukahannun.com/saju.html', W - 96, 122);
    x.textAlign = 'left';

    /* 제목 */
    x.fillStyle = '#26241F'; x.font = '850 58px ' + FONT;
    x.fillText('아기 시주·오행 간단 보기', 96, 226);
    var d = r.input;
    var sub = d.year + '년 ' + d.month + '월 ' + d.day + '일' + (d.timeKnown ? ' ' + pad2(d.hour) + ':' + pad2(d.minute) : ' · 시각 모름');
    x.fillStyle = '#6F6A5F'; x.font = '600 28px ' + FONT;
    x.fillText(sub, 96, 276);
    var sub2 = r.input.timeKnown ? ('보정 시각 ' + fmtKst(r.solarMs) + ' · ' + (r.input.correctionLabel || corrLabelFromMin(r.input.correctionMin)) + ' · ' + (r.input.boundary === 'ya' ? '야자시' : '조자시')) : '정오 기준 · 시주 없이 3기둥 6자';
    x.fillStyle = '#9C968A'; x.font = '500 22px ' + FONT;
    x.fillText(sub2, 96, 314);

    /* 4기둥 */
    var labels = [['년주', r.pillars.year], ['월주', r.pillars.month], ['일주', r.pillars.day], ['시주', r.pillars.hour]];
    var bx = 96, bw = 210, gap = 16, by = 348, bh = 224;
    for (var i = 0; i < 4; i++) {
      var ox = bx + i * (bw + gap);
      x.fillStyle = i === 2 ? '#EEF7F1' : '#FCFAF5';
      roundRect(x, ox, by, bw, bh, 22); x.fill();
      x.strokeStyle = i === 2 ? '#9CCBB4' : '#E8E1D2'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#6F6A5F'; x.font = '800 22px ' + FONT; x.textAlign = 'center';
      x.fillText(labels[i][0], ox + bw / 2, by + 38);
      var p = labels[i][1];
      if (p) {
        x.fillStyle = '#26241F'; x.font = '800 74px ' + FONT;
        x.fillText(p.stemHan, ox + bw / 2 - 38, by + 130);
        x.fillStyle = '#256349';
        x.fillText(p.branchHan, ox + bw / 2 + 38, by + 130);
        x.fillStyle = '#6F6A5F'; x.font = '700 24px ' + FONT;
        x.fillText(p.ko, ox + bw / 2, by + 176);
        x.fillStyle = '#9C968A'; x.font = '600 19px ' + FONT;
        x.fillText(STEM_KO[p.stem] + '·' + ELEM_KO[p.elemStem] + '  ' + BR_KO[p.branch] + '·' + ELEM_KO[p.elemBranch], ox + bw / 2, by + 210);
      } else {
        x.fillStyle = '#C9C2B3'; x.font = '800 64px ' + FONT;
        x.fillText('? ?', ox + bw / 2, by + 130);
        x.fillStyle = '#9C968A'; x.font = '700 24px ' + FONT;
        x.fillText('시각 모름', ox + bw / 2, by + 176);
        x.fillStyle = '#9C968A'; x.font = '600 19px ' + FONT;
        x.fillText('3기둥 6자', ox + bw / 2, by + 210);
      }
    }
    x.textAlign = 'left';

    /* 오행 막대 */
    var oy = 612;
    x.fillStyle = '#26241F'; x.font = '800 28px ' + FONT;
    x.fillText('오행 비율 (총 ' + r.totalChars + '자)', 96, oy);
    oy += 20;
    for (var e = 0; e < ELEMS.length; e++) {
      var el = ELEMS[e], n = r.ohaeng[el], pct = r.totalChars ? n / r.totalChars : 0;
      var ry = oy + e * 36;
      x.fillStyle = '#26241F'; x.font = '800 24px ' + FONT;
      x.fillText(ELEM_KO[el] + ' ' + ELEM_HAN[el], 96, ry + 22);
      x.fillStyle = '#F3EFE4'; roundRect(x, 190, ry + 6, 560, 18, 9); x.fill();
      if (pct > 0) {
        x.fillStyle = ELEM_COLOR[el]; roundRect(x, 190, ry + 6, Math.max(18, 560 * pct), 18, 9); x.fill();
      }
      x.fillStyle = '#6F6A5F'; x.font = '600 22px ' + FONT; x.textAlign = 'right';
      x.fillText(n + '개 · ' + Math.round(pct * 100) + '%', W - 96, ry + 24);
      x.textAlign = 'left';
    }

    /* 일간 카드 */
    var dy = 826;
    x.fillStyle = '#EEF7F1'; roundRect(x, 96, dy, W - 192, 214, 26); x.fill();
    x.strokeStyle = '#CFE3D6'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#256349'; x.font = '800 22px ' + FONT;
    x.fillText('일간 ' + r.dayMaster.name + ' · ' + r.dayMaster.keywords.join(' · '), 126, dy + 42);
    x.fillStyle = '#26241F'; x.font = '850 40px ' + FONT;
    x.fillText(r.dayMaster.title, 126, dy + 92);
    x.fillStyle = '#4E4A42'; x.font = '500 23px ' + FONT;
    var dlines = wrapLines(x, r.dayMaster.desc, W - 252).slice(0, 3);
    for (var li = 0; li < dlines.length; li++) x.fillText(dlines[li], 126, dy + 132 + li * 30);

    /* 시주 한 줄 */
    var hy = 1090;
    if (r.hourMessage) {
      x.fillStyle = '#256349'; x.font = '800 22px ' + FONT;
      x.fillText('시주 한 줄 · ' + BR_TIME_KO[r.hourBranch] + ' (' + BR_HAN[r.hourBranch] + '時) · ' + r.pillars.hour.han, 96, hy);
      x.fillStyle = '#26241F'; x.font = '700 28px ' + FONT;
      var hlines = wrapLines(x, r.hourMessage, W - 192).slice(0, 2);
      for (var hj = 0; hj < hlines.length; hj++) x.fillText(hlines[hj], 96, hy + 40 + hj * 34);
    } else {
      x.fillStyle = '#256349'; x.font = '800 22px ' + FONT;
      x.fillText('시주 한 줄', 96, hy);
      x.fillStyle = '#6F6A5F'; x.font = '600 26px ' + FONT;
      x.fillText('태어난 시각을 알면 시주 두 글자와 한 줄 메시지도 볼 수 있어요.', 96, hy + 42);
    }

    /* 하단 고지 */
    x.fillStyle = '#9C968A'; x.font = '500 20px ' + FONT;
    x.fillText('전통문화·재미로 보는 참고용입니다. 아이의 성격과 미래를 단정하지 않아요.', 96, H - 88);
    x.fillStyle = '#2F7D5E'; x.font = '700 20px ' + FONT;
    x.fillText('육아한눈 · yukahannun.com/saju.html', 96, H - 58);
    return c;
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1200);
  }

  function onShareImage() {
    if (!lastResult) return;
    var r = lastResult;
    var c = buildCardCanvas(r);
    var fname = 'yuka-saju-' + r.input.year + pad2(r.input.month) + pad2(r.input.day) + '.png';
    if (!c.toBlob) { setNote('이 브라우저에서는 카드 이미지를 만들 수 없어요.'); return; }
    c.toBlob(function (blob) {
      if (!blob) { setNote('카드 이미지를 만들지 못했어요.'); return; }
      try {
        var file = (typeof File !== 'undefined') ? new File([blob], fname, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: '아기 시주·오행 간단 보기', text: buildShareText(r) })
            .then(function () { setNote('공유 창을 열었어요.'); })
            .catch(function (err) {
              if (err && err.name === 'AbortError') { setNote(''); return; }
              downloadBlob(blob, fname); setNote('카드 이미지를 저장했어요.');
            });
        } else {
          downloadBlob(blob, fname);
          setNote('카드 이미지를 저장했어요 (' + fname + ')');
        }
      } catch (e) {
        downloadBlob(blob, fname); setNote('카드 이미지를 저장했어요.');
      }
    }, 'image/png');
  }

  function init() {
    fillTimeSelects();
    var form = $('saju-form');
    if (form) form.addEventListener('submit', onSubmit);
    if ($('saju-reset')) $('saju-reset').addEventListener('click', onReset);
    var tu = $('time-unknown');
    if (tu) tu.addEventListener('change', function () {
      var hSel = $('birth-hour'), mSel = $('birth-minute');
      if (hSel) hSel.disabled = tu.checked;
      if (mSel) mSel.disabled = tu.checked;
    });
    if ($('saju-corr')) $('saju-corr').addEventListener('change', updateSummary);
    if ($('saju-boundary')) $('saju-boundary').addEventListener('change', updateSummary);
    if ($('saju-share-image')) $('saju-share-image').addEventListener('click', onShareImage);
    if ($('saju-share-text')) $('saju-share-text').addEventListener('click', onShareText);
    updateSummary();

    /* 미리보기용: 주소 뒤 ?preview=YYYY-MM-DD-HH-MM 로 예시 결과를 바로 그려 줍니다 */
    var m = /[?&]preview=(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})/.exec(location.search || '');
    if (m) {
      if ($('birth-date')) $('birth-date').value = m[1] + '-' + m[2] + '-' + m[3];
      if ($('birth-hour')) $('birth-hour').value = String(+m[4]);
      if ($('birth-minute')) $('birth-minute').value = String(+m[5]);
      onSubmit(null);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
