/**
 * 파일을 여는 방법. `md` 와 `code` 는 우리가 그린다. `html` 과 `tab` 은 새 탭에서 Chrome 이 그대로 보여 준다.
 * `none` 은 Chrome 이 내려받는 것이라 열지 않는다.
 */
export type Kind = 'md' | 'code' | 'html' | 'tab' | 'none';

const words = (text: string) => text.split(' ');
/** 여기에 없는 확장자는 텍스트로 보고 `code` 로 연다. */
const KINDS = new Map<string, Kind>([
  ...words('md markdown').map(ext => [ext, 'md'] as const),
  ...words('html htm').map(ext => [ext, 'html'] as const),
  ...words('png jpg jpeg gif webp bmp ico svg avif pdf mp4 webm mp3 wav '
    // Chrome 이 HTML 이 아닌 문서로 열어 우리 화면을 넣을 수 없다.
    + 'xml xhtml xsd xsl xslt wsdl resx config csproj vbproj fsproj vcxproj filters props targets nuspec').map(ext => [ext, 'tab'] as const),
  ...words('zip 7z rar gz tgz bz2 xz tar iso jar war nupkg whl exe dll msi pdb lib obj so class pyc bin '
    + 'doc docx xls xlsx ppt pptx hwp hwpx csv xaml psd tif tiff ttf otf woff woff2 eot db sqlite lnk').map(ext => [ext, 'none'] as const),
]);

/** 이름, 경로, 주소 어느 것이든 받는다. 쿼리와 해시는 떼고 준다. */
export const kindOf = (path: string): Kind => KINDS.get(/\.([^./]+)$/.exec(path)?.[1]!.toLowerCase() ?? '') ?? 'code';
export const isDocument = (kind: Kind) => kind === 'md' || kind === 'html';
/** 읽던 문서를 밀어내지 않게 새 탭에서 연다. */
export const opensInTab = (kind: Kind) => kind === 'html' || kind === 'tab';
