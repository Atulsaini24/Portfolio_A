"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { projects, type Project } from "@/data/site";
import { useSite } from "@/lib/site-context";
import { hasFinePointer, prefersReducedMotion } from "@/lib/motion";
import { RevealText } from "../RevealText";
import { RollText } from "../RollText";
import { ProjectBook } from "./ProjectBook";
import { ProjectDrawer } from "./ProjectDrawer";
import { StatusPill, addressFor, small } from "./project-bits";

function ProjectCard({ project, index, onOpen }: { project: Project; index: number; onOpen: () => void }) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(ry, { stiffness: 260, damping: 24 });
  // The screenshot drifts a little further than the card, so it feels like it floats above it.
  const shotX = useTransform(rotateY, (v) => v * 2.2);
  const shotY = useTransform(rotateX, (v) => v * -2.2);
  const tilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 6);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6);
  };
  const cover = project.shots[0];
  return (
    <motion.button
      className="card" data-tone={project.tone} data-cursor="Open" onClick={onOpen}
      aria-label={`${project.name}: ${project.kind}. Open the case study`}
      onPointerMove={tilt} onPointerLeave={() => { rx.set(0); ry.set(0); }}
      style={{ rotateX, rotateY, transformPerspective: 1400, "--accent": project.accent } as never}
    >
      <div className="card-top">
        <span className="idx">{String(index + 1).padStart(2, "0")}</span>
        <span className="kind">{project.kind}</span>
        <StatusPill project={project} />
      </div>
      <div className="card-text">
        <h3>{project.name}</h3>
        <p className="tag">{project.tagline}</p>
        <dl className="card-stats">
          {project.stats.slice(0, 2).map((s) => (
            <div key={s.label}><dt>{s.value}</dt><dd>{s.label}</dd></div>
          ))}
        </dl>
        <div className="chips">{project.stack.slice(0, 5).map((s) => <span key={s}>{s}</span>)}</div>
      </div>
      <motion.div className="shot" style={{ x: shotX, y: shotY }}>
        <div className="browser">
          <div className="browser-bar" aria-hidden="true"><i /><i /><i /><span>{addressFor(project)}</span></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={small(cover.src)} srcSet={`${small(cover.src)} 800w, ${cover.src} 1600w`}
            sizes="(max-width: 860px) 92vw, 640px" alt={cover.alt} loading="lazy" decoding="async"
            width={1600} height={1000}
          />
        </div>
      </motion.div>
    </motion.button>
  );
}

export function Work() {
  const { navigate } = useSite();
  const [open, setOpen] = useState<Project | null>(null);
  const close = useCallback(() => setOpen(null), []);

  // The AI and the recruiter view can open a project by slug.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const p = projects.find((x) => x.slug === (e as CustomEvent<string>).detail);
      if (p) setOpen(p);
    };
    addEventListener("open-project", onOpen);
    return () => removeEventListener("open-project", onOpen);
  }, []);

  const live = projects.filter((p) => p.liveUrl).length;

  return (
    <section className="work" id="work">
      <div className="wrap work-head">
        <RevealText className="h2" lines={["Things", "I’ve built"]} />
        <p>
          {projects.length} products, {live} live right now. Each one is measured and written up in its repo.
          <span className="book-only"> Turn the pages, and open any chapter for the full case study.</span>
          <span className="list-only"> Tap any card for the full case study.</span>
        </p>
      </div>

      {/* Desktop: a book whose pages turn as you scroll. Phones and short windows: a plain list of cards. */}
      <ProjectBook onOpen={setOpen} />
      <div className="wrap work-list">
        {projects.map((p, i) => <ProjectCard key={p.slug} project={p} index={i} onOpen={() => setOpen(p)} />)}
        <div className="end">
          <p>Want the deep dive? Every repo has benchmarks and design notes.</p>
          <a href="#contact" className="cta" onClick={(e) => { e.preventDefault(); navigate("contact"); }}>
            <RollText>Ask me about them</RollText><i className="ic" />
          </a>
          <a href="https://github.com/Atulsaini24" target="_blank" rel="noopener" className="end-link">
            See everything on GitHub ↗
          </a>
        </div>
      </div>
      <ProjectDrawer project={open} onClose={close} onSelect={setOpen} />
    </section>
  );
}
