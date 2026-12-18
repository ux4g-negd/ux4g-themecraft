# UX4G Theme Craft 2.0 — Project Handover

_Last updated: 2026-12-15. This is the canonical "how to work on this project" doc. For the full
narrative of decisions and why things are the way they are, see `CONVERSATION_CONTEXT.md`._
_(`HANDOFF.md`, dated 2026-06-12, is an older feature reference and predates 2.0. Treat this file as
authoritative where the two disagree.)_

> **What changed in 2.0** — two things that invalidate older notes:
> 1. **The UI is no longer hosted.** The GitHub Pages site and the redirect stub are gone; the whole
>    screen is bundled inside the plugin. There is now **one** deploy channel, not two. See §4.
> 2. **Typography is multilingual.** The plugin detects whether a file uses the new `Language`
>    variable collection and themes each language separately, falling back to the old `Base`
>    structure when it doesn't. See §5.

---

## 1. What this is

**UX4G Theme Craft** is a **Figma plugin** that re-themes the **UX4G 3.0 design system**
(India's official government design system — NeGD / MeitY) to a team's own brand colours and fonts,
writing the changes straight into the file's Figma **variables** and **text styles**. No manual
variable editing.

- **Colours:** pick Primary / Secondary / Tertiary brand colours → the plugin generates full 11-stop
  ramps (50–950) in OKLCH (perceptually even), with the **600 stop guaranteed WCAG-AA on white**.
  Includes DBIM + UX4G starter templates and a "Suggest" feature for coordinated accent pairs.
- **Typography:** per language in multilingual files, or once for the whole file in older ones. The
  user picks a default font and a display font; the plugin maps the four weights and writes the
  Font Family / Font Weight variables.
- **Apply:** one click writes everything to the file's variables, after a before→after review.

The plugin window is **420×686**. It is built from a **React + Vite + TypeScript** app in
`plugin-src/`.

---

## 2. Repo layout / where things live

```
ux4g-themecraft/                    <- PROJECT ROOT
├── manifest.json                   <- Figma plugin manifest (points at dist/)
├── dist/                           <- BUILD OUTPUT, COMMITTED (this is what Figma runs)
│   ├── code.js                     <- sandbox bundle (built from src/plugin/code.ts)
│   └── ui.html                     <- the WHOLE UI, inlined into one file (~440 KB)
├── local-plugin/                   <- optional local test build, gitignored (npm run build:local)
├── README.md                       <- step-by-step setup guide for a new machine
├── HANDOFF.md                      <- older feature reference (2026-06-12)
├── PROJECT_HANDOVER.md             <- this file
├── CONVERSATION_CONTEXT.md         <- why things are the way they are
├── UX4G_Plugin_Specification_v1.1.{md,docx}, UX4G Logo.png
└── plugin-src/                     <- THE ACTUAL APP (was theme-craft-demo/)
    ├── vite.config.ts              <- build config; writes the inlined app to ../dist/ui.html
    ├── package.json                <- scripts: build:plugin, build:local, dev
    ├── public/                     <- plugin store assets (cover / icon / logo, PNG + SVG)
    └── src/
        ├── App.tsx                 <- root component: state, tour, apply orchestration, msg routing
        ├── main.tsx                <- entry
        ├── styles.css              <- all styles
        ├── plugin/code.ts          <- Figma sandbox code (detectStructure, readState, applyColors,
        │                              applyTypography)
        ├── lib/
        │   ├── ramp.ts             <- generateRamp (OKLCH, AA-anchored 600), harmony engine,
        │   │                          rampFromDbimSteps
        │   ├── oklch.ts            <- OKLCH <-> sRGB conversion helpers
        │   ├── templates.ts        <- DEFAULTS, DEFAULT_RAMPS, DBIM[], CURATED templates
        │   ├── fonts.ts            <- font catalogue + SCALE_ROWS (the type scale)
        │   ├── wcag.ts             <- contrastRatio
        │   └── bridge.ts           <- postToPlugin / onPluginMessage (UI <-> sandbox)
        └── components/
            ├── ColorsTab.tsx           <- Colours tab + PaletteSection + ramp UI + template browser
            ├── ColorPicker.tsx         <- Hex/RGB/HSL picker + pick-from-selection button (see §4)
            ├── ColorInfo.tsx           <- plain-language explainer of how shades are built
            ├── SwatchCard.tsx          <- one swatch + copy-to-clipboard
            ├── TypographyTab.tsx       <- Typography tab; routes to the right structure
            ├── LanguageTypography.tsx  <- the multilingual body: Latin/Indic toggle + language cards
            ├── ApplySummary.tsx        <- unified before→after review dialog (the only one in use)
            ├── Tour.tsx                <- guided onboarding tour (spotlight + coach card)
            ├── Previews.tsx            <- semantic / component / type-scale preview content
            ├── UX4G.tsx                <- mock UX4G components for the component preview
            └── Button.tsx, Icon.tsx, Tooltip.tsx
```

**Dead code warning.** `ColorsTab.tsx` and `TypographyTab.tsx` still contain local `ApplySummary` /
`ApplyTypoSummary` functions left over from before the shared dialog existed. Nothing calls them and
the bundler strips them. Do not edit them expecting a change — edit `components/ApplySummary.tsx`.
They are safe to delete.

---

## 3. Build

From **`plugin-src/`**:

```bash
npm install          # first time only
npm run build:plugin
```

`build:plugin` = `vite build --mode plugin && esbuild src/plugin/code.ts …`. It produces:
- `../dist/code.js`  — the sandbox bundle (esbuild)
- `../dist/ui.html`  — the full UI, all JS and CSS inlined into one file

`npm run build:local` does the same into `../local-plugin/` instead, for importing a throwaway copy
into Figma alongside the real one.

Dev server (for live preview of layout and styling): `npm run dev` (Vite, port 5173). There is no
`figma` global there, so `inFigma()` is false and the app runs on its defaults — fine for visual work,
useless for testing writes.

**Both `dist/` files are committed.** Figma imports from `dist/`, so a source change that is not
rebuilt will not ship. Rebuild before every commit that touches `src/`.

---

## 4. Architecture: the UI is self-contained

The entire UI is inlined into `dist/ui.html` and loaded by Figma from inside the plugin bundle.
Nothing is fetched from a web host. `networkAccess.allowedDomains` lists only Google Fonts, which
load the preview typefaces and the Material Symbols icon font.

**History, because older notes say otherwise.** The earlier hosted build of Theme Craft served its whole UI from GitHub Pages
(`akarshanchauhan.github.io`), with `dist/ui.html` as a small redirect stub. The reason was the
in-window **eyedropper**: the Web `EyeDropper` API needs a *secure context*, and a Figma plugin iframe
is a non-secure null origin, so hosting the UI over HTTPS was what made it available. That also forced
a two-channel deploy (UI via a Pages upload, sandbox via a manifest reimport).

**2.0 drops it.** Hosting the UI on a personal GitHub account was a liability for a government design
system: every user fetched the plugin's screen from a remote, mutable URL on an individual's account,
and it was also the thing Figma reviewers scrutinise most. Bundling the UI removes the remote
dependency, the offline failure mode, and the deploy-ordering problem in one go.

**The cost:** `window.EyeDropper` is undefined in a bundled plugin frame, so the screen-wide
eyedropper is gone. **Its replacement is "pick from selection":** the same button in the colour
picker posts `pick-selection-color` to the sandbox, which reads the top visible solid fill of the
selected layer (falling back to its stroke, the first styled run of mixed-fill text, or the first
filled layer inside a group/frame) and replies with `selection-color` `{ hex, alpha, layer }` or
`{ error }`. It needs no hosting and no new permission, but only samples colours that are in the
file — paste a brand image onto the canvas to pick from it. The browser demo still uses the native
eyedropper. A true screen eyedropper would mean reintroducing a hosted UI, on an org-owned domain.

**One deploy channel now.** Edit source → `npm run build:plugin` → in Figma, Plugins → Development →
Import plugin from manifest → pick the root `manifest.json` → fully close and reopen the plugin.
Publishing to Community ships whatever is in `dist/`.

---

## 5. Typography: two file structures

`code.ts` inspects the file before it writes anything. `detectStructure()` returns one of three:

| Structure | Detected by | What the plugin themes |
|---|---|---|
| `multilingual` | a **`Language`** collection carrying `Font/Family/Primary` (or the older `Font/Family`) | each language mode separately |
| `legacy` | a **`Base`** collection carrying `Font Family/Primary`, no Language fonts | the file once, as the hosted build did |
| `none` | neither | nothing — the UI explains why (usually the design system is a *linked library*, whose variables a consuming file cannot write) |

Variable names it relies on:

```
Language:  Font/Family/Primary, Font/Family/Display, Font/Family (older files)
           Font/Weight/{Regular,Medium,SemiBold,Bold}
           Font/Weight/Display Default, Font/Weight/Display Strong
Base:      Font Family/Primary, Font Family/Display
           Font Weights/{Regular,Medium,SemiBold,Bold}
           Font Weights/DisplaySemiBold, Font Weights/DisplayBold
```

Type Styles alias **into** Language. Never write to the Type Styles aliases directly or the link is
destroyed.

**Older (`legacy`) files: the Display link.** Here each Display size's `Type Styles/Display/{L,M,S,XS}/Font Family`
aliases a Base family, and the Display weights (`Font Weights/DisplaySemiBold|DisplayBold`) are
shared by every mode. So every mode (Desktop, Tablet, Mobile) must point at the same family, or a
weight like Noto Sans's `Display Bold` lands on another font. Figma does not flag that: it quietly
draws the nearest style (Abhaya Libre asked for `Display Bold` renders Abhaya Libre Bold). On apply the
plugin therefore links all four sizes, in every mode, to `Font Family/Display` (or to `Font Family/Primary`
when the file has no Display variable), never deletes `Font Family/Display` (removal leaves dangling
aliases and throws no error), and refuses to write a weight the chosen family does not ship. The hosted
build linked Desktop only; files it themed are repaired the next time typography is applied.

**Language classification.** `LATIN_LANGUAGES = ['English']`. Everything else in the Language
collection is treated as Indic. The Typography tab shows a two-segment **Latin / Indic** toggle,
Latin selected first, and one card per language.

**Font filtering.** For an Indic language the target-font dropdown lists only installed families whose
name carries that script's token (Devanagari, Bengali/Bangla, Gujarati, Kannada, Malayalam, Tamil,
Telugu, Odia/Oriya, Gurmukhi) plus a small curated list — **and Noto Sans always, as a deliberate
exception.** Script-specific families carry their own line-height metrics, which makes text sit high
inside components even when it is technically centred; Noto Sans carries the glyphs while keeping the
Latin metrics the UX4G components are spaced for. A font already bound to a language stays selectable
even when the filter would hide it, so the control never silently shows a different family than what
is applied. The dropdown has a search box; a native `<select>` cannot be typed into.

