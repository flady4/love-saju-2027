"use strict";
/* ============================================================
   연애사주 2027 정미년 · 도화 신녀 홍연 (app.js)
   - 만세력 계산은 engine.js (saju-2027 검증 엔진) 사용
   - 개인정보 하드코딩 없음: 입력값은 브라우저 localStorage 에만 저장
   ============================================================ */

/* ============================================================
   0. 결제 설정 — 실제 결제 연결 시 여기만 바꾸면 됩니다.
   ------------------------------------------------------------
   · price / originalPrice / discount : 화면에 표시되는 복채 금액(원) — 12월 한정 특가 1,900원 (정가 3,900원, -2,000원)
   · promoLabel / promoPeriod : 12월 한정 특가 배지·기간 안내 문구 (1월 이후 정가 복귀 시 함께 수정)
   · links.openchat : 카카오톡 오픈채팅 링크 (예: https://open.kakao.com/o/xxxx)
   · links.gumroad  : 검로드(Gumroad) 상품 링크
   · links.bank     : 계좌이체 정보 {bank, account, holder}
   링크를 채우면 결제 모달의 해당 버튼이 즉시 활성화됩니다.
   ============================================================ */
const PAYMENT_CONFIG = {
  price: 1900,
  originalPrice: 3900,
  discount: 2000,
  promoLabel: '12월 한정 특가',
  promoPeriod: '12월 31일까지만 1,900원 · 1월 1일부터 정가 3,900원',
  productName: '연애사주 2027 정미년 · 도화 신녀 홍연 [전체 5장]',
  links: {
    openchat: '',   // 예: 'https://open.kakao.com/o/xxxxxxxx'
    gumroad: '',    // 예: 'https://<스토어>.gumroad.com/l/love-saju-2027'
    bank: { bank: '', account: '', holder: '' } // 예: {bank:'카카오뱅크', account:'3333-00-0000000', holder:'예금주'}
  }
};

/* ============================================================
   1. 공통 유틸
   ============================================================ */
const $ = id => document.getElementById(id);
function ss(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
function gs(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : v; }catch(e){ return d; } }
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function won(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
function hasJong(s){ const c = (s || ' ').charCodeAt((s || ' ').length - 1); if(c < 0xAC00 || c > 0xD7A3) return false; return (c - 0xAC00) % 28 !== 0; }
function JW(s){ return hasJong(s) ? '과' : '와'; }
function JRO(s){ const c = (s || ' ').charCodeAt((s || ' ').length - 1); const j = (c >= 0xAC00 && c <= 0xD7A3) ? (c - 0xAC00) % 28 : -1; return (j === -1 || j === 0 || j === 8) ? '로' : '으로'; }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

/* 도화살(桃花煞) · 홍염살(紅艶煞) — 일지/년지 삼합 기준 */
function dohwaOf(b){
  if([8, 0, 4].indexOf(b) >= 0) return 9;   // 申子辰 → 酉
  if([2, 6, 10].indexOf(b) >= 0) return 3;  // 寅午戌 → 卯
  if([11, 3, 7].indexOf(b) >= 0) return 0;  // 亥卯未 → 子
  return 6;                                 // 巳酉丑 → 午
}
const HONGYEOM = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8]; // 甲午 乙午 丙寅 丁未 戊辰 己辰 庚戌 辛酉 壬子 癸申
const DOHWA_BRANCH = [0, 3, 6, 9];                 // 子午卯酉 = 도화지(왕지)

/* ============================================================
   2. 연애사주 콘텐츠 테이블
   ============================================================ */
const TG_GROUP = { 비견:'비겁', 겁재:'비겁', 식신:'식상', 상관:'식상', 정재:'재성', 편재:'재성', 정관:'관성', 편관:'관성', 정인:'인성', 편인:'인성' };
const SIPSIN_H = { 정관:'正官', 편관:'偏官', 정재:'正財', 편재:'偏財', 식신:'食神', 상관:'傷官', 비견:'比肩', 겁재:'劫財', 정인:'正印', 편인:'偏印' };

/* --- 일간(日干) 10종 — 사랑하는 방식 --- */
const STEM_LOVE = [
 { img:'큰 나무', kw:'직진 · 책임',
   style:'곧게 뻗는 큰 나무처럼, 좋아하면 숨기지 않고 직진하는 타입이야. 내 사람은 내 방식으로 지키고 이끌고 싶어 해.',
   charm:'키 큰 나무처럼 존재감이 또렷해서, 사람들 사이에서도 자연스럽게 눈에 띄어.',
   lack:'내가 방향을 정하고 이끌어야 안심하는 마음. 상대가 내 방식대로 움직이지 않으면 “나를 덜 좋아하나?” 하고 자존심이 먼저 상해.',
   pattern:'상대를 좋은 방향으로 키워주려다 지치고, 서운함을 말 대신 결론으로 내버려. “그냥 알겠어” 뒤에 마음이 닫히는 게 반복 패턴이야.',
   want:'방향을 함께 세워주고, 내가 약한 순간을 부담 없이 기댈 수 있게 해주는 사람.',
   quote:'네가 이끌지 않아도 너를 좋아하는 사람, 그 사람을 기다려도 돼.' },
 { img:'덩굴과 꽃', kw:'섬세 · 유연',
   style:'덩굴처럼 상대에게 자연스럽게 감기는 타입. 분위기를 맞추는 섬세함이 좋아서 연애 초반에는 “잘 맞는다”는 말을 자주 들어.',
   charm:'부드럽고 유연한 말투, 상대의 기분을 먼저 읽는 눈치.',
   lack:'거절을 잘 못 해서 상대에게 맞추다 내 욕구를 잃어버려. 서운함을 말하지 않고 조용히 멀어지다가, 상대는 왜 식었는지 모르지.',
   pattern:'좋아할수록 상대의 반응을 살피고, 애매한 답장 하나에 혼자 생각이 꼬리를 물어. “괜찮아”라고 하고 마음이 닫히는 게 반복이야.',
   want:'내가 원하는 걸 편하게 말해도 군말 없이 들어주고, 애매하게 흘리지 않고 확실하게 알려주는 사람.',
   quote:'네 “괜찮아”는 사랑이 아니라 습관이야. 이번엔 진짜 원하는 걸 말해봐.' },
 { img:'태양', kw:'열정 · 표현',
   style:'감정이 크고 표현이 화사한 타입. 좋아하면 온 세상이 알 정도로 티가 나.',
   charm:'분위기를 밝히는 존재감, 환하게 웃는 순간 사람을 끌어당겨.',
   lack:'열정을 한꺼번에 쏟아붓고 나서, 상대가 같은 온도로 돌아오지 않으면 금방 서운해져. 관심이 식는 상대를 보면 나도 식어버리는 게 두려워.',
   pattern:'처음엔 태양처럼 뜨겁게, 이후 상대의 작은 식은 반응에 불안해져 상태를 살피게 돼. “나랑 있을 때 제일 즐거워야 해”라는 무언의 기대가 흔들릴 때 다툼이 커져.',
   want:'내 열정을 귀엽게 받아주면서도, 내가 지쳐 가라앉은 날 조용히 곁을 지켜줄 사람.',
   quote:'태양도 지는 시간이 있어. 네가 식는 게 아니라, 쉬는 거야.' },
 { img:'촛불', kw:'집중 · 깊이',
   style:'은은하지만 한 사람에게 오래 타오르는 타입. 마음이 열리기까지는 조용하지만, 한번 안을 정하면 그 불빛이 좀처럼 꺼지지 않아.',
   charm:'은근히 깊은 눈빛, 상대의 마음을 읽는 직관.',
   lack:'좋아할수록 의심과 질투가 흔들려. “얼마나 나를 좋아하는지”를 확인하고 싶어서, 시험하듯 밀어내는 방식으로 꺼내다 상대를 지치게 해.',
   pattern:'불안해지면 밤늦게 긴 메시지를 쓰거나 갑자기 연락을 줄여 상대를 시험해. 그리고 혼자 확인하고 오해를 굳혀버려.',
   want:'말보다 일관된 태도로 “내가 여기 있어”를 매일 보여주고, 의심이 들면 직접 물어봐도 안심시켜 주는 사람.',
   quote:'촛불은 바람이 두려워서 꺼지는 게 아니야. 손으로 가리고 태우면 돼.' },
 { img:'큰 산', kw:'묵직 · 포용',
   style:'큰 산처럼 묵직하고 지켜주는 타입. 표현은 느리지만 한번 품으면 오래 품어.',
   charm:'믿음이 가는 안정감, 곁에 있으면 든든함.',
   lack:'표현을 아끼고 지켜주는 방식으로만 마음을 보여. 그래서 무관심처럼 비치기도 하고, 서운함을 오래 참다가 한 번에 마음을 닫아버려.',
   pattern:'상대가 변하는 걸 쫓아오지 못해서, 변화가 시작되면 혼자 불안해하며 더 꽉 쥐려 해. 그 손아귀에 상대가 답답해하는데도 그게 사랑인 줄 모르는 경우가 많아.',
   want:'내 느린 표현을 답답해하지 않고, 변화 앞에서 나를 안심시켜 함께 적응해 줄 사람.',
   quote:'산처럼 버티는 사랑은 힘들어. 기대도 돼, 너도.' },
 { img:'밭', kw:'배려 · 현실',
   style:'기름진 밭처럼 상대를 돌보고 현실적으로 챙기는 타입. 연애에서도 실속과 배려가 먼저 보여.',
   charm:'섬세한 배려와 현실감각, 상대의 생활까지 챙겨주는 따뜻함.',
   lack:'상대에게 맞춰주다 내가 진짜 원하는 걸 잃어. 서운함을 말하지 않고 마음에 쌓아두다가, 어느 날 갑자기 정이 식어버려.',
   pattern:'“이 정도면 알아주겠지” 하고 헤아려 주길 기대하지만, 상대는 그게 서운함인 줄 모르지. 그 어긋남이 자존심 상처로 남는 게 반복돼.',
   want:'내가 말하지 않아도 못 알아챈 나를 탓하지 않고, “네가 원하는 건 뭐야?” 하고 물어봐 주는 사람.',
   quote:'밭은 뭐든 키워내지만, 정작 너를 돌봐주는 사람은 없었지.' },
 { img:'칼', kw:'결단 · 솔직',
   style:'벼려진 칼처럼 결단이 빠르고 솔직한 타입. 좋으면 좋다, 싫으면 싫다가 분명해 마음 읽기가 쉬워.',
   charm:'시원시원한 매력, 사람을 끌어당기는 명확한 태도.',
   lack:'직설적인 말이 상대에게 상처로 남는 걸 모르고, 감정 표현을 서툴게 해. 마음을 다쳤을 때 설명 없이 바로 정리해버리는 게 문제야.',
   pattern:'서운한 일이 생기면 바로 관계를 끊거나 “정리하자”고 말하는 식으로 꺼내. 화가 나면 차가워지는 게 반복 패턴이야.',
   want:'내 직설을 겁내지 않고 “그 말은 좀 아팠어”를 솔직하게 말해주되, 나를 떠나지 않을 거라는 걸 보여주는 사람.',
   quote:'칼은 상처를 내라고 있는 게 아니야. 네 마음을 지키라고 있는 거야.' },
 { img:'보석', kw:'섬세 · 기준',
   style:'정밀하고 미감이 뛰어난 타입. 상대를 세세하게 살피고, 높은 기준을 가진 만큼 마음에 드는 데까지 시간이 좀 걸려.',
   charm:'세련된 분위기와 관찰력, 작은 것을 알아채는 섬세함.',
   lack:'기준이 높아 상대의 작은 결점이 오래 기억돼. 예민해진 마음을 챙겨주지 않아 서운해하면서도, 정작 그걸 말로 꺼내는 건 어려워해.',
   pattern:'관계에 대해 혼자 채점하다가 “아닌 것 같아” 하고 마음이 식어버려. 그래서 상대는 이유를 잘 모른 채 끝나.',
   want:'내 예민함을 과하다고 하지 않고, 감정을 천천히 꺼내도 안전하게 받아줄 수 있는 사람.',
   quote:'보석은 흠 없는 게 아니라, 흠까지 빛으로 만드는 거야.' },
 { img:'큰 바다', kw:'깊이 · 포용',
   style:'큰 바다처럼 시야가 넓고 포용력이 큰 타입. 감정을 잘 안 드러내서 오래된 사람도 내 속을 다는 못 알아.',
   charm:'깊이 있는 분위기, 지적이고 여유로운 말.',
   lack:'속마음을 잘 안 드러내서 감정이 고여. 다 품어주다 지치면 갑자기 잠수(연락 두절·거리 두기)를 타버리는 패턴이 있어.',
   pattern:'“알아주겠지” 하며 참다가 어느 순간 조용히 마음을 닫아. 상대는 그 타이밍을 전혀 눈치채지 못하는 게 반복이야.',
   want:'내 침묵을 재촉하지 않고, 내가 말을 꺼낼 때 충분히 들어줄 수 있는 여유로운 사람.',
   quote:'바다는 넘치는 게 아니라 깊어지는 거야. 이번엔 떠나지 말고 말해봐.' },
 { img:'이슬과 비', kw:'공감 · 섬세',
   style:'이슬처럼 섬세하고 상대의 감정을 먼저 읽는 공감형. 상대에게 필요한 걸 먼저 알아채는 다정함이 있어.',
   charm:'잔잔한 공감력, 함께 있으면 마음이 놓이는 분위기.',
   lack:'생각이 많고 결정이 흔들려. 불안해지면 확인하고 싶어서 연락이 길어지고, 그러다 상대가 지치면 더 불안해지는 악순환이 올 수 있어.',
   pattern:'애매한 신호 하나에 밤새 해석을 붙이고, 확인받고 싶어 연락하다가, 상대가 지치면 스스로를 탓하며 더 움츠러들어.',
   want:'확신을 말로도 보여주고, 내 불안에 짜증 대신 “내가 여기 있어”를 천천히 말해줄 수 있는 사람.',
   quote:'빗물이 세차게 왔다 가도 땅은 다시 단단해져. 불안도 그렇게 지나가.' }
];

