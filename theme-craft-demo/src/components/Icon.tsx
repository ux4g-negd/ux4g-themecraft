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
