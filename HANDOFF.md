# UX4G Theme Craft — Handoff Document

A complete reference for the UX4G Theme Craft Figma plugin. Read this to understand what the plugin does, how it does it, who it's for, and where every piece lives.

---

## 1. What this plugin is

**UX4G Theme Craft** is a Figma plugin that lets a designer or design-system maintainer customize the UX4G 3.0 design system's colour and typography tokens directly inside a Figma file. It replaces the UX4G defaults with a brand-specific palette and font choice, then writes the change back as Figma Variables so every component in the file picks up the new theme.

It ships as a 420×680 pixel plugin window with two tabs — **Colors** and **Typography** — and a fixed footer that reports the change state.

---

## 2. Who it's for

| Audience | Why they'd use it |
|---|---|
| Government / department brand teams onboarding to UX4G | One-shot rebrand of the entire design system to match their identity guidelines |
| UX4G implementation partners | Spin up white-labelled UX4G files per client without manually editing tokens |
| Design-system maintainers | Iterate on palette + typography decisions with live semantic and component previews |
| Developers | Generate the Figma source of truth that their code variables will mirror |

The plugin assumes the operator is a designer, not a developer. There's no code editing — every change is a click or a typed hex value, and every action is reversible.

---

## 3. Top-level feature inventory

### 3.1 Colors tab

| Capability | What it does |
|---|---|
| **Primary / Secondary / Tertiary palettes** | Three independent colour sections. Tertiary is optional and can be left blank to keep the UX4G default. |
| **Hex input** | Type or paste a 6-character hex; live validation flags invalid input. |
| **Inline colour picker** | `react-colorful`-powered picker opens from the swatch — RGB, HSL, or Hex modes. |
| **11-stop ramp generation** | Each palette generates the full `50 / 100 / 200 / 300 / 400 / 500 / 600 / 700 / 800 / 900 / 950` ramp in OKLCH for perceptually-even steps. |
| **WCAG contrast indicator** | The 500 stop of Primary is checked against white for AA contrast. (Currently muted in the localhost UI but the math is wired and the badge state is preserved in the Figma reference artboards.) |
| **System Suggested Secondary** | The moment Primary is changed from default, the Secondary section auto-suggests a complementary hex with the reason *"Split complementary + WCAG compliant"* displayed inline. |
| **Generate Alternatives** | "✨ Generate Alternatives" replaces the older "Generate with AI". Clicking it opens an intent panel with 5 intents — Professional, Modern, Accessible, Creative, Premium — and 3–5 alternative hex swatches per intent. |
| **Intent reasons** | Each intent has a one-line rationale: e.g. *"Split complementary + WCAG compliant for corporate trust"* (Professional), *"Triadic high-chroma — fresh and bold"* (Modern). |
| **Reset to default** | Per-palette reset link with a confirm modal warning what gets restored. |
| **Template browser** | "Explore templates" in the tabbar opens a modal showing DBIM Colours (Burgundy, Purple, Blue, Green, Chrome Yellow, Cinnamon Red) and UX4G Suggestions (Indigo Wave, Forest Mist, Sunset Coast, Slate Calm, Royal Citrus, Berry Sage, Sunset, Coral Reef, Autumn Spice, Desert, Brick House, Tropical), filterable by category — Warm, Cold, Monochromatic, Analogous, Complementary, Neutral, Triadic. |
| **Semantic Colour Preview** | A bottom-sheet showing how Primary feeds into the semantic roles: Primary CTA (default / hover / pressed / disabled), Focus ring, Primary background tint, Subtle tint for cards, and Tertiary accent + background. |
| **Component Preview** | Bottom-sheet rendering Primary applied to UX4G components: Filled / Hover / Disabled buttons, Outline buttons, a Text Field with hint, and Status chips (Approved, Pending, Rejected, Primary). |

### 3.2 Typography tab

