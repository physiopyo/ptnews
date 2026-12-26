// PT뉴스 메인(레일) 레이아웃 빌더 — _news/*.json + guide/*.sections.json → 웹/board/index.html
const fs = require('fs');

function J(f, d) { try { return JSON.parse(fs.readFileSync('_news/' + f, 'utf8')); } catch (e) { return d; } }
function J2(p, d) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return d; } }
const GMAN = J2('../guide/img/_manifest.json', {});
function gimg(slug) { return (GMAN[slug] || []).map(function (p) { return 'guide/' + p; }); }
function gpdf(slug) { return 'guide/img/' + slug + '.pdf'; }

const ko = J('ko.json', []);
const press = J('press.json', []);
const insure = J('insure.json', []);
const psych = J('psych.json', []);
const pharm = J('pharm.json', []);
const CO = J('coaction.json', {});
const buzz = J('buzz.json', {});
const recoveredBuzz = J('buzz_recovered.json', {});
const BUZZ_CONFIG = JSON.parse(fs.readFileSync(__dirname + '/_news/buzz_keywords.json', 'utf8'));
const BUZZ_SUBJECTS = BUZZ_CONFIG.subjects.map(s => ({ id: s.id, label: s.label, keywords: s.keywords.map(k => k.keyword) }));
// evidence 값이 있는 기관에는 meta.evidenceLabels 문구가 붙는다. 운영이 확인되면 그 기관의 evidence를 지운다.
const LABOR = J2(__dirname + '/labor-counseling.json', { meta: {}, providers: [], rejectedCorrections: [] });
const LABOR_WEBSITES = J2(__dirname + '/labor-websites.json', { checkedAt: '', websites: {} });
const KOREA_MAP = J2(__dirname + '/korea-map-paths.json', { viewBox: '0 0 420 560', regions: [] });

const NOW = Date.now();
function relTime(dt) {
  if (!dt) return '';
  const t = new Date(dt).getTime(); if (isNaN(t)) return '';
  let s = (NOW - t) / 1000; if (s < 0) s = 0;
  const h = s / 3600, d = h / 24;
  if (h < 1) return Math.max(1, Math.floor(s / 60)) + '분 전';
  if (h < 24) return Math.floor(h) + '시간 전';
  if (d < 2) return '어제';
  if (d < 8) return Math.floor(d) + '일 전';
  return '';
}
function dday(iso) { const ms = new Date(iso + 'T23:59:59+09:00').getTime() - NOW; return Math.max(0, Math.ceil(ms / 86400000)); }
const nf = n => Number(n || 0).toLocaleString('en-US');

function art(o, ch, outlet, author) {
  return { ...o, title: o.title || '', outlet: outlet || o.outlet || o.chip || '', author: author || o.author || '', date: o.disp || o.date || '', ago: relTime(o.dt), img: o.img || '', url: o.url || '#', summary: (o.summary || o.desc || ''), ch: ch, channels: [...new Set([ch].concat(o.topics || []))], tags: o.tags || (ch === 'ins' ? ['보험사'] : []), pin: !!o.pin, dt: o.dt || '' };
}
const _articlesRaw = [].concat(
  ko.map(o => art(o, 'ko', '서울일보', '고영준')),
  press.map(o => art(o, 'press', o.chip, '')),
  insure.map(o => art(o, 'ins', o.chip, '')),
  psych.map(o => art(o, 'psych', o.chip, '')),
  pharm.map(o => art(o, 'pharm', o.chip, ''))
);
// Keep publisher and article queries; duplicate URLs retain every channel membership.
function _dkey(a) {
  try {
    const u = new URL(a.url);
    u.hash = '';
    u.hostname = u.hostname.replace(/^www\./, '');
    for (const k of [...u.searchParams.keys()]) {
      if (/^utm_/i.test(k) || /^(fbclid|gclid)$/i.test(k)) u.searchParams.delete(k);
    }
    u.searchParams.sort();
    return u.href;
  } catch (_) { return null; }
}
const _dseen = new Map();
const articles = _articlesRaw.filter(function (a) {
  const k = _dkey(a);
  if (k && _dseen.has(k)) {
    const first = _dseen.get(k);
    first.channels = [...new Set(first.channels.concat(a.channels))];
    return false;
  }
  if (k) _dseen.set(k, a);
  return true;
}).sort((a, b) => String(b.dt).localeCompare(String(a.dt)))
// Same headline from several outlets (syndication): show only the latest one, keeping every tab it belongs to.
// Ko photo series share titles on purpose and are exempt. Source datasets keep every outlet.
  .filter((function () {
    const seen = new Map();
    const tkn = t => String(t || '').replace(/[^0-9A-Za-z가-힣]/g, '');
    return function (a) {
      if ((a.channels || []).indexOf('ko') >= 0) return true;
      const t = tkn(a.title);
      if (!t) return true;
      if (seen.has(t)) {
        const first = seen.get(t);
        first.channels = [...new Set(first.channels.concat(a.channels))];
        return false;
      }
      seen.set(t, a);
      return true;
    };
  })());

const petitions = [
  { dl: '7.17(금) 마감', deadline: '2026.7.17', dday: dday('2026-07-17'), count: CO.petition ? nf(CO.petition) : '3,165', pct: (CO.petitionPct != null ? CO.petitionPct : 6), title: '도수치료 관리급여화 고시 및 체외충격파 횟수 제한 정책 철회·시행유예 촉구', desc: '국민의 치료 선택권과 물리치료사의 생존권을 위협하는 관리급여 고시의 철회 및 충분한 사회적 논의를 요구합니다.', url: 'https://petitions.assembly.go.kr/proceed/onGoingAll/527DFB9D4A5222D7E064ECE7A7064E8B' },
  { dl: '7.20(월) 마감', deadline: '2026.7.20', dday: dday('2026-07-20'), count: CO.petition2 ? nf(CO.petition2) : '1,202', pct: (CO.petition2Pct != null ? CO.petition2Pct : 2), title: '안면마비 재활 분야 관리급여 기준 철회 및 산정 특례 적용 요청', desc: '획일적 기준으로 재활 치료가 필요한 환자가 배제되지 않도록, 안면마비 등 특수 재활 영역의 별도 산정을 요청합니다.', url: 'https://petitions.assembly.go.kr/proceed/onGoingAll/52523590A2A26BDEE064B49691C6967B' },
  { dl: '8.9(일) 마감', deadline: '2026.8.9', dday: dday('2026-08-09'), count: CO.petition3 ? nf(CO.petition3) : '1,019', pct: (CO.petition3Pct != null ? CO.petition3Pct : 2), title: '도수치료·체외충격파 관리급여 제도 개선 및 기존 실손보험 가입자 권리 보호에 관한 청원', desc: '의학적 필요성이 인정되는 치료의 예외 적용과 기존 실손보험 가입자의 계약상 권리 보호를 요청합니다.', url: 'https://petitions.assembly.go.kr/proceed/onGoingAll/54AE53B119FF0C5DE064ECE7A7064E8B' },
];

