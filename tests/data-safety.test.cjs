'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const safety=require('../dist/data-safety.js');
class MemoryStorage{
  constructor(initial={}){this.data=new Map(Object.entries(initial));this.failKey='';this.count=0;this.failAfter=-1;}
  getItem(k){return this.data.has(k)?this.data.get(k):null;}
  setItem(k,v){this.count++;if(k===this.failKey ||(this.failAfter>=0 && this.count>=this.failAfter)){this.failAfter=-1;throw new Error('quota exceeded');}this.data.set(k,String(v));}
  removeItem(k){this.data.delete(k);}
}
const task={id:'t-1',title:'Study',category:'learning',dueDate:'2026-11-16',time:'09:00',duration:30,priority:'high',repeat:'none',notes:'',reminder:-1,completed:false,completedDates:[]};
function backup(tasks=[task]){return {format:'dayframe-backup',version:3,tasks,events:[],timetable:[],focusLog:[],settings:{name:'',clock:'12'}};}
test('valid calendar dates and strict clock times',()=>{
  assert.ok(safety.validDate('2024-02-29'));
  for(const bad of ['2025-02-29','2026-11-31','2026-13-01','3026-01-01','2026-00-10'])assert.equal(safety.validDate(bad),false);
  for(const bad of ['24:00','99:12','03:90','not-a-time','<svg/onload=alert(1)>'])assert.equal(safety.validTime(bad),false);
});
test('damaged stored task list is preserved and editing is blocked',()=>{
  const raw='{broken json';const store=new MemoryStorage({'dayframe.tasks.v1':raw});
  const s=safety.createStore(store);s.recover();assert.deepEqual(s.read('dayframe.tasks.v1',[]),[]);
  assert.deepEqual(s.issues,['dayframe.tasks.v1']);
  assert.equal(s.write({'dayframe.tasks.v1':[]}),false);
  assert.equal(store.getItem('dayframe.tasks.v1'),raw);
  assert.equal(s.exportRaw().values['dayframe.tasks.v1'],raw);
});
test('invalid nested storage records are not overwritten by defaults',()=>{
  const raw=JSON.stringify([{title:'broken',date:'not-a-date'}]);
  const store=new MemoryStorage({'dayframe.tasks.v1':raw});const s=safety.createStore(store);
  assert.deepEqual(s.read('dayframe.tasks.v1',[]),[]);assert.equal(s.write({'dayframe.tasks.v1':[]}),false);assert.equal(store.getItem('dayframe.tasks.v1'),raw);
});
test('explicit discard removes ONLY invalid values',()=>{
  const store=new MemoryStorage({'dayframe.tasks.v1':'{','dayframe.events.v2':'[]'});const s=safety.createStore(store);s.read('dayframe.tasks.v1',[]);
  assert.equal(s.discardInvalid(),true);assert.equal(store.getItem('dayframe.tasks.v1'),null);assert.equal(store.getItem('dayframe.events.v2'),'[]');
});
test('save is journaled; if later write fails, earlier writes are rolled back',()=>{
  const old=JSON.stringify([task]);const store=new MemoryStorage({'dayframe.tasks.v1':old,'dayframe.events.v2':'[]'});const s=safety.createStore(store);s.recover();
  store.failKey='dayframe.events.v2';
  const updated={...task,title:'Updated'};
  assert.equal(s.write({'dayframe.tasks.v1':[updated],'dayframe.events.v2':[]}),false);
  assert.equal(store.getItem('dayframe.tasks.v1'),old);
  // A persistent storage failure can prevent rollback; journal persists for next startup.
  assert.notEqual(store.getItem(safety.JOURNAL_KEY),null);
  store.failKey='';
  const restarted=safety.createStore(store);
  assert.equal(restarted.recover(),true);
  assert.equal(store.getItem(safety.JOURNAL_KEY),null);
});
test('no space for recovery journal means no application keys touched',()=>{
  const store=new MemoryStorage({'dayframe.tasks.v1':'[]'});store.failKey=safety.JOURNAL_KEY;
  const s=safety.createStore(store);
  assert.equal(s.write({'dayframe.tasks.v1':[task]}),false);assert.equal(store.getItem('dayframe.tasks.v1'),'[]');
});
test('interrupted write restores prior records when application restarts',()=>{
  const old=JSON.stringify([task]);const store=new MemoryStorage({'dayframe.tasks.v1':'[{"corrupted":true}]', [safety.JOURNAL_KEY]:JSON.stringify({version:1,before:{'dayframe.tasks.v1':old}})});
  const s=safety.createStore(store);assert.equal(s.recover(),true);assert.equal(store.getItem('dayframe.tasks.v1'),old);assert.equal(store.getItem(safety.JOURNAL_KEY),null);
});
test('rejects malformed and duplicated import records',()=>{
  const base=backup();assert.equal(safety.normalizeImport(base).tasks.length,1);
  assert.throws(()=>safety.normalizeImport(backup([task,{...task}])),/invalid/);
  assert.throws(()=>safety.normalizeImport(backup([{...task,dueDate:'2026-02-30'}])),/invalid/);
  assert.throws(()=>safety.normalizeImport(backup([{...task,completedDates:['2026-13-01']}])),/invalid/);
  assert.throws(()=>safety.normalizeImport({...base,events:[{id:'e1',title:'Visit',date:'2026-11-31',time:'12:00',duration:60}]}),/invalid/);
  assert.throws(()=>safety.normalizeImport({...base,focusLog:[{date:'2026-11-16',minutes:100000}]}),/invalid/);
});
test('normalizes harmless text without HTML interpreting it',()=>{
  const title='<img src=x onerror=alert(1)>';
  const b=backup([{...task,title}]);const result=safety.normalizeImport(b);
  assert.equal(result.tasks[0].title,title);assert.equal(result.tasks[0].category,'learning');
});

