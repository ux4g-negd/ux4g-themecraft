# UX4G Theme Craft 2.0 — UAT report

**Date:** 18 Dec 2026
**Build tested:** `main`, with `dist/` rebuilt from `plugin-src/`. A fresh rebuild is byte-identical to the committed `dist/`.
**Files tested:**
- **Old file:** "Themecraft-testing-v1", older structure (Base fonts, 3 Type Styles modes)
- **New file:** "themecraft-testing-v-3 (Ram)", multilingual structure (Language collection, 12 languages)

## How it was tested

| Part | Method |
|---|---|
| **Figma side** (`code.js`: reading the file, applying colours and typography, pick from selection, link check) | The plugin's real built code was run inside both Figma files with the Figma API. Only the plugin window was simulated. Before every write test the touched variables, labels and links were saved; afterwards they were checked and **put back**. Both files are back to how they were. Their version history shows the test edits. |
| **Plugin window** (`ui.html`) | Run in a browser against a stand-in for the Figma side. Every message the window sends was checked, not just the screen. |
| **Packaging** | Manifest validated, rebuild compared byte for byte, outside addresses checked against `networkAccess`. |

**Not covered:**
- The plugin running end to end inside the Figma desktop app (Figma's own window frame, notifications, and the plugin's saved data, which the test runtime doesn't support).
- A file that uses UX4G only as a linked library.
- The 120-second "taking too long" message, which was only read in the code.

---

## Results summary

| Area | Cases | Pass | Fail |
|---|---|---|---|
| Packaging (manifest, build, network) | 4 | 4 | 0 |
| Reading the file, old structure | 6 | 6 | 0 |
| Reading the file, new structure | 6 | 6 | 0 |
| Colours apply, old file | 9 | 9 | 0 |
| Colours apply, new file | 8 | 8 | 0 |
| Typography apply, old file | 7 | 7 | 0 |
| Typography apply, new file | 6 | 5 | 1 |
| Pick from selection, in Figma | 11 | 11 | 0 |
| Link check (`open-url`) | 5 | 5 | 0 |
| Plugin window (tour, colours, typography, review, layout) | 47 | 33 | 14 |

**Verdict:** the Figma side is sound. Every apply wrote the expected values, never touched anything it shouldn't, and running it a second time changed nothing.
**5 major issues** need fixing before public release (M1 to M5). M4 needs one check in the real Figma app first.

---

## Major issues (fix before release)

### M1. A combined apply that partly fails reports "Changes applied"
- **Where:** `plugin-src/src/App.tsx:222`
- **Steps:** change a colour **and** a font, then Apply, where typography fails. For example, the new check refuses a weight the font lacks, or a file font isn't installed. Typography fails in about 0.1 s, while colours take about 10 s.
- **What happens:**
  - `apply-error` clears **everything** still pending (`pendingApply.current = {}`).
  - When colours then finish, nothing is pending, so the user sees **"Changes applied to file"**. The error message is replaced.
  - The colour change, although written, stays counted in the footer.
- **Fix:**
  - On `apply-error`, remove only that part (`delete pend[m.kind]`) and remember the message.
  - Once nothing is pending, show the error if there was one, otherwise the success message.
  - Keep the "update saved values" logic per part.

### M2. Old structure: a file font that isn't installed is silently replaced with Noto Sans
- **Where:** `plugin-src/src/App.tsx:255-258` (`if (ui < 0) ui = canonUiIdx;`, and the same for display)
- **Steps:**
  - An older file whose `Font Family/Primary` is a font this user doesn't have installed, e.g. Montserrat.
  - Or a font the list drops because it has no "Regular" style.
  - Change only a Display weight, then Apply.
- **What happens:**
  - The card shows "Noto Sans (UX4G Default)" and the review says "Default font: No change".
  - But the apply sends `ui.family: "Noto Sans"`, overwriting Montserrat for the whole file.
- **Fix:**
  - Select a placeholder entry for the file's own font, labelled "not installed".
  - Or send the file's own family and weights untouched while the user hasn't changed that font.
  - Show the same "not installed" warning the language cards already have.

### M3. "Noto Sans Display" appears twice in the Display font list
- **Where:** `plugin-src/src/lib/fonts.ts:131`, which adds a built-in "Noto Sans Display" entry (family Noto Sans with its "Display …" styles).
- **Why there are two:** machines that also have the separate *Noto Sans Display* family installed get a second, real entry with the same name. You saw this in Figma earlier.
- **What happens:**
  - Picking the second entry writes family `"Noto Sans Display"` with `SemiBold`/`Bold`.
  - The review still says "Noto Sans Display · font unchanged", with no weight lines.
- **Fix:**
  - Drop the real family from the list when the built-in entry exists, or label them apart, e.g. "Noto Sans Display (separate font)".
  - Make the review compare the **family actually written** (`figmaFamily`), not the label.

### M4. Colour Styles page labels were out of date in both files before testing
- **Evidence:**
  - Both files already had `Colors/…/Source` variables, which only Theme Craft creates.
  - Yet 65 of 216 swatch labels showed the original UX4G purple instead of the variable's colour.
  - No card had an OKLCH line, and the Tertiary 900A swatch was still unlinked.
- **In this test the label update worked fully** on both files:
  - 216 labels rewritten and OKLCH lines added.
  - 900A linked.
  - 0 out-of-date labels.
  - A second run changed nothing.
- **So either:**
  - those colours were applied with an earlier build, or
  - the label step fails inside the real Figma app. Its errors are swallowed (`console.warn`, plus a silent per-card `catch` in `syncColorPage`).
- **Fix:**
  - **Check once in the Figma desktop app:** apply a colour, then look at the Color Styles page.
  - Whatever the result, have `apply-done` report how many labels were updated, and show "Colours applied, labels not updated" when that step fails, instead of hiding it.

### M5. Files without UX4G variables, and the "How to update" steps
- **No warning when the file has no UX4G variables:**
  - The Typography tab still shows editable cards and Review stays enabled.
  - The user only finds out at apply time.
  - **Fix:** have the sandbox include `noStructureMessage()` in the `state` it sends; show it as a banner and disable Apply.
  - The same message says "No UX4G **typography** variables" even when *colours* fail, so it needs neutral wording.
- **The "How to update" steps don't work** (`TypographyTab.tsx:252-260`):
  - They tell the user to swap the library in *this* file and "re-open Theme Craft — the Language options will appear".
  - An older file owns its own variables, so swapping a library doesn't upgrade them.
  - **Fix:** tell users to duplicate the current UX4G Design System, apply Theme Craft there, publish it, then swap libraries in their product files.
  - Remove the em dash (the house style says no em dashes in user-facing text).

---

## Medium

### N1. New structure: no check that a weight exists in its font (confirmed in the new file)
- **Test:** Odia display "Strong" was set to `Display Bold` on Anek Odia.
- **Result:** Figma accepted it, and a Display/L/Strong text in Odia rendered as **Anek Odia Bold**, a silent substitute.
- **Comparison:** the older-structure path refuses this with "… has no Display Bold. Pick weights that font has."
- **Why it matters:** the window normally only offers real styles, but a hand-edited or stale value would get through.
- **Fix:** run the same check (`fontIndex()`) on every entry in the multilingual path before writing.

### N2. Review leaves out fallback weight changes when the font changes
- **Example:** switching Roboto or Lobster changes SemiBold → Bold or Regular, but the review lists only the font.
- **Where:** `TypographyTab.tsx:172` and `weightEditsOf` in `LanguageTypography.tsx`.
- **Fix:** list tiers that fall back ("SemiBold: falls back to Bold").

### N3. Typography applies are slow on the full design system, and the window gives no progress
- **Measured in these files:**

| Change | Time |
|---|---|
| Older file, 2 changed variables | 21 s |
| Older file, 5 changed variables | 22 s |
| New file, 4 changed variables across 2 languages | 11.5 s |
| Colours | about 10 s, mostly relabelling 216 swatches |

- **Risk:** changing many languages at once may run past the window's 120 s "Figma is taking too long" message while Figma is still working.
- **Fix:** send `apply-progress` messages from the sandbox, show "Applying 3 of 12…", and reset the timer on each one.

---

## Minor

| # | Issue | Where | Fix |
|---|---|---|---|
| m1 | Esc doesn't close the info, review, templates or type-scale dialogs | `ColorInfo.tsx`, `ApplySummary.tsx`, `TypographyTab.tsx:337` | Add the Esc handler the tour and colour picker already use |
| m2 | Language card "Default font / Display font" tabs can't be reached with the keyboard | `LanguageTypography.tsx:508` | Use `<button role="tab" aria-selected>` |
| m3 | Type scale preview is fixed text: ignores weight changes and language cards | `lib/fonts.ts:171`, `Previews.tsx:119` | Feed it the current fonts and weights, plus each language's font and sample text |
| m4 | Scripts are matched by exact language name: "Urdu" is offered only Noto Sans, "Hindi (India)" loses its filter | `LanguageTypography.tsx:74`, `code.ts:45` | Match on the start of the name; add an Arabic-script group (Urdu, Kashmiri, Sindhi) |
| m5 | Typing a 3-digit hex (`#C4D`) is rejected, though pasting it works; invalid text stays after leaving the field | `ColorsTab.tsx:343` | Expand 3-digit values; put the current value back on blur |
| m6 | The picker's opacity %, and the 80% from a picked layer, are not applied | `ColorPicker.tsx` | Hide opacity, or say colours are applied fully opaque |
| m7 | Notification says "Applied — 69 colour variables written" even when nothing changed; also has an em dash | `code.ts`, `apply-colors` case | Count real writes; e.g. "Colours applied: 46 variables updated" |
| m8 | Tour step 7 (new structure) highlights the whole panel and the card covers it | tour steps in `App.tsx` | Point it at the Script toggle |
| m9 | "Reset to recommended" doesn't ask for confirmation (the old structure's reset does) | `LanguageTypography.tsx` | Use the same confirmation pop-up |
| m10 | Dead code: Components preview sheet and side preview can't be opened | `ColorsTab.tsx:265`, `App.tsx:585` | Remove |

