# mi-reader justfile
set windows-shell := ["pwsh.exe", "-NoLogo", "-NoProfile", "-Command"]

# 명령 목록 표시
default:
    @just --list

# 개발에 필요한 것 설치 (처음 한 번)
[working-directory: 'extension']
setup:
    npm install
    npx playwright install chromium --no-shell

# 확장을 빌드해 extension/dist 에 넣는다. 그다음 chrome://extensions 에서 새로 고침을 누른다
[working-directory: 'extension']
build:
    npm run build

# 전체 시험: 빌드, 단위, 실제 Chromium, 스킬
test: build test-unit test-e2e test-skill

# 단위 시험
[working-directory: 'extension']
test-unit:
    npm test

# 실제 Chromium 에서 시험 (예: just test-e2e memos). 먼저 빌드해야 한다
[working-directory: 'extension']
test-e2e *ARGS:
    npm run e2e -- {{ARGS}}

# 스킬이 문서를 여는 스크립트 시험. pwsh 가 없는 동료 PC 도 있으므로 Windows PowerShell 로도 돌린다
test-skill:
    pwsh -NoProfile -File skill/mi-reader/open.test.ps1
    powershell -NoProfile -ExecutionPolicy Bypass -File skill/mi-reader/open.test.ps1

# 폴더 안의 실제 한글 문서로 줄 번호 확인 (예: just corpus D:/docs)
[working-directory: 'extension']
corpus DIR:
    $env:MI_CORPUS = '{{DIR}}'; npm run corpus

# README 의 로고와 화면을 docs/images 에 다시 찍는다
[working-directory: 'extension']
readme-images: build
    npm run readme-images

# 버전 올리기 (예: just version 0.2.0)
[working-directory: 'extension']
version VERSION:
    npm version {{VERSION}} --no-git-tag-version
    npm run build

# 동료에게 줄 zip 을 release/ 에 만든다. 전체 시험을 통과하고 모두 커밋돼 있어야 한다
release: test
    pwsh -NoProfile -File packaging/release.ps1
