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
