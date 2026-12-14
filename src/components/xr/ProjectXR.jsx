import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { asList as list } from '../../pages/templates/parts'
import './ProjectXR.css'

async function bestXrMode() {
  if (!navigator.xr?.isSessionSupported) return null
  try {
    if (await navigator.xr.isSessionSupported('immersive-vr')) return 'immersive-vr'
  } catch {
    return null
  }
  return null
}

const SCREEN_KEYS = ['screens', 'mockups', 'final_web_screens', 'website']
const isVideo = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url)
const screensOf = (p) => SCREEN_KEYS.flatMap((k) => p.imagesBy?.(k) ?? []).filter((i) => i.url && !isVideo(i.url))

export const hasXrScreens = (p) => screensOf(p).length > 0

export function xrStory(p, d) {
  const b = p.basics ?? {}
  const story = []
  story.push({
    kind: 'intro',
    label: 'Intro',
    eyebrow: p.categories?.map((c) => c.name).join(' · '),
    title: p.title,
    body: b.tagline || b.description,
    cover: p.thumbnail_url || b.cover_url,
  })
  if (d.context_headline || d.context_body)
    story.push({
      kind: 'text',
      label: 'Context',
      eyebrow: 'The context',
      title: d.context_headline,
      body: d.context_body,
      cards: (d.context_cards ?? []).map((c) => ({ title: c.title ?? c.number, body: c.body })),
    })
  if (d.problem_headline)
    story.push({
      kind: 'text',
      label: 'Problem',
      eyebrow: 'The problem',
      title: d.problem_headline,
      body: d.problem_body,
      cards: (d.problem_cards ?? []).map((c) => ({ title: c.title, body: c.body })),
      tones: [['#f35b44', '#f8efe6'], ['#632928', '#f8efe6'], ['#f35b44', '#f8efe6'], ['#632928', '#f8efe6']],
      image: d.problem_image || null,
    })
  if (d.behavior_personas?.length)
    story.push({
      kind: 'personas',
      label: 'People',
      eyebrow: 'Who it is for',
      title: d.behavior_headline || 'The people behind it',
      personas: d.behavior_personas.map((ps) => ({
        name: ps.name ?? ps.title,
        role: ps.role,
        bio: ps.bio,
        goals: list(ps.goals).join(' · '),
        pain: list(ps.pain_points).join(' · '),
      })),
      takeaway: d.behavior_takeaway,
    })
  if (d.journey_steps?.length)
    story.push({
      kind: 'journey',
      label: 'Journey',
      eyebrow: 'User journey',
      title: d.journey_headline || 'The journey',
      body: d.journey_body,
      steps: d.journey_steps.map((s, i) => ({ number: s.number ?? String(i + 1).padStart(2, '0'), title: s.title, body: s.body })),
    })
  if (d.design_palette?.length || d.design_fonts?.length)
    story.push({
      kind: 'design',
      label: 'Design',
      eyebrow: 'Design system',
      title: 'Colour & type',
      palette: (d.design_palette ?? []).map((c) => c.hex ?? c).filter(Boolean),
      fonts: d.design_fonts ?? [],
    })
  const screens = screensOf(p)
  if (screens.length)
    story.push({ kind: 'screens', label: 'Screens', eyebrow: 'Final screens', title: 'Every screen, all around you', screens: screens.map((i) => ({ url: i.url, label: i.label })) })
  const video = d.walkthrough_video || p.imagesBy?.('walkthrough')?.find((i) => i.url)?.url
  if (video) story.push({ kind: 'video', label: 'Prototype', eyebrow: 'Prototype', title: 'See it in action', url: video })
  story.push({ kind: 'outro', label: 'The end', title: 'Thanks for stepping in', body: p.title })
  return story
}

const isGraphic = (p) => (p.categories ?? []).some((c) => c.slug === 'graphic-design') || p.primaryCategory?.slug === 'graphic-design'
const brandImages = (p) => ['out_in_the_world', 'made_to_live', 'gallery'].flatMap((k) => p.imagesBy?.(k) ?? []).filter((i) => i.url && !isVideo(i.url))

export function xrKindOf(p, key) {
  if (key === 'ux') return hasXrScreens(p) ? 'ux' : null
  if (key !== 'branding') return null
  if (isGraphic(p)) return (p.imagesBy?.('gallery') ?? []).some((i) => i.url && !isVideo(i.url)) ? 'graphic' : null
  const d = p.branding_template ?? {}
  return d.logo_primary_mark || brandImages(p).length ? 'brand' : null
}

