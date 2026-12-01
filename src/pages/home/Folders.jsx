import { useState } from 'react'
import { Link } from 'react-router-dom'
import TitleStack from '../../components/TitleStack'
import { Media, Sticker } from '../../components/Shared'
import { categoryStyle } from '../../lib/theme'
import { coverOf } from '../../lib/data'
import './Folders.css'

const LAYOUT = {
  branding: { tab: 13 },
  'ux-ui-design': { tab: 40 },
  'motion-graphics': { tab: 58 },
  'contextual-research': { tab: 8 },
  'game-ux-ui': { tab: 80 },
  'coding-development': { tab: 34 },
  'interactive-3d-design': { tab: 70 },
  'xr-interaction-design': { tab: 28 },
  'graphic-design': { tab: 96 },
}

const ACTIVE = { bg: '#632928', fg: 'var(--cream)' }

function tilt(slug, i) {
  let h = 0
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const size = 2 + (h % 100) / 100
  const sign = (h >> 7) % 2 ? 1 : -1
  return (i % 2 ? sign : -sign) * size
}
const FOLDER_STICKERS = { 'game-ux-ui': 'disco', 'coding-development': 'cups', 'xr-interaction-design': 'folder', 'graphic-design': 'cups' }

export default function Folders({ categories, projects }) {
  const [open, setOpen] = useState(null)
  const ordered = categories.filter((c) => c.slug !== 'xr-interaction-design').sort((a, b) => hasWork(a) - hasWork(b))
  function hasWork(c) {
    return projects.some((p) => p.categories.some((pc) => pc.slug === c.slug)) ? 1 : 0
  }
  const last = ordered.length - 1

  return (
    <section className="serve section">
      <TitleStack script="what i" main="Serve" />
      <div className="folders" onMouseLeave={() => setOpen(null)}>
        {ordered.map((c, i) => {
          const { bg, fg } = categoryStyle(c.slug)
          const lay = LAYOUT[c.slug] ?? { tab: 10 + ((i * 23) % 60) }
          const work = projects.filter((p) => p.categories.some((pc) => pc.slug === c.slug)).slice(0, 8)
          const isOpen = open === c.slug || (open === null && i === last)
          const color = isOpen ? ACTIVE : { bg, fg }
          return (
            <div
              key={c.slug}
              className={`folder ${isOpen ? 'is-open' : ''}`}
              style={{ '--bg': color.bg, '--fg': color.fg, '--tab': `${lay.tab}%`, '--t': lay.tab / 100, '--rot': `${tilt(c.slug, i).toFixed(2)}deg`, zIndex: i + 1 }}
              onMouseEnter={() => setOpen(c.slug)}
              onFocus={() => setOpen(c.slug)}
            >
              <button
                className="folder__tab"
                onClick={() => setOpen(isOpen && i !== last ? null : c.slug)}
                aria-expanded={isOpen}
              >
                {c.name}
              </button>
              <div className="folder__body">
                <div className="folder__strip">
                  {work.length ? (
                    work.map((p) => (
                      <Link key={p.id} to={`/work/${p.slug}`} className="folder__thumb" tabIndex={isOpen ? 0 : -1}>
                        <Media src={coverOf(p)} alt={p.title} />
                        <span>{p.title}</span>
                      </Link>
                    ))
                  ) : (
                    <p className="folder__empty">New work for this folder is on the way.</p>
                  )}
                </div>
                <Link to={`/works?category=${c.slug}`} className="folder__all" tabIndex={isOpen ? 0 : -1}>
                  see all {c.name.toLowerCase()} →
                </Link>
                {FOLDER_STICKERS[c.slug] && <Sticker name={FOLDER_STICKERS[c.slug]} className="folder__sticker" />}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
