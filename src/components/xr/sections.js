import * as THREE from 'three'
import {
  C,
  CARD_TONES,
  DIST,
  EYE,
  PX,
  SANS,
  SCRIPT,
  easeInOut,
  easeOut,
  framedMesh,
  hoverable,
  imageCanvas,
  imageMesh,
  isLight,
  loadImage,
  mix,
  paperCanvas,
  pillCanvas,
  placeOnArc,
  plane,
  playCanvas,
  roundRect,
  setAlpha,
  silhouette,
  textMesh,
} from './kit.js'
import { brandTheme } from './studio.js'

const BUILDERS = {}

export async function buildSection(sec, ctx) {
  const group = new THREE.Group()
  group.visible = false
  const items = []
  const interactive = []
  const add = (obj, { delay } = {}) => {
    if (!obj) return null
    obj.userData.rest = obj.position.clone()
    obj.userData.restQ = obj.quaternion.clone()
    obj.userData.delay = delay
    group.add(obj)
    items.push(obj)
    return obj
  }
  const heading = (eyebrow, title, y = EYE + 0.95) => {
    const t = textMesh({ eyebrow, title, titleSize: 110, width: 1800, align: 'center' })
    placeOnArc(t, 0, y)
    return add(t)
  }

  if (sec.kind === 'intro') {
    const theme = sec.palette?.length ? brandTheme(sec.palette) : null
    if (theme) sec.onEnter = () => ctx.room.setTheme(theme, 1.8)
    const t = textMesh({ eyebrow: sec.eyebrow, title: sec.title, titleSize: 180, body: sec.body, bodySize: 44, width: 1150 })
    placeOnArc(t, -0.72, EYE + 0.08)
    add(t)
    if (sec.cover) {
      const img = await imageMesh(sec.cover, { width: 1.25, height: 1.0, radius: 34 })
      if (img) {
        placeOnArc(img, 0.82, EYE + 0.05)
        img.rotateZ(-0.035)
        add(img)
      }
    }
    const hint = textMesh({ body: ctx.hint, bodySize: 34, width: 1400, align: 'center' })
    placeOnArc(hint, 0, EYE - 0.72)
    add(hint)
  }

  if (sec.kind === 'text') {
    const t = textMesh({ eyebrow: sec.eyebrow, title: sec.title, titleSize: 100, body: sec.body, bodySize: 38, width: 1050 })
    placeOnArc(t, -0.78, EYE + 0.12)
    add(t)
    const cards = (sec.cards ?? []).slice(0, 4)
    const colW = 0.77
    for (let i = 0; i < cards.length; i++) {
      const [bg, fg] = sec.tones?.[i] ?? CARD_TONES[i % CARD_TONES.length]
      const card = textMesh({ title: cards[i].title, titleSize: 56, body: cards[i].body, bodySize: 34, width: 600, pad: 44, bg, fg, eyebrowColor: fg })
      const col = i % 2
      const row = Math.floor(i / 2)
      placeOnArc(card, 0.5 + col * (colW + 0.06), EYE + 0.38 - row * 0.66)
      card.rotateZ((col ? 1 : -1) * 0.012)
      add(card)
      hoverable(card)
      interactive.push(card)
    }
    if (!cards.length && sec.image) {
      const img = await imageMesh(sec.image, { width: 1.4, height: 1.2 })
      if (img) {
        placeOnArc(img, 0.9, EYE + 0.1)
        add(img)
      }
    }
  }

  if (sec.kind === 'personas') {
    heading(sec.eyebrow, sec.title)
    const list = sec.personas.slice(0, 3)
    const w = list.length > 2 ? 0.92 : 1.05
    list.forEach((ps, i) => {
      const [bg, fg] = CARD_TONES[(i + 1) % CARD_TONES.length]
      const card = textMesh({
        eyebrow: ps.role,
        eyebrowColor: C.burgundy,
        title: ps.name,
        titleSize: 76,
        body: [ps.bio, ps.goals && `Goals: ${ps.goals}`, ps.pain && `Pain points: ${ps.pain}`].filter(Boolean).join('  '),
        bodySize: 33,
        width: Math.round(w / PX),
        pad: 48,
        bg,
        fg,
      })
      placeOnArc(card, (i - (list.length - 1) / 2) * (w + 0.1), EYE - 0.05)
      add(card)
      hoverable(card)
      interactive.push(card)
    })
    if (sec.takeaway) {
      const t = textMesh({ body: `“${sec.takeaway}”`, bodySize: 36, width: 1600, align: 'center' })
      placeOnArc(t, 0, EYE - 0.8)
      add(t)
    }
  }

  if (sec.kind === 'journey') {
    heading(sec.eyebrow, sec.title)
    const steps = sec.steps.slice(0, 6)
    const w = steps.length > 4 ? 0.62 : 0.75
    steps.forEach((s, i) => {
      const [bg, fg] = CARD_TONES[i % CARD_TONES.length]
      const card = textMesh({ number: s.number, eyebrowColor: C.mandarine, title: s.title, titleSize: 56, body: s.body, bodySize: 31, width: Math.round(w / PX), pad: 44, bg, fg })
      placeOnArc(card, (i - (steps.length - 1) / 2) * (w + 0.08), EYE + 0.02 - (i % 2) * 0.08)
      card.rotateZ((i % 2 ? 1 : -1) * 0.015)
      add(card)
      hoverable(card)
      interactive.push(card)
    })
    if (sec.body) {
      const t = textMesh({ body: sec.body, bodySize: 35, width: 1600, align: 'center' })
      placeOnArc(t, 0, EYE - 0.82)
      add(t)
    }
  }

  if (sec.kind === 'design') {
    heading(sec.eyebrow, sec.title)
    const swatches = sec.palette.slice(0, 8)
    swatches.forEach((hex, i) => {
      const c = document.createElement('canvas')
      c.width = c.height = 260
      const g = c.getContext('2d')
      g.fillStyle = hex
      g.beginPath()
      g.arc(130, 130, 120, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = 'rgba(248,239,230,0.35)'
      g.lineWidth = 4
      g.stroke()
      g.font = SANS(30)
      g.fillStyle = isLight(hex) ? C.cocoa : C.cream
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(hex.toUpperCase(), 130, 132)
      const dot = plane(c, 0.3)
      placeOnArc(dot, (i - (swatches.length - 1) / 2) * 0.36, EYE + 0.3)
      add(dot)
      hoverable(dot, 1.15)
      interactive.push(dot)
    })
    sec.fonts.slice(0, 2).forEach((f, i) => {
      const t = textMesh({ eyebrow: i ? 'Secondary font' : 'Primary font', eyebrowColor: C.blush, title: f.name, titleSize: 100, titleFont: (s) => `${s}px "${f.name}", "Instrument Serif", serif`, body: f.usage, bodySize: 34, width: 850 })
      placeOnArc(t, (i ? 1 : -1) * 0.6, EYE - 0.42)
      add(t)
    })
  }

  if (sec.kind === 'screens') {
    heading(sec.eyebrow, sec.title, EYE + 0.85)
    const shots = sec.screens.slice(0, 12)
    const meshes = (await Promise.all(shots.map((s) => imageMesh(s.url, { height: 0.95, width: 1.35, radius: 26 })))).filter(Boolean)
    const total = meshes.reduce((t, m) => t + m.userData.size[0], 0) + (meshes.length - 1) * 0.12
    let x = -total / 2
    meshes.forEach((m) => {
      const w = m.userData.size[0]
      placeOnArc(m, x + w / 2, EYE - 0.08)
      x += w + 0.12
      add(m)
      hoverable(m, 1.07, 0.12)
      m.userData.onClick = () => ctx.focus(m)
      interactive.push(m)
    })
    const hint = textMesh({ body: 'Turn around to see every screen · point at one and press the trigger to look closer', bodySize: 32, width: 1500, align: 'center' })
    placeOnArc(hint, 0, EYE - 0.78)
    add(hint)
  }

  if (sec.kind === 'video') {
    heading(sec.eyebrow, sec.title, EYE + 0.85)
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.playsInline = true
    video.loop = true
    video.preload = 'auto'
    video.src = sec.url
    await new Promise((res) => {
      video.addEventListener('loadedmetadata', res, { once: true })
      video.addEventListener('error', res, { once: true })
      setTimeout(res, 6000)
    })
    if (video.videoWidth) {
      const ratio = video.videoWidth / video.videoHeight
      const w = Math.min(2.3, 1.3 * ratio)
      const screen = plane(video, w)
      const frame = new THREE.Mesh(
        new THREE.PlaneGeometry(w + 0.06, (w / ratio) + 0.06),
        new THREE.MeshBasicMaterial({ color: C.cream, transparent: true }),
      )
      frame.material.userData.base = 1
      frame.position.z = -0.004
      const holder = new THREE.Group()
      holder.add(frame, screen)
      const playIcon = playCanvas()
      const play = plane(playIcon, 0.36)
      play.position.z = 0.01
      holder.add(play)
      placeOnArc(holder, 0, EYE - 0.02)
      add(holder)
      const toggle = () => {
        if (video.paused) {
          video.muted = false
          video.play().catch(() => {
            video.muted = true
            video.play().catch(() => {})
          })
        } else video.pause()
      }
      video.addEventListener('play', () => (play.visible = false))
      video.addEventListener('pause', () => (play.visible = true))
      holder.userData.onClick = toggle
      hoverable(holder, 1.02)
      interactive.push(holder)
      sec.onEnter = () => {
        video.currentTime = 0
        toggle()
      }
      sec.onLeave = () => video.pause()
      ctx.cleanups.push(() => {
        video.pause()
        video.removeAttribute('src')
        video.load()
      })
      const hint = textMesh({ body: 'Point at the video and press the trigger to pause or play', bodySize: 32, width: 1400, align: 'center' })
      placeOnArc(hint, 0, EYE - 0.85)
      add(hint)
    }
  }

  if (sec.kind === 'outro') {
    const t = textMesh({ title: sec.title, titleSize: 160, body: sec.body, bodySize: 42, width: 1700, align: 'center' })
    placeOnArc(t, 0, EYE + 0.35)
    add(t)
    const again = plane(pillCanvas('Start again', { bg: C.cream, fg: C.cocoa }), 0.46)
    placeOnArc(again, -0.3, EYE - 0.35)
    again.userData.onClick = () => ctx.goTo(0)
    hoverable(again, 1.08)
    add(again)
    interactive.push(again)
    const leave = plane(pillCanvas('Leave VR', { bg: C.mandarine, fg: C.cream }), 0.42)
    placeOnArc(leave, 0.3, EYE - 0.35)
    leave.userData.onClick = () => ctx.end()
    hoverable(leave, 1.08)
    add(leave)
    interactive.push(leave)
  }

  const kit = { group, items, interactive, add, heading }
  if (BUILDERS[sec.kind]) await BUILDERS[sec.kind](sec, ctx, kit)

  items.forEach((o, i) => (o.userData.delay ??= i * 0.12))
  return { ...sec, group, items, interactive }
}


const CANVAS_TONE = '#fbf4ea'

BUILDERS.brief = async (sec, ctx, { add }) => {
  const note = plane(paperCanvas({ title: sec.title ?? 'Brief & audience', body: sec.body, width: 1000, ink: C.burgundy }))
  placeOnArc(note, -0.55, EYE + 0.05)
  note.rotateZ(0.02)
  add(note)
  if (sec.note) {
    const sticky = plane(paperCanvas({ script: sec.noteTitle ?? 'Mission', body: sec.note, width: 720, paper: '#ffe9a6', ink: C.cocoa }))
    placeOnArc(sticky, 0.78, EYE + 0.18)
    sticky.rotateZ(-0.05)
    add(sticky)
  }
}

BUILDERS.concept = async (sec, ctx, { add, interactive }) => {
  const t = textMesh({ eyebrow: 'Concept', eyebrowColor: ctx.accent(), title: sec.title ?? 'The idea', titleSize: 100, body: sec.body, bodySize: 36, width: 1050 })
  placeOnArc(t, -0.78, EYE + 0.12)
  add(t)
  const imgs = (sec.images ?? []).slice(0, 3)
  for (let i = 0; i < imgs.length; i++) {
    const m = await polaroid(imgs[i], 0.62)
    if (!m) continue
    placeOnArc(m, 0.35 + i * 0.5, EYE + 0.15 - (i % 2) * 0.18)
    m.rotateZ([0.06, -0.05, 0.03][i])
    add(m)
    hoverable(m, 1.08, 0.1)
    m.userData.onClick = () => ctx.focus(m)
    interactive.push(m)
  }
}

async function polaroid(url, width) {
  const img = await loadImage(url)
  if (!img) return null
  const r = img.naturalWidth / img.naturalHeight
  const pw = 600
  const ph = Math.round(pw / r)
  const c = document.createElement('canvas')
  c.width = pw + 80
  c.height = ph + 170
  const g = c.getContext('2d')
  g.shadowColor = 'rgba(0,0,0,0.35)'
  g.shadowBlur = 24
  g.shadowOffsetY = 10
  g.fillStyle = CANVAS_TONE
  g.fillRect(20, 20, pw + 40, ph + 130)
  g.shadowColor = 'transparent'
  g.drawImage(img, 40, 40, pw, ph)
  g.fillStyle = 'rgba(255,241,210,0.85)'
  g.save()
  g.translate(c.width / 2, 22)
  g.rotate(-0.05)
  g.fillRect(-70, -16, 140, 38)
  g.restore()
  const m = plane(c, width)
  m.userData.size = [width, (width * c.height) / c.width]
  return m
}

BUILDERS.logo = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'Logo system', sec.title ?? 'Watch it come together', EYE + 0.95)
  const img = sec.primary ? await loadImage(sec.primary) : null
  if (img) {
    const r = img.naturalWidth / img.naturalHeight
    const W = Math.min(1.5, 0.95 * r)
    const H = W / r
    const tex = new THREE.Texture(imageCanvas(img, 1800))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    const cols = Math.max(4, Math.min(8, Math.round(6 * Math.sqrt(r))))
    const rows = Math.max(3, Math.round(cols / r))
    const board = new THREE.Group()
    placeOnArc(board, 0, EYE + 0.12)
    const tiles = []
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const geo = new THREE.PlaneGeometry(W / cols, H / rows)
        const uv = geo.attributes.uv
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i)) / cols, 1 - (y + 1 - uv.getY(i)) / rows)
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        mat.userData.base = 1
        const m = new THREE.Mesh(geo, mat)
        const home = new THREE.Vector3(-W / 2 + (x + 0.5) * (W / cols), H / 2 - (y + 0.5) * (H / rows), 0)
        m.userData.home = home
        m.userData.from = new THREE.Vector3((Math.random() - 0.5) * 3.2, (Math.random() - 0.5) * 1.8, 0.4 + Math.random() * 0.9)
        m.userData.spin = (Math.random() - 0.5) * 2.4
        board.add(m)
        tiles.push(m)
      }
    const whole = plane(imageCanvas(img, 1800), W)
    whole.visible = false
    board.add(whole)
    let last = 0
    board.userData.enter = () => {
      board.visible = true
      board.position.copy(board.userData.rest)
      whole.visible = false
      last = 0
      tiles.forEach((m, i) => {
        m.visible = true
        m.position.copy(m.userData.from)
        m.rotation.z = m.userData.spin
        setAlpha(m, 0)
        ctx.tween({
          dur: 1.4,
          delay: 0.25 + (i % cols) * 0.06 + Math.floor(i / cols) * 0.09 + Math.random() * 0.15,
          ease: easeInOut,
          update: (e) => {
            m.position.lerpVectors(m.userData.from, m.userData.home, e)
            m.rotation.z = m.userData.spin * (1 - e)
            setAlpha(m, Math.min(1, e * 2))
          },
          done: () => {
            if (++last < tiles.length) return
            setAlpha(whole, 1)
            tiles.forEach((t) => (t.visible = false))
          },
        })
      })
    }
    add(board, { delay: 0 })
    board.userData.size = [W, H]
    hoverable(board, 1.04, 0.08)
    board.userData.onClick = () => ctx.focus(board)
    interactive.push(board)
  }
  const extras = [
    ['Variations', sec.variations],
    ['Colour variations', sec.colorVariations],
    ['Clear space', sec.clearSpace],
  ].filter(([, u]) => u)
  for (let i = 0; i < extras.length; i++) {
    const [label, url] = extras[i]
    const m = await imageMesh(url, { width: 0.7, height: 0.48, radius: 18 })
    if (!m) continue
    const holder = new THREE.Group()
    holder.add(m)
    const cap = textMesh({ body: label, bodySize: 30, width: 600, align: 'center' })
    cap.position.y = -m.userData.size[1] / 2 - 0.06
    holder.add(cap)
    holder.userData.size = m.userData.size
    placeOnArc(holder, (i - (extras.length - 1) / 2) * 0.82, EYE - 0.62)
    add(holder, { delay: 2.3 + i * 0.18 })
    hoverable(holder, 1.06, 0.1)
    holder.userData.onClick = () => ctx.focus(holder)
    interactive.push(holder)
  }
}

