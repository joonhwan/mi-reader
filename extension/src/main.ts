import { readText } from './files.ts';

async function start(): Promise<void> {
  const source = await readText(location.href.split('#')[0]!);
  const article = document.createElement('article');
  article.id = 'mi-article';
  article.textContent = source;
  document.body.replaceChildren(article);
}

// 어떤 오류가 나도 mi-ready 를 붙여 Chrome 의 원래 화면이라도 보이게 한다.
const reveal = () => document.documentElement.classList.add('mi-ready');
document.addEventListener('DOMContentLoaded', () => {
  start().catch(error => console.error('[mi-reader]', error)).finally(reveal);
});
