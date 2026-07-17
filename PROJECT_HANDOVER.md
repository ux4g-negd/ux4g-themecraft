# UX4G Theme Craft 2.0 — Project Handover

_Last updated: 2026-06-30. This is the canonical "how to work on this project" doc. For the full
narrative of decisions and why things are the way they are, see `CONVERSATION_CONTEXT.md`._
_(An older `HANDOFF.md` from 2026-06-12 exists but predates most of the current work — treat this file as authoritative.)_

---

## 1. What this is

**UX4G Theme Craft 2.0** is a **Figma plugin** that re-themes the **UX4G 3.0 design system**
(India's official government design system — NeGD / MeitY) to a team's own brand colours and fonts,
writing the changes straight into the file's Figma **variables** and **text styles**. No manual
variable editing.

- **Colours:** pick Primary / Secondary / Tertiary brand colours → the plugin generates full 11-stop
  ramps (50–950) in OKLCH (perceptually even), with the **600 stop guaranteed WCAG-AA on white**.
  Includes DBIM + UX4G starter templates and a "Suggest" feature for coordinated accent pairs.
- **Typography:** choose a UI (default) font and a Display font from the fonts in the file; the plugin
  maps weights and updates the Font Family / Font Weight variables + Display type styles.
- **Apply:** one click writes everything to the file's variables, after a before→after review.

The plugin window is **420×680**. It is built from a **React + Vite + TypeScript** app in
`theme-craft-demo/`.

---

## 2. Repo layout / where things live

```
UX4G Figma Plugin/                  <- PROJECT ROOT (read-only dir, see §8)
├── manifest.json                   <- Figma plugin manifest (points at dist/)
├── dist/                           <- BUILD OUTPUT (committed to plugin import)
│   ├── code.js                     <- sandbox bundle (built from src/plugin/code.ts)
│   └── ui.html                     <- tiny STUB that redirects to the hosted UI (see §4)
├── public assets are in theme-craft-demo/public/ (plugin-cover, plugin-icon, ux4g-logo)
├── README.md, HANDOFF.md (old), PROJECT_HANDOVER.md (this), CONVERSATION_CONTEXT.md
├── UX4G_Plugin_Specification_v1.1.{md,docx}, UX4G Logo.png
└── theme-craft-demo/               <- THE ACTUAL APP (writable)
    ├── vite.config.ts              <- build; emits gh-pages/index.html + dist/ui.html stub
    ├── package.json                <- scripts: build:plugin
    ├── gh-pages/index.html         <- FULL inlined app → upload to GitHub Pages (the hosted UI)
    ├── public/                     <- plugin store assets (cover/icon/logo)
    └── src/
        ├── App.tsx                 <- root component: state, tour, apply orchestration, msg routing
        ├── main.tsx                <- entry
        ├── styles.css              <- all styles
        ├── plugin/code.ts          <- Figma sandbox code (readState, applyColors, applyTypography)
        ├── lib/
        │   ├── ramp.ts             <- generateRamp (OKLCH, AA-anchored 600), harmony engine, rampFromDbimSteps
        │   ├── templates.ts        <- DEFAULTS, DEFAULT_RAMPS, DBIM[], CURATED templates
        │   ├── fonts.ts            <- font catalogue + SCALE_ROWS (the type scale)
        │   ├── wcag.ts             <- contrastRatio
        │   └── bridge.ts           <- postToPlugin / onPluginMessage (UI↔sandbox)
        └── components/
            ├── ColorsTab.tsx       <- Colours tab + PaletteSection + ramp UI + template browser
            ├── TypographyTab.tsx   <- Typography tab + FontBlock + weight mapping + type preview
            ├── ColorPicker.tsx     <- Hex/RGB/HSL picker + eyedropper
            ├── Tour.tsx            <- guided onboarding tour (spotlight + coach card)
            ├── ApplySummary.tsx    <- unified before→after review dialog
            ├── Previews.tsx        <- semantic / component / TYPE-SCALE preview content
            ├── UX4G.tsx            <- mock UX4G components for the component preview
            ├── Button.tsx, Icon.tsx, Tooltip.tsx
```

---

## 3. Build

From **`theme-craft-demo/`**:

```bash
# dist/ is often read-only → make it writable first
chmod -R u+w ../dist 2>/dev/null
npm run build:plugin
```

`build:plugin` = `vite build --mode plugin && esbuild src/plugin/code.ts …`. It produces:
- `../dist/code.js`  — the sandbox bundle (esbuild)
- `../dist/ui.html`  — the redirect **stub** (emitted by vite.config closeBundle)
- `gh-pages/index.html` — the **full inlined app** to upload to GitHub Pages

Dev server (for live preview / verification): `npm run dev` (Vite, port 5173).

---

## 4. Architecture: the **hosted-UI** trick (important!)

The plugin's in-window **eyedropper** uses the browser `EyeDropper` API, which requires a **secure
context**. A normal Figma plugin iframe is a non-secure null origin, so EyeDropper is unavailable.

**Solution:** the whole UI is served from **HTTPS (GitHub Pages)**. The local `dist/ui.html` is a tiny
stub that `location.replace`s to the hosted URL; once navigated there, the frame is a secure context
and EyeDropper works. The stub also shows a graceful "couldn't connect / needs internet" message if
the host is unreachable (Figma review requires offline notification).

- **Hosted URL:** _(GitHub Pages — update URL after org transfer)_
- **GitHub Pages repo:** `ux4g-themecraft-2.0`. _The project root is NOT a
  git repo — the Pages repo is separate._
- The stub appends `?v=<Date.now()>` at runtime so every open fetches fresh (busts the ~10-min Pages
  cache) — no reimport needed after a UI redeploy.

### Two deploy channels (memorize this)
| Change type | Channel | Action |
|---|---|---|
| **UI** (anything in `src/` except `plugin/code.ts`) | **A** | Upload `theme-craft-demo/gh-pages/index.html` to the `ux4g-themecraft-2.0` repo root as `index.html`. Reopen plugin. No reimport. |
| **Sandbox / manifest** (`src/plugin/code.ts`, `manifest.json`) | **B** | In Figma: Plugins → Development → Import plugin from manifest → pick root `manifest.json`. Fully close & reopen the plugin. |

Most day-to-day changes are **UI-only → Channel A**. `code.js`/manifest changes are rare → Channel B.

---

## 5. Key technical facts & decisions (the "why")

- **OKLCH ramps, AA-anchored 600.** `generateRamp(hex)` in `ramp.ts` builds an 11-stop ramp via OKLCH
  (culori) and **anchors the 600 stop to the lightest lightness that passes WCAG-AA (4.6 target) on
  white**, remapping a fixed easing curve (50 & 950 fixed) so it stays smooth + monotonic. So **600 is
  the consistent "AA-on-white" stop for all three palettes** (used for brand text/buttons).
- **`loadedRamps`:** on open, `code.ts readState()` reads the file's actual 11 stops per palette; the
  UI uses those **verbatim** for any palette the user hasn't changed (so it never regenerates/alters the
  official UX4G defaults). `DEFAULT_RAMPS` in `templates.ts` is the hardcoded fallback (read from the
  file) for the demo / default seeds.
