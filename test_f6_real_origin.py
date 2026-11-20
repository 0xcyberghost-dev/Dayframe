"""F6: real-origin browser-storage, integrated flow, and multi-tab conflict checks.
Local only. Uses the actual application served over HTTP; no storage shim.
"""
from contextlib import contextmanager
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zoneinfo import ZoneInfo
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent
TODAY = datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()

@contextmanager
def local_server():
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_): pass
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT/'dist')))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f'http://127.0.0.1:{server.server_address[1]}/'
    finally:
        server.shutdown(); server.server_close(); thread.join(timeout=2)


def read(page, key):
    raw = page.evaluate('(key)=>localStorage.getItem(key)', key)
    return None if raw is None else json.loads(raw)

with local_server() as url, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
    context = browser.new_context(viewport={'width':390,'height':844}, timezone_id='Africa/Lagos', accept_downloads=True)
    errors=[]
    page=context.new_page();page.on('pageerror',lambda e: errors.append(str(e)))
    try:
        page.goto(url,wait_until='domcontentloaded')
        assert 'Dayframe' in page.title()
        # Create → prioritize in one action → share task identity with the agenda.
        page.locator('[data-add]').first.click()
        page.locator('#task-form [name=title]').fill('F6 sample report')
        page.locator('#task-make-priority').check()
        page.locator('#task-form button[type=submit]').click()
        tasks=read(page,'dayframe.tasks.v1')
        ids=[t['id'] for t in tasks if t['title']=='F6 sample report']
        assert len(ids)==1,(ids,tasks)
        tid=ids[0]
        assert any(tid in row['taskIds'] for row in read(page,'dayframe.priorities.v1'))
        assert next(t for t in tasks if t['id']==tid)['completed'] is False
        assert page.locator(f'[data-agenda-priority="{tid}"]').get_attribute('aria-pressed')=='true'
        print('PASS F6 origin: create → priority saved independently, same task ID')

        # Scheduling suggestions must not mutate the task's confirmed time.
        page.locator('[data-compass-open]').click()
        assert page.locator('#compass-from').count()==0
        assert page.locator('.compass-availability').count()==1
        assert next(t for t in read(page,'dayframe.tasks.v1') if t['id']==tid)['time']==''
        print('PASS F6 origin: automatic scheduling preview is non-destructive')

        # Focus shortcut and session recording; do not complete a task implicitly.
        page.locator(f'[data-compass-focus="{tid}"]').first.click()
        assert page.locator('#timer-display').count()==1
        assert page.locator('#timer-state').count()==1
        assert next(t for t in read(page,'dayframe.tasks.v1') if t['id']==tid)['completed'] is False
        print('PASS F6 origin: priority → focus, no automatic completion')

        # Real localStorage survives reload and is shared between tabs.
        page.reload(wait_until='domcontentloaded')
        assert next(t for t in read(page,'dayframe.tasks.v1') if t['id']==tid)['title']=='F6 sample report'
        second=context.new_page();second.on('pageerror',lambda e:errors.append(str(e)))
        second.goto(url,wait_until='domcontentloaded')
        assert any(t['id']==tid for t in read(second,'dayframe.tasks.v1'))
        # Edit in page 1, then attempt to modify stale copy in page 2.
        page.locator('[data-view="today"]').first.click()
        page.locator(f'[data-edit="{tid}"]').first.click()
        page.locator('#task-form [name=title]').fill('F6 updated title in tab one')
        page.locator('#task-form button[type=submit]').click()
        assert next(t for t in read(page,'dayframe.tasks.v1') if t['id']==tid)['title']=='F6 updated title in tab one'
        second.locator('[data-add]').first.click()
        second.locator('#task-form [name=title]').fill('F6 stale change from tab two')
        second.locator('#task-form button[type=submit]').click()
        latest=read(second,'dayframe.tasks.v1')
        assert all(t['title']!='F6 stale change from tab two' for t in latest),latest
        assert any(t['title']=='F6 updated title in tab one' for t in latest)
        print('PASS F6 origin: real reload, shared storage, stale-tab write rejected')
        assert not errors,errors
        print('PASS F6 real-origin browser suite: all checks passed')
    finally:
        context.close();browser.close()
