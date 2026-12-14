import * as THREE from 'three'

export const C = {
  cocoa: '#2e180c',
  card: '#3d2416',
  cream: '#f8efe6',
  red: '#f81500',
  mandarine: '#f35b44',
  sky: '#b8d8ff',
  blush: '#eabcd7',
  yellow: '#ffe9a6',
  burgundy: '#632928',
}

export const EYE = 1.6
export const DIST = 2.15
export const PX = 0.0012
export const SERIF = (s) => `${s}px "Instrument Serif", "Times New Roman", serif`
export const SANS = (s) => `${s}px "Jost", system-ui, sans-serif`
export const SCRIPT = (s) => `${s}px "Pinklatte", "Instrument Serif", serif`
export const CARD_TONES = [
  [C.sky, C.cocoa],
  [C.blush, C.cocoa],
  [C.yellow, C.cocoa],
  [C.cream, C.cocoa],
]

export const easeOut = (t) => 1 - Math.pow(1 - t, 3)
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function wrap(ctx, text, maxWidth) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2 - 0.5, h / 2 - 0.5)
  ctx.beginPath()
  if (ctx.roundRect) return ctx.roundRect(x, y, w, h, r)
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function textCanvas({
  width = 1200,
  pad = 0,
  bg = null,
  radius = 44,
  eyebrow,
  eyebrowColor = C.mandarine,
  title,
  titleSize = 110,
  titleFont = SERIF,
  body,
  bodySize = 38,
  fg = C.cream,
  align = 'left',
  number,
}) {
  const shadow = bg ? 36 : 0
  const inner = width - pad * 2
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  ctx.font = titleFont(titleSize)
  const titleLines = title ? wrap(ctx, title, inner) : []
  ctx.font = SANS(bodySize)
  const bodyLines = body ? wrap(ctx, body, inner) : []
  const lhT = titleSize * 1.02
  const lhB = bodySize * 1.45
  let h = pad
  if (number) h += 96
  if (eyebrow) h += 58
  h += titleLines.length * lhT
  if (bodyLines.length) h += (titleLines.length ? 26 : 0) + bodyLines.length * lhB
  h += pad
  c.width = width + shadow * 2
  c.height = Math.ceil(h + shadow * 2)
  ctx.translate(shadow, shadow)
  if (bg) {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 30
    ctx.shadowOffsetY = 12
    ctx.fillStyle = bg
    roundRect(ctx, 0, 0, width, h, radius)
    ctx.fill()
    ctx.restore()
  }
  ctx.textBaseline = 'top'
  ctx.textAlign = align
  const x = align === 'center' ? width / 2 : pad
  let y = pad
  if (number) {
    ctx.font = SCRIPT(84)
    ctx.fillStyle = eyebrowColor
    ctx.fillText(number, x, y)
    y += 96
  }
  if (eyebrow) {
    ctx.font = SANS(30)
    ctx.fillStyle = eyebrowColor
    ctx.fillText(String(eyebrow).toUpperCase(), x, y)
    y += 58
  }
  ctx.fillStyle = fg
  ctx.font = titleFont(titleSize)
  titleLines.forEach((l) => {
    ctx.fillText(l, x, y)
    y += lhT
  })
  if (bodyLines.length) {
    y += titleLines.length ? 26 : 0
    ctx.font = SANS(bodySize)
    ctx.globalAlpha = 0.82
    bodyLines.forEach((l) => {
      ctx.fillText(l, x, y)
      y += lhB
    })
    ctx.globalAlpha = 1
  }
  c.userData = { shadow }
  return c
}

export function pillCanvas(label, { bg = C.cream, fg = C.cocoa, size = 44, padX = 46, h = 104, font = SANS } = {}) {
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  ctx.font = font(size)
  const w = Math.ceil(ctx.measureText(label).width + padX * 2)
  c.width = w
  c.height = h
  ctx.fillStyle = bg
  roundRect(ctx, 0, 0, w, h, h / 2)
  ctx.fill()
  ctx.font = font(size)
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, w / 2, h / 2 + 2)
  return c
}

export function plane(canvas, width) {
  const tex = canvas instanceof HTMLVideoElement ? new THREE.VideoTexture(canvas) : new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const cw = canvas.videoWidth || canvas.width
  const ch = canvas.videoHeight || canvas.height
  const w = width ?? cw * PX
  const h = (w * ch) / cw
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  mat.userData.base = 1
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  mesh.userData.size = [w, h]
  return mesh
}

export function textMesh(opts) {
  const c = textCanvas(opts)
  const m = plane(c)
  m.userData.pad = c.userData.shadow * PX
  return m
}

export function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

export async function imageMesh(url, { width, height, radius = 28 } = {}) {
  const img = await loadImage(url)
  if (!img) return null
  const r = img.naturalWidth / img.naturalHeight
  let w = width ?? height * r
  let h = w / r
  if (height && h > height) {
    h = height
    w = h * r
  }
  const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * scale)
  c.height = Math.round(img.naturalHeight * scale)
  const ctx = c.getContext('2d')
  roundRect(ctx, 0, 0, c.width, c.height, (radius * PX * c.width) / w)
  ctx.clip()
  ctx.drawImage(img, 0, 0, c.width, c.height)
  return plane(c, w)
}

export function setAlpha(obj, a) {
  obj.visible = a > 0.002
  obj.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
    mats.forEach((m) => {
      m.transparent = true
      m.opacity = (m.userData.base ?? 1) * a
    })
  })
}

export function placeOnArc(obj, x, y, dist = DIST) {
  const a = x / dist
  obj.position.set(Math.sin(a) * dist, y, -Math.cos(a) * dist)
  obj.lookAt(0, y, 0)
}