const stmts = [
  { date: '6.15', topic: '관리급여', org: '대한림프도수치료학회 (KALMT)', badge: '최초', pages: ['img/stmt/lymph.webp'] },
  { date: '6.16', topic: '관리급여', org: '대한골반건강물리치료학회', badge: '', pages: ['img/stmt/gb1.webp', 'img/stmt/gb2.webp', 'img/stmt/gb3.webp', 'img/stmt/gb4.webp', 'img/stmt/gb5.webp', 'img/stmt/gb6.webp'] },
  { date: '6.16', topic: '관리급여', org: '대한소아통합수기물리치료학회 (KPIMT)', badge: '', pages: ['img/stmt/kpimt1.webp', 'img/stmt/kpimt2.webp', 'img/stmt/kpimt3.webp'] },
  { date: '6.16', topic: '관리급여', org: '대한물리치료사협회 경근분과학회', badge: '', pages: ['img/stmt/gyeong.webp'] },
  { date: '6.17', topic: '관리급여', org: '대한정형도수물리치료학회 부산지부', badge: '', pages: ['img/stmt/busan.webp'] },
  { date: '6.17', topic: '관리급여', org: '대한기능도수물리치료학회 (FMT)', badge: '', pages: ['img/stmt/fmt1.webp', 'img/stmt/fmt2.webp', 'img/stmt/fmt3.webp'] },
  { date: '6.19', topic: '관리급여', org: '대한정형도수물리치료학회 광주지부', badge: '', pages: ['img/stmt/gwangju.webp'] },
  { date: '6.20', topic: '관리급여', org: '대한정형도수물리치료학회 충남지부', badge: '', pages: ['img/stmt/chungnam.webp'] },
  { date: '6.22', topic: '관리급여', org: '대한근골격발란스테이핑물리치료학회 서울시회', badge: '', pages: ['img/stmt/balance1.webp', 'img/stmt/balance2.webp'] },
  { date: '6.23', topic: '관리급여', org: '대한연부조직도수물리치료학회 (KAS)', badge: '', pages: ['img/stmt/yeonbu1.webp', 'img/stmt/yeonbu2.webp'] },
  { date: '6.23', topic: '관리급여', org: 'APPI (Team APPI)', badge: '', pages: ['img/stmt/appi1.jpg', 'img/stmt/appi2.jpg', 'img/stmt/appi3.jpg', 'img/stmt/appi4.jpg'] },
  { date: '6.23', topic: '관리급여', org: '대한칼텐보른-에브엔스 정형도수물리치료학회 (KEOMT)', badge: '', pages: ['img/stmt/keomt1.png', 'img/stmt/keomt2.png'] },
  { date: '6.23', topic: '관리급여', org: '대한근골격 ESWT 물리치료연구회', badge: '', pages: ['img/stmt/eswt1.webp', 'img/stmt/eswt2.webp'] },
  { date: '6.23', topic: '관리급여', org: '대한자세운동과학회', badge: '', pages: ['img/stmt/jase1.webp', 'img/stmt/jase2.webp', 'img/stmt/jase3.webp'] },
  { date: '6.27', topic: '관리급여', org: '37대 전국물리치료(학)과 학생학술연구회', badge: '전국학생회', pages: ['img/stuhak1.webp', 'img/stuhak2b.webp'] },
  { date: '12.7', topic: '의료기사법', org: '대한물리치료사협회 중앙대의원 의장단', title: '「의료기사 등에 관한 법률」 일부개정법률안 국회 법안심사제1소위원회 통과에 대한 대한물리치료사협회의 공식 입장 및 향후 대응을 촉구한다.', badge: '', pages: ['img/stmt/law01_1.webp', 'img/stmt/law01_2.webp'] },
  { date: '12.9', topic: '의료기사법', org: '대한물리치료사협회 중앙회 감사단', title: '회원 권익 직결 법안 개정의 협의과정과 진행상황을 조속히 공개하라', badge: '', pages: ['img/stmt/law02_1.webp', 'img/stmt/law02_2.webp'] },
  { date: '12.10', topic: '의료기사법', org: '대한물리치료사협회 회장', title: '대한물리치료사협회장 입장문', badge: '', pages: ['img/stmt/law03_1.webp', 'img/stmt/law03_2.webp'] },
  { date: '12.10', topic: '의료기사법', org: '산업물리치료사협의회', title: '의료기사법 개정 추진에 대한 산업물리치료사협의회 지지 입장문', badge: '', pages: ['img/stmt/law04_1.webp', 'img/stmt/law04_2.webp'] },
  { date: '12.10', topic: '의료기사법', org: '대한의료기사단체총연합회', title: '통합돌봄을 위한 의료기사법 개정을 촉구합니다', badge: '', pages: ['img/stmt/law05_1.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료사협회 중앙대의원 의장단', title: '협회장 입장문에 대한 중앙대의원 의장단 입장', badge: '', pages: ['img/stmt/law06_1.webp', 'img/stmt/law06_2.webp', 'img/stmt/law06_3.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한산전산후 및 성기능물리치료학회 (KPSPT)', title: '대한산전산후 및 성기능물리치료학회(KPSPT) 지지 입장', badge: '', pages: ['img/stmt/law07_1.webp'] },
  { date: '12.11', topic: '의료기사법', org: '펠빅헬스코리아 (Pelvic Health Korea)', title: '펠빅헬스코리아(Pelvic Health Korea) 지지 입장', badge: '', pages: ['img/stmt/law08_1.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료사협회 서울특별시회', title: '「의료기사 등에 관한 법률」 일부개정법률안 독소조항 시정 촉구 성명서', badge: '', pages: ['img/stmt/law09_1.webp', 'img/stmt/law09_2.webp', 'img/stmt/law09_3.webp', 'img/stmt/law09_4.webp', 'img/stmt/law09_5.webp', 'img/stmt/law09_6.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료사협회 감사단', title: '협회장 입장문에 대한 감사단 입장문', badge: '', pages: ['img/stmt/law10_1.webp', 'img/stmt/law10_2.webp', 'img/stmt/law10_3.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료과학회', title: '「의료기사 등에 관한 법률」 개정 추진에 대한 대한물리치료과학회의 지지 입장문', badge: '', pages: ['img/stmt/law11_1.webp', 'img/stmt/law11_2.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료사협회 산하 종별학회장단', title: '「의료기사 등에 관한 법률」 일부개정법률안의 조속한 국회 통과를 촉구하며', badge: '', pages: ['img/stmt/law12_1.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한림프도수치료학회 (KLMT)', title: '국민의 건강권과 림프부종 환자의 재활받을 권리, 물리치료사의 전문성을 훼손할 우려가 있는 의료기사법 개정안의 철회를 촉구한다!', badge: '', pages: ['img/stmt/law13_1.webp', 'img/stmt/law13_2.webp', 'img/stmt/law13_3.webp'] },
  { date: '12.11', topic: '의료기사법', org: '피티앤유 학회 (PT&U)', title: '의기법을 둘러싼 물리치료계의 분열을 멈추고, 회원들을 위한 책임과 소통의 자리로 돌아가라', badge: '', pages: ['img/stmt/law14_1.webp', 'img/stmt/law14_2.webp', 'img/stmt/law14_3.webp'] },
  { date: '12.11', topic: '의료기사법', org: '대한물리치료사협회 14개 지부회장 일동', title: '「의료기사 등에 관한 법률」 개정안에 대한 지지와 14개 지부회장 입장문', badge: '', pages: ['img/stmt/law15_1.webp', 'img/stmt/law15_2.webp'] },
  { date: '12.17', topic: '의료기사법', org: '대한물리치료사협회 회장', title: '감사단 입장문에 대한 협회장 입장문', badge: '', pages: ['img/stmt/law16_1.webp'] },
  { date: '12.17', topic: '의료기사법', org: '대한물리치료사협회 회장', title: '중앙대의원의장단 2차 입장문에 대한 협회장 입장문', badge: '', pages: ['img/stmt/law17_1.webp', 'img/stmt/law17_2.webp', 'img/stmt/law17_3.webp'] },
  { date: '12.18', topic: '의료기사법', org: '대한물리치료사협회 회장', title: '의료기사법 개정안 주요 성과 회원 안내 문자', badge: '', pages: ['img/stmt/law18_1.webp'] },
  { date: '12.18', topic: '의료기사법', org: '전국임상물리치료사연대', title: '\'사적 모임\' 깎아내릴 시간에, 네 가지 현장 질문부터 답하십시오', badge: '', pages: ['img/stmt/law19_1.webp', 'img/stmt/law19_2.webp', 'img/stmt/law19_3.webp', 'img/stmt/law19_4.webp', 'img/stmt/law19_5.webp'] },
];

const docs = [
  { title: '자동차보험 심사지침 개정 공고 (교통사고 환자 도수치료 적용기준 삭제)', org: '건강보험심사평가원 공고 제2026-285호 (대한병원협회 게시) · 2026.12.23', url: 'https://www.kha.or.kr/kha_home/notice_list.do?mode=view&articleNo=47922' },
  { title: '도수치료 급여기준 개정안 행정예고 3종 (수술·골절·소아사경 인정횟수 확대, 질의응답 개정사항 포함)', org: "보건복지부 공고 제2026-1004~1006호 · 2026.12.16 · 국민생각함에서 '내용: 도수치료'로 검색", url: 'https://www.epeople.go.kr/nep/thk/elecPbl/elecPblntcList.npaid' },
  { title: '도수치료 급여기준·상대가치점수 개정안 의결, 2027년 1월 시행 예정 (제21차 건정심)', org: '보건복지부 보도자료 · 2026.11.27', url: 'https://www.mohw.go.kr/board.es?mid=a10503000000&bid=0027&act=view&list_no=1492696' },
  { title: '체외충격파 실손보험 분쟁조정기준 적용 사례 안내 (평균 주 1회 인정, 좌우 발생·치료시기 다르면 각각 6회, 상해도 보장 · 첨부 PDF 4쪽)', org: '금융감독원 보도자료 · 2026.9.14 · 보험권 소비자보호·보상담당 부서장 간담회', url: 'https://www.fss.or.kr/fss/bbs/B0000188/view.do?nttId=228414&menuNo=200218' },
  { title: '도수치료 관리급여, 국민 궁금증에 대해 설명드립니다', org: '보건복지부 보도참고자료 · 2026.7.7', url: 'https://www.mohw.go.kr/board.es?mid=a10503000000&bid=0027&act=view&list_no=1491179' },
  { title: '도수치료 관리급여 7월 1일 시행 (도수치료 급여기준 Q&A PDF 첨부)', org: '보건복지부 보도자료 · 2026.7.1', url: 'https://www.mohw.go.kr/board.es?mid=a10503000000&bid=0027&act=view&list_no=1491109' },
  { title: '체외충격파 치료 관련 실손보험금 분쟁해결기준 (비급여 진료 설명서·동의서 양식 포함)', org: '금융감독원 분쟁해결기준 · 2026.6.30 · 9월 14일 적용 사례 안내로 보완', url: 'https://www.fss.or.kr/fss/job/fncCnflPrcdnt/view.do?prcdntSlno=20&menuNo=201194&pageIndex=1' },
  { title: '체외충격파 치료 실손보험 분쟁조정기준 마련', org: '금융감독원 보도자료 · 2026.6.24 · 9월 14일 적용 사례 안내로 보완', url: 'https://www.fss.or.kr/fss/bbs/B0000188/view.do?nttId=218809&menuNo=200218' },
  { title: '「건강보험 행위 급여·비급여 목록표 및 급여 상대가치점수」 일부개정 (확정고시)', org: '보건복지부 고시 · 2026.6.29', url: 'https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1491036&tag=&nPage=1' },
  { title: '「선별급여 지정 및 실시 등에 관한 기준」 일부개정고시 (확정)', org: '보건복지부 고시 · 2026.6.29', url: 'https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1491037&tag=&nPage=1' },
  { title: '「요양급여의 적용기준 및 방법에 관한 세부사항」 일부개정고시 (확정)', org: '보건복지부 고시 · 2026.6.29', url: 'https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1491038&tag=&nPage=1' },
  { title: '「요양급여비용 청구방법·심사청구서·명세서 서식 및 작성요령」 일부개정고시 (확정)', org: '보건복지부 고시 · 2026.6.29', url: 'https://www.mohw.go.kr/board.es?mid=a10409020000&bid=0026&act=view&list_no=1491039&tag=&nPage=1' },
  { title: '도수치료 관리급여 기준 질의응답 (수정본)', org: '건강보험심사평가원 · 2026.6.29', url: 'https://www.hira.or.kr' },
  { title: '도수치료 관리시스템 API 개발가이드', org: '심평원 요양기관 업무포털(ef.hira) · 2026.6.24', url: 'https://ef.hira.or.kr/efweb/index.do?sso=ok' },
  { title: '체외충격파 의료기관 자율 가이드라인 (부위당 6회·연 12회)', org: '보건복지부 보도자료 · 2026.6.17', url: 'https://www.mohw.go.kr/board.es?act=view&bid=0027&list_no=1490900&mid=a10503010100' },
  { title: '도수치료 관리시스템 개발 설명회 자료·질의응답·사용자 매뉴얼', org: '건강보험심사평가원 공지 · 2026.6.8', url: 'https://www.hira.or.kr/bbsDummy.do?pgmid=HIRAA020002000100&brdScnBltNo=4&brdBltNo=12102' },
  { title: '도수치료 관리급여 전환 위한 3종 고시 개정안 행정예고 (고시 원문·질의응답 PDF)', org: '보건복지부 보도자료 · 2026.6.19', url: 'https://www.mohw.go.kr/board.es?act=view&bid=0027&list_no=1490937&mid=a10503010100' },
  { title: '도수치료 회당 4만원대 수가 적용, 주2회·연간 최대 24회 제한 (제10차 건정심 의결)', org: '보건복지부 보도자료 · 2026.6.4', url: 'https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1490729' },
  { title: '도수치료 등 관리급여 적용 항목 선정 (비급여관리정책협의체)', org: '보건복지부 보도자료 · 2025.12.9', url: 'https://www.mohw.go.kr/board.es?mid=a10503000000&bid=0027&list_no=1488167&act=view' },
  { title: '자동차보험진료수가에 관한 기준 (자보 도수치료 단가·인정기준 원문)', org: '국토교통부 고시 제2025-369호 · 국가법령정보센터 · 2025.6.30', url: 'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000261136' },
  { title: '(의료기관 안내용) 도수치료 산재보험 업무처리 방법 안내', org: '근로복지공단 고용·산재보험 토탈서비스 공지 · 2026.6.29', url: 'https://total.comwel.or.kr/' }
];

const notices = [
  { badge: '촛불 집회', color: '#D8483A', date: '7.19', title: '청와대 앞 촛불집회', link: 'https://pt-vote.web.app/', linkLabel: '집회 참석 신청 →', body: `일시 : 2026년 7월 19일(일) 오후 7시 ~ 오후 10시
장소 : 청와대 인근 (네비 주소 : 청운효자동 주민센터·청운파출소 입력)
준비물 : LED 전자촛불, 직접 제작한 피켓(원하시는 분), 앉을 방석(작은 의자), 우산·우비, 생수
주의사항 : 과격한 행동과 고함 금지, 질서관리인의 안내에 따라주세요.
안내 : 잠깐 들렀다 가셔도 됩니다(부분 참석 환영). 모자·마스크 착용 자유. 혼자 오기 어색하면 동료 한 분과 함께 오세요.` },
  { badge: '상시', color: '#2E7D5A', date: '상시', always: true, title: '전국임상물리치료사연대\n단체 가입·연판장 참여', link: 'https://pt-vote.web.app/', linkLabel: '단체 가입·연판장 참여 →', body: `단체 가입 : 전국임상물리치료사연대 가입 신청을 상시 접수합니다.
연판장 참여 : 도수치료 관리급여 정책 대응 연판장 서명에 상시 참여할 수 있습니다.
아래 버튼에서 단체 가입과 연판장 작성에 함께해 주세요.` },
  { badge: '국회 청원', color: '#3A6EA5', date: '7.2', title: '국회 국민동의청원 「중증장애인 등 환자 치료권 보장 위한 도수치료 관리급여 정책 재검토 요청」 (마감)', body: `요지 : 도수치료 주 2회·연간 최대 24회 제한이 중증장애인·희귀질환자의 재활 연속성을 침해한다고 보고, 상병코드별 예외 조항 도입과 정책 전면 재검토를 요구
소관위원회 : 보건복지위원회
청원 진행 기간 : 2026년 7월 2일 ~ 8월 1일
참여 방법 : 국회 국민동의청원(petitions.assembly.go.kr) 온라인 동의·의견 등록
참고 : 별도의 「도수치료 관리급여 재검토·제도개선」 청원은 6월 말 6만여 명 동의로 5만 명 요건을 넘어 소관 상임위 회부 단계
출처 : 동아경제신문 2026.07.02, 뉴스1·청년의사 2026.06.30` },
  { badge: '국회 입법', color: '#2E7D5A', date: '4.21', title: '방문재활·통합돌봄 관련 의료기사법 개정안 국회 계류', body: `요지 : 물리치료사 업무의 '의사 지도하' 규정을 '지도 또는 처방'으로 확대해 병원 밖 방문재활을 제도권에서 수행하도록 하는 의료기사법 개정안
발의 : 남인순(더불어민주당)·최보윤(국민의힘) 공동, 2025년 10월
소관위원회 : 보건복지위원회(계류)
경과 : 2026년 4월 21일 국회 소통관에서 노인·장애인·환자·의료기사 단체가 통과 촉구 기자회견. 2026년 3월 전국 시행된 통합돌봄과 연계한 방문재활 제도화 필요성 제기
쟁점 : 의료계는 안전성·의사 지도 원칙을 들어 이견, 국회 대치
출처 : 이투데이 2026.04.21, 세계일보 2026.02.26` },
  { badge: '국회 일정', color: '#3A6EA5', date: '6.30', title: '국회토론회 「중증질환자 피해사례로 본 실손보험·관리급여 제도의 문제점 및 개선방안」', img: 'img/notice_assembly2.jpg', body: `일시 : 2026년 6월 30일(화) 10:00~12:00
장소 : 국회의원회관 제1세미나실
주최 : 국회의원 이주영(개혁신당)
주관 : 대한의사협회, 한국중증질환연합회
좌장 : 이태연, 사회 : 안치현 (대한의사협회 보험이사)
발제1 : 관리급여 추진의 문제점과 바람직한 비급여 관리 대안 (이봉근)
발제2 : 중증질환자 피해사례로 본 실손보험 제도의 문제점 및 개선안 (최태형 변호사)
이후 환자 피해사례 발표, 지정토론(의료계·환자단체·보험업계·금융계·정부), 질의응답` },
  { badge: '국회 일정', color: '#3A6EA5', date: '6.30', title: '「지역사회통합돌봄, 성인지 관점에서의 대안모색」 토론회', img: 'img/notice_assembly1.jpg', body: `일시 : 2026년 6월 30일(화) 오전 10시
장소 : 국회 의원회관 제8간담회실
주최 : 국회부의장 남인순, 한국여성연구소, 한국여성단체연합
좌장 : 김희강(고려대 행정학과 교수)
발표 : 송다영(인천대), 최나리(젠더로 다시 여는 연구소), 백경흔(이화여대)
토론 : 장수정, 허민숙, 이정아
안건 : 의료·요양 등 지역 돌봄 통합지원에 관한 법률의 성인지 분석과 개선 방안` },
  { badge: '집회 확정', color: '#D8483A', date: '6.22', title: "6.28 집회 'Plan A' 최종 확정 (경복궁 동십자각 14:00)", body: `안녕하세요. 대한물리치료사협회(이하 '대물협') 및 회원 대표 운영진에서 알려드립니다.

대물협과 의협의 논의 끝에, 의협은 의협대로 대물협은 대물협대로 같은 날 각자의 장소에서 목소리를 내기로 최종 결정되었습니다.

이에 저희 집회는 6월 28일 경복궁 동십자각에서 이전에 공지드린 [Plan A]로 진행됩니다.

모두 많이 기다리셨을 텐데, 빠르게 다음 공지 올리겠습니다. 감사합니다.

[Plan A] 우리의 힘으로 진행한다
날짜 : 2026년 6월 28일(일)
장소 : 경복궁 동십자각
시간 : 14:00 ~ 16:00
수용 인원 : 1,000명` },
  { badge: '자유방', color: '#3E9E78', date: '6.22', title: '각 시도회 도수치료 관리급여 대응 현황 제보 요청', body: `각 지역에 계신 물리치료사 회원 여러분께 알려드립니다.

관리급여로 인한 치료사 생존권 위협이 턱 앞까지 다가왔습니다. 우리 생존권을 두고 각 시도 물리치료사회가 회원을 지켜주고 있는지, [도수치료 관리급여]에 대한 각 시도회의 활동 현황을 파악하고자 합니다.

회원님들께서 가입되어 계신 각 지역 밴드·인스타그램·페이스북 등 SNS에 올라온 협회의 활동 소식이나 공지가 있다면 적극적인 제보 부탁드립니다.

제보 내용 : 각 시도회 밴드·인스타 등 SNS의 도수치료 관리급여 관련 활동/공지 캡쳐본, 또는 내부 분위기·내부 관계자 제보 (철저한 익명 보장)

제보 방법 : '바보' 방장에게 개인 카톡

각 시도 물리치료사회가 우리 권익을 위해 어떤 도움을 주고 있는지 파악하려는 취지입니다. 감사합니다.` },
  { badge: '중앙협회', color: '#8C72D6', date: '6.22', title: '대한물리치료사협회 고용위기대응센터 : 권고사직·고용피해 안내', img: 'img/notice_kpta.jpg', body: '대한물리치료사협회 고용위기대응센터 안내입니다. 권고사직·사직서(자진퇴사) 작성 주의, 도수치료 관리급여 고용피해 전문가(노무사) 상담 안내. 노무사 류시나 010-3704-8756.' },
  { badge: '집회 공지', color: '#D8483A', date: '6.21', title: '6.28 총궐기 1차 확정안 (Plan A·B) 안내', body: `안녕하세요. 대한물리치료사협회(이하 '대물협') 및 회원 대표 운영진에서 알려드립니다.

회원 여러분, 많이 기다리셨습니다. 조금 더 빨리 확정된 소식을 전해드리지 못해 죄송합니다. 협회장님과 긴밀히 논의한 끝에 1차 확정안을 먼저 공유드립니다.

[Plan A] 우리의 힘으로 진행한다 : 6월 28일(일) 14:00~16:00, 경복궁 동십자각, 수용 인원 1,000명

[Plan B] 대한의사협회(이하 '의협')와의 연대 : 6월 28일(일) 16:00~18:00, 대한문 일대, 수용 인원 미정

요약 : Plan A 또는 Plan B로 진행 예정

[협회장님 의견] "목소리를 더 크고 효과적으로 전달할 수 있다면, 수용 인원 등을 확인한 후 의협과 연대하는 방향도 고려해 보자"는 제안을 주셨습니다.

내일(6월 22일, 월) 대물협과 의협이 직접 만나 구체적인 논의를 진행합니다. 연대가 성사되면 시너지를 위해 시간이나 장소가 일부 조정될 수 있으며, 불가피할 경우 Plan A 장소에서 진행합니다.

회원님들께 드리는 약속 : 주말이라 오늘 의협의 최종 확답을 받기는 어렵습니다. 하지만 분명히 약속드립니다. 내일 의협과의 논의 끝에 동행이 안 된다면, Plan A(6월 28일 14시, 경복궁 동십자각)는 틀림없이 진행됩니다.

이번 집회는 우리의 정당한 권리를 찾기 위한 필수 과정입니다. 답답하셨을 텐데도 믿고 기다려 주신 회원 여러분께 진심으로 감사드립니다. 내일 최종 조율이 끝나는 대로 가장 먼저 공지 올리겠습니다.

우선 6월 28일(일) 일정 비워두시고 조금만 더 지켜봐 주시기 바랍니다. 감사합니다.

김동현 비대위원장 올림` }
];

const guide = {
  clinician: { label: '치료사용', subs: [
    { slug: 'dosu-clinician', label: '도수치료', pages: gimg('dosu-clinician'), pdf: gpdf('dosu-clinician') },
    { slug: 'eswt-clinician', label: '체외충격파', pages: gimg('eswt-clinician'), pdf: gpdf('eswt-clinician') },
    { slug: 'faq', label: '채팅 FAQ', pages: gimg('dosu-faq').concat(gimg('eswt-faq')), pdf: null }
  ] },
  patient: { label: '환자용', items: [{ label: '도수치료', img: (gimg('dosu-patient')[0] || '') }, { label: '체외충격파', img: (gimg('eswt-patient')[0] || '') }] }
};

const _bt = (buzz.naver && buzz.naver.totals) || buzz.totals || {};
function _vol(k) { const t = _bt[k] || {}; return (t.blog || 0) + (t.news || 0) + (t.cafe || 0) + (t.daumcafe || 0); }
function _spark(series) { if (!Array.isArray(series) || !series.length) return []; const mx = Math.max.apply(null, series) || 1; const step = Math.max(1, Math.round(series.length / 46)); const out = []; for (let i = 0; i < series.length; i += step) out.push(Math.round((Number(series[i]) || 0) / mx * 100)); return out; }
const _kw = (buzz.keywords || []).map(function (k) { return { k: k, vol: _vol(k), rel: ((buzz.related_naver && buzz.related_naver[k]) || []).slice(0, 7), spark: _spark(buzz.trend && buzz.trend.series && buzz.trend.series[k]) }; }).sort(function (a, b) { return b.vol - a.vol; });
const opinion = { against: 96, forp: 4, rally: '1,000+', petTotal: nf((CO.petition || 0) + (CO.petition2 || 0) + (CO.petition3 || 0)), timeframe: (buzz.timeframe === 'today 3-m' ? '최근 3개월' : (buzz.timeframe || '')), buzzUpdated: (buzz.updated || ''), kw: _kw };
function mergeBuzzRows(current, recovered, key) {
  return Object.fromEntries([...new Set(Object.keys(recovered || {}).concat(Object.keys(current || {})))].map(function (keyword) {
    const rows = new Map();
    ((recovered || {})[keyword] || []).concat((current || {})[keyword] || []).forEach(function (row) {
      rows.set(row[key], row);
    });
    return [keyword, [...rows.values()].sort(function (a, b) { return String(a[key]).localeCompare(String(b[key])); })];
  }));
}
const currentNaver = buzz.naver || {};
const recoveredNaver = recoveredBuzz.naver || {};
// Word statistics are loaded per keyword on demand (buzzwords/k<N>.json) so the page stays small.
// Display rows keep each day's top related/sentiment words; the archive keeps full daily counts.
const WORD_LIMITS = { related: 150, sentiment: 100 };
function topRows(counts, limit, polarity) {
  return Object.keys(counts).map(function (w) { return polarity ? { w: w, c: counts[w][0], p: counts[w][1] } : { w: w, c: counts[w] }; })
    .sort(function (a, b) { return b.c - a.c || (a.w < b.w ? -1 : a.w > b.w ? 1 : 0); }).slice(0, limit);
}
function wordRow(date, basis, agg) {
  const coverage = agg.coverage || [];
  const covered = function (ch) { return coverage.indexOf(ch) >= 0; };
  const documents = {};
  ['news', 'blog', 'cafe'].forEach(function (ch) { documents[ch] = covered(ch) ? ((agg.documents || {})[ch] || 0) : null; });
  const sent = agg.sentiment || {};
  const community = {};
  ['blog', 'cafe'].forEach(function (ch) { Object.keys(sent[ch] || {}).forEach(function (w) { const v = sent[ch][w]; community[w] = [(community[w] ? community[w][0] : 0) + v[0], v[1]]; }); });
  const row = {
    date: date, basis: basis, documents: documents,
    related: topRows(agg.related || {}, WORD_LIMITS.related),
    sentiment: {
      community: covered('blog') || covered('cafe') ? topRows(community, WORD_LIMITS.sentiment, true) : null,
      blog: covered('blog') ? topRows(sent.blog || {}, WORD_LIMITS.sentiment, true) : null,
      cafe: covered('cafe') ? topRows(sent.cafe || {}, WORD_LIMITS.sentiment, true) : null
    },
    coverage: coverage.slice(),
    observed_at: agg.observed_at || null
  };
  if (agg.status) row.status = agg.status;
  if (agg.previously_observed) row.previously_observed = agg.previously_observed;
  return row;
}
function shortHash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16);
}
function buildWordFiles(keywords) {
  const dir = __dirname + '/_news/buzz_archive/words';
  let names;
  try { names = fs.readdirSync(dir).filter(function (n) { return /^\d{4}-\d{2}-\d{2}\.json$/.test(n); }).sort(); } catch (e) { return {}; }
  const perKeyword = {};
  names.forEach(function (name) {
    let day;
    try { day = JSON.parse(fs.readFileSync(dir + '/' + name, 'utf8')); } catch (e) { return; }
    Object.keys(day).forEach(function (kw) {
      Object.keys(day[kw]).forEach(function (basis) { (perKeyword[kw] = perKeyword[kw] || []).push(wordRow(name.slice(0, 10), basis, day[kw][basis])); });
    });
  });
  const files = {};
  if (!Object.keys(perKeyword).length) return files;
  fs.mkdirSync('웹/board/buzzwords', { recursive: true });
  keywords.forEach(function (kw, index) {
    if (!perKeyword[kw]) return;
    const body = JSON.stringify({ keyword: kw, limits: WORD_LIMITS, rows: perKeyword[kw] });
    fs.writeFileSync('웹/board/buzzwords/k' + index + '.json', body, 'utf8');
    files[kw] = 'buzzwords/k' + index + '.json?v=' + shortHash(body);
  });
  return files;
}
// Six-hour snapshots are stored per month in buzz_archive/hourly.
function loadHourlyRows() {
  const dir = __dirname + '/_news/buzz_archive/hourly';
  let names;
  try { names = fs.readdirSync(dir).filter(function (n) { return /^\d{4}-\d{2}\.json$/.test(n); }).sort(); } catch (e) { return {}; }
  const rows = {};
  names.forEach(function (name) {
    const month = JSON.parse(fs.readFileSync(dir + '/' + name, 'utf8'));
    Object.keys(month).forEach(function (kw) {
      const target = rows[kw] || (rows[kw] = []);
      month[kw].forEach(function (row) { target.push(row); });
    });
  });
  return rows;
}
const hourlyRows = loadHourlyRows();
const BUZZ = {
  updated: buzz.updated || '',
  trend: buzz.trend || {},
  related_naver: buzz.related_naver || {},
  related_google: buzz.related_google || {},
  google_updated: buzz.google_updated || '',
  autocomplete_updated: buzz.autocomplete_updated || '',
  note: [buzz.note, recoveredBuzz.note].filter(Boolean).join('\n'),
  subjects: BUZZ_SUBJECTS,
  keywords: [...new Set(BUZZ_SUBJECTS.flatMap(s => s.keywords).concat(buzz.keywords || []))],
  vocabulary: BUZZ_CONFIG.subjects.flatMap(s => s.keywords),
  collection: Object.fromEntries(Object.entries(buzz.collection || {}).map(([key, value]) => {
    const { snapshots, ...status } = value || {};
    return [key, status];
  })),
  word_files: buildWordFiles(BUZZ_CONFIG.subjects.reduce(function (all, s) { return all.concat(s.keywords.map(function (k) { return k.keyword; })); }, [])),
  word_limits: WORD_LIMITS,
  naver: {
    datalab: currentNaver.datalab || {},
    sentiment: currentNaver.sentiment || {},
    word_daily: currentNaver.word_daily || {},
    word_history_metadata: currentNaver.word_history_metadata || {},
    channel_daily: mergeBuzzRows(currentNaver.channel_daily, recoveredNaver.channel_daily, 'date'),
    hourly: mergeBuzzRows(hourlyRows, recoveredNaver.hourly, 't'),
    related_weeks: mergeBuzzRows(currentNaver.related_weeks, recoveredNaver.related_weeks, 'key'),
    legacy_snapshots: recoveredNaver.legacy_snapshots || currentNaver.legacy_snapshots || {}
  }
};

const LABOR_WITH_WEBSITES = Object.assign({}, LABOR, { providers: (LABOR.providers || []).map(function (provider) {
  const entry = LABOR_WEBSITES.websites[provider.id];
  return entry ? Object.assign({}, provider, { website: entry.url }) : provider;
}) });
const youtube = { id: '4k17IjvFGEc', title: '관리급여 관련 유튜브', url: 'https://youtu.be/4k17IjvFGEc', thumb: 'https://img.youtube.com/vi/4k17IjvFGEc/hqdefault.jpg' };
// Last successful news collection in Korean time, written by autoupdate_ci.py.
function newsUpdated(iso) {
  const t = Date.parse(iso || '');
  if (isNaN(t)) return '';
  const k = new Date(t + 9 * 3600000);
  return (k.getUTCMonth() + 1) + '.' + k.getUTCDate() + ' ' + k.toISOString().slice(11, 16) + ' 기준';
}
const DATA = { articles, petitions, stmts, docs, notices, guide, opinion, buzz: BUZZ, labor: LABOR_WITH_WEBSITES, koreaMap: KOREA_MAP, youtube, updated: newsUpdated(J('news_updated.json', {}).updated_at) };

const SITE = 'https://ptjoin.com';
function hesc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
const BUILT_AT = new Date(NOW).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const GUIDE_PAGES = ['dosu-patient', 'eswt-patient', 'dosu-clinician', 'eswt-clinician', 'dosu-faq']
  .map(function (slug) { return { slug: slug, doc: J2(__dirname + '/../guide/' + slug + '.sections.json', null) }; })
  .filter(function (g) { return g.doc && g.doc.title && Array.isArray(g.doc.sections); });
const FOOTER = '<footer class="credit"><strong>© 2026 PTJoin (PT뉴스)</strong> · 문의 <a href="mailto:pyo@ptjoin.com">pyo@ptjoin.com</a><br>상호 같이움직 · 대표 김경표 · 사업자등록번호 510-21-94714</footer>';
// Publisher articles listed in llms.txt.
const STATIC_NEWS = articles.filter(function (a) { return a.channels.some(function (c) { return c === 'press' || c === 'ins' || c === 'ko'; }); }).slice(0, 20);

const PAGE_CSS = ':root{--ink:#1a1a1a;--sub:#6b6b6b;--line:#ececec}html,body{margin:0}'
  + 'body{font-family:\'Noto Sans KR\',system-ui,-apple-system,\'Segoe UI\',sans-serif;color:var(--ink);line-height:1.75;-webkit-font-smoothing:antialiased}'
  + 'main{max-width:760px;margin:0 auto;padding:48px 24px 40px}a{color:inherit}.back{display:inline-block;margin-bottom:28px;color:var(--sub);font-size:14px;text-decoration:none}'
  + 'h1{font-size:28px;line-height:1.35;margin:0 0 6px;word-break:keep-all}.tag{color:var(--sub);margin:0 0 28px;font-size:14px}section{padding:24px 0;border-top:1px solid var(--line)}'
  + 'h2{font-size:19px;margin:0 0 12px}h3{font-size:16px;margin:20px 0 8px}table{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0}th,td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}'
  + 'pre{white-space:pre-wrap;background:#f7f5f0;padding:12px;border-radius:8px}.src{color:var(--sub);font-size:13px}'
  + '.credit{max-width:760px;margin:0 auto;padding:22px 24px 40px;border-top:1px solid var(--line);color:#6b6b6b;font-size:13px;line-height:1.6;text-align:center}';
function guidePageHTML(g) {
  const url = SITE + '/guide/' + g.slug + '/';
  const intro = g.doc.sections.find(function (s) { return s.h === '개요'; });
  const desc = (intro ? String(intro.html).replace(/<[^>]+>/g, ' ') : g.doc.title).replace(/\s+/g, ' ').trim().slice(0, 150);
  return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>' + hesc(g.doc.title) + ' · PTJoin</title><link rel="canonical" href="' + url + '">'
    + '<meta name="description" content="' + hesc(desc) + '">'
    + '<meta property="og:type" content="article"><meta property="og:site_name" content="PTJoin"><meta property="og:url" content="' + url + '"><meta property="og:title" content="' + hesc(g.doc.title) + '">'
    + '<link rel="icon" href="data:,"><style>' + PAGE_CSS + '</style></head><body><main>'
    + '<a class="back" href="/#guide">← PT뉴스 가이드 목록</a><h1>' + hesc(g.doc.title) + '</h1>'
    + '<p class="tag">PTJoin 가이드 · 정보 제공용 문서입니다. 개별 진료·청구 판단은 의료기관과 건강보험심사평가원에 확인하세요.</p>'
    + g.doc.sections.map(function (s) { return '<section><h2>' + hesc(s.h) + '</h2>' + s.html + '</section>'; }).join('')
    + '</main>' + FOOTER + '</body></html>';
}
const SITEMAP = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + [['/', 'hourly'], ['/about/', 'monthly'], ['/privacy/', 'yearly']].concat(GUIDE_PAGES.map(function (g) { return ['/guide/' + g.slug + '/', 'monthly']; }))
    .map(function (u) { return '  <url><loc>' + SITE + u[0] + '</loc><changefreq>' + u[1] + '</changefreq></url>\n'; }).join('')
  + '</urlset>\n';
// Plain-text site summary for language-model readers (https://llmstxt.org), served at /llms.txt.
function mdText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/[\\[\]]/g, '\\$&'); }
function mdUrl(u) { return String(u).replace(/[\s()<>]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'); }); }
const BUILT_KST = new Date(NOW + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ') + ' KST';
const LLMS_NEWS = STATIC_NEWS.filter(function (a) { return /^https?:\/\//i.test(a.url); }).slice(0, 10).map(function (a) {
  const meta = mdText([a.outlet, a.date].filter(Boolean).join(', '));
  return '- [' + mdText(a.title) + '](' + mdUrl(a.url) + ')' + (meta ? ': ' + meta : '');
});
const LLMS_TXT = [
  '# PTJoin (PT뉴스)',
  '',
  '> PTJoin is a Korean health-policy information service for patients and physical therapists. We explain Korea\'s July 2026 manual and shockwave therapy rules in plain language, citing the government notice behind each point, and help patients find a physical therapist.',
  '',
  'PTJoin (PT뉴스) · Registered business 같이움직 (사업자등록번호 510-21-94714) · South Korea · Founder 김경표 · Live since June 2026 (first at ptnews.vercel.app, on ptjoin.com since October 2026) · Contact pyo@ptjoin.com',
  '',
  '## What runs today',
  '',
  '- ' + GUIDE_PAGES.length + ' plain-language guides on manual and shockwave therapy for patients and clinicians, each listing the government notices and guidelines it is based on.',
  '- An hourly health-policy news dashboard that collects Korean articles and government announcements: ' + nf(articles.length) + ' articles as of ' + BUILT_KST + '.',
  '- Clinics can ask to be listed by email.',
  '',
  '## In development',
  '',
  '- A patient Q&A that answers only from our guides and official notices, shows the source for each answer, and then lists nearby physical therapists. Clinics will pay one flat monthly listing fee, with no charge per patient.',
  '',
  '## How we use Claude',
  '',
  '- Claude Opus tags collected policy articles by topic and framing.',
  '- The site and the news pipeline are built and operated with Claude Code.',
  '- The patient Q&A will run on Claude. It gives no diagnosis or treatment advice and tells users at the start of each chat that they are talking to an AI.',
  '',
  '## Pages',
  '',
  '- [About](' + SITE + '/about/): company, why now, what runs today, how we use Claude',
  '- [Health-policy news](' + SITE + '/): news dashboard, updated hourly (Korean)',
  '- [Privacy policy](' + SITE + '/privacy/)',
  '',
  '## Guides (Korean)',
  ''
].concat(GUIDE_PAGES.map(function (g) { return '- [' + mdText(g.doc.title) + '](' + SITE + '/guide/' + g.slug + '/)'; }))
  .concat(LLMS_NEWS.length ? ['', '## Latest articles (Korean, linked to the publisher)', ''].concat(LLMS_NEWS) : [])
  .join('\n') + '\n';
// Cloudflare Pages answers unknown paths with a real 404 only when the deploy has a top-level 404.html.
const NOT_FOUND_HTML = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
  + '<title>페이지를 찾을 수 없습니다 · PTJoin</title><meta name="robots" content="noindex"><link rel="icon" href="data:,">'
  + '<style>' + PAGE_CSS + '</style></head><body><main>'
  + '<a class="back" href="/">← PTJoin 홈</a><h1>페이지를 찾을 수 없습니다</h1>'
  + '<p class="tag" lang="en">Page not found</p>'
  + '<section><p>주소가 바뀌었거나 없는 페이지입니다. 아래에서 찾아보세요.</p><ul>'
  + '<li><a href="/">PTJoin 홈 · 보건정책 뉴스</a></li>'
  + GUIDE_PAGES.map(function (g) { return '<li><a href="/guide/' + g.slug + '/">' + hesc(g.doc.title) + '</a></li>'; }).join('')
  + '</ul></section></main>' + FOOTER + '</body></html>';

const CSS = `:root{--accent:#1a1a1a;--ink:#1a1a1a;--sub:#8c8c8c;--line:#ececec;--bg:#ffffff}
html,body{margin:0}body{background:var(--bg);font-family:'Noto Sans KR',system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}a{color:inherit}
::-webkit-scrollbar{height:6px;width:6px}::-webkit-scrollbar-thumb{background:#d7d2c8;border-radius:6px}
.topnav::-webkit-scrollbar{display:none}.topnav{scrollbar-width:none;-ms-overflow-style:none}
.hero{overflow:hidden;max-height:470px;opacity:1;margin:22px 40px 4px;transition:max-height .55s cubic-bezier(.4,0,.2,1),opacity .55s cubic-bezier(.4,0,.2,1),margin .55s cubic-bezier(.4,0,.2,1)}
.hero.collapsed{max-height:0;opacity:0;margin:0 40px}
.hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.1s ease}
.hero-img.on{opacity:1}
.dot{width:7px;height:7px;border-radius:4px;border:none;background:rgba(255,255,255,.5);cursor:pointer;padding:0;transition:width .35s ease,background .35s ease}
.dot.on{width:24px;background:#fff}
.heropz{width:34px;height:34px;border:none;background:transparent;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;filter:drop-shadow(0 1px 4px rgba(0,0,0,.7))}.heropz svg{width:18px;height:18px}
.navbtn{display:flex;align-items:center;gap:7px;padding:12px 2px;margin:0 24px -1px 0;border:none;border-bottom:2px solid transparent;background:transparent;color:#a3a3a3;font:600 13.5px 'Noto Sans KR';cursor:pointer;white-space:nowrap}
.navbtn.active{border-bottom-color:#1a1a1a;color:#1a1a1a;font-weight:700}
.chip{flex:none;padding:8px 14px;border-radius:19px;border:1px solid #e2ddd3;background:#fff;color:#57534b;font:600 12.5px 'Noto Sans KR';white-space:nowrap;cursor:pointer}
.chip.active{border-color:#1c1a17;background:#1c1a17;color:#fff}
.art{display:flex;align-items:center;gap:16px;padding:18px 0;border-bottom:1px solid var(--line);text-decoration:none;color:inherit}
.art:hover h3{color:#000}
.gdoc{color:#3a3a3a;font-size:14px;line-height:1.8}
.gdoc h1{font-size:20px;font-family:'Noto Serif KR',serif;border-bottom:2px solid #1a1a1a;padding-bottom:8px;margin:4px 0 14px}
.gdoc h2{font-size:16px;font-family:'Noto Serif KR',serif;margin:20px 0 9px;border-left:4px solid #1a1a1a;padding-left:10px}
.gdoc h3{font-size:14.5px;font-weight:700;margin:15px 0 6px}
.gdoc h4{font-size:13.5px;font-weight:700;color:#57534b;margin:12px 0 5px}
.gdoc p{margin:8px 0}.gdoc ul,.gdoc ol{margin:8px 0 12px 1.3em;padding:0}.gdoc li{margin:6px 0}.gdoc li.sub{list-style:circle;color:#6c665d}
.gdoc p.src{color:#8c8c8c;font-size:12.5px;background:#faf8f4;border-left:3px solid #d7d2c8;padding:6px 11px;margin:5px 0 10px;border-radius:0 5px 5px 0}
.gdoc table{border-collapse:collapse;width:100%;margin:12px 0;font-size:13px}.gdoc th,.gdoc td{border:1px solid #e2ddd3;padding:7px 9px;text-align:left;vertical-align:top}.gdoc th{background:#f5f2ec}
.gdoc pre{background:#faf8f4;border:1px solid #ececec;border-radius:6px;padding:12px;white-space:pre-wrap;font-size:12.5px}
.gdoc hr{border:none;border-top:1px solid #ececec;margin:14px 0}
.labor-view-tabs{display:flex;gap:0;margin:16px 0 0;border-bottom:1px solid #d9d4ca}.labor-view-tab{min-height:42px;border:0;border-bottom:2px solid transparent;background:transparent;color:#6c665d;font:700 13px 'Noto Sans KR';padding:9px 18px;cursor:pointer}.labor-view-tab.active{border-bottom-color:#1a1a1a;color:#1a1a1a}.labor-view-tab:focus-visible{outline:2px solid #1a1a1a;outline-offset:2px}
.labor-tools{display:flex;align-items:end;margin:16px 0 18px}.labor-tools .labor-field{width:min(100%,220px)}
.labor-field{display:flex;flex-direction:column;gap:6px}.labor-field label{font-size:11px;font-weight:700;color:#6c665d}
.labor-select{width:100%;min-height:42px;border:1px solid #d9d4ca;border-radius:8px;background:#fff;color:var(--ink);font:500 13px 'Noto Sans KR';padding:9px 12px;outline:none}
.labor-select:focus,.labor-filter:focus-visible{border-color:#1a1a1a;box-shadow:0 0 0 2px rgba(26,26,26,.12)}
.labor-filter{min-height:42px;border:1px solid #d9d4ca;border-radius:8px;background:#fff;color:#57534b;font:700 12px 'Noto Sans KR';padding:8px 11px;cursor:pointer;white-space:nowrap}
.labor-filter.active{background:#1a1a1a;border-color:#1a1a1a;color:#fff}
.labor-row{border:1px solid var(--line);border-radius:8px;background:#fff;padding:16px 18px;margin-bottom:10px}.labor-row h2{text-wrap:balance}
.labor-meta{display:grid;grid-template-columns:88px minmax(0,1fr);gap:5px 12px;font-size:12.5px;line-height:1.6}.labor-meta dt{font-weight:700;color:#6c665d}.labor-meta dd{margin:0;color:#39362f;min-width:0;word-break:keep-all}
.labor-map-shell{display:grid;grid-template-columns:minmax(440px,540px) minmax(0,1fr);border:1px solid var(--line);border-radius:8px;margin:18px 0;background:#fff;overflow:hidden}
.labor-map-side{padding:18px;border-right:1px solid var(--line);background:#faf8f4}.labor-map-svg{display:block;width:min(100%,500px);height:auto;aspect-ratio:390/317;margin:12px auto 0;overflow:hidden}
.labor-map-region{cursor:pointer;outline:none}.labor-map-shape{fill:#fff;stroke:#6c665d;stroke-width:1.15;vector-effect:non-scaling-stroke;pointer-events:none;transform-box:fill-box;transform-origin:center;transition:transform .16s ease,fill .16s ease,stroke-width .16s ease;filter:drop-shadow(0 0 0 rgba(26,26,26,0))}.labor-map-hit{fill:transparent;stroke:transparent;stroke-width:6;vector-effect:non-scaling-stroke;pointer-events:all}
.labor-map-region:hover .labor-map-shape,.labor-map-region:focus-visible .labor-map-shape{fill:#e7e1d6;stroke:#1a1a1a;stroke-width:2.4;transform:translateY(-10px) scale(1.06);filter:drop-shadow(0 9px 6px rgba(26,26,26,.28))}.labor-map-region:focus-visible .labor-map-shape{stroke-width:3}.labor-map-region.active .labor-map-shape{fill:#1a1a1a;stroke:#1a1a1a;stroke-width:2.4;transform:translateY(-8px) scale(1.05);filter:drop-shadow(0 9px 6px rgba(26,26,26,.3))}.labor-map-region.active:focus-visible .labor-map-shape{stroke:#b42318;stroke-width:3}
.labor-map-panel{padding:18px;min-width:0;max-height:520px;overflow:auto}.labor-map-office{padding:15px 0;border-top:1px solid var(--line)}.labor-map-office-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:start;margin-bottom:10px}
.labor-map-office:first-of-type{border-top:none}.labor-map-office strong{font:700 14px/1.5 serif;word-break:keep-all}.labor-map-office a{font-size:13px;font-weight:800;color:#1a1a1a}.labor-map-office .labor-meta{grid-template-columns:52px minmax(0,1fr);font-size:12px;gap:4px 10px}
.labor-check{display:table;margin:0 0 11px;padding:4px 9px;border:1px solid #e3b98a;border-radius:6px;background:#fdf3e6;color:#7a3e00;font:700 13px/1.5 'Noto Sans KR';word-break:keep-all}
.labor-source{color:#39362f!important;font:inherit!important;font-weight:500!important;text-decoration:none;overflow-wrap:anywhere}.labor-source:hover{text-decoration:underline;text-underline-offset:3px}
.credit{margin:0 40px;padding:22px 0 40px;border-top:1px solid var(--line);color:#6b6b6b;font-size:13px;line-height:1.6;text-align:center}
@media(max-width:900px){.credit{margin:0 18px;padding:18px 0 32px}.hero{margin:0 0 4px!important}.herobox{height:150px!important;border-radius:0!important}.grid{grid-template-columns:1fr!important;gap:22px!important;padding:20px 0 60px!important}.wrap{padding:0 18px!important}nav.topnav{padding:14px 0 0!important;margin:0 18px!important}aside.rail{display:none!important}.herotxt{padding:14px 18px 0!important}.heroctl{left:18px!important;bottom:8px!important}.hero h2{font-size:34px!important;letter-spacing:-1.2px!important}.updbar{display:none!important}.updm{display:block!important}.labor-tools{grid-template-columns:1fr}.labor-row{padding:14px}.labor-meta{grid-template-columns:76px minmax(0,1fr)}.labor-map-shell{grid-template-columns:1fr}.labor-map-side{border-right:0;border-bottom:1px solid var(--line);padding:14px}.labor-map-svg{width:min(100%,500px);height:auto;aspect-ratio:390/317}.labor-map-panel{padding:14px;max-height:none;overflow:visible}}`;

const BODY = `<div style="min-height:100vh"><div style="max-width:1300px;margin:0 auto">
  <div id="hero" class="hero">
    <div class="herobox" style="position:relative;height:235px;overflow:hidden;background:#111;border-radius:18px">
      <img class="hero-img on" src="img/hero-0a.jpg" alt="2026년 7월 23일 정청래 전 더불어민주당 대표 면담" style="object-position:center 48%">
      <img class="hero-img" src="img/hero-0b.jpg" alt="도수치료 관리급여 즉각 철회 현수막" style="object-position:center 47%">
      <img class="hero-img" src="img/hero-1.jpg" alt="전국 물리치료사 총궐기대회" style="object-position:center 60%">
      <img class="hero-img" src="img/hero-2.jpg" alt="" style="object-position:center 52%">
      <img class="hero-img" src="img/hero-3.jpg" alt="" style="object-position:center 62%">
      <div style="position:absolute;inset:0;background:linear-gradient(100deg,rgba(10,11,14,.6) 0%,rgba(10,11,14,.28) 48%,rgba(10,11,14,.06) 100%)"></div>
      <div class="herotxt" style="position:absolute;inset:0;padding:30px 48px 0;display:flex;flex-direction:column;justify-content:flex-start">
        <h2 style="margin:0;font-family:'Noto Serif KR',serif;font-weight:700;font-size:64px;line-height:1.14;letter-spacing:-2.2px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6),0 4px 34px rgba(0,0,0,.35);max-width:600px;word-break:keep-all">환자의 치료권을<br>지킵니다</h2>
      </div>
      <div class="heroctl" style="position:absolute;left:48px;bottom:10px;display:flex;align-items:center;gap:13px;z-index:3">
        <button id="heroPause" class="heropz" type="button" aria-label="슬라이드 일시정지"></button>
        <div id="heroDots" style="display:flex;align-items:center;gap:7px"></div>
      </div>
    </div>
  </div>
  <nav class="topnav" id="topnav" style="display:flex;padding:18px 0 0;margin:0 40px;border-bottom:1px solid #ececec;overflow-x:auto;overflow-y:hidden"></nav>
  <div class="wrap" style="max-width:none;margin:0;padding:0 40px">
    <div class="grid" id="grid" style="display:grid;grid-template-columns:minmax(0,1fr) 316px;gap:34px;padding:26px 0 70px;align-items:start">
      <div id="center" style="min-width:0"></div>
      <aside class="rail" id="rail" style="position:sticky;top:20px;display:flex;flex-direction:column;gap:16px"></aside>
    </div>
  </div>
  ${FOOTER}
</div></div><div id="lb"></div>`;

const CLIENT = `(function(){
"use strict";
${fs.readFileSync(__dirname + '/buzz_chart.js', 'utf8')}
${fs.readFileSync(__dirname + '/buzz_view.js', 'utf8')}
var SECTION_KEYS=['home','news','notice','pet','docs','stmt','opin','labor','guide'];
function sectionFromHash(){var key=location.hash.replace(/^#/,'');return SECTION_KEYS.indexOf(key)>=0?key:'home';}
var state={sec:sectionFromHash(),channel:'all',gmode:'clinician',gsub:0,gsec:0,gcols:2,nOpen:{},sort:{news:'new',notice:'new',stmt:'new',docs:'new'},stmtTopic:'',buzzSubject:'all',buzzSelections:{},buzzPickerOpen:false,buzzKw:'',buzzView:'all4',buzzMetric:'cnt',buzzPeriod:'3개월',buzzSentCh:'community',buzzWordPeriod:'1주일',buzzEnd:'',newsN:10,imgLB:null,lb:null,laborView:'map',laborRegion:'전체',laborMapRegion:''};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function svg(inner){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" style="width:18px;height:18px">'+inner+'</svg>';}
function isNew(a){return /(^7\\.)|(^6\\.30)/.test(a.date)||/시간 전|분 전/.test(a.ago);}
function authorTail(a){return a.author?' · '+a.author+' 기자':'';}
function agoText(a){return a.ago||a.date;}
var NAV=[
 {k:'home',label:'홈',icon:'<path d="M4 11l8-6 8 6"/><path d="M6 10v9h12v-9"/>'},
 {k:'news',label:'뉴스',icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="17" y2="13"/><line x1="7" y1="17" x2="13" y2="17"/>'},
 {k:'notice',label:'공지사항',icon:'<path d="M12 3a5 5 0 0 0-5 5v4l-1.5 2.5h13L17 12V8a5 5 0 0 0-5-5z"/><path d="M10 19a2 2 0 0 0 4 0"/>'},
 {k:'pet',label:'청원',icon:'<path d="M6 3h8l5 5v13H6z"/><path d="M9 13l2 2 4-4"/>'},
 {k:'docs',label:'자료실',icon:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'},
 {k:'stmt',label:'성명문',icon:'<path d="M4 5h16v11H9l-4 4z"/>'},
 {k:'opin',label:'여론',icon:'<line x1="6" y1="20" x2="6" y2="12"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="18" y1="20" x2="18" y2="10"/>'},
 {k:'labor',label:'무료 노무상담',icon:'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>'},
 {k:'guide',label:'가이드',icon:'<path d="M5 4h11l3 3v13H5z"/><line x1="8" y1="9" x2="15" y2="9"/><line x1="8" y1="13" x2="15" y2="13"/>'}
];
var CHANNELS=[{k:'all',l:'전체'},{k:'press',l:'물리치료사'},{k:'psych',l:'심리상담'},{k:'pharm',l:'약사'},{k:'ins',l:'보험사'},{k:'ko',l:'고영준 기자 · 서울일보'}];
function filtered(){var ch=state.channel;var A=DATA.articles;return ch==='all'?A.slice():A.filter(function(a){return (a.channels||[a.ch]).indexOf(ch)>=0;});}
function renderNav(){var btns=NAV.map(function(n){return '<button class="navbtn'+(state.sec===n.k?' active':'')+'" data-nav="'+n.k+'">'+svg(n.icon)+'<span>'+n.label+'</span></button>';}).join('');var ptsite='<a href="https://ptstudent.pages.dev" target="_blank" rel="noopener" style="flex:none;align-self:center;display:inline-flex;align-items:center;gap:6px;margin:0 10px 8px 0;padding:7px 12px;border:1.5px solid #cfd8e2;border-radius:9px;font-size:12.5px;font-weight:700;color:#3a6ea5;text-decoration:none;white-space:nowrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" style="width:15px;height:15px"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>물리치료학과 학생들에게</a>';var ktalk='<a href="https://open.kakao.com/o/pCuo1Fzi" target="_blank" rel="noopener" style="flex:none;align-self:center;display:inline-flex;align-items:center;gap:6px;margin:0 0 8px;padding:8px 14px;background:#FEE500;border-radius:10px;font-size:12.5px;font-weight:800;color:#1a1a1a;text-decoration:none;white-space:nowrap"><span style="font-size:14px">💬</span>도수치료 관리급여 저지 단톡방</a>';document.getElementById('topnav').innerHTML=btns+'<span style="flex:1;min-width:10px"></span>'+ptsite+ktalk;}
function applyHero(){document.getElementById('hero').classList.toggle('collapsed',state.sec!=='home');}
function thumb(a){if(!a.img)return '';return '<div style="flex:none;width:90px;height:62px;border-radius:8px;overflow:hidden;background:#eee"><img src="'+a.img+'" alt="" style="width:100%;height:100%;object-fit:cover;object-position:center 32%"></div>';}
function ymd(s){var m=String(s).match(/(\\d{4})\\.(\\d{1,2})\\.(\\d{1,2})/);if(m)return (+m[1])*10000+(+m[2])*100+(+m[3]);var m2=String(s).match(/(\\d{1,2})\\.(\\d{1,2})/);if(m2)return 20260000+(+m2[1])*100+(+m2[2]);return 0;}
function _nvis(n){if(n&&n.always)return true;var d=new Date();var tN=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();var v=ymd(n.date);return !v||v>=tN;}
function _pvis(p){if(!p||!p.deadline)return true;var d=new Date();var tN=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();var v=ymd(p.deadline);return !v||v>=tN;}
function sortIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:13px;height:13px"><path d="M7 4v15M7 4L4 7M7 4l3 3"/><path d="M17 20V5M17 20l-3-3M17 20l3-3"/></svg>';}
function sortBtn(sec){var v=(state.sort&&state.sort[sec])||'new';return '<button class="chip" data-sort="'+sec+'" style="flex:none;display:inline-flex;align-items:center;gap:5px">'+sortIcon()+(v==='old'?'오래된순':'최신순')+'</button>';}
function newsHTML(){
 var list=filtered();var nso=(state.sort&&state.sort.news)||'new';list.sort(function(a,b){return nso==='old'?String(a.dt).localeCompare(String(b.dt)):String(b.dt).localeCompare(String(a.dt));});var _pins=[],_others=[];list.forEach(function(a){(a.pin?_pins:_others).push(a);});list=_pins.concat(_others);var lead=list[0],rest=list.slice(1);
 var chips=CHANNELS.map(function(c){return '<button class="chip'+(c.k===state.channel?' active':'')+'" data-chan="'+c.k+'">'+esc(c.l)+'</button>';}).join('');
 var leadHTML='';
 if(lead){
   var li=lead.img?'<img src="'+lead.img+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 40%">':'';
   var lb=isNew(lead)?'<span style="position:absolute;left:10px;top:10px;font-size:10px;font-weight:700;color:#fff;background:#d0322a;border-radius:5px;padding:3px 8px;letter-spacing:.5px">NEW</span>':'';
   leadHTML='<a href="'+esc(lead.url)+'" target="_blank" rel="noopener" style="display:flex;flex-wrap:wrap;gap:22px;padding-bottom:24px;margin-bottom:6px;border-bottom:1px solid var(--line);text-decoration:none;color:inherit">'
    +'<div style="flex:1 1 210px;min-width:190px;max-width:280px;position:relative;border-radius:11px;overflow:hidden;background:#eee;aspect-ratio:16/10">'+li+lb+'</div>'
    +'<div style="flex:1 1 300px;min-width:280px;display:flex;flex-direction:column;justify-content:center;gap:11px">'
      +'<div style="font-size:12px;color:var(--sub)"><span style="color:var(--ink);font-weight:700">'+esc(lead.outlet)+'</span>'+esc(authorTail(lead))+' · <span style="color:#d0322a;font-weight:600">'+esc(agoText(lead))+'</span></div>'
      +'<h2 style="margin:0;font-family:\\'Noto Serif KR\\',serif;font-weight:700;font-size:23px;line-height:1.36;letter-spacing:-.5px">'+esc(lead.title)+'</h2>'
      +(lead.summary?'<p style="margin:0;font-size:13.5px;line-height:1.7;color:#5c5850">'+esc(lead.summary)+'</p>':'')
    +'</div></a>';
 }
 var nN=Math.max(1,state.newsN||10);var shown=rest.slice(0,nN-1);var restHTML=shown.map(function(a){
   var badge=isNew(a)?'<span style="align-self:flex-start;font-size:9.5px;font-weight:700;color:#fff;background:#d0322a;border-radius:5px;padding:2px 7px;letter-spacing:.5px">NEW</span>':'';
   return '<a href="'+esc(a.url)+'" target="_blank" rel="noopener" class="art"><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:7px">'+badge
    +'<h3 style="margin:0;font-family:\\'Noto Serif KR\\',serif;font-weight:600;font-size:16.5px;line-height:1.45;letter-spacing:-.3px">'+esc(a.title)+'</h3>'
    +'<div style="font-size:12px;color:var(--sub)"><span style="color:#6c665d;font-weight:600">'+esc(a.outlet)+'</span>'+esc(authorTail(a))+' · <span style="color:#d0322a;font-weight:600">'+esc(agoText(a))+'</span></div>'
   +'</div>'+thumb(a)+'</a>';
 }).join('');
 var _rem=rest.length-shown.length;var moreBtn=_rem>0?'<div style="display:flex;justify-content:center;margin-top:22px"><button data-more="1" style="cursor:pointer;font:700 13.5px \\'Noto Sans KR\\',sans-serif;color:var(--ink);background:#fff;border:1.5px solid #d9d4ca;border-radius:11px;padding:12px 30px">기사 더보기 <span style="color:#d0322a">+'+Math.min(10,_rem)+'</span> <span style="color:var(--sub);font-weight:600">· 남은 '+_rem+'건</span></button></div>':'';
 return '<div style="display:flex;align-items:center;gap:8px;padding-bottom:4px;margin-bottom:8px;overflow-x:auto">'+sortBtn('news')+chips
  +'<span class="updbar" style="margin-left:auto;flex:none;font-size:12px;color:var(--sub);white-space:nowrap">갱신 '+esc(DATA.updated||'')+'</span></div>'
  +'<div style="position:relative"><div style="position:absolute;top:1px;right:0;z-index:1;text-align:right;line-height:1.35"><span class="updm" style="display:none;font-size:11px;font-weight:600;color:var(--sub)">갱신 '+esc(DATA.updated||'')+'</span><span style="display:block;font-size:12.5px;font-weight:600;color:var(--sub)">'+list.length+'건</span></div>'+leadHTML+restHTML+'</div>'+moreBtn;
}
function petCard(p,strong){
 var badgeStyle=strong?'color:#fff;background:var(--accent)':'color:#7a746c;background:#f0ece5';
 var closed=!_pvis(p);if(closed){strong=false;badgeStyle='color:#fff;background:#8a857c';}
 var barColor=strong?'var(--accent)':'#8a857c';var barBg=strong?'#ededed':'#efece5';
 return '<div style="background:#fff;border:1px solid #ececec;border-radius:15px;padding:22px 24px">'
  +'<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><span style="font-size:11.5px;font-weight:700;border-radius:6px;padding:4px 10px;'+badgeStyle+'">'+(closed?'마감 · '+esc(p.deadline)+' 종료':'D-'+p.dday+' · '+esc(p.dl))+'</span><span style="font-size:12.5px;color:var(--sub)">'+(closed?'최종 동의 ':'동의 ')+esc(p.count)+'명 · '+p.pct+'%</span></div>'
  +'<h3 style="margin:0 0 10px;font-family:\\'Noto Serif KR\\',serif;font-weight:700;font-size:18px;line-height:1.5;letter-spacing:-.3px">'+esc(p.title)+'</h3>'
  +'<p style="margin:0 0 14px;font-size:13.5px;line-height:1.7;color:#5c5850">'+esc(p.desc)+'</p>'
  +'<div style="height:6px;border-radius:4px;background:'+barBg+';overflow:hidden;margin-bottom:16px"><div style="width:'+p.pct+'%;height:100%;background:'+barColor+'"></div></div>'
  +'<a href="'+esc(p.url)+'" target="_blank" rel="noopener" style="display:inline-block;font-size:13.5px;font-weight:700;'+(strong?'color:#fff;background:var(--accent)':'color:var(--ink);border:1.5px solid #d9d4ca')+';border-radius:10px;padding:11px 22px;text-decoration:none">'+(closed?'국회 청원 페이지 보기':'국회 국민동의청원 참여')+'</a>'
 +'</div>';
}
function petHTML(){return '<div style="display:flex;flex-direction:column;gap:16px">'+DATA.petitions.map(function(p,i){return petCard(p,i===0);}).join('')+'</div>';}
function docsHTML(){
 var dso=(state.sort&&state.sort.docs)||'new';var ds=DATA.docs.slice().sort(function(a,b){var av=ymd(a.org),bv=ymd(b.org);return dso==='old'?av-bv:bv-av;});var rows=ds.map(function(d){return '<a href="'+esc(d.url)+'" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:15px;padding:18px 22px;border-bottom:1px solid #f1efe9;text-decoration:none;color:inherit">'
  +'<div style="flex:none;width:40px;height:40px;border-radius:10px;background:#eef2f6;color:#3f5a78;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" style="width:20px;height:20px"><path d="M7 3h7l4 4v14H7z"/><line x1="10" y1="11" x2="16" y2="11"/><line x1="10" y1="15" x2="16" y2="15"/></svg></div>'
  +'<div style="flex:1;min-width:0"><h3 style="margin:0 0 4px;font-weight:600;font-size:15px;line-height:1.5">'+esc(d.title)+'</h3><div style="font-size:12px;color:var(--sub)">'+esc(d.org)+'</div></div>'
  +'<span style="flex:none;font-size:12.5px;font-weight:600;color:var(--accent)">원문 보기 →</span></a>';}).join('');
 return '<div style="display:flex;margin-bottom:10px">'+sortBtn('docs')+'</div><div style="background:#fff;border:1px solid var(--line);border-radius:15px;overflow:hidden">'+rows+'</div>';
}
function stmtHTML(){
 function badgeH(s,blue){return s.badge?'<span style="flex:none;font-size:10px;font-weight:700;color:'+(blue?'#2f5c8f':'var(--accent)')+';background:'+(blue?'#e9f1fa':'#eeeeee')+';border-radius:5px;padding:2px 7px">'+esc(s.badge)+'</span>':'';}
 function rowH(s,i,bb){return '<a href="#" data-lb="'+i+'" style="display:flex;align-items:center;gap:15px;padding:15px 20px'+(bb?';border-bottom:1px solid #f1efe9':'')+';text-decoration:none;color:inherit">'
   +'<div style="flex:none;width:48px;text-align:center"><div style="font-family:\\'Noto Serif KR\\',serif;font-weight:700;font-size:15px">'+esc(s.date)+'</div></div>'
   +'<div style="flex:1;min-width:0;display:flex;align-items:center;gap:9px;flex-wrap:wrap"><h3 style="margin:0;font-weight:500;font-size:14.5px;line-height:1.5">'+esc(s.org)+'</h3>'+badgeH(s,false)+(s.title?'<div style="flex-basis:100%;margin-top:-6px;font-size:12.5px;line-height:1.5;color:var(--sub)">'+esc(s.title)+'</div>':'')+'</div>'
   +'<span style="flex:none;font-size:12.5px;font-weight:600;color:var(--sub)">성명문 →</span></a>';}
 var pinned=[],rest=[];
 DATA.stmts.forEach(function(s,i){if(state.stmtTopic&&s.topic!==state.stmtTopic)return;if(s.badge==='최초'||s.badge==='전국학생회')pinned.push([s,i]);else rest.push([s,i]);});
 var sso=(state.sort&&state.sort.stmt)||'new';rest.sort(function(a,b){var av=ymd(a[0].date),bv=ymd(b[0].date);return sso==='old'?av-bv:bv-av;});
 var pinHTML=pinned.map(function(p){return '<div style="border:2px solid #3a6ea5;border-radius:13px;overflow:hidden;margin-bottom:10px;background:#fff;box-shadow:0 2px 10px rgba(58,110,165,.12)">'
   +'<a href="#" data-lb="'+p[1]+'" style="display:flex;align-items:center;gap:15px;padding:15px 20px;text-decoration:none;color:inherit">'
   +'<div style="flex:none;width:48px;text-align:center"><div style="font-family:\\'Noto Serif KR\\',serif;font-weight:700;font-size:15px;color:#2f5c8f">'+esc(p[0].date)+'</div></div>'
   +'<div style="flex:1;min-width:0;display:flex;align-items:center;gap:9px;flex-wrap:wrap"><h3 style="margin:0;font-weight:700;font-size:14.5px;line-height:1.5">'+esc(p[0].org)+'</h3>'+badgeH(p[0],true)+'</div>'
   +'<span style="flex:none;font-size:12.5px;font-weight:700;color:#2f5c8f">성명문 →</span></a></div>';}).join('');
 var restHTML='<div style="background:#fff;border:1px solid var(--line);border-radius:15px;overflow:hidden">'+rest.map(function(p,k){return rowH(p[0],p[1],k<rest.length-1);}).join('')+'</div>';
 var topicBtns=['관리급여','의료기사법'].map(function(k){var on=state.stmtTopic===k;return '<button class="chip'+(on?' active':'')+'" data-stmt-topic="'+k+'" aria-pressed="'+on+'">'+k+'</button>';}).join('');
 return '<div style="display:flex;gap:8px;margin-bottom:10px">'+sortBtn('stmt')+topicBtns+'</div>'+pinHTML+restHTML;
}
function sparkSVG(arr){if(!arr||!arr.length)return '';var w=260,h=42,n=arr.length;var pts=arr.map(function(v,i){var x=(n<2?0:(i/(n-1))*w);var y=h-3-(Math.max(0,Math.min(100,v))/100)*(h-8);return x.toFixed(1)+','+y.toFixed(1);}).join(' ');return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" style="width:100%;height:42px;display:block"><polyline points="'+pts+'" fill="none" stroke="#c0392b" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>';}
function __renderD3Cloud(){var el=document.getElementById('d3cloud');if(!el)return;var CL=(window.d3&&window.d3.layout&&window.d3.layout.cloud)||(window.layout&&window.layout.cloud);if(!CL)return;var W=el.clientWidth||el.offsetWidth,H=el.clientHeight||el.offsetHeight;if(!W||!H)return;var raw;try{raw=JSON.parse(decodeURIComponent(el.dataset.w||'[]'));}catch(e){return;}if(!raw.length){el.innerHTML='';return;}var key='fg:'+W+'x'+H+':'+(el.dataset.w||'');if(window.__cloudCache&&window.__cloudCache.key===key){el.innerHTML=window.__cloudCache.svg;return;}var vals=raw.map(function(r){return r[1];}),mx=Math.max.apply(null,vals),mn=Math.min.apply(null,vals);var maxF;function fz(v){var t=(mx===mn)?1:(Math.sqrt(v)-Math.sqrt(mn))/(Math.sqrt(mx)-Math.sqrt(mn));return Math.round(13+t*(maxF-13));}function col(p){return p>0?'#8B5CF6':(p<0?'#E2403A':'#E0C04A');}function bbox(out){var a=1e9,b=-1e9;out.forEach(function(d){var hw=(''+d.text).length*d.size*0.5;if(d.x-hw<a)a=d.x-hw;if(d.x+hw>b)b=d.x+hw;});return {a:a,b:b};}var defs=[['pos',raw.filter(function(r){return r[2]>0;}),W*0.46],['neu',raw.filter(function(r){return r[2]===0;}),W*0.30],['neg',raw.filter(function(r){return r[2]<0;}),W*0.46]];var gMaxF=Math.min(46,Math.round(H*0.44)),fitc=defs.filter(function(d){return d[1].length;}).map(function(d){var bw=Math.max(40,d[2]);return Math.sqrt(0.58*bw*H/(0.75*d[1].length));});maxF=Math.max(18,Math.min.apply(null,[gMaxF].concat(fitc)));var R={},pending=0;defs.forEach(function(d){if(d[1].length)pending++;});if(!pending){el.innerHTML='';return;}function finish(){var cx=W/2,gap=14,parts=[];function emit(res,off){if(!res)return;res.out.forEach(function(d){var ax=(off+d.x).toFixed(1),ay=(H/2+d.y).toFixed(1);parts.push('<text text-anchor="middle" dy="0.32em" transform="translate('+ax+','+ay+')" font-family="Noto Sans KR, sans-serif" font-weight="'+(d.value/mx>0.5?900:700)+'" font-size="'+d.size+'" fill="'+col(d.p)+'">'+esc(d.text)+'</text>');});}var offN=cx;var posRT=R.neu?(offN+R.neu.bb.a-gap):(cx-gap/2);var offP=R.pos?(posRT-R.pos.bb.b):0;var negLT=R.neu?(offN+R.neu.bb.b+gap):(cx+gap/2);var offNg=R.neg?(negLT-R.neg.bb.a):0;if(R.pos&&offP+R.pos.bb.a<4)offP=4-R.pos.bb.a;if(R.neg&&offNg+R.neg.bb.b>W-4)offNg=W-4-R.neg.bb.b;emit(R.pos,offP);emit(R.neu,offN);emit(R.neg,offNg);var svg='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" style="display:block;">'+parts.join('')+'</svg>';window.__cloudCache={key:key,svg:svg};var e2=document.getElementById('d3cloud');if(e2)e2.innerHTML=svg;}defs.forEach(function(d){if(!d[1].length)return;var words=d[1].map(function(r){return {text:r[0],value:r[1],p:r[2],size:fz(r[1])};});CL().size([Math.max(40,d[2]),H]).words(words).padding(1).spiral('archimedean').rotate(0).font('Noto Sans KR, sans-serif').fontSize(function(w){return w.size;}).on('end',function(out){R[d[0]]={out:out,bb:bbox(out)};if(--pending===0)finish();}).start();});}
window.__renderD3Cloud=__renderD3Cloud;
function buzzPanel(){
  return PTBuzz.render(DATA.buzz || {},state);
}
function opinHTML(){return buzzPanel();}
function guideHTML(){
 var g=DATA.guide;var mode=g[state.gmode]?state.gmode:'clinician';var cat=g[mode];
 var modeChips=[['clinician','치료사용'],['patient','환자용']].map(function(m){return '<button class="chip'+(m[0]===mode?' active':'')+'" data-gmode="'+m[0]+'">'+m[1]+'</button>';}).join('');
 var imgCss='width:100%;height:auto;display:block;border:1px solid #ececec;border-radius:8px;background:#fff';
 var dlIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:15px;height:15px"><path d="M12 4v11M8 12l4 4 4-4"/><path d="M5 19h14"/></svg>';
 if(mode==='patient'){
  var items=cat.items||[];
  var cells=items.map(function(it){return '<div><img src="'+esc(it.img)+'" data-img="'+esc(it.img)+'" alt="" loading="lazy" style="cursor:zoom-in;'+imgCss+'"><div style="text-align:center;margin-top:9px"><a href="'+esc(it.img)+'" download style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--ink);border:1.5px solid #d9d4ca;border-radius:9px;padding:9px 16px;text-decoration:none">'+dlIcon+esc(it.label)+' 환자용 이미지 저장</a></div></div>';}).join('');
  return '<div style="display:flex;gap:7px;margin-bottom:12px;flex-wrap:wrap">'+modeChips+'</div>'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start">'+cells+'</div>';
 }
 var subs=cat.subs||[];var si=Math.max(0,Math.min(subs.length-1,state.gsub||0));var sub=subs[si]||{pages:[]};
 var subChips=subs.map(function(sb,i){return '<button class="chip'+(i===si?' active':'')+'" data-gsub="'+i+'">'+esc(sb.label)+'</button>';}).join('');
 var pdfBtn=sub.pdf?'<a href="'+esc(sub.pdf)+'" download style="flex:none;display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--ink);border:1.5px solid #d9d4ca;border-radius:9px;padding:8px 14px;text-decoration:none">'+dlIcon+'PDF 내려받기</a>':'';
 var imgs=(sub.pages||[]).map(function(p){return '<img src="'+esc(p)+'" data-img="'+esc(p)+'" alt="" loading="lazy" style="cursor:zoom-in;'+imgCss+'">';}).join('');
 if(!imgs)imgs='<div style="padding:36px;text-align:center;color:var(--sub);font-size:13px">준비 중입니다</div>';
 return '<div style="display:flex;gap:7px;margin-bottom:8px;flex-wrap:wrap">'+modeChips+'</div>'
  +'<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:10px">'+subChips+'<span style="flex:1"></span>'+pdfBtn+'</div>'
  +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start">'+imgs+'</div>';
}
function laborPhone(p){
 var label=esc(p);var dial=String(p).replace(/[^0-9]/g,'');
 if(String(p).indexOf('~')>=0||dial.length<3)return '<strong style="font-size:14px;color:#1a1a1a">'+label+'</strong>';
 return '<a href="tel:'+dial+'" style="font-size:14px;font-weight:800;color:#1a1a1a;text-decoration:underline;text-underline-offset:3px">'+label+'</a>';
}
function laborSourceLink(p){
 var url=p&&p.website;if(!url)return '';
 var host=String(url).split('://').pop().split('/')[0];
 return '<dt>홈페이지</dt><dd><a class="labor-source" data-labor-source="1" href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(host)+'</a></dd>';
}
function laborCheck(p){
 var labels=(DATA.labor&&DATA.labor.meta&&DATA.labor.meta.evidenceLabels)||{};var label=p.evidence&&labels[p.evidence];
 return label?'<p class="labor-check" data-labor-check="'+esc(p.evidence)+'">'+esc(label)+'</p>':'';
}
function laborMapPanelHTML(region){
 if(!region)return '<div style="padding:4px 0 18px"><h2 style="margin:0 0 8px;font:700 19px/1.4 serif">권역을 선택하세요</h2><p style="margin:0;font-size:13px;line-height:1.65;color:#6c665d">지도에서 권역을 선택하면 기관의 전화번호와 상담 정보가 표시됩니다.</p></div>';
 var mapRows=((DATA.labor&&DATA.labor.providers)||[]).filter(function(p){return p.region===region;});
 var offices=mapRows.map(function(p){return '<div class="labor-map-office"><div class="labor-map-office-head"><strong>'+esc(p.name)+'</strong><div>'+(p.phones||[]).map(laborPhone).join('<br>')+'</div></div>'+laborCheck(p)+'<dl class="labor-meta" style="margin:0"><dt>위치</dt><dd>'+esc(p.address)+'</dd><dt>대상</dt><dd>'+esc(p.eligibility)+'</dd><dt>운영</dt><dd>'+esc(p.hours)+'</dd><dt>상담</dt><dd>'+esc(p.services)+'</dd>'+laborSourceLink(p)+'</dl></div>';}).join('');
 if(!offices)offices='<p style="margin:18px 0 0;font-size:13px;color:#6c665d">공개 공식자료에서 확인된 기관이 없습니다.</p>';
 return '<div style="display:flex;align-items:baseline;gap:8px;padding-bottom:9px"><h2 style="margin:0;font:700 19px/1.4 serif">'+esc(region)+' 상담기관</h2><span style="font-size:12px;color:#8c8c8c">'+mapRows.length+'곳</span></div>'+offices;
}
function laborHTML(){
 var labor=DATA.labor||{meta:{},providers:[],rejectedCorrections:[]};var all=labor.providers||[];
 var regions=['전체'].concat(Array.from(new Set(all.map(function(p){return p.region;}))).sort(function(a,b){if(a==='전국')return -1;if(b==='전국')return 1;return a.localeCompare(b,'ko');}));
 var rows=all.filter(function(p){
  if(state.laborRegion!=='전체'&&p.region!==state.laborRegion)return false;
  return true;
 });
 var options=regions.map(function(r){return '<option value="'+esc(r)+'"'+(r===state.laborRegion?' selected':'')+'>'+esc(r)+'</option>';}).join('');
 var mapLayerOrder=['제주','강원','경기','충북','충남','전북','전남','경북','경남','울산','부산','대구','광주','대전','인천','세종','서울'];
 var mapRegions=((DATA.koreaMap&&DATA.koreaMap.regions)||[]).slice().sort(function(a,b){return mapLayerOrder.indexOf(a.region)-mapLayerOrder.indexOf(b.region);});
 var mapPaths=mapRegions.map(function(item){var active=state.laborMapRegion===item.region;return '<g class="labor-map-region'+(active?' active':'')+'" data-labor-map="'+esc(item.region)+'" tabindex="0" role="button" aria-label="'+esc(item.region)+' 상담기관 보기" aria-pressed="'+(active?'true':'false')+'"><title>'+esc(item.region)+'</title><path class="labor-map-shape" d="'+esc(item.d)+'"></path><path class="labor-map-hit" d="'+esc(item.d)+'"></path></g>';}).join('');
 var mapViewBox=(DATA.koreaMap&&DATA.koreaMap.viewBox)||'0 0 420 560';
 var mapHTML='<section class="labor-map-shell" aria-label="대한민국 권역별 무료 노무상담 지도"><div class="labor-map-side"><div style="display:flex;align-items:center;gap:8px"><div><strong style="display:block;font-size:14px">권역으로 찾기</strong><span style="font-size:11.5px;color:#6c665d">권역에 마우스를 올리거나 선택하세요.</span></div><span style="flex:1"></span><button type="button" class="labor-filter'+(state.laborMapRegion==='전국'?' active':'')+'" data-labor-map="전국" aria-pressed="'+(state.laborMapRegion==='전국'?'true':'false')+'">전국 공통</button></div><svg class="labor-map-svg" viewBox="'+esc(mapViewBox)+'" role="group" aria-label="대한민국 17개 시도 행정구역">'+mapPaths+'</svg></div><div class="labor-map-panel" id="laborMapPanel" aria-live="polite">'+laborMapPanelHTML(state.laborMapRegion)+'</div></section>';
 var cards=rows.map(function(p){
  var phones=(p.phones||[]).map(laborPhone).join('<span style="color:#c7c2b8;margin:0 7px">/</span>');
  return '<article class="labor-row" data-labor-provider="'+esc(p.id)+'">'
   +'<div style="font-size:11px;font-weight:700;color:#8c8c8c;margin-bottom:8px">'+esc(p.region)+' · '+esc(p.area)+'</div>'
   +'<h2 style="margin:0 0 8px;font:700 17px/1.45 serif;word-break:keep-all">'+esc(p.name)+'</h2>'+laborCheck(p)
   +'<div style="margin-bottom:12px">'+phones+'</div>'
   +'<dl class="labor-meta" style="margin:0"><dt>위치</dt><dd>'+esc(p.address)+'</dd><dt>대상</dt><dd>'+esc(p.eligibility)+'</dd><dt>운영</dt><dd>'+esc(p.hours)+'</dd><dt>상담</dt><dd>'+esc(p.services)+'</dd>'+laborSourceLink(p)+'</dl></article>';
 }).join('');
 if(!cards)cards='<div data-labor-empty="1" style="padding:46px 18px;text-align:center;border-top:1px solid #ececec;border-bottom:1px solid #ececec"><strong style="display:block;font:700 17px serif;margin-bottom:7px">해당 지역의 기관이 없습니다</strong><span style="font-size:12.5px;color:#8c8c8c">다른 지역을 선택해 확인하세요.</span></div>';
 var tabs='<div class="labor-view-tabs" role="tablist" aria-label="상담기관 찾기 방식"><button id="laborTabMap" type="button" class="labor-view-tab'+(state.laborView==='map'?' active':'')+'" data-labor-view="map" role="tab" aria-selected="'+(state.laborView==='map'?'true':'false')+'" aria-controls="laborPanelMap" tabindex="'+(state.laborView==='map'?'0':'-1')+'">지도로 찾기</button><button id="laborTabList" type="button" class="labor-view-tab'+(state.laborView==='list'?' active':'')+'" data-labor-view="list" role="tab" aria-selected="'+(state.laborView==='list'?'true':'false')+'" aria-controls="laborPanelList" tabindex="'+(state.laborView==='list'?'0':'-1')+'">전체 리스트</button></div>';
 var listHTML='<div class="labor-tools"><div class="labor-field"><label for="laborRegion">지역</label><select id="laborRegion" class="labor-select" data-labor-region="1">'+options+'</select></div></div><div>'+cards+'</div>';
 return '<section data-labor-directory="1">'
  +'<div style="border-bottom:2px solid #1a1a1a;padding-bottom:14px;display:flex;align-items:end;gap:14px"><h1 style="flex:1;margin:0;font:700 24px/1.35 serif;word-break:keep-all">전국 무료 노무상담기관</h1><strong data-labor-count="'+(state.laborView==='list'?rows.length:all.length)+'" style="font-size:22px">'+(state.laborView==='list'?rows.length:all.length)+'건</strong></div>'
  +tabs+'<div id="laborPanelMap" role="tabpanel" aria-labelledby="laborTabMap"'+(state.laborView==='map'?'':' hidden')+'>'+mapHTML+'</div><div id="laborPanelList" role="tabpanel" aria-labelledby="laborTabList"'+(state.laborView==='list'?'':' hidden')+'>'+listHTML+'</div>'
  +'</section>';
}
function noticeHTML(){
 var so=(state.sort&&state.sort.notice)||'new';
 var arr=DATA.notices.map(function(n,i){return {n:n,i:i};}).sort(function(a,b){if(a.n.always&&!b.n.always)return -1;if(b.n.always&&!a.n.always)return 1;var av=ymd(a.n.date),bv=ymd(b.n.date);return so==='old'?av-bv:bv-av;});
 var cards=arr.map(function(o,pos){
  var n=o.n,i=o.i,open=!!state.nOpen[i];
  var head='<button type="button" data-nopen="'+i+'" style="width:100%;text-align:left;background:none;border:none;cursor:pointer;padding:16px 20px;display:flex;align-items:flex-start;gap:10px">'
   +'<span style="flex:none;width:72px;box-sizing:border-box;text-align:center;white-space:nowrap;font-size:11px;font-weight:700;color:#fff;background:'+esc(n.color||'#555')+';border-radius:6px;padding:3px 4px;line-height:1.55">'+esc(n.badge)+'</span>'
   +'<span style="flex:none;width:34px;font-size:12px;color:var(--sub);line-height:1.85">'+esc(n.date)+'</span>'
   +'<span style="flex:1;min-width:0;font-family:\\'Noto Serif KR\\',serif;font-weight:700;font-size:15.5px;line-height:1.45;color:var(--ink)">'+esc(n.title).split('\\n').join('<br>')+'</span>'
   +'<span style="flex:none;color:var(--sub);font-size:11px">'+(open?'▲':'▼')+'</span></button>';
  var body='';
  if(open){
   var bodyText=esc(n.body||'').split('\\n\\n').map(function(para){return '<p style="margin:0 0 10px;font-size:13.5px;line-height:1.78;color:#4a463f">'+para.split('\\n').join('<br>')+'</p>';}).join('');
   var img=n.img?'<a href="'+esc(n.img)+'" target="_blank" rel="noopener" style="display:block;margin-top:8px"><img src="'+esc(n.img)+'" alt="" loading="lazy" style="max-width:420px;width:100%;height:auto;border-radius:10px;border:1px solid #ececec"></a>':'';
   var lnk=n.link?'<a href="'+esc(n.link)+'" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;font-size:13.5px;font-weight:700;color:#fff;background:var(--accent);border-radius:10px;padding:10px 20px;text-decoration:none">'+esc(n.linkLabel||'바로가기 →')+'</a>':'';
   body='<div style="padding:0 20px 18px;border-top:1px solid #f4f2ec">'+bodyText+img+lnk+'</div>';
  }
  return '<div style="'+(n.always?'background:#eef7f1;border:1.5px solid #2E7D5A':'background:#fff;border:1px solid var(--line)')+';border-radius:14px;overflow:hidden'+(pos<arr.length-1?';margin-bottom:10px':'')+'">'+head+body+'</div>';
 }).join('');
 return '<div style="display:flex;margin-bottom:10px">'+sortBtn('notice')+'</div>'+cards;
}
function renderCenter(){var s=state.sec,h;
 if(s==='home'||s==='news')h=newsHTML();else if(s==='notice')h=noticeHTML();else if(s==='pet')h=petHTML();else if(s==='docs')h=docsHTML();
 else if(s==='stmt')h=stmtHTML();else if(s==='opin')h=opinHTML();else if(s==='labor')h=laborHTML();else if(s==='guide')h=guideHTML();else h=newsHTML();
 var center=document.getElementById('center');PTBuzz.unmount(center);center.innerHTML=h;if(state.sec==='opin'){PTBuzz.mount(center,DATA.buzz||{},state,renderCenter);try{if(window.__renderD3Cloud)window.__renderD3Cloud();}catch(_){}}
}
function renderRail(){
 var VP=(DATA.petitions||[]).filter(_pvis);var pets=VP.map(function(p,i){var strong=i===0;
  return '<a href="'+esc(p.url)+'" target="_blank" rel="noopener" style="display:block;padding:10px 0'+(i<VP.length-1?';border-bottom:1px solid #f1efe9':'')+';text-decoration:none;color:inherit">'
   +'<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><span style="font-size:10px;font-weight:700;border-radius:4px;padding:2px 6px;'+(strong?'color:#fff;background:var(--accent)':'color:#7a746c;background:#f0ece5')+'">D-'+p.dday+'</span><span style="font-size:11px;color:var(--sub)">'+esc(p.count)+'명 · '+p.pct+'%</span></div>'
   +'<p style="margin:0 0 7px;font-size:12px;line-height:1.45;font-weight:500">'+esc(p.title)+'</p>'
   +'<div style="height:4px;border-radius:3px;background:#ededed;overflow:hidden"><div style="width:'+p.pct+'%;height:100%;background:'+(strong?'var(--accent)':'#8a857c')+'"></div></div></a>';}).join('');
 var NN=(DATA.notices||[]).filter(_nvis).slice(0,5);
 var noticeRows=NN.length?NN.map(function(n,i){return '<a href="#" data-nav="notice" style="display:flex;align-items:flex-start;gap:8px;padding:9px 0'+(i<NN.length-1?';border-bottom:1px solid #f1efe9':'')+';text-decoration:none;color:inherit">'
   +'<span style="flex:none;width:54px;box-sizing:border-box;text-align:center;white-space:nowrap;font-size:10px;font-weight:700;color:#fff;background:'+esc(n.color||'#555')+';border-radius:4px;padding:2px 4px;line-height:1.5">'+esc(n.badge)+'</span>'
   +'<span style="flex:1;min-width:0;font-size:12px;line-height:1.5;color:#3a372f">'+(/\\d/.test(n.date)?'<b style="color:#1a1a1a">'+esc(n.date)+'</b> ':'')+esc(n.title).split('\\n').join('<br>')+'</span></a>';}).join(''):'';
 var yt=DATA.youtube;
 var ytBox=yt&&yt.url?'<div style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px">'
  +'<div style="display:flex;align-items:center;gap:7px;margin-bottom:10px"><span style="width:6px;height:6px;border-radius:50%;background:#e23b2e"></span><h3 style="margin:0;font-weight:700;font-size:13px">'+esc(yt.title||'관리급여 관련 유튜브')+'</h3></div>'
  +'<a href="'+esc(yt.url)+'" target="_blank" rel="noopener" style="display:block;position:relative;border-radius:10px;overflow:hidden;text-decoration:none">'
  +'<img src="'+esc(yt.thumb)+'" alt="'+esc(yt.title||'')+'" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#000">'
  +'<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span style="width:46px;height:46px;border-radius:50%;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" fill="#fff" style="width:20px;height:20px;margin-left:2px"><path d="M8 5v14l11-7z"/></svg></span></span>'
  +'</a></div>':'';
 var LNK=function(color,tag,label,time,url){return '<a href="'+url+'" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:9px;border:1px solid var(--line);background:#faf9f6;color:#1a1a1a;font-size:12.5px;font-weight:600;text-decoration:none"><span style="flex:none;width:42px;text-align:center;font-size:9.5px;font-weight:800;color:#fff;background:'+color+';border-radius:4px;padding:3px 2px;line-height:1.25">'+tag+'</span><span style="flex:1;min-width:0">'+label+' <span style="color:var(--sub);font-weight:500">· '+time+'</span></span><span style="flex:none;color:var(--sub)">→</span></a>';};
 var surveyBox='<div style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px"><div style="display:flex;align-items:center;gap:7px;margin-bottom:10px"><span style="width:6px;height:6px;border-radius:50%;background:#0289A4"></span><h3 style="margin:0;font-weight:700;font-size:13px">지금 하실 수 있는 일 4가지</h3></div><img data-img="img/poster_survey4.png" src="img/poster_survey4.png" alt="설문·참여 포스터" loading="lazy" style="display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--line);cursor:zoom-in;margin-bottom:11px"><div style="display:flex;flex-direction:column;gap:7px">'+LNK('#D8483A','집회','집회 참여 조사','1분','https://naver.me/Gpr2EXFj')+LNK('#3A6EA5','치료사','치료사 고용 피해','5분','https://naver.me/IgMhpn5i')+LNK('#0289A4','환자','환자 피해 조사','2분','https://naver.me/xF4Ex3F5')+LNK('#2E7D5A','카페','카페 가입','30초','https://cafe.naver.com/onpta')+'</div></div>';
 document.getElementById('rail').innerHTML=
  ytBox
  +surveyBox
  +'<div style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px"><h3 style="margin:0'+(noticeRows?' 0 6px':'')+';font-weight:700;font-size:13px">공지사항</h3>'+noticeRows+'</div>'
  +(pets?'<div style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px"><div style="display:flex;align-items:center;gap:7px;margin-bottom:10px"><span style="width:6px;height:6px;border-radius:50%;background:var(--accent)"></span><h3 style="margin:0;font-weight:700;font-size:13px">진행 중 청원</h3></div>'+pets+'</div>':'');
}
function renderLB(){
 var el=document.getElementById('lb');
 if(state.imgLB){el.innerHTML='<div data-lbx="1" style="position:fixed;inset:0;z-index:200;background:rgba(20,18,15,.92);display:flex;flex-direction:column;overflow:auto;padding:0 0 40px"><div style="position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px;background:rgba(20,18,15,.55);backdrop-filter:blur(6px)"><span style="color:rgba(255,255,255,.85);font-size:12.5px;font-weight:600">클릭하면 원본 크기로 볼 수 있어요 · 바깥을 누르면 닫힘</span><span style="display:flex;align-items:center;gap:8px"><a href="'+state.imgLB+'" download onclick="event.stopPropagation()" style="border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.16);color:#fff;font-size:13px;font-weight:700;padding:8px 16px;border-radius:8px;cursor:pointer;text-decoration:none">⭳ 이미지 저장</a><button data-lbx="1" style="border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#fff;font-size:13px;font-weight:700;padding:8px 16px;border-radius:8px;cursor:pointer">닫기 ✕</button></span></div><div style="display:flex;justify-content:center;padding:4px 12px"><img src="'+state.imgLB+'" alt="" style="max-width:min(1100px,97vw);width:100%;height:auto;border-radius:6px;box-shadow:0 12px 40px rgba(0,0,0,.4)" onclick="event.stopPropagation()"></div></div>';return;}
 if(state.lb==null||!DATA.stmts[state.lb]){el.innerHTML='';return;}
 var s=DATA.stmts[state.lb];
 var imgs=(s.pages||[]).map(function(p){return '<img src="'+p+'" alt="" style="max-width:min(840px,94vw);width:100%;height:auto;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.4);margin-bottom:14px" onclick="event.stopPropagation()">';}).join('');
 el.innerHTML='<div data-lbx="1" style="position:fixed;inset:0;z-index:200;background:rgba(20,18,15,.9);display:flex;flex-direction:column;overflow-y:auto;padding:0 0 40px">'
  +'<div style="position:sticky;top:0;display:flex;align-items:center;gap:10px;padding:14px 20px;background:rgba(20,18,15,.7);backdrop-filter:blur(6px)"><span style="color:#fff;font-weight:700;font-size:15px">'+esc(s.org)+'</span><span style="flex:1"></span><button data-lbx="1" style="border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font-size:13px;font-weight:700;padding:7px 15px;border-radius:8px;cursor:pointer">닫기 ✕</button></div>'
  +'<div style="display:flex;flex-direction:column;align-items:center;padding:22px 16px">'+imgs+'</div></div>';
}
function render(){renderNav();renderCenter();renderRail();renderLB();applyHero();var _g=document.getElementById('grid'),_r=document.getElementById('rail');if(_g&&_r){var _w=(state.sec==='guide'||state.sec==='labor');_g.style.gridTemplateColumns=_w?'minmax(0,1fr)':'minmax(0,1fr) 316px';_r.style.display=_w?'none':'';}}
document.addEventListener('click',function(e){
 var t=e.target.closest?e.target.closest('[data-nav],[data-chan],[data-gmode],[data-gsub],[data-gsec],[data-gcols],[data-nopen],[data-sort],[data-stmt-topic],[data-more],[data-img],[data-act],[data-lb],[data-lbx],[data-labor-view],[data-labor-map]'):null;
 if(!t)return;
 if(t.hasAttribute('data-lbx')){state.lb=null;state.imgLB=null;renderLB();return;}
 if(t.hasAttribute('data-lb')){e.preventDefault();state.lb=+t.getAttribute('data-lb');renderLB();return;}
 if(t.hasAttribute('data-img')){e.preventDefault();state.imgLB=t.getAttribute('data-img');renderLB();return;}
 if(t.hasAttribute('data-nav')){e.preventDefault();var section=t.getAttribute('data-nav');if(location.hash==='#'+section){state.sec=section;render();}else location.hash=section;return;}
 if(t.hasAttribute('data-labor-view')){state.laborView=t.getAttribute('data-labor-view');renderCenter();var activeTab=document.querySelector('[data-labor-view="'+state.laborView+'"]');if(activeTab)activeTab.focus();return;}
 if(t.hasAttribute('data-labor-map')){state.laborMapRegion=t.getAttribute('data-labor-map');[].slice.call(document.querySelectorAll('[data-labor-map]')).forEach(function(b){var active=b.getAttribute('data-labor-map')===state.laborMapRegion;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active?'true':'false');});var panel=document.getElementById('laborMapPanel');if(panel)panel.innerHTML=laborMapPanelHTML(state.laborMapRegion);t.focus();return;}
 if(t.hasAttribute('data-chan')){state.channel=t.getAttribute('data-chan');state.newsN=10;renderCenter();return;}
 if(t.hasAttribute('data-gmode')){state.gmode=t.getAttribute('data-gmode');state.gsub=0;state.gsec=0;renderCenter();return;}
 if(t.hasAttribute('data-gsub')){state.gsub=+t.getAttribute('data-gsub');state.gsec=0;renderCenter();return;}
 if(t.hasAttribute('data-gsec')){var k=+t.getAttribute('data-gsec');state.gsec=state.gsec===k?-1:k;renderCenter();return;}
 if(t.hasAttribute('data-gcols')){state.gcols=+t.getAttribute('data-gcols');renderCenter();return;}
 if(t.hasAttribute('data-nopen')){var ni=+t.getAttribute('data-nopen');state.nOpen[ni]=!state.nOpen[ni];renderCenter();return;}
 if(t.hasAttribute('data-more')){state.newsN=(state.newsN||10)+10;renderCenter();return;}
 if(t.hasAttribute('data-sort')){var sk=t.getAttribute('data-sort');if(state.sort)state.sort[sk]=(state.sort[sk]==='old'?'new':'old');if(sk==='news')state.newsN=10;renderCenter();return;}
 if(t.hasAttribute('data-stmt-topic')){var tp=t.getAttribute('data-stmt-topic');state.stmtTopic=state.stmtTopic===tp?'':tp;renderCenter();return;}
 if(t.hasAttribute('data-act')){var a=t.getAttribute('data-act');
  if(a==='buzzsubject'){state.buzzSubject=t.getAttribute('data-subject');state.buzzKw='';state.buzzPickerOpen=false;}
  else if(a==='buzzview'){state.buzzView=t.getAttribute('data-view');}
  else if(a==='buzzper'){state.buzzPeriod=t.getAttribute('data-per');}
  else if(a==='buzzmetric'){state.buzzMetric=t.getAttribute('data-met');}
  else if(a==='buzzsent'){state.buzzSentCh=t.getAttribute('data-sch');}
  else if(a==='buzzwordper'){state.buzzWordPeriod=t.getAttribute('data-period');}
  else return;
  renderCenter();return;}
});
document.addEventListener('change',function(e){if(!e.target||!e.target.hasAttribute)return;if(e.target.hasAttribute('data-labor-region')){state.laborRegion=e.target.value;renderCenter();}else if(e.target.hasAttribute('data-buzz-end')){state.buzzEnd=e.target.value;renderCenter();document.querySelector('[data-buzz-end]').focus();}else if(e.target.hasAttribute('data-buzz-detail')){state.buzzKw=e.target.value;renderCenter();document.querySelector('[data-buzz-detail]').focus();}});
document.addEventListener('keydown',function(e){if(e.target&&e.target.hasAttribute&&e.target.hasAttribute('data-labor-view')&&['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)>=0){e.preventDefault();var next=e.key==='Home'?'map':(e.key==='End'?'list':(state.laborView==='map'?'list':'map'));state.laborView=next;renderCenter();var tab=document.querySelector('[data-labor-view="'+next+'"]');if(tab)tab.focus();return;}if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('labor-map-region')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;}if(e.key==='Escape'&&(state.lb!=null||state.imgLB)){state.lb=null;state.imgLB=null;renderLB();}});
window.addEventListener('hashchange',function(){state.sec=sectionFromHash();render();});
render();
(function(){var hi=[].slice.call(document.querySelectorAll('#hero .hero-img'));if(hi.length<2)return;var dw=document.getElementById('heroDots'),pb=document.getElementById('heroPause');var idx=0,timer=null,playing=true;var PZ='<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';var PL='<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l12 7-12 7z"/></svg>';var dots=hi.map(function(_,i){var b=document.createElement('button');b.className='dot'+(i===0?' on':'');b.type='button';b.setAttribute('aria-label',(i+1)+'번 슬라이드');b.addEventListener('click',function(){go(i);if(playing)start();});return b;});if(dw)dots.forEach(function(d){dw.appendChild(d);});function go(n){hi[idx].classList.remove('on');dots[idx].classList.remove('on');idx=(n+hi.length)%hi.length;hi[idx].classList.add('on');dots[idx].classList.add('on');}function start(){stop();timer=setInterval(function(){go(idx+1);},5000);}function stop(){if(timer){clearInterval(timer);timer=null;}}if(pb){pb.innerHTML=PZ;pb.addEventListener('click',function(){if(playing){playing=false;stop();pb.innerHTML=PL;pb.setAttribute('aria-label','슬라이드 재생');}else{playing=true;start();pb.innerHTML=PZ;pb.setAttribute('aria-label','슬라이드 일시정지');}});}start();})();
(function(){var tipEl=document.createElement('div');tipEl.style.cssText='position:fixed;z-index:250;pointer-events:none;background:#0B0E16;color:#EDEFF5;font-size:11.5px;font-weight:700;padding:6px 10px;border-radius:7px;border:1px solid rgba(255,255,255,.2);box-shadow:0 10px 26px rgba(0,0,0,.6);white-space:nowrap;opacity:0;transition:opacity .12s ease;display:none;left:0;top:0;';document.body.appendChild(tipEl);var curT=null;function show(t){var tip=t.getAttribute('data-tip');if(!tip)return;curT=t;tipEl.textContent=tip;tipEl.style.display='block';var r=t.getBoundingClientRect(),tw=tipEl.offsetWidth,th=tipEl.offsetHeight;var left=r.left+r.width/2-tw/2;left=Math.max(8,Math.min(left,window.innerWidth-tw-8));var top=r.bottom+8;if(top+th>window.innerHeight-8)top=r.top-th-8;if(top<8)top=8;tipEl.style.left=Math.round(left)+'px';tipEl.style.top=Math.round(top)+'px';requestAnimationFrame(function(){tipEl.style.opacity='1';});}function hide(){curT=null;tipEl.style.opacity='0';tipEl.style.display='none';}document.addEventListener('mouseover',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(t&&t!==curT)show(t);});document.addEventListener('mouseout',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(t)hide();});})();
})();`;

const DATA_FILE = process.env.PV === '1' ? 'preview-data.js' : 'data.js';
const BUZZ_FILE = process.env.PV === '1' ? 'preview-data-buzz.js' : 'data-buzz.js';
// Data ships as separate scripts so the HTML stays small and readable text comes first.
// Cloudflare Pages rejects any file over 25 MiB, so buzz history has its own file and
// fields the page never reads stay out (they remain in _news/*.json and buzz_archive).
const COLLECTOR_ONLY = ['topic_evidence', 'search_urls', 'retrieval_status', 'img_checked'];
const pageArticles = articles.map(function (a) {
  const out = Object.assign({}, a);
  COLLECTOR_ONLY.forEach(function (k) { delete out[k]; });
  return out;
});
const pageBuzz = Object.assign({}, BUZZ, { naver: Object.assign({}, BUZZ.naver, { hourly: undefined }) });
const toScript = function (value) { return JSON.stringify(value).replace(/</g, '\\u003c') + ';\n'; };
const DATA_JS = 'var DATA=' + toScript(Object.assign({}, DATA, { articles: pageArticles, buzz: undefined }));
const BUZZ_JS = 'DATA.buzz=' + toScript(pageBuzz);
const HTML = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
  // The old pages.dev address and www keep working but move visitors to the one public address.
  + '<script>(function(h){if(h==="ptnews.pages.dev"||h==="www.ptjoin.com")location.replace("' + SITE + '"+location.pathname+location.search+location.hash)})(location.hostname)</script>'
  + '<link rel="canonical" href="' + SITE + '/">'
  + '<title>PTJoin · PT뉴스 — 물리치료사를 위한 공간</title>'
  + '<meta name="description" content="PTJoin(PT뉴스)은 정책 피해 환자와 물리치료사를 잇는 플랫폼입니다. 재활 교육과 보건정책 뉴스를 함께 제공합니다. PTJoin connects Korean patients affected by health-policy changes with physical therapists, with rehabilitation education and health-policy news. Launched in June 2026. Contact: pyo@ptjoin.com">'
  + '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'PTJoin', alternateName: ['PT뉴스'], url: SITE + '/', email: 'pyo@ptjoin.com', foundingDate: '2026-06', founder: { '@type': 'Person', name: '김경표' }, legalName: '같이움직', taxID: '510-21-94714', areaServed: 'KR', description: 'Platform connecting Korean patients affected by health-policy changes with physical therapists, with rehabilitation education and health-policy news.', sameAs: [SITE + '/about/'] }).replace(/</g, '\\u003c') + '</script>'
  + '<script async src="https://www.googletagmanager.com/gtag/js?id=G-GP4BW3V4TS"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag(\'js\',new Date());gtag(\'config\',\'G-GP4BW3V4TS\');</script>'
  + '<meta property="og:type" content="website"><meta property="og:site_name" content="PTJoin"><meta property="og:url" content="' + SITE + '/">'
  + '<meta property="og:title" content="PT뉴스 · 물리치료사를 위한 공간"><meta property="og:description" content="물리치료사를 위한 공간. 뉴스·공지·청원·성명문·여론·가이드를 한눈에.">'
  + '<meta property="og:image" content="' + SITE + '/img/hero-1.jpg"><meta property="og:image:width" content="1600"><meta property="og:image:height" content="900">'
  + '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="PT뉴스 · 물리치료사를 위한 공간"><meta name="twitter:description" content="물리치료사를 위한 공간. 뉴스·공지·청원·가이드를 한눈에."><meta name="twitter:image" content="' + SITE + '/img/hero-1.jpg">'
  + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
  + '<link rel="icon" href="data:,">'
  + '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500;600;700&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">'
  + '<script src="d3.layout.cloud.min.js"></script>'
  + '<style>' + CSS + '</style></head><body>' + BODY
  + '<script src="' + DATA_FILE + '?v=' + shortHash(DATA_JS) + '"></script><script src="' + BUZZ_FILE + '?v=' + shortHash(BUZZ_JS) + '"></script><script>' + CLIENT + '</script></body></html>';

const OUT = process.env.PV === '1' ? '웹/board/preview.html' : '웹/board/index.html';
fs.mkdirSync('웹/board/img', { recursive: true });
fs.writeFileSync('웹/board/' + DATA_FILE, DATA_JS, 'utf8');
fs.writeFileSync('웹/board/' + BUZZ_FILE, BUZZ_JS, 'utf8');
fs.writeFileSync(OUT, HTML, 'utf8');
fs.writeFileSync('웹/board/sitemap.xml', SITEMAP, 'utf8');
fs.writeFileSync('웹/board/llms.txt', LLMS_TXT, 'utf8');
fs.writeFileSync('웹/board/404.html', NOT_FOUND_HTML, 'utf8');
GUIDE_PAGES.forEach(function (g) {
  fs.mkdirSync('웹/board/guide/' + g.slug, { recursive: true });
  fs.writeFileSync('웹/board/guide/' + g.slug + '/index.html', guidePageHTML(g), 'utf8');
});
console.log('생성:', OUT, (HTML.length / 1024).toFixed(0) + 'KB', DATA_FILE, (DATA_JS.length / 1024).toFixed(0) + 'KB', BUZZ_FILE, (BUZZ_JS.length / 1024).toFixed(0) + 'KB', 'guides', GUIDE_PAGES.length);
console.log('articles:', articles.length, '(ko', ko.length, 'press', press.length, 'insure', insure.length, ') stmts:', stmts.length);
