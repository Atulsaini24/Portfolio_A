// Edit everything about you here. The rest of the site, and the AI assistant, read from this file.

export const site = {
  name: "Atul Saini",
  role: "Full-stack developer and AI engineer",
  intro:
    "Full-stack developer and AI engineer in India. I build systems end to end, from compiled simulation kernels and hand-written CRDTs to the last pixel of motion.",
  availability: "Available for internships and full-time roles",
  // Built from the actual work below, so it says something only you can say.
  statement:
    "I’m Atul. I build things end to end, then measure them: a ride dispatcher on Manhattan’s real streets, a whiteboard with a sync engine I wrote from scratch, a video editor you talk to, and a finance app that knows what you can safely spend. I don’t stop at “it works”.",
  // Shown in the nav, the recruiter view and by the AI. Put your PDF at public/resume.pdf.
  // The resume buttons hide themselves automatically until that file exists.
  resume: "/resume.pdf",
  email: "atulsaini2496@gmail.com",
  github: "https://github.com/Atulsaini24",
  linkedin: "https://www.linkedin.com/in/atul-saini-910838326/",
  timeZone: "Asia/Kolkata",
  /** The live address of this site, used for link previews and on the resume. */
  url: "https://portfolio-a-alpha-two.vercel.app",
};

/**
 * Personal facts. Each one appears in the About section, the recruiter view and the AI’s knowledge,
 * but only once you fill it in. Empty strings are hidden, so nothing half-finished goes live.
 */
export const facts: { label: string; value: string }[] = [
  { label: "Studying", value: "B.Tech, Computer Science and Engineering, CT University, Ludhiana" },
  { label: "Experience", value: "Full-stack developer intern, June–August 2026 (built MoneyMate)" },
  { label: "Based in", value: "India (IST)" },
  { label: "Currently", value: "Building Warren: AI coding agents in Firecracker microVMs" },
  { label: "Off screen", value: "" }, // e.g. "Football, chess, and too much chai"
];

export type ProjectTone = "lime" | "lilac" | "bone" | "deep";
export type ProjectStatus = "live" | "ongoing";

export type Project = {
  slug: string;
  name: string;
  kind: string;
  year: string;
  status: ProjectStatus;
  /** One line, in the product’s own voice. */
  tagline: string;
  summary: string;
  problem: string;
  /** What I built, one point per line. */
  built: string[];
  /** Up to four headline numbers. Every one is measured and written up in the repo. */
  stats: { value: string; label: string }[];
  stack: string[];
  role: string;
  /** What isn’t real or isn’t finished. Recruiters trust a project more when it says this. */
  limits?: string;
  tone: ProjectTone;
  /** The product’s own brand colour, used for small accents. */
  accent: string;
  liveUrl?: string;
  /** Shown under the live link, e.g. that a free host needs a moment to wake up. */
  liveNote?: string;
  sourceUrl?: string;
  /** Shown instead of a source link when the repository is private. */
  sourceNote?: string;
  /** Screenshots in public/projects. The first is the cover. Each has a "-sm" 800px version beside it. */
  shots: { src: string; alt: string }[];
  /** A short muted loop shown in the project drawer. */
  video?: string;
};

