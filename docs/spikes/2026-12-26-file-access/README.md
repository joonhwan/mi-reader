# file:// 접근 확인용 시제품

버릴 코드다. 확장이 폴더 목록, Git 루트, `#L` 위치, 클립보드를 다룰 수 있는지만 봤다.
결과는 `docs/handoff.md` 의 "시제품으로 확인한 것"에 있다.

`run.py <작업 폴더> <chrome.exe>` 는 작업 폴더에 `ext/`(이 확장)와 시험용 Git 저장소 `repo/`, 그 worktree `wt/` 가
있고, 각각에 `docs/설계 문서/design.md` 가 있다고 가정한다. 시험용 저장소는 옮기지 않았다.

실행: `uv run --no-project --with playwright python run.py <작업 폴더> <chrome.exe>`
