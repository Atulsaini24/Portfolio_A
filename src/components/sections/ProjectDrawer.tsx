"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { projects, type Project } from "@/data/site";
import { useSite } from "@/lib/site-context";
import { EASE_OUT, prefersReducedMotion } from "@/lib/motion";
import { StatusPill, addressFor, small } from "./project-bits";

function Shot({ project, index }: { project: Project; index: number }) {
  const shot = project.shots[index];
  return (
    <figure className="browser">
      <div className="browser-bar" aria-hidden="true"><i /><i /><i /><span>{addressFor(project)}</span></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={shot.src} srcSet={`${small(shot.src)} 800w, ${shot.src} 1600w`} sizes="(max-width: 960px) 92vw, 840px"
        alt={shot.alt} loading="lazy" decoding="async" width={1600} height={1000} />
    </figure>
  );
}

export function ProjectDrawer({ project, onClose, onSelect }: {
  project: Project | null;
  onClose: () => void;
  onSelect: (p: Project) => void;
}) {
  const { lock, unlock } = useSite();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const isOpen = !!project;

  useEffect(() => {
    if (!isOpen) return;
    lock("drawer");
    const opener = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => closeRef.current?.focus(), 300);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => { unlock("drawer"); clearTimeout(t); removeEventListener("keydown", onKey); opener?.focus(); };
  }, [isOpen, lock, unlock, onClose]);

  // Moving to another project starts it from the top.
  useEffect(() => { panelRef.current?.scrollTo({ top: 0 }); }, [project?.slug]);

  const i = project ? projects.findIndex((p) => p.slug === project.slug) : -1;
  const prev = i >= 0 ? projects[(i - 1 + projects.length) % projects.length] : null;
  const next = i >= 0 ? projects[(i + 1) % projects.length] : null;

  return (
    <AnimatePresence>
      {project && (
        <div className="drawer" key="drawer">
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            ref={panelRef}
            className="panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title" data-lenis-prevent
            style={{ "--accent": project.accent } as never}
            initial={{ x: "102%" }} animate={{ x: 0 }} exit={{ x: "102%" }}
            transition={{ duration: 0.75, ease: EASE_OUT }}
          >
            <div className="panel-bar">
              <span className="crumb">Case study {String(i + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
              <button className="close" ref={closeRef} onClick={onClose} aria-label="Close project">✕</button>
            </div>

            <motion.div key={project.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
              <p className="k">
                <span>{project.kind}</span><span aria-hidden="true">·</span><span>{project.year}</span>
                <StatusPill project={project} />
              </p>
              <h3 id="drawer-title">{project.name}</h3>
              <p className="tag">{project.tagline}</p>

              <div className="links">
                {project.liveUrl && (
                  <a className="btn-live" href={project.liveUrl} target="_blank" rel="noopener">Open the live site <span aria-hidden="true">↗</span></a>
                )}
                {project.sourceUrl && (
                  <a className="btn-src" href={project.sourceUrl} target="_blank" rel="noopener">Source code <span aria-hidden="true">↗</span></a>
                )}
              </div>
              {(project.liveNote && project.liveUrl) || project.sourceNote ? (
                <p className="link-note">{project.liveUrl ? project.liveNote : ""}{project.liveUrl && project.sourceNote ? " " : ""}{project.sourceNote}</p>
              ) : null}

              <div className="media">
                {project.video ? (
                  <figure className="browser">
                    <div className="browser-bar" aria-hidden="true"><i /><i /><i /><span>{addressFor(project)}</span></div>
                    <video
                      src={project.video} poster={small(project.shots[0].src)} muted loop playsInline
                      autoPlay={!prefersReducedMotion()} controls={prefersReducedMotion()}
                      aria-label={`${project.name} in action`} width={1280} height={720}
                    />
                  </figure>
                ) : (
                  <Shot project={project} index={0} />
                )}
              </div>

              <p className="lede">{project.summary}</p>

              <dl className="stats">
                {project.stats.map((s) => (
                  <div key={s.label}><dt>{s.value}</dt><dd>{s.label}</dd></div>
                ))}
              </dl>

              <section className="cs">
                <h4>The problem</h4>
                <p>{project.problem}</p>
              </section>

              <section className="cs">
                <h4>What I built</h4>
                <ul className="built">{project.built.map((b) => <li key={b}>{b}</li>)}</ul>
              </section>

              {project.shots.slice(project.video ? 0 : 1).map((_, n) => (
                <div className="media" key={n}><Shot project={project} index={n + (project.video ? 0 : 1)} /></div>
              ))}

              <section className="cs">
                <h4>Stack</h4>
                <div className="chips">{project.stack.map((s) => <span key={s}>{s}</span>)}</div>
              </section>

              <section className="cs">
                <h4>My role</h4>
                <p>{project.role}</p>
              </section>

              {project.limits && (
                <aside className="limits">
                  <h4>Honest limits</h4>
                  <p>{project.limits}</p>
                </aside>
              )}

              {prev && next && (
                <nav className="pn" aria-label="Other projects">
                  <button onClick={() => onSelect(prev)}><small>← Previous</small><b>{prev.name}</b></button>
                  <button onClick={() => onSelect(next)}><small>Next →</small><b>{next.name}</b></button>
                </nav>
              )}
            </motion.div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
