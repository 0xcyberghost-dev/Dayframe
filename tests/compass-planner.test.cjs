
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const p=require('../dist/compass-planner.js');
const date='2026-11-17';
const task=(id,title,duration=30,extra={})=>({id,title,duration,dueDate:date,repeat:'none',time:'',priority:'medium',completed:false,completedDates:[],...extra});
const event=(id,title,time,duration)=>({id,title,date,time,duration});
const plan=fields=>p.propose({date,start:'09:00',end:'14:00',gap:10,...fields});
test('time helpers reject invalid values',()=>{
  assert.equal(p.toMin('9:00'),null);assert.equal(p.toMin('24:00'),null);
  assert.equal(p.toMin('12:55'),775);assert.equal(p.fromMin(775),'12:55');
  assert.equal(p.validDate('2026-02-29'),false);assert.equal(p.validDate(date),true);
});
test('events and timetable are fixed, never mutated',()=>{
  const t=task('t','Write an assignment',50,{priority:'high'}),e=event('e','Class','09:00',60);
  const period={id:'p',subject:'Lecture',time:'11:00',duration:60,weekdays:[1],showInDay:true};
  const before=JSON.stringify({t,e,period});
  const result=plan({tasks:[t],events:[e],timetable:[period],selectedIds:['t']});
  assert.equal(result.error,null);
  assert.equal(result.sessions.length,1);
  const session=result.sessions[0];
  assert.ok(session.start>=600);
  assert.ok(session.end<=660 || session.start>=730);
  assert.equal(JSON.stringify({t,e,period}),before);
});
test('already-scheduled tasks block time and are not moved',()=>{
  const timed=task('timed','Already scheduled',45,{time:'09:00'}),open=task('open','Untimed',30);
  const result=plan({tasks:[timed,open],selectedIds:['open','timed']});
  assert.equal(result.sessions.length,1);
  assert.equal(result.sessions[0].id,'open');
  assert.notEqual(result.sessions[0].start,540);
  assert.equal(result.unplaced.length,0);
  assert.equal(result.pinned[0].id,'timed');
  assert.equal(result.pinned[0].start,540);
});
test('weekday numbering and hidden timetable rule',()=>{
  assert.equal(p.weekday(date),1);
  const visible={id:'v',subject:'Visible',time:'10:00',duration:45,weekdays:[1],showInDay:true};
  const hidden={...visible,id:'h',subject:'Hidden',showInDay:false};
  assert.equal(p.fixedCommitments({date,timetable:[visible,hidden]}).length,1);
});
test('infeasible day is reported without overrun',()=>{
  const a=task('a','First',70),b=task('b','Second',80);
  const r=p.propose({date,tasks:[a,b],selectedIds:['a','b'],start:'09:00',end:'10:00',gap:10});
  assert.equal(r.sessions.length,0);assert.equal(r.unplaced.length,2);
  assert.equal(r.overloadMinutes,90);
});
test('invalid windows and unknown task duration',()=>{
  const a=task('a','Unestimated','');
  assert.match(plan({tasks:[a],selectedIds:['a']}).unplaced[0].reason,/Confirm/);
  assert.match(p.propose({date,start:'20:00',end:'09:00'}).error,/planning window/);
  assert.match(p.propose({date,start:'09:00',end:'09:10'}).error,/15 minutes/);
});
test('repeated IDs select one task, maximum 3',()=>{
  const tasks=['a','b','c','d'].map(id=>task(id,id,15));
  const r=plan({tasks,selectedIds:['a','a','b','c','d']});
  assert.deepEqual(r.sessions.map(s=>s.id),['a','b','c']);
});
test('completed and nonoccurring tasks are skipped',()=>{
  const tasks=[task('a','Done',30,{completed:true}),task('b','Future',30,{dueDate:'2026-11-24'}),task('c','Today',30)];
  const r=plan({tasks,selectedIds:['a','b','c']});
  assert.deepEqual(r.sessions.map(s=>s.id),['c']);
});
test('recurring templates never change',()=>{
  const recurring=task('r','Repeat',20,{repeat:'weekly',dueDate:'2026-11-10'});
  const before=JSON.stringify(recurring);
  assert.deepEqual(plan({tasks:[recurring],selectedIds:['r']}).sessions.map(s=>s.id),['r']);
  assert.equal(JSON.stringify(recurring),before);
});
test('overlapping fixed events do not double-count blocked capacity',()=>{
  const events=[event('a','first','09:00',60),event('b','overlap','09:30',60)];
  assert.equal(plan({events}).availableMinutes,210);
});
