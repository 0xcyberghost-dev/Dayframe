'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const safety=require('../dist/data-safety.js');
class Storage {constructor(){this.m=new Map()}getItem(k){return this.m.has(k)?this.m.get(k):null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
test('available hours persist through existing journaled settings key',()=>{
  const storage=new Storage();const s=safety.createStore(storage);s.recover();
  assert.equal(s.write({'dayframe.settings.v1':{name:'',clock:'12',availableFrom:'10:00',availableUntil:'20:00'}}),true);
  assert.deepEqual(safety.createStore(storage).read('dayframe.settings.v1',{}),{name:'',clock:'12',availableFrom:'10:00',availableUntil:'20:00'});
});
test('invalid availability is rejected, existing settings not overwritten',()=>{
  const storage=new Storage();const s=safety.createStore(storage);s.recover();
  const valid={name:'',clock:'12',availableFrom:'09:00',availableUntil:'18:00'};
  assert.equal(s.write({'dayframe.settings.v1':valid}),true);
  for(const hours of [{availableFrom:'21:00',availableUntil:'09:00'},{availableFrom:'bogus',availableUntil:'19:00'},{availableFrom:'10:00',availableUntil:'10:05'},{availableFrom:'00:00',availableUntil:'23:00'}]) {
    assert.equal(s.write({'dayframe.settings.v1':{name:'',clock:'12',...hours}}),false);
    assert.deepEqual(JSON.parse(storage.getItem('dayframe.settings.v1')),valid);
  }
});
test('V5 backup normalizes availability, old backup defaults are preserved',()=>{
  const backup=(version,settings)=>({format:'dayframe-backup',version,tasks:[],events:[],timetable:[],focusLog:[],plans:[],priorities:[],settings});
  const latest=safety.normalizeImport(backup(5,{name:'Test',clock:'24',availableFrom:'11:00',availableUntil:'21:00'}));
  assert.equal(latest.settings.availableFrom,'11:00');assert.equal(latest.settings.availableUntil,'21:00');
  const old=safety.normalizeImport(backup(3,{name:'Test',clock:'12'}));
  assert.equal(old.settings.availableFrom,'09:00');assert.equal(old.settings.availableUntil,'18:00');
});
