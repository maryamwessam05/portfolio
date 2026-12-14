import * as THREE from 'three'
import { C, EYE, hexToRgb, loadImage, mix, paperCanvas, plane, silhouette, easeOut } from './kit.js'

export const STUDIO_THEME = {
  wall: '#2a150a',
  wallTop: '#1d0e06',
  stripeA: '#f8efe6',
  stripeB: '#e3d9b8',
  floor: '#3d2416',
  rug: '#632928',
  ink: '#f8efe6',
  accent: '#f35b44',
}

const STICKERS = ['cups', 'disco', 'bag', 'laptop', 'headphones', 'folder']

const DOODLES = {
  flower: { src: '/assets/doodle-flower.png', w: 158, h: 142, strokes: [{ d: 'M79 26 A45 45 0 1 1 78.9 26', width: 96 }] },
  waves: {
    src: '/assets/doodle-waves.png',
    w: 214,
    h: 118,
    strokes: [
      { d: 'M6 14 C38 4 68 6 95 18 C120 29 145 6 175 5 C190 4 201 11 209 22', width: 28 },
      { d: 'M2 52 C30 38 60 40 90 55 C115 67 140 46 170 44 C188 43 200 52 209 62', width: 28 },
      { d: 'M2 92 C30 78 60 78 90 94 C115 107 140 86 170 82 C188 80 200 90 209 102', width: 28 },
    ],
  },
}

function pathLength(d) {
  try {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    p.setAttribute('d', d)
    return p.getTotalLength() || 600
  } catch {
    return 600
  }
}

