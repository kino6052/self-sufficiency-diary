export type Action = 'receipt'|'cupboard'|'estimate'|'trial'|'log'|'film'|'sleep'
type Entry = {day:number, minutes:number, text:string}
export type Diary = {
  day:number, minutes:number, entries:Entry[], done:Action[]
}

export function start(): Diary {
  const day=1, minutes=540
  return {day,minutes,done:[],entries:[{day,minutes,text:
    'The kettle works. So does the well. I spent breakfast sketching six vegetable beds on the back of a receipt. Six? I have no idea how much I eat.'}]}
}

export function available({done,day}: Diary): Action[] {
  const has=(action:Action)=>done.includes(action)
  if(has('log')||has('trial')) return []
  const options:Action[]=[]
  if(!has('receipt')) options.push('receipt')
  if(!has('cupboard')) options.push('cupboard')
  if(has('estimate')) options.push('trial','log')
  else if(has('receipt')&&has('cupboard')) options.push('estimate')
  if(!has('film')) options.push('film')
  if(day===1) options.push('sleep')
  return options
}

export function choose(state:Diary, action:Action):Diary {
  if(!available(state).includes(action)) throw new Error('Unavailable choice')
  const [duration,text]=describe(action,state)
  const day=state.day+Number(action==='sleep')
  const minutes=action==='sleep'?540:state.minutes+duration
  return {day,minutes,done:[...state.done,action],
    entries:[...state.entries,{day,minutes,text}]}
}

function describe(action:Action,state:Diary):[number,string] {
  const bought=5, remaining=2, weeks=2
  switch(action){
    case 'receipt': return [20,`Two weeks ago I bought ${bought} kg of potatoes. That was the day I moved in. The cupboard was empty. No other potato purchases since.`]
    case 'cupboard': return [15,`I borrowed the kitchen scales from the windowsill. ${remaining} kg of potatoes left. I haven’t thrown any out or given any away.`]
    case 'estimate': {
      const weekly=(bought-remaining)/weeks
      return [25,`I used ${bought-remaining} kg over two weeks. That’s ${weekly} kg a week, or ${weekly*52} kg over 52 weeks if I keep eating like this. But I’ve had mashed potatoes four nights running. Is this a normal fortnight?`]
    }
    case 'trial': return [10,'I crossed out five beds. One small plot, weighed at harvest. I can keep buying potatoes while I learn.']
    case 'log': return [10,'The beds can wait. I put a pencil by the scales. For the next fortnight I’ll record what goes into the pot and what goes to waste.']
    case 'film': return [110,'I shut the notebook and watched a film. For nearly two hours I forgot about the garden. I needed that.']
    case 'sleep': return [0,state.done.includes('estimate')?'Slept on it. How much am I willing to risk on two weeks of numbers?':'A fresh page. I’ll start with what I can actually check in this kitchen.']
  }
}
