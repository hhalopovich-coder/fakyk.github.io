'use strict'

function makeCrane(button) {
  const canvas = button.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const pi = Math.PI
  const { cos, sin, hypot } = Math
  let width, height, size, beat = 0, reach = 0, bank = 0
  const surface = [
    [255, 249, 227], [255, 209, 184], [240, 61, 60], [163, 13, 38], [236, 148, 137]
  ]

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const scale = Math.min(window.devicePixelRatio + 0.6, 2.5)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    size = button.clientWidth * .405
  }

  function render(t, delta, mouse, flight, calm) {
    if (!size || !width || !height) return
    const lift = sin(flight * pi)
    const response = 1 - Math.exp(-delta * 5.5)
    reach += ((button.matches(':hover, :focus-visible') && !calm ? 1 : 0) - reach) * response
    bank += (mouse.x - bank) * response
    beat += delta * (2.4 + reach * 2.8 + lift * 6)
    const wing = .49 + .50 * cos(beat) + .11 * sin(beat * 2) + .09 * lift
    const pitch = .19 + .055 * sin(t * .94) + .06 * mouse.y
    const yaw = .57 + .12 * sin(t * .7) + .20 * bank + .18 * reach + 2 * pi * flight
    const roll = -.055 + .06 * sin(beat - .5) + .22 * sin(2 * pi * flight)
    const cosY = cos(yaw), sinY = sin(yaw), cosP = cos(pitch), sinP = sin(pitch)
    const cosR = cos(roll), sinR = sin(roll)
    const zoom = size * (.99 + .08 * lift + .05 * reach)
    const cx = width * .5, cy = height * .582 + zoom * (.05 * cos(beat - .7) + .034 * sin(t))
    const mesh = []
    function vertex(x, y, z) {
      const a = cosY * x + sinY * z, b = cosY * z - sinY * x
      const c = cosP * y - sinP * b, depth = sinP * y + cosP * b
      const u = a * cosR - c * sinR, v = c * cosR + a * sinR
      const scale = zoom * 7.2 / (7.2 - depth)
      return { x: u, y: v, z: depth, u: cx + u * scale, v: cy - v * scale }
    }
    function face(a, b, c, color, shade = 1) {
      const ux = b.x-a.x, uy = b.y-a.y, uz = b.z-a.z
      const vx = c.x-a.x, vy = c.y-a.y, vz = c.z-a.z
      const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx
      const light = Math.abs(-.33*nx + .81*ny + .48*nz) / (hypot(nx,ny,nz) || 1)
      const tint = surface[color]
      const value = (.74 + light * .31) * shade
      const rgb = amount => 'rgb(' + tint.map((n, i) => Math.round(n * value * amount + (i === 0 ? 13 : 0))).join(',') + ')'
      mesh.push({a,b,c,light:rgb(1.1),dark:rgb(.86),depth:(a.z+b.z+c.z)/3})
    }
    const breast = vertex(-.39,-.02,0), keel = vertex(-.11,-.28,0)
    const back = vertex(.04,.31,0), rump = vertex(.41,-.02,0)
    const tail = vertex(1.18,.59,0), joint = vertex(-.84,.62,0)
    const beak = vertex(-1.24,.39,0), chin = vertex(-.81,.47,0)
    for (const side of [-1,1]) {
      const waist = vertex(.05,-.09,side*.29)
      const chest = vertex(-.33,.08,side*.11)
      const hip = vertex(.34,.07,side*.11)
      const nape = vertex(-.67,.58,side*.059)
      const fold = vertex(-.69,.44,side*.045)
      face(keel,breast,waist,2)
      face(keel,rump,waist,3)
      face(breast,waist,chest,1)
      face(waist,rump,hip,4)
      face(chest,hip,waist,1)
      face(chest,back,hip,0)
      face(rump,back,hip,1)
      face(chest,breast,back,0)
      face(hip,tail,rump,2)
      face(hip,tail,back,0)
      face(joint,chest,breast,1)
      face(joint,chest,nape,0)
      face(chest,fold,nape,4)
      face(beak,joint,nape,0)
      face(beak,chin,nape,2)
      face(chin,fold,nape,1)
      function wingPoint(x, span, crease) {
        const angle = wing + side * .055 * sin(beat)
        return vertex(x, .075 + span * sin(angle) + crease * cos(angle), side * (.11 + span * cos(angle) - crease * sin(angle)))
      }
      const tip = wingPoint(.24,1.32,.02)
      const middle = wingPoint(.03,.43,.084)
      const crease = wingPoint(.31,.41,-.035)
      face(chest,hip,middle,0)
      face(chest,middle,tip,0,1.06)
      face(middle,crease,tip,1)
      face(crease,middle,hip,4)
      face(hip,crease,tip,2)
    }
    ctx.clearRect(0,0,width,height)
    ctx.lineJoin = 'round'
    ctx.lineWidth = .65
    mesh.sort((a,b) => a.depth - b.depth)
    for (const {a,b,c,light,dark} of mesh) {
      const paint = ctx.createLinearGradient(a.u,a.v,c.u,c.v)
      paint.addColorStop(0,dark)
      paint.addColorStop(1,light)
      ctx.strokeStyle = ctx.fillStyle = paint
      ctx.beginPath()
      ctx.moveTo(a.u,a.v)
      ctx.lineTo(b.u,b.v)
      ctx.lineTo(c.u,c.v)
      ctx.closePath()
      ctx.stroke()
      ctx.fill()
    }
  }
  resize()
  return { render, resize }
}