export function hoverable(obj, scale = 1.04, lift = 0.06) {
  obj.userData.lift = 0
  obj.userData.hover = (on, tween) => {
    const from = obj.scale.x
    const to = on ? scale : 1
    const l0 = obj.userData.lift
    const l1 = on ? lift : 0
    tween({
      dur: 0.25,
      update: (e) => {
        if (obj.userData.focused) return
        obj.scale.setScalar(from + (to - from) * e)
        const base = obj.userData.rest
        if (!base || !lift) return
        obj.userData.lift = l0 + (l1 - l0) * e
        const dir = new THREE.Vector3(0, base.y, 0).sub(base).normalize()
        obj.position.set(base.x, obj.position.y, base.z).addScaledVector(dir, obj.userData.lift)
      },
    })
  }
}

export function playCanvas() {
  const c = document.createElement('canvas')
  c.width = c.height = 300
  const g = c.getContext('2d')
  g.fillStyle = 'rgba(248,239,230,0.92)'
  g.beginPath()
  g.arc(150, 150, 140, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = C.cocoa
  g.beginPath()
  g.moveTo(120, 95)
  g.lineTo(120, 205)
  g.lineTo(212, 150)
  g.closePath()
  g.fill()
  return c
}

export function dotCanvas(on) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  g.fillStyle = on ? C.mandarine : 'rgba(248,239,230,0.55)'
  g.beginPath()
  g.arc(32, 32, on ? 26 : 16, 0, Math.PI * 2)
  g.fill()
  return c
}

export function isLight(hex = '#000') {
  const n = parseInt(String(hex).replace('#', ''), 16)
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 186
}


export function hexToRgb(hex = '#000000') {
  let h = String(hex).replace('#', '').trim()
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h.slice(0, 6), 16) || 0
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}

export function mix(a, b, t) {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t))
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex)
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255
}

export function saturation(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

export function silhouette(img, color, scale = 1) {
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * scale)
  c.height = Math.round(img.naturalHeight * scale)
  const g = c.getContext('2d')
  g.drawImage(img, 0, 0, c.width, c.height)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = color
  g.fillRect(0, 0, c.width, c.height)
  return c
}

export function imageCanvas(img, maxSide = 1600) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * scale)
  c.height = Math.round(img.naturalHeight * scale)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c
}

export function paperCanvas({ title, body, width = 900, paper = '#fbf4ea', ink = '#632928', tape = true, script, minHeight = 0 }) {
  const pad = 80
  const inner = width - pad * 2 - 40
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = SERIF(84)
  const tl = title ? wrap(probe, title, inner) : []
  probe.font = SANS(34)
  const bl = body ? wrap(probe, body, inner) : []
  const lh = 52
  const h = Math.max(minHeight, Math.ceil(pad + (script ? 80 : 0) + tl.length * 88 + (tl.length ? 24 : 0) + bl.length * lh + pad))
  const c = document.createElement('canvas')
  c.width = width + 60
  c.height = h + 80
  const g = c.getContext('2d')
  g.translate(30, 40)
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.35)'
  g.shadowBlur = 26
  g.shadowOffsetY = 10
  g.fillStyle = paper
  g.beginPath()
  g.moveTo(0, 6)
  for (let x = 0; x <= width; x += 18) g.lineTo(x, (x / 18) % 2 ? 0 : 7)
  g.lineTo(width, h - 4)
  for (let x = width; x >= 0; x -= 16) g.lineTo(x, h - ((x / 16) % 2 ? 0 : 8))
  g.closePath()
  g.fill()
  g.restore()
  g.strokeStyle = 'rgba(248,21,0,0.14)'
  g.lineWidth = 2
  for (let y = pad + 40; y < h - 20; y += lh) {
    g.beginPath()
    g.moveTo(16, y)
    g.lineTo(width - 16, y)
    g.stroke()
  }
  g.strokeStyle = 'rgba(248,21,0,0.35)'
  g.beginPath()
  g.moveTo(pad - 22, 10)
  g.lineTo(pad - 22, h - 10)
  g.stroke()
  if (tape) {
    g.save()
    g.fillStyle = 'rgba(255,241,210,0.82)'
    g.translate(width / 2, -6)
    g.rotate(-0.06)
    g.fillRect(-90, -18, 180, 44)
    g.restore()
  }
  g.fillStyle = ink
  g.textBaseline = 'top'
  let y = pad
  if (script) {
    g.font = SCRIPT(64)
    g.fillStyle = C.mandarine
    g.fillText(script, pad, y)
    g.fillStyle = ink
    y += 80
  }
  g.font = SERIF(84)
  tl.forEach((l) => {
    g.fillText(l, pad, y)
    y += 88
  })
  if (tl.length) y += 24
  g.font = SANS(34)
  bl.forEach((l) => {
    g.fillText(l, pad, y + 8)
    y += lh
  })
  return c
}

export async function framedMesh(url, { width, height, frame = '#1d0e06', mat = '#f8efe6', matPx = 0.05, framePx = 0.03 } = {}) {
  const img = await loadImage(url)
  if (!img) return null
  const r = img.naturalWidth / img.naturalHeight
  let w = width ?? height * r
  let h = w / r
  if (height && h > height) {
    h = height
    w = h * r
  }
  const g = new THREE.Group()
  const solid = (color, ww, hh, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), new THREE.MeshBasicMaterial({ color, transparent: true }))
    m.material.userData.base = 1
    m.position.z = z
    return m
  }
  g.add(solid(frame, w + (matPx + framePx) * 2, h + (matPx + framePx) * 2, -0.006))
  g.add(solid(mat, w + matPx * 2, h + matPx * 2, -0.003))
  const pic = plane(imageCanvas(img), w)
  g.add(pic)
  g.userData.size = [w + (matPx + framePx) * 2, h + (matPx + framePx) * 2]
  return g
}