BUILDERS.palette = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'Colour & type', sec.title ?? 'Paint the room', EYE + 0.95)
  const cols = (sec.palette ?? []).slice(0, 8)
  const w = 0.26
  cols.forEach((hex, i) => {
    const c = document.createElement('canvas')
    c.width = 300
    c.height = 520
    const g = c.getContext('2d')
    g.shadowColor = 'rgba(0,0,0,0.35)'
    g.shadowBlur = 18
    g.shadowOffsetY = 8
    g.fillStyle = CANVAS_TONE
    roundRect(g, 20, 14, 260, 480, 22)
    g.fill()
    g.shadowColor = 'transparent'
    g.fillStyle = hex
    roundRect(g, 34, 28, 232, 340, 14)
    g.fill()
    g.fillStyle = C.cocoa
    g.font = SANS(34)
    g.textAlign = 'center'
    g.fillText(hex.toUpperCase(), 150, 420)
    g.font = SANS(22)
    g.globalAlpha = 0.6
    g.fillText('paint the room', 150, 462)
    const chip = plane(c, w)
    placeOnArc(chip, (i - (cols.length - 1) / 2) * (w + 0.06), EYE + 0.22)
    chip.rotateZ((i % 2 ? 1 : -1) * 0.03)
    add(chip)
    hoverable(chip, 1.12, 0.12)
    chip.userData.onClick = () => {
      const wall = isLight(hex) ? mix(hex, '#120a06', 0.62) : mix(hex, '#120a06', 0.35)
      ctx.room.setTheme({ wall, wallTop: mix(wall, '#000000', 0.45), floor: mix(wall, '#000000', 0.25), rug: hex, accent: hex }, 1.1)
    }
    interactive.push(chip)
  })
  ;(sec.fonts ?? []).slice(0, 2).forEach((f, i) => {
    const t = textMesh({ eyebrow: i ? 'Secondary font' : 'Primary font', eyebrowColor: ctx.accent(), title: f.name, titleSize: 96, titleFont: (s) => `${s}px "${f.name}", "Instrument Serif", serif`, body: f.usage, bodySize: 32, width: 850 })
    placeOnArc(t, (i ? 1 : -1) * 0.6, EYE - 0.5)
    add(t)
  })
  sec.onLeave = () => ctx.room.setTheme(brandTheme(sec.palette ?? []), 1.2)
}

