import { makeAnchor, placeMemos, relocate } from './anchor.ts';
import { type Doc, freshDoc } from './doc.ts';
import type { App } from './main.ts';
import { memoStore } from './memos.ts';
import { refPath } from './paths.ts';
import { formatMemos, formatRef, sortMemos } from './reference.ts';
import type { Anchor, Memo, MemoSet, Span } from './types.ts';
import { el } from './ui/dom.ts';
import { memoAt, renderMarks, renderPanel } from './ui/memo-panel.ts';
import { closePopup, openEditor, openPopup } from './ui/popup.ts';
import { toast } from './ui/toast.ts';

const MOVED = '문서가 바뀌어 위치를 찾지 못했습니다';
/** version 판의 문서에서 고른 위치 */
type Picked = { anchor: Anchor; span: Span; version: string };

/** 선택한 곳을 복사하고 메모를 다는 기능을 붙인다. */
export function mountAnnotations(app: App, main: HTMLElement, panel: HTMLElement): void {
  const store = memoStore(app.doc.url);
  const layer = el('div', { class: 'mi-marks' });
  let set: MemoSet = { version: '', memos: [] };
  let undo: MemoSet | null = null;
  const path = async () => refPath(await app.rootUrl, app.doc.url);
  const place = (doc: Doc, from: MemoSet) => placeMemos(doc.dom.index, doc.version, from);

  // --- 보여 주기 ---
  const visible = () => sortMemos(place(app.doc, set).memos);
  function draw(): void {
    const memos = visible();
    if (!layer.isConnected) main.append(layer);
    renderPanel(panel, memos, { open: edit, copyAll, undo: undo && restore });
    renderMarks(layer, app.doc, memos, edit);
  }
  // --- 한 곳 복사 ---
  /** 고른 뒤에 파일이 바뀌었으면 새 문서에서 위치를 다시 찾는다. */
  async function locate(picked: Picked): Promise<{ doc: Doc; found: { anchor: Anchor; span: Span } | null }> {
    const doc = await freshDoc(app.doc);
    if (doc.version === picked.version) return { doc, found: picked };
    const span = relocate(doc.dom.index, picked.anchor);
    return { doc, found: span && makeAnchor(doc.dom.index, span) };
  }
  async function write(text: string, message: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('[mi-reader]', error);
      toast('복사하지 못했습니다');
      return false;
    }
    toast(message);
    return true;
  }
  /** 파일을 읽지 못하는 등 도중에 실패하면 알린다. */
  const guard = (task: () => Promise<void>, message: string) => () => {
    task().catch(error => {
      console.error('[mi-reader]', error);
      toast(message);
    });
  };
  const copyOne = (picked: Picked) => guard(async () => {
    const { found } = await locate(picked);
    if (!found) toast(MOVED);
    else await write(formatRef(await path(), found.anchor), '복사했습니다');
    getSelection()?.removeAllRanges();
  }, '복사하지 못했습니다');

  // --- 메모 ---
  function withEditor(at: DOMRect, note: string | null, done: Parameters<typeof openEditor>[2]): void {
    app.holdRefresh('memo', true);
    openEditor(at, note, result => {
      app.holdRefresh('memo', false);
      CSS.highlights.delete('mi-pending');
      done(result);
    });
  }
  function add(picked: Picked, at: DOMRect): void {
    // 입력창으로 옮겨 가면 선택이 풀리므로 어디를 골랐는지 따로 표시한다.
    CSS.highlights.set('mi-pending', new Highlight(...app.doc.dom.rangesOf(picked.span)));
    withEditor(at, null, result => {
      if (result.type !== 'save') return;
      guard(async () => {
        const { doc, found } = await locate(picked);
        const memo: Memo = { id: crypto.randomUUID(), note: result.note, ...(found ? { anchor: found.anchor, span: found.span } : { anchor: picked.anchor, span: null }) };
        await store.update(stored => ({ version: doc.version, memos: [...place(doc, stored).memos, memo] }));
      }, '메모를 저장하지 못했습니다')();
    });
  }
  function edit(memo: Memo, from: HTMLElement): void {
    const target = memo.span && app.doc.dom.rangesOf(memo.span)[0];
    if (target && panel.contains(from)) {
      const { top } = target.getBoundingClientRect();
      if (top < 0 || top > innerHeight - 200) scrollTo({ top: scrollY + top - innerHeight / 3 });
    }
    withEditor((target ?? from).getBoundingClientRect(), memo.note, result => {
      if (result.type === 'cancel') return;
      guard(async () => {
        await store.update(stored => ({
          ...stored,
          memos: result.type === 'delete' ? stored.memos.filter(other => other.id !== memo.id)
            : stored.memos.map(other => (other.id === memo.id ? { ...other, note: result.note } : other)),
        }));
      }, '메모를 저장하지 못했습니다')();
    });
  }
  const copyAll = guard(async () => {
    const doc = await freshDoc(app.doc);
    const copied = place(doc, await store.load());
    if (!await write(formatMemos(await path(), copied.memos), `메모 ${copied.memos.length}개를 복사했습니다`)) return;
    undo = copied;
    const ids = new Set(copied.memos.map(memo => memo.id));
    await store.update(stored => ({ ...stored, memos: stored.memos.filter(memo => !ids.has(memo.id)) }));
  }, '복사하지 못했습니다');
  const restore = guard(async () => {
    const { doc } = app;
    const cleared = undo;
    if (!cleared) return;
    undo = null;
    await store.update(stored => {
      const now = place(doc, stored).memos;
      const missing = place(doc, cleared).memos.filter(memo => !now.some(other => other.id === memo.id));
      return { version: doc.version, memos: [...missing, ...now] };
    });
  }, '되돌리지 못했습니다');

  // --- 선택하면 뜨는 버튼 ---
  let pressed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let offered = false;
  function offer(): void {
    const selection = getSelection();
    const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const span = range && app.doc.dom.spanOf(range);
    const made = span && makeAnchor(app.doc.dom.index, span);
    if (!made) {
      if (offered) closePopup();
      offered = false;
      return;
    }
    const picked: Picked = { ...made, version: app.doc.version };
    const at = app.doc.dom.rangesOf(made.span).at(-1)!.getBoundingClientRect();
    offered = true;
    openPopup(at, el('div', { class: 'mi-actions' },
      el('button', { type: 'button', onclick: copyOne(picked) }, '복사'),
      el('button', { type: 'button', onclick: () => { offered = false; add(picked, at); } }, '메모'),
    ));
  }
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (!pressed) offer(); }, 120);
  };
  document.addEventListener('mousedown', () => { pressed = true; });
  document.addEventListener('mouseup', () => { pressed = false; later(); });
  document.addEventListener('selectionchange', () => {
    // 새 버튼이 뜨기 전에 이전 선택의 버튼을 누르면 엉뚱한 곳이 복사된다.
    if (offered) closePopup();
    offered = false;
    later();
  });

  main.addEventListener('click', event => {
    if (!getSelection()?.isCollapsed || (event.target as Element).closest('a, button, summary')) return;
    const memo = memoAt(app.doc, visible(), event.clientX, event.clientY);
    if (memo) edit(memo, main);
  });

  // --- 연결 --- (위의 함수가 모두 만들어진 뒤여야 한다)
  store.subscribe(next => {
    set = next;
    draw();
  });
  // 창 크기, 이미지, 그림 때문에 글자가 움직이면 번호도 옮긴다.
  const resized = new ResizeObserver(() => renderMarks(layer, app.doc, visible(), edit));
  app.onShow(doc => {
    resized.disconnect();
    resized.observe(doc.body);
    draw();
    void store.update(stored => (stored.memos.length ? place(doc, stored) : stored));
  });
  void store.load().then(stored => {
    set = stored;
    draw();
  });
}
