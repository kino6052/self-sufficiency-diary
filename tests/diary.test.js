import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start, available, choose} from '../src/diary.ts'

test('a receipt alone cannot establish consumption',()=>{
  const morning=start()
  const receipt=choose(morning,'receipt')
  assert.equal(morning.minutes,540)
  assert.equal(receipt.minutes,560)
  assert.ok(!available(receipt).includes('estimate'))
  assert.throws(()=>choose(receipt,'estimate'))
  const checked=choose(receipt,'cupboard')
  assert.ok(available(checked).includes('estimate'))
  assert.match(choose(checked,'estimate').entries.at(-1).text,/78 kg/)
})
test('rest carries the investigation into tomorrow with history intact',()=>{
  const evening=['cupboard','film'].reduce(choose,start())
  const tomorrow=choose(evening,'sleep')
  assert.equal(tomorrow.day,2)
  assert.ok(available(tomorrow).includes('receipt'))
  assert.deepEqual(tomorrow.entries.slice(0,evening.entries.length),evening.entries)
  assert.deepEqual(tomorrow,choose(JSON.parse(JSON.stringify(evening)),'sleep'))
})

test('every path reaches a deliberate stopping point and preserves the diary',()=>{
  const endings=new Set()
  function investigate(state){
    const choices=available(state)
    if(!choices.length) endings.add(state.done.at(-1))
    for(const action of choices){
      assert.ok(!state.done.includes(action))
      const next=choose(state,action)
      assert.ok(next.day>state.day || next.minutes>state.minutes)
      assert.deepEqual(next.entries.slice(0,-1),state.entries)
      investigate(next)
    }
  }
  investigate(start())
  assert.deepEqual(endings,new Set(['log','trial']))
})
