import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {emptyStudy, dayOf, newSession, planSession, isAssessment, summarize, reply, advance, correctionQueue, addDays, selectEdition, covers} from '../src/learning.ts'
import {lookup,questionAt} from '../src/models.ts'
const e=JSON.parse(readFileSync(new URL('../catalog/edition.json',import.meta.url),'utf8'))
const now=Date.parse('2026-12-01T10:00:00Z')
const d='2026-12-01'
function begin(s,r,t=now){
 const session=newSession(e,s,dayOf(t),r,'#catalog',t)
 assert.ok(session)
 return {...s,session:{...session,reveal:true}}
}
function answer(s,ok=true,t=now){
 const q=e.questions[s.session.jobs[s.session.index].question]
 return reply(e,{...s,session:{...s.session,reveal:true}},'lt',ok?q.correct:1-q.correct,900,t)
}
test('Previewing practice matches the scheduled session without starting it or changing progress',()=>{
 let s=emptyStudy('a')
 const check=(gap,count,mode)=>{
   const at=now+gap*86400000
   const before=structuredClone(s)
   const plan=planSession(e,s,dayOf(at),{kind:'today'})
   assert.deepEqual(s,before)
   assert.equal(plan.mode,mode)
   assert.equal(plan.jobs.length,count)
   assert.equal(isAssessment(plan),mode!=='training')
   const started=begin(s,{kind:'today'},at)
   const tasks=jobs=>jobs.map(({question,phase})=>[question,phase])
   assert.deepEqual(tasks(plan.jobs),tasks(started.session.jobs))
   return started
 }
 s=check(0,8,'baseline')
 for(let i=0;i<8;i++)s=answer(s,true,now+i)
 check(1,4,'training')
 check(7,8,'week')
})
test('An axle application error survives recognition, reload and a repeated submit',()=>{
 let s=begin(emptyStudy('a'),{kind:'single',id:315})
 s=answer(s,false)
 assert.equal(answer(s,false).attempts.length,1)
 const q=s.attempts[0].question
 s=answer(begin(s,{kind:'name',id:315}),true,now+1)
 s=JSON.parse(JSON.stringify(s))
 assert.equal(summarize(s,e,d).errors[0].id,315)
 s=begin(s,{kind:'mistakes'})
 assert.notEqual(s.session.jobs[0].question,q)
 s=answer(s,true,now+2)
 assert.equal(summarize(s,e,d).errors.length,0)
 assert.equal(s.attempts[0].correct,false)
})
test('A correction after help does not erase the first practical error',()=>{
 let s=begin(emptyStudy('a'),{kind:'all',ids:[315,316,317]})
 s=answer(s,false);s=advance(e,s)
 s=advance(e,answer(s,true,now+1));s=advance(e,answer(s,true,now+2))
 assert.equal(s.session.jobs[3].phase,'correction')
 s=advance(e,answer(s,true,now+3))
 assert.equal(s.session.completed,true)
 assert.equal(summarize(s,e,d).errors[0].assisted,true)
})
for(const track of ['a','b'])test('Baseline '+track+', delayed dates, no leakage, counterbalanced transfer',()=>{
 let s=begin(emptyStudy(track),{kind:'today'})
 const before=s.session.jobs.map(j=>j.question)
 for(let i=0;i<8;i++)s=answer(s,i!==0,now+i)
 assert.ok(s.session.completed)
 const atDay=n=>now+n*86400000
 for(let gap of [1,3]){
  s=begin(s,{kind:'today'},atDay(gap))
  assert.equal(s.session.jobs.length,4)
  assert.ok(s.session.jobs.every(j=>j.phase==='d'+gap&&j.question.includes('-p')))
  while(!s.session.completed)s=advance(e,answer(s,true,atDay(gap)+s.session.index))
 }
 s=begin(s,{kind:'today'},atDay(9))
 assert.equal(s.session.mode,'week')
 assert.equal(s.session.jobs.length,8)
 assert.ok(s.session.jobs.every(j=>!before.includes(j.question)))
 for(let i=0;i<8;i++)s=answer(s,true,atDay(9)+i)
 const result=summarize(s,e,dayOf(atDay(9)))
 assert.equal(result.weekly.length,8);assert.equal(result.baseline.filter(a=>a.correct).length,7)
 assert.equal(result.due.length,0)
})
test('Uses Vilnius calendar dates and accent-insensitive bilingual lookup',()=>{
 assert.equal(dayOf(Date.parse('2026-12-01T23:50Z')),'2026-12-02')
 assert.equal(addDays('2026-03-29',1),'2026-03-30')
 for(const term of ['asies','315','ašies','axle'])assert.equal(lookup(e.rows,term,0,[])[0].id,315)
 assert.equal(lookup(e.rows,'',0,[]).length,296)
 assert.equal(lookup(e.rows,'',-2,[]).length,11)
 assert.equal(lookup(e.rows,'',-1,[315,559]).length,1)
})

