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
//   goal    {x, kind: 'gate' | 'wheat' | 'cage'}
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
    lady: 2150,
    boar: true,
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, ''],
      [2230, 'No way over the wall. Call the boar.'],
      [2450, 'Color ruins the dark. Wait for it to fade.'],
      [2800, ''],
    ],
  },
}

// The boar ride. things: ['rail'|'wall'|'guard', x]. Jump rails and bullets, charge through walls.
window.RIDE = {
  name: 'The Way Out',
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
//   a third value 'free' marks the line where the cage opens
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
}

// Chapter 1, in order. kind: talk, play (a level) or ride.
window.FLOW = [
  { kind: 'talk', id: 'hired', at: 'field' },
  { kind: 'play', id: 'field' },
  { kind: 'play', id: 'yard' },
  { kind: 'talk', id: 'found', at: 'yard' },
  { kind: 'ride' },
  { kind: 'talk', id: 'gate', at: 'ride' },
  { kind: 'talk', id: 'home', at: 'home' },
]
