// 글·목록·그림 위 자리. 제품과 브랜드 사실은 보스 공식 페이지(bose.co.kr 상품 상세, bose.com 보도자료, timeline.bose.com)에서 확인한 것만 쓴다.
window.CONTENT = {
  store: 'https://www.bose.co.kr/104/?idx=282',
  geo: { heroCup: [0.541, 0.68], cupC: [0.52, 0.58] },
  lines: [
    { scene: 'noise', from: -1, to: 0.27, pos: 'mid', html: '<span class="k">Bose QuietComfort Ultra Headphones · 2세대</span><h1>세상의 볼륨을 낮추다</h1>' },
    { scene: 'noise', from: 0.52, to: 0.9, pos: 'low', html: '<span class="k">Noise Cancelling</span><h2>차원이 다른 노이즈 캔슬링</h2>' },
    { scene: 'hero', from: 0.06, to: 0.62, pos: 'low', html: '<span class="k">QC 울트라 헤드폰 2세대</span><h2>감각을 깨우는 사운드</h2>' },
    { scene: 'immersive', from: 0.08, to: 0.86, pos: 'low', html: '<span class="k">몰입형 오디오 · Immersive Audio</span><h2>깊이 있는 사운드, 그 너머의 몰입</h2>' },
    { scene: 'modes', from: 0.07, to: 0.5, pos: 'low', html: '<span class="k">Aware · Quiet</span><h2>출근길 지하철이 고요한 나만의 공간으로</h2>' },
    { scene: 'inside', from: 0.1, to: 0.9, pos: 'low', html: '<span class="k">CustomTune™ 기술</span><h2>내 귀 모양을 분석하는 맞춤형 사운드</h2><p class="fine">내부 구조는 연출 이미지입니다.</p>' },
    { scene: 'specs', from: 0.05, to: 0.92, pos: 'left', html: '<span class="k">Battery · Connectivity</span><h2>단 한 번의 충전으로, 하루 종일 자유롭게</h2>' },
    { scene: 'colors', from: 0.03, to: 0.95, pos: 'tl', html: '<span class="k">Colors</span><h2>스타일에 스며든 사운드</h2>' },
    { scene: 'drop', from: 0.02, to: 0.5, pos: 'tl', html: '<span class="k">Moments · 연출 이미지</span><h2>소란스런 카페에서도, 출근길 지하철에서도</h2>' },
    { scene: 'end', from: 0.25, to: 1.01, pos: 'low', html: '<span class="k">Bose QuietComfort Ultra Headphones · 2세대</span><h2 class="en">Sound is power</h2><a class="cta" href="https://www.bose.co.kr/104/?idx=282" target="_blank" rel="noopener">보스 공식몰에서 보기</a>' },
  ],
  hints: {
    noise: ['마우스로 소음을 밀어 보세요', ''],
    immersive: ['마우스로 고개를 돌려 보세요', '화면을 끌어 고개를 돌려 보세요'],
    modes: ['누르고 있으면 더 조용해집니다', '누르고 있으면 더 조용해집니다'],
    inside: ['마우스를 올려 속을 보세요', '화면을 눌러 속을 보세요'],
    drop: ['사진을 누르면 튕겨 오릅니다', '사진을 누르면 튕겨 오릅니다'],
    end: ['마우스를 움직여 보세요', ''],
  },
  specs: [
    { value: '30시간', label: '한 번 충전으로 최대 재생 시간' },
    { value: '23시간', label: '몰입형 오디오를 켠 경우' },
    { value: '15분', label: '급속 충전으로 최대 3시간 재생' },
    { value: '260g', label: '헤드폰 무게' },
    { value: '5.4', label: 'Bluetooth® Core' },
    { value: '0–10', label: '단계로 조절하는 노이즈 캔슬링' },
  ],
  colors: [
    { name: '블랙', file: 'col-black.jpg', bg: [226, 226, 228] },
    { name: '화이트 스모크', file: 'col-white.jpg', bg: [236, 233, 228] },
    { name: '드리프트우드 샌드', file: 'col-sand.jpg', bg: [232, 216, 198] },
    { name: '미드나잇 바이올렛', file: 'col-violet.jpg', bg: [203, 205, 232] },
    { name: '올리브 그린', file: 'col-olive.jpg', bg: [214, 219, 196] },
    { name: '체리 초콜릿', file: 'col-cherry.jpg', bg: [226, 206, 204] },
  ],
  moments: ['m1.jpg', 'm2.jpg', 'm3.jpg', 'm4.jpg', 'm5.jpg', 'm6.jpg', 'm7.jpg', 'm8.jpg', 'm9.jpg', 'm10.jpg'],
};