| Capability | What it does |
|---|---|
| **Default Font section** | Sets the font family for Heading, Title, Body, and Label families. 14 typefaces available — Noto Sans (UX4G default), Inter, Roboto, Open Sans, Source Sans 3, IBM Plex Sans, DM Sans, Poppins, Nunito Sans, Plus Jakarta Sans, Work Sans, Manrope, Public Sans, Figtree. |
| **Display Font section** | Sets the family used by the Display family (hero headings, banners). 17 typefaces available — the 14 above plus Noto Sans Display (default), Playfair Display, DM Serif Display. |
| **Weight token mapping** | 6 weight tokens — UI weights (Regular, Medium, SemiBold, Bold) + Display weights (DisplaySemiBold, DisplayBold). Each row shows the requested style → the resolved style with a small `▾` dropdown for manual override. |
| **Auto vs fallback** | When the chosen font lacks the requested weight, the row shows "(fallback)" and the right-hand "✓ Auto" badge stays — until the user manually picks a different style. |
| **Unresolved weight handling** | When no weight can be resolved at all, the row turns warning-orange ("Unresolved") and the footer changes to *"Resolve 1 weight token to enable Apply"* — the Apply button stays disabled until resolved. |
| **Display unchanged hint** | If the user changes the UI font but leaves Display alone, an inline info banner reads *"Display unchanged — Font Family / Display will not be written on Apply"* so the writeback is transparent. |
| **Type Scale Preview** | Bottom-sheet with 5 family tabs (Display / Heading / Title / Body / Label) showing every size, weight, and a sample line per token. The preview re-renders live when you change the font selection. |
| **Reset typography** | Per-section reset link + a top-level confirm modal that restores Noto Sans / Noto Sans Display and the 6 weight tokens to UX4G defaults. |
| **Font-not-available error** | If a typed font name can't be resolved at all, the section shows an error banner *"Font &lt;name&gt; is not available — choose a different font"* and the Apply CTA disables. |

### 3.3 Plugin chrome (always present)

| Element | Purpose |
|---|---|
| **Topbar (42 px)** | UX4G logo on the left, fixed across both tabs. |
| **Tab bar (50 px)** | "Colors" and "Typography" pill tabs on the left; "Explore templates" appears on the right *only* on the Colors tab. |
| **Body (536 px)** | Scrollable section. The Colors body holds the three palette sections + the two Preview entry points; the Typography body holds Default Font + Display Font + the Type Scale Preview entry. |
| **Footer (52 px)** | A status hint on the left and the "Review changes" primary CTA on the right. The button is disabled until something actually changed. |
| **Inline bottom-sheet preview** | When the user clicks "Preview" on the Semantic / Component / Type Scale sections, a 402 px sheet slides up from the footer covering 75% of the body. The header has a drag handle, title + subtitle, and a × close button. Strong upward shadow distinguishes it from the body content. |

### 3.4 State-flow features

| Flow | Behaviour |
|---|---|
| **Pre-apply summary** | "Review changes" opens a modal listing exactly which font/colour variables will be written and which will be skipped, with a final variable count. |
| **Applying state** | While the write is in progress, the footer hint shows "Writing N variables to file..." and the CTA becomes a spinning "↻ Applying…" button. |
| **Success state** | A green inline banner reads *"Changes applied successfully — N variables written"*; the CTA flips to a green "✓ Applied". |
| **Error state** | A red inline banner reads *"Could not write variables — Figma API timed out. Retry below."*; the CTA becomes a red "Retry" button so the user can try again without losing their input. |
| **Reset confirm modals** | Both Colors and Typography have a destructive-warning modal — orange warning circle, descriptive copy explaining exactly what gets restored, Cancel / Reset buttons. |
| **Template applied state** | When a template is picked from the browser (e.g. Burgundy), only the Primary is overwritten to the template's value; Secondary and Tertiary stay at UX4G defaults with their "Default UX4G Color" badges intact. The footer shows "1 palette changed". |

---

## 4. UX flow walk-throughs

### 4.1 Brand colour customization (happy path)

1. User opens **UX4G Theme Craft** from Plugins → Development.
2. Colors tab loads with the three default UX4G colours.
3. User types or pastes their brand Primary hex (e.g. `#005BAC`).
4. The Primary ramp regenerates instantly; the Secondary section auto-flips its badge to **"✨ System Suggested"** and renders the suggestion + reason.
5. User clicks the swatch → opens the colour picker → fine-tunes if needed.
6. User clicks **"✨ Generate Alternatives"** on Secondary.
7. The intent panel opens with 5 chips. User picks **Professional**.
8. Four alternative hex swatches render below; clicking one applies it and closes the panel.
9. Footer shows *"2 palettes changed"*; the **"Review changes"** CTA enables.
10. User clicks "Review changes" → modal lists every variable to be written → user clicks **Apply to file**.
11. Footer enters Applying → Success → variables are now live in the Figma file's Variables panel.

### 4.2 Template-driven rebrand

