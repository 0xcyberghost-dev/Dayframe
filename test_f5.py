"""F5 responsive My Day test against real HTML/CSS/JS with seeded browser storage."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent
assets=root/'dist'
html=(assets/'index.html').read_text()
for f in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{f}" defer></script>','')
styles=(assets/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+styles+'</style>')
date=datetime.now(ZoneInfo('Africa/Lagos')).date().isoformat()
tasks=[
    dict(id='f5-one',title='Finish assignment',category='learning',dueDate=date,time='',duration=40,priority='high',repeat='none',notes='',reminder=-1,completed=False,completedDates=[]),
    dict(id='f5-ritual',title='Practice Spanish',category='learning',dueDate=date,time='',duration=20,priority='medium',repeat='daily',notes='',reminder=-1,completed=False,completedDates=[]),
]
seed={'dayframe.tasks.v1':json.dumps(tasks),'dayframe.priorities.v1':json.dumps([{'date':date,'taskIds':['f5-one','f5-ritual'],'updatedAt':date+'T09:00:00.000Z'}])}
shim='<script>const records=new Map(Object.entries('+json.dumps(seed)+'));Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),clear:()=>records.clear(),key:i=>[...records.keys()][i]||null,get length(){return records.size}}});window.__records=records;</script>'
scripts=''.join('<script>'+(assets/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+scripts+'</body>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    try:
        for width in [320,390,768,1024,1280]:
            page=browser.new_page(viewport={'width':width,'height':850},timezone_id='Africa/Lagos')
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.set_content(html,wait_until='domcontentloaded')
            assert page.locator('.content-grid .progress-card').count()==1
            assert page.locator('.content-grid .focus-card').count()==1
            assert page.locator('.content-grid .rituals-card').count()==1
            assert page.locator('.content-grid .templates-card').count()==1
            assert page.locator('.content-grid .compass-card').count()==1
            assert page.locator('.content-grid .stats-grid').count()==1
            rects=page.evaluate('''() => {
                const pick = sel=>{
                   const e=document.querySelector('.content-grid '+sel);
                   const r=e.getBoundingClientRect();
                   const style=getComputedStyle(e);
                   return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,display:style.display};
                };
                return Object.fromEntries([".welcome",".quick-capture",".progress-card",".stats-grid",".compass-card",".focus-card",".rituals-card",".templates-card"].map(s=>[s,pick(s)]));
            }''')
            if width<=780:
                order=['.welcome','.quick-capture','.progress-card','.stats-grid','.compass-card','.focus-card','.rituals-card','.templates-card']
                positions=[rects[s]['top'] for s in order]
                assert positions == sorted(positions),f'Mobile section order wrong {width}: {list(zip(order,positions))}'
                assert page.locator('.stats-grid .stat-card').first.is_hidden(),'Mobile duplicate tasks-completed stat not hidden'
                assert page.locator('.focus-card button').is_visible()
                assert page.locator('.focus-card .focus-time').is_hidden()
                assert page.locator('.right-column').evaluate('el=>getComputedStyle(el).display')=='contents'
                assert all(rects[s]['left']>=0 and rects[s]['right']<=width+5 for s in order),(width,rects)
            else:
                assert page.locator('.stats-grid .stat-card').first.is_visible(),'Desktop should preserve stats'
                assert page.locator('.right-column').evaluate('el=>getComputedStyle(el).display') != 'contents'
                assert page.locator('.focus-card .focus-time').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+5'),f'Overflow at {width}'
            before=json.loads(page.evaluate('window.__records.get("dayframe.tasks.v1")'))
            assert before==tasks,'Rendering should not mutate storage'
            if width==390:
                page.screenshot(path=str(root/'F5_mobile_dashboard.png'),full_page=True)
                page.locator('.focus-card button').click()
                assert page.locator('#timer-display').count()==1, 'Mobile Focus shortcut must navigate'
                page.locator('[data-view="today"]').first.evaluate('e=>e.click()')
                assert page.locator('.rituals-card').count()==1
                assert page.locator('.rituals-card [data-ritual-start]').count()>=1
            if width==1280:
                page.screenshot(path=str(root/'F5_desktop_dashboard.png'),full_page=True)
            assert not errors,(width,errors)
            print('PASS F5',width,'px: order, task identity, responsive controls, no overflow/errors')
            page.close()
    finally:
        browser.close()
