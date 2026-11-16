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
