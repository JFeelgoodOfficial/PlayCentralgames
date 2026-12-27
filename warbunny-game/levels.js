// Every level is data. To add one: copy a block, change the numbers, add its id to FLOW.
// x runs left to right in world units. Joey walks 185 units a second and is about 190 tall.
//   zones   [from, to, 'cyp' | 'hedge' | 'arch']  black shapes he can hide against
//   guards  [patrol from, patrol to, start x]
//   lamps   index of an 'arch' zone that is lit. A lit doorway hides nobody until its lamp is shot out
//   fences  x of a low fence. He has to jump it
//   tips    [from x, text]
//   checks  x of each checkpoint, first one is the start
//   unlock  the x at which a button first appears (0 = from the start, leave out = never)
//   boar    true once the boar can be called. wall: x of a wall only the boar can break
//   lady    x of Wrena's lit wall. window: x of the house with Diane at the window
//   walls   x of each brick wall. Only the boar can break one. (wall: a single one)
//   bars    x of each locked gate. It opens with a key
//   keys    [x, y] of a key hanging out of reach. Only the crow can fetch one
//   keyGuard  index of the guard who carries a key on his belt
//   need    the animal this level cannot be finished without
//   crow    {bars, keys} used in place of walls when the player brings the crow
//   goal    {x, kind: 'gate' | 'wheat' | 'cage' | 'tower' | 'kennel'}
window.LEVELS = {
  field: {
    name: 'The White Field',
    end: 4420,
    goal: { x: 4230, kind: 'gate' },
    zones: [
      [420, 570, 'cyp'],
      [730, 860, 'hedge'],
      [1010, 1140, 'cyp'],
      [1330, 1460, 'hedge'],
      [1640, 1770, 'arch'],
      [1980, 2110, 'cyp'],
      [2380, 2510, 'hedge'],
      [2700, 2830, 'arch'],
      [3060, 3190, 'cyp'],
      [3420, 3550, 'hedge'],
      [3790, 3910, 'arch'],
    ],
    guards: [
      [880, 1220, 1200],
      [1560, 1920, 1900],
      [2260, 2640, 2600],
      [2960, 3340, 3300],
      [3580, 3960, 3940],
    ],
    fences: [1540, 2190, 2890],
    checks: [90, 1400, 2150, 3000],
    unlock: { jump: 1380, shoot: 2720 },
    tips: [
      [0, 'Walk to the black trees and stop.'],
      [420, 'In the black, standing still, you are only a mask.'],
      [640, 'White is danger. Wait until he turns his back, then cross.'],
      [1140, ''],
      [1360, 'A fence. Jump it.'],
      [1620, 'If his eye fills black, he has seen you. Jump when he fires.'],
      [2150, 'Land on a guard and he goes down without a sound.'],
      [2720, 'Your pistol: four bullets. Every shot lights you up.'],
      [3200, ''],
      [3900, 'The kitchen gate. You used to live here.'],
    ],
  },
  yard: {
    name: 'The Kitchen Yard',
    end: 5400,
    goal: { x: 5000, kind: 'cage' },
    zones: [
      [380, 510, 'hedge'],
      [700, 820, 'arch'],
      [980, 1110, 'cyp'],
      [1310, 1430, 'arch'],
      [1650, 1780, 'hedge'],
      [2020, 2140, 'arch'],
      [2330, 2430, 'cyp'],
      [2760, 2890, 'hedge'],
      [3080, 3200, 'arch'],
      [3430, 3560, 'cyp'],
      [3820, 3940, 'arch'],
      [4220, 4350, 'hedge'],
      [4500, 4620, 'cyp'],
    ],
    lamps: [1, 5, 10],
    guards: [
      [860, 1240, 1200],
      [1500, 1900, 1860],
      [2180, 2560, 2540],
      [2920, 3340, 3300],
      [3620, 4020, 3980],
      [4080, 4440, 4400],
    ],
    fences: [1270, 2700, 3380],
    checks: [90, 1250, 2650, 3700],
    window: 2580,
    lady: 4760,
    unlock: { jump: 0, shoot: 0 },
    tips: [
      [0, 'Home. They changed the locks and kept the fences.'],
      [520, 'A lamp in the doorway. Shoot it out and the dark comes back.'],
      [1000, ''],
      [2380, 'Someone left a light in the window. Diane.'],
      [2720, ''],
      [4560, 'Countess Wrena. Look at her shadow.'],
      [4860, 'The wheat is right there.'],
    ],
  },
  job: {
    name: 'Tonight\'s job',
    end: 3620,
    goal: { x: 3405, kind: 'wheat' },
    zones: [
      [430, 570, 'cyp'],
      [700, 820, 'hedge'],
      [950, 1070, 'arch'],
      [1190, 1320, 'cyp'],
      [1490, 1600, 'hedge'],
      [1700, 1820, 'arch'],
      [1900, 2010, 'cyp'],
      [2480, 2610, 'hedge'],
      [2750, 2880, 'cyp'],
      [2980, 3100, 'arch'],
      [3190, 3300, 'hedge'],
    ],
    guards: [
      [780, 1130, 780],
      [1530, 1950, 1800],
      [2700, 3060, 2950],
      [3130, 3330, 3300],
    ],
    checks: [90, 1250, 2540],
    wall: 2360,
    crow: { bars: [2360], keys: [[2140, -400]] },
    lady: 2150,
    boar: true,
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, ''],
      [2230, 'No way over the wall. Call your animal.'],
      [2450, 'Color ruins the dark. Wait for it to fade.'],
      [2800, ''],
    ],
  },
  // Chapter 2. Three brick walls. The last one seals the tower.
  tower: {
    name: 'The East Tower',
    end: 5000,
    goal: { x: 4800, kind: 'tower' },
    need: 'boar',
    boar: true,
    zones: [
      [380, 510, 'cyp'],
      [720, 850, 'hedge'],
      [1040, 1170, 'arch'],
      [1380, 1500, 'cyp'],
      [1820, 1950, 'hedge'],
      [2160, 2290, 'cyp'],
      [2500, 2620, 'arch'],
      [2860, 2980, 'hedge'],
      [3330, 3450, 'cyp'],
      [3680, 3800, 'hedge'],
      [4020, 4140, 'cyp'],
      [4360, 4480, 'hedge'],
    ],
    guards: [
      [560, 980, 940],
      [1990, 2420, 2380],
      [2640, 3060, 3020],
      [3860, 4300, 4260],
    ],
    walls: [1640, 3150, 4700],
    fences: [2330, 3560],
    checks: [90, 1700, 3210, 4200],
    window: 2395,
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The east garden. Nobody has walked here in years.'],
      [600, ''],
      [1420, 'A brick wall. Tap the boar and stand clear.'],
      [1700, 'His paint covers the dark. Move on before a guard turns.'],
      [2060, ''],
      [2300, 'A lamp in the window. Diane knows you are here.'],
      [2560, ''],
      [2940, 'The boar needs a rest between walls. Hide while you wait.'],
      [3260, ''],
      [4440, 'The tower. The doorway is bricked shut.'],
    ],
  },
  // Chapter 3. Two locked gates. One key hangs on a hook, the other on a guard's belt.
  kennels: {
    name: 'The Kennels',
    end: 4500,
    goal: { x: 4270, kind: 'kennel' },
    need: 'crow',
    boar: true,
    zones: [
      [400, 530, 'hedge'],
      [760, 890, 'cyp'],
      [1100, 1220, 'arch'],
      [1450, 1580, 'hedge'],
      [1860, 1980, 'cyp'],
      [2190, 2310, 'arch'],
      [2520, 2650, 'hedge'],
      [2870, 2990, 'cyp'],
      [3180, 3300, 'hedge'],
      [3620, 3740, 'cyp'],
      [3960, 4080, 'hedge'],
    ],
    lamps: [2],
    guards: [
      [600, 1020, 980],
      [2020, 2440, 2400],
      [2700, 3100, 3060],
      [3500, 3900, 3520],
    ],
    bars: [1720, 3420],
    keys: [[1330, -400]],
    keyGuard: 3,
    fences: [2480],
    checks: [90, 1780, 2560, 3470],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The kennels are at the far end. The hounds are asleep.'],
      [500, ''],
      [1040, 'A key on a high hook. Tap the crow to fetch it.'],
      [1500, 'The crow drips paint where it flies. That dark is spoiled for now.'],
      [1800, ''],
      [2900, 'The next key is on a guard\'s belt, past the gate.'],
      [3150, 'Send the crow when his back is turned. If he faces it, he will feel it.'],
      [3480, ''],
      [4100, 'The last kennel.'],
    ],
  },
}

