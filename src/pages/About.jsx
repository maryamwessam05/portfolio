import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Pill from "../components/Pill";
import { Media, Sticker } from "../components/Shared";
import lettersSvg from "../assets/about-letters.svg?raw";
import {
  isVideo,
  coverOf,
  cvLink,
  getContent,
  getProjects,
  getSettings,
  useData,
} from "../lib/data";
import "./About.css";

gsap.registerPlugin(ScrollTrigger);

const BOOK_COLORS = [
  "var(--mandarine)",
  "var(--lilac)",
  "var(--olive)",
  "var(--sky)",
  "var(--blush)",
];
const PAGE_THEMES = [
  { bg: "var(--cream)", fg: "var(--cocoa)" },
  { bg: "var(--cocoa)", fg: "var(--cream)" },
  { bg: "var(--olive)", fg: "var(--cream)" },
];
const TOOL_COLORS = [
  "var(--olive)",
  "var(--red)",
  "var(--olive)",
  "var(--sky)",
  "var(--blush)",
];
const TOOL_STYLE = {
  affinity: { bg: "var(--olive)", fg: "var(--cream)" },
  illustrator: { bg: "var(--red)", fg: "var(--cream)" },
  photoshop: { bg: "var(--olive)", fg: "var(--cream)" },
  figma: { bg: "var(--lilac)", fg: "var(--cocoa)" },
  "html-css": { bg: "var(--sky)", fg: "var(--cocoa)" },
  javascript: { bg: "var(--yellow)", fg: "var(--cocoa)" },
  react: { bg: "var(--blush)", fg: "var(--cocoa)" },
  supabase: { bg: "var(--yellow)", fg: "var(--cocoa)" },
};
const toolKey = (name) =>
  name.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const VALUES = [
  [
    "Listen first",
    "Ask better questions. Make room for the people behind the problem.",
    "var(--mandarine)",
    "headphones",
    "var(--cream)",
  ],
  [
    "Make it simple",
    "Find what matters. Let everything else get out of the way.",
    "var(--sky)",
    "folder",
  ],
  [
    "Prototype early",
    "Make the idea tangible. Learn more by trying than by guessing.",
    "var(--blush)",
    "laptop",
  ],
  [
    "Ship and polish",
    "Stay close to the build. The little details deserve a good finish.",
    "var(--yellow)",
    "bag",
  ],
];