**Weight coverage.** When a chosen family lacks Medium / SemiBold / Bold, the card warns and those
tiers fall back to the nearest style the family ships. Figma exposes no glyph-coverage API, so
coverage is computed from the installed style list, not from the glyphs themselves.

**Back-compat shims in `code.ts` (do not remove casually).** A 2.0 sandbox can be live in a file while
a user's older UI has not refreshed. Two allowances exist for that: `applyTypography` accepts the hosted build's
unwrapped `{ ui, display }` payload as well as the new `{ entries }` / `{ legacy }` shapes, and
`readState` still emits `fonts.uiFamily` / `fonts.displayFamily` alongside the new state.

---

## 6. Key technical facts & decisions (colour)

- **OKLCH ramps, AA-anchored 600.** `generateRamp(hex)` in `ramp.ts` builds an 11-stop ramp via OKLCH
  and **anchors the 600 stop to the lightest lightness that passes WCAG-AA (4.6 target) on white**,
  remapping a fixed easing curve (50 & 950 fixed) so it stays smooth and monotonic. **600 is the
  consistent "AA-on-white" stop for all three palettes** (used for brand text and buttons).
- **`loadedRamps`:** on open, `readState()` reads the file's actual 11 stops per palette; the UI uses
  those **verbatim** for any palette the user hasn't changed, so the plugin never regenerates or alters
  the official UX4G defaults. `DEFAULT_RAMPS` in `templates.ts` is the hardcoded fallback.