// The rides. things: ['rail'|'wall'|'guard', x]. Jump rails and bullets, charge through walls.
//   beast  the animal being ridden. dash: its speed while its button is charged
//   sun    {gap, speed}: the sunrise starts this far behind and moves this fast. If it reaches you, you fall
window.RIDES = {}
window.RIDES.dawn = {
  name: 'The Sunrise',
  beast: 'wolf',
  speed: 440,
  dash: 700,
  sun: { gap: 560, speed: 500 },
  done: 'You outran the sunrise',
  end: 11200,
  checks: [0, 3800, 7400],
  things: [
    ['rail', 1300],
    ['rail', 2050],
    ['guard', 2900],
    ['rail', 3500],
    ['rail', 4350],
    ['guard', 5100],
    ['rail', 5700],
    ['rail', 6250],
    ['guard', 7000],
    ['rail', 7900],
    ['rail', 8400],
    ['guard', 9100],
    ['rail', 9700],
    ['rail', 10150],
  ],
  tips: [
    [0, 'The light is behind you. Tap the wolf to sprint.'],
    [1000, 'Jump the fences. Hitting one slows him down.'],
    [2300, 'Jump the bullet, then run him over.'],
    [3300, ''],
  ],
}
window.RIDE = window.RIDES.out = {
  name: 'The Way Out',
  beast: 'boar',
  done: 'You both made it out',
  speed: 420,
  end: 12700,
  checks: [0, 4300, 8400],
  things: [
    ['rail', 1100],
    ['rail', 1750],
    ['wall', 2500],
    ['guard', 3250],
    ['rail', 3900],
    ['wall', 4600],
    ['guard', 5300],
    ['rail', 5850],
    ['rail', 6300],
    ['wall', 7000],
    ['guard', 7750],
    ['wall', 8300],
    ['rail', 8900],
    ['guard', 9500],
    ['rail', 9980],
    ['wall', 10600],
    ['guard', 11200],
    ['guard', 11750],
  ],
  tips: [
    [0, 'Jump the fences.'],
    [1900, 'A wall. Tap the boar to charge.'],
    [2800, 'Jump the bullet, then run him over.'],
    [3700, ''],
  ],
}

