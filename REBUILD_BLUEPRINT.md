# UX4G Theme Craft 3.0 — Complete Rebuild Blueprint

**A single self-contained document for rebuilding this Figma plugin from an empty folder.**

Everything needed is here: prerequisites, the exact Figma variable contract the plugin depends on, the full scaffold commands, every source file reproduced verbatim, both deployment paths, the four new capabilities requested for 3.0, and the full list of values to change for your own identity.

The document stands alone: it does not require access to the repository to follow. The only things it cannot carry are binary assets (three PNG/SVG pairs and one background image), which already exist in this repo and are specified in §16.3 in case one ever needs recreating.

**Note on how this will actually be used.** The plan is to **update the existing plugin and the existing codebase**, not to rebuild from an empty folder. The manifest id stays as it is and the 3.0 work ships as new versions of the published plugin. §0.4 explains how to read the document for that path; §3.1 covers what keeping the registration commits you to.

---

## 0. How to use this document

### 0.1 Two kinds of content — know which you are reading

This document mixes two things, and the distinction matters:

| Marker | Meaning |
|---|---|
| **VERBATIM** | Reproduced byte-for-byte from the working 2.0 codebase. Copy it exactly. It is known to build and run. |
| **SPEC** | Describes something that does **not exist yet** — the four 3.0 capabilities you asked for. You (or an agent) implement it from the description. No working source exists to copy. |

Sections 5 through 11 are **VERBATIM**. Section 14 is **SPEC**. Everything else is guidance.

This distinction is deliberate and load-bearing: presenting unbuilt features as if they were tested source would be dishonest, and would waste your time debugging code that was invented rather than proven.

### 0.2 Recommended build order

1. §2 — install prerequisites
2. §4 — confirm your Figma file satisfies the variable contract (**do this before writing any code** — the whole plugin is built on these names)
3. §5 — scaffold the project
4. §6–§11 — create every file verbatim
5. §12–§13 — build, import into Figma, verify against the checklist in §17
6. **Only once 2.0 runs end-to-end**, start §14 (the 3.0 features)

Building the 3.0 features before 2.0 is verified will make failures ambiguous — you will not know whether a bug is in your transcription or in the new work.

### 0.3 Placeholders you must fill in

Every placeholder appears in angle brackets. The complete list, with the exact file and line where each is used, is in §15.

| Placeholder | Meaning | Example |
|---|---|---|
| `<YOUR_GH_USER>` | GitHub user or org that owns the Pages site | `my-gov-org` |
| `<YOUR_PAGES_REPO>` | Repo name serving the hosted UI | `themecraft-ui` |
| `<YOUR_DS_FILE_KEY>` | File key of your design-system source file | `C3Kecl9nh78LLblDUn28P6` |

There is deliberately **no placeholder for the plugin id**. This work continues the existing plugin registration, so the id is a fixed, known value — `1650105486933800714` — and must not be changed. See §3.1.

### 0.4 Updating the existing plugin vs. rebuilding from scratch

This document is written as a from-scratch blueprint, but the actual plan is to **evolve the existing codebase and the existing plugin registration**. Both uses are supported. Read it differently depending on which you are doing.

| You are… | How to read this document |
|---|---|
| **Updating the existing repo and plugin** (the actual plan) | Skip §5 and §6–§11 as build instructions — those files already exist on disk. Use them as a **reference and diff baseline** instead: every code block there is byte-identical to what is currently committed, so anything that differs is a change someone made outside this document. Your entry points are §4, §14, §15, §17. |
| **Rebuilding from an empty folder** | Follow §0.2 top to bottom. |

For the update path the working order is:

1. **§17** — run the checklist against the *current* build first, so you have a known-good baseline. A quirk you did not cause is much cheaper to identify before you start changing things than after.
2. **§4** — re-confirm the variable contract against the file you will test on.
3. **§14.5** — build the preflight validation first; everything else in §14 is safer with it in place.
4. **§14** — the four new capabilities, in the order given there.
5. **§15** — the values specific to this build, for the hosting migration.
6. **§17** again, then §16 to publish the new version.

---

## 1. What the product is

**UX4G Theme Craft** is a Figma plugin that re-themes the **UX4G 3.0 design system** (India's official government design system, from NeGD / MeitY) to a team's own brand colours and fonts, writing the result directly into the file's Figma **variables** and **text styles**.

The user never edits a variable by hand. They pick colours and fonts in a 420×680 plugin window, review a before → after summary, and click apply once.

**Colours.** The user picks a Primary and optionally Secondary and Tertiary. For each, the plugin generates a full 11-stop ramp (50–950) in OKLCH so the steps are perceptually even, with the **600 stop guaranteed to pass WCAG AA on white** — that stop is what the design system's brand-text and brand-button tokens alias, so anchoring it to AA is what makes the output accessible by construction rather than by luck. Ships with 6 official DBIM palettes, 42 curated palettes across 7 colour-theory categories, and a "Suggest" feature that derives a coordinated Secondary + Tertiary pair from colour-wheel harmony.

**Typography.** The user picks a default (UI) font and a display font from the fonts actually installed in the file. The plugin maps the four UI weight tokens and two display weight tokens to the closest real styles the chosen family provides, flags fallbacks, allows manual override per weight, and repoints the Display type styles.

**Apply.** One action writes both colour and typography changes, after a review dialog showing every before → after pair. Nothing is written until the user confirms.

### 1.1 Who it is for

| Audience | Why they use it |
|---|---|
| Government / department brand teams onboarding to UX4G | One-shot rebrand of the whole design system to their identity guidelines |
| UX4G implementation partners | Spin up white-labelled UX4G files per client without hand-editing tokens |
| Design-system maintainers | Iterate on palette and type decisions with live semantic and component previews |
| Developers | Generate the Figma source of truth their code variables will mirror |

The operator is assumed to be a designer, not a developer. Every change is a click or a typed hex value, and every change is reversible before apply.

### 1.2 What it deliberately does not do (in 2.0)

Scope discipline is the reason this plugin is safe to run on a real design system. In 2.0 the plugin touches **only** the Primary / Secondary / Tertiary colour ramps and the font family + weight tokens.

It does **not** touch: the Neutral, Red, Blue, Sky Blue, Cyan, Green, Lime, Yellow, Gold, Orange, Purple or Pink colour groups; any semantic token layer; any component token; the DBIM functional palette; spacing, shadow or radius; or any variable outside the Base collection.

It also never changes token → stop *mappings*. Semantic tokens alias fixed stops (for example `Text/Brand/Secondary` aliases `.../600`). The plugin changes the *value* at a stop; the wiring stays intact. That is why a rebrand cannot break the system.

§14.2 widens this scope on purpose — read the warnings there before enabling it.

---

## 2. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 20 LTS or newer | `node --version` / `npm --version` must both resolve in a fresh terminal |
| Figma **desktop** app | current | Required. The browser version cannot import a plugin from a local manifest. |
| A Figma account | any | Needed to register the plugin and get a manifest id |
| Git | any | Only if you use the hosted-UI path (§13.3) |
| A GitHub account | any | Only if you use the hosted-UI path |
| A duplicated copy of the design system file | — | See §4 |

**Windows note.** Keep the project outside OneDrive (for example `C:\dev\`). OneDrive locks files mid-sync and causes `EBUSY` failures during `npm install` and during Vite builds.

**macOS note.** The original project root was set read-only (mode 0555) as a safety measure. If you replicate that, you must `chmod u+w <root>` before any operation that creates or deletes files at the root, then restore it. This is optional and is not recommended for a fresh build — it caused repeated friction.

---

## 3. Decisions locked for this rebuild

These four were decided up front. The document is written to them.

| Decision | Choice | Consequence |
|---|---|---|
| **Depth** | Full blueprint, all source verbatim | §6–§12 contain every file in full |
| **Your changes** | Bake in the four new capabilities **and** flag all customisation points | §14 specifies the new work; §15 lists every value to change |
| **UI hosting** | Document both paths | §13.2 (inline, the base) and §13.3 (hosted UI, the optional upgrade) |
| **Plugin identity** | **Keep the existing registration** | Manifest id stays `1650105486933800714`. This work ships as new **versions** of the existing plugin, not as a separate plugin. |

### 3.1 On keeping the existing registration

**The manifest id stays exactly as it is. Do not change it.**

```json
"id": "1650105486933800714"
```

Specifically: do not regenerate it, and do not run **Plugins → Development → New plugin…** to "start clean" — that issues a *different* id and silently splits the work into a second, unrelated plugin listing with none of the existing installs.

What follows from keeping the id:

| Consequence | Detail |
|---|---|
| **Everything ships as a version bump** | The 3.0 work becomes the next version of the existing listing. Figma's version counter already includes the earlier private development versions, cannot be reset, and is not shown prominently to the public. See §16.2. |
| **Existing installs follow you** | Anyone who already has the plugin keeps it and receives the update. This is the main reason to keep the id — and it is exactly why the hosted-URL migration in §14.1 needs a grace period rather than a hard cutover. |
| **Figma review applies to each new public version** | Budget for it, and pre-clear the checklist in §16.1 rather than reacting to a rejection. |
| **Branding continuity is expected** | Keep the name `UX4G Theme Craft`, the inline UX4G logo SVG in the topbar (§10.1), and the product wording. Bump the visible `2.0` string to `3.0` once §14 lands. A published plugin that changes its name and appearance in the same release reads as a different product to people who already have it. |
| **Name authorisation is inherited, not avoided** | Publishing under a government-associated name still needs authorisation from the owning body (§16.1, item 7). Continuing an existing registration inherits that obligation rather than removing it. |

> **The one real risk in keeping the id.** It binds the new code to the already-published listing, so a regression ships to everyone who has the plugin installed. A fresh registration would have contained the blast radius; this does not. That is the trade being made for install continuity, and §17 is the mitigation — run it against a **duplicate** design-system file before publishing any version, never against a live one and never after the fact.

---

## 4. The Figma file contract — read this first

**This is the single most important section.** The plugin is entirely built on the assumption that certain variables exist under certain names. If the names do not match, the plugin opens, shows defaults, and silently writes nothing.

### 4.1 How targeting works

The plugin resolves everything **by name, never by id**. `getVarsByName()` in the sandbox builds a `Map<string, Variable>` from `figma.variables.getLocalVariablesAsync()` and every lookup goes through that map.

This is a deliberate design choice. Variable ids are per-file, so a plugin keyed to ids would only ever work on one specific file. Keying to names means the plugin works on **any duplicate** of the design system — which is exactly the use case, because users duplicate UX4G 3.0 and re-theme their copy.

The trade-off: renaming a variable in the file breaks the plugin silently. There is no schema validation. §14.5 suggests adding a preflight check.

### 4.2 Required collections

Two variable collections, matched by exact name:

| Collection name | Required for | If missing |
|---|---|---|
| `Base` | Colours and font family / weight variables | Colour apply throws `Base collection not found` |
| `Type Styles` | The Display type-style font-family aliases | Typography apply throws `Base / Type Styles collection not found` |

The plugin reads and writes `collection.defaultModeId` only. Files with multiple modes get only their default mode themed in 2.0 — §14.3 changes this.

### 4.3 Required colour variables

For each palette in `Primary`, `Secondary`, `Tertiary`, and each stop in `50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950`:

```
Colors/<Palette>/<Stop>       COLOR   e.g. Colors/Primary/600
Colors/<Palette>/<Stop>A      COLOR   e.g. Colors/Primary/600A   (alpha twin, optional)
```

That is 11 solid + 11 alpha = **22 variables per palette, 66 total**.

Notes on behaviour:

- **The `A` twins are optional.** If a twin is absent it is skipped. If present, the plugin overwrites its RGB but **preserves its existing alpha** — it reads `cur.a` and writes it back. This matters: the UX4G alpha stops sit at 25%, and regenerating them at full opacity would destroy every translucent surface in the file.
- **Missing solid stops are skipped, not created.** `if (solid) { ... }` — no variable is ever created by the colour path.
- **A palette with any missing stop reads back as `null`** from `colorRamp()`, which makes the UI fall back to `DEFAULT_RAMPS` for that palette rather than showing a partial ramp.
- The seed colour shown in the UI on open is each palette's **500** stop.

### 4.4 Required typography variables

In the `Base` collection:

| Variable name | Type | Notes |
|---|---|---|
| `Font Family/Primary` | STRING | **Required.** Apply throws `Font Family/Primary not found` if absent. |
| `Font Family/Display` | STRING | Optional. **Created by the plugin** when the display font differs from the UI font; **removed** when they converge again. |
| `Font Weights/Regular` | STRING | Optional — skipped via `?.` if absent |
| `Font Weights/Medium` | STRING | Optional |
| `Font Weights/SemiBold` | STRING | Optional |
| `Font Weights/Bold` | STRING | Optional |
| `Font Weights/DisplaySemiBold` | STRING | Optional |
| `Font Weights/DisplayBold` | STRING | Optional |

In the `Type Styles` collection, four alias variables:

```
Display/L/Font Family
Display/M/Font Family
Display/S/Font Family
Display/XS/Font Family
```

These are repointed with `figma.variables.createVariableAlias(target)` to either `Font Family/Display` (when the display font differs) or `Font Family/Primary` (when it does not). Text styles bound to them follow automatically — which is why the plugin never touches text styles directly.

`Font Family/Display` is created with `scopes = ['FONT_FAMILY']` and description `'For Display sizes (set by Theme Craft)'`.

### 4.5 Canonical UX4G default values

These are the values the plugin treats as "the UX4G default" — what the `UX4G Default` chip means, and what **Reset to UX4G default** restores.

```
Primary   seed #6A4EFF
Secondary seed #C47D00
Tertiary  seed #A66ACC

UI font       Noto Sans
Display font  Noto Sans Display  (written as family "Noto Sans" with Display optical styles)
```

Full 11-stop default ramps are in `lib/templates.ts` (§7.3), reproduced verbatim.

> **Invariant that must never break:** `DEFAULTS.secondary` must equal `DEFAULT_RAMPS.secondary['500']`. The same applies to primary and tertiary.
>
> This caused a real bug. The official secondary seed used to be `#FFA827`, but that colour fails AA at its 600 stop. The ramp was regenerated as `generateRamp('#FFA827')`, which puts 500 at `#C47D00` and 600 at `#A46800` (AA-passing), with `#FFA827` surviving higher up as a lighter tint. `DEFAULTS.secondary` was left at the old `#FFA827` — so "is this at default?" evaluated false on open, the Reset link appeared when nothing had changed, and clicking it produced a seed and ramp that disagreed. Keep the two in sync.

### 4.6 Reference — original file's variable ids

Ids from the original UX4G Design System 3.0 file. **The plugin does not use these** — they are recorded for cross-checking that your file's structure matches. They will differ in your copy.

| Collection | Id | Plugin use |
|---|---|---|
| Base | `VariableCollectionId:3791:8912` | Read + write target |
| Color Styles | `VariableCollectionId:8318:4310` | Never touched |
| Spacing | `VariableCollectionId:8527:1807` | Never touched in 2.0 (§14.2 changes this) |
| Radius | `VariableCollectionId:8527:1820` | Never touched in 2.0 (§14.2 changes this) |

| Font token | Id | Default |
|---|---|---|
| Font Family / Primary | `VariableID:3791:9016` | `Noto Sans` |
| Font Weights / Regular | `VariableID:3791:9028` | `Regular` |
| Font Weights / Medium | `VariableID:3791:9029` | `Medium` |
| Font Weights / SemiBold | `VariableID:3791:9030` | `SemiBold` |
| Font Weights / Bold | `VariableID:3883:3809` | `Bold` |
| Font Weights / DisplaySemiBold | `VariableID:6953:32118` | `Display SemiBold` |
| Font Weights / DisplayBold | `VariableID:6953:32119` | `Display Bold` |

Primary colour stops ran `VariableID:8290:27` (50) through `VariableID:8290:37` (950); alpha twins `VariableID:8369:4410` (50A) through `VariableID:8369:4420` (950A).

### 4.7 Hard constraint — never write to the source file

**The UX4G Design System 3.0 file (key `C3Kecl9nh78LLblDUn28P6`) is read-only for this plugin and for anyone working on it.**

The intended workflow is: duplicate UX4G 3.0 → run the plugin on the duplicate. Never on the original. If you use an MCP or console bridge to inspect the source file while developing, restrict yourself to reads.

Substitute your own `<YOUR_DS_FILE_KEY>` if you maintain a separate source of truth.

---

## 5. Scaffold

The repository has two levels: a plugin root holding the manifest and build output, and an app directory holding all source. Figma reads the root; npm runs inside the app directory.

```
ux4g-themecraft/                  <- plugin root (Figma imports manifest.json from here)
├── manifest.json
├── dist/                         <- build output, generated
│   ├── code.js
│   └── ui.html
└── theme-craft-demo/             <- the app (all npm commands run here)
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── gh-pages/index.html       <- generated, hosted-UI path only
    ├── public/                   <- store assets
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── styles.css
        ├── background.png
        ├── plugin/code.ts
        ├── lib/{ramp,templates,fonts,wcag,bridge}.ts
        └── components/{ColorsTab,TypographyTab,ColorPicker,Tour,ApplySummary,Previews,UX4G,Button,Icon,Tooltip}.tsx
```

> The directory name `theme-craft-demo` is a historical artefact — it began life as a browser demo before becoming the plugin UI. It is referenced in `vite.config.ts` only via `__dirname`, so renaming it is safe if you prefer something like `app/`. Nothing else depends on the name.

Commands:

```bash
mkdir -p ux4g-themecraft/theme-craft-demo/src/{lib,components,plugin}
mkdir -p ux4g-themecraft/theme-craft-demo/public
cd ux4g-themecraft/theme-craft-demo
npm init -y
npm install react@^18.3.1 react-dom@^18.3.1 culori@^4.0.1 react-colorful@^5.7.0
npm install -D typescript@^5.6.3 vite@^5.4.10 @vitejs/plugin-react@^4.3.4 \
  vite-plugin-singlefile@^2.0.3 esbuild@^0.24.0 @figma/plugin-typings@^1.108.0 \
  @types/react@^18.3.12 @types/react-dom@^18.3.1 @types/culori@^4.0.1
```

Then replace the generated `package.json` with §6.2 verbatim (the scripts are what matter) and create every remaining file from §6 onward.

### 5.1 Why each dependency is there

| Package | Why | Can it be swapped? |
|---|---|---|
| `culori` | OKLCH parsing, `formatHex`, `clampChroma`. Roughly 70 KB and the largest dependency. | **No.** Replacing it with an HSL library would visibly degrade every ramp — HSL lightness is not perceptual, so steps come out uneven and mid-tones go muddy. |
| `react-colorful` | The colour picker canvas. Small, dependency-free. | Yes, but it is 2.8 KB and already integrated. |
| `react` / `react-dom` | UI. Pinned to 18 — the code uses `StrictMode` + `createRoot` and has not been validated on 19. | Upgrading is fine but re-verify the portal-heavy components (Tooltip, ColorPicker, Tour, FontSheet). |
| `vite-plugin-singlefile` | Inlines all JS and CSS into one `index.html`. Figma requires a single self-contained UI file. | No good alternative. |
| `esbuild` | Bundles the sandbox `code.ts` to an IIFE. Figma's QuickJS sandbox has no module loader, so IIFE + `es2017` is mandatory. | Any bundler that emits ES2017 IIFE. |
| `@figma/plugin-typings` | Types for the `figma` global. | No. |

---

## 6. Configuration files (VERBATIM)

### 6.1 `manifest.json` — plugin root

Two variants. Pick one based on §13.

**Variant A — inline UI (no network, no eyedropper).** Simpler; recommended as a starting point.

```json
{
  "name": "UX4G Theme Craft",
  "id": "1650105486933800714",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": {
    "allowedDomains": ["none"],
    "reasoning": "The plugin runs entirely offline. It reads and writes only the open file's local variables."
  },
  "relaunchButtons": [
    { "command": "open", "name": "Edit theme", "multipleSelection": false }
  ]
}
```

**Variant B — hosted UI (enables the in-plugin eyedropper).** This is what the original ships. Reproduced verbatim apart from the placeholders:

```json
{
  "name": "UX4G Theme Craft",
  "id": "1650105486933800714",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": {
    "allowedDomains": ["https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://<YOUR_GH_USER>.github.io"],
    "reasoning": "The plugin UI is served as a static page from github.io so it runs in a secure browser context, which the in-plugin colour eyedropper (Web EyeDropper API) requires. No file content, selection, or personal data is ever sent to that host or anywhere else; it only serves the UI assets, and a sampled colour stays inside the plugin. fonts.googleapis.com and fonts.gstatic.com load the preview typefaces (Noto Sans family and other UI fonts) and the Material Symbols icon font used in the Type Scale preview."
  },
  "relaunchButtons": [
    { "command": "open", "name": "Edit theme", "multipleSelection": false }
  ]
}
```

Field notes, each of which was a deliberate decision:

- **`documentAccess: "dynamic-page"`** is required for the `*Async` variable APIs the sandbox uses throughout. Without it those calls throw.
- **`networkAccess.reasoning` must be honest and specific.** The original text was rewritten during a Figma review-compliance pass because an earlier version described the remote host as a "small helper page", which understated that the *entire UI* loads from it. Reviewers scrutinise remote code; accurate disclosure is what makes it acceptable. Do not soften this string.
- **No `permissions` block.** An unused `currentuser` permission was removed for least privilege. Do not add permissions you do not use — it invites review rejection.
- **No `menu` block.** Two "Reset … to UX4G defaults" menu commands were removed: they posted a `menu` message the UI never handled, so they were dead. A single-command plugin opens on click with no menu.
- **`relaunchButtons`** puts an "Edit theme" button on the file so users can reopen without the menu.
### 6.2 `theme-craft-demo/package.json` (VERBATIM)

The two scripts that matter:

- **`build:plugin`** runs Vite in `plugin` mode (which triggers the single-file inlining and the output-emitting hook in `vite.config.ts`), then bundles the sandbox with esbuild to `../dist/code.js`. The esbuild flags are not negotiable: `--format=iife` because Figma's QuickJS sandbox has no module system, and `--target=es2017` because it is not a modern JS engine.
- **`dev`** runs the plain Vite dev server on port 5173 for fast UI iteration in a browser. There is no `figma` global there, so `inFigma()` returns false and the app runs on its defaults — good for layout and styling work, useless for testing writes.

`build` (`tsc -b && vite build`) is a type-check-plus-web-build convenience and is not part of the plugin pipeline. Note that `build:plugin` does **not** type-check — run `npx tsc -b` separately if you want types enforced before shipping.

**`theme-craft-demo/package.json`**

```json
{
  "name": "theme-craft-demo",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "build:plugin": "vite build --mode plugin && esbuild src/plugin/code.ts --bundle --target=es2017 --format=iife --outfile=../dist/code.js",
    "watch:plugin": "npm run build:plugin -- --watch"
  },
  "dependencies": {
    "culori": "^4.0.1",
    "react": "^18.3.1",
    "react-colorful": "^5.7.0",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@figma/plugin-typings": "^1.108.0",
    "@types/culori": "^4.0.1",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "esbuild": "^0.24.0",
    "typescript": "^5.6.3",
    "vite": "^5.4.10",
    "vite-plugin-singlefile": "^2.0.3"
  }
}
```
### 6.3 `theme-craft-demo/tsconfig.json` (VERBATIM)

`strict: true` with `noUnusedLocals` and `noUnusedParameters` deliberately relaxed — the codebase keeps a few intentionally-unused parameters in component signatures. `noEmit` is set because Vite and esbuild do the emitting.

Note this config does **not** include `@figma/plugin-typings`. The sandbox file `src/plugin/code.ts` references the `figma` global and `Variable` / `RGBA` types; esbuild strips types without checking them, so the plugin builds regardless. If you want `tsc -b` to pass cleanly over the sandbox file, add:

```json
"types": ["@figma/plugin-typings"]
```

to `compilerOptions`. This is a latent rough edge in the original, not an intentional design.

**`theme-craft-demo/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```
### 6.4 `theme-craft-demo/index.html` (VERBATIM)

The Vite entry document. Two Google Fonts links matter:

1. A combined stylesheet loading all 18 preview typefaces at weights 400/500/600/700 — these render the font-name specimens and the Type Scale preview. Without them every specimen falls back to a system font and the picker becomes useless for judging a typeface.
2. The **Material Symbols Rounded** variable font with the full axis ranges `opsz,wght,FILL,GRAD@20..48,400..700,0..1,-25..0`. The `Icon` component sets all four axes through `font-variation-settings`, so a fixed-axis subset would silently ignore the `weight`, `filled` and `grade` props. `display=block` prevents a flash of raw ligature text (icons render as their literal name, e.g. the word "close", until the font loads).

If you take the **inline** path (§13.2) these remote fonts become the only network dependency of the UI. To be fully offline you would need to self-host both — see §14.1.4.

**`theme-craft-demo/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>UX4G Theme Craft Plugin — Demo</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Noto+Sans:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Open+Sans:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=DM+Sans:wght@400;500;700&family=Poppins:wght@400;500;600;700&family=Nunito+Sans:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Work+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&family=Public+Sans:wght@400;500;600;700&family=Figtree:wght@400;500;600;700&family=Noto+Sans+Display:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=DM+Serif+Display&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,-25..0&display=block" rel="stylesheet">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```
### 6.5 `theme-craft-demo/vite.config.ts`

**Two variants.** The verbatim original implements the hosted-UI path. The inline variant is given first because §13.2 makes it the default.

#### 6.5.1 Variant A — inline UI (SPEC, small delta from the original)

Emits the full single-file app straight to `../dist/ui.html`. No stub, no `gh-pages/` directory, no network dependency.

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'path';
import { mkdirSync, copyFileSync, existsSync } from 'fs';

const PLUGIN_DIST = resolve(__dirname, '..', 'dist');

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Inline all JS + CSS into a single ui.html (required by Figma)
    mode === 'plugin' && viteSingleFile(),
    mode === 'plugin' && {
      name: 'figma-output',
      closeBundle() {
        if (!existsSync(PLUGIN_DIST)) mkdirSync(PLUGIN_DIST, { recursive: true });
        const built = resolve(__dirname, 'dist', 'index.html');
        if (existsSync(built)) copyFileSync(built, resolve(PLUGIN_DIST, 'ui.html'));
      }
    }
  ].filter(Boolean),
  build: mode === 'plugin'
    ? {
        outDir: 'dist',
        emptyOutDir: true,
        cssCodeSplit: false,
        assetsInlineLimit: 100000000,
        chunkSizeWarningLimit: 100000000,
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
            manualChunks: undefined
          }
        }
      }
    : undefined,
  server: { port: 5173, open: true }
}));
```

The three large `build` numbers are the point of the config, and they are not arbitrary:

- **`assetsInlineLimit: 100000000`** forces every asset — including `background.png` — to be inlined as a data URI. Figma loads `ui.html` as a single file with no sibling assets, so anything left as a separate file would 404.
- **`cssCodeSplit: false`** and **`inlineDynamicImports: true`** collapse everything into one chunk so `viteSingleFile` has a single script and a single stylesheet to inline.
- **`chunkSizeWarningLimit`** just silences the resulting size warning.

The output lands around 275–410 KB, far under Figma's iframe limits. Keep an eye on it if you add dependencies.

#### 6.5.2 Variant B — hosted UI (VERBATIM — the original)

Emits **two** artefacts:

- `gh-pages/index.html` — the full inlined app, uploaded to GitHub Pages
- `../dist/ui.html` — a ~1.4 KB stub that redirects the plugin frame to the hosted URL

The stub is the whole trick. Read §13.3 for why it exists before deciding to use it.

Three details in the stub that are each solving a real problem:

- **`?v=` + `Date.now()` computed at runtime**, not at build time. GitHub Pages caches for roughly 10 minutes; a build-time cache-buster would go stale between the build and the user's next open. Computing it in the stub means every single plugin launch fetches fresh, so a UI redeploy takes effect immediately with no reimport in Figma.
- **A `fetch(..., {mode:'no-cors', cache:'no-store'})` pre-check before `location.replace`.** If the redirect fired blind and the host were unreachable, the user would get a blank frame. The pre-check keeps the stub's script alive so it can swap in a readable offline message instead. Figma's review guidelines require notifying users when functionality is unavailable offline.
- **A 10-second timeout** guarding the pre-check, so a hanging request degrades to the offline message rather than an indefinite "Loading…".

`HOSTED_UI_URL` on line 14 is the single most important line to change — see §15.

**`theme-craft-demo/vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'path';
import { mkdirSync, copyFileSync, existsSync, writeFileSync } from 'fs';

// Plugin build outputs:
//  • gh-pages/index.html  — the FULL inlined app, to upload to the https host.
//  • ../dist/ui.html      — a tiny STUB (manifest target) that redirects the
//    plugin frame to the hosted app. Serving the UI from https makes the plugin
//    frame a SECURE CONTEXT (its only ancestor is figma.com), so the Web
//    EyeDropper works in-plugin. (Inline srcdoc UI is a non-secure null origin.)
const PLUGIN_DIST = resolve(__dirname, '..', 'dist');
const HOSTED_UI_URL = 'https://akarshanchauhan.github.io/ux4g-themecraft-2.0/';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Inline all JS + CSS into a single ui.html (required by Figma)
    mode === 'plugin' && viteSingleFile(),
    // After build: emit the hosted app + the redirect stub.
    mode === 'plugin' && {
      name: 'figma-output',
      closeBundle() {
        if (!existsSync(PLUGIN_DIST)) mkdirSync(PLUGIN_DIST, { recursive: true });
        const built = resolve(__dirname, 'dist', 'index.html');

        // 1. Full inlined app → gh-pages/index.html (upload this to GitHub Pages).
        const hostedDir = resolve(__dirname, 'gh-pages');
        if (!existsSync(hostedDir)) mkdirSync(hostedDir, { recursive: true });
        if (existsSync(built)) copyFileSync(built, resolve(hostedDir, 'index.html'));

        // 2. Local stub (manifest target) → redirects the plugin frame to the
        //    hosted app. The ?v= is computed at RUNTIME (Date.now() in the stub),
        //    so every plugin open fetches fresh and never serves a stale UI from
        //    GitHub Pages' 10-min cache — no reimport needed after a redeploy.
        //    A connectivity pre-check keeps this script alive so we can show a
        //    friendly offline message instead of a blank frame if the host is
        //    unreachable (Figma review: notify users when functionality is offline).
        const stub =
          '<!doctype html><html><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<style>html,body{margin:0;height:100%;background:transparent;' +
          'font-family:Inter,-apple-system,system-ui,sans-serif}' +
          '#m{display:flex;align-items:center;justify-content:center;height:100%;' +
          'box-sizing:border-box;padding:24px;text-align:center;font-size:12px;' +
          'line-height:1.55;color:var(--figma-color-text,#333333)}</style></head>' +
          '<body><div id="m">Loading Theme Craft…</div><script>' +
          '(function(){var url=' + JSON.stringify(HOSTED_UI_URL + '?v=') + '+Date.now();var done=false;' +
          'function offline(){if(done)return;done=true;document.getElementById("m").innerHTML=' +
          '"Theme Craft couldn\\u2019t connect.<br><br>It needs an internet connection to load.' +
          ' Please reconnect and reopen the plugin.";}' +
          'var t=setTimeout(offline,10000);' +
          'fetch(url,{mode:"no-cors",cache:"no-store"}).then(function(){if(done)return;done=true;' +
          'clearTimeout(t);location.replace(url);}).catch(function(){clearTimeout(t);offline();});})();' +
          '</script></body></html>';
        writeFileSync(resolve(PLUGIN_DIST, 'ui.html'), stub);
      }
    }
  ].filter(Boolean),
  build: mode === 'plugin'
    ? {
        outDir: 'dist',
        emptyOutDir: true,
        cssCodeSplit: false,
        assetsInlineLimit: 100000000,
        chunkSizeWarningLimit: 100000000,
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
            manualChunks: undefined
          }
        }
      }
    : undefined,
  server: { port: 5173, open: true }
}));
```
### 6.6 `.gitignore` — plugin root (VERBATIM)

Note that `dist/` at the **root** is intentionally **not** ignored — Figma imports from it, so it is committed. Only `theme-craft-demo/dist/` (Vite's intermediate output) is ignored.

**`.gitignore`**

```gitignore
# Dependencies
node_modules/
theme-craft-demo/node_modules/

# Build output (regenerated by npm run build:plugin)
theme-craft-demo/dist/

# Claude / AI agent config
.claude/
theme-craft-demo/.claude/

# OS files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/

# Env
.env
.env.local

# TypeScript build info
*.tsbuildinfo
```

---

## 7. Source — `src/lib/` (VERBATIM)

Five modules, no React, no DOM beyond `window` in `bridge.ts`. This is where all the real logic lives; the components are presentation over these.

Create them in dependency order: `wcag.ts` → `ramp.ts` → `templates.ts`, then `fonts.ts` and `bridge.ts` (independent).

### 7.1 `src/lib/wcag.ts` (VERBATIM)

WCAG 2.1 relative-luminance and contrast-ratio maths. Straight from the spec formula: linearise each channel with the 0.03928 threshold, weight 0.2126 / 0.7152 / 0.0722, then `(lighter + 0.05) / (darker + 0.05)`.

`wcagCheck` is exported and currently unused by the shipping UI — the badge it was written for was replaced by the in-ramp `AA` marker. Keep it; it is the natural place to hang the preflight checks in §14.5.

**`theme-craft-demo/src/lib/wcag.ts`**

```ts
function hexChannelToLinear(channel: string): number {
  const v = parseInt(channel, 16) / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function getRelativeLuminance(hex: string): number {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = hexChannelToLinear(h.slice(0, 2));
  const g = hexChannelToLinear(h.slice(2, 4));
  const b = hexChannelToLinear(h.slice(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export type WcagResult = {
  kind: 'pass' | 'warn';
  text: string;
  ratio500: number;
  ratio400: number;
};

export function wcagCheck(ramp500: string, ramp400: string): WcagResult {
  const r500 = Math.round(contrastRatio(ramp500, '#FFFFFF') * 10) / 10;
  const r400 = Math.round(contrastRatio(ramp400, '#FFFFFF') * 10) / 10;
  const pass = r500 >= 4.5;
  return {
    kind: pass ? 'pass' : 'warn',
    text: pass
      ? `AA pass (500: ${r500}:1)`
      : `AA warning — 500 stop at ${r500}:1. Consider adjusting.`,
    ratio500: r500,
    ratio400: r400
  };
}
```
### 7.2 `src/lib/ramp.ts` (VERBATIM) — the heart of the product

417 lines and the most important file in the project. Four separate engines live here. Read this section before the code; the code is dense and the *reasoning* is not obvious from it.

#### 7.2.1 `generateRamp(hex)` — AA-anchored 11-stop ramps

The problem: given any brand colour, produce 11 stops that look like a deliberate, even scale **and** guarantee that the 600 stop passes WCAG AA on white.

Why 600 specifically: the UX4G semantic layer aliases `.../600` for brand text and brand button fills (`Text/Brand/Secondary`, `Text/Brand/Tertiary`, `Icon/Brand/Secondary/Default`, and the primary button fill). If 600 fails AA, brand text on white fails AA everywhere in the system. Anchoring 600 makes accessibility structural rather than something the user has to check.

The algorithm:

1. Parse to OKLCH via culori. OKLCH is used throughout because its lightness axis is perceptually uniform — equal lightness steps look equal, which HSL cannot deliver.
2. Binary-search (24 iterations) for `lAA`, the **lightest** lightness at which the brand's hue and chroma still clear `AA_ON_WHITE = 4.6`. Contrast rises monotonically as lightness falls, so the boundary is well-defined. The target is 4.6 rather than 4.5 to leave headroom for the chroma easing in step 5 and for 6-digit hex quantisation.
3. `l600 = clamp(min(brandL, lAA), 0.30, 0.62)`. Read that as: **darken only as much as AA requires, and no more**. A brand colour that already passes stays exactly where it is. The clamp keeps 600 inside a sane button-fill range.
4. Remap the fixed `STOP_LIGHTNESS` easing curve so 600 lands on `l600` while 50 and 950 stay anchored — two linear remaps, one for the light half and one for the dark half. This keeps the scale smooth and monotonic while pinning it to the brand.
5. Ease chroma down at the extremes: `chromaScale = 1 - |l - 0.56| * 0.55`. Without this, very light and very dark stops go neon. With it, they read as tints and shades of the same colour. Then `clampChroma(..., 'oklch')` pulls anything out of sRGB gamut back in.

The fixed lightness curve:

```
50  0.975    100 0.945    200 0.890    300 0.810    400 0.690
500 0.560    600 0.460    700 0.370    800 0.280    900 0.200    950 0.140
```

**A question this design provokes, and the answer.** Pick a light colour like `#F6A115` (2.1:1 on white — nowhere near AA) and 600 comes back notably darker than the seed. That is correct: it is the *minimal* darkening that reaches AA, and because the curve is smooth, a light seed necessarily puts the usable stops below it. Alternative stop-placement modes were considered and explicitly rejected in favour of keeping the smooth, AA-safe behaviour. Do not "fix" this.

#### 7.2.2 `rampFromDbimSteps(steps)` — DBIM compliance

DBIM palettes ship as exactly **5 official swatches**. Those five hexes are mandated, so a generated ramp that merely approximates them would not be DBIM-compliant.

This function builds an 11-stop ramp that **contains all five verbatim**:

1. Convert the five to OKLCH and sort darkest → lightest.
2. Pin each to the stop whose target lightness is nearest, subject to two constraints: strictly decreasing index as swatches get lighter (order-preserving), and `minIdx = n - 1 - i` so later swatches still have room.
3. For unpinned stops, interpolate chroma linearly and hue along the **shortest arc** (`lerpHue`, which handles the 360° wrap) between the neighbouring pins, evaluated at that stop's standard lightness. Stops beyond the outermost pins extrapolate from the nearest pin's chroma and hue.

The result: the five official colours appear exactly, at plausible positions, inside a smooth 11-stop scale.

#### 7.2.3 The accent-harmony engine

Secondary and Tertiary are **accents** — distinct from Primary but harmonically related. Rather than hard-coding hue offsets, this generates candidates from classic colour-wheel harmony templates and scores them.

The templates (Itten's harmony rules, realised on the OKLCH hue circle so the spacing is perceptual):

| Type | Offsets from Primary | Weight | Character |
|---|---|---|---|
| Analogous | +30, −30 | 0.74 | Subtle, cohesive |
| Complementary | +180 | 0.92 | Maximum contrast |
| Split Complementary | +150, +210 | 0.88 | Strong but balanceable |
| Triadic | +120, +240 | 0.85 | Vibrant, balanced |
| Tetradic | +90, +270 | 0.78 | Rich, expressive |

Each hue gets three lightness/chroma variants, and every candidate is scored by a four-component model (loosely after Ou & Luo's two-colour harmony work):

```
score = 100 × (0.45·hue + 0.25·lightness + 0.20·chroma + 0.10·contrast)
```

- **hue** — the template's intrinsic weight
- **lightness** — peaks at a difference of ~0.17 OKLCH from Primary; too little reads muddy, too much breaks the relationship
- **chroma** — rewards being "in family" with Primary's chroma
- **contrast** — rewards usable contrast on white, normalised 1 → 4.5

Scoring runs against the **gamut-clamped realised colour**, not the requested one, so a candidate that clipped badly is judged on what it actually became.

`generateSecondaryFromPrimary` takes the best Complementary or Split-Complementary; `generateTertiaryFromPrimary` takes the best Triadic or Tetradic.

#### 7.2.4 Moods — coordinated pairs

The single-colour functions above can produce a Secondary and a Tertiary that clash with *each other*, because each is only scored against Primary. `suggestAccentPairs` fixes that by generating both from **one** scheme, so Primary + Secondary + Tertiary form a genuine figure on the wheel.

Five moods, each a scheme plus a chroma/lightness character:

| Mood | Scheme | Sec / Tert offset | Chroma × | L target |
|---|---|---|---|---|
| Calm | Analogous | +30 / −30 | 0.62 | 0.58 |
| Balanced | Split Complementary | +150 / +210 | 0.95 | 0.55 |
| Bold | Complementary | +180 / +150 | 1.20 | 0.52 |
| Vibrant | Triadic | +120 / +240 | 1.25 | 0.60 |
| Expressive | Tetradic | +90 / +270 | 1.15 | 0.56 |

`buildAccent` optionally darkens in 0.025 steps until AA is met (floor 0.30) when `aaOnly` is set. The UI does not currently expose that toggle; the parameter is wired and ready.

`schemeAccents` maps the curated-template categories onto these moods so a template labelled "Triadic" genuinely *is* triadic. Monochromatic is not a mood, so it has its own same-hue tint logic (two progressively lighter, slightly desaturated tints).

**`theme-craft-demo/src/lib/ramp.ts`**

```ts
import { oklch, formatHex, parse, clampChroma } from 'culori';
import { contrastRatio } from './wcag';

export const STOPS = ['50','100','200','300','400','500','600','700','800','900','950'] as const;
export type Stop = typeof STOPS[number];

const STOP_LIGHTNESS: Record<Stop, number> = {
  '50':  0.975,
  '100': 0.945,
  '200': 0.890,
  '300': 0.810,
  '400': 0.690,
  '500': 0.560,
  '600': 0.460,
  '700': 0.370,
  '800': 0.280,
  '900': 0.200,
  '950': 0.140
};

export type Ramp = Record<Stop, string>;

export function isValidHex(s: string): boolean {
  return /^#?[0-9a-fA-F]{6}$/.test(s.trim());
}

export function normalizeHex(s: string): string {
  const t = s.trim();
  return t.startsWith('#') ? t.toUpperCase() : ('#' + t).toUpperCase();
}

// The "600" stop is the primary button fill (white text on it), so it must clear
// WCAG AA (4.5:1) on white. Small margin above 4.5 so it still passes after the
// stop's chroma easing + 6-digit hex quantization.
const AA_ON_WHITE = 4.6;

export function generateRamp(hexInput: string): Ramp {
  const base = oklch(parse(hexInput));
  if (!base) throw new Error(`Invalid hex: ${hexInput}`);

  const baseChroma = base.c ?? 0.1;
  const baseHue = base.h ?? 0;
  const brandL = base.l ?? 0.5;

  // The brand's hue+chroma rendered at a given lightness (gamut-clamped) → hex.
  const colorAt = (l: number): string =>
    (formatHex(clampChroma({ mode: 'oklch', l, c: baseChroma, h: baseHue }, 'oklch')) ?? '#000000');

  // Lightest lightness whose colour still passes AA white-text (contrast rises as L
  // falls, so binary-search the boundary). This is the *minimal* darkening for AA.
  let lo = 0.05, hi = 0.95;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(colorAt(mid), '#FFFFFF') >= AA_ON_WHITE) lo = mid; else hi = mid;
  }
  const lAA = lo;
  // 600 = the brand darkened ONLY as far as needed: if it already passes AA, keep
  // it as-is; otherwise darken to the AA boundary. Clamped to a sane button range.
  const l600 = Math.max(0.30, Math.min(0.62, Math.min(brandL, lAA)));

  // Remap the fixed easing curve so 600 lands at l600, with 50 and 950 anchored —
  // keeps the scale smooth + monotonic while staying anchored to the brand colour.
  const L50 = STOP_LIGHTNESS['50'], L600 = STOP_LIGHTNESS['600'], L950 = STOP_LIGHTNESS['950'];
  const lightnessFor = (stop: Stop): number => {
    const o = STOP_LIGHTNESS[stop];
    return o >= L600
      ? l600 + ((o - L600) / (L50 - L600)) * (L50 - l600)        // 600 → 50  (lighter)
      : L950 + ((o - L950) / (L600 - L950)) * (l600 - L950);     // 950 → 600 (darker)
  };

  const ramp = {} as Ramp;
  for (const stop of STOPS) {
    const l = lightnessFor(stop);
    // Ease chroma down only at the extremes so mid/dark stops stay vivid shades of
    // the brand (not muddy/brown), then gamut-clamp.
    const chromaScale = 1 - Math.abs(l - 0.56) * 0.55;
    const adjusted = clampChroma({ mode: 'oklch', l, c: baseChroma * chromaScale, h: baseHue }, 'oklch');
    ramp[stop] = (formatHex(adjusted) ?? '#000000').toUpperCase();
  }
  return ramp;
}

// Shortest-arc hue interpolation (degrees).
function lerpHue(a: number, b: number, t: number): number {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return (((a + d * t) % 360) + 360) % 360;
}

/**
 * Build an 11-stop ramp that contains the official DBIM swatches EXACTLY, so the
 * result is DBIM-compliant. `steps` are the 5 official hexes (dark→light). Each
 * swatch is pinned at the stop whose target lightness is nearest to it (distinct,
 * order-preserving); the remaining stops are interpolated in OKLCH (chroma + hue)
 * at our standard stop lightnesses, extrapolating the ends from the nearest pin.
 */
export function rampFromDbimSteps(steps: string[]): Ramp {
  const stopList = STOPS;
  const lch = steps.map((s) => {
    const o = oklch(parse(s));
    return { l: o?.l ?? 0, c: o?.c ?? 0, h: o?.h ?? 0, hex: normalizeHex(s) };
  }).sort((a, b) => a.l - b.l); // darkest → lightest

  const n = lch.length;
  // Assign each swatch to a stop index (0 = '50' lightest … 10 = '950' darkest),
  // strictly decreasing as swatches get lighter, leaving room for the rest.
  const pinnedHex = new Map<number, string>();
  const pinnedLCH = new Map<number, { c: number; h: number }>();
  let prev = stopList.length;
  for (let i = 0; i < n; i++) {
    let best = 0, bestD = Infinity;
    for (let k = 0; k < stopList.length; k++) {
      const d = Math.abs(STOP_LIGHTNESS[stopList[k]] - lch[i].l);
      if (d < bestD) { bestD = d; best = k; }
    }
    let idx = Math.min(best, prev - 1);   // strictly below the previous pin
    const minIdx = n - 1 - i;             // keep room for the remaining swatches
    if (idx < minIdx) idx = minIdx;
    pinnedHex.set(idx, lch[i].hex);
    pinnedLCH.set(idx, { c: lch[i].c, h: lch[i].h });
    prev = idx;
  }
  const pinIdx = [...pinnedLCH.keys()].sort((a, b) => a - b);

  const ramp = {} as Ramp;
  for (let k = 0; k < stopList.length; k++) {
    const stop = stopList[k];
    const exact = pinnedHex.get(k);
    if (exact) { ramp[stop] = exact; continue; }
    let lo = -1, hi = -1;
    for (const p of pinIdx) { if (p < k) lo = p; else if (hi < 0) hi = p; }
    let c: number, h: number;
    if (lo >= 0 && hi >= 0) {
      const t = (k - lo) / (hi - lo);
      const a = pinnedLCH.get(lo)!, b = pinnedLCH.get(hi)!;
      c = a.c + (b.c - a.c) * t;
      h = lerpHue(a.h, b.h, t);
    } else {
      const src = pinnedLCH.get(lo >= 0 ? lo : hi)!;
      c = src.c; h = src.h;
    }
    const adjusted = clampChroma({ mode: 'oklch', l: STOP_LIGHTNESS[stop], c, h }, 'oklch');
    ramp[stop] = (formatHex(adjusted) ?? '#000000').toUpperCase();
  }
  return ramp;
}

/* ============================================================================
 * Accent-colour harmony engine
 * ----------------------------------------------------------------------------
 * Secondary & Tertiary are ACCENT colours: distinct from Primary but
 * harmonically related to it. Rather than hard-coded hue offsets, candidates
 * are generated from the classic colour-wheel harmony templates (Itten /
 * Adobe Color "harmony rules"), realised in OKLCH so the hue circle is
 * perceptually uniform, then scored with a three-component harmony model
 * (chroma · lightness · hue) inspired by Ou & Luo's two-colour harmony work.
 *   - Itten, "The Art of Colour" — complementary / split / triadic / tetradic
 *   - Ou & Luo (2006), "A colour harmony model for two-colour combinations"
 * ==========================================================================*/

export type HarmonyType =
  | 'Analogous'
  | 'Complementary'
  | 'Split Complementary'
  | 'Triadic'
  | 'Tetradic';

type HarmonyTemplate = {
  type: HarmonyType;
  offsets: number[];   // hue rotations (deg) from Primary that define this harmony
  weight: number;      // intrinsic harmony strength of the template (0–1)
  blurb: string;
};

// Hue rotations measured on the OKLCH hue circle (perceptual), not HSL.
const HARMONY_TEMPLATES: HarmonyTemplate[] = [
  { type: 'Analogous',           offsets: [30, -30],  weight: 0.74, blurb: 'Sits beside Primary on the wheel: subtle, cohesive accent.' },
  { type: 'Complementary',       offsets: [180],      weight: 0.92, blurb: 'Directly opposite Primary: maximum contrast, bold pairing.' },
  { type: 'Split Complementary', offsets: [150, 210], weight: 0.88, blurb: "Either side of Primary's complement: strong but easy to balance." },
  { type: 'Triadic',             offsets: [120, 240], weight: 0.85, blurb: 'Evenly spaced from Primary: vibrant and balanced.' },
  { type: 'Tetradic',            offsets: [90, 270],  weight: 0.78, blurb: 'Square spacing from Primary: rich, expressive accent.' }
];

// Lightness / chroma variants generated at each harmonic hue, giving the
// scorer a pool to choose from. Accent lightness is kept in the usable band.
const LC_VARIANTS: { l: number; cMul: number }[] = [
  { l: 0.58, cMul: 1.00 },
  { l: 0.50, cMul: 1.06 },
  { l: 0.64, cMul: 0.88 }
];

type AltOpts = { l: number; c: number; h: number };
function makeHex(opts: AltOpts): string {
  const clamped = clampChroma({ mode: 'oklch', l: opts.l, c: opts.c, h: ((opts.h % 360) + 360) % 360 }, 'oklch');
  return (formatHex(clamped) ?? '#000000').toUpperCase();
}

// Smallest angular distance between two hues, 0–180.
function hueDelta(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

type ScoredCandidate = {
  hex: string;
  harmony: HarmonyType;
  templateWeight: number;
  l: number;
  c: number;
  h: number;
  dL: number;       // lightness distance from Primary
  dC: number;       // chroma distance from Primary
  contrast: number; // WCAG ratio on white
  score: number;    // base harmony score 0–100
};

// Build the full candidate pool across every harmony template, scored by the
// three-component harmony model (relative to Primary).
function buildPool(primaryHex: string): ScoredCandidate[] {
  const base = oklch(parse(primaryHex));
  if (!base) return [];
  const ph = base.h ?? 0;
  const pl = base.l ?? 0.56;
  const pc = base.c ?? 0.15;
  const accentC = Math.max(0.06, Math.min(0.24, pc));

  const seen = new Set<string>();
  const pool: ScoredCandidate[] = [];

  for (const tpl of HARMONY_TEMPLATES) {
    for (const off of tpl.offsets) {
      for (const v of LC_VARIANTS) {
        const hex = makeHex({ l: v.l, c: accentC * v.cMul, h: ph + off });
        if (seen.has(hex)) continue;
        seen.add(hex);

        // Score against the *realised* (gamut-clamped) colour for accuracy.
        const real = oklch(parse(hex))!;
        const rl = real.l ?? v.l;
        const rc = real.c ?? accentC;
        const rh = real.h ?? ph;

        const dL = Math.abs(rl - pl);
        const dC = Math.abs(rc - pc);

        // Hue effect — intrinsic strength of the harmony template.
        const hHue = tpl.weight;
        // Lightness effect — peaks at a moderate difference (~0.17 in OKLCH);
        // too little reads as muddy, too much breaks the relationship.
        const hLight = clamp01(1 - Math.abs(dL - 0.17) / 0.17);
        // Chroma effect — accent feels "in family" when its chroma is close
        // to Primary's; large mismatches feel disconnected.
        const hChroma = clamp01(1 - dC / 0.15);
        // Accessibility — reward usable contrast on white (1 → 4.5 normalised).
        const contrast = Math.round(contrastRatio(hex, '#FFFFFF') * 10) / 10;
        const hContrast = clamp01((contrast - 1) / (4.5 - 1));

        const score = Math.round(
          100 * (0.45 * hHue + 0.25 * hLight + 0.20 * hChroma + 0.10 * hContrast)
        );

        pool.push({ hex, harmony: tpl.type, templateWeight: tpl.weight, l: rl, c: rc, h: rh, dL, dC, contrast, score });
      }
    }
  }
  return pool;
}

// System-suggested Secondary: best-scoring complement / split-complement —
// the classic strong accent opposite Primary.
export function generateSecondaryFromPrimary(primaryHex: string): string {
  const pool = buildPool(primaryHex)
    .filter(c => c.harmony === 'Complementary' || c.harmony === 'Split Complementary')
    .sort((a, b) => b.score - a.score);
  return pool[0]?.hex ?? primaryHex;
}

// Tertiary: best-scoring triadic / tetradic — a third accent that forms a
// harmonic figure with Primary (and, by construction, the Secondary).
export function generateTertiaryFromPrimary(primaryHex: string): string {
  const pool = buildPool(primaryHex)
    .filter(c => c.harmony === 'Triadic' || c.harmony === 'Tetradic')
    .sort((a, b) => b.score - a.score);
  return pool[0]?.hex ?? primaryHex;
}

/* ====== Coordinated accent pairs (Secondary + Tertiary together) ===========
 * Secondary and Tertiary are generated as a *set* from one harmony scheme, so
 * Primary → Secondary → Tertiary form a genuine figure on the wheel (a triad,
 * tetrad, split-complement, etc.) and the two accents are guaranteed distinct
 * from each other — not just from Primary.
 *
 * "Mood" is the user-facing label; each maps 1:1 to a harmony scheme plus a
 * chroma/lightness character.
 * ==========================================================================*/

export type Mood = 'Calm' | 'Balanced' | 'Bold' | 'Vibrant' | 'Expressive';
export const MOODS_ORDER: Mood[] = ['Calm', 'Balanced', 'Bold', 'Vibrant', 'Expressive'];

type MoodSpec = {
  scheme: HarmonyType;
  secOffset: number;   // Secondary hue rotation from Primary (deg)
  tertOffset: number;  // Tertiary hue rotation from Primary (deg)
  chromaMul: number;   // accent chroma relative to Primary's
  lTarget: number;     // accent lightness target (OKLCH)
  reason: string;
};

const MOOD_SPEC: Record<Mood, MoodSpec> = {
  Calm:       { scheme: 'Analogous',           secOffset: 30,  tertOffset: -30, chromaMul: 0.62, lTarget: 0.58, reason: 'Analogous accents either side of Primary: soft, cohesive, understated.' },
  Balanced:   { scheme: 'Split Complementary', secOffset: 150, tertOffset: 210, chromaMul: 0.95, lTarget: 0.55, reason: "Split-complementary accents flanking Primary's opposite: confident but easy to balance." },
  Bold:       { scheme: 'Complementary',       secOffset: 180, tertOffset: 150, chromaMul: 1.20, lTarget: 0.52, reason: 'Complementary accents opposite Primary: high contrast, strong, decisive.' },
  Vibrant:    { scheme: 'Triadic',             secOffset: 120, tertOffset: 240, chromaMul: 1.25, lTarget: 0.60, reason: 'Triadic accents evenly spaced from Primary: fresh, energetic, lively.' },
  Expressive: { scheme: 'Tetradic',            secOffset: 90,  tertOffset: 270, chromaMul: 1.15, lTarget: 0.56, reason: 'Tetradic accents at square spacing from Primary: rich, varied, artistic.' }
};

export const MOOD_REASONS: Record<Mood, string> =
  Object.fromEntries(MOODS_ORDER.map(m => [m, MOOD_SPEC[m].reason])) as Record<Mood, string>;

export type AccentPair = {
  mood: Mood;
  scheme: HarmonyType;
  secondary: string;
  tertiary: string;
  secondaryContrast: number;
  tertiaryContrast: number;
  secondaryAA: boolean;
  tertiaryAA: boolean;
  reason: string;
};

// Build a single accent at a hue offset; when aaOnly is set, darken until it
// clears WCAG AA (4.5:1) on white, down to a sensible lightness floor.
function buildAccent(ph: number, baseChroma: number, lTarget: number, offset: number, aaOnly: boolean): { hex: string; contrast: number } {
  let l = lTarget;
  let hex = makeHex({ l, c: baseChroma, h: ph + offset });
  let cr = contrastRatio(hex, '#FFFFFF');
  if (aaOnly) {
    while (cr < 4.5 && l > 0.30) {
      l -= 0.025;
      hex = makeHex({ l, c: baseChroma, h: ph + offset });
      cr = contrastRatio(hex, '#FFFFFF');
    }
  }
  return { hex, contrast: Math.round(cr * 10) / 10 };
}

/**
 * Suggest one coordinated Secondary + Tertiary pair per mood (5 total),
 * each derived from a single harmony scheme so the trio is genuinely balanced.
 */
export function suggestAccentPairs(primaryHex: string, opts: { aaOnly?: boolean } = {}): AccentPair[] {
  const base = oklch(parse(primaryHex));
  if (!base) return [];
  const ph = base.h ?? 0;
  const pc = base.c ?? 0.15;
  const aaOnly = !!opts.aaOnly;

  return MOODS_ORDER.map(mood => {
    const spec = MOOD_SPEC[mood];
    const baseChroma = Math.max(0.05, Math.min(0.22, pc * spec.chromaMul));
    const sec = buildAccent(ph, baseChroma, spec.lTarget, spec.secOffset, aaOnly);
    const ter = buildAccent(ph, baseChroma, spec.lTarget, spec.tertOffset, aaOnly);
    return {
      mood,
      scheme: spec.scheme,
      secondary: sec.hex,
      tertiary: ter.hex,
      secondaryContrast: sec.contrast,
      tertiaryContrast: ter.contrast,
      secondaryAA: sec.contrast >= 4.5,
      tertiaryAA: ter.contrast >= 4.5,
      reason: spec.reason
    };
  });
}

/* ====== Scheme accents for curated templates =============================
 * Derives a Secondary + Tertiary pair from a Primary using the SAME harmony
 * math as the Suggest feature, so a template labelled "Triadic" genuinely
 * shows a triadic trio. Monochromatic isn't a Suggest mood, so it has its own
 * same-hue tint logic.
 * ========================================================================*/

export type TemplateScheme = 'Analogous' | 'Complementary' | 'Triadic' | 'Monochromatic';

const SCHEME_TO_MOOD: Record<Exclude<TemplateScheme, 'Monochromatic'>, Mood> = {
  Analogous: 'Calm',        // +30° / −30°
  Complementary: 'Bold',    // +180° / +150°
  Triadic: 'Vibrant'        // +120° / +240°
};

// Monochromatic: two progressively lighter, slightly desaturated tints at the Primary's hue.
function monoAccents(primaryHex: string): { secondary: string; tertiary: string } {
  const base = oklch(parse(primaryHex));
  if (!base) return { secondary: primaryHex, tertiary: primaryHex };
  const h = base.h ?? 0;
  const c = base.c ?? 0.1;
  return {
    secondary: makeHex({ l: 0.62, c: Math.min(0.20, c * 0.90), h }),
    tertiary:  makeHex({ l: 0.80, c: Math.min(0.15, c * 0.70), h })
  };
}

export function schemeAccents(primaryHex: string, scheme: TemplateScheme): { secondary: string; tertiary: string } {
  if (scheme === 'Monochromatic') return monoAccents(primaryHex);
  const mood = SCHEME_TO_MOOD[scheme];
  const pair = suggestAccentPairs(primaryHex).find(p => p.mood === mood);
  return pair
    ? { secondary: pair.secondary, tertiary: pair.tertiary }
    : { secondary: primaryHex, tertiary: primaryHex };
}
```
### 7.3 `src/lib/templates.ts` (VERBATIM) — palettes and defaults

Three exports and one invariant.

**`DBIM`** — the 6 official DBIM palettes, each as its 5 mandated swatches (dark → light): Burgundy, Purple, Blue, Green, Chrome Yellow, Cinnamon Red. Expanded to 11 stops on selection by `rampFromDbimSteps`.

**`CURATED_CATEGORIES`** — 7 categories × 6 palettes = 42 curated templates.

Note the split in how they are built. Warm, Cold and Neutral are hand-picked temperature families and keep their literal hex values — they make no harmony claim. Monochromatic, Analogous, Complementary and Triadic are built by the `gen()` helper, which derives Secondary and Tertiary from the Primary through `schemeAccents`. That means a palette filed under "Triadic" is *actually* triadic rather than merely labelled so. If you add categories, follow the same rule: claim a harmony only if you derive it.

**`DEFAULTS` and `DEFAULT_RAMPS`** — the canonical UX4G values, read verbatim out of the live design-system file. They are used for: the seed values in the browser demo, the "UX4G Default" chip test, what **Reset to UX4G default** restores, and as a fallback whenever a palette's ramp cannot be read from the file.

> **The invariant again, because it has bitten before:** `DEFAULTS.<palette>` must equal `DEFAULT_RAMPS.<palette>['500']` for all three. See §4.5.

The plugin uses `DEFAULT_RAMPS` **verbatim** — it never regenerates the official defaults. `officialOrGen()` in `App.tsx` checks whether a colour is sitting at the UX4G default and, if so, hands back the official ramp untouched rather than running `generateRamp` on it. This guarantees an untouched palette round-trips exactly.


**`theme-craft-demo/src/lib/templates.ts`**

```ts
import { schemeAccents, type TemplateScheme } from './ramp';

// DBIM palettes are the 5 official swatches (dark→light) from the DBIM source.
// On apply they expand into an 11-stop ramp that contains all 5 exactly
// (see ramp.ts → rampFromDbimSteps), so the applied Primary ramp is DBIM-compliant.
export type DbimTemplate = { name: string; steps: string[] };
export type CuratedTemplate = { name: string; primaryHex: string; secondaryHex: string; tertiaryHex: string };

// Build a curated template whose Secondary + Tertiary are DERIVED from the
// Primary via our OKLCH harmony math — so the palette truly exhibits the
// harmony its category claims (see ramp.ts → schemeAccents).
function gen(name: string, primaryHex: string, scheme: TemplateScheme): CuratedTemplate {
  const a = schemeAccents(primaryHex, scheme);
  return { name, primaryHex, secondaryHex: a.secondary, tertiaryHex: a.tertiary };
}

export const DBIM: DbimTemplate[] = [
  { name: 'Burgundy',      steps: ['#6C1340', '#A32966', '#DB70A6', '#EBADCC', '#FAEBF2'] },
  { name: 'Purple',        steps: ['#29136C', '#4729A3', '#8B70DB', '#BDADEB', '#EEEBFA'] },
  { name: 'Blue',          steps: ['#162F6A', '#214AAB', '#5279D7', '#A3BBF3', '#D2DFFF'] },
  { name: 'Green',         steps: ['#0F5757', '#2D8686', '#75BDBD', '#A6D9D9', '#D9F2F2'] },
  { name: 'Chrome Yellow', steps: ['#5D3E00', '#916100', '#DDA73A', '#F4D390', '#FFEECC'] },
  { name: 'Cinnamon Red',  steps: ['#771D1D', '#A72626', '#D75151', '#FAAAAA', '#FCDADA'] }
];

// Colour-theory categories, each with 6 palette variations.
// Harmony categories (Analogous, Complementary, Triadic, Monochromatic) derive their
// Secondary + Tertiary from the Primary via our OKLCH harmony math (ramp.ts → schemeAccents),
// so each palette genuinely exhibits its named harmony. Warm / Cold / Neutral are curated
// temperature families (no harmony claim) and keep their hand-picked values.
export type CategoryName = 'Warm' | 'Cold' | 'Monochromatic' | 'Analogous' | 'Complementary' | 'Neutral' | 'Triadic';

export type CuratedCategory = { name: CategoryName; palettes: CuratedTemplate[] };

// Warm palettes — distinctly red/orange/yellow-dominant
// Cold palettes — distinctly blue/teal/cyan-dominant
// Gradient removed per user request — 7 categories
export const CURATED_CATEGORIES: CuratedCategory[] = [
  { name: 'Warm', palettes: [
    { name: 'Sunset',        primaryHex: '#E63946', secondaryHex: '#F77F00', tertiaryHex: '#FCBF49' },
    { name: 'Coral Reef',    primaryHex: '#FF3D5A', secondaryHex: '#FF8C42', tertiaryHex: '#FFE066' },
    { name: 'Autumn Spice',  primaryHex: '#9D2A1B', secondaryHex: '#D7501A', tertiaryHex: '#F2A93B' },
    { name: 'Desert',        primaryHex: '#BC4749', secondaryHex: '#E07A5F', tertiaryHex: '#F2CC8F' },
    { name: 'Brick House',   primaryHex: '#6B0F1A', secondaryHex: '#B91C1C', tertiaryHex: '#F87171' },
    { name: 'Tropical',      primaryHex: '#FF4365', secondaryHex: '#FFA552', tertiaryHex: '#FFD56B' }
  ]},
  { name: 'Cold', palettes: [
    { name: 'Ocean',         primaryHex: '#003F88', secondaryHex: '#00A6FB', tertiaryHex: '#A0E8FF' },
    { name: 'Arctic',        primaryHex: '#1D3557', secondaryHex: '#457B9D', tertiaryHex: '#A8DADC' },
    { name: 'Mint Ice',      primaryHex: '#005F73', secondaryHex: '#0A9396', tertiaryHex: '#94D2BD' },
    { name: 'Twilight Blue', primaryHex: '#22223B', secondaryHex: '#4A4E69', tertiaryHex: '#9A8C98' },
    { name: 'Glacier',       primaryHex: '#0B2545', secondaryHex: '#13315C', tertiaryHex: '#8DA9C4' },
    { name: 'Steel',         primaryHex: '#2B2D42', secondaryHex: '#8D99AE', tertiaryHex: '#EDF2F4' }
  ]},
  { name: 'Monochromatic', palettes: [
    gen('Royal Purple', '#240046', 'Monochromatic'),
    gen('Lavender',     '#9D4EDD', 'Monochromatic'),
    gen('Plum',         '#3C096C', 'Monochromatic'),
    gen('Indigo',       '#10002B', 'Monochromatic'),
    gen('Slate Blue',   '#1B263B', 'Monochromatic'),
    gen('Forest',       '#1A3A1A', 'Monochromatic')
  ]},
  { name: 'Analogous', palettes: [
    gen('Sunset Warm', '#FF6B6B', 'Analogous'),
    gen('Forest',      '#006400', 'Analogous'),
    gen('Ocean Wave',  '#003049', 'Analogous'),
    gen('Berry',       '#4A0E4E', 'Analogous'),
    gen('Earthy',      '#80471C', 'Analogous'),
    gen('Sky',         '#023E8A', 'Analogous')
  ]},
  { name: 'Complementary', palettes: [
    gen('Sunset Sky',    '#FF6B35', 'Complementary'),
    gen('Rose Mint',     '#EF476F', 'Complementary'),
    gen('Citrus Sea',    '#FCBF49', 'Complementary'),
    gen('Coral Teal',    '#FF6B6B', 'Complementary'),
    gen('Forest Berry',  '#2D5016', 'Complementary'),
    gen('Lavender Gold', '#6A0DAD', 'Complementary')
  ]},
  { name: 'Neutral', palettes: [
    { name: 'Slate Sage',    primaryHex: '#3D405B', secondaryHex: '#81B29A', tertiaryHex: '#F4F1DE' },
    { name: 'Stone',         primaryHex: '#757575', secondaryHex: '#BDBDBD', tertiaryHex: '#E5E5E5' },
    { name: 'Sand',          primaryHex: '#756752', secondaryHex: '#D9D2C4', tertiaryHex: '#F5F1E8' },
    { name: 'Pewter',        primaryHex: '#424242', secondaryHex: '#9E9E9E', tertiaryHex: '#E0E0E0' },
    { name: 'Warm Bone',     primaryHex: '#F07167', secondaryHex: '#FED9B7', tertiaryHex: '#FDFCDC' },
    { name: 'Charcoal',      primaryHex: '#1F1F1F', secondaryHex: '#4A4A4A', tertiaryHex: '#B8B8B8' }
  ]},
  { name: 'Triadic', palettes: [
    gen('Primary', '#EF476F', 'Triadic'),
    gen('Rich',    '#553D67', 'Triadic'),
    gen('Vintage', '#832F25', 'Triadic'),
    gen('Vivid',   '#FF477E', 'Triadic'),
    gen('Pop',     '#B5179E', 'Triadic'),
    gen('Bright',  '#E63946', 'Triadic')
  ]}
];

// Flat list (backwards-compat for any other consumer)
export const CURATED: CuratedTemplate[] = CURATED_CATEGORIES.flatMap(c => c.palettes);

// UX4G Base defaults
// Canonical UX4G design-system defaults (what "Reset to UX4G default" restores).
export const DEFAULTS = {
  primary:   '#6A4EFF',
  // Secondary's canonical "main" is its 500 stop. The official gradual ramp
  // (generateRamp('#FFA827'), AA-anchored at 600) lands 500 on #C47D00 — the
  // legacy #FFA827 now lives higher up as a lighter tint. Must equal
  // DEFAULT_RAMPS.secondary['500'] so the file's read-back value sits "at default"
  // (Reset stays inactive on open, and Reset produces a matching seed + ramp).
  secondary: '#C47D00',
  tertiary:  '#A66ACC'
};

// Official UX4G default ramps, read verbatim from the design-system file
// ("UX4G Design System 3.0"). Used as-is for the default colours so the plugin
// never regenerates/alters them (and "Reset to UX4G default" restores them exactly).
export const DEFAULT_RAMPS: Record<'primary' | 'secondary' | 'tertiary', Record<string, string>> = {
  primary:   { '50': '#F2EFFF', '100': '#DCD4FF', '200': '#C0B3FF', '300': '#A391FF', '400': '#8670FF', '500': '#6A4EFF', '600': '#4A2BC2', '700': '#3D239F', '800': '#301C7D', '900': '#24145C', '950': '#1A0E3D' },
  secondary: { '50': '#FFF5EA', '100': '#FFEBD6', '200': '#FFD9AF', '300': '#FFBE6F', '400': '#E89C30', '500': '#C47D00', '600': '#A46800', '700': '#764A00', '800': '#4B2D00', '900': '#281600', '950': '#110700' },
  tertiary:  { '50': '#F6EFFB', '100': '#E9DAF3', '200': '#D9BFEA', '300': '#C8A3E0', '400': '#B686D6', '500': '#A66ACC', '600': '#8E55B3', '700': '#75419A', '800': '#5D2F80', '900': '#462166', '950': '#32174A' },
};
```
### 7.4 `src/lib/fonts.ts` (VERBATIM) — catalogue, weight resolution, type scale

Four responsibilities.

**Static catalogues.** `UI_FONTS` (14 families) and `DISPLAY_FONTS` (Noto Sans Display + Playfair Display + DM Serif Display, then all 14 UI fonts). These are the browser-demo fallback only. Inside Figma they are replaced wholesale by the real installed-font list.

**Figma font matching.** The sandbox sends `figma.listAvailableFontsAsync()` results as `{ family, styles[] }[]`; `buildFontCatalogue` turns them into `FontEntry` objects. The interesting function is `figmaStyleToWeight`, which normalises Figma's messy style strings onto four tokens:

- Rejects anything italic or oblique — upright styles only
- Rejects width and optical variants (`condensed`, `expanded`, `display`, `narrow`, `wide`) so a "Display Bold" does not get mistaken for the plain Bold
- Strips spaces, underscores and hyphens, then maps `semibold`/`demibold` → SemiBold, `medium` → Medium, `bold` → Bold, `regular`/`normal`/`book` → Regular
- Everything else (Thin, Black, Light, …) → `null`

Families without a usable Regular are filtered out entirely — a body font with no body weight is not a candidate.

**The Noto Sans Display special case.** "Noto Sans Display" is not a separate Figma family; it is Noto Sans's *optical-size* styles. So the catalogue synthesises an entry with `name: 'Noto Sans Display'` for the UI, `figmaFamily: 'Noto Sans'` for what actually gets written, and `styles` mapping each weight token to `'Display Regular'`, `'Display Medium'`, `'Display SemiBold'`, `'Display Bold'`. It is only offered if Noto Sans is actually installed.

This is why `FontEntry` has both `name` and `figmaFamily`, and why writes always use `font.figmaFamily ?? font.name`.

**Weight fallback.** `resolveWeight(font, token)` returns the token itself when available, otherwise walks `SemiBold → Bold → Medium → Regular` and flags `fallback: true`. The UI surfaces that as a dot on the weight pill plus an explanatory tooltip; the user can override manually.

**`SCALE_ROWS` — the type scale.** Mirrors the official UX4G 3.0 text styles **verbatim**. This was corrected once: an earlier approximation had Display a whole step too small and invented sizes (`Heading/H1–H3`, 22/26, 18/22, 13/18) that do not exist in the real system.

```
Display  L 60/80  M 52/72  S 40/52  XS 36/44                       SemiBold
Heading  XXL 40/44  XL 32/36  L 28/32  M 24/28  S 20/24  XS 16/20  XXS 14/16   SemiBold
Title    L 24/28  M 20/24  S 16/20                                 SemiBold
Body     L 18/24  M 16/24  S 14/20  XS 12/16                       Regular
Label    XL 16/20  L 14/18  M 12/16  S 11/14                       Medium
```

The source of truth is the live UX4G 3.0 file. If its text styles change, re-verify these.

`autoMapWeight` and `WEIGHT_TOKENS` are legacy demo helpers and unused by the shipping UI. Harmless; delete if you want a clean build.


**`theme-craft-demo/src/lib/fonts.ts`**

```ts
export type WeightKey = 'Regular' | 'Medium' | 'SemiBold' | 'Bold';
export type FontEntry = {
  name: string;            // label shown in the picker
  cssFamily: string;       // for the web preview specimen
  weights: Record<WeightKey, boolean>;
  // The exact Figma style string for each weight token (e.g. Inter → "Semi Bold").
  // Absent for the static browser-demo catalogue (token name is used as the style there).
  styles?: Partial<Record<WeightKey, string>>;
  // The family name to actually write to Figma variables; defaults to `name`.
  // Differs only for the synthesised "Noto Sans Display" entry (writes family "Noto Sans").
  figmaFamily?: string;
};

const ALL = { Regular: true, Medium: true, SemiBold: true, Bold: true };
const NO_SEMI = { Regular: true, Medium: true, SemiBold: false, Bold: true };
const NO_MEDIUM = { Regular: true, Medium: false, SemiBold: true, Bold: true };
const REG_BOLD = { Regular: true, Medium: false, SemiBold: false, Bold: true };

export const UI_FONTS: FontEntry[] = [
  { name: 'Noto Sans',          cssFamily: '"Noto Sans", sans-serif',           weights: ALL },
  { name: 'Inter',              cssFamily: 'Inter, sans-serif',                  weights: ALL },
  { name: 'Roboto',             cssFamily: 'Roboto, sans-serif',                 weights: NO_SEMI },
  { name: 'Open Sans',          cssFamily: '"Open Sans", sans-serif',           weights: ALL },
  { name: 'Source Sans 3',      cssFamily: '"Source Sans 3", sans-serif',       weights: ALL },
  { name: 'IBM Plex Sans',      cssFamily: '"IBM Plex Sans", sans-serif',       weights: ALL },
  { name: 'DM Sans',            cssFamily: '"DM Sans", sans-serif',             weights: NO_SEMI },
  { name: 'Poppins',            cssFamily: 'Poppins, sans-serif',                weights: ALL },
  { name: 'Nunito Sans',        cssFamily: '"Nunito Sans", sans-serif',         weights: NO_MEDIUM },
  { name: 'Plus Jakarta Sans',  cssFamily: '"Plus Jakarta Sans", sans-serif',   weights: ALL },
  { name: 'Work Sans',          cssFamily: '"Work Sans", sans-serif',           weights: ALL },
  { name: 'Manrope',            cssFamily: 'Manrope, sans-serif',                weights: ALL },
  { name: 'Public Sans',        cssFamily: '"Public Sans", sans-serif',         weights: ALL },
  { name: 'Figtree',            cssFamily: 'Figtree, sans-serif',                weights: ALL }
];

// Display fonts — display-optimised variants + the regular UI fonts (so user can pick any)
// Noto Sans Display is the UX4G default
export const DISPLAY_FONTS: FontEntry[] = [
  { name: 'Noto Sans Display',  cssFamily: '"Noto Sans Display", "Noto Sans", sans-serif', weights: ALL },
  { name: 'Playfair Display',   cssFamily: '"Playfair Display", serif',                     weights: NO_SEMI },
  { name: 'DM Serif Display',   cssFamily: '"DM Serif Display", serif',                     weights: REG_BOLD },
  ...UI_FONTS
];

// Helper: resolve a UX4G weight token to a CSS style string for a given font.
// Returns { style, fallback } where fallback is true if the font doesn't have the requested weight.
export function resolveWeight(font: FontEntry, token: WeightKey): { style: string; fallback: boolean } {
  if (font.weights[token]) return { style: token, fallback: false };
  // Fallback chain
  const order: WeightKey[] = ['SemiBold', 'Bold', 'Medium', 'Regular'];
  for (const w of order) {
    if (font.weights[w]) return { style: w, fallback: true };
  }
  return { style: 'Regular', fallback: true };
}

// Returns the list of available weights on a font (in conventional order)
export function availableWeights(font: FontEntry): WeightKey[] {
  return (['Regular','Medium','SemiBold','Bold'] as WeightKey[]).filter(w => font.weights[w]);
}

/* ----------------------------------------------------------------------------
 * Matching our weight tokens to the fonts actually installed in Figma.
 *
 * In the real plugin the sandbox sends `figma.listAvailableFontsAsync()` back to
 * the UI as `{ family, styles[] }[]` (see plugin/code.ts → 'list-fonts'). These
 * helpers turn each family's raw style names into our Regular/Medium/SemiBold/Bold
 * token map, so the UI only ever offers weights that genuinely exist for the font.
 * The demo can't reach the Figma API, so it falls back to the static catalogues
 * above — but the matching logic itself is shared and unit-testable.
 * --------------------------------------------------------------------------- */

// Normalise a Figma style string ("Semi Bold", "DemiBold", "Book"…) to one of our
// base weight tokens, or null for styles we don't map (Italic, Thin, Black, …).
export function figmaStyleToWeight(style: string): WeightKey | null {
  const lower = style.toLowerCase();
  if (/italic|oblique/.test(lower)) return null;                      // upright styles only
  if (/condensed|expanded|display|narrow|wide/.test(lower)) return null; // plain weights only — no width/optical variants
  const s = lower.replace(/[\s_-]/g, '');
  if (s === 'semibold' || s === 'demibold') return 'SemiBold';
  if (s === 'medium') return 'Medium';
  if (s === 'bold') return 'Bold';
  if (s === 'regular' || s === 'normal' || s === 'book') return 'Regular';
  return null;
}

// Collapse a family's available Figma styles into our weight-availability map.
export function weightsFromFigmaStyles(styles: string[]): Record<WeightKey, boolean> {
  const out: Record<WeightKey, boolean> = { Regular: false, Medium: false, SemiBold: false, Bold: false };
  for (const style of styles) {
    const w = figmaStyleToWeight(style);
    if (w) out[w] = true;
  }
  return out;
}

// Pick the exact Figma style string for each weight token (first non-italic match).
export function styleMapFromFigmaStyles(styles: string[]): Partial<Record<WeightKey, string>> {
  const out: Partial<Record<WeightKey, string>> = {};
  for (const s of styles) { const t = figmaStyleToWeight(s); if (t && !out[t]) out[t] = s; }
  return out;
}

// Build a FontEntry from a Figma family + its styles. `cssFamily` lets the demo/web
// preview still render something; the plugin writes the real family + exact style strings.
export function fontEntryFromFigma(family: string, styles: string[]): FontEntry {
  return {
    name: family,
    cssFamily: `"${family}", sans-serif`,
    weights: weightsFromFigmaStyles(styles),
    styles: styleMapFromFigmaStyles(styles),
  };
}

// The exact Figma style string for a (resolved) weight token on a font; falls back to
// the token name for the static browser catalogue.
export function exactStyle(font: FontEntry, token: WeightKey): string {
  return (font.styles && font.styles[token]) || token;
}

// Turn the sandbox's `list-fonts` reply into the UI + display picker catalogues.
export function buildFontCatalogue(
  families: { family: string; styles: string[] }[]
): { ui: FontEntry[]; display: FontEntry[] } {
  const entries = families
    .map(f => fontEntryFromFigma(f.family, f.styles))
    .filter(e => e.weights.Regular)                 // needs a usable body weight
    .sort((a, b) => a.name.localeCompare(b.name));

  // Synthesised UX4G display default: family "Noto Sans" using its Display optical styles.
  const notoDisplay: FontEntry = {
    name: 'Noto Sans Display',
    cssFamily: '"Noto Sans Display", "Noto Sans", sans-serif',
    weights: { Regular: true, Medium: true, SemiBold: true, Bold: true },
    styles: { Regular: 'Display Regular', Medium: 'Display Medium', SemiBold: 'Display SemiBold', Bold: 'Display Bold' },
    figmaFamily: 'Noto Sans',
  };
  const hasNoto = entries.some(e => e.name === 'Noto Sans');
  const display = hasNoto ? [notoDisplay, ...entries] : entries;
  return { ui: entries, display };
}

export type WeightToken = 'Regular' | 'Medium' | 'SemiBold' | 'Bold' | 'DisplaySemiBold' | 'DisplayBold';

export const WEIGHT_TOKENS: WeightToken[] = [
  'Regular', 'Medium', 'SemiBold', 'Bold', 'DisplaySemiBold', 'DisplayBold'
];

export function autoMapWeight(token: WeightToken): string {
  // Mock auto-map result — in a real plugin this queries figma.listAvailableFontsAsync()
  switch (token) {
    case 'Regular':         return 'Regular';
    case 'Medium':          return 'Medium';
    case 'SemiBold':        return 'SemiBold';
    case 'Bold':            return 'Bold';
    case 'DisplaySemiBold': return 'SemiBold (fallback)';
    case 'DisplayBold':     return 'Bold (fallback)';
  }
}

export const SCALE_FAMILIES = ['Display', 'Heading', 'Title', 'Body', 'Label'] as const;
export type ScaleFamily = typeof SCALE_FAMILIES[number];

export type ScaleRow = { name: string; size: number; lh: number; weight: string; cssWeight: number; sample: string };

// Mirrors the UX4G Design System 3.0 text styles verbatim (size / line-height /
// default weight). Display uses Noto Sans Display; the rest use Noto Sans. The
// "Default" weight is shown — each style also has a Strong (Bold) variant.
export const SCALE_ROWS: Record<ScaleFamily, ScaleRow[]> = {
  Display: [
    { name: 'Display/L',   size: 60, lh: 80, weight: 'SemiBold', cssWeight: 600, sample: 'Headline' },
    { name: 'Display/M',   size: 52, lh: 72, weight: 'SemiBold', cssWeight: 600, sample: 'Big heading' },
    { name: 'Display/S',   size: 40, lh: 52, weight: 'SemiBold', cssWeight: 600, sample: 'Hero heading' },
    { name: 'Display/XS',  size: 36, lh: 44, weight: 'SemiBold', cssWeight: 600, sample: 'Display heading' }
  ],
  Heading: [
    { name: 'Heading/XXL', size: 40, lh: 44, weight: 'SemiBold', cssWeight: 600, sample: 'Page hero' },
    { name: 'Heading/XL',  size: 32, lh: 36, weight: 'SemiBold', cssWeight: 600, sample: 'Page title' },
    { name: 'Heading/L',   size: 28, lh: 32, weight: 'SemiBold', cssWeight: 600, sample: 'Section heading' },
    { name: 'Heading/M',   size: 24, lh: 28, weight: 'SemiBold', cssWeight: 600, sample: 'Subsection heading' },
    { name: 'Heading/S',   size: 20, lh: 24, weight: 'SemiBold', cssWeight: 600, sample: 'Card heading' },
    { name: 'Heading/XS',  size: 16, lh: 20, weight: 'SemiBold', cssWeight: 600, sample: 'Group heading' },
    { name: 'Heading/XXS', size: 14, lh: 16, weight: 'SemiBold', cssWeight: 600, sample: 'Minor heading' }
  ],
  Title: [
    { name: 'Title/L',     size: 24, lh: 28, weight: 'SemiBold', cssWeight: 600, sample: 'Component title' },
    { name: 'Title/M',     size: 20, lh: 24, weight: 'SemiBold', cssWeight: 600, sample: 'Panel title' },
    { name: 'Title/S',     size: 16, lh: 20, weight: 'SemiBold', cssWeight: 600, sample: 'Subsection title' }
  ],
  Body: [
    { name: 'Body/L',      size: 18, lh: 24, weight: 'Regular',  cssWeight: 400, sample: 'Long-form paragraph body text.' },
    { name: 'Body/M',      size: 16, lh: 24, weight: 'Regular',  cssWeight: 400, sample: 'Default paragraph copy.' },
    { name: 'Body/S',      size: 14, lh: 20, weight: 'Regular',  cssWeight: 400, sample: 'Secondary supporting text.' },
    { name: 'Body/XS',     size: 12, lh: 16, weight: 'Regular',  cssWeight: 400, sample: 'Caption and helper text.' }
  ],
  Label: [
    { name: 'Label/XL',    size: 16, lh: 20, weight: 'Medium',   cssWeight: 500, sample: 'Large button text' },
    { name: 'Label/L',     size: 14, lh: 18, weight: 'Medium',   cssWeight: 500, sample: 'Form label / button' },
    { name: 'Label/M',     size: 12, lh: 16, weight: 'Medium',   cssWeight: 500, sample: 'Badge / chip text' },
    { name: 'Label/S',     size: 11, lh: 14, weight: 'Medium',   cssWeight: 500, sample: 'CAPTION · METADATA' }
  ]
};
```
### 7.5 `src/lib/bridge.ts` (VERBATIM) — UI ↔ sandbox messaging

24 lines, one of which is critical.

`inFigma()` tests `window.parent !== window`. In the browser demo the app is top-level, so this is false and the app runs on its defaults with no messaging.

```js
parent.postMessage({ pluginMessage: message, pluginId: '*' }, '*');
```

**`pluginId` is mandatory when the UI is served cross-origin** (the hosted-UI path). Without it Figma silently drops every message from UI to sandbox — no error, no warning, the plugin simply appears inert. This cost real debugging time. `'*'` is safe here because only one plugin is running in the frame.

If you take the inline path, `pluginId` is not required — but leave it in. It is harmless there and keeps the two paths interchangeable.

#### Message protocol

| Direction | `type` | Payload | Meaning |
|---|---|---|---|
| UI → sandbox | `ready` | — | UI mounted; send me the file's state |
| UI → sandbox | `list-fonts` | — | Send the installed font list |
| UI → sandbox | `apply-colors` | `{ palettes: { Primary?, Secondary?, Tertiary? } }` | Write these ramps |
| UI → sandbox | `apply-typography` | `TypoPayload` | Write font family + weights |
| UI → sandbox | `close` | — | Close the plugin |
| sandbox → UI | `state` | `{ editor, colors, ramps, fonts }` | The file's current values |
| sandbox → UI | `fonts` | `{ families: [{family, styles[]}] }` | Installed fonts |
| sandbox → UI | `apply-done` | `{ kind: 'colors' \| 'typography', count? }` | One apply finished |
| sandbox → UI | `apply-error` | `{ kind, message }` | One apply failed |

Colours and typography are **separate applies with separate completions**. `App.tsx` tracks both in a `pendingApply` ref and only clears the blocking overlay once every requested apply has returned.

**`theme-craft-demo/src/lib/bridge.ts`**

```ts
// Thin messaging layer between the plugin UI (this React app, in an iframe) and the
// Figma sandbox (code.ts). In the browser demo there is no sandbox, so inFigma() is
// false and the app just runs on its defaults.

export type PluginMessage = { type: string; [k: string]: any };

export function inFigma(): boolean {
  return typeof window !== 'undefined' && window.parent !== window;
}

export function postToPlugin(message: PluginMessage): void {
  // pluginId is REQUIRED when the UI is served cross-origin (our hosted https UI);
  // without it Figma silently drops the message. '*' is safe — only our plugin runs.
  try { parent.postMessage({ pluginMessage: message, pluginId: '*' }, '*'); } catch { /* not in Figma */ }
}

export function onPluginMessage(handler: (msg: PluginMessage) => void): () => void {
  function listener(e: MessageEvent) {
    const m = e.data && e.data.pluginMessage;
    if (m && typeof m.type === 'string') handler(m);
  }
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}
```

---

## 8. Source — `src/plugin/code.ts` (VERBATIM) — the Figma sandbox

265 lines. Runs in Figma's QuickJS sandbox, which is **not** a browser: no DOM, no `fetch`, no modules. It is the only code that can touch the file.

### 8.1 What it does

- `figma.showUI(__html__, { width: 420, height: 680, themeColors: true })` — `themeColors: true` injects Figma's `--figma-color-*` CSS variables into the frame. The 2.0 UI barely uses them (only the stub's loading text does); §14.3 makes real use of them.
- `readState()` — reads each palette's 500 stop as the seed, each palette's full 11 stops as `loadedRamps`, and the two font-family strings.
- `applyColors(palettes)` — writes 11 solid + 11 alpha per changed palette.
- `applyTypography(payload)` — writes the font family, the weight strings, and repoints the Display aliases.

### 8.2 `withFontLoadRetry` — the non-obvious core

This is the single subtlest piece of code in the project, and it will look wrong until you know why it exists.

**The problem.** Writing *any* variable causes Figma to re-render every node bound to it. If a text node is bound to a colour variable, that re-render requires the text's font to be loaded — and Figma throws if it is not. So a pure **colour** write fails with an *unloaded font* error. You cannot know in advance which fonts those nodes use; the file could contain hundreds.

**The solution.** Wrap the write in a retry loop. On failure, parse the family and style out of the error message with

```
/family:\s*"([^"]+)",\s*style:\s*"([^"]+)"/
```

`await figma.loadFontAsync(...)` for exactly that font, and retry. Up to 40 iterations, after which it gives up with a user-facing message. Any error that does not match the pattern is rethrown immediately rather than being swallowed.

**This is why `applyColors`'s inner loop must be idempotent** — it re-runs from the top on every retry, and it resets `count = 0` each time so the reported number stays accurate. If you refactor that loop, preserve idempotency or the retry mechanism corrupts the count and may double-write.

### 8.3 Ordering in `applyTypography`

The write order is deliberate and fragile. Do not reorder it.

1. **Pre-load every font combination** that any final *or transient* state could resolve to — the UI family at all four weights, the display family at its weights, **and the old primary family at the display weights**. That last one matters because between steps 3 and 4 the Display styles are briefly still aliased to the old family; if that combination is not loaded, the write throws.
2. Create or set `Font Family/Display`, but **only** when the display family actually differs from the UI family.
3. Write the two display weight strings, while Display is still aliased to Primary.
4. Repoint the four `Display/{L,M,S,XS}/Font Family` aliases to either the new Display variable or back to Primary.
5. Write `Font Family/Primary`, then the four base weight strings.
6. If display no longer differs, `remove()` any stray `Font Family/Display` left over from a previous apply — wrapped in try/catch, because Figma refuses to remove a variable that is still referenced, and that refusal is fine.

### 8.4 Error handling

Both apply handlers catch, call `figma.notify(..., { error: true })` for the in-canvas toast, and post an `apply-error` back to the UI so it can clear its overlay and show its own toast. The UI additionally runs a 25-second timeout as a safety net, so a sandbox that never replies cannot strand the user behind a blocking overlay.

**`theme-craft-demo/src/plugin/code.ts`**

```ts
// UX4G Theme Craft — Figma plugin sandbox code.
// Runs in Figma's QuickJS sandbox. Talks to the iframe UI via figma.ui.postMessage.
//
// Targets variables BY NAME (not hardcoded IDs) so it works in any duplicated copy
// of the UX4G design system:
//   Colors:     Base / Colors/{Primary,Secondary,Tertiary}/{50..950}  (+ alpha twins …A)
//   Typography: Base / Font Family/Primary, Font Weights/*  and the Display cascade
//               (Font Family/Display + Type Styles/Display/{L,M,S,XS}/Font Family aliases)

figma.showUI(__html__, { width: 420, height: 680, themeColors: true });

const COLOR_STOPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const DISPLAY_SIZES = ['L', 'M', 'S', 'XS'];

/* ---------------- helpers ---------------- */

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}
function chan(n: number): string { return Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, '0'); }
function rgbToHex(c: { r: number; g: number; b: number }): string { return ('#' + chan(c.r) + chan(c.g) + chan(c.b)).toUpperCase(); }

async function getCollections() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  return {
    base: cols.find(c => c.name === 'Base') || null,
    type: cols.find(c => c.name === 'Type Styles') || null,
  };
}
async function getVarsByName(): Promise<Map<string, Variable>> {
  const all = await figma.variables.getLocalVariablesAsync();
  const m = new Map<string, Variable>();
  for (const v of all) m.set(v.name, v);
  return m;
}
async function tryLoad(family: string, style: string) {
  try { await figma.loadFontAsync({ family, style }); } catch (e) { /* font/style not present — skip */ }
}

// Writing a variable re-renders any text bound to it, which Figma refuses unless
// that text's fonts are loaded — even for colour changes. We can't know which
// fonts up front, so run the (idempotent) write op, and whenever it throws an
// "unloaded font" error, load the exact font named in the message and retry.
async function withFontLoadRetry(op: () => void, max = 40): Promise<void> {
  for (let i = 0; i < max; i++) {
    try { op(); return; }
    catch (e) {
      const msg = (e && (e as Error).message) ? (e as Error).message : String(e);
      const m = /family:\s*"([^"]+)",\s*style:\s*"([^"]+)"/.exec(msg);
      if (!m) throw e;                              // not a font error — surface it
      await figma.loadFontAsync({ family: m[1], style: m[2] });
    }
  }
  throw new Error('Too many fonts needed to apply changes. Please try again.');
}

/* ---------------- read current state ---------------- */

async function readState() {
  const { base } = await getCollections();
  const byName = await getVarsByName();
  const mode = base?.defaultModeId;

  const colorHex = (name: string): string | null => {
    const v = byName.get(name);
    if (!v || !mode) return null;
    const val = v.valuesByMode[mode] as RGBA | undefined;
    return val && typeof (val as RGBA).r === 'number' ? rgbToHex(val as RGBA) : null;
  };
  const strVal = (name: string): string | null => {
    const v = byName.get(name);
    if (!v || !mode) return null;
    const val = v.valuesByMode[mode];
    return typeof val === 'string' ? val : null;
  };
  // The file's full 11-stop ramp for a palette (null if any stop is missing) — so
  // the UI can keep the file's actual values for palettes the user doesn't change.
  const colorRamp = (pal: string): Record<string, string> | null => {
    const ramp: Record<string, string> = {};
    for (const s of COLOR_STOPS) {
      const hex = colorHex(`Colors/${pal}/${s}`);
      if (!hex) return null;
      ramp[s] = hex;
    }
    return ramp;
  };

  return {
    colors: {
      primary: colorHex('Colors/Primary/500'),
      secondary: colorHex('Colors/Secondary/500'),
      tertiary: colorHex('Colors/Tertiary/500'),
    },
    ramps: {
      primary: colorRamp('Primary'),
      secondary: colorRamp('Secondary'),
      tertiary: colorRamp('Tertiary'),
    },
    fonts: {
      uiFamily: strVal('Font Family/Primary'),
      displayFamily: strVal('Font Family/Display'), // null when not yet split out
    },
  };
}

/* ---------------- apply colours ---------------- */

type Ramp = Record<string, string>;
async function applyColors(palettes: Record<string, Ramp>): Promise<number> {
  const { base } = await getCollections();
  if (!base) throw new Error('Base collection not found');
  const mode = base.defaultModeId;
  const byName = await getVarsByName();
  let count = 0;

  // The loop is idempotent, so withFontLoadRetry can safely re-run it after
  // loading a font that some colour-bound text needed.
  await withFontLoadRetry(() => {
    count = 0;
    for (const pal of Object.keys(palettes)) {          // 'Primary' | 'Secondary' | 'Tertiary'
      const ramp = palettes[pal];
      for (const s of COLOR_STOPS) {
        const hex = ramp[s];
        if (!hex) continue;
        const rgb = hexToRgb01(hex);
        const solid = byName.get(`Colors/${pal}/${s}`);
        if (solid) { solid.setValueForMode(mode, { ...rgb, a: 1 }); count++; }
        const alphaVar = byName.get(`Colors/${pal}/${s}A`);
        if (alphaVar) {
          const cur = alphaVar.valuesByMode[mode] as RGBA | undefined;
          const a = cur && typeof cur.a === 'number' ? cur.a : 1; // preserve the stop's existing opacity
          alphaVar.setValueForMode(mode, { ...rgb, a });
          count++;
        }
      }
    }
  });
  return count;
}

/* ---------------- apply typography ---------------- */

type TypoPayload = {
  ui: { family: string; weights: { Regular: string; Medium: string; SemiBold: string; Bold: string } };
  display: { family: string; weights: { SemiBold: string; Bold: string } };
};

async function applyTypography(p: TypoPayload): Promise<void> {
  const { base, type } = await getCollections();
  if (!base || !type) throw new Error('Base / Type Styles collection not found');
  const bm = base.defaultModeId;
  const tm = type.defaultModeId;
  const byName = await getVarsByName();

  const primaryVar = byName.get('Font Family/Primary');
  if (!primaryVar) throw new Error('Font Family/Primary not found');
  const oldPrimary = primaryVar.valuesByMode[bm] as string;

  const uiFamily = p.ui.family;
  const displayFamily = p.display.family;
  const displayDiffers = displayFamily !== uiFamily;

  // Load every (family, style) combo that any final OR transient state will resolve to,
  // so no bound text style references an unloaded font during the writes.
  const combos = new Set<string>();
  for (const st of Object.values(p.ui.weights)) combos.add(uiFamily + '||' + st);
  for (const st of ['Regular', 'Medium', 'SemiBold', 'Bold']) combos.add(uiFamily + '||' + st);
  for (const st of Object.values(p.display.weights)) {
    combos.add(displayFamily + '||' + st);
    combos.add(uiFamily + '||' + st);
    combos.add(oldPrimary + '||' + st);
  }
  for (const key of combos) { const [f, s] = key.split('||'); await tryLoad(f, s); }

  // 1. Font Family/Display — create/set only when the display font differs from the UI font.
  let famDisp = byName.get('Font Family/Display') || null;
  if (displayDiffers) {
    if (!famDisp) {
      famDisp = figma.variables.createVariable('Font Family/Display', base, 'STRING');
      famDisp.scopes = ['FONT_FAMILY'];
      famDisp.description = 'For Display sizes (set by Theme Craft)';
    }
    famDisp.setValueForMode(bm, displayFamily);
  }

  // 2. Display weight style strings (display still aliased to Primary at this point).
  byName.get('Font Weights/DisplaySemiBold')?.setValueForMode(bm, p.display.weights.SemiBold);
  byName.get('Font Weights/DisplayBold')?.setValueForMode(bm, p.display.weights.Bold);

  // 3. Repoint the Display Type-Style Font Family aliases (text styles auto-follow).
  const target = displayDiffers ? famDisp! : primaryVar;
  for (const sz of DISPLAY_SIZES) {
    byName.get(`Display/${sz}/Font Family`)?.setValueForMode(tm, figma.variables.createVariableAlias(target));
  }

  // 4. UI font family, then 5. base weights.
  primaryVar.setValueForMode(bm, uiFamily);
  byName.get('Font Weights/Regular')?.setValueForMode(bm, p.ui.weights.Regular);
  byName.get('Font Weights/Medium')?.setValueForMode(bm, p.ui.weights.Medium);
  byName.get('Font Weights/SemiBold')?.setValueForMode(bm, p.ui.weights.SemiBold);
  byName.get('Font Weights/Bold')?.setValueForMode(bm, p.ui.weights.Bold);

  // 6. If display no longer differs, drop any stray Font Family/Display from a previous apply.
  if (!displayDiffers && famDisp) {
    try { famDisp.remove(); } catch (e) { /* still referenced — leave it */ }
  }
}

/* ---------------- message routing ---------------- */

figma.ui.onmessage = async (msg: { type: string; payload?: any }) => {
  switch (msg.type) {
    case 'ready': {
      const state = await readState();
      figma.ui.postMessage({ type: 'state', editor: figma.editorType, ...state });
      return;
    }

    case 'list-fonts': {
      const all = await figma.listAvailableFontsAsync();
      const byFamily = new Map<string, string[]>();
      for (const { fontName } of all) {
        const styles = byFamily.get(fontName.family) ?? [];
        styles.push(fontName.style);
        byFamily.set(fontName.family, styles);
      }
      const families = Array.from(byFamily, ([family, styles]) => ({ family, styles }));
      figma.ui.postMessage({ type: 'fonts', families });
      return;
    }

    case 'apply-colors': {
      try {
        const n = await applyColors(msg.payload?.palettes ?? {});
        figma.notify(`Applied — ${n} colour variables written`);
        figma.ui.postMessage({ type: 'apply-done', kind: 'colors', count: n });
      } catch (e) {
        figma.notify('Could not apply colours: ' + (e as Error).message, { error: true });
        figma.ui.postMessage({ type: 'apply-error', kind: 'colors', message: (e as Error).message });
      }
      return;
    }

    case 'apply-typography': {
      try {
        await applyTypography(msg.payload as TypoPayload);
        figma.notify('Applied typography');
        figma.ui.postMessage({ type: 'apply-done', kind: 'typography' });
      } catch (e) {
        figma.notify('Could not apply typography: ' + (e as Error).message, { error: true });
        figma.ui.postMessage({ type: 'apply-error', kind: 'typography', message: (e as Error).message });
      }
      return;
    }

    case 'close':
      figma.closePlugin();
      return;
  }
};
```

---

## 9. Source — `src/components/` (VERBATIM)

Ten components. Create the primitives first (`Icon`, `Button`, `Tooltip`), then the pickers and panels, then the two tabs.

**A pattern used throughout: portals scoped to `.plugin`.** Every floating element (tooltip, colour picker, reset popover, font sheet, weight menu) renders through `createPortal` and positions itself against the bounding box of the nearest `.plugin` ancestor rather than the viewport. Inside Figma the plugin *is* the whole iframe, so this is equivalent; in the browser demo the plugin is a 420×680 card floating on a background, and without the clamp every popover would escape the card and float over the page. Keep the `.closest('.plugin')` calls when you touch these.

### 9.1 `Icon.tsx` (VERBATIM)

Material Symbols Rounded wrapper. Renders the icon *name as text* — the ligature font substitutes the glyph — and drives all four variable axes through `font-variation-settings`: `FILL`, `wght`, `GRAD`, `opsz`. `opsz` is set to the pixel size so the glyph is optically corrected at its rendered size.

Sets `aria-hidden` unless an `aria-label` is passed, so decorative icons stay out of the accessibility tree.


**`theme-craft-demo/src/components/Icon.tsx`**

```tsx
import type { CSSProperties } from 'react';

type IconProps = {
  name: string;
  size?: number;
  weight?: 400 | 500 | 600 | 700;
  filled?: boolean;
  grade?: -25 | 0;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
};

export function Icon({
  name,
  size = 18,
  weight = 500,
  filled = false,
  grade = 0,
  className = '',
  style,
  'aria-label': ariaLabel
}: IconProps) {
  return (
    <span
      className={`mat-icon ${className}`.trim()}
      style={{
        fontSize: `${size}px`,
        width: `${size}px`,
        height: `${size}px`,
        lineHeight: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' ${grade}, 'opsz' ${size}`,
        ...style
      }}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
      role={ariaLabel ? 'img' : undefined}
    >
      {name}
    </span>
  );
}
```
### 9.2 `Button.tsx` (VERBATIM)

The single button primitive. Four intents (`primary` / `secondary` / `ghost` / `destructive`), two sizes (`sm` / `md`), optional `iconLeft` / `iconRight`, and an `active` toggle state.

Note the deliberate escape hatch: for `active` + `secondary` the visual is forced through **inline style** rather than the `.is-active` CSS class, because the class did not reliably win against the var-driven cascade in every environment. The comment in the file says so. It is a pragmatic exception, not an oversight.


**`theme-craft-demo/src/components/Button.tsx`**

```tsx
import { type ButtonHTMLAttributes, type ReactNode } from 'react';

type Intent = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'sm' | 'md';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  intent?: Intent;
  size?: Size;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  active?: boolean;
  children?: ReactNode;
};

export function Button({
  intent = 'secondary',
  size = 'md',
  iconLeft,
  iconRight,
  active,
  className,
  type = 'button',
  children,
  style,
  ...rest
}: Props) {
  const cls = [
    'ui-btn',
    `ui-btn--${intent}`,
    `ui-btn--${size}`,
    active && 'is-active',
    className
  ].filter(Boolean).join(' ');

  // Active-toggle visual is forced via inline style because the .is-active
  // CSS rule doesn't reliably propagate through the var-driven cascade in
  // some environments. This keeps the visual contract explicit.
  const activeStyle = active && intent === 'secondary'
    ? { background: '#EFEBFE', color: '#4A2BC2', borderColor: '#4A2BC2' }
    : undefined;

  return (
    <button type={type} className={cls} style={{ ...activeStyle, ...style }} {...rest}>
      {iconLeft && <span className="ui-btn__icon">{iconLeft}</span>}
      {children}
      {iconRight && <span className="ui-btn__icon">{iconRight}</span>}
    </button>
  );
}
```
### 9.3 `Tooltip.tsx` (VERBATIM)

Hover/focus tooltip, portalled to `document.body`, clamped to the `.plugin` frame with an arrow that tracks the trigger's centre independently of the clamped body position. Closes on any scroll (capture phase) because a scrolled tooltip would detach from its trigger.


**`theme-craft-demo/src/components/Tooltip.tsx`**

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; arrow: number } | null>(null);

  // Position below the trigger, but clamp within the plugin frame so it never clips
  // off the iframe edge in Figma; the arrow tracks the trigger centre.
  useLayoutEffect(() => {
    if (!open) return;
    const el = triggerRef.current, tip = tipRef.current;
    if (!el || !tip) return;
    const r = el.getBoundingClientRect();
    const frame = (el.closest('.plugin') as HTMLElement | null)?.getBoundingClientRect();
    const minX = (frame?.left ?? 0) + 8;
    const maxRight = (frame?.right ?? window.innerWidth) - 8;
    const w = tip.offsetWidth;
    const center = r.left + r.width / 2;
    let left = center - w / 2;
    if (left + w > maxRight) left = maxRight - w;
    if (left < minX) left = minX;
    setPos({ top: r.bottom + 8, left, arrow: center - left });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onScroll() { setOpen(false); }
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [open]);

  return (
    <>
      <span
        ref={triggerRef}
        className="tooltip-trigger"
        tabIndex={0}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={text}
      >
        {children}
      </span>
      {open && createPortal(
        <div
          ref={tipRef}
          className="tooltip-portal"
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, visibility: pos ? 'visible' : 'hidden' }}
          role="tooltip"
        >
          <span className="tooltip-arrow" style={{ left: pos?.arrow ?? 0 }} />
          <span className="tooltip-body">{text}</span>
        </div>,
        document.body
      )}
    </>
  );
}
```
### 9.4 `ColorPicker.tsx` (VERBATIM)

`react-colorful`'s `HexAlphaColorPicker` plus Hex / RGB / HSL numeric inputs that all cross-sync, an alpha percentage field, and the eyedropper.

Behaviours worth preserving:

- **Live preview vs commit.** `onPreview` streams the working colour to the swatch as the user drags; `onChange` only fires on **Apply**. Cancel discards. So dragging through a hundred intermediate colours never marks the palette as changed.
- **Placement.** Prefers the space to the *right* of the swatch so the swatch stays visible while editing — this matters for the accent colours, where the user is judging the colour they are changing. Falls back to centred-below, then flips above, all clamped to the `.plugin` box.
- **Hex field.** Accepts partial typing, filters to hex characters, and only commits at exactly 6. It also re-syncs from the draft, so picking a colour or using the eyedropper updates the text.

**The eyedropper.** `window.EyeDropper` requires a **secure context**. In the browser demo, localhost qualifies. Inside Figma it only works on the hosted-UI path (§13.3) — on the inline path `window.EyeDropper` is `undefined` and the button is inert. If you ship inline, hide the button:

```tsx
{window.EyeDropper && (
  <button type="button" className="cp-eyedropper" onClick={pickWithEyeDropper} …>
)}
```

An inert visible button is worse than an absent one.


**`theme-craft-demo/src/components/ColorPicker.tsx`**

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HexAlphaColorPicker } from 'react-colorful';
import { Icon } from './Icon';
import { Button } from './Button';

type Mode = 'Hex' | 'RGB' | 'HSL';

declare global {
  interface Window { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } }
}

/* ---------- Colour conversions ---------- */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  };
}
function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return ('#' + c(r) + c(g) + c(b)).toUpperCase();
}
function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

/* ---------- Picker ---------- */
type Props = {
  anchorRef: React.RefObject<HTMLElement>;
  color: string;          // hex including #
  onChange: (hex: string) => void;   // commit (on Apply)
  onPreview?: (hex: string) => void; // live, uncommitted preview while editing
  onClose: () => void;
};

export function ColorPicker({ anchorRef, color, onChange, onPreview, onClose }: Props) {
  const [mode, setMode] = useState<Mode>('Hex');
  const [alphaPct, setAlphaPct] = useState(100);
  const [draft, setDraft] = useState(color);
  // Raw text in the Hex field — kept in sync with the live draft (so picking a
  // colour updates it) while still allowing partial typing.
  const [hexText, setHexText] = useState(color.replace('#', '').toUpperCase());
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Sync draft with external color changes (when picker is opened fresh)
  useEffect(() => { setDraft(color); }, [color]);
  // Reflect the live draft in the Hex field (on pick, RGB/HSL edit, eyedropper…)
  useEffect(() => { setHexText(draft.replace('#', '').toUpperCase()); }, [draft]);

  // Update the working draft AND push a live (uncommitted) preview to the swatch.
  function setDraftLive(h: string) {
    setDraft(h);
    onPreview?.(h);
  }

  function applyChange() {
    onChange(draft);
    onClose();
  }

  // Position the popup relative to the anchor swatch.
  // Measures the rendered popover so we can flip above when it would overflow the bottom.
  useLayoutEffect(() => {
    const a = anchorRef.current;
    const pop = popRef.current;
    if (!a || !pop) return;
    const r = a.getBoundingClientRect();
    const w = pop.offsetWidth || 296;
    const h = pop.offsetHeight || 320;
    const m = 8; // margin from the bounds edge

    // Constrain to the plugin frame (= the iframe/window inside Figma, the card in dev preview).
    const frame = a.closest('.plugin') as HTMLElement | null;
    const b = frame
      ? frame.getBoundingClientRect()
      : ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } as DOMRect);

    let left: number;
    let top: number;
    // Prefer placing the picker to the RIGHT of the swatch so the swatch stays visible
    // (matters for the accent colours, where you want to see the colour you're editing).
    const rightOf = r.right + m;
    if (rightOf + w <= b.right - m) {
      left = rightOf;
      top = r.top;
      if (top + h > b.bottom - m) top = Math.max(b.top + m, b.bottom - h - m);
      if (top < b.top + m) top = b.top + m;
    } else {
      // Not enough room on the right — fall back to centred under the swatch, flipping above on overflow.
      left = r.left + r.width / 2 - w / 2;
      if (left + w > b.right - m) left = b.right - w - m;
      if (left < b.left + m) left = b.left + m;
      top = r.bottom + m;
      if (top + h > b.bottom - m) {
        const above = r.top - h - m;
        top = above >= b.top + m ? above : Math.max(b.top + m, b.bottom - h - m);
      }
    }
    setPos({ top, left });
  }, [anchorRef, mode]);

  // Close on outside click + Escape
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (popRef.current?.contains(t)) return;
      if (anchorRef.current?.contains(t)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onClose]);

  const rgb = hexToRgb(draft);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const colorWithAlpha = draft + Math.round((alphaPct / 100) * 255).toString(16).padStart(2, '0');

  // The Web EyeDropper picks any pixel on screen. It needs a secure context:
  // the browser demo (localhost) is one, and in Figma the plugin UI is served
  // from https (see vite.config.ts), so window.EyeDropper is available in both.
  async function pickWithEyeDropper() {
    if (!window.EyeDropper) return;
    try {
      const ed = new window.EyeDropper();
      const res = await ed.open();
      setDraftLive(res.sRGBHex.toUpperCase());
    } catch { /* user cancelled */ }
  }

  return createPortal(
    <div
      ref={popRef}
      className="cp-popover"
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="cp-canvas">
        <HexAlphaColorPicker
          color={colorWithAlpha}
          onChange={(c) => {
            const base = c.length > 7 ? c.slice(0, 7) : c;
            const a = c.length > 7 ? parseInt(c.slice(7, 9) || 'ff', 16) : 255;
            setDraftLive(base.toUpperCase());
            setAlphaPct(Math.round((a / 255) * 100));
          }}
        />
      </div>

      <div className="cp-footer">
        <button
          type="button"
          className="cp-eyedropper"
          onClick={pickWithEyeDropper}
          title="Eyedropper · sample any colour on screen"
        >
          <Icon name="colorize" size={16} weight={500} />
        </button>

        <div className="cp-tabs" role="tablist">
          {(['Hex', 'RGB', 'HSL'] as Mode[]).map(m => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={`cp-tab ${mode === m ? 'active' : ''}`}
              onClick={() => setMode(m)}
            >{m}</button>
          ))}
        </div>

        <div className="cp-inputs">
          {mode === 'Hex' && (
            <>
              <label className="cp-input cp-input-wide">
                <input
                  type="text"
                  value={hexText}
                  maxLength={6}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6).toUpperCase();
                    setHexText(v);
                    if (v.length === 6) setDraftLive('#' + v);
                  }}
                />
              </label>
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
          {mode === 'RGB' && (
            <>
              {(['R', 'G', 'B'] as const).map((ch, i) => {
                const val = [rgb.r, rgb.g, rgb.b][i];
                return (
                  <label key={ch} className="cp-input">
                    <span className="cp-input-label">{ch}</span>
                    <input
                      type="number"
                      min={0} max={255}
                      value={val}
                      onChange={(e) => {
                        const next = { ...rgb, [ch.toLowerCase()]: Math.max(0, Math.min(255, +e.target.value)) };
                        setDraftLive(rgbToHex(next.r, next.g, next.b));
                      }}
                    />
                  </label>
                );
              })}
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
          {mode === 'HSL' && (
            <>
              {(['H', 'S', 'L'] as const).map((ch) => {
                const val = ch === 'H' ? hsl.h : ch === 'S' ? hsl.s : hsl.l;
                const max = ch === 'H' ? 360 : 100;
                return (
                  <label key={ch} className="cp-input">
                    <span className="cp-input-label">{ch}</span>
                    <input
                      type="number"
                      min={0} max={max}
                      value={val}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(max, +e.target.value));
                        const next = { ...hsl, [ch === 'H' ? 'h' : ch === 'S' ? 's' : 'l']: v };
                        setDraftLive(hslToHex(next.h, next.s, next.l));
                      }}
                    />
                  </label>
                );
              })}
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
        </div>

        <div className="cp-apply-row">
          <Button onClick={onClose}>Cancel</Button>
          <Button intent="primary" onClick={applyChange}>Apply</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
```
### 9.5 `ColorsTab.tsx` (VERBATIM)

The Colours tab: two template buttons, the Primary section, a divider, the Accent group (Secondary + Tertiary, or the Suggest panel), and the footer.

Key pieces:

- **`PaletteSection`** — one palette. Colour box with inline hex input and edit button, the 11-stop ramp strip, the state chip, the reset link. It computes `firstAaStop` — the lightest stop clearing 4.5:1 on white — and marks it with an in-place `AA` badge. That badge is the plugin's signature visual: it tells the user at a glance which stops are safe for text on white.
- **`pillStyle`** — picks the hex-pill's text colour from the box colour by YIQ brightness (threshold 150), with a translucent backdrop. A perceptual switch, so the hex stays readable on any swatch.
- **`primarySource` state** — tracks where the current Primary came from (`default` / `dbim` / `ux4g` / `custom`) and drives which chip shows. A DBIM pick sets a **ramp override**, since DBIM ramps are constructed rather than generated; any manual edit, reset, or non-DBIM template clears it.
- **The Suggest coachmark** — fires the moment the user manually changes Primary, nudging them toward a coordinated accent pair. Auto-dismisses after 12 s; opening Suggest also dismisses it.
- **Reset visibility** — the reset link is **hidden entirely** when a palette is already at its default, because the `UX4G Default` chip already conveys that state. Showing a disabled or no-op reset was noise.
- **`ResetConfirmPopover`** is exported from here and reused by `TypographyTab`. It anchors right-aligned to the reset link, flips above near the bottom edge, and dismisses on outside click or Escape.

`ApplySummary` and `TemplateBrowser` are also defined in this file. The local `ApplySummary` here is **dead code** — superseded by the unified `components/ApplySummary.tsx`. It is reproduced verbatim for fidelity; deleting it is safe and recommended for a clean build.


**`theme-craft-demo/src/components/ColorsTab.tsx`**

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  generateSecondaryFromPrimary, generateTertiaryFromPrimary, rampFromDbimSteps,
  suggestAccentPairs, MOODS_ORDER, MOOD_REASONS,
  isValidHex, normalizeHex, STOPS, type Ramp, type Mood, type AccentPair
} from '../lib/ramp';
import { contrastRatio } from '../lib/wcag';

// Pick a readable hex-pill text colour + translucent backdrop for a given box colour.
function pillStyle(hex: string): { color: string; background: string } {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150
    ? { color: '#1E1E1E', background: 'rgba(0, 0, 0, 0.10)' }
    : { color: '#FFFFFF', background: 'rgba(255, 255, 255, 0.22)' };
}
import { CURATED_CATEGORIES, DBIM, DEFAULTS, type CuratedTemplate, type DbimTemplate, type CategoryName } from '../lib/templates';
import { Icon } from './Icon';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { ColorPicker } from './ColorPicker';
import { SemanticPreviewContent, ComponentPreviewContent } from './Previews';
import type { SidePreviewType } from '../App';

const TOOLTIPS = {
  primary:   'Your Primary brand colour. We generate the full 11-stop ramp (50–950) around this value in OKLCH so steps look perceptually even. Used for CTAs, links, focus rings and tinted surfaces.',
  secondary: 'Your Secondary brand colour, an accent that complements Primary. Use Suggest to generate a coordinated Secondary + Tertiary pair from one colour-wheel harmony (in OKLCH), or set it manually.',
  tertiary:  'Optional Tertiary accent for illustrations, badges, and chart series. Leave blank to keep the UX4G default. Suggest derives it together with Secondary so the two form a balanced figure with Primary.'
};

type Props = {
  primaryHex: string;
  setPrimaryHex: (h: string) => void;
  pulsePrimaryEdit?: boolean;                 // tour: breathe a glow on the Primary edit icon
  setPrimaryRamp: (r: Ramp | null) => void;  // DBIM ramp override (null = use generated)
  secondaryHex: string;
  setSecondaryHex: (h: string) => void;
  tertiaryHex: string;
  setTertiaryHex: (h: string) => void;
  primaryRamp: Ramp | null;
  secondaryRamp: Ramp | null;
  tertiaryRamp: Ramp | null;
  loaded: { primary: string; secondary: string; tertiary: string };
  anyChanged: boolean;
  changeCount?: number;   // combined colour + typography change count (for the footer)
  colorsChanged: { primary: boolean; secondary: boolean; tertiary: boolean };
  onToast: (t: { kind: 'success' | 'error'; text: string }) => void;
  onOpenApply: () => void;   // opens the unified App-level review/apply dialog
  templateModalOpen?: boolean;
  onTemplateModalClose?: () => void;
  onOpenSidePreview?: (t: SidePreviewType) => void;
};

type Modal =
  | { type: 'template'; tab: 'dbim' | 'ux4g' }
  | null;

export default function ColorsTab(props: Props) {
  const {
    primaryHex, setPrimaryHex, setPrimaryRamp, pulsePrimaryEdit,
    secondaryHex, setSecondaryHex,
    tertiaryHex, setTertiaryHex,
    primaryRamp, secondaryRamp, tertiaryRamp,
    anyChanged, changeCount = 0, onToast, onOpenApply,
    templateModalOpen, onTemplateModalClose,
  } = props;

  const [modal, setModal] = useState<Modal>(null);
  const [colorPreview, setColorPreview] = useState<'semantic' | 'component' | null>(null);
  const [recommended, setRecommended] = useState<{ secondary?: boolean; tertiary?: boolean }>({});
  // Where the current Primary colour came from — drives its source tag.
  const [primarySource, setPrimarySource] = useState<'default' | 'dbim' | 'ux4g' | 'custom'>('default');

  // "UX4G Default" = matches the canonical design-system value (not just unchanged-since-open).
  const atDefault = (hex: string, def: string) => isValidHex(hex) && normalizeHex(hex) === normalizeHex(def);
  // Shared accent-pair suggestion panel (Secondary + Tertiary together)
  const [accentOpen, setAccentOpen] = useState(false);
  const [mood, setMood] = useState<Mood>('Balanced');
  const bodyRef = useRef<HTMLDivElement>(null);

  // Coachmark on Suggest: shown the moment the user manually changes the Primary
  // colour, nudging them to pick a coordinated accent pairing for it.
  const [showSuggestHint, setShowSuggestHint] = useState(false);

  // When preview opens, scroll body to top so Primary Colour section is visible above the sheet
  useEffect(() => {
    if (colorPreview) bodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [colorPreview]);

  useEffect(() => { if (templateModalOpen) setModal({ type: 'template', tab: 'dbim' }); }, [templateModalOpen]);

  // Auto-dismiss the nudge after a while; opening Suggest also dismisses it.
  useEffect(() => {
    if (!showSuggestHint) return;
    const id = setTimeout(() => setShowSuggestHint(false), 12000);
    return () => clearTimeout(id);
  }, [showSuggestHint]);
  useEffect(() => { if (accentOpen) setShowSuggestHint(false); }, [accentOpen]);


  function doReset(palette: 'primary' | 'secondary' | 'tertiary') {
    if (palette === 'primary') { setPrimaryRamp(null); setPrimaryHex(DEFAULTS.primary); setPrimarySource('default'); }
    if (palette === 'secondary') setSecondaryHex(DEFAULTS.secondary);
    if (palette === 'tertiary')  setTertiaryHex(DEFAULTS.tertiary);
    setRecommended(r => ({ ...r, [palette]: false }));
    onToast({ kind: 'success', text: `${palette[0].toUpperCase() + palette.slice(1)} reset to UX4G default` });
  }

  function applyTemplateCurated(t: CuratedTemplate) {
    setPrimaryRamp(null);              // generated ramp from the seed
    setPrimaryHex(t.primaryHex);
    setSecondaryHex(t.secondaryHex);
    setTertiaryHex(t.tertiaryHex);
    setRecommended({ secondary: true, tertiary: true });
    setPrimarySource('ux4g');
    closeTemplateModal();
    onToast({ kind: 'success', text: `Template "${t.name}" loaded. Review and Apply` });
  }
  function applyTemplateDbim(t: DbimTemplate) {
    // Expand the 5 official swatches into an 11-stop ramp that contains them
    // exactly (DBIM-compliant), and drive Primary from that ramp's 500.
    const ramp = rampFromDbimSteps(t.steps);
    const base = ramp['500'];
    setPrimaryRamp(ramp);
    setPrimaryHex(base);
    setSecondaryHex(generateSecondaryFromPrimary(base));
    setTertiaryHex(generateTertiaryFromPrimary(base));
    setRecommended({ secondary: true, tertiary: true });
    setPrimarySource('dbim');
    closeTemplateModal();
    onToast({ kind: 'success', text: `DBIM "${t.name}" loaded. Review and Apply` });
  }
  function closeTemplateModal() {
    setModal(null);
    if (onTemplateModalClose) onTemplateModalClose();
  }

  // Apply a coordinated Secondary + Tertiary pair in one action.
  function applyAccentPair(pair: AccentPair) {
    setSecondaryHex(pair.secondary);
    setTertiaryHex(pair.tertiary);
    setRecommended({ secondary: true, tertiary: true });
    setAccentOpen(false);
  }

  return (
    <>
      <div className="template-bar" data-tour="templates">
        <Button
          size="sm"
          onClick={() => setModal({ type: 'template', tab: 'dbim' })}
          iconLeft={<Icon name="palette" size={14} weight={500} />}
        >
          DBIM templates
        </Button>
        <Button
          size="sm"
          onClick={() => setModal({ type: 'template', tab: 'ux4g' })}
          iconLeft={<Icon name="palette" size={14} weight={500} />}
        >
          UX4G templates
        </Button>
      </div>

      <div className="body" ref={bodyRef}>
        <PaletteSection
          tourId="primary"
          pulseEdit={pulsePrimaryEdit}
          title="Primary Colour"
          tooltip={TOOLTIPS.primary}
          hex={primaryHex} onHexChange={(h) => { setPrimaryRamp(null); setPrimaryHex(h); setPrimarySource('custom'); setShowSuggestHint(true); }}
          ramp={primaryRamp}
          isDefault={atDefault(primaryHex, DEFAULTS.primary)}
          recommended={primarySource === 'ux4g'}
          dbim={primarySource === 'dbim'}
          onReset={() => doReset('primary')}
        />

        <div className="section-divider" style={{ margin: '6px -16px' }} />

        <div className="accent-group" data-tour="accent">
          <div className="accent-group-head">
            <span className="accent-group-title">Accent Colours</span>
            <Tooltip text="Secondary and Tertiary are accents that complement Primary. Suggest derives them together from a single colour-wheel harmony (in OKLCH), so Primary, Secondary and Tertiary form a balanced trio.">
              <Icon name="info" size={14} weight={500} />
            </Tooltip>
            <Button
              size="sm"
              className="suggest-magic"
              style={{ marginLeft: 'auto' }}
              active={accentOpen}
              disabled={!isValidHex(primaryHex)}
              onClick={() => setAccentOpen(o => !o)}
              data-tour="suggest"
              title="Suggest a coordinated Secondary + Tertiary pair from Primary"
              iconLeft={<Icon name="auto_awesome" size={12} weight={600} filled />}
            >
              Suggest
            </Button>

            {showSuggestHint && (
              <div className="suggest-coach" role="status">
                <div className="suggest-coach-body">
                  <Icon name="auto_awesome" size={14} weight={600} filled />
                  <span className="suggest-coach-text">
                    Tip: tap <strong>Suggest</strong> for a coordinated Secondary&nbsp;+&nbsp;Tertiary pairing based on your new Primary colour.
                  </span>
                </div>
                <button type="button" className="suggest-coach-x" onClick={() => setShowSuggestHint(false)}>Got it</button>
              </div>
            )}
          </div>

          {accentOpen && isValidHex(primaryHex) ? (
            <AccentSuggestPanel
              primaryHex={primaryHex}
              mood={mood}
              onSelectMood={setMood}
              onApply={applyAccentPair}
              onCancel={() => setAccentOpen(false)}
            />
          ) : (
            <>
              <PaletteSection
                title="Secondary Colour"
                tooltip={TOOLTIPS.secondary}
                hex={secondaryHex} onHexChange={(h) => { setSecondaryHex(h); setRecommended(r => ({ ...r, secondary: false })); }}
                ramp={secondaryRamp}
                recommended={recommended.secondary}
                isDefault={atDefault(secondaryHex, DEFAULTS.secondary) && !recommended.secondary}
                onReset={() => doReset('secondary')}
              />

              <div className="accent-subdivider" />

              <PaletteSection
                title="Tertiary Colour"
                tooltip={TOOLTIPS.tertiary}
                hex={tertiaryHex} onHexChange={(h) => { setTertiaryHex(h); setRecommended(r => ({ ...r, tertiary: false })); }}
                ramp={tertiaryRamp}
                recommended={recommended.tertiary}
                isDefault={atDefault(tertiaryHex, DEFAULTS.tertiary) && !recommended.tertiary}
                optional
                onReset={() => doReset('tertiary')}
              />
            </>
          )}
        </div>
      </div>

      <div className="footer" data-tour="apply">
        <span className={`hint ${anyChanged ? 'info' : ''}`}>
          {anyChanged ? `${changeCount} change${changeCount === 1 ? '' : 's'}` : 'No changes to apply'}
        </span>
        <Button
          intent="primary"
          disabled={!anyChanged}
          onClick={onOpenApply}
        >Review &amp; apply changes</Button>
      </div>

      {colorPreview && (
        <div className="inline-preview-backdrop" onClick={() => setColorPreview(null)} />
      )}
      {colorPreview && (
        <div className="inline-preview-sheet" role="dialog" aria-modal="true" aria-label="Components preview">
          <div className="inline-preview-head">
            <div className="inline-preview-titles">
              <span className="section-title">Components</span>
              <span className="t-caption">Live simulation · updates as you change Primary</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setColorPreview(null)}
              aria-label="Close preview"
            >
              <Icon name="close" size={18} weight={500} />
            </button>
          </div>
          <div className="inline-preview-body">
            <ComponentPreviewContent ramp={primaryRamp} />
          </div>
        </div>
      )}

      {modal?.type === 'template' && (
        <TemplateBrowser
          initialTab={modal.tab}
          onCancel={closeTemplateModal}
          onPickCurated={applyTemplateCurated}
          onPickDbim={applyTemplateDbim}
          activePrimary={primaryHex}
          activeIsDbim={primarySource === 'dbim'}
        />
      )}
    </>
  );
}

/* ---------- Palette Section ---------- */
type PSProps = {
  title: string;
  tooltip: string;
  hex: string;
  onHexChange: (h: string) => void;
  ramp: Ramp | null;
  recommended?: boolean;
  dbim?: boolean;
  isDefault?: boolean;
  optional?: boolean;
  onReset: () => void;
  tourId?: string;
  pulseEdit?: boolean;
};
function PaletteSection({
  title, tooltip, hex, onHexChange, ramp, recommended, dbim, isDefault, optional, onReset, tourId, pulseEdit
}: PSProps) {
  const [draft, setDraft] = useState(hex);
  const swatchRef = useRef<HTMLDivElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Live, uncommitted colour shown in the swatch while the picker is open.
  const [previewHex, setPreviewHex] = useState<string | null>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { setDraft(hex); }, [hex]);

  const isEmpty = draft.trim() === '' || draft.trim() === '#';
  const valid = isValidHex(draft);
  // What the swatch renders: the live preview when editing, otherwise the committed draft.
  const liveHex = previewHex && isValidHex(previewHex) ? normalizeHex(previewHex)
    : (valid ? normalizeHex(draft) : null);
  const validOrEmpty = valid || (optional && isEmpty);

  // Lightest ramp stop that clears WCAG AA (4.5:1) on white. Stops get darker as the
  // number rises, so this stop and every darker one are AA-safe for text/icons on white.
  const firstAaStop = ramp ? STOPS.find(s => contrastRatio(ramp[s], '#FFFFFF') >= 4.5) : undefined;

  function commit(value: string) {
    setDraft(value);
    if (isValidHex(value)) onHexChange(normalizeHex(value));
  }

  return (
    <section className="section palette-section" data-tour={tourId}>
      <div className="section-head">
        <span className="section-title">{title}</span>
        <Tooltip text={tooltip}>
          <Icon name="info" size={14} weight={500} />
        </Tooltip>
        {optional && <span className="section-optional">(optional)</span>}
        {isDefault && !recommended && !dbim && (
          <span className="chip chip-default">UX4G Default</span>
        )}
        {dbim && (
          <span className="chip chip-dbim">
            <Icon name="palette" size={12} weight={600} />
            DBIM template
          </span>
        )}
        {recommended && (
          <span className="chip chip-recommended">
            <Icon name="auto_awesome" size={12} weight={600} filled />
            Suggested
          </span>
        )}
        {!isDefault && (
          <button
            ref={resetRef}
            className="reset-link"
            style={{ marginLeft: 'auto' }}
            onClick={() => setConfirmReset(o => !o)}
            aria-expanded={confirmReset}
            title="Reset to UX4G default"
          >Reset to UX4G default</button>
        )}
        {!isDefault && confirmReset && (
          <ResetConfirmPopover
            anchorRef={resetRef}
            title={title}
            onCancel={() => setConfirmReset(false)}
            onConfirm={() => { onReset(); setConfirmReset(false); }}
          />
        )}
      </div>
      <div className="palette-main">
        <div
          ref={swatchRef}
          className={`color-box ${liveHex ? '' : 'empty'} ${pickerOpen ? 'is-editing' : ''}`}
          style={liveHex ? { background: liveHex } : undefined}
        >
          <button
            type="button"
            className={`color-box-edit${pulseEdit ? ' tour-pulse' : ''}`}
            onClick={() => setPickerOpen(o => !o)}
            aria-label={`Edit ${title}`}
            aria-expanded={pickerOpen}
            title="Edit colour"
          >
            <Icon name="edit" size={14} weight={500} />
          </button>
          <input
            type="text"
            className="color-box-hex"
            style={liveHex ? pillStyle(liveHex) : undefined}
            value={previewHex ?? draft}
            onChange={(e) => commit(e.target.value)}
            placeholder={optional ? 'Optional' : '#000000'}
            spellCheck={false}
            maxLength={7}
            aria-label={`${title} hex value`}
          />
        </div>
        {ramp ? (
          <div className="ramp-tall">
            {STOPS.map(stop => (
              <div key={stop} className={`ramp-col ${stop === firstAaStop ? 'aa-start' : ''}`}>
                <div
                  className="ramp-bar"
                  style={{ background: ramp[stop] }}
                  title={`${stop}  ·  ${ramp[stop]}  ·  ${contrastRatio(ramp[stop], '#FFFFFF').toFixed(1)}:1 on white${stop === firstAaStop ? '  ·  first AA-safe stop · this and darker pass AA for text/icons on white' : ''}`}
                >
                  {stop === firstAaStop && (
                    <span className="ramp-aa-badge" title="First stop that clears WCAG AA (4.5:1) on white. This stop and darker are safe for text & icons on white">AA</span>
                  )}
                </div>
                <span className="ramp-num">{stop}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="ramp-tall greyed">
            {STOPS.map(stop => (
              <div key={stop} className="ramp-col">
                <div className="ramp-bar" style={{ background: '#E5E5E5' }} />
                <span className="ramp-num">{stop}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {!validOrEmpty && (
        <div className="error-msg">Invalid hex value. Must be 6 characters (e.g. #6A4EFF)</div>
      )}
      {pickerOpen && (valid || isEmpty) && swatchRef.current?.closest('.plugin') &&
        createPortal(
          <div className="cp-scrim" onMouseDown={() => { setPickerOpen(false); setPreviewHex(null); }} />,
          swatchRef.current.closest('.plugin') as Element
        )}
      {pickerOpen && (valid || isEmpty) && (
        <ColorPicker
          anchorRef={swatchRef}
          color={valid ? normalizeHex(draft) : '#FFFFFF'}
          onChange={(h) => { setDraft(h); onHexChange(h); }}
          onPreview={(h) => setPreviewHex(h)}
          onClose={() => { setPickerOpen(false); setPreviewHex(null); }}
        />
      )}
    </section>
  );
}

/* ---------- Accent Suggest Panel (paired Secondary + Tertiary) ---------- */
type ASPProps = {
  primaryHex: string;
  mood: Mood;
  onSelectMood: (m: Mood) => void;
  onApply: (pair: AccentPair) => void;
  onCancel: () => void;
};
function AccentSuggestPanel({ primaryHex, mood, onSelectMood, onApply, onCancel }: ASPProps) {
  const pairs = suggestAccentPairs(primaryHex);
  const selected = pairs.find(p => p.mood === mood) ?? pairs[0];

  return (
    <div className="alt-panel accent-panel">
      <div className="accent-panel-head">
        <span className="accent-panel-title">Suggest a coordinated pair</span>
      </div>
      <div className="alt-intents">
        {MOODS_ORDER.map((m) => (
          <button
            key={m}
            type="button"
            className={`intent-chip ${mood === m ? 'selected' : ''}`}
            onClick={() => onSelectMood(m)}
            title={MOOD_REASONS[m]}
          >
            {m}
          </button>
        ))}
      </div>

      {selected && (
        <div className="accent-card">
          <div className="accent-card-head">
            <span className="accent-card-scheme">
              {selected.scheme}
              <Tooltip text={selected.reason}>
                <span className="accent-card-info"><Icon name="info" size={14} weight={500} /></span>
              </Tooltip>
            </span>
          </div>
          <div className="accent-pair-preview">
            <span className="accent-pair-col">
              <span className="accent-pair-sw" style={{ background: selected.secondary }} />
              <span className="accent-pair-role">Secondary</span>
              <span className="accent-pair-hex">{selected.secondary}</span>
            </span>
            <span className="accent-pair-col">
              <span className="accent-pair-sw" style={{ background: selected.tertiary }} />
              <span className="accent-pair-role">Tertiary</span>
              <span className="accent-pair-hex">{selected.tertiary}</span>
            </span>
          </div>
          <div className="accent-card-actions">
            <Button size="sm" onClick={onCancel}>Cancel</Button>
            <Button size="sm" intent="primary" onClick={() => onApply(selected)}>Use pair</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Template Browser ---------- */
function TemplateBrowser({ initialTab, onCancel, onPickCurated, onPickDbim, activePrimary, activeIsDbim }:
  { initialTab: 'dbim' | 'ux4g'; onCancel: () => void; onPickCurated: (t: CuratedTemplate) => void; onPickDbim: (t: DbimTemplate) => void; activePrimary: string; activeIsDbim: boolean }) {
  // The set is fixed by which button opened the browser (no in-modal switching).
  const activeTab = initialTab;
  const [activeCategory, setActiveCategory] = useState<CategoryName>('Warm');
  const activeCat = CURATED_CATEGORIES.find(c => c.name === activeCategory)!;

  // Edge fades for the horizontally-scrolling chip row (shown only when it overflows).
  const chipRef = useRef<HTMLDivElement>(null);
  const [chipFade, setChipFade] = useState({ left: false, right: false });
  function updateChipFade() {
    const el = chipRef.current;
    if (!el) return;
    setChipFade({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }
  useEffect(() => { if (activeTab === 'ux4g') updateChipFade(); }, [activeTab]);

  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{activeTab === 'dbim' ? 'DBIM templates' : 'UX4G templates'}</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          {activeTab === 'dbim' ? (
            <div className="tpl-grid">
              {DBIM.map(t => {
                const selected = activeIsDbim && normalizeHex(activePrimary) === rampFromDbimSteps(t.steps)['500'];
                return (
                  <button
                    key={t.name}
                    className={`tpl-card ${selected ? 'selected' : ''}`}
                    onClick={() => onPickDbim(t)}
                  >
                    <div className="tpl-card-swatches">
                      {t.steps.map((hex, i) => (
                        <div key={i} className="tpl-card-sw" style={{ background: hex }} />
                      ))}
                    </div>
                    <div className="tpl-card-name">
                      <span>{t.name}</span>
                      {selected && <Icon name="check" size={14} weight={600} style={{ color: 'var(--accent-brand)' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className={`tpl-chip-wrap${chipFade.left ? ' fade-left' : ''}${chipFade.right ? ' fade-right' : ''}`}>
                <div className="tpl-chip-row tpl-chip-scroll" ref={chipRef} onScroll={updateChipFade}>
                  {CURATED_CATEGORIES.map(c => (
                    <button
                      key={c.name}
                      className={`tpl-chip ${c.name === activeCategory ? 'active' : ''}`}
                      onClick={() => setActiveCategory(c.name)}
                    >{c.name}</button>
                  ))}
                </div>
              </div>
              <div className="tpl-grid" style={{ marginTop: 10 }}>
                {activeCat.palettes.map(t => (
                  <button
                    key={t.name}
                    className={`tpl-card ${activePrimary === t.primaryHex ? 'selected' : ''}`}
                    onClick={() => onPickCurated(t)}
                  >
                    <div className="tpl-card-swatches">
                      <div className="tpl-card-sw" style={{ background: t.primaryHex }} />
                      <div className="tpl-card-sw" style={{ background: t.secondaryHex }} />
                      <div className="tpl-card-sw" style={{ background: t.tertiaryHex }} />
                    </div>
                    <div className="tpl-card-name">
                      <span>{t.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Apply Summary ---------- */
function ApplySummary({ changed, onCancel, onConfirm }:
  { changed: { primary: boolean; secondary: boolean; tertiary: boolean }; onCancel: () => void; onConfirm: () => void }) {
  const totalVars = (changed.primary ? 22 : 0) + (changed.secondary ? 22 : 0) + (changed.tertiary ? 22 : 0);
  const row = (key: 'primary' | 'secondary' | 'tertiary', label: string) => {
    const isChanged = changed[key];
    return (
      <div className="apply-row" key={key}>
        <div className={`apply-status ${isChanged ? 'ok' : 'skip'}`}>
          <Icon name={isChanged ? 'check' : 'remove'} size={12} weight={700} />
        </div>
        <div className="apply-row-text">
          <span className="lbl">{label}</span>
          <span className={`dtl ${!isChanged ? 'skip' : ''}`}>
            {isChanged ? '11 solid stops + 11 alpha stops' : 'No changes, skipped'}
          </span>
        </div>
      </div>
    );
  };
  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review changes before applying</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="t-body">You are about to update the following Base colour tokens in this file:</div>
          <div className="apply-summary">
            {row('primary', 'Primary palette')}
            {row('secondary', 'Secondary palette')}
            {row('tertiary', 'Tertiary palette')}
          </div>
          <div className="apply-total">
            <span className="lbl">Total variables to write</span>
            <span className="t-mono">{totalVars}</span>
          </div>
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
          <Button intent="primary" onClick={onConfirm}>Apply to file</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Reset Confirm (popover anchored to the Reset link) ---------- */
export function ResetConfirmPopover({ anchorRef, title, onCancel, onConfirm }: {
  anchorRef: React.RefObject<HTMLElement>;
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Anchor the popover to the Reset link, right-aligned, flipping above near the bottom.
  useLayoutEffect(() => {
    const a = anchorRef.current, pop = popRef.current;
    if (!a || !pop) return;
    const r = a.getBoundingClientRect();
    const w = pop.offsetWidth || 220, h = pop.offsetHeight || 96, m = 8;
    const frame = a.closest('.plugin') as HTMLElement | null;
    const b = frame
      ? frame.getBoundingClientRect()
      : ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } as DOMRect);

    let left = r.right - w;
    if (left < b.left + m) left = b.left + m;
    if (left + w > b.right - m) left = b.right - w - m;

    let top = r.bottom + 6;
    if (top + h > b.bottom - m) {
      const above = r.top - h - 6;
      top = above >= b.top + m ? above : Math.max(b.top + m, b.bottom - h - m);
    }
    setPos({ top, left });
  }, [anchorRef]);

  // Dismiss on outside click + Escape
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onCancel();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onCancel(); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onCancel]);

  return createPortal(
    <div
      ref={popRef}
      className="reset-pop"
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
      onMouseDown={(e) => e.stopPropagation()}
      role="dialog"
    >
      <p className="reset-pop-msg">Reset <strong>{title}</strong> to the UX4G default?</p>
      <div className="reset-pop-actions">
        <button type="button" className="reset-pop-btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="reset-pop-btn danger" onClick={onConfirm}>Reset</button>
      </div>
    </div>,
    document.body
  );
}
```
### 9.6 `TypographyTab.tsx` (VERBATIM)

Two `FontBlock`s (Default Font, Display Font), each showing a default-values card, a swap indicator, and a mapped-values card.

- **Progressive disclosure.** While a section sits at its UX4G default the editable mapped-values table is collapsed behind an "Edit default values" button. Users who do not want to touch weights never see the weight machinery.
- **`WeightPill`** — a live specimen: each pill renders its own name *in the weight it represents*, in the chosen family. Clicking opens a sheet offering "Auto" plus every weight the family actually has. Picking the weight that Auto would have chosen **clears the override** rather than setting it, so it is not falsely flagged as a change.
- **`FontSheet`** — searchable font picker over the real installed list, windowed at 60 entries with infinite scroll (font lists run to hundreds of families). Focus uses `preventScroll: true` so opening the sheet does not scroll the tab behind it.
- **Payload reporting.** The tab owns the weight overrides but not the apply. It reports its resolved payload upward via `onPayloadChange` on every relevant change, so `App.tsx` can apply typography even while the user is on the Colours tab.
- **"Display unchanged" note** — when the UI font changed but Display did not, an inline note states Display will not be written, making the partial write transparent.

`ApplyTypoSummary` at the bottom is **dead code** (superseded by the unified dialog), reproduced for fidelity. Safe to delete.


**`theme-craft-demo/src/components/TypographyTab.tsx`**

```tsx
import { useState, useRef, useEffect, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import {
  type FontEntry, type WeightKey, resolveWeight, availableWeights, exactStyle,
  type ScaleFamily
} from '../lib/fonts';
import { Icon } from './Icon';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { ResetConfirmPopover } from './ColorsTab';
import { TypeScalePreviewContent } from './Previews';
import type { SidePreviewType } from '../App';

type UiWeightToken = 'Regular' | 'Medium' | 'SemiBold' | 'Bold';
type DisplayWeightToken = 'DisplaySemiBold' | 'DisplayBold';
type AnyWeightToken = UiWeightToken | DisplayWeightToken;

const UI_TOKENS: UiWeightToken[] = ['Regular','Medium','SemiBold','Bold'];
const DISPLAY_TOKENS: DisplayWeightToken[] = ['DisplaySemiBold','DisplayBold'];

function tokenToRequested(token: AnyWeightToken): WeightKey {
  if (token === 'DisplaySemiBold') return 'SemiBold';
  if (token === 'DisplayBold')     return 'Bold';
  return token as WeightKey;
}

// CSS weight for a style, so a pill can render itself in its own weight (a live specimen).
const WEIGHT_CSS: Record<WeightKey, number> = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };

// Friendly label — drop the redundant "Display" prefix inside the Display section.
function tokenLabel(token: AnyWeightToken): string {
  if (token === 'DisplaySemiBold') return 'SemiBold';
  if (token === 'DisplayBold')     return 'Bold';
  return token;
}

type Props = {
  uiFontIdx: number;
  setUiFontIdx: (i: number) => void;
  displayFontIdx: number;
  setDisplayFontIdx: (i: number) => void;
  loaded: { ui: number; display: number };
  typoChanged: { ui: boolean; display: boolean };
  anyChanged: boolean;
  changeCount?: number;   // combined colour + typography change count (for the footer)
  onToast: (t: { kind: 'success' | 'error'; text: string }) => void;
  onOpenApply: () => void;                      // opens the unified App-level dialog
  onPayloadChange: (payload: unknown) => void;  // reports the current typography payload up to App
  tourRevealDefaultFont?: boolean;              // tour: force the Default-font editor open
  fonts: FontEntry[];
  displayFonts: FontEntry[];
  defaultUi: number;        // canonical UX4G UI font index (Noto Sans)
  defaultDisplay: number;   // canonical UX4G display font index (Noto Sans Display)
  activeFamily: ScaleFamily;
  setActiveFamily: (f: ScaleFamily) => void;
  onOpenSidePreview: (t: SidePreviewType) => void;
};

export default function TypographyTab(props: Props) {
  const { uiFontIdx, setUiFontIdx, displayFontIdx, setDisplayFontIdx, loaded, typoChanged, anyChanged, changeCount = 0, onToast, onOpenApply, onPayloadChange, tourRevealDefaultFont, fonts, displayFonts, defaultUi, defaultDisplay, activeFamily, setActiveFamily, onOpenSidePreview } = props;
  const [previewOpen, setPreviewOpen] = useState(false);
  // Manual weight overrides per token (token → chosen style). Cleared when "Reset" clicked.
  const [weightOverrides, setWeightOverrides] = useState<Partial<Record<AnyWeightToken, WeightKey>>>({});
  // Per-section reset confirmation popovers
  const [confirmReset, setConfirmReset] = useState<'ui' | 'display' | null>(null);
  const resetUiRef = useRef<HTMLButtonElement>(null);
  const resetDisplayRef = useRef<HTMLButtonElement>(null);

  const uiFont = fonts[uiFontIdx] ?? fonts[0];
  const displayFont = displayFonts[displayFontIdx] ?? displayFonts[0];

  // A section is "at default" when its font is the UX4G default AND it has no manual weight overrides.
  // "At UX4G default" = the canonical font (not just the file's current value) with no weight overrides.
  const uiIsDefault = uiFontIdx === defaultUi && !UI_TOKENS.some(t => weightOverrides[t]);
  const displayIsDefault = displayFontIdx === defaultDisplay && !DISPLAY_TOKENS.some(t => weightOverrides[t]);

  // Resolve a token to the exact Figma style string for the given font, honouring overrides.
  function styleFor(font: FontEntry, token: AnyWeightToken): string {
    const requested = tokenToRequested(token);
    const resolved: WeightKey = weightOverrides[token] ?? (resolveWeight(font, requested).style as WeightKey);
    return exactStyle(font, resolved);
  }

  // Report the current typography payload up to App (which owns the unified apply).
  // App applies this when the user confirms — even from the Colours tab.
  useEffect(() => {
    onPayloadChange({
      ui: {
        family: uiFont.figmaFamily ?? uiFont.name,
        weights: {
          Regular:  styleFor(uiFont, 'Regular'),
          Medium:   styleFor(uiFont, 'Medium'),
          SemiBold: styleFor(uiFont, 'SemiBold'),
          Bold:     styleFor(uiFont, 'Bold'),
        },
      },
      display: {
        family: displayFont.figmaFamily ?? displayFont.name,
        weights: {
          SemiBold: styleFor(displayFont, 'DisplaySemiBold'),
          Bold:     styleFor(displayFont, 'DisplayBold'),
        },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiFontIdx, displayFontIdx, weightOverrides, uiFont, displayFont]);

  function resetUiFont() {
    setUiFontIdx(defaultUi);
    setWeightOverrides(o => { const n = { ...o }; UI_TOKENS.forEach(t => delete n[t]); return n; });
    setConfirmReset(null);
    onToast({ kind: 'success', text: 'Default font reset to UX4G default' });
  }
  function resetDisplayFont() {
    setDisplayFontIdx(defaultDisplay);
    setWeightOverrides(o => { const n = { ...o }; DISPLAY_TOKENS.forEach(t => delete n[t]); return n; });
    setConfirmReset(null);
    onToast({ kind: 'success', text: 'Display font reset to UX4G default' });
  }

  function setOverride(token: AnyWeightToken, style: WeightKey) {
    setWeightOverrides(o => ({ ...o, [token]: style }));
  }
  function clearOverride(token: AnyWeightToken) {
    setWeightOverrides(o => {
      const n = { ...o };
      delete n[token];
      return n;
    });
  }

  return (
    <>
      <div className="template-bar" style={{ justifyContent: 'flex-end' }}>
        <Button
          size="sm"
          onClick={() => setPreviewOpen(true)}
          iconLeft={<Icon name="format_size" size={14} weight={500} />}
        >
          Type scale preview
        </Button>
      </div>

      <div className="body body--scroll" data-tour="typography">
        <FontBlock
          tour
          forceReveal={tourRevealDefaultFont}
          title="Default Font"
          caption="The system's working text · Heading, Title, Body & Label"
          tooltip="The default font drives every working text style: Heading, Title, Body and Label. It's mapped to the Font Family / Primary variable and used across the system UI."
          isDefault={uiIsDefault}
          resetRef={resetUiRef}
          confirmOpen={confirmReset === 'ui'}
          onToggleReset={() => setConfirmReset(c => c === 'ui' ? null : 'ui')}
          onCancelReset={() => setConfirmReset(null)}
          onConfirmReset={resetUiFont}
          fonts={fonts}
          valueIdx={uiFontIdx}
          onChangeFont={setUiFontIdx}
          font={uiFont}
          defaultFont={fonts[defaultUi]}
          tokens={UI_TOKENS}
          weightOverrides={weightOverrides}
          onSetOverride={setOverride}
          onClearOverride={clearOverride}
        />

        <div className="section-divider" />

        <FontBlock
          title="Display Font"
          caption="Large display sizes only · hero headings & banners"
          tooltip="The display font is reserved for large display sizes: hero headings and banners. It's mapped to the Font Family / Display variable and only applies at Display scale."
          isDefault={displayIsDefault}
          resetRef={resetDisplayRef}
          confirmOpen={confirmReset === 'display'}
          onToggleReset={() => setConfirmReset(c => c === 'display' ? null : 'display')}
          onCancelReset={() => setConfirmReset(null)}
          onConfirmReset={resetDisplayFont}
          fonts={displayFonts}
          valueIdx={displayFontIdx}
          onChangeFont={setDisplayFontIdx}
          font={displayFont}
          defaultFont={displayFonts[defaultDisplay]}
          tokens={DISPLAY_TOKENS}
          weightOverrides={weightOverrides}
          onSetOverride={setOverride}
          onClearOverride={clearOverride}
          note={!typoChanged.display && typoChanged.ui ? (
            <div className="typo-note">
              <Icon name="info" size={12} weight={500} filled />
              <span>Display unchanged, it won't be written on Apply</span>
            </div>
          ) : null}
        />
      </div>

      <div className="footer" data-tour="apply">
        <span className={`hint ${anyChanged ? 'info' : ''}`}>
          {anyChanged ? `${changeCount} change${changeCount === 1 ? '' : 's'}` : 'No changes to apply'}
        </span>
        <Button intent="primary" disabled={!anyChanged} onClick={onOpenApply}>
          Review &amp; apply changes
        </Button>
      </div>

      {previewOpen && (
        <div className="inline-preview-backdrop" onClick={() => setPreviewOpen(false)} />
      )}
      {previewOpen && (
        <div className="inline-preview-sheet" role="dialog" aria-modal="true" aria-label="Type Scale Preview">
          <div className="inline-preview-head">
            <div className="inline-preview-titles">
              <span className="section-title">Type Scale Preview</span>
              <span className="t-caption">Display · Heading · Title · Body · Label</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
            >
              <Icon name="close" size={18} weight={500} />
            </button>
          </div>
          <div className="inline-preview-body">
            <TypeScalePreviewContent
              uiFont={uiFont}
              displayFont={displayFont}
              activeFamily={activeFamily}
              setActiveFamily={setActiveFamily}
            />
          </div>
        </div>
      )}

    </>
  );
}

/* ---------- Font Block — one font family + its weight tokens ---------- */
type FontBlockProps = {
  title: string;
  caption: string;
  tooltip: string;
  isDefault: boolean;
  resetRef: RefObject<HTMLButtonElement>;
  confirmOpen: boolean;
  onToggleReset: () => void;
  onCancelReset: () => void;
  onConfirmReset: () => void;
  fonts: FontEntry[];
  valueIdx: number;
  onChangeFont: (i: number) => void;
  font: FontEntry;
  defaultFont: FontEntry;
  tokens: AnyWeightToken[];
  weightOverrides: Partial<Record<AnyWeightToken, WeightKey>>;
  onSetOverride: (t: AnyWeightToken, s: WeightKey) => void;
  onClearOverride: (t: AnyWeightToken) => void;
  note?: ReactNode;
  tour?: boolean;          // tag this block's edit panel for the guided tour
  forceReveal?: boolean;   // tour: force the mapped-values editor open
};
function FontBlock(p: FontBlockProps) {
  // While the section is at its UX4G default the editable "Mapped values" table is
  // collapsed — only an "Edit default values" button shows until the user opts in.
  const [revealMapped, setRevealMapped] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const showMapped = !p.isDefault || revealMapped || !!p.forceReveal;
  const fontChanged = p.font.name !== p.defaultFont.name;
  const cols = `repeat(${p.tokens.length}, 1fr)`;

  return (
    <section className="section typo-section" ref={sectionRef}>
      <div className="section-head">
        <span className="section-title">{p.title}</span>
        <Tooltip text={p.tooltip}>
          <Icon name="info" size={14} weight={500} />
        </Tooltip>
        {p.isDefault && <span className="chip chip-default">UX4G Default</span>}
      </div>
      {p.note}
      <div className="weights-stack">
        {/* Default values — label band (with the default font name) on top, weights below */}
        <div className="wt-card">
          <table className="weights-table">
            <tbody>
              <tr>
                <td className="wt-band wt-band-default" colSpan={p.tokens.length}>
                  {p.defaultFont.name} <span className="wt-band-tag">(Default)</span>
                </td>
              </tr>
              <tr>
                {p.tokens.map(token => {
                  const { style } = resolveWeight(p.defaultFont, tokenToRequested(token));
                  return (
                    <td key={`hdr-${token}`} className="wt-default-cell">
                      <span style={{ fontFamily: p.defaultFont.cssFamily, fontWeight: WEIGHT_CSS[style as WeightKey] }}>
                        {tokenLabel(token)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {showMapped ? (
          <>
            {/* Swap spacer — purely visual connector between default & mapped, one per column */}
            <div className="wt-swap-row" style={{ gridTemplateColumns: cols }} aria-hidden="true">
              {p.tokens.map(token => (
                <span key={`swap-${token}`} className="wt-swap-icon">
                  <Icon name="swap_vert" size={20} weight={500} />
                </span>
              ))}
            </div>

            {/* Mapped values — light primary card by default; turns light secondary once any value changes */}
            <div className={`wt-card wt-card-mapped${!p.isDefault ? ' is-changed' : ''}`} data-tour={p.tour ? 'typo-edit-panel' : undefined}>
              <table className="weights-table">
                <tbody>
                  <tr>
                    {p.tokens.map(token => (
                      <td key={`dat-${token}`} className="wt-data-cell">
                        <WeightPill
                          token={token}
                          font={p.font}
                          override={p.weightOverrides[token]}
                          onSetOverride={(s) => p.onSetOverride(token, s)}
                          onClearOverride={() => p.onClearOverride(token)}
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="wt-mapped-foot" colSpan={p.tokens.length}>
                      <div className="wt-foot-row">
                        <button type="button" className={`wt-font-trigger${fontChanged ? ' is-changed' : ''}`} onClick={() => setSheetOpen(true)} title="Choose a font to map to">
                          <span className="wt-font-trigger-name">{p.font.name}</span>
                          {fontChanged && <span className="wt-band-tag">(Mapped)</span>}
                          <Icon name="expand_more" size={16} weight={600} className="wt-band-chev" />
                        </button>
                        {p.isDefault ? (
                          <button
                            type="button"
                            className="wt-card-dismiss"
                            onClick={() => setRevealMapped(false)}
                            title="Close"
                            aria-label="Close"
                          >
                            <Icon name="close" size={15} weight={500} />
                            Close
                          </button>
                        ) : (
                          <button
                            ref={p.resetRef}
                            type="button"
                            className="wt-card-reset"
                            onClick={p.onToggleReset}
                            aria-expanded={p.confirmOpen}
                            title="Reset to UX4G default"
                          >Reset to UX4G default</button>
                        )}
                      </div>
                      {p.confirmOpen && (
                        <ResetConfirmPopover anchorRef={p.resetRef} title={p.title} onCancel={p.onCancelReset} onConfirm={() => { p.onConfirmReset(); setRevealMapped(false); }} />
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <button type="button" className="wt-edit-btn" onClick={() => setRevealMapped(true)}>
            <Icon name="edit" size={14} weight={500} />
            Edit default values
          </button>
        )}
      </div>
      <FontSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        fonts={p.fonts}
        valueIdx={p.valueIdx}
        onChange={p.onChangeFont}
        title={`Choose ${p.title.toLowerCase()}`}
        hostRef={sectionRef}
      />
    </section>
  );
}

/* ---------- Weight Pill — live specimen + remap menu ---------- */
function WeightPill({ token, font, override, onSetOverride, onClearOverride }: {
  token: AnyWeightToken;
  font: FontEntry;
  override?: WeightKey;
  onSetOverride: (s: WeightKey) => void;
  onClearOverride: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const requested = tokenToRequested(token);
  const auto = resolveWeight(font, requested);
  const resolvedStyle: WeightKey = override ?? (auto.style as WeightKey);
  const isOverridden = !!override;
  const isFallback = !isOverridden && auto.fallback;
  const opts = availableWeights(font);
  const label = tokenLabel(token);

  useEffect(() => {
    if (!open) return;
    setHost(ref.current?.closest('.plugin') ?? document.body);
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const status = isOverridden
    ? `Manually set to ${resolvedStyle}`
    : isFallback
      ? `${font.name} has no ${requested}, falling back to ${resolvedStyle}`
      : `Matched to the font's ${resolvedStyle}`;

  return (
    <div ref={ref} className="weight-pill-wrap">
      <button
        type="button"
        className={`weight-pill${isFallback ? ' is-fallback' : ''}${isOverridden ? ' is-override' : ''}${open ? ' is-open' : ''}`}
        onClick={() => setOpen(o => !o)}
        title={status}
      >
        <span className="weight-pill-name" style={{ fontFamily: font.cssFamily, fontWeight: WEIGHT_CSS[resolvedStyle] }}>{resolvedStyle}</span>
        {(isFallback || isOverridden) && <span className="weight-pill-dot" />}
        <Icon name="expand_more" size={11} weight={500} className="weight-pill-chev" />
      </button>
      {open && host && createPortal(
        <div className="fontsheet-scrim" onClick={() => setOpen(false)}>
          <div className="fontsheet" onClick={(e) => e.stopPropagation()}>
            <div className="fontsheet-head">
              <span className="fontsheet-title">Map the <strong>{label}</strong> weight</span>
              <button type="button" className="modal-x" onClick={() => setOpen(false)} aria-label="Close">
                <Icon name="close" size={18} weight={500} />
              </button>
            </div>
            <div className="fontsheet-list">
              <button
                type="button"
                className={`fontsheet-item ${!isOverridden ? 'selected' : ''}`}
                onClick={() => { onClearOverride(); setOpen(false); }}
              >
                <span className="fontsheet-item-name">Auto</span>
                <span className="fontsheet-item-meta">
                  <span className="fontsheet-item-sub">{auto.style}{auto.fallback ? ' · fallback' : ''}</span>
                  {!isOverridden && <Icon name="check" size={16} weight={600} className="check" />}
                </span>
              </button>
              <div className="fontsheet-sep" />
              {opts.map(w => (
                <button
                  key={w}
                  type="button"
                  className={`fontsheet-item ${override === w ? 'selected' : ''}`}
                  onClick={() => {
                    // Picking the weight that already matches the UX4G default is the same as
                    // "Auto" — clear the override so it isn't flagged as a change.
                    if (w === auto.style) onClearOverride(); else onSetOverride(w);
                    setOpen(false);
                  }}
                >
                  <span className="fontsheet-item-name" style={{ fontFamily: font.cssFamily, fontWeight: WEIGHT_CSS[w] }}>{w}</span>
                  <span className="fontsheet-item-meta">
                    {override === w && <Icon name="check" size={16} weight={600} className="check" />}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>,
        host
      )}
    </div>
  );
}

/* ---------- Font Sheet — bottomsheet font picker (controlled) ---------- */
function FontSheet({ open, onClose, fonts, valueIdx, onChange, title, hostRef }: {
  open: boolean;
  onClose: () => void;
  fonts: FontEntry[];
  valueIdx: number;
  onChange: (i: number) => void;
  title: string;
  hostRef: RefObject<HTMLElement>;
}) {
  const [host, setHost] = useState<Element | null>(null);
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(60);   // lazy-loaded window
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setHost(hostRef.current?.closest('.plugin') ?? document.body);
    setQuery('');
    setVisible(60);
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Focus the search WITHOUT scrolling the tab behind the sheet into view.
  useEffect(() => {
    if (open && host) inputRef.current?.focus({ preventScroll: true });
  }, [open, host]);

  if (!open || !host) return null;

  const q = query.trim().toLowerCase();
  const matches = fonts.map((f, i) => ({ f, i })).filter(({ f }) => !q || f.name.toLowerCase().includes(q));
  const shown = matches.slice(0, visible);

  // Reveal more as the user nears the bottom (infinite scroll).
  function onListScroll() {
    const el = listRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      setVisible(v => (v < matches.length ? v + 60 : v));
    }
  }

  return createPortal(
    <div className="fontsheet-scrim" onMouseDown={onClose}>
      <div className="fontsheet" onMouseDown={(e) => e.stopPropagation()}>
        <div className="fontsheet-head">
          <span className="fontsheet-title">{title}</span>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} weight={500} />
          </button>
        </div>
        <div className="fontsheet-search-wrap">
          <Icon name="search" size={16} weight={500} className="fontsheet-search-icon" />
          <input
            ref={inputRef}
            className="fontsheet-search"
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisible(60); }}
            placeholder={`Search ${fonts.length} fonts…`}
            spellCheck={false}
          />
        </div>
        <div className="fontsheet-list" ref={listRef} onScroll={onListScroll}>
          {shown.map(({ f, i }) => (
            <button
              type="button"
              key={f.name + i}
              className={`fontsheet-item ${i === valueIdx ? 'selected' : ''}`}
              onClick={() => { onChange(i); onClose(); }}
            >
              <span className="fontsheet-item-name" style={{ fontFamily: f.cssFamily }}>{f.name}</span>
              <span className="fontsheet-item-meta">
                <span className="fontsheet-item-preview" style={{ fontFamily: f.cssFamily }}>Ag</span>
                {i === valueIdx && <Icon name="check" size={16} weight={600} className="check" />}
              </span>
            </button>
          ))}
          {shown.length === 0 && <div className="fontsheet-empty">No fonts match “{query}”</div>}
        </div>
      </div>
    </div>,
    host
  );
}

/* ---------- Apply Typo Summary ---------- */
function ApplyTypoSummary({
  uiFont, displayFont, loadedUi, loadedDisplay,
  uiChanged, displayChanged, onCancel, onConfirm
}: {
  uiFont: FontEntry; displayFont: FontEntry; loadedUi: FontEntry; loadedDisplay: FontEntry;
  uiChanged: boolean; displayChanged: boolean;
  onCancel: () => void; onConfirm: () => void;
}) {
  const total = (uiChanged ? 1 : 0) + (displayChanged ? 1 : 0) + 6;
  const row = (key: string, label: string, changed: boolean, fromVal: string, toVal: string) => (
    <div className="apply-row" key={key}>
      <div className={`apply-status ${changed ? 'ok' : 'skip'}`}>
        <Icon name={changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{label}</span>
        <span className={`dtl ${!changed ? 'skip' : ''}`}>
          {changed ? (
            <>
              <span className="t-mono">{fromVal}</span>
              <Icon name="arrow_forward" size={12} weight={500} style={{ margin: '0 6px', verticalAlign: 'middle' }} />
              <span className="t-mono" style={{ color: 'var(--accent-brand)' }}>{toVal}</span>
            </>
          ) : 'unchanged, will not be written'}
        </span>
      </div>
    </div>
  );
  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review font changes</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="apply-summary">
            {row('ui', 'UI font (Font Family / Primary)', uiChanged, loadedUi.name, uiFont.name)}
            {row('display', 'Display font (Font Family / Display)', displayChanged, loadedDisplay.name, displayFont.name)}
            <div className="apply-row">
              <div className="apply-status ok"><Icon name="check" size={12} weight={700} /></div>
              <div className="apply-row-text">
                <span className="lbl">Weight tokens</span>
                <span className="dtl" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  6 mapped <Icon name="check" size={12} weight={600} style={{ color: 'var(--status-success)' }} />
                </span>
              </div>
            </div>
          </div>
          <div className="apply-total">
            <span className="lbl">Variables to write</span>
            <span className="t-mono">{total}</span>
          </div>
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
          <Button intent="primary" onClick={onConfirm}>Apply to file</Button>
        </div>
      </div>
    </div>
  );
}

```
### 9.7 `Previews.tsx` (VERBATIM)

Three read-only preview bodies, rendered either in the side panel or in a bottom sheet.

- **Semantic** — maps Primary's stops onto their semantic roles (500 CTA default, 600 hover and link text, 700 pressed, 200 disabled, 400 focus ring, 50 and 100 tints) plus Tertiary's accent and background. Includes an explicit note that Secondary has no semantic mapping, so its absence does not read as a bug.
- **Component** — Primary applied to mock UX4G buttons, a text field, and tags.
- **Type scale** — five family tabs, every row rendered live in the selected typeface at its real size, line height and weight.


**`theme-craft-demo/src/components/Previews.tsx`**

```tsx
import type { Ramp } from '../lib/ramp';
import type { FontEntry, ScaleFamily } from '../lib/fonts';
import { SCALE_FAMILIES, SCALE_ROWS } from '../lib/fonts';
import { Icon } from './Icon';
import { UXButton, UXTextField, UXTag, VariantGroup } from './UX4G';

/* ---------- Semantic Preview Content (no wrapper) ---------- */
export function SemanticPreviewContent({ ramp, tertiaryRamp }: { ramp: Ramp | null; tertiaryRamp: Ramp | null }) {
  if (!ramp) return <div className="t-caption">Set a valid Primary colour to see the semantic preview.</div>;
  const items = [
    { hex: ramp['500'], stop: '500', label: 'Primary CTA · default' },
    { hex: ramp['600'], stop: '600', label: 'Primary CTA · hover · Link text' },
    { hex: ramp['700'], stop: '700', label: 'Primary CTA · pressed' },
    { hex: ramp['200'], stop: '200', label: 'Primary CTA · disabled' },
    { hex: ramp['400'], stop: '400', label: 'Focus ring' },
    { hex: ramp['50'],  stop: '50',  label: 'Primary background tint' },
    { hex: ramp['100'], stop: '100', label: 'Subtle tint (cards)' }
  ];
  return (
    <>
      <div className="cp-block" style={{ gap: 10 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Primary semantics</div>
        <div className="sem-list">
          {items.map(it => (
            <div key={it.stop} className="sem-row">
              <div className="sem-sw" style={{ background: it.hex }} />
              <div className="sem-meta">
                <span className="t-label">{it.label}</span>
                <span className="t-caption">Primary/{it.stop}  ·  {it.hex}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {tertiaryRamp && (
        <div className="cp-block" style={{ gap: 10 }}>
          <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Tertiary semantics</div>
          <div className="sem-list">
            <div className="sem-row">
              <div className="sem-sw" style={{ background: tertiaryRamp['500'] }} />
              <div className="sem-meta">
                <span className="t-label">Tertiary accent badge</span>
                <span className="t-caption">Tertiary/500  ·  {tertiaryRamp['500']}</span>
              </div>
            </div>
            <div className="sem-row">
              <div className="sem-sw" style={{ background: tertiaryRamp['50'] }} />
              <div className="sem-meta">
                <span className="t-label">Tertiary background</span>
                <span className="t-caption">Tertiary/50  ·  {tertiaryRamp['50']}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="banner info" style={{ marginTop: 0, marginBottom: 0 }}>
        <span className="ic"><Icon name="info" size={16} weight={500} filled /></span>
        <span className="txt">Secondary has no semantic mapping, not shown here</span>
      </div>
    </>
  );
}

/* ---------- Component Preview Content ---------- */
export function ComponentPreviewContent({ ramp }: { ramp: Ramp | null }) {
  if (!ramp) return <div className="t-caption">Set a valid Primary colour to see the component preview.</div>;
  return (
    <>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Button</div>
        <VariantGroup title="Filled">
          <UXButton label="Default" size="S" type="filled" state="default" ramp={ramp} />
          <UXButton label="Hover" size="S" type="filled" state="hover" ramp={ramp} />
          <UXButton label="Disabled" size="S" type="filled" state="disabled" ramp={ramp} />
        </VariantGroup>
        <VariantGroup title="Outlined">
          <UXButton label="Default" size="S" type="outlined" state="default" ramp={ramp} />
          <UXButton label="Hover" size="S" type="outlined" state="hover" ramp={ramp} />
        </VariantGroup>
      </div>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Text Field</div>
        <VariantGroup title="Filled">
          <UXTextField label="Full name" state="filled" value="Citizen of India" caption="As per Aadhaar" ramp={ramp} />
        </VariantGroup>
      </div>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Tag</div>
        <VariantGroup title="Tonal">
          <UXTag label="Neutral" color="neutral" ramp={ramp} />
          <UXTag label="Brand" color="brand" ramp={ramp} />
          <UXTag label="Success" color="success" ramp={ramp} />
          <UXTag label="Warning" color="warning" ramp={ramp} />
          <UXTag label="Error" color="error" ramp={ramp} />
        </VariantGroup>
      </div>
    </>
  );
}

/* ---------- Type Scale Preview Content ---------- */
export function TypeScalePreviewContent({
  uiFont, displayFont, activeFamily, setActiveFamily
}: {
  uiFont: FontEntry; displayFont: FontEntry;
  activeFamily: ScaleFamily; setActiveFamily: (f: ScaleFamily) => void;
}) {
  return (
    <>
      <div className="scale-pills">
        {SCALE_FAMILIES.map(f => (
          <button
            key={f}
            className={`scale-pill ${f === activeFamily ? 'active' : ''}`}
            onClick={() => setActiveFamily(f)}
          >{f}</button>
        ))}
      </div>
      <div>
        {SCALE_ROWS[activeFamily].map(row => {
          const family = activeFamily === 'Display' ? displayFont : uiFont;
          return (
            <div key={row.name} className="scale-row">
              <span className="scale-meta">{row.name}  ·  {row.size}/{row.lh}  ·  {row.weight}</span>
              <span
                className="scale-sample"
                style={{
                  fontFamily: family.cssFamily,
                  fontSize: row.size,
                  lineHeight: `${row.lh}px`,
                  fontWeight: row.cssWeight
                }}
              >{row.sample}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
```
### 9.8 `UX4G.tsx` (VERBATIM)

Mock UX4G components for the component preview — Button, Text Field, Tag, plus a `VariantGroup` helper. Dimensions and colour logic mirror the real Figma components (their node ids are in the file's comments).

These are **presentational mocks**, not the real design system. They exist so the preview can restyle instantly from a ramp with no Figma round-trip. If the real components change, update these to match — nothing enforces it.


**`theme-craft-demo/src/components/UX4G.tsx`**

```tsx
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from './Icon';
import type { Ramp } from '../lib/ramp';

/* ============================================================
   UX4G Button — Filled / Outlined / Text · Sizes S/M/L
   Based on Figma component d309600729a4f3884886a39fbadf3fb908bed1de
   ============================================================ */

type BtnSize = 'S' | 'M' | 'L';
type BtnType = 'filled' | 'outlined' | 'text';
type BtnState = 'default' | 'hover' | 'pressed' | 'disabled';

const BTN_DIMS: Record<BtnSize, { h: number; px: number; font: number; lh: number; gap: number; iconSize: number }> = {
  S: { h: 32, px: 12, font: 13, lh: 16, gap: 4, iconSize: 16 },
  M: { h: 36, px: 16, font: 14, lh: 18, gap: 6, iconSize: 18 },
  L: { h: 40, px: 20, font: 16, lh: 20, gap: 6, iconSize: 20 }
};

export type UXButtonProps = {
  label: string;
  size?: BtnSize;
  type?: BtnType;
  state?: BtnState;
  ramp?: Ramp;
  leadingIcon?: string;
  trailingIcon?: string;
};

export function UXButton({ label, size = 'L', type = 'filled', state = 'default', ramp, leadingIcon, trailingIcon }: UXButtonProps) {
  const d = BTN_DIMS[size];

  // Brand colors from ramp (or fallback)
  const brand500 = ramp?.['500'] ?? '#5C3ACA';
  const brand600 = ramp?.['600'] ?? '#4A2BC2';
  const brand700 = ramp?.['700'] ?? '#3A20A0';
  const brand200 = ramp?.['200'] ?? '#B8A6ED';
  const brand50  = ramp?.['50']  ?? '#EEEAFA';

  let bg = 'transparent';
  let color = '#FAFAFA';
  let border = 'none';

  if (type === 'filled') {
    if (state === 'disabled') {
      bg = brand200; color = '#FAFAFA';
    } else if (state === 'hover') {
      bg = brand700; color = '#FAFAFA';
    } else if (state === 'pressed') {
      bg = brand700; color = '#FAFAFA';
    } else {
      bg = brand600; color = '#FAFAFA';
    }
  } else if (type === 'outlined') {
    if (state === 'disabled') {
      color = brand200; border = `1px solid ${brand200}`;
    } else if (state === 'hover') {
      bg = brand50; color = brand700; border = `1px solid ${brand700}`;
    } else if (state === 'pressed') {
      bg = brand50; color = brand700; border = `1px solid ${brand700}`;
    } else {
      color = brand600; border = `1px solid ${brand600}`;
    }
  } else if (type === 'text') {
    if (state === 'disabled') color = brand200;
    else if (state === 'hover' || state === 'pressed') { color = brand700; bg = brand50; }
    else color = brand600;
  }

  const style: CSSProperties = {
    height: d.h,
    paddingLeft: d.px,
    paddingRight: d.px,
    fontSize: d.font,
    lineHeight: `${d.lh}px`,
    gap: d.gap,
    background: bg,
    color,
    border,
    fontWeight: 500,
    fontFamily: '"Noto Sans", sans-serif',
    borderRadius: 8,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: state === 'disabled' ? 'not-allowed' : 'pointer',
    whiteSpace: 'nowrap',
    boxSizing: 'border-box',
    transition: 'background 120ms, color 120ms, border-color 120ms'
  };

  return (
    <button type="button" style={style} disabled={state === 'disabled'}>
      {leadingIcon && <Icon name={leadingIcon} size={d.iconSize} weight={500} />}
      <span style={{ padding: '0 4px' }}>{label}</span>
      {trailingIcon && <Icon name={trailingIcon} size={d.iconSize} weight={500} />}
    </button>
  );
}

/* ============================================================
   UX4G Text Field — Size S/M · States Default/Filled/Focus/Error/Disabled
   Based on Figma component ac2483ef7b116252b37d6729333e8ff516db5d0f
   ============================================================ */

type TfSize = 'S' | 'M';
type TfState = 'default' | 'filled' | 'focus' | 'error' | 'disabled';

const TF_DIMS: Record<TfSize, { h: number; px: number; font: number; lh: number; r: number }> = {
  S: { h: 32, px: 12, font: 14, lh: 20, r: 8 },
  M: { h: 40, px: 14, font: 14, lh: 20, r: 8 }
};

export type UXTextFieldProps = {
  label?: string;
  required?: boolean;
  placeholder?: string;
  value?: string;
  caption?: string;
  size?: TfSize;
  state?: TfState;
  leadingIcon?: string;
  trailingIcon?: string;
  ramp?: Ramp;
};

export function UXTextField({
  label, required, placeholder = 'Placeholder', value, caption,
  size = 'M', state = 'default', leadingIcon, trailingIcon, ramp
}: UXTextFieldProps) {
  const d = TF_DIMS[size];
  const brand500 = ramp?.['500'] ?? '#5C3ACA';

  let border = '1px solid #E5E5E5';
  let bg = '#FFFFFF';
  let textColor = '#171717';

  if (state === 'focus') border = `2px solid ${brand500}`;
  else if (state === 'error') border = '2px solid #DB372D';
  else if (state === 'disabled') { bg = '#F5F5F5'; textColor = '#A3A3A3'; }

  const isEmpty = state === 'default' && !value;
  const displayValue = state === 'filled' ? (value || 'Citizen of India') : value;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && (
        <div style={{
          fontSize: 12, fontWeight: 500, color: '#404040',
          display: 'flex', alignItems: 'center', gap: 4
        }}>
          <span>{label}</span>
          {required && <span style={{ color: '#DB372D' }}>*</span>}
        </div>
      )}
      <div style={{
        height: d.h,
        padding: `0 ${state === 'focus' || state === 'error' ? d.px - 1 : d.px}px`,
        border,
        borderRadius: d.r,
        background: bg,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        boxSizing: 'border-box'
      }}>
        {leadingIcon && <Icon name={leadingIcon} size={16} weight={500} style={{ color: '#737373' }} />}
        <span style={{
          flex: 1,
          fontSize: d.font,
          lineHeight: `${d.lh}px`,
          fontFamily: '"Noto Sans", sans-serif',
          color: isEmpty ? '#737373' : textColor,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {isEmpty ? placeholder : (displayValue ?? placeholder)}
        </span>
        {trailingIcon && <Icon name={trailingIcon} size={16} weight={500} style={{ color: '#737373' }} />}
      </div>
      {caption && (
        <div style={{
          fontSize: 12, color: state === 'error' ? '#DB372D' : '#737373',
          display: 'flex', alignItems: 'center', gap: 4
        }}>
          <Icon name={state === 'error' ? 'error' : 'info'} size={12} weight={500} />
          <span>{caption}</span>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   UX4G Tag — Size S/M · Color Neutral/Brand/Success/Warning/Error · Type Tonal/Outlined
   Based on Figma component 98cf901ed9105f4ab26e5e7140345e8fe82e6372
   ============================================================ */

type TagSize = 'S' | 'M';
type TagColor = 'neutral' | 'brand' | 'success' | 'warning' | 'error';
type TagType = 'tonal' | 'outlined';

const TAG_DIMS: Record<TagSize, { h: number; px: number; font: number; iconSize: number }> = {
  S: { h: 20, px: 8, font: 12, iconSize: 14 },
  M: { h: 24, px: 10, font: 12, iconSize: 16 }
};

export type UXTagProps = {
  label: string;
  size?: TagSize;
  color?: TagColor;
  type?: TagType;
  leadingIcon?: string;
  ramp?: Ramp;
};

export function UXTag({ label, size = 'S', color = 'neutral', type = 'tonal', leadingIcon, ramp }: UXTagProps) {
  const d = TAG_DIMS[size];

  const COLORS: Record<TagColor, { bg: string; fg: string; border: string }> = {
    neutral: { bg: '#E5E5E5', fg: '#171717', border: '#A3A3A3' },
    brand:   { bg: ramp?.['100'] ?? '#D7CDF5', fg: ramp?.['700'] ?? '#3A20A0', border: ramp?.['600'] ?? '#4A2BC2' },
    success: { bg: '#DCFCE7', fg: '#15803D', border: '#15803D' },
    warning: { bg: '#FEF3C7', fg: '#B45309', border: '#B45309' },
    error:   { bg: '#FEE2E2', fg: '#C0143C', border: '#C0143C' }
  };
  const c = COLORS[color];

  const style: CSSProperties = {
    height: d.h,
    padding: `0 ${d.px}px`,
    fontSize: d.font,
    fontWeight: 500,
    fontFamily: '"Noto Sans", sans-serif',
    background: type === 'tonal' ? c.bg : 'transparent',
    color: c.fg,
    border: type === 'outlined' ? `1px solid ${c.border}` : 'none',
    borderRadius: 4,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    whiteSpace: 'nowrap',
    boxSizing: 'border-box',
    lineHeight: 1
  };

  return (
    <span style={style}>
      {leadingIcon && <Icon name={leadingIcon} size={d.iconSize} weight={500} filled />}
      <span>{label}</span>
    </span>
  );
}

/* ============================================================
   Helper — render a labeled group of variants
   ============================================================ */

export function VariantGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 10, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: 0.4 }}>{title}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {children}
      </div>
    </div>
  );
}
```
### 9.9 `ApplySummary.tsx` (VERBATIM)

The unified review dialog. One Colours section and one Typography section, each row showing before → after (a single representative swatch, not all 11 stops — showing 22 swatches per palette was noise) or "No change".

This is the last gate: **nothing is written until the user clicks "Apply to file" here.**


**`theme-craft-demo/src/components/ApplySummary.tsx`**

```tsx
import { Icon } from './Icon';
import { Button } from './Button';

export type ColorChange = { name: string; changed: boolean; before: string; after: string };
export type FontChange = { name: string; changed: boolean; before: string; after: string };

type Props = {
  colors: ColorChange[];   // Primary / Secondary / Tertiary (representative 500 swatch)
  anyColor: boolean;
  typo: FontChange[];      // Default font / Display font
  anyTypo: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

// Unified review dialog: shows a Colours section and a Typography section, each
// with a before → after preview (or "No change …"). "Apply to file" writes
// everything that changed across both, in one action.
export function ApplySummary({ colors, anyColor, typo, anyTypo, onCancel, onConfirm }: Props) {
  const nothing = !anyColor && !anyTypo;

  const colorRow = (r: ColorChange) => (
    <div className="apply-row" key={r.name}>
      <div className={`apply-status ${r.changed ? 'ok' : 'skip'}`}>
        <Icon name={r.changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{r.name}</span>
        {r.changed ? (
          <span className="apply-ba">
            <span className="apply-sw" style={{ background: r.before }} />
            <span className="apply-ba-val">{r.before}</span>
            <Icon name="arrow_forward" size={13} weight={600} />
            <span className="apply-sw" style={{ background: r.after }} />
            <span className="apply-ba-val strong">{r.after}</span>
          </span>
        ) : (
          <span className="dtl skip">No change</span>
        )}
      </div>
    </div>
  );

  const fontRow = (r: FontChange) => (
    <div className="apply-row" key={r.name}>
      <div className={`apply-status ${r.changed ? 'ok' : 'skip'}`}>
        <Icon name={r.changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{r.name}</span>
        {r.changed ? (
          <span className="apply-ba">
            <span className="apply-ba-val">{r.before}</span>
            <Icon name="arrow_forward" size={13} weight={600} />
            <span className="apply-ba-val strong">{r.after}</span>
          </span>
        ) : (
          <span className="dtl skip">No change</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review changes before applying</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="apply-section">
            <div className="apply-section-head"><Icon name="palette" size={14} weight={600} /> Colours</div>
            {anyColor
              ? <div className="apply-summary">{colors.map(colorRow)}</div>
              : <div className="apply-empty">No change in colours</div>}
          </div>

          <div className="apply-section">
            <div className="apply-section-head"><Icon name="text_fields" size={14} weight={600} /> Typography</div>
            {anyTypo
              ? <div className="apply-summary">{typo.map(fontRow)}</div>
              : <div className="apply-empty">No change in typography</div>}
          </div>
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
          <Button intent="primary" disabled={nothing} onClick={onConfirm}>Apply to file</Button>
        </div>
      </div>
    </div>
  );
}
```
### 9.10 `Tour.tsx` (VERBATIM)

The guided onboarding tour — a spotlight over real UI plus a coach card. It replaced a static welcome screen because a walkthrough that points at the actual interface teaches the interface.

How it works: each step names a `data-tour` attribute; the tour finds that element inside `.plugin`, scrolls it into view, measures it, and positions a card below (or above, or overlaid, depending on room). Because switching tabs unmounts and remounts elements, measurement **retries across up to 40 animation frames** rather than assuming the target exists on first look. Keyboard: Escape closes, arrows and Enter navigate.

The ten steps, and why they are in this order (the order was revised from user feedback):

1. **Intro** — what the plugin is for
2. **Tabs** — orientation
3. **Templates** — the fastest path to a result
4. **Primary** — the core action; the swatch's edit icon "breathes" a glow to signal it is clickable
5. **Accent colours** — placed *before* Suggest, because the user first needs to know components theme from Primary alone and that accents are additive
6. **Suggest** — now that accents make sense
7. **Fonts** — the tab switches silently; there is no "now we are in Typography" step, which tested as filler
8. **Change fonts and weights** — `forceReveal` opens the collapsed editor so the spotlight has a target
9. **Review and apply** — after both tabs have been seen
10. **Replay** — the help button

First run is detected by the absence of `localStorage['ux4g_tc_welcome_seen']`, read and written through try/catch because storage can be unavailable in sandboxed contexts (a failed write simply means the tour shows again). The `?` button in the topbar replays it at any time.

One CSS detail: the breathing-glow keyframe must retain `translateX(-50%)` in **every** frame, or the element jumps sideways as it scales.

**`theme-craft-demo/src/components/Tour.tsx`**

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';

export type TourStep = {
  // data-tour attribute of the element to spotlight; null = centered intro card.
  target: string | null;
  tab: 'colors' | 'typography';
  title: string;
  body: React.ReactNode;
};

type Rect = { top: number; left: number; width: number; height: number };
type CardPos = { top: number; left: number; place: 'below' | 'above' | 'over' | 'center' };

type Props = {
  steps: TourStep[];
  index: number;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
};

const CARD_W = 280;
const GAP = 12;   // gap between spotlight and card
const PAD = 8;    // spotlight padding around the target

export function Tour({ steps, index, onNext, onBack, onClose }: Props) {
  const step = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  const cardRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardPos, setCardPos] = useState<CardPos | null>(null);

  // 1) Find + measure the target (relative to the plugin frame). Retries across
  //    frames because a tab switch unmounts/remounts the target element.
  useLayoutEffect(() => {
    const plugin = document.querySelector('.plugin') as HTMLElement | null;
    if (!plugin) return;
    let raf = 0;
    let tries = 0;
    const measure = () => {
      if (!step.target) { setRect(null); return; }
      const el = plugin.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      if (!el) { if (tries++ < 40) raf = requestAnimationFrame(measure); return; }
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      const pr = plugin.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - pr.top, left: r.left - pr.left, width: r.width, height: r.height });
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [step.target, index]);

  // 2) Place the card once it (and the rect) are known — below the target if there's
  //    room, otherwise above; centred for the intro step.
  useLayoutEffect(() => {
    const plugin = document.querySelector('.plugin') as HTMLElement | null;
    if (!plugin) return;
    const pr = plugin.getBoundingClientRect();
    const ch = cardRef.current?.offsetHeight ?? 150;
    const cw = cardRef.current?.offsetWidth ?? CARD_W;

    if (!step.target || !rect) {
      setCardPos({ top: (pr.height - ch) / 2, left: (pr.width - cw) / 2, place: 'center' });
      return;
    }
    let left = rect.left + rect.width / 2 - cw / 2;
    left = Math.max(GAP, Math.min(left, pr.width - cw - GAP));

    const belowTop = rect.top + rect.height + PAD + GAP;
    let top: number;
    let place: CardPos['place'];
    if (belowTop + ch <= pr.height - GAP) {
      top = belowTop; place = 'below';
    } else {
      const aboveTop = rect.top - PAD - GAP - ch;
      if (aboveTop >= GAP) { top = aboveTop; place = 'above'; }
      else { top = Math.max(GAP, pr.height - ch - GAP); place = 'over'; }
    }
    setCardPos({ top, left, place });
  }, [rect, step.target, index]);

  // Keyboard: Esc closes, arrows / Enter navigate.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); isLast ? onClose() : onNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (!isFirst) onBack(); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isFirst, isLast, onNext, onBack, onClose]);

  const spotStyle = rect
    ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
    : undefined;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={`Tour step ${index + 1} of ${steps.length}`}>
      {/* Click-blocker. For the centred intro it also paints the dim (no spotlight to do it). */}
      <div className={`tour-block ${rect ? '' : 'is-dim'}`} onClick={(e) => e.stopPropagation()} />

      {rect && <div className="tour-spot" style={spotStyle} />}

      <div
        ref={cardRef}
        className={`tour-card ${cardPos ? `place-${cardPos.place}` : ''}`}
        style={{ top: cardPos?.top ?? 0, left: cardPos?.left ?? 0, width: CARD_W, visibility: cardPos ? 'visible' : 'hidden' }}
      >
        <div className="tour-card-head">
          <span className="tour-step-count">{index + 1} / {steps.length}</span>
          <button type="button" className="tour-skip" onClick={onClose}>Skip</button>
        </div>
        <h3 className="tour-card-title">{step.title}</h3>
        <p className="tour-card-body">{step.body}</p>
        <div className="tour-card-actions">
          <div className="tour-nav">
            {!isFirst && (
              <Button size="sm" onClick={onBack}>Back</Button>
            )}
            <Button
              size="sm"
              intent="primary"
              onClick={isLast ? onClose : onNext}
              iconRight={isLast ? undefined : <Icon name="arrow_forward" size={14} weight={600} />}
            >
              {isFirst ? 'Start tour' : isLast ? 'Done' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## 10. Source — `src/App.tsx` and `src/main.tsx` (VERBATIM)

### 10.1 `App.tsx` (VERBATIM)

499 lines. Owns all state, the tour, the message wiring, and the apply orchestration.

**Ramp selection — the trickiest logic in the file.** For each palette, `App` decides which of three ramps to use:

1. If the user has **not** changed the palette → the file's **actual** ramp as read on open (`loadedRamps`). This is what stops the plugin from ever regenerating or subtly altering values the user did not ask to change.
2. If the value sits at the **canonical UX4G default** → the official `DEFAULT_RAMPS` verbatim.
3. Otherwise → `generateRamp(hex)`.

Plus a fourth path for Primary: `primaryRampOverride`, set when a DBIM palette is chosen, which wins over everything until cleared.

**Self-theming chrome.** The plugin tints its own buttons, links and selected states from the user's Primary, written to `--accent-brand` and `--accent-rgb` on `document.documentElement`. But a pale or pastel Primary would make the plugin's own UI unreadable, so if the raw colour fails 4.5:1 on white it drops to the first stop in `600 → 700 → 800 → 900 → 950` that passes. The same guard applies to Secondary for the accent-card wash.

This is a small touch that does a lot: the plugin visibly *becomes* the theme being authored.

**Apply orchestration.** `applyAll` posts up to two messages — `apply-colors` and `apply-typography` — recording each in a `pendingApply` ref. Each returns its own `apply-done`, and the blocking overlay clears only when both have. A 25-second timeout clears it regardless, so an unresponsive sandbox cannot strand the user. Outside Figma the same code path just updates local state and toasts.

> A latent bug fixed here during review: the timeout handler referenced a non-existent `pendingBaseline` variable. It is `pendingApply.current = {}`. If you retype this file, keep that.

**Font hydration.** Both the catalogue (from `list-fonts`) and the file state (from `ready`) must arrive before the pickers can be set to the file's current fonts. A `fontsHydrated` flag guards this so it runs exactly once. Canonical indices for Noto Sans and Noto Sans Display are computed by search, not hard-coded, because the catalogue is sorted alphabetically from whatever is installed.

**The UX4G logo** is an inline SVG in the topbar — two paths, brand purple `#6A4EFF` and `#A66ACC`. Inlined rather than referenced so it survives the single-file build. To rebrand, replace this SVG (see §15).


**`theme-craft-demo/src/App.tsx`**

```tsx
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { DEFAULTS, DEFAULT_RAMPS } from './lib/templates';
import { UI_FONTS, DISPLAY_FONTS, SCALE_FAMILIES, buildFontCatalogue, type ScaleFamily, type FontEntry } from './lib/fonts';
import { generateRamp, isValidHex, normalizeHex, type Ramp, type Stop } from './lib/ramp';
import { contrastRatio } from './lib/wcag';
import { inFigma, postToPlugin, onPluginMessage } from './lib/bridge';
import ColorsTab from './components/ColorsTab';
import TypographyTab from './components/TypographyTab';
import { Icon } from './components/Icon';
import { Button } from './components/Button';
import { SemanticPreviewContent, ComponentPreviewContent, TypeScalePreviewContent } from './components/Previews';
import { ApplySummary } from './components/ApplySummary';
import { Tour, type TourStep } from './components/Tour';

const TOUR_SEEN_KEY = 'ux4g_tc_welcome_seen';
// First run = no record in localStorage (guarded — storage can be unavailable in
// some sandboxed contexts). Reopened anytime via the topbar help button.
function readTourSeen(): boolean {
  try { return localStorage.getItem(TOUR_SEEN_KEY) === '1'; } catch { return false; }
}
function markTourSeen() {
  try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch { /* storage blocked — show again next time */ }
}

// Guided walkthrough — each step spotlights a real element (by its data-tour
// attribute) and switches to the tab that element lives on.
const TOUR_STEPS: TourStep[] = [
  { target: null, tab: 'colors', title: 'Theme Craft 2.0',
    body: "Customise UX4G design system's colours and type styles so they match your own brand or style guide, then apply them straight into the file's Figma variables." },
  { target: 'tabs', tab: 'colors', title: 'Two tabs to work in',
    body: <>Everything lives under <strong>Colours</strong> and <strong>Typography</strong>. Switch between them here at any time.</> },
  { target: 'templates', tab: 'colors', title: 'Start from a template',
    body: 'Jump-start from an official DBIM or UX4G colour palette, or build your own below.' },
  { target: 'primary', tab: 'colors', title: 'Your Primary colour',
    body: <>Pick a brand colour and the full 11-stop ramp (50–950) builds automatically. The <strong>AA</strong> badge marks the 600 stop, the first that's safe for text on white.</> },
  { target: 'accent', tab: 'colors', title: 'Accent colours',
    body: <>Out of the box, the system's components are themed from your <strong>Primary</strong> alone. But your brand may also have Secondary &amp; Tertiary colours. Add them here so they're available to pick when building with the design system.</> },
  { target: 'suggest', tab: 'colors', title: 'Suggest accents',
    body: <>No accents in mind? <strong>Suggest</strong> generates a coordinated Secondary&nbsp;+&nbsp;Tertiary from your Primary, all on a single colour-wheel harmony.</> },
  { target: 'typography', tab: 'typography', title: 'Default & Display fonts',
    body: <>Your system uses two fonts: a <strong>Default</strong> font for all working text (Heading, Title, Body, Label), and a <strong>Display</strong> font reserved for large headings. Set each one here.</> },
  { target: 'typo-edit-panel', tab: 'typography', title: 'Change fonts & weights',
    body: <>Map a font to a new family from here. Theme Craft auto-fills the weight for each style (Regular, Medium, SemiBold, Bold), and you can fine-tune any of them by hand.</> },
  { target: 'apply', tab: 'typography', title: 'Review & apply',
    body: 'When you’re ready, this shows a before → after summary of every colour and font change. Nothing is written to your file until you confirm.' },
  { target: 'help', tab: 'typography', title: 'Replay anytime',
    body: 'Reopen this tour whenever you like from here.' },
];

type TabKey = 'colors' | 'typography';
type Toast = { kind: 'success' | 'error'; text: string };
export type SidePreviewType = 'semantic' | 'component' | 'typescale' | null;

function useSafeRamp(hex: string): Ramp | null {
  return useMemo(() => {
    if (!isValidHex(hex)) return null;
    try { return generateRamp(normalizeHex(hex)); } catch { return null; }
  }, [hex]);
}

function hexToRgbTriplet(hex: string): string {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
}

// Stops to fall back to (dark → darker) when the raw Primary is too light to read on white.
const UI_ACCENT_STOPS: Stop[] = ['600', '700', '800', '900', '950'];

export default function App() {
  const [tab, setTab] = useState<TabKey>('colors');

  // Guided tour — auto-shown on first run, reopenable from the topbar help button.
  const [tourOpen, setTourOpen] = useState(() => !readTourSeen());
  const [tourStep, setTourStep] = useState(0);
  const startTour = useCallback(() => { setTourStep(0); setTourOpen(true); }, []);
  const closeTour = useCallback(() => { markTourSeen(); setTourOpen(false); }, []);
  const nextStep = useCallback(() => setTourStep(s => Math.min(s + 1, TOUR_STEPS.length - 1)), []);
  const backStep = useCallback(() => setTourStep(s => Math.max(s - 1, 0)), []);
  // Each step lives on a specific tab — switch to it before the spotlight measures.
  useEffect(() => {
    if (tourOpen) setTab(TOUR_STEPS[tourStep].tab);
  }, [tourOpen, tourStep]);
  // The "Change fonts & weights" step needs the Default-font editor revealed so the
  // spotlight has something to land on.
  const tourRevealFont = tourOpen && TOUR_STEPS[tourStep]?.target === 'typo-edit-panel';
  // The "Your Primary colour" step breathes a glow on the swatch's edit icon to
  // hint that you click it to pick a colour.
  const tourPulsePrimaryEdit = tourOpen && TOUR_STEPS[tourStep]?.target === 'primary';

  // Colors state
  const [primaryHex, setPrimaryHex]     = useState(DEFAULTS.primary);
  const [secondaryHex, setSecondaryHex] = useState(DEFAULTS.secondary);
  const [tertiaryHex, setTertiaryHex]   = useState<string>(DEFAULTS.tertiary);
  const [loadedColors, setLoadedColors] = useState({ primary: DEFAULTS.primary, secondary: DEFAULTS.secondary, tertiary: DEFAULTS.tertiary });
  // The file's ACTUAL 11-stop ramps, read on open. Used verbatim for any palette
  // the user hasn't changed, so the plugin never regenerates/alters the official
  // UX4G defaults (or any unchanged custom value). null in the browser demo.
  const [loadedRamps, setLoadedRamps] = useState<{ primary: Ramp | null; secondary: Ramp | null; tertiary: Ramp | null }>(
    { primary: null, secondary: null, tertiary: null });

  // When a DBIM palette is chosen, its exact 11-stop ramp (containing the 5
  // official swatches) overrides the generated Primary ramp. Cleared on any
  // manual Primary edit / reset / non-DBIM template (see ColorsTab).
  const [primaryRampOverride, setPrimaryRampOverride] = useState<Ramp | null>(null);

  const genPrimaryRamp   = useSafeRamp(primaryHex);
  const genSecondaryRamp = useSafeRamp(secondaryHex);
  const genTertiaryRamp  = useSafeRamp(tertiaryHex);
  // Pick a palette's ramp: an UNCHANGED palette uses the file's real ramp; a colour
  // sitting at the UX4G default uses the official ramp verbatim; otherwise generate.
  const isDef = (hex: string, def: string) => isValidHex(hex) && normalizeHex(hex) === normalizeHex(def);
  const officialOrGen = (hex: string, def: string, official: Ramp, gen: Ramp | null) =>
    isDef(hex, def) ? official : gen;
  const primaryRamp   = primaryRampOverride
    ?? (primaryHex !== loadedColors.primary
        ? officialOrGen(primaryHex, DEFAULTS.primary, DEFAULT_RAMPS.primary as Ramp, genPrimaryRamp)
        : (loadedRamps.primary ?? officialOrGen(primaryHex, DEFAULTS.primary, DEFAULT_RAMPS.primary as Ramp, genPrimaryRamp)));
  const secondaryRamp = secondaryHex !== loadedColors.secondary
    ? officialOrGen(secondaryHex, DEFAULTS.secondary, DEFAULT_RAMPS.secondary as Ramp, genSecondaryRamp)
    : (loadedRamps.secondary ?? officialOrGen(secondaryHex, DEFAULTS.secondary, DEFAULT_RAMPS.secondary as Ramp, genSecondaryRamp));
  const tertiaryRamp  = tertiaryHex !== loadedColors.tertiary
    ? officialOrGen(tertiaryHex, DEFAULTS.tertiary, DEFAULT_RAMPS.tertiary as Ramp, genTertiaryRamp)
    : (loadedRamps.tertiary ?? officialOrGen(tertiaryHex, DEFAULTS.tertiary, DEFAULT_RAMPS.tertiary as Ramp, genTertiaryRamp));

  // Theme the plugin's own chrome (buttons, links, selected states) with the user's
  // Primary. Use the raw colour when it has enough contrast on white; otherwise drop
  // to the darkest-enough ramp stop so the UI stays readable for light/pastel primaries.
  useEffect(() => {
    let accent = isValidHex(primaryHex) ? normalizeHex(primaryHex) : DEFAULTS.primary;
    if (contrastRatio(accent, '#FFFFFF') < 4.5 && primaryRamp) {
      const stop = UI_ACCENT_STOPS.find(s => contrastRatio(primaryRamp[s], '#FFFFFF') >= 4.5) ?? '700';
      accent = primaryRamp[stop];
    }
    const root = document.documentElement;
    root.style.setProperty('--accent-brand', accent);
    root.style.setProperty('--accent-rgb', hexToRgbTriplet(accent));
  }, [primaryHex, primaryRamp]);

  // Expose Secondary & Tertiary as RGB triplets so the Accent Colours card can tint
  // its border + background from them (raw colours — used only as subtle washes).
  useEffect(() => {
    const root = document.documentElement;
    if (isValidHex(secondaryHex)) {
      root.style.setProperty('--secondary-rgb', hexToRgbTriplet(normalizeHex(secondaryHex)));
      // Contrast-safe fill: drop to the darkest-enough ramp stop when the raw secondary
      // is too light/vibrant for white text (e.g. a bright orange), so labels stay legible.
      let fill = normalizeHex(secondaryHex);
      if (contrastRatio(fill, '#FFFFFF') < 4.5 && secondaryRamp) {
        const stop = UI_ACCENT_STOPS.find(s => contrastRatio(secondaryRamp[s], '#FFFFFF') >= 4.5) ?? '700';
        fill = secondaryRamp[stop];
      }
      root.style.setProperty('--secondary-brand', fill);
    }
    if (isValidHex(tertiaryHex))  root.style.setProperty('--tertiary-rgb',  hexToRgbTriplet(normalizeHex(tertiaryHex)));
  }, [secondaryHex, tertiaryHex, secondaryRamp]);

  // Typography state
  const [uiFontIdx, setUiFontIdx] = useState(0);
  const [displayFontIdx, setDisplayFontIdx] = useState(0);
  const [loadedFonts, setLoadedFonts] = useState({ ui: 0, display: 0 });
  const [activeFamily, setActiveFamily] = useState<ScaleFamily>('Heading');

  // Fonts available in the Figma file (null in the browser demo → use static catalogue).
  const [figmaFonts, setFigmaFonts] = useState<{ family: string; styles: string[] }[] | null>(null);
  const [loadedFamilies, setLoadedFamilies] = useState<{ ui: string | null; display: string | null }>({ ui: null, display: null });

  const [stateReceived, setStateReceived] = useState(false);
  // Apply progress: the sandbox writes can take a few seconds (font loading), so block + show a spinner.
  const [applying, setApplying] = useState(false);
  // Unified "Review & apply" dialog (covers colours + typography).
  const [applyOpen, setApplyOpen] = useState(false);
  // Latest typography payload, reported up from TypographyTab (which owns weight
  // overrides). Held here so we can apply typography even from the Colours tab.
  const typoPayloadRef = useRef<unknown>(null);
  // Which applies are still in-flight (each gets its own apply-done from the sandbox).
  const pendingApply = useRef<{ colors?: any; typography?: any }>({});

  const catalogue = useMemo(
    () => (figmaFonts ? buildFontCatalogue(figmaFonts) : { ui: UI_FONTS, display: DISPLAY_FONTS }),
    [figmaFonts]
  );
  const uiFonts: FontEntry[] = catalogue.ui;
  const displayFonts: FontEntry[] = catalogue.display;

  // Template modal trigger from topbar
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  // Side preview state
  const [sidePreview, setSidePreview] = useState<SidePreviewType>(null);

  // Toast
  const [toast, setToast] = useState<Toast | null>(null);
  const showToast = useCallback((t: Toast) => setToast(t), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  // When running inside Figma: read the file's current values + fonts on open.
  useEffect(() => {
    if (!inFigma()) return;
    const off = onPluginMessage((m) => {
      if (m.type === 'state') {
        const c = m.colors || {};
        if (c.primary)   setPrimaryHex(c.primary);
        if (c.secondary) setSecondaryHex(c.secondary);
        if (c.tertiary)  setTertiaryHex(c.tertiary);
        setLoadedColors({
          primary:   c.primary   || DEFAULTS.primary,
          secondary: c.secondary || DEFAULTS.secondary,
          tertiary:  c.tertiary  || DEFAULTS.tertiary,
        });
        const r = m.ramps || {};
        setLoadedRamps({ primary: r.primary || null, secondary: r.secondary || null, tertiary: r.tertiary || null });
        setLoadedFamilies({ ui: (m.fonts && m.fonts.uiFamily) || null, display: (m.fonts && m.fonts.displayFamily) || null });
        setStateReceived(true);
      } else if (m.type === 'fonts') {
        setFigmaFonts(Array.isArray(m.families) ? m.families : []);
      } else if (m.type === 'apply-done') {
        const pend = pendingApply.current;
        if (m.kind === 'typography') { if (pend.typography) setLoadedFonts(pend.typography); delete pend.typography; }
        else { if (pend.colors) setLoadedColors(pend.colors); delete pend.colors; }
        // Only clear the overlay + toast once every requested apply has come back.
        if (!pend.colors && !pend.typography) {
          setApplying(false);
          showToast({ kind: 'success', text: 'Changes applied to file' });
        }
      } else if (m.type === 'apply-error') {
        pendingApply.current = {};
        setApplying(false);
        showToast({ kind: 'error', text: m.message || 'Apply failed' });
      }
    });
    postToPlugin({ type: 'ready' });
    postToPlugin({ type: 'list-fonts' });
    return off;
  }, [showToast]);

  // Safety net: never leave the overlay stuck if the sandbox doesn't reply.
  useEffect(() => {
    if (!applying) return;
    const id = setTimeout(() => {
      setApplying(false);
      pendingApply.current = {};
      showToast({ kind: 'error', text: 'Apply timed out. Please try again' });
    }, 25000);
    return () => clearTimeout(id);
  }, [applying, showToast]);

  const famOf = (f: FontEntry) => f.figmaFamily ?? f.name;
  // Canonical UX4G defaults (independent of the alphabetically-sorted catalogue order).
  const canonUiIdx = Math.max(0, uiFonts.findIndex(f => famOf(f) === 'Noto Sans'));
  const canonDisplayIdx = Math.max(0, displayFonts.findIndex(f => f.name === 'Noto Sans Display'));

  // Once the catalogue AND the file's state are both known, select the file's fonts in the pickers.
  const [fontsHydrated, setFontsHydrated] = useState(false);
  useEffect(() => {
    if (fontsHydrated || !figmaFonts || !stateReceived) return;
    let ui = loadedFamilies.ui ? uiFonts.findIndex(f => famOf(f) === loadedFamilies.ui) : -1;
    if (ui < 0) ui = canonUiIdx;
    // null display family means the file hasn't split out a display family → canonical Noto Sans Display.
    let disp = loadedFamilies.display ? displayFonts.findIndex(f => famOf(f) === loadedFamilies.display) : canonDisplayIdx;
    if (disp < 0) disp = canonDisplayIdx;
    setUiFontIdx(ui); setDisplayFontIdx(disp);
    setLoadedFonts({ ui, display: disp });
    setFontsHydrated(true);
  }, [figmaFonts, stateReceived, loadedFamilies, uiFonts, displayFonts, fontsHydrated, canonUiIdx, canonDisplayIdx]);

  const colorsChanged = {
    primary:   primaryHex   !== loadedColors.primary,
    secondary: secondaryHex !== loadedColors.secondary,
    tertiary:  tertiaryHex  !== loadedColors.tertiary
  };
  const anyColorsChanged = colorsChanged.primary || colorsChanged.secondary || colorsChanged.tertiary;

  const typoChanged = {
    ui:      uiFontIdx !== loadedFonts.ui,
    display: displayFontIdx !== loadedFonts.display
  };
  const anyTypoChanged = typoChanged.ui || typoChanged.display;
  const anyChanged = anyColorsChanged || anyTypoChanged;
  const changeCount = [colorsChanged.primary, colorsChanged.secondary, colorsChanged.tertiary,
                       typoChanged.ui, typoChanged.display].filter(Boolean).length;

  const uiFont = uiFonts[uiFontIdx] ?? uiFonts[0];
  const displayFont = displayFonts[displayFontIdx] ?? displayFonts[0];

  // Before/after data for the unified review dialog.
  const colorChanges = [
    { name: 'Primary',   changed: colorsChanged.primary,   before: loadedColors.primary,   after: primaryHex },
    { name: 'Secondary', changed: colorsChanged.secondary, before: loadedColors.secondary, after: secondaryHex },
    { name: 'Tertiary',  changed: colorsChanged.tertiary,  before: loadedColors.tertiary,  after: tertiaryHex },
  ];
  const fontChanges = [
    { name: 'Default font', changed: typoChanged.ui,      before: famOf(uiFonts[loadedFonts.ui] ?? uiFonts[0]),                 after: famOf(uiFont) },
    { name: 'Display font', changed: typoChanged.display, before: (displayFonts[loadedFonts.display] ?? displayFonts[0])?.name, after: displayFont?.name },
  ];

  // Apply EVERYTHING that changed (colours + typography) in one action. Each apply
  // gets its own apply-done; the overlay clears once all of them return.
  const applyAll = useCallback(() => {
    const pend: { colors?: any; typography?: any } = {};
    if (anyColorsChanged) {
      const palettes: Record<string, Ramp> = {};
      if (colorsChanged.primary   && primaryRamp)   palettes.Primary   = primaryRamp;
      if (colorsChanged.secondary && secondaryRamp) palettes.Secondary = secondaryRamp;
      if (colorsChanged.tertiary  && tertiaryRamp)  palettes.Tertiary  = tertiaryRamp;
      postToPlugin({ type: 'apply-colors', payload: { palettes } });
      pend.colors = { primary: primaryHex, secondary: secondaryHex, tertiary: tertiaryHex };
    }
    if (anyTypoChanged && typoPayloadRef.current) {
      postToPlugin({ type: 'apply-typography', payload: typoPayloadRef.current });
      pend.typography = { ui: uiFontIdx, display: displayFontIdx };
    }
    setApplyOpen(false);
    if (inFigma()) { pendingApply.current = pend; setApplying(true); }
    else {
      if (pend.colors) setLoadedColors(pend.colors);
      if (pend.typography) setLoadedFonts(pend.typography);
      showToast({ kind: 'success', text: 'Changes applied' });
    }
  }, [anyColorsChanged, anyTypoChanged, colorsChanged.primary, colorsChanged.secondary, colorsChanged.tertiary,
      primaryRamp, secondaryRamp, tertiaryRamp, primaryHex, secondaryHex, tertiaryHex, uiFontIdx, displayFontIdx, showToast]);

  // Side preview metadata
  const previewMeta: Record<Exclude<SidePreviewType, null>, { title: string; subtitle: string }> = {
    semantic:  { title: 'Semantic Colour Preview', subtitle: 'Read-only · Derived from Primary, updates live' },
    component: { title: 'Component Preview', subtitle: 'UX4G components · Live simulation' },
    typescale: { title: 'Type Scale Preview', subtitle: 'Display · Heading · Title · Body · Label' }
  };

  return (
    <div className="page">
      <div className="plugin" role="application" aria-label="UX4G Theme Craft Plugin">
        <div className="topbar">
          <span className="brand-logo-wrap">
            <svg className="brand-logo-img" width="55" height="15" viewBox="0 0 55 15" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="UX4G">
              <g clipPath="url(#ux4g_logo_clip)">
                <path d="M8.44085 0.43634H12.1774V9.38182C12.1774 10.4454 11.9265 11.3659 11.4247 12.1431C10.9274 12.9159 10.233 13.5136 9.34143 13.9364C8.44983 14.3545 7.41489 14.5636 6.23659 14.5636C5.04928 14.5636 4.00986 14.3545 3.11828 13.9364C2.2267 13.5136 1.53226 12.9159 1.03495 12.1431C0.542116 11.3659 0.2957 10.4454 0.2957 9.38182V0.43634H4.03226V9.05452C4.03226 9.48634 4.12634 9.87268 4.31451 10.2136C4.50269 10.55 4.76255 10.8136 5.09409 11.0045C5.43011 11.1954 5.81093 11.2909 6.23659 11.2909C6.66665 11.2909 7.04751 11.1954 7.37905 11.0045C7.71059 10.8136 7.97045 10.55 8.15863 10.2136C8.34675 9.87268 8.44085 9.48634 8.44085 9.05452V0.43634ZM17.9587 0.43634L20.2168 4.49998H20.3243L22.6092 0.43634H26.7759L22.663 7.41814L26.9372 14.4H22.663L20.3243 10.2545H20.2168L17.878 14.4H13.6307L17.8512 7.41814L13.7651 0.43634H17.9587Z" fill="#6A4EFF"/>
                <path d="M28.2796 12.2182V9.27273L33.8172 0.436393H36.4516V4.36367H34.9462L31.9624 9.16365V9.27273H40.1344V12.2182H28.2796ZM34.9731 14.4V11.3182L35.0538 10.0364V0.436393H38.5484V14.4H34.9731ZM50.6133 5.04548C50.555 4.80458 50.4632 4.59321 50.3377 4.41139C50.2123 4.22503 50.0554 4.06821 49.8673 3.94094C49.6836 3.80912 49.4685 3.7114 49.2221 3.64775C48.9802 3.57958 48.7136 3.54548 48.4224 3.54548C47.7951 3.54548 47.2597 3.69776 46.8162 4.0023C46.3771 4.30685 46.0411 4.74548 45.8081 5.31821C45.5796 5.89094 45.4654 6.58185 45.4654 7.39095C45.4654 8.20911 45.5751 8.90913 45.7947 9.49095C46.0142 10.0728 46.3413 10.5182 46.7759 10.8273C47.2105 11.1364 47.7504 11.2909 48.3955 11.2909C48.9645 11.2909 49.4372 11.2068 49.8135 11.0386C50.1944 10.8705 50.4788 10.6318 50.667 10.3227C50.8552 10.0137 50.9493 9.65001 50.9493 9.23187L51.5944 9.30003H48.4493V6.60003H54.5514V8.53641C54.5514 9.80913 54.2848 10.8978 53.7517 11.8023C53.223 12.7023 52.4927 13.3932 51.5608 13.875C50.6334 14.3523 49.5693 14.5909 48.3686 14.5909C47.029 14.5909 45.8529 14.3023 44.8404 13.725C43.8278 13.1478 43.0371 12.325 42.4681 11.2569C41.9036 10.1887 41.6213 8.91819 41.6213 7.44549C41.6213 6.29091 41.7938 5.26821 42.1388 4.3773C42.4883 3.4864 42.9721 2.73412 43.5904 2.12048C44.2086 1.5023 44.9233 1.03639 45.7342 0.722753C46.5451 0.404574 47.4143 0.245483 48.3418 0.245483C49.1572 0.245483 49.9143 0.363665 50.6133 0.600029C51.3167 0.831845 51.9372 1.16366 52.4748 1.59548C53.0169 2.02276 53.4537 2.52958 53.7853 3.11594C54.1168 3.7023 54.3184 4.34548 54.3902 5.04548H50.6133Z" fill="#A66ACC"/>
              </g>
              <defs>
                <clipPath id="ux4g_logo_clip"><rect width="55" height="15" fill="white"/></clipPath>
              </defs>
            </svg>
            <span className="brand-logo-divider" />
            <span className="brand-product">Theme Craft <span className="brand-version">2.0</span></span>
          </span>
          <button
            type="button"
            className="topbar-help"
            data-tour="help"
            onClick={startTour}
            title="Take the tour"
            aria-label="Take the tour"
          >
            <Icon name="help" size={18} weight={500} />
          </button>
        </div>
        <div className="tabbar">
          <div className="tabs" role="tablist" data-tour="tabs">
            <button
              role="tab"
              aria-selected={tab === 'colors'}
              className={`tab ${tab === 'colors' ? 'active' : ''}`}
              onClick={() => setTab('colors')}
            >Colours</button>
            <button
              role="tab"
              aria-selected={tab === 'typography'}
              className={`tab ${tab === 'typography' ? 'active' : ''}`}
              onClick={() => setTab('typography')}
              data-tour="tab-typography"
            >Typography</button>
          </div>
        </div>

        {tab === 'colors' && (
          <ColorsTab
            primaryHex={primaryHex} setPrimaryHex={setPrimaryHex}
            pulsePrimaryEdit={tourPulsePrimaryEdit}
            setPrimaryRamp={setPrimaryRampOverride}
            secondaryHex={secondaryHex} setSecondaryHex={setSecondaryHex}
            tertiaryHex={tertiaryHex} setTertiaryHex={setTertiaryHex}
            primaryRamp={primaryRamp}
            secondaryRamp={secondaryRamp}
            tertiaryRamp={tertiaryRamp}
            loaded={loadedColors}
            anyChanged={anyChanged}
            changeCount={changeCount}
            colorsChanged={colorsChanged}
            onToast={showToast}
            onOpenApply={() => setApplyOpen(true)}
            templateModalOpen={templateModalOpen}
            onTemplateModalClose={() => setTemplateModalOpen(false)}
            onOpenSidePreview={setSidePreview}
          />
        )}
        {tab === 'typography' && (
          <TypographyTab
            uiFontIdx={uiFontIdx} setUiFontIdx={setUiFontIdx}
            displayFontIdx={displayFontIdx} setDisplayFontIdx={setDisplayFontIdx}
            loaded={loadedFonts}
            typoChanged={typoChanged}
            anyChanged={anyChanged}
            changeCount={changeCount}
            onToast={showToast}
            onOpenApply={() => setApplyOpen(true)}
            onPayloadChange={(p) => { typoPayloadRef.current = p; }}
            tourRevealDefaultFont={tourRevealFont}
            fonts={uiFonts}
            displayFonts={displayFonts}
            defaultUi={canonUiIdx}
            defaultDisplay={canonDisplayIdx}
            activeFamily={activeFamily}
            setActiveFamily={setActiveFamily}
            onOpenSidePreview={setSidePreview}
          />
        )}

        {toast && (
          <div className="toast-host">
            <div className={`toast ${toast.kind}`}>
              <Icon name={toast.kind === 'success' ? 'check_circle' : 'error'} size={16} weight={600} filled />
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        {applyOpen && (
          <ApplySummary
            colors={colorChanges}
            anyColor={anyColorsChanged}
            typo={fontChanges}
            anyTypo={anyTypoChanged}
            onCancel={() => setApplyOpen(false)}
            onConfirm={applyAll}
          />
        )}

        {tourOpen && (
          <Tour
            steps={TOUR_STEPS}
            index={tourStep}
            onNext={nextStep}
            onBack={backStep}
            onClose={closeTour}
          />
        )}

        {applying && (
          <div className="apply-overlay" role="status" aria-live="polite">
            <span className="apply-spinner" />
            <span className="apply-overlay-text">Applying changes…</span>
            <span className="apply-overlay-sub">Writing variables. Don't close the plugin</span>
          </div>
        )}
      </div>

      {/* Side Preview Panel */}
      {sidePreview && (
        <div className="side-preview" role="complementary" aria-label={previewMeta[sidePreview].title}>
          <div className="side-preview-head">
            <div className="side-preview-titles">
              <span className="section-title">{previewMeta[sidePreview].title}</span>
              <span className="t-caption">{previewMeta[sidePreview].subtitle}</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setSidePreview(null)}
              aria-label="Close preview"
              title="Close preview"
            >
              <Icon name="close" size={20} weight={500} />
            </button>
          </div>
          <div className="side-preview-body">
            {sidePreview === 'semantic' && (
              <SemanticPreviewContent ramp={primaryRamp} tertiaryRamp={tertiaryRamp} />
            )}
            {sidePreview === 'component' && (
              <ComponentPreviewContent ramp={primaryRamp} />
            )}
            {sidePreview === 'typescale' && (
              <TypeScalePreviewContent
                uiFont={uiFont}
                displayFont={displayFont}
                activeFamily={activeFamily}
                setActiveFamily={setActiveFamily}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
```
### 10.2 `main.tsx` (VERBATIM)

React root mount in `StrictMode`. Note that StrictMode double-invokes effects in development; the messaging effect is written to be idempotent (it returns its unsubscribe function), so this is safe.

**`theme-craft-demo/src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

---

## 11. Source — `src/styles.css` (VERBATIM)

2,063 lines, the entire stylesheet. No CSS framework, no preprocessor, no CSS-in-JS.

### 11.1 The design language

The plugin's own chrome is deliberately **not** UX4G-styled. It reads as a native Figma panel, so the user is never confused about which design language they are looking at — the UX4G styling belongs to the previews, not to the tool.

| Rule | Value |
|---|---|
| Type scale | Locked to 11 / 12 / 14 / 18 / 24 px. Hierarchy comes from weight (500 / 600) and colour, never from size drift. |
| Surfaces | `#FFFFFF` default, `#F5F5F5` subtle, `rgba(0,0,0,0.45)` scrim |
| Borders | `#E5E5E5` default, `#B3B3B3` strong, `#0D99FF` focus (Figma's own focus blue) |
| Text | `#1E1E1E` primary, `#757575` secondary, `#B3B3B3` disabled |
| Brand accent | `#4A2BC2` — overwritten at runtime from the user's Primary |
| Status | success `#15803D`, warning `#B45309`, error `#C0143C` |
| Radii | 4 px small, 6 px buttons and inputs, 8 px cards and panels, 12 px modals and sheets |
| Motion | 80–300 ms cubic-bezier; the bottom sheet slides from `translateY(100%)` over 300 ms |
| UI font | Inter, with a system stack fallback |
| Mono | JetBrains Mono, for hex values |

### 11.2 Runtime-driven variables

Four custom properties are rewritten from JavaScript on every colour change, and everything brand-tinted derives from them:

```
--accent-brand     contrast-safe Primary
--accent-rgb       its RGB triplet, for translucent tints
--secondary-brand  contrast-safe Secondary
--secondary-rgb / --tertiary-rgb   raw triplets for subtle washes
```

The literal values sitting in `:root` are only the pre-hydration fallback. Note the stale comments beside `--secondary-rgb` and `--tertiary-rgb` — they name `#FF8F1F` and `#8E55B3`, which predate the AA-driven default change to `#C47D00` / `#A66ACC`. Cosmetic only, since the values are overwritten at runtime, but worth correcting.

### 11.3 Structure

The file is organised by feature, each block introduced by a `/* ====== NAME ====== */` banner, in this order:

RESET · TOKENS · PAGE/BACKGROUND · PLUGIN WINDOW · topbar · tabbar · quick actions · body · footer · MATERIAL SYMBOLS · TYPOGRAPHY UTILS · BUTTONS · unified Button · TEMPLATES BAR · SECTIONS · HEX INPUT ROW · suggested-reason · alternatives panel · ACCENT GROUP · coachmark · Suggest gradient ring · accent pair card · RAMP · PALETTE MAIN · AA marker · WCAG pill · reset link · dividers · RESET CONFIRM POPOVER · COLOUR PICKER POPOVER · TOOLTIP · SIDE PREVIEW PANEL · COLLAPSIBLE SECTION · SEMANTIC PREVIEW · COMPONENT PREVIEW · TEMPLATE BROWSER MODAL · template cards · edge fades · confirm modal · apply summary · unified review dialog · INLINE PREVIEW BOTTOM SHEET · APPLY OVERLAY · WELCOME/ONBOARDING · guided tour.

### 11.4 Two dependencies to know about

- **`background.png`** is imported by the `body` rule as `url('./background.png')`. It is the Figma-canvas backdrop behind the floating plugin card in the browser demo. Inside Figma it is never visible. If the file is absent the build fails on the missing import — either supply it (§16.3) or change that rule to a flat `#F5F5F5`.
- The **`.plugin`** class is not decoration. Every portalled component measures against it. Renaming it breaks all popover positioning.

**`theme-craft-demo/src/styles.css`**

```css
/* ====== RESET ====== */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
button { font: inherit; cursor: pointer; background: none; border: none; padding: 0; color: inherit; }
input { font: inherit; outline: none; }

/* ====== TOKENS (Figma-native plugin chrome) ====== */
:root {
  --bg-default: #FFFFFF;
  --bg-subtle:  #F5F5F5;
  --bg-hover:   #EBEBEB;
  --bg-scrim:   rgba(0, 0, 0, 0.45);

  --border-default: #E5E5E5;
  --border-focus:   #0D99FF;
  --border-strong:  #B3B3B3;

  --text-primary:    #1E1E1E;
  --text-secondary:  #757575;
  --text-disabled:   #B3B3B3;

  --accent-brand: #4A2BC2;
  --accent-rgb: 74, 43, 194;   /* RGB of --accent-brand, for translucent tints */
  --secondary-rgb: 255, 143, 31;  /* DEFAULTS.secondary #FF8F1F */
  --secondary-brand: #9A5A00;     /* contrast-safe secondary fill (white text passes); recomputed at runtime */
  --tertiary-rgb: 142, 85, 179;   /* DEFAULTS.tertiary  #8E55B3 */
  --brand-purple: #4A2BC2;

  --status-success: #15803D;
  --status-warning: #B45309;
  --status-error:   #C0143C;

  --success-bg: #DCFCE7;
  --warning-bg: #FEF3C7;
  --error-bg:   #FEE2E2;
  --info-bg:    #EFF6FF;

  --font-ui: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: "JetBrains Mono", Menlo, monospace;
}

/* ====== PAGE / BACKGROUND ====== */
html, body, #root { width: 100%; height: 100%; overflow: hidden; }
body {
  font-family: var(--font-ui);
  color: var(--text-primary);
  background: #F5F5F5 url('./background.png') center center / cover no-repeat;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.page {
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
}

/* ====== PLUGIN WINDOW ====== */
.plugin {
  width: 420px;
  height: 680px;
  background:
    linear-gradient(180deg, rgba(var(--accent-rgb), 0.12), rgba(var(--accent-rgb), 0) 280px),
    var(--bg-default);
  border-radius: 8px;
  box-shadow:
    0 1px 2px rgba(0,0,0,0.05),
    0 16px 48px rgba(var(--accent-rgb), 0.20);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* Top bar — UX4G logo only */
.topbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: transparent;
  border-bottom: 1px solid rgba(var(--accent-rgb), 0.12);
}
.brand-logo-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  background: #FFFFFF;
  border: 1px solid var(--border-default);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}
.brand-logo-img {
  height: 15px;
  width: auto;
  display: block;
}
.brand-logo-divider {
  width: 1px;
  height: 14px;
  background: var(--border-default);
}
.brand-product {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.1px;
  white-space: nowrap;
}
.brand-version { color: var(--accent-brand); font-weight: 700; }

/* Tab bar — segmented toggle below the top bar */
.tabbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 12px 16px;
  background: transparent;
  border-bottom: 1px solid rgba(var(--accent-rgb), 0.12);
}
.tabs {
  display: flex;
  width: 100%;
  gap: 0;
  background: var(--bg-subtle);
  border-radius: 8px;
  padding: 2px;
}
.tabs .tab { flex: 1; }

/* Colour-tab quick actions, below the tabs */
.template-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(var(--accent-rgb), 0.12);
  background: transparent;
}
/* Tonal (filled) treatment for the colour-tab quick actions */
.template-bar .ui-btn {
  background: rgba(var(--accent-rgb), 0.12);
  border-color: transparent;
  color: var(--accent-brand);
}
.template-bar .ui-btn:hover:not(:disabled) {
  background: rgba(var(--accent-rgb), 0.20);
  border-color: transparent;
}
.template-bar .ui-btn .mat-icon { color: var(--accent-brand); }
.tab {
  padding: 4px 14px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 120ms, color 120ms, box-shadow 120ms;
  min-width: 60px;
  height: 26px;
}
.tab:hover:not(.active) { color: var(--text-primary); }
.tab.active {
  background: var(--bg-default);
  color: var(--accent-brand);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0,0,0,0.06), 0 0 0 1px rgba(var(--accent-rgb), 0.30);
}

/* Body — content fits the fixed plugin height, so no scroll is needed */
.body {
  flex: 1 1 auto;
  overflow-y: hidden;
  padding: 12px 16px;
}
/* Tabs whose content is taller than the frame (e.g. Typography) scroll instead of clipping */
.body--scroll { overflow-y: auto; }
.body--scroll::-webkit-scrollbar { width: 6px; }
.body--scroll::-webkit-scrollbar-thumb { background: rgba(var(--accent-rgb), 0.30); border-radius: 3px; }
.body--scroll::-webkit-scrollbar-thumb:hover { background: rgba(var(--accent-rgb), 0.50); }

/* Footer */
.footer {
  height: 52px;
  flex: 0 0 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-top: 1px solid var(--border-default);
  background: var(--bg-default);
  gap: 12px;
}
.footer .hint { font-size: 11px; color: var(--text-disabled); }
.footer .hint.warn { color: var(--status-warning); }
.footer .hint.error { color: var(--status-error); }
.footer .hint.info { color: var(--text-secondary); }

/* ====== MATERIAL SYMBOLS ICON ====== */
.mat-icon {
  font-family: 'Material Symbols Rounded';
  font-weight: normal;
  font-style: normal;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  word-wrap: normal;
  direction: ltr;
  -webkit-font-feature-settings: 'liga';
  -webkit-font-smoothing: antialiased;
  user-select: none;
  flex-shrink: 0;
  vertical-align: middle;
}

/* ====== TYPOGRAPHY UTILS ====== */
.t-section { font-size: 12px; font-weight: 600; color: var(--text-primary); }
.t-label   { font-size: 11px; font-weight: 500; color: var(--text-primary); }
.t-body    { font-size: 11px; font-weight: 400; color: var(--text-primary); line-height: 16px; }
.t-caption { font-size: 11px; font-weight: 400; color: var(--text-secondary); line-height: 14px; }
.t-mono    { font-family: var(--font-mono); font-size: 11px; }

/* ====== BUTTONS ====== */
/* Single .btn family — legacy classes preserved during migration */
.btn {
  font-size: 11px;
  font-weight: 500;
  border-radius: 6px;
  padding: 8px 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 120ms;
}
.btn-primary { background: var(--accent-brand); color: #FFF; }
.btn-primary:hover:not(:disabled) { background: #0C8AE6; }
.btn-primary:disabled { background: var(--bg-hover); color: var(--text-disabled); cursor: not-allowed; }
.btn-secondary { background: var(--bg-default); color: var(--text-primary); border: 1px solid var(--border-default); }
.btn-secondary:hover:not(:disabled) { background: var(--bg-subtle); }
.btn-secondary:disabled { opacity: 0.5; cursor: not-allowed; color: var(--text-primary); }
.btn-ai { gap: 4px; }
.btn-ai .mat-icon { color: var(--accent-brand); }
.btn-danger { background: var(--status-error); color: #FFF; }
.btn-warning { background: var(--status-warning); color: #FFF; }
.btn-small { padding: 5px 10px; font-size: 11px; border-radius: 4px; }
.btn-text { color: var(--accent-brand); padding: 4px 0; font-size: 11px; font-weight: 500; }
.btn-text:hover { text-decoration: underline; }

/* ====== Unified Button (new) ====== */
.ui-btn {
  --_bg: var(--bg-default);
  --_fg: var(--text-primary);
  --_border: transparent;
  --_bg-hover: var(--bg-subtle);
  font-family: inherit;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 6px;
  border-width: 1px;
  border-style: solid;
  border-color: var(--_border);
  background: var(--_bg);
  color: var(--_fg);
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease, transform 80ms ease;
  white-space: nowrap;
}
.ui-btn:hover:not(:disabled) { background: var(--_bg-hover); }
.ui-btn:active:not(:disabled) { transform: translateY(1px); }
.ui-btn:focus-visible {
  outline: 2px solid var(--accent-brand);
  outline-offset: 2px;
}
.ui-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ui-btn__icon {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
}

/* Sizes */
.ui-btn--sm { padding: 5px 10px; font-size: 11px; border-radius: 4px; }
.ui-btn--md { padding: 8px 14px; font-size: 12px; }

/* Intents */
.ui-btn--primary {
  --_bg: var(--accent-brand);
  --_fg: #FFFFFF;
  --_bg-hover: color-mix(in oklch, var(--accent-brand) 88%, black);
}
.ui-btn--secondary {
  --_bg: var(--bg-default);
  --_fg: var(--text-primary);
  --_border: var(--border-default);
  --_bg-hover: var(--bg-subtle);
}
.ui-btn--ghost {
  --_bg: transparent;
  --_fg: var(--text-primary);
  --_bg-hover: var(--bg-subtle);
}
.ui-btn--destructive {
  --_bg: var(--bg-default);
  --_fg: var(--status-error);
  --_border: var(--status-error);
  --_bg-hover: color-mix(in oklch, var(--status-error) 8%, white);
}

/* Active state — used by toggle-style buttons (e.g. Generate Alternatives panel open) */
button.ui-btn.ui-btn.is-active {
  background: rgba(var(--accent-rgb), 0.10);
  color: var(--accent-brand);
  border-color: var(--accent-brand);
}

/* ====== TEMPLATES BAR ====== */
.tpl-bar {
  background: var(--bg-subtle);
  border-radius: 6px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.tpl-left { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 500; }

/* ====== SECTIONS (palette / typography blocks) ====== */
.section { margin-bottom: 16px; display: flex; flex-direction: column; gap: 8px; }
.section-head { display: flex; align-items: center; gap: 8px; }
.section-title { font-size: 12px; font-weight: 600; }
.section-optional { font-size: 11px; color: var(--text-secondary); font-weight: 400; }

/* ====== HEX INPUT ROW ====== */
.input-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.hex-input {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  border: 1px solid var(--border-default);
  border-radius: 4px;
  background: var(--bg-default);
  width: 110px;
  height: 28px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-primary);
  transition: border-color 120ms;
}
.hex-input:focus, .hex-input.focus { border: 2px solid var(--border-focus); padding: 5px 7px; }
.hex-input.invalid { border: 2px solid var(--status-error); color: var(--status-error); padding: 5px 7px; }
.hex-input::placeholder { color: var(--text-disabled); font-style: italic; }
.swatch-display {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid var(--border-default);
  flex-shrink: 0;
  cursor: pointer;
  padding: 0;
  position: relative;
  overflow: hidden;
  display: inline-block;
  transition: transform 100ms ease-out, box-shadow 100ms ease-out;
}
.swatch-display:hover { transform: scale(1.05); box-shadow: 0 0 0 2px rgba(13,153,255,0.25); }
.swatch-display:focus-within { outline: 2px solid var(--border-focus); outline-offset: 2px; }
.swatch-input-overlay {
  position: absolute;
  inset: -10px;
  width: calc(100% + 20px);
  height: calc(100% + 20px);
  opacity: 0;
  cursor: pointer;
  border: 0;
  padding: 0;
  background: transparent;
  -webkit-appearance: none;
  appearance: none;
}
.swatch-input-overlay::-webkit-color-swatch-wrapper { padding: 0; }
.swatch-input-overlay::-webkit-color-swatch { border: 0; }
.swatch-input-overlay::-moz-color-swatch { border: 0; }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
}
.chip-recommended { background: rgba(var(--accent-rgb),0.12); color: var(--accent-brand); }
.chip-dbim { background: var(--bg-subtle); color: var(--text-secondary); border: 1px solid var(--border-default); }
.chip-system {
  background: linear-gradient(90deg, rgba(var(--accent-rgb),0.10), rgba(46,196,182,0.12));
  color: var(--accent-brand);
  border: 1px solid rgba(var(--accent-rgb),0.18);
}
.chip-default {
  background: var(--accent-brand);
  color: #FFFFFF;
  font-weight: 600;
  border: none;
}
.chip-success { background: var(--success-bg); color: var(--status-success); }
.chip-warning { background: var(--warning-bg); color: var(--status-warning); }
.chip-error { background: var(--error-bg); color: var(--status-error); }

.error-msg { font-size: 11px; color: var(--status-error); }

/* ====== System suggested reason (inline under section head) ====== */
.system-suggested-reason {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgba(var(--accent-rgb),0.05), rgba(46,196,182,0.06));
  border: 1px solid rgba(var(--accent-rgb),0.12);
  font-size: 11px;
  color: var(--text-secondary);
  line-height: 1.4;
}
.system-suggested-reason strong { color: var(--accent-brand); font-weight: 600; }

/* ====== Generate Alternatives panel ====== */
.btn-ai.active {
  background: rgba(var(--accent-rgb),0.10);
  border-color: var(--accent-brand);
  color: var(--accent-brand);
}
.alt-panel {
  margin-top: 10px;
  padding: 10px;
  border: 1px dashed rgba(var(--accent-rgb),0.30);
  border-radius: 8px;
  background: rgba(var(--accent-rgb),0.03);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* ====== ACCENT GROUP (Secondary + Tertiary grouped) ====== */
/* Ungrouped: the accents read as plain sections like Primary (no box / gradient). */
.accent-group {
  margin: 0;
  padding: 0;
}
.accent-group-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 0 2px;
}

/* Coachmark nudging toward Suggest after a manual Primary apply. */
.suggest-coach {
  position: absolute;
  top: calc(100% + 9px);
  right: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 290px;
  max-width: 100%;
  padding: 11px 12px;
  border-radius: 10px;
  background: #2A2140;
  color: #FFFFFF;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.24);
  animation: suggest-coach-in 220ms ease;
}
.suggest-coach::before {       /* arrow up toward the Suggest button */
  content: '';
  position: absolute;
  top: -5px;
  right: 26px;
  width: 10px;
  height: 10px;
  background: inherit;
  border-radius: 2px;
  transform: rotate(45deg);
}
.suggest-coach-body { display: flex; gap: 8px; align-items: flex-start; }
.suggest-coach-body .mat-icon { color: #C9B8FF; flex: 0 0 auto; margin-top: 1px; }
.suggest-coach-text { font-size: 11.5px; line-height: 1.45; }
.suggest-coach-text strong { font-weight: 600; }
.suggest-coach-x {
  align-self: flex-end;
  border: 0;
  background: rgba(255, 255, 255, 0.16);
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
}
.suggest-coach-x:hover { background: rgba(255, 255, 255, 0.28); }
@keyframes suggest-coach-in {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: translateY(0); }
}
.accent-group-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}
.accent-group-sub {
  font-size: 11px;
  color: var(--text-secondary);
}
.accent-group .palette-section { padding: 12px 0; }
/* Divider between Secondary and Tertiary — spans the section content width
   (not full-bleed), with a little space above and below. */
.accent-subdivider {
  height: 1px;
  background: var(--border-default);
  margin: 6px 0;
}

/* "Suggest" — magic action button with an animated brand gradient ring border. */
@property --suggest-angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}
.ui-btn.suggest-magic {
  position: relative;
  border-color: transparent;
  color: #4A2BC2;
  background: #FFFFFF;
  background-clip: padding-box;
  transition: box-shadow 160ms ease, transform 160ms ease;
}
.ui-btn.suggest-magic::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.5px;                       /* ring thickness */
  background: conic-gradient(from var(--suggest-angle),
    #6A4EFF, #A66ACC, #FFA827, #6A4EFF);
  /* Show the gradient only in the 1.5px border ring (exclude the inner content box). */
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
          mask-composite: exclude;
  animation: suggest-spin 3.5s linear infinite;
  pointer-events: none;
}
.ui-btn.suggest-magic:hover {
  box-shadow: 0 2px 12px rgba(106, 78, 255, 0.28);
  transform: translateY(-1px);
}
.ui-btn.suggest-magic .ui-btn__icon { color: #6A4EFF; }
@keyframes suggest-spin { to { --suggest-angle: 360deg; } }
@media (prefers-reduced-motion: reduce) {
  .ui-btn.suggest-magic::before { animation: none; }
}

/* Accent suggest panel header */
.accent-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.accent-panel-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

/* AA-safe toggle */
.aa-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}
.aa-toggle input { accent-color: var(--accent-brand); cursor: pointer; }

/* Coordinated Secondary + Tertiary pair card */
.accent-card {
  border: 1px solid var(--border-default);
  border-radius: 8px;
  background: var(--bg-default);
  overflow: hidden;
}
.accent-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 8px 0;
}
.accent-card-scheme {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}
.accent-card-info {
  display: inline-flex;
  color: var(--text-secondary);
}
.accent-pair-preview {
  display: flex;
  align-items: stretch;
  gap: 8px;
  padding: 8px;
}
.accent-card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid var(--border-default);
}
.accent-pair-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}
.accent-pair-sw {
  position: relative;
  height: 36px;
  border-radius: 4px;
}
.accent-pair-role {
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.2px;
  color: var(--text-secondary);
  text-align: center;
}
.accent-pair-hex {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--text-primary);
  text-align: center;
}
.alt-intents {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.intent-chip {
  appearance: none;
  background: var(--bg-default);
  color: var(--text-primary);
  border: 1px solid var(--border-default);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 120ms ease;
}
.intent-chip:hover { border-color: var(--accent-brand); color: var(--accent-brand); }
.intent-chip.selected {
  background: var(--accent-brand);
  color: #FFFFFF;
  border-color: var(--accent-brand);
}
.alt-reason {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}
.alt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(86px, 1fr));
  gap: 6px;
}
.alt-swatch {
  appearance: none;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 6px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  cursor: pointer;
  transition: all 120ms ease;
}
.alt-swatch:hover {
  border-color: var(--accent-brand);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.06);
}
.alt-swatch-color {
  position: relative;
  display: block;
  height: 32px;
  border-radius: 4px;
}
.alt-swatch-aa {
  position: absolute;
  top: 3px;
  right: 3px;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.3px;
  padding: 2px 3px;
  border-radius: 3px;
  color: #FFFFFF;
  background: rgba(0, 0, 0, 0.45);
}
.alt-swatch-hex {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--text-secondary);
  text-align: center;
}
.alt-swatch-harmony {
  font-size: 9px;
  font-weight: 600;
  line-height: 1.1;
  text-align: center;
  color: var(--accent-brand);
  text-transform: uppercase;
  letter-spacing: 0.2px;
}
.helper-msg { font-size: 11px; color: var(--text-secondary); line-height: 14px; }

/* ====== RAMP ====== */
.ramp { display: flex; gap: 3px; margin-top: 8px; } /* extra space between input row and 0-950 swatches */
.swatch-col { display: flex; flex-direction: column; gap: 2px; align-items: center; flex: 1; min-width: 0; }
.swatch {
  width: 100%;
  height: 22px;
  border-radius: 4px;
  border: 1px solid rgba(0,0,0,0.04);
}
.ramp.greyed .swatch { opacity: 0.25; }
.ramp.greyed .swatch-num { opacity: 0.4; }
.swatch-num { font-size: 11px; color: var(--text-secondary); }

/* ====== PALETTE MAIN — 72px colour box + tall ramp (Figma layout) ====== */
.palette-main { display: flex; gap: 8px; align-items: flex-start; margin-top: 10px; }

.color-box {
  position: relative;
  flex: 0 0 72px;
  width: 72px;
  height: 72px;
  border-radius: 4px;
  overflow: hidden;
  background: var(--bg-subtle);
}
.color-box.empty {
  border: 1px dashed var(--border-strong);
  background: repeating-conic-gradient(#EDEDED 0% 25%, #F8F8F8 0% 50%) 50% / 12px 12px;
}
/* While its picker is open the swatch sits above the dimming scrim, and its own
   edit button is hidden (it's the trigger that opened the now-visible picker). */
.color-box.is-editing { z-index: 61; box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.25); }
.color-box.is-editing .color-box-edit { display: none; }
.color-box-edit {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #FFFFFF;
  color: var(--accent-brand);
  transition: transform 100ms ease, background 100ms ease;
}
.color-box-edit:hover { transform: translateX(-50%) scale(1.08); background: #F0F0F0; }
.color-box.empty .color-box-edit { background: var(--bg-default); border: 1px solid var(--border-default); }

.color-box-hex {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 6px;
  height: 18px;
  border: none;
  border-radius: 2px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.2px;
  padding: 0 4px;
  color: #FFFFFF;
  background: rgba(255, 255, 255, 0.22);
}
.color-box-hex::placeholder { color: rgba(255, 255, 255, 0.7); }
.color-box-hex:focus { outline: 1px solid rgba(255, 255, 255, 0.85); }
.color-box.empty .color-box-hex { color: var(--text-secondary); background: rgba(255, 255, 255, 0.85); }
.color-box.empty .color-box-hex::placeholder { color: var(--text-disabled); font-style: italic; }

/* Tall ramp — 56px bars filling the row to the right of the colour box */
.ramp-tall { display: flex; gap: 3px; flex: 1; min-width: 0; }
.ramp-col { display: flex; flex-direction: column; gap: 2px; align-items: center; flex: 1; min-width: 0; }
.ramp-bar {
  width: 100%;
  height: 56px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.04);
}
.ramp-num { font-size: 10px; line-height: 14px; color: var(--text-secondary); }
.ramp-tall.greyed .ramp-bar { opacity: 0.5; }
.ramp-tall.greyed .ramp-num { opacity: 0.5; }

/* First ramp stop that clears AA on white — marked in-place, no extra height */
.ramp-bar { position: relative; }
.ramp-col.aa-start .ramp-num { color: var(--accent-brand); font-weight: 700; }
.ramp-aa-badge {
  position: absolute;
  top: 3px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.3px;
  line-height: 1;
  padding: 2px 3px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.55);
  color: #FFFFFF;
}

/* Generate Alternatives action row (Secondary / Tertiary) */
.palette-actions { display: flex; margin-top: 10px; }

/* WCAG pill */
.wcag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 500;
  width: fit-content;
}
.wcag.pass { background: rgba(21,128,61,0.12); color: var(--status-success); }
.wcag.warn { background: rgba(180,83,9,0.12); color: var(--status-warning); }

/* Reset link */
.reset-link { font-size: 11px; color: var(--accent-brand); align-self: flex-start; }
.reset-link:hover:not(:disabled) { text-decoration: underline; }
.reset-link:disabled { color: var(--text-disabled); cursor: not-allowed; }

/* Section divider */
.divider {
  height: 1px;
  background: var(--border-default);
  margin: 4px 0;
}
.section-divider {
  height: 1px;
  background: var(--border-default);
  margin: 0 -16px;     /* full-bleed; no vertical margin — palette padding handles spacing */
}

/* Palette / typography / collapsible preview sections — content centred between dividers with 24px padding */
.preview-section, .typo-section {
  margin: 0;
  padding: 16px 0;
}
.palette-section {
  margin: 0;
  padding: 12px 0;
}
.preview-section .collapsible-content { padding-top: 16px; }

/* ====== RESET CONFIRM POPOVER ====== */
.reset-pop {
  position: fixed;
  width: 220px;
  z-index: 9000;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.16);
  padding: 12px;
  font-family: var(--font-ui);
}
.reset-pop-msg {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-secondary);
}
.reset-pop-msg strong { color: var(--text-primary); font-weight: 600; }
.reset-pop-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.reset-pop-btn {
  font-size: 12px;
  font-weight: 500;
  padding: 5px 12px;
  border-radius: 6px;
  border: 1px solid var(--border-default);
  background: var(--bg-default);
  color: var(--text-primary);
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
}
.reset-pop-btn:hover { background: var(--bg-subtle); }
.reset-pop-btn.danger {
  border-color: var(--danger, #C2280B);
  color: var(--danger, #C2280B);
}
.reset-pop-btn.danger:hover { background: rgba(194,40,11,0.08); }

/* ====== COLOUR PICKER POPOVER ====== */
.cp-scrim {
  position: absolute;
  inset: 0;
  z-index: 60;
  background: rgba(0, 0, 0, 0.32);
  animation: fontsheet-fade 160ms ease-out;
}
.cp-popover {
  position: fixed;
  width: 296px;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  box-shadow: 0 10px 32px rgba(0,0,0,0.18);
  z-index: 9000;
  overflow: hidden;
  font-family: var(--font-ui);
}
.cp-canvas { padding: 0; }
.cp-canvas .react-colorful {
  width: 100%;
  height: auto;
  border-radius: 0;
}
.cp-canvas .react-colorful__saturation {
  border-radius: 0;
  border-bottom: 1px solid var(--border-default);
  height: 140px;
}
.cp-canvas .react-colorful__hue,
.cp-canvas .react-colorful__alpha {
  height: 12px;
  border-radius: 0;
  margin: 6px 12px;
  width: calc(100% - 24px);
}
.cp-canvas .react-colorful__hue { margin-top: 10px; }
.cp-canvas .react-colorful__alpha { margin-bottom: 2px; }
.cp-canvas .react-colorful__pointer {
  width: 14px;
  height: 14px;
  border: 2px solid #FFF;
  box-shadow: 0 0 0 1px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.3);
}
.cp-footer {
  padding: 6px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cp-eyedropper {
  width: 28px; height: 28px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center; justify-content: center;
  color: var(--text-primary);
  border: 1px solid transparent;
}
.cp-eyedropper:hover { background: var(--bg-subtle); border-color: var(--border-default); }
.cp-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 1px solid var(--border-default);
  border-radius: 6px;
  overflow: hidden;
  background: var(--bg-default);
}
.cp-tab {
  font-size: 11px; font-weight: 500;
  padding: 6px 4px;
  color: var(--text-secondary);
  border-right: 1px solid var(--border-default);
}
.cp-tab:last-child { border-right: none; }
.cp-tab.active {
  background: var(--text-primary);
  color: #FFF;
}
.cp-tab:hover:not(.active) { background: var(--bg-subtle); color: var(--text-primary); }
.cp-inputs {
  display: flex;
  align-items: center;
  gap: 6px;
}
.cp-input {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 4px;
  padding: 4px 6px;
  min-width: 0;
}
.cp-input:focus-within { border-color: var(--border-focus); }
.cp-input-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
}
.cp-input input {
  width: 100%;
  border: 0;
  background: transparent;
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--text-primary);
  text-align: left;
  appearance: none;
  -moz-appearance: textfield;
}
.cp-input input::-webkit-outer-spin-button,
.cp-input input::-webkit-inner-spin-button { appearance: none; -webkit-appearance: none; margin: 0; }
.cp-input-wide { flex: 2; }
.cp-input-pct { max-width: 64px; }
.cp-input-unit { font-size: 11px; color: var(--text-secondary); }
.cp-null {
  flex: 1;
  font-size: 11px;
  color: var(--text-secondary);
  padding: 6px 8px;
  background: var(--bg-subtle);
  border-radius: 4px;
}
.cp-apply-row {
  display: flex;
  gap: 8px;
  padding: 2px 0 0;
}
.cp-apply-row .ui-btn { flex: 1; }

/* ====== TOOLTIP ====== */
.tooltip-trigger {
  display: inline-flex;
  align-items: center;
  cursor: help;
  color: var(--text-secondary);
  outline: none;
  border-radius: 50%;
}
.tooltip-trigger:hover, .tooltip-trigger:focus { color: var(--accent-brand); }
.tooltip-trigger:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px; }

.tooltip-portal {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  animation: tooltip-in 140ms ease-out;
}
.tooltip-arrow {
  display: block;
  position: relative;
  width: 0;
  height: 0;
  border: 6px solid transparent;
  border-bottom-color: #1E1E1E;
  transform: translateX(-50%);
}
.tooltip-body {
  display: block;
  background: #1E1E1E;
  color: #FFFFFF;
  font-family: var(--font-ui);
  font-size: 11px;
  font-weight: 400;
  padding: 8px 10px;
  border-radius: 6px;
  width: 240px;
  text-align: left;
  line-height: 1.45;
  box-shadow: 0 6px 18px rgba(0,0,0,0.18);
}
@keyframes tooltip-in {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* ====== SIDE PREVIEW PANEL ======
   Starts at 20% of the plugin's left edge (overlaps the right 80% of the plugin).
   Plugin width = 420px, so overlap = 336px (negative margin pulls the panel left). */
.side-preview {
  width: 540px;
  height: 680px;
  margin-left: -336px;
  background: var(--bg-default);
  border-radius: 8px;
  box-shadow:
    0 1px 2px rgba(0,0,0,0.05),
    -8px 0 28px rgba(0,0,0,0.15),
    0 16px 48px rgba(0,0,0,0.20);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  z-index: 10;
  animation: side-preview-in 220ms ease-out;
}
@keyframes side-preview-in {
  from { opacity: 0; transform: translateX(-16px); }
  to   { opacity: 1; transform: translateX(0); }
}
.side-preview-head {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--border-default);
  gap: 12px;
}
.side-preview-titles {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}
.side-preview-titles .section-title { font-size: 18px; }
.side-preview-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ====== COLLAPSIBLE SECTION ====== */
.collapsible-head-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.preview-btn { flex-shrink: 0; }
.collapsible-head.static { cursor: default; pointer-events: none; }
.collapsible-head.static:hover { background: transparent; }
.collapsible-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  margin: -8px 0 -8px -10px;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  text-align: left;
  transition: background 120ms;
  flex: 1;
  min-width: 0;
}
.collapsible-head:hover { background: var(--bg-subtle); }
.collapsible-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.collapsible-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
}

/* ====== SEMANTIC PREVIEW ====== */
.sem-list { display: flex; flex-direction: column; gap: 8px; }
.sem-row { display: flex; align-items: center; gap: 10px; }
.sem-sw { width: 32px; height: 32px; border-radius: 6px; border: 1px solid var(--border-default); flex-shrink: 0; }
.sem-meta { display: flex; flex-direction: column; gap: 1px; }

/* ====== COMPONENT PREVIEW ====== */
.cp-block { display: flex; flex-direction: column; gap: 12px; padding: 12px; border: 1px solid var(--border-default); border-radius: 6px; }
.cp-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
.cp-btn {
  font-size: 11px; font-weight: 500; padding: 7px 12px; border-radius: 4px;
  border: 1px solid transparent;
  cursor: default;
}
.cp-input {
  padding: 8px 10px;
  border-radius: 4px;
  font-size: 11px;
  width: 100%;
  background: var(--bg-default);
}
.cp-badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 10px; display: inline-block; }
.cp-card { padding: 10px 12px; border-radius: 6px; border: 1px solid; }
.cp-link { font-size: 11px; }

/* ====== TEMPLATE BROWSER MODAL ====== */
.scrim {
  position: absolute;
  inset: 40px 0 0 0;
  background: var(--bg-scrim);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 50px;
  z-index: 10;
}
.modal {
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.18);
  width: 388px;
  max-height: calc(100% - 100px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 12px 14px 16px;
  border-bottom: 1px solid var(--border-default);
}
.modal-head h2 { font-size: 14px; font-weight: 600; }
.modal-x { padding: 4px 6px; border-radius: 4px; color: var(--text-secondary); }
.modal-x:hover { background: var(--bg-subtle); }
.modal-tabs {
  display: flex;
  gap: 20px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-default);
  flex: 0 0 auto;
}
.modal-tab {
  padding: 10px 0;
  margin-bottom: -1px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: color 120ms, border-color 120ms;
}
.modal-tab:hover { color: var(--text-primary); }
.modal-tab.active { color: var(--accent-brand); border-bottom-color: var(--accent-brand); }
.modal-body { padding: 14px 16px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 16px; }
.modal-foot {
  border-top: 1px solid var(--border-default);
  padding: 12px 16px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* Template cards */
.tpl-section-title { font-size: 12px; font-weight: 600; color: var(--text-primary); margin-bottom: 8px; }
.tpl-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}
.tpl-chip-scroll {
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  margin-bottom: 0;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;          /* Firefox — hide at rest */
  -ms-overflow-style: none;
}
.tpl-chip-scroll .tpl-chip { flex-shrink: 0; }
.tpl-chip-scroll::-webkit-scrollbar { height: 0; display: none; }

/* Edge fades — shown only when the chip row overflows that side */
.tpl-chip-wrap { position: relative; margin-bottom: 10px; }
.tpl-chip-wrap::before,
.tpl-chip-wrap::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 28px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 150ms;
  z-index: 1;
}
.tpl-chip-wrap::before { left: 0; background: linear-gradient(90deg, var(--bg-default), transparent); }
.tpl-chip-wrap::after { right: 0; background: linear-gradient(270deg, var(--bg-default), transparent); }
.tpl-chip-wrap.fade-left::before { opacity: 1; }
.tpl-chip-wrap.fade-right::after { opacity: 1; }
.tpl-chip {
  font-size: 11px;
  font-weight: 500;
  padding: 5px 12px;
  border-radius: 14px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  border: 1px solid transparent;
  transition: background 120ms, color 120ms, border-color 120ms;
}
.tpl-chip:hover:not(.active) { background: var(--bg-hover); }
.tpl-chip.active {
  background: var(--text-primary);
  color: #FFFFFF;
  border-color: var(--text-primary);
}
.tpl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tpl-card {
  padding: 8px 10px 10px;
  border: 1px solid var(--border-default);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 120ms, background 120ms;
}
.tpl-card:hover { background: var(--bg-subtle); }
.tpl-card.selected { border: 2px solid var(--border-focus); padding: 7px 9px 9px; }
.tpl-card-swatches { display: flex; height: 20px; border-radius: 3px; overflow: hidden; }
.tpl-card-sw { flex: 1; }
.tpl-card-name { font-size: 11px; font-weight: 500; display: flex; justify-content: space-between; }

/* Confirm modal (smaller) */
.modal.confirm { width: 340px; max-height: none; }
.confirm-body { display: flex; flex-direction: column; gap: 8px; padding: 18px; }
.confirm-icon {
  width: 32px;
  height: 32px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}
.confirm-icon.warn { background: var(--warning-bg); color: var(--status-warning); }
.confirm-icon.info { background: var(--info-bg); color: var(--accent-brand); }
.confirm-body h2 { font-size: 14px; font-weight: 600; }
.confirm-body p { font-size: 11px; color: var(--text-secondary); line-height: 16px; }
.confirm-foot { padding: 12px 16px; display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid var(--border-default); }

/* Apply summary modal */
.apply-summary { display: flex; flex-direction: column; gap: 14px; }
.apply-row { display: flex; align-items: flex-start; gap: 10px; }
.apply-status {
  width: 20px; height: 20px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px;
}
.apply-status.ok { background: var(--success-bg); color: var(--status-success); }
.apply-status.skip { background: var(--bg-subtle); color: var(--text-disabled); }
.apply-row-text { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.apply-row-text .lbl { font-size: 11px; font-weight: 500; }
.apply-row-text .dtl { font-size: 11px; color: var(--text-secondary); }
.apply-row-text .dtl.skip { color: var(--text-disabled); }
.apply-total {
  background: var(--bg-subtle);
  padding: 10px 12px;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.apply-total .lbl { font-size: 11px; font-weight: 500; }

/* Unified review dialog — Colours / Typography sections with before → after */
.apply-section { margin-bottom: 16px; }
.apply-section:last-child { margin-bottom: 0; }
.apply-section-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}
.apply-section-head .mat-icon { color: var(--text-secondary); }
.apply-empty {
  font-size: 11px;
  color: var(--text-disabled);
  background: var(--bg-subtle);
  border-radius: 6px;
  padding: 8px 10px;
}
.apply-ba {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--text-secondary);
}
.apply-ba .mat-icon { color: var(--text-disabled); }
.apply-ba-val { font-variant-numeric: tabular-nums; }
.apply-ba-val.strong { color: var(--text-primary); font-weight: 600; }
.apply-sw {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  flex: 0 0 auto;
}

/* ====== INLINE PREVIEW BOTTOM SHEET (Colors + Typography) ======
   Bottom sheet — full plugin width, 75% of the body area.
   Body = 680 - 42topbar - 50tabbar - 52footer = 536px. 75% × 536 ≈ 402px. */
/* Scrim behind the bottom sheet — dims the plugin and closes the sheet on click. */
.inline-preview-backdrop {
  position: absolute;
  inset: 0;
  z-index: 4;
  background: var(--bg-scrim);
  animation: inline-backdrop-in 200ms ease-out;
}
@keyframes inline-backdrop-in { from { opacity: 0; } to { opacity: 1; } }

.inline-preview-sheet {
  position: absolute;
  bottom: 0; /* full bottom sheet — covers the (modal-blocked) footer while open */
  left: 0;
  right: 0;
  height: 454px;
  background: var(--bg-default);
  z-index: 5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-top: 1px solid var(--border-default);
  border-radius: 8px 8px 0 0;
  box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.22);
  animation: inline-preview-in 300ms cubic-bezier(0.2, 0, 0, 1);
}
@keyframes inline-preview-in {
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
}
/* drag handle pill */
.inline-preview-sheet::before {
  content: '';
  display: block;
  width: 32px;
  height: 4px;
  background: var(--border-default);
  border-radius: 2px;
  margin: 8px auto 0;
  flex-shrink: 0;
}
.inline-preview-head {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 10px;
  border-bottom: 1px solid var(--border-default);
  gap: 12px;
}
.inline-preview-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.inline-preview-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 12px 16px;
}
.inline-preview-body::-webkit-scrollbar { width: 6px; }
.inline-preview-body::-webkit-scrollbar-thumb { background: #d4d4d4; border-radius: 3px; }

/* ====== APPLY OVERLAY ====== */
.apply-overlay {
  position: absolute;
  inset: 0;
  z-index: 80;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(var(--bg-default-rgb, 255, 255, 255), 0.82);
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}
.apply-spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid rgba(var(--accent-rgb), 0.25);
  border-top-color: var(--accent-brand);
  animation: apply-spin 700ms linear infinite;
}
@keyframes apply-spin { to { transform: rotate(360deg); } }
.apply-overlay-text { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.apply-overlay-sub { font-size: 11px; color: var(--text-secondary); }

/* ====== WELCOME / ONBOARDING ====== */
.topbar-help {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid transparent;
  transition: background 120ms, color 120ms, border-color 120ms;
}
.topbar-help:hover {
  background: rgba(var(--accent-rgb), 0.12);
  color: var(--accent-brand);
}
.topbar-help:focus-visible { outline: 2px solid var(--accent-brand); outline-offset: 1px; }

/* Guided tour — spotlight + coach card */
.tour { position: absolute; inset: 0; z-index: 90; }

/* Transparent click-blocker. For the centred intro (no spotlight) it paints the dim itself. */
.tour-block { position: absolute; inset: 0; z-index: 91; }
.tour-block.is-dim { background: rgba(15, 12, 30, 0.55); animation: tour-fade 180ms ease-out; }
@keyframes tour-fade { from { opacity: 0; } to { opacity: 1; } }

/* The spotlight: a transparent box over the target whose giant box-shadow dims everything else. */
.tour-spot {
  position: absolute;
  z-index: 92;
  border-radius: 8px;
  background: transparent;
  box-shadow: 0 0 0 9999px rgba(15, 12, 30, 0.55);
  outline: 2px solid var(--accent-brand);
  outline-offset: 2px;
  pointer-events: none;
  transition: top 240ms cubic-bezier(.4, 0, .2, 1), left 240ms cubic-bezier(.4, 0, .2, 1),
              width 240ms cubic-bezier(.4, 0, .2, 1), height 240ms cubic-bezier(.4, 0, .2, 1);
}

.tour-card {
  position: absolute;
  z-index: 93;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
  padding: 14px;
  animation: tour-card-in 200ms ease-out;
}
@keyframes tour-card-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

.tour-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.tour-step-count { font-size: 11px; font-weight: 600; color: var(--accent-brand); letter-spacing: 0.3px; }
.tour-skip {
  font-size: 11px; font-weight: 500; color: var(--text-secondary);
  padding: 2px 4px; border-radius: 4px; background: transparent;
}
.tour-skip:hover { color: var(--text-primary); background: var(--bg-subtle); }

.tour-card-title { font-size: 14px; font-weight: 700; color: var(--text-primary); margin: 0 0 5px; }
.tour-card-body { font-size: 12px; line-height: 17px; color: var(--text-secondary); margin: 0 0 12px; }
.tour-card-body strong { color: var(--text-primary); font-weight: 600; }

.tour-card-actions { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
.tour-nav { display: flex; gap: 6px; }

/* Tour: breathing the swatch edit icon (Primary step) to invite a click. The
   keyframe keeps translateX(-50%) so it scales in place (centred) instead of
   shifting sideways. */
.color-box-edit.tour-pulse {
  animation: edit-breathe 1.6s ease-in-out infinite;
}
@keyframes edit-breathe {
  0%, 100% { transform: translateX(-50%) scale(1);    box-shadow: 0 0 0 0 rgba(var(--accent-rgb), 0); }
  50%      { transform: translateX(-50%) scale(1.14); box-shadow: 0 0 0 4px rgba(var(--accent-rgb), 0.18), 0 0 12px 2px rgba(var(--accent-rgb), 0.4); }
}
@media (prefers-reduced-motion: reduce) {
  .color-box-edit.tour-pulse { animation: none; box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.35); }
}

/* ====== TOAST ====== */
.toast-host {
  position: absolute;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  pointer-events: none;
}
.toast {
  background: #1E1E1E;
  color: #FFF;
  font-size: 11px;
  padding: 10px 14px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.25);
  pointer-events: auto;
  animation: toast-in 200ms ease-out;
}
.toast .mat-icon { color: inherit; }
.toast.success .mat-icon { color: #4ADE80; }
.toast.error   .mat-icon { color: #FCA5A5; }
@keyframes toast-in {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* ====== TYPOGRAPHY TAB ====== */
.font-selector {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px 8px 12px;
  border-radius: 6px;
  border: 1px solid var(--border-default);
  background: var(--bg-default);
  cursor: pointer;
  transition: border 120ms;
}
.font-selector:hover { background: var(--bg-subtle); }
.font-selector.open { border: 2px solid var(--border-focus); padding: 7px 9px 7px 11px; }
.font-selector .name { font-size: 14px; }
.font-selector .chev { font-size: 11px; color: var(--text-secondary); }
.font-dropdown {
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 6px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.14);
  padding: 4px 0;
  max-height: 260px;
  overflow-y: auto;
}
.font-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px 6px 12px;
  cursor: pointer;
  gap: 8px;
}
.font-item:hover { background: var(--info-bg); }
.font-item.selected { background: var(--info-bg); }
.font-item .name { font-size: 14px; }
.font-item .check { color: var(--accent-brand); font-size: 12px; }

/* Weight mapping table */
/* ====== WEIGHT TOKENS — specimen pills ====== */
.typo-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 11px;
  color: var(--text-secondary);
}
.typo-note .mat-icon { color: var(--accent-brand); }

/* Weights — two stacked cards (default values / mapped values) joined by a swap spacer */
.weights-stack { display: flex; flex-direction: column; gap: 0; }
.wt-card {
  border: 1px solid var(--border-default);
  border-radius: 10px;
  overflow: hidden;
}
.weights-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 13px;
}

/* Default card — solid brand label band on top */
.wt-band {
  padding: 6px 10px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
}
.wt-band-default { background: var(--accent-brand); }
/* The "(Default)" / "(Mapped)" suffix reads lighter than the font name (inherits colour) */
.wt-band-tag { font-weight: 400; opacity: 0.7; }
.wt-band-chev { margin-left: 2px; opacity: 0.8; }

/* Default-value cells — plain specimen, column dividers */
.wt-default-cell {
  padding: 8px 6px;
  text-align: center;
  color: var(--text-primary);
  border-top: 1px solid var(--border-default);
  border-right: 1px solid var(--border-default);
}
.wt-default-cell:last-child { border-right: none; }

/* Mapped-value cells — full-width editable pill */
.wt-data-cell {
  padding: 0;
  border-bottom: 1px solid var(--border-default);
  border-right: 1px solid var(--border-default);
}
.wt-data-cell:last-child { border-right: none; }
.wt-data-cell .weight-pill-wrap { width: 100%; }
.wt-data-cell .weight-pill {
  width: 100%;
  justify-content: center;
  border-radius: 0;
  background: transparent;
  border-color: transparent;
}
.wt-data-cell .weight-pill:hover { background: var(--bg-hover); }
.wt-data-cell .weight-pill.is-open { background: var(--bg-default); border-color: transparent; }
.wt-data-cell .weight-pill.is-fallback { background: var(--warning-bg); }
.wt-data-cell .weight-pill.is-override { background: rgba(var(--accent-rgb), 0.10); }

/* Mapped card — light PRIMARY wash by default; flips to light SECONDARY once any value changes */
.wt-card-mapped {
  background: rgba(var(--accent-rgb), 0.10);
  border-color: rgba(var(--accent-rgb), 0.22);
  transition: background 150ms, border-color 150ms;
}
.wt-card-mapped.is-changed {
  background: rgba(var(--secondary-rgb), 0.12);
  border-color: rgba(var(--secondary-rgb), 0.30);
}
.wt-card-mapped .wt-data-cell {
  padding: 8px 4px 5px;
  border: none;
}
/* Neutral white pills with a neutral border; a changed pill gets a secondary-coloured border */
.wt-card-mapped .weight-pill {
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  transition: border-color 120ms, background 120ms;
}
.wt-card-mapped .weight-pill-dot { display: none; }
.wt-card-mapped .weight-pill:hover { background: var(--bg-subtle); }
.wt-card-mapped .weight-pill.is-open { background: var(--bg-default); border-color: var(--accent-brand); }
.wt-card-mapped .weight-pill.is-override { border-color: rgb(var(--secondary-rgb)); }

.wt-mapped-foot { padding: 3px 8px 8px; }
.wt-foot-row { position: relative; display: flex; align-items: center; justify-content: flex-start; min-height: 30px; }
.wt-card-dismiss {
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: background 120ms, color 120ms;
}
.wt-card-dismiss:hover { background: rgba(0, 0, 0, 0.07); color: var(--text-primary); }
.wt-card-reset {
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-brand);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 120ms;
}
.wt-card-reset:hover { background: rgba(var(--accent-rgb), 0.10); }
.wt-font-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  color: var(--text-primary);
  cursor: pointer;
  transition: border-color 120ms, background 120ms;
}
.wt-font-trigger.is-changed { border-color: rgb(var(--secondary-rgb)); }
.wt-font-trigger:hover { background: var(--bg-subtle); }
.wt-font-trigger-name { font-size: 15px; font-weight: 600; }

/* Swap spacer — one affordance per column, aligned to the weights above & below */
.wt-swap-row {
  display: grid;
  padding: 5px 0;
}
.wt-swap-icon {
  justify-self: center;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

/* Edit default values — matches the Colors-tab edit icon button (white, accent pencil) */
.wt-edit-btn {
  align-self: center;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 7px 14px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-brand);
  background: #FFFFFF;
  border: 1px solid rgba(var(--accent-rgb), 0.35);
  border-radius: 8px;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  transition: background 100ms ease, border-color 100ms ease, transform 100ms ease;
}
.wt-edit-btn:hover { background: #F0F0F0; border-color: var(--accent-brand); transform: scale(1.02); }

/* Font bottomsheet — slides up from the bottom of the plugin */
.fontsheet-scrim {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: rgba(0, 0, 0, 0.32);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  animation: fontsheet-fade 160ms ease-out;
}
@keyframes fontsheet-fade { from { opacity: 0; } to { opacity: 1; } }
.fontsheet {
  background: var(--bg-default);
  border-radius: 14px 14px 0 0;
  box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.24);
  display: flex;
  flex-direction: column;
  height: 78%;                 /* fixed so the sheet doesn't resize as results narrow */
  overflow: hidden;
  animation: fontsheet-up 260ms cubic-bezier(0.2, 0, 0, 1);
}
@keyframes fontsheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
.fontsheet::before {
  content: '';
  display: block;
  width: 36px;
  height: 4px;
  background: var(--border-default);
  border-radius: 2px;
  margin: 8px auto 0;
  flex-shrink: 0;
}
.fontsheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px 8px 16px;
  border-bottom: 1px solid var(--border-default);
}
.fontsheet-title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.fontsheet-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  padding: 6px 12px 4px;
  flex: 0 0 auto;
}
.fontsheet-search-icon { position: absolute; left: 22px; color: var(--text-secondary); pointer-events: none; }
.fontsheet-search {
  width: 100%;
  padding: 8px 10px 8px 34px;
  font-size: 13px;
  color: var(--text-primary);
  background: var(--bg-subtle);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  outline: none;
}
.fontsheet-search:focus { border-color: var(--accent-brand); background: var(--bg-default); }
.fontsheet-empty, .fontsheet-more { padding: 12px; text-align: center; font-size: 12px; color: var(--text-secondary); }
.fontsheet-list {
  flex: 1 1 auto;          /* fill the fixed-height sheet so it stays constant */
  min-height: 0;
  overflow-y: auto;
  padding: 6px;
}
.fontsheet-list::-webkit-scrollbar { width: 6px; }
.fontsheet-list::-webkit-scrollbar-thumb { background: rgba(var(--accent-rgb), 0.30); border-radius: 3px; }
.fontsheet-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition: background 100ms;
}
.fontsheet-item:hover { background: var(--bg-subtle); }
.fontsheet-item.selected { background: rgba(var(--accent-rgb), 0.10); }
.fontsheet-item-name { font-size: 15px; color: var(--text-primary); }
.fontsheet-item.selected .fontsheet-item-name { color: var(--accent-brand); font-weight: 600; }
.fontsheet-item-meta { display: inline-flex; align-items: center; gap: 10px; }
.fontsheet-item-preview { font-size: 16px; color: var(--text-secondary); }
.fontsheet-item-sub { font-size: 12px; color: var(--text-secondary); }
.fontsheet-item .check { color: var(--accent-brand); }
.fontsheet-sep { height: 1px; background: var(--border-default); margin: 4px 12px; }

.weight-pill-wrap { position: relative; }
.weight-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px 6px 11px;
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 13px;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 120ms, border-color 120ms;
}
.weight-pill:hover { background: var(--bg-hover); }
.weight-pill.is-open { background: var(--bg-default); border-color: var(--accent-brand); }
.weight-pill.is-fallback { background: var(--warning-bg); }
.weight-pill.is-override { background: rgba(var(--accent-rgb), 0.10); }
.weight-pill-name { line-height: 1; }
.weight-pill-dot { width: 6px; height: 6px; border-radius: 50%; }
.weight-pill.is-fallback .weight-pill-dot { background: var(--status-warning); }
.weight-pill.is-override .weight-pill-dot { background: var(--accent-brand); }
.weight-pill-chev { color: var(--text-disabled); }

.weight-pill-menu {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  z-index: 50;
  min-width: 150px;
  background: var(--bg-default);
  border: 1px solid var(--border-default);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.16);
  padding: 4px;
}
.weight-pill-menu-sep { height: 1px; background: var(--border-default); margin: 4px 2px; }
.weight-pill-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 7px 10px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--text-primary);
  background: transparent;
  border: 0;
  cursor: pointer;
  text-align: left;
}
.weight-pill-opt:hover { background: var(--bg-subtle); }
.weight-pill-opt.selected { color: var(--accent-brand); font-weight: 600; }
.weight-pill-opt-sub { font-size: 10px; color: var(--text-secondary); font-weight: 400; }

/* Type scale */
.scale-pills { display: flex; gap: 6px; flex-wrap: wrap; }
.scale-pill {
  padding: 4px 10px;
  border-radius: 12px;
  background: var(--bg-subtle);
  font-size: 11px;
  color: var(--text-primary);
}
.scale-pill.active { background: var(--text-primary); color: #FFF; }
.scale-row { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; border-top: 1px dashed var(--border-default); }
.scale-row:first-of-type { border-top: none; }
.scale-meta { font-size: 11px; color: var(--text-secondary); }
.scale-sample { color: var(--text-primary); }

/* Status banner (top of body) */
.banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid;
  margin-bottom: 12px;
  font-size: 11px;
}
.banner.info    { background: var(--info-bg); border-color: #BAE6FD; color: var(--text-primary); }
.banner.success { background: var(--success-bg); border-color: #86EFAC; color: var(--text-primary); }
.banner.warn    { background: var(--warning-bg); border-color: #FDE68A; color: var(--text-primary); }
.banner.error   { background: var(--error-bg); border-color: #FCA5A5; color: var(--text-primary); }
.banner .ic { font-size: 14px; line-height: 1; }
.banner.info    .ic { color: var(--accent-brand); }
.banner.success .ic { color: var(--status-success); }
.banner.warn    .ic { color: var(--status-warning); }
.banner.error   .ic { color: var(--status-error); }
.banner .txt { flex: 1; }
.banner strong { font-weight: 600; display: block; }
```

---

## 12. Build, run, and import

### 12.1 First build

```bash
cd theme-craft-demo
npm install
npm run build:plugin
```

Takes a few seconds. Verify **both** artefacts exist:

```bash
ls -la ../dist
```

You need `code.js` (roughly 9–10 KB) and `ui.html`. On the **inline** path `ui.html` is ~275–410 KB; on the **hosted** path it is ~1.4 KB (it is only the stub) and `theme-craft-demo/gh-pages/index.html` holds the real app.

If either file is missing, the build failed — re-read the console output rather than reimporting.

> **macOS/Linux:** if `dist/` was made read-only, run `chmod -R u+w ../dist` before building or the write silently fails.

### 12.2 Import into Figma

1. Open the **Figma desktop app** — the browser version cannot do this.
2. Open any file (a blank one is fine for a smoke test; use a duplicate of your design system for a real test).
3. **Plugins → Development → Import plugin from manifest…**
4. Select the **root** `manifest.json` — not anything inside `dist/`.
5. Run it: **Plugins → Development → UX4G Theme Craft**.

The window opens at 420×680 on the Colours tab, and the guided tour auto-runs on first launch.

Pin it to the toolbar via the bookmark icon next to the plugin name so you are not hunting through menus on every rebuild.

### 12.3 The iteration loop

**UI work — fastest.** `npm run dev` and open `http://localhost:5173`. Hot reload on save. No `figma` global, so the app runs on defaults and Apply only toasts. Right for layout, styling, copy, and interaction; useless for testing writes.

**Full plugin test.** `npm run build:plugin`, then in Figma **Plugins → Development → Reset & restart UX4G Theme Craft**. On the inline path Figma re-reads `dist/` on every launch, so no reimport is needed. Reimport only when `manifest.json` itself changes.

**Always verify visual changes in a running preview before calling them done.** Screenshot or inspect the actual rendered result. This was an explicit working agreement on the original project and it caught real regressions.

---

## 13. Deployment — two paths

### 13.1 Choosing

| | Path A — inline | Path B — hosted UI |
|---|---|---|
| In-plugin eyedropper | **No** | **Yes** |
| Works offline | Yes | No (shows an offline message) |
| Network permission in manifest | `none` | github.io + Google Fonts |
| Extra infrastructure | None | A GitHub Pages repo |
| Deploy steps per UI change | 1 (rebuild) | 2 (rebuild, upload) |
| Figma review friction | Low | Higher — reviewers scrutinise remote code |
| Latency on open | Instant | One network round trip |

**Recommendation: start on Path A.** Get the plugin working end-to-end with no moving parts, then adopt Path B only if the eyedropper is worth the cost. Switching later touches exactly two files — `vite.config.ts` and `manifest.json`.

### 13.2 Path A — inline UI

Use manifest Variant A (§6.1) and vite config Variant A (§6.5.1).

```bash
npm run build:plugin      # emits ../dist/ui.html (full app) + ../dist/code.js
```

That is the whole deployment. Commit `dist/` so anyone with the repo can import the plugin without building.

Hide the eyedropper button as described in §9.4 — `window.EyeDropper` is `undefined` in the null-origin plugin frame, so leaving it visible ships a dead control.

### 13.3 Path B — hosted UI

Use manifest Variant B (§6.1) and vite config Variant B (§6.5.2, the verbatim original).

**Why this exists.** The Web `EyeDropper` API requires a secure context. A Figma plugin iframe is a **null origin**, which is not secure, so `window.EyeDropper` is `undefined`. Serving the UI over HTTPS makes the navigated frame a secure context, and the eyedropper works *inside* the plugin.

This was a hard requirement on the original project. The alternative — opening a browser window to sample a colour — was explicitly rejected: the user did not want to be taken out of the plugin.

**One-time setup**

1. Create a public repo named `<YOUR_PAGES_REPO>` under `<YOUR_GH_USER>`.
2. Enable GitHub Pages: **Settings → Pages → Source: deploy from branch → `main` / root**.
3. Confirm the site resolves at `https://<YOUR_GH_USER>.github.io/<YOUR_PAGES_REPO>/`.
4. Set `HOSTED_UI_URL` in `vite.config.ts` to exactly that URL, **with the trailing slash**.
5. Add `https://<YOUR_GH_USER>.github.io` to `networkAccess.allowedDomains` in the manifest.

**Two deploy channels — internalise this, it is the main operational gotcha**

| What changed | Channel | Action |
|---|---|---|
| Anything in `src/` **except** `plugin/code.ts` | **A** | Upload `theme-craft-demo/gh-pages/index.html` to the Pages repo root as `index.html`. Reopen the plugin. **No reimport.** |
| `src/plugin/code.ts` or `manifest.json` | **B** | In Figma: **Plugins → Development → Import plugin from manifest**, pick the root manifest, then fully close and reopen the plugin. |

Most day-to-day work is UI-only, so Channel A dominates. Forgetting Channel B after a sandbox change is the classic failure: the UI updates, the write behaviour does not, and nothing indicates why.

**Cache.** The stub appends `?v=<Date.now()>` at runtime, so every open bypasses the ~10-minute Pages cache. No reimport is needed after a UI redeploy.

**The residual risk, stated plainly.** The entire UI loads from a remote, mutable URL. Figma reviewers scrutinise this, and they are right to — whoever controls that URL controls what runs in the plugin. It is permitted with an accurate `networkAccess.reasoning`, which is why that string must stay honest. Secure the Pages repo: restrict write access, require review on changes, and enable 2FA on the owning account.

---

## 14. New in 3.0 — the four requested capabilities (SPEC)

**Everything in this section describes work that does not exist yet.** No verbatim source is available because none was written. These are designs detailed enough to implement from, including the data models, message contracts, sandbox write paths and UI surfaces — but they have not been built or tested.

Build them **only after 2.0 is verified working** (§17), and build them **in this order**: §14.5 first (validation, because everything else depends on knowing what exists in the file), then §14.1, §14.3, §14.2, §14.4.

That ordering is not arbitrary. §14.2 is the highest-risk change in the whole document — it is the one that can damage a user's file — and it benefits from having validation, mode handling and a dry-run export already in place.

---

### 14.1 New hosting and org identity

The smallest change, but it touches published surface area, so do it early and once.

#### 14.1.1 What must change

| File | Line / key | From | To |
|---|---|---|---|
| `theme-craft-demo/vite.config.ts` | `HOSTED_UI_URL`, line 14 | `https://akarshanchauhan.github.io/ux4g-themecraft-2.0/` | `https://<YOUR_GH_USER>.github.io/<YOUR_PAGES_REPO>/` |
| `manifest.json` | `networkAccess.allowedDomains` | `https://akarshanchauhan.github.io` | `https://<YOUR_GH_USER>.github.io` |

The URL must keep its **trailing slash** — the stub concatenates `?v=` directly onto it, and without the slash you get a malformed path.

**The manifest `id` is not in this table and must not change** (§3.1). Only the host moves; the plugin's identity stays put.

#### 14.1.2 Migration steps

1. Create `<YOUR_PAGES_REPO>` under `<YOUR_GH_USER>` and enable Pages (§13.3).
2. **Publish the new site with a copy of the *current* UI first**, before changing anything in the code. Confirm it loads in a browser. Migrating to a host that turns out to be misconfigured is a much worse failure once real users are pointed at it.
3. Update both files above.
4. `npm run build:plugin`.
5. Upload the new `gh-pages/index.html` to the new repo.
6. Reimport the manifest in Figma (Channel B — the manifest changed).
7. Confirm the plugin loads from the new host: open it and check the network tab of the plugin's dev console (**Plugins → Development → Open console**).

> **The install-continuity problem — read before cutting over.**
>
> Because the plugin id is unchanged (§3.1), there is a population of users who already have this plugin installed and whose copy still points at the **old** URL. Their manifest only updates when they receive the new published version, and that is not instantaneous — it depends on Figma review and on when they update.
>
> Consequences:
>
> - **Keep the old Pages site serving a working UI until the new version has fully rolled out.** Deleting it the day you cut over shows every existing user the offline message. Treat it as decommissionable only after the new version is live and adopted, not after your own test passes.
> - **Keep both sites in sync during the overlap.** The old URL should serve the same build, not a frozen old one — otherwise users on the old manifest silently run stale code while you believe everyone is current.
> - **Do not reuse the old repo name elsewhere.** A repo name freed on GitHub can be claimed by someone else, and that URL is hard-coded into manifests already installed on other people's machines. This is the one irreversible step in the migration.

#### 14.1.3 Custom domain (optional)

A custom domain works and is arguably better for a government-associated plugin, since `github.io` in a manifest reads as personal infrastructure. Add a `CNAME` file to the Pages repo, point DNS, wait for the certificate, then use `https://<your-domain>/` in both files. HTTPS is mandatory — the secure context is the entire reason the hosted path exists.

#### 14.1.4 Removing the Google Fonts dependency (optional)

Even on Path A the UI fetches fonts from `fonts.googleapis.com` and `fonts.gstatic.com`. For a genuinely offline plugin, or to drop two entries from `allowedDomains`:

1. Download the WOFF2 files for the families you actually ship in the picker specimens.
2. Subset **Material Symbols Rounded** to the ~20 icon names the UI uses (`help`, `close`, `check`, `info`, `edit`, `palette`, `auto_awesome`, `expand_more`, `search`, `arrow_forward`, `swap_vert`, `colorize`, `format_size`, `text_fields`, `remove`, `check_circle`, `error`). The full variable font is over 3 MB; a subset is a few KB. Keep all four variation axes or the `Icon` component's props stop working.
3. Base64-inline them as `@font-face` `src: url(data:font/woff2;base64,…)` in `styles.css`, or drop them in `src/` and let `assetsInlineLimit` inline them.
4. Remove both `<link>` tags from `index.html` and both domains from the manifest.

Cost: bundle size grows, and font-name specimens only render correctly for families you bundled. Judge whether the picker still helps users choose.

---

### 14.2 Widened token scope — Radius, Spacing, Shadow, Font size / line height

> **Read this warning before implementing.**
>
> Colour and font-family changes are *safe* because they change a value that every consumer already reads. Spacing, radius and type-scale changes are **structurally different**: they change dimensions that component layouts were designed around. A component built for an 8 px radius and 16 px gutters can visibly break at 2 px and 4 px. Font-size changes are worse still — they change line counts, which reflows every text frame in the file.
>
> The v1.1 specification put all four of these out of scope, and that was a considered decision, not an oversight. Widening scope is legitimate, but it changes the plugin's risk profile from "cannot break the system" to "can break the system", and the UI must say so.

#### 14.2.1 Prerequisite — discover the real variable names

**Do not write any of this from assumption.** The 2.0 plugin only needed four naming patterns and they are documented in §4. The names for spacing, radius and the type-scale numerics were never needed and are therefore **not known**. The v1.1 spec records only collection ids and counts:

- Spacing collection `VariableCollectionId:8527:1807`
- Radius collection `VariableCollectionId:8527:1820`
- Font Size — 13 variables spanning 11 through 60
- Line Height — 12 variables spanning 14 through 80

Before writing code, run this in the plugin console against your design-system file to dump the actual names:

```js
const cols = await figma.variables.getLocalVariableCollectionsAsync();
for (const c of cols) {
  const vars = await Promise.all(c.variableIds.map(id => figma.variables.getVariableByIdAsync(id)));
  console.log(c.name, c.modes.map(m => m.name), vars.map(v => `${v.name} (${v.resolvedType})`));
}
```

Record the exact names and put them in a single `TOKEN_CONTRACT` constant so the whole plugin has one source of truth — the 2.0 code scatters name literals across `code.ts`, which is a wart worth fixing while you are here.

#### 14.2.2 Radius — lowest risk, do this first

Numeric (`FLOAT`) variables, no derivation logic, and a radius change rarely breaks layout — it just looks different.

**Model.** Read every variable in the Radius collection as `{ name, value }`. Present them as a sorted list of numeric steppers.

**Scale mode (recommended default).** Rather than editing each step, offer a **multiplier** plus a **rounding rule**: the user picks Sharp (×0), Subtle (×0.5), Default (×1), Rounded (×1.5), Pill (force max). Derived values round to whole pixels. This preserves the *relationship* between steps, which is what makes a radius scale coherent. Offer per-step manual override behind an "Advanced" disclosure.

**Write path.** Identical in shape to `applyColors` — resolve by name, `setValueForMode(mode, number)`, wrapped in `withFontLoadRetry` (the same unloaded-font problem applies to *any* variable write that triggers a re-render).

#### 14.2.3 Spacing — medium risk

Same mechanics as radius, different consequences: components bind to specific spacing steps, so a scale change ripples through every layout.

**Recommended UI: density presets, not free numbers.** Compact (×0.75), Default (×1), Comfortable (×1.25), with derived values snapped to a 2 px or 4 px grid. Free per-step editing invites non-monotonic scales, which look broken in ways users blame on the design system.

**Guardrails to implement:**

- Refuse to write a non-monotonic scale (a step smaller than the one below it) — validate before enabling Apply.
- Enforce a floor of 2 px; zero-spacing scales collapse auto-layout in ways that read as corruption.
- Show a live before → after table of every step, since a multiplier hides what actually changes.

#### 14.2.4 Shadow / elevation — a different write path entirely

**Figma variables cannot hold effect values.** There is no `EFFECT` variable type. Elevation in Figma lives in **effect styles**, which are a separate API surface. This is not a variation on the existing code — it is a new subsystem.

```js
const styles = await figma.getLocalEffectStylesAsync();
const target = styles.find(s => s.name === 'Elevation/2');
// effects is readonly in place — assign a new array
target.effects = target.effects.map(e =>
  e.type === 'DROP_SHADOW'
    ? { ...e, color: { ...e.color, a: newAlpha }, offset: { x: 0, y: newY }, radius: newBlur }
    : e
);
```

**What to expose.** Do not offer raw per-effect editing — an elevation system is a curve, not a set of independent shadows. Offer:

- **Shadow colour** — usually the brand's darkest neutral or a tint of Primary. This is the one that genuinely benefits from theming.
- **Intensity** — a multiplier on every level's alpha.
- **Elevation character** — Soft (larger blur, lower alpha) / Default / Crisp (tighter blur, higher alpha), applied as a curve across levels.

**Gotchas.** Effect styles can carry several effects (a key light and an ambient light per level); map across all of them. Styles may be inherited from a library, in which case they are not local and `getLocalEffectStylesAsync` will not return them — detect this and tell the user plainly rather than silently doing nothing.

#### 14.2.5 Font size and line height — highest risk

These change the **type scale itself**, which every other part of the plugin currently treats as fixed.

**The consequence you must handle.** `SCALE_ROWS` in `lib/fonts.ts` is a hard-coded mirror of the official type scale, and the Type Scale Preview renders from it. Once sizes become editable, that constant is a lie. `SCALE_ROWS` must become **derived from the file**: extend `readState()` to send the real font-size and line-height values, and have the preview render from those with the hard-coded table as fallback only.

Skipping this means the preview shows the old scale while the file has the new one — the exact class of bug that destroys trust in a theming tool.

**Recommended UI: ratio-based, not per-step.** A type scale is defined by a base size and a ratio. Offer base size (14 / 16 / 18 px) and ratio (1.125 Major Second, 1.2 Minor Third, 1.25 Major Third, 1.333 Perfect Fourth), then derive every step and round to whole pixels. Derive line heights from a leading rule (for example `round(size × 1.4 / 4) × 4` to keep a 4 px baseline grid) with manual override.

**Guardrails:**

- Never let body sizes fall below 12 px — below that is an accessibility failure, and this plugin's entire premise is accessibility by default.
- Keep line height above 1.2 × size for body text (WCAG 1.4.12 asks for 1.5 for user-adjustable spacing; 1.2 is the hard floor).
- Warn prominently that text frames will reflow and may need manual review. This is the one change the plugin cannot make invisible.

#### 14.2.6 UI integration

Four new groups do not fit the two-tab shell. Recommended structure:

```
Tabs:  Colours │ Typography │ Layout │ Effects
```

- **Layout** — Spacing and Radius (both dimensional, both preset-driven)
- **Effects** — Shadow / elevation
- **Font size and line height** — a new "Type scale" section *inside* the existing Typography tab, since they belong with the font choices

Extend the unified `ApplySummary` with a section per group, following the existing pattern exactly: a heading, before → after rows, and an explicit "No change in X" placeholder. The count in the footer must include the new groups.

**Add a risk notice.** For Spacing, Font size and Line height specifically, the review dialog should carry a short, calm warning that these change layout and may require manual review — not a scare dialog, just an honest line. The user is about to change something the previous version of this tool refused to touch on purpose.

#### 14.2.7 New message types

```
UI → sandbox   apply-radius      { steps: Record<string, number> }
UI → sandbox   apply-spacing     { steps: Record<string, number> }
UI → sandbox   apply-effects     { styles: Record<string, EffectSpec[]> }
UI → sandbox   apply-typescale   { fontSize: Record<string, number>, lineHeight: Record<string, number> }
sandbox → UI   apply-done        { kind: 'radius' | 'spacing' | 'effects' | 'typescale', count }
```

`App.tsx`'s `pendingApply` ref already handles multiple concurrent applies keyed by kind — extend the object type and the completion check. **Raise the 25-second apply timeout** if you enable several groups at once; six sequential write batches with font loading in between can legitimately exceed it.

---

### 14.3 Dark mode — plugin chrome and Figma multi-mode writes

Two independent pieces of work that happen to share a name.

#### 14.3.1 Part A — dark chrome for the plugin UI

`showUI` already passes `themeColors: true`, so Figma injects its own theme variables into the frame. They are available today and unused.

**Implementation.** Rewrite the `:root` token block in `styles.css` to consume Figma's variables with the current values as fallbacks:

```css
:root {
  --bg-default:     var(--figma-color-bg,          #FFFFFF);
  --bg-subtle:      var(--figma-color-bg-secondary,#F5F5F5);
  --bg-hover:       var(--figma-color-bg-hover,    #EBEBEB);
  --border-default: var(--figma-color-border,      #E5E5E5);
  --text-primary:   var(--figma-color-text,        #1E1E1E);
  --text-secondary: var(--figma-color-text-secondary, #757575);
  --text-disabled:  var(--figma-color-text-disabled,  #B3B3B3);
}
```

Figma also sets `class="figma-dark"` on `<html>`, so anything that cannot be expressed as a variable swap goes under `.figma-dark { … }`. For the browser demo, mirror it with `@media (prefers-color-scheme: dark)`.

**Four things that will break if you only swap the tokens.** These are the actual work; the variable swap is the easy part.

1. **The contrast guard tests against white.** `App.tsx` computes the chrome accent by checking `contrastRatio(accent, '#FFFFFF') < 4.5` and darkening. In dark mode that is backwards — a dark Primary becomes invisible on a dark surface, and darkening it further makes it worse. The guard must test against the **current surface** and walk the ramp in the appropriate direction: darker stops on light backgrounds, lighter stops (`400 → 300 → 200 → 100 → 50`) on dark ones.

2. **Hard-coded colours in inline styles.** `UX4G.tsx` and `Previews.tsx` contain literal hexes (`#1E1E1E`, `#FFFFFF`, `#E5E5E5`, `#737373`, `#FAFAFA`, …). These are **correct as-is** — they are previews of UX4G components on a light canvas, and they should keep rendering light regardless of the plugin's theme, exactly as they will appear in the file. Give the preview surfaces an explicit light background rather than letting them inherit a dark one. Do not "fix" these into theme variables.

3. **`pillStyle` in `ColorsTab.tsx`** picks pill text colour by YIQ against the swatch, which is theme-independent and stays correct. Leave it.

4. **The ramp strip, swatches and colour picker are the user's colours, not chrome.** They must not shift with the theme, or the user cannot trust what they see. Only the surrounding chrome changes.

**Verification.** Toggle Figma between light and dark with the plugin open and step through: both tabs, the colour picker, every modal, both bottom sheets, the tour spotlight, and the apply overlay. The tour's dim layer and the modal scrim both need checking — a scrim tuned for a white background often disappears on a dark one.

#### 14.3.2 Part B — writing to multiple Figma variable modes

2.0 writes to `collection.defaultModeId` only. A file with Light and Dark modes gets only its default mode themed.

```js
const { base } = await getCollections();
base.modes;            // [{ modeId, name }, …]
base.defaultModeId;    // the one 2.0 uses
```

**Before implementing, answer one question about your design system**, because it determines whether this feature is even correct:

> **Does the Base collection's palette carry different values per mode, or is dark mode implemented at the semantic layer by aliasing different stops?**

Most mature systems — including, on the evidence of its structure, UX4G — do the latter. The Base ramp is a raw palette that is mode-agnostic; the semantic layer (the `Color Styles` collection) does the work, aliasing `.../600` in light mode and `.../400` in dark. If that is how your file works, then **writing the same ramp to every mode is the correct behaviour**, and deriving a separate "dark ramp" would be actively wrong — it would double-invert and produce mud.

Verify this in your own file before writing code. Dump `valuesByMode` for a few Base colour variables: if every mode holds the same value, the palette is mode-agnostic and Recommendation A applies.

**Recommendation A — mirror to all modes (safe default).**

```js
for (const m of base.modes) {
  solid.setValueForMode(m.modeId, { ...rgb, a: 1 });
}
```

For alpha twins, preserve each mode's own existing alpha independently — modes can legitimately differ in opacity even when they share a colour.

**Recommendation B — per-mode ramps (only if your Base palette genuinely differs per mode).** Add a mode selector to the UI, let the user choose which modes to write, and derive the dark variant by reversing the stop mapping (the light ramp's 50 becomes the dark ramp's 950 and so on) rather than by regenerating. Regenerating would break the AA anchoring, since AA-on-white is meaningless on a dark surface — the dark equivalent must be anchored against the dark surface colour instead.

**In both cases, surface it.** The review dialog must state which modes are being written. Silently writing three modes when the user believes they are editing one is exactly the kind of surprise that makes people stop trusting a theming plugin.

**Same treatment for typography.** `applyTypography` writes to `base.defaultModeId` and `type.defaultModeId`. Font families almost never vary by mode, so mirroring to all modes is safe and is the right default there too.

---

### 14.4 Token export — DTCG JSON, CSS custom properties, SCSS/LESS

The natural complement to the plugin: whatever the designer applied in Figma, developers need the same values in code.

#### 14.4.1 Where the data comes from

Export must reflect **what is in the file**, not what is currently staged in the UI — otherwise an unapplied edit silently leaks into a developer's build. Export from `readState()`'s output, and offer an explicit "export staged changes instead" toggle if you want the preview behaviour, clearly labelled.

Extend `readState()` to also return the neutral ramp and any other palettes worth exporting. The 2.0 read is deliberately narrow (three palettes + two font families) because that is all it writes; export legitimately wants more.

#### 14.4.2 Format 1 — W3C Design Tokens (DTCG) JSON — the primary format

The standard `$value` / `$type` format. Style Dictionary, Tokens Studio and most token pipelines consume it, so this one format feeds every other. Make it the default.

```json
{
  "$description": "Exported from UX4G Theme Craft",
  "color": {
    "primary": {
      "50":  { "$type": "color", "$value": "#F2EFFF" },
      "500": { "$type": "color", "$value": "#6A4EFF" },
      "600": { "$type": "color", "$value": "#4A2BC2", "$description": "AA on white. Brand text and primary button fill." },
      "950": { "$type": "color", "$value": "#1A0E3D" }
    },
    "secondary": { "…": "…" },
    "tertiary":  { "…": "…" }
  },
  "font": {
    "family": {
      "primary": { "$type": "fontFamily", "$value": "Noto Sans" },
      "display": { "$type": "fontFamily", "$value": "Noto Sans Display" }
    },
    "weight": {
      "regular":  { "$type": "fontWeight", "$value": 400 },
      "medium":   { "$type": "fontWeight", "$value": 500 },
      "semibold": { "$type": "fontWeight", "$value": 600 },
      "bold":     { "$type": "fontWeight", "$value": 700 }
    }
  },
  "typography": {
    "body": {
      "m": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.primary}", "fontWeight": "{font.weight.regular}", "fontSize": "16px", "lineHeight": "24px" }
      }
    }
  }
}
```

Two details that make this genuinely useful rather than merely valid:

- **Carry the AA annotation into `$description` on the 600 stop.** That single line is the plugin's core promise, and it is the thing a developer most needs to know when choosing a stop.
- **Use DTCG references (`{font.family.primary}`) for composite tokens** rather than inlining values, so the relationships survive into the developer's pipeline instead of being flattened.

Note that Figma weight tokens are *style strings* ("SemiBold", "Display Bold") while DTCG `fontWeight` wants numerics. Map them: Regular → 400, Medium → 500, SemiBold → 600, Bold → 700. Keep the original string in `$extensions` so nothing is lost.

#### 14.4.3 Format 2 — CSS custom properties

```css
:root {
  --color-primary-50: #F2EFFF;
  --color-primary-500: #6A4EFF;
  --color-primary-600: #4A2BC2; /* AA on white */
  --color-primary-600-alpha: rgba(74, 43, 194, 0.25);
  --font-family-primary: "Noto Sans", sans-serif;
  --font-weight-semibold: 600;
  --body-m-size: 16px;
  --body-m-line-height: 24px;
}
```

Emit the alpha twins as `rgba()` using each variable's real stored alpha, not an assumed 25% — the file is the source of truth and alphas can legitimately vary per stop.

#### 14.4.4 Format 3 — SCSS / LESS variables

Same tree, preprocessor syntax. SCSS uses `$`, LESS uses `@`; generate both from one emitter with a sigil parameter rather than writing two.

```scss
$color-primary-600: #4A2BC2; // AA on white
$font-family-primary: "Noto Sans", sans-serif;
$body-m-size: 16px;
```

Also emit a SCSS map, since that is what most SCSS consumers actually want:

```scss
$color-primary: (50: #F2EFFF, 100: #DCD4FF, /* … */ 950: #1A0E3D);
```

#### 14.4.5 Getting the file to the user — the real constraint

This is where a naive implementation fails, so plan for it.

**Blob download** is the good path:

```ts
const blob = new Blob([text], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url; a.download = 'tokens.json';
a.click();
URL.revokeObjectURL(url);
```

This works reliably on the **hosted-UI path** (a real HTTPS browsing context) and in the browser demo. On the **inline path** the frame is a sandboxed null origin, and downloads may be blocked outright depending on the Figma build. **Test it on your target path before committing to it.**

**Always ship the fallback**, and ship it as a first-class option rather than an error state: render the output in a selectable, monospaced, scrollable block with a **Copy** button. Use `navigator.clipboard.writeText` where available and fall back to a hidden `<textarea>` plus `document.execCommand('copy')` — `execCommand` is deprecated but still works in non-secure contexts, which is exactly the case where the modern API is unavailable.

For multi-format export, offer the formats as tabs in one dialog rather than as separate downloads. Most users want to look at one, copy it, and leave.

#### 14.4.6 UI placement

A single **Export** button in the topbar, beside the help button — available from either tab, since export is not colour-specific or type-specific. It opens a dialog with format tabs, a preview pane, and Copy plus Download actions.

Do **not** put it in the apply flow. Export is a read; apply is a write. Mixing them invites the misreading that exporting changes the file.

---

### 14.5 Supporting work — file validation and preflight (build this first)

Not on your list, but §14.2 in particular is unsafe without it, and it fixes a real 2.0 weakness noted in §4.1: the plugin resolves everything by name and **fails silently** when a name does not match. The user sees defaults, clicks Apply, gets a success toast, and nothing changed.

**Implement a preflight in the sandbox** that runs during the `ready` handler and returns a report alongside the state:

```ts
type Preflight = {
  collections: { base: boolean; typeStyles: boolean; radius?: boolean; spacing?: boolean };
  colors:  { palette: string; missingStops: string[]; missingAlpha: string[] }[];
  fonts:   { missing: string[] };
  modes:   { name: string; id: string }[];
  ok: boolean;
};
```

Then in the UI:

- **All good** → no interruption. Do not make healthy files acknowledge a dialog.
- **Partial** → a non-blocking banner naming exactly what is missing and what will therefore be skipped ("Colors/Tertiary/300 not found. The Tertiary palette will not be written.").
- **Base collection missing entirely** → block Apply and explain plainly that this file does not look like a UX4G design system file, with a pointer to duplicating UX4G 3.0.

`wcag.ts` is the natural home for the accessibility half of the report (§7.1), and it already exports an unused `wcagCheck` that fits.

This is roughly a day of work and it prevents the single worst failure mode the plugin has: silently doing nothing while reporting success.

---

## 15. Customisation points — every build-specific value

The complete list of values that are specific to this build rather than inherent to the plugin. Work top to bottom.

Row 1 is the exception that proves the rule: it is listed **because** it is the one identifier that must survive untouched, and it sits at the top so nobody changes it while working through the rest of the table.

### 15.1 Identity and hosting — get these wrong and the build is wrong

| # | What | File | Where | Current value |
|---|---|---|---|---|
| 1 | Plugin manifest id | `manifest.json` | `"id"` | **Leave unchanged** at `1650105486933800714`. Changing it creates a separate plugin and orphans every existing install. See §3.1. |
| 2 | Hosted UI URL (Path B only) | `theme-craft-demo/vite.config.ts` | `HOSTED_UI_URL`, line 14 | `https://akarshanchauhan.github.io/ux4g-themecraft-2.0/` |
| 3 | Allowed domain (Path B only) | `manifest.json` | `networkAccess.allowedDomains[2]` | `https://akarshanchauhan.github.io` |
| 4 | Network reasoning | `manifest.json` | `networkAccess.reasoning` | Must describe **your** actual behaviour. Rewrite entirely on Path A. |
| 5 | Design-system file key | docs only | — | `C3Kecl9nh78LLblDUn28P6` → `<YOUR_DS_FILE_KEY>` |

### 15.2 Branding

| # | What | File | Where | Current |
|---|---|---|---|---|
| 6 | Plugin name | `manifest.json` | `"name"` | `UX4G Theme Craft` |
| 7 | Logo SVG | `src/App.tsx` | inline `<svg>` in `.topbar`, ~lines 338–346 | Two-path UX4G mark, `#6A4EFF` + `#A66ACC` |
| 8 | Product label | `src/App.tsx` | `.brand-product` | `Theme Craft` + `2.0` — bump to `3.0` after §14 |
| 9 | Store assets | `public/` | — | `plugin-icon`, `plugin-cover`, `ux4g-logo` (PNG + SVG each) |
| 10 | Demo background | `src/background.png` | referenced in `styles.css` `body` | Figma-canvas screenshot |

### 15.3 Design-system values

| # | What | File | Notes |
|---|---|---|---|
| 11 | Default seeds | `lib/templates.ts` → `DEFAULTS` | `#6A4EFF` / `#C47D00` / `#A66ACC`. **Must match `DEFAULT_RAMPS[x]['500']`.** |
| 12 | Default ramps | `lib/templates.ts` → `DEFAULT_RAMPS` | Read these out of *your* file — do not invent them |
| 13 | DBIM palettes | `lib/templates.ts` → `DBIM` | 6 palettes × 5 official swatches |
| 14 | Curated palettes | `lib/templates.ts` → `CURATED_CATEGORIES` | 7 categories × 6. Harmony categories must use `gen()`, not literals |
| 15 | Type scale | `lib/fonts.ts` → `SCALE_ROWS` | Must mirror your file's real text styles |
| 16 | Canonical fonts | `lib/fonts.ts` + `App.tsx` | `Noto Sans` / `Noto Sans Display`, plus the synthesised Display entry in `buildFontCatalogue` |
| 17 | Static font catalogue | `lib/fonts.ts` → `UI_FONTS`, `DISPLAY_FONTS` | Browser-demo fallback only. Keep in sync with `index.html`'s Google Fonts URL. |

### 15.4 The variable naming contract

Change these **only** if your file names things differently — and change them everywhere, since 2.0 scatters the literals.

| # | What | File | Current pattern |
|---|---|---|---|
| 18 | Collection names | `plugin/code.ts` → `getCollections` | `Base`, `Type Styles` |
| 19 | Colour pattern | `plugin/code.ts` | `Colors/{Palette}/{Stop}` and `…{Stop}A` |
| 20 | Font family names | `plugin/code.ts` | `Font Family/Primary`, `Font Family/Display` |
| 21 | Weight names | `plugin/code.ts` | `Font Weights/{Regular,Medium,SemiBold,Bold,DisplaySemiBold,DisplayBold}` |
| 22 | Display alias names | `plugin/code.ts` → `DISPLAY_SIZES` | `Display/{L,M,S,XS}/Font Family` |
| 23 | Stop list | `plugin/code.ts` `COLOR_STOPS` **and** `lib/ramp.ts` `STOPS` | Must stay identical in both files |

> Item 23 is a genuine trap. The stop list is declared twice — once in the sandbox and once in the UI — and nothing enforces agreement. Changing one and not the other produces stops that generate but never write. Consider unifying them into a shared module while rebuilding.

### 15.5 Tuning

| # | What | File | Current | Effect |
|---|---|---|---|---|
| 24 | AA target | `lib/ramp.ts` `AA_ON_WHITE` | `4.6` | Buffer above 4.5. Raising it darkens 600 further. |
| 25 | Stop lightness curve | `lib/ramp.ts` `STOP_LIGHTNESS` | 0.975 → 0.140 | The shape of every ramp |
| 26 | Chroma easing | `lib/ramp.ts` | `1 - |l - 0.56| * 0.55` | Lower factor = more saturated extremes |
| 27 | 600 clamp | `lib/ramp.ts` | `[0.30, 0.62]` | Usable button-fill range |
| 28 | Harmony weights | `lib/ramp.ts` `HARMONY_TEMPLATES` | 0.74 – 0.92 | Which schemes Suggest favours |
| 29 | Scoring weights | `lib/ramp.ts` | 0.45 / 0.25 / 0.20 / 0.10 | Hue vs lightness vs chroma vs contrast |
| 30 | Moods | `lib/ramp.ts` `MOOD_SPEC` | 5 moods | The Suggest presets |
| 31 | Window size | `plugin/code.ts` `showUI` | `420 × 680` | Must match `.plugin` in `styles.css` |
| 32 | Apply timeout | `src/App.tsx` | `25000` ms | Raise if you add token groups (§14.2.7) |
| 33 | Tour storage key | `src/App.tsx` `TOUR_SEEN_KEY` | `ux4g_tc_welcome_seen` | Change to re-show the tour to existing users |
| 34 | Tour steps | `src/App.tsx` `TOUR_STEPS` | 10 steps | Each `target` must match a real `data-tour` attribute |

### 15.6 Copy conventions — enforce these

Two rules were applied consistently across all user-facing text, and inconsistency here reads as sloppiness:

- **British spelling: "colour", not "color".** Applies to every visible string — tour, tooltips, toasts, errors, captions, labels. **Exception:** Figma **variable names** use `Colors/...` (American) because that is what the file actually contains. Do not "correct" those or every lookup fails.
- **No em dashes in user-facing text.** Use a period, colon, comma, or the middle dot `·`. Code comments are exempt.

Grep before shipping:

```bash
grep -rn "—" src --include=*.tsx --include=*.ts | grep -v "^\s*//" | grep -v "^\s*\*"
grep -rni "color" src --include=*.tsx | grep -v "Colors/" | grep -v "className" | grep -v "backgroundColor"
```

---

## 16. Publishing to the Figma Community

### 16.1 Review-compliance checklist

The original went through a review-compliance pass. These are the fixes that came out of it — apply them from the start rather than after a rejection.

| # | Requirement | How it is satisfied |
|---|---|---|
| 1 | **Least privilege** | No `permissions` block. An unused `currentuser` permission was removed. |
| 2 | **Accurate `networkAccess.reasoning`** | States that the whole UI is hosted for the secure-context eyedropper, and that no file or personal data is transmitted. An earlier version called it a "small helper page", which understated it. |
| 3 | **Offline notification** | The stub shows a readable message when the host is unreachable, instead of a blank frame. |
| 4 | **No dead menu commands** | The two non-working "Reset … to UX4G defaults" commands were removed along with the dead `figma.command` handling. |
| 5 | **No unexpected writes** | Nothing is written until the user confirms in the review dialog. |
| 6 | **Honest feature naming** | An earlier "Generate with AI" label was renamed "Generate Alternatives", and later "Suggest" — the maths is deterministic OKLCH, not a model call. Do not reintroduce AI framing. |
| 7 | **Name authorisation** | Publishing under a government-associated name like "UX4G" needs authorisation from the owning body. This is the publisher's responsibility, not a technical step. |

**The biggest residual risk, on Path B:** the entire UI loads from a remote, mutable URL. This is permitted, but reviewers examine it closely. The mitigation is the accurate `networkAccess.reasoning` plus a locked-down Pages repo. On Path A this risk does not exist, which is another argument for starting there.

### 16.2 Listing copy

**Tagline** — "Rebrand the UX4G design system to your colours and fonts, accessible by default, applied in one click."

(The original draft used an em dash before "accessible", which contradicts the product's own copy rule. Comma is the fix.)

**Description** — cover four things in plain language, no jargon:

1. **Colours** — pick your brand colours, get smooth accessibility-checked shade sets written straight into variables; templates and accent suggestions included.
2. **Typography** — choose a main font and a display font; weights are mapped automatically and all text styles update at once.
3. **Apply** — one click, with a before → after review. Nothing changes until you confirm.
4. **How to use** — duplicate the UX4G design system file → run the plugin → customise → Apply.

**Release notes** — this is where the version-continuity decision (§3.1) shows up in practice.

- If the plugin has **not yet been published publicly**, the pending release is still its first public one, and "Initial public release" is sufficient and honest regardless of what number Figma assigns it.
- If it **has** been published, each 3.0 capability ships as its own version bump with notes describing what changed. Write them for users, not for the changelog: "Spacing and radius can now be themed" rather than "added applySpacing to code.ts".

Given the scope of §14, resist shipping all four capabilities in one version. Independent releases mean a regression in, say, the spacing writer can be rolled back without also withdrawing token export — which matters a great deal more now that the id is shared with the published listing and every release reaches existing installs.

**Version numbering.** Figma's counter includes private development versions, **cannot be reset**, and appears only in version history rather than prominently on the listing. This build was already at v6, so the next release is v7 or later. That is expected and not worth engineering around — and specifically, it is not a reason to register a new plugin, which would cost every existing install (§3.1).

### 16.3 Binary assets

These binaries cannot be embedded in a markdown file. They already exist in this repo — the specs below are for verification, or for recreating an asset if one is ever lost.

| Asset | Location | Spec |
|---|---|---|
| Plugin icon | `public/plugin-icon.{png,svg}` | **128 × 128**. Shown in the plugin list and search. |
| Cover image | `public/plugin-cover.{png,svg}` | **1920 × 960 (2:1)**. The Community card. |
| Gallery images | not in repo | **1920 × 960** each. Optional, recommended. |
| UX4G logo | `public/ux4g-logo.{png,svg}` and `UX4G Logo.png` | Source mark. The topbar uses an **inlined** copy in `App.tsx`, so these files are for store assets only. |
| Demo background | `src/background.png` | Figma-canvas screenshot behind the floating card in the browser demo. **Build-critical** — `styles.css` imports it. Never visible inside Figma. |

**Art-direction brief** (from the original, for consistency):

- Lead with **"AA by default"** — the accessibility guarantee is the differentiator, not the colour picking.
- Brand colours `#6A4EFF` and `#4A2BC2` plus tints; secondary `#C47D00`; tertiary `#A66ACC`.
- Typeface: **Noto Sans**.
- The signature visual is the **11-stop ramp with the AA badge**. It communicates the whole product in one image.
- Tone: clean, government-trustworthy. No neon, no stock gradients.

If `background.png` is unavailable, either substitute any Figma-canvas screenshot or replace the `body` rule in `styles.css` with a flat `#F5F5F5`. The build fails on the missing import otherwise.

---

## 17. Verification checklist

Run this after §12 and again after each part of §14. **Do not start §14 until every 2.0 item passes.**

### 17.1 Build

- [ ] `npm install` completes without errors
- [ ] `npm run build:plugin` completes
- [ ] `dist/code.js` exists (~9–10 KB)
- [ ] `dist/ui.html` exists — ~275–410 KB on Path A, ~1.4 KB on Path B
- [ ] Path B only: `theme-craft-demo/gh-pages/index.html` exists and is the full app
- [ ] `npx tsc -b` passes (add `"types": ["@figma/plugin-typings"]` first — see §6.3)

### 17.2 Import and open

- [ ] Manifest imports without "Manifest file is invalid"
- [ ] Plugin appears under **Plugins → Development**
- [ ] Window opens at 420 × 680
- [ ] Colours tab renders with the ramp visible
- [ ] Tour auto-runs on first open
- [ ] All ten tour steps find their targets, including across the tab switch
- [ ] The `?` button replays the tour

### 17.3 Reading the file

Run against a **duplicate** of the design system, never the original.

- [ ] The three palettes show the file's real seed colours, not `DEFAULTS`
- [ ] Each ramp matches the file's actual stops exactly (spot-check three stops against the Variables panel)
- [ ] Font pickers list the file's real installed fonts, not the 14-font static catalogue
- [ ] Both font pickers preselect the file's current fonts
- [ ] Unchanged palettes show the `UX4G Default` chip and **no** reset link

### 17.4 Colours

- [ ] Typing a hex regenerates the ramp live
- [ ] Invalid hex shows the error and does not regenerate
- [ ] The picker opens beside the swatch and stays inside the frame
- [ ] Hex, RGB and HSL all cross-sync
- [ ] Cancel discards; Apply commits
- [ ] Path B only: the eyedropper samples a screen pixel — Path A: the button is hidden
- [ ] The `AA` badge marks the lightest stop clearing 4.5:1 on white
- [ ] For a light seed such as `#F6A115`, 600 is darkened and passes AA (this is correct behaviour)
- [ ] A DBIM template's five official swatches appear **exactly** in the generated 11 stops
- [ ] Suggest produces a coordinated pair; all five moods differ
- [ ] The Suggest coachmark fires on a manual Primary change and auto-dismisses
- [ ] Reset restores the exact default ramp and hides the reset link again
- [ ] The plugin's own chrome retints from Primary
- [ ] A pale Primary (e.g. `#FFE08A`) still leaves the chrome readable

### 17.5 Typography

- [ ] Both blocks start collapsed at default, behind "Edit default values"
- [ ] Changing the family re-resolves all weights
- [ ] A family missing SemiBold shows the fallback dot and explanatory tooltip
- [ ] Manual override works; choosing the Auto value clears the override rather than flagging a change
- [ ] Font search filters; the list pages in on scroll
- [ ] The "Display unchanged" note appears when only the UI font changed
- [ ] Type Scale preview renders every family in the selected typeface at correct sizes

### 17.6 Apply

- [ ] The footer count matches the number of actual changes
- [ ] Review shows correct before → after for every changed item and "No change" otherwise
- [ ] Cancel writes nothing
- [ ] Apply writes: verify in the Variables panel that all 11 solid stops changed
- [ ] Alpha twins changed colour but **kept their original opacity** (this is the easiest thing to get wrong)
- [ ] `Font Family/Primary` updated; the four weight strings updated
- [ ] `Font Family/Display` was **created** when the display font differs
- [ ] `Font Family/Display` was **removed** when the two fonts converge again
- [ ] The four `Display/*/Font Family` aliases repointed
- [ ] Text styles follow automatically without being touched
- [ ] Applying to a file with text bound to colour variables succeeds (exercises `withFontLoadRetry`)
- [ ] The overlay clears and a success toast appears
- [ ] Post-apply, the changed palettes now read as unchanged
- [ ] Unchanged palettes were **not** written — nothing regenerated silently

### 17.7 Copy and polish

- [ ] No em dashes in any user-facing string
- [ ] "Colour" spelling throughout the UI; `Colors/` retained in variable lookups
- [ ] Every popover stays inside the frame near every edge
- [ ] Escape closes the picker, popovers, sheets and tour
- [ ] Bottom sheets have a click-to-close backdrop and reach the bottom edge

---

## 18. Gotchas, constraints, and hard-won knowledge

### 18.1 Rules that must not be broken

| # | Rule | Why |
|---|---|---|
| 1 | **Never write to the source design-system file** (`C3Kecl9nh78LLblDUn28P6`, or your `<YOUR_DS_FILE_KEY>`). | It is the source of truth for every downstream file. The workflow is duplicate-then-theme. |
| 2 | **Only change ramp values, never token → stop mappings.** | Semantic tokens alias fixed stops. Changing values rebrands; changing mappings breaks the system. |
| 3 | **`DEFAULTS.x` must equal `DEFAULT_RAMPS.x['500']`.** | Otherwise "at default" is wrong, Reset misbehaves, and the seed and ramp disagree. See §4.5. |
| 4 | **600 must be the AA-on-white stop for all three palettes.** | Brand text and button tokens alias 600. Break this and brand text fails AA system-wide. |
| 5 | **Keep `applyColors`'s inner loop idempotent.** | `withFontLoadRetry` re-runs it. See §8.2. |
| 6 | **Do not reorder `applyTypography`'s six steps.** | Transient alias states depend on the order and the pre-loading. See §8.3. |
| 7 | **Keep `pluginId: '*'` in `bridge.ts`.** | Without it Figma silently drops cross-origin UI → sandbox messages. |
| 8 | **Preserve existing alpha on the `A` twins.** | The 25% alpha stops carry every translucent surface in the file. |
| 9 | **`COLOR_STOPS` and `STOPS` must stay identical.** | Declared in two files, enforced by nothing. See §15.4. |
| 10 | **Confirm before impactful or unusual changes.** | An explicit working preference on the original project. |

### 18.2 Environment

| Problem | Cause | Fix |
|---|---|---|
| `node: command not found` after install | PATH not refreshed | Open a new terminal; restart if needed |
| `EBUSY` during `npm install` or build | OneDrive locking files mid-sync | Move the project outside OneDrive, e.g. `C:\dev\` |
| Cannot write to `dist/` | Directory left read-only | `chmod -R u+w ../dist` |
| Cannot create files at the project root | Root left at mode 0555 | `chmod u+w <root>` → operate → `chmod u-w <root>` |
| "Manifest file is invalid" | `dist/code.js` or `dist/ui.html` missing, or wrong manifest selected | Rebuild, verify both exist, select the **root** manifest |
| Plugin window blank | UI build broken | Check `build:plugin` output for red lines |
| Plugin absent from menu after import | Cached menu | Close and reopen the Figma file |

### 18.3 Behaviour that looks like a bug but is not

| Symptom | Explanation |
|---|---|
| A light Primary produces a much darker 600 | Minimal darkening to reach AA. Intentional. See §7.2.1. |
| Apply appears to succeed but nothing changed | Variable names do not match the contract. This is the silent-failure mode §14.5 fixes. |
| The eyedropper button does nothing | Path A — `window.EyeDropper` is undefined in a null-origin frame. Hide the button. See §9.4. |
| Secondary has no semantic preview | Correct. Secondary has no semantic mapping in UX4G; the preview says so explicitly. |
| Choosing a weight matching Auto is not flagged as a change | Correct. It clears the override rather than setting one. |
| Display font settings are not written | Correct when the display font matches the UI font. The inline note explains it. |
| The plugin needs internet | Path B only, by design. The stub shows an offline message. |
| The preview shows Noto Sans where Noto Sans Display was chosen | The optical-size styles are not installed in that file. |

### 18.4 Known imperfections in the 2.0 code

Reproduced verbatim, so they are in your copy too. Fixing them is optional and safe.

| # | Issue | Where | Suggested fix |
|---|---|---|---|
| 1 | Dead `ApplySummary` | `components/ColorsTab.tsx` bottom | Delete — superseded by `components/ApplySummary.tsx` |
| 2 | Dead `ApplyTypoSummary` | `components/TypographyTab.tsx` bottom | Delete |
| 3 | Unused `wcagCheck` | `lib/wcag.ts` | Keep — natural home for §14.5 |
| 4 | Unused `autoMapWeight`, `WEIGHT_TOKENS` | `lib/fonts.ts` | Delete |
| 5 | Stale comments on `--secondary-rgb` / `--tertiary-rgb` | `styles.css` `:root` | Update to `#C47D00` / `#A66ACC` |
| 6 | `tsconfig` omits `@figma/plugin-typings` | `tsconfig.json` | Add `"types": ["@figma/plugin-typings"]` |
| 7 | Stop list duplicated | `plugin/code.ts` + `lib/ramp.ts` | Extract to a shared module |
| 8 | Variable name literals scattered | `plugin/code.ts` | Extract a single `TOKEN_CONTRACT` constant |
| 9 | `build:plugin` does not type-check | `package.json` | Prepend `tsc -b &&` if you want it enforced |
| 10 | `theme-craft-demo/` is a misleading directory name | — | Rename to `app/`; only `__dirname` in `vite.config.ts` depends on it |
| 11 | Dead side-preview panel | `App.tsx` + both tabs | Verified: `onOpenSidePreview` is passed to both tabs and destructured in `TypographyTab`, but **never invoked anywhere**. `sidePreview` is therefore permanently `null` and the entire `.side-preview` panel in `App.tsx` (plus its CSS block) is unreachable. The previews are still reachable through the bottom sheets. Delete the panel, or wire up a trigger. |
| 12 | Dead template-modal trigger | `App.tsx` + `ColorsTab.tsx` | Verified: `setTemplateModalOpen(true)` is never called, so the `templateModalOpen` prop and the effect watching it in `ColorsTab` never fire. The template browser is still reachable via the two template buttons. Remove the prop pair. |
| 13 | `README.md` reports `code.js` as ~800 bytes | `README.md` | It is ~9.5 KB. Stale from before the real write logic landed. |

### 18.5 Provenance of this document

Reconstructed by reading the complete 2.0 codebase — `manifest.json`, all five config files, all five `lib/` modules, `plugin/code.ts`, all ten components, `App.tsx`, `main.tsx`, and all 2,063 lines of `styles.css` — cross-referenced against the project's four existing documents (`README.md`, `HANDOFF.md`, `PROJECT_HANDOVER.md`, `CONVERSATION_CONTEXT.md`) and `UX4G_Plugin_Specification_v1.1.md`.

Where those documents disagreed, the **code was treated as authoritative**. `HANDOFF.md` in particular predates most of the current work and describes several features that no longer exist in the form it describes — its "Generate Alternatives with 5 intents" section, for example, describes a UI that was replaced by the mood-based Suggest panel, and its capability matrix still lists the Figma writes as a stub when they are fully implemented. It has been superseded, not reproduced.

Every code block marked VERBATIM was inserted mechanically from the source files rather than retyped, so it is byte-identical to the working build.

Section 14 is the only part of this document describing untested work.

---

*End of blueprint.*
