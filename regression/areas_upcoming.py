"""Additional isolated DOM regression: Areas and the 14-day Calendar Upcoming view."""
from pathlib import Path
import json
from datetime import datetime,timedelta
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'dist'
html=(root/'index.html').read_text()
for script in ['data-safety.js','compass-planner.js','app.js']:
    html=html.replace(f'<script src="./{script}" defer></script>','')
css=(root/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')
html=html.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+css+'</style>')
now=datetime.now().date().isoformat()
future=(datetime.now().date()+timedelta(days=1)).isoformat()
base=lambda id,title,repeat='none',due=None:dict(id=id,title=title,category='learning',dueDate=due or now,time='',duration=30,priority='high',repeat=repeat,notes='',reminder=-1,completed=False,completedDates=[])
seed={'dayframe.tasks.v1':json.dumps([base('weekly-1','Read daily','daily'),base('one-1','Finish lecture notes','none',future)]),'dayframe.generalized.v2':'1'}
shim='''<script>const records=new Map(Object.entries(SEED));Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>records.has(k)?records.get(k):null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),key:i=>[...records.keys()][i]||null,clear:()=>records.clear(),get length(){return records.size}}});window.__records=records;</script>'''.replace('SEED',json.dumps(seed))
scripts=''.join('<script>'+ (root/f).read_text().replace('</script>','<\\/script>')+'</script>' for f in ['data-safety.js','compass-planner.js','app.js'])
html=html.replace('</body>',shim+scripts+'</body>')
checks=0
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [390,1366]:
        p=browser.new_page(viewport={'width':width,'height':844})
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('about:blank');p.set_content(html,wait_until='domcontentloaded')
        p.locator('[data-category="learning"]').first.evaluate('(el)=>el.click()')
        assert p.locator('.area-dashboard').count()==1
        assert p.locator('.area-stats').get_by_text('2',exact=True).count()>=1
        assert p.locator('.area-upcoming').get_by_text('Read daily',exact=False).count()==1, 'recurring activity must not repeat in coming up'
        assert p.locator('.area-upcoming').get_by_text('Finish lecture notes').count()==1
        assert 'Calendar events are not included' in p.locator('.area-section').filter(has_text='Coming up').inner_text()
        checks+=4
        p.locator('[data-view="calendar"]').first.evaluate('(el)=>el.click()')
        p.locator('[data-calendar-mode="upcoming"]').first.evaluate('(el)=>el.click()')
        assert p.locator('.calendar-upcoming').count()==1
        assert p.locator('.calendar-upcoming').get_by_text('Read daily',exact=False).count()==1
        assert p.locator('.calendar-upcoming').get_by_text('Finish lecture notes',exact=False).count()==1
        assert 'Recurring routines appear once' in p.locator('.calendar-upcoming-footnote').inner_text()
        assert not errors,errors
        checks+=5
        p.close()
    browser.close()
print(f'PASS: {checks} Areas and Upcoming assertions on desktop/mobile; no JavaScript errors')
