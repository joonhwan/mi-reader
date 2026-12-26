/** 올바르게 인코딩된 부분만 푼다. `100%.md` 처럼 인코딩하지 않은 % 는 그대로 둔다. */
function decode(part: string): string {
  return part.replace(/(?:%[0-9a-f]{2})+/gi, run => {
    try {
      return decodeURIComponent(run);
    } catch {
      return run;
    }
  });
}

/** `D:/repo/가.md` 꼴의 경로. 드라이브 글자는 대문자로 맞춘다. */
function filePath(url: string): string {
  const path = url.replace(/[?#].*$/s, '').replace(/^file:\/\/\/?/, '').split('/').map(decode).join('/');
  return path.replace(/^[a-z]:/, drive => drive.toUpperCase());
}

/** 같은 파일이면 어디서 열었든 같은 문자열이 되는 주소. 쿼리와 해시는 뗀다. */
export function canonicalUrl(url: string): string {
  const [drive, ...rest] = filePath(url).split('/');
  return `file:///${[drive, ...rest.map(encodeURIComponent)].join('/')}`;
}

/** 우리가 그리지 않고 Chrome 이 그대로 보여 주는 문서. 읽던 md 를 밀어내지 않게 새 탭에서 연다. */
export const isHtml = (path: string): boolean => /\.html?$/i.test(path);

/** 참조에 쓰는 경로. 루트를 모르거나 루트 밖이면 절대 경로다. */
export function refPath(rootUrl: string | null, fileUrl: string): string {
  const file = filePath(fileUrl);
  const root = rootUrl === null ? null : filePath(rootUrl);
  return root !== null && file.startsWith(root) ? file.slice(root.length) : file;
}
