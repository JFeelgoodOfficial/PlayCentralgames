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
//   rooms   {index of an 'arch' zone: [what is inside, coins]} for a doorway he can walk into.
//           Inside is 'none', 'guest', 'purse', or 'guard' (asleep, with a purse past him)
//   lady    x of Wrena's lit wall. She watches the road in turns. He crosses her light behind her back
//   window  x of the house with Diane at the window
//   walls   x of each brick wall. Only the boar can break one. (wall: a single one)
//   bars    x of each locked gate. It opens with a key
//   keys    [x, y] of a key hanging out of reach. Only the crow can fetch one
//   keyGuard  index of the guard who carries a key on his belt
//   need    the animal this level cannot be finished without
//   crow    {bars, keys} used in place of walls when the player brings the crow
//   hoods   true if a lit lamp can also be put out by jumping at it
//   carts   [x, furthest x] of a covered cart. It hides him and rolls along while he walks inside it
//   roofs   [from, to, height] of a building. Nobody walks through it. Only the deer gets him on top
//   vaults  x of each vault door. Only the octopus opens one
//   heavy   x of each heavy gate. Only the bear lifts one
//   hall    [from, to] of a ballroom. Zones of kind 'guest' are masked guests he can hide beside
//   foxes   indexes of guest zones that are foxes. Stopping beside one makes her call the guards
//   rocks   x of each boulder. Only the ram shoves one
//   chains  x of each raised bridge. Only the beetle cuts its chain
//   guns    x of each doorway covered by spring guns. Only the pangolin blocks them
//   wagon   true if a caged wagon rolls ahead of him until it stops at the goal
//   frames  true if a hall is hung with paintings in place of windows
//   goal    {x, kind: 'gate' | 'wheat' | 'cage' | 'tower' | 'kennel' | 'pen' | 'tank' | 'ledger' | 'door'
//           | 'ram' | 'jar' | 'perch' | 'wagon' | 'throne'}
//           h: the goal is on a roof of this height
window.LEVELS = {
  field: {
    name: 'The White Field',
    rooms: { 4: ['purse', 6], 7: ['none'], 10: ['guard', 12] },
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
    rooms: { 3: ['guest'], 8: ['purse', 8] },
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
  convoy: {
    name: 'The Convoy',
    rooms: { 5: ['purse', 12] },
    end: 5700,
    goal: { x: 5350, kind: 'wagon' },
    need: 'falcon',
    boar: true,
    wagon: true,
    hoods: true,
    lamps: [5],
    zones: [
      [400, 530, 'cyp'],
      [780, 910, 'hedge'],
      [1160, 1290, 'cyp'],
      [1540, 1670, 'hedge'],
      [1920, 2050, 'cyp'],
      [2300, 2430, 'arch'],
      [2680, 2810, 'hedge'],
      [3060, 3190, 'cyp'],
      [3440, 3570, 'hedge'],
      [3820, 3950, 'cyp'],
      [4200, 4330, 'hedge'],
      [4680, 4800, 'cyp'],
      [4990, 5120, 'hedge'],
    ],
    guards: [
      [560, 1050, 1010],
      [1300, 1800, 1760],
      [2440, 2940, 2900],
      [3200, 3700, 3660],
      [4440, 4900, 4860],
    ],
    fences: [2180, 4080],
    checks: [90, 1170, 2310, 3070, 4210],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The hill road. The wagon is somewhere ahead.'],
      [300, 'Tap the falcon. It marks every guard you cannot see yet.'],
      [900, 'An arrow at the edge is a guard. It points the way he faces.'],
      [1500, 'The falcon drips paint ahead of you. Let it fade before you hide.'],
      [2200, ''],
      [3000, 'The wagon keeps rolling. It stops at the top of the hill.'],
      [3600, ''],
      [4900, 'The wagon has stopped. The cage is on the back.'],
    ],
  },
  gallery: {
    name: 'The Gallery',
    end: 5500,
    goal: { x: 5180, kind: 'throne' },
    need: 'pangolin',
    boar: true,
    hall: [250, 5450],
    frames: true,
    zones: [
      [400, 520, 'statue'],
      [780, 900, 'statue'],
      [1160, 1280, 'statue'],
      [1900, 2020, 'statue'],
      [2270, 2390, 'statue'],
      [2650, 2770, 'statue'],
      [3560, 3680, 'statue'],
      [3940, 4060, 'statue'],
      [4310, 4430, 'statue'],
      [4680, 4800, 'statue'],
    ],
    guards: [
      [560, 1050, 1010],
      [2040, 2540, 2500],
      [2800, 3100, 3060],
      [3700, 4200, 4160],
      [4440, 4900, 4860],
    ],
    guns: [1560, 3300],
    checks: [90, 1170, 1910, 3570, 4320],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'Her gallery. Statues are black. Stand still against one.'],
      [600, ''],
      [1200, 'Spring guns cover the door. Face it and tap the pangolin.'],
      [1420, 'It curls up in the doorway. The bullets stop on its scales.'],
      [1700, 'No guns ahead? Tap the pangolin and it walks beside you as a shield.'],
      [2100, 'Its colors show. Nobody hides beside a pangolin.'],
      [2700, ''],
      [3000, 'More guns.'],
      [3400, ''],
      [4700, 'The countess is at the end of the hall. Both houses are watching.'],
    ],
  },
  job: {
    name: 'Tonight\'s job',
    rooms: { 2: ['purse', 6], 5: ['guest'], 9: ['guard', 12] },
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
    rooms: { 2: ['guard', 12], 6: ['none'] },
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
    rooms: { 2: ['guest'], 5: ['purse', 8] },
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
  longgate: {
    name: 'Past the Long Gate',
    rooms: { 3: ['purse', 10], 8: ['guard', 14] },
    end: 5250,
    goal: { x: 5020, kind: 'pen' },
    need: 'boar',
    boar: true,
    hoods: true,
    zones: [
      [380, 510, 'hedge'],
      [720, 850, 'arch'],
      [1060, 1190, 'cyp'],
      [1400, 1530, 'arch'],
      [2680, 2810, 'hedge'],
      [3020, 3150, 'arch'],
      [3460, 3590, 'cyp'],
      [3800, 3930, 'hedge'],
      [4140, 4270, 'arch'],
      [4480, 4610, 'cyp'],
      [4800, 4920, 'hedge'],
    ],
    lamps: [1, 3, 5, 8],
    carts: [[1640, 2500]],
    guards: [
      [560, 980, 940],
      [1760, 2460, 2420],
      [2860, 3230, 3190],
      [3660, 4060, 4020],
      [4330, 4720, 4350],
    ],
    walls: [3320],
    fences: [2900],
    checks: [90, 1420, 2700, 3380, 4160],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The stables are lit tonight. A lit doorway hides nobody.'],
      [560, 'Jump at a lamp to knock its hood down. Then the dark is yours.'],
      [900, ''],
      [1420, 'A covered cart. Walk inside its shadow and it rolls with you.'],
      [1700, 'Stop when a guard comes close. He only sees you move.'],
      [2600, ''],
      [3160, 'A brick wall. Tap the boar and stand clear.'],
      [3400, ''],
      [4820, 'The pen at the end of the yard.'],
    ],
  },
  works: {
    name: 'The Waterworks',
    rooms: { 1: ['purse', 8], 5: ['guest'] },
    end: 5560,
    goal: { x: 5230, kind: 'tank', h: 240 },
    need: 'deer',
    boar: true,
    hoods: true,
    zones: [
      [400, 530, 'hedge'],
      [780, 910, 'arch'],
      [1150, 1280, 'cyp'],
      [2390, 2520, 'cyp'],
      [2760, 2890, 'hedge'],
      [3110, 3240, 'arch'],
      [3460, 3590, 'cyp'],
      [4350, 4470, 'hedge'],
      [4570, 4690, 'cyp'],
    ],
    lamps: [1],
    roofs: [
      [1560, 2300, 240],
      [3860, 4300, 240],
      [4810, 5410, 240],
    ],
    guards: [
      [560, 1060, 1020],
      [2540, 2900, 2860],
      [3290, 3720, 3330],
      [4520, 4770, 4750],
    ],
    fences: [2650],
    checks: [90, 1160, 2400, 3470, 4360],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The waterworks. Its doors are bricked from the inside.'],
      [600, ''],
      [1100, 'No way through that building. Stand near it and tap the deer.'],
      [1560, 'Nobody on the ground can see the roof. The leap left paint below.'],
      [2200, 'Walk off the edge to drop down.'],
      [2500, ''],
      [3400, 'Another roof. The deer needs a moment between leaps.'],
      [3900, 'Drop down at the far end. One more leap reaches the tank.'],
      [4830, 'The water tank.'],
    ],
  },
  vault: {
    name: 'The Vault',
    rooms: { 1: ['none'], 4: ['purse', 10] },
    end: 4500,
    goal: { x: 4180, kind: 'ledger' },
    need: 'octopus',
    boar: true,
    hoods: true,
    zones: [
      [400, 530, 'cyp'],
      [760, 890, 'arch'],
      [1100, 1230, 'hedge'],
      [1470, 1600, 'cyp'],
      [1840, 1960, 'arch'],
      [2200, 2330, 'hedge'],
      [2560, 2690, 'cyp'],
      [2930, 3060, 'hedge'],
      [3290, 3420, 'cyp'],
      [3530, 3640, 'hedge'],
    ],
    lamps: [1, 4],
    guards: [
      [560, 1020, 980],
      [1300, 1780, 1740],
      [2040, 2500, 2460],
      [2760, 3230, 3190],
    ],
    vaults: [3740],
    fences: [2440],
    checks: [90, 1480, 2570, 3300],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'Under the east wing. The vault is at the far end.'],
      [500, ''],
      [3200, 'Four levers, and they must move together. Tap the octopus.'],
      [3440, 'It leaves ink where it goes. The door is loud. Guards will come to look.'],
      [3760, 'The ledger is inside.'],
    ],
  },
  cellar: {
    name: 'The Cellar',
    end: 3500,
    goal: { x: 3280, kind: 'door' },
    need: 'bear',
    boar: true,
    zones: [
      [380, 510, 'hedge'],
      [760, 880, 'cyp'],
      [1320, 1450, 'hedge'],
      [1680, 1800, 'cyp'],
      [2040, 2160, 'hedge'],
      [2660, 2780, 'cyp'],
      [2980, 3100, 'hedge'],
    ],
    guards: [
      [1500, 1960, 1920],
      [2300, 2840, 2800],
      [2860, 3200, 2900],
    ],
    heavy: [1140, 2420],
    checks: [90, 1330, 2670],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The way out is through the cellar. The ledger is under your arm.'],
      [600, 'A gate too heavy for anyone. Tap the bear.'],
      [900, 'He leaves paint all the way to the gate. And a gate is loud.'],
      [1200, ''],
      [2100, 'One more gate.'],
      [2500, ''],
      [3000, 'The cellar door.'],
    ],
  },
  ball: {
    name: 'The Masked Ball',
    end: 5150,
    goal: { x: 4830, kind: 'ram' },
    need: 'bear',
    boar: true,
    hall: [250, 3300],
    zones: [
      [400, 520, 'guest'],
      [760, 880, 'guest'],
      [950, 1070, 'guest'],
      [1140, 1260, 'guest'],
      [1500, 1620, 'guest'],
      [1700, 1820, 'guest'],
      [1880, 2000, 'guest'],
      [2240, 2360, 'guest'],
      [2600, 2720, 'guest'],
      [2790, 2910, 'guest'],
      [2980, 3100, 'guest'],
      [3460, 3590, 'hedge'],
      [3830, 3960, 'cyp'],
      [4450, 4580, 'hedge'],
    ],
    foxes: [2, 5, 9],
    guards: [
      [600, 1100, 1060],
      [1360, 1860, 1820],
      [2100, 2600, 2560],
      [3200, 3780, 3740],
    ],
    heavy: [4150],
    checks: [90, 1150, 2250, 3470],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The ballroom. Every guest wears a mask and long ears.'],
      [330, 'Look at the wall. A rabbit throws a shadow with long ears.'],
      [800, 'Short ears and a tail in the shadow: a fox. Do not stop beside her.'],
      [1200, ''],
      [3300, 'Out of the ballroom. The quarry gate is ahead.'],
      [3850, 'Too heavy to lift. Tap the bear.'],
      [4200, 'The cage behind the gate.'],
    ],
  },
  quarry: {
    name: 'The Quarry',
    end: 5000,
    goal: { x: 4700, kind: 'jar' },
    need: 'ram',
    boar: true,
    zones: [
      [400, 530, 'cyp'],
      [780, 910, 'hedge'],
      [1160, 1290, 'cyp'],
      [1900, 2030, 'hedge'],
      [2270, 2400, 'cyp'],
      [2650, 2780, 'hedge'],
      [3560, 3690, 'cyp'],
      [3940, 4070, 'hedge'],
      [4310, 4440, 'cyp'],
    ],
    guards: [
      [560, 1050, 1010],
      [2040, 2540, 2500],
      [2800, 3100, 3060],
      [3700, 4200, 4160],
    ],
    rocks: [1560, 3260],
    fences: [2600],
    checks: [90, 1170, 1910, 3570],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The quarry road. She rolled half the hill across it.'],
      [600, ''],
      [1200, 'A boulder blocks the road. Face it and tap the ram.'],
      [1420, 'He charges past you and leaves paint. The boulder rolls on.'],
      [1700, 'A rolling boulder flattens guards. It also wakes them.'],
      [2100, ''],
      [2900, 'Another boulder.'],
      [3400, ''],
      [4300, 'A lantern hangs from a hook. Something taps the glass.'],
    ],
  },
  belfry: {
    name: 'The Bell Tower',
    rooms: { 1: ['guest'], 4: ['purse', 8], 8: ['guard', 15] },
    end: 5100,
    goal: { x: 4780, kind: 'perch' },
    need: 'beetle',
    boar: true,
    hoods: true,
    zones: [
      [400, 530, 'hedge'],
      [770, 900, 'arch'],
      [1140, 1270, 'cyp'],
      [1900, 2030, 'hedge'],
      [2270, 2400, 'arch'],
      [2640, 2770, 'cyp'],
      [3010, 3140, 'hedge'],
      [3760, 3890, 'cyp'],
      [4120, 4250, 'arch'],
      [4460, 4580, 'hedge'],
    ],
    lamps: [1, 4],
    guards: [
      [560, 1040, 1000],
      [2050, 2540, 2500],
      [2800, 3180, 3140],
      [3900, 4400, 4360],
    ],
    chains: [1560, 3440],
    fences: [2580],
    checks: [90, 1150, 1910, 3020, 3770],
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips: [
      [0, 'The bell tower is past two bridges. Both are pulled up.'],
      [600, ''],
      [1200, 'The bridge hangs by one chain. Tap the beetle.'],
      [1420, 'It drips paint where it flies. A falling bridge is loud.'],
      [1700, ''],
      [3100, 'The second bridge.'],
      [3500, ''],
      [4400, 'Under the great bell.'],
    ],
  },
}

