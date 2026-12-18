'use strict'

const data = window.portfolio
const find = selector => document.querySelector(selector)
const hero = find('.hero')
const telegram = name => 'https://t.me/' + encodeURIComponent(name.replace(/^@/, ''))
const links = {
  telegram: data.telegram && telegram(data.telegram),
  github: data.github && 'https://github.com/' + encodeURIComponent(data.github),
  discord: data.discord
}

function renderProfile() {
  document.title = data.name + ' — Info'
  document.querySelectorAll('[data-name]').forEach(el => el.textContent = data.name)
  find('.wordmark').onerror = () => find('#name').classList.add('plain')
  find('#name').classList.toggle('plain', data.name.toLowerCase() !== 'fakyk')
  find('#avatar').src = data.avatar
  find('#role').textContent = data.role
  find('#detail').textContent = data.detail
  find('#detail').hidden = !data.detail
  find('#nickname').textContent = '@' + data.telegram.replace(/^@/, '')
  find('#git-name').textContent = data.github
  find('#year').textContent = new Date().getFullYear()
  document.querySelectorAll('[data-link]').forEach(el => {
    const url = links[el.dataset.link]
    el.hidden = !url
    if (url) el.href = url
  })
  find('#telegram-row').hidden = !links.telegram
  find('#friends').hidden = !data.friends.length
  find('nav a[href="#friends"]').hidden = !data.friends.length
  if (!data.friends.length) {
    find('.scroll').href = '#contact'
    find('.scroll span:last-child').textContent = 'Contact'
  }
}

function renderFriend(friend) {
  const item = find('#friend').content.firstElementChild.cloneNode(true)
  item.href = telegram(friend.telegram)
  item.querySelector('strong').textContent = friend.name
  item.querySelector('small').textContent = '@' + friend.telegram.replace(/^@/, '')
  const portrait = item.querySelector('.portrait')
  portrait.textContent = friend.name[0]
  if (friend.avatar) {
    const img = new Image()
    img.alt = ''
    img.onload = () => portrait.replaceChildren(img)
    img.src = friend.avatar
  }
  find('#people').append(item)
}

renderProfile()
data.friends.forEach(renderFriend)

const menu = find('#menu')
const nav = find('#nav')
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
find('.header').addEventListener('focusout', event => {
  if (event.relatedTarget && !find('.header').contains(event.relatedTarget)) setMenu(false)
})
matchMedia('(max-width: 875px)').addEventListener('change', () => setMenu(false))

let toastTimer
function notify(message) {
  const toast = find('.toast')
  clearTimeout(toastTimer)
  toast.textContent = message
  toast.classList.add('show')
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500)
}
find('#copy-name').addEventListener('click', async () => {
  const label = find('#nickname')
  try {
    await navigator.clipboard.writeText(label.textContent)
    notify('Username copied')
    find('#copy-name use').setAttribute('href', '#check')
    setTimeout(() => find('#copy-name use').setAttribute('href', '#copy'), 2000)
  } catch {
    const range = document.createRange()
    range.selectNodeContents(label)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    notify('Username selected. Copy it to continue.')
  }
})

const film = find('#film')
const video = find('video')
const motion = find('#motion')
const toggle = find('#snow')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width:529px), (max-width:740px) and (min-height:511px)')
const craneButton = find('#crane')
const crane = makeCrane(craneButton)
const canvas = find('#snowfall')
const ctx = canvas.getContext('2d')
const flock = find('#flock')
const birds = flock.getContext('2d')
const scene = find('.scene')
const layers = [find('.sky'), find('.pagoda'), find('.trees')]
const aim = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }
const page = document.documentElement
let playing = false, inView = true, running = !reduced.matches
let snow = !reduced.matches, time = 0, last = 0, frame = 0, launch = -10
let width, height, flakes, skyWidth, skyHeight
film.hidden = !data.video
try {
  const saved = localStorage.getItem('fakyk.snow')
  if (saved !== null && !reduced.matches) snow = saved === 'on'
} catch {}

