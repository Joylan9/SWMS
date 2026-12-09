import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, hover = false, className = '', ...props }) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#E7DFCD] p-5 sm:p-6 transition-colors duration-150 ${
        hover ? 'hover:border-[#0E7C57]/40' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