- **`DEFAULTS`** (templates.ts): `primary #6A4EFF`, `secondary #C47D00`, `tertiary #A66ACC`.
  `DEFAULTS.secondary` MUST equal `DEFAULT_RAMPS.secondary['500']` so "is this at default?" works and
  Reset behaves.
- **Reset** is hidden entirely when a palette is already at default (the "UX4G Default" chip conveys
  that state). Label: **"Reset to UX4G default"**.
- **Type scale** (`fonts.ts SCALE_ROWS`) mirrors the **official UX4G 3.0 text styles** verbatim:
  Display L 60/80, M 52/72, S 40/52, XS 36/44 · Heading XXL 40/44 → XXS 14/16 · Title L 24/28, M 20/24,
  S 16/20 · Body L 18/24, M 16/24, S 14/20, XS 12/16 · Label XL 16/20, L 14/18, M 12/16, S 11/14.
  Source of truth = the official text styles in the live Figma file.
- **Copy conventions:** British spelling **"colour"**; **no em dashes** in user-facing text.
- **Onboarding** is a guided spotlight **Tour** (`Tour.tsx`), 10 steps, first-run auto-show, replayable
  from the topbar `?`. Inside Figma the plugin page has no usable `localStorage`, so the sandbox keeps
  the seen-flag via a `tour-seen` message; the `ux4g_tc_welcome_seen` key is the browser fallback.