// Chapter 12, after the story. The countess's boathouse, at the edge of her lake.
window.LEVELS.boathouse = {
  name: 'The Boathouse',
  end: 4560,
  goal: { x: 4040, kind: 'boat' },
  boar: true,
  zones: [
    [430, 570, 'cyp'],
    [760, 890, 'hedge'],
    [1080, 1210, 'arch'],
    [1400, 1530, 'cyp'],
    [1720, 1840, 'hedge'],
    [2020, 2150, 'cyp'],
    [2640, 2770, 'hedge'],
    [2960, 3090, 'cyp'],
    [3270, 3400, 'arch'],
    [3590, 3710, 'hedge'],
  ],
  guards: [
    [910, 1250, 1230],
    [1560, 1990, 1960],
    [2800, 3240, 3200],
    [3420, 3740, 3720],
  ],
  fences: [1330, 2910],
  checks: [90, 1410, 2650],
  wall: 2420,
  unlock: { jump: 0, shoot: 0, boar: 0 },
  tips: [
    [0, 'The boathouse is at the bottom of the garden, past one last wall.'],
    [500, ''],
    [2260, 'A wall. Call your boar.'],
    [2560, ''],
    [3760, 'The jetty. She is still tied up.'],
  ],
}

// The rides. things: ['rail'|'wall'|'guard', x]. Jump rails and bullets, charge through walls.
//   beast  the animal being ridden. dash: its speed while its button is charged
//   clock  seconds until the gate at the end shuts. The rider falls if it runs out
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
window.RIDES.gate = {
  name: 'The Long Gate',
  beast: 'wolf',
  speed: 440,
  dash: 700,
  clock: 18.5,
  done: 'You beat the gate',
  end: 9600,
  checks: [0, 3300, 6500],
  things: [
    ['rail', 1000],
    ['rail', 1650],
    ['guard', 2250],
    ['rail', 2900],
    ['rail', 3700],
    ['rail', 4300],
    ['guard', 4950],
    ['rail', 5600],
    ['rail', 6200],
    ['rail', 7000],
    ['guard', 7600],
    ['rail', 8200],
    ['rail', 8750],
  ],
  tips: [
    [0, 'The gate shuts at dark. Sprint every time the button fills.'],
    [800, 'Jump the fences. Hitting one slows him down.'],
    [2400, ''],
    [8300, 'The gate!'],
  ],
}
// The lake. water: true makes it a ride by boat. A rail is a buoy and a guard stands in a punt.
// Nobody chases. The water is grey at the estate and turns blue as the estate drops behind.
window.RIDES.lake = {
  name: 'The Lake',
  beast: 'boat',
  water: true,
  zones: [],
  speed: 430,
  done: 'You brought her home',
  end: 9400,
  checks: [0, 3200, 6300],
  things: [
    ['rail', 1200],
    ['rail', 1850],
    ['guard', 2600],
    ['rail', 3300],
    ['rail', 3800],
    ['guard', 4600],
    ['rail', 5250],
    ['rail', 5800],
    ['rail', 6350],
    ['guard', 7100],
    ['rail', 7750],
    ['rail', 8250],
  ],
  tips: [
    [0, 'Jump the buoys.'],
    [2000, 'A guard in a punt. Jump his bullet, then run him down.'],
    [3000, ''],
    [4300, 'The water is turning blue.'],
    [5200, ''],
    [8500, 'Your dock.'],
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
  // the film before Chapter 1. Each line has its own picture: see FILM in game.js
  before: [
    ['', 'Two great houses share one valley: Parlaupar and Venholm.'],
    ['', 'Then the wheat began to die. Field after field turned grey.'],
    ['', 'Now the two houses are at war over the last good wheat.'],
    ['', 'But at her masked ball, a Parlaupar and a Venholm fell in love.'],
    ['', 'Tonight they slip away together. They need a thief.'],
  ],
  hired: [
    ['', 'A hill above the estate. Everywhere else, the wheat has died.'],
    ['Florian', 'You came. Diane said you would.'],
    ['Joey', 'Diane says a lot of things.'],
    ['Joey', 'Which one of you is Parlaupar?'],
    ['Maren', 'He is. I am Venholm.'],
    ['Maren', 'Our families are at war. Nobody can see us together.'],
    ['', 'She keeps the moon in front of her. Her shadow falls away from Joey.'],
    ['Florian', 'Countess Wrena has the last wheat. It is behind that wall.'],
    ['Florian', 'We need one bundle. It is enough seed for both sides.'],
    ['Joey', 'You could hire a hundred thieves.'],
    ['Maren', 'None of them grew up in her kitchen. You did.'],
    ['Florian', 'We pay in coin. A cleaner job pays more.'],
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
    ['Hob', 'I said I saw you carry it. I did see that.'],
    ['', 'Joey does not answer. The boar stamps.'],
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
    ['Hob', 'I know what I saw. Do you?'],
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
  // Chapter 4
  knock: [
    ['', 'Dusk. Someone knocks three times. The wolf does not growl.'],
    ['Joey', 'Diane. You left her house.', 'in'],
    ['Diane', 'I walked out with her mask still on my table.'],
    ['Joey', 'What happened?'],
    ['Diane', 'I saw something I should not have. I cannot say it yet.'],
    ['Diane', 'There is a deer penned past the long gate.'],
    ['Diane', 'She keeps it for its antlers. She has a wall waiting for them.'],
    ['Diane', 'The gate shuts at dark. No rabbit can run that far in time.'],
    ['Joey', 'A wolf can.'],
    ['>', 'Ride the wolf to the long gate before it shuts.'],
  ],
  deer: [
    ['', 'A pen at the end of the yard. Something tall stands very still inside.'],
    ['Joey', 'Easy. I am not here for your antlers.'],
    ['', 'The gate swings open. The deer steps out and bows its head.', 'free'],
    ['Joey', 'You could have jumped this fence any night.'],
    ['Joey', 'You were waiting for someone to ask.'],
    ['>', 'The deer is yours. It can leap to a rooftop.'],
  ],
  // Chapter 5
  water: [
    ['', 'Diane has pinned a map of the estate to the wall.'],
    ['Diane', 'Her vault opens with four levers. All four at once.'],
    ['Joey', 'I have two hands.'],
    ['Diane', 'She keeps something with eight in the water tank.'],
    ['Diane', 'The tank is on the roof of the waterworks.'],
    ['Joey', 'Then we go over the roofs.'],
    ['Diane', 'Take me on a job some night. I walk softer than you do.'],
    ['>', 'Cross the waterworks by rooftop. The deer leaps up.'],
  ],
  tank: [
    ['', 'A water tank on the roof. Two eyes look up through the lid.'],
    ['Joey', 'Hello down there.'],
    ['', 'Eight arms come over the rim, one at a time.', 'free'],
    ['Joey', 'Twelve years in a tank. I would be cross too.'],
    ['', 'The octopus shakes his hand. Then his other hand. Then his hat.'],
    ['Joey', 'All right. All right. You are hired.'],
    ['>', 'The octopus is yours. It works four levers at once.'],
  ],
  // Chapter 6
  four: [
    ['', 'The octopus has taken the wash bucket. Nobody argues.'],
    ['Diane', 'The vault is under the east wing. Her ledger is inside.'],
    ['Joey', 'What is in the ledger?'],
    ['Diane', 'Everything she sold. And who she sold it to.'],
    ['Diane', 'Joey. When you read it, read all of it. Even my name.'],
    ['Joey', 'Your name?'],
    ['Diane', 'Go. I will tell you when you are back.'],
    ['>', 'Reach the vault. The octopus pulls all four levers.'],
  ],
  ledger: [
    ['', 'The vault is full to the roof. Sacks of wheat, stacked like bricks.'],
    ['Joey', 'The wheat did not fail. She hid it.'],
    ['', 'A ledger lies open on a stand. Joey reads.'],
    ['Joey', 'Rifles sold to Parlaupar. Rifles sold to Venholm. The same week.'],
    ['Joey', 'She starves them and she arms them. Both of them.'],
    ['', 'He turns one more page and stops. He closes the book.'],
    ['', 'Something huge moves behind the bars at the back.'],
    ['Joey', 'And she caged you to guard it. Let us fix that.'],
    ['', 'The cage opens. The bear walks out and does not hurry.', 'free'],
    ['>', 'Carry the ledger out through the cellar. The bear lifts the gates.'],
  ],
  ears: [
    ['', 'Home. The ledger lies open on the table. Diane does not look at it.'],
    ['Joey', 'Your name is in here.'],
    ['Joey', 'It says "D. Brown, one pair of ears, silk."'],
    ['Diane', 'I sewed them. Long ears, lined with wire.'],
    ['Diane', 'She is not a rabbit, Joey. She is a fox.'],
    ['Joey', 'Her shadow. I saw it on the wall and did not believe it.'],
    ['Diane', 'I was fourteen. She said they were for a play.'],
    ['Diane', 'Then she wore them to dinner and never took them off.'],
    ['Diane', 'One pair that year. She sold more after, and I never asked to whom.'],
    ['Joey', 'Who else knows?'],
    ['Diane', 'You. Me. And every animal she locked away.'],
    ['Diane', 'Did you read all of it?'],
    ['Joey', 'Enough of it.'],
    ['', 'The bear sits down by the stairs. The floor creaks, and holds.'],
  ],
  // Chapter 7
  moving: [
    ['Diane', 'One cage is on no map.'],
    ['Diane', 'It rides on a wagon. It moves every night.'],
    ['Dot', 'Then we need eyes in the sky.'],
    ['', 'The falcon lifts off the roof and is gone.'],
    ['Joey', 'She will find it. I will catch it.'],
    ['>', 'Catch the wagon on the hill road. Tap the falcon to see ahead.'],
  ],
  caught: [
    ['', 'Joey has a hand on the cage. A rifle clicks behind him.', 'hob'],
    ['Hob', 'Hands where I can see them, Joey.'],
    ['Joey', 'Read this first. Then shoot me if you like.'],
    ['', 'He holds out the ledger. Hob reads it by lantern light.'],
    ['Hob', 'The grain. It was in her cellar all along.'],
    ['', 'Hob turns one more page. He reads a line twice.'],
    ['Hob', '"Forty sacks to the cellar. Carried by J. Laurent, kitchen."'],
    ['Hob', 'I said what I saw, Joey. I saw you carry it.'],
    ['Joey', 'She said the store roof leaked. I was a boy, and I carried.'],
    ['Joey', 'Twelve years I told it as if I never touched a sack.'],
    ['Hob', 'And I told it as if you knew what was in them.'],
    ['Hob', 'We were each half right. She built it that way.'],
    ['', 'Hob lowers the rifle. He unlocks the cage himself.', 'free'],
    ['', 'A pangolin uncurls. Its scales ring like coins.'],
    ['Hob', 'Go. This time I never saw you.'],
    ['>', 'The pangolin stops bullets. Take it home.'],
  ],
  last: [
    ['Diane', 'Tonight is the last ball of the season.'],
    ['Diane', 'Both houses will be in her gallery.'],
    ['Joey', 'Then both houses will see her ears come off.'],
    ['Dot', 'She has spring guns on the gallery doors.'],
    ['Diane', 'Maren asked me one thing. Whether false ears hurt coming off.'],
    ['Joey', 'They will hurt the countess plenty.'],
    ['', 'Diane starts to answer. She threads a needle and says nothing.'],
    ['', 'The pangolin curls into a ball by the door. It is ready.'],
    ['>', 'Cross the gallery. At the guns, tap the pangolin.'],
  ],
  unmask: [
    ['Wrena', 'A thief in my gallery. Guards!'],
    ['Joey', 'I am Joey Laurent. You blamed me for your grain.'],
    ['', 'He holds up the ledger. The guests laugh.'],
    ['Wrena', 'Who believes a thief in a mask?'],
    ['', 'Two guests step forward. They take off their masks.', 'lovers'],
    ['Florian', 'I am Florian Parlaupar. I believe him.'],
    ['Maren', 'I am Maren Venholm. So do I.'],
    ['', 'A Parlaupar and a Venholm, hand in hand. The room goes quiet.'],
    ['Maren', 'She sold guns to both our houses. It is all in the book.'],
    ['Wrena', 'Captain Hob! Shoot him!'],
    ['', 'Hob walks in with his rifle. He looks at Joey.', 'hob'],
    ['', 'He lowers it.', 'down'],
    ['Hob', 'No, Countess. Not this time.'],
    ['Hob', 'I saw a boy carry your grain. I never said who sent him.'],
    ['', 'Joey pulls. The long ears come away in his hand.', 'ears'],
    ['', 'Under them are short ears. She is a fox.'],
    ['', 'The room draws back from her. Somebody says it aloud: a fox.'],
    ['Wrena', 'I had to be bigger than the things that eat foxes.'],
    ['', 'Maren lets go of Florian. She lifts off her own long ears.', 'maren'],
    ['Maren', 'So did I. She sold me these when I was nine.'],
    ['Maren', 'Her crime is in that book. It is not on her head.'],
    ['', 'Florian takes her hand again. He does not look surprised.'],
    ['Florian', 'She told me at our second dance. I asked her anyway.'],
    ['', 'Nobody in either house speaks. They are waiting to see what Joey does.'],
    ['>', 'Both houses are watching. What you do to one fox, they will do to two.'],
  ],
  // Chapter 12
  launch: [
    ['', 'A week after the ball. Half the lamps on the estate are out.'],
    ['Diane', 'Her launch is still in the boathouse. Nobody thought to lock it.'],
    ['Joey', 'The black one. She never let anyone near it.'],
    ['Diane', 'Our wheat paid for it. I would call it ours.'],
    ['>', 'Go back once more. Take the boat.'],
  ],
  aboard: [
    ['', 'The boat sits low at the jetty, black on grey water.'],
    ['Joey', 'Twelve years I polished this deck. I never once sat in it.'],
    ['', 'The engine catches on the first pull.'],
    ['>', 'Cross the lake. Jump the buoys and the bullets.'],
  ],
  moored: [
    ['', 'The boat is tied up at a dock that was not there last week.'],
    ['Diane', 'The bear built it. The octopus tied the knots.'],
    ['Joey', 'The water is blue here. I had forgotten it could be.'],
    ['Diane', 'Away from her house, things get their color back.'],
  ],
  endcage: [
    ['', 'The countess sits in her own cage. The estate gates stand open.'],
    ['Florian', 'The war is over. There is wheat for both houses.'],
    ['', 'Venholm takes its share of the wheat. It does not take Maren back.'],
    ['Maren', 'You showed them what is done with a fox. They learn fast.'],
    ['Florian', 'Then we marry on the road. No masks, and no houses.'],
    ['Hob', 'I will keep the key, Joey. She will be fed.'],
    ['Joey', 'Every cage on this hill is empty but one.'],
    ['Diane', 'Come home. The animals are waiting.'],
    ['>', 'The story is finished. A new job waits every night.'],
  ],
  endhome: [
    ['', 'The fox walks home behind Joey. No mask, no long ears.'],
    ['Wrena', 'You could have caged me. I would have caged you.'],
    ['Joey', 'I know. That is why I did not.'],
    ['', 'Behind them the two houses shout until dawn. Nobody fires.'],
    ['Florian', 'The wheat is shared. The peace is one hard word from breaking.'],
    ['Maren', 'I walked out of her front door in my own ears. I will take that.'],
    ['Maren', 'There will be a wedding. Come without a mask.'],
    ['', 'At the house the boar sniffs her. Then he makes room.'],
    ['>', 'The story is finished. A new job waits every night.'],
  ],
  crate: [
    ['', 'A rocket takes the top off the chimney. The bear does not look up.'],
    ['Dot', 'Sorry. I thought this was one of her gun sheds.', 'dot'],
    ['Joey', 'It is my house.'],
    ['Dot', 'Dot Calloway. I fought for Venholm until a rocket killed my squad.'],
    ['Dot', 'It came from a crate marked 114. So did mine.'],
    ['', 'Diane turns the ledger to a page and holds it out.'],
    ['Diane', 'Crate 114. Sold to Venholm. Sold again to Parlaupar.'],
    ['Dot', 'She sold both sides the same crate. I am coming with you.'],
    ['Diane', 'The quarry road starts behind her ballroom. A ram is caged there.'],
    ['Diane', 'Cross the dance floor. Trust the shadows, not the masks.'],
    ['>', 'Cross the ballroom. Hide beside rabbits, never beside a fox.'],
  ],
  ram: [
    ['', 'Behind the gate, a cage. Something inside hits the bars, hard.'],
    ['Joey', 'Save it for the rocks.'],
    ['', 'The cage opens. The ram walks out and lowers his horns at the hill.', 'free'],
    ['>', 'The ram is yours. He shoves boulders out of the way.'],
  ],
  // Chapter 8
  rocks: [
    ['', 'The ram has found the stairs. He goes up and down them all night.'],
    ['Dot', 'The quarry is where she tests what she sells.'],
    ['Dot', 'She keeps a beetle there. Its jaws cut chain like thread.'],
    ['Joey', 'And the road?'],
    ['Dot', 'Blocked. She rolled half the hill across it.'],
    ['>', 'Clear the quarry road with the ram. Find the beetle.'],
  ],
  jar: [
    ['', 'A glass lantern hangs from a hook. Inside, something taps the glass.'],
    ['Joey', 'You are smaller than I expected.'],
    ['', 'He lifts the lid. The beetle climbs out and bites the hook in half.', 'free'],
    ['Joey', 'Point taken.'],
    ['>', 'The beetle is yours. It cuts chains.'],
  ],
  // Chapter 9
  bell: [
    ['', 'The beetle sleeps in the sugar bowl. Dot is cleaning her launcher.'],
    ['Diane', 'There is a falcon chained in the bell tower.'],
    ['Diane', 'It used to hunt for her. Then it saw too much from up there.'],
    ['Dot', 'A bird that sees the whole estate. We want that bird.'],
    ['Joey', 'The bridges to the tower are pulled up and chained.'],
    ['>', 'Cut the bridge chains with the beetle. Reach the bell tower.'],
  ],
  falcon: [
    ['', 'Under the great bell, a falcon on a perch. A chain holds its leg.'],
    ['Joey', 'Hold still. This one has jaws.'],
    ['', 'The chain falls. The falcon opens its wings and does not leave.', 'free'],
    ['Joey', 'You can go.'],
    ['', 'It steps on to his shoulder instead.'],
    ['>', 'The falcon is yours. It sees guards you cannot.'],
  ],
  sky: [
    ['', 'Home. The falcon sits on the roof and watches the road.'],
    ['Diane', 'It keeps looking east. What is out there?'],
    ['Dot', 'Wagons. One leaves the estate every night.'],
    ['Joey', 'Carrying what?'],
    ['Dot', 'A cage. It never stops in the same place twice.'],
  ],
}

// The chapters, in order. kind: talk, play (a level), ride, or done (the chapter is finished).
//   talk: at is the level it happens in ('home' for the house). x is where Joey stands ('goal' = at the goal).
//         open: the walls and gates are already open.
//         up: he stands on the roof at the goal.
//   done: pal is the animal that joins the house. who is a person who becomes playable.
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
      { kind: 'done', pal: 'wolf', tip: 'The wolf guards the door.' },
    ],
  ],
  [
    'The Long Gate',
    [
      { kind: 'talk', id: 'knock', at: 'home' },
      { kind: 'ride', id: 'gate' },
      { kind: 'play', id: 'longgate' },
      { kind: 'talk', id: 'deer', at: 'longgate', x: 'goal', open: true },
      {
        kind: 'done',
        pal: 'deer',
        who: 'diane',
        tip: 'The deer has moved in. Diane can now go on a job in your place.',
      },
    ],
  ],
  [
    'The Waterworks',
    [
      { kind: 'talk', id: 'water', at: 'home' },
      { kind: 'play', id: 'works' },
      { kind: 'talk', id: 'tank', at: 'works', x: 'goal', up: true, open: true },
      { kind: 'done', pal: 'octopus', tip: 'The octopus has moved in. It wants a bathtub.' },
    ],
  ],
  [
    'The Vault',
    [
      { kind: 'talk', id: 'four', at: 'home' },
      { kind: 'play', id: 'vault' },
      { kind: 'talk', id: 'ledger', at: 'vault', x: 'goal', open: true },
      { kind: 'play', id: 'cellar' },
      { kind: 'talk', id: 'ears', at: 'home' },
      { kind: 'done', pal: 'bear', tip: 'The bear has moved in. It sleeps by the stairs.' },
    ],
  ],
  [
    'The Masked Ball',
    [
      { kind: 'talk', id: 'crate', at: 'home', who: 'dot' },
      { kind: 'play', id: 'ball' },
      { kind: 'talk', id: 'ram', at: 'ball', x: 'goal', open: true },
      { kind: 'done', pal: 'ram', tip: 'The ram has moved in. Dot can go on missions now.' },
    ],
  ],
  [
    'The Quarry',
    [
      { kind: 'talk', id: 'rocks', at: 'home' },
      { kind: 'play', id: 'quarry' },
      { kind: 'talk', id: 'jar', at: 'quarry', x: 'goal', open: true },
      { kind: 'done', pal: 'beetle', tip: 'The beetle has moved in. It likes the sugar bowl.' },
    ],
  ],
  [
    'The Bell Tower',
    [
      { kind: 'talk', id: 'bell', at: 'home' },
      { kind: 'play', id: 'belfry' },
      { kind: 'talk', id: 'falcon', at: 'belfry', x: 'goal', open: true },
      { kind: 'talk', id: 'sky', at: 'home' },
      { kind: 'done', pal: 'falcon', tip: 'The falcon has moved in. It watches from the roof.' },
    ],
  ],
  [
    'The Convoy',
    [
      { kind: 'talk', id: 'moving', at: 'home' },
      { kind: 'play', id: 'convoy' },
      { kind: 'talk', id: 'caught', at: 'convoy', x: 'goal', open: true },
      { kind: 'done', pal: 'pangolin', tip: 'The pangolin has moved in. It sleeps in a ball.' },
    ],
  ],
  [
    'The Gallery',
    [
      { kind: 'talk', id: 'last', at: 'home' },
      { kind: 'play', id: 'gallery' },
      { kind: 'talk', id: 'unmask', at: 'gallery', x: 'goal', open: true },
      { kind: 'choice' },
      { kind: 'talk', id: 'end', at: 'home', fate: true },
      { kind: 'done', tip: 'The story is finished. Tonight\'s job changes every night.' },
    ],
  ],
  [
    'The Boathouse',
    [
      { kind: 'talk', id: 'launch', at: 'home' },
      { kind: 'play', id: 'boathouse' },
      { kind: 'talk', id: 'aboard', at: 'boathouse', x: 'goal', open: true },
      { kind: 'ride', id: 'lake' },
      { kind: 'talk', id: 'moored', at: 'home' },
      { kind: 'done', boat: true, tip: 'The boat is at your dock. Sail whenever you like.' },
    ],
  ],
]
window.FLOW = []
window.CHAPTERS = []
for (const [name, steps] of CHAPTER_LIST) {
  window.CHAPTERS.push({ name, at: window.FLOW.length })
  window.FLOW.push(...steps)
}

