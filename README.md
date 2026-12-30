<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
  <img src="docs/images/logo-light.png" alt="mi-reader" width="300">
</picture>

**터미널에서 일하다가 문서를 바로 펼쳐 보는 Chrome 리더**

코드 에디터를 열지 않아도, 로컬 md와 html 문서를 Chrome에서 편하게 읽을 수 있어요.

**한국어** · [English](README.en.md)

</div>

| 밝은 테마 | 어두운 테마 |
|:---:|:---:|
| ![밝은 테마로 연 설계 문서. 왼쪽에 파일 목록, 오른쪽에 메모와 목차가 있다](docs/images/ko-light.png) | ![같은 문서를 어두운 테마로 연 화면](docs/images/ko-dark.png) |

## 왜 만들었나요?

터미널에서 일하다 보면 문서를 읽을 일이 자주 생깁니다. Claude Code 같은 에이전트가 설계 문서나 보고서를 써 줄 때는 더 그렇죠.
그런데 md 파일 하나 읽자고 코드 에디터를 켜고 미리 보기 창까지 여는 건 꽤 번거롭습니다. 터미널에서 그대로 읽자니 표와 그림이 보이지 않고요.

mi-reader는 이럴 때 쓰는 가벼운 리더입니다.

- **바로 열려요.** 서버를 띄우거나 파일을 변환할 필요 없이, Chrome으로 파일을 열기만 하면 됩니다.
- **읽기 편해요.** 표, 체크리스트, 코드 강조, 알림 상자, mermaid 그림까지 깔끔하게 보여 줍니다.
- **옆 문서로 바로 옮겨 가요.** 왼쪽에는 저장소의 파일 목록이, 오른쪽에는 목차가 있습니다. 코드 파일도 줄 번호와 함께 볼 수 있어요.
- **읽던 곳을 짧게 전할 수 있어요.** 고칠 곳을 선택하고 메모한 다음 복사해서, 에이전트나 동료에게 붙여 넣으면 됩니다.

```text
docs/payment-retry.md:7 (§1. 재시도 정책) "3회까지 재시도합니다"
  → 5회로 늘리는 게 어떨까요?
```

문단을 통째로 복사하지 않아도 어디를 말하는지 정확히 전해집니다. mi-reader가 없는 사람도 읽을 수 있고요.

> [!NOTE]
> 문서 내용과 메모는 PC 밖으로 나가지 않습니다. 다만 문서에 `https://`로 시작하는 이미지가 있으면, 그 이미지는 인터넷에서 불러옵니다.

## 설치 방법

Windows의 Chrome에서 만들고 시험했습니다. Git이나 Node는 없어도 됩니다.

