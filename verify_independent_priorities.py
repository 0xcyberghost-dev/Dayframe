"""Offline browser regression: approved Daily Compass priority handoff (synthetic tasks)."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for s in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{s}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
date=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
tasks=[dict(id=f'test-{n}',title=label,category='work',dueDate=date,time='',duration=15,priority='high',repeat='none',notes='',reminder=-1,completed=False,completedDates=[]) for n,label in enumerate(['Write a proposal','Review the proposal','Send the proposal'],1)]
raw=json.dumps({'tasks':[[t[k] for k in ['id','title','time','duration','dueDate','repeat','priority']] for t in tasks],'events':[],'timetable':[]},separators=(',',':'),ensure_ascii=False)
h=2166136261
for ch in raw:
    h=((h^ord(ch))*16777619)&0xffffffff
plan=dict(date=date,priorityTaskIds=[t['id'] for t in tasks],sourceHash=f'{h:08x}',approvedAt=date+'T09:00:00Z',sessions=[])
seed={'dayframe.tasks.v1':json.dumps(tasks),'dayframe.priorities.v1':json.dumps([{'date':date,'taskIds':[t['id'] for t in tasks],'updatedAt':date+'T09:00:00Z'}]),'dayframe.generalized.v2':'1'}
shim='''<script>const records=new Map(Object.entries(SEED));Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'''.replace('SEED',json.dumps(seed))
code=''.join('<script>'+ (root/f).read_text().replace('</script>','<\\/script>') +'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Africa/Lagos')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install();page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
        page.locator('[data-view="focus"]').first.evaluate('el=>el.click()')
        page.locator('.focus-other-tasks summary').click()
        page.locator('#focus-task').select_option('test-1')
        page.locator('[data-timer-preset="15"]').click();page.locator('#timer-toggle').click()
        page.clock.fast_forward(15*60*1000+1000)
        assert page.locator('[data-priority-handoff]').count()==0
        page.locator('[data-session-action="complete"]').click()
        assert '1 of 3 priorities complete' in page.locator('.focus-handoff').inner_text()
        assert 'Review the proposal' in page.locator('.focus-handoff').inner_text()
        assert page.locator('#focus-task').input_value()==''
        print('TIMER STATE:',repr(page.locator('#timer-state').inner_text()),'remaining',page.locator('#timer-display').inner_text())
        assert page.locator('#timer-state').inner_text().lower()=='ready to begin'
        page.locator('[data-priority-handoff="test-2"]').click()
        assert page.locator('#focus-task').input_value()=='test-2'
        print('TIMER STATE:',repr(page.locator('#timer-state').inner_text()),'remaining',page.locator('#timer-display').inner_text())
        assert page.locator('#timer-state').inner_text().lower()=='ready to begin'
        page.locator('#timer-toggle').click();page.clock.fast_forward(15*60*1000+1000)
        page.locator('[data-session-action="complete"]').click()
        assert '2 of 3 priorities complete' in page.locator('.focus-handoff').inner_text()
        assert 'Send the proposal' in page.locator('.focus-handoff').inner_text()
        page.locator('[data-priority-handoff="test-3"]').click()
        page.locator('#timer-toggle').click();page.clock.fast_forward(15*60*1000+1000)
        page.locator('[data-session-action="complete"]').click()
        assert '3 of 3 priorities complete' in page.locator('.focus-handoff').inner_text()
        assert 'selected priorities for today' in page.locator('.focus-handoff').inner_text()
        assert page.locator('[data-priority-handoff]').count()==0
        page.locator('.focus-handoff [data-view="today"]').click()
        assert 'Your selected priorities are complete' in page.locator('#view-content').inner_text()
        saved=json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")'))
        assert all(t['completed'] for t in saved)
        assert len(json.loads(page.evaluate('window.__records.get("dayframe.focus.v1")')))==3
        assert not errors, errors
        print('PASS: 1/3 → 2/3 → 3/3, explicit next-priority handoffs, no auto-start, My Day progress, persisted records, mobile 390px')
    finally: browser.close()