BUILDERS.patterns = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'Patterns & assets', sec.title ?? 'The brand all around you', EYE + 0.95)
  const list = (sec.assets ?? []).slice(0, 4)
  const w = list.length > 3 ? 0.62 : 0.78
  const walls = list.filter((a) => a.wallpaper).map((a) => a.url)
  for (let i = 0; i < list.length; i++) {
    const m = await framedMesh(list[i].url, { width: w, height: 0.62, frame: ctx.accent(), mat: CANVAS_TONE })
    if (!m) continue
    const holder = new THREE.Group()
    holder.add(m)
    const cap = textMesh({ body: list[i].label, bodySize: 30, width: 600, align: 'center' })
    cap.position.y = -m.userData.size[1] / 2 - 0.07
    holder.add(cap)
    holder.userData.size = m.userData.size
    placeOnArc(holder, (i - (list.length - 1) / 2) * (w + 0.16), EYE + 0.05)
    holder.rotateZ((i % 2 ? 1 : -1) * 0.02)
    add(holder)
    hoverable(holder, 1.07, 0.1)
    holder.userData.onClick = () => (list[i].wallpaper ? ctx.room.setWallpaper(list[i].url) : ctx.focus(holder))
    interactive.push(holder)
  }
  const hint = textMesh({ body: walls.length ? 'Point at a pattern and press the trigger to wallpaper the room' : 'Point at a piece and press the trigger to look closer', bodySize: 32, width: 1500, align: 'center' })
  placeOnArc(hint, 0, EYE - 0.72)
  add(hint)
  let timer = null
  sec.onEnter = () => {
    if (!walls.length) return
    let k = 0
    ctx.room.setWallpaper(walls[0])
    if (walls.length > 1) timer = setInterval(() => ctx.room.setWallpaper(walls[++k % walls.length]), 4500)
  }
  sec.onLeave = () => {
    clearInterval(timer)
    ctx.room.setWallpaper(null)
  }
  ctx.cleanups.push(() => clearInterval(timer))
}

