# UX4G Theme Craft 2.0 — Conversation / Decision Context

_A narrative record of what was built and **why**, so any agent can reconstruct full context.
Pairs with `PROJECT_HANDOVER.md` (the practical "how to work on it" guide). Dated 2026-06-30._

This captures the work across the development sessions, grouped by theme. Where a decision had a
trade-off, the chosen option and reasoning are noted.

---

## 0. The product in one paragraph
A Figma plugin that lets a team take India's **UX4G 3.0** government design system and re-skin it to
their own brand — colours and typography — writing the result into the file's Figma variables and text
styles. It generates accessible (WCAG-AA) colour ramps automatically and applies everything in one
reviewed step. Built as a React/Vite/TS app (`theme-craft-demo/`) compiled to `dist/` for Figma.

---

## 1. The eyedropper & the hosted-UI architecture (foundational)
- The user wanted a true **in-plugin screen eyedropper** (like Sonnat Theme Builder) and explicitly
  rejected "open a browser window" workarounds: _"I dont want to be taken out from the plugin."_
- Root cause: the Web `EyeDropper` API needs a **secure context**; a Figma plugin iframe is a non-secure
  null origin, so `window.EyeDropper` is `undefined`.
- **Decision:** serve the **entire UI from HTTPS (GitHub Pages)**. The local `dist/ui.html` is a stub
  that `location.replace`s to the hosted URL; the navigated frame becomes a secure context →
  EyeDropper works in-plugin. Runtime `?v=Date.now()` busts the Pages cache.
- This created the **two-channel deploy model** (UI via gh-pages upload; sandbox/manifest via reimport).
- Cross-origin fix: UI→sandbox messages must include `pluginId: '*'` (bridge.ts) or Figma drops them.
- Build emits `gh-pages/index.html` (full app) + `dist/ui.html` (stub) via `vite.config.ts` closeBundle.
- The repo was renamed `ux4g-eyedropper` → **`ux4g-themecraft-2.0`**; hosted URL updated accordingly.

## 2. Colour system & accessibility (the core engineering)
- **OKLCH ramps** via culori; `generateRamp(hex)` produces 11 stops (50–950), perceptually even.
- **AA anchoring:** earlier the 600 stop came out too dark/"brown" (e.g. `#814800`). Rewrote
  `generateRamp` to anchor 600 to the **lightest L that passes WCAG-AA on white** (target 4.6 for
  buffer), remapping the easing curve with 50/950 fixed → smooth, monotonic, minimally darkened, brand-
  faithful. So **600 = the AA-on-white stop** for any picked colour.
- **Semantic consistency:** the user noted UX4G provides `Text/Brand/Secondary` & `…/Tertiary` tokens
  that alias `…/600`; if 600 isn't AA, brand text on white fails AA. **Decision:** make **600 the
  consistent AA stop across Primary/Secondary/Tertiary**.
- **Default Secondary ramp fix:** the official secondary (`#FFA827`) failed AA at 600. Regenerated the
  default Secondary ramp as the **gradual** `generateRamp('#FFA827')` output (after the user confirmed
  _"It is not necessary to keep FFA827 at 500"_). Result: **500 = `#C47D00`**, **600 = `#A46800`** (AA),
  gradual (no 500→600 cliff). The user **manually updated the live UX4G file** with these 11 stops (+
  alpha twins) and re-pointed `Icon/Brand/Secondary/Default` to 600. Verified via the read-only bridge.
- **Don't alter defaults:** `code.ts readState()` reads the file's **actual** 11-stop ramps on open
  (`loadedRamps`); the UI uses them verbatim for unchanged palettes, so the plugin never regenerates the
  official defaults. `DEFAULT_RAMPS` is the hardcoded fallback.
- **`DEFAULTS.secondary` bug:** it was still the legacy seed `#FFA827`, but the file's 500 is now
  `#C47D00` → "is at default?" was false → Reset showed active and produced a mismatched seed+ramp.
  **Fix:** `DEFAULTS.secondary = '#C47D00'` (must equal `DEFAULT_RAMPS.secondary['500']`).
- **Light-colour question:** the user asked why a light pick (e.g. `#F6A115`, 2.1:1, fails AA) gets a
  dark 600. Explained: it's the minimal darkening for AA; the smooth ramp puts the usable stops below a
  light seed. Offered three placement modes; user chose **"keep current (smooth, AA-safe)"** — no change.
