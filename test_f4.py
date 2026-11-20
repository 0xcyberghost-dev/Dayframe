"""F4 — Focus Studio priority shortcuts and task binding, offline Chromium smoke."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for f in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{f}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+(root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')+'</style>')
date=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
tasks=[dict(id='f4-'+str(i),title=label,category='learning',dueDate=date,time='',duration=20,priority='high',repeat='none',notes='',reminder=-1,completed=(i==3),completedDates=[]) for i,label in enumerate(['Write coursework','Practice a language','Review notes','Read a chapter'],1)]
seed={'dayframe.tasks.v1':json.dumps(tasks),'dayframe.priorities.v1':json.dumps([{'date':date,'taskIds':['f4-1','f4-2','f4-3'],'updatedAt':date+'T09:00:00.000Z'}])}
shim='<script>const records=new Map(Object.entries('+json.dumps(seed)+'));Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'
code=''.join('<script>'+(root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        for width in [390,1280]:
            page=browser.new_page(viewport={'width':width,'height':850},timezone_id='Africa/Lagos')
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
            page.locator('[data-view="focus"]').first.evaluate('e=>e.click()')
            assert page.locator('[data-focus-priority]').count()==3
            assert page.locator('[data-focus-priority="f4-3"]').is_disabled()
            assert page.locator('.focus-other-tasks summary').inner_text()=='Choose another task'
            assert page.locator('.focus-other-tasks').get_attribute('open') is None
            page.locator('[data-focus-priority="f4-1"]').click()
            assert page.locator('#focus-task').input_value()=='f4-1'
            assert page.locator('[data-focus-priority="f4-1"]').get_attribute('aria-pressed')=='true'
            assert 'Write coursework' in page.locator('.focus-active-task').inner_text()
            assert page.locator('#timer-state').inner_text().lower()=='ready to begin'
            assert json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")'))==tasks
            page.locator('[data-focus-priority="f4-2"]').click()
            assert page.locator('#focus-task').input_value()=='f4-2'
            page.locator('.focus-other-tasks summary').click()
            page.locator('#focus-task').select_option('f4-4')
            assert 'Read a chapter' in page.locator('.focus-active-task').inner_text()
            assert page.locator('.focus-other-tasks').get_attribute('open') is not None
            assert page.locator('[data-focus-priority][aria-pressed="true"]').count()==0
            page.locator('[data-focus-priority="f4-1"]').click()
            page.locator('#timer-toggle').click()
            assert page.locator('[data-focus-priority="f4-2"]').is_disabled()
            assert page.locator('#focus-task').is_disabled()
            assert page.locator('#focus-task').input_value()=='f4-1'
            page.locator('#timer-toggle').click()
            page.locator('[data-focus-priority="f4-2"]').click()
            assert page.locator('#focus-task').input_value()=='f4-2'
            assert page.locator('#timer-state').inner_text().lower()in ('paused','ready to begin')
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5')
            if width==390:page.locator('.timer-context').screenshot(path=str(Path(__file__).parent/'F4_focus_priority_mobile.png'))
            if width==1280:page.screenshot(path=str(Path(__file__).parent/'F4_focus_desktop.png'),full_page=True)
            assert not errors,errors
            print(f'PASS F4 {width}px: priority shortcuts, completed disabled, no auto-start, other task chooser, locked while running, data unchanged, no overflow')
            page.close()
    finally:browser.close()
