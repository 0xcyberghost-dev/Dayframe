"""F1 task creation → daily priority → removal regression, no GitHub writes."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for s in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{s}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
now=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
seed={'dayframe.tasks.v1':'[]','dayframe.generalized.v2':'1'}
shim='''<script>const records=new Map(Object.entries(SEED));Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'''.replace('SEED',json.dumps(seed))
code=''.join('<script>'+(root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
        page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
        assert page.locator('[data-add]').filter(has_text='Add task').count()>=1
        assert page.locator('[data-selection-mode]').first.inner_text().strip().endswith('Manage tasks')
        page.locator('[data-add]').first.click()
        assert page.locator('#task-make-priority').count()==1
        page.locator('[name=title]').first.fill('Finish my report')
        page.locator('#task-make-priority').check()
        page.screenshot(path=str(Path(__file__).parent/'F1_add_task_preview.png'),full_page=False)
        page.locator('#task-form button[type=submit]').click()
        tasks=json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")'))
        priorities=json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))
        assert len(tasks)==1 and tasks[0]['completed'] is False and tasks[0]['time']==''
        assert priorities[0]['taskIds']==[tasks[0]['id']]
        assert page.locator('.compass-pinned').get_by_text('Finish my report').count()==1
        page.screenshot(path=str(Path(__file__).parent/'F1_priority_agenda_preview.png'),full_page=True)
        assert page.locator('[data-agenda-priority]').count()==1
        assert page.locator('[data-agenda-priority]').get_attribute('aria-pressed')=='true'
        page.locator('[data-agenda-priority]').click()
        priorities=json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))
        assert priorities[0]['taskIds']==[]
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")')))==1
        page.locator('[data-agenda-priority]').click()
        assert json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))[0]['taskIds']==[tasks[0]['id']]
        # Add second and third via task form; check a fourth cannot be added as a priority.
        for title in ['Review the report','Send it to my lecturer']:
            page.locator('[data-add]').first.click()
            page.locator('[name=title]').first.fill(title)
            page.locator('#task-make-priority').check()
            page.locator('#task-form button[type=submit]').click()
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))[0]['taskIds'])==3
        page.locator('[data-add]').first.click()
        assert page.locator('#task-make-priority').is_disabled()
        assert 'Three priorities' in page.locator('#task-priority-hint').inner_text()
        page.locator('[name=title]').first.fill('Extra activity')
        page.locator('#task-form button[type=submit]').click()
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))[0]['taskIds'])==3
        page.locator('[data-agenda-priority]').last.click()
        assert 'Three priorities are already chosen' in page.locator('#toast').inner_text()
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")')))==4
        # Editing task removes from daily priorities via unchecked box, preserving task identity.
        original=tasks[0]['id']
        page.locator(f'[data-edit="{original}"]').click()
        assert page.locator('#task-make-priority').is_checked()
        page.locator('#task-make-priority').uncheck()
        page.locator('#task-form button[type=submit]').click()
        assert original not in json.loads(page.evaluate('window.__records.get("dayframe.priorities.v1")'))[0]['taskIds']
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")')))==4
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+5')
        assert not errs,errs
        print('PASS F1: add task as priority; toggle from agenda; 3 limit; non-priority task; edit/remove; one record; no JS errors; 390px mobile')
    finally: browser.close()
