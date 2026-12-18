# UX4G Theme Craft — Conversation / Decision Context

_A narrative record of what was built and **why**, so anyone picking this up can reconstruct full
context. Pairs with `PROJECT_HANDOVER.md` (the practical "how to work on it" guide)._
_Sections 1–8 cover the earlier hosted build (dated 2026-06-30). Sections 9–11 cover the 2.0 work (dated 2026-12-15)._

Where a decision had a trade-off, the chosen option and reasoning are noted. **Section 1 describes an
architecture that 2.0 removed** — it is kept because the reasoning still matters, but read §9 first.

---

## 0. The product in one paragraph
A Figma plugin that lets a team take India's **UX4G 3.0** government design system and re-skin it to
their own brand — colours and typography — writing the result into the file's Figma variables and text
styles. It generates accessible (WCAG-AA) colour ramps automatically and applies everything in one
reviewed step. Built as a React/Vite/TS app (`theme-craft-demo/`) compiled to `dist/` for Figma.

---

## 1. The eyedropper & the hosted-UI architecture — SUPERSEDED IN 2.0, see §9
- The user wanted a true **in-plugin screen eyedropper** and explicitly rejected "open a browser
  window" workarounds: _"I dont want to be taken out from the plugin."_
- Root cause: the Web `EyeDropper` API needs a **secure context**; a Figma plugin iframe is a
  non-secure null origin, so `window.EyeDropper` is `undefined`.
- **Hosted-build decision:** serve the **entire UI from HTTPS (GitHub Pages)**. The local `dist/ui.html` was a
  stub that `location.replace`d to the hosted URL; the navigated frame became a secure context, so
  EyeDropper worked in-plugin. Runtime `?v=Date.now()` busted the Pages cache.
- This created the **two-channel deploy model** (UI via gh-pages upload; sandbox/manifest via reimport).
- Cross-origin fix: UI→sandbox messages must include `pluginId: '*'` (bridge.ts) or Figma drops them.
- The Pages repo was `ux4g-themecraft-2.0`, on a personal GitHub account.
- **2.0 removed all of this.** See §9.

## 2. Colour system & accessibility (the core engineering)
- **OKLCH ramps**; `generateRamp(hex)` produces 11 stops (50–950), perceptually even.
- **AA anchoring:** earlier the 600 stop came out too dark/"brown" (e.g. `#814800`). Rewrote
  `generateRamp` to anchor 600 to the **lightest L that passes WCAG-AA on white** (target 4.6 for
  buffer), remapping the easing curve with 50/950 fixed → smooth, monotonic, minimally darkened,
  brand-faithful. So **600 = the AA-on-white stop** for any picked colour.
- **Semantic consistency:** UX4G provides `Text/Brand/Secondary` and `…/Tertiary` tokens that alias
  `…/600`; if 600 isn't AA, brand text on white fails AA. **Decision:** make **600 the consistent AA
  stop across Primary/Secondary/Tertiary**.
- **Default Secondary ramp fix:** the official secondary (`#FFA827`) failed AA at 600. Regenerated the
  default Secondary ramp as the **gradual** `generateRamp('#FFA827')` output (after the user confirmed
  _"It is not necessary to keep FFA827 at 500"_). Result: **500 = `#C47D00`**, **600 = `#A46800`** (AA),
  gradual (no 500→600 cliff). The user **manually updated the live UX4G file** with these 11 stops
  (plus alpha twins) and re-pointed `Icon/Brand/Secondary/Default` to 600.
- **Don't alter defaults:** `readState()` reads the file's **actual** 11-stop ramps on open
  (`loadedRamps`); the UI uses them verbatim for unchanged palettes, so the plugin never regenerates the
  official defaults. `DEFAULT_RAMPS` is the hardcoded fallback.
- **`DEFAULTS.secondary` bug:** it was still the legacy seed `#FFA827`, but the file's 500 is now
  `#C47D00` → "is at default?" was false → Reset showed active and produced a mismatched seed+ramp.
  **Fix:** `DEFAULTS.secondary = '#C47D00'` (must equal `DEFAULT_RAMPS.secondary['500']`).
- **Light-colour question:** asked why a light pick (e.g. `#F6A115`, 2.1:1, fails AA) gets a dark 600.
  It is the minimal darkening for AA; the smooth ramp puts the usable stops below a light seed. Three
  placement modes were offered; the user chose **"keep current (smooth, AA-safe)"**.
- **Accent harmony engine** (`ramp.ts`): Suggest derives coordinated Secondary+Tertiary from colour-wheel
  harmony (OKLCH), with mood presets. DBIM templates expand 5 official swatches into an 11-stop ramp
  (`rampFromDbimSteps`).