/* --- 일지(日支) 12종 — 사랑의 자리 --- */
const BRANCH_LOVE = [
 { sub:'깊은 밤의 물', charm:'자수는 子午卯酉 도화지 중 하나야. 표현보다 분위기로 끌어당기는 은근하고 야릇한 매력이 있어.',
   lack:'한번 마음이 막히면 말하기 어려워하고, 밤에 혼자 생각을 꼬리에 물고 늘어져.',
   pattern:'상대가 무슨 생각을 하는지 밤새 추측하고, 말하지 않은 채 지쳐서 조용히 멀어지는 게 반복돼.' },
 { sub:'겨울 논밭', charm:'축토는 묵묵히 쌓아가는 성실함이 매력이야. 한번 정하면 오래 가는 타입.',
   lack:'변화를 따라가는 게 느려서, 상대가 먼저 마음을 열고 다가와 주길 기다리게 돼.',
   pattern:'좋아해도 티를 잘 못 내서, 상대가 친구로만 여기다 다른 사람에게 마음을 주는 일이 생겨.' },
 { sub:'이른 봄의 나무', charm:'인목은 먼저 다가가고 관계를 이끄는 리더의 매력이 있어.',
   lack:'조바심이 앞서 관계를 너무 빨리 앞으로 끌고 가려 해.',
   pattern:'초반에 확 빠졌다가, 상대가 내 속도를 못 따라오면 서운해하며 재촉해.' },
 { sub:'봄의 꽃', charm:'묘목은 도화지의 대표 — 사랑스럽고 달콤한 매력으로 사람을 설레게 해.',
   lack:'감정의 기복이 커서 설렘이 식는 순간을 견디기 어려워하고, 상대의 작은 변화에 불안해져.',
   pattern:'선물·연락·설렘에 기대다가 일상이 되면 “상대가 나를 덜 좋아하나” 하고 초조해져.' },
 { sub:'봄의 젖은 흙', charm:'진토는 사람을 품는 포용력이 매력이야. 곁에 두면 편안한 사람.',
   lack:'생각이 많아 결론을 미루고, 상대의 맘을 확인하려다 오히려 흐리게 해.',
   pattern:'좋은데도 망설이다 입을 떼지 못해, 다른 사람이 먼저 다가가는 일이 생겨.' },
 { sub:'초여름의 불', charm:'사화는 뜨겁고 빠른 불꽃처럼 좋아하면 직진하는 매력이 있어.',
   lack:'감정이 올라오면 말이 앞서고, 상대가 식은 반응을 보이면 바로 불안해져.',
   pattern:'열심히 쏟아붓다가 상대가 맞춰주지 않으면 “정이 다 떨어졌어”라며 급하게 정리해.' },
 { sub:'한낮의 태양', charm:'오화는 도화지 — 화려한 존재감으로 시선을 끌고, 좋아하는 마음을 숨기지 못해.',
   lack:'인정받고 싶은 마음이 커서 상대의 무관심을 견디지 못하고 감정이 먼저 터져.',
   pattern:'확실한 고백을 서두르고, 상대가 속도를 못 맞추면 “왜 나랑은 안 돼?” 싶어 감정이 커져.' },
 { sub:'늦여름의 마른 흙', charm:'미토는 온화하고 배려 깊은 매력이야. 상대가 편안함을 느끼는 스타일.',
   lack:'결단이 늦고 마음에 오래 담아두어, 상대가 어디까지가 진짜 마음인지 헷갈려.',
   pattern:'서운함을 쌓아두다가 작은 일을 빌미로 결국 마음을 정리해.' },
 { sub:'초가을의 쇠', charm:'신금은 판단이 빠르고 결단이 과감한 매력이야. 솔직함이 시원시원해.',
   lack:'날카로운 말은 부드럽게 다듬어야 하는데, 감정이 앞서면 직설이 상처로 남아.',
   pattern:'상대의 결점이 눈에 밟히면 참지 못하고 말해. 그 말에 상대가 지치고.' },
 { sub:'가을의 보석', charm:'유금은 도화지 — 정밀하고 세련된 미감, 높은 기준이 오히려 귀티가 나.',
   lack:'완벽을 추구하다 보면 상대를 점수로 보게 되고, 작은 흠이 오래 마음에 걸려.',
   pattern:'기준에 못 미친다고 느끼면 설명 없이 조용히 마음을 닫아버려.' },
 { sub:'가을의 마른 흙', charm:'술토는 책임감과 의리 — 한번 정하면 끝까지 지키는 타입.',
   lack:'고집이 세져 상대의 속도와 방식을 인정하기 어려워해.',
   pattern:'내 방식이 옳다고 밀어붙이다 상대가 지쳐 떠나는 게 반복.' },
 { sub:'겨울의 바다', charm:'해수는 넓은 포용력과 풍부한 상상력 — 상대에게 신비롭고 매력적인 사람.',
   lack:'경계를 흐리면 감정에 휩쓸려 상대와 나의 선을 잃어버려.',
   pattern:'상대를 다 이해해주려다 정작 내 상처는 모른 척하고, 나중에 터져.' }
];

/* --- 오행 결핍/과다 — 사랑의 결 --- */
const OHAENG_LOVE = [
 { lack:'목(木) 기운이 비어 있어 — 관계를 새로 시작하는 씨앗이 약해. 상대가 먼저 다가와 주길 기다리게 되고, 마음이 있어도 “먼저 연락하는 것”이 유난히 어려워.',
   over:'목 기운이 넘쳐 — 추진력과 고집이 과해. 내가 관계의 방향을 끌고 가려 해서, 상대가 따라오지 않으면 답답해져.' },
 { lack:'화(火) 기운이 비어 있어 — 마음을 표현하는 온도가 낮아. 좋아해도 티가 잘 안 나서, 상대가 “이 사람이 나를 좋아하나?” 하고 헷갈려 해.',
   over:'화 기운이 넘쳐 — 열정이 과열돼. 감정의 기복이 크고, 상대가 그 온도를 감당하기에 지칠 수 있어.' },
 { lack:'토(土) 기운이 비어 있어 — 관계의 뿌리가 약해. 관계가 흔들리면 붙잡을 곳이 없어 불안해지고, 확인하고 싶은 마음이 커져.',
   over:'토 기운이 넘쳐 — 안정을 너무 원해. 변화와 설렘을 두려워하고, 상대를 내 안에 가두려 할 수 있어.' },
 { lack:'금(金) 기운이 비어 있어 — 정리하고 거절하는 선이 약해. 안 맞는 관계도 끊지 못하고 오래 질질 끌게 돼.',
   over:'금 기운이 넘쳐 — 기준과 날이 너무 서. 상대의 작은 결점도 눈에 밟혀 지적이 길어지고, 상대가 상처받아.' },
 { lack:'수(水) 기운이 비어 있어 — 감정의 흐름과 여유가 부족해. 한 번 마음이 막히면 생각이 여기저기 돌다가 굳어버려.',
   over:'수 기운이 넘쳐 — 생각이 많아 감정이 고여. 확인과 의심이 반복되고, 속마음을 닫아 상대를 지치게 해.' }
];

/* --- 개운법(채울 오행) --- */
const LOVE_LUCK = [
 { el:'목', color:'청록 · 연두 · 민트', num:'3 · 8', dir:'동쪽', place:'공원 · 산책길 · 식물 많은 카페', act:'새 사람이 있는 모임에 먼저 나가기', date:'둘 다 싱그러운 낮 공원 산책, 식물원·북카페 데이트' },
 { el:'화', color:'붉은색 · 주황 · 핑크', num:'2 · 7', dir:'남쪽', place:'햇빛 드는 테라스 · 전망 좋은 곳 · 공연장', act:'좋아하는 마음을 말이나 메시지로 먼저 표현하기', date:'해 질 녘 노을 명소, 조명 예쁜 레스토랑·라이브바' },
 { el:'토', color:'노란색 · 베이지 · 카멜', num:'5 · 10', dir:'중앙 (동네·집 근처)', place:'단골집 · 조용한 오마카세 · 전통찻집', act:'약속 시간과 반복되는 일상을 지키기', date:'같은 동네 단골집 돌기, 도자기·베이킹 클래스' },
 { el:'금', color:'흰색 · 은색 · 회색', num:'4 · 9', dir:'서쪽', place:'미술관 · 전시 · 깔끔한 레스토랑', act:'미뤄둔 정리와 거절할 건 거절하기', date:'미술관·전시 데이트, 깔끔한 파인다이닝 점심' },
 { el:'수', color:'검정 · 남색 · 짙은 파랑', num:'1 · 6', dir:'북쪽', place:'강변 · 고즈넉한 카페 · 밤 산책 코스', act:'잠들기 전 생각을 흘려보내고 편하게 연락하기', date:'밤 강변 산책, 북촌·요조 같은 조용한 카페' }
];
const EL_COL = ['#8fd3ae', '#ff6b81', '#e2b56c', '#d3d8d2', '#7fb0e0'];

/* --- 2027 정미년 천간 丁(정화)의 십신별 연애 풀이 --- */
const TG_YEAR_LOVE = {
 정관:'공식적인 인연과 책임 있는 관계의 기운이야. 가벼운 만남보다 이름을 붙일 수 있는 관계, 소개·맞선·공식 모임에서 시작되는 인연에 유리하고, 관계를 공식화(소개·약속·결혼 이야기)하기에도 좋은 해야.',
 편관:'강하게 끌리는 자극적인 인연, 밀고 당기는 관계가 들어오기 쉬운 해야. 짝사랑·삼각관계처럼 긴장감 있는 상황을 조심하고, 상대의 연락 패턴보다 태도를 봐.',
 정재:'현실적이고 안정적인 인연이 들어오는 해야. 결혼·동거·생활을 함께 그리는 관계에 유리하고, 소개나 일을 통해 오래 갈 사람을 만나기 좋아.',
 편재:'예상 밖의 장소에서 설레는 인연이 들어오는 해야. 즐겁고 가벼운 만남이 많아지는 대신, 진지해지기 전에 상대의 진심을 시간을 두고 확인해.',
 식신:'편안하고 즐거운 연애의 기운이야. 맛집·취미·여행을 함께할 사람이 자연스럽게 가까워지고, 서두르지 않아도 관계가 부드럽게 익어가.',
 상관:'표현이 풍부해져 고백·연락·이벤트가 활발해지는 해야. 다만 감정이 앞서 말이 날카로워지면 관계를 다칠 수 있으니, 지적은 부드럽게 다듬어.',
 비견:'친구·동료처럼 편한 연인, 혹은 오래된 인연이 다시 가까워지는 해야. 내 자존심이 세지는 만큼 경쟁자 등장과 오해에 유의해.',
 겁재:'사람이 모이는 자리에서 인연이 생기고, 동시에 경쟁자·삼각관계 가능성도 있어. 친구의 소개는 좋지만, 사람 많은 술자리 인연은 천천히 살펴.',
 정인:'편안함과 신뢰가 쌓이며 오래된 인연이 깊어지는 해야. 드라마틱한 전개보다 소개·지인을 통한 차분한 인연이 잘 맞고, 관계를 안정시키기 좋아.',
 편인:'직감이 예리해져 첫눈에 끌리는 미묘한 인연, 비밀스러운 관계에 설레는 해야. 다만 생각이 앞서 마음을 닫기 쉬우니 의심보다 확인하는 대화를 택해.'
};

/* --- 2027 지지 未(미토)가 일간에게 들어오는 자리 --- */
const WIT_TG_LOVE = {
 정관:'관계의 이름을 붙이고 책임지는 자리', 편관:'관계를 흔들고 시험하는 자리',
 정재:'현실로 정착시키는 자리', 편재:'새로운 인연이 스치는 자리',
 식신:'즐거움과 편안함을 키우는 자리', 상관:'표현과 고백이 터지는 자리',
 비견:'나와 닮은 사람이 곁에 서는 자리', 겁재:'경쟁자와 삼각관계가 스치는 자리',
 정인:'오래된 인연과 안식을 주는 자리', 편인:'직감과 비밀이 머무는 자리'
};

