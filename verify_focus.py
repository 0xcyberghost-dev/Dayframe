from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for s in ['data-safety.js','compass-planner.js','app.js']:
 html=html.replace(f'<script src="./{s}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
shim="""<script>const records=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>"""
code=''.join('<script>'+ (root/f).read_text().replace('</script>','<\\/script>') +'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':390,'height':844});errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.clock.install()
  page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
  assert not errors,errors
  page.locator('[data-view="focus"]').first.evaluate("el=>el.click()")
  assert page.locator('#timer-display').inner_text()=='25:00'
  page.locator('[data-timer-preset="15"]').click()
  page.locator('#timer-toggle').click()
  page.clock.fast_forward(15*60*1000+1000)
  page.wait_for_timeout(50)
  print('outcomes:',page.locator('.focus-outcome').count(),'log:',page.locator('.session-item').count(),'errors:',errors[:2]);
  assert page.locator('[data-session-action="continue"]').count()==1
  assert page.locator('.session-item').count()==1
  assert page.get_by_role('heading',name='Recent sessions').count()==1
  assert '1 session' in page.locator('.timer-context .group-header').first.inner_text()
  page.locator('[data-session-action="break"]').click()
  assert page.locator('[data-session-action="skip"]').count()==1
  assert 'Start break' in page.locator('#timer-toggle').inner_text()
  page.locator('[data-session-action="skip"]').click()
  assert 'Start focus' in page.locator('#timer-toggle').inner_text()
  # Second session linked to an existing task: completion is explicit.
  page.locator('#focus-task').select_option(index=1)
  page.locator('#timer-toggle').click()
  page.clock.fast_forward(15*60*1000+1000)
  page.wait_for_timeout(50)
  assert page.locator('[data-session-action="complete"]').count()==1
  before=page.evaluate('JSON.parse(window.__records.get("dayframe.tasks.v1") || "[]")')
  page.locator('[data-session-action="complete"]').click()
  print('after complete',page.locator('.focus-outcome').count(),page.locator('#toast').inner_text(),errors[:1]); assert page.locator('.focus-outcome').count()==0
  assert page.locator('.session-item').count()==2
  assert '2 sessions' in page.locator('.timer-context .group-header').first.inner_text()
  assert not errors,errors
  print('PASS: mobile viewport, focus logs, outcomes, break/skip, linked task completion')
 finally:b.close()
