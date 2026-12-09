import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#0F1B15] mb-1.5">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full bg-white border border-[#E7DFCD] text-[#0F1B15] placeholder:text-gray-400 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E7C57]/40 focus:border-[#0E7C57] transition-colors min-h-[44px] ${
          error ? 'border-red-500 focus:ring-red-400' : ''
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#5C6A62] mt-1">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-500 mt-1">{error}</p>}
    </div>
  );
};

export const PhoneInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  error?: string;
  label?: string;
  disabled?: boolean;
}> = ({ value, onChange, error, label = 'Phone Number', disabled = false }) => {
  // Strip non-digits and limit to 10 digits
  const handleDigitsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    const truncated = raw.slice(0, 10);
    onChange(truncated);
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-[#0F1B15] mb-1.5">
        {label}
      </label>
      <div className="flex rounded-lg border border-[#E7DFCD] bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0E7C57]/40 focus-within:border-[#0E7C57] min-h-[48px]">
        <div className="flex items-center gap-1.5 px-4 bg-gray-50 border-r border-[#E7DFCD] text-[#0F1B15] font-bold text-sm select-none">
          <span>+91</span>
        </div>
        <input
          type="tel"
          autoComplete="tel-national"
          aria-label={label}
          disabled={disabled}
          value={value}
          onChange={handleDigitsChange}
          placeholder="9876543210"
          className="flex-1 px-4 py-3 text-sm font-semibold text-[#0F1B15] placeholder:text-gray-400 focus:outline-none tracking-wide"
        />
      </div>
      {error && <p className="text-xs font-medium text-red-500 mt-1">{error}</p>}
    </div>
  );
};