/* --- 월별 십신 톤/행동/주의 --- */
const TG_MONTH_LOVE = {
 정관:'공식적인 만남·약속에 힘이 실리는 달', 편관:'밀고 당기는 긴장감, 자극적인 끌림이 스치는 달',
 정재:'현실적인 조건과 안정이 보이는 만남이 오는 달', 편재:'예상 밖의 자리에서 설렘이 스치는 달',
 식신:'편안하고 즐거운 데이트가 잘 어울리는 달', 상관:'표현과 고백이 터지고 말 실수도 조심할 달',
 비견:'친구 같은 편안함과 자존심이 함께 오르는 달', 겁재:'사람이 모이고 경쟁자·삼각관계가 스칠 수 있는 달',
 정인:'오래된 인연·소개·신뢰가 깊어지는 달', 편인:'직감이 예리해지고 비밀스러운 끌림이 오는 달'
};
const TG_MONTH_ACTION = {
 정관:'소개·공식 모임에 나가고, 관계라면 한 뼘 공식화해 보세요.',
 편관:'밀당보다 태도를 보고, 감정이 급해지는 밤 연락은 미루세요.',
 정재:'함께 쓰는 돈과 시간을 구체적으로 이야기해 보세요.',
 편재:'새로운 자리에 가되, 첫 만남에서 마음을 다 주지는 마세요.',
 식신:'맛집·취미·산책처럼 즐거운 약속을 잡기 좋아요.',
 상관:'좋아하는 마음을 표현하되, 지적은 부드럽게 다듬으세요.',
 비견:'친구·동료와의 자리에서 편하게 인연을 넓혀 보세요.',
 겁재:'사람 많은 술자리보다 한 사람에게 집중하세요.',
 정인:'오래된 인연에게 먼저 안부를 건네고, 소개를 받아보세요.',
 편인:'혼자 생각을 정리하고, 직감을 적어두되 추측으로 단정하지 마세요.'
};
const TG_WARN = {
 정관:'융통성 없이 기준만 들이대지 않도록.', 편관:'번아웃·수면 부족, 밤늦은 감정 연락.',
 정재:'새는 지출과 조건만 따지는 대화.', 편재:'즉흥 결제·과욕, 가벼운 만남의 과속.',
 식신:'늘어짐과 약속 어김.', 상관:'말 실수와 감정적 언쟁.',
 비견:'고집과 경쟁심.', 겁재:'금전 거래·보증, 삼각관계.',
 정인:'결정 미루기와 표현 부족.', 편인:'의심과 고립, 추측으로 단정.'
};

/* --- 월지와 일지의 관계별 연애 조언 --- */
const MONTH_BRANCH_ADVICE = {
 육합:'일지와 육합을 이뤄 인연이 정확히 끌어당겨지는 달이에요. 소개·고백·관계 진전에 힘이 실립니다.',
 삼합:'일지와 삼합을 이뤄 같은 방향을 보는 사람과 결이 모이는 달이에요. 함께 계획을 세우면 관계가 깊어집니다.',
 동일:'일지와 같은 지지가 겹쳐 내 고집과 확신이 세지는 달이에요. 편하지만 상대 의견도 한 번 더 들어보세요.',
 충:'일지와 충을 이뤄 관계에 예상 밖의 변수와 변화가 생기기 쉬운 달이에요. 즉흥 고백·말다툼·이별 선언은 하루 미루세요.',
 형:'일지와 형을 이뤄 가까운 사이의 긴장과 잔소리가 올라오기 쉬운 달이에요. 말의 선을 정하고 자존심 싸움을 피하세요.',
 파:'일지와 파를 이뤄 작은 약속이 어긋나기 쉬운 달이에요. 만남 시간과 연락 약속을 한 번 더 확인하세요.',
 해:'일지와 해를 이뤄 오해와 소문이 생기기 쉬운 달이에요. 추측 대신 직접 얼굴 보고 확인하세요.',
 무난:'일지와 부딪히는 기운 없이 잔잔한 달이에요. 내 페이스를 지키며 작은 만남을 소중히 이어가기 좋아요.'
};

/* --- 운명의 상대 — 오행별 프로필 --- */
const PARTNER_EL = [
 { el:'목', personality:'성장 지향적이고 계획을 세워 함께 미래를 그리는 사람. 말보다 행동으로 보여주고, 사람을 오래 품어요.',
   jobs:'기획 · 교육 · 출판 · 콘텐츠 · 스타트업 · 환경/식물 관련',
   first:'키가 크거나 자세가 곧고 눈빛이 맑아 “반듯하다”는 인상',
   route:'학교 · 직장 · 스터디처럼 함께 배우는 자리, 또는 산책길 · 독서 모임',
   age:'또래이거나 한두 살 위', point:'함께 자라나는 감각 — “이 사람과 1년 뒤를 그려볼 수 있나?”' },
 { el:'화', personality:'표현이 분명하고 분위기를 밝히는 사람. 좋아하는 마음을 숨기지 않고 적극적으로 다가와요.',
   jobs:'홍보 · 마케팅 · 방송 · 예술 · 뷰티 · F&B · 영업',
   first:'웃을 때 눈이 휘둥그레지는 밝은 얼굴, 화사한 옷차림',
   route:'모임 · 행사 · 공연장 · SNS처럼 사람과 열기가 모이는 자리',
   age:'또래이거나 나보다 어림', point:'표현의 온도 — 이 사람과 있을 때 내가 웃는 시간이 늘어나는가' },
 { el:'토', personality:'묵직하고 책임감 있는 사람. 표현이 화려하지 않아도 약속을 지키고 곁을 지켜줘요.',
   jobs:'부동산 · 건설 · 건강 · 행정 · 재무 · 요식업 · 농림',
   first:'차분하고 신뢰감 가는 눈빛, 단정한 옷차림',
   route:'소개 · 맞선 · 가족과 친구의 소개, 오래 다닌 동네와 직장',
   age:'또래이거나 3~5살 위', point:'안정의 결 — 만나면 마음이 놓이고 약속이 어긋나지 않는가' },
 { el:'금', personality:'결단력 있고 깔끔한 사람. 솔직하고 원칙이 분명하며, 한번 마음을 주면 의리로 지켜요.',
   jobs:'금융 · 법률 · 의료 · IT · 엔지니어링 · 공무 · 품질관리',
   first:'정돈된 스타일, 날렵한 인상, 목소리가 또렷함',
   route:'일 · 업무 · 자격 · 전문 모임, 또는 지인이 “잘 맞을 것 같다”며 이어준 자리',
   age:'또래이거나 1~4살 차', point:'신뢰의 결 — 말과 행동이 같은 사람인가' },
 { el:'수', personality:'지혜롭고 여유로운 사람. 감정을 깊이 읽고, 말없이도 분위기를 편하게 만들어요.',
   jobs:'기획 · 연구 · 상담 · 심리 · 무역 · 유통 · 음악 · 여행/물 관련',
   first:'조용하고 깊은 눈빛, 어딘가 신비로운 분위기',
   route:'여행 · 카페 · 전시 · 밤 산책, 또는 온라인 커뮤니티 · 긴 대화가 오간 자리',
   age:'또래이거나 1~3살 위·아래', point:'대화의 결 — 침묵이 어색하지 않고 대화가 끝나도 여운이 남는가' }
];
const PARTNER_STEM = [
 '갑목 — 큰 나무처럼 방향이 분명하고, 한번 마음을 정하면 오래 곁을 지키는 사람.',
 '을목 — 섬세하고 부드럽지만, 속은 단단한 사람.',
 '병화 — 태양처럼 밝고 표현이 분명해, 곁에 있으면 기운이 나는 사람.',
 '정화 — 촛불처럼 조용하지만 한 사람에게 깊게 타오르는 사람.',
 '무토 — 큰 산처럼 묵직하고 책임감 있게 자리를 지키는 사람.',
 '기토 — 밭처럼 현실적이고 배려심 깊게 곁을 챙기는 사람.',
 '경금 — 칼처럼 결단이 빠르고 솔직하며, 의리를 지키는 사람.',
 '신금 — 보석처럼 세련되고 섬세하며, 기준이 높은 만큼 한번 정하면 깊은 사람.',
 '임수 — 큰 바다처럼 시야가 넓고 여유롭게 품어주는 사람.',
 '계수 — 이슬처럼 섬세하고 상대의 마음을 먼저 읽어주는 사람.'
];

/* --- 악연 신호 — 일간별 --- */
const STEM_REDFLAG = [
 '내 장점과 방향을 늘 깎아내리며, “네가 이끌지 않으면 안 돼”라고 책임만 떠넘기는 사람.',
 '내가 “괜찮아”라고 말할 때만 안심하고, 내가 뭘 원하는지는 끝까지 묻지 않는 사람.',
 '내 열정을 식은 눈으로 보며 “예민하네”라고 넘기는 사람.',
 '답장은 늦게, 만남은 당일에, 말은 애매하게 — 불안을 미끼로 나를 시험하는 사람.',
 '내 침묵을 무관심으로 단정하고, 표현하지 않으면 사랑이 없다고 몰아붙이는 사람.',
 '내 배려를 당연하게 여기고, “그 정도도 안 해주냐”고 서운함을 부메랑처럼 돌려주는 사람.',
 '직설적인 말에 상처받은 나를 “유리멘탈”이라고 비웃으며, 자기 말만 옳다고 하는 사람.',
 '처음부터 “네가 내 기준에 맞춰”라고 점수 매기고, 조금만 다르면 서운함을 오래 꽂아놓는 사람.',
 '조용한 침묵을 “별일 아니지?” 하고 넘기면서도, 내가 말을 꺼내면 귀찮아하는 사람.',
 '불안해하는 나를 보고 확인 연락을 조롱하거나, 연락을 끊으면 더 불안하게 만드는 사람.'
];
const RED_FLAGS_BASE = [
 '답장이 느린 게 아니라, 내 기분은 안 묻고 자기 얘기만 늘어놓는 사람.',
 '내가 서운함을 말했을 때 사과 대신 “예민하네”로 넘기는 사람.',
 '관계를 비밀로 하거나, 주변에 사귀는 걸 숨기는 사람.',
 '돈·시간 쓴 걸 계속 언급하며 죄책감으로 나를 묶는 사람.'
];
const OVER_CONFLICT = [
 '내가 주도권을 쥐고 내 방식대로 상대를 이끌려 할 때',
 '감정이 앞서 말과 메시지가 날카로워질 때',
 '변화가 두려워 상대를 꽉 쥐고 불안을 확인하려 할 때',
 '상대를 기준으로 채점하고 지적이 길어질 때',
 '돌려 말하거나 속마음을 닫아 상대가 추측하게 할 때'
];
const LACK_CONFLICT = [
 '상대가 먼저 다가오지 않으면 “관심 없는 사람”으로 단정하고 마음을 닫아버릴 때',
 '좋아해도 표현이 없어 상대가 내 마음을 모를 때',
 '관계가 흔들릴 때 불안을 주체 못 하고 확인·매달림으로 번질 때',
 '나쁜 신호를 봐도 정리하지 못하고 오래 끄는 게 반복될 때',
 '생각이 막히면 그 자리에서 유연하게 넘기지 못하고 굳어버릴 때'
];

/* --- 도화를 살리는 시간과 장소 --- */
const DOHWA_TIME = {
 0: { name:'子', time:'밤 11시 ~ 새벽 1시 (자시)', place:'물가 · 강변 · 조용한 밤 카페, 사진과 음악이 있는 자리', tip:'밤 산책하다 눈이 마주친 사람이 오래 남아요.' },
 3: { name:'卯', time:'새벽 5시 ~ 7시 (묘시)', place:'공원 · 꽃길 · 아침 산책 코스, 주말 플리마켓', tip:'아침 햇살 아래에서의 첫인상이 좋아요.' },
 6: { name:'午', time:'한낮 11시 ~ 오후 1시 (오시)', place:'햇빛 드는 야외 · 테라스 · 전망 좋은 카페, 전시', tip:'밝고 활기 있는 자리에서 매력이 커져요.' },
 9: { name:'酉', time:'해질녘 5시 ~ 7시 (유시)', place:'미술관 · 조명 예쁜 바 · 레스토랑, 저녁 데이트', tip:'노을과 조명이 당신의 분위기를 살려줘요.' }
};

const SPOUSE_POS = { 년지:'어린 시절 · 가족 · 관계 초반의 습관', 월지:'가까운 환경 · 직장 · 관계 초반의 분위기', 시지:'미래 · 늦은 시기 · 관계의 마무리' };
const SPOUSE_REL = {
 충:'정면으로 부딪히는 충 — 끌림과 다툼이 크게 교차해요. 서로 다른 점을 인정하면 오히려 관계가 빨리 깊어져요.',
 형:'서로를 다듬는 형 — 가까울수록 잔소리와 자존심 싸움이 잦아요. 역할을 나누면 마찰이 줄어요.',
 파:'작은 어긋남의 파 — 약속과 생활 리듬이 자주 어긋나요. 말보다 일정을 맞춰보세요.',
 해:'오해의 해 — 말이 잘못 전해지거나 주변의 말이 끼어들기 쉬워요. 중요한 이야기는 직접 하세요.'
};
const STATUS_LABEL = { solo:'솔로', crush:'썸', dating:'연애 중', broken:'이별을 지난 시기' };
const STATUS_SHORT = { solo:'솔로', crush:'썸', dating:'연애 중', broken:'이별을 지난' };

/* ============================================================
   3. 상태 · 저장소
   ============================================================ */
const LS = {
  name:'love.name', date:'love.date', time:'love.time', noTime:'love.noTime',
  gender:'love.gender', cal:'love.cal', leap:'love.leap', status:'love.status', unlock:'love.unlock'
};
const form = { name:'', date:'', time:'12:00', noTime:false, gender:'F', cal:'solar', leap:false, status:'solo' };
const state = { saju:null, p:null, cal:null, unlock:null, selMonth:0 };

function isUnlocked(){ return !!(state.unlock && (state.unlock.mode === 'preview' || state.unlock.mode === 'paid')); }
function displayName(){ return form.name ? esc(form.name) : '당신'; }
function plainName(){ return form.name || '당신'; }

/* ============================================================
   4. 만세력 래퍼 · 연애 분석
   ============================================================ */
function buildSajuFrom(o){
  const p = String(o.date || '').split('-').map(Number);
  if(p.length !== 3 || !p[0]) return null;
  let y = p[0], m = p[1], d = p[2];
  const inDate = { y:p[0], m:p[1], d:p[2] };
  if(o.cal === 'lunar'){
    const s = lunarToSolar(y, m, d, !!o.leap);
    if(!s) return null;
    y = s.getFullYear(); m = s.getMonth() + 1; d = s.getDate();
  }
  if(y < 1901 || y > 2049) return null;
  const hasTime = !o.noTime;
  const mins = hasTime ? (parseInt(String(o.time || '12:00').slice(0, 2) || '12', 10) * 60 + parseInt(String(o.time || '12:00').slice(3, 5) || '0', 10)) : 720;
  if(isNaN(mins)) return null;
  const s = calcSaju(y, m, d, mins, hasTime);
  s.gender = o.gender || 'F';
  s.solar = { y, m, d };
  s.inDate = inDate;
  s.mins = mins;
  s.cal = o.cal || 'solar';
  s.leap = !!o.leap;
  return s;
}

