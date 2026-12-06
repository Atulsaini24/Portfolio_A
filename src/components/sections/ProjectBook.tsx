"use client";

import {
  motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, useVelocity, type MotionValue,
} from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { projects, site, type Project } from "@/data/site";
import { useSite } from "@/lib/site-context";
import { prefersReducedMotion } from "@/lib/motion";
import { StatusPill, addressFor, small } from "./project-bits";
import { PERSPECTIVE, useBookCurl } from "./book-curl";

/**
 * The projects as a book. Leaf 0 is the title page; leaf k (1..P) carries project k-1's screenshots on its
 * front and the next chapter's text on its back; the last leaf's back is the closing page.
 *
 *   spread 0      contents (fixed, left)        | title page (leaf 0 front)
 *   spread k      project k-1 text (leaf k-1 back) | project k-1 shots (leaf k front)
 *   spread P + 1  closing page (leaf P back)    | back cover (fixed, right)
 */
const P = projects.length;
const LEAVES = P + 1;
const SPREADS = LEAVES + 1;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pad = (n: number) => String(n).padStart(2, "0");
const firstSentence = (s: string) => s.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? s;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const spreadLabel = (s: number) => (s === 0 ? "Contents" : s === SPREADS - 1 ? "The end" : projects[s - 1].name);

function Foot({ left, page }: { left: string; page: number }) {
  return <footer className="pg-foot"><span>{left}</span><span>{page}</span></footer>;
}

function Corner() {
  return <i className="pg-corner" aria-hidden="true" />;
}

function Contents({ goTo }: { goTo: (s: number) => void }) {
  const live = projects.filter((p) => p.liveUrl).length;
  return (
    <article className="pg pg-contents">
      <header className="pg-head"><span>{site.name}</span><span>Selected work</span></header>
      <div className="pg-body">
        <h3 className="pg-h">Contents</h3>
        <ol className="toc">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <button onClick={() => goTo(i + 1)}>
                <span className="num">{pad(i + 1)}</span>
                <span className="t"><b>{p.name}</b><small>{p.kind}</small></span>
                <span className="leader" aria-hidden="true" />
                <span className="toc-pn">{2 * (i + 1)}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="pg-note">{live} of {P} are live right now. Every number comes from the project’s own benchmarks.</p>
      </div>
      <Foot left="Atul Saini · Selected work" page={0} />
    </article>
  );
}

function TitlePage() {
  return (
    <article className="pg pg-cover">
      <header className="pg-head"><span>Vol. 1</span><span>2026</span></header>
      <div className="pg-body">
        <p className="eyebrow">{site.name}</p>
        <h3>Selected<br />work</h3>
        <p className="lede">{P} products, built end to end and measured. Each chapter is a real project you can open, try, or read the source of.</p>
        <p className="pg-turn">Scroll to turn the page <span aria-hidden="true">→</span></p>
      </div>
      <Foot left="Full-stack developer and AI engineer" page={1} />
      <Corner />
    </article>
  );
}

function ProjectText({ p, n, onOpen }: { p: Project; n: number; onOpen: () => void }) {
  return (
    <article className="pg pg-text" data-tone={p.tone} style={{ "--accent": p.accent } as never}>
      <header className="pg-head"><span>Chapter {pad(n)}</span><StatusPill project={p} /></header>
      <div className="pg-body">
        <p className="pg-kind">{p.kind} · {p.year}</p>
        <h3 className="pg-title">{p.name}</h3>
        <p className="pg-tag">{p.tagline}</p>
        <dl className="pg-stats">
          {p.stats.map((s) => <div key={s.label}><dt>{s.value}</dt><dd>{s.label}</dd></div>)}
        </dl>
        <div className="chips">{p.stack.slice(0, 6).map((s) => <span key={s}>{s}</span>)}</div>
        <div className="pg-actions">
          <button className="pg-open" onClick={onOpen}>Read the case study <span aria-hidden="true">→</span></button>
          {p.liveUrl && <a className="pg-live" href={p.liveUrl} target="_blank" rel="noopener">Live site ↗</a>}
          {!p.liveUrl && p.sourceUrl && <a className="pg-live" href={p.sourceUrl} target="_blank" rel="noopener">Source ↗</a>}
        </div>
      </div>
      <Foot left={site.name} page={2 * n} />
    </article>
  );
}