// Conversations. Each line is [speaker, text].
//   speaker ''   the story describes what happens
//   speaker '>'  the player's next goal, shown last
//   a third value marks a moment in the scene: 'free' opens the cage, 'hob' brings Hob in
// Writing rules: short sentences, plain words, one idea per line.
window.TALKS = {
  hired: [
    ['', 'A hill above the estate. Everywhere else, the wheat has died.'],
    ['Florian', 'You came. Diane said you would.'],
    ['Joey', 'Diane says a lot of things.'],
    ['Joey', 'Which one of you is Parlaupar?'],
    ['Maren', 'He is. I am Venholm.'],
    ['Maren', 'Our families are at war. Nobody can see us together.'],
    ['Florian', 'Countess Wrena has the last wheat. It is behind that wall.'],
    ['Florian', 'We need one bundle. It is enough seed for both sides.'],
    ['Joey', 'You could hire a hundred thieves.'],
    ['Maren', 'None of them grew up in her kitchen. You did.'],
    ['Joey', 'Twelve years. The house still looks like it is waiting up for me.'],
    ['Joey', 'One bundle of wheat. In and out.'],
    ['>', 'Cross the field to the kitchen gate. Hide in the black shapes.'],
  ],
  found: [
    ['', 'The wheat sits on a stone stand. Behind it, something is breathing.'],
    ['Joey', 'No.'],
    ['Joey', 'They told me you were dead.'],
    ['', 'The last time Joey held him, he was as small as a loaf of bread.'],
    ['Joey', 'You got big, pal.'],
    ['', 'The boar pushes his nose through the bars. He remembers Joey.'],
    ['Joey', 'I said in and out. Change of plan.'],
    ['Joey', 'You are coming with me.'],
    ['', 'Joey breaks the lock. Every guard on the hill hears it.', 'free'],
    ['>', 'Ride the boar out. Jump the fences. Charge through the walls.'],
  ],
  gate: [
    ['Hob', 'Stop there. Take off the mask.'],
    ['Joey', 'You taught me how to tie it, Lucan.'],
    ['Hob', '...Joey?'],
    ['Joey', 'You stood up in front of everyone.'],
    ['Joey', 'You said you saw me steal the grain.'],
    ['Hob', 'I said what I saw.'],
    ['Joey', 'Did you?'],
    ['', 'Hob has a clear shot. He does not take it.'],
    ['Joey', 'Go, pal. Go!'],
  ],
  home: [
    ['', 'One room. One window. A roof that mostly keeps the rain out.'],
    ['Joey', 'It is not a palace.'],
    ['Joey', 'But nobody locks this door from the outside.'],
    ['', 'The boar turns around twice and lies down.'],
    ['', 'He looks like he has always lived here.'],
    ['Joey', 'All right. You need a bed.'],
    ['Joey', 'And I think you need your name back.'],
  ],
  // Chapter 2
  note: [
    ['', 'Morning. A mask is nailed to the door. Diane made it.'],
    ['', 'There is a note sewn inside.'],
    ['Diane', 'Joey. She bricked up the east tower the night you left.'],
    ['Diane', 'Something inside it still calls at dawn.'],
    ['Diane', 'Wheat will not end the war. The lovers need proof.'],
    ['Diane', 'Whatever she shut in there saw what she did.'],
    ['Joey', 'She walls up anything that knows too much.'],
    ['Joey', 'Good thing I know someone who hates walls.'],
    ['>', 'Break into the east tower. Only the boar can open a brick wall.'],
  ],
  crow: [
    ['', 'The bricks fall. The tower is dark and smells of old feathers.'],
    ['Joey', 'Hello? Anyone home?'],
    ['', 'Two bright eyes open near the roof.'],
    ['', 'A crow drops out of the dark and lands on the boar.', 'free'],
    ['Joey', 'Twelve years shut in. And you kept every feather.'],
    ['', 'The crow drops something into his hand. A brass button.'],
    ['Joey', 'This came off a guard\'s coat.'],
    ['Joey', 'You steal small things from high places.'],
    ['Joey', 'I think we are going to get along.'],
    ['>', 'The crow is yours. Head home past the lit window.'],
  ],
  lamp: [
    ['', 'A lamp burns in a window above the yard.'],
    ['Joey', 'Diane.'],
    ['Diane', 'Stay there. She counts the guards under this window.'],
    ['Joey', 'You lit that lamp the night they threw me out.'],
    ['Diane', 'I light it every night. Somebody had to.'],
    ['Joey', 'Come with us.'],
    ['Diane', 'Not yet. I am sewing her mask for the ball.'],
    ['Diane', 'There is a wolf in the kennels. A guard carries the key.'],
    ['Diane', 'Go. And Joey? The boar looks well.'],
  ],
  // Chapter 3
  plan: [
    ['', 'The crow has moved the lamp again. Nobody saw it happen.'],
    ['Joey', 'A wolf in the kennels. Locked in beside the hounds.'],
    ['Joey', 'The key hangs on a guard\'s belt. I cannot get near him.'],
    ['', 'The crow tilts its head.'],
    ['Joey', 'But you can. If his back is turned.'],
    ['Joey', 'If he is facing you, he will feel it. So we wait.'],
    ['>', 'Reach the last kennel. Send the crow for keys you cannot reach.'],
  ],
  wolf: [
    ['', 'The last kennel is bigger than the others. The bars are thicker.'],
    ['', 'A wolf stands inside. He does not growl.'],
    ['Joey', 'Easy. I am not one of hers.'],
    ['', 'Joey turns the key. The wolf walks out and smells his hand.', 'free'],
    ['', 'Footsteps on the gravel. One guard, alone.', 'hob'],
    ['Hob', 'The boar. The crow. Now the wolf.'],
    ['Hob', 'You are not here for wheat any more, Joey.'],
    ['Joey', 'Ask her why she cages them, Lucan.'],
    ['Joey', 'Ask her what they saw.'],
    ['', 'Hob looks at the empty kennel. He does not call the guards.'],
    ['Hob', 'The sun is coming up. Nothing hides in daylight.'],
    ['Hob', 'Run.'],
    ['>', 'Ride the wolf ahead of the sunrise. Tap the wolf to sprint.'],
  ],
  den: [
    ['', 'The wolf walks through every room. Then he lies down by the door.'],
    ['Joey', 'He is guarding it.'],
    ['Joey', 'Nobody ever guarded a door for me before.'],
    ['', 'Outside it is full daylight. The estate is white from wall to wall.'],
    ['Joey', 'Three cages open. She must have noticed by now.'],
  ],
}

