export const lineup = [
  {
    id:'smasher', title:'SMASHER', type:'Step crash', color:'#ceb4ff',
    intro:'Break another disc or stop at the current multiplier.',
    story:'A chrome ball hangs above a stack of glass discs. Each successful smash takes it down one level. At the next tier, the multiplier starts climbing in larger steps.',
    steps:['Choose low, medium or high risk before the round.', 'Smash through the stack one disc at a time.', 'Cash out between hits. A failed smash ends the round.'],
    specs:[['Risk settings','Low, medium, high'],['Progression','Tiered multipliers']]
  },
  {
    id:'pump', title:'PUMP', type:'Multiplayer crash', color:'#6bffbf',
    intro:'Two sides of a moving market, one shared round.',
    story:'The market is the playing field. Choose a direction before the chart starts moving, then watch the multiplier change in real time. Two independent bet panels let you set different exit points.',
    steps:['Pick a market direction before the round begins.', 'Follow the chart as the round unfolds.', 'Cash out before the crash. The current demo supports one direction per round.'],
    specs:[['Bet panels','Two'],['Cash-out','Manual or automatic']]
  },
  {
    id:'drive', title:'DRIVE', type:'Speedometer game', color:'#ffab72',
    intro:'Follow the needle as it moves between Drive and Reverse.',
    story:'The dial splits the action into two directions. Watch the needle travel across the marked values. A multiplier becomes available only when the needle reaches it.',
    steps:['Select Drive, Reverse or both before the round.', 'Wait for the needle to touch a marked multiplier.', 'Cash out at an available value before the crash.'],
    specs:[['Directions','Drive and Reverse'],['Display','Dual-sided dial']]
  }
]
