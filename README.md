# 2026 청년미래적금·ISA 만기 비교 계산기 — 정적 웹사이트

2026년 **청년미래적금** 가입 가능 여부와 적용 유형(우대형 12% · 일반형 6% · 비과세 전용)을 자동 판정하고,
3년 만기 예상 수령액을 **ISA·일반 과세 적금**과 비교하는 서버 없는 정적 웹사이트입니다.
청년도약계좌 5년 유지와 청년미래적금 3년 갈아타기도 함께 비교합니다.
HTML/CSS/JS 파일만으로 동작하므로 GitHub Pages에 **0원으로 배포**할 수 있습니다.
데이터베이스·백엔드·빌드 도구가 필요 없습니다.

## 배포 예정 주소

- 사이트: <https://nannanii.github.io/youth-savings-calc/>
- 저장소: `NanNaNii/youth-savings-calc` (예정 — GitHub Pages, `main` 브랜치 루트)
- `git push` 후 GitHub Pages를 `main` 루트로 설정하면 1~2분 안에 배포됩니다.

> 이 폴더는 아직 원격 저장소에 연결되어 있지 않은 **로컬 git 저장소**(`main`)입니다.
> 원격 저장소를 만든 뒤 아래를 실행하면 됩니다.
>
> ```bash
> git remote add origin https://github.com/NanNaNii/youth-savings-calc.git
> git push -u origin main
> gh api -X POST repos/NanNaNii/youth-savings-calc/pages -f build_type=legacy -f "source[branch]=main" -f "source[path]=/"
> ```

---

## 1. 폴더 구조

```
tools/youth-savings-calc/
├── index.html            메인 페이지 (가입 판정 + 3년 비교 + 도약계좌 갈아타기 + 계산 원리 + FAQ)
├── about.html            사이트 소개·계산 기준·면책공고
├── privacy.html          개인정보처리방침·쿠키 안내 (애드센스 심사 필수)
├── robots.txt            검색 로봇·애드센스 크롤러 허용
├── sitemap.xml           사이트맵 (3개 URL)
├── ads.txt               구글 애드센스 게시자 확인 (pub-9350184726205705)
├── google8008f44aed7d1b7d.html  구글 서치 콘솔 소유 확인 파일
├── assets/
│   ├── style.css         전체 스타일 (공무원·연말정산 계산기 사이트와 같은 디자인 톤)
│   └── app.js            계산 엔진 + 화면 연결 (외부 라이브러리 0개)
└── tests/
    ├── calc.test.js      계산 검증 (Node용 / 209개 항목)
    ├── run_tests.py      계산 검증 (Python + QuickJS 실행기)
    ├── check_html.py     HTML 태그·id·메타태그·링크 정적 점검
    ├── dom_shim.js       검증용 최소 DOM 흉내
    ├── dom_smoke.js      화면 연결 스모크 테스트 (189개 항목)
    ├── run_dom_test.py   스모크 테스트 실행기 (Python + QuickJS)
    └── browser_smoke.py  실제 브라우저(Playwright Chromium) 스모크 테스트 (45개 항목)
```

`index.html` 하나만 열어도 계산기가 동작합니다. CSS·JS를 인라인으로 합치고 싶다면
`assets/style.css`와 `assets/app.js` 내용을 각각 `<style>`, `<script>`로 붙여 넣으면 됩니다.

---

## 2. 테스트 실행

```bash
node tests/calc.test.js          # 계산 엔진 검증 (Node.js)
python3 tests/run_tests.py       # 같은 계산 검증 (Python + QuickJS, quickjs 없이 Node 대체)
python3 tests/run_dom_test.py    # 화면 연결 스모크 테스트 (Python + QuickJS)
python3 tests/check_html.py      # HTML 정적 점검
python3 tests/browser_smoke.py   # 로컬 HTTP 서버 + 실제 Chromium 브라우저 스모크 테스트
```

- `quickjs` 파이썬 모듈: `python3 -m pip install quickjs`
- 실제 브라우저 테스트: `python3 -m pip install playwright && python3 -m playwright install chromium`
  - 스크린샷 저장 위치: `downloads/youth-savings-calc-preview.png`(데스크톱 미리보기),
    `downloads/youth-savings-calc-full.png`(데스크톱 전체), `downloads/youth-savings-calc-mobile.png`(모바일)

---

## 3. 계산 기준 (2026년 청년미래적금 모집 · 금융위원회 안내)

- **조세특례제한법 제91조의25** (청년미래적금 비과세, 2028년 12월 31일까지 가입)
  - 같은 법 시행령 제93조의11: 가입일 현재 만 19~34세(병역 이행기간 최대 6년 차감), 소상공인 매출 3억 원 이하, 1인 1계좌·연 600만 원·3년
- **금융위원회 보도자료(2026.5.14 · 5.29 · 6.15 · 6.22 · 9.16 · 9.30)**
  - 3년 만기 자유적립식, 월 최대 50만 원, 3년 고정금리 기본 5% + 우대 2~3%p = 최대 7~8%
  - 정부기여금: 우대형 12% · 일반형 6% · 비과세 전용(기여금 없음)
  - 소득 기준(총급여 / 종합소득): 우대형 3,600만 / 2,600만, 일반형 6,000만 / 4,800만, 비과세 전용 7,500만 / 6,300만 이하
  - 우대형: 중소기업 재직·신규취업자 또는 연매출 1억 원 이하 소상공인 + 가구 중위소득 150% 이하(맞벌이 2인 200% 이하)
  - 일반형·비과세 전용: 가구 중위소득 200% 이하(맞벌이 2인 250% 이하)
  - 기여금 이자는 기본금리 5% 적용(금융위 7%·8% 예시와 동일한 방식)
- **청년도약계좌** (조세특례제한법 제91조의22, 2025.12.31 신규 가입 종료)
  - 5년 만기, 월 최대 70만 원, 기본 4.5% + 소득우대 0.5% + 은행우대 최대 1.0%
  - 정부기여금(2025.1월 납입분부터): 매칭한도 40/50/60/70만 원에 6.0/4.6/3.7/3.0%, 초과분(월 70만 원까지) 3.0%
  - 갈아타기: 청년미래적금 가입 승인 후 계좌개설 기간 내 ‘청년미래적금 가입 목적 특별중도해지’ 시 기존 기여금·비과세 유지
- **ISA** (조세특례제한법 제91조의18)
  - 의무가입 3년, 연 2,000만 원·최대 1억 원, 순수익 일반형 200만 원 / 서민형 400만 원 비과세, 초과분 9.9% 분리과세
  - 서민형: 직전연도 총급여 5,000만 원 또는 종합소득 3,800만 원 이하
- **일반 과세 적금**: 이자소득세 15.4%(소득세 14% + 지방소득세 1.4%)
- 단리·매월 같은 금액 납입 가정, 이자 원 단위 버림·세금 원 단위 반올림

---

## 4. 면책

모든 계산 결과는 **모의 계산 결과이며 실제 만기 수령액은 은행별 우대금리 조건, 납입 시기·금액,
정부기여금 심사 결과에 따라 달라질 수 있습니다.**
정본은 금융위원회 공고와 취급기관(서민금융진흥원·은행) 안내입니다.
문의: `gongmuwon.calc.help@gmail.com`
