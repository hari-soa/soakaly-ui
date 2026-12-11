import type { ButtonHTMLAttributes } from 'react';
import { BUTTON_BASE, BUTTON_DANGER, BUTTON_GHOST, BUTTON_PRIMARY, BUTTON_SECONDARY, BUTTON_SMALL, SPINNER } from './button_styles';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: BUTTON_PRIMARY,
  secondary: BUTTON_SECONDARY,
  ghost: BUTTON_GHOST,
  danger: BUTTON_DANGER,
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  small?: boolean;
  loading?: boolean;
}

export const buttonClassName = (variant: ButtonVariant = 'primary', small = false): string =>
  `${BUTTON_BASE} ${VARIANT_STYLES[variant]} ${small ? BUTTON_SMALL : ''}`;

export const Button = ({ variant = 'primary', small = false, loading = false, disabled, children, type = 'button', ...rest }: ButtonProps) => (
  <button type={type} className={buttonClassName(variant, small)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
    {loading ? <span className={SPINNER} aria-hidden="true" /> : null}
    {children}
  </button>
);