export default function About() {
  const { data: content } = useData("content", getContent);
  const { data: settings } = useData("settings", getSettings);
  const { data: projects } = useData("projects", getProjects);
  const covers = (projects ?? [])
    .map(coverOf)
    .filter((u) => u && !u.endsWith("/") && !isVideo(u));
  const intro =
    content?.about_intro ||
    "I'm Maryam, a curious designer based in Cairo. I connect visual storytelling, thoughtful experiences, and the code that brings them to life.";
  const [first, ...rest] = intro.split(/(?<=\.)\s+/);
  const codesBoard = useRef(null);

  useEffect(() => {
    let t;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, []);
  useStickOn(codesBoard, Math.min(covers.length, 4));

  return (
    <div className="page about">
      <section className="a-hero">
        <AboutHeroArt />
        <div className="a-hero__actions" data-reveal>
          <Pill to="/works">View work</Pill>
          <Pill
            href={cvLink(settings)}
            download="Maryam_Wessam_CV.pdf"
            variant="filled"
            icon="/assets/ic-download.png"
          >
            Download CV
          </Pill>
        </div>
        <ScrollText className="a-hero__intro" lines={[first, rest.join(" ")]} />
      </section>

      <section className="a-codes stripes stripes--soft">
        <div className="a-codes__board" ref={codesBoard}>
          <img
            className="a-codes__blob"
            src="/assets/blob-about.png"
            alt=""
            aria-hidden="true"
          />
          {covers.slice(0, 4).map((src, i) => (
            <div key={src} className={`a-codes__img a-codes__img--${i}`}>
              <img src={src} alt="" loading="lazy" />
            </div>
          ))}
          <ScrollText
            className="a-codes__text"
            lines={[
              ["Designer", { doodle: "flower" }, "who codes."],
              ["Coder who", { doodle: "waves" }, "designs."],
            ]}
            end="center 45%"
          />
        </div>
      </section>

      <Bookshelf slides={content?.about_journey ?? []} />
      <Values />
      <Workplaces items={content?.about_workplaces ?? []} />
      <OnRepeat audio={content?.about_on_repeat?.audio_url} />
    </div>
  );
}

const DOODLES = {
  flower: {
    src: "/assets/doodle-flower.png",
    w: 158,
    h: 142,
    strokes: [{ d: "M79 26 A45 45 0 1 1 78.9 26", width: 96 }],
  },
  waves: {
    src: "/assets/doodle-waves.png",
    w: 214,
    h: 118,
    strokes: [
      {
        d: "M6 14 C38 4 68 6 95 18 C120 29 145 6 175 5 C190 4 201 11 209 22",
        width: 28,
      },
      {
        d: "M2 52 C30 38 60 40 90 55 C115 67 140 46 170 44 C188 43 200 52 209 62",
        width: 28,
      },
      {
        d: "M2 92 C30 78 60 78 90 94 C115 107 140 86 170 82 C188 80 200 90 209 102",
        width: 28,
      },
    ],
  },
};

function Doodle({ name }) {
  const id = `doodle-${name}-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const d = DOODLES[name];
  return (
    <svg
      className={`doodle doodle--${name}`}
      viewBox={`0 0 ${d.w} ${d.h}`}
      style={{ aspectRatio: `${d.w} / ${d.h}` }}
      aria-hidden="true"
    >
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        x="-20"
        y="-20"
        width={d.w + 40}
        height={d.h + 40}
      >
        {d.strokes.map((s) => (
          <path
            key={s.d}
            className="doodle__trace"
            d={s.d}
            fill="none"
            stroke="#fff"
            strokeWidth={s.width}
            strokeLinecap="round"
          />
        ))}
      </mask>
      <image href={d.src} width={d.w} height={d.h} mask={`url(#${id})`} />
    </svg>
  );
}

function ScrollText({
  lines,
  className,
  start = "top 85%",
  end = "bottom 40%",
}) {
  const ref = useRef(null);
  const parts = lines.map((l) => (Array.isArray(l) ? l : [l]));
  const key = JSON.stringify(parts);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = [...root.querySelectorAll(".st-word, .doodle")];
    const traces = (el) => [...el.querySelectorAll(".doodle__trace")];
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!items.length || reduce) return;

    const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    const marks = [];
    let t = 0;
    items.forEach((el) => {
      if (el.classList.contains("st-word")) {
        tl.fromTo(
          el,
          { opacity: 0.12, y: "0.25em" },
          { opacity: 1, y: 0, duration: 0.5 },
          t,
        );
        t += 0.12;
      } else {
        const draw = gsap.timeline({ paused: true });
        traces(el).forEach((p, k) => {
          const len = p.getTotalLength();
          gsap.set(p, {
            strokeDasharray: `${len} ${len + 10}`,
            strokeDashoffset: len + 5,
          });
          draw.to(
            p,
            { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut" },
            k * 0.28,
          );
        });
        marks.push({ at: t, draw });
        t += 0.3;
      }
    });
    tl.to({}, { duration: 0.01 }, t);
    const total = tl.duration();
    tl.scrollTrigger = ScrollTrigger.create({
      trigger: root,
      start,
      end,
      scrub: 0.6,
      animation: tl,
      onUpdate: ({ progress }) =>
        marks.forEach((m) => {
          const reached = progress * total >= m.at
          if (reached && !m.on) m.draw.play()
          else if (!reached && m.on) m.draw.reverse()
          m.on = reached
        }),
    });
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      marks.forEach((m) => m.draw.kill());
    };
  }, [key]);

  const text = parts
    .map((l) => l.filter((x) => typeof x === "string").join(" "))
    .join(" ");
  return (
    <p className={`scroll-text ${className}`} ref={ref} aria-label={text}>
      {parts.map((line, l) => (
        <span key={l} aria-hidden="true">
          {l > 0 && <br />}
          {line.map((piece, j) =>
            typeof piece === "string" ? (
              piece
                .split(/\s+/)
                .filter(Boolean)
                .map((w, i) => (
                  <span key={`${j}-${i}`} className="st-word">
                    {w}{" "}
                  </span>
                ))
            ) : (
              <span key={j} className="st-doodle">
                <Doodle name={piece.doodle} />{" "}
              </span>
            ),
          )}
        </span>
      ))}
    </p>
  );
}