## 3. UI / UX work (hosted build)
- **Templates:** two buttons — **DBIM templates** / **UX4G templates**. A selected DBIM palette embeds
  its 5 swatches into the 11-stop ramp by nearest lightness.
- **Accent colours:** ungrouped; divider after Primary; inset-then-full divider between
  Secondary/Tertiary.
- **Suggest button:** animated moving-gradient border; coachmark fires the moment Primary is changed
  manually.
- **Unified apply dialog** (`ApplySummary.tsx`): one dialog showing Colours + Typography with
  before→after, "No change in X" placeholders. Button label "Review & apply changes". Footer shows the
  number of changes.
- **Colour picker:** Hex tab active by default; Hex/RGB/HSL cross-sync; removed the "Null" tab.
- **Onboarding — guided Tour** (replaced a static welcome screen, per the user's request for a "tour
  pointing on the UI itself"): `Tour.tsx` spotlights real elements via `data-tour` attributes, switches
  tabs as needed, 10 steps. Progress dots removed.
- **Bottom sheets** (Type Scale / Components preview): backdrop scrim, click-to-close, extending to
  `bottom:0`.
- **Reset button:** relabeled to **"Reset to UX4G default"**, then hidden entirely when already at
  default.
- **Copy:** standardised on British **"colour"**; removed **all em dashes** from user-facing strings.

## 4. Typography (hosted build)
- `applyTypography` set Font Family/Primary, Font Weights, and re-pointed the Display type-style Font
  Family aliases. `withFontLoadRetry` wraps writes: it catches Figma's "unloaded font" error, loads the
  family named in the message, and retries.
- **Type scale corrected** to the **official UX4G 3.0 text styles** (the old approximation had Display
  a whole step too small and invented sizes like 22/26 and 13/18).

## 5. Figma Community review-compliance pass (hosted build)
- Removed the **unused `currentuser` permission** (least privilege).
- Rewrote `networkAccess.reasoning` to accurately state the UI was hosted and that no file or personal
  data is transmitted.
- Added a **graceful offline message** to the UI stub (Figma requires notifying when offline).
- Removed two **non-working "Reset to UX4G defaults" menu commands** and the dead `figma.command`
  handling.
- **Residual risk noted at the time:** the entire UI loaded from a remote, mutable URL, which reviewers
  scrutinise. 2.0 eliminated this (§9).

## 6. Native Figma mock-up of the plugin UI (hosted build)
Both tabs built as 420×680 frames in the "Untitled" file (`OsZCdY7UxuQCd3N6AlfEVo`) for Community
assets. Colours frame `4:2`, Typography frame `4:181`. Caveats: Display cells fell back to Noto Sans
(Noto Sans Display not installed); icons were text glyphs.

## 7. Project hygiene (hosted build)
Deleted the orphan `CollapsibleSection.tsx`, `.DS_Store` junk, 26 unreferenced root scratch PNGs and a
duplicate `public/background.png`.

## 8. Community publishing (where the hosted build stood)
- The listing is on **Version 6** — the counter includes about five private dev versions, cannot be
  reset, and is not shown prominently to the public.
- **Listing copy delivered.** Tagline: _"Rebrand the UX4G design system to your colours and fonts,
  accessible by default, applied in one click."_ Friendly description covers Colours, Typography,
  Apply, and How to use.
- **Asset brief:** emphasise **"AA by default"**; brand `#6A4EFF` / `#4A2BC2` (+ tints), secondary
  `#C47D00`, tertiary `#A66ACC`; **Noto Sans**; the 11-stop ramp with the "AA" badge is the signature
  visual; clean, government-trustworthy tone, no neon or stock gradients. Specs: icon 128×128, cover
  1920×960 (2:1), gallery 1920×960.

---

# 2.0 — multilingual typography and dropping the hosted UI

## 9. Why the hosted UI was removed
The hosted build's architecture (§1) served the whole plugin screen from GitHub Pages so the eyedropper could
work. Three problems with that, which 2.0 resolved by bundling the UI into `dist/ui.html`:

1. **The host was a personal GitHub account.** Every user of a government design system's plugin
   fetched its screen from an individual's Pages site on every open, and the manifest allowlisted that
   domain. That is not a dependency a NeGD/MeitY tool should carry.
2. **It made every release a two-step dance.** UI and sandbox shipped through different channels, and
   they had to land in the right order: a new UI talking to an old sandbox was broken, because the old
   sandbox never sent the `structure` and `languages` the new UI needs.
3. **Remote code is what Figma reviewers scrutinise most**, and §5 had already flagged it as the
   biggest residual risk in the listing.

**The cost, accepted knowingly:** `window.EyeDropper` is undefined in a bundled plugin frame, so the
eyedropper button no longer renders. `ColorPicker.tsx` guards on the API's presence, so it degrades
quietly rather than erroring. Hex / RGB / HSL entry is unaffected. (Later replaced in-plugin by a
"pick from selection" button that samples the selected layer's fill; see PROJECT_HANDOVER §4.)
Bringing the screen eyedropper back means
bringing hosting back, and it should then be on an org-owned domain.

**Deliberate back-compat.** Because a sandbox update can reach a file before a user's cached UI does,
`code.ts` keeps two allowances for hosted-build clients: `applyTypography` accepts the old unwrapped
`{ ui, display }` payload, and `readState` still emits `fonts.uiFamily` / `fonts.displayFamily`.

## 10. Multilingual typography
The UX4G design system gained a **`Language`** variable collection, one mode per language, and the
type styles now alias into it rather than into `Base`. That split the world in two: files on the new
structure, and files still on the old `Base` one.

- **Detect, don't assume.** `detectStructure()` inspects the file first and returns `multilingual`,
  `legacy` or `none`. The Typography tab renders a different body for each, so one build serves both
  generations of file. `none` usually means the design system is attached as a **linked library**,
  whose variables a consuming file cannot write — the UI explains that instead of failing.
- **Latin / Indic, not twelve tabs.** A two-segment toggle, Latin selected first. `LATIN_LANGUAGES` is
  just `['English']`; everything else in the collection is Indic. One card per language, each with its
  own source → target font mapping and its four weight rows, which stay hidden until a target font is
  chosen.
- **Fonts are recommended, never forced.** Earlier builds hardcoded Noto Sans. 2.0 reads the installed
  families and filters them per script, with **Noto Sans always offered as a deliberate exception**:
  script-specific families carry their own line-height metrics, which makes text sit high inside
  components even when technically centred, while Noto Sans carries the glyphs and keeps the Latin
  metrics the components are spaced for. Noto Sans does not cover Odia or Gurmukhi, which is why those
  two still need a script-specific family.
- **Figma has no glyph-coverage API** — the plugin typings expose only `interface Font { fontName }`.
  So "does this font support this script?" is answered by family-name matching plus a curated list, and
  weight coverage is computed from the installed style list. Both are heuristics, stated as such.
- **A bound font is never hidden.** If a language already uses a family that the script filter would
  exclude, it stays in the dropdown; otherwise the control would show a different family than the one
  actually applied.
- **Search in the dropdown** exists because a native `<select>` cannot be typed into — it is a custom
  combobox in a portal, so it is not clipped by the card scroll area.

## 11. How library updates actually reach consumers (measured, not assumed)
Before shipping a structural change, the propagation behaviour was tested with real publish/swap
cycles rather than predicted. The findings are recorded in full in the project notes; the load-bearing
ones:

- A consuming file holds **cached copies** of library assets, not live pointers. "Update" replaces the
  cached copy. Updates are **opt-in and per asset**, so a file can be partly updated.
- **A stale layer is invisible.** It is correctly bound, shows no dangling reference and no warning,
  and Figma's sidebar reports the *current* definition while the layer renders the old one. Do not
  trust the sidebar to confirm an update landed; spot-check rendered output.
- Deleting a library variable **ghosts** consumer bindings rather than breaking them loudly, and the
  ghost is recoverable: add matching names to the new library, re-attach the old library, swap again,
  then detach.

This is why Theme Craft detects structure instead of assuming it: plenty of real files are mid-migration.

---

## 12. Open threads
1. **Push 2.0 to `ux4g-negd/ux4g-themecraft`**, then submit the new version to Figma Community.
2. **Confirm the eyedropper trade-off** with the team (§9). If it must return, hosting returns with it,
   on an org-owned domain.
3. **Community assets** still need producing from the brief in §8, and the listing copy should mention
   multilingual support.
4. Delete the dead `ApplySummary` / `ApplyTypoSummary` functions in `ColorsTab.tsx` and
   `TypographyTab.tsx` (nothing calls them; the bundler already strips them).
5. If the live UX4G file's text styles or Language modes change, re-verify `SCALE_ROWS` and the
   language list against them.

## 13. User preferences observed
- Wants confirmation before impactful or different changes.
- British "colour" spelling; no em dashes in product UI.
- Verify visual changes in the running preview; don't claim done without proof.
- Prefers testing behaviour empirically over reasoning about it: _"before just thinking on it, it's
  better ki we can apply or and see the difference ourselves."_
- Values accessibility and fidelity to the official UX4G spec highly.