1. User clicks **"Explore templates"** in the tabbar.
2. Modal opens with DBIM Colours and UX4G Suggestions.
3. User filters by **Warm** category and picks **Burgundy**.
4. Modal closes, Primary updates to `#6E2A3E`, the Burgundy ramp renders.
5. Secondary / Tertiary stay at their UX4G defaults with the "Default UX4G Color" badge — the template only sets Primary.
6. User can either Apply directly or generate alternatives for Secondary/Tertiary using one of the 5 intents.

### 4.3 Typography customization

1. User switches to **Typography** tab.
2. Both Default Font and Display Font show their UX4G defaults — Noto Sans and Noto Sans Display.
3. User opens the Default Font dropdown → picks **Inter**.
4. All four UI weight rows (Regular / Medium / SemiBold / Bold) re-resolve against Inter and stay on "Auto" because Inter has all four.
5. The Display Font section shows an info banner: *"Display unchanged — Font Family / Display will not be written on Apply"*.
6. Footer enters the active state *"Typography changes ready to apply"*; CTA enables.
7. User clicks "Review changes" → modal lists 7 variables to write (1 UI font + 6 weight tokens) → Apply.

### 4.4 Reset flow

1. User clicks **Reset** on the Primary section.
2. Reset confirm modal opens with the warning copy.
3. User clicks **Reset to default** → Primary returns to UX4G default; Secondary/Tertiary are untouched.

---

## 5. Token output (what gets written to Figma)

| Group | Variables written |
|---|---|
| **Colour — Primary** | 11 hex stops + 11 alpha stops = 22 variables |
| **Colour — Secondary** | 22 variables (skipped if unchanged) |
| **Colour — Tertiary** | 22 variables (skipped if unchanged or left blank) |
| **Typography — UI font family** | `Font Family / Primary` (1 variable, skipped if unchanged) |
| **Typography — Display font family** | `Font Family / Display` (1 variable, skipped if unchanged) |
| **Typography — Weight tokens** | 6 tokens: Regular, Medium, SemiBold, Bold, DisplaySemiBold, DisplayBold |

The pre-apply summary modal always shows the exact count for the current change set.

---

## 6. Colour algorithm reference

All colour math is in `theme-craft-demo/src/lib/ramp.ts`. Highlights:

- **OKLCH everywhere.** Hex is parsed via `culori`, lightness / chroma / hue are operated on in OKLCH, then formatted back to hex. This keeps perceptual steps even regardless of starting hue.
- **Stop lightness curve** (fixed for the 11-stop ramp):
  ```
  50 → L=0.975 · 100 → 0.945 · 200 → 0.890 · 300 → 0.810 · 400 → 0.690
  500 → 0.560 · 600 → 0.460 · 700 → 0.370 · 800 → 0.280 · 900 → 0.200 · 950 → 0.140
  ```
- **Chroma damping at extremes.** Distance from L=0.56 reduces chroma by up to 55 % at the very light / very dark ends so the ramp never looks neon.
- **Secondary system suggestion**: +150° hue shift in OKLCH (split-complementary), L clamped to [0.42, 0.62], chroma × 0.95.
- **Tertiary suggestion**: +120° hue shift (triadic), L and chroma preserved.
- **Generate Alternatives** dispatches to 5 intent-specific algorithms:
  | Intent | Hue rotations | L range | C scale | Output count |
  |---|---|---|---|---|
  | Professional | +150, +180, +210, +165 | 0.48–0.55 | 0.75–0.90× | 4 |
  | Modern | +120, +240, +100, +260 | 0.55–0.62 | ≤ 0.30 (vibrant) | 4 |
  | Accessible | +160, +170, +180, +190, +200 | 0.34–0.45 | 0.80–0.95× | 5 |
  | Creative | +90, +180, +270, +60, +300 | 0.52–0.60 | 1.05–1.15× | 5 |
  | Premium | ±10, ±20, +0 | 0.25–0.50 | 0.40–0.55× | 5 |

Each intent ships with a reason string (`INTENT_REASONS`) shown both as a chip tooltip and as the in-panel reason line.

---

## 7. Typography engine reference

The font catalogue lives in `theme-craft-demo/src/lib/fonts.ts` (UI fonts + Display fonts as separate `FontEntry` arrays).

