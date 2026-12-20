/* ============================================================
   2026 청년미래적금·청년도약계좌·ISA 만기 비교 계산기
   계산 엔진 + 화면 연결
   외부 라이브러리 없음. 모든 계산은 브라우저 안에서만 이루어지며
   서버로 전송되는 값은 없습니다.

   기준 (2026년 모집 기준 · 금융위원회 보도자료·조세특례제한법)
   - 조세특례제한법 제91조의25 (청년미래적금 비과세, 2028.12.31까지 가입)
     · 시행령 제93조의11: 가입일 현재 만 19~34세(병역 최대 6년 차감),
       소상공인 매출 3억원 이하, 1인 1계좌, 연 600만원·3년
     · 금융위원회 보도자료(2026.5.14 / 5.29 / 6.15 / 6.22 / 9.16 / 9.30)
       - 3년 만기 자유적립식, 월 최대 50만원
       - 3년 고정금리 기본 5% + 우대 2~3%p = 최대 7~8%
       - 정부기여금: 우대형 12% / 일반형 6% / 비과세 전용(기여금 없음)
       - 소득·가구 기준: 총급여 3,600만·6,000만·7,500만원
         (종합소득 2,600만·4,800만·6,300만원)
       - 우대형: 중소기업 재직·신규취업자 또는 연매출 1억원 이하 소상공인,
         가구 중위소득 150% 이하(맞벌이 2인 가구 200% 이하)
       - 일반형·비과세 전용: 가구 중위소득 200% 이하(맞벌이 2인 250% 이하)
     · 기여금 이자는 기본금리 5%를 적용(금융위 7%·8% 예시와 동일한 방식)
   - 청년도약계좌 (조세특례제한법 제91조의22, 2025.12.31 신규 가입 종료)
     · 5년 만기, 월 최대 70만원, 기본 4.5% + 소득우대 0.5% + 은행우대 최대 1.0%
     · 정부기여금(2025.1월 납입분부터): 소득구간별 매칭한도 40/50/60/70만원에
       6.0%/4.6%/3.7%/3.0%, 초과분(월 70만원까지) 3.0%
     · 갈아타기: 청년미래적금 계좌개설 기간 내 '청년미래적금 가입 목적
       특별중도해지' 시 기존 기여금·비과세 유지(일시납 불가, 도약계좌 만기자는
       미래적금 가입 불가)
   - ISA (조세특례제한법 제91조의18)
     · 의무가입 3년, 연 2,000만원·최대 1억원, 순수익 일반형 200만원 /
       서민형 400만원까지 비과세, 초과분 9.9% 분리과세
     · 서민형: 직전연도 총급여 5,000만원 또는 종합소득 3,800만원 이하
   - 일반 과세 적금: 이자소득세 15.4%(소득세 14% + 지방소득세 1.4%)
   - 단리·매월 정액 납입 가정, 원 단위 버림(세금은 원 단위 반올림)

   ※ 화면의 샘플은 계산기를 체험하기 위한 가상의 예시입니다.
   ============================================================ */

