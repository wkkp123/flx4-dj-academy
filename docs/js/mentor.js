/**
 * FLX4 DJ Academy — Pro DJ Mentor & 3-Tier Interactive Curriculum
 * Written in the voice of a world-class DJ mentoring an apprentice
 * from Beginner -> Intermediate -> Advanced Headliner.
 */

export const MENTOR_GUIDES = {
  'play': {
    title: 'PLAY / PAUSE 버튼',
    subtitle: '트랙을 재생하거나 일시정지하는 가장 기본 버튼',
    what: '데크에 올라간 곡을 재생하고 멈춥니다. 초록색 LED가 깜빡이면 대기 중, 계속 켜져 있으면 재생 중이라는 뜻이에요.',
    proTip: '실전에서는 박자(4박자 중 첫 박 "원!")에 맞춰 Play를 누르는 습관을 들이세요. 파형의 빨간색 마디선(다운비트)에 맞춰 누르면 두 곡이 기가 막히게 맞아떨어집니다.',
    tryNow: '키보드 [Q](Deck 1) 또는 [P](Deck 2)로도 바로 재생/정지할 수 있어요!',
  },
  'cue': {
    title: 'CUE 버튼 (기준점 복귀)',
    subtitle: '곡의 출발 지점을 찍고, 언제든 거기로 돌아오는 버튼',
    what: '재생 중에 CUE를 누르면 즉시 멈추면서 미리 찍어둔 시작점(주황색 마커)으로 돌아갑니다. 정지 상태에서 꾹 누르고 있으면 누른 동안만 미리듣기가 돼요.',
    proTip: '프로 DJ들은 곡을 틀기 전에 "쿵-쿵-쿵-쿵" 박자에 맞춰 CUE 버튼을 3번 톡-톡-톡 쳐서 리듬을 맞춘 뒤, 네 번째 박자에 PLAY를 누릅니다. 이걸 "큐 탭핑"이라고 해요!',
    tryNow: '곡을 멈춘 상태에서 파형을 클릭해 위치를 옮긴 뒤 CUE를 눌러 새 기준점을 찍어보세요.',
  },
  'jog': {
    title: '조그휠 (JOG WHEEL)',
    subtitle: '턴테이블처럼 스크래치하고 박자를 미세 조정하는 핵심 휠',
    what: 'LP 레코드판 역할을 하는 휠입니다. 마우스로 좌우로 드래그하면 곡을 앞뒤로 스크래치하거나 원하는 지점을 정밀하게 찾을 수 있어요.',
    proTip: '두 곡을 섞다가 박자가 미세하게 어긋날 때, 아래쪽 `◀ BEND -` / `BEND + ▶` 버튼(피치 벤드)으로 살짝 밀어주거나 당겨주면 관객은 눈치채지 못하게 박자를 딱 맞출 수 있습니다.',
    tryNow: '조그휠 중앙을 마우스로 좌우로 쓱쓱 문질러 스크래치를 해보세요!',
  },
  'tempo': {
    title: 'TEMPO (BPM) 슬라이더',
    subtitle: '곡의 재생 속도(BPM)를 빠르게 또는 느리게 조절',
    what: '슬라이더를 아래(+ 방향)로 내리면 곡이 빨라지고, 위로(- 방향) 올리면 느려집니다. 실제 Pioneer 장비도 아래쪽이 + (빠르게)입니다!',
    proTip: '보통 원곡 BPM에서 ±6% 이내로 조절해야 보컬이나 악기 소리가 어색하지 않아요. 라이브러리의 "추천 곡"은 이미 이 범위 안의 곡을 골라줍니다.',
    tryNow: '슬라이더를 움직여서 상단 BPM 숫자가 실시간으로 바뀌는 걸 확인해 보세요.',
  },
  'sync': {
    title: 'BEAT SYNC (자동 박자 맞춤)',
    subtitle: '버튼 한 번으로 반대쪽 데크와 BPM·박자를 완벽하게 동기화',
    what: '누르는 즉시 현재 데크의 BPM을 메인 데크와 똑같이 맞추고, 두 곡의 비트 위치(Beat Grid)까지 자동으로 정렬해 줍니다.',
    proTip: '입문 단계에서는 Beat Sync를 적극 쓰세요! 박자 맞추는 부담을 덜고 대신 "언제 들어갈지(프레이징)"와 "EQ로 어떻게 섞을지"에 집중하는 게 훨씬 빨리 느는 비결입니다.',
    tryNow: 'Deck 1과 Deck 2에 각각 곡을 올리고, Deck 2의 SYNC를 누른 뒤 재생해 보세요.',
  },
  'trim': {
    title: 'TRIM (입력 게인 노브)',
    subtitle: '곡마다 다른 녹음 볼륨 크기를 똑같이 맞추는 노브',
    what: '유튜브나 MP3마다 원래 소리가 큰 곡, 작은 곡이 다릅니다. TRIM으로 두 곡의 기본 음량을 비슷하게 맞춰두는 거예요.',
    proTip: '중앙 레벨 미터(VU Meter)를 보세요! 초록~노랑 끝자락까지 올라오고 빨간불(피크)은 살짝만 닿거나 안 닿게 맞추는 게 프로의 기본 매너입니다.',
    tryNow: '노브를 위아래로 드래그해서 조절하고, 더블클릭하면 기본값(12시)으로 돌아옵니다.',
  },
  'eq-high': {
    title: 'EQ HIGH (고음역대)',
    subtitle: '하이햇, 심벌즈, 보컬의 선명한 치찰음을 조절',
    what: '곡의 반짝이는 고음(2.8kHz 이상)을 줄이거나 키웁니다. 왼쪽 끝으로 돌리면 고음이 완전히 빠집니다.',
    proTip: '두 곡을 섞을 때 새 곡의 하이햇이 너무 시끄러우면 HIGH를 10시 방향 정도로 살짝 줄여두고 들어오면 훨씬 부드러워요.',
    tryNow: '노브를 왼쪽으로 끝까지 돌려보며 하이햇 소리가 사라지는 걸 들어보세요.',
  },
  'eq-mid': {
    title: 'EQ MID (중음역대)',
    subtitle: '보컬, 멜로디, 신스, 스네어가 들어있는 핵심 대역',
    what: '사람 귀에 가장 잘 들리는 멜로디와 목소리(약 1kHz 주변)를 조절합니다.',
    proTip: '보컬이 있는 두 곡을 동시에 틀면 목소리가 겹쳐서 정신없어요. 이때 나가는 곡의 MID를 줄이고 들어오는 곡의 MID를 올려주면 깔끔하게 바통 터치가 됩니다.',
    tryNow: 'MID를 줄였을 때 멜로디와 코드가 뒤로 물러나는 느낌을 귀로 익혀보세요.',
  },
  'eq-low': {
    title: 'EQ LOW (저음역대 / 베이스) ★필수★',
    subtitle: '킥 드럼과 베이스라인 — 디제잉 믹싱의 80%는 여기서 결정!',
    what: '가슴을 울리는 묵직한 저음(250Hz 이하)을 조절합니다.',
    proTip: '절대 잊지 마세요: "두 곡의 LOW(베이스)를 동시에 12시에 두면 소리가 뭉개지고 지저분해진다!" 새 곡을 넣을 땐 LOW를 왼쪽 끝까지 깎고 들어온 뒤, 8마디나 16마디 첫 박에 두 데크의 LOW를 서로 맞바꾸는 "베이스 스왑(Bass Swap)"을 해보세요.',
    tryNow: '재생 중인 곡의 LOW를 왼쪽 끝까지 돌렸다가 박자에 맞춰 12시로 탁 올려보세요!',
  },
  'cfx': {
    title: 'CFX / FILTER 노브',
    subtitle: '왼쪽은 먹먹한 물속 소리(LPF), 오른쪽은 얇아지는 빌드업(HPF)',
    what: '12시(중앙)가 원본 소리입니다. 왼쪽으로 돌리면 고음이 깎이고(Low-Pass), 오른쪽으로 돌리면 저음이 깎입니다(High-Pass).',
    proTip: '곡을 끝낼 때 오른쪽으로 천천히 돌려 소리를 가볍게 띄워 보내거나, 드롭 직전에 왼쪽으로 살짝 잠갔다가 드롭 순간 12시로 탁 풀면 엄청난 쾌감이 생겨요!',
    tryNow: 'SMART CFX 버튼을 켠 상태에서 이 노브를 돌려보면 에코까지 같이 걸립니다!',
  },
  'smart-cfx': {
    title: 'SMART CFX (DDJ-FLX4 시그니처)',
    subtitle: '노브 하나로 필터 + 에코 복합 이펙트를 한 번에!',
    what: 'FLX4만의 핵심 기능입니다. 켜두면 CFX 노브를 돌릴 때 단순 필터가 아니라, 박자에 맞춘 에코(Echo)와 공명 필터가 동시에 걸립니다.',
    proTip: '복잡한 이펙트 조합을 외우지 않아도, 클라이맥스 직전에 노브를 오른쪽으로 2시~3시 방향까지 올렸다가 드롭에 맞춰 12시로 확 내리면 프로 같은 전환이 완성됩니다.',
    tryNow: 'SMART CFX를 켜고 양쪽 CFX 노브를 천천히 돌려보세요.',
  },
  'smart-fader': {
    title: 'SMART FADER (DDJ-FLX4 시그니처) ★입문자 강추★',
    subtitle: '크로스페이더만 넘겨도 BPM·베이스·에코를 알아서 자동 믹싱!',
    what: '켜두면 크로스페이더를 왼쪽→오른쪽으로 미는 것만으로 ① 두 곡의 BPM이 자동으로 중간 속도로 부드럽게 변하고 ② 저음(Bass)이 자동으로 교체되며 ③ 나가는 곡에 은은한 에코가 걸립니다.',
    proTip: 'BPM이 확 다른 곡(예: 124 BPM 하우스 → 96 BPM 칠 비트)을 자연스럽게 넘길 때 최고예요.',
    tryNow: 'SMART FADER를 켜고 두 데크를 동시에 재생한 뒤 크로스페이더를 천천히 밀어보세요!',
  },
  'fader': {
    title: '채널 볼륨 페이더',
    subtitle: '각 데크의 최종 소리 크기를 부드럽게 조절',
    what: '위로 올리면 소리가 커지고, 아래로 내리면 소리가 꺼집니다.',
    proTip: '실제 클럽 DJ들은 크로스페이더보다 이 채널 페이더 두 개로 믹싱하는 경우가 많아요. 다음 곡을 서서히 페이드인할 때 아주 정교하게 조절할 수 있거든요.',
    tryNow: 'Deck 2를 올린 뒤 페이더를 0에서 천천히 올려보며 두 곡이 겹치는 순간을 느껴보세요.',
  },
  'crossfader': {
    title: '크로스페이더 (CROSSFADER)',
    subtitle: '왼쪽(Deck 1)과 오른쪽(Deck 2)을 가로로 넘나드는 슬라이더',
    what: '맨 왼쪽은 Deck 1만, 중앙은 두 곡 모두, 맨 오른쪽은 Deck 2만 나옵니다.',
    proTip: '키보드 [A]/[D]로도 부드럽게 움직일 수 있어요. SMART FADER를 켜고 넘기면 이 슬라이더 하나가 마법의 믹싱 버튼이 됩니다.',
    tryNow: '크로스페이더를 왼쪽 끝 → 중앙 → 오른쪽 끝으로 천천히 옮겨보세요.',
  },
  'beat-fx': {
    title: 'BEAT FX (비트 동기화 이펙트)',
    subtitle: '현재 BPM 박자에 딱 맞춰 걸리는 공간계 이펙트',
    what: 'ECHO(메아리), REVERB(공연장 울림), FLANGER(제트기 느낌), ROLL(박자 반복)을 선택한 채널(1 / 2 / Master)에 걸 수 있습니다.',
    proTip: '곡을 끝낼 때 ECHO를 ON 하고 채널 페이더를 쓱 내리면, 소리가 뚝 끊기지 않고 메아리가 여운을 남기며 사라지는 "에코 아웃(Echo Out)" 기술이 됩니다!',
    tryNow: 'ECHO를 선택하고 ON 버튼을 누른 뒤 DEPTH 노브를 올려보세요.',
  },
  'hot-cue': {
    title: 'HOT CUE 패드 (8개)',
    subtitle: '곡의 하이라이트·드롭 지점을 북마크해서 즉시 점프!',
    what: '비어있는 패드를 누르면 현재 재생 위치가 저장됩니다. 저장된 패드를 다시 누르면 언제든 그 지점으로 순간이동해요. (Shift+클릭으로 삭제)',
    proTip: '프로 DJ들의 국룰 세팅: 1번은 인트로 첫 박, 2번은 보컬 시작, 3번은 드롭 직전, 4번은 아웃트로!',
    tryNow: '곡이 흐를 때 패드 1번을 눌러 지점을 저장하고, 몇 초 뒤에 다시 1번을 눌러 점프해 보세요!',
  },
  'beat-loop': {
    title: 'BEAT LOOP 패드',
    subtitle: '1/4박 ~ 16박자 구간을 박자에 딱 맞게 무한 반복!',
    what: '분석된 BPM과 비트그리드에 맞춰 선택한 박자만큼 정확하게 구간 반복을 겁니다. 같은 버튼을 다시 누르거나 EXIT을 누르면 풀려요.',
    proTip: '다음 곡을 섞을 시간이 부족할 때 아웃트로에 4박(4 Beat) 루프를 걸어두면 시간이 무한정 생겨서 여유롭게 믹싱할 수 있습니다.',
    tryNow: '재생 중에 "4 BEAT" 패드를 눌러 박자가 칼같이 반복되는 걸 들어보세요.',
  },
  'pad-fx': {
    title: 'PAD FX (원터치 퍼포먼스 이펙트)',
    subtitle: '누르고 있는 동안만 즉각 반응하는 화려한 이펙트',
    what: '패드를 꾹 누르고 있는 동안 Echo, High-Pass, Underwater, Vinyl Brake 등이 즉시 걸리고, 손을 떼면 원래대로 돌아옵니다.',
    proTip: '드롭 직전 1~2박자 동안 "VINYL BRAKE"나 "ECHO 1/4"을 짧게 눌렀다 떼면 관객 반응이 확 살아납니다.',
    tryNow: 'PAD FX 탭을 누르고 아무 패드나 꾹 눌렀다가 손을 떼어보세요!',
  },
  'sampler': {
    title: 'SAMPLER (DJ 효과음 패드)',
    subtitle: '에어혼, 레이저, 라이저 등 8가지 DJ 시그니처 효과음',
    what: '곡이 재생 중이든 아니든 누르는 즉시 효과음이 Master 출력으로 얹어집니다.',
    proTip: '너무 자주 쓰면 산만해지니, 곡이 확 바뀌는 순간이나 하이라이트 드롭 직전에 "RISER"나 "SUB DROP"을 딱 한 번 써주면 임팩트가 최고예요.',
    tryNow: 'SAMPLER 탭에서 AIRHORN이나 RISER를 눌러보세요!',
  },
  'waveform': {
    title: '3밴드 컬러 파형 & 비트그리드',
    subtitle: '눈으로 소리의 색깔과 박자를 읽는 DJ의 레이더',
    what: '파형의 색깔이 주파수를 알려줍니다: 파랑/보라 = 저음(베이스·킥), 초록/노랑 = 중음(보컬·코드), 하늘/흰색 = 고음(하이햇). 빨간 세로선은 4박자 마디의 첫 박(다운비트)이에요!',
    proTip: 'Deck 1과 Deck 2의 빨간선(마디선)이 위아래로 나란히 움직이면 두 곡의 박자가 완벽하게 맞았다는 뜻입니다.',
    tryNow: '하단 미니 파형의 원하는 위치를 클릭하면 그 지점으로 바로 이동합니다.',
  },
  'library-match': {
    title: '스마트 다음 곡 추천 (Next Track Match)',
    subtitle: 'BPM · Camelot 키 · 에너지를 종합 분석한 프로급 선곡 비서',
    what: '현재 메인 데크에서 나오는 곡을 기준으로, 다음에 이어 틀었을 때 가장 자연스러운 곡에 점수(%)와 이유를 매겨줍니다.',
    proTip: '분위기 전환 모드("유지 / 분위기 업 / 차분하게")를 바꿔보세요. 클럽 세트 초반에는 "유지", 피크 타임으로 갈 땐 "분위기 업"을 누르면 완벽한 흐름이 만들어집니다!',
    tryNow: '"추천순 정렬"을 켜고 90% 이상 BEST MATCH 곡을 반대쪽 데크에 올려보세요.',
  },
  'url-import': {
    title: '링크 붙여넣기 & 파일 불러오기',
    subtitle: '인터넷 링크나 내 컴퓨터의 MP3/WAV를 바로 분석해 디제잉!',
    what: '오디오 링크(또는 yt-dlp 설치 시 유튜브/사운드클라우드 링크)를 붙여넣거나, 내 컴퓨터의 음원 파일을 화면에 끌어다 놓으면 자동으로 BPM·파형·비트·키·에너지를 분석해 라이브러리에 추가합니다.',
    proTip: '실제 DJ들도 새 곡을 받으면 먼저 라이브러리에 넣고 분석(Analyze)부터 끝낸 뒤, BPM과 키를 보고 데크에 올립니다.',
    tryNow: '내 컴퓨터의 MP3/WAV 파일을 이 화면 아무 곳에나 드래그 앤 드롭해 보세요!',
  },
};