// Tonight's job is built from the date, so every player gets the same one that night.
// The same code runs on the server when it checks a score.
// A night is built from the date and from the pieces the player's game knows, one letter each:
//   n  lamps, a covered cart on a long road, and spring guns for the pangolin
//   w  a second wall
//   b  a ballroom
// With no letters it is the night as it was first built. A recorded run names its letters, so the
// server builds the same night whatever copy of the game played it.
window.nightly = (date, feat = '') => {
  let h = 2166136261
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const r = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0
    return h / 4294967296
  }
  // the newer pieces draw their own numbers, so the road above them is laid out as it always was
  let h2 = Math.imul(h ^ 0x9e3779b9, 16777619) >>> 0
  const r2 = () => {
    h2 = (Math.imul(h2, 1664525) + 1013904223) >>> 0
    return h2 / 4294967296
  }
  const v2 = feat.includes('n')
  const n = 9 + Math.floor(r() * 3),
    wallAt = 4 + Math.floor(r() * 2),
    zones = [],
    guards = [],
    fences = [],
    checks = [90],
    watched = []
  // Which hiding places have a guard walking the road after them: never two in a row,
  // never beside the wall, and never more guards than he has bullets.
  // The second pass fills in until there are at least three.
  for (const sure of [0, 1])
    for (let k = 0; k < n - 1; k++)
      if (
        watched.length < (sure ? 3 : 4) &&
        Math.abs(k - wallAt) > 1 &&
        watched.every(q => Math.abs(q - k) > 1) &&
        (sure || r() < 0.7)
      )
        watched.push(k)
  watched.sort((a, b) => a - b)
  // On three nights in five, one guarded stretch is a long open road with a covered cart on it.
  // The cart is the only cover there: he walks inside it and it rolls with him
  const cartAt = v2 && r2() < 0.6 ? watched[Math.floor(r2() * watched.length)] : -1
  // A second wall, where a stretch can be spared for it: two covers or more from the first, so
  // the animal has rested, and with no guard's road beside it
  const spare = []
  for (let k = 1; k < n - 1; k++)
    if (Math.abs(k - wallAt) > 1 && watched.every(q => Math.abs(q - k) > 1)) spare.push(k)
  const wall2At = feat.includes('w') && spare.length ? spare[Math.floor(r2() * spare.length)] : -1,
    wallsAt = [wallAt, wall2At],
    walls = []
  // A ballroom over four covers in a row, clear of every wall and of the cart's road
  const rooms4 = []
  for (let a = 0; a < n - 3; a++)
    if (
      [a - 1, a, a + 1, a + 2, a + 3].every(j => !wallsAt.includes(j)) &&
      [a - 1, a, a + 1, a + 2, a + 3].every(j => j !== cartAt)
    )
      rooms4.push(a)
  const hallAt =
      feat.includes('b') && rooms4.length ? rooms4[Math.floor(r2() * rooms4.length)] : -1,
    inHall = i => hallAt >= 0 && i >= hallAt && i <= hallAt + 3
  let x = 400,
    wall = 0
  for (let i = 0; i < n; i++) {
    const w = 120 + Math.floor(r() * 3) * 10
    zones.push([x, x + w, ['cyp', 'hedge', 'arch'][Math.floor(r() * 3)]])
    let gap = 250 + Math.floor(r() * 4) * 10
    if (i === cartAt) gap = 700
    if (wallsAt.includes(i)) {
      walls.push(x + w + 430)
      if (i === wallAt) wall = x + w + 430
      gap = 560
      checks.push(x + w + 570)
    } else if (!watched.includes(i) && !watched.includes(i - 1) && i < n - 1 && r() < 0.5)
      fences.push(x + w + gap / 2)
    x += w + gap
  }
  for (const k of watched) {
    const b = zones[k + 1][1] + 140
    guards.push([zones[k][1] + 30, b, b - 40])
    if (zones[k + 2]) checks.push(zones[k + 2][0] + 10)
  }
  // With no stretch to spare, the second wall stands at the end of the road, behind one more
  // cover, and the wheat is behind it
  let goal = zones[n - 1][1] + 260
  if (feat.includes('w') && wall2At < 0) {
    zones.push([goal, goal + 130, r2() < 0.5 ? 'cyp' : 'hedge'])
    walls.push(goal + 560)
    checks.push(goal + 700)
    goal += 860
  }
  // What is behind each doorway. Drawn last, so the road itself is laid out as it always was
  const rooms = {}
  zones.forEach((z, i) => {
    if (z[2] !== 'arch') return
    const what = r(),
      pay = Math.floor(r() * 6)
    rooms[i] =
      what < 0.2
        ? ['none']
        : what < 0.4
          ? ['guest']
          : what < 0.75
            ? ['purse', 5 + pay]
            : ['guard', 10 + pay]
  })
  // Lamps: up to two doorways are lit and hide nobody until the lamp is shot out or its hood is
  // knocked down. Never the cover either side of the wall or of the cart's road, and never the
  // cover a guard is waited for in
  const lamps = [],
    tips = [
      [0, ''],
      [walls[0] - 130, 'No way over the wall. Call your animal.'],
      [walls[0] + 90, 'Color ruins the dark. Wait for it to fade.'],
      [walls[0] + 440, ''],
    ]
  // A tip for each newer piece, cleared a little way on. One that would fall among a wall's own
  // tips waits until they are done. The mark says which pieces it is about: 2 is a wall
  const say = (at, text, mark = 1) => {
    for (const q of walls) if (at > q - 480 && at < q + 441) at = q + 441
    tips.push([at, text, mark], [at + 340, '', mark])
  }
  if (walls[1])
    tips.push(
      [walls[1] - 130, 'Another one. Your animal needs a rest between calls.', 2],
      [walls[1] + 210, '', 2]
    )
  if (v2) {
    zones.forEach((z, i) => {
      if (
        z[2] === 'arch' &&
        lamps.length < 2 &&
        !inHall(i) &&
        ![wallAt, wallAt + 1, wall2At, wall2At + 1, cartAt, cartAt + 1].includes(i) &&
        // nor the cover at either end of a guard's road: he has to be waited for in the dark
        !watched.includes(i) &&
        !watched.includes(i - 1) &&
        r2() < 0.9
      )
        lamps.push(i)
    })
    if (lamps.length)
      say(zones[lamps[0]][0] - 250, 'A lamp in the doorway. Shoot it, or jump at it from under it.')
    if (cartAt >= 0)
      say(
        zones[cartAt][0] - 60,
        'A covered cart on the road. Walk inside it and it rolls with you.'
      )
  }
  // the cart is placed before the ballroom renumbers the covers
  const carts = cartAt >= 0 ? [[zones[cartAt][1] + 110, zones[cartAt + 1][0] - 180]] : []
  // The ballroom. Its four covers become masked rabbits, so every hiding place the road had is
  // still one. A guest stands in each gap between them: two are foxes, who give him away if he
  // stops beside them, and one more is a rabbit
  let hall = null,
    foxes = null,
    fenced = fences
  if (hallAt >= 0) {
    const kind = Math.floor(r2() * 3),
      at = i => (i <= hallAt ? i : i > hallAt + 3 ? i + 3 : hallAt + (i - hallAt) * 2),
      old = zones.slice(),
      was = { ...rooms },
      lit = lamps.slice()
    hall = [old[hallAt][0] - 110, old[hallAt + 3][1] + 110]
    zones.length = 0
    foxes = []
    old.forEach((z, i) => {
      zones.push(inHall(i) ? [z[0], z[1], 'guest'] : z)
      if (i >= hallAt && i < hallAt + 3) {
        const m = Math.round((z[1] + old[i + 1][0]) / 2)
        zones.push([m - 60, m + 60, 'guest'])
        if (i - hallAt !== kind) foxes.push(zones.length - 1)
      }
    })
    for (const k of Object.keys(rooms)) delete rooms[k]
    for (const k of Object.keys(was)) if (!inHall(+k)) rooms[at(+k)] = was[k]
    lamps.length = 0
    lamps.push(...lit.map(at))
    fenced = fences.filter(f => f < hall[0] - 40 || f > hall[1] + 40)
    say(hall[0] - 200, 'A ballroom. Hide by a guest whose shadow has long ears.')
    say(hall[0] + 150, 'Short ears and a tail in the shadow: a fox. Do not stop beside her.')
  }
  tips.sort((a, b) => a[0] - b[0])
  walls.sort((a, b) => a - b)
  return {
    name: 'Tonight\'s job',
    date,
    feat,
    v2,
    ...(hall ? { hall, foxes } : {}),
    lamps,
    hoods: true,
    carts,
    rooms,
    end: goal + 215,
    goal: { x: goal, kind: 'wheat' },
    zones,
    guards,
    fences: fenced,
    checks: [...new Set(checks)].sort((a, b) => a - b),
    wall,
    walls,
    crow: { bars: walls, keys: walls.map(q => [q - 220, -400]) },
    lady: wall - 240,
    boar: true,
    unlock: { jump: 0, shoot: 0, boar: 0 },
    tips,
  }
}
