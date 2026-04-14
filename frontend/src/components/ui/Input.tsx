import { type InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(({ className, label, error, ...props }, ref) => {
    return (
        <div className="flex flex-col gap-1.5 w-full">
            {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
            <input
                ref={ref}
                className={`w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50 ${error ? 'border-danger focus:ring-danger/20 focus:border-danger' : ''
                    } ${className}`}
                {...props}
            />
            {error && <span className="text-xs text-danger">{error}</span>}
        </div>
    );
});

Input.displayName = 'Input';
export { Input };
