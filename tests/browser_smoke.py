"""Browser DOM smoke tests with test-only memory storage (no live Dayframe access)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
HTML=(ROOT/'index.html').read_text().replace('<script src="./data-safety.js" defer></script>','').replace('<script src="./app.js" defer></script>','').replace('<script src="./compass-planner.js" defer></script>','')
CSS=(ROOT/'styles.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",'')
DATA=(ROOT/'data-safety.js').read_text()
COMPASS=(ROOT/'compass-planner.js').read_text()
APP=(ROOT/'app.js').read_text()
errors=[]
memshim="""
(()=>{
 const records=new Map(Object.entries(window.__seed || {}));
 Object.defineProperty(window,'localStorage',{configurable:true,value:{
    getItem:k=>records.has(k)?records.get(k):null,
    setItem:(k,v)=>records.set(k,String(v)),
    removeItem:k=>records.delete(k),
    clear:()=>records.clear(),
    key:i=>[...records.keys()][i] || null,
    get length(){return records.size}
 }});
 window.__records=records;
})();
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    def page(seed=None,viewport=None):
        ctx=browser.new_context(viewport=viewport or {'width':1280,'height':900});p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
        import json
        full=(HTML.replace('<link rel="stylesheet" href="./styles.css" />','<style>'+CSS+'</style>')
                   .replace('</body>','<script>window.__seed='+json.dumps(seed or {})+';</script><script>'+memshim+'</script><script>'+DATA+'</script><script>'+COMPASS+'</script><script>'+APP+'</script></body>'))
        print('set content start', len(full), 'corrupt=',bool(seed),flush=True)
        p.set_content(full,wait_until='commit' if False else 'domcontentloaded',timeout=8000)
        print('set content end', flush=True)
        return ctx,p
    # Fresh navigation and Focus Studio
    ctx,p=page();p.locator('h1').first.wait_for(timeout=10000)
    assert 'Dayframe' in p.title()
    assert p.locator('[data-auto-plan]').count()==1
    p.locator('[data-view="focus"]').first.click()
    assert p.locator('#timer-display').count()==1
    assert not errors, errors
    print('PASS initial render, existing Focus Studio and time display')
    ctx.close()
    # Pre-existing damaged record is never overwritten
    ctx,p=page({'dayframe.tasks.v1':'{bad json'})
    assert p.get_by_text('Stored data needs attention').count()==1
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")== '{bad json'
    p.locator('[data-reset-invalid]').click()
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")== '{bad json'
    assert not errors,errors
    print('PASS invalid storage preserved, recovery banner visible')
    ctx.close()
    # Time-block preview must protect recurring templates and events
    ctx0,p0=page();d=p0.evaluate("new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0')+'-'+String(new Date().getDate()).padStart(2,'0')");ctx0.close()
    import json
    task={'id':'t1','title':'Important assignment','category':'work','dueDate':d,'time':'','duration':30,'priority':'high','repeat':'none','notes':'','reminder':-1,'completed':False,'completedDates':[]}
    recurrent={'id':'t2','title':'Daily practice','category':'learning','dueDate':d,'time':'','duration':20,'priority':'medium','repeat':'daily','notes':'','reminder':-1,'completed':False,'completedDates':[]}
    event={'id':'e1','title':'Fixed meeting','date':d,'time':'09:00','duration':60,'reminder':-1,'location':''}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([task,recurrent]),'dayframe.events.v2':json.dumps([event])})
    p.locator('[data-auto-plan]').click()
    assert p.get_by_text('Review suggested times').count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))[0].time")==''
    p.locator('#confirm-proceed').click()
    changed=p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))")
    assert changed[0]['time'] not in ('','09:00')
    assert changed[1]['time']==''
    p.locator('[data-undo-arrange]').click()
    changed=p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))")
    assert changed[0]['time']=='' and changed[1]['time']==''
    print('PASS review/accept/undo, fixed event collision, recurring template protection')
    # Harmless markup-looking user content stays text, not new DOM elements.
    ctx.close()
    injection_task={**task,'id':'t-injection','title':'<img src=x onerror=alert(1)>','notes':'<b>note</b>'}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([injection_task])})
    assert p.get_by_text('<img src=x onerror=alert(1)>').count()>=1
    assert p.locator('.task-row img').count()==0
    assert not errors,errors
    print('PASS HTML-looking task content rendered as text')
    # Mobile layout no severe horizontal overflow
    ctx.close()
    ctx,p=page(viewport={'width':390,'height':844})
    overflow=p.evaluate('document.documentElement.scrollWidth > window.innerWidth+5')
    assert not overflow, 'mobile horizontal overflow'
    assert not errors,errors
    print('PASS mobile viewport and no browser JS errors')
    ctx.close()
    # Simulate a second tab changing the shared origin storage after this tab loaded.
    # The write must stop rather than overwrite newer data, and the UI must explain why.
    ctx,p=page({'dayframe.tasks.v1':json.dumps([task])})
    external=[{**task,'title':'Updated in another tab'}]
    p.evaluate("(raw) => localStorage.setItem('dayframe.tasks.v1', raw)", json.dumps(external))
    p.locator('[data-toggle="t1"]').click()
    assert p.get_by_text('Another Dayframe tab updated your data').count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))[0].title")== 'Updated in another tab'
    assert not errors,errors
    print('PASS stale-tab overwrite prevention and actionable recovery banner')
    ctx.close()

    # Daily Compass is embedded in the original My Day view but reads data without writing it.
    another={**task,'id':'t3','title':'Study next topic','priority':'medium','duration':35}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([task,another]),'dayframe.events.v2':json.dumps([event])})
    before_tasks=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    # Important priorities must be discoverable without expanding the planner.
    assert p.locator('.compass-quick-priorities').count()==1
    assert p.locator('.compass-heading').get_by_text('Choose priorities',exact=False).count()==1
    assert p.locator('[data-compass-choice]').count()==2
    p.locator('[data-compass-choice="t1"]').click()
    assert p.locator('.compass-pinned').get_by_text('1 of 3 chosen').count()==1
    p.locator('[data-compass-open="yes"]').click()
    assert p.locator('[data-compass-choice="t1"]').is_checked()
    p.locator('[data-compass-choice="t3"]').check()
    # The test's planning window must remain usable even when CI runs after 18:00.
    p.locator('#compass-until').fill('23:55')
    p.locator('[data-compass-preview]').click()
    assert p.get_by_text('Suggested day').count()>=1
    assert p.locator('.compass-pinned [data-compass-focus="t1"]').count()==1
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==before_tasks
    p.locator('.compass-pinned [data-compass-focus="t1"]').click()
    assert p.locator('#focus-task').input_value()=='t1'
    assert p.locator('#timer-display').count()==1
    assert not errors,errors
    print('PASS saved priority, safe optional plan preview, zero task edits, Focus handoff')
    # Keyboard users must be able to select priority checkboxes without losing focus
    # when the Daily Compass card rerenders after each change.
    ctx.close()
    ctx,p=page({'dayframe.tasks.v1':json.dumps([task,another])})
    first=p.locator('[data-compass-choice="t1"]')
    first.focus()
    assert p.evaluate("document.activeElement?.dataset?.compassChoice")== 't1'
    p.keyboard.press('Space')
    assert p.locator('.compass-pinned [data-priority-remove="t1"]').count()==1
    assert p.evaluate("document.activeElement?.dataset?.priorityRemove")== 't1'
    assert p.locator('.compass-pinned').get_by_text('1 of 3 chosen').count()==1
    p.keyboard.press('Space')
    assert p.locator('.compass-pinned [data-priority-remove="t1"]').count()==0
    assert p.evaluate("document.activeElement?.dataset?.compassChoice")== 't1'
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.priorities.v1'))[0].taskIds")==[]
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1') || '[]')")==[]
    assert not errors,errors
    print('PASS keyboard focus retained through priority selection and deselection')
    ctx.close()

    scheduled={**task,'id':'scheduled-1','title':'Already on calendar','time':'09:45'}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([scheduled])})
    original=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    p.locator('[data-compass-open="yes"]').click()
    assert p.locator('[data-compass-choice="scheduled-1"]').count()==1
    p.locator('[data-compass-choice="scheduled-1"]').check()
    p.locator('#compass-until').fill('23:55')
    p.locator('[data-compass-preview]').click()
    assert p.locator('.compass-already-set').count()==1
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==original
    p.locator('.compass-pinned [data-compass-focus="scheduled-1"]').click()
    assert p.locator('#focus-task').input_value()=='scheduled-1'
    assert not errors,errors
    print('PASS existing timed tasks are selectable and stay unchanged')
    ctx.close()

    ctx,p=page({'dayframe.tasks.v1':json.dumps([task,another])},viewport={'width':390,'height':844})
    p.locator('[data-compass-open="yes"]').click()
    assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5')
    assert not errors,errors
    print('PASS opened Compass on mobile viewport without horizontal overflow')

    ctx.close()
    # Calendar keeps subtle dots for one-time tasks and events, not repeating rituals.
    scheduled={**task,'id':'fixed-once','title':'Client visit','repeat':'none','time':'14:00'}
    oneoff={**task,'id':'deadline-once','title':'Submit proposal','repeat':'none','time':''}
    ritual={**task,'id':'habit-daily','title':'Daily practice','repeat':'daily','time':''}
    weekly={**task,'id':'habit-weekly','title':'Weekly reflection','repeat':'weekly','time':''}
    earlier={**event,'title':'Doctor appointment','time':'09:00'}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([scheduled,oneoff,ritual,weekly]),'dayframe.events.v2':json.dumps([earlier])})
    saved_tasks=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    p.locator('[data-view="calendar"]').first.click()
    day=p.locator(f'.calendar-day[data-calendar-date="{d}"]')
    assert day.locator('.event-dot').count()==1
    assert day.locator('.task-dot').count()==1
    assert '2 one-time tasks' in day.get_attribute('aria-label')
    assert p.locator('.selected-day').get_by_text('Daily practice').count()==0
    assert p.locator('.selected-day').get_by_text('Weekly reflection').count()==0
    assert p.locator('.selected-day .event-row').count()==2
    assert p.locator('.selected-day .event-row').first.get_by_text('Doctor appointment').count()==1
    assert p.locator('.selected-day .calendar-due-task').get_by_text('Submit proposal').count()==1
    assert p.locator('.selected-day').get_by_text('rituals stay in',exact=False).count()==1
    next_day=p.evaluate("d => {let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}",d)
    assert p.locator(f'.calendar-day[data-calendar-date="{next_day}"] .task-dot').count()==0
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==saved_tasks
    assert p.locator('[data-calendar-plan="1"]').count()==1
    p.locator('[data-calendar-plan="1"]').click()
    assert p.locator('.compass-choices').count()==1
    assert p.locator('[data-compass-choice="deadline-once"]').count()==1
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==saved_tasks
    assert not errors,errors
    print('PASS one-time calendar dots, readable agenda, and direct priority navigation')
    ctx.close()
    ctx,p=page({'dayframe.tasks.v1':json.dumps([scheduled,oneoff,ritual,weekly]),'dayframe.events.v2':json.dumps([earlier])},viewport={'width':390,'height':844})
    p.locator('[data-view="calendar"]').first.evaluate('(el) => el.click()')
    assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5')
    assert p.locator('.selected-day .calendar-due-task').count()==1
    assert not errors,errors
    print('PASS calendar selected-day readability on mobile without page overflow')
    ctx.close()

    # V2 day-plan approval writes a separate plan key, never rewrites task or event records.
    from datetime import date as _date,timedelta
    future=(_date.today()+timedelta(days=1)).isoformat()
    future_task={**task,'dueDate':future}
    future_event={**event,'date':future}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([future_task]),'dayframe.events.v2':json.dumps([future_event])})
    original_tasks=p.evaluate("localStorage.getItem('dayframe.tasks.v1')")
    original_events=p.evaluate("localStorage.getItem('dayframe.events.v2')")
    p.locator('#date-picker-inline').fill(future)
    p.locator('[data-compass-open="yes"]').click()
    p.locator('[data-compass-choice="t1"]').check()
    p.locator('[data-compass-preview="yes"]').click()
    assert p.locator('[data-compass-accept="1"]').count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1') || '[]').length")==0
    p.locator('[data-compass-accept="1"]').click()
    plans=p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1'))")
    assert len(plans)==1 and plans[0]['date']==future and plans[0]['priorityTaskIds']==['t1']
    assert plans[0]['sessions'][0]['taskId']=='t1'
    assert p.evaluate("localStorage.getItem('dayframe.tasks.v1')")==original_tasks
    assert p.evaluate("localStorage.getItem('dayframe.events.v2')")==original_events
    assert p.locator('[data-compass-undo="1"]').count()==1
    # The approved plan must not vanish when the planner closes.
    p.locator('[data-compass-open="no"]').click()
    assert p.locator('.compass-saved-peek').count()==1
    assert p.locator('.compass-saved-peek').get_by_text('0 of 1 priorities completed').count()==1
    assert p.get_by_role('button',name='Choose priorities',exact=False).count()==1
    # Calendar should acknowledge the approved plan, but its suggested times
    # must never masquerade as fixed events or create extra month-grid dots.
    p.locator('[data-view="calendar"]').first.click()
    assert p.locator('.selected-day .calendar-plan-status').count()==1
    assert p.locator('.selected-day .calendar-plan-status').get_by_text('Day plan saved').count()==1
    assert p.locator('.selected-day .calendar-plan-status').get_by_text('1 suggested session',exact=False).count()==1
    assert p.locator('.selected-day .event-row').count()==1
    assert p.locator('.selected-day .calendar-plan-link').get_by_text('Review priorities',exact=False).count()==1
    p.set_viewport_size({'width':390,'height':844})
    assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+5')
    p.locator('.selected-day [data-calendar-plan="1"]').click()
    assert p.locator('.compass-saved').count()==1
    p.locator('[data-compass-open="no"]').click()
    assert p.locator('.compass-saved-peek').count()==1
    # Completing the priority changes progress; it is NOT a schedule conflict.
    p.locator('[data-toggle="t1"]').click()
    assert p.locator('.compass-saved-peek').get_by_text('1 of 1 priorities completed').count()==1
    assert p.locator('.compass-saved-peek').get_by_text('Plan saved').count()==1
    p.locator('[data-compass-open="yes"]').click()
    assert p.locator('.compass-saved h3').get_by_text('Approved').count()==1
    p.locator('[data-compass-undo="1"]').click()
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1'))")==[]
    assert not errors,errors
    print('PASS day-specific save/undo, zero task and event mutations')
    ctx.close()

    # An approved plan should offer a one-tap handoff to Focus Studio on today's date.
    # This must select a task, not start the timer automatically.
    pinned_today={**task,'id':'focus-once','title':'Prepare presentation','time':'09:45'}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([pinned_today])})
    p.locator('[data-compass-open="yes"]').click()
    p.locator('[data-compass-choice="focus-once"]').check()
    p.locator('#compass-until').fill('23:55')
    p.locator('[data-compass-preview="yes"]').click()
    assert p.locator('[data-compass-accept="1"]').count()==1
    p.locator('[data-compass-accept="1"]').click()
    p.locator('[data-compass-open="no"]').click()
    assert p.locator('.compass-pinned [data-compass-focus="focus-once"]').count()==1
    assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth+5')
    p.locator('.compass-pinned [data-compass-focus="focus-once"]').click()
    assert p.locator('#focus-task').input_value()=='focus-once'
    assert 'Start focus' in p.locator('#timer-toggle').inner_text()
    assert p.locator('#timer-display').inner_text()=='25:00'
    p.locator('[data-view="today"]').first.click()
    p.locator('[data-toggle="focus-once"]').click()
    assert p.locator('.compass-pinned [data-compass-focus]').count()==0
    assert p.locator('.compass-pinned').get_by_text('Your selected priorities are complete.').count()==1
    assert p.locator('.compass-saved-peek').get_by_text('Plan saved').count()==1
    assert not errors,errors
    print('PASS approved-plan one-click Focus handoff, no automatic timer start, and completed-day state')
    ctx.close()

    # Imported malformed saved plans show a recovery warning; unrelated records stay intact.
    ctx,p=page({'dayframe.plans.v1':'{invalid plans','dayframe.tasks.v1':json.dumps([task])})
    assert p.get_by_text('Stored data needs attention').count()==1
    assert p.evaluate("localStorage.getItem('dayframe.plans.v1')")=='{invalid plans'
    assert not errors,errors
    print('PASS invalid approved-plan storage is preserved')
    ctx.close()

    # Calendar month remains intact; the new Upcoming tab reads the very same
    # task/event records for the next fourteen days and never repeats a ritual
    # once for every day. The user's unrelated search must not hide upcoming tasks.
    from datetime import date as _today_date, timedelta as _days
    tmr=(_today_date.today()+_days(days=1)).isoformat()
    outside=(_today_date.today()+_days(days=14)).isoformat()
    timed={**task,'id':'lookahead-task','title':'Finish demo assignment','dueDate':tmr,'time':'14:00','repeat':'none'}
    daily={**task,'id':'lookahead-routine','title':'Quiet daily reading','dueDate':d,'time':'','repeat':'daily'}
    far={**task,'id':'outside-window','title':'Next month placeholder','dueDate':outside,'repeat':'none'}
    appointment={**event,'id':'lookahead-event','title':'Demo presentation','date':tmr,'time':'09:30'}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([timed,daily,far]),
                'dayframe.events.v2':json.dumps([appointment])})
    p.locator('#primary-nav [data-view="calendar"]').click()
    assert p.locator('.calendar-grid').count()==1
    assert p.locator('.calendar-view-tabs [data-calendar-mode="month"][aria-pressed="true"]').count()==1
    p.locator('[data-calendar-mode="upcoming"]').click()
    upcoming=p.locator('.calendar-upcoming')
    assert p.locator('.calendar-grid').count()==0
    assert upcoming.get_by_text('Finish demo assignment').count()==1
    assert upcoming.get_by_text('Demo presentation').count()==1
    assert upcoming.get_by_text('Quiet daily reading').count()==1
    assert upcoming.get_by_text('Next month placeholder').count()==0
    assert upcoming.locator('.upcoming-mark.event').count()==1
    assert upcoming.locator('.upcoming-mark.task').count()==2
    # A global search used elsewhere should not silently filter the look-ahead.
    p.locator('#global-search').fill('unrelated search')
    p.locator('#primary-nav [data-view="calendar"]').click()
    assert p.locator('.calendar-upcoming').get_by_text('Finish demo assignment').count()==1
    assert p.locator('.calendar-upcoming').get_by_text('Demo presentation').count()==1
    p.locator('[data-calendar-mode="month"]').click()
    assert p.locator('.calendar-grid').count()==1
    assert p.locator('.calendar-view-tabs [data-calendar-mode="month"][aria-pressed="true"]').count()==1
    assert p.locator('.selected-day').count()==1
    assert not errors,errors
    print('PASS Calendar/Upcoming switch, shared events/tasks, 14-day window, recurrence, search isolation')
    ctx.close()

    # The UI MUST NOT claim that a new task or event was saved when localStorage
    # rejects the write. The edit dialog stays available and previous data remains.
    for kind in ('task','event'):
        ctx,p=page()
        key='dayframe.tasks.v1' if kind=='task' else 'dayframe.events.v2'
        original=p.evaluate('(key) => localStorage.getItem(key)',key)
        p.evaluate("""() => {
          const storage=window.localStorage, original=storage.setItem.bind(storage);
          storage.setItem=(key,value)=>{
            if (key==='dayframe.safety.journal.v1') throw new Error('simulated quota failure');
            return original(key,value);
          };
        }""")
        if kind=='task':
            p.locator('#add-task-top').click()
            p.locator('#task-form [name="title"]').fill('Unsaved demo task')
            p.locator('#task-form [name="dueDate"]').fill(tmr)
            p.locator('#task-form button[type="submit"]').click()
            assert p.locator('#modal-backdrop').is_visible()
        else:
            p.locator('#primary-nav [data-view="calendar"]').click()
            p.locator('[data-add-event="1"]').first.click()
            p.locator('#event-form [name="title"]').fill('Unsaved demo appointment')
            p.locator('#event-form [name="date"]').fill(tmr)
            p.locator('#event-form [name="time"]').fill('11:00')
            p.locator('#event-form button[type="submit"]').click()
            assert p.locator('#event-backdrop').is_visible()
        assert p.evaluate('(key) => localStorage.getItem(key)',key)==original
        assert p.locator('.data-recovery-banner strong').inner_text()=='Your latest change was not saved'
        assert 'NOT saved' in p.locator('#toast').inner_text()
        assert 'New task added' not in p.locator('#toast').inner_text()
        assert 'Event added to your calendar' not in p.locator('#toast').inner_text()
        assert not errors,errors
        print('PASS rejected storage write never reports successful '+kind+' creation')
        ctx.close()
    # Timetable safety: exact same subject/day/start is blocked even if duration
    # differs, editing itself is allowed, and other subjects may overlap only
    # after an explicit warning and opt-in.
    period={'id':'demo-french','subject':'French','weekdays':[0],
            'time':'09:00','duration':60,'location':'','color':'blue','showInDay':True}
    ctx,p=page({'dayframe.timetable.v1':json.dumps([period])})
    p.locator('#primary-nav [data-view="timetable"]').click()
    assert p.locator('.class-period').count()==1
    def enter_period(subject,time,duration=60):
        p.locator('[data-add-period="1"]').first.click()
        form=p.locator('#timetable-form')
        form.locator('[name="subject"]').fill(subject)
        form.locator('input[name="weekday"]').uncheck() if False else None
        for box in form.locator('input[name="weekday"]').all():
            if box.is_checked():box.uncheck()
        form.locator('input[name="weekday"][value="0"]').check()
        form.locator('[name="time"]').fill(time)
        form.locator('[name="duration"]').fill(str(duration))
        form.locator('button[type="submit"]').click()
    enter_period(' french  ','09:00',30)
    assert p.locator('#confirm-title').inner_text()=='This period already exists'
    assert p.locator('#timetable-backdrop').is_visible()
    assert p.locator('#confirm-proceed').inner_text()=='Edit existing period'
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dayframe.timetable.v1'))"))==1
    p.locator('#confirm-proceed').click()
    assert p.locator('#timetable-form [name="subject"]').input_value()=='French'
    p.locator('#timetable-form button[type="submit"]').click()
    assert p.locator('#confirmation-backdrop').is_hidden()
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dayframe.timetable.v1'))"))==1
    enter_period('Mathematics','09:30',60)
    assert p.locator('#confirm-title').inner_text()=='Possible scheduling conflict'
    assert 'French' in p.locator('#confirm-message').inner_text()
    assert p.locator('#confirm-cancel').inner_text()=='Change time'
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dayframe.timetable.v1'))"))==1
    p.locator('#confirm-cancel').click()
    assert p.locator('#timetable-backdrop').is_visible()
    p.locator('#timetable-form button[type="submit"]').click()
    p.locator('#confirm-proceed').click()
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dayframe.timetable.v1'))"))==2
    assert p.locator('.class-period').count()==2
    assert not errors,errors
    print('PASS timetable exact duplicate prevention, edit exemption, overlap caution and keep-both')
    ctx.close()
    # Area counts are distinct tasks vs due occurrences; the Coming up panel
    # shows unfinished tasks, avoids repeated rituals and never implies events.
    day=_today_date.today().isoformat()
    area_ritual={**task,'id':'area-daily','title':'Daily activity','category':'wellness','dueDate':day,
                 'repeat':'daily','completed':False,'completedDates':[]}
    area_todo={**task,'id':'area-todo','title':'One-time activity','category':'wellness','dueDate':day,
               'repeat':'none','completed':False}
    area_done={**task,'id':'area-done','title':'Already finished','category':'wellness','dueDate':day,
               'repeat':'none','completed':True}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([area_ritual,area_todo,area_done])})
    p.locator('#spaces-nav [data-category="wellness"]').click()
    stats=p.locator('.area-stats')
    assert stats.get_by_text('Total tasks').count()==1
    assert stats.get_by_text('Done on today\'s list').count()==1
    assert stats.get_by_text('Of 3 due today').count()==1
    assert stats.get_by_text('Not yet done · 9 task occurrences, 1 done').count()==1
    coming=p.locator('.area-upcoming')
    assert coming.get_by_text('Daily activity',exact=False).count()==1
    assert coming.get_by_text('One-time activity').count()==1
    assert coming.get_by_text('Already finished').count()==0
    assert p.locator('.area-section').get_by_text('Calendar events are not included.',exact=False).count()==1
    assert p.locator('.area-hero [data-add-area-task]').count()==1
    assert p.locator('.area-task-heading [data-add-area-task]').count()==0
    assert p.locator('#add-task-top').is_hidden()
    assert not errors,errors
    print('PASS Area distinct-task and outstanding-occurrence stats, recurring summary and CTA clarity')
    ctx.close()

    # Priorities are immediately visible and persisted; no schedule approval is
    # necessary. The task is not marked complete simply by choosing a priority.
    demo1={**task,'id':'priority-first','title':'Complete mathematics assignment','time':''}
    demo2={**task,'id':'priority-second','title':'Review lecture notes','time':''}
    ctx,p=page({'dayframe.tasks.v1':json.dumps([demo1,demo2])})
    p.locator('[data-compass-choice="priority-first"]').click()
    persisted=p.evaluate("JSON.parse(localStorage.getItem('dayframe.priorities.v1'))")
    assert len(persisted)==1 and persisted[0]['taskIds']==['priority-first']
    assert p.locator('.compass-pinned').get_by_text('Complete mathematics assignment').count()==1
    assert p.locator('.compass-pinned [data-compass-focus="priority-first"]').count()==1
    assert p.locator('.compass-pinned [data-compass-find="1"]').count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.plans.v1') || '[]')")==[]
    p.locator('.compass-pinned [data-compass-find="1"]').click()
    assert p.locator('.compass-hours').count()==1
    p.locator('[data-compass-open="no"]').click()
    p.locator('.compass-pinned [data-compass-focus="priority-first"]').click()
    assert p.locator('#focus-task').input_value()=='priority-first'
    assert p.locator('#focus-task optgroup[label="Your priorities"]').count()==1
    assert p.locator('#focus-task optgroup').first.locator('option').first.get_attribute('value')=='priority-first'
    assert 'Start focus' in p.locator('#timer-toggle').inner_text()
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1'))[0].completed")==False
    p.locator('#primary-nav [data-view="today"]').click()
    p.locator('.compass-pinned [data-priority-remove="priority-first"]').click()
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.priorities.v1'))[0].taskIds")==[]
    assert p.locator('.compass-pinned [data-compass-focus]').count()==0
    assert p.evaluate("JSON.parse(localStorage.getItem('dayframe.tasks.v1')).length")==2
    assert not errors,errors
    print('PASS immediate priority save, visible cards, optional Find time, Focus handoff, safe removal')
    ctx.close()
    browser.close()
print('ALL DOM SMOKE CHECKS PASSED (test storage, not live deployment)')
