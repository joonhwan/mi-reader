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
/** span 이 null 이면 위치를 잃은 메모다. */
export type Memo = { id: string; note: string; anchor: Anchor; span: Span | null };
/** version 은 span 이 가리키는 문서의 판이다. */
export type MemoSet = { version: string; memos: Memo[] };
