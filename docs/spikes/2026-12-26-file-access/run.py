import sys, json, pathlib, time
from playwright.sync_api import sync_playwright
b = pathlib.Path(sys.argv[1]); exe = sys.argv[2]
sys.stdout.reconfigure(encoding='utf-8')
with sync_playwright() as p:
    c = p.chromium.launch_persistent_context(str(b/'profile'), executable_path=exe, headless=False,
        args=['--headless=new', f'--disable-extensions-except={b/"ext"}', f'--load-extension={b/"ext"}'])
    print('version', c.browser.version if c.browser else '')
    for r in ('repo', 'wt'):
        pg = c.new_page(); u = (b/r/'docs/설계 문서/design.md').as_uri() + '#L5'
        pg.goto(u); pg.wait_for_selector('#probe', timeout=10000)
        print('==', r); [print(' ', k, v) for k, v in json.loads(pg.inner_text('#probe')).items()]
        pg.click('#copy'); pg.wait_for_function("document.querySelector('#copy').dataset.r", timeout=5000)
        print('  clipboard:', pg.get_attribute('#copy', 'data-r'))
    c.close()
