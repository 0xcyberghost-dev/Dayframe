"""F2 local browser regression: no GitHub writes. Real Dayframe source, isolated in-memory storage."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for name in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{name}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+(root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')+'</style>')
seed={'dayframe.tasks.v1':'[]','dayframe.generalized.v2':'1'}
shim='<script>const records=new Map(Object.entries('+json.dumps(seed)+'));Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'
code=''.join('<script>'+(root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
today=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        p=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
        p.goto('about:blank');p.set_content(html,wait_until='domcontentloaded')
        def tasks(): return json.loads(p.evaluate('window.__records.get("dayframe.tasks.v1")') or '[]')
        def priorities(): return json.loads(p.evaluate('window.__records.get("dayframe.priorities.v1")') or '[]')
        assert p.get_by_text('Quick-start activities',exact=True).count()==1
        assert p.get_by_text('Rituals and Today',exact=False).count()==1
        # Quick-start only opens a task form; no writes until confirmation.
        p.locator('[data-template="learning"]').first.click()
        assert p.locator('#modal-backdrop').is_visible()
        assert p.locator('[name=title]').first.input_value()=='Language practice — 20 minutes'
        assert p.locator('[name=repeat]').first.input_value()=='daily'
        assert tasks()==[]
        assert p.locator('#quickstart-duplicate').is_hidden()
        p.screenshot(path=str(Path(__file__).parent/'F2_quickstart_preview.png'))
        p.locator('#task-form button[type=submit]').click()
        first=tasks()[0]
        assert len(tasks())==1 and first['repeat']=='daily' and not first['completedDates']
        assert p.locator('[data-ritual-done]').count()==1
        assert p.locator('[data-ritual-priority]').count()==1
        p.screenshot(path=str(Path(__file__).parent/'F2_daily_rituals_preview.png'))
        # Doing the same quick-start again must never instantly create another task.
        p.locator('[data-template="learning"]').first.click()
        assert len(tasks())==1
        assert p.locator('#quickstart-duplicate').is_visible()
        p.locator('#task-form button[type=submit]').click()
        assert len(tasks())==1
        p.locator('#use-existing-quickstart').click()
        assert p.locator('[name=id]').first.input_value()==first['id']
        assert len(tasks())==1
        p.locator('#cancel-task').click()
        # User may explicitly create another matching record.
        p.locator('[data-template="learning"]').first.click()
        p.locator('#create-another-quickstart').click()
        assert p.locator('#quickstart-duplicate').is_hidden()
        p.locator('#task-form button[type=submit]').click()
        assert len(tasks())==2
        # Priority selection does not cause a completion mark.
        p.locator(f'[data-ritual-priority="{first["id"]}"]').click()
        assert len(tasks())==2
        assert first['id'] in priorities()[0]['taskIds']
        assert tasks()[0]['completedDates']==[]
        # Start opens focus without completing ritual.
        p.locator(f'[data-ritual-start="{first["id"]}"]').click()
        assert p.locator('#focus-task').input_value()==first['id']
        assert tasks()[0]['completedDates']==[]
        # Return to My Day via navigation.
        p.evaluate("document.querySelector('[data-view=today]').click()")
        p.locator(f'[data-ritual-done="{first["id"]}"]').click()
        assert today in next(t for t in tasks() if t['id']==first['id'])['completedDates']
        assert p.locator(f'[data-ritual-done="{first["id"]}"]').inner_text()=='Undo done'
        assert len(tasks())==2
        p.locator(f'[data-ritual-done="{first["id"]}"]').click()
        assert today not in next(t for t in tasks() if t['id']==first['id'])['completedDates']
        # Quick-start custom title should remain editable without forced duplicate.
        p.locator('[data-template="study"]').first.click()
        p.locator('[name=title]').first.fill('Prepare for chemistry quiz')
        p.locator('#task-make-priority').check()
        p.locator('#task-form button[type=submit]').click()
        assert len(tasks())==3
        assert any(t['title']=='Prepare for chemistry quiz' for t in tasks())
        assert not errs,errs
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5'),'mobile overflow'
        print('PASS F2: quick-start previews without writing; matching duplicate detected and blocked; use existing; explicit create another; editable template; daily ritual start/priority/done/undo distinct; dates; identity; mobile 390; no exceptions')
    finally: browser.close()
