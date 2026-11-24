/* Dayframe V2 Stage 1: deterministic, side-effect-free Daily Compass proposals.
   No storage, network calls, or AI. Never rewrites tasks, events or timetable. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DayframeCompass = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const toMin = (time) => {
    const m = TIME.exec(String(time || ''));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const fromMin = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`;
  const validDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    const [y,m,d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y,m-1,d));
    return date.getUTCFullYear() === y && date.getUTCMonth() + 1 === m && date.getUTCDate() === d;
  };
  // Timetable uses 0=Monday; JS getUTCDay is 0=Sunday.
  const weekday = (date) => { const [y,m,d]=date.split('-').map(Number); return (new Date(Date.UTC(y,m-1,d)).getUTCDay() + 6)%7; };
  const taskOnDate = (task, date) => {
    if (!task || !validDate(task.dueDate) || !validDate(date) || task.dueDate > date) return false;
    if (task.repeat === 'daily') return true;
    if (task.repeat === 'weekly') return weekday(task.dueDate) === weekday(date);
    return task.dueDate === date;
  };
  const doneOnDate = (task,date) => task.repeat === 'daily' || task.repeat === 'weekly' ?
    (Array.isArray(task.completedDates) && task.completedDates.includes(date)) : !!task.completed;
  function fixedCommitments({date,tasks=[],events=[],timetable=[]}) {
    if (!validDate(date)) return [];
    const result=[];
    const insert=(title,time,duration,kind,id)=>{
      const start=toMin(time), mins=Number(duration);
      if (start===null || !Number.isInteger(mins) || mins<1 || mins>720 || start+mins>1440) return;
      result.push({id:String(id||''), title:String(title||'Commitment'),kind,start,end:start+mins});
    };
    for (const e of events) if (e && e.date===date) insert(e.title,e.time,e.duration,'event',e.id);
    for (const p of timetable) if (p && Array.isArray(p.weekdays) && p.weekdays.includes(weekday(date)) && p.showInDay !== false)
      insert(p.subject,p.time,p.duration,'timetable',p.id);
    for (const t of tasks) if (taskOnDate(t,date) && !doneOnDate(t,date) && toMin(t.time)!==null)
      insert(t.title,t.time,t.duration,'scheduled-task',t.id);
    return result.sort((a,b)=>a.start-b.start || a.end-b.end);
  }
  function propose({date,tasks=[],events=[],timetable=[],selectedIds=[],start='09:00',end='18:00',gap=10}={}) {
    if (!validDate(date)) return {date,error:'Choose a valid calendar date.',sessions:[],unplaced:[],commitments:[],availableMinutes:0,selectedMinutes:0};
    const dayStart=toMin(start),dayEnd=toMin(end);
    if (dayStart===null || dayEnd===null || dayEnd<=dayStart || dayEnd-dayStart>900)
      return {date,error:'Choose a planning window between 15 minutes and 15 hours.',sessions:[],unplaced:[],commitments:[],availableMinutes:0,selectedMinutes:0};
    if (dayEnd-dayStart<15) return {date,error:'Your planning window must be at least 15 minutes.',sessions:[],unplaced:[],commitments:[],availableMinutes:0,selectedMinutes:0};
    gap=Number.isInteger(gap)?Math.min(60,Math.max(0,gap)):10;
    const commitments=fixedCommitments({date,tasks,events,timetable});
    const blocked=commitments.map(({start,end})=>({start,end}));
    function freeTime() {
      const xs=blocked.map(x=>({start:Math.max(dayStart,x.start),end:Math.min(dayEnd,x.end)})).filter(x=>x.start<x.end).sort((a,b)=>a.start-b.start);
      let total=0, cursor=dayStart;
      for(const x of xs){if(x.start>cursor)total+=x.start-cursor;cursor=Math.max(cursor,x.end);}
      return total+Math.max(0,dayEnd-cursor);
    }
    const availableMinutes=freeTime();
    const unique=new Set(),picked=[];
    for(const id of selectedIds){if(unique.has(id))continue;unique.add(id);const task=tasks.find(t=>t.id===id);
      if(task && taskOnDate(task,date) && !doneOnDate(task,date)) picked.push(task);
      if(picked.length>=3)break;
    }
    const sessions=[],unplaced=[],pinned=[];
    let selectedMinutes=0;
    for (const task of picked){
      const min=Number(task.duration),hasSlot=toMin(task.time)!==null;
      if(hasSlot){
        const begins=toMin(task.time);
        pinned.push({id:task.id,title:task.title,start:begins,end:begins+(Number.isFinite(min)&&min>0?min:0),duration:min,reason:'Already scheduled — unchanged'});
        continue;
      }
      if(!Number.isInteger(min)||min<5||min>720){unplaced.push({id:task.id,title:task.title,reason:'Confirm the duration before scheduling.'});continue;}
      selectedMinutes+=min;
      let cursor=dayStart, candidate=null;
      // Leave a gap on either side of proposed sessions and fixed commitments.
      while(cursor+min<=dayEnd){
        const overlap=blocked.find(x=>cursor<x.end+gap && cursor+min+gap>x.start);
        if(!overlap){candidate={id:task.id,title:task.title,start:cursor,end:cursor+min,duration:min,
          reason:task.priority==='high'?'Marked high priority':'Selected by you'};break;}
        cursor=Math.max(cursor+1,overlap.end+gap);
      }
      if(candidate){sessions.push(candidate);blocked.push({start:candidate.start,end:candidate.end});blocked.sort((a,b)=>a.start-b.start);}
      else unplaced.push({id:task.id,title:task.title,reason:'Does not fit around your fixed commitments and breathing room.'});
    }
    return {date,start,end,error:null,commitments,sessions:sessions.sort((a,b)=>a.start-b.start),
      unplaced,pinned,availableMinutes,selectedMinutes,remainingMinutes:Math.max(0,availableMinutes-sessions.reduce((n,s)=>n+s.duration,0)),
      overloadMinutes:Math.max(0,selectedMinutes-availableMinutes)};
  }
  return {toMin,fromMin,validDate,weekday,taskOnDate,doneOnDate,fixedCommitments,propose};
});