function yearRelHead(p){
  return ({
    육합:'인연이 정확히 끌어당겨지는 해', 삼합:'같은 방향의 인연이 모이는 해', 동일:'닮은 사람에게 끌리는 해',
    충:'흔들림 속에서 정리와 새 시작이 오는 해', 형:'가까운 사이의 긴장이 오르는 해', 해:'오해를 조심해야 하는 해',
    파:'작은 약속이 어긋나기 쉬운 해', 무난:'잔잔함 속에 내가 먼저 문을 두드리는 해'
  })[p.yRel.t] || '내 페이스로 흐르는 해';
}
function loveGrade(score){
  if(score >= 82) return { g:'도화가 활짝 피는 해', sub:'사랑의 기운이 사방에서 들어와요' };
  if(score >= 70) return { g:'인연의 문이 열리는 해', sub:'먼저 움직이면 사람이 따라와요' };
  if(score >= 58) return { g:'설렘과 정리가 교차하는 해', sub:'새 인연과 정리 사이에서 선택이 필요해요' };
  return { g:'관계를 정비하는 해', sub:'흔들림을 지나 내 자리를 다시 세우는 해' };
}

function analyze(s, status){
  const dStem = s.dStem, dBranch = s.dBranch;
  const posN = ['년지', '월지', '일지', '시지'];

  /* 오행 과다/결핍 */
  const lack = [], over = [];
  s.counts.forEach((v, i) => { if(v === 0) lack.push(i); if(v >= 3) over.push(i); });

  /* 도화 · 홍염 */
  const dohwaDay = dohwaOf(dBranch), dohwaYear = dohwaOf(s.yb);
  const dohwaHits = [], yearDohwaHits = [];
  s.pillars.forEach((pl, i) => { if(pl.unknown) return; if(pl.branch === dohwaDay) dohwaHits.push({ pos:posN[i], b:pl.branch }); });
  if(dohwaYear !== dohwaDay){
    s.pillars.forEach((pl, i) => { if(pl.unknown) return; if(pl.branch === dohwaYear) yearDohwaHits.push({ pos:posN[i], b:pl.branch }); });
  }
  const isDohwaDay = DOHWA_BRANCH.indexOf(dBranch) >= 0;
  const hyeomPos = [];
  s.pillars.forEach((pl, i) => { if(!pl.unknown && pl.branch === HONGYEOM[dStem]) hyeomPos.push(posN[i]); });

  /* 일지(애정궁)와 다른 기둥의 관계 */
  const spRels = [];
  s.pillars.forEach((pl, i) => {
    if(i === 2 || pl.unknown) return;
    const r = jiRel(dBranch, pl.branch);
    if(r.t !== '무난') spRels.push({ pos:posN[i], b:pl.branch, r });
  });
  const spGood = spRels.filter(x => ['육합', '삼합', '동일'].indexOf(x.r.t) >= 0);
  const spBad = spRels.filter(x => ['충', '형', '파', '해'].indexOf(x.r.t) >= 0);

  /* 십신 분포(천간 기준) */
  const tgCnt = {};
  s.pillars.forEach((pl, i) => {
    if(i === 2 || pl.unknown) return;
    const g = TG_GROUP[tenGod(dStem, pl.stem)];
    tgCnt[g] = (tgCnt[g] || 0) + 1;
  });
  const domGroup = Object.keys(tgCnt).sort((a, b) => tgCnt[b] - tgCnt[a])[0] || null;

  /* 2027 정미년(丁未) */
  const yStem = 3, yBranch = 7;
  const yTG = tenGod(dStem, yStem);           // 丁
  const yBranchTG = tenGod(dStem, 5);          // 己 (未土 본기)
  const yHap = inPairs(GAN_HAP, dStem, yStem); // 丁壬합
  const yRel = jiRel(dBranch, yBranch);        // 未 vs 일지
  const natalH = [], natalM = [], natalJi = [];
  s.pillars.forEach((pl, i) => {
    if(i === 2 || pl.unknown) return; // 일지 자체는 yRel(未와 일지)에서 따로 읽는다
    if(pl.branch === 11) natalH.push(posN[i]);
    if(pl.branch === 3) natalM.push(posN[i]);
    if(pl.branch === 6) natalJi.push(posN[i]);
  });
  const sam27 = (natalH.length && natalM.length) ? '삼합' : ((natalH.length || natalM.length) ? '반합' : null);

  /* 2027 연애 점수 */
  let score = 52;
  score += ({ 육합:16, 삼합:13, 동일:4, 무난:2, 해:-5, 형:-8, 충:-9 })[yRel.t] || 0;
  score += ({ 정관:8, 정재:9, 식신:8, 편재:5, 정인:6, 상관:4, 비견:1, 겁재:-2, 편관:-1, 편인:2 })[yTG] || 0;
  if(dohwaHits.length) score += 5;
  if(yearDohwaHits.length) score += 2;
  if(isDohwaDay) score += 4;
  if(hyeomPos.length) score += 4;
  if(yHap) score += 6;
  if(sam27 === '삼합') score += 5; else if(sam27 === '반합') score += 3;
  score = clamp(Math.round(score), 42, 96);
  const grade = loveGrade(score);

  return {
    s, status, dStem, dBranch, lack, over, dohwaDay, dohwaYear, dohwaHits, yearDohwaHits,
    isDohwaDay, hyeomPos, spRels, spGood, spBad, tgCnt, domGroup,
    yStem, yBranch, yTG, yBranchTG, yHap, yRel, natalH, natalM, natalJi, sam27,
    score, grade
  };
}

function computeReading(f){
  const s = buildSajuFrom(f);
  if(!s) return null;
  const p = analyze(s, f.status);
  const cal = buildCalendar(p);
  return { saju:s, p, cal };
}

/* --- 2027년 12개월 연애 캘린더 --- */
function buildCalendar(p){
  const YS27 = mod(2027 - 4, 10);
  const rows = [];
  for(let k = 0; k < 12; k++){
    const ms = mod((YS27 % 5) * 2 + 2 + k, 10);
    const mb = (2 + k) % 12;
    const label = (k + 1) % 12 + 1;
    const tg = tenGod(p.s.dStem, ms);
    const r = jiRel(p.s.dBranch, mb);
    const isDohwa = [6, 3, 9, 0].indexOf(mb) >= 0; // 午 卯 酉 子
    const personalDohwa = (mb === p.dohwaDay) || (mb === p.dohwaYear);
    const stemHap = inPairs(GAN_HAP, p.s.dStem, ms);
    let sc = 52;
    sc += ({ 육합:20, 삼합:16, 동일:6, 무난:2, 해:-7, 형:-10, 충:-12 })[r.t] || 0;
    if(isDohwa) sc += 8;
    if(personalDohwa) sc += isDohwa ? 6 : 12;
    if(stemHap) sc += 12;
    if(k === 5 && p.yHap) sc += 5; // 7월 丁未 — 일간과 丁壬합
    sc += ({ 정관:5, 정재:6, 편재:5, 식신:6, 정인:4, 상관:3, 비견:1, 겁재:-2, 편관:-1, 편인:1 })[tg] || 0;
    rows.push({ k, label, ms, mb, tg, td:termDateOf(k, 2027), r, isDohwa, personalDohwa, stemHap, sc });
  }
  const sorted = rows.slice().sort((a, b) => b.sc - a.sc || a.k - b.k);
  const topKs = {}, warnKs = {};
  sorted.slice(0, 3).forEach(x => { topKs[x.k] = true; });
  sorted.slice(-2).forEach(x => { warnKs[x.k] = true; });
  rows.forEach(x => { x.tag = topKs[x.k] ? 'top' : (warnKs[x.k] ? 'warn' : 'mid'); });
  return {
    rows,
    top: rows.filter(x => x.tag === 'top').sort((a, b) => a.k - b.k),
    warn: rows.filter(x => x.tag === 'warn').sort((a, b) => a.k - b.k),
    conflicts: rows.filter(x => ['충', '형', '해', '파'].indexOf(x.r.t) >= 0),
    dohwaMonths: rows.filter(x => x.isDohwa || x.personalDohwa)
  };
}

/* --- 2027 럭키 데이트 날짜 (연애용) --- */
function loveLuckyDates(p){
  const acts = ['첫 인사 · 첫 대화', '고백 · 마음 확인', '데이트 · 여행', '솔직한 대화', '관계 한 뼘 진전', '선물 · 서프라이즈'];
  const cand = [];
  for(let i = 0; i < 365; i++){
    const dt = new Date(2027, 0, 1 + i);
    const di = mod(jdn(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) + 49, 12);
    let sc = 0;
    if(inPairs(YUKHAP, di, p.s.dBranch)) sc += 4;
    else if(inPairs(SAMHAP, di, p.s.dBranch)) sc += 3;
    if(di === p.dohwaDay) sc += 3;
    if(di === p.dohwaYear) sc += 1;
    if(di === p.s.dBranch) sc += 1;
    if(inPairs(CHUNG, di, p.s.dBranch)) sc -= 5;
    if(di !== p.s.dBranch && inPairs(HYUNG, di, p.s.dBranch, true)) sc -= 3;
    if(inPairs(PA, di, p.s.dBranch)) sc -= 1;
    if(inPairs(HAE, di, p.s.dBranch)) sc -= 1;
    if(sc >= 3) cand.push({ m:dt.getMonth() + 1, d:dt.getDate(), w:'일월화수목금토'[dt.getDay()], sc, day:i });
  }
  const picked = [];
  for(let w = 0; w < 6; w++){
    const a = Math.floor(w * 365 / 6), b = w === 5 ? 365 : Math.floor((w + 1) * 365 / 6);
    let best = null;
    for(let i = 0; i < cand.length; i++){
      const c = cand[i];
      if(c.day >= a && c.day < b && (!best || c.sc > best.sc || (c.sc === best.sc && c.day < best.day))) best = c;
    }
    if(best) picked.push(best);
  }
  return picked.map((x, i) => ({ m:x.m, d:x.d, w:x.w, sc:x.sc, act:acts[i % acts.length] }));
}

/* ============================================================
   5. 텍스트 조립 함수
   ============================================================ */
function yearRelText(p){
  const b = ZHI[p.dBranch], bh = ZHI_H[p.dBranch];
  const pre = `2027년 세운 지지 未가 네 일지 ${b}(${bh})${JW(b)} `;
  const map = {
    육합:`${pre}午未 육합을 이뤄. 사람과 인연이 정확히 끌어당겨지는 해야. 소개·모임·새로운 만남이 실제 관계로 이어지기 좋고, 마음에 둔 사람이 있다면 한 뼘 더 가까워지기 딱 좋아.`,
    삼합:`${pre}해묘미 삼합(반합)을 이뤄. 같은 방향을 보는 사람과 결이 모이는 해야. 함께 목표를 세우거나 오래 볼 사람이라면 관계가 빠르게 진지해져.`,
    동일:`${pre}같은 未가 겹쳐(동일). 나와 닮은 사람, 편한 사람에게 끌리는 해야. 다만 둘 다 고집이 세면 정체되기 쉬우니 먼저 한 발 물러서는 쪽이 이겨.`,
    충:`${pre}丑未 충을 이뤄. 관계에 변화·정리·새 출발이 찾아오기 쉬운 해야. 흔들리는 관계는 정리되고, 새 인연은 예고 없이 급하게 들어올 수 있어.`,
    형:`${pre}戌未 형을 이뤄. 가까운 사이의 긴장과 권태가 올라오기 쉬운 해야. 잔소리와 자존심 싸움을 조심하고, 하고 싶은 말은 하루 뒤에 꺼내.`,
    해:`${pre}子未 해를 이뤄. 말이 엇갈리거나 오해가 쌓이기 쉬운 해야. 추측 대신 직접 얼굴 보고 확인하는 대화가 약이야.`,
    파:`${pre}파를 이뤄 작은 약속이 어긋나기 쉬운 해야. 만남 시간과 연락 약속을 한 번 더 확인해.`,
    무난:`${pre}직접 부딪히는 합이나 충이 없어. 잔잔한 해지만, 먼저 다가가지 않으면 인연도 잔잔하게 지나가. 내가 먼저 문을 두드리는 쪽이 유리해.`
  };
  return map[p.yRel.t] || map['무난'];
}

function sam27Text(p){
  if(p.sam27 === '삼합'){
    return `게다가 원국에 ${p.natalH.join('·')}${JW(p.natalH[p.natalH.length - 1])} ${p.natalM.join('·')}가 함께 있어, 2027 未까지 해묘미 삼합이 완성돼. 인연의 결이 크게 모이고 목(木) 기운이 자라나는 해야.`;
  }
  if(p.sam27 === '반합'){
    const pos = p.natalH.length ? p.natalH : p.natalM;
    const bb = p.natalH.length ? ZHI[11] : ZHI[3];
    return `원국의 ${pos.join('·')} ${bb}${JW(bb)} 2027 未가 해묘미 반합을 이뤄. 새로 시작하는 인연에 힘이 실려.`;
  }
  if(p.natalJi.length) return `원국에 午가 있어 2027 未와 午未 합을 이루는 결도 함께 봐야 해.`;
  return '';
}

