# Atul Saini – Portfolio

A motion-led portfolio built with Next.js (App Router), React 19, Motion, Lenis and React Three Fiber.
The colours come straight from the intro video: forest `#1E3422`, lime `#C9F28C` and lilac `#B0A1F9`.

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production check:

```bash
npm run typecheck
npm run build
npm start
```

## Before you publish

1. **Resume:** `public/resume.pdf` is generated from `scripts/resume.html` by `node scripts/make-resume.mjs` (needs Playwright; set `PW_CHANNEL=chrome` to use your installed Chrome). Edit the HTML and rerun it to update the PDF. Resume buttons hide themselves if the file is missing.
2. **AI key:** add `ANTHROPIC_API_KEY` in Vercel (see `.env.example`). Without it, "Ask my AI" answers from your profile data instead of a live model.
3. **Facts:** fill in the empty `facts` in `src/data/site.ts` (studying, currently, off screen). Empty ones stay hidden.
4. **Links:** each project's `liveUrl` and `sourceUrl` live in `src/data/site.ts`. Leave `liveUrl` out and the "Live site" button hides itself.

Everything on the page, and everything the AI knows, reads from `src/data/site.ts`.

## Ask my AI

- `src/components/ask/AskAtul.tsx` is the panel. Open it with the nav button, ⌘K / Ctrl+K, or `/`.
- `src/app/api/ask/route.ts` streams answers from Claude, with a per-IP rate limit (12 per minute) and input caps. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to share the limit across Vercel instances; without them each instance counts on its own.
- `src/lib/ask/brain.ts` builds the AI's knowledge from `site.ts`, holds the system prompt, and has the offline answers.
- The AI steers the page with tokens like `[[go:work]]`, `[[open:meshrelay]]`, `[[quick]]`, `[[resume]]` and `[[email]]`. The panel strips them from the text and runs them.

## Recruiter view

`src/components/QuickView.tsx` is a one-screen, no-animation summary. Send recruiters `https://your-site/?view=quick` to skip the intro and land straight on it. It also prints cleanly.

## Projects

Each project in `src/data/site.ts` has a tagline, the problem, what was built, up to four measured stats, the stack, honest limits, links, screenshots and an optional video. The Work section is a book (`ProjectBook.tsx`): each scroll step turns a page in 3D, with a contents page, a chapter per project (stats on the left, screenshots on the right) and a closing page. Each turn is a timed animation (longer jumps take a little longer), so pages never stop half-turned. The arrows, dots, ← → keys or a click on a page also turn them. While a page turns it bends like real paper (WebGL, see `book-curl.ts`). On phones and narrow windows the book shows one page at a time and slides across the spread as you swipe, tap or scroll. Only windows shorter than 440px get a plain list of cards instead. Clicking a chapter or card opens the full case study (`ProjectDrawer.tsx`), with previous/next navigation.

Screenshots live in `public/projects/` as WebP: `<slug>-1.webp` (1600px) and `<slug>-1-sm.webp` (800px) beside it. To replace one, export a 1600×1000 screenshot and save both sizes under the same names.

## Link preview image

`public/og.jpg` (1200×630) is rendered from `scripts/og.html`. To regenerate it: `npm i -D playwright && npx playwright install chromium && node scripts/make-og.mjs`.

## What's where

