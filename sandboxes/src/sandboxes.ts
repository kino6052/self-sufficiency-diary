import { groups, labs } from './labs/catalog.ts'
import { play, type Lab } from './labs/play.ts'

const main=document.querySelector('main')!
const status=document.querySelector('#status')!
const memory=new Map<string,string[]>()

function add<K extends keyof HTMLElementTagNameMap>(parent:Element,tag:K,text=''){
  const element=document.createElement(tag)
  element.textContent=text
  parent.append(element)
  return element
}
function key(lab:Lab,v:number){return 'field-notes-v1/'+lab.id+'/'+v}
function saved(lab:Lab,v:number):string[]{
  const id=key(lab,v)
  const cached=memory.get(id)
  if(cached) return cached
  try {
    const path=JSON.parse(localStorage.getItem(id)??'[]')
    if(Array.isArray(path)){
      play(lab,v,path)
      return path
    }
  } catch {status.textContent='Save unavailable'}
  return []
}
function catalog(){
  main.append(document.querySelector<HTMLTemplateElement>('#drawing')!.content.cloneNode(true))
  add(main,'h1','Field notes')
  add(main,'p','Twelve small experiments. Try a decision, live with it, then change the starting conditions. Each version keeps its own page.')
  for(const group of groups){
    add(main,'h2',group.title)
    for(const lab of group.labs){
      const row=add(main,'a')
      row.className='row'
      row.href='#'+lab.id
      const title=add(row,'span')
      add(title,'strong',lab.title)
      add(title,'small',lab.question)
      const count=[0,1].filter(v=>play(lab,v,saved(lab,v)).result).length
      add(row,'span',count?count+'/2':'→')
    }
  }
}
function exercise(lab:Lab,v:number){
  const path=saved(lab,v)
  const state=play(lab,v,path)
  function record(next:string[]){
    const id=key(lab,v)
    memory.set(id,next)
    try {
      localStorage.setItem(id,JSON.stringify(next))
      status.textContent='Saved locally'
    }catch{status.textContent='This session only'}
    render()
    if(next.length) document.querySelector('article p:last-child')?.scrollIntoView({block:'nearest'})
    else scrollTo(0,0)
  }
  const nav=add(main,'nav')
  const select=add(nav,'select')
  select.setAttribute('aria-label','Starting conditions')
  for(const name of lab.variants) add(select,'option',name)
  select.selectedIndex=v
  select.onchange=()=>location.hash=lab.id+'/'+select.selectedIndex
  add(nav,'button','Start over').onclick=()=>{
    if(!path.length||confirm('Clear just this version of the experiment?')) record([])
  }
  add(main,'h1',lab.title)
  add(main,'small',lab.question)
  const notes=add(main,'article')
  for(const entry of state.entries){
    add(notes,'h2',entry.minutes?'After '+entry.minutes+' min of activity':'Starting note')
    add(notes,'p',entry.text)
  }
  const choices=add(main,'section')
  if(state.result){
    const reflection=add(choices,'aside')
    add(reflection,'h2','Looking back')
    add(reflection,'p',state.result)
    add(choices,'button','Open the other version · '+lab.variants[1-v]).onclick=()=>location.hash=lab.id+'/'+(1-v)
    add(choices,'a','All experiments').href='#'
  }else{
    add(choices,'h2','What next?'+(lab.budget?' · '+(lab.budget-state.elapsed)+' min left':''))
    for(const option of state.choices){
      const button=add(choices,'button',option.label)
      add(button,'small',option.minutes?option.minutes+'m':'Finish')
      button.onclick=()=>record([...path,option.id])
    }
  }
  const info=add(main,'details')
  add(info,'summary','Inspect assumptions · contains spoilers')
  add(info,'p',lab.inspect(v===1))
}
function render(){
  main.replaceChildren()
  const [id,v]=location.hash.slice(1).split('/')
  const lab=labs.find(l=>l.id===id)
  if(lab) exercise(lab,v==='1'?1:0)
  else catalog()
}
window.onhashchange=()=>{render();scrollTo(0,0)}
render()