---

## 7. Constraints / rules (do not break)

- **NEVER write to the UX4G Design System file.** File: **"UX4G Design System 3.0"**, key
  `C3Kecl9nh78LLblDUn28P6`. The plugin only **reads** it.
- The plugin should only ever change ramp **values** in a *duplicated* copy of the design system, never
  the token→stop mappings (semantic tokens alias fixed stops like `…/600`).
- A file that **consumes** the design system as a linked library cannot have its variables written.
  That is the `none` structure, and the UI says so rather than failing silently.
- Confirm before impactful or different implementations.

---

## 8. Current status

### Done
Colour engine (AA-anchored OKLCH ramps, templates, Suggest, picker, explainer, swatch copy),
multilingual typography with structure detection and the Latin/Indic card UI, per-script font
filtering with the Noto Sans exception and dropdown search, weight-coverage warnings, unified
review dialog with per-language change rows, guided Tour, self-contained UI (hosting removed),
back-compat shims for hosted-build clients.

### Pending
- **Push 2.0 to this repo**, then submit the new version to Figma Community.
- **Confirm "pick from selection" is an acceptable eyedropper replacement** with the team (§4). If a
  screen-wide eyedropper is required, hosting returns, and it must not be a personal account.
- Community assets (icon 128×128, cover 1920×960, gallery 1920×960) and listing copy — brief and
  draft copy are in `CONVERSATION_CONTEXT.md`.
- Optional cleanup: delete the dead `ApplySummary` / `ApplyTypoSummary` functions (§2).

---

## 9. External resources & IDs

| Thing | Value |
|---|---|
| Plugin manifest `id` | `1650105486933800714` |
| Plugin name | `UX4G Theme Craft 2.0` |
| Source repo | `github.com/ux4g-negd/ux4g-themecraft` (this one) |
| `ux4g-themecraft-2` | a **separate blank starter kit** for building an independent copy. Its manifest id is a placeholder and its source lives in `app/`. Not a newer version of this repo. Do not push here to there. |
| UX4G design system file (READ-ONLY) | key `C3Kecl9nh78LLblDUn28P6` — "UX4G Design System 3.0" |

---

## 10. How to continue (common tasks)

- **Change UI, copy or styles** → edit `src/`, `npm run build:plugin`, check in the dev preview, commit
  `src/` **and** `dist/`, reimport in Figma.
- **Change ramp maths or defaults** → `lib/ramp.ts` / `lib/templates.ts`. Keep
  `DEFAULTS.x == DEFAULT_RAMPS.x['500']` and 600 = AA.
- **Change what gets written to the file** → `src/plugin/code.ts`, then rebuild and reimport.
- **Add a language** → nothing to do in code if it is a mode in the `Language` collection. Add it to
  `LATIN_LANGUAGES` only if it is Latin-script; otherwise it is treated as Indic automatically. Add a
  script token and specimen glyphs in `LanguageTypography.tsx` so its font filter and specimen work.
- **Verify type scale or tokens against the live file** → open the UX4G Design System 3.0 file and
  cross-reference the text styles and variable values.
- **Always verify visual changes** in the running preview before declaring done.
