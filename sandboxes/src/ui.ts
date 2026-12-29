import {start,choose,available,type Action,type Diary} from './diary.ts'

const labels:Record<Action,string>={
  receipt:'Read the grocery receipt', cupboard:'Weigh what’s left in the cupboard',
  estimate:'Work out how much I used', trial:'Try one small plot',
  log:'Measure another fortnight before deciding', film:'Take a break with a film',
  sleep:'Leave the rest of today free and sleep on it'
}
const key='on-the-land-opening-v1'
const status=document.querySelector('#status')!
function load():Diary {
  try {return JSON.parse(localStorage.getItem(key)??'null')??start()}
  catch {return start()}
}
function render(state:Diary){
  try {
    localStorage.setItem(key,JSON.stringify(state))
    status.textContent='Saved in this browser'
  } catch {status.textContent='Saving unavailable'}
  const page=document.querySelector('main')!
  const choices=document.querySelector('section')!
  page.replaceChildren()
  choices.replaceChildren()
  let lastDay=0
  for(const entry of state.entries){
    if(entry.day!==lastDay){
      const heading=document.createElement('h1')
      heading.textContent='April '+(16+entry.day)
      page.append(heading)
      lastDay=entry.day
    }
    const paragraph=document.createElement('p')
    const time=document.createElement('time')
    time.textContent=new Date(entry.minutes*60000).toISOString().slice(11,16)
    paragraph.append(time,entry.text)
    page.append(paragraph)
  }
  const actions=available(state)
  const question=document.createElement('h2')
  question.textContent=actions.length?'What next?':'End of the opening exercise'
  choices.append(question)
  for(const action of actions){
    const button=document.createElement('button')
    button.textContent=labels[action]
    button.onclick=()=>{
      render(choose(state,action))
      page.lastElementChild?.scrollIntoView({block:'nearest'})
    }
    choices.append(button)
  }
}
document.querySelector<HTMLButtonElement>('#restart')!.onclick=()=>{
  if(confirm('Replace this diary with a fresh one?')) render(start())
}
render(load())
