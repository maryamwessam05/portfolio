import * as THREE from 'three'

const COLORS = {
  cocoa: '#2e180c',
  cream: '#f8efe6',
  red: '#f81500',
  burgundy: '#632928',
}

const EYE = 1.55
const RADIUS = 1.9

function wrap(ctx, text, maxWidth) {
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

function roundRect(ctx, x, y, w, h, r) {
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

function textCanvas({ eyebrow, title, body, items = [], bg = COLORS.cream, fg = COLORS.cocoa, accent = COLORS.red }) {
  const W = 1024
  const pad = 72
  const inner = W - pad * 2
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  const serif = (s) => `${s}px "Instrument Serif", "Times New Roman", serif`
  const sans = (s) => `${s}px "Jost", system-ui, sans-serif`

  ctx.font = serif(84)
  const titleLines = wrap(ctx, title, inner)
  ctx.font = sans(36)
  const bodyLines = wrap(ctx, body, inner)
  ctx.font = sans(32)
  const itemLines = items.map((it) => ({
    head: it.title,
    lines: wrap(ctx, it.body, inner - 60),
  }))
  let H = pad
  if (eyebrow) H += 56
  H += titleLines.length * 86
  if (bodyLines.length) H += 24 + bodyLines.length * 50
  itemLines.forEach((it) => (H += 34 + (it.head ? 46 : 0) + it.lines.length * 44 + 28))
  H += pad
  c.width = W
  c.height = Math.max(H, 360)

  ctx.fillStyle = bg
  roundRect(ctx, 0, 0, W, c.height, 48)
  ctx.fill()

  let y = pad
  ctx.textBaseline = 'top'
  if (eyebrow) {
    ctx.fillStyle = accent
    ctx.font = sans(30)
    ctx.fillText(String(eyebrow).toUpperCase(), pad, y)
    y += 56
  }
  ctx.fillStyle = fg
  ctx.font = serif(84)
  titleLines.forEach((l) => {
    ctx.fillText(l, pad, y)
    y += 86
  })
  if (bodyLines.length) {
    y += 24
    ctx.font = sans(36)
    ctx.globalAlpha = 0.85
    bodyLines.forEach((l) => {
      ctx.fillText(l, pad, y)
      y += 50
    })
    ctx.globalAlpha = 1
  }
  itemLines.forEach((it, i) => {
    y += 34
    const top = y - 18
    const h = (it.head ? 46 : 0) + it.lines.length * 44 + 36
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.35)'
    roundRect(ctx, pad - 8, top, inner + 16, h, 22)
    ctx.fill()
    ctx.fillStyle = fg
    if (it.head) {
      ctx.font = serif(42)
      ctx.fillText(it.head, pad + 20, y)
      y += 46
    }
    ctx.font = sans(32)
    it.lines.forEach((l) => {
      ctx.fillText(l, pad + 20, y)
      y += 44
    })
    y += 28
  })
  return c
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

function makePanel(source, width, label) {
  const tex = new THREE.Texture(source)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  const aspect = (source.naturalHeight || source.height) / (source.naturalWidth || source.width)
  const h = width * aspect
  const group = new THREE.Group()
  group.name = label

  const frameMat = new THREE.MeshBasicMaterial({ color: COLORS.cream })
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.03, h + 0.03), frameMat)
  frame.position.z = -0.002
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.08, h + 0.08),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 }),
  )
  shadow.position.set(0.01, -0.015, -0.006)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
  group.add(shadow, frame, face)
  group.userData = { frameMat, face, height: h, width }
  return group
}

function arrange(panels) {
  const perRow = Math.ceil(panels.length / (panels.length > 7 ? 2 : 1))
  panels.forEach((p, i) => {
    const row = Math.floor(i / perRow)
    const col = i % perRow
    const count = Math.min(perRow, panels.length - row * perRow)
    const spread = Math.min(Math.PI * 1.25, 0.42 * count)
    const angle = count === 1 ? 0 : -spread / 2 + (spread * col) / (count - 1)
    const y = panels.length > 7 ? (row === 0 ? EYE + 0.35 : EYE - 0.45) : EYE
    p.position.set(Math.sin(angle) * RADIUS, y, -Math.cos(angle) * RADIUS)
    p.lookAt(0, y, 0)
    p.userData.home = { position: p.position.clone(), quaternion: p.quaternion.clone() }
  })
}

