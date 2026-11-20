"""Additional local bridge regression checks. Offline synthetic data only."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).parent/'dist'
html=(ROOT/'index.html').read_text()
for f in ('data-safety.js','compass-planner.js','app.js'):
    html=html.replace(f'<script src="./{f}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (ROOT/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')+'</style>')
now=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
task={'id':'recurring-test','title':'Review weekly goals','category':'work','dueDate':now,'time':'','duration':15,'priority':'high','repeat':'daily','notes':'','reminder':-1,'completed':False,'completedDates':[]}
seed={'dayframe.tasks.v1':json.dumps([task]),'dayframe.generalized.v2':'1'}
shim='''<script>const records=new Map(Object.entries(SEED));Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'''.replace('SEED',json.dumps(seed))
script=''.join('<script>'+ (ROOT/f).read_text().replace('</script>','<\\/script>') +'</script>' for f in ('data-safety.js','compass-planner.js','app.js'))
html=html.replace('</body>',shim+script+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.clock.install();page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
        page.locator('[data-view="focus"]').first.evaluate('el=>el.click()')
        if page.locator('.focus-other-tasks').get_attribute('open') is None:
            page.locator('.focus-other-tasks summary').click()
        page.locator('#focus-task').select_option(value='recurring-test')
        page.locator('[data-timer-preset="15"]').click()
        page.locator('#timer-toggle').click()
        page.clock.fast_forward(15*60*1000+1000)
        assert page.locator('[data-session-action="complete"]').count()==1
        before=json.loads(page.evaluate("window.__records.get('dayframe.tasks.v1')"))
        assert before[0]['completedDates']==[], 'Time logging must not mark the task done'
        page.locator('[data-session-action="complete"]').click()
        after=json.loads(page.evaluate("window.__records.get('dayframe.tasks.v1')"))
        assert after[0]['completedDates']==[now],after
        assert after[0]['completed']==False
        assert page.locator('[data-session-action="complete"]').count()==0
        page.locator('[data-view="today"]').first.evaluate('el=>el.click()')
        assert 'Review weekly goals' in page.locator('#view-content').inner_text()
        assert not errors,errors
        print('PASS: recurring daily task stays incomplete after time logging; only explicit completion writes dated occurrence; My Day reflects it; mobile 390px')
    finally:browser.close()