---

## What passed (evidence)

### Figma side, old file (older structure)
- **Read:**
  - Structure detected as `legacy`.
  - Fonts, weights, picked colours and all three 11-shade ramps read correctly.
  - 1,938 font families listed.
- **Colours:**
  - All 33 shades written exactly as sent.
  - All 33 transparent ("A") versions took the new colour and kept their opacity.
  - Source colours written.
  - The picked colour reads back after apply, not the 500 shade.
- **Colour labels:** 216/216 swatch labels updated, OKLCH lines added, Tertiary 900A linked. A second run changed nothing (0 label edits).
- **Typography:**
  - Default Inter + Display Noto Sans: Display text rendered *Noto Sans Display SemiBold/Bold* in Desktop, Tablet and Mobile. Headings and body rendered Inter in all three.
  - Inter's `"Semi Bold"` style name was written correctly.
  - Same font for both: no new variable created; Display links kept in all modes.
  - Missing weight (Abhaya Libre has no Medium/SemiBold here): refused with a clear message, nothing written.
  - The earlier hosted build's message format is still accepted.
  - A second run wrote nothing (0 changes).

### Figma side, new file (multilingual)
- **Read:** 12 languages with their fonts and weights. Base font variables correctly treated as links to Language (never written).
- **Colours:**
  - Only the changed palettes were written; Secondary was untouched.
  - The missing Tertiary Source was created.
  - Labels 216/216.
