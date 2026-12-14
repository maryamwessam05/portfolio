import * as THREE from 'three'
import { C, EYE, SANS, SCRIPT, SERIF, dotCanvas, easeInOut, easeOut, hoverable, pillCanvas, plane, setAlpha } from './kit.js'
import { createStudio } from './studio.js'
import { buildSection } from './sections.js'

export async function startSpatialView({ mode, story, container, onEnd }) {
  const session =
    mode === 'preview'
      ? null
      : await navigator.xr.requestSession(mode, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] })

  await Promise.all([SERIF(40), SANS(40), SCRIPT(40)].map((f) => document.fonts?.load(f).catch(() => {})))
  await new Promise((r) => setTimeout(r, 0))

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#140904')
  const camera = new THREE.PerspectiveCamera(70, container.clientWidth / container.clientHeight, 0.01, 60)
  camera.position.set(0, EYE, 0)
  const room = await createStudio()
  scene.add(room.group)
  room.stickers.forEach((s) => (s.userData.hover = (on) => s.userData.peel(on)))

  const tweens = []
  const tween = (t) => tweens.push({ ...t, t: -(t.delay ?? 0), ease: t.ease ?? easeOut })
  const cleanups = []
  let ended = false
  let current = -1
  let busy = false
  let focused = null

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

  const ctx = {
    hint: session ? 'Push the thumbstick down or press A to go to the next part' : 'Scroll, use the arrow keys or the buttons below to move through the project',
    cleanups,
    goTo: (i) => goTo(i),
    end,
    focus: (m) => focus(m),
    room,
    tween,
    session: !!session,
    accent: () => room.theme().accent,
    camera,
    scene,
  }

  const sections = []
  for (const s of story) sections.push(await buildSection(s, ctx))
  sections.forEach((s) => scene.add(s.group))

  const hud = new THREE.Group()
  hud.position.set(0, session ? 0.86 : 0.93, session ? -1.15 : -1.25)
  hud.rotation.x = session ? -0.62 : -0.45
  scene.add(hud)
  const prev = plane(pillCanvas('←  Back', { bg: 'rgba(248,239,230,0.14)', fg: C.cream, size: 40, h: 96 }), 0.26)
  const next = plane(pillCanvas('Next  →', { bg: C.cream, fg: C.cocoa, size: 40, h: 96 }), 0.26)
  prev.position.x = -0.5
  next.position.x = 0.5
  prev.userData.onClick = () => goTo(current - 1)
  next.userData.onClick = () => goTo(current + 1)
  const exit = plane(pillCanvas('Leave VR', { bg: C.mandarine, fg: C.cream, size: 32, h: 80 }), 0.18)
  exit.position.set(0.86, 0, 0)
  exit.userData.onClick = end
  const dots = sections.map((s, i) => {
    const d = plane(dotCanvas(false), 0.05)
    d.userData.on = plane(dotCanvas(true), 0.05)
    d.userData.on.visible = false
    d.add(d.userData.on)
    d.position.x = (i - (sections.length - 1) / 2) * 0.065
    d.userData.onClick = () => goTo(i)
    return d
  })
  const plate = document.createElement('canvas')
  plate.width = 1760
  plate.height = 200
  const pg = plate.getContext('2d')
  pg.fillStyle = 'rgba(20,9,4,0.5)'
  pg.beginPath()
  pg.roundRect ? pg.roundRect(0, 0, 1760, 200, 100) : pg.rect(0, 0, 1760, 200)
  pg.fill()
  const backing = plane(plate, 1.76)
  backing.position.set(0.15, -0.025, -0.01)
  backing.renderOrder = -1
  hud.add(backing)
  const label = new THREE.Group()
  label.position.y = -0.075
  hud.add(prev, next, exit, label, ...dots)
  ;[prev, next, exit, ...dots].forEach((b) => {
    b.userData.rest = b.position.clone()
    hoverable(b, 1.12, 0)
  })
  const hudTargets = [prev, next, exit, ...dots]

  const setLabel = (i) => {
    label.clear()
    const t = plane(pillCanvas(`${String(i + 1).padStart(2, '0')} · ${sections[i].label ?? ''}`, { bg: 'rgba(0,0,0,0)', fg: C.cream, size: 34, h: 70, font: SANS }), undefined)
    t.scale.setScalar(0.6)
    label.add(t)
  }

  function enter(i, dir) {
    const sec = sections[i]
    sec.group.visible = true
    sec.items.forEach((o) => {
      const rest = o.userData.rest
      if (o.userData.enter) {
        o.userData.enter(dir)
        return
      }
      o.position.copy(rest)
      if (o.userData.restQ) o.quaternion.copy(o.userData.restQ)
      o.position.y -= 0.35 * dir
      o.scale.setScalar(1)
      setAlpha(o, 0)
      tween({
        dur: 0.95,
        delay: o.userData.delay,
        update: (e) => {
          o.position.y = rest.y - 0.35 * dir * (1 - e)
          setAlpha(o, e)
        },
      })
    })
    sec.onEnter?.()
    dots.forEach((d, k) => (d.userData.on.visible = k === i))
    prev.visible = i > 0
    next.visible = i < sections.length - 1
    setLabel(i)
  }

  function leave(i, dir) {
    const sec = sections[i]
    sec.onLeave?.()
    if (focused) unfocus(true)
    sec.items.forEach((o, k) => {
      const y0 = o.position.y
      tween({
        dur: 0.55,
        delay: k * 0.04,
        ease: easeInOut,
        update: (e) => {
          o.position.y = y0 + 0.35 * dir * e
          setAlpha(o, 1 - e)
        },
        done: () => {
          if (k === sec.items.length - 1) sec.group.visible = false
        },
      })
    })
  }

  let pending = null
  function goTo(i) {
    if (busy) {
      pending = Math.max(0, Math.min(sections.length - 1, (pending ?? current) + Math.sign(i - current)))
      if (i === 0 || Math.abs(i - current) > 1) pending = i
      return
    }
    if (i < 0 || i >= sections.length || i === current) return
    busy = true
    const dir = i > current ? 1 : -1
    if (current >= 0) leave(current, dir)
    const was = current
    current = i
    tween({ dur: 0.01, delay: was >= 0 ? 0.4 : 0, update: () => {}, done: () => enter(i, dir) })
    tween({
      dur: 0.01,
      delay: was >= 0 ? 1.1 : 0.6,
      update: () => {},
      done: () => {
        busy = false
        const p = pending
        pending = null
        if (p !== null && p !== current) goTo(p)
      },
    })
  }

  function focus(m) {
    if (focused === m) return unfocus()
    if (focused) unfocus(true)
    focused = m
    m.userData.focused = true
    const sec = sections[current]
    const fromP = m.position.clone()
    const fromQ = m.quaternion.clone()
    const fromS = m.scale.x
    const head = new THREE.Vector3()
    camera.getWorldPosition(head)
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()))
    fwd.y = 0
    fwd.normalize()
    const toP = new THREE.Vector3(head.x, EYE, head.z).addScaledVector(fwd, 1.25)
    const dummy = new THREE.Object3D()
    dummy.position.copy(toP)
    dummy.lookAt(head.x, EYE, head.z)
    const [w, h] = m.userData.size
    const toS = Math.min(1.15 / h, 1.6 / w, 1.6)
    m.renderOrder = 10
    tween({
      dur: 0.6,
      update: (e) => {
        m.position.lerpVectors(fromP, toP, e)
        m.quaternion.slerpQuaternions(fromQ, dummy.quaternion, e)
        m.scale.setScalar(fromS + (toS - fromS) * e)
      },
    })
    sec.items.forEach((o) => o !== m && tween({ dur: 0.4, update: (e) => setAlpha(o, 1 - 0.75 * e) }))
  }

  function unfocus(instant) {
    const m = focused
    if (!m) return
    focused = null
    const sec = sections[current]
    const fromP = m.position.clone()
    const fromQ = m.quaternion.clone()
    const fromS = m.scale.x
    const dummy = new THREE.Object3D()
    dummy.position.copy(m.userData.rest)
    dummy.lookAt(0, m.userData.rest.y, 0)
    tween({
      dur: instant ? 0.01 : 0.5,
      update: (e) => {
        m.position.lerpVectors(fromP, m.userData.rest, e)
        m.quaternion.slerpQuaternions(fromQ, dummy.quaternion, e)
        m.scale.setScalar(fromS + (1 - fromS) * e)
      },
      done: () => {
        m.userData.focused = false
        m.renderOrder = 0
      },
    })
    if (!instant) sec.items.forEach((o) => o !== m && tween({ dur: 0.4, update: (e) => setAlpha(o, 0.25 + 0.75 * e) }))
  }

  const raycaster = new THREE.Raycaster()
  const targets = () => [...hudTargets.filter((b) => b.visible), ...(sections[current]?.interactive ?? []), ...room.stickers]
  const hitOf = (obj, list) => {
    while (obj && !list.includes(obj)) obj = obj.parent
    return obj
  }
  const pick = () => {
    const list = targets()
    const hit = raycaster.intersectObjects(list, true).find((h) => h.object.visible)
    return { obj: hitOf(hit?.object, list), dist: hit?.distance }
  }
  const setHover = (prevObj, obj) => {
    if (prevObj === obj) return
    if (prevObj && !prevObj.userData.focused) prevObj.userData.hover?.(false, tween)
    if (obj && !obj.userData.focused) obj.userData.hover?.(true, tween)
  }
  const click = (obj) => {
    if (obj?.userData.onClick) return obj.userData.onClick()
    if (focused) unfocus()
  }

  const clock = new THREE.Clock()
  let elapsed = 0
  let dtNow = 0.016
  const frame = (extra) => {
    const dt = Math.min(clock.getDelta(), 0.05)
    dtNow = dt
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i]
      t.t += dt
      if (t.t < 0) continue
      const k = Math.min(1, t.t / t.dur)
      t.update(t.ease(k))
      if (k >= 1) {
        tweens.splice(i, 1)
        t.done?.()
      }
    }
    room.tick(dt)
    elapsed += dt
    sections[current]?.tick?.(elapsed, dt)
    extra?.()
    renderer.render(scene, camera)
  }

  if (session) {
    renderer.xr.enabled = true
    renderer.xr.setReferenceSpaceType('local-floor')
    session.addEventListener('end', () => end())
    await renderer.xr.setSession(session)

    const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)])
    const controllers = [0, 1].map((i) => {
      const c = renderer.xr.getController(i)
      const ray = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: C.cream, transparent: true, opacity: 0.6 }))
      ray.scale.z = 4
      c.add(ray)
      c.userData = { ray, hover: null, stickReady: true, btnReady: true }
      c.addEventListener('connected', (e) => (c.userData.source = e.data))
      c.addEventListener('disconnected', () => (c.userData.source = null))
      c.addEventListener('selectstart', () => {
        const h = c.userData.hover
        if (!h?.userData.grab || h.userData.focused) return
        c.userData.held = h
        h.userData.homeParent = h.parent
        h.userData.hover?.(false, tween)
        c.attach(h)
      })
      c.addEventListener('selectend', () => {
        const h = c.userData.held
        if (!h) return
        c.userData.held = null
        c.userData.justDropped = true
        h.userData.homeParent.attach(h)
        const fromP = h.position.clone()
        const fromQ = h.quaternion.clone()
        tween({
          dur: 0.6,
          ease: easeInOut,
          update: (e) => {
            h.position.lerpVectors(fromP, h.userData.rest, e)
            h.quaternion.slerpQuaternions(fromQ, h.userData.restQ, e)
          },
        })
      })
      c.addEventListener('select', () => {
        if (c.userData.justDropped) return (c.userData.justDropped = false)
        click(c.userData.hover)
      })
      scene.add(c)
      return c
    })
    const rot = new THREE.Matrix4()
    renderer.setAnimationLoop(() =>
      frame(() => {
        controllers.forEach((c) => {
          const d = c.userData
          rot.identity().extractRotation(c.matrixWorld)
          raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld)
          raycaster.ray.direction.set(0, 0, -1).applyMatrix4(rot)
          if (d.held) {
            d.ray.scale.z = 0.3
          }
          const { obj, dist } = d.held ? { obj: null } : pick()
          setHover(d.hover, obj)
          d.hover = obj
          d.ray.scale.z = dist ?? 4
          const pad = d.source?.gamepad
          if (!pad) return
          const y = pad.axes[3] ?? 0
          const glide = sections[current]?.glide
          if (glide) {
            if (Math.abs(y) > 0.15) glide(-y * dtNow * 1.1)
          } else if (d.hover?.userData.scroll) {
            if (Math.abs(y) > 0.15) d.hover.userData.scroll(y * 18)
            d.stickReady = Math.abs(y) < 0.3
            return
          }
          if (d.held) {
            const x = pad.axes[2] ?? 0
            if (Math.abs(x) > 0.15) d.held.rotateY(x * 0.06)
            return
          }
          if (!glide && d.stickReady && Math.abs(y) > 0.7) {
            d.stickReady = false
            goTo(current + (y > 0 ? 1 : -1))
          } else if (Math.abs(y) < 0.3) d.stickReady = true
          const a = pad.buttons[4]?.pressed
          const b = pad.buttons[5]?.pressed
          if (d.btnReady && (a || b)) {
            d.btnReady = false
            goTo(current + (a ? 1 : -1))
          } else if (!a && !b) d.btnReady = true
        })
      }),
    )
    goTo(0)
    return { end }
  }

  let yaw = 0
  let pitch = 0
  let drag = null
  let hover = null
  let wheelLock = 0
  const pointer = new THREE.Vector2()
  const el = renderer.domElement
  const aim = (e) => {
    const r = el.getBoundingClientRect()
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
  }
  const down = (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }
    el.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    aim(e)
    if (drag) {
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
      if (focused?.userData.grab) {
        focused.rotateY((e.movementX || 0) * 0.01)
        return
      }
      yaw = drag.yaw + dx * 0.003
      pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.003, -0.6, 0.6)
      return
    }
    const { obj } = pick()
    setHover(hover, obj)
    hover = obj
    el.style.cursor = obj?.userData.onClick ? 'pointer' : 'grab'
  }
  const up = (e) => {
    const wasClick = drag && !drag.moved
    drag = null
    if (wasClick) {
      aim(e)
      click(pick().obj)
    }
  }
  const wheel = (e) => {
    e.preventDefault()
    if (hover?.userData.scroll) return hover.userData.scroll(e.deltaY * 0.8)
    if (sections[current]?.glide) return sections[current].glide(e.deltaY * 0.004)
    const now = performance.now()
    if (now < wheelLock || Math.abs(e.deltaY) < 8) return
    wheelLock = now + 900
    goTo(current + (e.deltaY > 0 ? 1 : -1))
  }
  const key = (e) => {
    if (sections[current]?.glide && ['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) {
      e.preventDefault()
      return sections[current].glide(e.key === 'ArrowUp' || e.key === 'w' ? 0.3 : -0.3)
    }
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) goTo(current + 1)
    if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) goTo(current - 1)
    if (e.key === 'Escape') (focused ? unfocus() : end())
  }
  const resize = () => {
    camera.aspect = container.clientWidth / container.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }
  el.style.touchAction = 'none'
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('wheel', wheel, { passive: false })
  window.addEventListener('keydown', key)
  window.addEventListener('resize', resize)
  cleanups.push(() => {
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('wheel', wheel)
    window.removeEventListener('keydown', key)
    window.removeEventListener('resize', resize)
  })

  renderer.setAnimationLoop(() =>
    frame(() => {
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    }),
  )
  goTo(0)
  return { end, goTo: (i) => goTo(i), get current() { return current } }
}