function yearSummary(p){
  const dStem = p.dStem;
  const yHapTxt = p.yHap ? ' 게다가 丁은 네 일간과 丁壬합 — 2027년의 기운이 너에게 직접 와닿는 해야.' : '';
  return `2027 정미년, 천간 丁火는 네 일간 ${GAN[dStem]}(${GAN_H[dStem]})에게 ${p.yTG}(${SIPSIN_H[p.yTG]})로 들어와. ${TG_YEAR_LOVE[p.yTG]}${yHapTxt} 지지 未는 ${p.yBranchTG}의 자리로, ${WIT_TG_LOVE[p.yBranchTG]}야.`;
}

function statusAdvice(p, cal){
  const top = cal.top, warn = cal.warn;
  const tl = top.map(x => x.label + '월').join('·');
  const wl = warn.map(x => x.label + '월').join('·');
  const t0 = top[0], w0 = warn[0];
  const t0d = `${t0.label}월(${GAN[t0.ms]}${ZHI[t0.mb]}월, ${t0.td.m}.${t0.td.d} ${TERM_NAME[t0.k]} 이후)`;
  const rel = p.yRel.t;
  switch(p.status){
    case 'solo':
      return `지금은 솔로. 2027년 인연이 들어오는 달은 ${tl}이야. 그중 ${t0d}이 첫 번째 문이 열리는 때 — 새 모임·소개·취미 자리에 나가 만나는 사람을 천천히 살펴봐. 반대로 ${wl}은 즉흥 고백이나 술자리 인연을 조심하고, ${w0.label}월에는 네 리듬을 먼저 챙겨.`;
    case 'crush':
      return `지금은 썸. ${tl} 중 ${t0d}에 관계의 온도가 오르는 결이야 — 이 달에 직접 만나서 확신을 주는 한마디가 관계를 앞으로 데려가. ${wl}에는 확인·질문이 잦아지면 상대가 지칠 수 있으니, 하루 한 번 짧고 다정하게만.`;
    case 'dating':
      return `지금은 연애 중. ${tl}에는 함께 미뤄둔 이야기(여행·소개·약속)를 꺼내기 좋아. 특히 ${t0d}이 관계를 한 뼘 키우는 달이야. ${wl}에는 말과 약속에 여유를 두고, ${['충', '형', '해'].indexOf(rel) >= 0 ? '관계에 변화의 바람이 부니 감정이 올라올 때 그날 결론을 내리지 마.' : '권태가 슬쩍 올라올 수 있으니 둘만의 새로운 걸 하나 정해 해봐.'}`;
    default:
      return `지금은 이별을 지난 시기. ${['충', '형', '해'].indexOf(rel) >= 0 ? `2027 未가 일지와 ${p.yRel.t}을 이뤄, 지난 관계의 정리와 회복이 함께 오는 해야.` : '2027년은 회복과 재정비에 힘이 실리는 해야.'} 상반기엔 비교와 미련이 올라올 수 있지만, ${t0d}에 새 사람을 맞을 준비가 되는 결이야. 이 달에 도화를 살리는 색과 자리(5장 개운법)를 먼저 챙겨.`;
  }
}

function dohwaSummary(p){
  const parts = [];
  if(p.isDohwaDay) parts.push(`일지 자체가 도화지(子午卯酉) — 타고난 끌림`);
  if(p.dohwaHits.length){
    const seen = {};
    p.dohwaHits.forEach(h => { if(!seen[h.pos]){ seen[h.pos] = 1; parts.push(`${h.pos} ${ZHI[h.b]}(${ZHI_H[h.b]}) — 일지 삼합의 도화`); } });
  }
  if(p.yearDohwaHits.length){
    const seen = {};
    p.yearDohwaHits.forEach(h => { if(!seen[h.pos]){ seen[h.pos] = 1; parts.push(`${h.pos} ${ZHI[h.b]}(${ZHI_H[h.b]}) — 년지 삼합의 도화`); } });
  }
  if(p.hyeomPos.length) parts.push(`홍염살 — ${p.hyeomPos.join('·')} ${ZHI[HONGYEOM[p.dStem]]}(${ZHI_H[HONGYEOM[p.dStem]]})`);
  return parts;
}

function monthLine(x, p){
  let out = `${TG_MONTH_LOVE[x.tg]}. ${MONTH_BRANCH_ADVICE[x.r.t]}`;
  if(x.personalDohwa && x.isDohwa) out += ` 게다가 당신의 도화 자리인 ${ZHI[x.mb]}(${ZHI_H[x.mb]})가 도화지로 함께 들어오는 달 — 이 달의 만남은 유독 오래 남을 가능성이 커요.`;
  else if(x.personalDohwa) out += ` 당신의 도화 자리인 ${ZHI[x.mb]}(${ZHI_H[x.mb]})가 들어오는 달 — 이 달의 만남은 유독 오래 남을 가능성이 커요.`;
  else if(x.isDohwa) out += ` 도화지(子午卯酉)가 들어오는 달 — 밖으로 나가 만날수록 인연이 붙어요.`;
  if(x.stemHap) out += ` 월간 ${GAN[x.ms]}이 일간 ${GAN[p.dStem]}${JW(GAN[p.dStem])} 천간합 — 첫눈에 끌리는 만남이 들어오기 쉬워요.`;
  return out;
}

function partnerInfo(p){
  const partnerStem = (p.dStem + 5) % 10; // 천간합 상대
  const el = GAN_EL[partnerStem];
  const fillEl = p.lack.length ? p.lack[0] : p.s.counts.indexOf(Math.min.apply(null, p.s.counts));
  return { partnerStem, el, fillEl, prof: PARTNER_EL[el], fillProf: PARTNER_EL[fillEl] };
}

/* ============================================================
   6. 렌더 — 결과 헤더 · 원국 차트
   ============================================================ */
function renderHead(p){
  const s = p.s;
  const nm = displayName();
  const grade = p.grade;
  const tags = [];
  tags.push(`<span class="tag hot">${GAN_H[s.dStem]}${ZHI_H[s.dBranch]}일주</span>`);
  tags.push(`<span class="tag">${GAN[s.dStem]}${EL[GAN_EL[s.dStem]]} 일간 · ${STEM_LOVE[s.dStem].img}</span>`);
  tags.push(`<span class="tag">${STATUS_LABEL[p.status] || '솔로'}</span>`);
  const dh = p.dohwaHits.length + p.yearDohwaHits.length + (p.isDohwaDay ? 1 : 0);
  if(dh) tags.push(`<span class="tag gold">도화 ${dh}</span>`);
  if(p.hyeomPos.length) tags.push(`<span class="tag gold">홍염살</span>`);
  if(p.yHap) tags.push(`<span class="tag hot">丁壬합</span>`);
  $('resHead').innerHTML =
    `<p class="kicker">2027 정미년 · ${nm}의 연애사주</p>` +
    `<h2>${nm},<br>2027년 네 붉은 실은<br><span>${grade.g}</span>.</h2>` +
    `<p>${yearRelHead(p)}. 1장에서 네 연애 원국부터 펼쳐줄게.</p>` +
    `<div class="tags">${tags.join('')}</div>`;
}

function renderChart(p){
  const s = p.s;
  const pillarsHtml = s.pillars.map(pl => {
    if(pl.unknown) return `<div class="pillar unk"><span class="pk">시주</span><span class="ps">미상</span></div>`;
    return `<div class="pillar${pl.label === '일' ? ' day' : ''}"><span class="pk">${pl.label}주</span>` +
      `<span class="ph">${GAN_H[pl.stem]}</span><span class="ps">${ZHI_H[pl.branch]}</span>` +
      (pl.label === '일' ? `<span class="me">나</span>` : '') + `</div>`;
  }).join('');
  const mx = Math.max(1, ...s.counts);
  const obars = s.counts.map((v, i) =>
    `<div class="obar"><span class="nm">${EL[i]} ${EL_H[i]}</span><span class="track"><i class="fill" style="width:${Math.round(v / mx * 100)}%;background:${EL_COL[i]}"></i></span><span class="num">${v}</span></div>`
  ).join('');
  const de = GAN_EL[s.dStem];
  const t = String(Math.floor(s.mins / 60)).padStart(2, '0') + ':' + String(s.mins % 60).padStart(2, '0');
  $('chartCard').innerHTML =
    `<div class="eyebrow">나의 연애 원국 · 四柱</div>` +
    `<div class="pillars">${pillarsHtml}</div>` +
    `<div class="obars">${obars}</div>` +
    `<div class="chart-foot">` +
      `<span>일간 <b>${GAN[s.dStem]}(${GAN_H[s.dStem]})</b> ${EL[de]}(${EL_H[de]})</span><span class="sep">·</span>` +
      `<span>${s.dStem % 2 === 0 ? '양' : '음'}의 기운</span><span class="sep">·</span>` +
      `<span>${s.animal}띠 · ${gz(s.ys, s.yb)}년</span><span class="sep">·</span>` +
      `<span>${s.cal === 'lunar' ? '음력 → 양력 ' : ''}${s.solar.y}.${String(s.solar.m).padStart(2, '0')}.${String(s.solar.d).padStart(2, '0')}${s.hasTime ? ' ' + t : ' 시간 미상'}</span>` +
    `</div>`;
}

function renderPreviewNote(){
  const el = $('previewNote');
  if(!el) return;
  if(state.unlock && state.unlock.mode === 'preview'){
    el.innerHTML = `<span>🔓 검수용 미리보기 모드 — 전체 5장이 열려 있어요.</span><button type="button" id="previewOffBtn">미리보기 끄기</button>`;
    el.classList.remove('hide');
    const b = $('previewOffBtn'); if(b) b.addEventListener('click', togglePreview);
  } else if(state.unlock && state.unlock.mode === 'paid'){
    el.innerHTML = `<span>✨ 복채 확인 완료 — 전체 5장이 열려 있어요.</span>`;
    el.classList.remove('hide');
  } else {
    el.innerHTML = '';
    el.classList.add('hide');
  }
}

/* ============================================================
   7. 렌더 — 1장 (무료)
   ============================================================ */
