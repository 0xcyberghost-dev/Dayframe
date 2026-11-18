"""Real-origin Dayframe regression. Uses fictional records, disposable browser contexts, localhost only.
On Windows: pip install playwright; python tests/real_origin_storage.py
Playwright launches installed Microsoft Edge by default on Windows.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'dist'
TASK_KEY = 'dayframe.tasks.v1'
JOURNAL_KEY = 'dayframe.safety.journal.v1'

def fake_task(task_id='real-test-1'):
    from datetime import date
    return {'id':task_id,'title':'Fictional assignment','category':'learning',
            'dueDate':date.today().isoformat(),'time':'','duration':30,
            'priority':'high','repeat':'none','notes':'','reminder':-1,
            'completed':False,'completedDates':[]}

def fresh_context(browser, url, seed=None, fail_journal=False):
    ctx = browser.new_context(accept_downloads=True)
    if seed is not None:
        script = """(cfg) => {
            if (localStorage.getItem('__dayframe_test_initialized__') === null) {
                for (const [key,val] of Object.entries(cfg.seed)) localStorage.setItem(key,val);
                localStorage.setItem('__dayframe_test_initialized__','yes');
            }
            if (cfg.fail) {
                const original = Storage.prototype.setItem;
                Storage.prototype.setItem = function(key,val) {
                    if (key === 'dayframe.safety.journal.v1')
                        throw new DOMException('Simulated storage quota','QuotaExceededError');
                    return original.call(this,key,val);
                }
            }
        }"""
        ctx.add_init_script('(' + script + ')(' + json.dumps({'seed':seed,'fail':fail_journal}) + ');')
    page = ctx.new_page()
    errors = []
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(url,wait_until='domcontentloaded',timeout=15000)
    page.locator('#view-content').wait_for(timeout=10000)
    assert not errors, errors
    return ctx,page,errors

def run(browser,url):
    results=[]
    # Print each check as it completes so failed suites don't hide earlier passes.
    class Progress(list):
        def append(self, result):
            print(result, flush=True)
            super().append(result)
    results=Progress()
    # First-run storage survives actual navigation and reload.
    ctx,p,errors=fresh_context(browser,url)
    before=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    assert before is not None and isinstance(json.loads(before),list)
    p.reload(wait_until='domcontentloaded')
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==before
    assert not errors, errors
    results.append('PASS initial storage and reload persistence')
    ctx.close()

    # Shared native localStorage across two real tabs in same origin.
    t=fake_task()
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:json.dumps([t])})
    second=ctx.new_page()
    second.on('pageerror',lambda err:errors.append(str(err)))
    second.goto(url,wait_until='domcontentloaded')
    p.locator('[data-toggle="real-test-1"]').click()
    new_value=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    assert json.loads(new_value)[0]['completed'] is True
    second.locator('[data-toggle="real-test-1"]').click()
    assert second.locator('.data-recovery-banner strong').inner_text()=='Another Dayframe tab updated your data'
    assert second.evaluate("localStorage.getItem('dayframe.tasks.v1')")==new_value
    second.reload(wait_until='domcontentloaded')
    assert second.locator('.data-recovery-banner').count()==0
    assert not errors,errors
    results.append('PASS two real tabs: stale edit blocked, reload recovers')
    ctx.close()

    # Corruption must not be silently deleted or overwritten on page load.
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:'{BROKEN JSON'})
    assert p.locator('.data-recovery-banner strong').inner_text()=='Stored data needs attention'
    p.reload(wait_until='domcontentloaded')
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")=='{BROKEN JSON'
    assert not errors,errors
    results.append('PASS invalid storage preserved across reload')
    ctx.close()

    # Interrupted multi-key change recovers from crash journal.
    t=fake_task('recovered')
    raw=json.dumps([t])
    journal=json.dumps({'version':1,'before':{TASK_KEY:raw}})
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:'[{"bad":true}]',JOURNAL_KEY:journal})
    # After crash recovery the app may serialize valid data again without identical whitespace.
    # Verify the restored *records*, not the raw JSON formatting.
    restored=p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))")
    assert restored==json.loads(raw), f'Journal restored the wrong data: {restored!r}'
    assert p.evaluate("localStorage.getItem('dayframe.safety.journal.v1')") is None
    assert not errors,errors
    results.append('PASS interrupted transaction journal recovery')
    ctx.close()

    # Simulated quota error uses the real native Storage API, not an in-memory shim.
    t=fake_task('quota-test')
    raw=json.dumps([t])
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:raw},fail_journal=True)
    p.locator('[data-toggle="quota-test"]').click()
    assert p.locator('.data-recovery-banner strong').inner_text()=='Your latest change was not saved'
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==raw
    assert not errors,errors
    results.append('PASS native Storage quota-error simulation preserves old task')
    ctx.close()

    # Import compatibility for actual browser file input: V1 through V5.
    for version in (1,2,3,4,5):
        t=fake_task('import-'+str(version))
        payload={'format':'dayframe-backup','version':version,'tasks':[t],
                 'events':[],'timetable':[],'focusLog':[],
                 'settings':{'name':'Test','clock':'24'}}
        if version>=4: payload['plans']=[]
        if version==5: payload['priorities']=[]
        ctx,p,errors=fresh_context(browser,url)
        p.locator('#settings-btn').click()
        p.locator('#import-file').set_input_files({
            'name':'fictional.json','mimeType':'application/json',
            'buffer':json.dumps(payload).encode('utf-8')})
        p.locator('#confirm-proceed').click()
        assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))[0].id")=='import-'+str(version)
        p.reload(wait_until='domcontentloaded')
        assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))[0].id")=='import-'+str(version)
        assert not errors, errors
        results.append('PASS browser import and reload: backup V'+str(version))
        ctx.close()

    # Export requires explicit privacy confirmation and creates valid downloadable JSON.
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:json.dumps([fake_task('export-test')])})
    p.on('dialog',lambda dialog: dialog.accept())
    p.locator('#settings-btn').click()
    with p.expect_download(timeout=6000) as dl: p.locator('#export-data').click()
    exported=json.loads(Path(dl.value.path()).read_text())
    assert exported['format']=='dayframe-backup' and exported['version']==5
    assert exported['tasks'][0]['id']=='export-test'
    assert exported['plans']==[]
    assert exported['priorities']==[]
    assert not errors,errors
    results.append('PASS consented browser backup export and JSON contents')
    ctx.close()
    # Acceptance is persisted in a distinct native localStorage key and survives navigation.
    from datetime import date as _date, timedelta
    testdate=(_date.today()+timedelta(days=1)).isoformat()
    taskplan={**fake_task('plan-actual'),'dueDate':testdate}
    ctx,p,errors=fresh_context(browser,url,{TASK_KEY:json.dumps([taskplan])})
    tasks_original=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    p.locator('#date-picker-inline').fill(testdate)
    p.locator('[data-compass-open="yes"]').click()
    p.locator('[data-compass-choice="plan-actual"]').check()
    p.locator('[data-compass-preview="yes"]').click()
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1') || '[]').length")==0
    p.locator('[data-compass-accept="1"]').click()
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1'))[0].date")==testdate
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==tasks_original
    p.reload(wait_until='domcontentloaded')
    # My Day intentionally defaults to today on reload; reopen the *saved future date*.
    p.locator('#date-picker-inline').fill(testdate)
    assert p.locator('.compass-saved-peek').count()==1, 'Approved plan should be visible without opening the full planner'
    assert p.locator('.compass-saved-peek').get_by_text('0 of 1 priorities completed').count()==1
    p.locator('[data-toggle="plan-actual"]').click()
    assert p.locator('.compass-saved-peek').get_by_text('1 of 1 priorities completed').count()==1
    assert p.locator('.compass-saved-peek').get_by_text('Plan saved').count()==1
    p.locator('[data-compass-open="yes"]').click()
    assert p.locator('.compass-saved').count()==1
    assert p.locator('.compass-saved h3').get_by_text('Approved').count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1')).length")==1
    assert not errors,errors
    results.append('PASS approved day plan reload and original task preservation')
    ctx.close()

    return results

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    assert (ROOT / 'index.html').exists(), 'Cannot find dist/index.html beside tests'
    httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(httpd.server_address[1])+'/'
    print('Testing disposable local browser origin:',url,flush=True)
    try:
        with sync_playwright() as pw:
            browser_name=os.environ.get('DAYFRAME_BROWSER','msedge' if os.name=='nt' else 'chromium')
            args={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
            if browser_name in ('msedge','chrome'): args['channel']=browser_name
            elif os.name!='nt' and Path('/usr/bin/chromium').exists():args['executable_path']='/usr/bin/chromium'
            browser=pw.chromium.launch(**args)
            try:
                outcomes=run(browser,url)
                print('ALL',len(outcomes),'REAL-ORIGIN CHECKS PASSED',flush=True)
            finally: browser.close()
        return 0
    except Exception as err:
        import traceback
        print('REAL-ORIGIN SUITE INCOMPLETE:', repr(err), file=sys.stderr)
        traceback.print_exc()
        return 2
    finally: httpd.shutdown();httpd.server_close()

if __name__=='__main__':sys.exit(main())