const put = (id, html) => { document.getElementById(id).innerHTML = html; };

// A. 브랜드 — 흰 면. 왼쪽에 한 문장, 오른쪽에 연도 카드
put('docA', `
<div class="d-wrap">
  <header class="d-head"><span>A</span><span>BOSE</span><span>Since 1964</span></header>
  <div class="a-brand">
    <div class="a-say">
      <h2 class="en">Sound<br>is power</h2>
      <p class="lead">당신의 감각을 깨우는 사운드의 힘, BOSE</p>
      <p>보스는 1964년 아마르 G. 보스 박사가 설립한 오디오 기업입니다. 1964년 창립 이래로 변함없이, 창립 이념과 고객에 대한 헌신을 이어오고 있습니다.</p>
      <ul class="values"><li>Integrity</li><li>Excellence</li><li>Innovation</li><li>Passion</li><li>Respect</li><li>Value</li></ul>
    </div>
    <figure class="a-pic"><img src="assets/k1.jpg" alt="" decoding="async"><figcaption>연출 이미지</figcaption></figure>
  </div>
  <blockquote class="a-quote">“상상력을 잃지 마세요. 항상 더 나은 것을 꿈꾸고, 그 목표에 도달할 방법을 생각해보세요.”<cite>아마르 G. 보스 박사</cite></blockquote>
  <ol class="years">
    <li><b>1964</b><span>아마르 G. 보스 박사, Bose Corporation 설립</span></li>
    <li><b>1966</b><span>첫 소비자용 제품 2201 출시</span></li>
    <li><b>1968</b><span>직접음과 반사음을 함께 사용하는 901 스피커 출시</span></li>
    <li><b>1972</b><span>본사를 매사추세츠주 프레이밍햄으로 이전</span></li>
    <li class="hot"><b>1978</b><span>보스 박사, 취리히발 보스턴행 기내에서 노이즈 캔슬링 구상</span></li>
    <li><b>1983</b><span>차량 출고 단계에서 장착되는 첫 프리미엄 카 오디오 시스템</span></li>
    <li><b>1986</b><span>소음 저감 헤드셋 시제품, Voyager 비행에 사용</span></li>
    <li class="hot"><b>1989</b><span>세계 최초의 상용 액티브 노이즈 리듀싱 항공 헤드셋</span></li>
    <li><b>1993</b><span>Wave® radio 출시</span></li>
    <li class="hot"><b>2000</b><span>첫 QuietComfort® 헤드폰 출시</span></li>
    <li><b>2011</b><span>보스 박사, 회사 주식의 과반을 의결권 없는 주식으로 MIT에 기부</span></li>
    <li><b>2014</b><span>QuietComfort 25 출시</span></li>
    <li><b>2020</b><span>첫 완전 무선 QuietComfort Earbuds 출시</span></li>
    <li><b>2022</b><span>QuietComfort Earbuds II에 CustomTune 기술 첫 적용</span></li>
    <li><b>2023</b><span>몰입형 오디오를 탑재한 QuietComfort Ultra 출시</span></li>
    <li class="hot"><b>2025</b><span>QuietComfort Ultra Headphones 2세대 출시</span></li>
  </ol>
</div>`);

// B. 기능 — 짙은 보랏빛 면. 큰 번호가 붙은 줄
put('docB', `
<div class="d-wrap">
  <header class="d-head"><span>B</span><span>QuietComfort Ultra Headphones · 2세대</span><span>Features</span></header>
  <h2 class="b-title">1세대의 편안함을 넘어,<br>2세대에서 완성된 디테일</h2>
  <ol class="feats">
    <li><b>01</b><h3>월드 클래스 노이즈 캔슬링</h3><p>콰이어트, 어웨어, 몰입 및 시네마 모드를 지원합니다. 노이즈 캔슬링은 0~10단계로 조절할 수 있으며 끌 수도 있습니다.</p></li>
    <li><b>02</b><h3>몰입형 오디오</h3><p>정적, 동적, 꺼짐 중에서 선택할 수 있습니다. 시네마 모드는 영상과 공연, 스포츠 감상에 최적화되어 있습니다.</p></li>
    <li><b>03</b><h3>CustomTune™ 기술</h3><p>내 귀 모양을 분석해 사운드와 노이즈 캔슬링을 맞춤 조정합니다.</p></li>
    <li><b>04</b><h3>최대 30시간 재생</h3><p>몰입형 오디오를 켠 경우 최대 23시간 재생됩니다. 15분 급속 충전만으로 최대 3시간 재생할 수 있습니다.</p></li>
    <li><b>05</b><h3>USB-C 무손실 오디오</h3><p>USB-C 케이블로 16비트/44.1kHz 또는 48kHz 포맷의 무손실 음향을 지원합니다.</p></li>
    <li><b>06</b><h3>착용 감지와 절전 모드</h3><p>헤드폰을 쓰면 자동으로 켜지고, 벗어 두면 절전 모드로 전환됩니다.</p></li>
  </ol>
  <div class="gen">
    <p class="gen-t">1세대 → 2세대</p>
    <div><span>재생 시간</span><i>최대 24시간</i><b>최대 30시간</b></div>
    <div><span>Bluetooth® Core</span><i>5.3</i><b>5.4</b></div>
    <div><span>노이즈 캔슬링 OFF</span><i>미지원</i><b>지원</b></div>
    <div><span>시네마 모드</span><i>—</i><b>지원</b></div>
    <div><span>USB-C 무손실 유선 청취</span><i>—</i><b>지원</b></div>
  </div>
</div>`);

