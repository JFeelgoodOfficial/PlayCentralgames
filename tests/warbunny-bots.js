/* eslint-disable no-unused-vars */
// Automated players for War Bunny, used by the tests. Each one reads the game through window.__wb
// and presses the same buttons a person would. They prove a level can be finished a certain way.
//   wbGhost(w)  never seen by a guard
//   wbDare(w)   seen, never hit, with two bullets dodged from every guard
//   wbRide(w)   a ride: jumps fences and bullets, sprints when the sunrise is close
// Each returns { done, time, tally, stats } after playing the current level to its end.
;(() => {
  const DT = 1 / 60
  const lit = (LV, i) => !!LV.lamps && LV.lamps.includes(i) && !LV.out.includes(i)
  // a lit doorway is still worth walking to when its lamp has a hood he can knock down
  // a fox among the guests is no place to stop
  const live = (LV, i) => (!lit(LV, i) || !!LV.hoods) && !(LV.foxes || []).includes(i)
  const brick = (s, a, b, skip) =>
    s.walls.some(q => q.up && !q.see && q !== skip && (a - q.x) * (b - q.x) < 0) ||
    (s.LV.roofs || []).some(r => Math.min(a, b) < r[1] + 20 && Math.max(a, b) > r[0] - 20)

  // Would a guard notice a walk from x0 to x1 that starts now? Guards are simple enough to predict.
  function risky(s, x0, x1, lead, skip, stay = 0, not) {
    const dir = Math.sign(x1 - x0) || 1
    let worst = 0
    // the prediction is run twice, the second time with every guard running late, to allow for error
    for (const late of [0, 0.45])
      for (const e of s.G) {
        if (e.dead || e === not) continue
        if (e.st === 'alert') return 1
        const g = {
          x: e.x,
          dir: e.dir,
          wait: e.wait + late,
          aware: e.aware,
          st: e.st,
          lost: e.lost,
          turn: e.wait > 0,
        }
        let px = x0,
          time = 0
        const total = lead + Math.abs(x1 - x0) / 185 + 0.6 + stay
        while (time < total) {
          time += 1 / 30
          if (time > lead) px = dir > 0 ? Math.min(x1, px + 185 / 30) : Math.max(x1, px - 185 / 30)
          g.lost += 1 / 30
          if (g.wait > 0) {
            g.wait -= 1 / 30
            if (g.wait <= 0 && g.st === 'patrol' && g.turn) g.dir = g.x > (e.a + e.b) / 2 ? -1 : 1
          } else if (g.st === 'search') {
            // he walks to the noise, stands there a while, then goes back to his rounds
            const k = e.seek - g.x
            if (Math.abs(k) > 70 && !brick(s, g.x, g.x + Math.sign(k) * 45, skip)) {
              g.dir = Math.sign(k)
              g.x += (g.dir * 105) / 30
            } else if (g.lost > 4) g.st = 'patrol'
          } else if ((g.dir > 0 && g.x >= e.b) || (g.dir < 0 && g.x <= e.a)) {
            g.wait = 1.5
            g.turn = 1
          } else g.x += (g.dir * 72) / 30
          const d = px - g.x,
            // walking up behind a guard who is going the same way ends with him looking at you
            sees =
              (d * g.dir > 0 || (Math.abs(d) < 90 && g.dir === dir && x1 !== x0)) &&
              Math.abs(d) < 365 &&
              !brick(s, g.x, px, skip) &&
              time > lead
          g.aware = sees
            ? g.aware + 1 / 30 / (0.3 + (Math.abs(d) / 350) * 0.8)
            : Math.max(0, g.aware - 0.45 / 30)
          worst = Math.max(worst, g.aware)
        }
      }
    return worst
  }

  function fences(w, s) {
    const P = s.P
    for (const f of s.LV.fences || [])
      if (P.h <= 0 && Math.abs(f - 62 * P.dir - P.x) < 12 && (f - P.x) * P.dir > 0) w.jump()
  }
  // send the crow for a key when one is needed and it can succeed
  function crow(w, s, careful) {
    const P = s.P
    if (s.pal !== 'crow' || P.keys > 0 || s.C || P.boar < 1) return
    const k = s.picks.find(k => !k.got && (!k.e || k.e.key))
    if (!k) return
    const x = k.e ? k.e.x : k.x
    if (Math.abs(x - P.x) > 760) return
    if (k.e && !k.e.dead) {
      const e = k.e,
        away = e.dir * (P.x - e.x) < 0,
        room = e.dir > 0 ? e.b - e.x : e.x - e.a
      if (!away || e.wait > 0 || room < 72 * (Math.abs(x - P.x) / 620) + 40) return
    }
    // the crow's paint spoils the dark around him until it is back, so nobody may be looking
    if (careful && risky(s, P.x, P.x, 0, undefined, (2 * Math.abs(x - P.x)) / 620 + 6) > 0.1) return
    w.boar()
  }
  const result = (w, done, time) => {
    const s = w.s
    return { done, time, tally: { ...s.tally }, stats: { ...s.stats }, x: Math.round(s.P.x) }
  }

  // The countess: he waits at the edge of her light until her back is turned for long enough to cross
  function walk(w) {
    const s = w.s,
      e = s.eye,
      P = s.P
    if (e && !P.dead && w.key.right && P.x > e.a - 42 && P.x <= e.a - 20)
      if (e.on || e.left < (e.b - P.x) / 185 + 0.35) w.key.right = 0
    w.step(DT)
    // a jump made standing in an open doorway goes inside. The players have no business there: straight out
    if (w.s.mode === 'room') {
      const held = [w.key.left, w.key.right]
      w.key.left = 1
      w.key.right = 0
      for (let i = 0; i < 600 && w.s.mode === 'room'; i++) w.step(DT)
      ;[w.key.left, w.key.right] = held
    }
  }
  window.wbGhost = (w, log) => {
    let time = 0,
      plan = null,
      seen = 0,
      waited = 0,
      prey = null,
      drop = false,
      tap = 0
    for (; time < 600 && w.s.mode === 'play'; time += DT) {
      const s = w.s,
        P = s.P,
        LV = s.LV
      if (log && s.stats.seen > seen) {
        seen = s.stats.seen
        log.push(log.last)
        log.push(
          `t=${time.toFixed(1)} x=${P.x | 0} plan=${plan} still=${P.still.toFixed(2)} ` +
            s.G.map(e => `${e.x | 0}${e.dir > 0 ? '>' : '<'}${e.st[0]}${e.dead ? 'x' : ''}`).join(
              ' '
            )
        )
      }
      const zones = [
        ...LV.zones.map((z, i) => [z[0], z[1], i]).filter(z => live(LV, z[2])),
        ...s.carts.map(c => [c.x, c.x + c.w, -1]),
      ].sort((a, b) => a[0] - b[0])
      const spoiled = x => s.splats.some(q => Math.abs(q.x - x) < 60 && q.life > 2.5)
      const dark = zones.find(z => P.x > z[0] + 20 && P.x < z[1] - 20)
      const here = (!!dark && !lit(LV, dark[2]) && !spoiled(P.x)) || P.h > 180
      const wall = s.walls.find(q => q.up && q.x > P.x)
      const roofs = LV.roofs || [],
        roof = roofs.find(r => r[0] > P.x)
      crow(w, s, true)
      if (plan && P.dead) plan = null
      if (P.dead) drop = false
      // standing in a lit doorway: jump at the lamp to drop its hood
      if (dark && lit(LV, dark[2]) && Math.abs(P.x - (dark[0] + dark[1]) / 2) < 30 && P.on >= 0)
        w.jump()
      if (s.D) {
        w.key.right = w.key.left = 0
        walk(w)
        continue
      }
      // inside a cart that can still roll: push it along, and stand still while a guard is near
      const cart = s.carts.find(c => P.x > c.x + 14 && P.x < c.x + c.w - 14 && c.x < c.max)
      if (cart && P.h < 1 && !P.dead) {
        plan = null
        w.key.left = 0
        w.key.right = s.G.some(e => !e.dead && Math.abs(e.x - P.x) < 210) ? 0 : 1
        walk(w)
        continue
      }
      if (P.on > 100 && !drop) {
        // on a roof nobody below can see him. Leap on to the next roof, or pick a moment to drop
        const r = roofs.find(q => P.x > q[0] - 20 && P.x < q[1] + 20),
          on = roofs.find(q => q[0] > r[1] && q[0] - r[1] < 400),
          goal = LV.goal.h && LV.goal.x < r[1],
          edge = goal ? 1e9 : r[1] - (on ? 12 : 26)
        let right = P.x < edge - 4 ? 1 : 0
        if (!right && on) {
          if (P.boar >= 1) w.boar()
        } else if (!right) {
          const z = zones.find(z => z[0] > r[1] - 20 && !spoiled((z[0] + z[1]) / 2)),
            to = z ? (z[0] + z[1]) / 2 : LV.goal.x
          waited += DT
          if (risky(s, r[1] + 34, to, 0.55) < Math.min(0.3, 0.08 + waited / 300)) {
            drop = true
            plan = to
            waited = 0
            right = 1
          }
        }
        w.key.left = 0
        w.key.right = right
        walk(w)
        continue
      }
      if (P.on === 0) drop = false
      if (prey) {
        // creeping up behind a guard to land on him
        if (prey.dead || prey.dir < 0 || prey.st !== 'patrol' || P.dead) prey = null
        else {
          const gap = prey.x - P.x
          if (gap > 0 && gap < 84 && P.h <= 0) w.jump()
          w.key.right = 1
          w.key.left = 0
          fences(w, s)
          walk(w)
          continue
        }
      }
      if (!plan && !P.dead && !s.C) {
        // the next place to stop: the next clean hiding place, a wall he has to open, or the goal
        // the boar's paint lands just past a wall he breaks, so the first hiding place there is no use
        const brickAhead = wall && wall.brick ? wall.x : -1e9
        const stop = roof ? roof[0] - 40 : 1e9
        const z = zones.find(
          z =>
            z[0] + 20 > P.x + 30 &&
            z[0] < stop &&
            !spoiled((z[0] + z[1]) / 2) &&
            !(z[0] > brickAhead && z[0] < brickAhead + 300)
        )
        const to = Math.min(z ? (z[0] + z[1]) / 2 : 1e9, LV.goal.x)
        let lead = 0,
          go = true,
          skip
        if (wall && wall.x < to + 60) {
          if (wall.bars) go = P.keys > 0
          else if (wall.kind) {
            // a vault door or a heavy gate: call the animal that opens it, from cover, when it is quiet
            go = false
            if (
              !s.Hp &&
              P.boar >= 1 &&
              here &&
              P.dir > 0 &&
              wall.x - P.x < 600 &&
              risky(s, P.x, P.x, 0, undefined, 1) < 0.1
            )
              w.boar()
          } else if (P.boar >= 1 && !s.B) {
            lead = 0.9
            skip = wall
          } else go = false
        }
        if (roof && (!wall || roof[0] < wall.x) && roof[0] - 40 < to + 60) {
          // a building in the way: the deer takes him up, from the last cover before it
          go = false
          if (P.dir < 0) tap = 2
          else if (
            here &&
            P.boar >= 1 &&
            roof[0] - P.x < 430 &&
            risky(s, P.x, P.x, 0, undefined, 1) < 0.1
          )
            w.boar()
        }
        // leave only when no guard will notice. In the open with nowhere to stand, keep going.
        // the longer he has waited, the more of a chance he will take
        const dare = Math.min(0.3, 0.08 + waited / 300)
        waited += DT
        // a walk that ends at the edge of the countess's light means standing there, in the open,
        // until her back is turned. A guard must not come round in that time either
        const eye = s.eye,
          edge = eye && P.x < eye.a - 42 && to > eye.a ? eye.a - 30 : 0
        const risk = go
          ? Math.max(risky(s, P.x, to, lead, skip), edge ? risky(s, P.x, edge, lead, skip, 3.5) : 0)
          : 9
        if (log && go && risk < dare)
          log.last =
            `   plan t=${time.toFixed(1)} ${P.x | 0}->${to} risk=${risk.toFixed(2)} ` +
            s.G.map(e => `${e.x | 0}${e.dir > 0 ? '>' : '<'}w${e.wait.toFixed(1)}`).join(' ')
        // a guard walking away with room left before he turns: come up behind him and land on him
        const back = s.G.find(
          e =>
            !e.dead &&
            e.st === 'patrol' &&
            e.dir > 0 &&
            e.wait <= 0 &&
            e.x > P.x + 90 &&
            e.x - P.x < 420 &&
            !s.walls.some(q => q.up && (q.x - P.x) * (q.x - e.x) < 0) &&
            (e.b - e.x) / 72 > (e.x - P.x - 80) / 113 + 1 &&
            P.h <= 0
        )
        // where he will be caught, allowing for his own walking
        const meet = back ? P.x + 185 * ((back.x - P.x - 80) / 113 + 0.9) : 0
        const canJump = LV.unlock && LV.unlock.jump !== undefined && P.far >= LV.unlock.jump
        if (waited > 6 && back && canJump && risky(s, P.x, meet, 0, skip, 0.4, back) < 0.1) {
          prey = back
          waited = 0
          plan = null
        } else if (go && risk < dare) {
          waited = 0
          if (skip) w.boar()
          plan = to
        } else if (!here && !(wall && wall.x - P.x < 80)) {
          // caught in the open: the nearest clean hiding place, ahead or behind
          const near = zones
            .map(z => (z[0] + z[1]) / 2)
            .filter(
              x =>
                !spoiled(x) &&
                !(wall && x > wall.x) &&
                !(roof && x > roof[0]) &&
                risky(s, P.x, x, 0) < 0.1
            )
            .sort((a, b) => Math.abs(a - P.x) - Math.abs(b - P.x))[0]
          if (near !== undefined && Math.abs(near - P.x) > 6) {
            plan = near
            if (log) log.last = `   retreat t=${time.toFixed(1)} ${P.x | 0}->${near}`
          }
        }
      }
      const dir = plan && !P.dead ? Math.sign(plan - P.x) : 0
      if (plan && Math.abs(plan - P.x) < 4) plan = null
      // turn to face right without going anywhere
      if (tap > 0 && !dir) tap--
      w.key.right = dir > 0 || (tap > 0 && !dir) ? 1 : 0
      w.key.left = dir < 0 ? 1 : 0
      fences(w, s)
      walk(w)
    }
    w.key.right = w.key.left = 0
    return result(w, w.s.mode === 'end', time)
  }

  window.wbDare = w => {
    let time = 0,
      rush = null,
      rushT = 0
    for (; time < 600 && w.s.mode === 'play'; time += DT) {
      const s = w.s,
        P = s.P,
        LV = s.LV
      let move = 1,
        back = 0
      // the nearest living guard that could see or reach him
      const e = s.G.filter(
        e => !e.dead && P.h < 180 && !brick(s, e.x, P.x) && Math.abs(e.x - P.x) < 345
      ).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]
      const inZone =
        LV.zones.some((z, i) => !lit(LV, i) && P.x > z[0] + 8 && P.x < z[1] - 8) ||
        s.carts.some(c => P.x > c.x + 8 && P.x < c.x + c.w - 8)
      // which way he has to turn to face the guard. He turns as a person does, with a key, so
      // the turn is in the recording and the run plays back the same
      let face = 0
      if (e && !P.dead) {
        const gap = e.x - P.x,
          barred = s.walls.some(q => q.up && (q.x - P.x) * (q.x - e.x) < 0),
          toward = Math.sign(gap) || 1
        move = inZone ? 1 : 0 // stand in the open and let him shoot
        if (P.on === 0 && P.dir !== toward) face = toward
        if ((e.paid || 0) >= 2 && !inZone) {
          // two bullets dodged. Shoot him, or with no bullets left, land on him between his shots
          // a lit lamp between them would take the bullet
          const lamp = LV.zones.some((z, i) => {
            const x = (z[0] + z[1]) / 2
            return lit(LV, i) && (x - P.x) * (x - e.x) < 0
          })
          if ((P.ammo > 0 && !lamp) || barred || gap < 0) {
            if (P.on === 0 && P.aim <= 0.35 && P.ammo > 0 && P.dir === toward) w.shoot()
          } else if (rush === e) move = 1
          else {
            // no clear shot. Stand one jump away, and take the jump over his next bullet on to him
            // his bullets come too fast to react to from here, so jump just before he fires
            if (gap > 160) move = 1
            else if (gap < 135 && P.on === 0) back = 1
            if (e.cool < 0.15 && P.on >= 0 && gap < 320) {
              w.jump()
              if (gap > 124 && gap < 176) {
                rush = e
                rushT = time
                move = 1
                back = 0
              }
            }
          }
        }
        // from close up his bullets come too fast to react to, so jump just before he fires
        if (e.st === 'alert' && e.cool < 0.15 && P.on >= 0 && Math.abs(gap) < 345 && rush !== e)
          w.jump()
      }
      if (rush && (rush.dead || P.dead || (P.on === 0 && time > rushT + 0.3))) rush = null
      // too close to jump his bullet in time: back off until there is room
      // the same when he has a bullet ready and has only lost sight for a moment
      const crowd =
        e &&
        !P.dead &&
        rush !== e &&
        Math.abs(e.x - P.x) < ((e.paid || 0) < 2 ? 190 : e.cool <= 0 ? 250 : 0)
      if (crowd || back) move = 0
      // at the edge of a roof: do not drop on to a guard who has not fired twice yet
      const under = (LV.roofs || []).find(r => P.on > 100 && P.x > r[1] - 40)
      if (
        under &&
        s.G.some(g => !g.dead && (g.paid || 0) < 2 && Math.abs(g.x - under[1] - 40) < 300)
      )
        move = 0
      for (const b of s.shots)
        if (!rush && !b.mine && (b.x - P.x) * b.v < 0 && Math.abs(b.x - P.x) < 250 && P.on >= 0)
          w.jump()
      const wall = s.walls.find(q => q.up && q.x > P.x && q.x - P.x < 70)
      if (wall && wall.brick && P.boar >= 1 && !s.B) w.boar()
      // a door for the octopus or the bear, or a building for the deer: call once nobody is shooting
      const door = s.walls.find(q => q.up && q.kind && q.x > P.x && q.x - P.x < 420),
        roof = (LV.roofs || []).find(r => r[0] > P.x && r[0] - P.x < 300)
      if (!e && !s.Hp && !s.D && P.boar >= 1 && P.on === 0 && (door || roof)) {
        if (P.dir < 0) move = 1
        else w.boar()
      }
      crow(w, s)
      w.key.right = move && !P.dead ? 1 : 0
      w.key.left = (crowd || back) && !rush && e.x > P.x && P.x > 60 ? 1 : 0
      // one step of a key turns him. He moves less than a unit
      if (face && !w.key.right && !w.key.left && !P.dead) w.key[face > 0 ? 'right' : 'left'] = 1
      fences(w, s)
      walk(w)
    }
    w.key.right = w.key.left = 0
    return result(w, w.s.mode === 'end', time)
  }

  window.wbRide = (w, sprint = true) => {
    let time = 0
    for (; time < 200 && w.s.mode === 'ride'; time += DT) {
      const s = w.s,
        P = s.P,
        R = s.R,
        sp = R.charge > 0 ? 700 : 440
      for (const q of R.things) {
        const d = q.x - P.x
        if (q.off || P.h > 0) continue
        if (q.k === 'rail' && d > 0 && d < 62 + sp * 0.1) w.jump()
        if (q.k === 'wall' && d > 0 && d < 330 && R.cool <= 0) w.boar()
      }
      for (const b of s.shots)
        if (!b.gone && P.h <= 0 && b.x - P.x > 0 && b.x - P.x < 40 + (sp + 680) * 0.2) w.jump()
      const need = R.left ? true : R.sun > -1e8 && P.x - R.sun < 330
      if (sprint && need && R.cool <= 0 && !P.dead) w.boar()
      w.step(DT)
    }
    return result(w, w.s.mode === 'end', time)
  }
})()
