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
