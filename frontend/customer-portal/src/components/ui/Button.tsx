import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  pill?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  pill = false,
  disabled,
  type = 'button',
  className = '',
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold transition-colors duration-150 active:scale-[0.98] select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 min-h-[44px]';

  const sizeClasses = {
    sm: 'text-xs px-3.5 py-1.5 h-9 min-h-[36px]',
    md: 'text-sm px-5 py-2.5 h-11 min-h-[44px]',
    lg: 'text-base px-6 py-3.5 h-13 min-h-[50px]',
  }[size];

  const variantClasses = {
    primary: 'bg-[#0E7C57] hover:bg-[#095C41] text-white',
    accent: 'bg-[#D8B25C] hover:bg-[#C79F48] text-[#0F1B15]',
    secondary: 'bg-white hover:bg-[#F6F2E9] text-[#0F1B15] border border-[#E7DFCD]',
    outline: 'bg-transparent border border-[#0E7C57] text-[#0E7C57] hover:bg-[#E4F1EA]',
    danger: 'bg-red-700 hover:bg-red-800 text-white',
    ghost: 'bg-transparent hover:bg-black/5 text-[#5C6A62] hover:text-[#0F1B15]',
    gold: 'bg-[#D8B25C] hover:bg-[#C79F48] text-[#0F1B15]',
  }[variant];

  const radiusClass = pill ? 'rounded-full' : 'rounded-lg';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${baseClasses} ${sizeClasses} ${variantClasses} ${radiusClass} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" />
          <span>Please wait</span>
        </>
      ) : (
        children
      )}
    </button>
  );
};