BUILDERS.shop = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'Out in the world', sec.title ?? 'Welcome to the pop-up shop', EYE + 1.05)
  const list = (sec.images ?? []).slice(0, 6)
  const n = list.length
  const span = Math.min(2.9, 0.72 * n)
  const accent = ctx.accent()
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1)
    const stand = new THREE.Group()
    const h = 1.0 + (i % 2) * 0.1
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, h, 40), new THREE.MeshBasicMaterial({ color: i % 2 ? mix(accent, '#ffffff', 0.25) : accent, transparent: true }))
    col.material.userData.base = 1
    col.position.y = h / 2
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 40), new THREE.MeshBasicMaterial({ color: CANVAS_TONE, transparent: true }))
    top.material.userData.base = 1
    top.position.y = h + 0.02
    stand.add(col, top)
    const a = x / 2.0
    stand.position.set(Math.sin(a) * 2.0, 0, -Math.cos(a) * 2.0)
    stand.lookAt(0, 0, 0)
    add(stand)
    const item = await imageMesh(list[i], { width: 0.6, height: 0.55, radius: 20 })
    if (!item) continue
    const ih = item.userData.size[1]
    item.position.set(stand.position.x * 0.98, h + 0.06 + ih / 2, stand.position.z * 0.98)
    item.lookAt(0, item.position.y, 0)
    item.material.side = THREE.DoubleSide
    add(item, { delay: 0.5 + i * 0.12 })
    hoverable(item, 1.1, 0.05)
    item.userData.grab = true
    item.userData.spin = (i % 2 ? 1 : -1) * 0.25
    item.userData.onClick = () => ctx.focus(item)
    interactive.push(item)
  }
  const hint = textMesh({ body: ctx.session ? 'Point at a product, hold the trigger to pick it up and turn it in your hand' : 'Click a product to pick it up · drag to turn it', bodySize: 32, width: 1500, align: 'center' })
  placeOnArc(hint, 0, EYE + 0.62)
  add(hint)
}

