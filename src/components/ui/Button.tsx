import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'px-5 bg-salvia-700 text-white hover:bg-salvia-800',
  secondary: 'px-5 border border-salvia-600/60 bg-white text-tinta hover:bg-salvia-100',
  danger: 'px-5 bg-aviso text-white hover:bg-aviso/90',
  quiet: 'px-3 text-salvia-700 hover:bg-salvia-100',
  quietDanger: 'px-3 text-aviso hover:bg-aviso/10',
} as const;

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg py-2.5 text-center font-semibold transition-colors disabled:cursor-default disabled:opacity-60';

export function buttonClass(variant: keyof typeof VARIANTS = 'primary', className = '') {
  return `${BASE} ${VARIANTS[variant]} ${className}`;
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  busy?: boolean;
}

export function Button({ variant, busy = false, className, children, disabled, type = 'button', ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, className)} disabled={disabled || busy} aria-busy={busy} {...props}>
      {busy && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
      {children}
    </button>
  );
}
