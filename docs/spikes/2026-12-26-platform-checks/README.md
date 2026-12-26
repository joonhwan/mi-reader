# 플랫폼 가정 확인용 시제품

버릴 코드다. 설계가 기대는 Chrome 동작 네 가지만 봤다. **모두 된다.**

2026-12-26, mermaid 13. 앞의 셋은 Playwright 의 Chromium(1228), 마지막은 설치된 Chrome 159 에서 확인했다.

| 확인한 것 | 결과 |
|---|---|
| content script 에서 mermaid 그리기 | 된다. `chrome.scripting.executeScript` 로 넣으면 같은 격리 영역의 `globalThis.mermaid` 로 쓸 수 있고 CSP 오류가 없다 |
| content script 가 만든 CSS Custom Highlight | 화면에 보인다. 본문 DOM 을 바꾸지 않고 글자에 표시할 수 있다 |
| 클릭 → 파일 다시 읽기 → 클립보드 쓰기 | 된다 |
| PowerShell `Start-Process chrome.exe` 로 `#L42` 가 붙은 주소 열기 | `location.hash` 로 그대로 온다. 경로에 한글과 공백이 있어도 된다 |

아직 사람이 확인하지 않은 것: 사용자의 Chrome 159 에 확장을 직접 올리기, 회사 PC 에 확장 올리기.

실행: `uv run --no-project --with playwright python run.py <mermaid.min.js> <chromium chrome.exe> <빈 작업 폴더>`
