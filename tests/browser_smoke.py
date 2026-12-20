#!/usr/bin/env python3
"""
2026 청년미래적금·ISA 만기 비교 계산기 — 실제 브라우저 스모크 테스트

로컬 HTTP 서버(127.0.0.1, 임의 포트)를 띄우고 Playwright Chromium(헤드리스)으로
index.html 을 열어 샘플 클릭·입력 변경·결과 갱신·모바일 뷰포트 레이아웃을 확인하고
데스크톱·모바일 스크린샷을 저장합니다.

준비:
  python3 -m pip install playwright
  python3 -m playwright install chromium
실행:
  python3 tests/browser_smoke.py
"""
import functools
import http.server
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent.parent
DOWNLOADS = WORKSPACE / "downloads"

DESKTOP_SHOT = DOWNLOADS / "youth-savings-calc-preview.png"
DESKTOP_FULL = DOWNLOADS / "youth-savings-calc-full.png"
MOBILE_SHOT = DOWNLOADS / "youth-savings-calc-mobile.png"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):  # noqa: A003
        pass


class LocalServer:
    def __init__(self, directory: pathlib.Path):
        handler = functools.partial(QuietHandler, directory=str(directory))
        self.httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
        self.httpd.daemon_threads = True
        self.port = self.httpd.server_address[1]
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *exc):
        self.httpd.shutdown()
        self.httpd.server_close()