function Shot({ p, index }: { p: Project; index: number }) {
  const shot = p.shots[index];
  return (
    <div className="browser">
      <div className="browser-bar" aria-hidden="true"><i /><i /><i /><span>{addressFor(p)}</span></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={small(shot.src)} srcSet={`${small(shot.src)} 800w, ${shot.src} 1600w`} sizes="(max-width: 1400px) 40vw, 560px"
        alt={shot.alt} loading="lazy" decoding="async" width={1600} height={1000} />
    </div>
  );
}

function ProjectShots({ p, n, onOpen }: { p: Project; n: number; onOpen: () => void }) {
  return (
    <article className="pg pg-shots" style={{ "--accent": p.accent } as never}>
      <header className="pg-head"><span>{p.name}</span><span>Fig. {n}</span></header>
      <div className="pg-body">
        <button className="pg-shot main" onClick={onOpen} data-cursor="Open" aria-label={`Open the ${p.name} case study`}>
          <Shot p={p} index={0} />
        </button>
        {p.shots[1] && <div className="pg-shot second"><Shot p={p} index={1} /></div>}
        <p className="pg-caption"><b>Fig. {n}.</b> {firstSentence(p.summary)}</p>
      </div>
      <Foot left={p.role.split(":")[0]} page={2 * n + 1} />
      <Corner />
    </article>
  );
}

function ClosingPage() {
  const { setAskOpen, hasResume } = useSite();
  return (
    <article className="pg pg-end">
      <header className="pg-head"><span>Epilogue</span><span>To be continued</span></header>
      <div className="pg-body">
        <h3 className="pg-h">Still being written.</h3>
        <p className="lede">Warren is the chapter I’m writing now, and there’s more after it. I’m happy to walk you through the code, the benchmarks, or the decisions behind any of these.</p>
        <div className="pg-end-actions">
          <button className="pg-open" onClick={() => setAskOpen(true)}>Ask my AI about them</button>
          <a className="pg-live" href={site.github} target="_blank" rel="noopener">GitHub ↗</a>
          {hasResume && <a className="pg-live" href={site.resume} target="_blank" rel="noopener">Resume ↗</a>}
        </div>
      </div>
      <Foot left={site.name} page={2 * LEAVES} />
    </article>
  );
}

function BackCover() {
  const { navigate } = useSite();
  return (
    <article className="pg pg-cover pg-back">
      <div className="pg-body">
        <Image src="/assets/raven.png" alt="" width={120} height={104} className="pg-raven" />
        <h3>Let’s build<br />the next one.</h3>
        <button className="pg-open lime" onClick={() => navigate("contact")}>Get in touch <span aria-hidden="true">→</span></button>
      </div>
      <footer className="pg-foot"><span>{site.email}</span><span>Fin.</span></footer>
    </article>
  );
}

