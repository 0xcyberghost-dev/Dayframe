"""Isolated DOM smoke across Dayframe pages; does not prove origin persistence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'dist'
html=(root/'index.html').read_text()
for s in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{s}" defer></script>','')
css=(root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+css+'</style>')
shim='''<script>const records=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),key:i=>[...records.keys()][i]||null,clear:()=>records.clear(),get length(){return records.size}}});window.__records=records;</script>'''
code=''.join('<script>'+ (root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+code+'</body>')
count=0
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [390,1366]:
        page=browser.new_page(viewport={'width':width,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
        for view in ['today','calendar','all','timetable','focus','resources','workspace']:
            page.locator(f'[data-view="{view}"]').first.evaluate('(el)=>el.click()')
            assert page.locator('#view-content').inner_text().strip(),(width,view)
            assert not errors,(width,view,errors)
            count+=1
        page.locator('[data-view="focus"]').first.evaluate('(el)=>el.click()')
        assert page.locator('.timer-panel').is_visible()
        page.close()
    browser.close()
print(f'PASS: {count} page navigations across mobile and desktop; no JS exceptions')
