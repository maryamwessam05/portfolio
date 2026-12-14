import { useEffect, useState } from 'react'
import { useUpdating } from '../lib/data'
import './LoadingStates.css'

const WORK_SPANS = [3, 3, 2, 2, 2, 3, 3]

export function Skel({ w = '100%', h = 16, r = 8, className = '', style }) {
  return <span className={`skel ${className}`} style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />
}

function Status({ label = 'Loading' }) {
  return <span className="visually-hidden" role="status">{label}…</span>
}

export function PageSkeleton({ light }) {
  return (
    <div className={`page skel-page ${light ? 'page--cream skel-light' : ''}`}>
      <Status />
      <div className="container--wide skel-page__head">
        <Skel w="38%" h="clamp(54px, 7vw, 110px)" r={14} />
        <Skel w="24%" h={22} />
      </div>
      <div className="container--wide skel-page__grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skel-card" style={{ '--i': i }}>
            <Skel h="auto" r={10} className="skel-card__img" />
            <Skel w="70%" h={26} />
            <Skel w="45%" h={14} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function WorksSkeleton() {
  return (
    <div className="page works">
      <Status label="Loading projects" />
      <div className="container--wide skel-filters">
        {[64, 120, 96, 140, 110, 90].map((w, i) => (
          <Skel key={i} w={w} h={30} r={999} className="skel--on-cream" />
        ))}
      </div>
      <div className="works__grid container--wide">
        {WORK_SPANS.map((span, i) => (
          <div key={i} className="work-card skel-work" style={{ '--i': i, gridColumn: `span ${span}` }}>
            <div className="work-card__img">
              <Skel h="100%" r={8} />
            </div>
            <div className="work-card__meta">
              <Skel w="55%" h={28} />
              <Skel w={90} h={12} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ProjectSkeleton() {
  return (
    <div className="page project">
      <Status label="Loading project" />
      <header className="p-hero container--wide">
        <div className="p-hero__tags">
          <Skel w={110} h={32} r={999} />
          <Skel w={140} h={32} r={999} />
        </div>
        <div className="p-hero__head">
          <div style={{ flex: 1, alignSelf: 'stretch' }}>
            <Skel w="62%" h="clamp(56px, 8vw, 120px)" r={14} />
            <Skel w="40%" h={22} style={{ marginTop: 18 }} />
          </div>
          <div className="skel-row">
            <Skel w={120} h={48} r={999} />
            <Skel w={150} h={48} r={999} />
          </div>
        </div>
        <div className="p-hero__cover">
          <Skel h="100%" r={0} />
        </div>
        <div className="skel-info">
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <Skel w="60%" h={30} />
              <Skel w="80%" h={14} style={{ marginTop: 10 }} />
            </div>
          ))}
        </div>
      </header>
    </div>
  )
}

export function JournalSkeleton() {
  return (
    <>
      <Status label="Loading posts" />
      <div className="j-board__grid">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="skel-post" style={{ '--rot': `${[4, -3, 7, -4, 3, -2][i]}deg`, '--i': i }}>
          <Skel h="auto" r={0} className="skel-post__img" />
          <Skel w="80%" h={26} />
          <Skel w="95%" h={12} />
          <Skel w="60%" h={12} />
        </div>
      ))}
      </div>
    </>
  )
}

export function ArticleSkeleton() {
  return (
    <article className="page page--cream post skel-light">
      <Status label="Loading post" />
      <div className="post__wrap">
        <Skel w={170} h={16} />
        <div style={{ marginTop: 40 }}>
          <Skel w={200} h={14} />
          <Skel w="85%" h="clamp(44px, 6vw, 84px)" r={12} style={{ marginTop: 16 }} />
          <Skel w="60%" h="clamp(44px, 6vw, 84px)" r={12} style={{ marginTop: 10 }} />
          <Skel w="70%" h={20} style={{ marginTop: 24 }} />
        </div>
        <Skel h="auto" r={20} className="skel-article__cover" />
        {[96, 100, 92, 98, 70].map((w, i) => (
          <Skel key={i} w={`${w}%`} h={16} style={{ marginTop: 14 }} />
        ))}
      </div>
    </article>
  )
}

export function ConnectionIssue({ onRetry, light, compact }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)
  const [trying, setTrying] = useState(false)
  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  const retry = () => {
    setTrying(true)
    onRetry?.()
    setTimeout(() => setTrying(false), 1200)
  }
  const card = (
    <div className={`conn-card ${light ? 'conn-card--light' : ''}`} role="alert">
      <span className="conn-card__chip">{offline ? "You're offline" : 'Connection issue'}</span>
      <svg className="conn-card__icon" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 26c13-12 35-12 48 0" />
        <path d="M16 34c9-8 23-8 32 0" />
        <path d="M24 42c5-4 11-4 16 0" />
        <circle cx="32" cy="50" r="3.5" />
        <path className="conn-card__slash" d="M14 12l36 40" />
      </svg>
      <h2 className="conn-card__title">{offline ? 'No internet right now' : 'This didn’t load'}</h2>
      <p className="conn-card__body">
        {offline
          ? 'It will load by itself as soon as you’re back online.'
          : 'Something slipped on the way here. Give it another go.'}
      </p>
      <button type="button" className="conn-card__retry" onClick={retry} disabled={trying}>
        {trying ? 'Trying…' : 'Retry'}
      </button>
    </div>
  )
  if (compact) return card
  return <div className={`page conn-page ${light ? 'page--cream' : ''}`}>{card}</div>
}

export function UpdatingChip() {
  const busy = useUpdating()
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (busy) {
      const t = setTimeout(() => setShow(true), 250)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setShow(false), 500)
    return () => clearTimeout(t)
  }, [busy])
  return (
    <div className={`updating-chip ${show ? 'is-on' : ''}`} role="status" aria-live="polite">
      <span className="updating-chip__dot" aria-hidden="true" />
      {show ? 'Updating…' : ''}
    </div>
  )
}
