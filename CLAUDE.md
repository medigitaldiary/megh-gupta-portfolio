# CLAUDE.md

> **Read this fully on every new session.** This file is the source of truth for the project. If you're about to do something that contradicts a locked decision here, stop and flag it instead.

---

## 1. Project context

**What:** A personal portfolio website for Megh Gupta — Product Manager (fintech, growth, AI tooling).

**Why:** Conversion funnel for active job search. Goal is moving a recruiter or hiring PM from "skimming" to "I want to talk" inside 60 seconds.

**Who reads it:** Recruiters, hiring PMs, founders at VC-backed fintechs and AI-first startups. Mobile-heavy traffic (assume ~60% mobile).

**Tone of voice:** Confident, specific, slightly playful in the Lab section. Numbers-forward. No corporate jargon. No "passionate about" or "results-driven."

**Reference site for vibe:** kashwiaggarwal.com (editorial PM portfolio, not a copy target).

---

## 2. Locked decisions (do not relitigate without asking)

| Decision | Locked choice |
|---|---|
| Framework | **Next.js 15** (App Router) |
| Language | **TypeScript**, strict mode on |
| Styling | **Tailwind CSS v4** |
| Components | **shadcn/ui** (copy-paste, owned in `/components/ui`) |
| Content format | **MDX** for case studies, about, lab entries |
| Hosting | **Vercel** (auto-deploy from `main` branch on GitHub) |
| Analytics | **Vercel Analytics** + **Vercel Speed Insights** |
| Email | `mailto:` link first. No form unless explicitly requested. |
| Fonts | **Geist Sans** (display + body), **Geist Mono** (code/tags), **Kalam** (handwritten: the hero greeting, plus two exceptions: the two notes on the bento bike card, "Own a GT650" and "Twist the throttle", explicit asks 27 Dec 2026, and the crossed-off goals and tap hints on the `/preview/v5.6` story strip, from Megh's own prototype). Load via `next/font/google`. Earlier Oswald + Satoshi + JetBrains Mono stack is retired. |
| Package manager | **pnpm** |
| Linting/formatting | **Biome** (single tool for both) |
| Node version | 20 LTS or newer |

If Megh asks for a change that breaks one of these (e.g. "let's use Framer Motion everywhere"), surface the tradeoff first, don't just implement.

---

## 3. Design system (the small set of decisions everything else inherits)

### Color tokens
Define in `app/globals.css` as CSS variables. Tailwind reads them via `@theme`.

```css
:root {
  --bg: #E8DCC6;          /* Oatmeal — primary warm surface */
  --bg-elevated: #F3EBD9; /* lightened oatmeal — cards, modals */
  --fg: #1F3B2E;          /* Pine Green — body, headings, CTA fill */
  --fg-muted: #3A5544;    /* lighter pine — secondary text */
  --fg-subtle: #506758;   /* muted pine, captions (4.52:1 on --bg, 5.17:1 on --bg-elevated) */
  --border: #D4C4A8;      /* toasted oat — hairlines */
  --accent: #1F3B2E;      /* same hue as --fg: monochrome brand */
  --accent-fg: #E8DCC6;   /* Oatmeal — text on Pine buttons */
  --highlight: #CBB3E8;   /* Soft Lilac — decorative tint, never chrome */
  --highlight-strong: #B89CDC; /* Stronger lilac — focus-ring glow, link-hover underlines */
}
```

**Tone scopes (preview only).** `/preview/v4.1` and `/preview/v4.3` put one fold on pine with the class `tone-pine`, which re-points these same tokens at the swapped Oatmeal / Pine pair (`tone-oat` switches a subtree back). No new hue. Values and contrast: `design-system/02-tokens.md` §2.23.

**Rule:** No other colors. If a design needs a fifth family, ask first. The Oatmeal / Pine / Lilac palette was promoted from the `/preview/v3` experiment, so earlier commits may still show the retired `#FAFAF7 / #111111 / #1F4D3A` stack. Treat the values here as the source of truth. Lilac stays decorative (highlighter marks, outer focus-ring glow, hover washes); never as text or as the focus-ring outline itself (focus-ring outline is pine on light surfaces, oatmeal on pine; G-A6 + G-C16). Never a colour that carries meaning.

**Lilac card exception (explicit ask, 29 Dec 2026).** Two About cards keep a solid lilac fill (`bg-highlight`) with pine text: the BITS Pilani card on the bento row (`components/about-bento.tsx`, `/preview/v5.4` and `/preview/v5.5`) and the "Started a YouTube channel" card on the story strip (`components/about-story/cards.tsx`, `/preview/v5.6`). Pine on lilac is 6.47:1. No other card, panel or surface takes a lilac fill.

**Approved exceptions to the three-colour rule.** Six sets of hex values live outside the Oatmeal / Pine / Lilac palette on purpose. They are the only exceptions. Any new one needs to be added here before it ships.

| Where | Hex values | What it's for | Why the brand palette doesn't work |
|---|---|---|---|
| `app/globals.css` → `--venn-user`, `--venn-tech`, `--venn-biz`. Used only by `components/product-venn.tsx` and `components/product-venn-travel.tsx` in the hero fold (chip ink `--venn-cream` `#fdf7ee` also tints the desktop experience timeline band). | `#c1497f` (User, pink-red), `#4a72b0` (Technology, blue), `#c77e3b` (Business, amber) | Semantic three-circle Venn in the hero. User / Technology / Business each carry a distinct meaning and need to read as three categories at a glance. | A single-hue Venn would lose the semantic separation that the diagram's whole point. |
| `components/backstage-pass.tsx` → constant `DENIED_INK`. Used only on the `/unlock` screen in three places: input underline on a wrong password (`:197`), status text for the "Not quite…" / "Still not it…" / "lock isn't set up" messages (`:279`), and the DENIED rubber stamp that slams onto the ticket (`:317`). | `#b23a48` (denied red) | Password error state and the stamp that lands on a denied attempt. | The brand palette has no red-adjacent hue; error states need a colour that reads as "wrong" instantly. The `/unlock` screen is a utility gate, not a brand surface, so a semantic red is cheap and clear. |
| `components/cloud-background.tsx` → `dawn` palette, plus `footer` (the same hues reversed, starting on `--bg`). `dawn` is used behind the ticket on `/unlock` and on the coming-soon page at `/`, where the weather toy's `.wx-*` layers sit over it. `footer` is used only by `components/footer-sky.tsx`, on `/preview/footer-sky` (the fold by itself), `/preview/v5` (v4.1 with this fold in place of Contact and the footer) `/preview/v5.1` (v5 with the fold brought into line with the fold rules), `/preview/v5.3` (v5.1 plus the weather toy, whose layers in `app/globals.css` `.wx-*` reuse only these sky hues, the warm glow, white and pine) `/preview/v5.4` (v5.3 with the bento About fold), `/preview/v5.5` (v5.4 with that fold on oatmeal) and `/preview/v5.6` (v5.5 with the story strip as About), until Megh picks a home. | Sky `#b7cde1` → `#ccdae7` → `#e3dfcf` → `#f1e6ce` → `#f6ecd1`, warm glow `rgba(255,239,200,.85)`, clouds `#ffffff` / `#d5dbe3` | Decorative dawn-sky backdrop for the lock screen. | A utility gate, not a brand surface; the sky sets it apart from the portfolio itself. Approved by Megh during the design-system audit. |
| `public/artifacts/ai-call-pipeline.html` (iframe on the AI Call Analysis case study) → `--success`, `--warning`. | `#16a34a` (success, green), `#d97706` (warning, amber) | Semantic node states in the pipeline diagram: destination node (success), warning / fallback nodes (warning). | Status needs a meaning-carrying colour the palette doesn't have. Content diagram, not chrome. Use on badges, icons and dots; status *text* stays pine (contrast, `design-system/03-gaps.md` G-A5). Approved by Megh during the design-system audit. |
| `components/github-graph/` → `LEVEL_INK` and `GRAPH_CARD`. Sandbox at `/preview/github-graph` until Megh picks a home. | `#ebedf0`, `#9be9a8`, `#40c463`, `#30a14e`, `#216e39` (GitHub contribution levels 0 to 4), card `#fffcf8` | The contribution pill: real year, the word hello, and a heart, plus the opened year card. | The graphic has to read as GitHub's contribution graph. Pine squares would lose that. Text on the card stays pine. These greens do not become chrome anywhere else. |
| `app/globals.css` → `--venn-user-deep`, `--venn-biz-deep`, `--venn-tech-deep`, classes `.cta-highlight` and `.link-highlight`. Used only by `<Button variant="highlight">` (`components/ui/button.tsx`) and `<TextLink highlight>` (`components/ui/text-link.tsx`). On pine, `.link-highlight-pine` draws its 2px line with the original `--venn-user` / `--venn-biz` / `--venn-tech`. | `#b5406f` (pink), `#a35f27` (amber), `#456ba6` (blue) | The highlight CTA: a flowing gradient pill, or a flowing gradient underline on a tertiary link, for one time-bound moment (new, limited seats, a deadline). At most one on the whole site at a time, pill or link. | Explicit ask by Megh, 15 Nov 2026. The Venn hues are deepened so the cream label holds 4.5:1 at every point of the gradient (cream on the original amber is 3.04). Spec: `design-system/02-components.md` §1f and §2b. |

None of them leaks beyond the surface listed in its row. They stay out of ordinary chrome on `/`, `/work/*`, and the rest of `/preview/*`.

Third-party and product brand marks (LinkedIn blue, the BondScanner / Ultra / MoveInSync work-card spines) are content, not palette: they keep their true colours. Full as-built token set: `design-system/02-tokens.md`.

### Type scale
Role pairs that describe what the site actually renders. Pick a role by the fold the type lives in, not by HTML tag depth. Full as-built value set in `design-system/02-tokens.md` §2.7 to §2.8; the `@theme` mirror entries were removed in PR #110 (decision D2 in `design-system/02-decisions.md`).

- `display` (hero only): Geist Sans, 36px → 48px at `md` (stepped), tight tracking, line-height 1.05
- `section` (homepage section H2s): Geist Sans, 30px → 48px at `md`, line-height 1.1
- `contact` (contact fold H2): Geist Sans, 48px → 64px at `md`, line-height 1.05
- `article` (case-study and markdown H2s): Geist Sans, 22px → 30px at `md`, line-height 1.2
- `body`: Geist Sans, 16px, line-height 1.6
- `small`: Geist Sans, 14px, line-height 1.5
- `mono tags`: Geist Mono, 10px to 12px, tracking 0.08em to 0.24em, uppercase

Mobile sizes derive from the fluid-type rule below. Clamp `display` and `contact` headings; stepped `md:` jumps are fine for `section` and `article`.

### Fluid typography rule (mobile-hierarchy guarantee)

Every display-size heading (hero display, H1, H2 inside a hero or fold) MUST preserve its visual hierarchy on mobile. Flat type on mobile — where the H1 looks nearly the same size as its subtitle — is a shippable-looking bug and will be rejected.

**The rule in one line:** at EVERY viewport width from 320px up, the H1 must render at ≥ 1.75× the paired subtitle, and the subtitle at ≥ 1.25× body.

**How to achieve it:**

1. **Use `clamp(min, Nvw, max)` for every display heading.** Never use `min(Nvw, max)` without a floor on an H1 — a tight viewport will shrink the headline into its subtitle and the hierarchy collapses. Stepped Tailwind sizes (`text-3xl md:text-5xl`) are acceptable only when the mobile step is still ≥ 1.75× its paired body text at that breakpoint.

2. **Pair the headline and the subtitle with a shared scaling vector.** When you clamp the headline, clamp the subtitle too, using the same `vw` family (one coefficient lower). Example that preserves hierarchy from 320 → 1440px:

   ```tsx
   // Hero
   <h1 style={{ fontSize: "clamp(2.25rem, 9vw, 6rem)",   letterSpacing: "-0.04em" }}>…</h1>
   <p  style={{ fontSize: "clamp(1rem,    2.6vw, 1.5rem)" }}>subtitle…</p>
   <p  style={{ fontSize: "clamp(0.9375rem, 1.9vw, 1.125rem)" }}>body…</p>
   ```

   At 375px → 36 / 16 / 15 (ratios 2.25× and 1.07×). At 1440px → 96 / 24 / 18 (ratios 4× and 1.33×). Hierarchy stays strong at both ends.

3. **If the headline must stay on one line (`whitespace-nowrap`), pick the floor so it fits at 320px with tight tracking.** For "Under Construction" (18 chars) in Geist Sans at `letter-spacing: -0.04em`, floor at `2.25rem` (36px) is the safe maximum that still fits inside `px-6` on an iPhone SE. Use less if the headline is longer.

4. **Before shipping any display-size headline change, visually check at 375px.** Open the page at that width (`pnpm dev` + browser devtools or `/preview/skeleton`), and confirm the H1 is unmistakably bigger than its subtitle. If they look close, re-tune.

5. **Known-safe current implementations:**
   - `components/coming-soon.tsx` + `components/coming-soon-with-paper.tsx` — the clamp triple above.
   - `components/hero.tsx` H1 (`text-[2.25rem] md:text-[3rem] lg:text-[3.25rem]`) — stepped, mobile at 36px, hierarchy ≥ 2.25× body.
   - `components/section-header.tsx` H2 (`text-3xl md:text-5xl`) — stepped, mobile at 30px, hierarchy ≥ 1.9× body.

### Spacing
Use Tailwind defaults (`p-4`, `gap-8`, etc.). For section padding on the homepage, use `py-24 md:py-32`. Section max-width: `max-w-5xl`. Case study pages use a `max-w-6xl` shell: a prose column of `max-w-[46rem]` (~736px) with a sticky "On this page" rail beside it from `xl` up (the 46rem column and 15.5rem rail do not fit side by side at the `lg` breakpoint). Below `xl` the index is a one-line bar pinned to the top of the screen that drops the full list down on tap (`components/case-study/case-study-index-bar.tsx`). Every case study also carries a slim top bar (back to work + "Let's connect", sticky from `xl`), an end-of-study contact block and the site footer, so a visitor on a shared link always has a way to reach Megh. Paragraphs stay in that column (readability over fill). Wide figures stay in the column too, so they do not slide under the rail.

### Motion
**Sparing.** Acceptable:
- Fade-up on scroll for section reveals (use `framer-motion` only if requested; otherwise pure CSS).
- 150ms hover transitions on cards and links. Tailwind's default curve (`cubic-bezier(0.4, 0, 0.2, 1)`) is acceptable; the few places that read `ease-out` are also fine. Pick one per component and keep siblings consistent.

**Not acceptable** without explicit ask: parallax, scroll-jacking, cursor effects, mouse-tracking glows, page transitions.

**Approved exceptions (explicit asks, confirmed by Megh):**
- `/unlock` ticket tilts toward a mouse pointer (`components/backstage-pass.tsx`, `pointerType === "mouse"` only, off under reduced motion).
- About collage is scroll-scrubbed: photos fly out and torn strips slide as the visitor scrolls a sticky stage (`components/about-collage.tsx` / `.css`; static under reduced motion).
- v3.1 Product Venn chips are draggable (`components/product-venn-travel.tsx`).
- Work-card hinge uses `motion/react` (Framer Motion 14.4.0) for the 3D flip on hover and focus in `components/work-thumbnails.tsx`. Scoped to this one component. Reduced-motion keeps the card closed.
- `/preview/resume` is built live by ten named cursors (`components/resume-agents/`). Preview only, behind the pass. Reduced motion, or no JavaScript, shows the finished resume. Explicit ask, 10 Nov 2026.
- Experience bar on `/preview/v3.2` carries a looping sheen across the current role (`components/experience-roadmap.tsx`, keyframes `exp-sheen` in `app/globals.css`). Off under reduced motion. Explicit ask, 15 Nov 2026.
- `/preview/resumev2` is the same build, started by one "Watch it get built" button. No log, skip, or replay. The walkthrough plays once and ends on the finished resume. Explicit ask, 15 Nov 2026.
- `/preview/resumev3` uses that same button, then builds only the visible fold. A manual scroll brings the next blocks in, one at a time. The page does not scroll itself. Explicit ask, 17 Nov 2026.
- Sky footer on `/preview/footer-sky`, `/preview/v5`, `/preview/v5.1`, `/preview/v5.3`, `/preview/v5.4`, `/preview/v5.5` and `/preview/v5.6` sits on a slow cloud drift (`components/footer-sky.tsx`, clouds from `components/cloud-background.tsx`, keyframes `cs-cloud-drift`). CSS only, no video file. Holds still under reduced motion. Explicit ask, 16 Nov 2026.
- Weather toy on `/preview/v5.3`, `/preview/v5.4`, `/preview/v5.5`, `/preview/v5.6` and the coming-soon page at `/`: one button (in the sky footer's meta strip on v5.3 to v5.6, at the bottom centre of the screen on `/`) cycles the sky through sunny, drizzle, rain, thunderstorm and winter morning (`components/footer-weather.tsx`, `.wx-*` in `app/globals.css`). Rain and snow loop. The storm flashes softly 0.8s after the switch, then every 6 seconds. Reduced motion keeps each look still and drops the flash. Explicit ask, 18 Nov 2026.
- `/preview/v4.1`, `/preview/v4.3`, `/preview/v5`, `/preview/v5.1`, `/preview/v5.3`, `/preview/v5.4`, `/preview/v5.5` and `/preview/v5.6` run one shared rise-and-fade on each fold's header and content as it enters the screen (`.fold-flow [data-reveal]` in `app/globals.css`). Pure CSS, tied to scroll, static under reduced motion and in browsers without view timelines. This is the fade-up the list above already allows, recorded here because it is scroll-linked. Explicit ask, 16 Nov 2026.
- Bento About fold on `/preview/v5.4` (pine) and `/preview/v5.5` (oatmeal) drifts right to left on a 70s loop (`components/about-bento.tsx`, `.bento-*` and keyframes `bento-drift` in `app/globals.css`). The card row is drawn twice so the loop has no seam. Hover, keyboard focus and a Pause button hold it. Reduced motion stops the drift and leaves a row you scroll by hand. Explicit ask, 23 Nov 2026. The Open mic card fades through three photos on a 14s loop (`.bento-fade-2`, `.bento-fade-3`). The Lucknow card blends between two photos on a 9s loop (`.bento-blend`, keyframes `bento-blend`). Pause holds it, and reduced motion shows the first photo only. The Noida countdown card ticks every second and has a pulsing lilac dot (`.bento-live`), still under Pause and reduced motion. On the GT650 card a pen line draws through the handwritten "Own a GT650" each time the card enters the screen (`.bento-done`), and is already drawn under reduced motion. The same card has a pulsing dot on the handlebar (`components/throttle.tsx`): press and hold to hear the engine rev, a real recording played by `lib/engine-clip.ts`. It is silent until pressed, the strip holds still while it sounds, and the pulse stops under Pause and reduced motion. Explicit asks, 27 Dec 2026.
- Story strip on `/preview/v5.6` (`components/about-story/`, `.story-*` in `app/globals.css`): a looping sideways strip through Lucknow, Goa and Bangalore that drifts right to left on a 100s loop. Hover, touch, keyboard focus, the running engine and a Pause button hold it. A traveller on the road below walks or rides as the strip scrolls. Taps play one-shots: the horse trots, a cap flies, guitar strings ring, a camera flashes, the HYROX photo pumps. The stage beat loops only while its Sound fader is up. Sound starts only from a press. The engine is a real recording (`public/audio/gt650-revs.mp3`); the rest is made in the browser. Reduced motion drops the movement and keeps the taps. Near-black pine `#0e1c16` is used there for backlit silhouettes, and the stage only. Explicit ask, 27 Dec 2026.
- The highlight CTA (`<Button variant="highlight">`, `.cta-highlight` in `app/globals.css`) runs a continuous 7s gradient flow with a matching glow. Its tertiary form (`<TextLink highlight>`, `.link-highlight`) runs the same flow as a 2px underline. One on the site at a time, pill or link. Holds still under reduced motion. Explicit ask, 15 Nov 2026.

### Iconography
Inline SVG only, no icon library. Every icon sits on a 24×24 grid, strokes are 1.8px (round caps and joins), colour is `currentColor` so a parent text colour drives it. Fills are the exception, used only when the mark reads as a filled shape (LinkedIn, success tick). Keep each icon in the same file as its one consumer, or group a handful in a shared `-icons.tsx` when they repeat across sections. Do not pull a new icon from a library at a different weight or grid.

### Imagery and texture
Cover media uses a 4:3 frame with a looping muted `<video>` plus a poster-image fallback that carries the same crop. Grain is `/images/about/grain.svg` only, overlaid at low opacity on the About collage; it is not for chrome. Torn-paper edges use the clip-paths in `about-collage.css`; no other component invents a new torn edge. The highlighter mark is one hand-drawn SVG tinted with `--highlight`. Paper, grain and torn edges stay inside the About and `/unlock` worlds; the rest of the site is flat on `--bg` or `--bg-elevated`.

### Other token families
Full as-built values in `design-system/02-tokens.md`; the shape rules below live here.
- **Radius:** 4px (chips, small cards) · 8px (cards, inputs) · 12px (large cards) · 18px (hero elements) · 999px (pills). No arbitrary values; pick the nearest step.
- **Shadow:** pine-tinted family (`rgba(31, 59, 46, …)`), never neutral grey. `shadow-sm` for hairline lift, `shadow-md` for cards, custom pine-tinted shadow for the Contact pill. `--shadow-sm` and `--shadow-md` tokens land in `02-tokens.md §2.11`.
- **Z-index:** nav 50 · drawer / modal 40 · tooltip 70 · toast 80. No raw `z-index` above these.
- **Breakpoints:** Tailwind defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280). Two custom thresholds exist on purpose: 860px (nav chip visibility) and 1104px (Cal booker layout). Add a custom breakpoint only with a row in `02-tokens.md`.
- **Easing / duration:** 150ms hover (see Motion); `cubic-bezier(0.22, 0.61, 0.36, 1)` for 400-500ms nav collapses; `cubic-bezier(0.4, 0, 0.2, 1)` for shorter transitions.

### Component states and primitives
Every interactive primitive carries idle / hover / focus-visible / active / disabled, with loading and error on form fields. Full spec in `design-system/02-components.md` (buttons, links, tags, cards, segmented controls, tooltips, carousel, form fields). When a component changes, update the spec in the same PR; CLAUDE.md §12 enforces this.

### Form-field pattern (unlock lock)
The only form today is the `/unlock` password field. States, in order of life cycle:
1. **Idle**: pine-subtle underline, no helper text, caret pine, autofocus on page load.
2. **Revealed**: eye-icon toggle flips the input to plain text (not password dots).
3. **Loading**: submit button shows a spinner + "Checking…"; input stays enabled but visually dimmed.
4. **Error (`denied`)**: underline switches to `DENIED_INK` (`#b23a48`), status line shows the "Not quite" / "Still not it" copy, DENIED rubber-stamp animates in once per attempt.
5. **Disabled** (`unconfigured`): both input and submit disabled, status line explains why.
6. **Success**: ADMITTED stamp, submit re-labels "Welcome in", redirect fires.

Reuse this pattern for any future lock flow (G-M7): extract the field + submit + status line into a shared component before building the second flow.

---

## 4. Repository structure

```
/
├── app/
│   ├── layout.tsx              # Root layout, fonts, analytics
│   ├── page.tsx                # Homepage (hero, work, about, contact)
│   ├── globals.css             # Color tokens, base styles
│   ├── work/
│   │   ├── layout.tsx          # Case study shell (back link, meta strip)
│   │   └── [slug]/
│   │       └── page.tsx        # Renders MDX from /content/work/[slug].mdx
│   ├── lab/
│   │   └── page.tsx            # The Lab grid
│   └── about/
│       └── page.tsx            # Long-form about (optional)
├── components/
│   ├── ui/                     # shadcn/ui primitives (button, card, etc.)
│   ├── hero.tsx
│   ├── work-card.tsx
│   ├── lab-card.tsx
│   ├── contact.tsx
│   ├── nav.tsx
│   └── mdx/                    # Custom MDX components (Callout, Metric, Figure)
├── content/
│   ├── work/                   # One MDX per case study
│   │   ├── seo-engine.mdx
│   │   ├── ai-call-analysis.mdx
│   │   ├── ultra-reinvestment.mdx
│   │   └── bondscanner-launch.mdx
│   ├── lab/                    # One MDX per side project (or single JSON)
│   └── about.mdx
├── lib/
│   ├── work.ts                 # getAllCaseStudies(), getCaseStudyBySlug()
│   └── lab.ts                  # getAllLabProjects()
├── public/
│   ├── images/work/[slug]/     # Screenshots per case study
│   └── og/                     # OG images
├── CLAUDE.md                   # This file
├── README.md                   # Human-readable setup
├── biome.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

**Adding a new case study = adding one MDX file in `/content/work/`.** No new code unless the MDX needs a custom component.

---

## 5. MDX case study schema

Every case study MDX file MUST have this frontmatter:

```yaml
---
title: "How we 2x'd organic traffic at BondScanner in 3 months"
slug: "seo-engine"
role: "Growth PM"
timeline: "Jan 2026 – Q2 2026"
team: "Solo PM + 2 engineers + 1 content lead"
stack: ["Next.js", "Programmatic SEO", "Schema.org", "GSC"]
tags: ["Growth", "SEO", "Fintech"]
headline_metric: "2x organic clicks in 3 months"
supporting_metrics:
  - "350+ compliance-safe blogs published"
  - "26,000+ programmatic bond pages"
  - "Ranked #3 for 'hedge funds in india'"
featured: true              # appears on homepage
order: 1                    # display order when featured
hero_image: "/images/work/seo-engine/hero.png"
published: true             # set false to draft
---
```

Body structure (in this order, even if some sections are short):

1. **TL;DR** — 3 bullets, above the fold.
2. **Context** — why this mattered.
3. **Approach** — decision logic, not activity log.
4. **Execution** — what shipped, with screenshots / Figma embeds / Loom links.
5. **Outcome** — headline metric + supporting numbers + qualitative wins.
6. **Reflection** — 1 paragraph, what I'd do differently.
7. **What I owned vs. team owned** — honest attribution.

Custom MDX components available (full spec: `design-system/02-components.md` §17):
- `<TLDR>...</TLDR>` — three-bullet summary above the first `<Section>`. Children are `<li>` items.
- `<Section variant="narrative | deepDive | ..." eyebrow="..." heading="...">...</Section>` — the one block layout wrapper.
- `<Metric value="2x" label="organic clicks" />` plus `<MetricRow>` — number blocks.
- `<Figure src="..." caption="..." variant="prose | wide | svg | annotated" />` — image, SVG, or diagram with caption.
- `<Callout variant="insight | result | decision | caution | learning">...</Callout>` — pull quote. Five labels, two visual treatments (accent / muted left border).
- `<Quote>...</Quote>` — longer pull-out, one per section.
- `<Pipeline stages={[...]} />` plus `<AiCallPipeline />` — flow diagram for the AI Call Analysis case study.
- `<Timeline>`, `<StepGrid>`, `<ScreenshotStack>` (alias `<Screenshots>`), `<DataTable>`, `<Pill>`, `<Eyebrow>`.

Not built yet: `<LoomEmbed>`, `<FigmaEmbed>`. Earlier `<Callout type="tradeoff">` is retired; use `caution` or `learning`.

---

## 6. Natural-language → tech task translation

This is the most important section. Megh speaks like a PM. You translate to code without asking back unless ambiguity is severe. Below is the playbook.

### 6.1 Content & copy changes

| He says | You do |
|---|---|
| "Update my about" | Edit `/content/about.mdx`. Confirm the new copy after. |
| "Change my one-liner" | Edit the `hero.tsx` component's `tagline` prop in `app/page.tsx`. |
| "Add a new case study about X" | Create `/content/work/[slug].mdx` with full frontmatter scaffolded. Fill in what you can from context, mark gaps with `TODO:` comments. Set `featured: false` initially. |
| "Make this case study featured" | Set `featured: true` and assign an `order` value in its frontmatter. |
| "Reorder the work cards" | Update `order` values in frontmatter. Do not introduce a separate config file. |
| "Add a project to the Lab" | Append entry to `/content/lab/[slug].mdx` (or `/lib/lab.ts` data array if we kept it inline — check which pattern is in use). |
| "Hide this case study" | Set `published: false`. Do not delete. |

### 6.2 Visual / styling changes

| He says | You do |
|---|---|
| "Make the hero pop more" | Default move: increase display type size by one step AND add the accent color to one element (e.g. underline a key word). Do NOT add motion or images without asking. |
| "The cards feel cramped" | Increase `gap-` on the grid by one Tailwind step and `p-` on the card by one step. Show before/after. |
| "It feels too plain" | Add one of: (a) a subtle background texture/gradient on the hero, (b) accent-colored underlines on key headline words, (c) a small monospace label above each section header. Pick one, not three. |
| "Make it more editorial" | Tighten body line-height to 1.5, increase paragraph margin-bottom, switch H1/H2 to Oswald if not already. |
| "Make it look more like a dev/builder" | Apply only inside `/lab` — add JetBrains Mono tags, terminal-style code blocks, a hairline border treatment. Do not change the homepage. |
| "Mobile looks bad" | First check container padding, font-size scaling, and image overflow. Run `npm run dev` and check at 375px width. Don't redesign — fix breakpoints. |
| "Add an accent color" | Refuse softly. Point at the locked single-accent rule in Section 3. If he insists, ask which existing accent role it should replace. |

### 6.3 Functionality changes

| He says | You do |
|---|---|
| "Add analytics" | Install `@vercel/analytics` and `@vercel/speed-insights`. Wire into root layout. Two lines each. |
| "Add a contact form" | Push back once: confirm `mailto:` isn't sufficient. If he confirms he wants a form, use Resend + a server action. No third-party form builders. |
| "Add a Calendly link" | Add a secondary CTA button in the contact section linking to his Calendly URL. Ask for the URL if not provided. |
| "Add SEO meta tags" | Use Next.js `metadata` export on each page. Generate per-case-study OG images via `next/og` route at `/api/og`. |
| "Add a blog" | Push back. Suggest using the Lab section or linking to existing writing instead. A blog is a maintenance burden. Only build if he confirms. |
| "Add dark mode" | Push back. Single light theme is locked. Ask if he wants to relitigate or scope a dark variant. |
| "Add a CMS" | Push back hard. MDX in the repo IS the CMS. A headless CMS adds cost, latency, and a vendor for zero benefit at this scale. |
| "Make it faster" | Run Lighthouse. Fix in this order: image optimization (`next/image`, AVIF), font loading (`display: swap`, subset), JS bundle (dynamic import heavy components), third-party scripts. Don't pre-optimize. |
| "Add a search" | Push back. With 4-6 case studies, search is overkill. Reconsider only at 20+ entries. |

### 6.4 Deployment & infrastructure

| He says | You do |
|---|---|
| "Ship it" / "Push live" | `git add -A && git commit -m "[descriptive message]" && git push`. Vercel auto-deploys. Confirm preview URL works first if it's a substantial change. |
| "Set up the domain" | Walk him through Vercel domain settings + DNS records at his registrar. Don't try to do this yourself. |
| "Add a redirect" | Edit `next.config.ts` `redirects()` array. Confirm source/destination/permanent status. |
| "Rollback" | `git revert HEAD && git push`. Don't `reset --hard` shared branches. |

### 6.5 When to ask back (don't be a robot)

Translate aggressively, but ask if ANY of these are true:
- The change touches more than 3 files AND he didn't describe it precisely.
- It would break a locked decision in Section 2.
- It conflicts with a recent decision in the conversation.
- It requires a paid third-party (Resend, Tinybird, etc.) he hasn't approved.
- It would noticeably degrade Lighthouse performance, SEO, or accessibility.

When asking, ask ONE question with 2-3 concrete options, not open-ended.

---

## 7. Quality bar (definition of done)

Before declaring any task complete, verify:

- [ ] TypeScript builds with no errors (`pnpm build`).
- [ ] Biome reports no issues (`pnpm check`).
- [ ] Lighthouse scores: Performance ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 (on the homepage at minimum).
- [ ] No console errors or warnings in dev mode.
- [ ] Renders correctly at 375px, 768px, and 1440px widths.
- [ ] All images use `next/image` with `alt` text. No `<img>` tags.
- [ ] All external links have `rel="noopener noreferrer"` and open in new tab where appropriate.
- [ ] All interactive elements are keyboard-navigable and have focus states.
- [ ] No hardcoded colors outside the CSS variables defined in Section 3.
- [ ] For any UI or UX change: the `design-auditor` agent has reviewed it (§16). Fix its blockers or say in the PR body why one stands.

For a new case study specifically:
- [ ] Frontmatter complete (no missing required fields).
- [ ] Hero image present and optimized (AVIF or WebP, < 200KB).
- [ ] At least one supporting visual in the body.
- [ ] Headline metric appears above the fold.
- [ ] Reads cleanly at 30-second scan and 5-minute deep read.

---

## 8. Common workflows

### Adding a new case study from scratch

```
1. Read /content/work/seo-engine.mdx as template.
2. Create /content/work/[new-slug].mdx with full frontmatter.
3. Create /public/images/work/[new-slug]/ directory.
4. Scaffold all 7 body sections with TODO comments where content is missing.
5. Set featured: false, published: true.
6. Run pnpm dev, visit /work/[new-slug], verify rendering.
7. Report back what's missing so Megh can fill it in.
```

### Promoting a case study to homepage-featured

```
1. Open the case study's MDX frontmatter.
2. Set featured: true.
3. Set order to the desired position (1-4).
4. If 4 are already featured, ask which to demote.
5. Verify the homepage shows the new card.
```

### Changing the accent color

```
1. Update --accent and --accent-fg in app/globals.css.
2. Search the codebase for any hex colors outside globals.css. Fix.
3. Verify contrast ratios meet WCAG AA (4.5:1 for body, 3:1 for large text).
4. Take a screenshot of the homepage at 1440px and confirm with Megh.
```

### Setting up a fresh local dev environment

```
pnpm install
cp .env.example .env.local   # if env vars exist
pnpm dev                      # opens at localhost:3000
```

---

## 9. What NOT to do (anti-patterns)

- **Do not add dependencies casually.** Every new package is a long-term cost. Ask if it's worth it. Prefer writing 30 lines yourself over adding a 50KB dep.
- **Do not introduce new design tokens** (colors, fonts, spacing units) without flagging it.
- **Do not write inline styles.** Tailwind classes only. One exception: runtime-computed values (positions, timeline widths, SVG geometry, measured rects, animation keyframe targets) go through `style={{ ... }}` with CSS variables or inline values; those cannot live in a class. Static styling — colours, fonts, shadows, gradients — belongs in a class or token.
- **Do not use `any` in TypeScript.** Use `unknown` + narrowing, or define the type.
- **Do not commit secrets.** Use `.env.local` (gitignored). Reference via `process.env.X`.
- **Do not use client components when server components work.** Default to server. Add `"use client"` only when needed (state, effects, browser APIs).
- **Do not write CSS files** beyond `globals.css`. All styling in Tailwind. Three approved exceptions: `components/about-collage.css` (torn-paper clip-paths and the scroll-scrubbed stage; Tailwind arbitrary values can't express the paths), `app/unlock/backstage.css` (ticket perforation, stamp timing and barcode mask), and `components/resume-agents/agents.css` (marquee, skeleton, typing overlay, and the scripting / reduced-motion gate for `/preview/resume`, `/preview/resumev2` and `/preview/resumev3`). Any new CSS file needs the same treatment: added here before it ships.
- **Do not add `<form>` tags inside React without a clear onSubmit handler** — they cause full page reloads if not handled.
- **Do not over-engineer.** This is a portfolio. It does not need a state management library, a CMS, an i18n framework, or a service worker.

---

## 10. Tone & writing conventions (for any copy you draft)

When you generate copy (case study draft, hero tagline, project description), match this voice:

- **Specific over vague.** "₹50Cr AUM in 3 months" not "significant growth."
- **Active verbs.** "Shipped," "designed," "scoped." Not "was responsible for."
- **Honest attribution.** When ownership is shared, say so. "Contributed to" is fine.
- **Short sentences.** Average 15 words. If a sentence runs past 25, split it.
- **No filler.** Cut "in order to," "it is important to note," "leverage," "synergy," "passionate."
- **No em dashes.** Zero. Not in copy you draft, not in copy you edit, not in frontmatter, not in commit messages, not in PR descriptions. Replace with: a period and new sentence (break of thought), a colon (elaboration), a comma (parenthetical aside), parentheses (true aside), or "to" (a range). Hyphens (`-`) and en dashes (`–`) are fine. Full rule-book: `STYLE.md`.
- **One idea per paragraph.** No walls of text.
- **Numbers as evidence, not decoration.** Every number should earn its place by changing the reader's belief.

If you draft something and aren't sure it matches this voice, mark it `[draft — please review tone]` so Megh knows to check.

---

## 11. Session kickoff checklist

At the start of every session, before making any changes:

1. Read this CLAUDE.md fully (you're doing it now).
2. Skim `git log --oneline -20` to see recent work.
3. Check `git status` for uncommitted changes.
4. Ask Megh what we're working on if it's not clear from the opening message.
5. Confirm any destructive operation (delete file, force push, drop dependency) before doing it.

---

## 12. Contact / escalation

If something here is wrong or out of date, edit this file in the same PR as the change that makes it wrong. CLAUDE.md is living documentation — stale docs are worse than no docs.

---

## 13. Branch strategy & deploys (locked)

Two long-lived branches, mapped one-to-one to Vercel environments:

| Branch | Vercel environment | What lives there | Serves |
|---|---|---|---|
| `main` | Production | The version the public sees. Today: coming-soon page. When portfolio is ready: full portfolio. | `www.meghgupta.in` (apex 308-redirects) |
| `dev` | Preview | The real portfolio, actively built. Continuous integration playground. | Vercel preview URL (or `preview.meghgupta.in` if attached) |

**Feature branches** (`mxg/<something>`) branch off `dev`, get their own throwaway preview URLs, and merge back into `dev`. Never directly into `main`.

**Promotion to production = merge PR from `dev` → `main`.** That single merge is the "one-click ship." Vercel picks up the merge commit and atomically swaps `www.meghgupta.in` in ~60 seconds.

### Rules

- **Never push directly to `main`.** Merge-via-PR only. `main` has a branch protection rule enforcing this.
- **Never push directly to `dev`.** Feature branches only, PR into `dev`.
- **Never rewrite history on `main` or `dev`.** No `--force`, no `rebase -i`, no amending pushed commits on these branches.
- **Do not open PRs from a feature branch straight to `main`** unless it's a hotfix Megh explicitly asked for. Default target is `dev`.
- **Do not delete `dev`** even when it feels empty (e.g., right after a launch merge). It's a long-lived branch.

### Common workflow (Megh's day-to-day)

```
# Start any new work
git fetch origin
git checkout -b mxg/<slug> origin/dev
# ...work, commit, push...
# Open PR → base: dev

# Once in dev, verify on Vercel preview URL (or preview.meghgupta.in).
# When happy, open PR: dev → main, merge. Production ships.
```

### Hotfixes (rare)

If production is broken and dev has unshippable in-flight changes, branch a hotfix directly off `main`:

```
git fetch origin
git checkout -b mxg/hotfix-<slug> origin/main
# ...fix, commit, push...
# Open PR → base: main. Merge. Then merge main back into dev to keep them in sync.
```

### Coming-soon vs. launched state

- **While portfolio is under development:** `main` shows the coming-soon page (`components/coming-soon.tsx` rendered from `app/page.tsx`). Real portfolio lives on `dev`.
- **On launch day:** merge `dev` → `main`. `main`'s `app/page.tsx` becomes the real portfolio. The coming-soon component stays in the repo (unused) so a future "we're rebuilding" moment can toggle it back with one file swap.

---

## 14. Fold-based storyboarding (locked, applies to the full portfolio only)

The coming-soon page is one screen with no scroll story. The full portfolio is not. Whenever the real portfolio is being built or restructured, the homepage must be designed as a **sequence of viewport-height "folds,"** each of which carries a single job in a deliberate narrative. This is the story a recruiter or hiring PM reads while scrolling.

**Rules that don't get relitigated:**

1. **Every homepage section = one fold (roughly 100svh on desktop, tolerated overflow on mobile).** Never chain two unrelated ideas into the same fold. If a section can't earn a fold, it doesn't belong on the homepage.
2. **Each fold has one job**, named in a comment above its `<section>` in code. Pin the job in the JSX (`{/* Fold 3: proof — numbers over adjectives */}`), so the intent survives future edits.
3. **Every fold answers one question the reader is asking at that scroll depth.** Don't answer questions they haven't asked yet, and don't leave open the one they *are* asking.
4. **Every fold has one lead-in and one lead-out** — a hook the previous fold left dangling, and a hook this fold plants for the next. No fold ends flat.
5. **Storyboard the sequence before writing components.** Owner (Megh) writes the fold list first, one line each — headline + job + question answered. Only after that list is approved does the code get written.

**The launch storyboard (change with an explicit ask, don't drift):**

Four content folds plus the contact CTA. Lab, Writing and the Stack half of About are deferred to post-launch; the full seven-fold aspiration lives in `docs/deferred-folds.md`.

| Fold | Job | Question it answers |
|---|---|---|
| 1 · Hero | Hook | "Who is this and why should I keep scrolling?" |
| 2 · Experience (§7.7) | Trajectory | "Where has this person been?" |
| 3 · Selected Work | Proof | "What have they actually shipped, with numbers?" |
| 4 · About (§7.1) | Person | "Would I want to work with them?" |
| CTA · Let's connect (§7.2) | Action | "Okay, how do I reach them?" |

**Closing fold at launch (decided by Megh, 27 Dec 2026):** the sky footer exactly as it is on `/preview/v5.3`, i.e. `<FooterSky wide weather />` from `components/footer-sky.tsx`. Headline, the contact pills led by "Book 15 minutes" (opens Cal in a new tab), the meta strip with the weather toggle, and the clouds at their phone and tablet scale. No inline Cal booker and no pop-up. The pine Contact fold with `CalEmbed` (`components/contact.tsx`, still used by the older previews) is not for launch.

Nav (when nav exists) must mirror this order and use the same section names — the map should not contradict the territory. Lab and Writing stay hidden via `Nav hide={["lab","writing"]}` until they ship.

**How this interacts with mobile (~60% of traffic per §1):** on phones a "fold" is smaller and stacks vertically; the *sequence* stays identical, only the internal layout collapses to one column. Do not reorder folds by breakpoint.

**What NOT to do:** don't add a fold "because the page feels short." Don't build a testimonials fold without real testimonials. Don't put a newsletter signup between Work and About just because it's a common pattern. Every fold earns its place by carrying a specific job in the story.

The detailed spec of what each fold contains lives in `PRD.md §7` (Future sections) and its subsections — this file only holds the shape rules.

---

## 15. SEO & head discoverability (locked — carries into the full portfolio)

Everything that's in `app/layout.tsx`'s `<head>` today is a **baseline, not a sample.** When the full portfolio ships, none of these signals get dropped, "simplified," or refactored away. New page types add their own overrides on top; they never subtract from the baseline.

### Baseline every page inherits from `app/layout.tsx`

- **Title:** shared `TITLE` constant; child pages override via `metadata.title.template` (`"%s | Megh Gupta"`).
- **Description:** shared `DESCRIPTION` constant for the root; child pages set their own.
- **Canonical:** `metadata.alternates.canonical`, absolute URL, always present.
- **Robots:** `index, follow`, `max-image-preview: large`, plus explicit `googleBot` directives (`max-video-preview: -1`, `max-snippet: -1`). Only override to `noindex` on preview / experimental routes.
- **OpenGraph:** `type` (`profile` on `/`, `article` on case studies, `website` elsewhere), `url`, `siteName: "Megh Gupta"`, `locale: en_IN`, `images` with 1200×630 + `alt`.
- **Twitter card:** `summary_large_image`, `title`, `description`, `images`.
- **`theme-color`:** matches the page's dominant background token.
- **JSON-LD graph** inline in `<head>`: at minimum `Person + WebSite + ProfilePage` linked by `@id`. Case study pages extend the graph with an `Article` node. The Lab and Work Stack extend with `CreativeWork` and `HowTo`-style nodes as they get built.
- **Discovery block** wrapped in `{/* discovery:start */}` / `{/* discovery:end */}` comments:
  - `rel="alternate" type="text/markdown"` → per-page `.md` version.
  - `rel="help" type="text/plain"` → `/llms.txt`.
  - `rel="help" type="text/markdown"` → `/AGENTS.md`.
  - `rel="sitemap" type="application/xml"` → `/sitemap.xml`.
- **Favicon:** `app/icon.png` + `app/apple-icon.png` (circular portrait avatar with alpha transparency) and `public/favicon.ico`.

### Per-page-type overrides that MUST ship at launch

| Page type | Overrides / additions |
|---|---|
| `/work/[slug]` | `openGraph.type: "article"`, per-case-study OG image via `next/og`, add `Article` + `Person(author)` JSON-LD, extend the graph with `mainEntity: Article`. Update sitemap. |
| `/lab` and `/lab/[slug]` | `CreativeWork` JSON-LD per lab entry, per-page canonical, per-page OG image. |
| `/about` | `ProfilePage` stays, add `Person.description` deep dive. Same discovery block. |
| `/api/og/[slug]` | Dynamic per-case-study OG image at 1200×630, must be reachable without auth. |
| Any new page | Add to `sitemap.ts` in the same PR, or the page ships un-indexed. |

### Discovery files kept in sync

- `public/llms.txt` — update whenever the elevator pitch changes.
- `public/AGENTS.md` — update whenever new site sections ship.
- `public/index.md` — the Markdown version of the homepage; refresh when the copy on `/` changes.

### Definition of done for any launch or restructure

Before merging any PR that touches `app/layout.tsx`, homepage content, or introduces new page types:

- [ ] `pnpm build` clean; sitemap includes the new route.
- [ ] View-source of the new route contains: `canonical`, `og:type`, `og:image`, `twitter:card`, `application/ld+json`, discovery block.
- [ ] Google Rich Results Test at `search.google.com/test/rich-results` renders a matching structured-data card.
- [ ] LinkedIn Post Inspector renders the OG image cleanly.
- [ ] `/llms.txt`, `/AGENTS.md`, `/index.md` (and any `[slug].md` alternates) still resolve.

### What NOT to do

- Do not remove the JSON-LD graph "because Next.js Metadata already covers OG." They serve different consumers (search engines vs. social unfurlers vs. LLM agents).
- Do not switch to a single `<meta name="description">` line and call it done — recruiters see the OG card in LinkedIn, not the search snippet.
- Do not let a new page type ship without a corresponding sitemap entry and (where relevant) a JSON-LD extension.
- Do not silently `noindex` a real page. If a page shouldn't be indexed, say so in the PR body.

The detailed content spec for future sections' meta (case studies, Lab, Stack, Connect) lives in `PRD.md §7.5`. This file only holds the shape rules.

---

## 16. Design audit agent (runs on every pull request)

`design-auditor` is a Claude agent that checks a change against this file and `design-system/`, then reports what does not follow the design system and an ordered plan to fix it. It reads code only and never edits it.

| Piece | File | Job |
|---|---|---|
| The agent | `.claude/agents/design-auditor.md` | Its instructions: where the rules live, the review checklist, the report format. |
| The trigger | `.github/workflows/design-audit.yml` | Starts the agent on GitHub whenever a pull request that touches `app/` or `components/` is opened or updated. The agent posts one `## Design audit` comment on the PR and updates it on later pushes. |

**What it checks.** CTA tiers (one primary per fold, the right tier, the highlight limit), token colours, radius, shadow and z-index, type roles and mobile hierarchy, component states and focus rings, touch targets, motion and its reduced-motion fallback, icons, fold jobs and nav order, copy voice, SEO on new pages, and whether the spec in `design-system/` was updated with the change.

**What comes back.** A verdict (pass, pass with fixes, blocked), findings grouped as blocker / should fix / note with file and line and the rule each breaks, anything that needs Megh's call, an ordered fix plan, and a list of what it could not check. It does not see rendered pages, so visual questions are listed as "not checked" with the page and width to look at.

**It works for any tool.** The audit runs on the pull request, so it does not matter which AI tool or person wrote the code. Inside a Claude Code session the same agent can be launched by hand before opening a PR.

**It does not block merging.** The comment is advice. Promotion PRs from `dev` to `main` are skipped, because their changes were audited on the way into `dev`.

**Setup it depends on.** The Claude GitHub App installed on the repository, and a repository secret named `CLAUDE_CODE_OAUTH_TOKEN` (made with `claude setup-token`). Without the secret the workflow fails and no audit is posted.

**Keeping it honest.** When a rule in this file changes, update the checklist in the agent file in the same PR. An approved exception recorded in §3 is not a finding.

End of file.
