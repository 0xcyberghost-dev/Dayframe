"""F3 browser test: suggestion only, fixed times protected, settings+backup, no implicit plan save."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for f in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{f}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
today=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
tasks=[{'id':'f3-free','title':'Write report','category':'work','dueDate':today,'time':'','duration':30,'priority':'high','repeat':'none','notes':'','reminder':-1,'completed':False,'completedDates':[]},
       {'id':'f3-scheduled','title':'Fixed review','category':'work','dueDate':today,'time':'16:00','duration':30,'priority':'medium','repeat':'none','notes':'','reminder':-1,'completed':False,'completedDates':[]}]
seed={'dayframe.tasks.v1':json.dumps(tasks),'dayframe.priorities.v1':json.dumps([{'date':today,'taskIds':['f3-free','f3-scheduled'],'updatedAt':datetime.now(ZoneInfo('Africa/Lagos')).isoformat()}]),'dayframe.generalized.v2':'1'}
shim='<script>const records=new Map(Object.entries('+json.dumps(seed)+'));Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'
code=''.join('<script>'+(root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        p=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('about:blank');p.set_content(html,wait_until='domcontentloaded')
        before=p.evaluate('window.__records.get("dayframe.tasks.v1")')
        assert p.locator('#compass-from').count()==0 and p.locator('#compass-until').count()==0
        assert p.locator('[data-compass-edit="f3-scheduled"]').count()==1
        assert p.locator('[data-compass-find]').count()==1
        p.locator('[data-compass-open]').click()
        assert p.locator('#compass-from').count()==0
        assert p.locator('.compass-availability').count()==1
        assert p.locator('[name=availableFrom]').count()==1
        assert p.locator('[name=availableFrom]').is_hidden()
        assert p.locator('.compass-proposal:not(.compass-saved)').count()==1
        assert 'Fixed review' in p.locator('.compass-proposal:not(.compass-saved)').inner_text()
        # All suggestions are read-only until user approves
        assert json.loads(p.evaluate('window.__records.get("dayframe.tasks.v1")'))==json.loads(before)
        assert p.evaluate('window.__records.get("dayframe.plans.v1")') in [None,'[]']
        p.locator('.compass-card').screenshot(path=str(Path(__file__).parent/'F3_suggestions_preview.png'))
        p.locator('[data-compass-settings]').click()
        assert p.locator('#settings-backdrop').is_visible()
        p.locator('.settings-modal').screenshot(path=str(Path(__file__).parent/'F3_availability_settings_preview.png'))
        p.locator('[name=availableFrom]').fill('10:00')
        p.locator('[name=availableUntil]').fill('23:00')
        p.locator('#settings-form button[type=submit]').click()
        saved=json.loads(p.evaluate('window.__records.get("dayframe.settings.v1")'))
        assert saved['availableFrom']=='10:00' and saved['availableUntil']=='23:00'
        assert not p.locator('#settings-backdrop').is_visible()
        assert '11:00 PM' in p.locator('.compass-availability').inner_text() or '23:00' in p.locator('.compass-availability').inner_text()
        # Save (and Undo) change plans, not underlying tasks
        assert p.locator('[data-compass-accept]').count()==1, p.locator('.compass-proposal').inner_text()
        p.locator('[data-compass-accept]').click()
        saved_plan=json.loads(p.evaluate('window.__records.get("dayframe.plans.v1")'))
        assert len(saved_plan)==1 and saved_plan[0]['sessions'][0]['taskId']=='f3-free'
        assert len(saved_plan[0]['sessions'])==1
        assert json.loads(p.evaluate('window.__records.get("dayframe.tasks.v1")'))==json.loads(before)
        assert p.locator('[data-compass-undo]').count()==1
        p.locator('[data-compass-undo]').click()
        assert json.loads(p.evaluate('window.__records.get("dayframe.plans.v1")'))==[]
        assert json.loads(p.evaluate('window.__records.get("dayframe.tasks.v1")'))==json.loads(before)
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5')
        assert not errors,errors
        print('PASS F3: saved availability preferences, hidden from/until, automatic unsaved suggestion, scheduled task protected, approval and undo, mobile')
    finally: browser.close()
