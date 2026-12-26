# mi-reader

로컬 마크다운 문서를 Chrome 에서 읽고, 읽던 위치를 에이전트나 동료에게 짧은 참조로 전하는 확장이다.
Claude Code 스킬과 한 쌍으로 쓴다.

```text
docs/design.md:42 (§3.2 재시도 정책) "3회까지 재시도한다"
  → 5회로 늘리고 간격도 적어 줘
```

- 텍스트를 선택하면 `[복사]`와 `[메모]`가 뜬다. `[복사]`는 그 위치 하나를 바로 복사한다.
- `[메모]`로 여러 곳에 메모를 달고 `[모두 복사]`를 누르면 위치와 메모가 한 번에 복사되고 목록이 비워진다.
- 왼쪽에는 Git 루트 아래의 파일, 오른쪽에는 목차가 나온다. html 은 새 탭에서 그대로 열린다. 경계를 끌어 너비를 바꿀 수 있다.
- 탐색기에는 코드도 나온다. `문서만`을 고르면 md 와 html 만 남는다. 코드와 텍스트 파일은 줄 번호를 붙여 읽기 전용으로 보여 주고, md 처럼 위치를 복사하고 메모를 단다.
  Chrome 에서 바로 연 로컬 텍스트 파일도 이렇게 보인다. 1MB 가 넘으면 Chrome 의 원래 화면을 둔다.
- 문서가 바뀌면 자동으로 다시 그린다. 테마는 시스템 설정을 따르고, 버튼으로 고정할 수 있다.
- 왼쪽 위 로고 옆에 테마, 설정(본문 글자 크기, 좌우 여백, 찾아간 줄의 강조색), 도움말 버튼이 있다. 도움말에 사용법과 Claude Code 에서 편하게 쓰는 방법(경로를 링크로 쓰게 하는 규칙, Ctrl+클릭)이 있다.
  내용은 `extension/static/help.md` 에서 고친다.
- 문서 내용과 메모는 PC 밖으로 나가지 않는다. 다만 문서에 `https://` 이미지가 있으면 그 이미지는 불러온다.

참조의 경로는 Git 루트 기준이라 clone 한 위치가 달라도 통하고, mi-reader 가 없는 사람도 읽을 수 있다.

## 설치

Node 는 필요 없다. 빌드한 결과가 `extension/dist` 에 들어 있다.

1. 이 저장소를 clone 한다.
2. Chrome 에서 `chrome://extensions` 를 열고 오른쪽 위의 "개발자 모드"를 켠다.
3. "압축해제된 확장 프로그램을 로드합니다"를 누르고 `extension/dist` 폴더를 고른다.
4. mi-reader 의 "세부정보"에서 **"파일 URL에 대한 액세스 허용"을 켠다.** 켜지 않으면 아무 일도 일어나지 않는다.
5. Markdown Reader 같은 다른 마크다운 확장은 끈다. 같은 파일을 서로 그리려고 한다.

갱신할 때는 pull 한 다음 `chrome://extensions` 에서 mi-reader 의 새로 고침 버튼을 누르고, 열어 둔 문서도 새로 고친다.

### 스킬

"계획서 보여줘"라고 하면 문서를 Chrome 으로 열고, 붙여 넣은 참조의 위치를 찾아 읽는다. 저장소 폴더의 `pwsh` 에서 연결한다.

```powershell
New-Item -ItemType Junction -Path "$HOME\.claude\skills\mi-reader" -Target "$PWD\skill\mi-reader"
```

## 개발

[just](https://github.com/casey/just) 와 Node, PowerShell 7(`pwsh`)이 필요하다. 처음 한 번은 `just setup` 을 돌린다.

| 명령 | 하는 일 |
|---|---|
| `just build` | 확장을 빌드해 `extension/dist` 에 넣는다. `dist` 도 함께 커밋한다 |
| `just test` | 전체 시험. 빌드한 뒤 단위, 실제 Chromium, 스킬 시험을 차례로 돌린다 |
| `just test-unit`, `just test-e2e memos` | 시험 일부만 돌린다 |
| `just corpus D:/docs` | 폴더 안의 한글 md 로 줄 번호가 맞는지 확인한다 |
| `just version 0.2.0` | 버전을 올리고 빌드한다 |
| `just release` | 전체 시험을 통과하면 동료에게 줄 `release/mi-reader-<버전>.zip` 을 만든다 |

### 동료에게 배포하기

1. `just version 0.2.0` 으로 버전을 올리고 커밋한다.
2. `just release` 를 돌린다. 커밋하지 않은 것이 있으면 멈춘다.
3. `release/` 의 zip 을 보낸다. 확장, 스킬, 설치 안내(`INSTALL.txt`)가 들어 있어 받는 사람은 Git 이나 Node 가 없어도 된다.

설계는 [docs/superpowers/specs/2026-12-26-mi-reader-design.md](docs/superpowers/specs/2026-12-26-mi-reader-design.md) 에 있다.
