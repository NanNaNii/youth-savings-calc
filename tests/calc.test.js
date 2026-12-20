/* ============================================================
   2026 청년미래적금·ISA 만기 비교 계산기 — 계산 검증 스크립트
   실행 (Node):    node tests/calc.test.js
   실행 (Python):  python3 tests/run_tests.py
   외부 패키지 없이 돌아갑니다.
   ============================================================ */
(function () {
  'use strict';

  var YC = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('../assets/app.js')
    : globalThis.YC;

  var OUT = [];
  var passed = 0;

  function log(line) {
    OUT.push(line);
    if (typeof console !== 'undefined' && console.log) console.log(line);
  }

  function fail(message) {
    throw new Error(message);
  }

  function show(v) {
    if (Array.isArray(v)) return JSON.stringify(v);
    return String(v);
  }

  function check(label, actual, expected) {
    if (actual !== expected) {
      fail(label + ': 기대값 ' + show(expected) + ', 실제값 ' + show(actual));
    }
    passed += 1;
    log('  ✓ ' + label + ' → ' + show(actual));
  }

  function ok(cond, label, extra) {
    if (!cond) fail(label + (extra !== undefined ? ' (' + show(extra) + ')' : ''));
    passed += 1;
    log('  ✓ ' + label + (extra !== undefined ? ' → ' + show(extra) : ''));
  }

  function group(name) {
    log('');
    log('[' + name + ']');
  }

  /* ------------------------------------------------------------
     1. 표시 도우미
     ------------------------------------------------------------ */
  group('표시 도우미');
  check('won(1234567)', YC.won(1234567), '1,234,567');
  check('won(0)', YC.won(0), '0');
  check('eokText(36000000)', YC.eokText(36000000), '3,600만 원');
  check('eokText(75000000)', YC.eokText(75000000), '7,500만 원');
  check('eokText(100000000)', YC.eokText(100000000), '1억 원');
  check('eokText(125000000)', YC.eokText(125000000), '1억 2,500만 원');
  check('eokText(300000000)', YC.eokText(300000000), '3억 원');
  check('pctText(13.23)', YC.pctText(13.23), '13.2%');
  check('pctText(18.18)', YC.pctText(18.18), '18.2%');
  check('pctText(14.41)', YC.pctText(14.41), '14.4%');
  check('monthsFactor10(36)', YC.monthsFactor10(36), 555);
  check('monthsFactor10(60)', YC.monthsFactor10(60), 1525);
  check('militaryMonths(2, 3)', YC.militaryMonths(2, 3), 27);
  check('militaryMonths(6, 11) → 72개월 상한', YC.militaryMonths(6, 11), 72);
  check('militaryMonths(10, 0) → 72개월 상한', YC.militaryMonths(10, 0), 72);

  /* ------------------------------------------------------------
     2. 나이·병역 계산
     ------------------------------------------------------------ */
  group('나이·병역 계산 (만 19~34세, 병역 최대 6년 차감)');
  check('2007년생 → 19세, 가입 가능', YC.calcAge({ birthYear: 2007 }).eligible, true);
  check('2008년생 → 18세, 가입 불가', YC.calcAge({ birthYear: 2008 }).eligible, false);
  check('1992년생 → 34세, 가입 가능', YC.calcAge({ birthYear: 1992 }).eligible, true);
  check('1991년생 → 35세, 가입 불가', YC.calcAge({ birthYear: 1991 }).eligible, false);
  check('1991년생 + 병역 1개월 → 34세, 가입 가능', YC.calcAge({ birthYear: 1991, milMonths: 1 }).eligible, true);
  check('1990년생 → 36세, 가입 불가', YC.calcAge({ birthYear: 1990 }).eligible, false);
  check('1990년생 + 병역 6년 → 30세, 가입 가능', YC.calcAge({ birthYear: 1990, milYears: 6 }).eligible, true);
  check('1990년생 + 병역 6년 → 유효 나이 30세', YC.calcAge({ birthYear: 1990, milYears: 6 }).effectiveAgeYears, 30);
  var age95 = YC.calcAge({ birthYear: 1995, milYears: 2, milMonths: 3 });
  check('1995년생 + 병역 2년 3개월 → 28세', age95.effectiveAgeYears, 28);
  check('1995년생 + 병역 2년 3개월 → 9개월', age95.effectiveAgeExtraMonths, 9);
  check('1995년생 + 병역 2년 3개월 → 가입 가능', age95.eligible, true);
  check('출생연도 미입력 → known false', YC.calcAge({}).known, false);
  check('출생연도 미입력 → eligible false', YC.calcAge({}).eligible, false);
  check('1950년생 → 가입 불가', YC.calcAge({ birthYear: 1950 }).eligible, false);

  /* ------------------------------------------------------------
     3. 입력 정리
     ------------------------------------------------------------ */
  group('입력 정리 (normalizeInput)');
  check('소상공인 → 매출(sales) 기준', YC.normalizeInput({ job: 'small', incomeKind: 'comprehensive' }).incomeKind, 'sales');
  check('맞벌이 기본값 false', YC.normalizeInput({}).doubleIncome, false);
  check('가구소득 문자열 "150" → 150', YC.normalizeInput({ householdBand: '150' }).householdBand, 150);
  check('가구소득 잘못된 값 → 200', YC.normalizeInput({ householdBand: '123' }).householdBand, 200);
  check('월 납입 80만 원 → 70만 원 상한', YC.normalizeInput({ monthly: 800000 }).monthly, 700000);
  check('금리 미입력 → 7%', YC.normalizeInput({}).youthRate, 7);
  check('비교 수익률 미입력 → 5%', YC.normalizeInput({}).compareRate, 5);
  check('금리 30% → 20% 상한', YC.normalizeInput({ youthRate: '30' }).youthRate, 20);
  check('ISA 유형 기본 general', YC.normalizeInput({ isaType: 'x' }).isaType, 'general');
  check('ISA 유형 seomin 유지', YC.normalizeInput({ isaType: 'seomin' }).isaType, 'seomin');

  /* ------------------------------------------------------------
     4. 가입 유형 판정
     ------------------------------------------------------------ */
  group('가입 유형 판정 — 우대형·일반형·비과세 전용·미대상');

  function typeOf(overrides) {
    var base = {
      birthYear: 1995, job: 'sme', incomeKind: 'gross', income: 32000000,
      householdBand: 150, doubleIncome: false
    };
    for (var k in overrides) {
      if (Object.prototype.hasOwnProperty.call(overrides, k)) base[k] = overrides[k];
    }
    return YC.evaluateEligibility(YC.normalizeInput(base));
  }

  var baseElig = typeOf({});
  check('중소기업·총급여 3,200만·가구 150% → 우대형', baseElig.type, 'pref');
  check('우대형 라벨', baseElig.typeLabel, '우대형 12%');
  check('우대형 매칭률 0.12', baseElig.matchRate, 0.12);
  check('우대형 joinable true', baseElig.joinable, true);

  var genJob = typeOf({ job: 'general', income: 35000000 });
  check('일반 직장인 총급여 3,500만 → 일반형', genJob.type, 'general');
  check('일반형 라벨', genJob.typeLabel, '일반형 6%');
  check('일반형 매칭률 0.06', genJob.matchRate, 0.06);
  check('일반형 사유 job', genJob.generalReason, 'job');

  var genHouse = typeOf({ income: 35000000, householdBand: 200 });
  check('중소기업 3,500만·가구 200% → 일반형', genHouse.type, 'general');
  check('일반형 사유 household', genHouse.generalReason, 'household');

  var prefEdge = typeOf({ income: 36000000 });
  check('우대형 소득 경계 3,600만 → 우대형', prefEdge.type, 'pref');
  var genEdge = typeOf({ income: 36000001, householdBand: 200 });
  check('총급여 3,600만 1원 초과 → 일반형', genEdge.type, 'general');
  check('일반형 사유 income', genEdge.generalReason, 'income');

  check('총급여 6,000만·가구 200% → 일반형', typeOf({ income: 60000000, householdBand: 200 }).type, 'general');
  var taxfree1 = typeOf({ income: 60000001, householdBand: 200 });
  check('총급여 6,000만 1원 초과 → 비과세 전용', taxfree1.type, 'taxfree');
  check('비과세 전용 라벨', taxfree1.typeLabel, '비과세 전용');
  check('비과세 전용 매칭률 0', taxfree1.matchRate, 0);
  check('비과세 전용 joinable true', taxfree1.joinable, true);
  check('총급여 7,500만 경계 → 비과세 전용', typeOf({ income: 75000000, householdBand: 200 }).type, 'taxfree');
  var overIncome = typeOf({ income: 75000001, householdBand: 200 });
  check('총급여 7,500만 1원 초과 → 미대상', overIncome.type, 'none');
  check('미대상 joinable false', overIncome.joinable, false);
  check('미대상 사유에 가입 상한 포함', overIncome.reasons.join(' ').indexOf('가입 상한') >= 0, true);

  check('가구 250%·비맞벌이 → 미대상', typeOf({ job: 'general', income: 32000000, householdBand: 250 }).type, 'none');
  check('가구 250%·비맞벌이 → 사유에 가구 포함', typeOf({ job: 'general', income: 32000000, householdBand: 250 }).reasons.join(' ').indexOf('가구') >= 0, true);
  check('중소기업 3,200만·가구 200%·맞벌이 → 우대형', typeOf({ householdBand: 200, doubleIncome: true }).type, 'pref');
  check('중소기업 3,200만·가구 250%·맞벌이 → 일반형', typeOf({ householdBand: 250, doubleIncome: true }).type, 'general');
  check('일반 직장인 3,200만·가구 250%·맞벌이 → 일반형', typeOf({ job: 'general', income: 32000000, householdBand: 250, doubleIncome: true }).type, 'general');
  check('일반 직장인 6,500만·가구 250%·맞벌이 → 비과세 전용', typeOf({ job: 'general', income: 65000000, householdBand: 250, doubleIncome: true }).type, 'taxfree');
  check('일반 직장인 6,500만·가구 250%·비맞벌이 → 미대상', typeOf({ job: 'general', income: 65000000, householdBand: 250 }).type, 'none');

  /* 종합소득 */
  check('종합소득 2,600만 경계 → 우대형', typeOf({ incomeKind: 'comprehensive', income: 26000000 }).type, 'pref');
  check('종합소득 2,600만 1원 초과 → 일반형', typeOf({ incomeKind: 'comprehensive', income: 26000001, householdBand: 200 }).type, 'general');
  check('종합소득 4,800만 경계 → 일반형', typeOf({ incomeKind: 'comprehensive', income: 48000000, householdBand: 200 }).type, 'general');
  check('종합소득 4,800만 1원 초과 → 비과세 전용', typeOf({ incomeKind: 'comprehensive', income: 48000001, householdBand: 200 }).type, 'taxfree');
  check('종합소득 6,300만 경계 → 비과세 전용', typeOf({ incomeKind: 'comprehensive', income: 63000000, householdBand: 200 }).type, 'taxfree');
  check('종합소득 6,300만 1원 초과 → 미대상', typeOf({ incomeKind: 'comprehensive', income: 63000001, householdBand: 200 }).type, 'none');

  /* 소상공인 */
  check('소상공인 매출 1억 경계 → 우대형', typeOf({ job: 'small', income: 100000000 }).type, 'pref');
  check('소상공인 매출 1억 1원 초과 → 일반형', typeOf({ job: 'small', income: 100000001, householdBand: 200 }).type, 'general');
  check('소상공인 매출 3억 경계 → 일반형', typeOf({ job: 'small', income: 300000000, householdBand: 200 }).type, 'general');
  check('소상공인 매출 3억 1원 초과 → 미대상', typeOf({ job: 'small', income: 300000001, householdBand: 200 }).type, 'none');
  check('소상공인 매출 1억·가구 200%·비맞벌이 → 일반형', typeOf({ job: 'small', income: 100000000, householdBand: 200 }).type, 'general');
  check('소상공인 매출 1억·가구 200%·맞벌이 → 우대형', typeOf({ job: 'small', income: 100000000, householdBand: 200, doubleIncome: true }).type, 'pref');

  /* 나이·미입력 */
  var ageFail = typeOf({ birthYear: 1990 });
  check('1990년생(36세)·병역 없음 → 미대상', ageFail.type, 'none');
  check('나이 사유 포함', ageFail.reasons.join(' ').indexOf('나이') >= 0, true);
  check('1990년생 + 병역 2년 → 34세 우대형', typeOf({ birthYear: 1990, milYears: 2 }).type, 'pref');
  var unknown = YC.evaluateEligibility(YC.normalizeInput({}));
  check('입력 없음 → unknown', unknown.type, 'unknown');
  check('unknown 라벨', unknown.typeLabel, '조건 입력');
  check('unknown joinable false', unknown.joinable, false);
  check('체크 항목 4개', baseElig.checks.length, 4);
  check('체크 key 순서', [baseElig.checks[0].key, baseElig.checks[1].key, baseElig.checks[2].key, baseElig.checks[3].key].join(','), 'age,income,job,house');
  ok(baseElig.notes.join(' ').indexOf('우대형(12%)') >= 0, '우대형 안내 문구', baseElig.notes.join(' '));
  ok(typeOf({ job: 'general', income: 35000000 }).notes.join(' ').indexOf('일반형(6%)') >= 0, '일반형 안내 문구');
  ok(taxfree1.notes.join(' ').indexOf('비과세 전용') >= 0, '비과세 전용 안내 문구');
  ok(unknown.notes.join(' ').indexOf('입력하면') >= 0, '미입력 안내 문구');

  /* ------------------------------------------------------------
     5. 청년미래적금 3년 만기 계산
     ------------------------------------------------------------ */
  group('청년미래적금 3년 만기 (단리, 기여금 이자 기본금리 5%)');
  var yPref = YC.calcYouthProduct(500000, 700, 'pref');
  check('우대형 7% 원금', yPref.principal, 18000000);
  check('우대형 7% 월 기여금 60,000', yPref.contributionMonthly, 60000);
  check('우대형 7% 기여금 합계 2,160,000', yPref.contribution, 2160000);
  check('우대형 7% 예금 이자 1,942,500', yPref.depositInterest, 1942500);
  check('우대형 7% 기여금 이자 166,500', yPref.contributionInterest, 166500);
  check('우대형 7% 이자 합계 2,109,000', yPref.interest, 2109000);
  check('우대형 7% 세금 0', yPref.tax, 0);
  check('우대형 7% 만기 22,269,000', yPref.total, 22269000);
  check('우대형 7% 환산 수익률 18.18', yPref.effectivePct, 18.18);

  var yGen = YC.calcYouthProduct(500000, 700, 'general');
  check('일반형 7% 월 기여금 30,000', yGen.contributionMonthly, 30000);
  check('일반형 7% 기여금 합계 1,080,000', yGen.contribution, 1080000);
  check('일반형 7% 기여금 이자 83,250', yGen.contributionInterest, 83250);
  check('일반형 7% 이자 합계 2,025,750', yGen.interest, 2025750);
  check('일반형 7% 만기 21,105,750', yGen.total, 21105750);
  check('일반형 7% 환산 수익률 13.23', yGen.effectivePct, 13.23);

  var yGen8 = YC.calcYouthProduct(500000, 800, 'general');
  check('일반형 8% 예금 이자 2,220,000', yGen8.depositInterest, 2220000);
  check('일반형 8% 만기 21,383,250', yGen8.total, 21383250);
  check('일반형 8% 환산 수익률 14.4%', YC.pctText(yGen8.effectivePct), '14.4%');
  var yPref8 = YC.calcYouthProduct(500000, 800, 'pref');
  check('우대형 8% 만기 22,546,500', yPref8.total, 22546500);
  check('우대형 8% 환산 수익률 19.4%', YC.pctText(yPref8.effectivePct), '19.4%');

  var yTaxfree = YC.calcYouthProduct(500000, 700, 'taxfree');
  check('비과세 전용 기여금 0', yTaxfree.contribution, 0);
  check('비과세 전용 7% 만기 19,942,500', yTaxfree.total, 19942500);
  check('비과세 전용 7% 환산 8.27', yTaxfree.effectivePct, 8.27);

  var y300 = YC.calcYouthProduct(300000, 700, 'general');
  check('일반형 30만 원 7% 원금 10,800,000', y300.principal, 10800000);
  check('일반형 30만 원 7% 만기 12,663,450', y300.total, 12663450);
  var y100 = YC.calcYouthProduct(100000, 700, 'pref');
  check('우대형 10만 원 7% 만기 4,453,800', y100.total, 4453800);
  check('우대형 10만 원 7% 환산 18.18', y100.effectivePct, 18.18);
  check('월 70만 원 요청 → 50만 원 상한', YC.calcYouthProduct(700000, 700, 'pref').monthly, 500000);
  check('월 0원 → 만기 0', YC.calcYouthProduct(0, 700, 'pref').total, 0);
  check('월 0원 → 환산 수익률 0', YC.calcYouthProduct(0, 700, 'pref').effectivePct, 0);
  check('미대상 유형 → 기여금 0', YC.calcYouthProduct(500000, 700, 'none').contribution, 0);

  /* ------------------------------------------------------------
     6. ISA (3년)
     ------------------------------------------------------------ */
  group('ISA 3년 (일반형 200만·서민형 400만 비과세, 초과분 9.9%)');
  var isa5 = YC.calcIsaProduct(500000, 500, 'seomin');
  check('ISA 5% 수익 1,387,500', isa5.interest, 1387500);
  check('ISA 서민형 5% 비과세 한도 4,000,000', isa5.exemptLimit, 4000000);
  check('ISA 서민형 5% 세금 0', isa5.tax, 0);
  check('ISA 서민형 5% 세후이자 1,387,500', isa5.netInterest, 1387500);
  check('ISA 서민형 5% 만기 19,387,500', isa5.total, 19387500);
  check('ISA 서민형 5% 환산 5.91', isa5.effectivePct, 5.91);

  var isa15g = YC.calcIsaProduct(500000, 1500, 'general');
  check('ISA 일반형 15% 수익 4,162,500', isa15g.interest, 4162500);
  check('ISA 일반형 15% 과세 대상 2,162,500', isa15g.taxableInterest, 2162500);
  check('ISA 일반형 15% 세금 214,088', isa15g.tax, 214088);
  check('ISA 일반형 15% 세후이자 3,948,412', isa15g.netInterest, 3948412);
  check('ISA 일반형 15% 만기 21,948,412', isa15g.total, 21948412);
  var isa15s = YC.calcIsaProduct(500000, 1500, 'seomin');
  check('ISA 서민형 15% 과세 대상 162,500', isa15s.taxableInterest, 162500);
  check('ISA 서민형 15% 세금 16,088', isa15s.tax, 16088);
  check('ISA 서민형 15% 만기 22,146,412', isa15s.total, 22146412);
  check('ISA 70만 원 5% 원금 25,200,000', YC.calcIsaProduct(700000, 500, 'general').principal, 25200000);
  check('ISA 70만 원 5% 만기 27,142,500', YC.calcIsaProduct(700000, 500, 'general').total, 27142500);
  check('ISA 80만 원 요청 → 70만 원 상한', YC.calcIsaProduct(800000, 500, 'general').monthly, 700000);

  /* ------------------------------------------------------------
     7. 일반 과세 적금 (3년, 15.4%)
     ------------------------------------------------------------ */
  group('일반 과세 적금 3년 (이자소득세 15.4%)');
  var g5 = YC.calcGeneralProduct(500000, 500);
  check('일반 5% 이자 1,387,500', g5.interest, 1387500);
  check('일반 5% 세금 213,675', g5.tax, 213675);
  check('일반 5% 세후이자 1,173,825', g5.netInterest, 1173825);
  check('일반 5% 만기 19,173,825', g5.total, 19173825);
  check('일반 5% 환산 5', g5.effectivePct, 5);
  var g7 = YC.calcGeneralProduct(500000, 700);
  check('일반 7% 이자 1,942,500', g7.interest, 1942500);
  check('일반 7% 세금 299,145', g7.tax, 299145);
  check('일반 7% 세후이자 1,643,355', g7.netInterest, 1643355);
  check('일반 7% 만기 19,643,355', g7.total, 19643355);
  check('일반 7% 환산 7', g7.effectivePct, 7);
  var g700 = YC.calcGeneralProduct(700000, 500);
  check('일반 70만 원 5% 원금 25,200,000', g700.principal, 25200000);
  check('일반 70만 원 5% 만기 26,843,355', g700.total, 26843355);

  /* ------------------------------------------------------------
     8. 청년도약계좌 5년
     ------------------------------------------------------------ */
  group('청년도약계좌 5년 (소득구간별 기여금, 최대 연 6.0%)');
  var d24 = YC.calcDoakProduct(700000, 24000000);
  check('도약 2,400만 이하 월 기여금 33,000', d24.matchMonthly, 33000);
  check('도약 2,400만 이하 기여금 합계 1,980,000', d24.contribution, 1980000);
  check('도약 2,400만 이하 금리 6.0%', d24.rateBp, 600);
  check('도약 2,400만 이하 예금 이자 6,405,000', d24.depositInterest, 6405000);
  check('도약 2,400만 이하 기여금 이자 301,950', d24.contributionInterest, 301950);
  check('도약 2,400만 이하 만기 50,686,950', d24.total, 50686950);
  check('도약 2,400만 이하 환산 9.6%', YC.pctText(d24.effectivePct), '9.6%');
  var d30 = YC.calcDoakProduct(700000, 30000000);
  check('도약 2,400~3,600만 월 기여금 29,000', d30.matchMonthly, 29000);
  check('도약 2,400~3,600만 기여금 합계 1,740,000', d30.contribution, 1740000);
  check('도약 2,400~3,600만 금리 5.5%', d30.rateBp, 550);
  check('도약 2,400~3,600만 만기 49,854,487', d30.total, 49854487);
  var d40 = YC.calcDoakProduct(700000, 40000000);
  check('도약 3,600~4,800만 월 기여금 25,200', d40.matchMonthly, 25200);
  check('도약 3,600~4,800만 기여금 합계 1,512,000', d40.contribution, 1512000);
  var d50 = YC.calcDoakProduct(700000, 50000000);
  check('도약 4,800~6,000만 월 기여금 21,000', d50.matchMonthly, 21000);
  check('도약 4,800~6,000만 기여금 합계 1,260,000', d50.contribution, 1260000);
  var d65 = YC.calcDoakProduct(700000, 65000000);
  check('도약 6,000~7,500만 기여금 0', d65.matchMonthly, 0);
  check('도약 6,000~7,500만 금리 5.5%', d65.rateBp, 550);
  var d80 = YC.calcDoakProduct(700000, 80000000);
  check('도약 7,500만 초과 기여금 0', d80.matchMonthly, 0);
  ok(d80.bracketLabel.indexOf('초과') >= 0, '도약 7,500만 초과 라벨', d80.bracketLabel);
  check('도약 40만 원·2,400만 이하 월 기여금 24,000', YC.calcDoakProduct(400000, 24000000).matchMonthly, 24000);
  check('도약 40만 원·2,400만 이하 기여금 합계 1,440,000', YC.calcDoakProduct(400000, 24000000).contribution, 1440000);
  check('도약 30만 원·2,400만 이하 월 기여금 18,000', YC.calcDoakProduct(300000, 24000000).matchMonthly, 18000);
  var d32 = YC.calcDoakProduct(500000, 32000000);
  check('도약 50만 원·3,200만 월 기여금 23,000', d32.matchMonthly, 23000);
  check('도약 50만 원·3,200만 만기 35,766,662', d32.total, 35766662);
  check('도약 50만 원·3,200만 환산 8.94', d32.effectivePct, 8.94);
  var d45 = YC.calcDoakProduct(500000, 45000000);
  check('도약 50만 원·4,500만 월 기여금 18,500', d45.matchMonthly, 18500);
  check('도약 50만 원·4,500만 만기 35,458,918', d45.total, 35458918);

  /* ------------------------------------------------------------
     9. 전체 계산 — 샘플 및 옵션
     ------------------------------------------------------------ */
  group('전체 계산 — 샘플(중소기업 청년 / 직장인)');
  var resSme = YC.calcYouthSavings(YC.SAMPLE_PRESETS.sme);
  check('샘플 SME → 우대형', resSme.eligibility.type, 'pref');
  check('샘플 SME 청년미래적금 만기 22,269,000', resSme.youth.total, 22269000);
  check('샘플 SME 환산 수익률 18.18', resSme.youth.effectivePct, 18.18);
  check('샘플 SME ISA 서민형 만기 19,387,500', resSme.isa.total, 19387500);
  check('샘플 SME ISA 유형 seomin', resSme.isa.type, 'seomin');
  check('샘플 SME 일반 적금 만기 19,173,825', resSme.general.total, 19173825);
  check('샘플 SME 도약계좌 5년 35,766,662', resSme.doak.total, 35766662);
  check('샘플 SME 비교 월납입 500,000', resSme.compareMonthly, 500000);
  check('샘플 SME youth capped false', resSme.youth.capped, false);
  check('샘플 SME youth eligible true', resSme.youth.eligible, true);

  var resOffice = YC.calcYouthSavings(YC.SAMPLE_PRESETS.office);
  check('샘플 직장인 → 일반형', resOffice.eligibility.type, 'general');
  check('샘플 직장인 만기 21,105,750', resOffice.youth.total, 21105750);
  check('샘플 직장인 환산 13.23', resOffice.youth.effectivePct, 13.23);
  check('샘플 직장인 도약계좌 5년 35,458,918', resOffice.doak.total, 35458918);

  group('전체 계산 — 납입 한도·ISA 유형·미대상');
  var resFull = YC.calcYouthSavings({
    birthYear: 1995, job: 'general', income: 60000000, householdBand: 200,
    isaType: 'seomin', monthly: 700000, youthRate: 7, compareRate: 5
  });
  check('월 70만 원 요청 → 3년 비교 50만 원 기준', resFull.compareMonthly, 500000);
  check('청년미래적금 월 50만 원 상한', resFull.youth.monthly, 500000);
  check('청년미래적금 capped true', resFull.youth.capped, true);
  check('도약계좌 비교 월 70만 원 반영', resFull.doak.monthly, 700000);
  check('ISA 일반형(서민형 요건 미달 fallback)', resFull.isa.type, 'general');
  check('ISA fallback 플래그', resFull.isa.fellBack, true);
  check('ISA 일반형 비과세 한도 2,000,000', resFull.isa.exemptLimit, 2000000);

  var resSeomin = YC.calcYouthSavings({ birthYear: 1995, job: 'general', income: 45000000, householdBand: 200, isaType: 'seomin' });
  check('총급여 4,500만 → ISA 서민형 유지', resSeomin.isa.type, 'seomin');
  check('ISA 서민형 한도 4,000,000', resSeomin.isa.exemptLimit, 4000000);

  var resNone = YC.calcYouthSavings({ birthYear: 1995, job: 'general', income: 80000000, householdBand: 200 });
  check('총급여 8,000만 → 미대상 youth.eligible false', resNone.youth.eligible, false);
  check('미대상 typeLabel', resNone.eligibility.typeLabel, '미대상');
  var resUnknown = YC.calcYouthSavings({});
  check('입력 없음 → eligibility unknown', resUnknown.eligibility.type, 'unknown');
  check('입력 없음 → youth.eligible false', resUnknown.youth.eligible, false);

  var resSmall = YC.calcYouthSavings({ birthYear: 1995, job: 'small', income: 150000000, householdBand: 150, isaType: 'seomin' });
  check('소상공인 매출 1.5억 → 일반형', resSmall.eligibility.type, 'general');
  check('소상공인 ISA 서민형 선택 유지', resSmall.isa.type, 'seomin');
  check('소상공인 ISA fallback false', resSmall.isa.fellBack, false);

  globalThis.__YC_TEST = { output: OUT.join('\n'), passed: passed };
})();
