// End-to-end population regression, using the regional fixed step.
// Clearance uses the same station/offset proxy as ../test.cjs. It cannot
// check mesh intersections, local camera transforms, or field safety.
'use strict'
const assert = require('node:assert/strict')
const Population = require('../population.js')
const dt = .1
function run(kind, speed) {
  const world = new Population()
  const me = world.me
  me.kind = kind
  me.speed = speed
  world.seek(0)
  const nextTo = new Set(), kinds = new Set()
  let stopped = 0, longestStop = 0, slowed = 0, longestSlow = 0
  let minSpeed = speed, maxSpeed = speed, passedBy = 0, oncoming = 0
  let violations = 0, involvingMe = 0, first
  for (let i = 0; i < 8 * 3600 / dt && me.s < world.length; i++) {
    const start = me.s
    world.tick(dt)
    if (!(me.s >= start && me.s <= world.length)) throw Error('Invalid player station')
    minSpeed = Math.min(minSpeed, me.v)
    maxSpeed = Math.max(maxSpeed, me.v)
    stopped = me.v < .01 ? stopped + 1 : 0
    slowed = me.v < speed - .12 ? slowed + 1 : 0
    longestStop = Math.max(longestStop, stopped)
    longestSlow = Math.max(longestSlow, slowed)
    const all = world.all
    for (let j = 0; j < all.length; j++) {
      const a = all[j]
      if (!(Number.isFinite(a.s) && Number.isFinite(a.v) && a.v >= 0 && Number.isFinite(a.dist))) {
        throw Error(`Invalid motion at tick ${i}, rider ${a.id}`)
      }
      if (a.s < 0 || a.s > world.length) continue
      const gap = a.s - me.s
      if (a !== me && Math.abs(gap) < 8) {
        kinds.add(a.kind)
        nextTo.add(a.id)
        // A crossing of player station counts once, irrespective of frame rate.
        const before = a.s - a.v * dt * a.dir - start
        if (a.dir < 0 && gap < 0 && before >= 0) oncoming++
        if (a.dir > 0 && gap > 0 && before <= 0) passedBy++
      }
      // Ordered at tick start. Include a margin for relative travel within one step.
      for (let k = j + 1; k < all.length; k++) {
        const b = all[k]
        if (b.s - a.s > 6) break
        if (b.s < 0 || b.s > world.length || Math.abs(b.s - a.s) >= 2.45) continue
        const lateral = Math.abs(world.offset(b) - world.offset(a))
        if (lateral >= .96) continue
        violations++
        if (a === me || b === me) involvingMe++
        first ??= {tick: i+1, station: a.s, actors: [a.id,b.id], lateral}
      }
    }
  }
  const result = {
    kind, arrivalMetres: me.s, elapsedSeconds: +world.time.toFixed(1),
    minSpeed, maxSpeed, longestStopSec: longestStop/10, longestSlowSec: longestSlow/10,
    uniqueNeighborsWithin8m: nextTo.size, kinds: [...kinds],
    oncoming, passedBy, ...world.counts, clearanceSamplesFlagged: violations, involvingMe, first
  }
  console.log(JSON.stringify(result))
  assert.equal(me.s, 23893.902)
  assert.equal(kinds.size, 4)
  assert.equal(longestStop, 0)
  assert(oncoming && (kind === 'bike' ? world.counts.passes && world.counts.yields : passedBy))
  assert.equal(violations, 0)
}
run('bike', 6)
run('chair', 1.48)