export const projects: Project[] = [
  {
    slug: "orca",
    name: "ORCA",
    kind: "Real-time ride dispatch",
    year: "2026",
    status: "live",
    tagline: "The right car for every ride, every 3 seconds.",
    summary:
      "A live dispatch engine for 1,200 cars on the real street networks of Manhattan and Chicago, serving real taxi and Uber/Lyft demand, raced head to head against the industry’s own dispatch rules on the same riders, traffic and incidents.",
    problem:
      "Sending the nearest car ignores drive time by road, whether the driver will accept, GPS that has gone stale, and where demand is about to spike. Riders wait longer and offers are wasted, and most published comparisons don’t control for luck.",
    built: [
      "Every 3 seconds ORCA scores each rider–car pair on road ETA (a gradient-boosted model), per-driver acceptance learned online, GPS freshness, forecast zone supply and the rider’s deadline, then solves the batch as an exact min-cost assignment (Hungarian, or sparse LAPJV for large batches).",
      "A simulation core written as a structure of arrays and advanced by Numba-compiled kernels: 10,000 cars per dispatcher at 89× real time.",
      "A hand-written WebGL2 control room with no 3D library: 100,000 real buildings, lit windows at night, cloud shadows, and tiled culling so it runs on integrated graphics. Click any car to see why ORCA chose it.",
      "Shared rides, an electric fleet on real charging stations, and any city built from OpenStreetMap in one command.",
      "Production stack: Redis Streams events, a Postgres trip ledger, Prometheus and Grafana, OpenTelemetry traces, and CI with browser and visual-regression tests.",
    ],
    stats: [
      { value: "−13%", label: "mean wait vs industry batched matching, Manhattan (p = 0.002)" },
      { value: "−35%", label: "wait vs nearest car over a full real day" },
      { value: "89×", label: "faster than real time with 10,000 cars" },
      { value: "100k", label: "real buildings rendered in hand-written WebGL2" },
    ],
    stack: ["Python", "Numba", "NumPy", "scikit-learn", "Starlette", "WebGL2", "TypeScript", "React", "Three.js", "Redis", "PostgreSQL", "Docker"],
    role: "Solo: dispatch algorithm, ML models, simulation engine, renderer, benchmarks and infrastructure",
    limits:
      "Streets, buildings, demand and traffic speeds are real. Individual car movement and driver behaviour are simulated, because no public dataset has live GPS traces.",
    tone: "lime",
    accent: "#F5C518",
    liveUrl: "https://orca-tau-ten.vercel.app",
    liveNote: "The whole simulation runs in your browser.",
    sourceUrl: "https://github.com/Atulsaini24/orca",
    shots: [
      { src: "/projects/orca-1.webp", alt: "ORCA control room: Manhattan in 3D with live dispatch stats beside it" },
      { src: "/projects/orca-2.webp", alt: "ORCA at night with incident and what-if controls" },
    ],
    video: "/projects/orca-loop.mp4",
  },
  {
    slug: "tandem",
    name: "Tandem",
    kind: "Local-first collaborative whiteboard",
    year: "2026",
    status: "live",
    tagline: "Think together. Even offline.",
    summary:
      "A real-time whiteboard where every edit works offline, survives a refresh and merges with everyone else’s without conflicts. The sync engine is written from scratch: no Yjs, no Automerge.",
    problem:
      "Collaborative tools stop working when the connection drops, and they rely on one central server to decide whose edit wins. I wanted a board that keeps working on a train and merges correctly when it reconnects.",
    built: [
      "The CRDTs, by hand: a Hybrid Logical Clock, LWW maps, Kleppmann’s move tree and Fugue text. Convergence is checked against reference implementations with 10,000 fuzzed histories each, and the tests are tested by injecting real-looking bugs.",
      "Offline-first sync: an IndexedDB journal, a cursor-and-outbox protocol and Web Lock leases. Reconnecting sends only the missing deltas, and each edit is stored exactly once.",
      "A horizontally scaled server: ordered delivery per document, a group-commit Postgres log, and Redis fan-out between instances. Group commit took p50 latency at 1,000 edits/s from 1,436 ms to 43 ms.",
      "A React 19 + PixiJS 8 canvas with the engine in a Web Worker, an R-tree and viewport culling, built for 50,000+ shapes.",
      "On top: a local AI that streams decks, charts, flowcharts and 3D scenes, selective undo, time travel, branches, end-to-end encrypted boards, and video calls on the board.",
    ],
    stats: [
      { value: "0", label: "diverged documents across every load test" },
      { value: "43 ms", label: "p50 edit delivery at ~1,000 edits/s" },
      { value: "2.9 ms", label: "main-thread work per frame, 5,000 shapes" },
      { value: "10k", label: "fuzzed histories per CRDT" },
    ],
    stack: ["TypeScript", "React 19", "PixiJS 8", "Web Workers", "IndexedDB", "Node.js", "PostgreSQL", "Redis", "WebRTC", "Ollama"],
    role: "Solo: CRDT engine, sync protocol, server, canvas app, AI features and load testing",
    tone: "lilac",
    accent: "#8B7CF6",
    liveUrl: "https://tandem-sg.onrender.com",
    liveNote: "Free hosting: the first visit can take about 30 seconds to wake the server.",
    sourceUrl: "https://github.com/Atulsaini24/tandem",
    shots: [
      { src: "/projects/tandem-1.webp", alt: "Tandem home page: Think together. Even offline." },
      { src: "/projects/tandem-2.webp", alt: "A Tandem board with a flowchart, layers panel and toolbar" },
    ],
    video: "/projects/tandem-loop.mp4",
  },
  {
    slug: "cutline",
    name: "Cutline",
    kind: "AI-native video editor",
    year: "2026",
    status: "live",
    tagline: "Edit video by describing it.",
    summary:
      "Upload a long recording, describe the edit in plain English (“tighten the first 15 seconds, remove repeated takes, make three Shorts”), and the result lands on a real, editable timeline. Every AI change can be undone in one click.",
    problem:
      "Cutting a long podcast takes hours of scrubbing. AI editors that render a new video straight away are a black box: you can’t see what they changed or undo part of it.",
    built: [
      "The AI never touches the video. It reads a compact numbered transcript and replies in JSON with the sentences and phrases to cut and the Shorts to make. The server turns that into exact milliseconds, validates every operation against the timeline, and gives the model one repair round.",
      "Costs nothing to run: Gemini, Groq, OpenRouter or a local Ollama model, and a built-in rule planner that handles everyday edits with no AI at all.",
      "Word-level transcription with Groq’s Whisper, or Whisper running inside the server with no account.",
      "A job queue in the database: atomic claims, heartbeats, retries with backoff, and renders split into 15-second segments that resume from where they stopped after a crash.",
      "Bundled FFmpeg for proxies, waveforms, silence and shot detection, loudness, captions and parallel rendering. Review links with timestamped comments.",
    ],
    stats: [
      { value: "9×", label: "minutes of 720p video rendered per minute, on a laptop" },
      { value: "0.3 s", label: "failover when a worker is killed mid-render" },
      { value: "1 click", label: "undoes a whole instruction" },
      { value: "₹0", label: "to run: free AI tiers or fully offline" },
    ],
    stack: ["TypeScript", "React", "Vite", "Tailwind", "Zustand", "Node.js", "Express", "FFmpeg", "SQLite / Postgres", "WebSockets", "Whisper", "Gemini / Groq"],
    role: "Solo: editing engine, AI planning layer, job queue, media pipeline and interface",
    limits: "Every upload is one speaker (no diarization yet), and Shorts are centre-cropped without face tracking.",
    tone: "bone",
    accent: "#FF7A3D",
    liveUrl: "https://cutline-9ojy.onrender.com",
    liveNote: "Free hosting: the first visit can take about 30 seconds to wake the server. Try the demo project in the editor.",
    sourceUrl: "https://github.com/Atulsaini24/Cutline",
    shots: [
      { src: "/projects/cutline-1.webp", alt: "Cutline editor: transcript, preview, AI suggestions and timeline" },
      { src: "/projects/cutline-2.webp", alt: "Cutline home page: Edit video by describing it" },
    ],
  },
  {
    slug: "moneymate",
    name: "MoneyMate",
    kind: "Personal finance app",
    year: "2026",
    status: "live",
    tagline: "Know what’s safe to spend today.",
    summary:
      "Track income, expenses, budgets, goals and IOUs, with one daily figure that matters: what’s safe to spend today, after the bills still due this month.",
    problem:
      "Budget apps tell you what you’ve already spent, not what you can spend. Indian users also juggle UPI, bank SMS alerts, IOUs between friends and two tax regimes across different apps.",
    built: [
      "An insights engine of pure, tested functions: a 0–100 financial health score, budget pace warnings with the date you’ll cross the limit, recurring bill detection, and an animated monthly Wrapped story.",
      "Ask MoneyMate: Claude asks for tools that run in your browser against your own ledger, so every number is computed rather than guessed, and it still works with encryption on.",
      "Bank SMS and statement import (SBI, HDFC, ICICI, Axis, Kotak, UPI apps) parsed on your device, AI receipt scanning, and voice entry in English, Hindi or Punjabi.",
      "Optional end-to-end encryption where the server only ever stores ciphertext. An installable PWA that works offline, with push reminders before bills are due.",
      "An Indian tax planner (old vs new regime), group splits settled in the fewest payments, and UPI QR settle-up.",
    ],
    stats: [
      { value: "95", label: "tests; a broken calculation can’t be deployed" },
      { value: "3", label: "languages for voice entry" },
      { value: "E2E", label: "optional encryption: the server sees only ciphertext" },
      { value: "PWA", label: "installable and works offline" },
    ],
    stack: ["React 19", "TypeScript", "Vite", "Tailwind CSS 4", "Three.js", "Firebase Auth", "MongoDB Atlas", "Vercel Functions", "Claude API", "Web Push"],
    role: "Solo: product design, front end, serverless API, AI features and the insights engine",
    tone: "deep",
    accent: "#F2B544",
    liveUrl: "https://www.moneymate.website",
    sourceUrl: "https://github.com/Atulsaini24/MoneyMate",
    shots: [
      { src: "/projects/moneymate-1.webp", alt: "MoneyMate dashboard: safe to spend today, December so far, coming up" },
      { src: "/projects/moneymate-2.webp", alt: "MoneyMate analytics screen" },
    ],
  },
  {
    slug: "warren",
    name: "Warren",
    kind: "Infrastructure for AI coding agents",
    year: "2026",
    status: "ongoing",
    tagline: "Every AI coding agent gets its own computer.",
    summary:
      "Runs coding agents inside Firecracker microVMs. Each agent gets a task and a VM of its own; Warren checkpoints the VM and the conversation after every step, and checks the result itself with tests the agent never saw.",
    problem:
      "Coding agents run untrusted commands, a crash loses their progress, and “the tests pass” is easy to game. The agent is the easy part; the platform underneath it is the hard part.",
    built: [
      "A Go host daemon that boots, snapshots and forks microVMs from a warm pool, and a Go agent that runs as PID 1 inside each VM, reached over vsock.",
      "A TypeScript control plane (Fastify, Postgres): a queue, leases, checkpoints, and recovery. Kill it mid-run and a worker restores the last checkpoint with no step lost or applied twice.",
      "Every VMM runs under Firecracker’s jailer, and a VM has no network device at all. An attack suite runs as root inside real VMs, and mutation testing removes one defence at a time to prove the suite notices.",
      "Verification: when the agent says it’s done, Warren restores the original tests, runs them, then runs them again in a fresh VM with hidden tests added.",
      "A dashboard (React, Three.js, xterm, Monaco) that replays real runs step by step.",
    ],
    stats: [
      { value: "241 ms", label: "cold boot to first command, jailed (median of 30)" },
      { value: "192 ms", label: "fork a running VM into five" },
      { value: "36/36", label: "escape attacks held" },
      { value: "70 ms", label: "restore a checkpoint to a running VM" },
    ],
    stack: ["Go", "TypeScript", "Fastify", "PostgreSQL", "Firecracker", "KVM", "React", "Three.js", "xterm.js", "Ollama"],
    role: "Solo: VM host daemon, guest agent, control plane, agent loop, security tests and dashboard",
    limits:
      "In progress. It works end to end on one laptop. The held-out eval has only been run with a local 8B model so far (0 of 24); the hidden tests caught every wrong fix that passed the visible ones.",
    tone: "bone",
    accent: "#E9A23B",
    sourceNote: "The repository is private while it’s in progress. Ask me for a walkthrough.",
    shots: [
      { src: "/projects/warren-1.webp", alt: "Warren home page: Every agent gets its own computer" },
      { src: "/projects/warren-2.webp", alt: "Warren replaying a recorded agent run: steps, terminal and VM details" },
    ],
  },
];