function spotlight(width, height) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, 'rgba(255,241,210,0.55)')
  grad.addColorStop(1, 'rgba(255,241,210,0)')
  g.fillStyle = grad
  g.beginPath()
  g.moveTo(110, 0)
  g.lineTo(146, 0)
  g.lineTo(256, 512)
  g.lineTo(0, 512)
  g.closePath()
  g.fill()
  const tex = new THREE.CanvasTexture(c)
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  mat.userData.base = 0.7
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat)
  const pool = document.createElement('canvas')
  pool.width = pool.height = 256
  const p = pool.getContext('2d')
  const rg = p.createRadialGradient(128, 128, 10, 128, 128, 128)
  rg.addColorStop(0, 'rgba(255,241,210,0.35)')
  rg.addColorStop(1, 'rgba(255,241,210,0)')
  p.fillStyle = rg
  p.fillRect(0, 0, 256, 256)
  const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pool), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  poolMat.userData.base = 1
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.4, width * 1.4), poolMat)
  return { beam, glow }
}

BUILDERS.gallery = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'The exhibition', sec.title, EYE + 1.0)
  const list = (sec.images ?? []).slice(0, 8)
  const big = list.length <= 3
  const h = big ? 1.05 : 0.82
  const pieces = (await Promise.all(list.map((im) => framedMesh(im.url, { height: h, width: big ? 1.3 : 0.95 })))).filter(Boolean)
  const gap = 0.32
  const total = pieces.reduce((t, p) => t + p.userData.size[0], 0) + gap * (pieces.length - 1)
  let x = -total / 2
  pieces.forEach((p, i) => {
    const w = p.userData.size[0]
    const holder = new THREE.Group()
    const { beam, glow } = spotlight(w * 1.25, 1.1)
    glow.position.z = -0.01
    beam.position.set(0, p.userData.size[1] / 2 + 0.25, 0.08)
    holder.add(glow, p, beam)
    const label = textMesh({ title: list[i].label && !/^(image|img|photo|view)\s*\d*$/i.test(list[i].label.trim()) ? list[i].label : `Piece ${String(i + 1).padStart(2, '0')}`, titleSize: 40, body: sec.project, bodySize: 24, width: 420, pad: 26, bg: CANVAS_TONE, fg: C.cocoa, radius: 10 })
    label.position.set(w / 2 - 0.12, -p.userData.size[1] / 2 - 0.1, 0.01)
    label.scale.setScalar(0.75)
    holder.add(label)
    holder.userData.size = p.userData.size
    placeOnArc(holder, x + w / 2, EYE - 0.02, DIST + 0.25)
    x += w + gap
    add(holder)
    hoverable(holder, 1.04, 0.12)
    holder.userData.onClick = () => ctx.focus(holder)
    interactive.push(holder)
  })
  const hint = textMesh({ body: 'Walk along the wall with your eyes · point at a piece and press the trigger to look closer', bodySize: 30, width: 1600, align: 'center' })
  placeOnArc(hint, 0, EYE - 0.82)
  add(hint)
}