(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.YC = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', api._boot);
    } else {
      api._boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ------------------------------------------------------------
     1. 2026년 기준값 (금액: 원, 이율: bp = 1/100 %p)
     ------------------------------------------------------------ */
  var LIMITS = {
    REF_YEAR: 2026,
    MIN_AGE: 19,
    MAX_AGE: 34,
    MILITARY_MAX_MONTHS: 72,

    YOUTH_GROSS_JOIN: 75000000,
    YOUTH_COMP_JOIN: 63000000,
    YOUTH_GROSS_PREF: 36000000,
    YOUTH_COMP_PREF: 26000000,
    YOUTH_GROSS_GENERAL: 60000000,
    YOUTH_COMP_GENERAL: 48000000,
    YOUTH_SALES_PREF: 100000000,
    YOUTH_SALES_GENERAL: 300000000,

    YOUTH_TERM_MONTHS: 36,
    YOUTH_MONTHLY_CAP: 500000,
    YOUTH_BASE_RATE_BP: 500,      // 기본금리 5.00%
    YOUTH_PREF_BP: 1200,          // 우대형 기여금 12%
    YOUTH_GENERAL_BP: 600,        // 일반형 기여금 6%

    DOAK_TERM_MONTHS: 60,
    DOAK_MONTHLY_CAP: 700000,
    DOAK_BASE_RATE_BP: 450,       // 기본금리 4.50%
    DOAK_INCOME_PREF_BP: 50,      // 총급여 2,400만원 이하 +0.50%p
    DOAK_BANK_PREF_BP: 100,       // 은행 우대 최대 +1.00%p
    DOAK_OVER_BP: 300,            // 매칭한도 초과분 3%
    DOAK_INCOME_PREF_LIMIT: 24000000,
    DOAK_JOIN_LIMIT: 75000000,
    DOAK_BRACKETS: [
      { limit: 24000000, matchCap: 400000, matchRateBp: 600, label: '총급여 2,400만 원 이하 (월 40만 원×6.0% + 초과분 3.0%)' },
      { limit: 36000000, matchCap: 500000, matchRateBp: 460, label: '총급여 2,400~3,600만 원 (월 50만 원×4.6% + 초과분 3.0%)' },
      { limit: 48000000, matchCap: 600000, matchRateBp: 370, label: '총급여 3,600~4,800만 원 (월 60만 원×3.7% + 초과분 3.0%)' },
      { limit: 60000000, matchCap: 700000, matchRateBp: 300, label: '총급여 4,800~6,000만 원 (월 70만 원×3.0%)' },
      { limit: 75000000, matchCap: 0,     matchRateBp: 0,   label: '총급여 6,000~7,500만 원 (기여금 없음·비과세만)' }
    ],

    ISA_TERM_MONTHS: 36,
    ISA_ANNUAL_LIMIT: 20000000,
    ISA_TOTAL_LIMIT: 100000000,
    ISA_EXEMPT_GENERAL: 2000000,
    ISA_EXEMPT_SEOMIN: 4000000,
    ISA_SEOMIN_GROSS: 50000000,
    ISA_SEOMIN_COMP: 38000000,
    ISA_EXCESS_BP: 990,           // 9.9% 분리과세

    TAX_BP: 1540,                 // 일반 과세 적금 이자소득세 15.4%
    TAX_NET_BP: 8460,             // 세후 84.6%

    SAMPLE_SME: 'sme',
    SAMPLE_OFFICE: 'office'
  };

  /* ------------------------------------------------------------
     2. 공통 도우미
     ------------------------------------------------------------ */
  function num(v, fallback) {
    if (v === null || v === undefined || v === '') return fallback === undefined ? 0 : fallback;
    var n = Number(v);
    if (!isFinite(n) || n < 0) return fallback === undefined ? 0 : fallback;
    return n;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function won(n) {
    var v = Math.round(Number(n) || 0);
    var sign = v < 0 ? '-' : '';
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + s;
  }

  /* 36개월 55.5, 60개월 152.5 를 10배 한 정수 (36×37×5/12 = 555) */
  function monthsFactor10(months) {
    return months * (months + 1) * 5 / 12;
  }

  function eokText(n) {
    n = Math.round(Number(n) || 0);
    var eok = Math.floor(n / 100000000);
    var man = Math.round((n % 100000000) / 10000);
    if (eok > 0 && man === 0) return eok + '억 원';
    if (eok > 0) return eok + '억 ' + won(man) + '만 원';
    return won(Math.round(n / 10000)) + '만 원';
  }

  function pctText(v) {
    var p = Math.round((Number(v) || 0) * 10) / 10;
    return p.toFixed(1) + '%';
  }

  /* ------------------------------------------------------------
     3. 나이·병역 계산
     ------------------------------------------------------------ */
  function militaryMonths(years, months) {
    var m = Math.floor(num(years)) * 12 + Math.floor(num(months));
    return clamp(m, 0, LIMITS.MILITARY_MAX_MONTHS);
  }

  function calcAge(p) {
    p = p || {};
    var birthYear = Math.floor(num(p.birthYear));
    var mil = militaryMonths(p.milYears, p.milMonths);
    var known = birthYear >= 1900 && birthYear <= LIMITS.REF_YEAR + 1;
    if (!known) {
      return {
        known: false, birthYear: birthYear, militaryMonths: mil,
        rawAgeYears: 0, effectiveAgeMonths: 0, effectiveAgeYears: 0,
        eligible: false
      };
    }
    var rawAgeMonths = (LIMITS.REF_YEAR - birthYear) * 12;
    var effAgeMonths = rawAgeMonths - mil;
    return {
      known: true,
      birthYear: birthYear,
      militaryMonths: mil,
      rawAgeYears: Math.floor(rawAgeMonths / 12),
      effectiveAgeMonths: effAgeMonths,
      effectiveAgeYears: Math.floor(effAgeMonths / 12),
      effectiveAgeExtraMonths: ((effAgeMonths % 12) + 12) % 12,
      eligible: effAgeMonths >= LIMITS.MIN_AGE * 12 && effAgeMonths < (LIMITS.MAX_AGE + 1) * 12
    };
  }

  /* ------------------------------------------------------------
     4. 입력 정리
     ------------------------------------------------------------ */
  function normalizeInput(raw) {
    raw = raw || {};
    var job = raw.job === 'small' ? 'small' : (raw.job === 'sme' ? 'sme' : 'general');
    var incomeKind = job === 'small' ? 'sales' : (raw.incomeKind === 'comprehensive' ? 'comprehensive' : 'gross');
    var birthYear = Math.floor(num(raw.birthYear));
    var income = Math.max(0, Math.floor(num(raw.income)));
    var milYears = clamp(Math.floor(num(raw.milYears)), 0, 6);
    var milMonths = clamp(Math.floor(num(raw.milMonths)), 0, 11);
    var householdBand = Math.floor(num(raw.householdBand, 200));
    if ([150, 200, 250, 999].indexOf(householdBand) < 0) householdBand = 200;
    var monthly = clamp(Math.floor(num(raw.monthly)), 0, LIMITS.DOAK_MONTHLY_CAP);
    var youthRate = clamp(num(raw.youthRate, 7), 0, 20);
    var compareRate = clamp(num(raw.compareRate, 5), 0, 20);
    var isaType = raw.isaType === 'seomin' ? 'seomin' : 'general';
    return {
      birthYear: birthYear,
      milYears: milYears,
      milMonths: milMonths,
      job: job,
      incomeKind: incomeKind,
      income: income,
      householdBand: householdBand,
      doubleIncome: !!raw.doubleIncome,
      monthly: monthly,
      youthRate: youthRate,
      compareRate: compareRate,
      isaType: isaType
    };
  }

  /* ------------------------------------------------------------
     5. 가입 유형 판정
     ------------------------------------------------------------ */
  function incomeLimits(job, incomeKind) {
    if (job === 'small') {
      return {
        join: LIMITS.YOUTH_SALES_GENERAL,
        pref: LIMITS.YOUTH_SALES_PREF,
        general: LIMITS.YOUTH_SALES_GENERAL,
        label: '연매출'
      };
    }
    if (incomeKind === 'comprehensive') {
      return {
        join: LIMITS.YOUTH_COMP_JOIN,
        pref: LIMITS.YOUTH_COMP_PREF,
        general: LIMITS.YOUTH_COMP_GENERAL,
        label: '종합소득'
      };
    }
    return {
      join: LIMITS.YOUTH_GROSS_JOIN,
      pref: LIMITS.YOUTH_GROSS_PREF,
      general: LIMITS.YOUTH_GROSS_GENERAL,
      label: '총급여'
    };
  }

  function householdBandText(band) {
    if (band <= 150) return '150% 이하';
    if (band <= 200) return '150% 초과 ~ 200% 이하';
    if (band <= 250) return '200% 초과 ~ 250% 이하';
    return '250% 초과';
  }

  function militaryText(m) {
    if (m <= 0) return '0개월';
    var y = Math.floor(m / 12);
    var mm = m % 12;
    if (y > 0 && mm > 0) return y + '년 ' + mm + '개월';
    if (y > 0) return y + '년';
    return mm + '개월';
  }

  function evaluateEligibility(i) {
    var age = calcAge({ birthYear: i.birthYear, milYears: i.milYears, milMonths: i.milMonths });
    var lim = incomeLimits(i.job, i.incomeKind);
    var income = i.income;
    var band = i.householdBand;
    var prefHouseLimit = i.doubleIncome ? 200 : 150;
    var genHouseLimit = i.doubleIncome ? 250 : 200;
    var housePrefOk = band <= prefHouseLimit;
    var houseGenOk = band <= genHouseLimit;

    var known = age.known && income > 0;
    var ageOk = age.known && age.eligible;
    var joinIncomeOk = income > 0 && income <= lim.join;
    var prefIncomeOk = income > 0 && income <= lim.pref;
    var genIncomeOk = income > 0 && income <= lim.general;
    var prefJobOk = (i.job === 'sme' || i.job === 'small');

    var type = 'unknown';
    var generalReason = '';
    if (known) {
      type = 'none';
      if (ageOk && joinIncomeOk) {
        if (prefJobOk && prefIncomeOk && housePrefOk) {
          type = 'pref';
        } else if (genIncomeOk && houseGenOk) {
          type = 'general';
          if (!prefJobOk) generalReason = 'job';
          else if (!prefIncomeOk) generalReason = 'income';
          else if (!housePrefOk) generalReason = 'household';
        } else if (i.job !== 'small' && joinIncomeOk && !genIncomeOk && houseGenOk) {
          type = 'taxfree';
        }
      }
    }

    var matchRate = type === 'pref' ? 0.12 : (type === 'general' ? 0.06 : 0);

    /* ── 진단 체크 4개 ── */
    var checks = [];

    /* 1) 나이 */
    var ageText;
    var ageStatus;
    if (!age.known) {
      ageStatus = 'info';
      ageText = '출생연도를 입력하면 2026년 기준 나이를 계산합니다. (병역 최대 6년 차감)';
    } else {
      ageStatus = age.eligible ? 'ok' : 'fail';
      ageText = age.birthYear + '년생 · 2026년 기준 ' + age.rawAgeYears + '세';
      if (age.militaryMonths > 0) {
        ageText += ' · 병역 ' + militaryText(age.militaryMonths) + ' 차감 → ' + age.effectiveAgeYears + '세';
      }
      ageText += age.eligible
        ? ' (만 19~34세 요건 충족)'
        : ' (만 19~34세 요건에 해당하지 않음)';
    }
    checks.push({ key: 'age', label: '나이 (만 19~34세)', status: ageStatus, text: ageText });

    /* 2) 소득 */
    var incomeStatus;
    var incomeText;
    if (income <= 0) {
      incomeStatus = 'info';
      incomeText = lim.label + '을(를) 입력하세요. 가입 상한 ' + eokText(lim.join) + '.';
    } else {
      incomeStatus = joinIncomeOk ? 'ok' : 'fail';
      incomeText = lim.label + ' ' + eokText(income) + ' · 가입 상한 ' + eokText(lim.join);
      if (!joinIncomeOk) {
        incomeText += ' → 가입 상한 초과';
      } else if (type === 'pref') {
        incomeText += ' · 우대형 기준 ' + eokText(lim.pref) + ' 이하 충족';
      } else if (type === 'general') {
        incomeText += ' · ' + (prefIncomeOk && prefJobOk
          ? '일반형 기준 ' + eokText(lim.general) + ' 이하 충족'
          : '우대형 기준 ' + eokText(lim.pref) + ' 초과 · 일반형 기준 ' + eokText(lim.general) + ' 이하 충족');
      } else if (type === 'taxfree') {
        incomeText += ' · 일반형 기준 ' + eokText(lim.general) + ' 초과 → 비과세 전용 구간';
      } else if (type === 'none') {
        incomeText += ' 이하이지만 다른 요건 미충족';
      }
    }
    checks.push({ key: 'income', label: lim.label + ' (' + (i.job === 'small' ? '소상공인' : (i.incomeKind === 'comprehensive' ? '종합소득' : '근로소득')) + ')', status: incomeStatus, text: incomeText });

    /* 3) 직종·가입 유형 */
    var jobStatus = 'ok';
    var jobText;
    if (i.job === 'sme') {
      jobText = '중소기업 재직·신규취업자 — 우대형 대상 (가입 후 만기 한 달 전까지 29개월 이상 재직 유지 필요, 최대 2회 이직 허용)';
      if (!prefIncomeOk && type !== 'none' && type !== 'unknown') jobText += ' · 소득 기준상 우대형(3,600만 원 이하)에는 해당하지 않음';
    } else if (i.job === 'small') {
      if (income > LIMITS.YOUTH_SALES_GENERAL) {
        jobStatus = 'fail';
        jobText = '소상공인 — 연매출 3억 원 초과로 소상공인 자격 가입 불가 (종합소득 6,300만 원 이하이면 일반소득자로 가능)';
      } else {
        jobText = '소상공인 — 우대형 대상 (가입신청 전 소상공인확인서 발급 필요, 모든 사업장 요건 충족)';
      }
    } else {
      jobStatus = 'info';
      jobText = '일반 직장인 — 일반형·비과세 전용 대상 (우대형은 중소기업 재직·신규취업자 또는 소상공인만 해당)';
    }
    checks.push({ key: 'job', label: '직종·가입 유형', status: jobStatus, text: jobText });

    /* 4) 가구소득 */
    var houseStatus;
    var houseText;
    if (!known && income <= 0 && !age.known) {
      houseStatus = 'info';
    } else {
      houseStatus = houseGenOk ? 'ok' : 'fail';
    }
    houseText = '기준 중위소득 ' + householdBandText(band) +
      ' · 우대형 ' + prefHouseLimit + '% 이하 / 일반형·비과세 ' + genHouseLimit + '% 이하';
    if (i.doubleIncome) houseText += ' (맞벌이 2인 가구 완화 기준)';
    if (housePrefOk) houseText += ' · 우대형 요건 충족';
    else if (houseGenOk) houseText += ' · 일반형 요건 충족 (우대형 기준 초과)';
    else houseText += ' · 가구소득 요건 초과';
    checks.push({ key: 'house', label: '가구 소득 (기준 중위소득)', status: houseStatus, text: houseText });

    /* ── 안내 문구 ── */
    var notes = [];
    var reasons = [];
    if (!known) {
      notes.push('출생연도와 연 소득을 입력하면 가입 가능 여부와 적용 유형(우대형 12% / 일반형 6% / 비과세 전용)을 판정합니다.');
      if (age.known && !age.eligible) {
        notes.push('입력하신 출생연도는 2026년 기준 만 19~34세 요건에 해당하지 않습니다.');
      }
    } else if (type === 'none') {
      if (!ageOk) {
        reasons.push('나이(만 19~34세, 병역 최대 6년 차감) 요건 미충족');
      }
      if (!joinIncomeOk) {
        reasons.push(lim.label + ' ' + eokText(income) + '이(가) 가입 상한 ' + eokText(lim.join) + '을(를) 초과');
      }
      if (joinIncomeOk && i.job === 'small' && income > LIMITS.YOUTH_SALES_GENERAL) {
        reasons.push('소상공인 연매출 3억 원 초과');
      }
      if (joinIncomeOk && !houseGenOk) {
        reasons.push('가구 중위소득 ' + genHouseLimit + '% 기준 초과');
      }
      notes.push('가입 요건을 충족하지 않습니다: ' + reasons.join(' · ') + '.');
      if (i.job === 'small' && income > LIMITS.YOUTH_SALES_GENERAL) {
        notes.push('연매출 3억 원을 넘는 소상공인도 종합소득 6,300만 원 이하이면 일반소득자로 가입할 수 있습니다.');
      }
    } else if (type === 'pref') {
      notes.push('우대형(12%) 대상입니다. 월 50만 원씩 3년 납입하면 정부기여금 216만 원(세전)을 받습니다.');
    } else if (type === 'general') {
      if (generalReason === 'job') notes.push('우대형은 중소기업 재직·신규취업자 또는 소상공인만 해당하여 일반형(6%)으로 판정되었습니다.');
      else if (generalReason === 'income') notes.push('소득이 우대형 기준(' + eokText(lim.pref) + ')을 넘어 일반형(6%)으로 판정되었습니다.');
      else if (generalReason === 'household') notes.push('가구소득이 우대형 기준(' + prefHouseLimit + '% 이하)을 넘어 일반형(6%)으로 판정되었습니다.');
      notes.push('일반형(6%) 대상입니다. 월 50만 원씩 3년 납입하면 정부기여금 108만 원(세전)을 받습니다.');
    } else if (type === 'taxfree') {
      notes.push('총급여 6,000만 원(종합소득 4,800만 원)을 넘어 정부기여금 없이 이자소득 비과세 혜택만 받는 비과세 전용 구간입니다.');
    }
    if (i.doubleIncome && known) notes.push('맞벌이 2인 가구 완화 기준(우대형 200%·일반형 250% 이하)을 적용했습니다.');
    if (i.job === 'sme' && type === 'pref') notes.push('우대형 중소기업 재직자는 가입 후 재직 요건을 유지하지 못하면 만기 시 일반형으로 전환될 수 있습니다.');

    var joinable = (type === 'pref' || type === 'general' || type === 'taxfree');
    var typeLabel = type === 'pref' ? '우대형 12%'
      : type === 'general' ? '일반형 6%'
      : type === 'taxfree' ? '비과세 전용'
      : type === 'none' ? '미대상' : '조건 입력';

    return {
      known: known,
      type: type,
      typeLabel: typeLabel,
      matchRate: matchRate,
      joinable: joinable,
      age: age,
      limits: lim,
      prefHouseLimit: prefHouseLimit,
      genHouseLimit: genHouseLimit,
      housePrefOk: housePrefOk,
      houseGenOk: houseGenOk,
      generalReason: generalReason,
      checks: checks,
      notes: notes,
      reasons: reasons
    };
  }

  /* ------------------------------------------------------------
     6. 상품별 만기 계산
     ------------------------------------------------------------ */
  function effectiveRatePct(gain, monthly, factor10) {
    if (!(monthly > 0) || !(factor10 > 0)) return 0;
    var denom = monthly * (factor10 / 10) * (LIMITS.TAX_NET_BP / 10000);
    if (!(denom > 0)) return 0;
    var v = gain / denom * 100;
    return Math.round(v * 100) / 100;
  }

  /* 청년미래적금 (3년, 단리) */
  function calcYouthProduct(monthly, rateBp, type) {
    var months = LIMITS.YOUTH_TERM_MONTHS;
    var factor10 = monthsFactor10(months);
    var m = clamp(Math.floor(num(monthly)), 0, LIMITS.YOUTH_MONTHLY_CAP);
    var matchBp = type === 'pref' ? LIMITS.YOUTH_PREF_BP
      : type === 'general' ? LIMITS.YOUTH_GENERAL_BP : 0;
    var principal = m * months;
    var contributionMonthly = Math.floor(m * matchBp / 10000);
    var contribution = contributionMonthly * months;
    var depositInterest = Math.floor(m * rateBp * factor10 / 100000);
    var contributionInterest = Math.floor(contributionMonthly * LIMITS.YOUTH_BASE_RATE_BP * factor10 / 100000);
    var interest = depositInterest + contributionInterest;
    var tax = 0;
    var total = principal + contribution + interest;
    return {
      termMonths: months,
      monthly: m,
      matchBp: matchBp,
      matchRatePct: matchBp / 100,
      principal: principal,
      contributionMonthly: contributionMonthly,
      contribution: contribution,
      depositInterest: depositInterest,
      contributionInterest: contributionInterest,
      interest: interest,
      tax: tax,
      total: total,
      effectivePct: effectiveRatePct(total - principal, m, factor10)
    };
  }

  /* ISA (3년, 비과세 한도 초과분 9.9% 분리과세) */
  function calcIsaProduct(monthly, rateBp, isaType) {
    var months = LIMITS.ISA_TERM_MONTHS;
    var factor10 = monthsFactor10(months);
    var m = clamp(Math.floor(num(monthly)), 0, LIMITS.DOAK_MONTHLY_CAP);
    var principal = m * months;
    var interest = Math.floor(m * rateBp * factor10 / 100000);
    var exemptLimit = isaType === 'seomin' ? LIMITS.ISA_EXEMPT_SEOMIN : LIMITS.ISA_EXEMPT_GENERAL;
    var taxableInterest = Math.max(0, interest - exemptLimit);
    var tax = Math.round(taxableInterest * LIMITS.ISA_EXCESS_BP / 10000);
    var netInterest = interest - tax;
    var total = principal + netInterest;
    return {
      termMonths: months,
      monthly: m,
      type: isaType,
      principal: principal,
      interest: interest,
      exemptLimit: exemptLimit,
      taxableInterest: taxableInterest,
      tax: tax,
      netInterest: netInterest,
      total: total,
      effectivePct: effectiveRatePct(netInterest, m, factor10)
    };
  }

  /* 일반 과세 적금 (3년, 이자소득세 15.4%) */
  function calcGeneralProduct(monthly, rateBp) {
    var months = LIMITS.ISA_TERM_MONTHS;
    var factor10 = monthsFactor10(months);
    var m = clamp(Math.floor(num(monthly)), 0, LIMITS.DOAK_MONTHLY_CAP);
    var principal = m * months;
    var interest = Math.floor(m * rateBp * factor10 / 100000);
    var tax = Math.round(interest * LIMITS.TAX_BP / 10000);
    var netInterest = interest - tax;
    var total = principal + netInterest;
    return {
      termMonths: months,
      monthly: m,
      principal: principal,
      interest: interest,
      tax: tax,
      netInterest: netInterest,
      total: total,
      effectivePct: effectiveRatePct(netInterest, m, factor10)
    };
  }

  function doakBracket(income) {
    var list = LIMITS.DOAK_BRACKETS;
    for (var k = 0; k < list.length; k++) {
      if (income > 0 && income <= list[k].limit) return list[k];
    }
    return null;
  }

  /* 청년도약계좌 (5년, 비과세, 소득구간별 기여금) */
  function calcDoakProduct(monthly, income) {
    var months = LIMITS.DOAK_TERM_MONTHS;
    var factor10 = monthsFactor10(months);
    var m = clamp(Math.floor(num(monthly)), 0, LIMITS.DOAK_MONTHLY_CAP);
    var bracket = doakBracket(income);
    var incomePref = income > 0 && income <= LIMITS.DOAK_INCOME_PREF_LIMIT;
    var rateBp = LIMITS.DOAK_BASE_RATE_BP + (incomePref ? LIMITS.DOAK_INCOME_PREF_BP : 0) + LIMITS.DOAK_BANK_PREF_BP;
    var matchMonthly = 0;
    if (bracket && bracket.matchCap > 0) {
      var basePart = Math.min(m, bracket.matchCap);
      var overPart = Math.max(0, m - bracket.matchCap);
      matchMonthly = Math.floor(basePart * bracket.matchRateBp / 10000) +
        Math.floor(overPart * LIMITS.DOAK_OVER_BP / 10000);
    }
    var principal = m * months;
    var contribution = matchMonthly * months;
    var depositInterest = Math.floor(m * rateBp * factor10 / 100000);
    var contributionInterest = Math.floor(matchMonthly * rateBp * factor10 / 100000);
    var interest = depositInterest + contributionInterest;
    var total = principal + contribution + interest;
    var bracketLabel;
    if (!bracket) {
      bracketLabel = income > LIMITS.DOAK_JOIN_LIMIT
        ? '총급여 7,500만 원 초과 (청년도약계좌 가입 대상 아님)'
        : '소득 미입력';
    } else {
      bracketLabel = bracket.label;
    }
    return {
      termMonths: months,
      monthly: m,
      rateBp: rateBp,
      ratePct: rateBp / 100,
      incomePref: incomePref,
      bracket: bracket,
      bracketLabel: bracketLabel,
      matchMonthly: matchMonthly,
      principal: principal,
      contribution: contribution,
      depositInterest: depositInterest,
      contributionInterest: contributionInterest,
      interest: interest,
      tax: 0,
      total: total,
      effectivePct: effectiveRatePct(total - principal, m, factor10)
    };
  }

  /* ------------------------------------------------------------
     7. 전체 계산
     ------------------------------------------------------------ */
  function calcYouthSavings(raw) {
    var i = normalizeInput(raw);
    var elig = evaluateEligibility(i);
    var rateBp = Math.round(i.youthRate * 100);
    var compareBp = Math.round(i.compareRate * 100);

    /* 3년 비교는 청년미래적금 한도(월 50만원)에 맞춰 동일 납입액으로 계산 */
    var compareMonthly = Math.min(i.monthly, LIMITS.YOUTH_MONTHLY_CAP);
    var youth = calcYouthProduct(compareMonthly, rateBp, elig.type);
    youth.eligible = elig.joinable;
    youth.requestedMonthly = i.monthly;
    youth.capped = i.monthly > LIMITS.YOUTH_MONTHLY_CAP;

    /* ISA 서민형 요건 자동 확인 */
    var seominEligible = null;
    if (i.job !== 'small' && i.income > 0) {
      seominEligible = i.incomeKind === 'comprehensive'
        ? i.income <= LIMITS.ISA_SEOMIN_COMP
        : i.income <= LIMITS.ISA_SEOMIN_GROSS;
    }
    var isaType = i.isaType;
    var isaFellBack = false;
    if (isaType === 'seomin' && seominEligible === false) {
      isaFellBack = true;
      isaType = 'general';
    }
    var isa = calcIsaProduct(compareMonthly, compareBp, isaType);
    isa.requestedType = i.isaType;
    isa.fellBack = isaFellBack;
    isa.seominEligible = seominEligible;

    var general = calcGeneralProduct(compareMonthly, compareBp);

    var doakMonthly = Math.min(i.monthly, LIMITS.DOAK_MONTHLY_CAP);
    var doak = calcDoakProduct(doakMonthly, i.income);
    doak.requestedMonthly = i.monthly;
    doak.capped = i.monthly > LIMITS.DOAK_MONTHLY_CAP;

    return {
      input: i,
      age: elig.age,
      eligibility: elig,
      youthRatePct: i.youthRate,
      compareRatePct: i.compareRate,
      compareMonthly: compareMonthly,
      youth: youth,
      isa: isa,
      general: general,
      doak: doak
    };
  }

  /* ------------------------------------------------------------
     8. 샘플 데이터 (가상의 예시)
     ------------------------------------------------------------ */
  var SAMPLE_PRESETS = {
    sme: {
      label: '중소기업 청년 샘플',
      desc: '1997년생 · 중소기업 재직 · 총급여 3,200만 원 · 가구 150% 이하 · 월 50만 원 · 금리 7%',
      status: '중소기업 청년 예시 값이 입력되었습니다. 1997년생 · 총급여 3,200만 원 · 가구 150% 이하 → 우대형(12%) 예상 (가상의 금액)',
      birthYear: 1997, milYears: 0, milMonths: 0,
      job: 'sme', incomeKind: 'gross', income: 32000000,
      householdBand: '150', doubleIncome: false,
      monthly: 500000, youthRate: 7.0, compareRate: 5.0, isaType: 'seomin'
    },
    office: {
      label: '직장인 샘플',
      desc: '1998년생 · 일반 직장인 · 총급여 4,500만 원 · 가구 200% 이하 · 월 50만 원 · 금리 7%',
      status: '직장인 예시 값이 입력되었습니다. 1998년생 · 총급여 4,500만 원 · 일반 직장인 → 일반형(6%) 예상 (가상의 금액)',
      birthYear: 1998, milYears: 0, milMonths: 0,
      job: 'general', incomeKind: 'gross', income: 45000000,
      householdBand: '200', doubleIncome: false,
      monthly: 500000, youthRate: 7.0, compareRate: 5.0, isaType: 'seomin'
    }
  };

  /* ------------------------------------------------------------
     9. 화면 연결
     ------------------------------------------------------------ */
  function $(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = String(text);
  }

  function toggle(id, show) {
    var el = $(id);
    if (el) el.hidden = !show;
  }

  function val(id) {
    var el = $(id);
    return el ? el.value : '';
  }

  function setVal(id, v) {
    var el = $(id);
    if (el) el.value = v === null || v === undefined ? '' : String(v);
  }

  function checked(id) {
    var el = $(id);
    return el ? !!el.checked : false;
  }

  function setChecked(id, v) {
    var el = $(id);
    if (el) el.checked = !!v;
  }

  function setClass(id, cls) {
    var el = $(id);
    if (el) el.className = cls;
  }

  function setBar(fillId, amountId, rowId, value, max, text, off) {
    var fill = $(fillId);
    var ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    var pct = off ? 0 : Math.max(value > 0 ? 3 : 0, Math.round(ratio * 1000) / 10);
    if (fill) {
      if (fill.setAttribute) fill.setAttribute('style', 'width: ' + pct + '%');
      else if (fill.style) fill.style.width = pct + '%';
    }
    setText(amountId, text);
    setClass(rowId, off ? 'bar-row is-off' : 'bar-row');
  }

  function readInput() {
    return {
      birthYear: num(val('f-birth')),
      milYears: num(val('f-mil-years')),
      milMonths: num(val('f-mil-months')),
      job: val('f-job') || 'sme',
      incomeKind: val('f-income-kind') || 'gross',
      income: num(val('f-income')),
      householdBand: num(val('f-household'), 200),
      doubleIncome: checked('f-double'),
      monthly: num(val('f-monthly')),
      youthRate: num(val('f-youth-rate'), 7),
      compareRate: num(val('f-compare-rate'), 5),
      isaType: val('f-isa-type') || 'general'
    };
  }

  function syncIncomeFields() {
    var job = val('f-job') || 'sme';
    var small = job === 'small';
    var kind = val('f-income-kind') || 'gross';
    toggle('field-income-kind', !small);
    if (small) {
      setText('label-income', '연 매출액 (최근 과세연도 합산)');
      setText('hint-income', '소상공인 기준: 연매출 3억 원 이하 가입 가능 · 1억 원 이하 우대형(12%). 다수 사업장은 매출을 합산하고 소상공인확인서가 필요합니다.');
    } else if (kind === 'comprehensive') {
      setText('label-income', '연 소득 — 종합소득금액');
      setText('hint-income', '직전 과세기간 종합소득금액. 6,300만 원 이하 가입 가능 · 2,600만 원 이하 우대형 · 4,800만 원 이하 일반형.');
    } else {
      setText('label-income', '연 소득 — 총급여');
      setText('hint-income', '직전 과세기간(2025년) 총급여. 7,500만 원 이하 가입 가능 · 3,600만 원 이하 우대형 · 6,000만 원 이하 일반형.');
    }
  }

  function setEligRow(key, status, text) {
    var rowId = 'elig-' + key;
    setClass(rowId, 'elig-row is-' + status);
    setText(rowId + '-ico', status === 'ok' ? '✓' : (status === 'fail' ? '✗' : 'i'));
    setText(rowId + '-text', text);
  }

  function render(res) {
    var e = res.eligibility;
    var y = res.youth;
    var isa = res.isa;
    var gen = res.general;
    var doak = res.doak;

    /* ── 결과 카드 ── */
    setText('r-badge', e.typeLabel);
    setClass('r-badge', 'badge badge--' + e.type);
    var totalEl = $('r-total');
    if (totalEl) totalEl.className = 'result-value' + (e.joinable ? '' : ' is-none');

    if (e.type === 'unknown') {
      setText('r-total-label', '청년미래적금 가입 판정');
      setText('r-total', '—');
      setText('r-total-unit', '');
      setText('r-summary', '출생연도와 연 소득을 입력하면 가입 유형과 3년 만기 예상 수령액을 계산합니다. 처음이면 위의 샘플 버튼을 눌러 보세요.');
      setText('r-principal', '—');
      setText('r-contribution', '—');
      setText('r-interest', '—');
      setText('r-effective', '—');
    } else if (!e.joinable) {
      setText('r-total-label', '청년미래적금 가입 불가');
      setText('r-total', '가입 불가');
      setText('r-total-unit', '');
      setText('r-summary', '가입 요건을 충족하지 않습니다: ' + e.reasons.join(' · ') + '. 아래 가입 요건 진단과 ISA·일반 적금 비교를 확인해 보세요.');
      setText('r-principal', '—');
      setText('r-contribution', '—');
      setText('r-interest', '—');
      setText('r-effective', '—');
    } else if (y.monthly <= 0) {
      setText('r-total-label', '청년미래적금 3년 만기 예상 수령액');
      setText('r-total', '—');
      setText('r-total-unit', '');
      setText('r-summary', e.typeLabel + ' 대상입니다. 월 납입 희망액을 입력하면 만기 수령액을 계산합니다.');
      setText('r-principal', '—');
      setText('r-contribution', '—');
      setText('r-interest', '—');
      setText('r-effective', '—');
    } else {
      setText('r-total-label', '청년미래적금 3년 만기 예상 수령액');
      setText('r-total', won(y.total));
      setText('r-total-unit', '원');
      setText('r-summary', '원금 ' + won(y.principal) + '원 + 정부기여금 ' + won(y.contribution) +
        '원 + 비과세이자 ' + won(y.interest) + '원 · 일반 과세 적금 환산 연 ' + pctText(y.effectivePct));
      setText('r-principal', won(y.principal) + '원');
      setText('r-contribution', won(y.contribution) + '원');
      setText('r-interest', won(y.interest) + '원');
      setText('r-effective', '연 ' + pctText(y.effectivePct));
    }

    /* ── 가입 요건 진단 ── */
    for (var k = 0; k < e.checks.length; k++) {
      var c = e.checks[k];
      setEligRow(c.key, c.status, c.text);
    }
    toggle('elig-note', e.notes.length > 0);
    setText('elig-note-text', e.notes.join(' '));

    /* ── 월 납입 한도 안내 ── */
    if (res.input.monthly > LIMITS.YOUTH_MONTHLY_CAP) {
      toggle('note-monthly-cap', true);
      setText('note-monthly-cap-text',
        '월 납입 희망액 ' + won(res.input.monthly) + '원 중 청년미래적금은 월 50만 원까지만 납입할 수 있습니다. ' +
        '3년 비교표·막대는 월 ' + won(res.compareMonthly) + '원 기준으로, 청년도약계좌 비교는 월 ' +
        won(doak.monthly) + '원 기준으로 계산했습니다.');
    } else {
      toggle('note-monthly-cap', false);
    }

    /* ── 3년 비교 표 ── */
    if (e.joinable && y.monthly > 0) {
      setText('c-youth-principal', won(y.principal) + '원');
      setText('c-youth-contribution', won(y.contribution) + '원');
      setText('c-youth-interest', won(y.interest) + '원');
      setText('c-youth-total', won(y.total) + '원');
      setText('c-youth-eff', pctText(y.effectivePct));
      setText('r-youth-note', e.typeLabel + ' · 이자소득 비과세');
    } else if (e.type === 'unknown') {
      setText('c-youth-principal', '—');
      setText('c-youth-contribution', '—');
      setText('c-youth-interest', '—');
      setText('c-youth-total', '—');
      setText('c-youth-eff', '—');
      setText('r-youth-note', '조건 입력 필요');
    } else if (!e.joinable) {
      setText('c-youth-principal', '—');
      setText('c-youth-contribution', '—');
      setText('c-youth-interest', '—');
      setText('c-youth-total', '—');
      setText('c-youth-eff', '—');
      setText('r-youth-note', '가입 불가 (' + e.typeLabel + ')');
    } else {
      setText('c-youth-principal', '0원');
      setText('c-youth-contribution', '0원');
      setText('c-youth-interest', '0원');
      setText('c-youth-total', '0원');
      setText('c-youth-eff', '0.0%');
      setText('r-youth-note', e.typeLabel + ' · 월 납입액을 입력하세요');
    }

    setText('r-isa-type-label', isa.type === 'seomin' ? '서민형' : '일반형');
    setText('r-isa-note', '비과세 ' + eokText(isa.exemptLimit) + ' 초과분 9.9% 분리과세' +
      (isa.fellBack ? ' · 서민형 요건 미달로 일반형 적용' : ''));
    setText('c-isa-principal', won(isa.principal) + '원');
    setText('c-isa-contribution', '—');
    setText('c-isa-interest', won(isa.netInterest) + '원');
    setText('c-isa-total', won(isa.total) + '원');
    setText('c-isa-eff', pctText(isa.effectivePct));

    setText('c-gen-principal', won(gen.principal) + '원');
    setText('c-gen-contribution', '—');
    setText('c-gen-interest', won(gen.netInterest) + '원');
    setText('c-gen-total', won(gen.total) + '원');
    setText('c-gen-eff', pctText(gen.effectivePct));

    toggle('note-isa-type', isa.fellBack);
    if (isa.fellBack) {
      setText('note-isa-type-text',
        '입력하신 소득 기준으로 서민형 요건(총급여 5,000만 원·종합소득 3,800만 원 이하)에 해당하지 않아 일반형(비과세 200만 원)으로 계산했습니다.');
    } else if (res.input.job === 'small') {
      toggle('note-isa-type', true);
      setText('note-isa-type-text',
        '소상공인은 종합소득 3,800만 원 이하이면 ISA 서민형(비과세 400만 원) 대상입니다. 종합소득을 확인해 ISA 유형을 선택하세요.');
    }

    setText('note-compare',
      '가정: 청년미래적금 연 ' + pctText(res.youthRatePct) + ' · ISA·일반 적금 연 ' + pctText(res.compareRatePct) +
      ' · 월 ' + won(res.compareMonthly) + '원 × 36개월 · 단리. ISA는 계좌 내 순수익에 비과세 한도를 적용하고, 일반 적금은 이자소득세 15.4%를 뺐습니다.');

    /* 막대 비교 */
    var maxTotal = Math.max(e.joinable && y.monthly > 0 ? y.total : 0, isa.total, gen.total, 1);
    if (e.joinable && y.monthly > 0) {
      setBar('bar-youth', 'bar-youth-amt', 'bar-youth-row', y.total, maxTotal, won(y.total) + '원', false);
    } else {
      setBar('bar-youth', 'bar-youth-amt', 'bar-youth-row', 0, maxTotal,
        e.type === 'unknown' ? '조건 입력' : '가입 불가', true);
    }
    setBar('bar-isa', 'bar-isa-amt', 'bar-isa-row', isa.total, maxTotal, won(isa.total) + '원', false);
    setBar('bar-general', 'bar-general-amt', 'bar-general-row', gen.total, maxTotal, won(gen.total) + '원', false);

    /* 계산 내역 */
    if (e.joinable && y.monthly > 0) {
      setText('d-youth',
        '월 ' + won(y.monthly) + '원 × 36개월 = 원금 ' + won(y.principal) + '원 · 정부기여금 ' +
        won(y.contributionMonthly) + '원 × 36개월 = ' + won(y.contribution) + '원 · 이자 = 예금 ' +
        won(y.depositInterest) + '원 + 기여금 ' + won(y.contributionInterest) + '원(기본금리 5%) · 세금 0원(비과세)');
    } else if (e.joinable) {
      setText('d-youth', e.typeLabel + ' 대상입니다. 월 납입액을 입력하면 계산 내역이 표시됩니다.');
    } else {
      setText('d-youth', '가입 요건을 충족하지 않아 청년미래적금은 계산하지 않았습니다.');
    }
    setText('d-isa',
      '월 ' + won(isa.monthly) + '원 × 36개월 = 원금 ' + won(isa.principal) + '원 · 수익 ' +
      won(isa.interest) + '원 − 세금 ' + won(isa.tax) + '원 (비과세 ' + eokText(isa.exemptLimit) +
      ' 초과분 9.9%) = 세후이자 ' + won(isa.netInterest) + '원');
    setText('d-general',
      '월 ' + won(gen.monthly) + '원 × 36개월 = 원금 ' + won(gen.principal) + '원 · 이자 ' +
      won(gen.interest) + '원 − 이자소득세 15.4% ' + won(gen.tax) + '원 = 세후이자 ' + won(gen.netInterest) + '원');

    /* ── 도약계좌 5년 유지 vs 청년미래적금 3년 갈아타기 ── */
    if (e.joinable && y.monthly > 0) {
      setText('roll-youth-total', won(y.total));
      setText('roll-youth-principal', won(y.principal) + '원');
      setText('roll-youth-contribution', won(y.contribution) + '원');
      setText('roll-youth-interest', won(y.interest) + '원');
      setText('roll-youth-eff', pctText(y.effectivePct));
      setText('roll-youth-note', '3년 만기 · 월 최대 50만 원 · ' + e.typeLabel +
        (y.capped ? ' · 요청 월 납입액 중 50만 원까지만 반영' : ''));
    } else if (e.type === 'unknown') {
      setText('roll-youth-total', '—');
      setText('roll-youth-principal', '—');
      setText('roll-youth-contribution', '—');
      setText('roll-youth-interest', '—');
      setText('roll-youth-eff', '—');
      setText('roll-youth-note', '출생연도와 소득을 입력하면 계산됩니다.');
    } else if (!e.joinable) {
      setText('roll-youth-total', '가입 불가');
      setText('roll-youth-principal', '—');
      setText('roll-youth-contribution', '—');
      setText('roll-youth-interest', '—');
      setText('roll-youth-eff', '—');
      setText('roll-youth-note', '현재 조건으로는 청년미래적금에 가입할 수 없어 갈아타기 대상이 아닙니다.');
    } else {
      setText('roll-youth-total', '—');
      setText('roll-youth-principal', '—');
      setText('roll-youth-contribution', '—');
      setText('roll-youth-interest', '—');
      setText('roll-youth-eff', '—');
      setText('roll-youth-note', '월 납입액을 입력하면 계산됩니다.');
    }

    setText('roll-doak-total', won(doak.total));
    setText('roll-doak-principal', won(doak.principal) + '원');
    setText('roll-doak-contribution', won(doak.contribution) + '원');
    setText('roll-doak-interest', won(doak.interest) + '원');
    setText('roll-doak-eff', pctText(doak.effectivePct));
    setText('roll-doak-note',
      '가정 금리 연 ' + pctText(doak.ratePct) + ' (기본 4.5%' +
      (doak.incomePref ? ' + 소득우대 0.5%' : '') + ' + 은행우대 1.0%) · ' + doak.bracketLabel +
      (doak.monthly > 0 && doak.matchMonthly > 0 ? ' · 월 기여금 ' + won(doak.matchMonthly) + '원' : '') +
      (res.input.job === 'small' ? ' · 소상공인은 매출액이 아닌 종합소득으로 구간이 정해지므로 참고용입니다.' : '') +
      (res.input.incomeKind === 'comprehensive' && res.input.job !== 'small' ? ' · 도약계좌 구간은 총급여 기준표를 적용한 참고용 계산입니다.' : ''));

    var rollNotes = [];
    rollNotes.push('청년도약계좌는 5년 만기·월 최대 70만 원, 청년미래적금은 3년 만기·월 최대 50만 원입니다.');
    if (res.input.monthly > LIMITS.YOUTH_MONTHLY_CAP) {
      rollNotes.push('요청하신 월 ' + won(res.input.monthly) + '원은 도약계좌 비교에는 그대로 반영하고, 미래적금은 50만 원까지만 반영했습니다.');
    }
    rollNotes.push('도약계좌 신규 가입은 2025년 12월 31일로 종료되어 기존 가입자만 유지·갈아타기가 가능합니다. 갈아타기는 청년미래적금 가입 승인 후 계좌개설 기간 안에 기존 청년도약계좌를 특별중도해지해야 하며, 해지 환급금 일시납은 되지 않습니다.');
    setText('roll-note', rollNotes.join(' '));
  }

  function run() {
    var input = readInput();
    var res = calcYouthSavings(input);
    render(res);
    return res;
  }

  function applySample(kind) {
    var s = SAMPLE_PRESETS[kind] || SAMPLE_PRESETS.sme;
    setVal('f-birth', s.birthYear);
    setVal('f-mil-years', s.milYears);
    setVal('f-mil-months', s.milMonths);
    setVal('f-job', s.job);
    setVal('f-income-kind', s.incomeKind);
    setVal('f-income', s.income);
    setVal('f-household', s.householdBand);
    setChecked('f-double', s.doubleIncome);
    setVal('f-monthly', s.monthly);
    setVal('f-youth-rate', s.youthRate);
    setVal('f-compare-rate', s.compareRate);
    setVal('f-isa-type', s.isaType);
    syncIncomeFields();
    toggle('f-sample-status', true);
    setText('f-sample-status-text', s.status);
    return run();
  }

  function resetForm() {
    setVal('f-birth', '');
    setVal('f-mil-years', '0');
    setVal('f-mil-months', '0');
    setVal('f-job', 'sme');
    setVal('f-income-kind', 'gross');
    setVal('f-income', '');
    setVal('f-household', '200');
    setChecked('f-double', false);
    setVal('f-monthly', 500000);
    setVal('f-youth-rate', 7.0);
    setVal('f-compare-rate', 5.0);
    setVal('f-isa-type', 'general');
    syncIncomeFields();
    toggle('f-sample-status', false);
    return run();
  }

  function boot() {
    if (typeof document === 'undefined') return;
    var fieldIds = [
      'f-birth', 'f-mil-years', 'f-mil-months', 'f-job', 'f-income-kind', 'f-income',
      'f-household', 'f-double', 'f-monthly', 'f-youth-rate', 'f-compare-rate', 'f-isa-type'
    ];
    for (var a = 0; a < fieldIds.length; a++) {
      var el = $(fieldIds[a]);
      if (!el) continue;
      el.addEventListener('input', run);
      el.addEventListener('change', run);
    }
    var jobEl = $('f-job');
    if (jobEl) jobEl.addEventListener('change', syncIncomeFields);
    var kindEl = $('f-income-kind');
    if (kindEl) kindEl.addEventListener('change', syncIncomeFields);
    var b1 = $('f-sample-sme');
    if (b1) b1.addEventListener('click', function () { applySample('sme'); });
    var b2 = $('f-sample-office');
    if (b2) b2.addEventListener('click', function () { applySample('office'); });
    var btnReset = $('f-reset');
    if (btnReset) btnReset.addEventListener('click', resetForm);
    syncIncomeFields();
    run();
  }

  /* ------------------------------------------------------------
     10. 내보내기
     ------------------------------------------------------------ */
  return {
    LIMITS: LIMITS,
    SAMPLE_PRESETS: SAMPLE_PRESETS,
    won: won,
    eokText: eokText,
    pctText: pctText,
    monthsFactor10: monthsFactor10,
    militaryMonths: militaryMonths,
    calcAge: calcAge,
    normalizeInput: normalizeInput,
    evaluateEligibility: evaluateEligibility,
    calcYouthProduct: calcYouthProduct,
    calcIsaProduct: calcIsaProduct,
    calcDoakProduct: calcDoakProduct,
    calcGeneralProduct: calcGeneralProduct,
    calcYouthSavings: calcYouthSavings,
    applySample: applySample,
    resetForm: resetForm,
    run: run,
    _boot: boot
  };
});