function lerpColor(a, b, t) {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`
}

function drawWall(ctx, th) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, th.wallTop)
  grad.addColorStop(0.75, th.wall)
  grad.addColorStop(1, th.wall)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)
  const band = Math.round(H * (0.8 / 8))
  const stripe = 6
  ctx.globalAlpha = 0.22
  for (let y = H - band, i = 0; y < H; y += stripe, i++) {
    ctx.fillStyle = i % 2 ? th.stripeB : th.stripeA
    ctx.fillRect(0, y, W, stripe)
  }
  ctx.globalAlpha = 0.9
  ctx.fillStyle = th.accent
  ctx.fillRect(0, H - band - 5, W, 5)
  ctx.globalAlpha = 1
}

function drawFloor(ctx, th) {
  const S = ctx.canvas.width
  ctx.fillStyle = th.floor
  ctx.fillRect(0, 0, S, S)
  const c = S / 2
  ctx.fillStyle = th.rug
  ctx.beginPath()
  ctx.arc(c, c, S * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = th.ink
  ctx.globalAlpha = 0.35
  ctx.lineCap = 'round'
  for (let k = 0; k < 4; k++) {
    ctx.lineWidth = 3 + (k % 2)
    ctx.beginPath()
    const r0 = S * (0.07 + k * 0.045)
    for (let a = 0; a <= Math.PI * 2.08; a += 0.05) {
      const r = r0 + Math.sin(a * 3 + k) * 4 + Math.sin(a * 7 + k * 2) * 2
      const x = c + Math.cos(a) * r
      const y = c + Math.sin(a) * r
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

export async function createStudio() {
  const group = new THREE.Group()
  const theme = { ...STUDIO_THEME }

  const wallCanvas = document.createElement('canvas')
  wallCanvas.width = 64
  wallCanvas.height = 1024
  const wallCtx = wallCanvas.getContext('2d')
  drawWall(wallCtx, theme)
  const wallTex = new THREE.CanvasTexture(wallCanvas)
  wallTex.colorSpace = THREE.SRGBColorSpace
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 8, 72, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide }))
  wall.position.y = 4
  group.add(wall)

  const ceil = new THREE.Mesh(new THREE.CircleGeometry(7, 72), new THREE.MeshBasicMaterial({ color: '#140904' }))
  ceil.rotation.x = Math.PI / 2
  ceil.position.y = 8
  group.add(ceil)

  const floorCanvas = document.createElement('canvas')
  floorCanvas.width = floorCanvas.height = 1024
  const floorCtx = floorCanvas.getContext('2d')
  drawFloor(floorCtx, theme)
  const floorTex = new THREE.CanvasTexture(floorCanvas)
  floorTex.colorSpace = THREE.SRGBColorSpace
  floorTex.anisotropy = 8
  const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 72), new THREE.MeshBasicMaterial({ map: floorTex }))
  floor.rotation.x = -Math.PI / 2
  group.add(floor)

  const paperMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.BackSide })
  const paperWall = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 2.6, 72, 1, true), paperMat)
  paperWall.position.y = 2.65
  paperWall.visible = false
  group.add(paperWall)

  const sheets = []
  const sheetSpots = [
    { a: -1.35, y: 2.6, r: -0.05 },
    { a: -0.85, y: 3.3, r: 0.04 },
    { a: 0.85, y: 3.2, r: -0.03 },
    { a: 1.4, y: 2.5, r: 0.05 },
    { a: 2.4, y: 2.9, r: -0.04 },
    { a: -2.5, y: 3.0, r: 0.03 },
    { a: Math.PI, y: 2.7, r: -0.02 },
  ]
  sheetSpots.forEach((s, i) => {
    const c = paperCanvas({ width: 620, minHeight: i % 2 ? 760 : 620, tape: true })
    const m = plane(c, 1.3)
    const R = 6.8
    m.position.set(Math.sin(s.a) * R, s.y, -Math.cos(s.a) * R)
    m.lookAt(0, s.y, 0)
    m.rotateZ(s.r)
    group.add(m)
    sheets.push(m)
  })

  const doodles = []
  for (const [i, key] of [['flower', 0], ['waves', 1], ['flower', 3], ['waves', 4], ['flower', 6]].map(([k, idx]) => [idx, k])) {
    const d = DOODLES[key]
    const img = await loadImage(d.src)
    if (!img) continue
    const scale = 4
    const c = document.createElement('canvas')
    c.width = d.w * scale
    c.height = d.h * scale
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    const w = 0.75
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * d.h) / d.w), mat)
    const sheet = sheets[i]
    mesh.position.copy(sheet.position).multiplyScalar(0.985)
    mesh.quaternion.copy(sheet.quaternion)
    group.add(mesh)
    const strokes = d.strokes.map((s) => ({ ...s, path: new Path2D(s.d), len: pathLength(s.d) }))
    doodles.push({ c, tex, img, strokes, scale, t: -i * 1.7, color: [C.mandarine, C.burgundy, C.mandarine, C.burgundy, C.mandarine][doodles.length] })
  }

  const stickers = []
  const spots = [
    { a: -1.0, y: 2.35, r: 3.6 },
    { a: 1.05, y: 2.55, r: 3.8 },
    { a: -1.75, y: 1.7, r: 3.2 },
    { a: 1.8, y: 1.85, r: 3.4 },
    { a: 2.7, y: 2.4, r: 4.2 },
    { a: -2.8, y: 2.2, r: 4.0 },
  ]
  for (let i = 0; i < STICKERS.length; i++) {
    const img = await loadImage(`/assets/st-${STICKERS[i]}.png`)
    if (!img) continue
    const w = 0.42
    const h = (w * img.naturalHeight) / img.naturalWidth
    const holder = new THREE.Group()
    const s = spots[i]
    holder.position.set(Math.sin(s.a) * s.r, s.y, -Math.cos(s.a) * s.r)
    holder.lookAt(0, s.y, 0)
    holder.rotateZ((i % 2 ? 1 : -1) * 0.18)
    const pivot = new THREE.Group()
    pivot.position.set(-w / 2, -h / 2, 0)
    holder.add(pivot)
    const front = plane(img, w)
    front.position.set(w / 2, h / 2, 0.002)
    const back = plane(silhouette(img, '#efe4d6', Math.min(1, 512 / img.naturalWidth)), w)
    back.position.set(w / 2, h / 2, -0.002)
    back.rotation.y = Math.PI
    back.material.side = THREE.FrontSide
    pivot.add(front, back)
    group.add(holder)
    const st = { holder, pivot, peel: 0, target: 0, base: holder.position.clone(), seed: i * 1.3 }
    holder.userData.peel = (on) => (st.target = on ? 1 : 0)
    holder.userData.hitbox = front
    stickers.push(st)
  }

  const n = 260
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const r = 1.8 + Math.random() * 4.6
    pos[i * 3] = Math.cos(a) * r
    pos[i * 3 + 1] = Math.random() * 6
    pos[i * 3 + 2] = Math.sin(a) * r
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: C.cream, size: 0.02, transparent: true, opacity: 0.35, depthWrite: false }))
  group.add(dust)

  let fade = null
  let wallpaper = null
  let wallpaperFade = null
  const axis = new THREE.Vector3(1, 1, 0).normalize()
  let clock = 0

  function tick(dt) {
    clock += dt
    const p = geo.attributes.position
    for (let i = 0; i < n; i++) {
      let y = p.getY(i) + dt * (0.03 + (i % 7) * 0.006)
      if (y > 6) y = 0
      p.setY(i, y)
    }
    p.needsUpdate = true

    stickers.forEach((s) => {
      s.holder.position.y = s.base.y + Math.sin(clock * 0.8 + s.seed) * 0.05
      s.peel += (s.target - s.peel) * Math.min(1, dt * 8)
      s.pivot.quaternion.setFromAxisAngle(axis, -s.peel * 1.15)
    })

    doodles.forEach((d) => {
      d.t += dt
      const cycle = 7
      const local = ((d.t % cycle) + cycle) % cycle
      const draw = Math.min(1, Math.max(0, local / 2.6))
      const out = local > 5.8 ? Math.min(1, (local - 5.8) / 0.9) : 0
      if (d.t < 0) return
      const g = d.c.getContext('2d')
      g.clearRect(0, 0, d.c.width, d.c.height)
      g.save()
      g.scale(d.scale, d.scale)
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.strokeStyle = '#000'
      const total = d.strokes.reduce((t, s) => t + s.len, 0)
      let left = easeOut(draw) * total
      d.strokes.forEach((s) => {
        const show = Math.max(0, Math.min(s.len, left))
        left -= s.len
        if (show <= 0) return
        g.lineWidth = s.width
        g.setLineDash([show, s.len + 10])
        g.stroke(s.path)
      })
      g.restore()
      g.globalCompositeOperation = 'source-in'
      g.drawImage(d.img, 0, 0, d.c.width, d.c.height)
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = d.color
      g.globalAlpha = 0.85
      g.fillRect(0, 0, d.c.width, d.c.height)
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
      if (out) {
        g.globalCompositeOperation = 'destination-out'
        g.fillStyle = `rgba(0,0,0,${out})`
        g.fillRect(0, 0, d.c.width, d.c.height)
        g.globalCompositeOperation = 'source-over'
      }
      d.tex.needsUpdate = true
    })

    if (fade) {
      fade.t = Math.min(1, fade.t + dt / fade.dur)
      const e = easeOut(fade.t)
      const th = {}
      for (const k of Object.keys(theme)) th[k] = lerpColor(fade.from[k], fade.to[k], e)
      drawWall(wallCtx, th)
      drawFloor(floorCtx, th)
      wallTex.needsUpdate = true
      floorTex.needsUpdate = true
      if (fade.t >= 1) {
        Object.assign(theme, fade.to)
        fade = null
      }
    }

    if (wallpaperFade) {
      wallpaperFade.t = Math.min(1, wallpaperFade.t + dt / 0.9)
      const e = easeOut(wallpaperFade.t)
      paperMat.opacity = wallpaperFade.from + (wallpaperFade.to - wallpaperFade.from) * e
      paperWall.visible = paperMat.opacity > 0.01
      if (wallpaperFade.t >= 1) {
        if (wallpaperFade.done) wallpaperFade.done()
        wallpaperFade = null
      }
    }
  }

  function setTheme(next, dur = 1.4) {
    const from = { ...theme }
    if (fade) {
      const e = easeOut(fade.t)
      for (const k of Object.keys(theme)) from[k] = mix(fade.from[k], fade.to[k], e)
    }
    fade = { from, to: { ...theme, ...next }, t: 0, dur }
  }

  async function setWallpaper(url) {
    if (url === wallpaper) return
    wallpaper = url
    if (!url) {
      wallpaperFade = { from: paperMat.opacity, to: 0, t: 0 }
      return
    }
    const img = await loadImage(url)
    if (!img || wallpaper !== url) return
    const apply = () => {
      const tex = new THREE.Texture(img)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.ClampToEdgeWrapping
      const reps = Math.max(3, Math.round((2 * Math.PI * 6.9) / ((2.6 * img.naturalWidth) / img.naturalHeight)))
      tex.repeat.set(reps, 1)
      tex.needsUpdate = true
      paperMat.map?.dispose()
      paperMat.map = tex
      paperMat.needsUpdate = true
      wallpaperFade = { from: 0, to: 0.92, t: 0 }
    }
    if (paperMat.opacity > 0.01) wallpaperFade = { from: paperMat.opacity, to: 0, t: 0, done: apply }
    else apply()
  }

  return {
    group,
    tick,
    setTheme,
    setWallpaper,
    stickers: stickers.map((s) => s.holder),
    theme: () => ({ ...theme }),
  }
}

export function brandTheme(palette = []) {
  const cols = palette.filter((h) => /^#?[0-9a-f]{6}$/i.test(String(h).replace('#', ''))).map((h) => (h.startsWith('#') ? h : '#' + h))
  if (!cols.length) return {}
  const byLum = [...cols].sort((a, b) => lum(a) - lum(b))
  const dark = byLum[0]
  const light = byLum[byLum.length - 1]
  const vivid = [...cols].sort((a, b) => sat(b) - sat(a))
  const accent = vivid[0]
  const second = vivid.find((c) => c !== accent) ?? light
  const wall = lum(dark) < 0.25 ? dark : mix(dark, '#120a06', 0.65)
  return {
    wall,
    wallTop: mix(wall, '#000000', 0.45),
    stripeA: light,
    stripeB: second,
    floor: mix(wall, '#000000', 0.2),
    rug: mix(accent, wall, 0.35),
    ink: light,
    accent,
  }
}

function lum(hex) {
  const [r, g, b] = hexToRgb(hex)
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255
}

function sat(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

export { EYE }