BUILDERS.feed = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'On the feed', sec.title, EYE + 1.0)
  const imgs = (await Promise.all((sec.images ?? []).slice(0, 12).map((im) => loadImage(im.url)))).filter(Boolean)
  const SW = 600
  const SH = 1240
  const postW = 560
  const header = 86
  const actions = 74
  const posts = imgs.map((img) => {
    const h = Math.round((postW * img.naturalHeight) / img.naturalWidth)
    return { img, h: header + h + actions }
  })
  const totalH = posts.reduce((t, p) => t + p.h + 24, 120)
  const screen = document.createElement('canvas')
  screen.width = SW
  screen.height = SH
  const sg = screen.getContext('2d')
  const tex = new THREE.CanvasTexture(screen)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  let offset = 0
  let auto = true
  const draw = () => {
    sg.fillStyle = '#fffaf4'
    sg.fillRect(0, 0, SW, SH)
    let y = 110 - offset
    posts.forEach((p) => {
      if (y + p.h > 0 && y < SH) {
        sg.fillStyle = ctx.accent()
        sg.beginPath()
        sg.arc(50, y + 42, 26, 0, Math.PI * 2)
        sg.fill()
        sg.fillStyle = C.cocoa
        sg.font = SANS(26)
        sg.textBaseline = 'middle'
        sg.fillText(sec.handle ?? 'maryamwessam', 92, y + 42)
        sg.drawImage(p.img, 20, y + header, postW, p.h - header - actions)
        sg.strokeStyle = C.cocoa
        sg.lineWidth = 4
        const iy = y + p.h - actions / 2
        heart(sg, 50, iy, 16, C.mandarine)
        sg.beginPath()
        sg.arc(110, iy, 15, 0, Math.PI * 2)
        sg.stroke()
        sg.beginPath()
        sg.moveTo(150, iy + 12)
        sg.lineTo(180, iy - 14)
        sg.lineTo(158, iy - 6)
        sg.closePath()
        sg.stroke()
      }
      y += p.h + 24
    })
    sg.fillStyle = '#fffaf4'
    sg.fillRect(0, 0, SW, 100)
    sg.fillStyle = C.cocoa
    sg.font = SCRIPT(54)
    sg.textBaseline = 'middle'
    sg.fillText(sec.app ?? 'feed', 30, 56)
    tex.needsUpdate = true
  }
  draw()
  const phoneW = 0.62
  const phoneH = (phoneW * (SH + 90)) / (SW + 60)
  const body = document.createElement('canvas')
  body.width = SW + 60
  body.height = SH + 90
  const bg = body.getContext('2d')
  bg.shadowColor = 'rgba(0,0,0,0.5)'
  bg.shadowBlur = 30
  bg.fillStyle = '#140904'
  roundRect(bg, 6, 6, body.width - 12, body.height - 12, 80)
  bg.fill()
  bg.shadowColor = 'transparent'
  bg.fillStyle = '#000'
  roundRect(bg, body.width / 2 - 70, 26, 140, 34, 17)
  bg.fill()
  const phone = new THREE.Group()
  const shell = plane(body, phoneW)
  shell.position.z = -0.004
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  mat.userData.base = 1
  const scr = new THREE.Mesh(new THREE.PlaneGeometry((phoneW * SW) / (SW + 60), (phoneW * SH) / (SW + 60)), mat)
  scr.position.y = -0.006
  phone.add(shell, scr)
  placeOnArc(phone, 0, EYE - 0.12, 1.7)
  add(phone)
  const max = Math.max(0, totalH - SH)
  phone.userData.scroll = (px) => {
    auto = false
    offset = Math.max(0, Math.min(max, offset + px))
    draw()
  }
  phone.userData.size = [phoneW, phoneH]
  hoverable(phone, 1.03, 0)
  interactive.push(phone)
  let tick = null
  sec.onEnter = () => {
    offset = 0
    auto = true
    draw()
    tick = setInterval(() => {
      if (!auto) return
      offset = offset >= max ? 0 : Math.min(max, offset + 3)
      draw()
    }, 33)
  }
  sec.onLeave = () => clearInterval(tick)
  ctx.cleanups.push(() => clearInterval(tick))
  for (let i = 0; i < Math.min(2, imgs.length); i++) {
    const m = await imageMesh(sec.images[i].url, { width: 0.62, height: 0.75, radius: 22 })
    if (!m) continue
    placeOnArc(m, (i ? 1 : -1) * 0.95, EYE + 0.05 - i * 0.1)
    m.rotateZ((i ? -1 : 1) * 0.06)
    add(m)
    hoverable(m, 1.06, 0.1)
    m.userData.onClick = () => ctx.focus(m)
    interactive.push(m)
  }
  const hint = textMesh({ body: ctx.session ? 'Point at the phone and use the thumbstick to scroll the feed' : 'Hover the phone and scroll to move through the feed', bodySize: 30, width: 1400, align: 'center' })
  placeOnArc(hint, 0, EYE - 0.9)
  add(hint)
}

function heart(g, x, y, s, color) {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(x, y + s * 0.9)
  g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.4)
  g.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9)
  g.fill()
}

BUILDERS.cards = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'Pick a card', sec.title, EYE + 1.0)
  const list = (sec.images ?? []).slice(0, 7)
  const logo = await loadImage('/assets/logo-m.png')
  const n = list.length
  for (let i = 0; i < n; i++) {
    const front = await imageMesh(list[i].url, { width: n > 3 ? 0.55 : 0.9, height: n > 3 ? 0.8 : 0.95, radius: 26 })
    if (!front) continue
    const [w, h] = front.userData.size
    const backC = document.createElement('canvas')
    backC.width = 500
    backC.height = Math.round((500 * h) / w)
    const g = backC.getContext('2d')
    g.fillStyle = C.mandarine
    roundRect(g, 0, 0, backC.width, backC.height, (26 * PX * backC.width) / w)
    g.fill()
    g.strokeStyle = C.cream
    g.lineWidth = 10
    roundRect(g, 26, 26, backC.width - 52, backC.height - 52, 30)
    g.stroke()
    if (logo) {
      const sil = silhouette(logo, C.cream)
      const lw = backC.width * 0.45
      g.drawImage(sil, (backC.width - lw) / 2, (backC.height - (lw * logo.naturalHeight) / logo.naturalWidth) / 2, lw, (lw * logo.naturalHeight) / logo.naturalWidth)
    }
    const back = plane(backC, w)
    back.rotation.y = Math.PI
    const card = new THREE.Group()
    const flip = new THREE.Group()
    flip.add(front, back)
    card.add(flip)
    card.userData.size = [w, h]
    const spread = n === 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2)
    placeOnArc(card, spread * Math.min(1.3, 0.5 * n), EYE - 0.05 - Math.abs(spread) * 0.12)
    card.rotateZ(-spread * 0.18)
    add(card)
    flip.rotation.y = Math.PI
    let open = false
    const turn = (to) => {
      const from = flip.rotation.y
      open = to === 0
      ctx.tween({ dur: 0.7, ease: easeInOut, update: (e) => (flip.rotation.y = from + (to - from) * e) })
    }
    card.userData.reset = () => {
      flip.rotation.y = Math.PI
      open = false
    }
    card.userData.reveal = (delay) => ctx.tween({ dur: 0.01, delay, update: () => {}, done: () => turn(0) })
    hoverable(card, 1.08, 0.12)
    card.userData.onClick = () => turn(open ? Math.PI : 0)
    interactive.push(card)
  }
  sec.onEnter = () => interactive.forEach((c, i) => (c.userData.reset?.(), c.userData.reveal?.(1.3 + i * 0.35)))
  const hint = textMesh({ body: 'Point at a card and press the trigger to flip it', bodySize: 30, width: 1200, align: 'center' })
  placeOnArc(hint, 0, EYE - 0.85)
  add(hint)
}