def main() -> int:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.stderr.write("playwright 모듈이 필요합니다.\n  python3 -m pip install playwright\n")
        return 2

    passed = 0
    failed = 0

    def check(cond, label, extra=""):
        nonlocal passed, failed
        if cond:
            passed += 1
            print(f"  ✓ {label}" + (f" → {extra}" if extra != "" else ""))
        else:
            failed += 1
            print(f"  ✗ {label}" + (f" → {extra}" if extra != "" else ""))

    def text(page, sel):
        return page.locator(sel).inner_text().strip()

    with LocalServer(ROOT) as srv:
        base = f"http://127.0.0.1:{srv.port}/index.html"
        print("=" * 66)
        print(f" 실제 브라우저 스모크 테스트 — {base}")
        print("=" * 66)

        with sync_playwright() as p:
            browser = p.chromium.launch()
            try:
                # ── 데스크톱 ──────────────────────────────────────
                ctx = browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
                # 애드센스 등 외부 요청은 오프라인 환경에서 응답을 기다리지 않도록 막습니다.
                ctx.route("**/*", lambda route: route.continue_()
                          if route.request.url.startswith(f"http://127.0.0.1:{srv.port}/")
                          else route.abort())
                page = ctx.new_page()
                page_errors = []
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))

                page.goto(base, wait_until="domcontentloaded")
                page.wait_for_selector("#r-badge")
                print("\n[1] 데스크톱 — 초기 렌더링")
                check(page.title().startswith("2026 청년미래적금"), "문서 제목", page.title())
                check(text(page, "#r-badge") == "조건 입력", "가입 유형 배지", text(page, "#r-badge"))
                check(text(page, "#r-total") == "—", "결과 미표시", text(page, "#r-total"))
                check(text(page, "#c-isa-total") == "19,387,500원", "초기 ISA 계산", text(page, "#c-isa-total"))
                check(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"),
                      "데스크톱 가로 넘침 없음",
                      page.evaluate("document.documentElement.scrollWidth + '/' + window.innerWidth"))

                print("\n[2] 데스크톱 — 중소기업 청년 샘플 클릭")
                page.click("#f-sample-sme")
                page.wait_for_function("document.getElementById('r-badge').textContent === '우대형 12%'")
                check(text(page, "#r-badge") == "우대형 12%", "우대형 판정", text(page, "#r-badge"))
                check(text(page, "#r-total") == "22,269,000", "3년 만기 예상 수령액", text(page, "#r-total"))
                check(text(page, "#r-contribution") == "2,160,000원", "정부기여금", text(page, "#r-contribution"))
                check(text(page, "#r-effective") == "연 18.2%", "환산 수익률", text(page, "#r-effective"))
                check(text(page, "#c-isa-total") == "19,387,500원", "ISA 비교", text(page, "#c-isa-total"))
                check(text(page, "#c-gen-total") == "19,173,825원", "일반 적금 비교", text(page, "#c-gen-total"))
                check(text(page, "#roll-doak-total") == "35,766,662", "도약계좌 5년 비교", text(page, "#roll-doak-total"))
                check(page.locator("#elig-list .elig-row.is-ok").count() == 4, "진단 4개 항목 통과",
                      str(page.locator("#elig-list .elig-row.is-ok").count()))
                check(page.locator("#bar-youth").evaluate("el => el.style.width") == "100%",
                      "막대 너비 100%", page.locator("#bar-youth").evaluate("el => el.style.width"))
                check(page.locator("#f-sample-status").is_visible(), "샘플 안내 표시")
                check(page.locator("#note-monthly-cap").is_hidden(), "월 한도 안내 숨김")

                print("\n[3] 데스크톱 — 입력 변경 → 결과 갱신")
                page.fill("#f-income", "65000000")
                page.wait_for_function("document.getElementById('r-badge').textContent === '비과세 전용'")
                check(text(page, "#r-total") == "19,942,500", "총급여 6,500만 → 비과세 전용", text(page, "#r-total"))
                check(text(page, "#r-contribution") == "0원", "비과세 전용 기여금 0원", text(page, "#r-contribution"))
                page.fill("#f-income", "80000000")
                page.wait_for_function("document.getElementById('r-badge').textContent === '미대상'")
                check(text(page, "#r-total") == "가입 불가", "총급여 8,000만 → 가입 불가", text(page, "#r-total"))
                check("is-fail" in page.locator("#elig-income").get_attribute("class"), "소득 진단 실패 표시")
                page.fill("#f-income", "32000000")
                page.wait_for_function("document.getElementById('r-badge').textContent === '우대형 12%'")
                check(text(page, "#r-total") == "22,269,000", "총급여 3,200만 복귀 → 우대형", text(page, "#r-total"))

                page.fill("#f-monthly", "700000")
                page.wait_for_function("!document.getElementById('note-monthly-cap').hidden")
                check(page.locator("#note-monthly-cap").is_visible(), "월 70만 원 → 한도 안내 표시")
                check("500,000원" in text(page, "#note-monthly-cap-text"), "한도 안내 문구",
                      text(page, "#note-monthly-cap-text")[:60] + "…")
                check(text(page, "#roll-doak-total") == "49,854,487", "도약계좌 70만 원 반영", text(page, "#roll-doak-total"))

                page.click("#f-sample-office")
                page.wait_for_function("document.getElementById('r-badge').textContent === '일반형 6%'")
                check(text(page, "#r-total") == "21,105,750", "직장인 샘플 → 일반형", text(page, "#r-total"))
                check("is-info" in page.locator("#elig-job").get_attribute("class"), "일반 직장인은 직종 안내")
                page.fill("#f-income", "55000000")
                page.wait_for_function("!document.getElementById('note-isa-type').hidden")
                check(text(page, "#r-isa-type-label") == "일반형", "ISA 서민형 요건 미달 → 일반형",
                      text(page, "#r-isa-type-label"))
                check(page.locator("#note-isa-type").is_visible(), "ISA 유형 안내 표시")

                page.select_option("#f-job", "small")
                page.wait_for_function("document.getElementById('label-income').textContent.indexOf('연 매출액') >= 0")
                check("연 매출액" in text(page, "#label-income"), "소상공인 라벨 변경", text(page, "#label-income"))
                check(page.locator("#field-income-kind").is_hidden(), "소상공인 선택 시 소득 구분 숨김")

                page.click("#f-reset")
                page.wait_for_function("document.getElementById('r-badge').textContent === '조건 입력'")
                check(text(page, "#r-total") == "—" and page.input_value("#f-birth") == "", "초기화")

                # 스크린샷용으로 샘플을 다시 불러옵니다.
                page.click("#f-sample-sme")
                page.wait_for_function("document.getElementById('r-badge').textContent === '우대형 12%'")
                page.evaluate("window.scrollTo(0, 0)")
                DOWNLOADS.mkdir(parents=True, exist_ok=True)
                # 미리보기: 히어로·입력·결과·가입 요건 진단이 한눈에 보이는 데스크톱 화면
                page.set_viewport_size({"width": 1280, "height": 1700})
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(DESKTOP_SHOT), full_page=False)
                check(DESKTOP_SHOT.exists() and DESKTOP_SHOT.stat().st_size > 50000, "데스크톱 미리보기 스크린샷 저장",
                      f"{DESKTOP_SHOT} ({DESKTOP_SHOT.stat().st_size:,} bytes)")
                page.screenshot(path=str(DESKTOP_FULL), full_page=True)
                check(DESKTOP_FULL.exists() and DESKTOP_FULL.stat().st_size > 50000, "데스크톱 전체 스크린샷 저장",
                      f"{DESKTOP_FULL} ({DESKTOP_FULL.stat().st_size:,} bytes)")
                check(len(page_errors) == 0, "자바스크립트 예외 없음", "; ".join(page_errors)[:120])
                ctx.close()

                # ── 모바일 ────────────────────────────────────────
                print("\n[4] 모바일(390×844) — 레이아웃·동작 확인")
                mctx = browser.new_context(
                    viewport={"width": 390, "height": 844},
                    device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR",
                )
                mctx.route("**/*", lambda route: route.continue_()
                           if route.request.url.startswith(f"http://127.0.0.1:{srv.port}/")
                           else route.abort())
                mpage = mctx.new_page()
                m_errors = []
                mpage.on("pageerror", lambda exc: m_errors.append(str(exc)))
                mpage.goto(base, wait_until="domcontentloaded")
                mpage.wait_for_selector("#r-badge")
                check(mpage.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"),
                      "모바일 가로 넘침 없음",
                      mpage.evaluate("document.documentElement.scrollWidth + '/' + window.innerWidth"))
                header_h = mpage.evaluate("document.querySelector('.site-header').getBoundingClientRect().height")
                check(header_h <= 170, "모바일 헤더가 화면을 과하게 차지하지 않음", f"{header_h:.0f}px")
                nav_rows = mpage.evaluate("document.querySelector('.nav').getBoundingClientRect().height")
                check(nav_rows <= 60, "모바일 메뉴 한 줄(가로 스크롤)", f"{nav_rows:.0f}px")
                mpage.tap("#f-sample-sme")
                mpage.wait_for_function("document.getElementById('r-badge').textContent === '우대형 12%'")
                check(text(mpage, "#r-total") == "22,269,000", "모바일 샘플 결과", text(mpage, "#r-total"))

                geo = mpage.evaluate("""() => {
                    const inputCard = document.querySelector('#calc .layout-2 > .card').getBoundingClientRect();
                    const result = document.querySelector('.result').getBoundingClientRect();
                    const total = document.getElementById('r-total').getBoundingClientRect();
                    const elig = document.getElementById('elig-list').getBoundingClientRect();
                    const body = document.body.getBoundingClientRect();
                    return { inputBottom: inputCard.bottom, resultTop: result.top,
                             totalLeft: total.left, totalRight: total.right,
                             eligLeft: elig.left, eligRight: elig.right, vw: window.innerWidth };
                }""")
                check(geo["resultTop"] >= geo["inputBottom"] - 1, "모바일 1열 세로 배치",
                      f"입력 카드 하단 {geo['inputBottom']:.0f} ≤ 결과 상단 {geo['resultTop']:.0f}")
                check(geo["totalLeft"] >= 0 and geo["totalRight"] <= geo["vw"], "결과 숫자 화면 안에 들어옴",
                      f"{geo['totalRight']:.0f} ≤ {geo['vw']}")
                check(geo["eligLeft"] >= 0 and geo["eligRight"] <= geo["vw"], "진단 카드 화면 안에 들어옴",
                      f"{geo['eligRight']:.0f} ≤ {geo['vw']}")
                wrap_ok = mpage.evaluate("""() => {
                    const w = document.querySelector('.compare-table').closest('.table-wrap');
                    return w.scrollWidth >= w.clientWidth && getComputedStyle(w).overflowX === 'auto';
                }""")
                check(wrap_ok, "비교 표는 가로 스크롤 영역 안에 있음")
                mpage.tap("#f-sample-office")
                mpage.wait_for_function("document.getElementById('r-badge').textContent === '일반형 6%'")
                check(text(mpage, "#r-total") == "21,105,750", "모바일 입력 변경 반응", text(mpage, "#r-total"))
                mpage.tap("#f-sample-sme")
                mpage.wait_for_function("document.getElementById('r-badge').textContent === '우대형 12%'")
                # 모바일은 결과 카드부터 가입 요건 진단까지 보이는 화면을 저장합니다.
                # (스무스 스크롤을 끄고 바로 이동시켜 캡처 순간의 어긋남을 막습니다)
                mpage.evaluate("""() => {
                    document.documentElement.style.scrollBehavior = 'auto';
                    const el = document.querySelector('.result');
                    window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 10);
                }""")
                mpage.wait_for_timeout(250)
                mpage.screenshot(path=str(MOBILE_SHOT), full_page=False)
                check(MOBILE_SHOT.exists() and MOBILE_SHOT.stat().st_size > 30000, "모바일 스크린샷 저장",
                      f"{MOBILE_SHOT} ({MOBILE_SHOT.stat().st_size:,} bytes)")
                check(len(m_errors) == 0, "모바일 자바스크립트 예외 없음", "; ".join(m_errors)[:120])
                mctx.close()
            finally:
                browser.close()

    print("\n" + ("✅ 브라우저 스모크 테스트 통과" if failed == 0 else "❌ 브라우저 스모크 테스트 실패"))
    print(f"(통과 {passed}개 / 실패 {failed}개)")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
