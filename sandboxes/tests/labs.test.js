import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../src/labs/catalog.ts'
import { play } from '../src/labs/play.ts'

const run=(id,path=[],variant=0)=>play(labs.find(l=>l.id===id),variant,path)

test('a remembered gift revises the estimate without rewriting the first entry',()=>{
  const first=run('pantry',['count'])
  const revised=run('pantry',['count','ask','scraps','revise'])
  assert.deepEqual(revised.entries.slice(0,2),first.entries)
  assert.match(revised.entries.at(-1).text,/1.5 kg/)
  assert.throws(()=>run('pantry',['revise']))
})
test('watering changes after investigation and the same treatment can backfire',()=>{
  assert.ok(!run('pot').choices.some(c=>c.id==='drain'))
  assert.ok(run('pot',['lift'],1).choices.some(c=>c.id==='drain'))
  assert.notEqual(run('pot',['water','wait']).result,run('pot',['water','wait'],1).result)
})
test('a scarce afternoon excludes projects that no longer fit',()=>{
  assert.ok(run('afternoon').choices.some(c=>c.id==='beds'))
  assert.ok(!run('afternoon',['read']).choices.some(c=>c.id==='beds'))
})

test('each variation can be played independently to multiple endings',()=>{
  assert.equal(new Set(labs.map(l=>l.id)).size,labs.length)
  for(const lab of labs) for(const v of [0,1]){
    const endings=new Set()
    function visit(path){
      const state=play(lab,v,path)
      assert.ok(path.length<10,lab.id)
      if(!state.choices.length){
        assert.ok(state.result,lab.id+' dead end '+path)
        endings.add(state.entries.at(-1).text)
      }
      for(const c of state.choices) visit([...path,c.id])
    }
    visit([])
    assert.ok(endings.size>=2,lab.id)
  }
})

test('rain timing matters even with the same total rainfall',()=>{
  const path=[1,2,3,4].map(d=>'full'+d)
  assert.match(run('barrel',path).result,/12 L short/)
  assert.match(run('barrel',path,1).result,/4 L short/)
})