function chapter1Html(p){
  const s = p.s, dStem = p.dStem, dBranch = p.dBranch;
  const stem = STEM_LOVE[dStem], branch = BRANCH_LOVE[dBranch];
  const nm = displayName();

  /* 타고난 연애 원국 */
  const dohwaParts = dohwaSummary(p);
  const dohwaTxt = dohwaParts.length
    ? `네 사주에서 찾은 매력의 표식은 <b>${dohwaParts.join(' / ')}</b>. ` + (p.isDohwaDay ? '특히 일지가 도화지라, 아무것도 하지 않아도 사람의 시선을 끄는 타고난 끌림이 있어. ' : '') +
      (p.hyeomPos.length ? '홍염살은 이성의 관심을 부르는 매력살 — 본인이 의식하지 못하는 순간에도 눈에 띄어. ' : '') +
      '중요한 건 이 매력이 “저절로” 생기는 게 아니라, 어느 쪽으로 쓰느냐에 따라 도화가 되기도, 악연을 부르는 불씨가 되기도 한다는 거야.'
    : `네 원국에는 子午卯酉 도화살이나 홍염살이 또렷하게 얹혀 있진 않아. 이건 매력이 없다는 뜻이 전혀 아니야 — 오히려 <b>숨은 도화</b>형으로, 가까워질수록 매력이 드러나고 한 사람이 오래 마음을 붙이는 타입이야. 도화는 5장에서 후천적으로 살리는 법을 알려줄게.`;

  let spTxt;
  if(p.spGood.length){
    const g = p.spGood.map(x => `${x.pos} ${ZHI[x.b]}(${ZHI_H[x.b]})${JW(ZHI[x.b])} ${x.r.t}`).join(', ');
    spTxt = `일지가 다른 기둥과 맞물려 있어 — <b>${g}</b>. 애정궁이 합을 이루면 사람과 인연이 자연스럽게 붙고, 한번 가까워진 사람과는 좀처럼 끊어지지 않아. `;
  } else if(p.spBad.length){
    const b = p.spBad.map(x => `${x.pos} ${ZHI[x.b]}${JW(ZHI[x.b])} ${x.r.t}`).join(', ');
    spTxt = `일지가 다른 기둥과 부딪히고 있어 — <b>${b}</b>. 끌림은 강하지만 가까워질수록 부딪힘이 따라와. 4장에서 갈등 포인트를 자세히 짚어줄게. `;
  } else {
    spTxt = `일지는 다른 기둥과 크게 부딪히거나 얽히지 않아. 애정궁이 비교적 독립적이라, 내 페이스대로 사랑을 쌓아가는 타입이야. `;
  }
  spTxt += `${branch.charm}`;

  /* 반복되는 결핍 · 패턴 */
  const lackTxt = p.lack.length
    ? p.lack.map(e => OHAENG_LOVE[e].lack).join(' ')
    : `오행 다섯 기운이 모두 갖춰져 있어 — 어느 한쪽이 비어서 무너지기보다는, 상대에 따라 내 모습이 달라지는 편이야.`;
  const overTxt = p.over.length
    ? p.over.map(e => OHAENG_LOVE[e].over).join(' ')
    : `다만 뚜렷하게 넘치는 오행도 없어서, 좋게 말하면 유연하고 나쁘게 말하면 내 중심을 잡아줄 “한 가지”가 약할 수 있어.`;
  const g = p.domGroup ? TG_GROUP_TXT_LOVE[p.domGroup] : TG_GROUP_TXT_LOVE['식상'];

  /* 2027 연애 기운 */
  const meterPct = p.score;
  const prevTop = state.cal.top.map(x => x.label + '월').join('·');
  const prevWarn = state.cal.warn.map(x => x.label + '월').join('·');

  return `<article class="chapter" id="ch1">
    <div class="chapter-head">
      <div class="chapter-num">01</div>
      <div class="ct"><p class="ck">CHAPTER 1 · 무료 공개</p><h3>나의 연애 원국과<br>반복되는 사랑의 결핍</h3></div>
    </div>
    <div class="chapter-body">
      <div class="cblock">
        <span class="ckicker">타고난 연애 원국 — 桃花를 읽다</span>
        <h4>${GAN_H[dStem]}${ZHI_H[dBranch]}일주 — ${stem.img}의 일간, ${branch.sub}의 일지</h4>
        <p><b>${stem.style}</b> ${stem.charm}</p>
        <p>애정궁인 일지 ${ZHI[dBranch]}(${ZHI_H[dBranch]})는 ${branch.sub} — ${spTxt}</p>
        <div class="hbox"><div class="ht">도화 · 홍염 — 타고난 매력</div><p>${dohwaTxt}</p></div>
        <div class="poly-row pill-row">${[stem.kw, '도화 ' + (p.dohwaHits.length + p.yearDohwaHits.length + (p.isDohwaDay ? 1 : 0)) + '개', p.hyeomPos.length ? '홍염살' : '숨은 도화'].map(k => `<span class="tag">${k}</span>`).join('')}</div>
      </div>

      <div class="cblock">
        <span class="ckicker">반복되는 결핍 · 패턴</span>
        <h4>사랑할 때 무너지는 지점</h4>
        <p>${stem.lack}</p>
        <p>${stem.pattern}</p>
        <p>${branch.lack} ${branch.pattern}</p>
        <div class="hbox"><div class="ht">오행으로 본 사랑의 결</div><p>${lackTxt} ${overTxt}</p></div>
        <div class="hbox"><div class="ht">${g.kw} 기운으로 보는 연애 스타일</div><p>${g.txt}</p></div>
        <div class="hbox"><div class="ht">그래서 네가 진짜 원하는 사랑</div><p>${stem.want}</p></div>
        <div class="quote">“${stem.quote}” — 홍연</div>
      </div>

      <div class="cblock">
        <span class="ckicker">2027 정미년 — 연애 기운 총평</span>
        <h4>${p.grade.g} · ${p.yTG}(${SIPSIN_H[p.yTG]})의 해</h4>
        <div class="meter">
          <div class="mt"><span>2027 연애 기운</span><b>${p.score} / 100</b></div>
          <div class="track"><i class="fill" style="width:${meterPct}%"></i></div>
          <div class="cap"><span>정비</span><span>${p.grade.sub}</span><span>활짝</span></div>
        </div>
        <p>${yearSummary(p)}</p>
        <p>${yearRelText(p)} ${sam27Text(p)}</p>
        <div class="hbox"><div class="ht">지금 ‘${STATUS_SHORT[p.status] || '솔로'}’인 너에게</div><p>${statusAdvice(p, state.cal)}</p></div>
        <div class="hbox"><div class="ht">2027 인연의 문 미리보기</div><p>인연이 들어오는 달은 <b>${prevTop}</b>, 조심할 달은 <b>${prevWarn}</b>이야. 달마다 어떤 인연이 들어오고 무엇을 해야 하는지는 <b>2장</b>에서 달력으로 전부 펼쳐줄게.</p></div>
        <div class="quote">“${nm}, 1장은 여기까지야. 다음 장부터는 네 붉은 실이 실제로 움직이는 달을 하나씩 짚어줄게.” — 홍연</div>
      </div>
    </div>
  </article>`;
}
const TG_GROUP_TXT_LOVE = {
 비겁:{ kw:'비겁(比劫)', txt:'나 자신에게 충실한 기운이 강해 사랑에서도 “나답게”가 중요해. 자존심이 곧 애정 표현이니, 지는 게 싫어 마음을 숨기지 않도록 조심해.' },
 식상:{ kw:'식상(食傷)', txt:'느끼고 표현하는 힘이 좋아 연애에서 설렘과 달콤함을 잘 만들어. 다만 감정이 그대로 말로 나가니, 지적은 한 박자 늦추는 게 숙제야.' },
 재성:{ kw:'재성(財星)', txt:'상대를 현실적으로 챙기고 관계를 생활 속에 안착시키는 힘이 있어. 다만 주고받음이 기울어지면 “이만큼 했는데” 서운함이 쌓이기 쉬워.' },
 관성:{ kw:'관성(官星)', txt:'책임감과 예의가 몸에 배어 관계를 함부로 대하지 않아. 다만 스스로를 너무 단단히 조여서 상대에게까지 기준을 들이대지 않도록 여유가 필요해.' },
 인성:{ kw:'인성(印星)', txt:'생각이 깊고 배울수록 매력이 깊어져. 다만 머리로만 사랑을 계산하다가 표현을 미루면 상대는 마음을 알 길이 없어.' }
};

/* ============================================================
   8. 렌더 — 잠긴 장 공통 & 해금 CTA
   ============================================================ */
function chapterShell(num, ck, title, bodyHtml, locked){
  return `<article class="chapter${locked ? ' locked' : ''}" id="ch${num}">
    <div class="chapter-head">
      <div class="chapter-num">0${num}</div>
      <div class="ct"><p class="ck">${ck}</p><h3>${title}</h3></div>
    </div>
    <div class="chapter-body">${bodyHtml}</div>
  </article>`;
}

function lockedBody(num){
  const blur = {
    2:'인연이 들어오는 달은 …월, …월, …월. 그중 …월은 도화지가 겹쳐 첫 만남이 오래 남는 달이에요. 반대로 …월은 즉흥 고백과 말다툼을 조심해야 하고, …월에는 …',
    3:'운명의 상대의 일간은 …이며, 성격은 …한 사람이에요. 직업군은 … 계열, 첫인상은 …한 인상이고, …에서 만나게 됩니다. 나이 차는 …',
    4:'당신이 반복해서 끌리는 악연은 …. 특히 …월의 충은 관계를 흔들기 쉬우니 … 말의 온도를 낮추고 … 서운함을 …',
    5:'부족한 … 기운을 채우는 색은 …이고, 도화를 살리는 시간은 …입니다. 2027년 럭키 데이트 날짜는 …월 …일, …월 …일 …'
  }[num] || '';
  return `<div class="locked-blur" aria-hidden="true"><p>${blur}</p><p>${blur}</p><p>${blur.slice(0, 46)}…</p></div>
    <div class="lock-overlay">
      <span class="lock-badge">🔒 第 ${num} 章 잠금</span>
      <p>복채를 확인하면 이 장 전체가 열려요.</p>
      <button class="btn gold js-pay" data-pay type="button">잠금 해제하고 이어보기</button>
    </div>`;
}

function unlockCtaHtml(p){
  return `<div class="unlock-cta" id="unlockCta">
    <p class="kicker">2장 ~ 5장 · 전체 풀버전</p>
    <h3>${displayName()}의 붉은 실,<br><span>다섯 장</span>으로 다 열어볼래?</h3>
    <p class="uc-desc">2027 인연이 들어오는 달 · 운명의 상대 · 악연 신호 · 개운법까지 전부.</p>
    <div class="uc-price"><s>${won(PAYMENT_CONFIG.originalPrice)}</s><strong>${won(PAYMENT_CONFIG.price)}</strong><em>-${won(PAYMENT_CONFIG.discount)}</em></div>
    <p class="uc-promo">${esc(PAYMENT_CONFIG.promoLabel)} · ${esc(PAYMENT_CONFIG.promoPeriod)}</p>
    <button class="btn primary js-pay" data-pay type="button">전체 5장 열기 · ${won(PAYMENT_CONFIG.price)}</button>
    <p class="uc-note">정식 결제 연결 전 — 결제 모달의 ‘검수용 미리보기’로도 전체 5장을 열어볼 수 있어요.</p>
  </div>`;
}

/* ============================================================
   9. 렌더 — 2장 (2027 캘린더)
   ============================================================ */
function monthDetailHtml(x, p){
  const tagLabel = x.tag === 'top' ? '인연이 들어오는 달' : (x.tag === 'warn' ? '쉬어가는 달' : '흐름의 달');
  const tagCls = x.tag === 'top' ? 'hot' : (x.tag === 'warn' ? '' : 'gold');
  return `<div class="md-head"><h4>${x.label}월 · ${GAN[x.ms]}${ZHI[x.mb]}월</h4>
      <div class="md-tags"><span class="tag ${tagCls}">${tagLabel}</span><span class="tag">${x.tg} ${SIPSIN_H[x.tg]}</span><span class="tag">${x.td.m}.${x.td.d} ${TERM_NAME[x.k]}~</span>${x.isDohwa ? '<span class="tag gold">도화지</span>' : ''}${x.personalDohwa ? '<span class="tag hot">내 도화 자리</span>' : ''}${x.stemHap ? '<span class="tag hot">천간합</span>' : ''}</div></div>
    <div class="md-row"><span class="k">이달의 결</span><span class="v">${monthLine(x, p)}</span></div>
    <div class="md-row"><span class="k">일지 관계</span><span class="v"><b>${x.r.t}(${x.r.m})</b> — ${x.r.d}</span></div>
    <div class="md-row"><span class="k">행동 지침</span><span class="v">${TG_MONTH_ACTION[x.tg]}</span></div>
    <div class="md-row"><span class="k">조심</span><span class="v">${TG_WARN[x.tg]}</span></div>`;
}

function ch2Html(p, cal){
  const topBoxes = cal.top.map(x =>
    `<div class="hbox"><div class="ht">인연이 들어오는 달 · ${x.label}월 (${GAN[x.ms]}${ZHI[x.mb]}월, ${x.td.m}.${x.td.d} ${TERM_NAME[x.k]} 이후)</div><p>${monthLine(x, p)}</p></div>`
  ).join('');
  const warnTxt = cal.warn.map(x => `${x.label}월(${GAN[x.ms]}${ZHI[x.mb]}월)`).join(' · ');
  const grid = cal.rows.map(x =>
    `<button class="m-cell${x.tag === 'top' ? ' top' : (x.tag === 'warn' ? ' warn' : '')}${x.k === state.selMonth ? ' on' : ''}" data-k="${x.k}" type="button"><span class="mc-m">${x.label}월</span><span class="mc-g">${GAN[x.ms]}${ZHI[x.mb]}</span></button>`
  ).join('');
  const sel = cal.rows.filter(x => x.k === state.selMonth)[0] || cal.rows[0];
  const pw = state.p.dohwaDay;
  const dw = DOHWA_TIME[pw];
  const personalMonth = cal.rows.filter(x => x.personalDohwa).map(x => x.label + '월').join('·') || '없음';
  const conflictTxt = cal.conflicts.length
    ? cal.conflicts.map(x => `${x.label}월(${x.r.t})`).join(' · ') + ' — 이 달들은 특히 말과 약속에 여유를 두세요.'
    : '일지와 직접 부딪히는 충·형·파·해의 달은 없어요. 관계가 비교적 고르게 흐릅니다.';

  return `<div class="cblock">
      <span class="ckicker">2027 정미년, 달력으로 읽는 연애운</span>
      <p>2027년의 달력은 절기 기준으로 <b>2월(인월)</b>부터 시작해요. 12개월의 월간·월지가 네 일지 ${ZHI[p.s.dBranch]}(${ZHI_H[p.s.dBranch]})${JW(ZHI[p.s.dBranch])} 어떤 관계를 맺는지, 그리고 도화지(子午卯酉)와 천간합이 어느 달에 들어오는지 모두 계산했어. 아래 달을 눌러 하나씩 확인해 봐.</p>
      <div class="m-grid" id="mGrid">${grid}</div>
      <div class="m-detail" id="mDetail">${monthDetailHtml(sel, p)}</div>
    </div>
    <div class="cblock">
      <span class="ckicker">인연이 들어오는 달 TOP 3</span>
      <h4>${cal.top.map(x => x.label + '월').join(' · ')} — 올해 붉은 실이 가장 밝게 움직이는 때</h4>
      ${topBoxes}
      <div class="hbox"><div class="ht">조심할 달</div><p><b>${warnTxt}</b> — 이 달들은 즉흥 고백·말다툼·이별 선언을 하루 미루고, 감정이 올라올 때는 결론을 내지 마세요.</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">도화(桃花)의 달 · 그리고 충의 달</span>
      <p>2027년 도화지가 들어오는 달은 <b>3월(묘)·6월(오)·9월(유)·12월(자)</b>월이야. 그중 네 도화 자리 ${ZHI[pw]}(${ZHI_H[pw]})가 들어오는 달은 <b>${personalMonth}</b> — 이 달의 만남은 유독 오래 남을 가능성이 커. 도화를 살리는 시간은 ${dw.time}, 장소는 ${dw.place}야.</p>
      <p><b>충·형·파·해의 달:</b> ${conflictTxt}</p>
      <div class="quote">“인연은 달이 맞아야 들어와. 2장에서 네 달력을 다 읽었으니, 이제 그 사람이 누구인지 보러 가자.” — 홍연</div>
    </div>`;
}

function paintMonth(p){
  const cal = state.cal;
  const x = cal.rows.filter(r => r.k === state.selMonth)[0] || cal.rows[0];
  const grid = $('mGrid');
  if(grid){
    grid.querySelectorAll('.m-cell').forEach(b => { b.classList.toggle('on', Number(b.dataset.k) === x.k); });
  }
  const d = $('mDetail');
  if(d) d.innerHTML = monthDetailHtml(x, p);
}

/* ============================================================
   10. 렌더 — 3장 (운명의 상대)
   ============================================================ */