BUILDERS.rail = async (sec, ctx, { add, heading, interactive }) => {
  heading(sec.eyebrow ?? 'On the rail', sec.title, EYE + 1.0)
  const list = (sec.images ?? []).slice(0, 5)
  const span = Math.min(2.4, 0.85 * list.length)
  const rodY = EYE + 0.55
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, span + 0.5, 16), new THREE.MeshBasicMaterial({ color: '#c9b9a6', transparent: true }))
  rod.material.userData.base = 1
  rod.rotation.z = Math.PI / 2
  const rodHolder = new THREE.Group()
  rodHolder.add(rod)
  rodHolder.position.set(0, rodY, -DIST + 0.15)
  add(rodHolder)
  for (let i = 0; i < list.length; i++) {
    const m = await imageMesh(list[i].url, { width: 0.7, height: 0.9, radius: 18 })
    if (!m) continue
    const [w, h] = m.userData.size
    const hanger = document.createElement('canvas')
    hanger.width = 300
    hanger.height = 160
    const g = hanger.getContext('2d')
    g.strokeStyle = '#c9b9a6'
    g.lineWidth = 10
    g.lineCap = 'round'
    g.beginPath()
    g.arc(150, 40, 26, Math.PI, Math.PI * 2.4)
    g.moveTo(150, 66)
    g.lineTo(20, 150)
    g.lineTo(280, 150)
    g.closePath()
    g.stroke()
    const hook = plane(hanger, w * 0.7)
    const swing = new THREE.Group()
    hook.position.y = -0.08
    m.position.y = -0.16 - h / 2
    swing.add(hook, m)
    const x = list.length === 1 ? 0 : -span / 2 + (span * i) / (list.length - 1)
    swing.position.set(x, rodY + 0.04, -DIST + 0.16)
    swing.userData.size = [w, h]
    swing.userData.seed = i * 1.7
    add(swing)
    hoverable(swing, 1.05, 0)
    swing.userData.onClick = () => ctx.focus(swing)
    interactive.push(swing)
  }
  sec.tick = (t) => interactive.forEach((s) => !s.userData.focused && (s.rotation.z = Math.sin(t * 1.3 + s.userData.seed) * 0.035))
}

BUILDERS.panorama = async (sec, ctx, { add, heading }) => {
  heading(sec.eyebrow ?? 'All around you', sec.title, EYE + 1.15)
  const list = (sec.images ?? []).slice(0, 6)
  const R = 2.8
  const H = 1.5
  const imgs = (await Promise.all(list.map((im) => loadImage(im.url)))).filter(Boolean)
  const widths = imgs.map((img) => (H * img.naturalWidth) / img.naturalHeight)
  const gap = 0.12
  const total = widths.reduce((a, b) => a + b, 0) + gap * (imgs.length - 1)
  const maxArc = Math.PI * 1.9 * R
  const scale = total > maxArc ? maxArc / total : 1
  let start = -(total * scale) / 2
  imgs.forEach((img, i) => {
    const w = widths[i] * scale
    const theta = w / R
    const tex = new THREE.Texture(imageCanvas(img, 2048))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.repeat.x = -1
    tex.offset.x = 1
    tex.needsUpdate = true
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true })
    mat.userData.base = 1
    const geo = new THREE.CylinderGeometry(R, R, H * scale, 48, 1, true, Math.PI - (start + w) / R, theta)
    const m = new THREE.Mesh(geo, mat)
    const holder = new THREE.Group()
    holder.add(m)
    holder.position.y = EYE
    add(holder)
    start += w + gap * scale
  })
  const hint = textMesh({ body: 'Turn all the way around', bodySize: 32, width: 900, align: 'center' })
  placeOnArc(hint, 0, EYE - 0.95, 2.0)
  add(hint)
}

BUILDERS['brand-outro'] = async (sec, ctx, { add, interactive }) => {
  const t = textMesh({ title: sec.title, titleSize: 160, body: sec.body, bodySize: 42, width: 1700, align: 'center' })
  placeOnArc(t, 0, EYE + 0.35)
  add(t)
  const again = plane(pillCanvas('Start again', { bg: C.cream, fg: C.cocoa }), 0.46)
  placeOnArc(again, -0.3, EYE - 0.35)
  again.userData.onClick = () => ctx.goTo(0)
  hoverable(again, 1.08)
  add(again)
  interactive.push(again)
  const leave = plane(pillCanvas('Leave VR', { bg: C.mandarine, fg: C.cream }), 0.42)
  placeOnArc(leave, 0.3, EYE - 0.35)
  leave.userData.onClick = () => ctx.end()
  hoverable(leave, 1.08)
  add(leave)
  interactive.push(leave)
}