test('an older tab refuses to overwrite more recent edits from another tab',()=>{
  const old=JSON.stringify([task]);
  const store=new MemoryStorage({'dayframe.tasks.v1':old});
  const first=safety.createStore(store);const second=safety.createStore(store);
  assert.equal(first.recover(),true);assert.equal(second.recover(),true);
  const newer={...task,title:'Updated in first tab'};
  assert.equal(first.write({'dayframe.tasks.v1':[newer]}),true);
  assert.equal(second.write({'dayframe.tasks.v1':[{...task,title:'Stale edit'}]}),false);
  assert.equal(second.conflict,true);
  assert.equal(JSON.parse(store.getItem('dayframe.tasks.v1'))[0].title,'Updated in first tab');
  assert.equal(second.discardInvalid(),false);
});
test('writing unrelated keys also detects changes from another tab',()=>{
  const store=new MemoryStorage({'dayframe.tasks.v1':JSON.stringify([task])});
  const first=safety.createStore(store);const second=safety.createStore(store);
  assert.equal(first.recover(),true);assert.equal(second.recover(),true);
  assert.equal(first.write({'dayframe.tasks.v1':[{...task,title:'New task name'}]}),true);
  assert.equal(second.write({'dayframe.settings.v1':{clock:'24'}}),false);
  assert.equal(store.getItem('dayframe.settings.v1'),null);
});
test('a failed explicit discard does not permanently erase only some damaged keys',()=>{
  const brokenTasks='{not json';
  const badEvents='not json';
  const store=new MemoryStorage({'dayframe.tasks.v1':brokenTasks,'dayframe.events.v2':badEvents});
  const s=safety.createStore(store);
  assert.equal(s.recover(),true);
  s.read('dayframe.tasks.v1',[]);s.read('dayframe.events.v2',[]);
  const originalRemove=store.removeItem.bind(store);
  let failOnce=true;
  store.removeItem = key=>{
    if(key==='dayframe.events.v2' && failOnce){failOnce=false;throw new Error('simulated storage I/O failure');}
    originalRemove(key);
  };
  assert.equal(s.discardInvalid(),false);
  assert.equal(store.getItem('dayframe.tasks.v1'),brokenTasks);
  assert.equal(store.getItem('dayframe.events.v2'),badEvents);
  store.removeItem=originalRemove;
  assert.equal(s.discardInvalid(),true);
  assert.equal(store.getItem('dayframe.tasks.v1'),null);
  assert.equal(store.getItem('dayframe.events.v2'),null);
});
test('failed discard journal creation leaves all damaged records untouched',()=>{
  const store=new MemoryStorage({'dayframe.tasks.v1':'{bad'});
  const s=safety.createStore(store);s.recover();s.read('dayframe.tasks.v1',[]);
  store.failKey=safety.JOURNAL_KEY;
  assert.equal(s.discardInvalid(),false);
  assert.equal(store.getItem('dayframe.tasks.v1'),'{bad');
});
test('recovering a pending delete transaction restores the deleted raw data',()=>{
  const raw='{old invalid JSON';
  const store=new MemoryStorage({[safety.JOURNAL_KEY]:JSON.stringify({version:1,before:{'dayframe.tasks.v1':raw}})});
  const s=safety.createStore(store);
  assert.equal(s.recover(),true);
  assert.equal(store.getItem('dayframe.tasks.v1'),raw);
  assert.equal(store.getItem(safety.JOURNAL_KEY),null);
});

