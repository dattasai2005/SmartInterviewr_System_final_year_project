import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    glow?: boolean;
    fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = 'primary', size = 'md', glow = false, fullWidth = false, ...props }, ref) => {
    const variants = {
        primary: "bg-primary hover:bg-indigo-700 text-white shadow-sm hover:shadow-md hover:-translate-y-0.5",
        secondary: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200",
        outline: 'border border-slate-600 hover:border-indigo-500 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50',
        ghost: "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50",
        danger: "bg-danger hover:bg-red-600 text-white shadow-sm",
    };

    const sizes = {
        sm: 'px-4 py-2 text-sm',
        md: 'px-6 py-3 text-base',
        lg: 'px-8 py-4 text-lg',
    };

    return (
        <button
            ref={ref}
            className={cn(
                'rounded-xl font-semibold transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 tracking-wide relative overflow-hidden',
                variants[variant],
                sizes[size],
                glow && 'shadow-[0_0_20px_-5px_rgba(20,184,166,0.4)]',
                fullWidth && 'w-full',
                className
            )}
            {...props}
        />
    );
});

Button.displayName = 'Button';
export { Button };
