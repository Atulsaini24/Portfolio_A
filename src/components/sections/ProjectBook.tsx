"use client";

import {
  animate, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform,
  type AnimationPlaybackControls, type MotionValue,
} from "motion/react";
import Image from "next/image";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
/** A page turn: lifts gently, travels, and lays down softly. */
const TURN_EASE = [0.42, 0.06, 0.24, 1] as const;
/** Two pages side by side needs a wide, tall enough window; otherwise the book shows one page at a time. */
const TWO_PAGE = "(min-width: 900px) and (min-height: 520px) and (min-aspect-ratio: 5/4)";
/** Below this height even one page is too small to read, so the Work section shows cards instead. */
const BOOK_ON = "(min-height: 440px)";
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

const Leaf = memo(function Leaf({ index, pages, ready, frontActive, backActive, front, back }: {
  index: number; pages: MotionValue<number>; ready: MotionValue<number>; frontActive: boolean; backActive: boolean;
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
  const visibility = useTransform([pages, ready], ([p, m]: number[]) => {
    const v = clamp01(p - index);
    // While the WebGL page (see book-curl.ts) is turning this leaf, the flat one steps aside.
    if (((m >> index) & 1) === 1 && v > 0.001 && v < 0.999) return "hidden";
    // Only the open spread and whatever a turning page uncovers can be seen; the rest of each stack is buried, and
    // hiding it saves the GPU from compositing a dozen full-size pages every frame.
    const s = Math.floor(p + 1e-4);
    const seen = index === s - 1 || index === s || (index === s + 1 && p - s > 0.001);
    return seen ? "visible" : "hidden";
  });
  const frontShade = useTransform(t, (v) => Math.min(1, v * 2.2) * 0.5);
  const backShade = useTransform(t, (v) => Math.min(1, (1 - v) * 2.2) * 0.5);
  return (
    <motion.div className="leaf" style={{ zIndex }}>
      <motion.div className="leaf-flat" style={{ rotateY, transformPerspective: PERSPECTIVE, visibility }}>
        <div className="face face-front" inert={!frontActive}>
          {front}
          <motion.i className="shade" style={{ opacity: frontShade }} />
        </div>
        <div className="face face-back" inert={!backActive}>
          {back}
          <motion.i className="shade" style={{ opacity: backShade }} />
        </div>
      </motion.div>
    </motion.div>
  );
});

type Mode = "two" | "single" | "off";

/**
 * Where you are in the book is a "stop". On wide screens a stop is a spread. On phones the book shows one page at a
 * time, so each spread has two stops (its left page, then its right), and turning a leaf pans the view along with it.
 * Scrolling picks the stop; the turn itself always plays as one smooth, timed flip, never scrubbed halfway.
 */
export function ProjectBook({ onOpen }: { onOpen: (p: Project) => void }) {
  const { scrollToY } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = prefersReducedMotion();

  const [mode, setMode] = useState<Mode>("two");
  useEffect(() => {
    const two = window.matchMedia(TWO_PAGE), on = window.matchMedia(BOOK_ON);
    const update = () => setMode(!on.matches ? "off" : two.matches ? "two" : "single");
    update();
    two.addEventListener("change", update); on.addEventListener("change", update);
    return () => { two.removeEventListener("change", update); on.removeEventListener("change", update); };
  }, []);
  const single = mode === "single";
  const stops = single ? SPREADS * 2 : SPREADS;
  const singleMV = useMotionValue(0);
  useEffect(() => { singleMV.set(single ? 1 : 0); }, [single, singleMV]);

  // u: the position in the book, in stops. It is animated, never tied directly to the scroll position.
  const u = useMotionValue(0);
  const pages = useTransform([u, singleMV], ([v, sg]: number[]) => {
    if (!sg) return v;
    const s = Math.floor(v / 2), r = v - 2 * s;
    return r <= 1 ? s : s + (r - 1);
  });
  const pan = useTransform([u, singleMV], ([v, sg]: number[]) => {
    if (!sg) return 0;
    const s = Math.floor(v / 2), r = v - 2 * s;
    return r <= 1 ? r : 2 - r;
  });
  const pageWidth = useMotionValue(0);
  const panX = useTransform([pan, pageWidth, singleMV], ([p, w, sg]: number[]) => (sg ? (0.5 - p) * w : 0));
  useEffect(() => {
    const el = bookRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => pageWidth.set(el.offsetWidth / 2));
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageWidth]);

  const [stop, setStop] = useState(0);
  const spread = single ? Math.floor(stop / 2) : stop;

  // Which way the paper is travelling, so it curls the right way.
  const dirTarget = useMotionValue(1);
  const dir = useSpring(dirTarget, { stiffness: 140, damping: 24 });

  const target = useRef(0);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const turnTo = useCallback((next: number) => {
    const to = Math.max(0, Math.min(stops - 1, Math.round(next)));
    if (to === target.current && anim.current) return;
    target.current = to;
    setStop(to);
    const from = u.get();
    if (to === from) return;
    dirTarget.set(Math.sign(to - from));
    anim.current?.stop();
    const distance = Math.abs(to - from);
    if (reduced) { u.set(to); return; }
    // One turn takes 0.85s; a long jump flips through the pages faster rather than taking forever.
    anim.current = animate(u, to, { duration: Math.min(1.7, 0.85 + 0.22 * (distance - 1)), ease: TURN_EASE });
  }, [stops, u, dirTarget, reduced]);

  const curlReady = useMotionValue(0);
  useBookCurl({ book: bookRef, canvas: canvasRef, pages, dir, ready: curlReady, leaves: LEAVES, enabled: !reduced && mode !== "off" });

  // ---- scroll picks the stop ----
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const navigatingUntil = useRef(0);
  const follow = useCallback((progress: number) => {
    if (performance.now() < navigatingUntil.current) return;
    const raw = progress * (stops - 1);
    // A little hysteresis, so resting near a boundary never flips a page back and forth.
    if (Math.abs(raw - target.current) > 0.56) turnTo(Math.round(raw));
  }, [stops, turnTo]);
  useMotionValueEvent(scrollYProgress, "change", follow);
  // Land on the right page when the mode changes or the page loads part-way down.
  useEffect(() => {
    const at = Math.round(scrollYProgress.get() * (stops - 1));
    anim.current?.stop(); anim.current = null;
    target.current = at; setStop(at);
    u.set(at);
  }, [stops, scrollYProgress, u]);

  const yFor = useCallback((s: number) => {
    const el = ref.current;
    if (!el) return 0;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return top + (s / (stops - 1)) * (el.offsetHeight - window.innerHeight);
  }, [stops]);
  /** Buttons, keys and clicks: the page turns at once, and the scroll position quietly follows. */
  const goTo = useCallback((s: number) => {
    const to = Math.max(0, Math.min(stops - 1, s));
    navigatingUntil.current = performance.now() + 750;
    turnTo(to);
    scrollToY(yFor(to), 0.7);
  }, [stops, turnTo, scrollToY, yFor]);
  const goToSpread = useCallback((s: number) => goTo(single ? 2 * s : s), [goTo, single]);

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
      goTo(target.current + (e.key === "ArrowRight" ? 1 : -1));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [goTo]);

  // Tapping empty paper turns the page: right side forward, left side back.
  const onBookClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    goTo(target.current + (e.clientX > window.innerWidth / 2 ? 1 : -1));
  };
  // A sideways swipe on a phone turns the page too.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current; touch.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) goTo(target.current + (dx < 0 ? 1 : -1));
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

  // The contents and back cover are only uncovered at either end of the book.
  const baseLeftVisibility = useTransform(pages, (v) => (v < 1 - 1e-4 ? "visible" : "hidden"));
  const baseRightVisibility = useTransform(pages, (v) => (v > LEAVES - 1 + 1e-4 ? "visible" : "hidden"));

  // The pages themselves never change, so build them once.
  const leafPages = useMemo(() => Array.from({ length: LEAVES }, (_, i) => ({
    front: i === 0 ? <TitlePage /> : <ProjectShots p={projects[i - 1]} n={i} onOpen={() => onOpen(projects[i - 1])} />,
    back: i < P ? <ProjectText p={projects[i]} n={i + 1} onOpen={() => onOpen(projects[i])} /> : <ClosingPage />,
  })), [onOpen]);
  const contents = useMemo(() => <Contents goTo={goToSpread} />, [goToSpread]);
  const backCover = useMemo(() => <BackCover />, []);

  const label = spreadLabel(spread);
  return (
    <div className={`book-scroll${single ? " is-single" : ""}`} ref={ref} style={{ "--stops": stops } as never}>
      <div className="book-stage">
        <motion.div className="book-wrap" style={{ x: panX }}>
          <div className="book" ref={bookRef} onClick={onBookClick} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
            role="group" aria-roledescription="book" aria-label="Projects, as a book">
            <i className="book-floor" aria-hidden="true" />
            <i className="book-cover" aria-hidden="true" />
            <motion.i className="edge edge-left" style={{ scaleX: edgeLeft }} aria-hidden="true" />
            <motion.i className="edge edge-right" style={{ scaleX: edgeRight }} aria-hidden="true" />

            <motion.div className="base base-left" inert={spread !== 0} style={{ visibility: baseLeftVisibility }}>{contents}</motion.div>
            <motion.div className="base base-right" inert={spread !== SPREADS - 1} style={{ visibility: baseRightVisibility }}>{backCover}</motion.div>

            {leafPages.map((lp, i) => (
              <Leaf key={i} index={i} pages={pages} ready={curlReady}
                frontActive={spread === i} backActive={spread === i + 1} front={lp.front} back={lp.back} />
            ))}

            <canvas className="book-curl" ref={canvasRef} aria-hidden="true" />
            <motion.i className="cast cast-right" style={{ opacity: castRight, scaleX: castRightScale }} aria-hidden="true" />
            <motion.i className="cast cast-left" style={{ opacity: castLeft, scaleX: castLeftScale }} aria-hidden="true" />
            <i className="spine" aria-hidden="true" />
          </div>
        </motion.div>

        <div className="book-ui">
          <button className="book-nav" onClick={() => goTo(stop - 1)} disabled={stop === 0} aria-label="Previous page">←</button>
          <div className="book-dots">
            {Array.from({ length: SPREADS }, (_, s) => (
              <button key={s} onClick={() => goToSpread(s)} aria-label={`Go to ${spreadLabel(s)}`} aria-current={spread === s} />
            ))}
          </div>
          <button className="book-nav" onClick={() => goTo(stop + 1)} disabled={stop === stops - 1} aria-label="Next page">→</button>
          <span className="book-label" aria-live="polite">{label}</span>
          <span className="book-hint">{single ? "Swipe or tap to turn" : "Scroll, click a page, or press ← →"}</span>
        </div>
      </div>
    </div>
  );
}