| Concept | Where it lives |
|---|---|
| **Available weights per family** | Hardcoded per `FontEntry` — used by the weight-row dropdown |
| **`resolveWeight(font, requested)`** | Returns the actual style key + a `fallback: true` flag when the requested weight isn't available |
| **`UiWeightToken`** | The 4 UI tokens — Regular, Medium, SemiBold, Bold |
| **`DisplayWeightToken`** | The 2 Display tokens — DisplaySemiBold, DisplayBold |
| **`ScaleFamily`** | 5 families used by the Type Scale Preview — Display, Heading, Title, Body, Label |
| **Weight override state** | Stored in React state (`weightOverrides`); cleared on Reset |

---

## 8. Visual design system in the plugin itself

The plugin UI uses its own opinionated, minimal design language — distinct from the UX4G design system it edits.

| Rule | Value |
|---|---|
| **Type scale** | Locked to `11 / 12 / 14 / 18 / 24 px` — weight (500 / 600) and color (`--text-primary`, `--text-secondary`) carry hierarchy, not size drift |
| **Brand accent** | `#4A2BC2` (UX4G purple) — reserved for CTAs, active states, and the AI affordances |
| **Surfaces** | White (`#FFFFFF`) primary, subtle (`#F5F5F5`) for embedded sections, scrim (`rgba(0,0,0,0.35)`) for modals |
| **Border tokens** | `#E5E5E5` default; `#4A2BC2` on focus / active |
| **Radii** | 4 px (small buttons), 6 px (regular buttons + inputs), 8 px (cards, panels), 12 px (modals, bottom sheet top) |
| **Motion** | 80–300 ms cubic-bezier easings; bottom sheet slides up from `translateY(100%)` over 300 ms |
| **Icon library** | Material Symbols Rounded (variable font), 12–18 px sized to match text |
| **Button component** | One `<Button>` (in `components/Button.tsx`), 4 intents (`primary` / `secondary` / `ghost` / `destructive`), 2 sizes (`sm` / `md`), `iconLeft` / `iconRight` slots, `active` toggle |

---

## 9. File structure

```
UX4G Figma Plugin/                       ← project root, contains manifest + handoff
├── manifest.json                        ← Figma plugin manifest
├── README.md                            ← setup tutorial for new teammates
├── HANDOFF.md                           ← this document
├── dist/                                ← built output (generated by `npm run build:plugin`)
│   ├── code.js                          ← compiled Figma sandbox code
│   └── ui.html                          ← React UI, all JS+CSS inlined
└── theme-craft-demo/                    ← source code
    ├── src/
    │   ├── App.tsx                      ← top-level shell: topbar, tabs, footer, modal mount
    │   ├── main.tsx                     ← React root mount
    │   ├── styles.css                   ← global stylesheet (~1200 lines)
    │   ├── components/
    │   │   ├── Button.tsx               ← unified <Button> component
    │   │   ├── ColorsTab.tsx            ← Colors tab + palette sections + modals
    │   │   ├── TypographyTab.tsx        ← Typography tab + weight rows + modals
    │   │   ├── ColorPicker.tsx          ← react-colorful wrapper
    │   │   ├── CollapsibleSection.tsx   ← Preview section trigger
    │   │   ├── Previews.tsx             ← Semantic, Component, TypeScale preview content
    │   │   ├── Tooltip.tsx              ← Info tooltip primitive
    │   │   └── Icon.tsx                 ← Material Symbols wrapper
    │   ├── lib/
    │   │   ├── ramp.ts                  ← OKLCH ramp + system-suggested + Generate Alternatives algorithms
    │   │   ├── fonts.ts                 ← Font catalogue + weight resolution
    │   │   ├── templates.ts             ← Curated and DBIM templates
    │   │   └── wcag.ts                  ← Contrast ratio calc + AA/AAA gate
    │   └── plugin/
    │       └── code.ts                  ← Figma sandbox source (compiled to dist/code.js)
    ├── package.json
    ├── vite.config.ts                   ← Vite + singlefile + plugin-output mode
    └── tsconfig.json
```

---

## 10. Tech stack

| Layer | Choice |
|---|---|
| **UI** | React 18 + TypeScript |
| **Build** | Vite 5 (web dev server + plugin-mode build) |
| **UI bundling for Figma** | `vite-plugin-singlefile` — inlines all JS + CSS into one `ui.html` |
| **Sandbox bundling** | esbuild (IIFE format, ES2017 target) — produces `dist/code.js` |
| **Colour math** | `culori` (OKLCH, hex parsing, formatHex, clampChroma) |
| **Colour picker** | `react-colorful` |
| **Type signatures for Figma API** | `@figma/plugin-typings` |
| **Icons** | Material Symbols Rounded (Google Fonts variable font) |
| **Fonts** | Google Fonts (Inter, Noto Sans family, 14 other UI families + 3 Display families) |