1. [최신 릴리스](https://github.com/joonhwan/mi-reader/releases/latest)의 Assets에서 `mi-reader-<버전>.zip`을 받아 풉니다. Chrome이 이 폴더를 계속 읽으므로, `D:\tools`처럼 지우지 않을 곳에 풀어 주세요. `Source code`는 받지 않아도 됩니다.
2. Chrome 주소창에 `chrome://extensions`를 입력하고, 오른쪽 위의 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고, 압축을 푼 `mi-reader` 폴더 안의 `extension`을 고릅니다.
4. mi-reader의 **세부정보**에서 **파일 URL에 대한 액세스 허용**을 켭니다.

> [!IMPORTANT]
> 4번을 빠뜨리면 문서를 열어도 아무 변화가 없습니다. Markdown Reader 같은 다른 마크다운 확장을 쓰고 있다면 꺼 주세요. 같은 문서를 서로 그리려고 해서 화면이 이상해집니다.

이제 md 파일을 Chrome 창에 끌어다 놓아 보세요. 위와 같은 화면이 나오면 설치가 끝난 것입니다.

### 터미널에서 바로 열기

PowerShell 프로필에 아래 함수를 넣어 두면 터미널에서 문서를 바로 열 수 있습니다. `notepad $PROFILE`로 프로필을 열고, 경로는 압축을 푼 위치로 바꿔 주세요.

```powershell
function mread { & "D:\tools\mi-reader\skill\open.ps1" @args }
```

터미널을 새로 열면 이렇게 쓸 수 있어요.

```powershell
mread docs/design.md       # 문서 열기
mread docs/design.md 42    # 42번째 줄로 바로 가기
mread report.html          # html은 Chrome이 그대로 보여 줍니다
```

### Claude Code와 함께 쓰기 (선택)

압축을 푼 `mi-reader` 폴더에서 아래 명령으로 스킬을 연결합니다.

```powershell
New-Item -ItemType Junction -Path "$HOME\.claude\skills\mi-reader" -Target "$PWD\skill"
```

그러면 Claude Code에게 "계획서 보여줘"라고만 해도 문서가 Chrome에 열립니다. 복사한 위치나 메모를 붙여 넣으면 Claude가 그 자리를 찾아 읽고요.

### 새 버전으로 바꾸기

새 zip을 풀어 예전과 **같은 자리**의 `mi-reader` 폴더를 바꾼 다음, `chrome://extensions`에서 mi-reader의 새로 고침 버튼을 누릅니다. 열어 둔 문서도 새로 고쳐 주세요. 폴더 자리가 달라지면 메모와 설정이 사라집니다.

## 사용법

### 읽던 곳 전하기

1. 전하고 싶은 글자를 마우스로 선택합니다.
2. 바로 아래에 뜨는 버튼 중 하나를 누릅니다.
   - **복사**: 그 위치 하나를 바로 복사합니다.
   - **메모**: 하고 싶은 말을 적어 둡니다. 여러 곳에 달 수 있습니다.
3. 다 읽었으면 오른쪽 위의 **모두 복사**를 누릅니다. 메모가 문서 순서대로 한 번에 복사되고 목록은 비워집니다.
4. 에이전트나 동료에게 붙여 넣습니다.

복사하기 전에는 탭을 닫아도 메모가 남아 있으니 천천히 읽으셔도 됩니다. 경로는 Git 저장소를 기준으로 적히기 때문에, 저장소를 다른 폴더에 받은 동료에게도 그대로 통합니다.

### 코드도 함께 보기

![줄 번호와 함께 연 코드 파일. 주소로 찾아간 13번째 줄이 초록색으로 표시되어 있다](docs/images/ko-code.png)

왼쪽 목록에서 코드 파일을 누르면 줄 번호와 함께 보여 줍니다. 문서와 똑같이 위치를 복사하고 메모를 달 수 있어요. 목록이 길어서 불편하면 **문서만**을 눌러 md와 html만 남기세요.

| 파일 | 누르면 |
|---|---|
| md | 읽기 좋게 그려서 보여 줍니다 |
| 코드와 텍스트 | 줄 번호를 붙여 읽기 전용으로 보여 줍니다. 1MB가 넘으면 Chrome의 원래 화면이 나옵니다 |
| html, 이미지, PDF, XML | 새 탭에서 Chrome이 그대로 보여 줍니다. 복사와 메모는 되지 않습니다 |
| zip, 오피스 문서 등 | Chrome이 보여 줄 수 없는 파일이라 흐리게 표시됩니다 |

### 그림 크게 보기

이미지를 누르면 페이지를 떠나지 않고 크게 볼 수 있습니다. mermaid 그림은 마우스를 올리면 나오는 버튼을 누르세요. 크게 뜬 그림을 한 번 더 누르면 원래 크기로 바뀌고, `Esc`를 누르면 읽던 자리로 돌아옵니다.

### 내 눈에 맞게 바꾸기

- **테마**: 왼쪽 위의 테마 버튼으로 시스템 설정 따르기, 밝게, 어둡게 중에서 고릅니다.
- **설정**: 본문 글자 크기, 좌우 여백, 찾아간 줄의 강조색을 바꿉니다.
- **언어**: 설정에서 한국어와 영어 중에 고릅니다. 처음에는 Chrome의 언어를 따라서, 한국어면 한국어로 나오고 그 밖에는 영어로 나옵니다.
- **패널**: 본문과의 경계를 끌면 너비가 바뀌고, 버튼을 누르면 접힙니다. 창이 좁아지면 저절로 접힙니다.

문서를 고치면 화면도 1초쯤 뒤에 저절로 바뀝니다. 에이전트가 문서를 고치는 동안 옆에 띄워 두기 좋아요.

더 자세한 사용법은 화면 왼쪽 위의 **도움말** 버튼을 누르거나 [도움말 문서](extension/static/help.md)에서 볼 수 있습니다. 터미널에서 Ctrl+클릭으로 문서를 여는 방법과 문제가 생겼을 때 확인할 것도 정리해 두었습니다.

## 개발 방법

[just](https://github.com/casey/just), Node, PowerShell 7(`pwsh`)이 필요합니다. 처음 한 번은 `just setup`으로 필요한 것을 설치해 주세요.

```powershell
just setup    # 처음 한 번
just build    # 빌드해서 extension/dist에 넣기
just test     # 전체 시험
```

코드를 고친 다음에는 `just build`를 돌리고, `chrome://extensions`에서 새로 고침을 누르면 바로 확인할 수 있습니다. Chrome에는 저장소의 `extension/dist`를 올려 둡니다.

| 명령 | 하는 일 |
|---|---|
| `just build` | 확장을 빌드합니다. 받는 사람이 빌드하지 않아도 되도록 `dist`도 함께 커밋합니다 |
| `just test` | 빌드한 뒤 단위 시험, 실제 Chromium 시험, 스킬 시험을 차례로 돌립니다 |
| `just test-unit`, `just test-e2e memos` | 시험의 일부만 돌립니다 |
| `just corpus D:/docs` | 실제 문서가 든 폴더로 줄 번호가 맞는지 확인합니다 |
| `just readme-images` | 이 문서의 로고와 화면을 다시 찍습니다 |
| `just version 0.2.0` | 버전을 올리고 빌드합니다 |
| `just release` | 전체 시험을 통과하면 배포할 zip을 만듭니다 |

### 릴리스하기

1. `just version 0.2.0`으로 버전을 올리고, 커밋해서 push합니다.
2. `just release`를 돌립니다. 커밋하지 않은 변경이 있으면 멈추고 알려 줍니다.
3. `release/`에 생긴 zip을 GitHub 릴리스에 올립니다. 확장, 스킬, 설치 안내가 모두 들어 있습니다.

   ```powershell
   gh release create v0.2.0 release/mi-reader-0.2.0.zip --target main --title "mi-reader 0.2.0" --generate-notes
   ```

### 더 읽을거리

- [설계 문서](docs/superpowers/specs/2026-12-26-mi-reader-design.md): 무엇을 왜 이렇게 만들었는지 정리했습니다. 동작을 바꾸면 이 문서도 함께 고쳐 주세요.
- 도움말 원본: [한국어](extension/static/help.md), [영어](extension/static/help.en.md). 한쪽을 고치면 다른 쪽도 함께 고쳐 주세요.
