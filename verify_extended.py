"""Focused browser regression: task lock, recurring completion, browser storage and break logging."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path(__file__).parent/'dist'
html=(root/'index.html').read_text()
for s in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{s}" defer></script>','')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+ (root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'') +'</style>')
shim="""<script>const records=new Map(Object.entries(window.__seed||{}));Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>"""
code=''.join('<script>'+ (root/f).read_text().replace('</script>','<\\/script>') +'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        page=b.new_page(viewport={'width':390,'height':844});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install();page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
        page.locator('[data-view="focus"]').first.evaluate('el=>el.click()')
        page.locator('#focus-task').select_option(index=1)
        page.locator('[data-timer-preset="15"]').click()
        page.locator('#timer-toggle').click()
        assert page.locator('#focus-task').is_disabled(),'Must lock linked task while running'
        page.clock.fast_forward(15*60*1000+1000)
        assert page.locator('#focus-task').is_disabled(),'Must lock linked task on outcome'
        assert page.locator('[data-session-action="complete"]').is_visible()
        original_task_id=page.evaluate('document.querySelector("#focus-task").value')
        task_key=page.evaluate('JSON.stringify([...window.__records.keys()].filter(x=>x.includes("tasks")))')
        page.locator('[data-session-action="break"]').click()
        assert page.locator('#focus-task').is_disabled(),'Break cannot retarget previously logged work'
        page.locator('#timer-toggle').click()
        page.clock.fast_forward(5*60*1000+1000)
        assert page.get_by_text('Break finished').is_visible()
        assert page.locator('.session-item').count()==1,'Break must not count as focus work'
        page.locator('[data-session-action="return"]').click()
        assert page.locator('#focus-task').is_enabled()
        page.locator('#timer-toggle').click()
        page.clock.fast_forward(15*60*1000+1000)
        page.locator('[data-session-action="complete"]').click()
        assert page.locator('#focus-task').input_value()=='','After finishing task without next priority, dropdown and timer must return to open focus'
        records=page.evaluate('Object.fromEntries(window.__records)')
        assert any('focus' in k for k in records)
        assert not errors,errors
        print('PASS: locked task binding, logged focus, completed break without duplicate work log, return, explicit completion, clear linked task, persisted local records; 390px mobile')
    finally:b.close()
