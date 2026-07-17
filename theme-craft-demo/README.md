# UX4G Theme Craft Plugin — Localhost Demo

Functional prototype of the plugin running in the browser. The 420×680 plugin window floats over a Figma-canvas background image, and every interaction works in-browser (no real Figma connection).

## What's functional

**Colors tab**
- Hex inputs with live OKLCH ramp generation (11 stops, 50→950) via `culori`
- Native colour-picker integrated with each hex input
- Live WCAG 2.1 AA contrast check on the 500 stop vs #FFFFFF
- "Generate from Primary" for Secondary (+45° hue) and Tertiary (+135° hue)
- Template browser with 6 DBIM presets + 6 UX4G curated palettes
- Semantic colour preview (CTA / hover / link / focus / tints)
- Component preview (buttons, form field, badges, tinted card, link) — restyled live as you change Primary
- Per-palette **Reset to UX4G default** with confirmation
- **Apply to file** — opens summary modal, then shows a toast (no destructive action; this is a demo)

**Typography tab**
- 14-font curated UI font selector — each font name rendered in its own typeface (Google Fonts loaded)
- Separate Display font selector
- Indic-support badges (Noto Sans / Roboto)
- 6 weight tokens with auto-mapped style strings
- Type scale preview with 5 family tabs (Display / Heading / Title / Body / Label), live restyled to the selected font
- Reset typography to UX4G default
- Apply summary modal with from→to diff

## Setup

```bash
cd theme-craft-demo
npm install
npm run dev
```

Open http://localhost:5173 — Vite auto-opens it.

## Background image

Drop your background image at `public/background.png`. The CSS expects this exact path:

```
theme-craft-demo/
└── public/
    └── background.png   ← your file goes here
```

If the file is missing, the page falls back to a neutral grey (`#F5F5F5`).

## Tech

React 18 + TypeScript + Vite. `culori` for OKLCH colour math. No backend.

## What's NOT in scope for this demo

- Actually writing to a Figma file (this is a web demo, not a real Figma plugin). The Apply summary shows "X variables would be written" instead.
- Reading current values from a Figma file — the demo uses hardcoded UX4G defaults as the "loaded" state.

To turn this into a real Figma plugin, wrap the same React UI in a Figma plugin manifest and connect Apply to `figma.variables.setValueForMode()` per the spec's §8.4 / §8.6 code patterns.