test('The review schedule covers all 296 numbers, while the initial 8 stay comparable',()=>{
 let s=emptyStudy('a'),index=0
 const active=e.rows.filter(row=>row.status==='active').map(r=>r.id)
 const finish=(at)=>{
  s=begin(s,{kind:'today'},at+index)
  assert.ok(s.session.jobs.length<=8)
  const mode=s.session.mode
  while(!s.session.completed)s=answer(s,true,at+index++)
  return mode
 }
 for(let i=0;i<Math.ceil(active.length/8);i++)assert.equal(finish(now),'baseline')
 const initial=summarize(s,e,d)
 assert.equal(initial.baseline.length,8)
 assert.equal(initial.reached,296)
 assert.equal(initial.later.length,296)
 assert.equal(initial.paired.length,0)
 const week=now+7*86400000
 for(let i=0;i<Math.ceil(active.length/8);i++)assert.equal(finish(week),'week')
 const report=summarize(s,e,dayOf(week))
 assert.equal(report.weekly.length,8)
 assert.equal(report.paired.length,296)
 assert.equal(report.due.length,0)
 for(const g of report.paired){
  assert.ok(active.includes(g.id))
  assert.notEqual(g.initial.question,g.week.question)
  assert.ok(g.initial.question.endsWith('-a'))
  assert.ok(g.week.question.endsWith('-b'))
 }
})
test('Two independently recorded checks for one phase remain in history but cannot make a pair',()=>{
 let s=begin(emptyStudy('b'),{kind:'today'})
 for(let i=0;i<8;i++)s=answer(s,true,now+i)
 s=begin(s,{kind:'today'},now+7*86400000)
 for(let i=0;i<8;i++)s=answer(s,true,now+7*86400000+i)
 s.attempts.push({...s.attempts[0],id:crypto.randomUUID(),session:crypto.randomUUID(),at:now+50})
 const report=summarize(s,e,'2026-12-08')
 assert.equal(report.conflicts.length,1)
 assert.equal(report.paired.length,7)
 assert.equal(report.events.length,17)
 assert.equal(report.weekly.length,7)
})
test('A group session chooses only that group and never presents the worked example or a test item',()=>{
 for(let group=1;group<=8;group++){
   const ids=lookup(e.rows,'',group,[]).map(r=>r.id)
   const s=begin(emptyStudy('a'),{kind:'all',ids})
   assert.equal(s.session.jobs.length,Math.min(ids.length,8))
   assert.ok(s.session.jobs.every(job=>ids.includes(e.questions[job.question].sign)&&/-p[123]$/.test(job.question)))
 }
})

test('The action and its reason must both be correct. Deferring the retry keeps the error.',()=>{
 let s=begin(emptyStudy('a'),{kind:'single',id:315})
 s=advance(e,answer(s,false))
 s=begin(s,{kind:'mistakes'})
 const q=e.questions[s.session.jobs[0].question]
 assert.equal(q.id,'315-p2')
 s=reply(e,s,'en',q.reasonChoice,900,now+1)
 const last=s.attempts.at(-1)
 assert.equal(last.unsafe,false)
 assert.equal(last.correct,false)
 assert.equal(correctionQueue(s).length,1)
 const deferred=advance(e,s,true)
 assert.equal(deferred.session.completed,true)
 assert.equal(summarize(deferred,e,d).errors.length,1)
 const practised=advance(e,s)
 assert.equal(practised.session.jobs.at(-1).question,'315-p3')
 assert.equal(practised.session.jobs.at(-1).phase,'correction')
})

test('A previous exercise draft keeps its exact answers and does not change legal editions',()=>{
 let s=begin(emptyStudy('a'),{kind:'single',id:315})
 s=advance(e,answer(s,false))
 s=begin(s,{kind:'mistakes'})
 s=answer(s,true,now+1)
 for(const a of s.attempts)a.version=e.previous.version
 const q=questionAt([e],s.attempts.at(-1))
 assert.equal(q.answers.length,2)
 assert.equal(e.questions['315-p2'].answers.length,3)
 assert.equal(summarize(s,e,d).events.length,1)
 assert.equal(s.attempts.length,2)
 const next=JSON.parse(readFileSync(new URL('../catalog/edition-2027.json',import.meta.url),'utf8'))
 const split=Date.parse('2026-12-31T22:00:00Z')
 assert.equal(selectEdition([e,next],split-1),e)
 assert.equal(selectEdition([e,next],split),next)
 assert.equal(covers(e,dayOf(split)),false)
 assert.equal(summarize(s,next,dayOf(split)).events.length,0)
 assert.throws(()=>selectEdition([e,e],now),/Overlapping/)
 assert.equal(next.rows.filter(r=>r.status==='active').length,300)
})
