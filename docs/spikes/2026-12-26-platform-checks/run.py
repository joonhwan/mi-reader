"""python run.py <mermaid.min.js> <chromium chrome.exe> <빈 작업 폴더>"""
import sys, json, shutil, pathlib
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
here = pathlib.Path(__file__).parent; w = pathlib.Path(sys.argv[3])
shutil.copytree(here/'ext', w/'ext', dirs_exist_ok=True); shutil.copy(sys.argv[1], w/'ext')
(w/'a.md').write_text('# a\n', encoding='utf-8')
with sync_playwright() as p:
    c = p.chromium.launch_persistent_context(str(w/'profile'), executable_path=sys.argv[2], headless=False,
        args=['--headless=new', f'--disable-extensions-except={w/"ext"}', f'--load-extension={w/"ext"}'])
    pg = c.new_page(); logs = []; pg.on('console', lambda m: logs.append(m.text)); pg.on('pageerror', lambda e: logs.append(str(e)))
    pg.goto((w/'a.md').as_uri() + '#L42')
    pg.wait_for_function("document.querySelector('#out')?.textContent", timeout=20000)
    pg.click('#copy'); pg.wait_for_function("document.querySelector('#out').textContent.includes('\"copy\"')", timeout=5000)
    print(json.dumps(json.loads(pg.inner_text('#out')), ensure_ascii=False)); print('console', logs)
    pg.screenshot(path=str(w/'shot.png'))
    pg2 = c.new_page(); pg2.set_content('<textarea></textarea>'); pg2.focus('textarea'); pg2.keyboard.press('Control+V')
    print('clipboard', pg2.input_value('textarea')); c.close()