function setFilm(active) {
  playing = active
  film.setAttribute('aria-pressed', String(active))
  find('#film-text').textContent = active ? 'Show artwork' : 'Play video'
  find('#film use').setAttribute('href', active ? '#pause' : '#play')
  if (!active) {
    video.pause()
    hero.classList.remove('film-on')
    craneButton.disabled = false
  }
}
function videoError(error) {
  if (!playing || error.name === 'AbortError') return
  setFilm(false)
  notify('Video unavailable')
  sync()
}
video.addEventListener('error', videoError)
video.addEventListener('playing', () => {
  if (!playing) return
  hero.classList.add('film-on')
  craneButton.disabled = true
})
film.addEventListener('click', () => {
  if (playing) setFilm(false)
  else {
    if (!video.src || video.error) video.src = data.video
    video.muted = true
    running = true
    setFilm(true)
  }
  sync()
})

function fit(surface, context) {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.6)
  const w = surface.clientWidth, h = surface.clientHeight
  surface.width = Math.round(w * ratio)
  surface.height = Math.round(h * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  return [w, h]
}
function resize() {
  const screen = fit(canvas, ctx)
  width = screen[0]
  height = screen[1]
  const sky = fit(flock, birds)
  skyWidth = sky[0]
  skyHeight = sky[1]
  crane.resize()
  const count = Math.min(156, Math.max(48, Math.ceil(width * height / 8700)))
  flakes = Array.from({length: count}, (_, index) => {
    const depth = Math.random()
    return {
      x: Math.random() * width, y: Math.random() * height,
      size: index % 13 === 0 ? 3 + depth * 2.5 : .55 + depth ** 3 * 1.85,
      speed: 12 + depth * 33, phase: Math.random() * 6.28, alpha: .26 + depth * .58
    }
  })
  draw(0)
}
function drawFlake(flake, time) {
  const r = flake.size
  ctx.globalAlpha = flake.alpha * (.85 + .15 * Math.sin(time + flake.phase))
  ctx.beginPath()
  if (r < 3) {
    ctx.arc(flake.x, flake.y, r, 0, 2 * Math.PI)
    ctx.fill()
    return
  }
  ctx.save()
  ctx.translate(flake.x, flake.y)
  ctx.rotate(flake.phase + time * .32)
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.moveTo(0, 0)
    ctx.lineTo(0, r)
    ctx.moveTo(-r * .24, r * .76)
    ctx.lineTo(0, r * .53)
    ctx.lineTo(r * .24, r * .76)
  }
  ctx.stroke()
  ctx.restore()
}
function drawSnow(delta) {
  ctx.clearRect(0, 0, width, height)
  if (!snow) return
  ctx.fillStyle = ctx.strokeStyle = '#fff7ee'
  ctx.lineWidth = 1
  ctx.lineCap = 'round'
  for (const f of flakes) {
    f.y += delta * f.speed
    f.x += delta * (10 * Math.sin(f.phase + .8 * time) - 5 + mouse.x * f.size * 6)
    if (f.y > height + 7) {
      f.y = -7
      f.x = Math.random() * width
    }
    if (f.x < -7) f.x = width + 7
    if (f.x > width + 7) f.x = -7
    drawFlake(f, time)
  }
}

const formation = [[0,0,1], [-.037,-.021,.72], [-.079,-.033,.52], [-.041,.027,.57], [-.085,.039,.38]]
function drawBirds() {
  birds.clearRect(0, 0, skyWidth, skyHeight)
  const travel = (time / 32 + .18) % 1
  const scale = mobile.matches ? 1.28 : 1
  const center = (mobile.matches ? .05 + .89 * travel : .52 + .42 * travel) * skyWidth
  birds.globalAlpha = Math.min(1, travel * 12, (1-travel) * 12) * .92
  birds.fillStyle = '#200b14'
  formation.forEach(([dx,dy,k],i) => {
    const x = center + dx * scale * skyWidth
    const y = skyHeight * (.32 + dy + .018 * Math.cos(time * .6-i*.43) - .09 * Math.sin(travel * Math.PI))
    const w = Math.min(17, skyWidth * (mobile.matches ? .022 : .011)) * k
    const flap = .29 + .31 * Math.sin(time * 3.1 + i * 2.7)
    birds.beginPath()
    birds.moveTo(x-w,y-flap*w)
    birds.quadraticCurveTo(x-w*.5,y-flap*w*.88,x,y)
    birds.quadraticCurveTo(x+w*.4,y-flap*w*1.25,x+w,y-flap*w*1.1)
    birds.quadraticCurveTo(x+w*.42,y-flap*w*.65,x,y+w*.24)
    birds.quadraticCurveTo(x-w*.54,y-flap*w*.57,x-w,y-flap*w)
    birds.fill()
  })
}

