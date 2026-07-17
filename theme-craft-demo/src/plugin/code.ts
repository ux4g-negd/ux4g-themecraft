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
