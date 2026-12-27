import type { Lab } from './play.ts'

export const pantry:Lab={
  id:'pantry',title:'The missing potatoes',question:'How much did I actually eat?',
  variants:['Moving week','A quiet fortnight'],
  opening:()=> 'I started with an empty cupboard. Two weeks ago I bought 5 kg of potatoes for 15 zł. Today there are 2 kg left.',
  inspect:b=>'This exercise accounts for one purchase, '+(b?'no gifts and 250 g of waste.':'a 1 kg gift and 500 g of waste.')+' All other movement is assumed to be food eaten at home.',
  actions({second,has,offer}){
    const gift=second?0:1, waste=second?0.25:0.5
    const eaten=5-2-gift-waste
    offer('count','Subtract what’s left',5,'I wrote “3 kg eaten” in the margin. Then I remembered someone knocking at the kitchen door.')
    if(!has('count')) return
    offer('ask','Ask the neighbor about that visit',15,gift?'She thanked me for the kilo I gave her. I’d forgotten.':'She came to return my bowl. No potatoes left with her.')
    offer('scraps','Check the kitchen waste log',10,'I threw away '+waste*1000+' g from that bag.')
    if(has('ask')&&has('scraps')) offer('revise','Reconcile the bag',5,
      '3 kg missing − '+gift+' kg given away − '+waste+' kg discarded = '+eaten+' kg eaten. That’s '+eaten*52/2+' kg a year at this rate.',
      'I paid 15 zł for the bag. Only '+(eaten*3).toFixed(2)+' zł went into my meals. A single fortnight gives me a starting point.')
    offer('accept','Use my first figure for planning',2,'I pencilled in 78 kg for the year.',
      'I treated every missing potato as a meal. The estimate includes '+(gift+waste)+' kg per fortnight that I didn’t eat.')
  }
}

export const harvest:Lab={
  id:'harvest',title:'Four crates in the shed',question:'What will still be mine to eat in spring?',
  variants:['Cool shed','Warm shed'],
  opening:()=> 'Forty kilos harvested. I use 4 kg a month. Ten months, I thought. Then I found a soft potato.',
  inspect:b=>'One storage interval removes '+(b?30:10)+'% of the original crop. Sorting halves that loss. Seed is reserved after losses. All rates are fictional.',
  actions({second,has,offer}){
    offer('sort','Sort and check the crates',50,'I separated the damaged ones. I’ll need to come back and look again.')
    offer('seed','Mark 6 kg for next season',15,'I marked a box for planting stock. I can’t count it toward dinner too.')
    const loss=(second?12:4)/(has('sort')?2:1)
    const usable=40-loss-(has('seed')?6:0)
    offer('winter','Open the crates after storage',10,'I lost '+loss+' kg. That leaves '+usable+' kg for the kitchen.',
      'At 4 kg a month, that covers '+usable/4+' months. '+(has('seed')?'I kept my seed reserve.':'I still need planting stock.'))
  }
}

export const potatoes:Lab={
  id:'plot',title:'A first potato bed',question:'How much ground can I keep up with?',
  variants:['Three hours a week','One hour a week'],
  opening:b=>'I have '+(b?'one hour':'three hours')+' free each week for the garden. My sketch has six beds. The spade is still in the shed.',
  inspect:()=> 'Each bed needs 40 minutes a week in this model. A tended bed yields 8 kg and an untended one 2 kg. A borrowed layer of mulch saves 10 minutes per bed. These are practice figures.',
  actions({has,second,offer}){
    const time=second?60:180
    offer('measure','Time a practice row',20,'Half a bed took 20 minutes. Six beds would take four hours each week.')
    if(has('measure')) offer('mulch','Ask for spare mulch',35,'My neighbor had enough for all six beds. My next half-row took 15 minutes.')
    for(const n of [1,3,6]){
      const kept=Math.min(n,Math.floor(time/(has('mulch')?30:40)))
      offer('plant'+n,'Commit to '+n+(n===1?' bed':' beds')+' and follow it to harvest',n*45,
        'At harvest I weighed '+(kept*8+(n-kept)*2)+' kg. I kept up with '+kept+' of '+n+' beds.',
        'Weekly upkeep needed '+n*(has('mulch')?30:40)+' minutes. I had '+time+'. '+(kept<n?'A smaller trial would have left fewer beds neglected.':'I could keep that promise to myself.'))
    }
  }
}