function useStickOn(ref, count) {
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const cards = [...root.querySelectorAll(".a-codes__img")];
    if (!cards.length) return;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: "top 90%",
        end: "top 25%",
        scrub: 0.5,
      },
    });
    cards.forEach((card, i) => {
      const tilt = i % 2 ? 1 : -1;
      const at = i * 0.35;
      tl.fromTo(
        card,
        {
          opacity: 0,
          scale: 1.45,
          rotation: tilt * 14,
          y: -60,
          boxShadow: "0 50px 70px rgba(0,0,0,0.35)",
        },
        {
          opacity: 1,
          scale: 1,
          rotation: 0,
          y: 0,
          boxShadow: "0 14px 30px rgba(0,0,0,0.25)",
          duration: 0.8,
          ease: "power3.in",
        },
        at,
      )
        .to(
          card,
          { scaleX: 1.04, scaleY: 0.96, duration: 0.08, ease: "power1.out" },
          at + 0.8,
        )
        .to(
          card,
          { scaleX: 1, scaleY: 1, duration: 0.2, ease: "power2.out" },
          at + 0.88,
        );
    });
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set(cards, { clearProps: "opacity,transform,translate,rotate,scale,boxShadow" });
    };
  }, [ref, count]);
}

const STAGE = { x: -49, y: 10, w: 1274, h: 445 }
const at = ([x, y, w]) => ({
  left: `${((x - STAGE.x) / STAGE.w) * 100}%`,
  top: `${((y - STAGE.y) / STAGE.h) * 100}%`,
  width: `${(w / STAGE.w) * 100}%`,
})
const HERO_STICKERS = [
  { name: 'cups', box: [-27.4, 16.2, 175.5], corner: 'br' },
  { name: 'disco', box: [791.8, 27.6, 128.5], corner: 'bl' },
  { name: 'laptop', box: [1097.8, 14.9, 127.3], corner: 'bl' },
  { name: 'folder', box: [1063.9, 307.7, 135.2], corner: 'br' },
  { name: 'headphones', box: [336.9, 263.2, 182], corner: 'bl' },
  { name: 'bag', box: [-48.8, 250.5, 127.4], corner: 'br' },
]
const LETTERS_BOX = [17.3, 118.6, 1199.9]
const PHOTO_BOX = { x: 563, y: 117, w: 442, h: 278 }

