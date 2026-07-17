# UX4G Design System 3.0 — Figma Customisation Plugin
## Complete Implementation Specification v1.1

> **Prepared for:** Development teams building the Figma plugin  
> **Scope:** Colors and Typography foundations — full plugin UI + logic  
> **Status:** Ready for development  
> **Design system version:** UX4G 3.0  
> **Issuing body:** NeGD / MeitY / Digital India  
> **Figma file key:** `C3Kecl9nh78LLblDUn28P6`  
> **Plugin required:** Figma Console MCP Desktop Bridge (WebSocket port 9223–9225)

---

## Table of Contents

1. [Purpose and Scope](#1-purpose-and-scope)
2. [Plugin Architecture](#2-plugin-architecture)
3. [Colors Tab — Full Spec](#3-colors-tab--full-spec)
4. [Typography Tab — Full Spec](#4-typography-tab--full-spec)
5. [Shared Behaviour](#5-shared-behaviour)
6. [Out of Scope for v1](#6-out-of-scope-for-v1)
7. [Reference — All Variable IDs](#7-reference--all-variable-ids)
8. [Implementation Guide](#8-implementation-guide)

---

## 1. Purpose and Scope

The UX4G 3.0 Figma plugin is distributed alongside the UX4G design system library. It allows adopting teams — ministries, departments, and state governments — to customise specific **foundation-level design tokens** to match their established brand identity, without breaking the system's component structure, accessibility compliance, or semantic token layer.

**The plugin operates on two foundation groups only: Colors and Typography.** All other variables, component tokens, semantic tokens, spacing, and layout values are outside scope and must not be modified.

### 1.1 What the Plugin Reads From and Writes To

The plugin reads from and writes to **Figma Variables in the Base variable collection** (`VariableCollectionId:3791:8912`).

| Group | Scope | Variable Count |
|---|---|---|
| Colors / Primary | 11 solid stops (50–950) + 11 alpha stops (50A–950A) | 22 |
| Colors / Secondary | 11 solid stops (50–950) + 11 alpha stops (50A–950A) | 22 |
| Colors / Tertiary | 11 solid stops (50–950) + 11 alpha stops (50A–950A) | 22 |
| Font Family / Primary | 1 string variable — UI font (Heading, Title, Body, Label) | 1 |
| Font Family / Display | 1 string variable — Display font only | 1 |
| Font Weights | Regular, Medium, SemiBold, Bold, DisplaySemiBold, DisplayBold | 6 |
| Font Size | 11 through 60 | 13 |
| Line Height | 14 through 80 | 12 |

> **Alpha variants (50A–950A):** Not exposed in the plugin UI. Programmatically derived from solid stops at 25% opacity. Written automatically whenever solid stops are updated.

**The plugin does NOT touch:**
- Neutral, Red, Blue, Sky Blue, Cyan, Green, Lime, Yellow, Gold, Orange, Purple, Pink colour groups
- Any semantic token layer (Color Styles collection: `VariableCollectionId:8318:4310`)
- Any component token
- Functional palette colours (DBIM)
- Spacing (`VariableCollectionId:8527:1807`), Shadow, Radius (`VariableCollectionId:8527:1820`)
- Any variable outside the Base collection

### 1.2 Plugin Structure

The plugin UI has **two top-level tabs**: **Colors** and **Typography**.

- Each tab has its own independent **Apply** action
- Changes in one tab do not affect the other
- **Nothing is written to Figma until the user explicitly triggers Apply**
- On every open, the plugin reads current file values — it does not cache between sessions

---

## 2. Plugin Architecture

### 2.1 File Structure

```
ux4g-plugin/
├── manifest.json
├── package.json
├── src/
│   ├── ui/
│   │   ├── index.html          # Plugin UI entry point
│   │   ├── App.tsx             # Root component — tab switcher
│   │   ├── ColorsTab.tsx       # Full Colors tab
│   │   ├── TypographyTab.tsx   # Full Typography tab
│   │   ├── components/
│   │   │   ├── ColorSwatch.tsx
│   │   │   ├── RampStrip.tsx
│   │   │   ├── SemanticPreview.tsx
│   │   │   ├── ComponentPreview.tsx
│   │   │   ├── TemplateBrowser.tsx
│   │   │   ├── FontSelector.tsx
│   │   │   ├── TypeScaleDisplay.tsx
│   │   │   └── ApplyButton.tsx
│   │   └── utils/
│   │       ├── colorRamp.ts    # OKLCH ramp generation (culori)
│   │       ├── wcag.ts         # Contrast ratio checker
│   │       └── fontMapper.ts   # Weight token auto-mapper
│   ├── plugin/
│   │   ├── controller.ts       # Main plugin controller (Figma sandbox)
│   │   ├── variableReader.ts   # Reads current values on open
│   │   ├── colorWriter.ts      # Writes colour variables
│   │   ├── typographyWriter.ts # Writes font variables
│   │   └── variableIds.ts      # All hardcoded variable ID constants
│   └── shared/
│       └── types.ts            # Shared types between UI and controller
├── templates/
│   ├── dbim.json               # 6 DBIM colour templates
│   └── curated.json            # 4–12 UX4G curated templates
└── tsconfig.json
```

### 2.2 UI ↔ Plugin Controller Communication

```ts
// UI → Controller messages
type UIMessage =
  | { type: 'GET_CURRENT_VALUES' }
  | { type: 'APPLY_COLORS'; payload: ColorPayload }
  | { type: 'APPLY_TYPOGRAPHY'; payload: TypographyPayload }
  | { type: 'RESET_COLOR_PALETTE'; palette: 'primary' | 'secondary' | 'tertiary' }
  | { type: 'RESET_TYPOGRAPHY' }
  | { type: 'CHECK_FONT_AVAILABLE'; fontFamily: string }
  | { type: 'GET_FONT_STYLES'; fontFamily: string };

// Controller → UI messages
type ControllerMessage =
  | { type: 'CURRENT_VALUES'; payload: CurrentValues }
  | { type: 'APPLY_SUCCESS'; changed: string[] }
  | { type: 'APPLY_ERROR'; error: string }
  | { type: 'FONT_AVAILABLE'; fontFamily: string; available: boolean }
  | { type: 'FONT_STYLES'; fontFamily: string; styles: string[] };
```

### 2.3 Dependencies

```json
{
  "dependencies": {
    "culori": "^3.3.0",
    "react": "^18.x",
    "react-dom": "^18.x"
  },
  "devDependencies": {
    "@figma/plugin-typings": "latest",
    "typescript": "^5.x",
    "webpack": "^5.x"
  }
}
```

---

## 3. Colors Tab — Full Spec

The Colors tab allows teams to set brand-appropriate colour palettes for Primary, Secondary, and Tertiary colour groups. It includes a live preview, WCAG checks, preset templates, and a component preview panel.

### 3.1 On Plugin Open — Reading Current Values

On launch, the plugin reads the current value of all **33 solid colour stops** (11 per palette × 3 palettes) from the Figma Variables API and populates the UI. The user always sees values currently in the file — never hardcoded defaults.

```ts
// In variableReader.ts — run on plugin open
async function readCurrentColorValues(): Promise<ColorValues> {
  const allVars = await figma.variables.getLocalVariablesAsync();
  const result: ColorValues = { primary: {}, secondary: {}, tertiary: {} };

  for (const stop of COLOR_STOPS) { // ['50','100','200',...,'950']
    result.primary[stop] = rgbToHex(getVariableValue(allVars, PRIMARY_IDS[stop]));
    result.secondary[stop] = rgbToHex(getVariableValue(allVars, SECONDARY_IDS[stop]));
    result.tertiary[stop] = rgbToHex(getVariableValue(allVars, TERTIARY_IDS[stop]));
  }
  return result;
}
```

### 3.2 Layout of the Colors Tab

```
┌─────────────────────────────────────────────────────┐
│  [Colors]  [Typography]          ← Tab bar          │
├─────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────┐   │
│  │  🎨 Templates                  [Browse ▼]   │   │
│  └─────────────────────────────────────────────┘   │
│                                                      │
│  ── Primary Colour ──────────────────────────────   │
│  Your brand colour  [  #6A4EFF  ][●]                │
│  ██ ██ ██ ██ ██ ██ ██ ██ ██ ██ ██  ← Ramp strip    │
│  50 100 200 300 400 500 600 700 800 900 950          │
│  ✅ 500 vs white: 4.8:1 AA pass                     │
│  [Reset to UX4G default]                            │
│                                                      │
│  ── Secondary Colour ────────────────────────────   │
│  Your brand colour  [  #3A7EFF  ][●]                │
│  ██ ██ ██ ██ ██ ██ ██ ██ ██ ██ ██                  │
│  [Generate from Primary]  [Reset to UX4G default]   │
│                                                      │
│  ── Tertiary Colour (optional) ─────────────────   │
│  Your brand colour  [         ][●]                  │
│  ██ ██ ██ ██ ██ ██ ██ ██ ██ ██ ██                  │
│  [Generate from Primary]  [Reset to UX4G default]   │
│                                                      │
│  ── Semantic Colour Preview ─────────────────────   │
│  [Primary CTA btn][Hover][Link][Focus ring][Tint]   │
│  [Tertiary badge][Tertiary bg][Tertiary accent]      │
│                                                      │
│  ── Component Preview ───────────────────────────   │
│  [Btn][Btn-outline][Input field][Badge][Card][Link]  │
│                                                      │
│              [ Apply to file ]                      │
└─────────────────────────────────────────────────────┘
```

### 3.3 Primary Colour — Input and Ramp Generation

#### 3.3.1 Input Field

- Single hex text input, labelled **"Your brand colour"** — not "Primary 500" or any stop-specific label
- Colour picker button `[●]` opens a native colour picker as a companion input
- The plugin determines stop placement automatically based on lightness

#### 3.3.2 Ramp Generation Logic (OKLCH)

The plugin computes a full **11-stop ramp**: `50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950`.

Rules:
1. Convert the entered hex to **OKLCH colour space** using `culori`
2. Determine the lightness value (`L`) of the entered colour
3. Map it to the closest appropriate stop based on lightness — **do not force it to 500**
4. Generate lighter stops (increasing L) above the anchor point
5. Generate darker stops (decreasing L) below the anchor point
6. Chroma (`C`) is scaled proportionally — lighter stops get reduced chroma to avoid neon pastels
7. Hue (`H`) is held constant across all stops (no hue rotation)
8. All stops distributed **perceptually** so steps feel even to the human eye

> **OKLCH is mandatory — not HSL.** HSL produces muddy mid-tones, particularly in the purple-blue range. Library: `culori` (`oklch`, `formatHex`, `parse`).

**Stop lightness targets (approximate, anchor-relative):**

| Stop | Target L (OKLCH) |
|---|---|
| 50 | 0.97–0.99 |
| 100 | 0.94–0.96 |
| 200 | 0.88–0.92 |
| 300 | 0.78–0.84 |
| 400 | 0.65–0.72 |
| 500 | 0.52–0.60 (anchor zone) |
| 600 | 0.42–0.50 |
| 700 | 0.33–0.40 |
| 800 | 0.25–0.32 |
| 900 | 0.17–0.24 |
| 950 | 0.12–0.16 |

#### 3.3.3 Alpha Stop Generation

- All 11 alpha stops (50A through 950A) are generated automatically after the solid ramp
- Each alpha stop = same RGB as its solid counterpart + **alpha: 0.25**
- Written as RGBA `{ r, g, b, a: 0.25 }` — **not** as a hex string with opacity
- Alpha stops are not shown in the plugin UI

#### 3.3.4 Live Preview — Ramp Strip

- 11 colour blocks displayed horizontally, updating live as the user types (debounced ~150ms)
- Each block labelled with its stop number (50, 100 … 950)
- Blocks sized: 32×32px each, with `border-radius: 4px`
- On hover: tooltip shows hex value and OKLCH L/C/H values

#### 3.3.5 WCAG Contrast Check

- After ramp generation, checks **500 stop vs #FFFFFF** and **400 stop vs #FFFFFF** for WCAG 2.1 AA (4.5:1 ratio)
- Result displayed inline below the ramp strip:
  - ✅ Green: "AA pass (500: 5.2:1)"
  - ⚠️ Amber: "AA warning — 500 stop at 3.8:1. Consider adjusting."
- **The warning is informational only — it does NOT block Apply**

### 3.4 Secondary Colour

- Follows the identical input → ramp generation → alpha → live preview → WCAG check flow as Primary
- Additional: **"Generate from Primary"** button
  - Derives a secondary colour by hue-shifting the primary in OKLCH by **+30–60 degrees** (auto-calculated for best visual harmony)
  - Populates the secondary hex input and triggers ramp generation
  - User can override the generated value
- Secondary has **no semantic mapping** — the semantic preview panel does not show Secondary colours

### 3.5 Tertiary Colour

- Follows the identical flow as Primary and Secondary
- Additional: **"Generate from Primary"** button (same hue-shift logic, offset by ~120–150 degrees from primary)
- Tertiary is labelled **"optional"** in the UI
- Contextual helper text: *"Tertiary is used for accent elements such as illustration highlights and supplementary badges. Leave blank to keep the current UX4G default."*
- If left blank, tertiary palette is not written during Apply

### 3.6 Semantic Colour Preview

A **read-only live preview panel** showing semantic colours derived from Primary only, updating in real-time.

Tokens visualised (bind to current Primary ramp, not file variables):

| Element | Source Stop |
|---|---|
| Primary CTA button background | Primary/500 |
| CTA button hover | Primary/600 |
| CTA button pressed | Primary/700 |
| CTA button disabled | Primary/200 |
| Link text colour | Primary/600 |
| Focus ring | Primary/400 |
| Primary background tint | Primary/50 |
| Subtle tint (cards, backgrounds) | Primary/100 |

A separate sub-section below shows **Tertiary semantic** colours if a tertiary value is set:

| Element | Source Stop |
|---|---|
| Tertiary accent badge | Tertiary/500 |
| Tertiary background | Tertiary/50 |
| Tertiary highlight | Tertiary/300 |

> **Secondary has no semantic mapping and is not shown in this panel.**

### 3.7 Preset Templates

The Colors tab includes a **template browser** accessible via a "Browse templates" dropdown or modal.

#### 3.7.1 DBIM Templates (6 presets)

| Template Name | Primary Hue Description |
|---|---|
| Burgundy | Deep red-purple |
| Purple | Mid violet |
| Blue | Royal blue |
| Green | Forest green |
| Chrome Yellow | Warm amber-yellow |
| Cinnamon Red | Warm brick red |

- DBIM templates define **Primary only**
- When selected, the plugin auto-generates Secondary and Tertiary suggestions using hue-shift logic
- Auto-generated Secondary and Tertiary are tagged **"Recommended by UX4G"** in the UI
- The DBIM **functional palette** is not included and must not be exposed
- Stored in `templates/dbim.json` — each entry: `{ name, primaryHex, label }`

#### 3.7.2 UX4G Curated Templates (4–12 presets)

- Non-DBIM palettes created by the UX4G team for organisations without established brand colours
- Each curated template includes **Primary, Secondary, and Tertiary** hex values
- Labelled **"UX4G Suggestions"** in the browser UI
- Stored in `templates/curated.json`

#### 3.7.3 Template Selection Behaviour

- Selecting a template: populates hex inputs and triggers ramp generation and live previews
- **Does not write to the Figma file** — nothing is applied until the user presses Apply
- User can modify any populated value after selecting a template before applying

#### 3.7.4 Template Browser UI

```
┌─────────────────────────────────────────┐
│  Choose a template                   ✕  │
│                                         │
│  DBIM Colours ─────────────────────     │
│  [Burgundy ████] [Purple ████]          │
│  [Blue ████]     [Green ████]           │
│  [Chrome Yellow ████] [Cinnamon ████]   │
│                                         │
│  UX4G Suggestions ─────────────────     │
│  [Template 1 ████████] [Template 2...]  │
│  [Template 3 ████████] [Template 4...]  │
│                                         │
│           [ Use this palette ]          │
└─────────────────────────────────────────┘
```

Each template card shows 3 small swatches: Primary/500, Secondary/500, Tertiary/500 (or placeholder if DBIM).

### 3.8 Component Preview Panel

A **global live preview panel** renders representative UX4G components with the currently configured colours — whether set manually or via template.

Minimum component set rendered in the preview:

| Component | States shown |
|---|---|
| Primary button | Default, Hover, Disabled |
| Outline button | Default, Hover |
| Form field | Label + Input + Helper text + Error state |
| Status badge | Success, Warning, Error |
| Primary-tint card | With heading and body text |
| Inline link | In a body text paragraph |

> This is a **HTML/CSS simulation** in the plugin UI — it does not call the Figma API. It uses the computed ramp hex values to style live DOM elements.

### 3.9 Apply — Colors Tab

Single **"Apply to file"** button at the bottom of the Colors tab.

**Pre-apply summary dialog:**
```
You are about to update:
• Primary palette — 11 stops + 11 alpha stops
• Secondary palette — 11 stops + 11 alpha stops
[Tertiary palette — skipped, no changes]

22 variables will be updated.

[ Cancel ]  [ Apply to file ]
```

**Write behaviour:**
- Writes only palettes where values have changed from loaded state
- Write order within each palette: solid stops 50→950 first, then alpha stops 50A→950A
- Uses **Figma Variables API** — not legacy Styles API
- All writes batched in a single `figma.variables.setVariableValue()` loop

**Feedback states:**

| State | Button label | Behaviour |
|---|---|---|
| Default | "Apply to file" | Enabled if ≥1 value changed |
| Applying | "Applying…" + spinner | Inputs disabled |
| Success | "Applied ✓" | Returns to default after 2s |
| Error | "Error — retry" | Inline error message shown |

### 3.10 Reset to UX4G Defaults — Colors

- Each palette section (Primary / Secondary / Tertiary) has its own **"Reset to UX4G default"** button
- Restores that palette's original Base hex values from the hardcoded defaults in `variableIds.ts`
- Does not affect the other two palettes
- Triggers confirmation: *"Reset Primary palette to UX4G defaults? This will replace your current values."*
- Reset applies the restored values to the UI inputs and live previews — it does **not** write to Figma until Apply is pressed

---

## 4. Typography Tab — Full Spec

The Typography tab allows teams to replace the default typefaces. The UX4G type system uses **two distinct font families**: a UI font and a Display font. These are separate Figma variables selected independently.

### 4.1 Two-Font-Family Model

| Variable | Variable ID | Default | Used By |
|---|---|---|---|
| Font Family / Primary | `VariableID:3791:9016` | Noto Sans | Heading, Title, Body, Label |
| Font Family / Display | `VariableID: TBC` ⚠️ | Noto Sans Display | Display family only |

> **⚠️ Action required:** Font Family / Display variable ID was not present in `Base.tokens.json`. Dev team must confirm the variable ID directly from the Figma file (`C3Kecl9nh78LLblDUn28P6`) before implementation.

On plugin open, both current values are read from the file and pre-selected in their respective selectors.

> Noto Sans and Noto Sans Display are **related but distinct** font families in Figma. They are not interchangeable. The Display family has different weight naming and available styles. Never conflate them.

### 4.2 Layout of the Typography Tab

```
┌─────────────────────────────────────────────────────┐
│  [Colors]  [Typography]          ← Tab bar          │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ── UI Font ─────────────────────────────────────   │
│  Used by: Heading, Title, Body, Label                │
│  ┌──────────────────────────────────┐               │
│  │ Noto Sans              ▼         │               │
│  └──────────────────────────────────┘               │
│  Each font name rendered in its own typeface         │
│                                                      │
│  ── Display Font ────────────────────────────────   │
│  Used by: Display (hero headings, campaign banners)  │
│  ┌──────────────────────────────────┐               │
│  │ Noto Sans Display      ▼         │               │
│  └──────────────────────────────────┘               │
│  "Affects Display/XL–SM only. Does not change        │
│   body or heading styles."                          │
│                                                      │
│  ── Weight Token Mapping ────────────────────────   │
│  Regular    → [Regular       ▼]  ✅ Auto-mapped     │
│  Medium     → [Medium        ▼]  ✅ Auto-mapped     │
│  SemiBold   → [SemiBold      ▼]  ✅ Auto-mapped     │
│  Bold       → [Bold          ▼]  ✅ Auto-mapped     │
│  DisplaySemiBold → [Display SemiBold ▼] ✅          │
│  DisplayBold     → [Display Bold     ▼] ✅          │
│                                                      │
│  ── Type Scale Preview ──────────────────────────   │
│  [Display] [Heading] [Title] [Body] [Label]  ← tabs │
│                                                      │
│  Heading/H1  40px / LH 44  SemiBold                 │
│  The quick brown fox [Noto Sans → Inter]             │
│                                                      │
│  Heading/H2  32px / LH 36  SemiBold                 │
│  The quick brown fox [Noto Sans → Inter]             │
│  …                                                   │
│                                                      │
│  [Reset to UX4G default]                            │
│              [ Apply to file ]                      │
└─────────────────────────────────────────────────────┘
```

### 4.3 Font Selection — UI Font

User selects a font for **Heading, Title, Body, Label** families from a preset curated list.

**Selection criteria for inclusion in the list:**
- Must include at minimum: Regular, Medium, SemiBold, and Bold weight styles
- Preference given to fonts with Devanagari and other Indic script support (Indian government multilingual requirement)
- Decorative or display-only fonts excluded

**Each font in the selector renders its own name in its own typeface** (font preview in dropdown).

#### Curated UI Font List

| Font | Weight Coverage | Indic Support |
|---|---|---|
| **Noto Sans** (default) | Regular, Medium, SemiBold, Bold | ✅ Comprehensive |
| Inter | Regular, Medium, SemiBold, Bold | ❌ |
| Roboto | Regular, Medium, Bold | ⚠️ Partial (Devanagari variant) |
| Open Sans | Regular, Medium, SemiBold, Bold | ❌ |
| Source Sans 3 | Regular, Medium, SemiBold, Bold | ❌ |
| IBM Plex Sans | Regular, Medium, SemiBold, Bold | ❌ |
| DM Sans | Regular, Medium, Bold | ❌ |
| Poppins | Regular, Medium, SemiBold, Bold | ❌ |
| Nunito Sans | Regular, Medium, SemiBold, Bold | ❌ |
| Plus Jakarta Sans | Regular, Medium, SemiBold, Bold | ❌ |
| Work Sans | Regular, Medium, SemiBold, Bold | ❌ |
| Manrope | Regular, Medium, SemiBold, Bold | ❌ |
| Public Sans | Regular, Medium, SemiBold, Bold | ❌ |
| Figtree | Regular, Medium, SemiBold, Bold | ❌ |

### 4.4 Font Selection — Display Font

User separately selects a font for the **Display** family.

- **Independent selector** — separate from the UI font selector
- Writes to a **separate Figma variable** (Font Family / Display)
- Defaults to Noto Sans Display on open
- A user wanting the same font for both UI and Display must select it in both selectors — this is intentional

**UI guidance text:**
> *"The Display family is used for large hero headings and campaign banners only. Noto Sans Display is the default. You can choose a different display typeface here without affecting body or heading styles."*

**Display font list:** Same curated list as UI font, plus any display-appropriate typefaces the UX4G team adds. Display-specific fonts (large-size-only fonts not suitable for body text) may appear here but **must not appear in the UI font list**.

> If the user does not wish to change the Display font, they leave the selector on its current value. Changing both selectors is not mandatory.

### 4.5 Weight Token Mapping

The 6 weight tokens all apply to the **UI font**. When a UI font is selected, the plugin:

1. Fetches available font styles for the selected font via `figma.listAvailableFontsAsync()`
2. Auto-maps each of the 6 tokens to the closest available style name string
3. Validates all 6 tokens have a valid mapping before enabling Apply
4. Surfaces any unresolved token as a **manual dropdown** showing all available styles for that font

**Default token → style string mapping:**

| Token | Variable ID | Default String | Fallback Logic |
|---|---|---|---|
| Regular | `VariableID:3791:9028` | `"Regular"` | "Regular" or "400" |
| Medium | `VariableID:3791:9029` | `"Medium"` | "Medium" or "500" |
| SemiBold | `VariableID:3791:9030` | `"SemiBold"` | "SemiBold" or "600" |
| Bold | `VariableID:3883:3809` | `"Bold"` | "Bold" or "700" |
| DisplaySemiBold | `VariableID:6953:32118` | `"Display SemiBold"` | Falls back to SemiBold if no Display styles exist |
| DisplayBold | `VariableID:6953:32119` | `"Display Bold"` | Falls back to Bold if no Display styles exist |

**DisplaySemiBold and DisplayBold fallback logic:**
- Target: Display-weight styles within the UI font (e.g. font's "Display SemiBold" variant)
- If the selected UI font has no Display-specific styles → **automatically fall back** to standard SemiBold and Bold
- Fallback is handled by the plugin — the user does not configure it
- The Display font (Font Family / Display) does **not** have its own weight tokens. It uses the same DisplaySemiBold and DisplayBold token values

> **Critical:** Font style name strings must match Figma's internal naming exactly. An incorrect string causes Figma to silently break text styles. Always fetch from the API — never hardcode expected names.

### 4.6 Type Scale Display — Current and Updated

The type scale panel shows the **full UX4G type scale** organised by five type families, with current vs. updated font shown side by side for each style.

| Family | Font Variable | Where Used | Styles |
|---|---|---|---|
| **Display** | Font Family / Display | Hero sections, landing page large headings, campaign banners | Display/XL, Display/LG, Display/MD, Display/SM |
| **Heading** | Font Family / Primary | Page titles, section headings, card headings, modal titles | Heading/H1 through H6 |
| **Title** | Font Family / Primary | Component titles, list item labels, sub-section headers, tab labels | Title/LG, Title/MD, Title/SM, Title/XS |
| **Body** | Font Family / Primary | All paragraph text, descriptions, help text, field values, long-form content | Body/LG, Body/MD, Body/SM, Body/XS |
| **Label** | Font Family / Primary | Form labels, button text, badge text, chip text, table headers, navigation items | Label/LG, Label/MD, Label/SM, Label/XS |

**For each style, the display shows:**
- Style name (e.g. `Heading/H1`)
- Font size + line height (from Base token values — these do not change)
- Weight token applied (e.g. SemiBold)
- Contextual usage note (e.g. "Heading/H1: Page title on all government service pages")
- A **live text sample** rendered in the currently selected font for that family

> Font size and line height values are **fixed** — they do not change when the font changes. Only font family string and weight token strings change. The type scale numbers are not configurable through this plugin.

**Text style IDs for the full UX4G type scale:**

| Style | ID | Size | LH |
|---|---|---|---|
| `Display/L/Default` | `S:9ecbeb413c5d3592f9c6f7089f564111c27c8feb,` | 60 | 80 |
| `Display/L/Strong` | `S:e338fcb4366e0844f856bd12d8ddf47cf64f0563,` | 60 | 80 |
| `Display/M/Default` | `S:60bd5fdee8b135673da572f7f1bb434e8d58ceab,` | 52 | 72 |
| `Display/M/Strong` | `S:b9387299f73b8a49ef85740dbdae6ab0f2eff64c,` | 52 | 72 |
| `Display/S/Default` | `S:04f20c369abb56f9e1480e6ef1ef6713d0c9e853,` | 40 | 52 |
| `Display/S/Strong` | `S:d3d24e09a1015a70c6ea202e4e79f6211c941e54,` | 40 | 52 |
| `Display/XS/Default` | `S:fc775406f90619721b36f4bfcab42c3bd68d7e52,` | 36 | 44 |
| `Display/XS/Strong` | `S:75624c7e0f8ca801cfd815726835bd60cf2e8dd8,` | 36 | 44 |
| `Heading/XXL/Default` | `S:5938f383ab9e940e46a0fdd688a68fce50e93efb,` | 40 | 44 |
| `Heading/XXL/Strong` | `S:3539a57fa97089053d281ac2a59e73bdd5f00aa3,` | 40 | 44 |
| `Heading/XL/Default` | `S:0709834fa96f8c04d3202700f5fe17cea18c476b,` | 32 | 36 |
| `Heading/XL/Strong` | `S:442f406a6fc7381e2f3ba60a30fecd2f8db37667,` | 32 | 36 |
| `Heading/L/Default` | `S:63aa611106b3ca5a94d397141d42e3fedce3b48b,` | 28 | 32 |
| `Heading/L/Strong` | `S:cac49679075dd9196e6f65509067cc73e04dfe36,` | 28 | 32 |
| `Heading/M/Default` | `S:e2651c3cec71185b15c4304c9a048bd1db0fbf0f,` | 24 | 28 |
| `Heading/M/Strong` | `S:4af7485701b294ae92b16a149c4e7268b69d4c0a,` | 24 | 28 |
| `Heading/S/Default` | `S:c092018db45551236e00b360ef406bb29a129ab3,` | 20 | 24 |
| `Heading/S/Strong` | `S:f30cf2d270c9af34590128ef2c8506399bac3c87,` | 20 | 24 |
| `Heading/XS/Default` | `S:ec7695baa4570af2b762c19d24372bbd0e9fbcbf,` | 16 | 20 |
| `Heading/XS/Strong` | `S:5dcfaceb4ab56665982c05edb7e4d3dd6bee3fd4,` | 16 | 20 |
| `Heading/XXS/Default` | `S:1eef642a5ddfa1213decb10d2c37ae669cc2cee1,` | 14 | 16 |
| `Heading/XXS/Strong` | `S:26d2c7fbf608fd9999beced87f9a15056e33dd8c,` | 14 | 16 |
| `Title/L/Default` | `S:1f55af2a1c41a7da65d447d43c2e46875a23c1b0,` | 24 | 28 |
| `Title/L/Strong` | `S:3bd4374c7a2fd3398bf1e5c79e629828d6b136bf,` | 24 | 28 |
| `Title/M/Default` | `S:e6fa2b94f5f6fc0e3bb06e1e31f4971015f338ba,` | 20 | 24 |
| `Title/M/Strong` | `S:16f405df1b2fb5912422c2ac78945d9a0ff74547,` | 20 | 24 |
| `Title/S/Default` | `S:3b315b43f4bbe6f59e0a9df799efb7832899bd40,` | 16 | 20 |
| `Title/S/Strong` | `S:3ef7b08cbe2686a9c5d7f9972b41e81636961c95,` | 16 | 20 |
| `Body/L/Default` | `S:3302a7f9897355126529d16ccfbee7ee0beb31dc,` | 18 | 24 |
| `Body/L/Strong` | `S:6a3e1fc6851288fbe111d6695976b0fe05722494,` | 18 | 24 |
| `Body/M/Default` | `S:7473d3fd6b51854f17a32316c3e7aa79d7485875,` | 16 | 24 |
| `Body/M/Strong` | `S:707f29ca39949591854e6fee7c0b051cf0554949,` | 16 | 24 |
| `Body/S/Default` | `S:d34a0242116a5c3da382b679ab02ad3b93e90de9,` | 14 | 20 |
| `Body/S/Strong` | `S:547f1fc284169d15e62104102ce6ae491cab1df3,` | 14 | 20 |
| `Body/XS/Default` | `S:1a4aa113f2d0056a420be7c2a05e11cdba3ed56b,` | 12 | 16 |
| `Body/XS/Strong` | `S:1574f5868ba8c355562eb49713231497304bdb41,` | 12 | 16 |
| `Label/XL/Default` | `S:849efa90321988f329d6168833983dd49ffa67f0,` | 16 | 20 |
| `Label/XL/Strong` | `S:d66f90dfd93489e00c22d6758f27dff09ddb3696,` | 16 | 20 |
| `Label/L/Default` | `S:51e6821407a4fd162d5f00a2d5284a309336cb20,` | 14 | 18 |
| `Label/L/Strong` | `S:1029345932e7226b4f0c53ab6b7eb1b53592785e,` | 14 | 18 |
| `Label/M/Default` | `S:3df39e2bc483a11c3649046f0dd20c25a1409de0,` | 12 | 16 |
| `Label/M/Strong` | `S:a18ce13ed104fcd40cff6ab566d1b9df6b5dddfd,` | 12 | 16 |
| `Label/S/Default` | `S:ef3e9ad48a26a5ff459fb89ba75426696c517706,` | 11 | 14 |
| `Label/S/Strong` | `S:d8999dc2a4520be660f2e3ef5af8a433f1295f28,` | 11 | 14 |

### 4.7 Apply — Typography Tab

Single **"Apply to file"** button at the bottom.

**Pre-apply validation sequence:**
1. Validate selected UI font is available in the Figma file (`figma.listAvailableFontsAsync`)
2. Validate selected Display font is available in the Figma file
3. Validate all 6 weight tokens are resolved to valid Figma font style strings
4. Show confirmation summary:
   ```
   UI font:      Noto Sans → Inter
   Display font: Noto Sans Display → unchanged
   Weights:      6 tokens auto-mapped ✅
   
   7 font variables will be updated.
   
   [ Cancel ]  [ Apply to file ]
   ```

**Write order:**
1. `Font Family / Primary` (`VariableID:3791:9016`)
2. `Font Family / Display` (`VariableID: TBC`)
3. `Font Weights / Regular` (`VariableID:3791:9028`)
4. `Font Weights / Medium` (`VariableID:3791:9029`)
5. `Font Weights / SemiBold` (`VariableID:3791:9030`)
6. `Font Weights / Bold` (`VariableID:3883:3809`)
7. `Font Weights / DisplaySemiBold` (`VariableID:6953:32118`)
8. `Font Weights / DisplayBold` (`VariableID:6953:32119`)

**Error handling:**
- If either font is unavailable → **block the write** and surface a clear per-font error
- Do not write a font Figma cannot resolve
- If only one selector was changed → only write that changed variable
- If Display font is unchanged from the loaded value → **do not write** Font Family / Display

### 4.8 Reset to UX4G Default — Typography

The **"Reset to UX4G default"** button restores:

| Variable | Reset Value |
|---|---|
| Font Family / Primary | `"Noto Sans"` |
| Font Family / Display | `"Noto Sans Display"` |
| Font Weights / Regular | `"Regular"` |
| Font Weights / Medium | `"Medium"` |
| Font Weights / SemiBold | `"SemiBold"` |
| Font Weights / Bold | `"Bold"` |
| Font Weights / DisplaySemiBold | `"Display SemiBold"` |
| Font Weights / DisplayBold | `"Display Bold"` |

- Font Size and Line Height variables are unaffected
- Reset triggers a confirmation dialog, then applied immediately
- Applies values to the UI selectors — does not write to Figma until Apply is pressed

---

## 5. Shared Behaviour

### 5.1 State on Open

Every time the plugin opens:
- Reads current variable values from the file via `figma.variables.getLocalVariablesAsync()`
- Populates both tabs with current file state
- The plugin does **not** cache values between sessions

### 5.2 No Auto-Apply

No variable is written to the Figma file until the user explicitly presses Apply. All changes inside the plugin are **preview-only** until that point.

### 5.3 Partial Apply

The plugin writes **only the variables that have changed** from the loaded values at open.
- Untouched palettes are not written
- Unchanged font selectors are not written
- Comparison is against the values read at open — not against hardcoded defaults

### 5.4 Apply Feedback States

| State | Button Behaviour |
|---|---|
| **Default** | Enabled if ≥1 value changed from loaded state |
| **Applying** | Shows spinner; inputs disabled |
| **Success** | Inline: "Changes applied successfully." Returns to default after 2s. |
| **Error** | Inline error with specific failure detail. Inputs remain accessible. |

### 5.5 Figma API Constraints

- Font availability must be checked via `figma.listAvailableFontsAsync()` before writing either font family variable
- Variable writes must use the **Figma Variables API** (`figma.variables.getLocalVariablesAsync()`, `variable.setValueForMode()`) — not the legacy Styles API
- Alpha colour variants must be written as **RGBA** — not hex strings with opacity: `{ r, g, b, a: 0.25 }`
- Bulk variable updates should be batched in a single transaction to avoid rate limiting
- All async API calls: use `getLocalVariablesAsync`, `listAvailableFontsAsync`, `setTextStyleIdAsync` — not their sync counterparts

---

## 6. Out of Scope for v1

| Not Included | Reason |
|---|---|
| Neutral, Red, Blue and other palettes | Fixed semantic values — not brand-customisable |
| Functional palette (DBIM) | Fixed across all deployments, must not be modified |
| Semantic token editing | Derived automatically from Primary — not user-configurable |
| Component token editing | Would break system integrity; out of scope permanently |
| Spacing, shadow, radius | Not in scope for v1 |
| Font size and line height editing | Fixed by UX4G spec; not configurable |
| Custom font upload | Plugin uses preset list only in v1 |
| Dark mode token editing | Not in scope for v1 |
| Library publish | Remains a manual step by the file owner |
| Multi-file sync | Plugin operates on the open file only |

---

## 7. Reference — All Variable IDs

### 7.1 Font Tokens (Base collection)

| Token | Variable ID | Default Value |
|---|---|---|
| Font Family / Primary | `VariableID:3791:9016` | `Noto Sans` |
| Font Family / Display | `VariableID: TBC ⚠️` | `Noto Sans Display` |
| Font Weights / Regular | `VariableID:3791:9028` | `Regular` |
| Font Weights / Medium | `VariableID:3791:9029` | `Medium` |
| Font Weights / SemiBold | `VariableID:3791:9030` | `SemiBold` |
| Font Weights / Bold | `VariableID:3883:3809` | `Bold` |
| Font Weights / DisplaySemiBold | `VariableID:6953:32118` | `Display SemiBold` |
| Font Weights / DisplayBold | `VariableID:6953:32119` | `Display Bold` |

### 7.2 Primary Colour Variable IDs

| Stop | Variable ID | Default Hex |
|---|---|---|
| 50 | `VariableID:8290:27` | `#F2EFFF` |
| 100 | `VariableID:8290:28` | `#DCD4FF` |
| 200 | `VariableID:8290:29` | `#C0B3FF` |
| 300 | `VariableID:8290:30` | `#A391FF` |
| 400 | `VariableID:8290:31` | `#8670FF` |
| 500 | `VariableID:8290:32` | `#6A4EFF` |
| 600 | `VariableID:8290:33` | `#4A2BC2` |
| 700 | `VariableID:8290:34` | `#3D239F` |
| 800 | `VariableID:8290:35` | `#301C7D` |
| 900 | `VariableID:8290:36` | `#24145C` |
| 950 | `VariableID:8290:37` | `#1A0E3D` |
| 50A | `VariableID:8369:4410` | `#F2EFFF @ 25%` |
| 100A | `VariableID:8369:4411` | `#DCD4FF @ 25%` |
| 200A | `VariableID:8369:4412` | `#C0B3FF @ 25%` |
| 300A | `VariableID:8369:4413` | `#A391FF @ 25%` |
| 400A | `VariableID:8369:4414` | `#8670FF @ 25%` |
| 500A | `VariableID:8369:4415` | `#6A4EFF @ 25%` |
| 600A | `VariableID:8369:4416` | `#4A2BC2 @ 25%` |
| 700A | `VariableID:8369:4417` | `#3D239F @ 25%` |
| 800A | `VariableID:8369:4418` | `#301C7D @ 25%` |
| 900A | `VariableID:8369:4419` | `#24145C @ 25%` |
| 950A | `VariableID:8369:4420` | `#1A0E3D @ 25%` |

> Secondary and Tertiary variable IDs follow the same pattern. Full list is in `Base.tokens.json`.

### 7.3 Variable Collection IDs

| Collection | ID | Used By Plugin |
|---|---|---|
| Base | `VariableCollectionId:3791:8912` | ✅ Primary read/write target |
| Color Styles | `VariableCollectionId:8318:4310` | ❌ Do not touch |
| Spacing | `VariableCollectionId:8527:1807` | ❌ Do not touch |
| Radius | `VariableCollectionId:8527:1820` | ❌ Do not touch |

---

## 8. Implementation Guide

### 8.1 Bootstrap (paste at top of every controller script)

```ts
// controller.ts
figma.showUI(__html__, { width: 420, height: 680, themeColors: true });

figma.ui.onmessage = async (msg: UIMessage) => {
  if (msg.type === 'GET_CURRENT_VALUES') {
    const values = await readCurrentValues();
    figma.ui.postMessage({ type: 'CURRENT_VALUES', payload: values });
  }
  // ... other handlers
};

async function readCurrentValues() {
  const allVars = await figma.variables.getLocalVariablesAsync();
  // ... read and return current color + font values
}
```

### 8.2 Colour Ramp Generation (OKLCH via culori)

```ts
// colorRamp.ts
import { oklch, formatHex, parse, clampChroma } from 'culori';

const STOP_LIGHTNESS: Record<string, number> = {
  '50': 0.975, '100': 0.95, '200': 0.90, '300': 0.81,
  '400': 0.69, '500': 0.56, '600': 0.46, '700': 0.37,
  '800': 0.28, '900': 0.20, '950': 0.14
};

export function generateRamp(hexInput: string): Record<string, string> {
  const base = oklch(parse(hexInput));
  if (!base) throw new Error(`Invalid hex: ${hexInput}`);

  const { c: baseChroma, h: baseHue, l: baseLightness } = base;

  // Find anchor stop based on input lightness
  const anchorStop = findClosestStop(baseLightness);

  const ramp: Record<string, string> = {};
  for (const [stop, targetL] of Object.entries(STOP_LIGHTNESS)) {
    const chromaScale = Math.min(1, targetL / 0.56); // Reduce chroma for lighter stops
    const adjusted = clampChroma({
      mode: 'oklch',
      l: targetL,
      c: baseChroma * chromaScale,
      h: baseHue
    }, 'oklch');
    ramp[stop] = formatHex(adjusted) ?? '#000000';
  }
  return ramp;
}

export function generateAlphaStops(solidRamp: Record<string, string>): Record<string, { r: number; g: number; b: number; a: number }> {
  const alpha: Record<string, { r: number; g: number; b: number; a: number }> = {};
  for (const [stop, hex] of Object.entries(solidRamp)) {
    const parsed = parse(hex);
    if (!parsed) continue;
    // culori returns 0–1 for r/g/b
    alpha[`${stop}A`] = { r: parsed.r ?? 0, g: parsed.g ?? 0, b: parsed.b ?? 0, a: 0.25 };
  }
  return alpha;
}

export function generateSecondaryFromPrimary(primaryHex: string): string {
  const base = oklch(parse(primaryHex));
  if (!base || base.h === undefined) return primaryHex;
  const shifted = { ...base, h: (base.h + 45) % 360 };
  return formatHex(shifted) ?? primaryHex;
}
```

### 8.3 WCAG Contrast Check

```ts
// wcag.ts
export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getRelativeLuminance(hex: string): number {
  const r = hexChannelToLinear(hex.slice(1, 3));
  const g = hexChannelToLinear(hex.slice(3, 5));
  const b = hexChannelToLinear(hex.slice(5, 7));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexChannelToLinear(channel: string): number {
  const v = parseInt(channel, 16) / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function wcagCheck(ramp: Record<string, string>): { pass: boolean; ratio500: number; ratio400: number } {
  const ratio500 = getContrastRatio(ramp['500'], '#FFFFFF');
  const ratio400 = getContrastRatio(ramp['400'], '#FFFFFF');
  return {
    pass: ratio500 >= 4.5,
    ratio500: Math.round(ratio500 * 10) / 10,
    ratio400: Math.round(ratio400 * 10) / 10
  };
}
```

### 8.4 Variable Write Pattern (Colors)

```ts
// colorWriter.ts
export async function writeColorPalette(
  palette: 'primary' | 'secondary' | 'tertiary',
  solidRamp: Record<string, string>,
  alphaStops: Record<string, { r: number; g: number; b: number; a: number }>
) {
  const allVars = await figma.variables.getLocalVariablesAsync();
  const IDS = palette === 'primary' ? PRIMARY_IDS
            : palette === 'secondary' ? SECONDARY_IDS
            : TERTIARY_IDS;
  const MODE_ID = await getBaseModeId();

  // Write solid stops
  for (const stop of COLOR_STOPS) {
    const variable = allVars.find(v => v.id === IDS[stop]);
    if (!variable) continue;
    const hex = solidRamp[stop];
    const rgb = hexToRgb01(hex); // { r, g, b } in 0–1 range
    variable.setValueForMode(MODE_ID, rgb);
  }

  // Write alpha stops — RGBA, NOT hex+opacity
  for (const stop of COLOR_STOPS) {
    const alphaKey = `${stop}A`;
    const variable = allVars.find(v => v.id === IDS[alphaKey]);
    if (!variable) continue;
    variable.setValueForMode(MODE_ID, alphaStops[alphaKey]);
  }
}
```

### 8.5 Font Validation and Weight Mapping

```ts
// fontMapper.ts
export async function getAvailableStyles(fontFamily: string): Promise<string[]> {
  const fonts = await figma.listAvailableFontsAsync();
  return fonts
    .filter(f => f.fontName.family === fontFamily)
    .map(f => f.fontName.style);
}

export function autoMapWeights(availableStyles: string[]): Record<string, string | null> {
  const WEIGHT_TARGETS: Record<string, string[]> = {
    Regular:          ['Regular', '400', 'Normal'],
    Medium:           ['Medium', '500'],
    SemiBold:         ['SemiBold', 'Semi Bold', '600'],
    Bold:             ['Bold', '700'],
    DisplaySemiBold:  ['Display SemiBold', 'Display Semi Bold', 'SemiBold', '600'],
    DisplayBold:      ['Display Bold', 'Bold', '700'],
  };

  const mapped: Record<string, string | null> = {};
  for (const [token, candidates] of Object.entries(WEIGHT_TARGETS)) {
    mapped[token] = candidates.find(c => availableStyles.includes(c)) ?? null;
  }
  return mapped;
}
```

### 8.6 Typography Write Pattern

```ts
// typographyWriter.ts
export async function writeTypographyTokens(
  uiFontFamily: string | null,
  displayFontFamily: string | null,
  weightMapping: Record<string, string>
) {
  const allVars = await figma.variables.getLocalVariablesAsync();
  const MODE_ID = await getBaseModeId();

  // 1. UI Font Family
  if (uiFontFamily) {
    const v = allVars.find(v => v.id === 'VariableID:3791:9016');
    v?.setValueForMode(MODE_ID, uiFontFamily);
  }

  // 2. Display Font Family
  if (displayFontFamily) {
    const displayVarId = DISPLAY_FONT_VAR_ID; // TBC — confirm from file
    const v = allVars.find(v => v.id === displayVarId);
    v?.setValueForMode(MODE_ID, displayFontFamily);
  }

  // 3. Weight tokens — in order
  const WEIGHT_VAR_IDS: Record<string, string> = {
    Regular:          'VariableID:3791:9028',
    Medium:           'VariableID:3791:9029',
    SemiBold:         'VariableID:3791:9030',
    Bold:             'VariableID:3883:3809',
    DisplaySemiBold:  'VariableID:6953:32118',
    DisplayBold:      'VariableID:6953:32119',
  };

  for (const [token, varId] of Object.entries(WEIGHT_VAR_IDS)) {
    const styleString = weightMapping[token];
    if (!styleString) continue;
    const v = allVars.find(v => v.id === varId);
    v?.setValueForMode(MODE_ID, styleString);
  }
}
```

### 8.7 Manifest

```json
{
  "name": "UX4G Customisation Plugin",
  "id": "ux4g-customisation-v1",
  "api": "1.0.0",
  "main": "dist/controller.js",
  "ui": "dist/index.html",
  "editorType": ["figma"],
  "networkAccess": { "allowedDomains": [] }
}
```

### 8.8 Key Constraints Checklist

Before writing any code, verify each constraint:

- [ ] Use `figma.variables.getLocalVariablesAsync()` — not sync version
- [ ] Write variables via `variable.setValueForMode(modeId, value)` — not legacy Styles API
- [ ] Alpha stops written as `{ r, g, b, a: 0.25 }` — not `"#RRGGBBAA"` hex strings
- [ ] All ramp generation uses OKLCH via `culori` — not HSL
- [ ] Font styles fetched from Figma API at runtime — never hardcoded
- [ ] Nothing written until Apply button explicitly pressed
- [ ] Only changed variables written (compare against loaded values)
- [ ] Font Family / Display variable ID confirmed from file before implementation
- [ ] WCAG check is informational only — never blocks Apply

---

*UX4G Design System 3.0 · Plugin Specification v1.1 · NeGD / MeitY · Figma file: `C3Kecl9nh78LLblDUn28P6`*