test('approved plans persist in their own versioned key and survive an interrupted write',()=>{
  const plan={date:'2026-11-16',priorityTaskIds:['t-1'],sessions:[{taskId:'t-1',start:'14:30',duration:30}],sourceHash:'1234abcd',approvedAt:'2026-11-16T08:00:00.000Z'};
  const storage=new MemoryStorage({'dayframe.tasks.v1':JSON.stringify([task])});
  const safe=safety.createStore(storage);assert.equal(safe.recover(),true);
  assert.equal(safe.write({'dayframe.plans.v1':[plan]}),true);
  assert.deepEqual(safe.read('dayframe.plans.v1',[]),[plan]);
  assert.equal(JSON.parse(storage.getItem('dayframe.tasks.v1'))[0].time,'09:00');
  const reloaded=safety.createStore(storage);assert.equal(reloaded.recover(),true);
  assert.deepEqual(reloaded.read('dayframe.plans.v1',[]),[plan]);
});
test('invalid plan records and duplicate plan dates are rejected before storage writes',()=>{
  const plan={date:'2026-11-16',priorityTaskIds:['t-1'],sessions:[{taskId:'t-1',start:'14:30',duration:30}],sourceHash:'1234abcd',approvedAt:'2026-11-16T08:00:00.000Z'};
  const storage=new MemoryStorage(),safe=safety.createStore(storage);safe.recover();
  for(const invalid of [[plan,plan],[{...plan,date:'2026-02-30'}],[{...plan,sessions:[{...plan.sessions[0],start:'23:55',duration:30}]}],[{...plan,priorityTaskIds:['t-1','t-1']}],[{...plan,sourceHash:'garbage'}]]){
    assert.equal(safe.write({'dayframe.plans.v1':invalid}),false);
  }
  assert.equal(storage.getItem('dayframe.plans.v1'),null);
});
test('legacy backups import as empty plans; version 4 backups preserve valid plans',()=>{
  for(const version of [1,2,3]) assert.deepEqual(safety.normalizeImport({...backup(),version}).plans,[]);
  const plan={date:'2026-11-16',priorityTaskIds:['t-1'],sessions:[{taskId:'t-1',start:'14:30',duration:30}],sourceHash:'1234abcd',approvedAt:'2026-11-16T08:00:00.000Z'};
  assert.deepEqual(safety.normalizeImport({...backup(),version:4,plans:[plan]}).plans,[plan]);
  assert.throws(()=>safety.normalizeImport({...backup(),version:4,plans:[{...plan,priorityTaskIds:[]}] }),/invalid/);
});
test('stale tabs cannot overwrite a newer saved plan',()=>{
  const storage=new MemoryStorage(),a=safety.createStore(storage),b=safety.createStore(storage);
  const plan={date:'2026-11-16',priorityTaskIds:[],sessions:[],sourceHash:'1234abcd',approvedAt:'2026-11-16T08:00:00.000Z'};
  a.recover();b.recover();assert.equal(a.write({'dayframe.plans.v1':[plan]}),true);
  assert.equal(b.write({'dayframe.plans.v1':[]}),false);assert.equal(b.conflict,true);
  assert.deepEqual(JSON.parse(storage.getItem('dayframe.plans.v1')),[plan]);
});

test('independent priorities are validated and V5 backups keep them',()=>{
  const prior={date:'2026-11-18',taskIds:['t-1'],updatedAt:'2026-11-18T17:00:00.000Z'};
  const payload={...backup(),version:5,plans:[],priorities:[prior]};
  assert.deepEqual(safety.normalizeImport(payload).priorities,[prior]);
  assert.deepEqual(safety.normalizeImport({...backup(),version:4,plans:[]}).priorities,[]);
  assert.throws(()=>safety.normalizeImport({...payload,priorities:[{...prior,taskIds:['t-1','t-1']}]}),/invalid/);
  assert.throws(()=>safety.normalizeImport({...payload,priorities:[{...prior,taskIds:['a','b','c','d']}]}),/invalid/);
  assert.throws(()=>safety.normalizeImport({...payload,priorities:[{...prior,date:'2026-02-30'}]}),/invalid/);
});