function draw(delta) {
  time += delta
  const follow = 1 - Math.exp(-delta * 3.9)
  mouse.x += (aim.x - mouse.x) * follow
  mouse.y += (aim.y - mouse.y) * follow
  drawSnow(delta)
  if (playing) return
  const step = Math.max(0, Math.min((time - launch) / 3.4, 1))
  const flight = step * step * (3 - 2 * step)
  const loop = flight * Math.PI * 2
  const x = mouse.x + Math.sin(time * .23) * .28
  const y = mouse.y + Math.sin(time * .38) * .25
  const amplitude = mobile.matches ? 6 : 13
  const depth = [.13, .52, 1.18]
  for (let i = 0; i < layers.length; i++) {
    const d = amplitude * depth[i]
    layers[i].style.transform = 'translate3d(' + (-x*d).toFixed(2) + 'px,' + (-y*d*.64).toFixed(2) + 'px,0)'
  }
  const dx = -x * amplitude * 1.2 - skyWidth * (mobile.matches ? .072 : .062) * Math.sin(loop)
  const dy = -y * amplitude * .7 - skyHeight * .117 * (1 - Math.cos(loop))
  craneButton.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)'
  crane.render(time,delta,mouse,flight,!running)
  drawBirds()
}
function tick(ms) {
  frame = requestAnimationFrame(tick)
  if (ms - last < 1000/45 - 1) return
  draw(Math.min(.06, (ms-last)/1000))
  last = ms
}
function sync() {
  const visible = inView && !document.hidden
  const active = running && visible
  const label = running ? 'Pause animation' : 'Resume animation'
  page.classList.toggle('paused', !running)
  hero.classList.toggle('asleep', !visible)
  motion.setAttribute('aria-label', label)
  motion.title = label
  motion.querySelector('use').setAttribute('href', running ? '#pause' : '#play')
  toggle.setAttribute('aria-checked', String(snow))
  cancelAnimationFrame(frame)
  if (active) {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  if (!snow) ctx.clearRect(0, 0, width, height)
  if (playing && active && video.paused) video.play().catch(videoError)
  if (!active) video.pause()
}
craneButton.addEventListener('click', () => {
  if (time - launch < 3.4 && running) return
  launch = time
  if (!running) {
    running = true
    sync()
  }
})
motion.addEventListener('click', () => {
  running = !running
  sync()
})
toggle.addEventListener('click', () => {
  snow = !snow
  if (snow) running = true
  try { localStorage.setItem('fakyk.snow', snow ? 'on' : 'off') } catch {}
  sync()
})
hero.addEventListener('pointermove', e => {
  if (!running || e.pointerType === 'touch') return
  aim.x = 2 * e.clientX / width - 1
  aim.y = 2 * (e.clientY - hero.getBoundingClientRect().top) / height - 1
})
hero.addEventListener('pointerleave', () => { aim.x = aim.y = 0 })
reduced.addEventListener('change', e => {
  running = !e.matches
  if (e.matches) {
    snow = false
    setFilm(false)
  }
  sync()
})
resize()
sync()
const layout = new ResizeObserver(resize)
layout.observe(hero)
layout.observe(scene)
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting
  sync()
}).observe(hero)
document.addEventListener('visibilitychange', sync)

for (const link of document.querySelectorAll('.action, .row')) {
  link.addEventListener('pointermove', e => {
    if (!running || e.pointerType === 'touch') return
    const box = link.getBoundingClientRect()
    link.style.setProperty('--light-x', (e.clientX-box.left) + 'px')
    link.style.setProperty('--light-y', (e.clientY-box.top) + 'px')
  })
}