function ch3Html(p, cal){
  const info = partnerInfo(p);
  const prof = info.prof;
  const top = cal.top;
  const t0 = top[0];
  const stemTxt = `네 일간 ${GAN[p.dStem]}(${GAN_H[p.dStem]})${JW(GAN[p.dStem])} 천간합을 이루는 상대는 <b>${GAN[info.partnerStem]}(${GAN_H[info.partnerStem]})</b> — ${EL[info.el]}(${EL_H[info.el]})의 기운을 가진 사람이야. ${PARTNER_STEM[info.partnerStem]}`;
  const fillTxt = info.fillEl !== info.el
    ? `또 하나, 네 사주에서 비어 있는 <b>${EL[info.fillEl]}(${EL_H[info.fillEl]})</b> 기운을 가진 사람이면 더 좋아. 상대가 그 결을 채워줄수록 네가 편안해지고, 관계가 오래 가.`
    : `마침 그 ${EL[info.el]} 기운이 네 사주에서 ${p.lack.length ? '비어 있던' : '가장 약한'} 기운이기도 해 — 이 사람이 네 빈자리를 정확히 채워줄 수 있어.`;
  return `<div class="cblock">
      <span class="ckicker">운명의 상대 — 日干으로 읽다</span>
      <h4>${stemTxt}</h4>
      <p>${fillTxt}</p>
      <dl class="kv">
        <dt>성격</dt><dd>${prof.personality}</dd>
        <dt>직업군</dt><dd>${prof.jobs}</dd>
        <dt>첫인상</dt><dd>${prof.first}</dd>
        <dt>나이 차</dt><dd>${prof.age}</dd>
      </dl>
    </div>
    <div class="cblock">
      <span class="ckicker">어디서, 어떻게 만나게 될까</span>
      <h4>만나는 경로와 시기</h4>
      <p>${prof.route}에서 인연이 들어올 가능성이 커. 시기로 보면 <b>${top.map(x => x.label + '월').join('·')}</b> — 특히 <b>${t0.label}월(${GAN[t0.ms]}${ZHI[t0.mb]}월, ${t0.td.m}.${t0.td.d} ${TERM_NAME[t0.k]} 이후)</b>에 그 사람과 처음 마주칠 결이 강해.</p>
      <p>첫 만남이 어디서였든, 이 사람을 알아보는 열쇠는 <b>${prof.point}</b>. 첫눈에 확 끌리지 않아도 두세 번째 만남에서 “이 사람 편하다”는 감각이 들면 그게 정답일 가능성이 커.</p>
      <div class="hbox"><div class="ht">첫 만남에서 조심할 것</div><p>${STEM_LOVE[p.dStem].lack} 첫 만남에서는 이 결이 빨리 드러나기 쉬우니, 상대의 배경을 추측하기보다 “${prof.point.split('—')[0].trim()}”을 천천히 확인해 봐.</p></div>
      <div class="quote">“네가 늘 끌려가던 사람과는 결이 달라. 처음엔 어색해도, 그 어색함을 견뎌낸 사람이 정답이야.” — 홍연</div>
    </div>`;
}

/* ============================================================
   11. 렌더 — 4장 (악연 신호 · 갈등)
   ============================================================ */
function ch4Html(p, cal){
  let spTxt;
  if(p.spBad.length){
    spTxt = p.spBad.map(x => `<b>${x.pos} ${ZHI[x.b]}(${ZHI_H[x.b]}) — ${x.r.t}</b> (${SPOUSE_POS[x.pos]}): ${SPOUSE_REL[x.r.t]}`).join(' ');
  } else {
    spTxt = `원국에서 일지와 정면으로 부딪히는 충·형·파·해는 없어. 그만큼 갈등은 상대보다 <b>네 안에서 시작되는 것</b>이 많아 — 아래 오행·십신의 트리거를 봐.`;
  }
  const yBad = ['충', '형', '해'].indexOf(p.yRel.t) >= 0
    ? `다만 2027년 세운 未가 일지와 <b>${p.yRel.t}</b>을 이루니, 올해는 관계에 변화의 바람이 들어오는 해야. ${yearRelText(p)}`
    : `2027년 세운 未는 일지와 <b>${p.yRel.t}</b> 관계로, 큰 충돌 없이 흐르는 해야.`;

  const conflictTxt = cal.conflicts.length
    ? cal.conflicts.map(x => `<b>${x.label}월(${GAN[x.ms]}${ZHI[x.mb]}월) — ${x.r.t}</b>: ${MONTH_BRANCH_ADVICE[x.r.t]}`).join(' ')
    : `2027년 12개월 중 일지와 충·형·파·해를 이루는 달은 없어. 다만 조심할 달로 짚은 <b>${cal.warn.map(x => x.label + '월').join('·')}</b>에는 말과 약속을 한 번 더 확인해.`;

  const flags = RED_FLAGS_BASE.concat([STEM_REDFLAG[p.dStem]]);
  const triggers = [];
  p.over.forEach(e => triggers.push(`<b>${EL[e]} 과다</b> — ${OVER_CONFLICT[e]}.`));
  p.lack.forEach(e => triggers.push(`<b>${EL[e]} 결핍</b> — ${LACK_CONFLICT[e]}.`));
  if(!triggers.length) triggers.push('오행이 고르게 갖춰져 있지만, 피곤할 때 평소의 장점이 과해지는 지점을 조심해.');
  triggers.push(`<b>${STEM_LOVE[p.dStem].kw} 기운</b> — ${STEM_LOVE[p.dStem].pattern}`);

  return `<div class="cblock">
      <span class="ckicker">원국에 새겨진 갈등 포인트</span>
      <h4>어디서 자꾸 부딪히게 되는가</h4>
      <p>${spTxt}</p>
      <p>${yBad}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">2027년 조심할 달과 갈등 시기</span>
      <h4>이 달에는 말의 온도를 낮춰</h4>
      <p>${conflictTxt}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">악연 신호 체크리스트</span>
      <h4>네가 반복해서 끌리는 사람의 공통점</h4>
      <ul>${flags.map(f => `<li>${f}</li>`).join('')}</ul>
      <p style="margin-top:10px">이 중 <b>두 개 이상</b>에 해당하면, 그 사람은 네가 사랑해서가 아니라 <b>네 사주가 반복을 익히려고</b> 부른 사람일 가능성이 커.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">갈등 트리거 — 이별을 부르는 순간</span>
      <h4>네가 무너질 때 나오는 말버릇</h4>
      <ul>${triggers.map(t => `<li>${t}</li>`).join('')}</ul>
      <div class="quote">“악연은 처음부터 악연으로 오지 않아. 늘 네가 가장 아파하는 자리로 걸어와. 그 문을 닫는 건 네 몫이야.” — 홍연</div>
    </div>`;
}

/* ============================================================
   12. 렌더 — 5장 (개운법 · 행동 지침)
   ============================================================ */
function ch5Html(p, cal){
  const fillEl = p.lack.length ? p.lack[0] : p.s.counts.indexOf(Math.min.apply(null, p.s.counts));
  const L = LOVE_LUCK[fillEl];
  const dwBranch = p.dohwaDay;
  const dw = DOHWA_TIME[dwBranch];
  const dohwaMonths = cal.rows.filter(x => x.personalDohwa || x.isDohwa).map(x => x.label + '월').join('·');
  const personalMonths = cal.rows.filter(x => x.personalDohwa).map(x => x.label + '월').join('·') || '★';
  const luckDates = loveLuckyDates(p);
  const top = cal.top[0];

  const monthRows = cal.rows.map(x => {
    const tl = x.tag === 'top' ? '인연의 달' : (x.tag === 'warn' ? '쉬어가는 달' : '흐름의 달');
    const cls = x.tag === 'top' ? 'hot' : (x.tag === 'warn' ? '' : 'gold');
    return `<div class="md-row"><span class="k">${x.label}월<br>${GAN[x.ms]}${ZHI[x.mb]}</span><span class="v"><span class="tag ${cls}" style="margin-right:4px">${tl}</span>${TG_MONTH_ACTION[x.tg]}</span></div>`;
  }).join('');

  return `<div class="cblock">
      <span class="ckicker">개운법 ① — 채울 오행으로 인연을 부르기</span>
      <h4>${p.lack.length ? '비어 있는' : '가장 약한'} ${EL[fillEl]}(${EL_H[fillEl]}) 기운을 채워줘</h4>
      <dl class="kv">
        <dt>행운의 색</dt><dd>${L.color}</dd>
        <dt>숫자 · 방위</dt><dd>${L.num} · ${L.dir}</dd>
        <dt>어울리는 자리</dt><dd>${L.place}</dd>
        <dt>작은 행동</dt><dd>${L.act}</dd>
        <dt>럭키 데이트</dt><dd>${L.date}</dd>
      </dl>
      <div class="hbox"><div class="ht">오늘부터 해볼 것</div><p>${L.act} — 이 한 가지를 2027년 한 달 동안만 반복해 봐. 부족한 ${EL[fillEl]} 기운은 그렇게 채워져.</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">개운법 ② — 도화를 살리는 시간과 장소</span>
      <h4>${ZHI[dwBranch]}(${ZHI_H[dwBranch]}) 도화 — ${dw.time}</h4>
      <p>네 도화 자리는 <b>${ZHI[dwBranch]}(${ZHI_H[dwBranch]})</b>야. 인연을 부르는 시간은 <b>${dw.time}</b>, 장소는 <b>${dw.place}</b>. ${dw.tip}</p>
      <p>2027년에 도화가 들어오는 달은 <b>${dohwaMonths}</b>, 그중 네 도화 자리가 직접 들어오는 달은 <b>${personalMonths}</b>이야. 이 달 첫 주말에는 꼭 밖으로 나가서 사람을 만나 봐.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">개운법 ③ — 붉은 실 의식</span>
      <h4>홍연의 붉은 실 개운법</h4>
      <ul>
        <li>왼손 새끼손가락에 붉은 실 한 줄을 묶고, 하루에 한 번 <b>“나는 먼저 다가가도 괜찮다”</b>를 떠올려.</li>
        <li>마음이 무거운 날엔 실을 풀지 말고, 그날의 서운함을 종이에 <b>세 줄만</b> 적어 내려놓아.</li>
        <li>인연이 들어오는 달(<b>${top.label}월</b>) 첫날에 새 실로 갈아매고, 도화를 살리는 시간·장소로 나가 봐.</li>
      </ul>
    </div>
    <div class="cblock">
      <span class="ckicker">2027 럭키 데이트 날짜</span>
      <h4>이 날에 마음을 꺼내면 잘 통해</h4>
      <div class="dates">${luckDates.map(x => `<div class="date-item"><div class="d">${x.m}.${x.d}</div><div class="w">${x.w}요일</div><div class="t">${x.act}</div></div>`).join('')}</div>
      <p style="margin-top:10px;font-size:12px;color:var(--ink3)">일지와 육합·삼합을 이루고, 도화가 겹치며, 충·형을 피한 2027년의 날짜를 반년 단위로 골랐어.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">2027 월별 연애 행동 지침</span>
      <h4>열두 달, 이렇게 움직여</h4>
      ${monthRows}
      <div class="quote">“이제 다 알았지. 사주는 정해진 운명이 아니라, 네가 어디서 미끄러지는지 적어둔 지도야. 2027년엔 같은 자리에서 두 번 넘어지지 마.” — 홍연</div>
    </div>`;
}

/* ============================================================
   13. 렌더 — 2~5장 묶음 & 전체 결과
   ============================================================ */
function renderChaptersWrap(p){
  const unlocked = isUnlocked();
  const cal = state.cal;
  let html = '';
  html += chapterShell(2, 'CHAPTER 2 · 2027 연애 캘린더', '2027 정미년 연애운 흐름과<br>인연이 들어오는 달', unlocked ? ch2Html(p, cal) : lockedBody(2), !unlocked);
  html += chapterShell(3, 'CHAPTER 3 · 다음 운명의 상대', '다음 운명의 상대 —<br>성격·직업군·첫인상과 만나는 경로', unlocked ? ch3Html(p, cal) : lockedBody(3), !unlocked);
  html += chapterShell(4, 'CHAPTER 4 · 악연 신호와 갈등', '반드시 피해야 할<br>악연 신호와 갈등 포인트', unlocked ? ch4Html(p, cal) : lockedBody(4), !unlocked);
  html += chapterShell(5, 'CHAPTER 5 · 개운법과 행동 지침', '인연을 당기는 개운법과<br>월별 연애 행동 지침', unlocked ? ch5Html(p, cal) : lockedBody(5), !unlocked);
  if(!unlocked) html += unlockCtaHtml(p);
  $('chaptersWrap').innerHTML = html;

  if(unlocked){
    const grid = $('mGrid');
    if(grid){
      grid.querySelectorAll('.m-cell').forEach(btn => btn.addEventListener('click', () => {
        state.selMonth = Number(btn.dataset.k);
        paintMonth(state.p);
      }));
    }
  }
  bindPayTriggers();
}

function renderResult(scroll){
  if(!state.p) return;
  const p = state.p;
  $('resultSec').classList.remove('hide');
  renderHead(p);
  renderChart(p);
  renderPreviewNote();
  $('chapter1').innerHTML = chapter1Html(p);
  renderChaptersWrap(p);
  updateBottomBar();
  updateTopBtn();
  updatePreviewChip();
  if(scroll){
    const el = $('resultSec');
    if(el && el.scrollIntoView) setTimeout(() => { try{ el.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){} }, 60);
  }
}

/* ============================================================
   14. 결제 · 미리보기 모달
   ============================================================ */
