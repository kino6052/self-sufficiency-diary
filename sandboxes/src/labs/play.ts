type Choice = {id:string, label:string, minutes:number, text:string, result?:string}
type Context = {
  second:boolean
  has:(id:string)=>boolean
  left:number
  offer:(id:string,label:string,minutes:number,text:string,result?:string)=>void
}
export type Lab = {
  id:string
  title:string
  question:string
  variants:[string,string]
  opening:(second:boolean)=>string
  inspect:(second:boolean)=>string
  budget?:number
  actions:(context:Context)=>void
}

// Replaying a short list of decisions keeps saves independent of the browser.
export function play(lab:Lab,variant:number,path:readonly string[]=[]){
  if(variant!==0 && variant!==1) throw Error('Unknown starting conditions')
  const second=variant===1
  const entries=[{minutes:0,text:lab.opening(second)}]
  const done=new Set<string>()
  let elapsed=0
  let result:string|undefined
  function options(){
    const choices:Choice[]=[]
    const left=(lab.budget??Infinity)-elapsed
    if(!result) lab.actions({
      second,left,has:id=>done.has(id),
      offer(id,label,minutes,text,result){
        if(!done.has(id)&&minutes<=left) choices.push({id,label,minutes,text,result})
      }
    })
    return choices
  }
  for(const id of path){
    const choice=options().find(option=>option.id===id)
    if(!choice) throw Error('Unavailable decision: '+id)
    done.add(id)
    elapsed+=choice.minutes
    entries.push({minutes:elapsed,text:choice.text})
    result=choice.result
  }
  return {entries,elapsed,result,choices:options().map(({id,label,minutes})=>({id,label,minutes}))}
}
