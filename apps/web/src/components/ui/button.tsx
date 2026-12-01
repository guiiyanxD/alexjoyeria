import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground shadow-subtle hover:bg-primary-hover active:scale-[0.99]',
        secondary:
          'border border-border bg-card text-foreground shadow-subtle hover:bg-surface-subtle active:scale-[0.99]',
        ghost:
          'text-muted-foreground hover:bg-accent-surface hover:text-accent-foreground',
        destructive:
          'bg-destructive text-primary-foreground hover:opacity-90 active:scale-[0.99]',
        outlineGold:
          'border border-brand-gold bg-accent-surface text-accent-foreground hover:bg-surface-subtle',
        goldShine:
          'btn-gold-shine rounded-full font-semibold focus-visible:ring-brand-gold active:scale-[0.99]',
      },
      size: {
        sm: 'min-h-[44px] md:min-h-[36px] md:h-9 px-3 text-xs',
        md: 'min-h-[44px] md:min-h-[40px] md:h-10 px-4 py-2',
        lg: 'min-h-[44px] h-11 px-5 text-sm',
        icon: 'h-11 w-11 min-h-[44px] min-w-[44px] md:h-10 md:w-10 md:min-h-[40px] md:min-w-[40px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, isLoading = false, disabled, children, ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