function Leaf({ index, pages, ready, spread, front, back }: {
  index: number; pages: MotionValue<number>; ready: MotionValue<number>; spread: number;
  front: React.ReactNode; back: React.ReactNode;
}) {
  const t = useTransform(pages, (v) => clamp01(v - index));
  const rotateY = useTransform(t, (v) => v * -180);
  // Unturned leaves stack with the lowest on top; turned ones with the highest on top; a turning leaf rides above both.
  const zIndex = useTransform(pages, (v) => {
    const d = v - index;
    if (d > 0.002 && d < 0.998) return 50;
    return d >= 0.998 ? index + 1 : LEAVES - index;
  });
  // While the WebGL page (see book-curl.ts) is turning this leaf, the flat one steps aside.
  const visibility = useTransform([t, ready], ([v, m]: number[]) =>
    ((m >> index) & 1) === 1 && v > 0.001 && v < 0.999 ? "hidden" : "visible");
  const frontShade = useTransform(t, (v) => Math.min(1, v * 2.2) * 0.5);
  const backShade = useTransform(t, (v) => Math.min(1, (1 - v) * 2.2) * 0.5);
  return (
    <motion.div className="leaf" style={{ zIndex }}>
      <motion.div className="leaf-flat" style={{ rotateY, transformPerspective: PERSPECTIVE, visibility }}>
        <motion.div className="face face-front" inert={spread !== index}>
          {front}
          <motion.i className="shade" style={{ opacity: frontShade }} />
        </motion.div>
        <motion.div className="face face-back" inert={spread !== index + 1}>
          {back}
          <motion.i className="shade" style={{ opacity: backShade }} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function ProjectBook({ onOpen }: { onOpen: (p: Project) => void }) {
  const { scrollToY } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const [spread, setSpread] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const raw = useTransform(scrollYProgress, (v) => v * LEAVES);
  const smooth = useSpring(raw, { stiffness: 120, damping: 26, mass: 0.9, restDelta: 0.0005 });
  const reduced = prefersReducedMotion();

  const pages = reduced ? raw : smooth;

  // Which way the pages are moving. The free edge leads in that direction, so the paper curls the right way both ways.
  const dirTarget = useMotionValue(1);
  const dir = useSpring(dirTarget, { stiffness: 140, damping: 24 });
  const velocity = useVelocity(pages);
  const bookRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const curlReady = useMotionValue(0);
  // The book only shows on screens big enough for it (see globals.css); phones never pay for WebGL.
  const [bookShown, setBookShown] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 761px) and (min-height: 421px)");
    const update = () => setBookShown(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useBookCurl({ book: bookRef, canvas: canvasRef, pages, dir, ready: curlReady, leaves: LEAVES, enabled: !reduced && bookShown });
  useMotionValueEvent(velocity, "change", (v) => {
    if (Math.abs(v) > 0.05) dirTarget.set(Math.sign(v));
  });

  useMotionValueEvent(pages, "change", (v) => setSpread(Math.round(Math.min(LEAVES, Math.max(0, v)))));

  // Where the page has to scroll for a spread to lie open.
  const yFor = useCallback((s: number) => {
    const el = ref.current;
    if (!el) return 0;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return top + (s / LEAVES) * (el.offsetHeight - window.innerHeight);
  }, []);
  // While a turn we started is under way, the settle-on-idle logic below keeps its hands off.
  const navigatingUntil = useRef(0);
  const goTo = useCallback((s: number) => {
    const target = Math.max(0, Math.min(LEAVES, s));
    const distance = Math.abs(target - raw.get());
    const duration = Math.min(2.6, 0.85 + distance * 0.32);
    navigatingUntil.current = performance.now() + duration * 1000 + 120;
    // Ease in and out, like a hand lifting a page and laying it down.
    scrollToY(yFor(target), duration, easeInOut);
  }, [raw, scrollToY, yFor]);

  // When scrolling stops halfway through a turn, let the page fall open.
  const idle = useRef(0);
  const settle = useCallback(() => {
    window.clearTimeout(idle.current);
    const wait = Math.max(170, navigatingUntil.current - performance.now());
    idle.current = window.setTimeout(() => {
      if (performance.now() < navigatingUntil.current) return settle();
      if (document.documentElement.classList.contains("is-locked")) return;
      const v = raw.get();
      if (v <= 0 || v >= LEAVES) return;
      const f = v - Math.floor(v);
      if (f > 0.015 && f < 0.985) goTo(Math.round(v));
    }, wait);
  }, [goTo, raw]);
  useMotionValueEvent(raw, "change", settle);
  useEffect(() => () => window.clearTimeout(idle.current), []);

  // Arrow keys turn pages while the book fills the screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.altKey || e.ctrlKey || e.metaKey || document.documentElement.classList.contains("is-locked")) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const r = ref.current?.getBoundingClientRect();
      if (!r || r.top > 1 || r.bottom < window.innerHeight - 1 || getComputedStyle(ref.current!).display === "none") return;
      e.preventDefault();
      goTo(Math.round(raw.get()) + (e.key === "ArrowRight" ? 1 : -1));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [goTo, raw]);

  // Clicking empty paper turns the page: right half forward, left half back.
  const onBookClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    goTo(Math.round(raw.get()) + (e.clientX > r.left + r.width / 2 ? 1 : -1));
  };

  // The shadow a turning leaf casts on the page beneath it.
  const turn = useTransform(pages, (v) => (v <= 0 || v >= LEAVES ? 0 : v - Math.floor(v)));
  const castRight = useTransform(turn, (f) => (f < 0.5 ? Math.sin(Math.PI * f) * (1 - f) * 1.1 : 0));
  const castLeft = useTransform(turn, (f) => (f > 0.5 ? Math.sin(Math.PI * f) * f * 1.1 : 0));
  const castRightScale = useTransform(turn, (f) => 1 - f * 1.6);
  const castLeftScale = useTransform(turn, (f) => f * 1.6 - 0.6);
  // Page edges: the stack of paper thins on one side as it thickens on the other.
  const edgeLeft = useTransform(pages, (v) => (3 + clamp01(v / LEAVES) * 9) / 12);
  const edgeRight = useTransform(pages, (v) => (3 + (1 - clamp01(v / LEAVES)) * 9) / 12);

  return (
    <div className="book-scroll" ref={ref} style={{ "--leaves": LEAVES } as never}>
      <div className="book-stage">
        <div className="book-wrap">
          <div className="book" ref={bookRef} onClick={onBookClick} role="group" aria-roledescription="book" aria-label="Projects, as a book">
            <i className="book-floor" aria-hidden="true" />
            <i className="book-cover" aria-hidden="true" />
            <motion.i className="edge edge-left" style={{ scaleX: edgeLeft }} aria-hidden="true" />
            <motion.i className="edge edge-right" style={{ scaleX: edgeRight }} aria-hidden="true" />

            <div className="base base-left" inert={spread !== 0}><Contents goTo={goTo} /></div>
            <div className="base base-right" inert={spread !== SPREADS - 1}><BackCover /></div>

            {Array.from({ length: LEAVES }, (_, i) => (
              <Leaf
                key={i} index={i} pages={pages} ready={curlReady} spread={spread}
                front={i === 0 ? <TitlePage /> : <ProjectShots p={projects[i - 1]} n={i} onOpen={() => onOpen(projects[i - 1])} />}
                back={i < P ? <ProjectText p={projects[i]} n={i + 1} onOpen={() => onOpen(projects[i])} /> : <ClosingPage />}
              />
            ))}

            <canvas className="book-curl" ref={canvasRef} aria-hidden="true" />
            <motion.i className="cast cast-right" style={{ opacity: castRight, scaleX: castRightScale }} aria-hidden="true" />
            <motion.i className="cast cast-left" style={{ opacity: castLeft, scaleX: castLeftScale }} aria-hidden="true" />
            <i className="spine" aria-hidden="true" />
          </div>
        </div>

        <div className="book-ui">
          <button className="book-nav" onClick={() => goTo(spread - 1)} disabled={spread === 0} aria-label="Previous page">←</button>
          <div className="book-dots">
            {Array.from({ length: SPREADS }, (_, s) => (
              <button key={s} onClick={() => goTo(s)} aria-label={`Go to ${spreadLabel(s)}`} aria-current={spread === s} />
            ))}
          </div>
          <button className="book-nav" onClick={() => goTo(spread + 1)} disabled={spread === SPREADS - 1} aria-label="Next page">→</button>
          <span className="book-label" aria-live="polite">{spreadLabel(spread)}</span>
          <span className="book-hint">Scroll, click a page, or press ← →</span>
        </div>
      </div>
    </div>
  );
}