- **Accent harmony engine** (`ramp.ts`): Suggest derives coordinated Secondary+Tertiary from colour-wheel
  harmony (OKLCH), with mood presets. DBIM templates expand 5 official swatches into an 11-stop ramp
  (`rampFromDbimSteps`).

## 3. UI / UX work
- **Templates:** replaced "Explore templates" with two buttons — **DBIM templates** / **UX4G templates**
  (tabs inside the modal removed as redundant). DBIM palettes match the official 6-palette source; a
  selected DBIM palette embeds its 5 swatches into the 11-stop ramp by nearest lightness.
- **Accent colours:** ungrouped (removed gradient box/border/bg); divider after Primary; inset-then-full
  divider between Secondary/Tertiary.
- **Suggest button:** animated moving-gradient border; coachmark fires the moment Primary is changed
  manually.
- **Unified apply dialog** (`ApplySummary.tsx`): one dialog showing Colours + Typography with
  before→after (single swatch, not all 11 stops), "No change in X" placeholders; Apply writes both.
  Button label "Review & apply changes". Footer shows the **number of changes**.
- **Colour picker:** Hex tab active by default; Hex field syncs on pick/eyedropper; removed the "Null"
  tab. **Verified live** that Hex/RGB/HSL all work and cross-sync.
- **Onboarding — guided Tour** (replaced a static welcome screen, per user request "tour pointing on the
  UI itself"): `Tour.tsx` spotlights real elements (via `data-tour` attributes), switches tabs as
  needed, 10 steps. Step order refined per user feedback:
  1. Intro (plugin purpose — _"Customise UX4G design system's colours and type styles…"_, no "tour"/"your")
  2. Tabs (Colours/Typography, bolded) · 3. Templates ("UX4G colour palette") · 4. Primary (edit-icon
  **breathing glow**; AA badge) · 5. **Accent (before Suggest)** — explains components use Primary only,
  add Secondary/Tertiary · 6. Suggest · 7. Default & Display fonts (tab switches silently, no explicit
  "Now Typography" step) · 8. Change fonts & weights (opens the editor via `forceReveal`) · 9. Review &
  apply (after typography) · 10. Replay (help button). First-run via localStorage; `?` reopens. Progress
  dots removed. Edit-icon animation keeps `translateX(-50%)` in the keyframe so it scales in place.
- **Bottom sheets** (Type Scale / Components preview): added a **backdrop** (scrim, click-to-close) and
  made the sheet extend to `bottom:0` (was stopping 52px short, leaving a dimmed footer strip).
- **Reset button:** relabeled "Reset" → **"Reset to UX4G default"** on both tabs; then **hidden entirely
  when the palette is already at default** (the chip already says "UX4G Default"). Typography already
  only showed reset when changed.
- **Copy:** standardized on British **"colour"**; removed **all em dashes** from user-facing strings
  (tour, tooltips, toasts, errors, captions, preview labels, suggest reasons, sandbox error).

## 4. Typography
- `applyTypography` (code.ts) sets Font Family/Primary, Font Weights, and re-points the Display type-style
  Font Family aliases; creates/removes `Font Family/Display` as needed. `withFontLoadRetry` wraps writes
  and loads any "unloaded font" named in an error, then retries (colour writes re-render bound text).
- **Type scale corrected** to the **official UX4G 3.0 text styles** (it was an old approximation —
  Display was a whole step too small; `Heading/H1–H3` and sizes like 22/26, 18/22, 13/18 didn't exist).
  Now `SCALE_ROWS` mirrors the official UX4G 3.0 text styles exactly (Display 60/52/40/36; Heading
  XXL→XXS 40→14; Title 24/20/16; Body 18/16/14/12; Label 16/14/12/11), Default weights shown.

## 5. Figma Community review-compliance pass
Audited against Figma's plugin review guidelines. Fixes made:
- Removed the **unused `currentuser` permission** from manifest (least privilege).
- Rewrote `networkAccess.reasoning` to **accurately** state the whole UI is hosted for the secure-context
  eyedropper, and that **no file/personal data is transmitted** (was mischaracterized as a "small helper
  page").
- Added a **graceful offline message** to the UI stub (Figma requires notifying when offline).
- Removed the two **non-working "Reset palettes/typography to UX4G defaults" menu commands** (they posted
  an unhandled `menu` message before the UI was ready — dead feature). Removed the dead `figma.command`
  handling in `code.ts`. The menu block was dropped entirely (single-command plugin opens on click).
- **Biggest residual risk (by design):** the entire UI loads from a remote, mutable URL — reviewers
  scrutinize remote code. It's permitted with the accurate networkAccess declaration; the eyedropper is
  why. Leave it; rely on honest disclosure.
- Latent bug fixed along the way: apply-timeout handler referenced a non-existent `pendingBaseline` →
  changed to `pendingApply.current = {}`.

## 6. Native Figma mock-up of the plugin UI
Built **both tabs as 420×680 frames** in the user's "Untitled" file (`OsZCdY7UxuQCd3N6AlfEVo`) via the
read-only-capable `figma_execute` bridge — for use in Community thumbnail/banner/gallery assets.
- Colours frame `4:2`, Typography frame `4:181`; title + captions on the page.
- Auto-layout gotchas solved: horizontal frames need `primaryAxisSizingMode='FIXED'` + `layoutAlign=
  'STRETCH'` to fill width (a `fillW` helper); tabs pinned to explicit equal widths (grow lost to
  resize). Sections mishandle child coords (setting `.x` after append is section-relative) → dropped the
  section, used loose frames + title text.
- Caveats: Display cells fall back to Noto Sans (Noto Sans Display not installed); icons are text glyphs.

## 7. Project hygiene
- Deleted the orphan `CollapsibleSection.tsx` (imported but never rendered) + its dead import; deleted
  `.DS_Store` junk; deleted 26 unreferenced root scratch PNGs + a duplicate `public/background.png`
  (kept docs, `UX4G Logo.png`, and the real plugin-store assets). Project root had to be `chmod u+w`'d to
  delete, then restored to read-only.

## 8. Community publishing (where it stands)
- The user is in Figma's **Publish plugin** flow. To release: tick **"Submit a new version"**, add
  **Release notes** (step 4), ensure the friendly **description** is in "Describe your resource" (step 1),
  then Publish. New versions go through Figma review.
- **Version 6** — the counter includes ~5 private dev versions; it **can't be reset** and isn't shown
  prominently to the public (only in version history). Recommended: just publish as v6 with an "initial
  public release" note. (A clean "v1" would require registering a brand-new plugin/ID — low-risk since
  nothing is public, but unnecessary.)

### Listing copy delivered
- **Tagline:** _"Rebrand the UX4G design system to your colours and fonts — accessible by default,
  applied in one click."_ (Note: the user prefers no em dashes in the product UI, but the listing tagline
  used one; adjust to a comma/period if desired.)
- **Friendly description** (for "Describe your resource"): a plain-English version explaining Colours
  (pick brand colours → smooth, accessibility-checked shade sets, written to variables; templates +
  accent suggestions), Typography (main + display font, weights mapped, all text updates at once), Apply
  (one click, before→after, nothing changes until confirm), and How to use (duplicate UX4G → run plugin →
  customise → Apply).
- **Asset brief** for the designer: emphasise **"AA by default"**; brand colours `#6A4EFF` / `#4A2BC2`
  (+ tints), secondary `#C47D00`, tertiary `#A66ACC`; **Noto Sans**; the 11-stop ramp + "AA" badge is the
  signature visual; clean/government-trustworthy tone, no neon/stock gradients. Asset specs: icon
  128×128, cover **1920×960** (2:1), gallery 1920×960. The native mock-up frames are ready to drop in.

---

## 9. Open threads for the next agent
1. **Ship the pending deploys** (Channel A gh-pages upload + Channel B reimport) so the published build
   matches source — do this **before** publishing the new Figma version.
2. **Finish Community publish** (version 6, release notes + description).
3. **Community assets** still need to be produced from the brief + mock-up frames.
4. Optional: tidy the tagline's em dash; install Noto Sans Display in the mock-up file for an exact
   Display render; swap mock-up glyphs for real vector icons.
5. If the live UX4G file's text styles ever change, re-verify `SCALE_ROWS` against them via the bridge.

## 10. User preferences observed
- Wants confirmation before impactful/different changes.
- British "colour" spelling; no em dashes in product UI.
- Verify visual changes in the running preview (don't claim done without proof).
- Values accessibility and fidelity to the official UX4G spec highly.
