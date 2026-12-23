// Adapted from AirControl Ready: open-before-pinch, hysteresis, anchored
// taps, palm-relative dragging, and speed-adaptive One Euro smoothing.
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))
const alpha = (frequency, dt) => 1 / (1 + 1 / (2 * Math.PI * frequency * dt))

export class Engine {
  sensitivity = 1
  center = [.5, .42]
  close = .30

  constructor(emit) {
    this.emit = emit
    this.reset()
  }

  reset() {
    if (this.last != null) this.emit('cancel', this.x, this.y)
    this.last = this.hold = this.scroll = this.candidate = this.sample = null
    this.armed = false
    this.speed = 0
    this.x = this.y = .5
  }

  calibrate() {
    this.reset()
    this.sample = []
  }

  feed(p, t, width = 640, height = 480) {
    if (this.last != null && t <= this.last) return
    const distance = (a,b) => Math.hypot((p[a].x-p[b].x)*width, (p[a].y-p[b].y)*height)
    const valid = p?.length === 21 && p.every(q => Number.isFinite(q?.x + q?.y))
    const scale = valid ? Math.max(distance(5,17), distance(0,9)) : 0
    const invalid = !valid || scale < height*.04
    if (invalid || (this.last != null && t - this.last > 350)) {
      const sampling = this.sample
      this.reset()
      if (sampling) this.sample = []
      if (invalid) return
    }
    const left = distance(4,8)/scale
    const right = distance(4,12)/scale
    const open = this.close + .18
    const extended = tip => distance(0,tip) > distance(0,tip-2)*1.12
    const index = p[8], palm = p[9]
    const first = this.last == null
    const dt = first ? .033 : clamp((t-this.last)/1000,.001,.2)
    this.last = t
    const send = (type,value) => this.emit(type,this.x,this.y,value)

    if (this.sample) {
      if (left < .55 || right < .55 || !extended(8)) {
        this.sample = []
        return
      }
      this.sample.push({t,x:index.x,y:index.y,left})
      if (t-this.sample[0].t >= 600 && this.sample.length >= 5) {
        const mean = key => this.sample.reduce((a,s)=>a+s[key],0)/this.sample.length
        this.center = [clamp(mean('x'),.3,.7),clamp(mean('y'),.25,.65)]
        this.close = clamp(mean('left')*.25,.23,.34)
        this.reset()
        send('calibrated')
      }
      return
    }

    const gain = this.sensitivity * 1.65
    let x = .5+(this.center[0]-index.x)*gain
    let y = .5+(index.y-this.center[1])*gain
    if (this.hold) {
      const h = this.hold
      if ((h.right ? right : left) >= open) {
        // As in AirControl Ready, include the interval before the first
        // released frame for short taps (two closed samples at 30 Hz).
        if (!h.confirmed && !h.releases && h.frames >= 2 && t-h.t >= 40) {
          h.confirmed = true
          send(h.right ? 'right' : 'down')
        }
        if (++h.releases < 2 && dt < .05) return
        this.hold = null
        if (h.confirmed && !h.right) send('up')
        this.armed = left >= open && right >= open
        return
      }
      h.releases = 0
      h.frames++
      if (!h.confirmed && t-h.t >= 40) {
        h.confirmed = true
        send(h.right ? 'right' : 'down')
      }
      if (h.right || t-h.t < 180) return
      x = h.x + (h.palm.x-palm.x)*gain
      y = h.y + (palm.y-h.palm.y)*gain
    } else {
      const vSign = extended(8) && extended(12) && !extended(16) && !extended(20)
      if (vSign && left > open && right > open) {
        this.candidate ??= t
        if (t-this.candidate >= 150) {
          this.scroll ??= {y:palm.y,scale}
          const delta = (palm.y-this.scroll.y)*height/this.scroll.scale
          if (Math.abs(delta) > .018) {
            this.scroll.y = palm.y
            if (Math.abs(delta)<.75) send('scroll',-delta*330)
          }
          return
        }
      } else {
        this.candidate = null
        this.scroll = null
      }
      if (left >= open && right >= open) this.armed = true
      const secondary = right < this.close && left >= open && extended(8)
      if (this.armed && (left < this.close || secondary)) {
        this.armed = false
        this.hold = {right:secondary,t,palm,x:this.x,y:this.y,releases:0,frames:1}
        this.candidate = null
        return
      }
    }

    x = clamp(x)
    y = clamp(y)
    const velocity = Math.hypot(x-this.x,y-this.y)/dt
    this.speed += alpha(1.5,dt)*(velocity-this.speed)
    const blend = first ? 1 : alpha(2+5*this.speed,dt)
    if (Math.hypot(x-this.x,y-this.y) > .003) {
      this.x += (x-this.x)*blend
      this.y += (y-this.y)*blend
    }
    send('move')
  }
}
