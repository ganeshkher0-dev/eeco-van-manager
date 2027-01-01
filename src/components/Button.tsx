import { ButtonHTMLAttributes, forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/**
 * Shared button enforcing the 44px minimum tap target (Requirement 9.1)
 * via the `.tap-target` utility class defined in src/index.css.
 * All primary buttons in later screens should render through this component.
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', className = '', type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={variant === 'primary' ? `btn-primary ${className}` : `btn-secondary ${className}`}
      {...rest}
    />
  ),
);

Button.displayName = 'Button';

export default Button;
