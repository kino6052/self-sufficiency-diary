import type { Lab } from './play.ts'

export const barrel:Lab={
  id:'barrel',title:'Four mornings at the barrel',question:'Will the barrel last until Friday?',
  variants:['Monday shower','Tuesday shower'],
  opening:()=> 'Sunday night. There’s 16 L in the 20 L barrel. For the next four mornings I’d like 5 L for the seedlings and 3 L for the older pots. The forecast promises one shower.',
  inspect:second=>'A shower adds 12 L before watering on '+(second?'Tuesday':'Monday')+'. The spare bucket adds 8 L of overflow capacity. No evaporation or plant response is modeled. All volumes are practice figures.',
  actions({second,has,offer}){
    const days=['Monday','Tuesday','Wednesday','Thursday']
    const capacity=has('bucket')?28:20
    let stock=16, short=0, overflow=0, missed=0
    for(let day=1;day<=4;day++){
      const rain=day===(second?2:1)?12:0
      overflow+=Math.max(0,stock+rain-capacity)
      stock=Math.min(capacity,stock+rain)
      const demand=has('full'+day)?8:has('young'+day)?5:0
      if(demand){
        const used=Math.min(stock,demand)
        short+=8-used
        missed+=Math.max(0,5-used)
        stock-=used
        continue
      }
      if(day===1) offer('bucket','Set out a spare bucket for overflow',12,'I ran the overflow into an empty 8 L bucket before bed.')
      for(const [id,litres,label] of [['full',8,'Water both groups'],['young',5,'Prioritize seedlings only']] as const){
        const used=Math.min(stock,litres)
        offer(id+day,days[day-1]+' · '+label,5,
          days[day-1]+(rain?' brought 12 L of rain.':' stayed dry.')+' I drew '+used+' L. '+(stock-used)+' L left.',
          day===4?'I finished '+(short+8-used)+' L short of the full plan. Seedlings missed '+(missed+Math.max(0,5-used))+' L. I lost '+overflow+' L to overflow.':undefined)
      }
      return
    }
  }
}
