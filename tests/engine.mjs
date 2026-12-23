import assert from 'node:assert/strict'
import {Engine} from '../docs/engine.js'

const events = []
const engine = new Engine((...event) => events.push(event))
const hand = Array.from({length:21},()=>({x:.5,y:.6}))
hand[0].y=.85
hand[4]={x:.25,y:.42}
hand[8]={x:.5,y:.42}
hand[12]={x:.66,y:.35}
hand[16].y=hand[20].y=.43
let t=0
function frames(n, thumb=4, dy=0) {
  for (let i=0;i<n;i++) {
    const points=hand.map(p=>({...p,y:p.y+dy}))
    points[4]=points[thumb]
    engine.feed(points,t+=33,640,480)
  }
}
const count = name=>events.filter(e=>e[0]===name).length
frames(6,8)
assert.equal(count('down'),0)
frames(3); frames(1,8); frames(3)
assert.equal(count('down'),0)
frames(5,8); frames(2); frames(5,8); frames(2)
assert.equal(count('up'),2)
frames(5,12); frames(2)
assert.equal(count('right'),1)
frames(9,8); frames(4,8,.13)
assert.ok(engine.y>.58)
engine.feed(null,t+=33)
assert.equal(count('cancel'),1)
assert.equal(count('up'),2)
engine.calibrate()
frames(22)
assert.equal(count('calibrated'),1)
hand[16].y=hand[20].y=.7
frames(8); frames(2,4,-.04)
assert.equal(count('scroll'),1)
assert.ok(events.at(-1)[3]>0)
console.log('Gesture checks passed')
