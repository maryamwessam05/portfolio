import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { HIDDEN_CATEGORIES } from '../config'

const cache = new Map()
const loaders = new Map()
const listeners = new Map()

// Which cached keys depend on which table. A change in the dashboard to any of
// these tables refreshes every key that starts with one of the listed prefixes.
const TABLE_KEYS = {
  projects: ['projects', 'project:', 'testimonials'],
  project_categories: ['projects', 'project:'],
  categories: ['categories', 'projects', 'project:'],
  project_images: ['project:'],
  project_tools: ['project:'],
  tools: ['tools', 'project:'],
  testimonials: ['testimonials', 'project:'],
  content: ['content'],
  services: ['services'],
  site_settings: ['settings'],
  posts: ['posts', 'post:'],
  guestbook_entries: ['guestbook'],
}

const updating = new Set()
const updatingListeners = new Set()
const setUpdating = (key, on) => {
  const had = updating.size > 0
  on ? updating.add(key) : updating.delete(key)
  if (had !== updating.size > 0) updatingListeners.forEach((fn) => fn(updating.size > 0))
}

export function useUpdating() {
  const [on, setOn] = useState(updating.size > 0)
  useEffect(() => {
    updatingListeners.add(setOn)
    return () => updatingListeners.delete(setOn)
  }, [])
  return on
}

function load(key) {
  const loader = loaders.get(key)
  if (!loader) return
  setUpdating(key, true)
  loader()
    .then((data) => {
      cache.set(key, data)
      listeners.get(key)?.forEach((fn) => fn({ data, loading: false, error: null }))
    })
    .catch((error) => console.error(`[data:${key}]`, error))
    .finally(() => setUpdating(key, false))
}

const pending = new Set()
let timer = null
function refresh(prefixes) {
  for (const key of new Set([...cache.keys(), ...listeners.keys()])) {
    if (prefixes.some((pre) => key === pre || (pre.endsWith(':') && key.startsWith(pre)))) pending.add(key)
  }
  // a dashboard save can touch several tables at once, so batch them
  clearTimeout(timer)
  timer = setTimeout(() => {
    pending.forEach((key) => (listeners.get(key)?.size ? load(key) : cache.delete(key)))
    pending.clear()
  }, 250)
}

let channel = null
function startRealtime() {
  if (channel || typeof window === 'undefined') return
  channel = supabase.channel('site-live')
  Object.keys(TABLE_KEYS).forEach((table) =>
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => refresh(TABLE_KEYS[table])),
  )
  channel.subscribe()
  // catch anything missed while the tab was in the background
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh(Object.values(TABLE_KEYS).flat())
  })
}

export function useData(key, loader) {
  const [state, setState] = useState(() =>
    cache.has(key) ? { data: cache.get(key), loading: false, error: null } : { data: null, loading: true, error: null },
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    startRealtime()
    loaders.set(key, loader)
    const listener = (next) => alive && setState(next)
    if (!listeners.has(key)) listeners.set(key, new Set())
    listeners.get(key).add(listener)
    const retryWhenOnline = () => alive && setAttempt((n) => n + 1)

    if (cache.has(key)) {
      setState({ data: cache.get(key), loading: false, error: null })
    } else {
      setState((s) => ({ ...s, loading: true, error: null }))
      loader()
        .then((data) => {
          cache.set(key, data)
          if (alive) setState({ data, loading: false, error: null })
        })
        .catch((error) => {
          console.error(`[data:${key}]`, error)
          if (!alive) return
          setState({ data: null, loading: false, error })
          window.addEventListener('online', retryWhenOnline, { once: true })
        })
    }
    return () => {
      alive = false
      listeners.get(key)?.delete(listener)
      window.removeEventListener('online', retryWhenOnline)
    }
  }, [key, attempt])

  return { ...state, retry: () => setAttempt((n) => n + 1) }
}

const unwrap = ({ data, error }) => {
  if (error) throw error
  return data
}

const PROJECT_LIST_FIELDS = `
  id, title, slug, thumbnail_url, basics, is_featured, featured_order, created_at,
  project_categories ( is_primary, categories ( id, name, slug, template_key, display_order ) )
`

