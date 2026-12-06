// 전역일 계산 — 확인일 2026-12-06
// 복무기간: 병무청 병역이행안내(육군·해병 18, 해군 20, 공군 21, 상근예비역 18, 사회복무요원 21, 대체복무요원 36개월)
// 병역법 제18조①: 입영한 날부터 복무(첫날 산입), ③: 형 집행·군기교육·복무이탈 일수는 불산입
// 민법 제160조: 월 단위는 기산일 해당일의 전일에 만료, 최종 월에 해당일이 없으면 그 월 말일에 만료
var KINDS = {
  army: ['육군', 18], marine: ['해병대', 18], navy: ['해군', 20], air: ['공군', 21],
  reserve: ['상근예비역', 18], social: ['사회복무요원', 21], alt: ['대체복무요원', 36]
};
var DAY = 864e5;
function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); } // m: 1~12
function parse(s) { var a = s.split('-').map(Number); return { y: a[0], m: a[1], d: a[2], t: Date.UTC(a[0], a[1] - 1, a[2]) }; }
function fmt(t) { var x = new Date(t); return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0'); }
function endDate(start, months) {
  var s = parse(start), k = s.m - 1 + months, Y = s.y + Math.floor(k / 12), M = k % 12 + 1;
  return s.d <= dim(Y, M) ? Date.UTC(Y, M - 1, s.d) - DAY : Date.UTC(Y, M - 1, dim(Y, M)); // 해당일 없으면 그 달 말일
}
function discharge(start, months, ref, extraDays) {
  var s = parse(start).t, r = parse(ref).t, e = endDate(start, months) + (extraDays || 0) * DAY;
  var total = (e - s) / DAY + 1, served = Math.min(Math.max((r - s) / DAY + 1, 0), total);
  return {
    end: fmt(e), total: total, served: served, left: Math.max((e - r) / DAY, 0),
    dday: (e - r) / DAY, pct: Math.floor(served / total * 1000) / 10, // 소수 첫째 자리 버림
    started: r >= s, done: r > e
  };
}
if (typeof module !== 'undefined') module.exports = { discharge: discharge, KINDS: KINDS };

// 검증: node discharge.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert'), x;
  // 2026-01-05 육군 18개월 → 2027-07-04 (해당일 2027-07-05의 전날)
  x = discharge('2026-01-05', 18, '2026-12-06'); a.strictEqual(x.end, '2027-07-04'); a.strictEqual(x.served, 336); a.strictEqual(x.dday, 210);
  a.strictEqual(x.total, 546); a.strictEqual(x.pct, 61.5);
  // 병무청: '20.6.2 입영자부터 18개월 → 2021-12-01
  a.strictEqual(discharge('2020-06-02', 18, '2020-06-02').end, '2021-12-01');
  // 해군 20, 공군 21, 대체 36
  a.strictEqual(discharge('2026-03-02', 20, '2026-03-02').end, '2027-11-01');
  a.strictEqual(discharge('2026-03-02', 21, '2026-03-02').end, '2027-12-01');
  a.strictEqual(discharge('2026-03-02', 36, '2026-03-02').end, '2029-03-01');
  // 말일 입영: 2025-08-31 + 18개월 → 2027-02-31 없음 → 2월 말일 (민법 160조③)
  a.strictEqual(discharge('2025-08-31', 18, '2026-01-01').end, '2027-02-28');
  a.strictEqual(discharge('2026-08-31', 18, '2026-09-01').end, '2028-02-29'); // 윤년 2월엔 29일이 해당일 아님 → 말일 29일
  a.strictEqual(discharge('2026-08-29', 18, '2026-09-01').end, '2028-02-28'); // 2028-02-29 존재 → 전날
  a.strictEqual(discharge('2026-01-01', 18, '2026-01-01').end, '2027-06-30'); // 1일 입영 → 전달 말일
  // 불산입 5일 → 5일 늦게
  a.strictEqual(discharge('2026-01-05', 18, '2026-12-06', 5).end, '2027-07-09');
  // 입영 전·전역 후 경계
  x = discharge('2027-01-05', 18, '2026-12-06'); a.strictEqual(x.served, 0); a.ok(!x.started);
  x = discharge('2026-01-05', 18, '2027-07-04'); a.strictEqual(x.dday, 0); a.strictEqual(x.pct, 100); a.ok(!x.done);
  a.ok(discharge('2026-01-05', 18, '2027-07-05').done);
  console.log('ok 전역일 검증 통과');
}
