/** 원문의 줄 범위. 1부터 세고 양 끝을 포함한다. */
export type LineRange = [number, number];
/** 화면 글자 색인의 구간. end 는 포함하지 않는다. */
export type Span = { start: number; end: number };
export type Heading = { level: number; text: string; slug: string; line: number };
export type Entry = { name: string; url: string; isDir: boolean };