- **`DEFAULTS`** (templates.ts): `primary #6A4EFF`, `secondary #C47D00`, `tertiary #A66ACC`.
  - Secondary's "main" is its **500 = `#C47D00`** (the AA-gradual ramp from `generateRamp('#FFA827')`);
    the legacy `#FFA827` now lives higher up as a lighter tint. `DEFAULTS.secondary` MUST equal
    `DEFAULT_RAMPS.secondary['500']` so "is this at default?" works and Reset behaves.
- **Reset button** is hidden entirely when a palette is already at default (the "UX4G Default" chip
  conveys that state). Label is **"Reset to UX4G default"**.
- **Type scale** (`fonts.ts SCALE_ROWS`) mirrors the **official UX4G 3.0 text styles** verbatim:
  - Display: L 60/80, M 52/72, S 40/52, XS 36/44 (SemiBold default)
  - Heading: XXL 40/44, XL 32/36, L 28/32, M 24/28, S 20/24, XS 16/20, XXS 14/16 (SemiBold)
  - Title: L 24/28, M 20/24, S 16/20 (SemiBold)
  - Body: L 18/24, M 16/24, S 14/20, XS 12/16 (Regular)
  - Label: XL 16/20, L 14/18, M 12/16, S 11/14 (Medium)
  - Source of truth = the official UX4G 3.0 text styles in the live Figma file.
- **Copy conventions:** British spelling **"colour"** everywhere; **no em dashes** in user-facing text
  (use period/colon/comma/`·`). Code comments may still contain them.
- **Onboarding** is a **guided spotlight Tour** (`Tour.tsx`), 10 steps, replacing the old static
  welcome screen. First-run auto-show (localStorage key `ux4g_tc_welcome_seen`), replayable via the
  topbar `?` button. The Primary step "breathes" a glow on the swatch edit icon (keeps `translateX(-50%)`
  in the keyframe so it scales in place).
