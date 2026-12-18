"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // src/lib/oklch.ts
  var srgbToLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  function hexToOklch(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.hypot(A, B);
    const H = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
    return { L, C, H: C < 1e-6 ? 0 : H };
  }
  function formatOklch(hex, alpha = 1) {
    const { L, C, H } = hexToOklch(hex);
    const opacity = alpha < 1 ? ` / ${Math.round(alpha * 100)}%` : "";
    return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)}${opacity})`;
  }

  // src/plugin/code.ts
  figma.showUI(__html__, { width: 420, height: 686, themeColors: true });
  var COLOR_STOPS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
  var L_FAM_PRIMARY = "Font/Family/Primary";
  var L_FAM_DISPLAY = "Font/Family/Display";
  var L_FAM_LEGACY = "Font/Family";
  var L_W = {
    Regular: "Font/Weight/Regular",
    Medium: "Font/Weight/Medium",
    SemiBold: "Font/Weight/SemiBold",
    Bold: "Font/Weight/Bold"
  };
  var L_W_DISP_DEF = "Font/Weight/Display Default";
  var L_W_DISP_STRONG = "Font/Weight/Display Strong";
  var B_FAM_PRIMARY = "Font Family/Primary";
  var B_FAM_DISPLAY = "Font Family/Display";
  var B_W = {
    Regular: "Font Weights/Regular",
    Medium: "Font Weights/Medium",
    SemiBold: "Font Weights/SemiBold",
    Bold: "Font Weights/Bold"
  };
  var B_W_DISP_SEMI = "Font Weights/DisplaySemiBold";
  var B_W_DISP_BOLD = "Font Weights/DisplayBold";
  var T_DISPLAY_FAMILY = ["L", "M", "S", "XS"].map((sz) => "Display/" + sz + "/Font Family");
  var LATIN_LANGUAGES = ["English"];
  var RECOMMENDED = { primary: ["Noto Sans"], display: ["Noto Sans"] };
  function scriptOf(languageName) {
    return LATIN_LANGUAGES.indexOf(languageName) !== -1 ? "latin" : "indic";
  }
  function hexToRgb01(hex) {
    const h = hex.replace("#", "");
    return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
  }
  function chan(n) {
    return Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
  }
  function rgbToHex(c) {
    return ("#" + chan(c.r) + chan(c.g) + chan(c.b)).toUpperCase();
  }
  async function getVarsByName(collectionId) {
    const all = await figma.variables.getLocalVariablesAsync();
    const m = /* @__PURE__ */ new Map();
    for (const v of all) {
      if (collectionId && v.variableCollectionId !== collectionId) continue;
      m.set(v.name, v);
    }
    return m;
  }
  async function tryLoad(family, style) {
    try {
      await figma.loadFontAsync({ family, style });
    } catch (e) {
    }
  }
  async function withFontLoadRetry(op, max = 200) {
    for (let i = 0; i < max; i++) {
      try {
        await op();
        return;
      } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        const m = /family:\s*"([^"]+)",\s*style:\s*"([^"]+)"/.exec(msg);
        if (!m) throw e;
        try {
          await figma.loadFontAsync({ family: m[1], style: m[2] });
        } catch (le) {
          throw new Error('The font "' + m[1] + " " + m[2] + '" is not available in this file, so text using it cannot be re-rendered. Install that font, or change the language that uses it.');
        }
      }
    }
    throw new Error("Too many fonts needed to apply changes. Run it once more to continue.");
  }
  function readSeeds(base) {
    try {
      return JSON.parse((base == null ? void 0 : base.getPluginData("colorSeeds")) || "{}");
    } catch (e) {
      return {};
    }
  }
  async function detectStructure() {
    const cols = await figma.variables.getLocalVariableCollectionsAsync();
    const base = cols.filter((c) => c.name === "Base")[0] || null;
    const lang = cols.filter((c) => c.name === "Language")[0] || null;
    const byName = await getVarsByName();
    const langHasFonts = !!lang && (byName.has(L_FAM_PRIMARY) || byName.has(L_FAM_LEGACY));
    const baseHasFonts = !!base && byName.has(B_FAM_PRIMARY);
    let structure = "none";
    if (langHasFonts) structure = "multilingual";
    else if (baseHasFonts) structure = "legacy";
    return { cols, base, lang, byName, structure, langHasFonts, baseHasFonts };
  }
  async function noStructureMessage() {
    try {
      const libs = await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync();
      const hit = libs.filter((c) => c.name === "Base" || c.name === "Language" || c.name === "Type Styles")[0];
      if (hit) {
        return 'This file uses "' + hit.libraryName + '" as a linked library, so its variables are read only here. Open Theme Craft in your own duplicate of the design system file, apply there, then publish it and swap the library in this file.';
      }
    } catch (e) {
    }
    return "This file has no UX4G variables to theme. Open Theme Craft in your own duplicate of the UX4G Design System (the file that owns the variables), apply there, then publish it as a library.";
  }
  var FONT_INDEX = null;
  async function fontIndex() {
    if (FONT_INDEX) return FONT_INDEX;
    const all = await figma.listAvailableFontsAsync();
    const m = /* @__PURE__ */ new Map();
    for (const f of all) {
      let s = m.get(f.fontName.family);
      if (!s) {
        s = /* @__PURE__ */ new Set();
        m.set(f.fontName.family, s);
      }
      s.add(f.fontName.style);
    }
    FONT_INDEX = m;
    return m;
  }
  async function resolveCandidates(candidates) {
    const idx = await fontIndex();
    for (const c of candidates) if (idx.has(c)) return { resolved: c, missing: [] };
    return { resolved: null, missing: candidates };
  }
  async function weightCoverage(family) {
    if (!family) return null;
    const idx = await fontIndex();
    const styles = idx.get(family);
    if (!styles) return null;
    const has = (names) => names.filter((n) => styles.has(n))[0] || null;
    return {
      Regular: has(["Regular", "Book"]),
      Medium: has(["Medium"]),
      SemiBold: has(["SemiBold", "Semi Bold", "Demi Bold", "DemiBold"]),
      Bold: has(["Bold"])
    };
  }
  async function readState() {
    const { base, lang, byName, structure } = await detectStructure();
    const bmode = base ? base.defaultModeId : null;
    const colorHex = (name) => {
      const v = byName.get(name);
      if (!v || !bmode) return null;
      const val = v.valuesByMode[bmode];
      return val && typeof val.r === "number" ? rgbToHex(val) : null;
    };
    const colorRamp = (pal) => {
      const ramp = {};
      for (const s of COLOR_STOPS) {
        const hex = colorHex("Colors/" + pal + "/" + s);
        if (!hex) return null;
        ramp[s] = hex;
      }
      return ramp;
    };
    const seeds = readSeeds(base);
    const pickedHex = (pal) => {
      const file500 = colorHex(`Colors/${pal}/500`);
      const seed = seeds[pal];
      return seed && seed.stop500 === file500 ? seed.hex : file500;
    };
    const out = {
      structure,
      hasBase: !!base,
      hasLanguage: !!lang,
      // Why nothing can be themed here, shown up front instead of failing at apply time.
      blockedMessage: structure === "none" ? await noStructureMessage() : null,
      colors: {
        primary: pickedHex("Primary"),
        secondary: pickedHex("Secondary"),
        tertiary: pickedHex("Tertiary")
      },
      ramps: { primary: colorRamp("Primary"), secondary: colorRamp("Secondary"), tertiary: colorRamp("Tertiary") },
      languages: [],
      legacy: null
    };
    if (structure === "multilingual" && lang) {
      const famP = byName.get(L_FAM_PRIMARY) || byName.get(L_FAM_LEGACY) || null;
      const famD = byName.get(L_FAM_DISPLAY) || null;
      const str = (v, modeId) => {
        if (!v) return null;
        const val = v.valuesByMode[modeId];
        return typeof val === "string" ? val : null;
      };
      for (const m of lang.modes) {
        const primary = str(famP, m.modeId);
        const display = str(famD, m.modeId);
        const recP = await resolveCandidates(RECOMMENDED.primary);
        const recD = await resolveCandidates(RECOMMENDED.display);
        out.languages.push({
          id: m.modeId,
          name: m.name,
          script: scriptOf(m.name),
          isDefault: m.modeId === lang.defaultModeId,
          primary,
          display,
          hasDisplayVariable: !!famD,
          weights: {
            Regular: str(byName.get(L_W.Regular), m.modeId),
            Medium: str(byName.get(L_W.Medium), m.modeId),
            SemiBold: str(byName.get(L_W.SemiBold), m.modeId),
            Bold: str(byName.get(L_W.Bold), m.modeId),
            DisplaySemiBold: str(byName.get(L_W_DISP_DEF), m.modeId),
            DisplayBold: str(byName.get(L_W_DISP_STRONG), m.modeId)
          },
          recommended: {
            primary: recP.resolved,
            display: recD.resolved,
            primaryMissing: recP.missing,
            displayMissing: recD.missing
          },
          coverage: { primary: await weightCoverage(primary), display: await weightCoverage(display) }
        });
      }
    } else if (structure === "legacy" && base) {
      const bm = base.defaultModeId;
      const str = (n) => {
        const v = byName.get(n);
        if (!v) return null;
        const val = v.valuesByMode[bm];
        return typeof val === "string" ? val : null;
      };
      const uiFamily = str(B_FAM_PRIMARY);
      const displayFamily = str(B_FAM_DISPLAY);
      const recP = await resolveCandidates(RECOMMENDED.primary);
      const recD = await resolveCandidates(["Noto Sans Display", "Noto Sans"]);
      out.legacy = {
        uiFamily,
        displayFamily,
        weights: {
          Regular: str(B_W.Regular),
          Medium: str(B_W.Medium),
          SemiBold: str(B_W.SemiBold),
          Bold: str(B_W.Bold),
          DisplaySemiBold: str(B_W_DISP_SEMI),
          DisplayBold: str(B_W_DISP_BOLD)
        },
        recommended: {
          primary: recP.resolved,
          display: recD.resolved,
          primaryMissing: recP.missing,
          displayMissing: recD.missing
        },
        coverage: { primary: await weightCoverage(uiFamily), display: await weightCoverage(displayFamily) }
      };
    }
    const defLang = (out.languages || []).filter((l) => l.isDefault)[0] || (out.languages || [])[0] || null;
    out.fonts = {
      uiFamily: out.legacy ? out.legacy.uiFamily : defLang ? defLang.primary : null,
      displayFamily: out.legacy ? out.legacy.displayFamily : defLang ? defLang.display : null
    };
    return out;
  }
  async function applyColors(palettes, picked) {
    const { base, byName } = await detectStructure();
    if (!base) throw new Error(await noStructureMessage());
    const mode = base.defaultModeId;
    const write = (v, hex, a) => {
      var _a;
      const now = v.valuesByMode[mode];
      if (now && typeof now.r === "number" && rgbToHex(now) === hex.toUpperCase() && ((_a = now.a) != null ? _a : 1) === a) return 0;
      v.setValueForMode(mode, __spreadProps(__spreadValues({}, hexToRgb01(hex)), { a }));
      return 1;
    };
    for (const pal of Object.keys(palettes)) {
      const name = "Colors/" + pal + "/Source";
      if (picked[pal] && !byName.has(name)) {
        const v = figma.variables.createVariable(name, base, "COLOR");
        v.description = "The colour picked in Theme Craft; the " + pal + " ramp is generated from it";
        byName.set(name, v);
      }
    }
    let count = 0;
    await withFontLoadRetry(() => {
      count = 0;
      for (const pal of Object.keys(palettes)) {
        const source = picked[pal] && byName.get("Colors/" + pal + "/Source");
        if (source) count += write(source, picked[pal], 1);
        const ramp = palettes[pal];
        for (const s of COLOR_STOPS) {
          const hex = ramp[s];
          if (!hex) continue;
          const solid = byName.get("Colors/" + pal + "/" + s);
          if (solid) count += write(solid, hex, 1);
          const alpha = byName.get("Colors/" + pal + "/" + s + "A");
          if (alpha) {
            const prev = alpha.valuesByMode[mode];
            const a = prev && typeof prev.a === "number" ? prev.a : 1;
            count += write(alpha, hex, a);
          }
        }
      }
    });
    const seeds = readSeeds(base);
    for (const pal of Object.keys(palettes)) {
      if (picked[pal]) seeds[pal] = { hex: picked[pal], stop500: palettes[pal]["500"] };
    }
    base.setPluginData("colorSeeds", JSON.stringify(seeds));
    let labels;
    try {
      labels = await syncColorPage(base, byName);
    } catch (e) {
      labels = { updated: 0, failed: 0, error: e.message || String(e) };
    }
    return { count, labels };
  }
  async function syncColorPage(base, byName) {
    var _a;
    const page = figma.root.children.filter((p) => /colou?r styles/i.test(p.name))[0];
    if (!page) return { updated: 0, failed: 0, error: null };
    await page.loadAsync();
    const byId = /* @__PURE__ */ new Map();
    byName.forEach((v) => {
      if (v.variableCollectionId === base.id && v.resolvedType === "COLOR") byId.set(v.id, v);
    });
    const small = (await figma.getLocalTextStylesAsync()).filter((s) => s.name === "Label/S/Default")[0];
    const swatchOf = (card) => card.children.filter((n) => n.name === "Swatch")[0];
    const paintOf = (card) => {
      var _a2, _b;
      const fills = (_a2 = swatchOf(card)) == null ? void 0 : _a2.fills;
      return Array.isArray(fills) && ((_b = fills[0]) == null ? void 0 : _b.type) === "SOLID" ? fills[0] : void 0;
    };
    const varOf = (card) => {
      var _a2, _b, _c;
      return byId.get(((_c = (_b = (_a2 = paintOf(card)) == null ? void 0 : _a2.boundVariables) == null ? void 0 : _b.color) == null ? void 0 : _c.id) || "");
    };
    const cards = page.findAllWithCriteria({ types: ["FRAME"] }).filter((n) => n.name === "_Swatch base").map((card) => {
      const texts = card.findAllWithCriteria({ types: ["TEXT"] });
      const text = (name) => texts.filter((t) => t.name === name)[0];
      return { card, text, hexText: text("Hex"), oklch: text("OKLCH") || texts.filter((t) => /^\s*oklch/i.test(t.characters))[0] };
    });
    let updated = 0, failed = 0;
    let firstError = null;
    for (let i = 0; i < cards.length; i++) {
      if (i && i % 24 === 0) await new Promise((r) => setTimeout(r, 0));
      const { card, text, hexText, oklch } = cards[i];
      if (!hexText) continue;
      let v = varOf(card);
      if (!v) {
        const beside = card.parent.children.filter((n) => n.type === "FRAME" && varOf(n))[0];
        const paint = beside && paintOf(beside);
        const target = beside && byName.get(varOf(beside).name.replace(/[^/]+$/, ((_a = text("Number")) == null ? void 0 : _a.characters) || ""));
        if (!paint || !target) continue;
        swatchOf(card).fills = [figma.variables.setBoundVariableForPaint(paint, "color", target)];
        v = target;
      }
      const value = v.valuesByMode[base.defaultModeId];
      if (!value || typeof value.r !== "number") continue;
      const alpha = typeof value.a === "number" ? value.a : 1;
      const hex = rgbToHex(value);
      const hexLabel = hex + (alpha < 1 ? " " + Math.round(alpha * 100) + "%" : "");
      const oklchLabel = formatOklch(hex, alpha);
      let added;
      try {
        let changed = false;
        if (hexText.characters !== hexLabel) {
          await withFontLoadRetry(() => {
            hexText.characters = hexLabel;
          });
          changed = true;
        }
        let line = oklch;
        if (!line) {
          const copy = added = line = hexText.clone();
          copy.name = "OKLCH";
          const box = hexText.parent;
          await withFontLoadRetry(async () => {
            box.insertChild(box.children.indexOf(hexText) + 1, copy);
            if (small) await copy.setTextStyleIdAsync(small.id);
            else copy.fontSize = 11;
          });
        }
        if (line.characters !== oklchLabel) {
          const target = line;
          await withFontLoadRetry(() => {
            target.characters = oklchLabel;
          });
          changed = true;
        }
        if (changed) updated++;
      } catch (e) {
        if (added && added.characters !== oklchLabel) added.remove();
        failed++;
        if (!firstError) firstError = e.message || String(e);
      }
    }
    return { updated, failed, error: firstError };
  }
  async function writeChanged(v, modeId, value) {
    if (!v || v.valuesByMode[modeId] === value) return 0;
    await withFontLoadRetry(() => v.setValueForMode(modeId, value));
    return 1;
  }
  async function preloadFonts(combos) {
    for (const st of await figma.getLocalTextStylesAsync()) combos.add(st.fontName.family + "||" + st.fontName.style);
    await Promise.all(Array.from(combos, (key) => {
      const q = key.split("||");
      return tryLoad(q[0], q[1]);
    }));
  }
  async function applyTypography(raw) {
    const p = !raw.entries && !raw.legacy && raw.ui ? { legacy: { ui: raw.ui, display: raw.display } } : raw;
    const { cols, base, lang, byName, structure } = await detectStructure();
    if (structure === "none") throw new Error(await noStructureMessage());
    const combos = /* @__PURE__ */ new Set();
    const add = (fam, styles) => {
      for (const s of styles) if (fam && s) combos.add(fam + "||" + s);
    };
    if (structure === "multilingual" && lang) {
      const entries = (p.entries || []).filter((e) => lang.modes.some((m) => m.modeId === e.modeId));
      if (!entries.length) throw new Error("No language selected to apply.");
      const famP = byName.get(L_FAM_PRIMARY) || byName.get(L_FAM_LEGACY);
      if (!famP) throw new Error("Language / " + L_FAM_PRIMARY + " not found in this file.");
      const famD = byName.get(L_FAM_DISPLAY) || null;
      for (const e of entries) {
        add(e.primary.family, ["Regular", "Medium", "SemiBold", "Bold"]);
        add(e.primary.family, Object.keys(e.primary.weights).map((k) => e.primary.weights[k]));
        add(e.display.family, ["Regular", "SemiBold", "Bold"]);
        add(e.display.family, Object.keys(e.display.weights).map((k) => e.display.weights[k]));
        const prevP = famP.valuesByMode[e.modeId];
        if (typeof prevP === "string") add(prevP, ["Regular", "Medium", "SemiBold", "Bold"]);
        const prevD = famD ? famD.valuesByMode[e.modeId] : null;
        if (typeof prevD === "string") add(prevD, ["Regular", "SemiBold", "Bold"]);
      }
      await preloadFonts(combos);
      const idx2 = await fontIndex();
      const strAt = (v, mode) => {
        const x = v ? v.valuesByMode[mode] : void 0;
        return typeof x === "string" ? x : null;
      };
      const bad2 = [];
      for (const e of entries) {
        const langName = (lang.modes.filter((m) => m.modeId === e.modeId)[0] || { name: "" }).name;
        const curP = strAt(famP, e.modeId);
        const curD = famD ? strAt(famD, e.modeId) : curP;
        const newP = e.primary.family;
        const newD = famD ? e.display.family : newP;
        const lacking2 = /* @__PURE__ */ new Map();
        const check = (family, curFamily, weightVar, style) => {
          if (!style) return;
          if (family === curFamily && style === strAt(weightVar, e.modeId)) return;
          const has = idx2.get(family);
          if (!has || has.has(style)) return;
          const list = lacking2.get(family) || [];
          if (list.indexOf(style) < 0) list.push(style);
          lacking2.set(family, list);
        };
        check(newP, curP, byName.get(L_W.Regular), e.primary.weights.Regular);
        check(newP, curP, byName.get(L_W.Medium), e.primary.weights.Medium);
        check(newP, curP, byName.get(L_W.SemiBold), e.primary.weights.SemiBold);
        check(newP, curP, byName.get(L_W.Bold), e.primary.weights.Bold);
        check(newD, curD, byName.get(L_W_DISP_DEF), e.display.weights.SemiBold);
        check(newD, curD, byName.get(L_W_DISP_STRONG), e.display.weights.Bold);
        lacking2.forEach((styles, family) => bad2.push(langName + ": " + family + " has no " + styles.join(", ")));
      }
      if (bad2.length) throw new Error(bad2.join("; ") + ". Pick weights that font has.");
      let writes2 = 0;
      for (const e of entries) {
        const put2 = async (v, value) => {
          writes2 += await writeChanged(v, e.modeId, value);
        };
        await put2(famP, e.primary.family);
        await put2(famD, e.display.family);
        await put2(byName.get(L_W.Regular), e.primary.weights.Regular);
        await put2(byName.get(L_W.Medium), e.primary.weights.Medium);
        await put2(byName.get(L_W.SemiBold), e.primary.weights.SemiBold);
        await put2(byName.get(L_W.Bold), e.primary.weights.Bold);
        await put2(byName.get(L_W_DISP_DEF), e.display.weights.SemiBold);
        await put2(byName.get(L_W_DISP_STRONG), e.display.weights.Bold);
      }
      const names = lang.modes.filter((m) => entries.some((e) => e.modeId === m.modeId)).map((m) => m.name);
      return { structure, languages: names, writes: writes2 };
    }
    if (!base || !p.legacy) throw new Error("Nothing to apply for this file structure.");
    const bm = base.defaultModeId;
    const primary = byName.get(B_FAM_PRIMARY);
    if (!primary) throw new Error("Base / " + B_FAM_PRIMARY + " not found in this file.");
    const lg = p.legacy;
    add(lg.ui.family, ["Regular", "Medium", "SemiBold", "Bold"]);
    add(lg.ui.family, Object.keys(lg.ui.weights).map((k) => lg.ui.weights[k]));
    add(lg.display.family, ["Regular", "SemiBold", "Bold"]);
    add(lg.display.family, Object.keys(lg.display.weights).map((k) => lg.display.weights[k]));
    const prev = primary.valuesByMode[bm];
    if (typeof prev === "string") add(prev, ["Regular", "Medium", "SemiBold", "Bold"]);
    await preloadFonts(combos);
    const idx = await fontIndex();
    const lacking = (family, styles) => {
      const has = idx.get(family);
      return has ? styles.filter((st) => !has.has(st)) : [];
    };
    const bad = [];
    const uiMissing = lacking(lg.ui.family, Object.keys(lg.ui.weights).map((k) => lg.ui.weights[k]));
    const dispMissing = lacking(lg.display.family, [lg.display.weights.SemiBold, lg.display.weights.Bold]);
    if (uiMissing.length) bad.push(lg.ui.family + " has no " + uiMissing.join(", "));
    if (dispMissing.length) bad.push(lg.display.family + " has no " + dispMissing.join(", "));
    if (bad.length) throw new Error(bad.join("; ") + ". Pick weights that font has.");
    let famDisp = byName.get(B_FAM_DISPLAY) || null;
    const displayDiffers = lg.display.family !== lg.ui.family;
    if (displayDiffers && !famDisp) {
      famDisp = figma.variables.createVariable(B_FAM_DISPLAY, base, "STRING");
      famDisp.scopes = ["FONT_FAMILY"];
      famDisp.description = "For Display sizes (set by Theme Craft)";
    }
    const dispVar = famDisp;
    let writes = 0;
    const put = async (v, value) => {
      writes += await writeChanged(v, bm, value);
    };
    await put(dispVar, lg.display.family);
    await put(primary, lg.ui.family);
    await put(byName.get(B_W.Regular), lg.ui.weights.Regular);
    await put(byName.get(B_W.Medium), lg.ui.weights.Medium);
    await put(byName.get(B_W.SemiBold), lg.ui.weights.SemiBold);
    await put(byName.get(B_W.Bold), lg.ui.weights.Bold);
    await put(byName.get(B_W_DISP_SEMI), lg.display.weights.SemiBold);
    await put(byName.get(B_W_DISP_BOLD), lg.display.weights.Bold);
    const typeCol = cols.filter((c) => c.name === "Type Styles")[0] || null;
    const target = dispVar || primary;
    if (typeCol) {
      const typeVars = await getVarsByName(typeCol.id);
      for (const name of T_DISPLAY_FAMILY) {
        const v = typeVars.get(name);
        if (!v) continue;
        for (const md of typeCol.modes) {
          const cur = v.valuesByMode[md.modeId];
          if (cur && typeof cur === "object" && cur.type === "VARIABLE_ALIAS" && cur.id === target.id) continue;
          await withFontLoadRetry(() => v.setValueForMode(md.modeId, figma.variables.createVariableAlias(target)));
          writes++;
        }
      }
    }
    return { structure, languages: [], writes };
  }
  function topSolid(paints) {
    if (!paints || paints === figma.mixed) return null;
    const list = paints;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (p.type === "SOLID" && p.visible !== false) return p;
    }
    return null;
  }
  function solidOf(node) {
    if ("fills" in node) {
      if (node.fills === figma.mixed && node.type === "TEXT") {
        const seg = node.getStyledTextSegments(["fills"])[0];
        const p2 = seg && topSolid(seg.fills);
        if (p2) return p2;
      }
      const p = topSolid(node.fills);
      if (p) return p;
    }
    if ("strokes" in node) return topSolid(node.strokes);
    return null;
  }
  function pickSelectionColor() {
    var _a;
    const sel = figma.currentPage.selection;
    if (!sel.length) return { error: "Select a layer on the canvas first, then pick again." };
    const node = sel[0];
    let found = solidOf(node) ? node : null;
    if (!found && "findOne" in node) found = node.findOne((n) => n.visible && !!solidOf(n));
    const paint = found && solidOf(found);
    if (!found || !paint) {
      return { error: "The selected layer has no solid fill. Gradients and images can\u2019t be picked." };
    }
    return { hex: rgbToHex(paint.color), alpha: (_a = paint.opacity) != null ? _a : 1, layer: found.name };
  }
  figma.ui.onmessage = async (msg) => {
    var _a, _b, _c, _d;
    switch (msg.type) {
      case "ready":
      case "refresh": {
        const state = await readState();
        const tourSeen = !!await figma.clientStorage.getAsync("tourSeen");
        figma.ui.postMessage(__spreadValues({ type: "state", editor: figma.editorType, tourSeen }, state));
        return;
      }
      case "tour-seen":
        await figma.clientStorage.setAsync("tourSeen", true);
        return;
      case "list-fonts": {
        const idx = await fontIndex();
        const families = Array.from(idx, ([family, styles]) => ({ family, styles: Array.from(styles) }));
        figma.ui.postMessage({ type: "fonts", families });
        return;
      }
      case "apply-colors": {
        try {
          const r = await applyColors((_b = (_a = msg.payload) == null ? void 0 : _a.palettes) != null ? _b : {}, (_d = (_c = msg.payload) == null ? void 0 : _c.picked) != null ? _d : {});
          figma.notify(r.count ? "Colours applied: " + r.count + " variables updated" : "Colours already up to date");
          figma.ui.postMessage({ type: "apply-done", kind: "colors", count: r.count, labels: r.labels });
        } catch (e) {
          figma.notify("Could not apply colours: " + e.message, { error: true });
          figma.ui.postMessage({ type: "apply-error", kind: "colors", message: e.message });
        }
        return;
      }
      case "apply-typography": {
        try {
          const r = await applyTypography(msg.payload);
          const label = r.structure === "multilingual" ? r.languages.length > 2 ? r.languages.length + " languages" : r.languages.join(" + ") : "typography";
          figma.notify(r.writes ? "Applied " + label : "Typography already up to date");
          figma.ui.postMessage(__spreadValues({ type: "apply-done", kind: "typography" }, r));
        } catch (e) {
          figma.notify("Could not apply typography: " + e.message, { error: true });
          figma.ui.postMessage({ type: "apply-error", kind: "typography", message: e.message });
        }
        return;
      }
      case "pick-selection-color": {
        let r;
        try {
          r = pickSelectionColor();
        } catch (e) {
          r = { error: "Could not read the selected layer\u2019s colour." };
        }
        figma.ui.postMessage(__spreadValues({ type: "selection-color" }, r));
        return;
      }
      case "open-url": {
        const url = String(msg.url || "");
        if (/^https:\/\/(www\.)?ux4g\.gov\.in\//.test(url)) figma.openExternal(url);
        return;
      }
      case "close":
        figma.closePlugin();
        return;
    }
  };
})();
