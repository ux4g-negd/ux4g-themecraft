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
