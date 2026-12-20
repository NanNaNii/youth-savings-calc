/* ============================================================
   화면 연결 스모크 테스트 (검증 전용)
   dom_shim.js 로 만든 가짜 document 위에서 assets/app.js 를 실행한 뒤,
   실제로 화면 값이 채워지는지 확인합니다.
   실행: python3 tests/run_dom_test.py
   ============================================================ */
(function () {
  'use strict';

  var OUT = [];
  var passed = 0;
  var failed = 0;

  function log(s) { OUT.push(s); }
  function $(id) { return document.getElementById(id); }
  function txt(id) {
    var el = $(id);
    return el ? String(el.textContent) : '(요소 없음: ' + id + ')';
  }
  function ok(cond, label, extra) {
    if (cond) {
      passed += 1;
      log('  ✓ ' + label + (extra ? ' → ' + extra : ''));
    } else {
      failed += 1;
      log('  ✗ ' + label + (extra ? ' → ' + extra : ''));
    }
  }
  function eq(actual, expected, label) {
    ok(String(actual) === String(expected), label, actual + ' (기대 ' + expected + ')');
  }
  function has(actual, needle, label) {
    ok(String(actual).indexOf(needle) >= 0, label, actual);
  }
  function setVal(id, value) {
    var el = $(id);
    el.value = String(value);
    __fire(el, 'input');
    __fire(el, 'change');
  }
  function setCheck(id, value) {
    var el = $(id);
    el.checked = !!value;
    __fire(el, 'change');
  }
  function cls(id) { return String($(id).className || ''); }
  function styleOf(id) {
    var el = $(id);
    return el && el.getAttribute ? String(el.getAttribute('style') || '') : '';
  }

  log('');
  log('[1] 초기 렌더링 (개인 조건 입력 전)');
  eq(txt('r-badge'), '조건 입력', '가입 유형 배지');
  eq(txt('r-total'), '—', '예상 수령액 미표시');
  eq(txt('r-total-label'), '청년미래적금 가입 판정', '결과 제목');
  has(txt('r-summary'), '출생연도와 연 소득을 입력하면', '안내 문구');
  eq(txt('r-principal'), '—', '납입원금 —');
  has(cls('elig-age'), 'is-info', '나이 진단 기본 상태');
  has(cls('elig-income'), 'is-info', '소득 진단 기본 상태');
  ok($('f-sample-status').hidden === true, '샘플 안내 기본 숨김');
  ok($('note-monthly-cap').hidden === true, '월 납입 한도 안내 기본 숨김');
  ok($('note-isa-type').hidden === true, 'ISA 유형 안내 기본 숨김');
  eq(txt('bar-youth-amt'), '조건 입력', '청년미래적금 막대 라벨');
  has(cls('bar-youth-row'), 'is-off', '청년미래적금 막대 비활성');
  eq(txt('c-isa-total'), '19,387,500원', 'ISA 기본 계산(월 50만·5%·일반형)');
  eq(txt('c-gen-total'), '19,173,825원', '일반 적금 기본 계산');
  eq(txt('r-isa-type-label'), '일반형', 'ISA 기본 유형');
  eq($('f-job').value, 'sme', '직종 기본값');
  eq($('f-household').value, '200', '가구소득 기본값');
  eq($('f-monthly').value, '500000', '월 납입 기본값');
  ok($('field-income-kind').hidden === false, '소득 구분 표시');
  eq(txt('label-income'), '연 소득 — 총급여', '소득 라벨 기본값');

  log('');
  log('[2] 중소기업 청년 샘플 불러오기');
  __fire($('f-sample-sme'), 'click');
  eq($('f-birth').value, '1997', '출생연도');
  eq($('f-job').value, 'sme', '직종');
  eq($('f-income').value, '32000000', '총급여');
  eq($('f-household').value, '150', '가구소득');
  eq($('f-monthly').value, '500000', '월 납입');
  eq($('f-youth-rate').value, '7', '청년미래적금 금리');
  eq($('f-compare-rate').value, '5', '비교 수익률');
  eq($('f-isa-type').value, 'seomin', 'ISA 유형');
  ok($('f-sample-status').hidden === false, '샘플 안내 표시');
  has(txt('f-sample-status-text'), '우대형', '샘플 안내 문구');
  eq(txt('r-badge'), '우대형 12%', '우대형 판정');
  eq(txt('r-total-label'), '청년미래적금 3년 만기 예상 수령액', '결과 제목');
  eq(txt('r-total'), '22,269,000', '3년 만기 예상 수령액');
  eq(txt('r-total-unit'), '원', '단위');
  eq(txt('r-principal'), '18,000,000원', '납입원금');
  eq(txt('r-contribution'), '2,160,000원', '정부기여금');
  eq(txt('r-interest'), '2,109,000원', '비과세이자');
  eq(txt('r-effective'), '연 18.2%', '환산 수익률');
  has(txt('r-summary'), '2,160,000원', '요약 — 기여금 216만 원');
  has(txt('r-summary'), '18.2%', '요약 — 환산 수익률');
  has(cls('elig-age'), 'is-ok', '나이 진단 통과');
  has(cls('elig-income'), 'is-ok', '소득 진단 통과');
  has(cls('elig-job'), 'is-ok', '직종 진단 통과');
  has(cls('elig-house'), 'is-ok', '가구소득 진단 통과');
  has(txt('elig-age-text'), '29세', '나이 진단 텍스트');
  has(txt('elig-income-text'), '3,200만 원', '소득 진단 텍스트');
  has(txt('elig-income-text'), '우대형', '우대형 소득 기준 안내');
  has(txt('elig-house-text'), '우대형 요건 충족', '가구소득 진단 텍스트');
  ok($('elig-note').hidden === false, '판정 안내 표시');
  has(txt('elig-note-text'), '우대형(12%)', '판정 안내 문구');

  eq(txt('bar-youth-amt'), '22,269,000원', '청년미래적금 막대 금액');
  eq(txt('bar-isa-amt'), '19,387,500원', 'ISA 막대 금액');
  eq(txt('bar-general-amt'), '19,173,825원', '일반 적금 막대 금액');
  has(styleOf('bar-youth'), 'width: 100%', '청년미래적금 막대 100%');
  has(styleOf('bar-isa'), 'width: 87.1%', 'ISA 막대 87.1%');
  has(styleOf('bar-general'), 'width: 86.1%', '일반 적금 막대 86.1%');
  has(txt('r-youth-note'), '우대형 12%', '표 — 청년미래적금 비고');
  eq(txt('r-isa-type-label'), '서민형', '표 — ISA 서민형');
  has(txt('r-isa-note'), '400만 원', 'ISA 서민형 비과세 한도 안내');
  eq(txt('c-youth-principal'), '18,000,000원', '표 — 청년미래적금 원금');
  eq(txt('c-youth-contribution'), '2,160,000원', '표 — 청년미래적금 기여금');
  eq(txt('c-youth-interest'), '2,109,000원', '표 — 청년미래적금 세후이자');
  eq(txt('c-youth-total'), '22,269,000원', '표 — 청년미래적금 합계');
  eq(txt('c-youth-eff'), '18.2%', '표 — 청년미래적금 환산');
  eq(txt('c-isa-principal'), '18,000,000원', '표 — ISA 원금');
  eq(txt('c-isa-contribution'), '—', '표 — ISA 기여금 없음');
  eq(txt('c-isa-interest'), '1,387,500원', '표 — ISA 세후이자');
  eq(txt('c-isa-total'), '19,387,500원', '표 — ISA 합계');
  eq(txt('c-isa-eff'), '5.9%', '표 — ISA 환산');
  eq(txt('c-gen-principal'), '18,000,000원', '표 — 일반 적금 원금');
  eq(txt('c-gen-interest'), '1,173,825원', '표 — 일반 적금 세후이자');
  eq(txt('c-gen-total'), '19,173,825원', '표 — 일반 적금 합계');
  eq(txt('c-gen-eff'), '5.0%', '표 — 일반 적금 환산');
  has(txt('note-compare'), '7.0%', '비교 가정 문구 — 7%');
  has(txt('note-compare'), '5.0%', '비교 가정 문구 — 5%');
  has(txt('d-youth'), '60,000원 × 36개월', '계산 내역 — 월 기여금 60,000원');
  has(txt('d-youth'), '166,500원', '계산 내역 — 기여금 이자');
  has(txt('d-isa'), '세금 0원', '계산 내역 — ISA 비과세');
  has(txt('d-general'), '213,675원', '계산 내역 — 일반 적금 세금');
  has(txt('d-general'), '15.4%', '계산 내역 — 이자소득세 15.4%');

  eq(txt('roll-doak-total'), '35,766,662', '도약계좌 5년 만기');
  eq(txt('roll-doak-principal'), '30,000,000원', '도약계좌 원금');
  eq(txt('roll-doak-contribution'), '1,380,000원', '도약계좌 기여금');
  eq(txt('roll-doak-interest'), '4,386,662원', '도약계좌 비과세이자');
  eq(txt('roll-doak-eff'), '8.9%', '도약계좌 환산 수익률');
  has(txt('roll-doak-note'), '5.5%', '도약계좌 가정 금리 안내');
  has(txt('roll-doak-note'), '2,400~3,600만 원', '도약계좌 소득구간 안내');
  eq(txt('roll-youth-total'), '22,269,000', '갈아타기 미래적금 만기');
  eq(txt('roll-youth-principal'), '18,000,000원', '갈아타기 미래적금 원금');
  eq(txt('roll-youth-contribution'), '2,160,000원', '갈아타기 미래적금 기여금');
  eq(txt('roll-youth-interest'), '2,109,000원', '갈아타기 미래적금 이자');
  eq(txt('roll-youth-eff'), '18.2%', '갈아타기 미래적금 환산');
  has(txt('roll-note'), '2025년 12월 31일로 종료', '갈아타기 유의사항');

  log('');
  log('[3] 직장인 샘플 불러오기');
  __fire($('f-sample-office'), 'click');
  eq($('f-birth').value, '1998', '출생연도');
  eq($('f-job').value, 'general', '직종');
  eq($('f-income').value, '45000000', '총급여');
  eq($('f-household').value, '200', '가구소득');
  has(txt('f-sample-status-text'), '일반형', '샘플 안내 문구');
  eq(txt('r-badge'), '일반형 6%', '일반형 판정');
  eq(txt('r-total'), '21,105,750', '일반형 3년 만기');
  eq(txt('r-contribution'), '1,080,000원', '일반형 정부기여금');
  eq(txt('r-effective'), '연 13.2%', '일반형 환산 수익률');
  has(cls('elig-job'), 'is-info', '일반 직장인 직종 진단은 안내');
  has(cls('elig-income'), 'is-ok', '소득 진단 통과');
  has(txt('elig-note-text'), '일반형(6%)', '판정 안내 문구');
  eq(txt('c-youth-contribution'), '1,080,000원', '표 — 일반형 기여금');
  eq(txt('c-youth-eff'), '13.2%', '표 — 일반형 환산');
  has(styleOf('bar-youth'), 'width: 100%', '청년미래적금 막대 100%');
  eq(txt('roll-youth-total'), '21,105,750', '갈아타기 미래적금 만기');
  eq(txt('roll-doak-total'), '35,458,918', '직장인 도약계좌 5년 만기');

  log('');
  log('[4] 소득 변경 — 비과세 전용 → 미대상 → 일반형');
  setVal('f-income', '65000000');
  eq(txt('r-badge'), '비과세 전용', '총급여 6,500만 → 비과세 전용');
  eq(txt('r-total'), '19,942,500', '비과세 전용 만기');
  eq(txt('r-contribution'), '0원', '비과세 전용 기여금 0원');
  eq(txt('r-effective'), '연 8.3%', '비과세 전용 환산 수익률');
  has(txt('elig-note-text'), '비과세 전용', '비과세 전용 안내');
  eq(txt('c-youth-total'), '19,942,500원', '표 — 비과세 전용 합계');
  setVal('f-income', '80000000');
  eq(txt('r-badge'), '미대상', '총급여 8,000만 → 미대상');
  eq(txt('r-total'), '가입 불가', '미대상 표시');
  eq(txt('r-total-label'), '청년미래적금 가입 불가', '미대상 제목');
  has(txt('r-summary'), '가입 상한', '미대상 사유 요약');
  has(cls('elig-income'), 'is-fail', '소득 진단 실패');
  eq(txt('bar-youth-amt'), '가입 불가', '막대 — 가입 불가');
  has(cls('bar-youth-row'), 'is-off', '막대 비활성');
  eq(txt('c-youth-total'), '—', '표 — 미대상 합계 없음');
  eq(txt('roll-youth-total'), '가입 불가', '갈아타기 — 가입 불가');
  has(txt('elig-note-text'), '가입 요건을 충족하지 않습니다', '미대상 안내');
  has(txt('d-youth'), '계산하지 않았습니다', '계산 내역 — 미대상');
  setVal('f-income', '45000000');
  eq(txt('r-badge'), '일반형 6%', '총급여 4,500만으로 복귀 → 일반형');
  eq(txt('r-total'), '21,105,750', '복귀 후 만기');

  log('');
  log('[5] 나이·병역 변경');
  __fire($('f-sample-sme'), 'click');
  setVal('f-birth', '1990');
  eq(txt('r-badge'), '미대상', '1990년생(병역 없음) → 미대상');
  has(cls('elig-age'), 'is-fail', '나이 진단 실패');
  has(txt('r-summary'), '나이', '미대상 사유에 나이');
  setVal('f-mil-years', '2');
  eq(txt('r-badge'), '우대형 12%', '1990년생 + 병역 2년 → 34세 우대형');
  has(txt('elig-age-text'), '34세', '유효 나이 34세 표시');
  has(txt('elig-age-text'), '2년 차감', '병역 차감 표시');
  setVal('f-mil-years', '6');
  setVal('f-mil-months', '11');
  has(txt('elig-age-text'), '6년 차감', '병역 6년 11개월 → 72개월 상한');
  has(txt('elig-age-text'), '30세', '유효 나이 30세');
  eq(txt('r-badge'), '우대형 12%', '병역 상한에서도 우대형');
  setVal('f-birth', '1900');
  eq(txt('r-badge'), '미대상', '너무 오래된 출생연도 → 미대상');

  log('');
  log('[6] 월 납입 70만 원 — 한도 안내');
  __fire($('f-sample-sme'), 'click');
  setVal('f-monthly', '700000');
  ok($('note-monthly-cap').hidden === false, '월 납입 한도 안내 표시');
  has(txt('note-monthly-cap-text'), '500,000원', '한도 안내 — 50만 원 기준');
  has(txt('note-monthly-cap-text'), '700,000원', '한도 안내 — 70만 원 기준');
  eq(txt('r-total'), '22,269,000', '청년미래적금은 50만 원 기준 유지');
  eq(txt('roll-youth-total'), '22,269,000', '갈아타기 미래적금 50만 원 기준');
  has(txt('roll-youth-note'), '50만 원까지만 반영', '갈아타기 — 50만 원 상한 안내');
  eq(txt('roll-doak-total'), '49,854,487', '도약계좌는 70만 원 반영');

  log('');
  log('[7] ISA 서민형 요건 미달 → 일반형 자동 전환');
  __fire($('f-sample-office'), 'click');
  eq(txt('r-isa-type-label'), '서민형', '샘플 직장인 ISA 서민형');
  setVal('f-income', '55000000');
  eq(txt('r-badge'), '일반형 6%', '총급여 5,500만 → 일반형');
  eq(txt('r-isa-type-label'), '일반형', '서민형 요건 미달 → 일반형 계산');
  ok($('note-isa-type').hidden === false, 'ISA 유형 안내 표시');
  has(txt('note-isa-type-text'), '서민형 요건', 'ISA 유형 안내 문구');
  has(txt('r-isa-note'), '서민형 요건 미달로 일반형 적용', '표 — ISA 비고');
  eq(txt('c-isa-total'), '19,387,500원', '일반형 ISA 합계(5%·50만 원)');
  setVal('f-isa-type', 'general');
  ok($('note-isa-type').hidden === true, '일반형 선택 시 안내 숨김');

  log('');
  log('[8] 소상공인 전환 — 매출 기준·라벨 변경');
  __fire($('f-reset'), 'click');
  setVal('f-job', 'small');
  ok($('field-income-kind').hidden === true, '소득 구분 숨김');
  has(txt('label-income'), '연 매출액', '매출액 라벨');
  has(txt('hint-income'), '3억 원', '소상공인 힌트');
  setVal('f-birth', '1995');
  setVal('f-income', '150000000');
  setVal('f-household', '150');
  eq(txt('r-badge'), '일반형 6%', '소상공인 매출 1.5억 → 일반형');
  has(cls('elig-job'), 'is-ok', '소상공인 직종 진단 통과');
  has(txt('elig-income-text'), '연매출', '소득 진단 — 연매출');
  setVal('f-income', '300000001');
  eq(txt('r-badge'), '미대상', '소상공인 매출 3억 초과 → 미대상');
  has(cls('elig-job'), 'is-fail', '소상공인 자격 실패');
  has(cls('elig-income'), 'is-fail', '매출 상한 초과');
  has(txt('elig-note-text'), '3억 원', '소상공인 3억 초과 안내');
  setVal('f-job', 'general');
  ok($('field-income-kind').hidden === false, '일반 직장인 → 소득 구분 표시');
  eq(txt('label-income'), '연 소득 — 총급여', '일반 직장인 라벨 복귀');
  setVal('f-income-kind', 'comprehensive');
  eq(txt('label-income'), '연 소득 — 종합소득금액', '종합소득 라벨');
  has(txt('hint-income'), '6,300만 원', '종합소득 힌트');
  setVal('f-income-kind', 'gross');

  log('');
  log('[9] 가구소득 구간·맞벌이 완화');
  __fire($('f-reset'), 'click');
  setVal('f-birth', '1995');
  setVal('f-job', 'sme');
  setVal('f-income', '32000000');
  setVal('f-household', '200');
  eq(txt('r-badge'), '일반형 6%', '가구 200%·비맞벌이 → 일반형');
  has(txt('elig-house-text'), '일반형 요건 충족', '가구 진단 — 일반형 요건');
  setCheck('f-double', true);
  eq(txt('r-badge'), '우대형 12%', '맞벌이 완화 → 우대형');
  has(txt('elig-house-text'), '맞벌이 2인 가구 완화 기준', '맞벌이 안내');
  setVal('f-household', '250');
  eq(txt('r-badge'), '일반형 6%', '맞벌이·가구 250% → 일반형');
  setCheck('f-double', false);
  eq(txt('r-badge'), '미대상', '비맞벌이·가구 250% → 미대상');
  has(cls('elig-house'), 'is-fail', '가구소득 진단 실패');
  setVal('f-household', '999');
  setCheck('f-double', true);
  eq(txt('r-badge'), '미대상', '가구 250% 초과·맞벌이 → 미대상');

  log('');
  log('[10] 초기화');
  __fire($('f-reset'), 'click');
  eq($('f-birth').value, '', '출생연도 비움');
  eq($('f-income').value, '', '소득 비움');
  eq($('f-job').value, 'sme', '직종 기본값');
  eq($('f-household').value, '200', '가구소득 기본값');
  eq($('f-monthly').value, '500000', '월 납입 기본값');
  eq($('f-youth-rate').value, '7', '금리 기본값');
  eq($('f-compare-rate').value, '5', '비교 수익률 기본값');
  eq($('f-isa-type').value, 'general', 'ISA 유형 기본값');
  ok($('f-double').checked === false, '맞벌이 체크 해제');
  ok($('f-sample-status').hidden === true, '샘플 안내 숨김');
  eq(txt('r-badge'), '조건 입력', '초기화 후 배지');
  eq(txt('r-total'), '—', '초기화 후 결과');
  eq(txt('c-isa-total'), '19,387,500원', '초기화 후 ISA 기본 계산');

  globalThis.__DOM_TEST = {
    output: OUT.join('\n'),
    passed: passed,
    failed: failed
  };
})();