| File | What it does |
| --- | --- |
| `src/components/Loader.tsx` | Intro video with a rolling odometer counter whose colour follows the video, then a three-colour wipe. Plays once per browser session (and is skipped for `?view=quick` links); "Replay intro" in the footer plays it again. |
| `src/components/hero/HeroScene.tsx` | The hero canvas: star field, cursor glow, rim light and the signature written by a shooting star, all drawn **behind** the portrait (Atul's silhouette is cut out of that layer). On top: the halftone particle portrait, which flees the cursor, scatters on click with a shockwave, and dissolves as you scroll. |
| `src/components/hero/Hero.tsx`, `HeroName.tsx` | Name letters flip up on intro and swell toward the cursor; the intro line decodes (`ScrambleText.tsx`); scroll cue; copy parallax on scroll. |
| `src/components/Nav.tsx` | Drops in after the intro. Lime hover blob that springs between links, a dot under the section you're in, a scroll-progress line, compacts after scrolling, hides on scroll down. The raven logo turns to follow the cursor. Magnetic "Let's talk" button. Full-screen mobile menu with socials and local time. |
| `src/components/VelocityMarquee.tsx` | The two crossing bands under the hero. They speed up and lean with your scroll velocity. |
| `src/components/raven/*` | The 3D raven: the logo traced to vector (`src/data/raven-shape.ts`) and extruded with Three.js. It follows the cursor, sways with scroll, and flips with a "caw" when clicked. |
| `src/components/sections/About.tsx` | Statement that lights up word by word on scroll, the 3D raven, and capability cards with a cursor spotlight. |
| `src/components/sections/Work.tsx` | The Work section: the project book (two pages, or one on phones), and a list of tilting cards for very short windows. Opens the case study in `ProjectDrawer.tsx`. |
| `src/components/sections/ProjectBook.tsx` | The page-flip book. Scroll picks a page; turns run as timed animations. Pages buried under others are hidden so the browser composites only the few in view. |
| `src/components/sections/book-curl.ts` | The curling page: each page is photographed once while the browser is idle (`snapshot.ts`, which renders only the CSS rules that page uses, with its small images), then a turning leaf is drawn with three.js as a 64-column sheet that bends from the spine to the free edge, lit by its angle. Falls back to the flat CSS turn without WebGL or with reduced motion. |
| `.github/workflows/ci.yml` | CI on every push and PR: typecheck, production-dependency audit, build, and a check that every project screenshot exists. |
| `src/components/tools/*` | Draggable 3D tools globe. Hover or tap a tool to see what it's used for (edit `toolNotes` in `site.ts`). Automatic 2D fallback without WebGL. |
| `src/components/sections/FlappyRaven.tsx` | The game: synthesized sound effects and chiptune music (`src/lib/sound.ts`), mute button, rising difficulty, sky changes every 10 points, confetti on a new best. |
| `src/components/sections/Contact.tsx` | Heading letters react to the cursor, magnetic "Say hello", click-to-copy email, signature written by a shooting star (`hero/ShootingSignature.tsx`). |
| `src/components/Cursor.tsx` | Custom cursor that stretches with speed. Add `data-cursor="Label"` to any element to show a label. |
| `src/lib/site-context.tsx` | Smooth scroll (Lenis), swipe page transition, scroll locking, intro state, toast. |

## Sound

All game audio is generated in the browser with the Web Audio API, so there are no audio files. Browsers only allow sound after a click, tap or key press, so the music starts on the first flap. The mute choice is remembered.

## Assets

- `public/assets/intro-loader.mp4` – your loading animation
- `public/assets/portrait-particles.png` – background-removed, contrast-adjusted portrait used to place the particles. To use a different photo, cut it out on a transparent background, convert to grayscale, and keep it around 200 px wide.
- `public/assets/raven.png` – your logo with a transparent background (nav, swipe transition, game). The favicons are `src/app/icon.png` and `src/app/apple-icon.png`, made from it.
- `public/projects/` – project screenshots and the ORCA and Tandem video loops

## Accessibility and performance

- `prefers-reduced-motion` turns off smooth scrolling, the intro video, particle motion and scroll effects.
- The custom cursor and hover effects only run on devices with a mouse.
- The 3D raven and globe load only when you scroll near them, and the hero canvas and game pause when off screen.
- Hero physics is time-based, so the portrait assembles at the same speed on slow and fast devices.
- The font is self-hosted from npm, so there is no request to Google Fonts.

## Dependency versions

Versions are pinned exactly. Releases published in the two weeks before this update were skipped on purpose, because brand-new releases are where supply-chain attacks usually land. Upgrade deliberately, not automatically.

## Deploy

Push to GitHub, import the repo into Vercel, keep the default build command (`npm run build`) and deploy.