function AboutHeroArt() {
  const stage = useRef(null)

  useLayoutEffect(() => {
    const root = stage.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const letters = [...root.querySelectorAll('.a-letter')]
    const byName = (n) => letters.find((l) => l.dataset.letter === n)
    const about = ['A', 'B', 'O', 'U', 'T'].map(byName).filter(Boolean)
    const me = ['M', 'E'].map(byName).filter(Boolean)
    const photo = root.querySelector('.a-hero__photo')
    const stickers = [...root.querySelectorAll('.a-hero__sticker')]

    const ctx = gsap.context(() => {
      letters.forEach((l) => {
        const len = l.getTotalLength()
        gsap.set(l, { stroke: '#F8EFE6', strokeWidth: 2.5, strokeDasharray: len, strokeDashoffset: len, fillOpacity: 0 })
      })
      gsap.set(photo, { scale: 0, transformOrigin: '50% 60%' })
      gsap.set(stickers, { opacity: 0 })

      const write = (l) =>
        gsap
          .timeline()
          .to(l, { strokeDashoffset: 0, duration: 0.55, ease: 'power1.inOut' })
          .to(l, { fillOpacity: 1, duration: 0.3, ease: 'power1.out' }, '-=0.15')
          .set(l, { strokeWidth: 0 })

      const tl = gsap.timeline({ delay: 0.6 })
      about.forEach((l, i) => tl.add(write(l), i * 0.32))
      tl.addLabel('aboutDone')
      tl.to(photo, { scale: 1, duration: 0.75, ease: 'back.out(1.7)' }, 'aboutDone')
      me.forEach((l, i) => tl.add(write(l), `aboutDone+=${i * 0.32}`))
      stickers.forEach((st, i) => {
        const tilt = i % 2 ? 1 : -1
        tl.fromTo(
          st,
          { opacity: 0, scale: 1.6, rotation: tilt * 18, y: -50, filter: 'drop-shadow(0 40px 40px rgba(0,0,0,0.45))' },
          { opacity: 1, scale: 1, rotation: 0, y: 0, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.18))', duration: 0.38, ease: 'power3.in' },
          `aboutDone+=${0.75 + i * 0.18}`,
        )
          .to(st, { scaleX: 1.06, scaleY: 0.94, duration: 0.07 })
          .to(st, { scaleX: 1, scaleY: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)', clearProps: 'transform,filter,opacity' })
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div className="a-hero__stage" ref={stage} role="img" aria-label="About me — a photo of Maryam surrounded by stickers">
      <div className="a-hero__letters" style={at(LETTERS_BOX)} dangerouslySetInnerHTML={{ __html: lettersSvg }} />
      <div
        className="a-hero__photo"
        style={{
          ...at([PHOTO_BOX.x, PHOTO_BOX.y, PHOTO_BOX.w]),
          height: `${(PHOTO_BOX.h / STAGE.h) * 100}%`,
        }}
      >
        <div className="a-hero__gif" aria-hidden="true">
          <img src="/assets/about-photo.gif" alt="" />
        </div>
      </div>
      {HERO_STICKERS.map((st) => (
        <Sticker
          key={st.name}
          src={`/assets/about-hero/st-${st.name}.png`}
          className="a-hero__sticker"
          style={at(st.box)}
          wobble={false}
          corner={st.corner}
        />
      ))}
    </div>
  )
}

function Bookshelf({ slides }) {
  const [i, setI] = useState(0);
  if (!slides.length) return null;
  const s = slides[i];
  return (
    <section className="shelf section">
      <h2 className="shelf__title" data-reveal>
        Different tools. Same curiosity.
      </h2>
      <div className="shelf__row">
        <article
          className="shelf__page"
          style={{
            "--page-bg": PAGE_THEMES[i % PAGE_THEMES.length].bg,
            "--page-fg": PAGE_THEMES[i % PAGE_THEMES.length].fg,
          }}
        >
          <div className="shelf__content" key={i}>
            <div className="shelf__meta">
              <span>{s.years_label}</span>
              <span>
                {String(i + 1).padStart(2, "0")} /{" "}
                {String(slides.length).padStart(2, "0")}
              </span>
            </div>
            <h3 className="shelf__h">{s.title}</h3>
            <p className="shelf__body">{s.body}</p>
            <div className="shelf__tools">
              {(s.tools ?? []).map((t, k) => {
                const key = toolKey(t);
                const style = TOOL_STYLE[key];
                return (
                  <span
                    key={t}
                    className="shelf__tool"
                    style={{
                      background: style?.bg ?? TOOL_COLORS[k % TOOL_COLORS.length],
                      color: style?.fg ?? "var(--cream)",
                      rotate: `${k % 2 ? -6 : 7}deg`,
                    }}
                  >
                    {style && (
                      <span
                        className="shelf__tool-icon"
                        style={{ "--icon": `url(/assets/tool-icons/${key}.png)` }}
                        aria-hidden="true"
                      />
                    )}
                    {t}
                  </span>
                );
              })}
            </div>
            <p className="script shelf__script">{s.script_line}</p>
          </div>
        </article>
        <div className="shelf__books" role="tablist" aria-label="Chapters">
          {slides.map((b, k) => (
            <button
              key={b.title}
              role="tab"
              aria-selected={i === k}
              className={`book book--${k % 3} ${i === k ? "is-open" : ""}`}
              style={{ "--bg": BOOK_COLORS[k % BOOK_COLORS.length] }}
              onClick={() => setI(k)}
            >
              <span className="book__deco" aria-hidden="true" />
              <span className="book__label">{b.spine_label}</span>
              <span className="visually-hidden">{b.title}</span>
              <span
                className="book__deco book__deco--bottom"
                aria-hidden="true"
              />
            </button>
          ))}
          <span className="shelf__floor" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

function Values() {
  const grid = useRef(null);

  useEffect(() => {
    const cards = grid.current ? [...grid.current.querySelectorAll(".value")] : [];
    if (!cards.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mm = gsap.matchMedia();
    const from = (i) => ({ opacity: 0, y: 90, rotation: i % 2 ? 4 : -4 });
    const to = { opacity: 1, y: 0, rotation: 0, ease: "power2.out" };
    mm.add("(min-width: 861px)", () => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: grid.current, start: "top 95%", end: "top 30%", scrub: 0.6 },
      });
      cards.forEach((card, i) => tl.fromTo(card, from(i), { ...to, duration: 1 }, i * 0.75));
    });
    mm.add("(max-width: 860px)", () => {
      cards.forEach((card, i) =>
        gsap.fromTo(card, from(i), {
          ...to,
          scrollTrigger: { trigger: card, start: "top 95%", end: "top 65%", scrub: 0.6 },
        }),
      );
    });
    return () => {
      mm.revert();
      gsap.set(cards, { clearProps: "opacity,transform,translate,rotate,scale,boxShadow" });
    };
  }, []);

  return (
    <section className="values">
      <div className="values__inner">
        <h2 className="values__title" data-reveal>
          Thoughtful by nature.
        </h2>
        <p className="values__sub" data-reveal>
          A few things I bring to every project, whatever shape it takes.
        </p>
        <div className="values__grid" ref={grid}>
          {VALUES.map(([t, b, bg, st, fg], i) => (
            <article
              key={t}
              className="value"
              style={{ "--bg": bg, color: fg }}
            >
              <img
                className="value__st"
                src={`/assets/st-${st}.png`}
                alt=""
                aria-hidden="true"
              />
              <h3>{t}</h3>
              <p>{b}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Workplaces({ items }) {
  if (!items.length) return null;
  return (
    <section className="work-places section">
      <h2 className="tpl-heading" data-reveal>
        Workplaces that lost a gem
      </h2>
      <ul className="work-places__list">
        {items.map((w, i) => (
          <li
            key={w.company_name + i}
            data-reveal
            style={{ "--delay": `${i * 0.08}s` }}
          >
            <div className="work-places__logo">
              {w.logo_url ? (
                <img src={w.logo_url} alt="" />
              ) : (
                <span>{w.company_name.slice(0, 1)}</span>
              )}
            </div>
            <div>
              <p className="work-places__name">{w.company_name}</p>
              <p className="work-places__date">{w.date}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OnRepeat({ audio }) {
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const el = document.getElementById("on-repeat-audio");
    if (el) (playing ? el.pause() : el.play()).catch?.(() => {});
    setPlaying((p) => !p);
  };
  return (
    <section className="repeat section">
      <h2 className="tpl-heading" data-reveal>
        my on repeat
      </h2>
      <button
        className={`repeat__player ${playing ? "is-playing" : ""}`}
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? "Pause" : "Play"}
      >
        <Media src="/assets/record-player.png" alt="" />
      </button>
      {audio && <audio id="on-repeat-audio" src={audio} loop />}
      <p className="repeat__hint script">
        {playing ? "now spinning" : "tap to spin"}
      </p>
    </section>
  );
}
