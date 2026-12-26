/** 원문의 줄 범위. 1부터 세고 양 끝을 포함한다. */
export type LineRange = [number, number];
/** 화면 글자 색인의 구간. end 는 포함하지 않는다. */
export type Span = { start: number; end: number };
export type Heading = { level: number; text: string; slug: string; line: number };
export type Entry = { name: string; url: string; isDir: boolean };
/** 문서가 바뀌어도 다시 찾을 수 있게 저장하는 위치 */
export type Anchor = {
  /** 선택한 글자 전체. 공백은 한 칸으로 줄어 있다. */
  quote: string;
  before: string;
  after: string;
  section: string | null;
  lines: LineRange;
};
/** version 판의 문서에서 확실히 아는 위치 */
export type Place = { version: string; anchor: Anchor; span: Span };
/**
 * anchor 와 span 은 지금 문서에서 찾은 위치다. span 이 null 이면 위치를 잃은 메모다.
 * 다시 찾을 때는 origin 에서 출발한다. 문구만 맞아 잠깐 다른 곳에 붙었어도 처음 위치를 잊지 않는다.
 */
export type Memo = { id: string; note: string; anchor: Anchor; span: Span | null; origin: Place };
/** version 은 span 이 가리키는 문서의 판이다. */
export type MemoSet = { version: string; memos: Memo[] };
