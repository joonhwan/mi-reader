import { showAsCode } from './files.ts';

/**
 * md 가 아닌 로컬 파일마다 도는 작은 스크립트. 텍스트 파일이면 서비스 워커에 화면을 넣어 달라고 한다.
 * 큰 main.js 와 style.css 를 html 이나 이미지에까지 넣지 않으려고 나눴다.
 */
const { contentType, documentElement } = document;
const isText = (contentType.startsWith('text/') && contentType !== 'text/html') || /^application\/.*(json|javascript)$/.test(contentType);
// XML 은 HTMLDocument 가 아니라서 화면을 넣을 수 없다.
if (isText && document instanceof HTMLDocument) {
  documentElement.style.visibility = 'hidden'; // 원문이 번쩍 보이지 않게 가린다. 화면이 들어간 뒤에는 style.css 가 맡는다.
  showAsCode()
    .catch(error => console.error('[mi-reader]', error))
    .finally(() => { documentElement.style.visibility = ''; });
}
