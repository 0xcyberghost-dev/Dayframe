"""F6 complete in-memory integration: task → priority → focus → completion → progress.
Includes actual Dayframe HTML/CSS/JS with isolated browser storage. Real-origin check is separate.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for file in ('data-safety.js','compass-planner.js','app.js'):
    html=html.replace(f'<script src="./{file}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
seed={'dayframe.tasks.v1':'[]','dayframe.generalized.v2':'1'}
shim='<script>const records=new Map(Object.entries('+json.dumps(seed)+'));Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'
code=''.join('<script>'+(root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install()
        page.set_content(html,wait_until='domcontentloaded')
        def stored(k): return json.loads(page.evaluate('(k)=>window.__records.get(k) || "[]"',k))
        page.locator('[data-add]').first.click()
        page.locator('#task-form [name="title"]').fill('F6 write research summary')
        page.locator('#task-make-priority').check()
        page.locator('#task-form button[type="submit"]').click()
        saved=stored('dayframe.tasks.v1')
        assert len(saved)==1 and not saved[0]['completed']
        tid=saved[0]['id']
        assert stored('dayframe.priorities.v1')[0]['taskIds']==[tid]
        assert page.locator('[data-agenda-priority]').count()==1
        print('PASS F6 integrated: one task → one selected priority, no completion or duplication')
        page.locator('[data-compass-open]').click()
        assert page.locator('.compass-proposal:not(.compass-saved)').count()==1
        assert saved[0]['time']==stored('dayframe.tasks.v1')[0]['time']==''
        assert not stored('dayframe.plans.v1')
        print('PASS F6 integrated: scheduling proposed, not silently approved or applied')
        page.locator(f'[data-compass-focus="{tid}"]').first.click()
        assert page.locator('#focus-task').input_value()==tid
        assert stored('dayframe.tasks.v1')[0]['completed'] is False
        page.locator('[data-timer-preset="15"]').click()
        page.locator('#timer-toggle').click()
        assert page.locator('#focus-task').is_disabled()
        page.clock.fast_forward(15*60*1000+1000)
        assert stored('dayframe.tasks.v1')[0]['completed'] is False
        assert len(stored('dayframe.focus.v1'))==1
        page.locator('[data-session-action="complete"]').click()
        assert stored('dayframe.tasks.v1')[0]['completed'] is True
        assert len(stored('dayframe.tasks.v1'))==1
        assert len(stored('dayframe.focus.v1'))==1
        print('PASS F6 integrated: actual focus logged; task completed only by explicit action')
        page.locator('[data-view="today"]').first.evaluate('el=>el.click()')
        assert page.locator('.compass-pinned').get_by_text('F6 write research summary').count()==1
        assert page.locator('.compass-priority-card.done').count()==1
        assert not errors,errors
        print('PASS F6 integrated: complete progress reflected in Daily Compass and persisted storage')
    finally:
        browser.close()
