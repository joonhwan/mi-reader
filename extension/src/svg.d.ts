/** esbuild 가 SVG 파일의 내용을 문자열로 넣는다. */
declare module '*.svg' {
  const source: string;
  export default source;
}