// The chapters, in order. kind: talk, play (a level), ride, or done (the chapter is finished).
//   talk: at is the level it happens in ('home' for the house). x is where Joey stands ('goal' = at the goal).
//         open: the walls and gates are already open.
//   done: pal is the animal that joins the house.
const CHAPTER_LIST = [
  [
    'The Wheat',
    [
      { kind: 'talk', id: 'hired', at: 'field' },
      { kind: 'play', id: 'field' },
      { kind: 'play', id: 'yard' },
      { kind: 'talk', id: 'found', at: 'yard', x: 'goal' },
      { kind: 'ride', id: 'out' },
      { kind: 'talk', id: 'gate', at: 'ride', ride: 'out' },
      { kind: 'talk', id: 'home', at: 'home' },
    ],
  ],
  [
    'The Tower',
    [
      { kind: 'talk', id: 'note', at: 'home' },
      { kind: 'play', id: 'tower' },
      { kind: 'talk', id: 'crow', at: 'tower', x: 4520, open: true },
      { kind: 'talk', id: 'lamp', at: 'tower', x: 2250, open: true },
      { kind: 'done', pal: 'crow', tip: 'The crow has moved in. It likes to move your things.' },
    ],
  ],
  [
    'The Kennels',
    [
      { kind: 'talk', id: 'plan', at: 'home' },
      { kind: 'play', id: 'kennels' },
      { kind: 'talk', id: 'wolf', at: 'kennels', x: 'goal', open: true },
      { kind: 'ride', id: 'dawn' },
      { kind: 'talk', id: 'den', at: 'home' },
      { kind: 'done', pal: 'wolf', tip: 'The wolf guards the door. Chapter 4 is not built yet.' },
    ],
  ],
]
window.FLOW = []
window.CHAPTERS = []
for (const [name, steps] of CHAPTER_LIST) {
  window.CHAPTERS.push({ name, at: window.FLOW.length })
  window.FLOW.push(...steps)
}