export async function startSpatialView({ mode, blocks, container, onEnd }) {
  const session =
    mode === 'preview'
      ? null
      : await navigator.xr.requestSession(mode, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] })
  await document.fonts?.ready

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(70, container.clientWidth / container.clientHeight, 0.01, 50)
  camera.position.set(0, EYE, 0)

  if (mode !== 'immersive-ar') {
    scene.background = new THREE.Color(COLORS.cocoa)
    const floor = new THREE.Mesh(
      new THREE.RingGeometry(RADIUS - 0.02, RADIUS + 0.02, 96),
      new THREE.MeshBasicMaterial({ color: COLORS.cream, transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
    )
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)
    const grid = new THREE.GridHelper(12, 24, 0x5a3a28, 0x3d2416)
    scene.add(grid)
  }

  const panels = []
  for (const b of blocks) {
    if (b.type === 'image') {
      const img = await loadImage(b.url)
      if (!img) continue
      const portrait = img.naturalHeight > img.naturalWidth * 1.2
      panels.push(makePanel(img, portrait ? 0.42 : 0.9, b.label || 'Screen'))
    } else {
      panels.push(makePanel(textCanvas(b), 0.72, b.title || 'Text'))
    }
  }
  arrange(panels)
  panels.forEach((p) => scene.add(p))

  const exitArt = document.createElement('canvas')
  exitArt.width = 512
  exitArt.height = 200
  {
    const x = exitArt.getContext('2d')
    x.fillStyle = COLORS.red
    roundRect(x, 0, 0, 512, 200, 100)
    x.fill()
    x.fillStyle = COLORS.cream
    x.font = '96px "Instrument Serif", serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText('Exit', 256, 104)
  }
  const exitBtn = makePanel(exitArt, 0.24, 'exit')
  exitBtn.position.set(0, EYE - 0.7, -1.1)
  exitBtn.lookAt(0, EYE, 0)
  scene.add(exitBtn)
  const targets = [...panels, exitBtn]

  const raycaster = new THREE.Raycaster()
  const hitOf = (obj) => {
    while (obj && !targets.includes(obj)) obj = obj.parent
    return obj
  }
  const setHover = (panel, on) => {
    if (!panel) return
    panel.userData.frameMat.color.set(on ? COLORS.red : COLORS.cream)
    panel.scale.setScalar(on ? 1.04 : 1)
  }
  const faceViewer = (panel) => {
    const head = new THREE.Vector3()
    camera.getWorldPosition(head)
    const target = new THREE.Object3D()
    target.position.copy(panel.position)
    target.lookAt(head.x, panel.position.y, head.z)
    panel.userData.turnTo = target.quaternion.clone()
  }

  let ended = false
  const cleanups = []
  const end = async () => {
    if (ended) return
    ended = true
    renderer.setAnimationLoop(null)
    cleanups.forEach((c) => c())
    const s = renderer.xr.getSession()
    if (s) await s.end().catch(() => {})
    renderer.dispose()
    renderer.domElement.remove()
    onEnd?.()
  }

  if (mode !== 'preview') {
    renderer.xr.enabled = true
    renderer.xr.setReferenceSpaceType('local-floor')
    session.addEventListener('end', () => end())
    await renderer.xr.setSession(session)

    const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)])
    const controllers = [0, 1].map((i) => {
      const c = renderer.xr.getController(i)
      const ray = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: COLORS.cream, transparent: true, opacity: 0.7 }))
      ray.scale.z = 4
      c.add(ray)
      c.userData = { ray, held: null, hover: null }
      c.addEventListener('connected', (e) => (c.userData.source = e.data))
      c.addEventListener('selectstart', () => {
        const hit = c.userData.hover
        if (!hit) return
        if (hit === exitBtn) return end()
        c.userData.held = hit
        c.attach(hit)
      })
      c.addEventListener('selectend', () => {
        const held = c.userData.held
        if (!held) return
        scene.attach(held)
        faceViewer(held)
        c.userData.held = null
      })
      scene.add(c)
      return c
    })

    const tmp = new THREE.Matrix4()
    renderer.setAnimationLoop(() => {
      controllers.forEach((c) => {
        const d = c.userData
        if (d.held) {
          const axes = d.source?.gamepad?.axes
          const push = axes ? axes[3] ?? 0 : 0
          if (Math.abs(push) > 0.15) {
            d.held.position.z = THREE.MathUtils.clamp(d.held.position.z + push * 0.02, -4, -0.25)
          }
          return
        }
        tmp.identity().extractRotation(c.matrixWorld)
        raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld)
        raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmp)
        const hit = hitOf(raycaster.intersectObjects(targets, true)[0]?.object)
        if (hit !== d.hover) {
          setHover(d.hover, false)
          setHover(hit, true)
          d.hover = hit
        }
        d.ray.scale.z = hit ? raycaster.intersectObject(hit, true)[0]?.distance ?? 4 : 4
      })
      settle()
      renderer.render(scene, camera)
    })
    return { end }
  }

  let yaw = 0
  let pitch = 0
  let drag = null
  let hover = null
  const pointer = new THREE.Vector2()
  const aim = (e) => {
    const r = renderer.domElement.getBoundingClientRect()
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
  }
  const down = (e) => {
    aim(e)
    const hit = hitOf(raycaster.intersectObjects(targets, true)[0]?.object)
    if (hit === exitBtn) return end()
    drag = hit
      ? { panel: hit, dist: hit.position.distanceTo(camera.position) }
      : { look: true, x: e.clientX, y: e.clientY, yaw, pitch }
    renderer.domElement.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    aim(e)
    if (drag?.look) {
      yaw = drag.yaw - (e.clientX - drag.x) * 0.004
      pitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -1.2, 1.2)
    } else if (drag?.panel) {
      drag.panel.position.copy(raycaster.ray.at(drag.dist, new THREE.Vector3()))
      drag.panel.lookAt(camera.position.x, drag.panel.position.y, camera.position.z)
    } else {
      const hit = hitOf(raycaster.intersectObjects(targets, true)[0]?.object)
      if (hit !== hover) {
        setHover(hover, false)
        setHover(hit, true)
        hover = hit
        renderer.domElement.style.cursor = hit ? 'grab' : 'default'
      }
    }
  }
  const up = () => (drag = null)
  const wheel = (e) => {
    const panel = drag?.panel || hover
    if (!panel || panel === exitBtn) return
    e.preventDefault()
    const dir = panel.position.clone().sub(camera.position).normalize()
    const dist = THREE.MathUtils.clamp(panel.position.distanceTo(camera.position) + e.deltaY * 0.002, 0.5, 5)
    panel.position.copy(camera.position).addScaledVector(dir, dist)
    if (drag?.panel) drag.dist = dist
  }
  const resize = () => {
    camera.aspect = container.clientWidth / container.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }
  const el = renderer.domElement
  el.style.touchAction = 'none'
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('wheel', wheel, { passive: false })
  window.addEventListener('resize', resize)
  cleanups.push(() => {
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('wheel', wheel)
    window.removeEventListener('resize', resize)
  })

  renderer.setAnimationLoop(() => {
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    settle()
    renderer.render(scene, camera)
  })
  return { end }

  function settle() {
    targets.forEach((p) => {
      if (p.userData.turnTo) {
        p.quaternion.slerp(p.userData.turnTo, 0.15)
        if (p.quaternion.angleTo(p.userData.turnTo) < 0.01) p.userData.turnTo = null
      }
    })
  }
}