export const LESSON_TIERS = {
  beginner: { label: '초급 (입문 기본기)', badge: 'BEGINNER', icon: '🟢' },
  intermediate: { label: '중급 (클럽 실전 믹싱)', badge: 'INTERMEDIATE', icon: '🟡' },
  advanced: { label: '고급 (헤드라이너 퍼포먼스)', badge: 'ADVANCED', icon: '🔴' },
  kpop: { label: 'K-POP 믹싱 스페셜', badge: 'K-POP PRO', icon: '💜' },
};

/**
 * 15-Lesson 3-Tier World-Class Pro DJ Curriculum.
 * Each lesson has multi-step `steps[]` so the floating speech bubble
 * dynamically jumps to the EXACT button/knob/fader the student needs to touch next!
 */
export const ACADEMY_LESSONS = [
  // ==================== BEGINNER (초급 1~5강) ====================
  {
    id: 'beg-1',
    tier: 'beginner',
    num: 1,
    title: '초급 1강. 첫 트랙 재생 & 비트그리드 읽기',
    coachIntro: '반가워! 프로 DJ의 첫걸음은 비트를 눈과 귀로 동시에 읽는 거야. Deck 1에 올라간 곡을 재생해 보자.',
    completeMsg: '좋았어! 상단 파형이 흐르면서 빨간 세로선(4박자 마디의 첫 박)이 지나가는 게 보이지? 모든 믹싱은 저 빨간선을 맞추는 데서 시작해.',
    steps: [
      {
        selector: '#play-1',
        bubbleTitle: 'Deck 1 PLAY 버튼',
        bubbleText: '초록색 PLAY 버튼을 눌러 첫 번째 곡을 재생해 봐!',
        done: (s) => Boolean(s.deck1Track && s.deck1Playing),
      },
    ],
  },
  {
    id: 'beg-2',
    tier: 'beginner',
    num: 2,
    title: '초급 2강. CUE 버튼과 출발점 복귀',
    coachIntro: '실제 DJ들은 곡을 틀기 전에 CUE 버튼으로 리듬을 타며 대기해. 재생 중에 CUE를 누르면 즉시 멈추면서 시작점으로 돌아가!',
    completeMsg: '완벽해! 정지 상태에서 CUE를 "쿵-쿵-쿵" 3번 톡톡 치다가 4번째 박에 PLAY를 누르는 게 프로들의 "큐 탭핑"이야.',
    steps: [
      {
        selector: '#play-1',
        bubbleTitle: '1단계: 먼저 재생하기',
        bubbleText: 'Deck 1이 멈춰 있다면 PLAY 버튼을 눌러 재생해 줘.',
        done: (s) => s.deck1Playing || s.actions.cuePressed1,
      },
      {
        selector: '#cue-1',
        bubbleTitle: '2단계: CUE 버튼 누르기',
        bubbleText: '노란색 CUE 버튼을 눌러 즉시 멈추고 시작점으로 돌아가 봐!',
        done: (s) => s.actions.cuePressed1,
      },
    ],
  },
  {
    id: 'beg-3',
    tier: 'beginner',
    num: 3,
    title: '초급 3강. LOW EQ로 저음(베이스) 분리하기',
    coachIntro: '디제잉 믹싱의 80%는 LOW EQ야. 킥과 베이스가 빠지면 소리가 어떻게 변하는지 직접 귀로 느껴보자!',
    completeMsg: '바로 그거야! 저음이 싹 빠지고 멜로디와 하이햇만 남았지? 두 곡을 겹칠 때 한쪽 저음을 비워둬야 소리가 절대 안 뭉개져. (더블클릭하면 12시로 복구!)',
    steps: [
      {
        selector: '#play-1',
        bubbleTitle: '1단계: Deck 1 재생',
        bubbleText: '먼저 Deck 1의 PLAY 버튼을 눌러 음악이 나오게 해줘.',
        done: (s) => s.deck1Playing,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="eq-low"]',
        bubbleTitle: '2단계: CH 1 LOW 노브 깎기',
        bubbleText: '이 LOW 노브를 마우스로 누른 채 아래로 쭉 드래그해서 왼쪽(-50% 이하)으로 돌려봐!',
        done: (s) => s.deck1Playing && s.deck1EqLow <= -0.5,
      },
    ],
  },
  {
    id: 'beg-4',
    tier: 'beginner',
    num: 4,
    title: '초급 4강. 추천 곡 로드 & Beat Sync 박자 맞추기',
    coachIntro: '이제 두 곡을 하나로 합쳐볼 차례! 라이브러리에서 BEST MATCH 곡을 Deck 2에 올리고 Beat Sync로 박자를 칼같이 맞춰보자.',
    completeMsg: '기가 막히네! 상단 파형 두 개의 빨간 마디선이 똑같은 속도로 나란히 흐르는 걸 봐. 이게 바로 비트매칭이야!',
    steps: [
      {
        selector: '.load-btn.d2',
        bubbleTitle: '1단계: 추천 곡을 Deck 2에 로드',
        bubbleText: '라이브러리 맨 위 추천 곡의 주황색 [LOAD 2] 버튼을 눌러봐!',
        done: (s) => Boolean(s.deck2Track),
      },
      {
        selector: '#sync-2',
        bubbleTitle: '2단계: BEAT SYNC 켜기',
        bubbleText: 'Deck 2의 파란색 [BEAT SYNC] 버튼을 눌러 Deck 1과 BPM·박자를 똑같이 맞춰!',
        done: (s) => Boolean(s.deck2Track && s.deck2Sync),
      },
      {
        selector: '#play-2',
        bubbleTitle: '3단계: Deck 2 재생하기',
        bubbleText: '이제 Deck 2의 PLAY 버튼을 눌러 두 곡의 비트가 하나가 되는 걸 들어봐!',
        done: (s) => Boolean(s.deck2Track && s.deck2Sync && s.deck2Playing),
      },
    ],
  },
  {
    id: 'beg-5',
    tier: 'beginner',
    num: 5,
    title: '초급 5강. FLX4 시그니처 Smart Fader 믹싱',
    coachIntro: '초급 졸업 미션! DDJ-FLX4의 필살기 Smart Fader를 켜고 크로스페이더만 넘겨서 BPM·베이스·에코가 자동으로 섞이는 마법을 체험해 봐.',
    completeMsg: '축하해, 초급 과정 완전 정복! 🎉 이제 중급에서는 Smart Fader 없이 프로 DJ처럼 직접 손으로 믹싱하는 기술을 배워볼 거야!',
    steps: [
      {
        selector: '#btn-smart-fader',
        bubbleTitle: '1단계: SMART FADER 켜기',
        bubbleText: '믹서 상단의 [SMART FADER] 버튼을 눌러 파란 불을 켜봐!',
        done: (s) => s.smartFader,
      },
      {
        selector: '#crossfader',
        bubbleTitle: '2단계: 크로스페이더 넘기기',
        bubbleText: '이 크로스페이더를 오른쪽(Deck 2 쪽)으로 천천히 끝까지 밀어봐!',
        done: (s) => s.smartFader && s.crossfader >= 0.6,
      },
    ],
  },

  // ==================== INTERMEDIATE (중급 1~5강) ====================
  {
    id: 'int-1',
    tier: 'intermediate',
    num: 1,
    title: '중급 1강. 클럽 표준 기술 — 수동 베이스 스왑 (Bass Swap)',
    coachIntro: '진짜 프로 DJ는 Smart Fader 대신 손으로 직접 저음을 바꿔치기해! 두 곡을 중앙에서 같이 틀고, Deck 2 저음을 뺀 뒤 Deck 1과 맞바꿔 보자.',
    completeMsg: '와, 진짜 클럽 DJ 같은데?! 한쪽 저음을 빼고 반대쪽 저음을 탁 올리는 순간 그루브가 매끄럽게 넘어가는 그 맛! 이게 전 세계 클럽의 표준 믹싱이야.',
    steps: [
      {
        selector: '#btn-smart-fader',
        bubbleTitle: '1단계: SMART FADER 끄기',
        bubbleText: '직접 수동으로 섞어볼 거니까 SMART FADER가 켜져 있다면 눌러서 꺼줘!',
        done: (s) => !s.smartFader,
      },
      {
        selector: '#crossfader',
        bubbleTitle: '2단계: 크로스페이더 중앙 배치',
        bubbleText: '두 곡이 동시에 들리게 크로스페이더를 가운데(중앙 부근)로 맞춰줘!',
        done: (s) => !s.smartFader && Math.abs(s.crossfader) <= 0.35,
      },
      {
        selector: '.knob-wrap[data-deck="2"][data-param="eq-low"]',
        bubbleTitle: '3단계: Deck 2 LOW 먼저 깎기',
        bubbleText: 'CH 2의 LOW 노브를 아래로 드래그해서 왼쪽(-60% 이하)으로 깎아 대기시켜 줘!',
        done: (s) => s.actions.bassSwapPrepared,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="eq-low"]',
        bubbleTitle: '4단계: 베이스 스왑! (CH 1 LOW 빼고 CH 2 LOW 복구)',
        bubbleText: '이제 CH 1 LOW를 왼쪽으로 빼고, CH 2 LOW는 더블클릭해서 12시로 탁 올려봐!',
        done: (s) => s.actions.bassSwapPrepared && s.deck1EqLow <= -0.45 && s.deck2EqLow >= -0.15,
      },
    ],
  },
  {
    id: 'int-2',
    tier: 'intermediate',
    num: 2,
    title: '중급 2강. Smart CFX로 클럽 빌드업 & 드롭 터뜨리기',
    coachIntro: '관객들이 팔을 들게 만드는 빌드업 기술! Smart CFX를 켜고 노브를 올려 텐션을 끝까지 끌어올렸다가, 박자에 맞춰 12시로 탁 풀어보자.',
    completeMsg: '소름 돋지 않아?! 하이패스 필터 + 에코로 공중에 붕 띄웠다가 12시로 딱 내리는 순간 베이스가 쾅 터지는 게 바로 프로의 드롭 연출이야.',
    steps: [
      {
        selector: '#btn-smart-cfx',
        bubbleTitle: '1단계: SMART CFX 켜기',
        bubbleText: '믹서 상단의 [SMART CFX] 버튼을 눌러 복합 이펙트를 활성화해 줘!',
        done: (s) => s.smartCfx,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="cfx"]',
        bubbleTitle: '2단계: CFX 노브로 텐션 올리기',
        bubbleText: 'CH 1의 파란 테두리 CFX 노브를 위로 드래그해서 오른쪽(+40% 이상)으로 돌려봐!',
        done: (s) => s.actions.cfxBuildDone,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="cfx"]',
        bubbleTitle: '3단계: 드롭! 노브 더블클릭으로 12시 복귀',
        bubbleText: '박자에 맞춰 방금 돌린 CFX 노브를 더블클릭해서 12시로 탁 풀어봐!',
        done: (s) => s.actions.cfxBuildDone && Math.abs(s.deck1Cfx) <= 0.12,
      },
    ],
  },
  {
    id: 'int-3',
    tier: 'intermediate',
    num: 3,
    title: '중급 3강. Auto Loop 쪼개기 빌드업 (4박 → 2박 → 탈출)',
    coachIntro: '곡이 끝나가서 시간이 부족하거나 드롭 직전에 긴장감을 주고 싶을 때, 4박 루프를 걸고 1/2X로 점점 잘게 쪼개는 건 프로의 필수 무기야!',
    completeMsg: '완벽한 루프 컨트롤! 4박 → 2박 → 1박 → 1/2박으로 쪼개다가 드롭 첫 박에 EXIT을 누르면 클럽 전체가 환호해.',
    steps: [
      {
        selector: '[data-action="loop"][data-deck="1"]',
        bubbleTitle: '1단계: 4 BEAT 루프 걸기',
        bubbleText: 'Deck 1 상단의 [4 BEAT] 버튼을 눌러 4박자 구간 반복을 걸어봐!',
        done: (s) => s.actions.loopStarted1,
      },
      {
        selector: '[data-action="loop-half"][data-deck="1"]',
        bubbleTitle: '2단계: 1/2X로 루프 쪼개기',
        bubbleText: '바로 옆 [1/2X] 버튼을 눌러 루프 길이를 절반(2박)으로 쪼개봐! (두 번 누르면 1박!)',
        done: (s) => s.actions.loopHalved1,
      },
      {
        selector: '[data-action="loop-exit"][data-deck="1"]',
        bubbleTitle: '3단계: EXIT으로 루프 탈출',
        bubbleText: '박자에 맞춰 [EXIT] 버튼을 눌러 루프를 풀고 자연스럽게 이어가 봐!',
        done: (s) => s.actions.loopHalved1 && !s.deck1LoopActive,
      },
    ],
  },
  {
    id: 'int-4',
    tier: 'intermediate',
    num: 4,
    title: '중급 4강. Beat FX "에코 아웃 (Echo Out)" 퇴장술',
    coachIntro: '곡을 끝낼 때 페이더만 내리면 소리가 뚝 끊겨서 어색해. BEAT FX의 ECHO를 켜고 채널 페이더를 내리면 메아리만 은은하게 남으며 프로처럼 퇴장할 수 있어!',
    completeMsg: '아주 세련된 퇴장이야! 에코 아웃은 BPM이 완전히 다른 장르(예: 하우스 → 힙합)로 넘어갈 때도 치트키처럼 쓰여.',
    steps: [
      {
        selector: '#btn-beat-fx-on',
        bubbleTitle: '1단계: BEAT FX (ECHO) 켜기',
        bubbleText: '중앙 믹서의 [FX ON] 버튼을 눌러 ECHO 이펙트를 켜줘!',
        done: (s) => s.beatFxOn,
      },
      {
        selector: '#fader-1',
        bubbleTitle: '2단계: CH 1 페이더 내려서 에코 아웃',
        bubbleText: 'CH 1 볼륨 페이더를 아래(20% 이하)로 쓱 내려 메아리가 남는 소리를 들어봐!',
        done: (s) => s.beatFxOn && s.deck1Fader <= 0.25,
      },
    ],
  },
  {
    id: 'int-5',
    tier: 'intermediate',
    num: 5,
    title: '중급 5강. 하모닉 선곡 & 분위기 업(Build Up) 플로우',
    coachIntro: '좋은 DJ는 기술보다 선곡이야! 클럽 열기를 끌어올릴 때는 스마트 추천의 "분위기 업" 모드로 키(Camelot)와 에너지가 올라가는 곡을 골라야 해.',
    completeMsg: '중급 과정 마스터 완료! 🟡 이제 너는 기술과 선곡을 모두 갖춘 클럽 레디 DJ야. 마지막 고급 과정에서 헤드라이너 퍼포먼스를 완성해 보자!',
    steps: [
      {
        selector: '[data-match-mode="buildup"]',
        bubbleTitle: '1단계: "분위기 업" 추천 모드 켜기',
        bubbleText: '라이브러리의 [🔥 분위기 업] 버튼을 눌러 에너지를 올릴 다음 곡을 찾아봐!',
        done: (s) => s.matchMode === 'buildup',
      },
      {
        selector: '.load-btn.d2',
        bubbleTitle: '2단계: 추천된 에너지 업 곡 로드',
        bubbleText: '새로 정렬된 추천 1순위 곡의 [LOAD 2] 버튼을 눌러 Deck 2에 올려봐!',
        done: (s) => s.matchMode === 'buildup' && s.actions.loadedInBuildup,
      },
    ],
  },

  // ==================== ADVANCED (고급 1~5강) ====================
  {
    id: 'adv-1',
    tier: 'advanced',
    num: 1,
    title: '고급 1강. Hot Cue 저글링 & 하이라이트 점프',
    coachIntro: '이제 퍼포먼스 영역이야! Hot Cue 1번과 2번에 서로 다른 지점을 찍어두고 리듬에 맞춰 번갈아 점프하는 "톤 플레이 / 큐 저글링"을 해보자.',
    completeMsg: '리듬감 살아있네! 실전에서는 1번=인트로, 2번=보컬, 3번=드롭에 찍어두면 지루한 구간을 순식간에 건너뛰고 하이라이트만 연달아 터뜨릴 수 있어.',
    steps: [
      {
        selector: '.pad-mode-btn[data-deck="1"][data-mode="hotcue"]',
        bubbleTitle: '1단계: HOT CUE 모드 선택',
        bubbleText: 'Deck 1 퍼포먼스 패드가 [HOT CUE] 모드인지 확인해 줘.',
        done: (s) => s.padMode1 === 'hotcue',
      },
      {
        selector: '#pads-1 .perf-pad[data-index="0"]',
        bubbleTitle: '2단계: CUE 1번 찍기 & 점프',
        bubbleText: '패드 1번을 눌러 지점을 저장하고, 잠시 뒤 다시 눌러 점프해 봐!',
        done: (s) => s.actions.hotCueCount >= 1 && s.actions.hotCueJumped,
      },
      {
        selector: '#pads-1 .perf-pad[data-index="1"]',
        bubbleTitle: '3단계: CUE 2번 추가 저장',
        bubbleText: '다른 지점에서 패드 2번도 눌러 두 번째 북마크를 찍어봐!',
        done: (s) => s.actions.hotCueCount >= 2 && s.actions.hotCueJumped,
      },
    ],
  },
  {
    id: 'adv-2',
    tier: 'advanced',
    num: 2,
    title: '고급 2강. Pad FX 원터치 브레이크 연출',
    coachIntro: '노브를 돌릴 시간조차 없을 때 쓰는 헤드라이너의 무기, PAD FX! 누르고 있는 동안만 이펙트가 걸리고 손을 떼면 칼같이 원래 비트로 돌아와.',
    completeMsg: '크으, 타이밍 끝내주네! 드롭 바로 전 1박자 동안 VINYL BRAKE나 ECHO 1/4을 짧게 쳤다가 딱 놓으면 관객들이 열광해.',
    steps: [
      {
        selector: '.pad-mode-btn[data-deck="1"][data-mode="padfx"]',
        bubbleTitle: '1단계: PAD FX 모드로 전환',
        bubbleText: 'Deck 1 패드 바에서 [PAD FX] 탭을 클릭해 줘!',
        done: (s) => s.padMode1 === 'padfx',
      },
      {
        selector: '#pads-1 .perf-pad[data-index="4"]',
        bubbleTitle: '2단계: PAD FX 꾹 눌렀다 떼기',
        bubbleText: '[VINYL BRAKE] (또는 아무 PAD FX 패드)를 1초간 꾹 눌렀다가 손을 떼어봐!',
        done: (s) => s.actions.padFxUsed,
      },
    ],
  },
  {
    id: 'adv-3',
    tier: 'advanced',
    num: 3,
    title: '고급 3강. Sync 없이 수동 BPM & 피치 벤드 매칭',
    coachIntro: '진짜 마스터는 SYNC 버튼이 고장 나도 귀와 손으로 박자를 맞춰! TEMPO 슬라이더로 속도를 직접 조절하고 BEND 버튼으로 박자를 미세 정렬해 보자.',
    completeMsg: '대단해! 수동 피치 조절 + 피치 벤드(Nudge)까지 감을 잡았으니 이제 어떤 클럽 CDJ 장비 앞에 서도 당황하지 않을 거야.',
    steps: [
      {
        selector: '#tempo-2',
        bubbleTitle: '1단계: TEMPO 슬라이더 수동 조절',
        bubbleText: 'Deck 2의 TEMPO 슬라이더를 위나 아래로 움직여 BPM을 ±2% 이상 직접 바꿔봐!',
        done: (s) => Math.abs(s.deck2TempoPct) >= 2.0,
      },
      {
        selector: '[data-action="nudge-fwd"][data-deck="2"]',
        bubbleTitle: '2단계: 피치 벤드(Nudge) 미세 조정',
        bubbleText: '[BEND + ▶] 또는 [◀ BEND -] 버튼을 짧게 눌러 박자를 살짝 밀고 당겨봐!',
        done: (s) => Math.abs(s.deck2TempoPct) >= 2.0 && s.actions.nudged,
      },
    ],
  },
  {
    id: 'adv-4',
    tier: 'advanced',
    num: 4,
    title: '고급 4강. 조그휠 베이비 스크래치 (Baby Scratch)',
    coachIntro: '턴테이블의 꽃, 스크래치 입문! 조그휠 중앙을 마우스로 잡고 좌우로 리듬감 있게 쓱-쓱 문질러서 "위키-위키" 사운드를 만들어 보자.',
    completeMsg: '오, 손목 스냅이 예사롭지 않은데?! 첫 박자 킥이나 보컬 첫 음절 위에서 앞뒤로 2번 문질렀다가 박자에 맞춰 탁 놓으면 완벽한 스크래치 인트로가 돼!',
    steps: [
      {
        selector: '#jog-1',
        bubbleTitle: '조그휠 좌우로 스크래치!',
        bubbleText: 'Deck 1 조그휠을 마우스로 누른 채 왼쪽↔오른쪽으로 쓱쓱 문질러 봐!',
        done: (s) => s.actions.scratched >= 18,
      },
    ],
  },
  {
    id: 'adv-5',
    tier: 'advanced',
    num: 5,
    title: '고급 5강. 헤드라이너 파이널 — 샘플러 드롭 피날레',
    coachIntro: '마지막 졸업 무대야! SAMPLER 모드로 전환해서 클럽 피크타임에 RISER나 AIRHORN을 얹어 무대를 폭발시켜 보자!',
    completeMsg: '🏆 전설의 탄생! 초급·중급·고급 15강을 모두 졸업했어! 이제 너는 FLX4의 모든 기능을 자유자재로 다루는 진짜 DJ야. 마음에 드는 음악을 넣고 너만의 세트를 펼쳐봐!',
    steps: [
      {
        selector: '.pad-mode-btn[data-deck="1"][data-mode="sampler"]',
        bubbleTitle: '1단계: SAMPLER 모드로 전환',
        bubbleText: 'Deck 1 패드 바에서 [SAMPLER] 탭을 클릭해 줘!',
        done: (s) => s.padMode1 === 'sampler',
      },
      {
        selector: '#pads-1 .perf-pad[data-index="3"]',
        bubbleTitle: '2단계: RISER / AIRHORN 발사!',
        bubbleText: '[RISER] (또는 [AIRHORN]) 패드를 눌러 피날레를 장식해 봐!',
        done: (s) => s.actions.samplerTriggered,
      },
    ],
  },

  // ==================== K-POP MIXING SPECIAL (K-POP 1~5강) ====================
  {
    id: 'kpop-1',
    tier: 'kpop',
    num: 1,
    title: 'K-POP 1강. 짧은 인트로 극복 — 4-Beat 루프 믹스인',
    coachIntro: 'K-POP은 EDM과 달리 인트로가 4~8마디로 엄청 짧아! 바로 노래가 나오기 전에 4박 루프를 걸어서 믹싱할 시간을 벌어두고, 다음 곡과 딱 맞게 푸는 게 K-POP DJ의 1번 필수기야.',
    completeMsg: '완벽해! K-POP 인트로에 4박 루프를 걸어두면 어떤 짧은 노래도 여유롭게 비트매칭하고 믹싱할 수 있어!',
    steps: [
      {
        selector: '.load-btn.d1[data-load-id="demo-kpop-pink"]',
        bubbleTitle: '1단계: K-POP 트랙 Deck 1 로드',
        bubbleText: '라이브러리에서 [Pink Horizon (K-POP)]의 [LOAD 1] 버튼을 눌러 올려봐!',
        done: (s) => s.deck1Track?.id?.startsWith('demo-kpop-'),
      },
      {
        selector: '#play-1',
        bubbleTitle: '2단계: K-POP 트랙 재생',
        bubbleText: 'Deck 1의 PLAY 버튼을 눌러 K-POP 저지 클럽 바운스를 재생해 봐!',
        done: (s) => s.deck1Track?.id?.startsWith('demo-kpop-') && s.deck1Playing,
      },
      {
        selector: '[data-action="loop"][data-deck="1"]',
        bubbleTitle: '3단계: 4 BEAT 루프로 인트로 연장',
        bubbleText: '[4 BEAT] 버튼을 눌러 짧은 인트로를 무한 반복 구간으로 만들어 봐!',
        done: (s) => s.actions.loopStarted1,
      },
      {
        selector: '[data-action="loop-exit"][data-deck="1"]',
        bubbleTitle: '4단계: EXIT으로 본곡 진입!',
        bubbleText: '준비됐으면 [EXIT]을 눌러 루프를 풀고 1절로 자연스럽게 진입해 봐!',
        done: (s) => s.actions.loopStarted1 && !s.deck1LoopActive,
      },
    ],
  },
  {
    id: 'kpop-2',
    tier: 'kpop',
    num: 2,
    title: 'K-POP 2강. 보컬 충돌 방지 — MID EQ 보컬 스왑',
    coachIntro: 'K-POP 믹싱에서 제일 중요한 법칙: "두 가수의 목소리가 겹치면 절대 안 돼!" 들어오는 곡(Deck 2)의 MID(보컬 대역)를 깎아두고, 마디 끝에서 Deck 1과 MID를 맞바꾸는 프로 기술이야.',
    completeMsg: '와, 진짜 홍대·이태원 클럽 K-POP DJ 같은 깔끔함이야! LOW로 베이스를, MID로 보컬을 정리하면 두 곡이 겹쳐도 전혀 시끄럽지 않아.',
    steps: [
      {
        selector: '.load-btn.d2[data-load-id="demo-kpop-starlight"]',
        bubbleTitle: '1단계: 두 번째 K-POP 곡 로드',
        bubbleText: '하모닉 호환 곡 [Starlight Pop (K-POP)]의 [LOAD 2] 버튼을 눌러 올려줘!',
        done: (s) => s.deck2Track?.id?.startsWith('demo-kpop-'),
      },
      {
        selector: '.knob-wrap[data-deck="2"][data-param="eq-mid"]',
        bubbleTitle: '2단계: CH 2 MID(보컬) 미리 깎아두기',
        bubbleText: 'CH 2의 MID 노브를 아래로 드래그해 왼쪽(-50% 이하)으로 깎아 보컬 충돌을 막아줘!',
        done: (s) => s.actions.kpopMidPrepared,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="eq-mid"]',
        bubbleTitle: '3단계: 보컬 스왑! (CH 1 MID 빼고 CH 2 MID 복구)',
        bubbleText: '이제 CH 1 MID를 왼쪽으로 빼고, CH 2 MID를 더블클릭해 12시로 올려 보컬을 교체해 봐!',
        done: (s) => s.actions.kpopMidPrepared && s.deck1EqMid <= -0.4 && s.deck2EqMid >= -0.15,
      },
    ],
  },
  {
    id: 'kpop-3',
    tier: 'kpop',
    num: 3,
    title: 'K-POP 3강. 후렴구 Hot Cue 퀵 믹싱 (떼창 점프)',
    coachIntro: 'K-POP 파티에서는 2절 끝까지 다 틀지 않아! 가장 신나는 후렴(드롭) 지점에 Hot Cue를 찍어두고, 타이밍에 맞춰 즉시 점프해서 떼창을 연달아 터뜨리는 게 핵심이야.',
    completeMsg: '최고야! 이렇게 1절 → 후렴 → 바로 다음 K-POP 후렴으로 이어가는 "퀵 믹싱(Quick Mixing)"을 쓰면 파티 텐션이 단 1초도 안 떨어져!',
    steps: [
      {
        selector: '.pad-mode-btn[data-deck="1"][data-mode="hotcue"]',
        bubbleTitle: '1단계: HOT CUE 모드 확인',
        bubbleText: 'Deck 1 퍼포먼스 패드가 [HOT CUE] 모드인지 확인해 줘.',
        done: (s) => s.padMode1 === 'hotcue',
      },
      {
        selector: '#pads-1 .perf-pad[data-index="0"]',
        bubbleTitle: '2단계: 후렴 포인트 CUE 1 저장 & 점프',
        bubbleText: '원하는 후렴 지점에서 패드 1번을 눌러 저장하고, 다시 눌러 즉시 점프해 봐!',
        done: (s) => s.actions.hotCueJumped,
      },
    ],
  },
  {
    id: 'kpop-4',
    tier: 'kpop',
    num: 4,
    title: 'K-POP 4강. 급격한 BPM 점프 (128 → 118 Smart Fader)',
    coachIntro: 'K-POP은 128 BPM 걸크러쉬 댄스에서 118 BPM 레트로 신스팝으로 템포가 훅 바뀔 때가 많아! 이럴 때 DDJ-FLX4의 Smart Fader를 쓰면 어색함 없이 스무스하게 BPM이 넘어가.',
    completeMsg: '들었지?! 10 BPM이나 차이 나는 K-POP 두 곡이 물 흐르듯 넘어갔어! Smart Fader는 장르와 템포가 다양한 K-POP 세트에서 진짜 사기급 무기야.',
    steps: [
      {
        selector: '.load-btn.d2[data-load-id="demo-kpop-gangnam"]',
        bubbleTitle: '1단계: 118 BPM K-POP 신스팝 로드',
        bubbleText: '라이브러리에서 [Midnight Gangnam (118 BPM)]의 [LOAD 2] 버튼을 눌러줘!',
        done: (s) => s.deck2Track?.id === 'demo-kpop-gangnam',
      },
      {
        selector: '#btn-smart-fader',
        bubbleTitle: '2단계: SMART FADER 켜기',
        bubbleText: '중앙 믹서의 [SMART FADER] 버튼을 눌러 자동 BPM 전환을 켜줘!',
        done: (s) => s.smartFader,
      },
      {
        selector: '#crossfader',
        bubbleTitle: '3단계: 크로스페이더로 128→118 BPM 점프!',
        bubbleText: 'Deck 2를 재생한 뒤 크로스페이더를 오른쪽(+0.6 이상)으로 천천히 넘겨봐!',
        done: (s) => s.smartFader && s.crossfader >= 0.6,
      },
    ],
  },
  {
    id: 'kpop-5',
    tier: 'kpop',
    num: 5,
    title: 'K-POP 5강. 떼창 드롭 피날레 (Smart CFX + Sampler)',
    coachIntro: 'K-POP 클럽 마스터 졸업 무대! [Seoul Fire]의 폭발적인 후렴 직전 Smart CFX로 텐션을 쫙 끌어올렸다가, 12시로 탁 풀면서 샘플러 효과음으로 무대를 완성해 보자!',
    completeMsg: '💜 K-POP DJ 마스터 과정 완전 졸업! 이제 어떤 K-POP 음원(로컬 MP3나 링크)을 넣어도 홍대·이태원 클럽 메인 DJ처럼 완벽하게 믹싱할 수 있어!',
    steps: [
      {
        selector: '#btn-smart-cfx',
        bubbleTitle: '1단계: SMART CFX 켜기',
        bubbleText: '믹서 상단의 [SMART CFX] 버튼을 켜줘!',
        done: (s) => s.smartCfx,
      },
      {
        selector: '.knob-wrap[data-deck="1"][data-param="cfx"]',
        bubbleTitle: '2단계: CFX로 후렴 직전 텐션 업!',
        bubbleText: 'CH 1의 CFX 노브를 오른쪽(+40% 이상)으로 돌려 필터+에코 빌드업을 걸어봐!',
        done: (s) => s.actions.cfxBuildDone,
      },
      {
        selector: '.pad-mode-btn[data-deck="1"][data-mode="sampler"]',
        bubbleTitle: '3단계: SAMPLER 탭 열기',
        bubbleText: 'Deck 1 패드 바에서 [SAMPLER] 탭을 클릭해 줘!',
        done: (s) => s.actions.cfxBuildDone && s.padMode1 === 'sampler',
      },
      {
        selector: '#pads-1 .perf-pad[data-index="0"]',
        bubbleTitle: '4단계: AIRHORN / RISER로 드롭 폭발!',
        bubbleText: 'CFX를 12시로 풀고 [AIRHORN] (또는 아무 샘플러 패드)을 눌러 피날레를 터뜨려 봐!',
        done: (s) => s.actions.cfxBuildDone && s.actions.samplerTriggered,
      },
    ],
  },
];
