import type { Project } from "@/data/site";

/** "-sm" is the 800px version of each screenshot. */
export const small = (src: string) => src.replace(/\.webp$/, "-sm.webp");

/** What the address bar on a screenshot's browser frame says. */
export function addressFor(p: Project) {
  if (p.liveUrl) return new URL(p.liveUrl).host;
  if (p.sourceUrl) return p.sourceUrl.replace(/^https?:\/\//, "");
  return "private preview";
}

export function StatusPill({ project }: { project: Project }) {
  return (
    <span className={`status status-${project.status}`}>
      <i aria-hidden="true" />
      {project.status === "live" ? (project.liveUrl ? "Live" : "Shipped") : "In progress"}
    </span>
  );
}
