/* ============================================================
   만세력 엔진 (engine.js)
   saju-2027(flady4/saju-2027)에서 검증된 만세력 계산부를 그대로 재사용합니다.
   음력 1901–2049 데이터 · 태양황경 기반 절기 · 사주 사주(四柱) 계산 · 십신 · 지지/천간 관계
   (개인정보 없음: 입력값은 브라우저에서만 계산)
   ============================================================ */
/* ============================================================
   천간 · 지지 · 오행
   ============================================================ */
const GAN=['갑','을','병','정','무','기','경','신','임','계'];
const GAN_H=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const ZHI=['자','축','인','묘','진','사','오','미','신','유','술','해'];
const ZHI_H=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const ANIMAL=['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
const GAN_EL=[0,0,1,1,2,2,3,3,4,4];          // 0목 1화 2토 3금 4수
const ZHI_EL=[4,2,0,0,2,1,1,2,3,3,2,4];
const EL=['목','화','토','금','수'];
const EL_H=['木','火','土','金','水'];
const EL_CLS=['mok','hwa','to','geum','su'];
const EL_HEX=['#4a7259','#ac3f2c','#a8813a','#71766f','#39587a'];
const EL_SHAPE=['나무','불','흙','쇠','물'];
const EL_LUCK=[
  {c:'청록·연두',n:'3 · 8',d:'동쪽',act:'아침에 창을 열고 바깥 공기를 들이는 것'},
  {c:'붉은색·주황',n:'2 · 7',d:'남쪽',act:'햇빛을 오래 쬐고 몸을 따뜻하게 하는 것'},
  {c:'노란색·베이지',n:'5 · 10',d:'중앙·가까운 땅',act:'식사를 정시에, 발을 땅에 두고 걷는 것'},
  {c:'흰색·은색',n:'4 · 9',d:'서쪽',act:'정리와 청소, 미뤄둔 서류를 끝내는 것'},
  {c:'검정·남색',n:'1 · 6',d:'북쪽',act:'물을 자주 마시고 늦은 밤 생각을 흘려보내는 것'}
];
const mod=(a,n)=>((a%n)+n)%n;
const saeng=e=>(e+1)%5;      // 목생화 화생토 토생금 금생수 수생목
const geuk=e=>(e+2)%5;       // 목극토 화극금 토극수 금극목 수극화

/* ============================================================
   음력 데이터 (1901–2049, 1년 = 4글자: 윤달 1 + 월길이 12/13비트 3)
   ============================================================ */
const LUN_LEAP="00500400206005002070050040020600500307006004002070050030800600400307005004080060040a006005003080050040020700500309005004002060050030b0060050020700500";
const LUN_MASK="1g22w54ei18r23f47q12i28p4lu1g25d12792173ob23x12i2952ax5ea2oi2lh5711ue0j94a51ck2p55ua2vm2li10n21j3p22561ck2w91ft4gj23710r21n1v12965ec2as28958z23946j10t23x48a2pe2p05s92mi59123a11y2452511ci2w52w52tm2hi23f47q12i28p4lu1g21et4ej2173or0j112j2952p52oi5d12lh57121i0ja4a51ck2p55ua2vm2li21i21j3p228q1ck2x51ft1ar46f10r21n47u0oa5ed2as28958z23910t21p23x4a215e2p15sa2mi23946l11y2454a21ci2w52w52tm2hi2hn1222512954lu1g22794ej2170x712312l2955ea2oi5r92lh2194310ja14l";
const LUN_BASE=[1901,2,19];   // 음력 1901-01-01
const B36="0123456789abcdefghijklmnopqrstuvwxyz";
function lunMonths(y){
  const i=y-1901;
  const lm=parseInt(LUN_LEAP[i],36);
  let bits=0;
  for(let k=0;k<3;k++) bits=bits*36+parseInt(LUN_MASK[i*3+k],36);
  const out=[];
  for(let m=1;m<=12;m++){ out.push([m,false]); if(m===lm) out.push([m,true]); }
  return {lm,bits,out};
}
function lunYearDays(y){
  const {out,bits}=lunMonths(y);
  let s=0; for(let j=0;j<out.length;j++) s+=((bits>>j)&1)?30:29;
  return s;
}
function baseDate(){ return new Date(LUN_BASE[0],LUN_BASE[1]-1,LUN_BASE[2]); }
function lunarToSolar(y,m,d,leap){
  if(y<1901||y>2049) return null;
  const {out,bits}=lunMonths(y);
  let idx=-1;
  for(let j=0;j<out.length;j++) if(out[j][0]===m&&out[j][1]===!!leap) idx=j;
  if(idx<0) return null;
  const len=((bits>>idx)&1)?30:29;
  if(d<1||d>len) return null;
  let off=0;
  for(let k=1901;k<y;k++) off+=lunYearDays(k);
  for(let j=0;j<idx;j++) off+=((bits>>j)&1)?30:29;
  const b=baseDate();
  return new Date(b.getFullYear(),b.getMonth(),b.getDate()+off+d-1);
}
function lunarMonthLen(y,m,leap){
  const {out,bits}=lunMonths(y);
  for(let j=0;j<out.length;j++) if(out[j][0]===m&&out[j][1]===!!leap) return ((bits>>j)&1)?30:29;
  return 0;
}
function solarToLunar(y,m,d){
  const t=new Date(y,m-1,d), b=baseDate();
  let days=Math.round((t-b)/86400000);
  if(days<0) return null;
  let ly=1901;
  while(ly<=2049&&days>=lunYearDays(ly)){ days-=lunYearDays(ly); ly++; }
  if(ly>2049) return null;
  const {out,bits}=lunMonths(ly);
  for(let j=0;j<out.length;j++){
    const L=((bits>>j)&1)?30:29;
    if(days<L) return {y:ly,m:out[j][0],d:days+1,leap:out[j][1]};
    days-=L;
  }
  return null;
}

/* ============================================================
   천문 : 태양황경 · 절기 · 사주 사주(四柱)
   ============================================================ */
const RAD=Math.PI/180;
function jdn(y,m,d){
  const a=Math.floor((14-m)/12), yy=y+4800-a, mm=m+12*a-3;
  return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;
}
function sunLong(jd){
  const T=(jd-2451545.0)/36525.0;
  const L0=280.46646+36000.76983*T+0.0003032*T*T;
  const M=(357.52911+35999.05029*T-0.0001537*T*T)*RAD;
  const C=(1.914602-0.004817*T-0.000014*T*T)*Math.sin(M)
        +(0.019993-0.000101*T)*Math.sin(2*M)
        +0.000289*Math.sin(3*M);
  const om=(125.04-1934.136*T)*RAD;
  return mod(L0+C-0.00569-0.00478*Math.sin(om),360);
}
// 분 단위 현지시각 → JD (KST = UTC+9 항상 적용)
function jdLocal(y,mo,d,mins){ return jdn(y,mo,d)-0.5+(mins-540)/1440; }
function difDeg(L,deg){ let x=mod(L-deg,360); return x>180?x-360:x; }
function findTerm(year,guessMonth,guessDay,deg){
  let a=jdLocal(year,guessMonth,guessDay,0)-4, b=a+9;
  const f=jd=>difDeg(sunLong(jd),deg);
  if(f(a)>0){ for(let i=0;i<24;i++){ a-=1; if(f(a)<0) break; } }
  for(let i=0;i<48;i++){ const m=(a+b)/2; if(f(m)<0) a=m; else b=m; }
  return (a+b)/2;
}
const TERM_GUESS=[[2,4],[3,6],[4,5],[5,6],[6,6],[7,7],[8,8],[9,8],[10,8],[11,7],[12,7],[1,6]];
const TERM_NAME=['입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설','소한'];
const jcCache={};
function ipchun(year){
  if(jcCache[year]===undefined) jcCache[year]=findTerm(year,2,4,315);
  return jcCache[year];
}
// 절입 날짜(현지) 반환
function termDateOf(k, sajuYear){
  const [gm,gd]=TERM_GUESS[k];
  const y=sajuYear+(k===11?1:0);
  const jd=findTerm(y,gm,gd,(315+30*k)%360);
  const z=jd+0.5+9/24, Z=Math.floor(z), F=z-Z;
  let A=Z; if(Z>=2299161){ const al=Math.floor((Z-1867216.25)/36524.25); A=Z+1+al-Math.floor(al/4); }
  const B=A+1524, C=Math.floor((B-122.1)/365.25), D=Math.floor(365.25*C), E=Math.floor((B-D)/30.6001);
  const dd=B-D-Math.floor(30.6001*E)+F;
  const mo=E<14?E-1:E-13, yy=mo>2?C-4716:C-4715;
  const day=Math.floor(dd), hh=(dd-day)*24;
  return {y:yy,m:mo,d:day,h:Math.floor(hh),min:Math.round((hh%1)*60)};
}

function calcSaju(y,m,d,mins,hasTime){
  const jd=jdLocal(y,m,d,mins);
  const sy = jd < ipchun(y) ? y-1 : y;                 // 입춘 기준 년주
  const ys=mod(sy-4,10), yb=mod(sy-4,12);
  const L=sunLong(jd);
  const k=mod(Math.floor(mod(L-315,360)/30),12);       // 0=인월
  const ms=(ys%5)*2+2+k, mStem=mod(ms,10), mBranch=(2+k)%12;
  const di=mod(jdn(y,m,d)+49,60), dStem=di%10, dBranch=di%12;
  let hStem=null,hBranch=null;
  if(hasTime){ hBranch=Math.floor(mod(Math.floor(mins/60)+1,24)/2); hStem=mod((dStem%5)*2+hBranch,10); }
  const pillars=[
    {label:'년',stem:ys,branch:yb,hanja:true},
    {label:'월',stem:mStem,branch:mBranch},
    {label:'일',stem:dStem,branch:dBranch},
    hasTime?{label:'시',stem:hStem,branch:hBranch}:{label:'시',unknown:true}
  ];
  const counts=[0,0,0,0,0];
  pillars.forEach(p=>{ if(!p.unknown){ counts[GAN_EL[p.stem]]++; counts[ZHI_EL[p.branch]]++; } });
  return {sy,ys,yb,mStem,mBranch,dStem,dBranch,hStem,hBranch,hasTime,pillars,counts,
          mKey:k,animal:ANIMAL[yb],jd,
          gz:(g,b)=>GAN[g]+ZHI[b]};
}
const gz=(gs,gb)=>GAN[gs]+ZHI[gb];
const gzH=(gs,gb)=>GAN_H[gs]+ZHI_H[gb];

/* 십신 */
function tenGod(dayS,otherS){
  const a=GAN_EL[dayS], b=GAN_EL[otherS];
  const same=(dayS%2)===(otherS%2);
  if(a===b) return same?'비견':'겁재';
  if(saeng(a)===b) return same?'식신':'상관';
  if(geuk(a)===b) return same?'편재':'정재';
  if(geuk(b)===a) return same?'편관':'정관';
  return same?'편인':'정인';
}

/* ============================================================
   관계 · 궁합
   ============================================================ */
const YUKHAP=[[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
const CHUNG=[[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];
const SAMHAP=[[8,0,4],[11,3,7],[2,6,10],[5,9,1]];
const HYUNG=[[2,5,8],[1,10,7],[0,3]];
const PA=[[0,9],[1,4],[2,11],[3,6],[5,8],[7,10]];
const HAE=[[0,7],[1,6],[2,5],[3,4],[8,11],[9,10]];
const GAN_HAP=[[0,5],[1,6],[2,7],[3,8],[4,9]];
const GAN_CHUNG=[[0,6],[1,7],[2,8],[3,9]];
const inPairs=(arr,a,b,allowSame)=>arr.some(g=>g.indexOf(a)>=0&&g.indexOf(b)>=0)&&(allowSame||a!==b);

function jiRel(a,b){
  if(inPairs(YUKHAP,a,b))  return {t:'육합',s:30,m:'끌림',d:'태어난 자리끼리 서로를 정확히 붙잡는 사이'};
  if(inPairs(SAMHAP,a,b))  return {t:'삼합',s:26,m:'합',d:'같은 방향으로 흐르는 기운이 만난 사이'};
  if(a===b)                return {t:'동일',s:18,m:'닮음',d:'같은 결이라 편하지만 변화는 적은 사이'};
  if(inPairs(CHUNG,a,b))   return {t:'충',s:4,m:'부딪힘',d:'정면으로 부딪히지만 그만큼 자극이 큰 사이'};
  if(inPairs(HYUNG,a,b,true))   return {t:'형',s:9,m:'긴장',d:'서로를 다듬다가 날이 서기 쉬운 사이'};
  if(inPairs(PA,a,b))      return {t:'파',s:8,m:'엇갈림',d:'작은 어긋남이 쌓이기 쉬운 사이'};
  if(inPairs(HAE,a,b))     return {t:'해',s:11,m:'오해',d:'말이 잘못 옮겨지기 쉬운 사이'};
  return {t:'무난',s:15,m:'평온',d:'부딪힘 없이 무난하게 흐르는 사이'};
}
function ganRel(a,b){
  if(inPairs(GAN_HAP,a,b))            return {t:'천간합',s:30,m:'끌림',d:'처음부터 서로에게 끌리는 합'};
  if(inPairs(GAN_CHUNG,a,b))          return {t:'천간충',s:8,m:'부딪힘',d:'말과 방식이 정반대인 충'};
  const ea=GAN_EL[a], eb=GAN_EL[b];
  if(ea===eb)                          return {t:'비화',s:17,m:'닮음',d:'같은 오행으로 결이 비슷한 사이'};
  if(saeng(ea)===eb||saeng(eb)===ea)   return {t:'상생',s:26,m:'합',d:'한쪽이 다른 쪽을 살려주는 상생'};
  return {t:'상극',s:9,m:'긴장',d:'서로를 누르는 상극, 노력이 필요한 사이'};
}
function calcMatch(me,them){
  const g=ganRel(me.dStem,them.dStem);
  const j=jiRel(me.dBranch,them.dBranch);
  const yb=jiRel(me.yb,them.yb);
  // 오행 보완
  let el=12, filled=[], over=[];
  for(let e=0;e<5;e++){
    if(me.counts[e]===0&&them.counts[e]>=2){ el+=9; filled.push(e); }
    else if(me.counts[e]===0&&them.counts[e]===1){ el+=5; filled.push(e); }
    if(them.counts[e]>=5){ el-=4; over.push(e); }
    if(me.counts[e]>=5){ el-=3; }
  }
  el=Math.max(0,Math.min(30,el));
  const yy=(me.dStem%2)===(them.dStem%2)?6:10;
  const raw=g.s+j.s+el+yb.s+yy;
  let score=Math.round(raw/110*100);
  score=Math.max(38,Math.min(97,score));
  let grade,sub;
  if(score>=88){grade='천생연분';sub='태어난 자리부터 서로를 향해 있는 조합';}
  else if(score>=78){grade='찰떡궁합';sub='부딪혀도 결국 같은 방향으로 가는 조합';}
  else if(score>=68){grade='잘 맞는 사이';sub='노력한 만큼 정확히 돌아오는 조합';}
  else if(score>=58){grade='노력이 필요한 사이';sub='다름을 이해하면 오래 가는 조합';}
  else {grade='서로 다른 세계';sub='끌림은 크지만 맞춰가는 과정이 필요한 조합';}
  return {score,grade,sub,gan:g,ji:j,yb,el,filled,over,yy,
          pull:Math.round((g.s/30)*100), talk:Math.round(((j.s+el)/60)*100),
          rhythm:Math.round(((yb.s+yy)/20)*100)};
}

/* ============================================================
   커플 궁합 (두 사람 정밀 계산)
   - ganRel / jiRel 은 같은 글자끼리(a === b)를 합(천간합·육합·삼합)으로 보지 않고
     비화 / 동일로 정확히 계산한다.
   - 중심 기운(일간) · 애정 자리(일지) · 띠(년지) · 생활 리듬(월지) + 오행 보완 + 음양
   ============================================================ */
function coupleEnergyTemp(s){
  const W = [1, 2, 0, -1, -2];      // 목 +1 · 화 +2 · 토 0 · 금 -1 · 수 -2
  let sum = 0, cnt = 0;
  for(let e = 0; e < 5; e++){ sum += s.counts[e] * W[e]; cnt += s.counts[e]; }
  const mean = cnt ? sum / cnt : 0;
  let t = Math.round(55 + mean * 16);
  t += [3, 6, 0, -3, -6][GAN_EL[s.dStem]];   // 일간 기운 보정
  return Math.max(10, Math.min(95, t));
}
function coupleElementScore(me, them){
  let el = 5;
  for(let e = 0; e < 5; e++){
    if(me.counts[e] === 0 && them.counts[e] >= 2) el += 3;
    else if(me.counts[e] === 0 && them.counts[e] === 1) el += 1;
    if(them.counts[e] === 0 && me.counts[e] >= 2) el += 3;
    else if(them.counts[e] === 0 && me.counts[e] === 1) el += 1;
  }
  for(let e = 0; e < 5; e++){
    if(me.counts[e] >= 5 && them.counts[e] >= 2) el -= 2;
    if(them.counts[e] >= 5 && me.counts[e] >= 2) el -= 2;
  }
  return Math.max(0, Math.min(14, el));
}
function calcCoupleCompat(me, them){
  const stem = ganRel(me.dStem, them.dStem);       // 중심 기운 — 끌림·표현
  const day = jiRel(me.dBranch, them.dBranch);     // 애정 자리 — 친밀·속도
  const year = jiRel(me.yb, them.yb);              // 띠 — 바탕 인연
  const month = jiRel(me.mBranch, them.mBranch);   // 생활 자리 — 리듬
  const el = coupleElementScore(me, them);
  const parity = (me.dStem % 2) === (them.dStem % 2) ? 4 : 6;
  // 네 갈래 관계(중심 기운·애정 자리·띠·생활 자리) + 오행 보완 + 음양 → 100점 만점 환산
  const rawScore = stem.s / 30 * 28 + day.s / 30 * 28 + year.s / 30 * 14 + month.s / 30 * 10 + el + parity;
  let score = Math.round(20 + rawScore * 0.78);
  score = Math.max(35, Math.min(97, score));
  let grade, sub;
  if(score >= 88){ grade = '천생연분'; sub = '태어난 자리부터 서로를 향해 있는 조합'; }
  else if(score >= 78){ grade = '찰떡궁합'; sub = '부딪혀도 결국 같은 방향으로 가는 조합'; }
  else if(score >= 68){ grade = '잘 맞는 사이'; sub = '노력한 만큼 정확히 돌아오는 조합'; }
  else if(score >= 58){ grade = '노력이 필요한 사이'; sub = '다름을 이해하면 오래 가는 조합'; }
  else { grade = '서로 다른 세계'; sub = '끌림은 크지만 맞춰가는 과정이 필요한 조합'; }
  const myTemp = coupleEnergyTemp(me), theirTemp = coupleEnergyTemp(them);
  const gap = Math.abs(myTemp - theirTemp);
  const pull = Math.max(20, Math.min(99, Math.round((stem.s + day.s + year.s) / 90 * 100)));
  const talk = Math.max(20, Math.min(99, Math.round((stem.s * 0.5 + month.s * 0.5 + el) / 44 * 100)));
  const rhythm = Math.max(20, Math.min(99, Math.round((day.s + month.s * 0.5 + parity * 3) / 63 * 100)));
  return { score, grade, sub, stem, day, year, month, el, parity,
           myTemp, theirTemp, gap, pull, talk, rhythm };
}
function buildCoupleCalendar(me, them){
  const YS27 = mod(2027 - 4, 10);
  const W = { 육합:20, 삼합:16, 동일:6, 무난:3, 해:-6, 형:-9, 파:-8, 충:-11 };
  const rows = [];
  for(let k = 0; k < 12; k++){
    const ms = mod((YS27 % 5) * 2 + 2 + k, 10);
    const mb = (2 + k) % 12;
    const label = (k + 1) % 12 + 1;
    const td = termDateOf(k, 2027);
    const rMe = jiRel(me.dBranch, mb), rThem = jiRel(them.dBranch, mb);
    const hapMe = inPairs(GAN_HAP, me.dStem, ms), hapThem = inPairs(GAN_HAP, them.dStem, ms);
    const isDohwa = [6, 3, 9, 0].indexOf(mb) >= 0;
    let sc = 55 + (W[rMe.t] || 0) * 0.45 + (W[rThem.t] || 0) * 0.45;
    if(hapMe) sc += 4;
    if(hapThem) sc += 4;
    if(hapMe && hapThem) sc += 4;
    if(rMe.t === '육합' && rThem.t === '육합') sc += 5;
    if(isDohwa) sc += 3;
    if(rMe.t === '충' && rThem.t === '충') sc -= 4;
    rows.push({
      k, label, ms, mb, td, tg: tenGod(me.dStem, ms), tgThem: tenGod(them.dStem, ms),
      rMe, rThem, hapMe, hapThem, isDohwa,
      sc: Math.max(28, Math.min(97, Math.round(sc)))
    });
  }
  const byHigh = rows.slice().sort((a, b) => b.sc - a.sc || a.k - b.k);
  const sweet = byHigh.slice(0, 3);
  const sweetSet = {};
  sweet.forEach(x => { sweetSet[x.k] = true; });
  const warn = rows.slice().sort((a, b) => a.sc - b.sc || a.k - b.k).filter(x => !sweetSet[x.k]).slice(0, 2);
  const avg = Math.round(rows.reduce((a, x) => a + x.sc, 0) / 12);
  return { rows, sweet, warn, avg };
}