BUILDERS.dive = async (sec, ctx, { add }) => {
  const P = 3
  const PH = 1.75
  const layers = (sec.layers ?? []).filter((l) => l.url)
  const imgs = await Promise.all(layers.map((l) => loadImage(l.url)))
  const first = imgs.find(Boolean)
  if (!first) return
  const ratio = first.naturalWidth / first.naturalHeight
  const PW = PH * ratio
  const sky = sec.sky ?? '#efc0d2'
  const root = new THREE.Group()
  const solid = (color, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }))
    m.material.userData.base = 1
    return m
  }
  const back = solid(sky, PW * 6, PH * 6)
  back.position.set(0, EYE, -11)
  back.scale.setScalar(11 / P)
  back.renderOrder = -2
  root.add(back)
  const frameOuter = solid('#140904', PW + 0.14, PH + 0.14)
  const frameMat = solid(C.cream, PW + 0.08, PH + 0.08)
  frameOuter.position.set(0, EYE, -P - 0.02)
  frameMat.position.set(0, EYE, -P - 0.015)
  root.add(frameOuter, frameMat)
  const gc = document.createElement('canvas')
  gc.width = 64
  gc.height = 512
  const gg = gc.getContext('2d')
  const grad = gg.createLinearGradient(0, 512, 0, 0)
  grad.addColorStop(0, sec.ground ?? '#7a4b33')
  grad.addColorStop(0.55, mix(sec.ground ?? '#7a4b33', sky, 0.35))
  grad.addColorStop(1, sky)
  gg.fillStyle = grad
  gg.fillRect(0, 0, 64, 512)
  const groundTex = new THREE.CanvasTexture(gc)
  groundTex.colorSpace = THREE.SRGBColorSpace
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ map: groundTex, transparent: true }))
  ground.material.userData.base = 1
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, 0, -P - 6)
  ground.renderOrder = -1
  root.add(ground)
  const contentBottom = (img) => {
    const c = imageCanvas(img, 128)
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    for (let y = c.height - 1; y >= 0; y--)
      for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 40) return (y + 1) / c.height
    return 1
  }
  const depths = layers.map((l, i) => Number(l.depth) || P + (layers.length - i))
  const farthest = depths.indexOf(Math.max(...depths))
  const meshes = []
  imgs.forEach((img, i) => {
    if (!img) return
    const m = plane(imageCanvas(img, 2048), PW)
    m.userData.bottom = contentBottom(img)
    m.userData.grounded = i !== farthest
    m.userData.depth = Math.max(1.2, Number(layers[i].depth) || P + (layers.length - i))
    m.userData.seed = i * 1.37
    m.renderOrder = i
    m.position.set(0, EYE, -P)
    root.add(m)
    meshes.push(m)
  })
  add(root)
  const title = textMesh({ eyebrow: sec.eyebrow ?? 'Step inside', eyebrowColor: C.mandarine, title: sec.title, titleSize: 96, width: 1600, align: 'center' })
  placeOnArc(title, 0, EYE + 1.12, DIST + 0.6)
  add(title)
  const hint = textMesh({
    body: ctx.session ? 'Push the thumbstick forward to walk into the poster · pull it back to step out' : 'Scroll, or hold the up and down arrow keys, to walk into the poster',
    bodySize: 30,
    width: 1500,
    align: 'center',
  })
  placeOnArc(hint, 0, EYE - 1.02, DIST + 0.4)
  add(hint)

  let travel = 0
  let s = 0
  const head = new THREE.Vector3()
  const darkBg = '#140904'
  sec.glide = (d) => {
    travel = Math.max(0, Math.min(8.2, travel + d))
  }
  sec.tick = (t, dt = 0.016) => {
    ctx.camera.getWorldPosition(head)
    const progress = travel + Math.max(0, -head.z)
    const target = THREE.MathUtils.smoothstep(progress, 0.08, 1.5)
    s += (target - s) * Math.min(1, dt * 3.5)
    root.position.z = travel
    meshes.forEach((m) => {
      const d = P + (m.userData.depth - P) * s
      const k = d / P
      m.scale.setScalar(k)
      const bottomY = EYE + (0.5 - m.userData.bottom) * PH * k
      const drop = m.userData.grounded ? -bottomY * s : 0
      m.position.set(Math.sin(t * 0.5 + m.userData.seed) * 0.012 * s * k, EYE + drop + Math.sin(t * 0.7 + m.userData.seed) * 0.006 * s * k, -d)
    })
    const fade = Math.max(0, 1 - s * 2.6)
    if (!sec.entering) {
      setAlpha(frameOuter, fade)
      setAlpha(frameMat, fade)
      setAlpha(title, fade)
      setAlpha(hint, Math.max(0, 1 - s * 1.4))
      setAlpha(back, Math.min(1, s * 1.6))
      setAlpha(ground, Math.min(1, s * 1.6))
    }
    ctx.scene.background.set(mix(darkBg, sky, Math.min(1, s * 1.25)))
  }
  sec.onEnter = () => {
    travel = 0
    s = 0
    setAlpha(back, 0)
    setAlpha(ground, 0)
    ctx.room.group.visible = false
    sec.entering = true
    ctx.tween({ dur: 0.01, delay: 1.2, update: () => {}, done: () => (sec.entering = false) })
  }
  sec.onLeave = () => {
    ctx.room.group.visible = true
    ctx.scene.background.set(darkBg)
  }
}