// C. 사양 — 흰 면. 큰 사진 아래 두 줄 표
put('docC', `
<div class="d-wrap">
  <header class="d-head"><span>C</span><span>Specifications</span><span>제품 사양</span></header>
  <figure class="c-wide"><img src="assets/k3.jpg" alt="" decoding="async"><figcaption>연출 이미지</figcaption></figure>
  <dl class="spec-grid">
    <div><dt>모델명</dt><dd>Bose QuietComfort Ultra Headphones 2Gen</dd></div>
    <div><dt>크기 · 무게</dt><dd>205 × 160 × 45mm · 260g</dd></div>
    <div><dt>배터리</dt><dd>최대 30시간 (몰입형 오디오 사용 시 최대 23시간)</dd></div>
    <div><dt>충전</dt><dd>USB-C · 15분 충전으로 최대 3시간 재생</dd></div>
    <div><dt>Bluetooth®</dt><dd>Core 5.4 · SBC, AAC, aptX™ Adaptive</dd></div>
    <div><dt>유선 연결</dt><dd>USB-C 오디오(무손실), 3.5mm–2.5mm 오디오 케이블</dd></div>
    <div><dt>소재</dt><dd>플라스틱, 알루미늄, 프로틴 레더</dd></div>
    <div><dt>컨트롤</dt><dd>다기능 버튼, 볼륨 스트립, 전원 버튼</dd></div>
    <div><dt>구성품</dt><dd>휴대용 케이스, USB-C 케이블, 오디오 케이블</dd></div>
    <div><dt>색상</dt><dd>트리플 블랙, 화이트 스모크, 미드나잇 바이올렛, 드리프트우드 샌드, 데저트 골드, 올리브 그린, 체리 초콜릿</dd></div>
    <div><dt>가격</dt><dd>519,000원 (보스 공식몰 정가)</dd></div>
  </dl>
</div>`);

// D. 맺음 — 검은 면
put('docD', `
<div class="d-wrap d-end">
  <figure class="e-pic"><img src="assets/k2.jpg" alt="" decoding="async"><figcaption>연출 이미지 · 1989년 항공 헤드셋에서 시작된 노이즈 캔슬링</figcaption></figure>
  <div class="e-cols">
    <div>
      <p>Bose Corporation 및 보스 공식몰과 관계없는 비공식 디자인 콘셉트입니다. 이미지는 AI로 생성한 연출이며 실제 제품과 다를 수 있습니다. 소리는 브라우저에서 합성한 것으로 실제 제품의 성능을 재현한 것이 아닙니다. Bose, QuietComfort, CustomTune은 Bose Corporation의 상표입니다.</p>
      <p class="btns"><a class="cta" href="https://www.bose.co.kr/104/?idx=282" target="_blank" rel="noopener">보스 공식몰에서 보기</a><a class="ghost" href="#top" data-top>처음으로</a></p>
    </div>
    <div>
      <p>출처</p>
      <ul>
        <li><a href="https://www.bose.co.kr/104/?idx=282" rel="noopener">보스 공식몰 · QC 울트라 헤드폰 2세대</a></li>
        <li><a href="https://www.bose.com/pressroom/bose-unveils-the-next-generation-of-the-quietcomfort-ultra-headphones" rel="noopener">Bose Pressroom · 2025-09-10</a></li>
        <li><a href="https://timeline.bose.com/" rel="noopener">Bose Timeline</a></li>
        <li><a href="https://www.bose.co.kr/Introduction" rel="noopener">보스 공식몰 · 소개</a></li>
      </ul>
    </div>
  </div>
</div>`);
