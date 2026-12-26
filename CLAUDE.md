# mi-reader

로컬 md 를 그리고 위치를 참조로 복사하는 Chrome 확장(`extension/`)과 Claude Code 스킬(`skill/mi-reader/`)이다.

- 무엇을 왜 만드는지는 `docs/superpowers/specs/2026-12-26-mi-reader-design.md` 가 기준이다. 동작을 바꾸면 함께 고친다.
- 확장 코드를 바꾸면 `just test` 를 돌리고 `dist/` 까지 커밋한다.
  다른 PC 에서는 빌드하지 않고 `dist/` 를 그대로 올려 쓴다.
- 줄 번호가 틀리면 이 도구를 쓸 이유가 없다. `src/render/` 나 `src/dom-index.ts` 를 바꾸면 `just corpus <폴더>` 로 실제 문서도 확인한다.
- 렌더링이나 색인 만드는 방법을 바꿔 같은 문서의 구간이 달라지면 `src/doc.ts` 의 `INDEX_VERSION` 을 올린다.
- 본문 DOM 의 글자 노드를 나누거나 바꾸지 않는다. 색인이 어긋난다. 표시는 CSS Custom Highlight 와 겹쳐 놓은 층으로 한다.
- 참조 형식을 바꾸면 `src/reference.ts` 와 `skill/mi-reader/SKILL.md` 를 함께 고친다.
- 화면에 나오는 문구는 `src/i18n.ts` 에 한국어와 영어를 함께 적는다.
- `docs/spikes/` 는 가능 여부만 확인하고 버린 코드다. 가져다 쓰지 않는다.
- `README.md` 를 고치면 영어판 `README.en.md` 도 함께 고친다. `help.md` 와 `help.en.md` 도 마찬가지다. 화면 모양이 바뀌면 `just readme-images` 로 이미지를 다시 찍는다.
