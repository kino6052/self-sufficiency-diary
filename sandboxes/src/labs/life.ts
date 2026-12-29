import type { Lab } from './play.ts'

export const afternoon:Lab={
  id:'afternoon',title:'Before the rain',question:'What deserves my last two hours?',
  variants:['A good night’s sleep','A restless night'],budget:120,
  opening:b=>'Two hours until rain. '+(b?'I was awake until four.':'I woke before the alarm.')+' I keep switching between a garden forum and my sketchbook.',
  inspect:b=>'The afternoon has 120 minutes. '+(b?'Fatigue adds 30 minutes to digging. A break removes that penalty.':'Digging takes 90 minutes.')+' Only the tools are exposed to rain.',
  actions({second,has,offer,left}){
    const tired=second&&!has('rest')
    const finish=(minutes:number)=> (has('cover')?'The tools stayed dry. ':'The rain caught my tools outside. ')+(left-minutes)+' minutes remained unplanned.'
    offer('read','Read another garden thread',45,'Three more ways to build a bed. Now I have six tabs open.')
    offer('walk','Walk the property',10,'My tools are still outside. Nothing planted yet, so the beds can wait.')
    if(has('walk')) offer('cover','Put the tools away',10,'The spade and fork are back in the shed. I can hear thunder.')
    offer('rest','Have tea and read a novel',25,'I finished a chapter and stopped clenching my jaw.')
    const minutes=tired?120:90
    offer('beds','Dig the first bed',minutes,'One bed ready. I came in with mud right up to my knees.',finish(minutes))
    offer('stop','Leave the rest of the afternoon free',0,'I closed the laptop. I’m done for today.',finish(0))
  }
}

export const exchange:Lab={
  id:'exchange',title:'A drill for one day',question:'Should I own, borrow or hire?',
  variants:['A free Saturday','A paid Saturday'],
  opening:b=>'I need a drill for one job. Renting costs 45 zł. Buying costs 180 zł.'+(b?' I also have paid work waiting at 40 zł an hour.':' I have no paid work lined up.'),
  inspect:b=>'Time displaces '+(b?'40':'0')+' zł per hour in this scenario. Count only today’s access cost. Tool life and the value of friendship remain open.',
  actions({second,has,offer}){
    offer('ask','Call Ania',5,'I can use hers if I help her set up a new phone. She thinks it’ll take two hours. I’d enjoy seeing her.')
    function deal(id:string,label:string,minutes:number,cash:number,text:string){
      const missed=second?(minutes+(has('ask')?5:0))*40/60:0
      offer(id,label,minutes,text,cash+' zł spent. '+missed.toFixed(2)+' zł of paid time displaced. What would another visit or a second job change?')
    }
    if(has('ask')) deal('borrow','Trade help with the phone for a loan',120,0,'We got the phone working. She showed me where she keeps the bits.')
    deal('rent','Rent for the day',30,45,'I have to get it back before the shop closes.')
    deal('buy','Buy my own',30,180,'It’s mine. I wonder when I’ll use it again.')
  }
}

export const income:Lab={
  id:'income',title:'The last invoice',question:'How many months can I buy myself?',
  variants:['Steady bills','Winter bills'],
  opening:b=>'I have 3,000 zł left. My recurring expenses are '+(b?900:600)+' zł a month. I could take some remote work.',
  inspect:()=> 'Three months at fixed costs. Paid work brings in 300 zł net per month. A repair due this quarter costs 500 zł. Other emergencies are excluded.',
  actions({second,has,offer}){
    offer('calendar','Look ahead in the calendar',15,'I forgot the repair appointment. The quote is 500 zł, due in month three.')
    offer('work','Accept six hours of work each month',20,'The client confirmed 300 zł a month after expenses. That’s 18 hours promised this quarter.')
    const balance=3000-3*(second?900:600)-500+(has('work')?900:0)
    offer('close','Follow the plan for three months',5,'After bills and the repair, my balance is '+balance+' zł.',
      (has('calendar')?'I saw the repair coming. ':'I had overlooked the 500 zł repair. ')+(balance<0?'I need to cover a shortfall.':'I can reconsider the work next quarter.'))
  }
}

export const sensors:Lab={
  id:'sensor',title:'A very confident sensor',question:'What does the automatic valve know?',
  variants:['North bed','South bed'],
  opening:()=> 'The irrigation display reads “dry” again. I could let the valve open automatically and go back to my book.',
  inspect:b=>'The probe reads one point. '+(b?'The main bed is wet but the probe is under a dry overhang.':'The probe is representative of a dry bed.')+' One cycle dispenses 20 L.',
  actions({second,has,offer}){
    offer('map','Compare the probe site with the middle of the bed',12,second?'The probe sits under the eaves. The middle of the bed is still damp.':'Both spots are dry.')
    if(has('map')) offer('move','Move the probe and take another reading',10,second?'The display changed to “wet”.':'Still dry.')
    const runs=!(second&&has('move'))
    offer('auto','Let the controller decide',1,runs?'I heard the valve open. The meter advanced 20 L.':'The valve stayed shut.',
      runs&&second?'The sensor accurately measured the wrong patch. I used 20 L on a damp bed.':'The valve matched the bed this time. One reading still covers only one spot.')
    offer('pause','Skip this cycle',1,'The meter didn’t move.',second?'The bed was damp already.':'I left a dry bed waiting.')
  }
}