function brandStory(p, d) {
  const b = p.basics ?? {}
  const palette = (d.palette ?? []).map((c) => c.hex ?? c).filter(Boolean)
  const story = [
    {
      kind: 'intro',
      label: 'Intro',
      eyebrow: p.categories?.map((c) => c.name).join(' · '),
      title: p.title,
      body: b.tagline || b.description,
      cover: p.thumbnail_url || b.cover_url,
      palette,
    },
  ]
  if (d.brief_body) story.push({ kind: 'brief', label: 'Brief', title: 'Brief & audience', body: d.brief_body, note: d.brief_note, noteTitle: 'Mission' })
  const concepts = [...(p.imagesBy?.('concept') ?? []), ...(p.imagesBy?.('visual_style') ?? [])].map((i) => i.url)
  if (d.concept_body) story.push({ kind: 'concept', label: 'Concept', title: 'The idea', body: d.concept_body, images: concepts })
  if (d.logo_primary_mark || d.logo_variations)
    story.push({
      kind: 'logo',
      label: 'Logo',
      eyebrow: 'Logo system',
      title: 'Watch it come together',
      primary: d.logo_primary_mark || d.logo_variations,
      variations: d.logo_primary_mark ? d.logo_variations : null,
      colorVariations: d.logo_color_variations,
      clearSpace: d.logo_clear_space,
    })
  if (palette.length) story.push({ kind: 'palette', label: 'Colour', eyebrow: 'Colour & type', title: 'Paint the room', palette, fonts: d.fonts ?? [] })
  const assets = [
    d.pattern_1 && { url: d.pattern_1, label: 'Pattern', wallpaper: true },
    d.pattern_2 && { url: d.pattern_2, label: 'Pattern', wallpaper: true },
    d.mascot && { url: d.mascot, label: 'Mascot' },
    d.illustrations && { url: d.illustrations, label: 'Illustrations' },
  ].filter(Boolean)
  if (assets.length) story.push({ kind: 'patterns', label: 'Patterns', eyebrow: 'Patterns & assets', title: 'The brand all around you', assets })
  const shop = brandImages(p).map((i) => i.url)
  if (shop.length) story.push({ kind: 'shop', label: 'Shop', eyebrow: 'Out in the world', title: 'Welcome to the pop-up shop', images: shop })
  story.push({ kind: 'brand-outro', label: 'The end', title: 'Thanks for stepping in', body: p.title })
  return story
}

function graphicStory(p, d) {
  const b = p.basics ?? {}
  const images = (p.imagesBy?.('gallery') ?? []).filter((i) => i.url && !isVideo(i.url)).map((i) => ({ url: i.url, label: i.label }))
  const key = `${p.slug} ${p.title}`.toLowerCase()
  const display = /social|\bposts\b|feed|instagram/.test(key)
    ? 'feed'
    : /card/.test(key)
      ? 'cards'
      : /shirt|tee|merch/.test(key)
        ? 'rail'
        : /illustr|city|panorama/.test(key)
          ? 'panorama'
          : 'gallery'
  const titles = { feed: 'Straight from the feed', cards: 'Pick a card', rail: 'Fresh off the rail', panorama: 'Step into the illustrations', gallery: 'On the wall' }
  const story = [
    {
      kind: 'intro',
      label: 'Intro',
      eyebrow: p.categories?.map((c) => c.name).join(' · '),
      title: p.title,
      body: b.tagline || b.description,
      cover: p.thumbnail_url || b.cover_url,
    },
  ]
  if (d.brief_body) story.push({ kind: 'brief', label: 'Brief', title: 'The brief', body: d.brief_body, note: d.brief_note, noteTitle: 'Note' })
  const layers = (p.imagesBy?.('vr_layers') ?? []).filter((i) => i.url)
  if (layers.length > 1) {
    const name = (layers[0].label ?? '').split('·')[0].trim()
    story.push({
      kind: 'dive',
      label: name || 'Step inside',
      eyebrow: 'Step inside',
      title: name ? `Walk into ${name}` : 'Walk into the poster',
      layers: layers.map((l, i) => ({ url: l.url, depth: parseFloat(l.caption) || 3 + (layers.length - i) })),
    })
  }
  story.push({ kind: display, label: 'The work', eyebrow: p.title, title: titles[display], images, project: p.title, handle: p.title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 22), app: p.title })
  if (display !== 'gallery' && images.length > 1) story.push({ kind: 'gallery', label: 'Gallery', eyebrow: 'Every piece', title: 'On the wall', images, project: p.title })
  story.push({ kind: 'brand-outro', label: 'The end', title: 'Thanks for visiting', body: p.title })
  return story
}

export default function ProjectXR({ project, data, kind = 'ux' }) {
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
          story: kind === 'brand' ? brandStory(project, data) : kind === 'graphic' ? graphicStory(project, data) : xrStory(project, data),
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
  }, [open, mode, project, data, kind])

  const label = mode ? 'View in VR' : 'Preview in VR'

  return (
    <>
      <button type="button" className="p-live p-xr" onClick={() => (setError(''), setOpen(true))} title={mode ? 'Opens in your headset' : 'Open this page on a Meta Quest for the full VR experience'}>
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
                  Scroll or use the arrow keys to move through the project · click things to interact · drag to look around.
                  <br />
                  On a Meta Quest this opens as a full VR experience.
                </p>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
