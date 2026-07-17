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

  // src/plugin/code.ts
  figma.showUI(__html__, { width: 420, height: 680, themeColors: true });
  var COLOR_STOPS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
  var DISPLAY_SIZES = ["L", "M", "S", "XS"];
  function hexToRgb01(hex) {
    const h = hex.replace("#", "");
    return {
      r: parseInt(h.slice(0, 2), 16) / 255,
      g: parseInt(h.slice(2, 4), 16) / 255,
      b: parseInt(h.slice(4, 6), 16) / 255
    };
  }
  function chan(n) {
    return Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
  }
  function rgbToHex(c) {
    return ("#" + chan(c.r) + chan(c.g) + chan(c.b)).toUpperCase();
  }
  async function getCollections() {
    const cols = await figma.variables.getLocalVariableCollectionsAsync();
    return {
      base: cols.find((c) => c.name === "Base") || null,
      type: cols.find((c) => c.name === "Type Styles") || null
    };
  }
  async function getVarsByName() {
    const all = await figma.variables.getLocalVariablesAsync();
    const m = /* @__PURE__ */ new Map();
    for (const v of all) m.set(v.name, v);
    return m;
  }
  async function tryLoad(family, style) {
    try {
      await figma.loadFontAsync({ family, style });
    } catch (e) {
    }
  }
  async function withFontLoadRetry(op, max = 40) {
    for (let i = 0; i < max; i++) {
      try {
        op();
        return;
      } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        const m = /family:\s*"([^"]+)",\s*style:\s*"([^"]+)"/.exec(msg);
        if (!m) throw e;
        await figma.loadFontAsync({ family: m[1], style: m[2] });
      }
    }
    throw new Error("Too many fonts needed to apply changes. Please try again.");
  }
  async function readState() {
    const { base } = await getCollections();
    const byName = await getVarsByName();
    const mode = base == null ? void 0 : base.defaultModeId;
    const colorHex = (name) => {
      const v = byName.get(name);
      if (!v || !mode) return null;
      const val = v.valuesByMode[mode];
      return val && typeof val.r === "number" ? rgbToHex(val) : null;
    };
    const strVal = (name) => {
      const v = byName.get(name);
      if (!v || !mode) return null;
      const val = v.valuesByMode[mode];
      return typeof val === "string" ? val : null;
    };
    const colorRamp = (pal) => {
      const ramp = {};
      for (const s of COLOR_STOPS) {
        const hex = colorHex(`Colors/${pal}/${s}`);
        if (!hex) return null;
        ramp[s] = hex;
      }
      return ramp;
    };
    return {
      colors: {
        primary: colorHex("Colors/Primary/500"),
        secondary: colorHex("Colors/Secondary/500"),
        tertiary: colorHex("Colors/Tertiary/500")
      },
      ramps: {
        primary: colorRamp("Primary"),
        secondary: colorRamp("Secondary"),
        tertiary: colorRamp("Tertiary")
      },
      fonts: {
        uiFamily: strVal("Font Family/Primary"),
        displayFamily: strVal("Font Family/Display")
        // null when not yet split out
      }
    };
  }
  async function applyColors(palettes) {
    const { base } = await getCollections();
    if (!base) throw new Error("Base collection not found");
    const mode = base.defaultModeId;
    const byName = await getVarsByName();
    let count = 0;
    await withFontLoadRetry(() => {
      count = 0;
      for (const pal of Object.keys(palettes)) {
        const ramp = palettes[pal];
        for (const s of COLOR_STOPS) {
          const hex = ramp[s];
          if (!hex) continue;
          const rgb = hexToRgb01(hex);
          const solid = byName.get(`Colors/${pal}/${s}`);
          if (solid) {
            solid.setValueForMode(mode, __spreadProps(__spreadValues({}, rgb), { a: 1 }));
            count++;
          }
          const alphaVar = byName.get(`Colors/${pal}/${s}A`);
          if (alphaVar) {
            const cur = alphaVar.valuesByMode[mode];
            const a = cur && typeof cur.a === "number" ? cur.a : 1;
            alphaVar.setValueForMode(mode, __spreadProps(__spreadValues({}, rgb), { a }));
            count++;
          }
        }
      }
    });
    return count;
  }
  async function applyTypography(p) {
    var _a, _b, _c, _d, _e, _f, _g;
    const { base, type } = await getCollections();
    if (!base || !type) throw new Error("Base / Type Styles collection not found");
    const bm = base.defaultModeId;
    const tm = type.defaultModeId;
    const byName = await getVarsByName();
    const primaryVar = byName.get("Font Family/Primary");
    if (!primaryVar) throw new Error("Font Family/Primary not found");
    const oldPrimary = primaryVar.valuesByMode[bm];
    const uiFamily = p.ui.family;
    const displayFamily = p.display.family;
    const displayDiffers = displayFamily !== uiFamily;
    const combos = /* @__PURE__ */ new Set();
    for (const st of Object.values(p.ui.weights)) combos.add(uiFamily + "||" + st);
    for (const st of ["Regular", "Medium", "SemiBold", "Bold"]) combos.add(uiFamily + "||" + st);
    for (const st of Object.values(p.display.weights)) {
      combos.add(displayFamily + "||" + st);
      combos.add(uiFamily + "||" + st);
      combos.add(oldPrimary + "||" + st);
    }
    for (const key of combos) {
      const [f, s] = key.split("||");
      await tryLoad(f, s);
    }
    let famDisp = byName.get("Font Family/Display") || null;
    if (displayDiffers) {
      if (!famDisp) {
        famDisp = figma.variables.createVariable("Font Family/Display", base, "STRING");
        famDisp.scopes = ["FONT_FAMILY"];
        famDisp.description = "For Display sizes (set by Theme Craft)";
      }
      famDisp.setValueForMode(bm, displayFamily);
    }
    (_a = byName.get("Font Weights/DisplaySemiBold")) == null ? void 0 : _a.setValueForMode(bm, p.display.weights.SemiBold);
    (_b = byName.get("Font Weights/DisplayBold")) == null ? void 0 : _b.setValueForMode(bm, p.display.weights.Bold);
    const target = displayDiffers ? famDisp : primaryVar;
    for (const sz of DISPLAY_SIZES) {
      (_c = byName.get(`Display/${sz}/Font Family`)) == null ? void 0 : _c.setValueForMode(tm, figma.variables.createVariableAlias(target));
    }
    primaryVar.setValueForMode(bm, uiFamily);
    (_d = byName.get("Font Weights/Regular")) == null ? void 0 : _d.setValueForMode(bm, p.ui.weights.Regular);
    (_e = byName.get("Font Weights/Medium")) == null ? void 0 : _e.setValueForMode(bm, p.ui.weights.Medium);
    (_f = byName.get("Font Weights/SemiBold")) == null ? void 0 : _f.setValueForMode(bm, p.ui.weights.SemiBold);
    (_g = byName.get("Font Weights/Bold")) == null ? void 0 : _g.setValueForMode(bm, p.ui.weights.Bold);
    if (!displayDiffers && famDisp) {
      try {
        famDisp.remove();
      } catch (e) {
      }
    }
  }
  figma.ui.onmessage = async (msg) => {
    var _a, _b, _c;
    switch (msg.type) {
      case "ready": {
        const state = await readState();
        figma.ui.postMessage(__spreadValues({ type: "state", editor: figma.editorType }, state));
        return;
      }
      case "list-fonts": {
        const all = await figma.listAvailableFontsAsync();
        const byFamily = /* @__PURE__ */ new Map();
        for (const { fontName } of all) {
          const styles = (_a = byFamily.get(fontName.family)) != null ? _a : [];
          styles.push(fontName.style);
          byFamily.set(fontName.family, styles);
        }
        const families = Array.from(byFamily, ([family, styles]) => ({ family, styles }));
        figma.ui.postMessage({ type: "fonts", families });
        return;
      }
      case "apply-colors": {
        try {
          const n = await applyColors((_c = (_b = msg.payload) == null ? void 0 : _b.palettes) != null ? _c : {});
          figma.notify(`Applied \u2014 ${n} colour variables written`);
          figma.ui.postMessage({ type: "apply-done", kind: "colors", count: n });
        } catch (e) {
          figma.notify("Could not apply colours: " + e.message, { error: true });
          figma.ui.postMessage({ type: "apply-error", kind: "colors", message: e.message });
        }
        return;
      }
      case "apply-typography": {
        try {
          await applyTypography(msg.payload);
          figma.notify("Applied typography");
          figma.ui.postMessage({ type: "apply-done", kind: "typography" });
        } catch (e) {
          figma.notify("Could not apply typography: " + e.message, { error: true });
          figma.ui.postMessage({ type: "apply-error", kind: "typography", message: e.message });
        }
        return;
      }
      case "close":
        figma.closePlugin();
        return;
    }
  };
})();
