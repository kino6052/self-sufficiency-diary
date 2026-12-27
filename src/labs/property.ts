import type { Lab } from './play.ts'

export const pot:Lab={
  id:'pot',title:'The drooping seedling',question:'Does a wilted plant need water?',
  variants:['Kitchen window','Spare room'],
  opening:()=> 'Yesterday the leaves were upright. Now the stem bends over the rim. I’ve already filled the watering can.',
  inspect:b=>'The root zone starts '+(b?'saturated.':'dry.')+' Only moisture is modeled. The next morning compresses overnight changes.',
  actions({second,has,offer}){
    const wet=has('water')?true:has('drain')?false:second
    const recovered=second?has('drain')&&!has('water'):has('water')
    if(!has('water')&&!has('drain')){
      offer('water','Water the seedling',3,second?'The saucer filled almost immediately.':'The pot feels heavier in my hand.')
      offer('lift','Lift the pot and check below the surface',4,second?'Heavy. The nursery pot is sitting in a pool inside the outer pot.':'It weighs almost nothing. The soil is dry a finger’s depth down.')
      if(has('lift')&&second) offer('drain','Empty the outer pot and let the inner one drain',6,'I set the inner pot on a rack. Water kept dripping for a while.')
    }
    offer('wait','Check again tomorrow morning',2,recovered?'The stem is upright this morning.':wet?'Still limp. Water stands around the base.':'Another leaf curled overnight. The soil is powdery.',
      recovered?(second?'Removing standing water changed the outcome.':'The dry root ball responded to watering.'):
      second?'I started with saturated roots. The wilt alone told me very little.':'I left a dry root ball dry overnight.')
  }
}

export const well:Lab={
  id:'well',title:'Silence at the tap',question:'Will the well work during an outage?',
  variants:['Short interruption','Overnight outage'],
  opening:b=>'The lights went out. The tap still runs. I have '+(b?'12':'3')+' hours until the estimated repair and a list of chores.',
  inspect:()=> 'A grid pump supplies a finite pressure reserve of 8 L. Planned chores use 2 L per hour. Water quality and essential household needs are outside this exercise.',
  actions({has,second,offer}){
    const hours=second?12:3
    offer('trace','Read the pump paperwork',8,'The pump runs on mains power. The pressure tank explains why the tap still works.')
    if(has('trace')) offer('check','Look up the usable pressure reserve',8,'At this starting pressure we can draw about 8 L before the pump needs to run.')
    offer('defer','Postpone the chores',2,'The floors can wait. I left the tap closed.','I still have the 8 L pressure reserve when power returns. The chores are waiting too.')
    offer('carry','Continue as planned',15,'I planned on '+hours*2+' L for chores. '+(hours>4?'After four hours the flow stopped.':'The lights came back before the flow stopped.'),
      'The tank supplied '+Math.min(8,hours*2)+' L. The remaining chore demand was '+Math.max(0,hours*2-8)+' L. A working tap hid the power dependency.')
  }
}

export const repair:Lab={
  id:'repair',title:'A sticking gate',question:'Which part is actually moving?',
  variants:['Orchard gate','Garden gate'],
  opening:()=> 'The latch misses the catch again. I’ve been lifting the whole gate with my knee.',
  inspect:b=>'One cause is modeled at a time. '+(b?'The post moves in the ground.':'The hinges are loose on a stable post.'),
  actions({has,second,offer}){
    offer('look','Watch the gap while a friend moves the gate',12,second?'The post tilts with the gate. The hinges stay flush.':'The post stays still. The hinge plate lifts away from it.')
    offer('latch','Move the catch to meet the latch',25,'It shut once. A week later the latch missed again.','I compensated for a moving support. The source of movement remained.')
    offer('hinge','Reseat the loose hinge hardware',30,second?'The hinge was already snug. It still drags.':'It swings clear. A week later it still closes.',
      second?'The post itself was shifting.':'The hinge was moving against a stable post. I kept the original latch.')
    if(has('look')&&second) offer('post','Arrange help to reset the post',90,'With the post stable the original catch lines up.','Watching two parts move together located the problem below the hinge.')
  }
}

export const shelf:Lab={
  id:'shelf',title:'The last good board',question:'Can I cut three shelves from this?',
  variants:['One long board','A longer offcut'],
  opening:b=>'I need three 400 mm shelves. I have a '+(b?1210:1200)+' mm board and a pencil.',
  inspect:()=> 'Each separating cut removes 3 mm. Ends are square. No allowance for finishing or mounting is modeled.',
  actions({has,second,offer}){
    const length=second?1210:1200
    offer('test','Measure a cut on a scrap',12,'The two pieces together are 3 mm shorter than the scrap. That missing strip has a name. Kerf.')
    if(has('test')) offer('fit','Check how short a shelf can be',6,'The jars fit on 398 mm. I can give up two millimetres on each shelf.')
    for(const width of has('fit')?[400,398]:[400]){
      const last=length-2*(width+3)
      offer('cut'+width,'Cut for '+width+' mm shelves',30,'After two cuts the last piece measured '+last+' mm.',
        last>=width?'All three fit. The first two cuts consumed 6 mm of wood.':'The last piece is '+(width-last)+' mm short. I budgeted length for shelves and lost wood to the blade.')
    }
  }
}