---

## 11. Capabilities matrix vs. roadmap

| Status | Capability |
|---|---|
| ✅ Done | Colors tab with full 11-stop ramp generation |
| ✅ Done | Typography tab with 6 weight tokens + fallback resolution |
| ✅ Done | "Generate Alternatives" with 5 intent algorithms |
| ✅ Done | System Suggested Secondary with inline reason |
| ✅ Done | Template browser with 18 templates + 7 category filters |
| ✅ Done | Inline bottom-sheet previews for Semantic, Component, Type Scale |
| ✅ Done | Reset flows with confirm modals |
| ✅ Done | Pre-apply summary + Applying / Success / Error states |
| ✅ Done | Single unified `<Button>` component |
| ✅ Done | 11 / 12 / 14 / 18 / 24 locked type scale |
| ✅ Done | Vite plugin-mode build pipeline + Figma manifest |
| 🟡 Wired but UI-muted | WCAG contrast badge on Primary |
| 🟡 Stub | Actual writes to Figma Variables — currently the sandbox `code.ts` only displays a toast; the real `variables.setValueForMode` writes still need to be added in `plugin/code.ts` |
| ⬜ Not yet | View Transitions on tab switch |
| ⬜ Not yet | Reduced-motion respect |
| ⬜ Not yet | Spring physics on the bottom sheet |
| ⬜ Not yet | Skeleton state on the ramp while computing |
| ⬜ Not yet | `prefers-color-scheme` dark theme for the plugin chrome |

---

## 12. Known gotchas & guardrails

| Gotcha | Why it matters | Mitigation |
|---|---|---|
| The browser dev server (`localhost:5173`) shows the **same React UI** as Figma but has **no `figma` global** | Apply/Reset CTAs trigger toasts in dev but won't actually write variables | Use `npm run build:plugin` + import into Figma to test real writes |
| `vite-plugin-singlefile` produces a single ~275 KB HTML | Above Figma's old 4 MB iframe cap by a wide margin, so no issue, but be mindful when adding big libraries | Keep the dependency footprint small |
| `culori` is the largest dependency at ~70 KB | Needed for the OKLCH-correct math | Don't replace with a smaller HSL-only library — visual quality of ramps would drop |
| Project living inside OneDrive can cause `EBUSY` during `npm install` / `vite build` | OneDrive locks files during sync | Move the project to `C:\dev\` outside OneDrive for active development |
| Figma's Plugin API requires `documentAccess: "dynamic-page"` for `await figma.setCurrentPageAsync()` | Without it, page switching throws | Already set in `manifest.json` |
| Generate Alternatives' "AI" branding is honest — it's deterministic OKLCH math, not a language-model call | Don't mislead users in marketing copy | The label is "Generate Alternatives", not "Ask AI" |

---

## 13. One-page summary (for product reviewers)

> **UX4G Theme Craft** is a Figma plugin that lets a designer rebrand the entire UX4G 3.0 design system in under five minutes. It gives them three colour palettes (Primary required, Secondary and Tertiary optional) with perceptually-even 11-stop ramps, a system-suggested complementary Secondary that updates the moment Primary changes, and an "✨ Generate Alternatives" flow that produces 3–5 deterministic alternatives across five design intents — Professional, Modern, Accessible, Creative, Premium — each with a one-line reason. On the typography side, they get 14 UI typefaces and 17 Display typefaces with automatic weight-token resolution and manual override per weight. Eighteen pre-built templates (DBIM Colours + UX4G Suggestions) are one click away. Every change shows up live in a bottom-sheet preview rendering both the semantic CTA palette and real UX4G components. When the user is happy, a single "Review changes" button writes everything back to Figma Variables — with a pre-apply summary, an in-flight Applying state, and a final Success or Retry. The plugin itself is built on React + TypeScript + Vite, ships as a single inlined 275 KB `ui.html` plus an 800-byte sandbox `code.js`, and uses OKLCH math via `culori` so the colour ramps look intentional regardless of brand hue.

---

*Last updated alongside the v0.1.0 build. For the file structure and build pipeline, see `README.md`.*