- **Typography:**
  - English weights and Hindi → Noto Sans Devanagari: exactly 4 changes.
  - Hindi body and display text rendered Noto Sans Devanagari; Marathi untouched.
  - A second run wrote nothing.
  - An unknown language was refused with "No language selected to apply."

### Pick from selection, in Figma
| Case | Result |
|---|---|
| Solid fill | #512EB7 ✓ |
| Fill at 80% | #FF0000 at 80% ✓ |
| Fill linked to a variable | the variable's live value (#5279D7) ✓ |
| Hidden top fill | skipped ✓ |
| Stroke only | #FF8000 ✓ |
| Text with two colours | first colour ✓ |
| Frame with no fill | its first filled child ✓ |
| Gradient, nothing selected, hidden-only children | clear error messages ✓ |

### Link check
Only `https://(www.)ux4g.gov.in/…` addresses open. `evil.example.com`, `javascript:` and `ux4g.gov.in.evil.com` are blocked.

### Packaging
- `manifest.json` is valid.
- The `teamlibrary` permission is present.
- The window only contacts the two allowed font addresses.
- No localhost addresses.
- The rebuild is identical to the committed files.

### Plugin window
Passes:
- the tour;
- colour editing, paste and the picker tabs;
- shade order and AA contrast badges;
- templates and suggestions;
- the review (lists only changes);
- correct apply messages for both structures (exact style names, only changed languages);
- error handling for a single failed apply;
- no overflow at 420×686;
- no console errors.