function openPayModal(){
  renderPayModal();
  $('payMask').classList.add('on');
  $('payModal').classList.add('on');
  try{ document.body.classList.add('lock-scroll'); }catch(e){}
}
function closePay(){
  $('payMask').classList.remove('on');
  $('payModal').classList.remove('on');
  try{ document.body.classList.remove('lock-scroll'); }catch(e){}
}
function copyText(txt){
  try{
    if(navigator && navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(() => toast('복사했어요'), () => toast('길게 눌러 복사해 주세요'));
      return;
    }
  }catch(e){}
  toast('길게 눌러 복사해 주세요');
}
function renderPayModal(){
  const cfg = PAYMENT_CONFIG;
  const lk = cfg.links || {};
  const bank = lk.bank || {};
  const bankReady = !!(bank.account && bank.bank);
  const hasReady = !!(lk.openchat || lk.gumroad || bankReady);

  const openchatHtml = lk.openchat
    ? `<a class="pay-method ready" href="${esc(lk.openchat)}" target="_blank" rel="noopener"><span class="ic">💬</span><span class="tx"><b>카카오톡 오픈채팅으로 복채 보내기</b><span>1:1 오픈채팅 링크로 이동합니다</span></span><span class="ar">열기 ›</span></a>`
    : `<div class="pay-method disabled"><span class="ic">💬</span><span class="tx"><b>카카오톡 오픈채팅</b><span>링크 준비 중</span></span><span class="ar">준비 중</span></div>`;
  const gumroadHtml = lk.gumroad
    ? `<a class="pay-method ready" href="${esc(lk.gumroad)}" target="_blank" rel="noopener"><span class="ic">🛍️</span><span class="tx"><b>검로드(Gumroad)에서 결제하기</b><span>카드·해외 결제 지원</span></span><span class="ar">열기 ›</span></a>`
    : `<div class="pay-method disabled"><span class="ic">🛍️</span><span class="tx"><b>검로드(Gumroad)</b><span>상품 링크 준비 중</span></span><span class="ar">준비 중</span></div>`;
  const bankHtml = bankReady
    ? `<button class="pay-method ready" id="bankCopyBtn" type="button" data-account="${esc(bank.account)}"><span class="ic">🏦</span><span class="tx"><b>계좌이체 · ${esc(bank.bank)}</b><span>${esc(bank.account)} (예금주 ${esc(bank.holder || '')}) — 눌러서 복사</span></span><span class="ar">복사</span></button>`
    : `<div class="pay-method disabled"><span class="ic">🏦</span><span class="tx"><b>계좌이체</b><span>계좌 정보 준비 중</span></span><span class="ar">준비 중</span></div>`;

  const unlockedNow = isUnlocked();
  const previewOn = !!(state.unlock && state.unlock.mode === 'preview');

  $('payBody').innerHTML =
    `<div class="modal-item">
      <div class="mi-name">${esc(cfg.productName)}</div>
      <div class="mi-price"><s>${won(cfg.originalPrice)}</s><span><strong>${won(cfg.price)}</strong><em>-${won(cfg.discount)}</em></span></div>
      <div class="mi-promo">${esc(cfg.promoLabel)} · ${esc(cfg.promoPeriod)}</div>
    </div>
    <div class="pay-methods">${openchatHtml}${gumroadHtml}${bankHtml}</div>
    <p class="pay-note">${hasReady
      ? '결제 후 받은 영수증·입금 확인을 보여주시면 열람 권한을 드려요.'
      : '정식 결제 채널을 준비 중이에요. 오픈채팅·검로드·계좌이체 링크가 연결되면 이곳에서 바로 결제할 수 있어요.'}</p>
    <div class="modal-sep">검수용 · 테스트</div>
    <div class="preview-box">
      <div class="pt">미리보기 — 전체 5장 열기</div>
      <p>복채 없이 2~5장 풀버전을 지금 바로 검수·시연해 볼 수 있어요. (이 브라우저에만 적용)</p>
      <button class="btn dashed" id="previewBtn" type="button">${previewOn ? '미리보기 끄기 · 다시 잠그기' : '미리보기 · 전체 5장 열기'}</button>
    </div>`;

  const pb = $('previewBtn'); if(pb) pb.addEventListener('click', togglePreview);
  const bc = $('bankCopyBtn');
  if(bc) bc.addEventListener('click', () => copyText(bc.dataset.account || ''));
}

function togglePreview(){
  if(state.unlock && state.unlock.mode === 'paid'){
    toast('이미 복채로 열려 있어요');
    return;
  }
  if(state.unlock && state.unlock.mode === 'preview'){
    state.unlock = null; ss(LS.unlock, '');
    toast('미리보기를 꺼서 2~5장을 다시 잠갔어요');
  } else {
    state.unlock = { mode:'preview', at: new Date().toISOString().slice(0, 10) };
    ss(LS.unlock, JSON.stringify(state.unlock));
    toast('미리보기 모드 — 전체 5장을 열었어요');
  }
  closePay();
  if(state.p) renderResult(false);
}

function bindPayTriggers(){
  if(!document.querySelectorAll) return;
  const nodes = document.querySelectorAll('.js-pay');
  for(let i = 0; i < nodes.length; i++){
    const n = nodes[i];
    if(n.__payBound) continue;
    n.__payBound = true;
    n.addEventListener('click', (e) => { if(e && e.preventDefault) e.preventDefault(); openPayModal(); });
  }
}

/* ============================================================
   15. 하단 고정바 · 상단 버튼 · 토스트
   ============================================================ */
function updateBottomBar(){
  const unlocked = isUnlocked();
  const info = $('bbInfo');
  if(!state.p){
    $('bbOrig').textContent = '정가 ' + won(PAYMENT_CONFIG.originalPrice);
    $('bbMain').textContent = won(PAYMENT_CONFIG.price);
    $('bbSub').textContent = PAYMENT_CONFIG.promoLabel;
    $('bbBtn').textContent = '내 연애사주 보기';
    $('bbBtn').classList.remove('gold');
    if(info) info.classList.remove('compact');
  } else if(!unlocked){
    $('bbOrig').textContent = '정가 ' + won(PAYMENT_CONFIG.originalPrice);
    $('bbMain').textContent = won(PAYMENT_CONFIG.price);
    $('bbSub').textContent = '1장 무료 열람 중 · ' + PAYMENT_CONFIG.promoLabel;
    $('bbBtn').textContent = '전체 5장 열기 · ' + won(PAYMENT_CONFIG.price);
    $('bbBtn').classList.remove('gold');
    if(info) info.classList.remove('compact');
  } else {
    const pv = state.unlock.mode === 'preview';
    $('bbOrig').textContent = pv ? '검수용 미리보기' : '복채 확인 완료';
    $('bbMain').textContent = '전체 5장 열람 중';
    $('bbSub').textContent = pv ? '미리보기 ON' : '복채 완료';
    $('bbBtn').textContent = '2장부터 이어보기';
    $('bbBtn').classList.add('gold');
    if(info) info.classList.add('compact');
  }
}
function updateTopBtn(){
  const b = $('topBtn');
  if(b) b.textContent = state.p ? '내 사주 수정' : '내 사주 보기';
}
function updatePreviewChip(){
  const chip = $('topPreviewChip');
  if(chip) chip.classList.toggle('on', !!(state.unlock && state.unlock.mode === 'preview'));
}
function toast(msg){
  const t = $('toast'); if(!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 2200);
}
function scrollToEl(el){
  if(!el) return;
  try{ if(el.scrollIntoView) el.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){}
}

/* ============================================================
   16. 폼 · 이벤트 · 초기화
   ============================================================ */
function readForm(){
  form.name = (($('fName') && $('fName').value) || '').trim();
  form.date = ($('fDate') && $('fDate').value) || '';
  form.time = ($('fTime') && $('fTime').value) || '12:00';
  form.noTime = !!($('fNoTime') && $('fNoTime').checked);
  const gEl = $('fGender') && $('fGender').querySelector('.on');
  form.gender = gEl ? gEl.dataset.v : (form.gender || 'F');
  const cEl = $('fCal') && $('fCal').querySelector('.on');
  form.cal = cEl ? cEl.dataset.v : (form.cal || 'solar');
  form.leap = !!($('fLeap') && $('fLeap').checked);
  const sEl = $('fStatus') && $('fStatus').querySelector('.on');
  form.status = sEl ? sEl.dataset.v : (form.status || 'solo');
}
function persistForm(){
  ss(LS.name, form.name); ss(LS.date, form.date); ss(LS.time, form.time);
  ss(LS.noTime, form.noTime ? '1' : '0'); ss(LS.gender, form.gender);
  ss(LS.cal, form.cal); ss(LS.leap, form.leap ? '1' : '0'); ss(LS.status, form.status);
}
function loadForm(){
  form.name = gs(LS.name, '');
  form.date = gs(LS.date, '');
  form.time = gs(LS.time, '12:00');
  form.noTime = gs(LS.noTime, '0') === '1';
  form.gender = gs(LS.gender, 'F');
  form.cal = gs(LS.cal, 'solar');
  form.leap = gs(LS.leap, '0') === '1';
  form.status = gs(LS.status, 'solo');
}
function applyFormToUI(){
  if($('fName')) $('fName').value = form.name;
  if($('fDate')) $('fDate').value = form.date;
  if($('fTime')){ $('fTime').value = form.time; $('fTime').disabled = form.noTime; }
  if($('fNoTime')) $('fNoTime').checked = form.noTime;
  if($('fLeap')) $('fLeap').checked = form.leap;
  if($('fLeapWrap')) $('fLeapWrap').classList.toggle('hide', form.cal !== 'lunar');
  segSet($('fCal'), form.cal); segSet($('fGender'), form.gender); segSet($('fStatus'), form.status);
}
function segSet(el, v){
  if(!el) return;
  el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function submitForm(scroll){
  readForm();
  if(!form.date){ toast('생년월일을 넣어줘'); try{ if($('fDate')) $('fDate').focus(); }catch(e){} return; }
  const res = computeReading(form);
  if(!res){ toast('그 날짜로는 계산할 수 없어요. 다시 확인해 주세요'); return; }
  persistForm();
  state.saju = res.saju; state.p = res.p; state.cal = res.cal;
  state.selMonth = res.cal.top[0] ? res.cal.top[0].k : 0;
  renderResult(scroll !== false);
  toast(isUnlocked() ? '연애사주를 다시 풀었어요' : '1장 무료 풀이가 열렸어요');
}
function loadUnlock(){
  state.unlock = null;
  try{
    const raw = gs(LS.unlock, '');
    if(raw){ const u = JSON.parse(raw); if(u && (u.mode === 'preview' || u.mode === 'paid')) state.unlock = u; }
  }catch(e){ state.unlock = null; }
}

function bindSeg(el, onPick){
  if(!el) return;
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    el.querySelectorAll('button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    if(onPick) onPick(b.dataset.v);
  }));
}

function boot(){
  loadForm();
  loadUnlock();
  applyFormToUI();

  /* 달력 토글 */
  bindSeg($('fCal'), (v) => { if($('fLeapWrap')) $('fLeapWrap').classList.toggle('hide', v !== 'lunar'); });
  bindSeg($('fGender'));
  bindSeg($('fStatus'));

  if($('fNoTime')) $('fNoTime').addEventListener('change', (e) => {
    if($('fTime')) $('fTime').disabled = e.target.checked;
  });

  if($('fSubmit')) $('fSubmit').addEventListener('click', () => submitForm(true));
  if($('sampleBtn')) $('sampleBtn').addEventListener('click', () => {
    form.name = '하린'; form.date = '1997-05-21'; form.time = '08:30'; form.noTime = false;
    form.gender = 'F'; form.cal = 'solar'; form.leap = false; form.status = 'solo';
    applyFormToUI();
    submitForm(true);
  });

  /* 랜딩 CTA */
  const toInput = () => {
    scrollToEl($('inputSec'));
    if($('formTitle')) $('formTitle').textContent = state.p ? '정보를 바꿀래?' : '네 정보를 알려줘.';
    if($('formSub')) $('formSub').textContent = state.p ? '바꾸고 싶은 항목만 고치고 다시 풀어줘.' : '생년월일과 태어난 시간이면 충분해. 1장부터 바로 풀어줄게.';
    try{ if($('fDate') && !form.date && $('fDate').focus) $('fDate').focus({ preventScroll:true }); }catch(e){}
  };
  if($('hookCta')) $('hookCta').addEventListener('click', toInput);
  if($('topBtn')) $('topBtn').addEventListener('click', toInput);
  if($('heroUnlockBtn')) $('heroUnlockBtn').addEventListener('click', () => {
    if(state.p){ openPayModal(); }
    else { toInput(); toast('먼저 생년월일을 넣으면 1장을 무료로 보여줄게'); }
  });

  /* 하단 고정바 */
  if($('bbBtn')) $('bbBtn').addEventListener('click', () => {
    if(!state.p){ toInput(); return; }
    if(!isUnlocked()){ openPayModal(); return; }
    scrollToEl($('ch2'));
  });

  /* 모달 */
  if($('payMask')) $('payMask').addEventListener('click', closePay);
  if($('payClose')) $('payClose').addEventListener('click', closePay);
  if($('topPreviewChip')) $('topPreviewChip').addEventListener('click', openPayModal);

  /* 스크롤 등장 효과 */
  if(typeof IntersectionObserver !== 'undefined'){
    try{
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin:'0px 0px -8% 0px' });
      document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    }catch(e){}
  }

  bindPayTriggers();
  updateBottomBar();
  updateTopBtn();
  updatePreviewChip();

  /* 저장된 생년월일이 있으면 조용히 다시 풀어둔다 */
  if(form.date){
    const res = computeReading(form);
    if(res){
      state.saju = res.saju; state.p = res.p; state.cal = res.cal;
      state.selMonth = res.cal.top[0] ? res.cal.top[0].k : 0;
      renderResult(false);
    }
  }
}

document.addEventListener('DOMContentLoaded', boot);