- **Bottom sheets** (Type Scale / Components preview) have a **backdrop** (click-to-close) and extend to
  the plugin bottom (`bottom:0`).
- **Colour picker** (`ColorPicker.tsx`): Hex tab default; Hex/RGB/HSL all work and cross-sync; alpha %
  field; live preview committed on Apply. No "Null" tab.

---

## 6. Constraints / rules (do not break)

- **NEVER write to the UX4G Design System file.** File: **"UX4G Design System 3.0"**, key
  `C3Kecl9nh78LLblDUn28P6`. The plugin only **reads** it. When using the figma-console bridge for
  reads, do not modify it.
- The plugin should only ever change ramp **values** in a *duplicated* copy of the design system, never
  the token→stop mappings (semantic tokens alias fixed stops like `…/600`).
- Confirm before impactful / different implementations (the user prefers a heads-up).

---

## 7. Current status

### Done (in the codebase, built)
Eyedropper (hosted-UI), DBIM/UX4G template buttons + browser, accent ungroup + dividers, animated
Suggest button + on-manual-change coachmark, unified "Review & apply" dialog, AA-anchored ramps,
gradual AA Secondary default, colour picker fixes, British "colour" + no em dashes, semantic AA
consistency (600), guided Tour, type-scale corrected to UX4G spec, bottom-sheet backdrop + full-height,
reset-hidden-at-default + relabel, **Figma review-compliance pass** (removed unused `currentuser`
permission; accurate `networkAccess.reasoning`; offline stub; removed non-working "Reset…" menu
commands), and a native Figma **mock-up of both tabs** built in the user's "Untitled" file.

### Pending (user actions, not code)
- **Deploy:** upload latest `gh-pages/index.html` (Channel A) **and** reimport manifest/`code.js`
  (Channel B) so the published build matches the source.
- **Publish to Figma Community:** user is in the publish flow. Plugin will be **Version 6** (counter
  includes private dev versions; can't be reset; not prominently shown publicly). Steps: tick
  **"Submit a new version"**, paste the launch note into **Release notes** (step 4), and the friendly
  description into **"Describe your resource"** (step 1), then **Publish**. A new version goes through
  Figma review.
- **Community assets:** thumbnail/cover/gallery — brief delivered (see CONVERSATION_CONTEXT §"asset
  brief"). Specs: icon 128×128, cover 1920×960 (2:1), gallery images 1920×960.
- **Listing copy** (friendly description + launch note) — delivered; see CONVERSATION_CONTEXT.
- **Authorization** to publish under the "UX4G" name (government association) — user's responsibility.

### Known caveats
- Native mock-up's Display-font cells render in Noto Sans (Noto Sans Display not installed in that file);
  mock-up icons are text glyphs (no Material Symbols font on the bridge).
- Plugin requires network to load its UI (hosted) — by design; offline shows a message.

---

## 8. Environment gotchas

- **Project root is read-only** (`dr-xr-xr-x`, mode 0555). To create/delete files at root:
  `chmod u+w "<root>"` → do the op → `chmod u-w "<root>"` to restore. `theme-craft-demo/` is writable.
- **`dist/` is often read-only** before a build: `chmod -R u+w ../dist` first.
- Platform: macOS (darwin), zsh.

---

## 9. External resources & IDs

| Thing | Value |
|---|---|
| Plugin manifest `id` | `1650105486933800714` |
| Plugin name | `UX4G Theme Craft` (product label "Theme Craft 2.0") |
| Hosted UI | _(GitHub Pages — update URL after org transfer)_ |
| GitHub Pages repo | `ux4g-themecraft-2.0` |
| UX4G design system file (READ-ONLY) | key `C3Kecl9nh78LLblDUn28P6` — "UX4G Design System 3.0" |
| Native UI mock-up file | "Untitled", key `OsZCdY7UxuQCd3N6AlfEVo` (frames `4:2` Colours, `4:181` Typography) |

---

## 10. How to continue (common tasks)

- **Change UI / copy / styles** → edit `src/`, `npm run build:plugin`, verify in dev preview, then
  Channel A (upload gh-pages, reopen).
- **Change ramp math / defaults** → `lib/ramp.ts` / `lib/templates.ts`. Keep `DEFAULTS.x ==
  DEFAULT_RAMPS.x['500']` and 600 = AA.
- **Change what gets written to the file** → `src/plugin/code.ts` (then Channel B reimport).
- **Verify type scale / tokens against the live file** → open the UX4G Design System 3.0 file in Figma
  and cross-reference the text styles and variable values.
- **Always verify visual changes** in the running dev preview (screenshot/snapshot) before declaring done.