export const capabilities = [
  { title: "Systems that hold up", detail: "Sync engines, job queues, crash recovery and real load tests." },
  { title: "AI products", detail: "Models propose, code validates: AI that is useful and safe to undo." },
  { title: "Interaction and 3D", detail: "WebGL, Three.js and motion that feel tactile and intentional." },
  { title: "Measured engineering", detail: "Benchmarks with confidence intervals, and honest limits." },
];

export const technologies = [
  "TypeScript", "Python", "Go", "React", "Next.js", "Node.js", "PostgreSQL", "Redis",
  "Three.js", "WebGL", "PixiJS", "Numba", "scikit-learn", "FFmpeg", "Docker", "Firecracker",
  "CRDTs", "AI APIs", "Tailwind", "Motion",
];

// Shown when a tool on the 3D globe is hovered or tapped. Edit freely.
export const toolNotes: Record<string, string> = {
  TypeScript: "My default language for anything that ships.",
  Python: "ORCA’s dispatch engine, ML models and data pipelines.",
  Go: "Warren’s host daemon and the agent inside each microVM.",
  React: "Every product interface I’ve built.",
  "Next.js": "The framework behind this site.",
  "Node.js": "Tandem’s sync server and Cutline’s media backend.",
  PostgreSQL: "Event logs, job queues and ledgers.",
  Redis: "Fan-out between servers and event streams.",
  "Three.js": "3D on the web, like the globe you’re spinning.",
  WebGL: "ORCA’s control room, written by hand with no 3D library.",
  PixiJS: "Tandem’s canvas, built for 50,000+ shapes.",
  Numba: "Compiled kernels: 10,000 cars at 89× real time.",
  "scikit-learn": "ORCA’s ETA and demand models.",
  FFmpeg: "Cutline’s proxies, waveforms and renders.",
  Docker: "Reproducible environments and deploys.",
  Firecracker: "MicroVMs that boot in about 240 ms.",
  CRDTs: "Written from scratch for Tandem’s offline sync.",
  "AI APIs": "Claude, Gemini, Groq and local models wired into real workflows.",
  Tailwind: "Fast, consistent styling.",
  Motion: "Springs, gestures and scroll animation.",
};