function shapeProject(p) {
  const cats = (p.project_categories ?? [])
    .filter((pc) => pc.categories && !HIDDEN_CATEGORIES.includes(pc.categories.slug))
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.categories.display_order - b.categories.display_order)
    .map((pc) => pc.categories)
  return { ...p, categories: cats, primaryCategory: cats[0] ?? null, basics: p.basics ?? {} }
}

export async function getProjects() {
  const rows = unwrap(
    await supabase
      .from('projects')
      .select(PROJECT_LIST_FIELDS)
      .eq('status', 'published')
      .order('featured_order', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false }),
  )
  return rows.map(shapeProject)
}

const isRealTestimonial = (t) => t?.quote?.trim() && t.author_name?.trim() && !/^client name$/i.test(t.author_name.trim())

export async function getProject(slug) {
  const row = unwrap(
    await supabase
      .from('projects')
      .select(
        `*,
        project_categories ( is_primary, categories ( id, name, slug, template_key, display_order ) ),
        project_tools ( tools ( name, type ) ),
        project_images ( id, section_key, media_type, url, label, caption, sort_order ),
        testimonials ( quote, author_name, author_role, is_featured )`,
      )
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle(),
  )
  if (!row) return null
  const p = shapeProject(row)
  p.tools = (row.project_tools ?? []).map((t) => t.tools).filter(Boolean)
  p.images = [...(row.project_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  p.imagesBy = (key) => p.images.filter((i) => i.section_key === key)
  p.testimonial = (row.testimonials ?? []).filter(isRealTestimonial).sort((a, b) => Number(b.is_featured) - Number(a.is_featured))[0] ?? null
  return p
}

export async function getCategories() {
  const rows = unwrap(await supabase.from('categories').select('*').order('display_order'))
  return rows.filter((c) => !HIDDEN_CATEGORIES.includes(c.slug))
}

export async function getContent() {
  const rows = unwrap(await supabase.from('content').select('id, page, text_value, json_value').order('sort_order'))
  return Object.fromEntries(rows.map((r) => [r.id, r.json_value ?? r.text_value]))
}

export async function getServices() {
  return unwrap(await supabase.from('services').select('*').order('sort_order'))
}

export async function getSettings() {
  const rows = unwrap(await supabase.from('site_settings').select('*').limit(1))
  return rows[0] ?? {}
}

export async function getTestimonials() {
  const rows = unwrap(
    await supabase
      .from('testimonials')
      .select('quote, author_name, author_role, is_featured, projects ( title, slug )')
      .order('is_featured', { ascending: false }),
  )
  return (rows ?? []).filter(isRealTestimonial)
}

export async function getTools() {
  return unwrap(await supabase.from('tools').select('name, type'))
}

export async function getPosts() {
  return unwrap(
    await supabase
      .from('posts')
      .select('id, title, slug, excerpt, cover_url, published_at, body')
      .eq('status', 'published')
      .order('published_at', { ascending: false }),
  )
}

export async function getPost(slug) {
  return unwrap(
    await supabase.from('posts').select('*').eq('slug', slug).eq('status', 'published').maybeSingle(),
  )
}

export async function getGuestbook() {
  return unwrap(
    await supabase
      .from('guestbook_entries')
      .select('id, name, message, sticker, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(6),
  )
}

export async function signGuestbook({ name, message, sticker }) {
  unwrap(await supabase.from('guestbook_entries').insert({ name: name || 'Anonymous', message, sticker }))
}

export async function sendContactMessage({ name, email, message, serviceId = null }) {
  unwrap(await supabase.from('contact_messages').insert({ name, email, message, service_id: serviceId }))
}

export const readMinutes = (text = '') => Math.max(1, Math.round(text.split(/\s+/).length / 200))

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export const coverOf = (p) => p?.thumbnail_url || p?.basics?.cover_url || ''
export const headerCoverOf = (p) => p?.basics?.cover_url || p?.thumbnail_url || ''

export const isVideo = (url = '') => /\.(mp4|webm|mov)(\?|$)/i.test(url)

export const cvLink = (settings) =>
  settings?.cv_url?.startsWith('http') ? settings.cv_url : '/Maryam_Wessam_CV.pdf'
