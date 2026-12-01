import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { asList as list } from '../../pages/templates/parts'
import './ProjectXR.css'

async function bestXrMode() {
  if (!navigator.xr?.isSessionSupported) return null
  try {
    if (await navigator.xr.isSessionSupported('immersive-ar')) return 'immersive-ar'
    if (await navigator.xr.isSessionSupported('immersive-vr')) return 'immersive-vr'
  } catch {
  }
  return null
}

const SCREEN_KEYS = ['screens', 'mockups', 'final_web_screens', 'website']
const isVideo = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url)
const screensOf = (p) => SCREEN_KEYS.flatMap((k) => p.imagesBy?.(k) ?? []).filter((i) => i.url && !isVideo(i.url))

export const hasXrScreens = (p) => screensOf(p).length > 0

export function xrBlocks(p, d) {
  const blocks = []
  const b = p.basics ?? {}
  blocks.push({
    eyebrow: p.categories?.map((c) => c.name).join(' · '),
    title: p.title,
    body: b.tagline || b.description,
    bg: '#f8efe6',
  })
  if (d.context_headline || d.context_body)
    blocks.push({
      eyebrow: 'The Context',
      title: d.context_headline,
      body: d.context_body,
      items: (d.context_cards ?? []).map((c) => ({ title: c.title ?? c.number, body: c.body })),
      bg: '#b8d8ff',
    })
  if (d.problem_headline)
    blocks.push({
      eyebrow: 'The Problem',
      title: d.problem_headline,
      items: (d.problem_cards ?? []).map((c) => ({ title: c.title, body: c.body })),
      bg: '#f35b44',
      fg: '#f8efe6',
      accent: '#f8efe6',
    })
  if (d.problem_image) blocks.push({ type: 'image', url: d.problem_image, label: 'Problem' })
  ;(d.behavior_personas ?? []).forEach((ps) =>
    blocks.push({
      eyebrow: 'Persona',
      title: ps.name ?? ps.title,
      body: [ps.role, ps.bio].filter(Boolean).join(' — '),
      items: [
        { title: 'Goals', body: list(ps.goals).join(' · ') },
        { title: 'Pain points', body: list(ps.pain_points).join(' · ') },
      ].filter((x) => x.body),
      bg: '#eabcd7',
    }),
  )
  if (d.journey_steps?.length)
    blocks.push({
      eyebrow: 'User Journey',
      title: d.journey_headline || 'The journey',
      items: d.journey_steps.map((s, i) => ({ title: `${s.number ?? String(i + 1).padStart(2, '0')}  ${s.title}`, body: s.body })),
      bg: '#ffe9a6',
    })
  screensOf(p).forEach((img) => blocks.push({ type: 'image', url: img.url, label: img.label }))
  return blocks
}

export default function ProjectXR({ project, data }) {
  const [mode, setMode] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const stage = useRef(null)
  const view = useRef(null)

  useEffect(() => {
    bestXrMode().then(setMode)
  }, [])

  useEffect(() => {
    if (mode) import('./scene.js')
  }, [mode])

  useEffect(() => {
    if (!open || !stage.current) return
    let cancelled = false
    import('./scene.js')
      .then(({ startSpatialView }) =>
        startSpatialView({
          mode: mode ?? 'preview',
          blocks: xrBlocks(project, data),
          container: stage.current,
          onEnd: () => !cancelled && setOpen(false),
        }),
      )
      .then((v) => (view.current = v))
      .catch((e) => {
        setError(e?.message || 'Could not start the headset view.')
        setOpen(false)
      })
    return () => {
      cancelled = true
      view.current?.end()
      view.current = null
    }
  }, [open, mode, project, data])

  const label = mode === 'immersive-ar' ? 'View in your space' : mode ? 'View in VR' : 'Preview in 3D'

  return (
    <>
      <button type="button" className="p-live p-xr" onClick={() => (setError(''), setOpen(true))} title={mode ? 'Opens in your headset' : 'Open this page on a Meta Quest to see it around you'}>
        <svg viewBox="0 0 32 20" aria-hidden="true">
          <path d="M3 4.5C3 3 4 2 5.5 2h21C28 2 29 3 29 4.5v8c0 1.6-1 2.5-2.5 2.5H21l-2.6-3.3c-1.2-1.5-3.6-1.5-4.8 0L11 15H5.5C4 15 3 14 3 12.5z" />
          <circle cx="10" cy="8.5" r="2.6" />
          <circle cx="22" cy="8.5" r="2.6" />
        </svg>
        {label}
      </button>
      {error && <p className="p-xr__error">{error}</p>}
      {open &&
        createPortal(
          <div className={`xr-overlay ${mode ? 'is-headset' : ''}`} role="dialog" aria-label={`${project.title} in 3D`}>
            <div className="xr-overlay__stage" ref={stage} />
            {!mode && (
              <>
                <button type="button" className="xr-overlay__close" onClick={() => setOpen(false)}>
                  Close
                </button>
                <p className="xr-overlay__hint">
                  Drag to look around · drag a screen to move it · scroll to bring it closer.
                  <br />
                  On a Meta Quest this opens around you: point and pull the trigger (or pinch) to grab a screen.
                </p>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
