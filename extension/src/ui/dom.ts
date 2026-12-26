type Props = Record<string, string | ((event: MouseEvent) => void)>;

/** 요소를 만든다. `onclick` 만 함수이고 나머지는 속성이다. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') element.addEventListener('click', event => value(event as MouseEvent));
    else element.setAttribute(name, value);
  }
  element.append(...children);
  return element;
}
